package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * B站番剧数据源。
 *
 * <p>Bangumi（api.bgm.tv）在国内部分机房不可达，一旦不可达，用户输入正确番剧名也会
 * 完全匹配不上。B站番剧搜索支持中文、日文两种写法，且返回封面、集数、放送时间，
 * 因此作为备用源：优先用 Bangumi（别名与季数信息更全），失败时自动切换到这里。
 *
 * <p>返回的 JSON 会伪装成 Bangumi 的 subject 形状，交给同一套
 * {@link AnimeTitleMatcher} 打分，避免维护两套排序逻辑。
 */
@Component
public class BiliBiliAnimeSource {

    private static final Logger log = LoggerFactory.getLogger(BiliBiliAnimeSource.class);
    private static final String SEARCH_URL =
            "https://api.bilibili.com/x/web-interface/wbi/search/type?search_type=media_bangumi&keyword=%s&page=1";
    /** B站番剧 ID 偏移，避免与 Bangumi subjectId 混淆，同时保持 long 类型。 */
    static final long ID_OFFSET = 900_000_000L;

    private final RestClient client;
    private final JsonMapper json = JsonMapper.builder().build();

    public BiliBiliAnimeSource() {
        this(defaultClient());
    }

    BiliBiliAnimeSource(RestClient client) {
        this.client = client;
    }

    private static RestClient defaultClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(8000);
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent",
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36")
                .defaultHeader("Referer", "https://www.bilibili.com")
                .build();
    }

    /** 把 B站搜索结果转换成 Bangumi 形状的 data 数组。 */
    public JsonNode search(String keyword) {
        var root = json.createObjectNode();
        var data = root.putArray("data");
        if (keyword == null || keyword.isBlank()) return root;
        try {
            String encoded = URLEncoder.encode(keyword.trim(), StandardCharsets.UTF_8);
            JsonNode response = client.get()
                    .uri(String.format(SEARCH_URL, encoded))
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null || response.path("code").asInt(-1) != 0) {
                log.warn("Bilibili search rejected for {}: {}",
                        keyword, response == null ? "null" : response.path("message").asText(""));
                return root;
            }
            JsonNode results = response.path("data").path("result");
            if (!results.isArray()) return root;
            for (JsonNode item : results) {
                data.add(toSubject(item));
            }
            log.info("Bilibili search {} -> {} 条", keyword, data.size());
        } catch (RuntimeException ex) {
            log.warn("Bilibili search failed for {}: {}", keyword, ex.getMessage());
        }
        return root;
    }

    /** 把单条 B站结果转换成 Bangumi subject 形状。 */
    private JsonNode toSubject(JsonNode item) {
        var subject = json.createObjectNode();
        long mediaId = item.path("media_id").asLong(0);
        subject.put("id", ID_OFFSET + mediaId);
        subject.put("type", 2);
        // title 里带 <em> 高亮标签，去掉；org_title 是日文原名
        String cn = stripEm(item.path("title").asText(""));
        String jp = stripEm(item.path("org_title").asText(""));
        subject.put("name_cn", cn);
        subject.put("name", jp);
        subject.put("platform", mapPlatform(item.path("season_type_name").asText("")));
        subject.put("date", toDate(item.path("pub_date").asLong(0)));
        subject.put("eps", episodeCount(item));
        var images = subject.putObject("images");
        String cover = item.path("cover").asText("");
        // B站封面是 http，浏览器升级 https 时会被拦，统一改成 https
        images.put("large", cover.replace("http://", "https://"));
        images.put("common", cover.replace("http://", "https://"));

        var infobox = subject.putArray("infobox");
        if (!jp.isBlank()) {
            var aliasItem = infobox.addObject();
            aliasItem.put("key", "别名");
            var values = aliasItem.putArray("value");
            values.addObject().put("v", jp);
        }
        String styles = item.path("styles").asText("");
        if (!styles.isBlank()) {
            var tags = infobox.addObject();
            tags.put("key", "标签");
            tags.put("value", styles);
        }
        return subject;
    }

    private String stripEm(String value) {
        return value == null ? "" : value.replaceAll("</?em[^>]*>", "").trim();
    }

    /** B站 season_type_name → Bangumi platform 口径。 */
    private String mapPlatform(String seasonType) {
        if (seasonType == null || seasonType.isBlank()) return "TV";
        if (seasonType.contains("剧场") || seasonType.contains("电影")) return "剧场版";
        if (seasonType.contains("OVA") || seasonType.contains("OAD")) return "OVA";
        if (seasonType.contains("动态") || seasonType.contains("短片")) return "WEB";
        return "TV";
    }

    private String toDate(long epochSeconds) {
        if (epochSeconds <= 0) return "";
        try {
            return LocalDate.ofEpochDay(epochSeconds / 86400).toString();
        } catch (RuntimeException ex) {
            return "";
        }
    }

    /** B站结果不带总集数，用 episodes 数组长度推断。 */
    private int episodeCount(JsonNode item) {
        JsonNode episodes = item.path("episodes");
        if (episodes.isArray()) return episodes.size();
        int size = item.path("eps").asInt(0);
        return size > 0 ? size : item.path("ep_size").asInt(0);
    }

    /** 供服务层拼接候选时使用：把 B站 id 还原成 media_id。 */
    static long toBiliId(long subjectId) {
        return subjectId - ID_OFFSET;
    }

    static boolean isBiliId(long subjectId) {
        return subjectId >= ID_OFFSET;
    }

    /** 封面 https 化的通用工具，供服务层复用。 */
    static String httpsCover(String url) {
        return url == null ? null : url.replace("http://", "https://");
    }

    /** 把 B站 subject 形状还原成 Anime 模型。纯字段映射，与网络无关，因此是静态方法。 */
    public static Anime toAnime(JsonNode subject) {
        Anime anime = new Anime();
        String cn = subject.path("name_cn").asText("");
        String jp = subject.path("name").asText("");
        anime.setTitle(!cn.isBlank() ? cn : jp);
        anime.setType(subject.path("platform").asText("TV"));
        anime.setCoverUrl(httpsCover(subject.path("images").path("large").asText(null)));
        String date = subject.path("date").asText("");
        if (!date.isBlank()) {
            try {
                anime.setReleaseDate(LocalDate.parse(date));
            } catch (RuntimeException ignored) {
                // 日期格式异常时留空，不影响其余字段
            }
        }
        int eps = subject.path("eps").asInt(0);
        anime.setTotalEpisodes(eps > 0 ? eps : null);
        List<String> tags = new ArrayList<>();
        for (JsonNode item : subject.path("infobox")) {
            if ("标签".equals(item.path("key").asText(""))) {
                for (String tag : item.path("value").asText("").split("/")) {
                    if (!tag.isBlank()) tags.add(tag.trim());
                }
            }
        }
        anime.setTags(tags.isEmpty() ? null : String.join(", ", tags));
        return anime;
    }
}
