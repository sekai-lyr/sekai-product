package com.sekai.memory.book.service;

import tools.jackson.databind.JsonNode;
import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.LocalDate;
import java.time.Duration;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.io.IOException;
import java.util.HexFormat;
import tools.jackson.databind.json.JsonMapper;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.HttpServerErrorException;
import java.net.URI;
import java.net.Proxy;
import java.net.InetSocketAddress;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

@Service
public class MetadataEnrichmentService {

    private static final String API_BASE_URL = "https://api.bgm.tv";
    private static final Logger log = LoggerFactory.getLogger(MetadataEnrichmentService.class);
    private final RestClient client;
    private final Path animeCacheDirectory;
    private final JsonMapper json = JsonMapper.builder().build();
    /** 备用源：Bangumi 不可达时，B站能覆盖中文搜索。 */
    private final BiliBiliAnimeSource biliBiliSource;
    /** 本地 B站番剧索引：全站约 4300 部，零网络依赖。 */
    private final BilibiliCatalog catalog;
    /** AniList：收录最全，补齐 B站没上架的作品（如进击的巨人、无职转生）。 */
    private final AniListAnimeSource aniListSource;

    /** Bangumi 连续失败的次数与熔断截止时间。线上它长期不可达，熔断能省掉每次 5 秒空等。 */
    private final java.util.concurrent.atomic.AtomicInteger bangumiFailures =
            new java.util.concurrent.atomic.AtomicInteger(0);
    private volatile long bangumiBlockedUntil = 0L;
    /** 连续失败多少次后熔断（首次失败即熔断：这台服务器上它从来没成功过）。 */
    private static final int FAILURE_THRESHOLD = 1;
    /** 熔断时长：期间完全跳过 Bangumi，避免每部番剧都白等超时。 */
    private static final long BLOCK_MILLIS = java.time.Duration.ofMinutes(30).toMillis();

    @org.springframework.beans.factory.annotation.Autowired
    public MetadataEnrichmentService(BiliBiliAnimeSource biliBiliSource, BilibiliCatalog catalog,
                                     AniListAnimeSource aniListSource) {
        this(defaultClient(), Path.of("data", "metadata", "anime"), biliBiliSource, catalog, aniListSource);
    }

    /** 无 Spring 环境（命令行、测试直接 new）时的兜底构造。 */
    static MetadataEnrichmentService standalone() {
        return new MetadataEnrichmentService(defaultClient(),
                Path.of("data", "metadata", "anime"),
                new BiliBiliAnimeSource(), new BilibiliCatalog(), new AniListAnimeSource());
    }

