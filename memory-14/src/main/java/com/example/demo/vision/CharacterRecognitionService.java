package com.example.demo.vision;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.anime.AnimeService;
import com.example.demo.config.DashScopeConfig;
import com.example.demo.utils.SafeHttpClientFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;

/**
 * 动漫角色识别：只靠「识图模型 + 工具层」，不查任何数据库、不读写记忆。
 *
 * <p>为什么单靠一次识图不够：实测豆包 Pro 对这种插画里的主流角色（初音、五条悟、K-ON 五人组）
 * 判断很准，但遇到冷门角色会给出低置信号，或者干脆返回空。单模型的问题不是「不会」，
 * 而是「不会的时候不知道自己在不会」——它偶尔会用很高的把握度给出错的人名。
 *
 * <p>所以这里做四层：
 * <ol>
 *   <li><b>双模型并行</b>：豆包 Pro 与 Qwen3-VL 各认一遍。两个不同厂商、不同训练数据的模型
 *       同时认成同一个角色，几乎不可能是巧合；只有一个认出来的，保留但降权。</li>
 *   <li><b>工具校验</b>：拿候选名去 AniList 查角色是否真实存在、属于哪部作品。
 *       查不到的角色名一律不采信，这挡掉了「模型编名字」这类错误。校验还要求<b>名字真的对得上</b>，
 *       因为 AniList 在没有命中时会按人气返回一组无关角色，直接取第一条等于把「查不到」当成了「查到了」。</li>
 *   <li><b>二次裁决</b>：前两个模型都没给出可确认的结论时，再让第三个异构模型（GLM-4.5V）看一遍，
 *       并且换一种问法——先客观描述画面特征，再据此联想，最后给候选。换问法比换模型更有效：
 *       同一个模型用「描述题」能答对、用「判断题」会答不出。</li>
 *   <li><b>结论分级</b>：多模型一致且校验通过＝recognized；只有一边且查不到＝uncertain；
 *       都没认出来＝unknown，宁可不答也不瞎猜。</li>
 * </ol>
 */
@Service
public class CharacterRecognitionService {

    private static final Logger logger = LoggerFactory.getLogger(CharacterRecognitionService.class);

    private static final String PROMPT = """
            你是动漫角色识别专家。识别图中出现的所有动漫/游戏角色（同人图、AI 插画、截图都要认，依据人物设定而非画风）。

            只输出纯 JSON，不要 markdown 代码块，不要任何解释：
            {"is_anime_art": true, "characters": [{"name_cn": "中文名", "name_en": "英文名或罗马音", \
            "series_cn": "作品名", "confidence": 0.0, "evidence": "发色/瞳色/发型/服饰/标志性道具"}]}

            判定规则：
            1. 只在真正认得时才给出 confidence > 0.7；似曾相识但不确定，压到 0.4–0.6 并在 evidence 写明像谁。
            2. 认出多人就全部列出，包括配角。
            3. 认不出时 characters 返回空数组，绝对不要编造角色名。
            4. 判断依据优先看不可变的特征：发色+瞳色+发型+标志性服饰/武器/发饰+画师常画的人设细节。
            """;

    /**
     * 二次裁决用的提示词：把「直接判断」换成「先描述再联想」。
     *
     * <p>实测同一个模型面对冷门角色时，「请说出这是谁」往往直接返回空，
     * 而「先描述你看到的发色/瞳色/服饰，再想这像谁」能逼出有效线索——
     * 描述这一步不依赖角色知识，联想这一步才需要，拆开后模型更难在第一步就放弃。
     */
    private static final String READJUDICATE_PROMPT = """
            这是一次复核。上一轮识别没得出确定结论，请换一个角度：先客观描述，再下判断。

            步骤：
            1. 描述画面：角色数量、发色、发型、瞳色、服装款式与配色、发饰/配饰/武器/道具、画风（官方立绘 / 同人 / AI 插画 / 截图）。
            2. 联想：上述特征最接近哪个作品的角色设定？如果像多个作品，逐个列出并说明像在哪里。
            3. 结论：给出最多 3 个候选，按可能性从高到低排列。

            只输出纯 JSON，不要 markdown 代码块，不要解释：
            {"description": "一句话客观描述", "characters": [{"name_cn": "中文名", "name_en": "英文名或罗马音", \
            "series_cn": "作品名", "confidence": 0.0, "evidence": "命中的特征"}]}

            规则：
            1. confidence 表示「这个角色确实出现在图里」的把握度，0.1–0.99，不要都给 0.9。
            2. 宁可少给候选，也不要编造；实在认不出，characters 返回空数组。
            3. 不要因为上一轮没结论就降低标准，也不要为了有结论而硬凑。
            """;

