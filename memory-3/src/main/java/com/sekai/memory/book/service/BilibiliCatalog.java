package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * B站番剧本地索引。
 *
 * <p>线上环境 api.bgm.tv 不可达，B站的搜索接口又有反爬限制（需要 wbi 签名且召回不稳定），
 * 但 <b>番剧索引列表接口稳定可用</b>：按 type=1 分页，可完整拉到全站约 4300 部番剧，
 * 每条带中文标题、封面、集数。
 *
 * <p>因此这里把它做成<b>本地索引</b>：启动后异步拉全量、落盘到好读的 JSON，
 * 之后按名字匹配零网络依赖、零延迟。索引每天刷新一次，失败时沿用旧缓存。
 */
@Component
public class BilibiliCatalog {

    private static final Logger log = LoggerFactory.getLogger(BilibiliCatalog.class);
    private static final String LIST_URL =
            "https://api.bilibili.com/pgc/season/index/result"
                    + "?season_type=%d&type=1&order=3&sort=0&pagesize=50&page=%d";

    /**
     * 要收录的库存类型。
     *
     * <p>只收和「番剧回忆录」相关的三类：番剧、电影（剧场版）、国创。
     * 纪录片/电视剧/综艺与看番无关，收进来只会稀释匹配结果。
     * <ul>
     *   <li>1 = 番剧，约 4300 部</li>
     *   <li>2 = 电影 / 剧场版，约 4800 部（千与千寻、你的名字、声之形都在这里）</li>
     *   <li>4 = 国创，约 3200 部</li>
     * </ul>
     */
    private static final int[] SEASON_TYPES = {1, 2, 4};
    private static final Map<Integer, String> PLATFORM_BY_SEASON_TYPE = Map.of(
            1, "TV", 2, "剧场版", 4, "TV");
    /** 每种类型最多拉多少页；50/页，200 页足够覆盖任何一类。 */
    private static final int MAX_PAGES = 200;
    /** 索引有效期。 */
    private static final Duration TTL = Duration.ofHours(24);

    private final JsonMapper json = JsonMapper.builder().build();
    private final RestClient client;
    private final Path indexFile;

    /** 内存索引；volatile 保证刷新时的可见性。 */
    private volatile List<Entry> entries = List.of();
    private volatile Instant loadedAt = Instant.EPOCH;
    private final Object refreshLock = new Object();

    public record Entry(long seasonId, String title, String cover, String episodeText,
                        int episodes, String platform) {}

    public BilibiliCatalog() {
        this(defaultClient(), Path.of("data", "metadata", "bilibili-index.json"));
    }

    BilibiliCatalog(RestClient client, Path indexFile) {
        this.client = client;
        this.indexFile = indexFile;
        loadFromDisk();
    }

