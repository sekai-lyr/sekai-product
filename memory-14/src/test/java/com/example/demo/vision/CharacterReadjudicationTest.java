package com.example.demo.vision;

import com.example.demo.anime.AnimeService;
import com.example.demo.config.DashScopeConfig;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * 二次裁决 + 校验严格性的回归测试。
 *
 * <p>这里守三条线：
 * <ol>
 *   <li>AniList 没命中时会按人气返回无关角色，绝不能把这种结果当成「已校验」；</li>
 *   <li>两个模型都空、第三个模型认出来了，结论要能升级，但不能把「三家分歧」也升级；</li>
 *   <li>二次裁决不参与时（没配 key），行为要和改造前完全一致。</li>
 * </ol>
 */
class CharacterReadjudicationTest {

    private static final byte[] JPG = Base64.getDecoder().decode(
            "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a"
                    + "HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAA"
                    + "AAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==");

    private HttpServer server;
    private volatile String primaryBody = "";
    private volatile String fallbackBody = "";
    private volatile String tertiaryBody = "";
    private volatile boolean tertiaryCalled = false;
    private AnimeService animeService;

    @BeforeEach
    void setUp() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/primary/chat/completions", ex -> reply(ex, primaryBody));
        server.createContext("/fallback/chat/completions", ex -> reply(ex, fallbackBody));
        server.createContext("/tertiary/chat/completions", ex -> {
            tertiaryCalled = true;
            reply(ex, tertiaryBody);
        });
        server.start();
        animeService = mock(AnimeService.class);
    }

    @AfterEach
    void tearDown() {
        server.stop(0);
    }

    private static void reply(HttpExchange ex, String content) throws IOException {
        ex.getRequestBody().readAllBytes();
        String escaped = content.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n");
        byte[] out = ("{\"choices\":[{\"message\":{\"content\":\"" + escaped + "\"}}]}")
                .getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json");
        ex.sendResponseHeaders(200, out.length);
        ex.getResponseBody().write(out);
        ex.close();
    }

    private CharacterRecognitionService service() {
        int port = server.getAddress().getPort();
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "visionBaseUrl", "http://127.0.0.1:" + port + "/primary");
        ReflectionTestUtils.setField(config, "visionModel", "doubao-test");
        ReflectionTestUtils.setField(config, "visionApiKeyOverride", "key-primary");
        ReflectionTestUtils.setField(config, "visionFallbackEnabled", true);
        ReflectionTestUtils.setField(config, "visionFallbackBaseUrl", "http://127.0.0.1:" + port + "/fallback");
        ReflectionTestUtils.setField(config, "visionFallbackModel", "qwen-test");
        ReflectionTestUtils.setField(config, "visionFallbackApiKey", "key-fallback");
        ReflectionTestUtils.setField(config, "visionDisableThinking", false);
        ReflectionTestUtils.setField(config, "visionReadjudicateEnabled", true);
        ReflectionTestUtils.setField(config, "visionTertiaryEnabled", true);
        ReflectionTestUtils.setField(config, "visionTertiaryBaseUrl", "http://127.0.0.1:" + port + "/tertiary");
        ReflectionTestUtils.setField(config, "visionTertiaryModel", "glm-test");
        ReflectionTestUtils.setField(config, "visionTertiaryApiKey", "key-tertiary");
        config.init();
        return new CharacterRecognitionService(config, animeService);
    }

    private static String chars(String json) {
        return "{\"is_anime_art\":true,\"characters\":[" + json + "]}";
    }

    /**
     * AniList 查「青雀」会按人气返回五条悟、利威尔、路飞这类无关角色。
     * 校验必须按名字比对后判定为「查不到」，而不是把第一条当成命中。
     */
    @Test
    void unrelatedAnilistHitsDoNotCountAsVerified() {
        primaryBody = chars("{\"name_cn\":\"青雀\",\"name_en\":\"\","
                + "\"series_cn\":\"崩坏：星穹铁道\",\"confidence\":0.9,\"evidence\":\"\"}");
        fallbackBody = chars("");
        tertiaryBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.<String[]>of(
                new String[]{"Satoru Gojou", "五条悟", "Jujutsu Kaisen"},
                new String[]{"Levi", "リヴァイ", "Shingeki no Kyojin"}));

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).hasSize(1);
        assertThat(r.getCharacters().get(0).isVerified()).isFalse();
        assertThat(r.getCharacters().get(0).getAnilistName()).isNull();
        assertThat(r.getVerdict()).isNotEqualTo("recognized");
    }

    /** 名字真对得上（含罗马音姓名颠倒）时，必须认这个校验结果。 */
    @Test
    void swappedRomajiNameStillVerifies() {
        primaryBody = chars("{\"name_cn\":\"五条悟\",\"name_en\":\"Satoru Gojo\","
                + "\"series_cn\":\"咒术回战\",\"confidence\":0.9}");
        fallbackBody = chars("");
        tertiaryBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.<String[]>of(
                new String[]{"Satoru Gojou", "五条悟", "Jujutsu Kaisen"}));

        CharacterRecognitionResult r = service().identify(JPG);

        CharacterRecognitionResult.Character c = r.getCharacters().get(0);
        assertThat(c.isVerified()).isTrue();
        assertThat(c.getAnilistName()).isEqualTo("Satoru Gojou");
        assertThat(r.getVerdict()).isEqualTo("recognized");
    }

    /**
     * 前两个模型都空，第三模型换问法认出来了，且 AniList 能校验 —— 结论升级为 recognized。
     */
    @Test
    void emptyFirstRoundIsRescuedByReadjudication() {
        primaryBody = chars("");
        fallbackBody = chars("");
        tertiaryBody = chars("{\"name_cn\":\"凉宫春日\",\"name_en\":\"Haruhi Suzumiya\","
                + "\"series_cn\":\"凉宫春日的忧郁\",\"confidence\":0.88,\"evidence\":\"黄色发带\"}");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.<String[]>of(
                new String[]{"Haruhi Suzumiya", "涼宮ハルヒ", "Suzumiya Haruhi no Yuuutsu"}));

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(tertiaryCalled).isTrue();
        assertThat(r.isReadjudicated()).isTrue();
        assertThat(r.getVerdict()).isEqualTo("recognized");
        assertThat(r.getCharacters()).hasSize(1);
        assertThat(r.getCharacters().get(0).getName()).isEqualTo("凉宫春日");
        assertThat(r.getModelVotes()).contains("glm-test");
        assertThat(r.getAgreement()).isGreaterThan(0.0);
    }

    /** 第三模型给出的是 AniList 查不到的名字时，不许把结论抬成 recognized（不能为了有答案而硬凑）。 */
    @Test
    void unverifiableThirdOpinionDoesNotUpgradeVerdict() {
        primaryBody = chars("");
        fallbackBody = chars("");
        tertiaryBody = chars("{\"name_cn\":\"月见里unknown\",\"name_en\":\"Tsukimi Unknown\","
                + "\"series_cn\":\"某不存在作品\",\"confidence\":0.9}");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.of());

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(tertiaryCalled).isTrue();
        assertThat(r.isReadjudicated()).isFalse();
        assertThat(r.getVerdict()).isNotEqualTo("recognized");
    }

    /** 单字角色名不能靠「包含」通过校验：「星」会命中日文名「星野アイ」，那是另一个人。 */
    @Test
    void singleCharacterNameIsNotVerifiedByContainment() {
        primaryBody = chars("{\"name_cn\":\"星\",\"name_en\":\"Stelle\","
                + "\"series_cn\":\"崩坏：星穹铁道\",\"confidence\":0.9}");
        fallbackBody = chars("");
        tertiaryBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.<String[]>of(
                new String[]{"Ai Hoshino", "星野アイ", "Oshi no Ko"}));

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).hasSize(1);
        assertThat(r.getCharacters().get(0).isVerified()).isFalse();
    }

    /** 已经 recognized 的样本不该再花第三模型的配额。 */
    @Test
    void alreadyRecognizedSkipsReadjudication() {
        primaryBody = chars("{\"name_cn\":\"初音未来\",\"name_en\":\"Hatsune Miku\","
                + "\"series_cn\":\"VOCALOID\",\"confidence\":0.95}");
        fallbackBody = chars("{\"name_cn\":\"初音未来\",\"name_en\":\"Hatsune Miku\","
                + "\"series_cn\":\"VOCALOID\",\"confidence\":0.92}");
        tertiaryBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.<String[]>of(
                new String[]{"Miku Hatsune", "初音ミク", "VOCALOID"}));

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getVerdict()).isEqualTo("recognized");
        assertThat(tertiaryCalled).isFalse();
        assertThat(r.isReadjudicated()).isFalse();
    }
}