    /**
     * 最多校验几个候选。AniList 每次 0.5–1.7 秒且按分钟限流，校验太多会把整体耗时拖到不可用；
     * 一张图里的「真正主角」几乎总在把握度前两名，第 3 个之后多半是配角或误报，收益不值得这个延迟。
     */
    private static final int MAX_VERIFY = 2;

    /** 二次裁决新增的候选最多再校验几个，避免失败样本把耗时翻倍。 */
    private static final int MAX_VERIFY_READJUDICATE = 2;

    /** 模型权重：主通道最稳，备用通道小一号，第三意见只在失败样本上出现。 */
    private static final double WEIGHT_PRIMARY = 1.0;
    private static final double WEIGHT_SECONDARY = 0.85;
    private static final double WEIGHT_TERTIARY = 0.8;

    private final DashScopeConfig config;
    private final AnimeService animeService;
    private volatile HttpClient httpClient;

    /** 按通道分别限流：额度是「每家平台各自的」并行上限，不是一个全局数字。 */
    private final Semaphore primaryGate;
    private final Semaphore fallbackGate;
    private final Semaphore tertiaryGate;

    /** 识图调度线程池：一张图最多 3 个任务（主/备/第三意见），并发 8 张图时要有余量。 */
    private final ExecutorService pool = Executors.newFixedThreadPool(24, r -> {
        Thread t = new Thread(r, "char-recog");
        t.setDaemon(true);
        return t;
    });

    public CharacterRecognitionService(DashScopeConfig config, AnimeService animeService) {
        this.config = config;
        this.animeService = animeService;
        DashScopeConfig.Vision v = config.getVision();
        this.primaryGate = new Semaphore(Math.max(1, v.getMaxConcurrency()), true);
        this.fallbackGate = new Semaphore(Math.max(1, v.getFallbackMaxConcurrency()), true);
        this.tertiaryGate = new Semaphore(Math.max(1, v.getTertiaryMaxConcurrency()), true);
    }

