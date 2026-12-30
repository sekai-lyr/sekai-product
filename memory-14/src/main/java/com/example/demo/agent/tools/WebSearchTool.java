package com.example.demo.agent.tools;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.agent.search.BaiduAiSearchProvider;
import com.example.demo.agent.search.SearchItem;
import com.example.demo.agent.search.SearchOptions;
import com.example.demo.agent.search.SearchMeter;
import com.example.demo.agent.search.SearchOutcome;
import com.example.demo.agent.search.SearchProvider;
import com.example.demo.agent.search.BochaSearchProvider;
import com.example.demo.agent.search.SogouSearchProvider;
import com.example.demo.agent.search.SourceType;
import com.example.demo.core.TtlCache;
import jakarta.annotation.PostConstruct;
import okhttp3.OkHttpClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * 网页检索工具。
 *
 * 职责边界（很重要）：
 *  - 这里只负责「把网页结果取回来并如实呈现」，**不判断相关性、不打分、不设阈值**。
 *    判断哪条结果有用是模型的工作，写死在 Java 里的词元覆盖率只会变成一堆永远调不完的 if-else，
 *    而且必然漏判——上一版就是这么把「2026年日本動畫列表」误杀掉的。
 *  - 唯一保留的判断是**归因**：通道故障（PROVIDER_ERROR）绝不能被表述成「没有这个信息」。
 *    这是数据完整性契约，不是启发式规则。
 *
 * 检索由多个通道并行完成（百度千帆 AI 搜索 / 搜狗 / 可选的博查），
 * 通道之间只负责「谁取回了结果」，不负责判断哪条有用。
 */
@Component
public class WebSearchTool extends BaseTool {

    private static final String TOOL_NAME = "webSearch";

    private static final String TOOL_DESCRIPTION =
            "检索网页，返回标题、摘要、链接和来源类型标注。适合：最新消息、官方公告、政策与开放时间、价格票务、事件动态、"
            + "健康与安全相关的权威说明。结果按来源原样返回，由你自行判断哪几条真正回答了用户的问题；"
            + "返回「无结果」只代表这次关键词没打中，不代表该信息不存在。";

    @Value("${baidu.search.api-key:}")
    private String baiduKey;

    @Value("${baidu.search.api-url:https://qianfan.baidubce.com/v2/ai_search}")
    private String baiduUrl;

    @Value("${bocha.api-key:}")
    private String bochaKey;

    @Value("${bocha.api-url:https://api.bochaai.com/v1/web-search}")
    private String bochaUrl;

    @Value("${search.connect-timeout-seconds:5}")
    private int connectTimeoutSeconds;

    @Value("${search.read-timeout-seconds:15}")
    private int readTimeoutSeconds;

    @Value("${search.cache-ttl-seconds:600}")
    private int cacheTtlSeconds;

    @Value("${search.breaker-threshold:3}")
    private int breakerThreshold;

    @Value("${search.breaker-cooldown-seconds:60}")
    private int breakerCooldownSeconds;

    /*
     * 单通道单价（元/次）：目录价，用于估算花费，不是账单。
     * 博查 Web Search ¥0.036/次、百度千帆 AI 搜索约 ¥0.036/次、搜狗无 key 免费。
     * 官网调价时改这里即可，不用动代码。
     */
    @Value("${search.price.baidu-per-call:0.036}")
    private double baiduPrice;

    @Value("${search.price.bocha-per-call:0.036}")
    private double bochaPrice;

    @Value("${search.price.sogou-per-call:0}")
    private double sogouPrice;

    /** 计量快照文件；留空表示只在内存里记（重启即清零）。 */
    @Value("${search.usage-file:logs/search-usage.json}")
    private String usageFile;

    /** 缓存容量上限：超过后按过期时间淘汰最早失效的，不再整表清空。 */
    private static final int CACHE_MAX_SIZE = 500;

    /** 提示词里「今天」的口径与时区，与 AssistantProfile 一致。 */
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");

