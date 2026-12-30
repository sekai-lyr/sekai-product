package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 独立的参考资料目录；不接受聊天记录写入，也不依赖远端 embedding。
 *
 * <p>召回是三段式：标题命中 → 关键词双向命中（关键词包含问句里的词也算，解决「芙莉莲」这种简称）
 * → 中文二字片段覆盖度。索引与问句都会先做简繁折叠，避免「台北」查不到「臺北」。
 * 注入上下文时按段落节选，单篇不超过 1200 字，防止长篇指南撑爆提示词。
 */
@Service
public class AssistantKnowledgeService {
    private static final Set<String> STOP_WORDS = Set.of("no", "the", "of", "and", "to", "in", "wa", "wo");
    /** 关键词之间的分隔符，防止跨关键词拼出假命中。 */
    private static final char KEYWORD_SEPARATOR = '\u0001';
    private static final Pattern QUERY_RUN = Pattern.compile("[\\p{IsHan}]+|[a-z0-9]{2,}");
    private static final Pattern HAN_ONLY = Pattern.compile("[\\p{IsHan}]+");
    private static final int DEFAULT_LIMIT = 3;
    /** 单篇资料注入上限：长篇维基指南必须节选，否则一次就能塞进七万字符。 */
    private static final int EXCERPT_BUDGET = 1500;
    /**
     * 按域覆盖节选预算。动漫的合并文档（元数据 + AniList 简介与评分）整体很短，
     * 简介段多为英文、与中文问句没有二字重叠，按段择优会跳过它；预算放宽到 2600
     * 让简介随元数据一起进入上下文，模型可以自行翻译使用。
     */
    private static final Map<String, Integer> EXCERPT_BUDGETS = Map.of("anime", 2600);
    private static final int CONTEXT_BUDGET = 4200;

    public record Document(String id, String title, List<String> keywords, String content,
                           String source, String verifiedOn, String reviewStatus, String license) {}
    public record Hit(Document document, int score, List<String> matched) {}
    private record IndexedDocument(Document document, String foldedTitle, List<String> foldedKeywords,
                                   String keywordBlob, String foldedText) {}

    /** 三个域按需装载：启动时不读大语料，首次检索某助手时才装载该域并常驻。 */
    private static final List<String> DOMAINS = List.of("anime", "plant", "travel");
    private final Map<String, List<IndexedDocument>> libraries = new ConcurrentHashMap<>();
    private final String directory;
    /** 繁体字 → 简体字，用于把问句和索引折叠到同一套写法。 */
    private final Map<Character, Character> fold = loadFold();
    /** 商用模式下剔除非商用许可的语料（Plantfolio 是 CC BY-NC-SA）。 */
    private final Set<String> blockedLicenses;
    /** 可选语义重排；为空时检索完全走词法，行为与未引入时一致。 */
    private final KnowledgeReranker reranker;

    public AssistantKnowledgeService(@Value("${knowledge.directory:knowledge}") String directory) throws IOException {
        this(directory, "", (KnowledgeReranker) null);
    }