    /** 角色识别的对外入口。 */
    public CharacterRecognitionResult identify(byte[] imageBytes) {
        long start = System.currentTimeMillis();
        CharacterRecognitionResult result = new CharacterRecognitionResult();
        String dataUrl = "data:" + detectMime(imageBytes) + ";base64,"
                + Base64.getEncoder().encodeToString(imageBytes);
        DashScopeConfig.Vision vision = config.getVision();

        // ---- 1) 第一轮：两个模型并行认，谁慢都不拖累另一个
        CompletableFuture<List<Candidate>> primaryFuture = CompletableFuture.supplyAsync(
                () -> ask(vision.getBaseUrl(), vision.getModel(), vision.getApiKey(), primaryGate,
                        vision.getTimeoutSeconds(), dataUrl, PROMPT, 600, vision.isDisableThinking()), pool);
        CompletableFuture<List<Candidate>> secondaryFuture = vision.isFallbackUsable()
                ? CompletableFuture.supplyAsync(() -> ask(vision.getFallbackBaseUrl(), vision.getFallbackModel(),
                        vision.getFallbackApiKey(), fallbackGate, vision.getFallbackTimeoutSeconds(),
                        dataUrl, PROMPT, 600, false), pool)
                : CompletableFuture.completedFuture(List.of());

        List<Candidate> primary = primaryFuture.join();
        List<Candidate> secondary = secondaryFuture.join();
        long afterModels = System.currentTimeMillis();
        primary.forEach(c -> c.source = SOURCE_PRIMARY);
        secondary.forEach(c -> c.source = SOURCE_SECONDARY);
        List<String> votes = new ArrayList<>();
        votes.add(vision.getModel());
        if (vision.isFallbackUsable()) votes.add(vision.getFallbackModel());

        List<Candidate> all = new ArrayList<>(primary);
        all.addAll(secondary);
        verifyTop(all, MAX_VERIFY);
        long afterVerify = System.currentTimeMillis();
        List<Candidate> sorted = consolidate(all);
        String verdict = judge(sorted);

        // ---- 2) 二次裁决：只有「没拿到确定结论」时才多花这一轮
        boolean readjudicated = false;
        WeightedConsensus.Tally tally = tallyOf(all);
        // 触发条件要克制：二次裁决解决的是「没答案」，不是「答案没被校验」。
        // 实测数据：只有 unknown 才值得再问一轮——uncertain 的样本通常已经有名字，
        // 它缺的是工具层的确认（原神/鸣潮这类游戏角色 AniList 覆盖不到），再问一遍也查不到，
        // 只会把单张耗时从 8 秒拖到 45 秒。
        boolean needsSecondOpinion = "unknown".equals(verdict);
        if (needsSecondOpinion && vision.isReadjudicateEnabled()) {
            long t = System.currentTimeMillis();
            // 换问法比换模型更省钱也更有效：让主通道用「先描述再联想」再答一次（同一个模型换个问法
            // 往往就能答上来），同时让第三意见模型独立答一次。两个请求并行，耗时不叠加。
            CompletableFuture<List<Candidate>> reAskPrimary = CompletableFuture.supplyAsync(
                    () -> ask(vision.getBaseUrl(), vision.getModel(), vision.getApiKey(), primaryGate,
                            vision.getTimeoutSeconds(), dataUrl, READJUDICATE_PROMPT, 700,
                            vision.isDisableThinking()), pool);
            CompletableFuture<List<Candidate>> reAskTertiary = vision.isTertiaryUsable()
                    ? CompletableFuture.supplyAsync(() -> ask(vision.getTertiaryBaseUrl(), vision.getTertiaryModel(),
                            vision.getTertiaryApiKey(), tertiaryGate, vision.getTertiaryTimeoutSeconds(),
                            dataUrl, READJUDICATE_PROMPT, 700, false), pool)
                    : CompletableFuture.completedFuture(List.of());

            List<Candidate> extra = new ArrayList<>();
            List<Candidate> secondPrimary = reAskPrimary.join();
            secondPrimary.forEach(c -> c.source = SOURCE_PRIMARY);
            extra.addAll(secondPrimary);
            List<Candidate> third = reAskTertiary.join();
            if (!third.isEmpty()) {
                third.forEach(c -> c.source = SOURCE_TERTIARY);
                extra.addAll(third);
                votes.add(vision.getTertiaryModel());
            }

            if (!extra.isEmpty()) {
                verifyTop(extra, MAX_VERIFY_READJUDICATE);
                List<Candidate> merged = new ArrayList<>(all);
                merged.addAll(extra);
                List<Candidate> readjudicatedList = consolidate(merged);
                String readjudicatedVerdict = judge(readjudicatedList);
                WeightedConsensus.Tally newTally = tallyOf(merged);
                // 采纳条件必须比「结论变好」更严，否则二次裁决会变成「为了有答案而硬凑」：
                //   ① 新结论是 recognized（说明真的对上了工具层或模型共识）；
                //   ② 或者虽然只是 uncertain，但至少两个模型独立点出了同一个角色（有共识、只是查不到实体）。
                // 只有第三意见一个模型自说自话、又查不到实体的名字，一律不采纳。
                String winnerId = identityOfWinner(readjudicatedList);
                boolean consensusOk = newTally.winner() != null
                        && WeightedConsensus.passes(supportOf(newTally, winnerId), newTally.total());
                boolean multiModel = modelsSupporting(merged, winnerId) >= 2;
                boolean upgraded = "recognized".equals(readjudicatedVerdict);
                if (betterThan(readjudicatedVerdict, verdict)
                        && (upgraded || (consensusOk && multiModel))) {
                    logger.info("二次裁决生效：{} -> {}（{}ms）", verdict, readjudicatedVerdict,
                            System.currentTimeMillis() - t);
                    all = merged;
                    sorted = readjudicatedList;
                    verdict = readjudicatedVerdict;
                    tally = newTally;
                    readjudicated = true;
                } else {
                    logger.info("二次裁决未改变结论（仍为 {}，{}ms）", verdict, System.currentTimeMillis() - t);
                }
            }
        }

        // ---- 3) 输出
        for (Candidate c : sorted) {
            CharacterRecognitionResult.Character out = new CharacterRecognitionResult.Character();
            out.setName(c.name);
            out.setNameEn(c.nameEn);
            out.setSeries(c.series);
            out.setConfidence(round(c.confidence));
            out.setVerified(c.verified);
            out.setAnilistName(c.anilistName);
            out.setAgreedByBothModels(c.agreed);
            out.setEvidence(c.evidence);
            result.getCharacters().add(out);
        }
        result.setAnimeArt(true);
        result.setVerdict(verdict);
        result.setModelVotes(votes);
        result.setReadjudicated(readjudicated);
        result.setAgreement(round(tally.agreement()));
        result.setValidation(tally.validation());
        result.setElapsedMs(System.currentTimeMillis() - start);

        logger.info("角色识别完成：{} 个候选，结论={}，一致率={}，二次裁决={}，耗时 {}ms"
                        + "（识图 {}ms / 校验 {}ms / 其余 {}ms），模型={}",
                result.getCharacters().size(), verdict, tally.validation(),
                readjudicated ? "是" : "否", result.getElapsedMs(),
                afterModels - start, afterVerify - afterModels,
                result.getElapsedMs() - (afterVerify - start), votes);
        return result;
    }