    private final ToolDefinition toolDefinition;

    /** 检索结果缓存，换成带容量上限的 TtlCache：原来的 size>500 直接 clear() 会整表抖动。 */
    private volatile TtlCache<String, SearchOutcome> cache;

    /** 通道健康状态：连续失败次数与冷却截止时间。冷却中的通道本次直接跳过，不再硬打。 */
    private final Map<String, Breaker> breakers = new ConcurrentHashMap<>();

    /** 费用与调用量计量：按日滚动，落盘可选。 */
    private volatile SearchMeter meter;

    private volatile OkHttpClient httpClient;
    private volatile List<SearchProvider> providers;
    private volatile ExecutorService pool;

    public WebSearchTool() {
        this.toolDefinition = ToolDefinition.builder()
                .name(TOOL_NAME)
                .description(TOOL_DESCRIPTION)
                .parameter("query", "string",
                        "检索关键词。写「主体 + 时间 + 要查的属性」的短语，比整句更容易命中；"
                        + "要权威结论时把机构/官方/指南写进词里。")
                .parameter("freshness", "string",
                        "可选。day / week / month / year，用于只看近期消息；不填表示不限时间")
                .parameter("sites", "string",
                        "可选。只在指定站点内检索，多个域名用 | 分隔，如 gov.cn|edu.cn。"
                        + "需要官方或权威来源时使用；不支持的通道会被跳过")
                .parameter("excludeSites", "string",
                        "可选。排除指定站点，多个域名用 | 分隔，如 baijiahao.baidu.com|mp.weixin.qq.com。"
                        + "用于过滤自媒体与内容农场，比白名单更适合「权威源不确定但垃圾源很确定」的场景")
                .parameter("maxResults", "number",
                        "可选。返回条数 3-20，默认 10")
                .required("query")
                .build();
    }

    @PostConstruct
    synchronized void init() {
        if (providers != null) return;

        this.httpClient = new OkHttpClient.Builder()
                .connectTimeout(connectTimeoutSeconds, TimeUnit.SECONDS)
                .readTimeout(readTimeoutSeconds, TimeUnit.SECONDS)
                .callTimeout(connectTimeoutSeconds + readTimeoutSeconds + 3L, TimeUnit.SECONDS)
                .followRedirects(true)
                .followSslRedirects(true)
                .build();

        this.pool = Executors.newFixedThreadPool(3, r -> {
            Thread t = new Thread(r, "websearch");
            t.setDaemon(true);
            return t;
        });

        this.cache = cacheTtlSeconds > 0
                ? new TtlCache<>(cacheTtlSeconds * 1000L, CACHE_MAX_SIZE)
                : null;

        List<SearchProvider> list = new ArrayList<>();
        // 百度千帆 AI 搜索为主通道：中文多词查询语义正确，且自带 rerank / authority 分数
        if (baiduKey != null && !baiduKey.isBlank()) {
            list.add(new BaiduAiSearchProvider(baiduUrl, baiduKey, httpClient));
        }
        // 博查为第二通道：需配置 key 才启用，与百度并行，百度缺位时补位
        if (bochaKey != null && !bochaKey.isBlank()) {
            list.add(new BochaSearchProvider(bochaUrl, bochaKey, httpClient));
        }
        // 搜狗为兜底通道：无需 key，能覆盖 API 未收录的中文网页；同一 IP 连续请求会触发反爬，内部已限频
        list.add(new SogouSearchProvider(httpClient));
        this.providers = List.copyOf(list);

        Map<String, Long> prices = new LinkedHashMap<>();
        prices.put("baidu-ai-search", Math.round(baiduPrice * 1_000_000));
        prices.put("bocha", Math.round(bochaPrice * 1_000_000));
        prices.put("sogou", Math.round(sogouPrice * 1_000_000));
        this.meter = new SearchMeter(prices, usageFile == null || usageFile.isBlank()
                ? null : java.nio.file.Paths.get(usageFile));

        logger.info("[WebSearch] 初始化完成，网页通道={}（百度主通道：{}，博查：{}），单价 元/次：百度 {}、博查 {}、搜狗 {}",
                providers.stream().map(SearchProvider::name).toList(),
                baiduKey != null && !baiduKey.isBlank() ? "已启用" : "未配置 baidu.search.api-key",
                bochaKey != null && !bochaKey.isBlank() ? "已启用" : "未配置 bocha.api-key",
                baiduPrice, bochaPrice, sogouPrice);
    }