    public AssistantKnowledgeService(String directory, String blockedLicenses) throws IOException {
        this(directory, blockedLicenses, (KnowledgeReranker) null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public AssistantKnowledgeService(@Value("${knowledge.directory:knowledge}") String directory,
                                     @Value("${knowledge.blocked-licenses:}") String blockedLicenses,
                                     org.springframework.beans.factory.ObjectProvider<KnowledgeReranker> rerankers) throws IOException {
        this(directory, blockedLicenses, rerankers == null ? null : rerankers.getIfAvailable());
    }

    /** 供测试与内部装配使用；reranker 为空即纯词法检索。 */
    AssistantKnowledgeService(String directory, String blockedLicenses, KnowledgeReranker reranker) throws IOException {
        this.directory = directory;
        this.blockedLicenses = new HashSet<>();
        for (String license : blockedLicenses.split(",")) {
            if (!license.isBlank()) this.blockedLicenses.add(license.trim().toUpperCase(Locale.ROOT));
        }
        this.reranker = reranker;
    }

    private List<IndexedDocument> library(String assistant) {
        List<IndexedDocument> loaded = libraries.get(assistant);
        if (loaded != null) return loaded;
        synchronized (this) {
            return libraries.computeIfAbsent(assistant, this::loadLibrary);
        }
    }

    private List<IndexedDocument> loadLibrary(String assistant) {
        Map<String, Document> documents = new LinkedHashMap<>();
        try {
            for (Resource resource : new PathMatchingResourcePatternResolver()
                    .getResources("classpath*:knowledge/" + assistant + "/*.json")) {
                try (var input = resource.getInputStream()) {
                    load(documents, new String(input.readAllBytes(), StandardCharsets.UTF_8));
                }
            }
            Path external = Path.of(directory, assistant);
            if (Files.isDirectory(external)) {
                try (var paths = Files.list(external)) {
                    for (Path path : paths.filter(p -> p.toString().endsWith(".json")).sorted().toList()) {
                        load(documents, Files.readString(path));
                    }
                }
            }
        } catch (IOException error) {
            throw new java.io.UncheckedIOException("装载知识域失败：" + assistant, error);
        }
        mergeEnrichment(documents);
        return documents.values().stream().filter(this::allowed).map(this::index).toList();
    }

    /**
     * 外挂简介（id 以 anilist- 开头）按标题并进同名的元数据条目：
     * 否则同一部作品会以「元数据」和「剧情简介」两条身份同时占据 top3，把别的结果挤掉。
     */
    private void mergeEnrichment(Map<String, Document> documents) {
        Map<String, Document> byTitle = new HashMap<>();
        for (Document document : documents.values()) {
            if (document.id() != null && document.id().startsWith("anilist-")) continue;
            byTitle.putIfAbsent(normalize(document.title()), document);
        }
        Map<String, Document> updates = new LinkedHashMap<>();
        List<String> absorbed = new ArrayList<>();
        for (Document enrichment : documents.values()) {
            if (enrichment.id() == null || !enrichment.id().startsWith("anilist-")) continue;
            Document target = byTitle.get(normalize(enrichment.title()));
            if (target == null) continue;
            // 同一个目标可能被多条补充命中，合并到已有结果上而不是互相覆盖。
            Document base = updates.getOrDefault(target.id(), target);
            List<String> keywords = new ArrayList<>(base.keywords());
            for (String keyword : enrichment.keywords()) {
                if (!keywords.contains(keyword)) keywords.add(keyword);
            }
            // 补充块里与元数据重复的「作品/类型/标签」行不再拼接，否则篇幅翻倍、简介反而被节选挤掉。
            StringBuilder extra = new StringBuilder();
            for (String line : enrichment.content().split("\n")) {
                if (line.startsWith("AniList") || line.startsWith("简介") || line.startsWith("来源：")) {
                    extra.append(line).append('\n');
                }
            }
            updates.put(target.id(), new Document(base.id(), base.title(), keywords,
                    base.content() + "\n" + extra.toString().trim(), base.source(),
                    base.verifiedOn(), base.reviewStatus(), base.license()));
            absorbed.add(enrichment.id());
        }
        documents.putAll(updates);
        absorbed.forEach(documents::remove);
    }

    private boolean allowed(Document document) {
        if (blockedLicenses.isEmpty()) return true;
        String license = document.license();
        return license == null || !blockedLicenses.contains(license.trim().toUpperCase(Locale.ROOT));
    }

    private IndexedDocument index(Document document) {
        List<String> foldedKeywords = new ArrayList<>(document.keywords().size());
        StringBuilder blob = new StringBuilder();
        for (String keyword : document.keywords()) {
            String folded = normalize(keyword);
            if (folded.isBlank()) continue;
            foldedKeywords.add(folded);
            blob.append(KEYWORD_SEPARATOR).append(folded);
        }
        return new IndexedDocument(document, normalize(document.title()), foldedKeywords,
                blob.toString(), normalize(document.title() + " " + String.join(" ", document.keywords())
                + " " + document.content()));
    }

    private void load(Map<String, Document> documents, String json) {
        for (Document document : JSON.parseArray(json, Document.class)) {
            if (document.id() == null || document.title() == null || document.content() == null
                    || document.keywords() == null || document.source() == null || document.verifiedOn() == null) {
                throw new IllegalArgumentException("知识资料必须包含 id、title、keywords、content、source、verifiedOn");
            }
            documents.put(document.id(), document);
        }
    }

    public List<Hit> search(String assistant, String query) {
        return search(assistant, query, DEFAULT_LIMIT);
    }

    public List<Hit> search(String assistant, String query, int limit) {
        if (query == null || query.isBlank() || !DOMAINS.contains(assistant)) return List.of();
        String normalized = normalize(query);
        List<String> runs = runs(normalized);
        Set<String> terms = terms(normalized);
        List<Hit> hits = new ArrayList<>(library(assistant).stream()
                .map(doc -> score(doc, normalized, runs, terms))
                .filter(Objects::nonNull)
                .sorted(Comparator.comparingInt(Hit::score).reversed())
                .toList());
        // 已经有了标题级强命中时，把远低于首条的条目当噪声丢掉，别让它们挤占注入预算。
        if (!hits.isEmpty() && hits.get(0).score() >= 50) {
            int floor = (int) Math.max(18, hits.get(0).score() * 0.2);
            hits.removeIf(hit -> hit.score() < floor);
        }
        if (reranker != null && hits.size() > 1 && reranker.available()) {
            int head = Math.min(hits.size(), 12);   // 只重排前 12 条，避免给全库候选算向量
            List<Hit> reranked = new ArrayList<>(reranker.rerank(query, hits.subList(0, head)));
            reranked.addAll(hits.subList(head, hits.size()));
            hits = reranked;
        }
        return hits.stream().limit(Math.max(1, limit)).toList();
    }

    private Hit score(IndexedDocument indexed, String query, List<String> runs, Set<String> terms) {
        Document doc = indexed.document();
        List<String> matched = new ArrayList<>(4);
        int score = 0;
        if (indexed.foldedTitle().length() > 1 && query.contains(indexed.foldedTitle())) {
            score += 100;
            matched.add("title:" + doc.title());
        }

        int exact = 0;
        for (String keyword : indexed.foldedKeywords()) {
            if (keyword.length() < 2 || STOP_WORDS.contains(keyword)) continue;
            if (containsKeyword(query, keyword)) {
                exact++;
                if (matched.size() < 3) matched.add("keyword:" + keyword);
            }
        }
        score += Math.min(exact, 3) * 12;

        // 反向：问句里的词被某条关键词包含，解决「芙莉莲」这类简称与别名。
        int alias = 0;
        for (String run : runs) {
            if (containsKeyword(query, run)) continue;            // 已按精确关键词计分
            if (indexed.keywordBlob().indexOf(run) < 0) continue;  // 没有任何关键词包含它
            alias++;
            if (matched.size() < 5) matched.add("alias:" + run);
        }
        score += Math.min(alias, 2) * 6;

        int hits = 0;
        for (String term : terms) {
            if (indexed.foldedText().contains(term)) {
                hits++;
                if (matched.size() < 6) matched.add("term:" + term);
            }
        }
        double coverage = terms.isEmpty() ? 0 : (double) hits / terms.size();
        score += Math.min(hits, 12) + (int) Math.round(coverage * 20);

        // 阈值：要么有标题/关键词级证据，要么多个片段共同命中且覆盖度过半，避免长文档的零散字面噪声。
        boolean strong = score >= 18 || (exact + alias > 0 && hits >= 2);
        boolean broad = hits >= 2 && coverage >= 0.5;
        return strong || broad ? new Hit(doc, score, List.copyOf(matched)) : null;
    }

    /** 关键词必须整体出现在问句里，且两侧不能紧贴其它字母数字（避免 ri 命中 Frieren）。 */
    private boolean containsKeyword(String query, String keyword) {
        int position = query.indexOf(keyword);
        while (position >= 0) {
            int end = position + keyword.length();
            boolean left = position == 0 || !asciiWord(keyword.charAt(0)) || !asciiWord(query.charAt(position - 1));
            boolean right = end == query.length() || !asciiWord(keyword.charAt(keyword.length() - 1)) || !asciiWord(query.charAt(end));
            if (left && right) return true;
            position = query.indexOf(keyword, position + 1);
        }
        return false;
    }

    private boolean asciiWord(char value) {
        return value >= 'a' && value <= 'z' || value >= '0' && value <= '9';
    }

    /** 问句里可用来反向匹配关键词的片段：中文整段（长度 ≥2）与英文词（长度 ≥3）。 */
    private List<String> runs(String query) {
        List<String> result = new ArrayList<>(4);
        Matcher matcher = QUERY_RUN.matcher(query);
        while (matcher.find()) {
            String run = matcher.group();
            if (HAN_ONLY.matcher(run).matches()) {
                if (run.length() >= 2) result.add(run);
            } else if (run.length() >= 3 && !STOP_WORDS.contains(run)) {
                result.add(run);
            }
        }
        return result;
    }

    private Set<String> terms(String query) {
        Set<String> result = new LinkedHashSet<>();
        Matcher matcher = QUERY_RUN.matcher(query);
        while (matcher.find()) {
            String word = matcher.group();
            if (HAN_ONLY.matcher(word).matches()) {
                for (int i = 0; i < word.length() - 1; i++) result.add(word.substring(i, i + 2));
            } else if (!STOP_WORDS.contains(word)) {
                result.add(word);
            }
        }
        return result;
    }

    public String context(String assistant, String query) {
        List<Hit> hits = search(assistant, query);
        if (hits.isEmpty()) return "独立资料库没有匹配条目；不能用会话记录或模型常识冒充资料库结果。";
        Set<String> terms = terms(normalize(query));
        StringBuilder result = new StringBuilder("独立资料库检索结果（离线参考摘要，不代表实时信息；回答保留来源）：\n");
        int remaining = CONTEXT_BUDGET;
        for (Hit hit : hits) {
            Document doc = hit.document();
            String excerpt = excerpt(doc, terms,
                    Math.min(EXCERPT_BUDGETS.getOrDefault(assistant, EXCERPT_BUDGET), remaining));
            if (excerpt.isBlank()) continue;
            remaining -= excerpt.length();
            result.append("\n[").append(doc.title()).append("](").append(doc.source()).append(")\n")
                    .append("community-import".equals(doc.reviewStatus()) ? "导入日期（未逐条核验）：" : "核验日期：")
                    .append(doc.verifiedOn())
                    .append(doc.license() == null || doc.license().isBlank() ? "" : "；许可：" + doc.license())
                    .append("\n").append(excerpt).append("\n");
            if (remaining <= 200) break;
        }
        return result.toString();
    }

    /** 长文档按段落挑与问句最相关的一段，再向两侧扩展到字数上限。 */
    private String excerpt(Document doc, Set<String> terms, int budget) {
        String content = doc.content();
        if (content.length() <= budget) return content;
        String[] paragraphs = content.split("\n");
        int best = -1;
        int bestScore = -1;
        for (int i = 0; i < paragraphs.length; i++) {
            String folded = normalize(paragraphs[i]);
            if (folded.isBlank()) continue;
            int matched = 0;
            for (String term : terms) if (folded.contains(term)) matched++;
            if (matched > bestScore) {
                bestScore = matched;
                best = i;
            }
        }
        if (best < 0) return content.substring(0, budget) + "…";
        int from = best;
        int to = best;
        int used = paragraphs[best].length();
        while (true) {
            boolean grown = false;
            if (from > 0 && used + paragraphs[from - 1].length() + 1 <= budget) {
                from--;
                used += paragraphs[from].length() + 1;
                grown = true;
            }
            if (to < paragraphs.length - 1 && used + paragraphs[to + 1].length() + 1 <= budget) {
                to++;
                used += paragraphs[to].length() + 1;
                grown = true;
            }
            if (!grown) break;
        }
        String joined = String.join("\n", Arrays.copyOfRange(paragraphs, from, to + 1)).trim();
        if (joined.length() > budget) joined = joined.substring(0, budget).trim();
        return (from > 0 ? "…" : "") + joined + (to < paragraphs.length - 1 ? "…" : "");
    }

    /** 折叠到简体小写；不含繁体字时原样返回，避免给简体语料多复制一份文本。 */
    private String normalize(String text) {
        if (text == null) return "";
        boolean needed = false;
        for (int i = 0; i < text.length() && !needed; i++) needed = fold.containsKey(text.charAt(i));
        String folded = text;
        if (needed) {
            char[] chars = text.toCharArray();
            for (int i = 0; i < chars.length; i++) {
                Character simplified = fold.get(chars[i]);
                if (simplified != null) chars[i] = simplified;
            }
            folded = new String(chars);
        }
        return folded.toLowerCase(Locale.ROOT);
    }

    private static Map<Character, Character> loadFold() {
        Map<Character, Character> table = new HashMap<>(4096);
        try (InputStream input = AssistantKnowledgeService.class.getResourceAsStream("/knowledge/simplified-fold.tsv")) {
            if (input == null) return table;
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (line.length() >= 3 && line.charAt(1) == '\t') table.put(line.charAt(0), line.charAt(2));
                }
            }
        } catch (IOException ignored) {
            // 字表缺失只降级为不做简繁折叠，不影响其它检索能力。
        }
        return table;
    }

    public Map<String, Integer> counts() {
        Map<String, Integer> result = new LinkedHashMap<>();
        DOMAINS.forEach(name -> result.put(name, library(name).size()));
        return result;
    }
}
