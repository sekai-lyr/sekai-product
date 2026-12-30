package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * AniList 数据源（GraphQL）。
 *
 * <p>B站番剧库不含全部作品（如《进击的巨人》《无职转生》就没上架），单靠它必然漏。
 * AniList 收录全、且支持中文关键词检索，synonyms 里常带中文译名，
 * 正好补上 B站索引的空缺。国内机房可达，作为第二备用源。
 */
@Component
public class AniListAnimeSource {

    private static final Logger log = LoggerFactory.getLogger(AniListAnimeSource.class);
    private static final String ENDPOINT = "https://graphql.anilist.co";
    /** AniList id 偏移，与 Bangumi、B站区分开。 */
    static final long ID_OFFSET = 800_000_000L;

    private static final String QUERY = """
            query ($s: String) {
              Page(perPage: 15) {
                media(search: $s, type: ANIME, sort: SEARCH_MATCH) {
                  id
                  title { romaji native english }
                  synonyms
                  startDate { year month day }
                  episodes
                  format
                  coverImage { large }
                  genres
                }
              }
            }
            """;

    private final RestClient client;
    private final JsonMapper json = JsonMapper.builder().build();

    public AniListAnimeSource() {
        this(defaultClient());
    }

    AniListAnimeSource(RestClient client) {
        this.client = client;
    }

    private static RestClient defaultClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(10000);
        return RestClient.builder()
                .requestFactory(factory)
                .defaultHeader("User-Agent", "SekaiMemoryBook/1.0 (personal anime archive)")
                .build();
    }

    /** 把 AniList 搜索结果转换成 Bangumi 形状的 data 数组。 */
    public JsonNode search(String keyword) {
        var root = json.createObjectNode();
        var data = root.putArray("data");
        if (keyword == null || keyword.isBlank()) return root;
        try {
            JsonNode response = client.post()
                    .uri(ENDPOINT)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("query", QUERY, "variables", Map.of("s", keyword.trim())))
                    .retrieve()
                    .body(JsonNode.class);
            JsonNode media = response == null ? null
                    : response.path("data").path("Page").path("media");
            if (media == null || !media.isArray()) {
                log.warn("AniList 返回结构异常: {}", keyword);
                return root;
            }
            for (JsonNode item : media) {
                data.add(toSubject(item));
            }
            log.info("AniList 搜索 {} -> {} 条", keyword, data.size());
        } catch (RuntimeException ex) {
            log.warn("AniList 搜索失败 {}: {}", keyword, ex.getMessage());
        }
        return root;
    }

    private JsonNode toSubject(JsonNode item) {
        var subject = json.createObjectNode();
        subject.put("id", ID_OFFSET + item.path("id").asLong(0));
        subject.put("type", 2);

        String romaji = item.path("title").path("romaji").asText("");
        String nativeTitle = item.path("title").path("native").asText("");
        String english = item.path("title").path("english").asText("");

        // 优先取 synonyms 里的中文名作为 name_cn，Bangumi 特有的「中文名」字段口径
        String chinese = "";
        for (JsonNode synonym : item.path("synonyms")) {
            String text = synonym.asText("");
            if (containsHan(text)) {
                chinese = text;
                break;
            }
        }
        subject.put("name_cn", chinese.isBlank() ? (english.isBlank() ? romaji : english) : chinese);
        subject.put("name", nativeTitle.isBlank() ? romaji : nativeTitle);
        subject.put("platform", mapFormat(item.path("format").asText("")));
        subject.put("eps", item.path("episodes").asInt(0));

        JsonNode start = item.path("startDate");
        int year = start.path("year").asInt(0);
        if (year > 0) {
            int month = Math.max(1, start.path("month").asInt(1));
            int day = Math.max(1, start.path("day").asInt(1));
            try {
                subject.put("date", LocalDate.of(year, month, day).toString());
            } catch (RuntimeException ignored) {
                subject.put("date", year + "-01-01");
            }
        } else {
            subject.put("date", "");
        }

        var images = subject.putObject("images");
        String cover = item.path("coverImage").path("large").asText("");
        images.put("large", cover);
        images.put("common", cover);

        var infobox = subject.putArray("infobox");
        var aliasItem = infobox.addObject();
        aliasItem.put("key", "别名");
        var values = aliasItem.putArray("value");
        for (String alias : List.of(chinese, romaji, nativeTitle, english)) {
            if (alias != null && !alias.isBlank()) values.addObject().put("v", alias);
        }
        for (JsonNode synonym : item.path("synonyms")) {
            String text = synonym.asText("");
            if (!text.isBlank()) values.addObject().put("v", text);
        }
        var genres = item.path("genres");
        if (genres.isArray() && !genres.isEmpty()) {
            List<String> names = new ArrayList<>();
            for (JsonNode genre : genres) names.add(genre.asText(""));
            var tags = infobox.addObject();
            tags.put("key", "标签");
            tags.put("value", String.join(", ", names));
        }
        return subject;
    }

    private boolean containsHan(String text) {
        if (text == null) return false;
        for (int i = 0; i < text.length(); i++) {
            if (Character.UnicodeScript.of(text.charAt(i)) == Character.UnicodeScript.HAN) return true;
        }
        return false;
    }

    /** AniList format → Bangumi platform 口径。 */
    private String mapFormat(String format) {
        if (format == null) return "TV";
        return switch (format) {
            case "MOVIE", "SPECIAL" -> "剧场版";
            case "OVA", "ONA" -> "WEB";
            default -> "TV";
        };
    }

    static boolean isAniListId(long subjectId) {
        return subjectId >= ID_OFFSET && subjectId < BiliBiliAnimeSource.ID_OFFSET;
    }

    /** 转 Anime 模型。 */
    public static Anime toAnime(JsonNode subject) {
        Anime anime = new Anime();
        String cn = subject.path("name_cn").asText("");
        String jp = subject.path("name").asText("");
        anime.setTitle(!cn.isBlank() ? cn : jp);
        anime.setType(subject.path("platform").asText("TV"));
        anime.setCoverUrl(subject.path("images").path("large").asText(null));
        String date = subject.path("date").asText("");
        if (!date.isBlank()) {
            try {
                anime.setReleaseDate(LocalDate.parse(date));
            } catch (RuntimeException ignored) {
                // 日期不合法时留空
            }
        }
        int eps = subject.path("eps").asInt(0);
        anime.setTotalEpisodes(eps > 0 ? eps : null);
        for (JsonNode item : subject.path("infobox")) {
            if ("标签".equals(item.path("key").asText(""))) {
                anime.setTags(item.path("value").asText(null));
            }
        }
        return anime;
    }
}