    private static RestClient defaultClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(15000);
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent",
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36")
                .defaultHeader("Referer", "https://www.bilibili.com")
                .build();
    }

    public boolean isReady() {
        return !entries.isEmpty();
    }

    public int size() {
        return entries.size();
    }

    public List<Entry> entries() {
        return entries;
    }

    /** 从磁盘加载已有的索引，避免每次启动都重新拉。 */
    private void loadFromDisk() {
        try {
            if (!Files.isRegularFile(indexFile)) return;
            JsonNode root = json.readTree(Files.readString(indexFile, StandardCharsets.UTF_8));
            List<Entry> loaded = new ArrayList<>();
            for (JsonNode item : root.path("entries")) {
                String platform = item.path("platform").asText("");
                loaded.add(new Entry(
                        item.path("seasonId").asLong(0),
                        item.path("title").asText(""),
                        item.path("cover").asText(""),
                        item.path("episodeText").asText(""),
                        item.path("episodes").asInt(0),
                        platform.isBlank() ? "TV" : platform));
            }
            if (!loaded.isEmpty()) {
                this.entries = List.copyOf(loaded);
                this.loadedAt = Instant.parse(root.path("loadedAt").asText(Instant.EPOCH.toString()));
                log.info("B站索引已从磁盘加载：{} 部（含剧场版）", loaded.size());
            }
        } catch (IOException | RuntimeException ex) {
            log.warn("读取 B站索引失败: {}", ex.getMessage());
        }
    }

    /** 索引太旧时刷新。返回是否刷新成功。 */
    public boolean refreshIfStale() {
        if (!entries.isEmpty() && Instant.now().isBefore(loadedAt.plus(TTL))) {
            return false;
        }
        return refresh();
    }

    /** 拉取全量索引（番剧 + 剧场版 + 国创）。失败时保留旧数据。 */
    public boolean refresh() {
        synchronized (refreshLock) {
            List<Entry> fetched = new ArrayList<>();
            java.util.Set<Long> seenIds = new java.util.HashSet<>();
            try {
                for (int seasonType : SEASON_TYPES) {
                    String platform = PLATFORM_BY_SEASON_TYPE.getOrDefault(seasonType, "TV");
                    int fetchedForType = 0;
                    for (int page = 1; page <= MAX_PAGES; page++) {
                        JsonNode data = fetchPage(seasonType, page);
                        JsonNode list = data.path("list");
                        if (!list.isArray() || list.isEmpty()) break;
                        for (JsonNode item : list) {
                            long seasonId = item.path("season_id").asLong(0);
                            String title = item.path("title").asText("");
                            if (seasonId <= 0 || title.isBlank()) continue;
                            // 不同类型间可能有重复条目，按 season_id 去重
                            if (!seenIds.add(seasonId)) continue;
                            // 电影类的 index_show 常常是「1部」或空，集数按 1 处理
                            int eps = parseEpisodes(item.path("index_show").asText(""));
                            if (eps <= 0 && "剧场版".equals(platform)) eps = 1;
                            fetched.add(new Entry(
                                    seasonId,
                                    title,
                                    item.path("cover").asText("").replace("http://", "https://"),
                                    item.path("index_show").asText(""),
                                    eps,
                                    platform));
                            fetchedForType++;
                        }
                        if (data.path("has_next").asInt(1) != 1) break;
                        Thread.sleep(300);
                    }
                    log.info("B站库存 season_type={} 拉取 {} 条", seasonType, fetchedForType);
                }
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                return false;
            } catch (RuntimeException ex) {
                log.warn("拉取 B站索引中断，已获取 {} 条: {}", fetched.size(), ex.getMessage());
            }
            if (fetched.isEmpty()) {
                log.warn("B站索引拉取为空，沿用旧数据（{} 部）", entries.size());
                return false;
            }
            // 拉到的比旧数据多才替换，避免偶尔半途失败把索引缩水
            if (fetched.size() < entries.size()) {
                log.info("本次只拉到 {} 条，少于现有 {} 条，保留旧索引", fetched.size(), entries.size());
                return false;
            }
            this.entries = List.copyOf(fetched);
            this.loadedAt = Instant.now();
            saveToDisk();
            long movies = fetched.stream().filter(e -> "剧场版".equals(e.platform())).count();
            log.info("B站索引刷新完成：{} 条（剧场版 {} 条）", fetched.size(), movies);
            return true;
        }
    }

    private JsonNode fetchPage(int seasonType, int page) {
        JsonNode root = client.get()
                .uri(String.format(LIST_URL, seasonType, page))
                .retrieve()
                .body(JsonNode.class);
        return root == null ? json.createObjectNode() : root.path("data");
    }

    /**
     * 「全26话」→ 26。
     *
     * <p>注意：剧场版的 index_show 是「2017年9月8日上映」，直接抓数字会把年份当集数。
     * 因此只认带「话/話/集」的量词形式，日期一律返回 0。
     */
    private int parseEpisodes(String indexShow) {
        if (indexShow == null || indexShow.isBlank()) return 0;
        if (indexShow.contains("上映") || indexShow.matches(".*\\d{4}\\s*年.*")) return 0;
        var matcher = java.util.regex.Pattern.compile("全?\\s*(\\d+)\\s*[话話集]").matcher(indexShow);
        return matcher.find() ? Integer.parseInt(matcher.group(1)) : 0;
    }

    private void saveToDisk() {
        try {
            if (indexFile.getParent() != null) Files.createDirectories(indexFile.getParent());
            var root = json.createObjectNode();
            root.put("loadedAt", loadedAt.toString());
            root.put("count", entries.size());
            var array = root.putArray("entries");
            for (Entry entry : entries) {
                var item = array.addObject();
                item.put("seasonId", entry.seasonId());
                item.put("title", entry.title());
                item.put("cover", entry.cover());
                item.put("episodeText", entry.episodeText());
                item.put("episodes", entry.episodes());
                item.put("platform", entry.platform());
            }
            Files.writeString(indexFile, root.toString(), StandardCharsets.UTF_8);
        } catch (IOException ex) {
            log.warn("保存 B站索引失败: {}", ex.getMessage());
        }
    }

    /** 把索引条目转成 Bangumi subject 形状，复用统一的打分逻辑。 */
    public JsonNode asSubject(Entry entry) {
        var subject = json.createObjectNode();
        subject.put("id", BiliBiliAnimeSource.ID_OFFSET + entry.seasonId());
        subject.put("type", 2);
        subject.put("name_cn", entry.title());
        subject.put("name", entry.title());
        // 剧场版必须真实标注，否则打分器会把「同名 TV」排在前面
        subject.put("platform", entry.platform().isBlank() ? "TV" : entry.platform());
        subject.put("eps", entry.episodes());
        var images = subject.putObject("images");
        images.put("large", entry.cover());
        images.put("common", entry.cover());
        if (!entry.episodeText().isBlank()) {
            var infobox = subject.putArray("infobox");
            var tags = infobox.addObject();
            tags.put("key", "标签");
            tags.put("value", entry.episodeText());
        }
        return subject;
    }

    /** 索引条目转 Anime 模型。 */
    public Anime toAnime(Entry entry) {
        Anime anime = new Anime();
        anime.setTitle(entry.title());
        anime.setType(entry.platform().isBlank() ? "TV" : entry.platform());
        anime.setCoverUrl(entry.cover());
        anime.setTotalEpisodes(entry.episodes() > 0 ? entry.episodes() : null);
        return anime;
    }
}