    /** 对外暴露当日用量，供 /api/search/usage 查看。 */
    public Map<String, Object> usageSnapshot() {
        ensureReady();
        return meter.snapshot();
    }

    @Override
    public String getName() {
        return TOOL_NAME;
    }

    @Override
    public String getDescription() {
        return TOOL_DESCRIPTION;
    }

    @Override
    public ToolDefinition getDefinition() {
        return toolDefinition;
    }

    @Override
    public ToolResult<String> execute(JSONObject params) {
        if (params == null) return ToolResult.failure("缺少参数");
        String query = params.getString("query");
        if (query == null || query.isBlank()) return ToolResult.failure("缺少 query 参数");

        String freshness = params.getString("freshness");
        int max = clamp(params.getIntValue("maxResults", 10), 3, 20);
        SearchOptions options = SearchOptions.of(freshness, max,
                params.getString("sites"), params.getString("excludeSites"));

        // 先确保通道与缓存就绪，再读缓存——缓存本身在 init() 里创建
        ensureReady();

        String cacheKey = query + "|" + freshness + "|" + max + "|" + options.sites() + "|" + options.excludeSites();
        meter.recordRequest();
        SearchOutcome cached = cacheGet(cacheKey);
        if (cached != null) {
            meter.recordCacheHit();
            logger.info("[WebSearch] 缓存命中: {}（{}）", query, meter.briefLine());
            return render(cached);
        }

        long started = System.currentTimeMillis();
        List<SearchItem> raw = Collections.synchronizedList(new ArrayList<>());
        Map<String, String> errors = Collections.synchronizedMap(new LinkedHashMap<>());
        Set<String> responded = ConcurrentHashMap.newKeySet();

        /*
         * 站点限定只能由支持该能力的通道执行。不支持 include/exclude 的通道即使能返回结果，
         * 那也不是「限于官方站点」的结果——拿它凑数会让用户以为查的是政府/机构页面。
         * 若一个支持该能力的通道都没有（比如博查没配 key），不静默忽略，退化为全网检索并如实说明。
         */
        boolean siteFilterDropped = false;
        List<SearchProvider> candidates = providers;
        if (options.hasSiteFilter()) {
            List<SearchProvider> capable = providers.stream().filter(SearchProvider::supportsSiteFilter).toList();
            if (capable.isEmpty()) {
                siteFilterDropped = true;
                errors.put("site-filter", "未启用支持站点限定的通道（需配置 bocha.api-key），本次按全网检索");
                logger.warn("[WebSearch] 请求了站点限定但无可用通道，退化为全网检索：{} / {}", options.sites(),
                        options.excludeSites());
            } else {
                candidates = capable;
            }
        }

        /*
         * 熔断：连续失败达到阈值的通道进入冷却，冷却期内直接跳过。
         * 不跳过的代价很实——通道挂了的时候，每次提问都要等满 15s 读超时，用户体感是「搜索很慢」，
         * 而实际原因只是那条通道在持续 429。冷却结束后自动恢复尝试，不需要重启。
         */
        List<SearchProvider> usable = new ArrayList<>(candidates);
        usable.removeIf(p -> !isAvailable(p, errors));

        if (usable.isEmpty()) {
            SearchOutcome down = SearchOutcome.of(SearchOutcome.Status.PROVIDER_ERROR, List.of(), List.of(query),
                    Map.copyOf(errors), 0, System.currentTimeMillis() - started);
            logger.warn("[WebSearch] query={} 全部通道处于冷却，本次未检索：{}", query, errors);
            // 通道故障不能进缓存，否则冷却期内每个相同提问都会拿到同一条错误
            return render(down);
        }

        int attempted = 0;

        /*
         * 分级检索：usable 按优先级排列（百度 → 博查 → 搜狗），第一个是主通道。
         * 主通道拿够了就直接返回，不再打后面的通道——博查是按次计费的，把它当每次必调的
         * 并行通道纯属浪费（主通道分数必然压过它，结果会被截断）。只有主通道返回不足、
         * 或整批失败时，才并行打后面的兜底通道。
         */
        SearchProvider primary = usable.get(0);
        attempted++;
        fetchOne(primary, query, options, raw, errors, responded);

        if (raw.size() < max && usable.size() > 1) {
            List<CompletableFuture<Void>> futures = new ArrayList<>();
            for (SearchProvider provider : usable.subList(1, usable.size())) {
                attempted++;
                futures.add(CompletableFuture.runAsync(
                        () -> fetchOne(provider, query, options, raw, errors, responded), pool));
            }
            try {
                CompletableFuture.allOf(futures.toArray(new CompletableFuture[0]))
                        .get(connectTimeoutSeconds + readTimeoutSeconds + 5L, TimeUnit.SECONDS);
            } catch (Exception e) {
                errors.putIfAbsent("timeout", "检索超时");
                logger.warn("[WebSearch] 兜底通道检索『{}』超时: {}", query, e.toString());
            }
        }

        List<SearchItem> items = dedupe(raw, max, freshness);

        SearchOutcome.Status status = !items.isEmpty()
                ? SearchOutcome.Status.OK
                : (responded.isEmpty() && attempted > 0
                        ? SearchOutcome.Status.PROVIDER_ERROR
                        : SearchOutcome.Status.NO_RELEVANT);

        SearchOutcome outcome = SearchOutcome.of(status, items, List.of(query),
                Map.copyOf(errors), raw.size(), System.currentTimeMillis() - started);

        logger.info("[WebSearch] query={} freshness={} status={} raw={} items={} 尝试通道={} 故障通道={} 耗时={}ms ｜{}",
                query, freshness, status, raw.size(), items.size(), attempted, errors.keySet(),
                outcome.elapsedMs(), meter.briefLine());

        // 只缓存正常结果。通道故障一旦进缓存，冷却期内同一条提问会持续拿到「服务不可用」，
        // 反而把一次几秒的抖动放大成十分钟的不可用。
        if (status != SearchOutcome.Status.PROVIDER_ERROR) {
            cachePut(cacheKey, outcome);
        }
        return render(outcome);
    }

