package com.example.demo.vision;

import com.example.demo.config.DashScopeConfig;
import com.example.demo.diagnosis.AiDiagnosisException;
import com.example.demo.diagnosis.AiErrorCategory;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

/**
 * 主备通道切换：主通道（豆包）失败时，同一张图改由备用通道（Qwen3-VL-8B）重试。
 *
 * <p>这类逻辑最容易在「看起来切了、其实没切」的地方出错：模型名没换、请求体带错参数、
 * 备用通道的失败盖掉主通道的原因。所以测试都落在真实 HTTP 链路上，直接断言
 * 备用通道收到的 model、调用次数，以及最终异常里的归因。
 */
class VisionFailoverTest {

    private HttpServer server;
    private String primaryBase;
    private String fallbackBase;

    private volatile int primaryStatus;
    private volatile String primaryBody;
    private volatile int fallbackStatus;
    private volatile String fallbackBody;

    private final AtomicInteger primaryHits = new AtomicInteger();
    private final AtomicInteger fallbackHits = new AtomicInteger();
    private final List<String> fallbackRequests = new CopyOnWriteArrayList<>();

    private static final String OK_BODY =
            "{\"choices\":[{\"message\":{\"content\":\"一只猫\"}}],\"usage\":{\"total_tokens\":12}}";

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/primary/chat/completions", exchange -> {
            primaryHits.incrementAndGet();
            drain(exchange);
            reply(exchange, primaryStatus, primaryBody);
        });
        server.createContext("/fallback/chat/completions", exchange -> {
            fallbackHits.incrementAndGet();
            fallbackRequests.add(drainAndReturn(exchange));
            reply(exchange, fallbackStatus, fallbackBody);
        });
        server.start();
        String root = "http://127.0.0.1:" + server.getAddress().getPort();
        primaryBase = root + "/primary";
        fallbackBase = root + "/fallback";
        primaryStatus = 200;
        primaryBody = OK_BODY;
        fallbackStatus = 200;
        fallbackBody = OK_BODY;
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private static void drain(HttpExchange exchange) throws IOException {
        exchange.getRequestBody().readAllBytes();
    }

    private static String drainAndReturn(HttpExchange exchange) throws IOException {
        return new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private static void reply(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    private VisionService vision() {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "visionBaseUrl", primaryBase);
        ReflectionTestUtils.setField(config, "visionModel", "doubao-seed-2-1-pro-260915");
        ReflectionTestUtils.setField(config, "visionApiKeyOverride", "primary-key");
        ReflectionTestUtils.setField(config, "visionDisableThinking", true);
        ReflectionTestUtils.setField(config, "visionMaxConcurrency", 4);
        ReflectionTestUtils.setField(config, "visionFallbackEnabled", true);
        ReflectionTestUtils.setField(config, "visionFallbackBaseUrl", fallbackBase);
        ReflectionTestUtils.setField(config, "visionFallbackModel", "Qwen/Qwen3-VL-8B-Instruct");
        ReflectionTestUtils.setField(config, "visionFallbackApiKey", "fallback-key");
        ReflectionTestUtils.setField(config, "visionFallbackMaxConcurrency", 4);
        config.init();
        return new VisionService(config);
    }

    @Test
    void primaryRateLimitedFallsBackToQwen() throws IOException {
        primaryStatus = 429;
        primaryBody = "{\"error\":{\"code\":\"1308\",\"message\":\"当前周期内用量已达上限\"}}";

        String text = vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图");

        assertThat(text).isEqualTo("一只猫");
        assertThat(primaryHits.get()).isEqualTo(3);   // 429 退避重试 2 次后仍 429
        assertThat(fallbackHits.get()).isEqualTo(1);
        assertThat(fallbackRequests.get(0)).contains("Qwen/Qwen3-VL-8B-Instruct");
    }

    @Test
    void primaryFiveHundredFallsBack() throws IOException {
        primaryStatus = 500;
        primaryBody = "internal error";

        String text = vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图");

        assertThat(text).isEqualTo("一只猫");
        assertThat(primaryHits.get()).isEqualTo(1);
        assertThat(fallbackHits.get()).isEqualTo(1);
    }

    @Test
    void primaryBalanceInsufficientFallsBack() throws IOException {
        primaryStatus = 403;
        primaryBody = "{\"error\":{\"code\":\"1113\",\"message\":\"账户余额不足\"}}";

        String text = vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图");

        assertThat(text).isEqualTo("一只猫");
        assertThat(fallbackHits.get()).isEqualTo(1);
    }

    /** 200 但没有 choices：网关插页 / 内容被过滤。必须在发送层就识别出来才能切换。 */
    @Test
    void primaryTwoHundredWithoutChoicesFallsBack() throws IOException {
        primaryStatus = 200;
        primaryBody = "{\"code\":\"data_inspection_failed\",\"message\":\"内容审核未通过\"}";

        String text = vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图");

        assertThat(text).isEqualTo("一只猫");
        assertThat(fallbackHits.get()).isEqualTo(1);
    }

    /** 400 是图片/参数本身的问题，换模型也一样被拒，不应该消耗备用通道。 */
    @Test
    void badRequestDoesNotFailover() {
        primaryStatus = 400;
        primaryBody = "{\"error\":{\"code\":\"1214\",\"message\":\"图片格式不支持\"}}";

        Throwable thrown = catchThrowable(() ->
                vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图"));

        assertThat(thrown).isInstanceOf(AiDiagnosisException.class);
        assertThat(fallbackHits.get()).isZero();
    }

    /** 主备都失败时，最终异常要同时保留两条通道的结论，否则会误判成「备用通道配错了」。 */
    @Test
    void bothChannelsFailingKeepsPrimaryReasonInDetail() {
        primaryStatus = 500;
        primaryBody = "primary down";
        fallbackStatus = 401;
        fallbackBody = "{\"error\":{\"code\":\"invalid_api_key\",\"message\":\"无效的令牌\"}}";

        Throwable thrown = catchThrowable(() ->
                vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图"));

        assertThat(thrown).isInstanceOf(AiDiagnosisException.class);
        var failure = ((AiDiagnosisException) thrown).getFailure();
        assertThat(failure.getCategory()).isEqualTo(AiErrorCategory.AUTH_FAILED.name());
        assertThat(failure.getSummary()).contains("主备通道均失败");
        assertThat(failure.getDetail()).contains("备用通道也失败").contains("doubao-seed-2-1-pro-260915");
        assertThat(failure.getEndpoint()).contains("/fallback/");
    }

    /** 没配备用 key 时行为必须与改造前完全一致：只打一次主通道，直接抛错。 */
    @Test
    void withoutFallbackKeyOnlyPrimaryIsUsed() {
       primaryHits.set(0);
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "visionBaseUrl", primaryBase);
        ReflectionTestUtils.setField(config, "visionModel", "doubao-seed-2-1-pro-260915");
        ReflectionTestUtils.setField(config, "visionApiKeyOverride", "primary-key");
        ReflectionTestUtils.setField(config, "visionFallbackApiKey", "");
        config.init();
        primaryStatus = 500;
        primaryBody = "boom";

        Throwable thrown = catchThrowable(() -> new VisionService(config)
                .analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图"));

        assertThat(thrown).isInstanceOf(AiDiagnosisException.class);
        assertThat(primaryHits.get()).isEqualTo(1);
        assertThat(fallbackHits.get()).isZero();
    }
}