    private static final String SOURCE_PRIMARY = "primary";
    private static final String SOURCE_SECONDARY = "secondary";
    private static final String SOURCE_TERTIARY = "tertiary";

    /** 内部候选，字段比对外结果多几个裁决用的标记。 */
    private static final class Candidate {
        String name;
        String nameEn;
        String series;
        double confidence;
        String evidence;
        boolean verified;
        boolean agreed;
        /** 作品名与角色名相同，判定为模型编造字段。 */
        boolean fabricated;
        String anilistName;
        /** 这个候选来自哪个模型：primary / secondary / tertiary */
        String source = SOURCE_PRIMARY;

        Candidate copy() {
            Candidate c = new Candidate();
            c.name = name;
            c.nameEn = nameEn;
            c.series = series;
            c.confidence = confidence;
            c.evidence = evidence;
            c.verified = verified;
            c.agreed = agreed;
            c.fabricated = fabricated;
            c.anilistName = anilistName;
            c.source = source;
            return c;
        }
    }

    /**
     * 把一堆候选压成最终名单：校验 → 按身份合并 → 降级未证实项 → 排序。
     *
     * <p>刻意<b>不改动入参</b>：二次裁决会拿同一批候选再算一次，
     * 如果这里就地改把握度，第二次会叠加成「越算越自信」。
     */
    private List<Candidate> consolidate(List<Candidate> all) {
        List<Candidate> work = new ArrayList<>(all.size());
        for (Candidate c : all) work.add(c.copy());

        // 能对上 AniList 身份的按身份合并，否则退回按名字合并
        Map<String, Candidate> index = new LinkedHashMap<>();
        List<Candidate> unique = new ArrayList<>();
        List<Candidate> ordered = new ArrayList<>(work);
        ordered.sort(Comparator.comparingDouble((Candidate c) -> c.confidence).reversed());
        for (Candidate c : ordered) {
            Candidate exist = null;
            for (String k : mergeKeys(c)) {
                exist = index.get(k);
                if (exist != null) break;
            }
            if (exist == null) {
                unique.add(c);
                for (String k : mergeKeys(c)) index.putIfAbsent(k, c);
                continue;
            }
            boolean crossModel = !exist.source.equals(c.source);
            exist.agreed = exist.agreed || crossModel;
            exist.confidence = Math.min(0.99,
                    Math.max(exist.confidence, c.confidence) + (crossModel ? 0.15 : 0));
            exist.verified = exist.verified || c.verified;
            if (isBlank(exist.anilistName) && !isBlank(c.anilistName)) exist.anilistName = c.anilistName;
            if (isBlank(exist.series)) exist.series = c.series;
            if (isBlank(exist.nameEn) && !isBlank(c.nameEn)) exist.nameEn = c.nameEn;
            if (isBlank(exist.evidence)) exist.evidence = c.evidence;
            for (String k : mergeKeys(c)) index.putIfAbsent(k, exist);
        }

        List<Candidate> sorted = new ArrayList<>(unique);
        sorted.sort(Comparator.comparingDouble((Candidate c) -> c.confidence).reversed());
        // 工具层确认存在的角色，把握度再抬一点（模型瞎编的名字基本过不了这一步）
        for (Candidate c : sorted) {
            if (c.verified) c.confidence = Math.min(0.99, c.confidence + 0.05);
        }
        // 低把握且查不到实体的候选直接丢掉：模型偶尔会以 0.0 的把握度附送一个完全无关的名字
        sorted.removeIf(c -> c.confidence < 0.35 && !c.verified);
        // 查不到实体的候选一律降级：模型对「不存在的角色」也会给出 0.98 的把握度，
        // 自述把握度在这类情况下没有参考价值，必须让工具层的结论压过它
        for (Candidate c : sorted) {
            if (!c.verified) c.confidence = Math.min(c.confidence, 0.62);
        }
        // 工具层证实过的排前面，未证实的作为候选附在后面，避免「编出来的名字」挡住真实结果
        sorted.sort(Comparator.comparing((Candidate c) -> !c.verified)
                .thenComparing(Comparator.comparingDouble((Candidate c) -> c.confidence).reversed()));
        // 只有「作品名与角色名相同」这种明确的编造形态才整条丢弃；
        // 作品名被清洗掉（模型把判定依据写进字段）但角色本身可能是真的，保留并降级即可
        sorted.removeIf(c -> c.fabricated && !c.verified && !c.agreed);
        return sorted;
    }