    /** 单个通道执行一次检索：异常写入 errors（归因为通道故障）并累计熔断计数，成功则追加结果并清零。 */
    private void fetchOne(SearchProvider provider, String query, SearchOptions options,
                          List<SearchItem> sink, Map<String, String> errors, Set<String> responded) {
        long started = System.currentTimeMillis();
        try {
            List<SearchItem> got = provider.search(query, options);
            long elapsed = System.currentTimeMillis() - started;
            responded.add(provider.name());
            breakers.remove(provider.name());
            int count = got == null ? 0 : got.size();
            if (count > 0) sink.addAll(got);
            meter.recordCall(provider.name(), true, count, elapsed);
            logger.info("[WebSearch] 通道 {} 返回 {} 条，{}ms，本通道费用 +{}",
                    provider.name(), count, elapsed, meter.costOfCall(provider.name()));
        } catch (Exception e) {
            long elapsed = System.currentTimeMillis() - started;
            errors.put(provider.name(), brief(e));
            trip(provider.name());
            // 失败也记一次：上游多为「触发即计费」，少记会让账面比账单好看，那就失去计量意义
            meter.recordCall(provider.name(), false, 0, elapsed);
            logger.warn("[WebSearch] 通道 {} 失败（『{}』）: {}", provider.name(), query, e.toString());
        }
    }

