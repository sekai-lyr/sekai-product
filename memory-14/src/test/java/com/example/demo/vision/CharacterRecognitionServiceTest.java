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
 * 角色识别的判定逻辑测试。
 *
 * <p>这条链路的坑几乎都不在「能不能调通」，而在「两个模型各说各话时信谁」：
 * 同一角色不同译名要合并、编出来的名字要降级、脏字段要清掉。这些都不需要真调 API，
 * 用本地假服务就能稳定复现，所以都放在这里当回归。
 */
class CharacterRecognitionServiceTest {

    private static final byte[] JPG = Base64.getDecoder().decode(
            "/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0a"
                    + "HBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAA"
                    + "AAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==");

    private HttpServer server;
    private volatile String primaryBody = "";
    private volatile String fallbackBody = "";
    private AnimeService animeService;

    @BeforeEach
    void setUp() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/primary/chat/completions", ex -> reply(ex, primaryBody));
        server.createContext("/fallback/chat/completions", ex -> reply(ex, fallbackBody));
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
        config.init();
        return new CharacterRecognitionService(config, animeService);
    }

    private static String chars(String json) {
        return "{\"is_anime_art\":true,\"characters\":[" + json + "]}";
    }

    /**
     * 两个模型给出的中文译名不同（初音未来 / 初音咪库），但英文名一致。
     * 必须合并成一条，并因为「两个模型都认出来了」而抬高把握度。
     */
    @Test
    void transliteratedNamesAreMergedIntoOneCharacter() {
        primaryBody = chars("{\"name_cn\":\"初音未来\",\"name_en\":\"Hatsune Miku\","
                + "\"series_cn\":\"VOCALOID\",\"confidence\":0.9,\"evidence\":\"双马尾\"}");
        fallbackBody = chars("{\"name_cn\":\"初音咪库\",\"name_en\":\"Hatsune Miku\","
                + "\"series_cn\":\"\",\"confidence\":0.8,\"evidence\":\"\"}");
        when(animeService.searchCharacterAniList(anyString(), anyInt()))
                .thenReturn(java.util.Collections.singletonList(new String[]{"Hatsune Miku", "初音ミク", "VOCALOID"}));

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).hasSize(1);
        CharacterRecognitionResult.Character c = r.getCharacters().get(0);
        assertThat(c.isAgreedByBothModels()).isTrue();
        assertThat(c.isVerified()).isTrue();
        assertThat(c.getConfidence()).isGreaterThan(0.9);
        assertThat(r.getVerdict()).isEqualTo("recognized");
    }

    /**
     * 模型给出一个 AniList 查不到的名字，且把握度很高（0.98）。
     * 这种「自信地编」必须被工具层的结论压下去：把握度降到 0.62，结论不能算 recognized。
     */
    @Test
    void unverifiedCharacterIsDemotedRegardlessOfSelfReportedConfidence() {
        primaryBody = chars("{\"name_cn\":\"折原千春\",\"name_en\":\"Chiharu Orihara\","
                + "\"series_cn\":\"轻音少女\",\"confidence\":0.98,\"evidence\":\"\"}");
        fallbackBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.of());

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).hasSize(1);
        assertThat(r.getCharacters().get(0).isVerified()).isFalse();
        assertThat(r.getCharacters().get(0).getConfidence()).isLessThanOrEqualTo(0.62);
        assertThat(r.getVerdict()).isNotEqualTo("recognized");
    }

    /** 模型把判定依据写进作品名字段时，宁可留空，也不能把一句解释当成作品名输出。 */
    @Test
    void evidenceLeakingIntoSeriesIsDropped() {
        primaryBody = chars("{\"name_cn\":\"琴吹紬\",\"name_en\":\"Tsumugi Kotobuki\","
                + "\"series_cn\":\"浅金发，戴深蓝色帽子，宽眉特征符合轻音少女人设\",\"confidence\":0.8}");
        fallbackBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.of());

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).hasSize(1);
        assertThat(r.getCharacters().get(0).getSeries()).isNull();
    }

    /** 「云染序/云染序」这种角色名与作品名完全相同的输出，是编造字段的典型形态。 */
    @Test
    void seriesEqualToNameIsTreatedAsFabrication() {
        primaryBody = chars("{\"name_cn\":\"云染序\",\"name_en\":\"\","
                + "\"series_cn\":\"云染序\",\"confidence\":0.95}");
        fallbackBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.of());

        CharacterRecognitionResult r = service().identify(JPG);

        // 作品名被清空、又查不到实体、也不是双模型共识 —— 整条丢弃
        assertThat(r.getCharacters()).isEmpty();
        assertThat(r.getVerdict()).isEqualTo("unknown");
    }

    /** 两个模型什么都没认出来时，必须老实返回 unknown，而不是硬凑一个名字。 */
    @Test
    void bothModelsEmptyYieldsUnknown() {
        primaryBody = chars("");
        fallbackBody = chars("");
        when(animeService.searchCharacterAniList(anyString(), anyInt())).thenReturn(List.of());

        CharacterRecognitionResult r = service().identify(JPG);

        assertThat(r.getCharacters()).isEmpty();
        assertThat(r.getVerdict()).isEqualTo("unknown");
    }
}