    /**
     * 结论分级。
     *
     * <p>两条独立路径都算「认出来了」：工具层查得到（verified）或两个以上模型独立认成同一个人（agreed）。
     * 剩下只靠自述把握度的，一律降到 uncertain——「我觉得像」不该等于「认出来了」。
     */
    private static String judge(List<Candidate> sorted) {
        boolean strong = sorted.stream().anyMatch(
                c -> c.confidence >= 0.75 && (c.verified || c.agreed));
        boolean any = sorted.stream().anyMatch(c -> c.confidence >= 0.5 || c.verified);
        return strong ? "recognized" : any ? "uncertain" : "unknown";
    }

    /** 结论的好坏排序，用来判断二次裁决值不值得采纳。 */
    private static int rankOf(String verdict) {
        return switch (verdict) {
            case "recognized" -> 2;
            case "uncertain" -> 1;
            default -> 0;
        };
    }

    private static boolean betterThan(String candidate, String current) {
        return rankOf(candidate) > rankOf(current);
    }

    /** 各模型权重表：只统计真正给出了候选的模型。 */
    private Map<String, Double> weightsOf(List<Candidate> all) {
        Map<String, Double> w = new LinkedHashMap<>();
        for (Candidate c : all) {
            w.putIfAbsent(c.source, switch (c.source) {
                case SOURCE_SECONDARY -> WEIGHT_SECONDARY;
                case SOURCE_TERTIARY -> WEIGHT_TERTIARY;
                default -> WEIGHT_PRIMARY;
            });
        }
        return w;
    }

    /** 每个模型「最确信的那个角色」——三个模型说的主要角色是不是同一个人，就是一致率的直观含义。 */
    private static Map<String, String> topIdentityByModel(List<Candidate> all) {
        Map<String, String> byModel = new LinkedHashMap<>();
        Map<String, Double> best = new LinkedHashMap<>();
        for (Candidate c : all) {
            String id = identityOf(c);
            Double prev = best.get(c.source);
            if (prev == null || c.confidence > prev) {
                best.put(c.source, c.confidence);
                byModel.put(c.source, id);
            }
        }
        return byModel;
    }

    private WeightedConsensus.Tally tallyOf(List<Candidate> all) {
        return WeightedConsensus.tally(weightsOf(all), topIdentityByModel(all));
    }

    private double supportOf(WeightedConsensus.Tally tally, String identity) {
        return tally.support().getOrDefault(identity, 0.0);
    }

    private String identityOfWinner(List<Candidate> sorted) {
        return sorted.isEmpty() ? null : identityOf(sorted.get(0));
    }

    /** 有几个模型独立点出了这个身份。用来区分「多模型共识」和「单个模型的猜测」。 */
    private static int modelsSupporting(List<Candidate> all, String identity) {
        if (identity == null) return 0;
        Set<String> models = new LinkedHashSet<>();
        for (Candidate c : all) {
            if (identity.equals(identityOf(c))) models.add(c.source);
        }
        return models.size();
    }

    /** 身份：校验通过用 AniList 规范名，否则用清洗后的名字。 */
    private static String identityOf(Candidate c) {
        if (c.verified && !isBlank(c.anilistName)) return "anilist:" + normalize(c.anilistName);
        return "name:" + normalize(isBlank(c.name) ? c.nameEn : c.name);
    }

    /**
     * 合并键：校验通过就用 AniList 规范名当主键。
     *
     * <p>这样「由崎星空」和「柚崎那沙」这类同人不同译名，只要都对到了同一个 AniList 角色，
     * 就会被当成同一个角色合并，而不是在结果里并列两条。
     */
    private static List<String> mergeKeys(Candidate c) {
        List<String> out = new ArrayList<>();
        if (c.verified && !isBlank(c.anilistName)) {
            out.add("anilist:" + normalize(c.anilistName));
        }
        out.addAll(keys(c));
        return out;
    }

    /** 按把握度对前 N 个候选做工具层校验。 */
    private void verifyTop(List<Candidate> candidates, int limit) {
        List<Candidate> ordered = new ArrayList<>(candidates);
        ordered.sort(Comparator.comparingDouble((Candidate c) -> c.confidence).reversed());
        List<CompletableFuture<Void>> tasks = new ArrayList<>();
        int attempted = 0;
        for (Candidate c : ordered) {
            if (attempted >= limit) break;
            attempted++;
            tasks.add(CompletableFuture.runAsync(() -> verify(c), pool));
        }
        tasks.forEach(CompletableFuture::join);
    }