    /**
     * 通道是否可用。冷却中的通道不参与本次检索，并在 errors 里留痕，
     * 这样上层仍然知道「这批结果少了某个来源」，而不是把缺失当成没有。
     */
    private boolean isAvailable(SearchProvider provider, Map<String, String> errors) {
        Breaker b = breakers.get(provider.name());
        if (b == null || b.openUntil() <= System.currentTimeMillis()) return true;
        errors.put(provider.name(), "通道冷却中（连续失败 " + b.failures() + " 次），本次未尝试");
        return false;
    }

    /** 累计失败次数，达到阈值后进入冷却。成功一次即由 fetchOne 清零。 */
    private void trip(String provider) {
        if (breakerThreshold <= 0) return;
        long now = System.currentTimeMillis();
        breakers.compute(provider, (name, old) -> {
            int failures = (old == null ? 0 : old.failures()) + 1;
            long openUntil = failures >= breakerThreshold ? now + breakerCooldownSeconds * 1000L : 0L;
            return new Breaker(failures, openUntil);
        });
        Breaker b = breakers.get(provider);
        if (b != null && b.openUntil() > now) {
            logger.warn("[WebSearch] 通道 {} 连续失败 {} 次，冷却 {}s 内不再尝试",
                    provider, b.failures(), breakerCooldownSeconds);
        }
    }

    /**
     * 通道优先级：分数相同时决定谁排前面。
     * 百度自己带服务端 rerank/authority 分数，博查与搜狗没有，所以同分时按这个顺序。
     */
    private static int providerRank(String provider) {
        if (provider == null) return 0;
        return switch (provider) {
            case "baidu-ai-search" -> 3;
            case "bocha" -> 2;
            case "sogou" -> 1;
            default -> 0;
        };
    }

    /**
     * 按标题归并同一条结果（不同通道会返回同一页面），保留摘要更完整的那条。
     *
     * 排序规则：先按**通道自带分数**降序，分数相同再按通道优先级。
     * 这一点很关键——raw 是并发写入的，谁先返回谁排前面；
     * 搜狗 0.2s 就回来、百度要 1.7s，不排序的话贴片站垃圾会把前 8 个位置占满，
     * 百度的优质条目反而被截掉。
     * 这里不做任何本地相关性判断：分数是上游给的（百度 rerank/authority），
     * 本地只负责「按上游排序 + 去重 + 截断」。
     *
     * 唯一的例外是**时新性**：用户明确要「最近/本周」时（freshness 非空），
     * 上游给的发布日期会以 0.6~1.0 的系数压一下过期条目。这不是相关性打分——
     * 相关性仍然完全由上游决定，这里只处理「用户说了要看近期，那就别把三年前的旧文排第一」。
     */
    private List<SearchItem> dedupe(List<SearchItem> raw, int max, String freshness) {
        LocalDate today = LocalDate.now(ZONE);
        List<SearchItem> sorted = new ArrayList<>(raw);
        sorted.sort(Comparator
                .comparingDouble((SearchItem s) -> rankScore(s, freshness, today)).reversed()
                .thenComparing(Comparator.comparingInt(
                        (SearchItem s) -> providerRank(s.provider())).reversed()));

        Map<String, SearchItem> byTitle = new LinkedHashMap<>();
        for (SearchItem item : sorted) {
            if (item == null || item.title() == null || item.title().isBlank()) continue;
            String key = titleKey(item.title());
            SearchItem exist = byTitle.get(key);
            if (exist == null || len(item.snippet()) > len(exist.snippet())) {
                byTitle.put(key, item);
            }
        }
        List<SearchItem> out = new ArrayList<>(byTitle.values());
        return out.size() > max ? new ArrayList<>(out.subList(0, max)) : out;
    }

    /** 排序分 = 上游相关性 × 时新性系数。 */
    private static double rankScore(SearchItem item, String freshness, LocalDate today) {
        return item.relevance() * recencyFactor(item.publishedAt(), freshness, today);
    }