    private static RestClient defaultClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        String proxyUrl = System.getenv("HTTPS_PROXY");
        if (proxyUrl != null && !proxyUrl.isBlank()) {
            URI proxy = URI.create(proxyUrl);
            if ("http".equalsIgnoreCase(proxy.getScheme()) && proxy.getHost() != null) {
                requestFactory.setProxy(new Proxy(Proxy.Type.HTTP,
                        new InetSocketAddress(proxy.getHost(), proxy.getPort() > 0 ? proxy.getPort() : 80)));
            }
        }
        // 超时设短：这台服务器访问 api.bgm.tv 基本都会超时，
        // 每次等待 5 秒以上会让「添加番剧」明显卡顿，3 秒足够判断可达性。
        requestFactory.setConnectTimeout(3000);
        requestFactory.setReadTimeout(8000);
        return RestClient.builder()
                .baseUrl(API_BASE_URL)
                .requestFactory(requestFactory)
                .defaultHeader("User-Agent", "SekaiMemoryBook/1.0 (personal anime archive)")
                .build();
    }

    /**
     * 仅供单元测试：只测 Bangumi 链路时传入 null，避免真实访问 B站。
     * 生产构造器会自动装配 B站备用源。
     */
    MetadataEnrichmentService(RestClient client) {
        this(client, null, null, null, null);
    }

    MetadataEnrichmentService(RestClient client, Path cacheDirectory) {
        this(client, cacheDirectory, null, null, null);
    }

    MetadataEnrichmentService(RestClient client, Path cacheDirectory, BiliBiliAnimeSource biliBiliSource) {
        this(client, cacheDirectory, biliBiliSource, null, null);
    }

    MetadataEnrichmentService(RestClient client, Path cacheDirectory,
                              BiliBiliAnimeSource biliBiliSource, BilibiliCatalog catalog) {
        this(client, cacheDirectory, biliBiliSource, catalog, null);
    }

    MetadataEnrichmentService(RestClient client, Path cacheDirectory,
                              BiliBiliAnimeSource biliBiliSource, BilibiliCatalog catalog,
                              AniListAnimeSource aniListSource) {
        this.client = client;
        this.animeCacheDirectory = cacheDirectory;
        this.biliBiliSource = biliBiliSource;
        this.catalog = catalog;
        this.aniListSource = aniListSource;
    }

    public record Candidate(long subjectId, String originalTitle, Anime anime, String matchReason) {}
    public record AnimeSearch(List<Candidate> candidates, Long recommendedSubjectId) {}

    public boolean enrichAnime(Anime anime) {
        return enrichAnime(anime, null);
    }

    public boolean enrichAnime(Anime anime, Long subjectId) {
        if (anime == null || isBlank(anime.getTitle())) {
            return false;
        }
        try {
            Anime found = subjectId == null ? lookupAnime(anime.getTitle()) : lookupAnimeSubject(subjectId);
            if (found == null) {
                applyAnimeDefaults(anime);
                return false;
            }
            anime.setTitle(found.getTitle());
            if (isBlank(anime.getType())) anime.setType(found.getType());
            if (isBlank(anime.getCoverUrl())) anime.setCoverUrl(found.getCoverUrl());
            if (anime.getReleaseDate() == null) anime.setReleaseDate(found.getReleaseDate());
            if (anime.getTotalEpisodes() == null) anime.setTotalEpisodes(found.getTotalEpisodes());
            if (isBlank(anime.getTags())) anime.setTags(found.getTags());
            applyAnimeDefaults(anime);
            return true;
        } catch (RuntimeException ex) {
            log.warn("Anime metadata lookup failed for {}: {}", anime.getTitle(), ex.getMessage());
            applyAnimeDefaults(anime);
            return false;
        }
    }

    public AnimeSearch searchAnime(String title) {
        if (isBlank(title)) return new AnimeSearch(List.of(), null);
        String term = AnimeTitleMatcher.searchTerm(title.trim());
        if (term.isBlank()) return new AnimeSearch(List.of(), null);

        var combined = json.createObjectNode();
        var data = combined.putArray("data");
        var seen = new java.util.HashSet<Long>();

        // 主源：Bangumi。国内机房长期不可达，连续失败就熔断，避免每次都白等超时。
        JsonNode result = null;
        RuntimeException bangumiFailure = null;
        boolean bangumiUsable = System.currentTimeMillis() >= bangumiBlockedUntil;
        if (bangumiUsable) {
            try {
                result = cachedAnimeResponse("search-v2:" + term, () -> search("/v0/search/subjects?limit=20", Map.of(
                        "keyword", term, "sort", "match", "filter", Map.of("type", List.of(2)))));
                for (JsonNode subject : result.path("data")) {
                    long id = subject.path("id").asLong(0);
                    // 没有 id 的条目无法去重，直接保留，让打分器按名称判断
                    if (id <= 0 || seen.add(id)) data.add(subject);
                }
                bangumiFailures.set(0);
            } catch (RuntimeException ex) {
                bangumiFailure = ex;
                int failures = bangumiFailures.incrementAndGet();
                if (failures >= FAILURE_THRESHOLD) {
                    bangumiBlockedUntil = System.currentTimeMillis() + BLOCK_MILLIS;
                    log.warn("Bangumi 连续 {} 次不可达，熔断 {} 分钟，期间只走本地方案: {}",
                            failures, BLOCK_MILLIS / 60000, ex.getMessage());
                } else {
                    log.warn("Bangumi 第 {} 次不可达（阈值 {}）: {}", failures, FAILURE_THRESHOLD, ex.getMessage());
                }
            }
        }

        List<AnimeTitleMatcher.Match> matches = AnimeTitleMatcher.rank(combined, title);

        // 主源没命中：先查本地 B站索引（最稳）
        if (!AnimeTitleMatcher.confident(matches, title)) {
            appendCatalog(combined, title, seen);
            matches = AnimeTitleMatcher.rank(combined, title);
        }
        // 再补 B站在线搜索（覆盖索引里没有的新番）
        if (!AnimeTitleMatcher.confident(matches, title)) {
            appendBilibili(combined, title, seen);
            matches = AnimeTitleMatcher.rank(combined, title);
        }
        // 最后补 AniList：收录全，能补上 B站没引进的作品
        if (!AnimeTitleMatcher.confident(matches, title)) {
            appendAniListSmart(combined, title, seen);
            matches = AnimeTitleMatcher.rank(combined, title);
        }

        // 仍未命中的，用去掉副标题的主标题、别名译名再试
        if (!AnimeTitleMatcher.confident(matches, title)) {
            String main = AnimeTitleMatcher.mainTitle(title);
            java.util.List<String> retryTerms = new java.util.ArrayList<>();
            if (!main.isBlank() && !main.equals(term)) retryTerms.add(main);
            for (String fallback : AnimeTitleMatcher.fallbackTerms(title)) {
                if (!fallback.equals(term) && !retryTerms.contains(fallback)) retryTerms.add(fallback);
            }
            for (String fallback : retryTerms) {
                appendCatalog(combined, fallback, seen);
                appendAniListSmart(combined, fallback, seen);
                // Bangumi 已熔断时直接跳过，不再白等超时
                if (System.currentTimeMillis() >= bangumiBlockedUntil) {
                    try {
                        JsonNode extra = cachedAnimeResponse("search-v2:" + fallback, () -> search("/v0/search/subjects?limit=20", Map.of(
                                "keyword", fallback, "sort", "match", "filter", Map.of("type", List.of(2)))));
                        for (JsonNode subject : extra.path("data")) {
                            long id = subject.path("id").asLong(0);
                            if (id <= 0 || seen.add(id)) data.add(subject);
                        }
                        bangumiFailures.set(0);
                    } catch (RuntimeException ex) {
                        if (bangumiFailure == null) bangumiFailure = ex;
                        int failures = bangumiFailures.incrementAndGet();
                        if (failures >= FAILURE_THRESHOLD) {
                            bangumiBlockedUntil = System.currentTimeMillis() + BLOCK_MILLIS;
                            log.warn("Bangumi 兜底也失败，熔断 {} 分钟: {}", BLOCK_MILLIS / 60000, ex.getMessage());
                        }
                    }
                }
                matches = AnimeTitleMatcher.rank(combined, title);
                if (AnimeTitleMatcher.confident(matches, title)) break;
            }
        }

        // 两个源都没拿到任何数据，且主源是网络错误：向上抛出，让前端提示「资料源连接失败」
        if (data.isEmpty() && bangumiFailure != null) {
            throw bangumiFailure;
        }

        List<Candidate> candidates = matches.stream().map(match -> {
            JsonNode subject = match.subject();
            long id = subject.path("id").asLong();
            if (id > 0 && !BiliBiliAnimeSource.isBiliId(id)) {
                writeAnimeCache(animeCacheFile("subject:" + id), subject);
            }
            return new Candidate(id, subject.path("name").asText(""), animeFromSubject(subject), match.reason());
        }).toList();
        Long recommended = AnimeTitleMatcher.confident(matches, title) ? candidates.getFirst().subjectId() : null;
        return new AnimeSearch(candidates, recommended);
    }

    /** 把 B站搜索结果追加进合并后的 data 数组，按 id 去重。 */
    private void appendBilibili(tools.jackson.databind.node.ObjectNode combined,
                                String keyword, java.util.Set<Long> seen) {
        if (biliBiliSource == null) return;
        try {
            JsonNode bili = biliBiliSource.search(keyword);
            var data = (tools.jackson.databind.node.ArrayNode) combined.path("data");
            for (JsonNode subject : bili.path("data")) {
                if (seen.add(subject.path("id").asLong())) {
                    data.add(subject);
                }
            }
        } catch (RuntimeException ex) {
            log.warn("Bilibili fallback failed for {}: {}", keyword, ex.getMessage());
        }
    }

    /** 追加 AniList 结果。AniList 收录最全，能补上 B站没引进的作品。 */
    private void appendAniList(tools.jackson.databind.node.ObjectNode combined,
                               String keyword, java.util.Set<Long> seen) {
        if (aniListSource == null) return;
        try {
            JsonNode result = aniListSource.search(keyword);
            var data = (tools.jackson.databind.node.ArrayNode) combined.path("data");
            for (JsonNode subject : result.path("data")) {
                if (seen.add(subject.path("id").asLong())) {
                    data.add(subject);
                }
            }
        } catch (RuntimeException ex) {
            log.warn("AniList 兜底失败 {}: {}", keyword, ex.getMessage());
        }
    }

    /**
     * AniList 对带副标题 / 季数的中文查询经常返回 0 条（它的检索是全文匹配，
     * 多出来的修饰词会把结果全部滤掉）。先剥成主标题再查，命中率明显更高。
     */
    private void appendAniListSmart(tools.jackson.databind.node.ObjectNode combined,
                                    String keyword, java.util.Set<Long> seen) {
        if (aniListSource == null) return;
        String main = AnimeTitleMatcher.mainTitle(keyword);
        String normalizedMain = AnimeTitleMatcher.normalize(main);
        String normalizedFull = AnimeTitleMatcher.normalize(AnimeTitleMatcher.searchTerm(keyword));
        // 主标题和完整查询不同，说明带副标题/季数，先试主标题
        if (!main.isBlank() && !normalizedMain.equals(normalizedFull)) {
            appendAniList(combined, main, seen);
        }
        appendAniList(combined, keyword, seen);
    }

    /**
     * 从本地 B站索引里按名字挑候选。
     *
     * <p>本地索引覆盖全站约 4300 部番剧，零网络依赖，是 Bangumi 不可达时最稳定的来源。
     * 只取可能相关的条目（互相包含或前缀相同），再交给统一打分器排序，避免把
     * 四千条全部塞进打分流程。
     */
    private void appendCatalog(tools.jackson.databind.node.ObjectNode combined,
                               String keyword, java.util.Set<Long> seen) {
        if (catalog == null || !catalog.isReady()) return;
        String query = AnimeTitleMatcher.normalize(AnimeTitleMatcher.searchTerm(keyword));
        if (query.length() < 2) return;
        String mainQuery = AnimeTitleMatcher.normalize(AnimeTitleMatcher.mainTitle(keyword));

        var data = (tools.jackson.databind.node.ArrayNode) combined.path("data");
        int added = 0;
        for (BilibiliCatalog.Entry entry : catalog.entries()) {
            String title = AnimeTitleMatcher.normalize(entry.title());
            if (title.isBlank()) continue;
            // 粗筛：主标题或完整标题有一方包含另一方，才进入精细打分
            boolean related = title.contains(query) || query.contains(title)
                    || (!mainQuery.isBlank() && (title.contains(mainQuery) || mainQuery.contains(title)));
            if (!related) continue;
            long id = BiliBiliAnimeSource.ID_OFFSET + entry.seasonId();
            if (!seen.add(id)) continue;
            data.add(catalog.asSubject(entry));
            if (++added >= 40) break; // 控制在 40 条以内，避免打分开销过大
        }
        if (added > 0) log.info("本地 B站索引命中 {} 条候选：{}", added, keyword);
    }

    public Anime lookupAnime(String title) {
        AnimeSearch result = searchAnime(title);
        return result.recommendedSubjectId() == null ? null : result.candidates().getFirst().anime();
    }

    public Anime lookupAnimeSubject(long id) {
        if (id <= 0) return null;
        JsonNode subject = cachedAnimeResponse("subject:" + id,
                () -> client.get().uri("/v0/subjects/{id}", id).retrieve().body(JsonNode.class));
        return subject != null && subject.path("type").asInt(2) == 2 ? animeFromSubject(subject) : null;
    }

    private Anime animeFromSubject(JsonNode subject) {
        long id = subject.path("id").asLong(0);
        if (AniListAnimeSource.isAniListId(id)) {
            return AniListAnimeSource.toAnime(subject);
        }
        // B站来源的条目字段口径不同，交给它自己解析
        if (BiliBiliAnimeSource.isBiliId(id)) {
            return BiliBiliAnimeSource.toAnime(subject);
        }
        Anime anime = new Anime();        anime.setTitle(firstNonBlank(subject.path("name_cn").asText(), subject.path("name").asText()));
        anime.setType(textOrNull(subject, "platform"));
        anime.setCoverUrl(image(subject, "large"));
        anime.setReleaseDate(parseDate(textOrNull(subject, "date")));
        int episodes = subject.path("eps").asInt(0);
        if (episodes <= 0) episodes = subject.path("total_episodes").asInt(0);
        anime.setTotalEpisodes(episodes > 0 ? episodes : null);
        anime.setTags(topTags(subject.path("tags"), 5));
        return anime;
    }

    private JsonNode cachedAnimeResponse(String key, Supplier<JsonNode> request) {
        Path cacheFile = animeCacheFile(key);
        JsonNode cached = readAnimeCache(cacheFile);
        if (cached != null) {
            try {
                if (Files.getLastModifiedTime(cacheFile).toMillis() > System.currentTimeMillis() - Duration.ofHours(6).toMillis()) {
                    return cached;
                }
            } catch (IOException ex) {
                log.debug("Cannot read anime cache timestamp", ex);
            }
        }
        // 重试一次：偶发超时能自愈；长期不可达由外层熔断兜住，不会每次都白等。
        for (int attempt = 0; attempt < 2; attempt++) {
            try {
                JsonNode result = request.get();
                if (result != null) writeAnimeCache(cacheFile, result);
                return result == null ? json.createObjectNode() : result;
            } catch (ResourceAccessException | HttpServerErrorException ex) {
                log.warn("Anime metadata request attempt {} failed for {}: {}", attempt + 1, key, ex.getMessage());
                if (attempt == 1) {
                    if (cached != null) return cached;
                    throw ex;
                }
            }
        }
        return null;
    }

    private void writeAnimeCache(Path file, JsonNode value) {
        if (file == null) return;
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, value.toString(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            log.warn("Cannot save anime metadata cache: {}", ex.getMessage());
        }
    }

    private Path animeCacheFile(String title) {
        if (animeCacheDirectory == null) return null;
        try {
            String key = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(normalizeTitle(title).getBytes(StandardCharsets.UTF_8)));
            return animeCacheDirectory.resolve(key + ".json");
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private JsonNode readAnimeCache(Path file) {
        if (file == null || !Files.isRegularFile(file)) return null;
        try {
            return json.readTree(Files.readString(file, StandardCharsets.UTF_8));
        } catch (IOException | RuntimeException ex) {
            log.warn("Cannot read anime metadata cache: {}", ex.getMessage());
            return null;
        }
    }

    public boolean enrichCharacter(CharacterFavorite character, List<Anime> animeLibrary) {
        if (character == null || isBlank(character.getCharacterName())) {
            return false;
        }
        try {
            JsonNode result = search("/v0/search/characters?limit=1", Map.of("keyword", character.getCharacterName().trim()));
            JsonNode found = firstResult(result);
            if (found == null) {
                return false;
            }
            character.setCharacterName(characterChineseName(found, character.getCharacterName()));
            character.setImageUrl(image(found, "large"));
            Long characterId = found.path("id").canConvertToLong() ? found.path("id").longValue() : null;
            if (character.getAnimeId() == null && characterId != null) {
                character.setAnimeId(findOwnedAnime(characterId, animeLibrary));
            }
            return true;
        } catch (RuntimeException ex) {
            return false;
        }
    }

    private JsonNode search(String path, Map<String, ?> body) {
        return client.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(JsonNode.class);
    }

    private Long findOwnedAnime(long characterId, List<Anime> animeLibrary) {
        if (animeLibrary == null || animeLibrary.isEmpty()) {
            return null;
        }
        JsonNode related = client.get().uri("/v0/characters/{id}/subjects", characterId).retrieve().body(JsonNode.class);
        if (related == null || !related.isArray()) {
            return null;
        }
        for (JsonNode subject : related) {
            String remoteTitle = firstNonBlank(subject.path("name_cn").asText(), subject.path("name").asText());
            for (Anime anime : animeLibrary) {
                if (anime.getTitle() != null && remoteTitle != null
                        && normalizeTitle(anime.getTitle()).equals(normalizeTitle(remoteTitle))) {
                    return anime.getId();
                }
            }
        }
        return null;
    }

    private void applyAnimeDefaults(Anime anime) {
        if (isBlank(anime.getStatus())) {
            anime.setStatus("未标记");
        }
    }

    private JsonNode firstResult(JsonNode result) {
        if (result == null || !result.path("data").isArray() || result.path("data").isEmpty()) {
            return null;
        }
        return result.path("data").get(0);
    }

    private String characterChineseName(JsonNode character, String fallback) {
        for (JsonNode item : character.path("infobox")) {
            if ("简体中文名".equals(item.path("key").asText())) {
                return firstNonBlank(item.path("value").asText(), fallback);
            }
        }
        return firstNonBlank(character.path("name").asText(), fallback);
    }

    private String topTags(JsonNode tags, int limit) {
        if (!tags.isArray()) {
            return null;
        }
        List<String> names = new ArrayList<>();
        for (JsonNode tag : tags) {
            String name = tag.path("name").asText();
            if (!isBlank(name)) {
                names.add(name);
            }
            if (names.size() == limit) {
                break;
            }
        }
        return names.isEmpty() ? null : String.join(", ", names);
    }

    private String image(JsonNode node, String size) {
        return firstNonBlank(node.path("images").path(size).asText(), node.path("image").asText());
    }

    private LocalDate parseDate(String value) {
        try {
            return isBlank(value) ? null : LocalDate.parse(value);
        } catch (RuntimeException ex) {
            return null;
        }
    }

    private String textOrNull(JsonNode node, String field) {
        return firstNonBlank(node.path(field).asText());
    }

    private String normalizeTitle(String value) {
        return value.replaceAll("[\\s·・:：!！?？\\-—_]", "").toLowerCase();
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (!isBlank(value)) {
                return value.trim();
            }
        }
        return null;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