    /**
     * 工具层校验：查角色是否真实存在，顺手拿到规范名和首个作品名。查不到就不采信。
     *
     * <p>关键在「名字必须真的对得上」：AniList 在没有命中时会按人气返回一组无关角色
     * （实测查「青雀」返回五条悟、利威尔、路飞），直接取第一条会把「查不到」当成「查到了」，
     * 于是模型编的名字反而被盖上「已校验」的章。所以这里逐条比对全名与本地名。
     */
    private void verify(Candidate c) {
        String[] queries = new String[]{c.nameEn, c.name};
        for (String query : queries) {
            if (isBlank(query)) continue;
            List<String[]> hits = animeService.searchCharacterAniList(query, 5);
            for (String[] hit : hits) {
                if (hit == null || hit.length < 2) continue;
                if (!matchesName(query, hit[0], hit[1])) continue;
                c.verified = true;
                c.anilistName = hit[0];
                // 只在模型没给作品名时补，绝不覆盖：AniList 的角色检索会带出客串作品，
                // 直接拼上去会出现「初音未来（Zoku Sayonara Zetsubou Sensei / Downloader）」这种噪音
                if (isBlank(c.series) && hit.length > 2 && !isBlank(hit[2])) {
                    c.series = cleanSeries(hit[2].split(" / ")[0]);
                }
                return;
            }
        }
        // 中文名直查失败的兜底：AniList 只认罗马字，模型给「牧濑红莉栖」「后藤一里」这类
        // 中文译名时命不中（游戏角色查不到是数据源天花板，但正经动画失手纯粹是文字问题）。
        // 用便宜的文字模型翻成 AniList 风格罗马字再查一次，命中标准不变。
        if (!c.verified && config.getVision().isVerifyTranslateEnabled() && containsCjk(c.name)) {
            String romaji = romajiOf(c);
            if (!isBlank(romaji)) {
                List<String[]> hits = animeService.searchCharacterAniList(romaji, 5);
                for (String[] hit : hits) {
                    if (hit == null || hit.length < 2) continue;
                    if (!matchesName(romaji, hit[0], hit[1])) continue;
                    c.verified = true;
                    c.anilistName = hit[0];
                    if (isBlank(c.series) && hit.length > 2 && !isBlank(hit[2])) {
                        c.series = cleanSeries(hit[2].split(" / ")[0]);
                    }
                    return;
                }
            }
        }
    }

    /** 罗马字翻译缓存：流萤这类反复出现的名字不值得每次都花一次模型调用。 */
    private final java.util.concurrent.ConcurrentHashMap<String, String> romajiCache =
            new java.util.concurrent.ConcurrentHashMap<>();

    /** 中文名 -> AniList 风格罗马字。结果异常（回吐中文、超长）一律返回 null 走原路径。 */
    private String romajiOf(Candidate c) {
        return romajiCache.computeIfAbsent(c.name, name -> {
            DashScopeConfig.Vision v = config.getVision();
            String series = c.series == null ? "未知" : c.series;
            String prompt = "把中文动漫/游戏角色名翻译成 AniList 使用的英文罗马字写法"
                    + "（例：后藤一里->Hitori Gotoh；牧濑红莉栖->Kurisu Makise）。"
                    + "作品「" + series + "」仅用于消歧。只输出罗马字名字本身，不要任何解释。角色名：" + name;
            String content = chatText(v.getVerifyTranslateModel(), prompt, 60);
            if (content == null) return null;
            String t = content.trim().replaceAll("^\"|\"$", "").split("\n")[0].trim();
            boolean plausible = t.matches("[A-Za-zĀāĂăĄąĆćĊċ'\\.\\- ]{2,60}") && containsCjk(t) == false;
            return plausible ? t : null;
        });
    }