    /**
     * 时新性系数：落在用户要的时间窗内为 1.0，越界后随「超出倍数」平滑衰减，下限 0.6。
     *
     * 用连续公式而不是几档 if-else：年龄翻倍，系数就降一截，不会出现「第 30 天 1.0、第 31 天 0.7」
     * 这种断崖。下限留 0.6 是有意的——一条高度相关但稍旧的报道，仍然应该排在
     * 一条刚好新鲜却答非所问的结果前面，所以时新性只做微调，不能反客为主。
     */
    private static double recencyFactor(LocalDate publishedAt, String freshness, LocalDate today) {
        long window = windowDays(freshness);
        if (window <= 0 || publishedAt == null) return 1.0;
        long age = ChronoUnit.DAYS.between(publishedAt, today);
        if (age <= window) return 1.0;          // 窗内，含未来日期（定档/预告）
        double decay = (double) window / age;   // 0~1，越界越多越小
        return 0.6 + 0.4 * decay;
    }

    /** freshness 对应的「算新」窗口天数；不填或无法识别时返回 0，表示不做时新性调整。 */
    private static long windowDays(String freshness) {
        if (freshness == null) return 0;
        return switch (freshness.trim().toLowerCase(Locale.ROOT)) {
            case "day" -> 7;
            case "week" -> 14;
            case "month" -> 45;
            case "year" -> 400;
            default -> 0;
        };
    }

    /**
     * 标题归并键：去掉空白与标点后取前 20 字。
     *
     * 取前缀而不是全串，是为了合并**转载副本**——同一篇文章被网易/搜狐/17173 转发时，
     * 标题往往只在尾部多出「_腾讯新闻」「|动画片单|…」这类后缀，全串比对抓不到，
     * 结果 6 个位置里 4 个是同一篇。20 字足够区分不同影片（同名系列通常在第 15 字前后就分叉），
     * 又足以吸收后缀差异。这里不涉及任何相关性判断。
     */
    private static String titleKey(String title) {
        String s = title.replaceAll("[\\s\\p{Punct}、。，！？：；（）《》「」【】…—·]+", "");
        if (s.isEmpty()) return title.trim().toLowerCase(Locale.ROOT);
        return s.length() > 20 ? s.substring(0, 20) : s;
    }

    private static int len(String s) {
        return s == null ? 0 : s.length();
    }

    private ToolResult<String> render(SearchOutcome outcome) {
        return switch (outcome.status()) {
            case OK -> ToolResult.success(formatOk(outcome));
            case NO_RELEVANT -> ToolResult.success(formatEmpty(outcome));
            case PROVIDER_ERROR -> ToolResult.failure(formatProviderError(outcome));
        };
    }

    private String formatOk(SearchOutcome outcome) {
        StringBuilder sb = new StringBuilder();
        sb.append("🔎 网页结果 ").append(outcome.items().size())
                .append(" 条（检索词：").append(String.join(" / ", outcome.queries())).append("）\n\n");

        Map<SourceType, Integer> composition = new LinkedHashMap<>();
        int idx = 1;
        for (SearchItem item : outcome.items()) {
            SourceType type = SourceType.of(item.url());
            composition.merge(type, 1, Integer::sum);

            sb.append(idx++).append(". **").append(item.title()).append("**\n");
            if (item.snippet() != null && !item.snippet().isBlank()) {
                sb.append("   ").append(item.snippet()).append("\n");
            }
            sb.append("   🔗 ").append(item.url()).append("\n");
            sb.append("   · 来源 ").append(item.provider())
                    .append(" ｜ 类型：").append(type.label())
                    .append(" ｜ 站点：").append(SourceType.host(item.url())).append("\n\n");
        }

        sb.append("来源构成：").append(compositionText(composition)).append("\n");
        sb.append("—— 以上为原始检索结果，未做相关性筛选：请自行判断哪几条真正回答了用户问题，"
                + "不相关的直接忽略，不要因为列表里有无关条目就说「没查到」。\n");
        sb.append("类型是按域名判定的站点性质，不是内容正确性：政府机关 / 高校 / 科研文献可作结论依据，"
                + "百科可作背景，新闻媒体看具体媒体，自媒体与社区内容只作线索、需要另找来源确认。\n");
        sb.append("地区口径：结果可能来自任何地区，查到的是境外或其他地区的信息就照实说明地区，"
                + "不要因为本地查不到就认为不存在。\n");
        appendNotices(sb, outcome);
        return sb.toString();
    }

    /** 来源构成一行：「政府机关 3 · 新闻媒体 2」，让模型一眼看出「这批结果全是自媒体」。 */
    private static String compositionText(Map<SourceType, Integer> composition) {
        if (composition.isEmpty()) return "无";
        StringBuilder sb = new StringBuilder();
        for (SourceType type : SourceType.values()) {
            Integer n = composition.get(type);
            if (n == null || n == 0) continue;
            if (sb.length() > 0) sb.append(" · ");
            sb.append(type.label()).append(" ").append(n);
        }
        return sb.toString();
    }

    /** 把「站点限定未生效」这类影响结论有效性的提示单独突出，不与普通通道故障混在一起。 */
    private static void appendNotices(StringBuilder sb, SearchOutcome outcome) {
        Map<String, String> errors = outcome.providerErrors();
        if (errors.isEmpty()) return;

        String siteNote = errors.get("site-filter");
        if (siteNote != null) {
            sb.append("⚠️ ").append(siteNote).append("——本次结果**没有**按你指定的站点限定，"
                    + "回答时不要声称「已限定官方来源」。\n");
        }

        List<String> channelErrors = errors.keySet().stream()
                .filter(k -> !"site-filter".equals(k))
                .toList();
        if (!channelErrors.isEmpty()) {
            sb.append("（部分通道失败：").append(channelErrors).append("，结果可能不完整）\n");
        }
    }

    private String formatEmpty(SearchOutcome outcome) {
        StringBuilder sb = new StringBuilder();
        sb.append("⚠️ 检索通道正常，但「").append(outcome.queries().get(0)).append("」没有返回网页结果。\n\n");
        sb.append("**这不等于「没有这个信息」**，只是这次关键词没命中。\n");
        sb.append("建议：换成「主体 + 要查的属性」的短语重试，把机构名或官方字样写进词里往往更有效。\n");
        sb.append("如果刚才传了 freshness 或 sites / excludeSites，它们收窄了检索范围，"
                + "去掉这些条件再搜一次通常就有结果——「限定范围内没有」和「网上没有」是两件事。\n");
        appendNotices(sb, outcome);
        return sb.toString();
    }

    private String formatProviderError(SearchOutcome outcome) {
        return "🔌 网页检索通道全部失败 —— **这不是「没有相关信息」，是检索服务本身不可用**。\n"
                + "失败详情：" + outcome.providerErrors() + "\n"
                + "请如实告诉用户「检索服务暂时不可用，本次未能核实」，"
                + "不要据此断言某条信息不存在、未发生或没有相关消息。\n";
    }

    private void ensureReady() {
        if (providers == null) init();
    }

    private SearchOutcome cacheGet(String key) {
        return cache == null ? null : cache.get(key);
    }

    private void cachePut(String key, SearchOutcome outcome) {
        if (cache != null) cache.put(key, outcome);
    }

    private static int clamp(int value, int min, int max) {
        return Math.max(min, Math.min(max, value));
    }

    private static String brief(Exception e) {
        String msg = e.getMessage();
        if (msg == null || msg.isBlank()) msg = e.getClass().getSimpleName();
        return msg.length() > 120 ? msg.substring(0, 120) + "…" : msg;
    }

    /** 通道健康状态：连续失败次数 + 冷却截止时间（0 表示未冷却）。 */
    private record Breaker(int failures, long openUntil) {
    }
}