    /** 一次纯文本对话补全（复用备用通道的地址与密钥），失败返回 null。 */
    private String chatText(String model, String prompt, int maxTokens) {
        DashScopeConfig.Vision v = config.getVision();
        if (isBlank(v.getFallbackBaseUrl()) || isBlank(v.getFallbackApiKey()) || isBlank(model)) return null;
        JSONObject body = new JSONObject();
        body.put("model", model);
        body.put("messages", JSONArray.of(JSONObject.of("role", "user", "content", prompt)));
        body.put("max_tokens", maxTokens);
        body.put("temperature", 0.1);
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(trimSlash(v.getFallbackBaseUrl()) + "/chat/completions"))
                    .header("Authorization", "Bearer " + v.getFallbackApiKey())
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(25))
                    .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(body)))
                    .build();
            fallbackGate.acquire();
            HttpResponse<String> response;
            try {
                response = client().send(request, HttpResponse.BodyHandlers.ofString());
            } finally {
                fallbackGate.release();
            }
            if (response.statusCode() != 200) return null;
            return JSON.parseObject(response.body()).getJSONArray("choices").getJSONObject(0)
                    .getJSONObject("message").getString("content");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            logger.warn("罗马字翻译调用失败：{}", e.toString());
            return null;
        }
    }

    /**
     * 名字是否真的对应同一个角色。
     *
     * <p>中文名允许包含关系（「初音未来」vs 日文原名「初音ミク」不算包含，但中文社区译名常带后缀）；
     * 罗马音允许姓名顺序颠倒（Gojo Satoru / Satoru Gojo）。
     */
    static boolean matchesName(String query, String full, String nativeName) {
        String q = normalize(query);
        if (q.isBlank()) return false;
        for (String cand : new String[]{full, nativeName}) {
            String c = normalize(cand);
            if (c.isBlank()) continue;
            if (c.equals(q)) return true;
            // 单字查询一律不走包含匹配：「星」会命中日文名「星野アイ」，把「星穹铁道主角」
            // 错认成「星野爱」这种完全无关的角色。名字至少两个字才具备区分度。
            if (q.length() >= 2 && (c.contains(q) || q.contains(c))) return true;
            if (!containsCjk(q) && !containsCjk(c)) {
                String joined = String.join("", sortedTokens(cand));
                String qJoined = String.join("", sortedTokens(query));
                if (qJoined.length() >= 2 && joined.contains(qJoined)) return true;
            }
            // 中文名 vs 日文/中文原名：至少要有两字连续命中，避免单字（「雪」「樱」）碰运气
            String qCjk = cjkOnly(q);
            String cCjk = cjkOnly(c);
            if (qCjk.length() >= 2 && cCjk.contains(qCjk)) return true;
        }
        return false;
    }

    private static String cjkOnly(String s) {
        return s.replaceAll("[^\\u4e00-\\u9fa5]", "");
    }

    private static boolean containsCjk(String s) {
        return !cjkOnly(s).isEmpty();
    }

    private static String[] sortedTokens(String s) {
        String[] tokens = s.trim().toLowerCase().split("[\\s_\\-]+");
        Arrays.sort(tokens);
        return tokens;
    }

    /** 调一次视觉模型，返回它认出的角色。任何失败都退化成空列表，不影响其它路。 */
    private List<Candidate> ask(String baseUrl, String model, String apiKey, Semaphore gate,
                                int timeoutSeconds, String dataUrl, String prompt,
                                int maxTokens, boolean disableThinking) {
        if (isBlank(baseUrl) || isBlank(model) || isBlank(apiKey)) return List.of();
        JSONObject body = new JSONObject();
        body.put("model", model);
        body.put("messages", JSONArray.of(JSONObject.of(
                "role", "user",
                "content", JSONArray.of(
                        JSONObject.of("type", "text", "text", prompt),
                        JSONObject.of("type", "image_url", "image_url", JSONObject.of("url", dataUrl))))));
        body.put("max_tokens", maxTokens);
        if (disableThinking && (containsIgnoreCase(baseUrl, "bigmodel.cn")
                || containsIgnoreCase(baseUrl, "volces.com"))) {
            body.put("thinking", JSONObject.of("type", "disabled"));
        }

        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(trimSlash(baseUrl) + "/chat/completions"))
                        .header("Authorization", "Bearer " + apiKey)
                        .header("Content-Type", "application/json")
                        .timeout(Duration.ofSeconds(Math.max(20, timeoutSeconds)))
                        .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(body)))
                        .build();
                gate.acquire();
                HttpResponse<String> response;
                try {
                    response = client().send(request, HttpResponse.BodyHandlers.ofString());
                } finally {
                    gate.release();
                }
                if (response.statusCode() == 200) {
                    String content = JSON.parseObject(response.body())
                            .getJSONArray("choices").getJSONObject(0)
                            .getJSONObject("message").getString("content");
                    return parse(content);
                }
                // 429 / 5xx 是排队或瞬断，退一步再试；4xx 里的其它错误重试也没意义
                boolean retryable = response.statusCode() == 429 || response.statusCode() >= 500;
                logger.warn("角色识别调用失败：{} {} -> {} {}", model, baseUrl, response.statusCode(),
                        abbreviate(response.body(), 160));
                if (!retryable) return List.of();
                sleep(600L * (attempt + 1));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return List.of();
            } catch (Exception e) {
                logger.warn("角色识别异常（{}）：{}", model, e.toString());
                sleep(400L * (attempt + 1));
            }
        }
        return List.of();
    }

    /** 模型经常在 JSON 前后夹带说明文字或 ```json 围栏，这里做容错解析。 */
    private List<Candidate> parse(String content) {
        List<Candidate> list = new ArrayList<>();
        if (content == null || content.isBlank()) return list;
        String text = content.trim();
        int startIdx = text.indexOf('{');
        int endIdx = text.lastIndexOf('}');
        if (startIdx < 0 || endIdx <= startIdx) return list;
        text = text.substring(startIdx, endIdx + 1);
        try {
            JSONObject obj = JSON.parseObject(text);
            JSONArray arr = obj.getJSONArray("characters");
            if (arr == null) return list;
            for (int i = 0; i < arr.size(); i++) {
                JSONObject c = arr.getJSONObject(i);
                Candidate cand = new Candidate();
                cand.name = cleanName(firstNonBlank(c.getString("name_cn"), c.getString("name_en")));
                cand.nameEn = c.getString("name_en");
                cand.series = cleanSeries(c.getString("series_cn"));
                // 作品名与角色名完全一样，是模型编造字段的典型形态（实测出现过「云染序/云染序」）
                if (!isBlank(cand.series) && !isBlank(cand.name)
                        && normalize(cand.series).equals(normalize(cand.name))) {
                    cand.series = null;
                    cand.fabricated = true;
                }
                cand.confidence = c.getDoubleValue("confidence");
                cand.evidence = c.getString("evidence");
                if (!isBlank(cand.name)) list.add(cand);
            }
        } catch (Exception e) {
            logger.warn("角色识别结果不是合法 JSON：{}", abbreviate(content, 160));
        }
        return list;
    }

    /**
     * 一个候选的全部去重键：中文名、英文名、以及英文名按词排序后的形态。
     *
     * <p>为什么要排序：同一角色，一个模型答 "Gojo Satoru"，另一个答 "Satoru Gojo"，
     * 直接比字符串会被当成两个人。按词排序后再比就能对上。
     */
    private static List<String> keys(Candidate c) {
        List<String> out = new ArrayList<>(3);
        if (!isBlank(c.name)) out.add(normalize(c.name));
        if (!isBlank(c.nameEn)) {
            out.add(normalize(c.nameEn));
            out.add(normalize(String.join("", sortedTokens(c.nameEn))));
        }
        out.removeIf(String::isBlank);
        return out;
    }

    /** 去掉大小写、空格与标点，只留字母数字和汉字，作为比较用的形态。 */
    private static String normalize(String s) {
        return s.toLowerCase().replaceAll("[\\s\\p{Punct}·・（）()]", "");
    }

    /** 清掉名字里的推测性前缀与括号注释：「疑似九条可怜（同人排球设定）」→「九条可怜」。 */
    private static String cleanName(String s) {
        if (isBlank(s)) return s;
        String v = s.trim()
                .replaceAll("^(疑似|可能是|大概是|也许是|推测为|应该是|大概是)", "")
                .replaceAll("[（(][^）)]*[）)]\\s*$", "");
        return v.trim();
    }

    /**
     * 清洗作品名：模型偶尔会把判定依据塞进 series 字段，AniList 也会返回一长串客串作品。
     * 过长的、带句读的一律当脏数据丢掉，宁可留空也不输出一句解释性文字当作品名。
     */
    private static String cleanSeries(String s) {
        if (isBlank(s)) return null;
        String v = s.trim();
        if (v.length() > 40 || v.contains("，") || v.contains("。") || v.contains("、")
                || v.contains("判定") || v.contains("依据") || v.contains("特征")) {
            return null;
        }
        return v;
    }

    private HttpClient client() throws java.io.IOException {
        HttpClient c = httpClient;
        if (c == null) {
            synchronized (this) {
                c = httpClient;
                if (c == null) {
                    c = SafeHttpClientFactory.create(Duration.ofSeconds(20), HttpClient.Version.HTTP_1_1);
                    httpClient = c;
                }
            }
        }
        return c;
    }

    private static String detectMime(byte[] bytes) {
        if (bytes.length > 3 && (bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8) return "image/jpeg";
        if (bytes.length > 8 && (bytes[0] & 0xFF) == 0x89 && bytes[1] == 'P') return "image/png";
        if (bytes.length > 12 && bytes[8] == 'W') return "image/webp";
        return "image/jpeg";
    }

    private static void sleep(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static double round(double v) {
        return Math.round(v * 100) / 100.0;
    }

    private static String trimSlash(String s) {
        return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private static String firstNonBlank(String a, String b) {
        return !isBlank(a) ? a : b;
    }

    private static boolean containsIgnoreCase(String haystack, String needle) {
        if (haystack == null || needle == null) return false;
        return haystack.toLowerCase().contains(needle.toLowerCase());
    }

    private static String abbreviate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "…";
    }
}
