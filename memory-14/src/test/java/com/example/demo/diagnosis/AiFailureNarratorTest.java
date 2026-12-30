package com.example.demo.diagnosis;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.DashScopeConfig;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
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

/**
 * 校验失败说明的两条路径：规则文案永远可用，模型文案不许把技术细节漏给用户。
 */
class AiFailureNarratorTest {

    private static HttpServer server;
    private static String baseUrl;
    private static final AtomicInteger calls = new AtomicInteger();
    private static final List<String> requestBodies = new CopyOnWriteArrayList<>();
    /** 服务端要回的 content；置空则返回 500，用于验证降级。 */
    private static volatile String modelReply;
    private static volatile int status;

    @BeforeAll
    static void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            calls.incrementAndGet();
            requestBodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            if (status != 200) {
                byte[] err = "{\"error\":{\"message\":\"boom\"}}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(status, err.length);
                exchange.getResponseBody().write(err);
                exchange.close();
                return;
            }
            JSONObject body = JSONObject.of("choices", List.of(
                    JSONObject.of("message", JSONObject.of("role", "assistant", "content", modelReply))));
            byte[] out = body.toJSONString().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, out.length);
            exchange.getResponseBody().write(out);
            exchange.close();
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";
    }

    @AfterAll
    static void stopServer() {
        server.stop(0);
    }

    @BeforeEach
    void reset() {
        calls.set(0);
        requestBodies.clear();
        status = 200;
        modelReply = "刚才图没画出来，是因为同一时间请求太多被挡了一下。不是你的问题，等几秒再试就行。";
    }

    private AiFailureNarrator narrator() {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "baseUrl", baseUrl);
        ReflectionTestUtils.setField(config, "apiKey", "test-key");
        ReflectionTestUtils.setField(config, "model", "test-model");
        AiFailureNarrator narrator = new AiFailureNarrator(config);
        ReflectionTestUtils.setField(narrator, "enabled", true);
        ReflectionTestUtils.setField(narrator, "timeoutSeconds", 5);
        ReflectionTestUtils.setField(narrator, "narrationModel", "");
        return narrator;
    }

    private AiFailure failure(String stage, AiErrorCategory category, String code) {
        AiFailure f = new AiFailure();
        f.setTraceId("tr-test");
        f.setStage(stage);
        f.setStageLabel(AiStage.of(stage).label());
        f.setProvider("智谱 BigModel");
        f.setModel("cogview-3-flash");
        f.setEndpoint("https://open.bigmodel.cn/api/paas/v4/images/generations");
        f.setHttpStatus(429);
        f.setProviderCode(code);
        f.setProviderMessage("{\"error\":{\"code\":\"" + code + "\",\"message\":\"访问量过大\"}}");
        f.setCategory(category.name());
        f.setCategoryLabel(category.label());
        f.setBadge(category.badge());
        f.setSummary("免费档并发超限，本次请求被直接拒绝（额度未消耗）");
        f.setSuggestion("等 3–5 秒后重试即可恢复；免费档并发上限按账号算。");
        f.setDetail("分类：触发限流\nHTTP：429\n业务码：" + code);
        f.setRetryable(category.defaultRetryable());
        f.setAttempts(3);
        f.setElapsedMs(312);
        return f;
    }

    @Test
    void fallbackReadsLikePlainSpeechAndLeaksNoTechnicalTerms() {
        AiFailureNarrator narrator = narrator();
        for (AiStage stage : AiStage.values()) {
            for (AiErrorCategory category : AiErrorCategory.values()) {
                String text = narrator.fallback(failure(stage.name(), category, "1302"));
                assertThat(text).as(stage + "/" + category)
                        .isNotBlank()
                        .hasSizeBetween(20, 200)
                        .doesNotContain("HTTP", "429", "1302", "null", "traceId", "Exception");
            }
        }
    }

    @Test
    void usesModelWordingWhenItStaysPlain() {
        String text = narrator().narrate(failure("IMAGE_GENERATION", AiErrorCategory.RATE_LIMITED, "1302"),
                "画一只水彩猫");

        assertThat(calls.get()).isEqualTo(1);
        assertThat(text).contains("等几秒").doesNotContain("**", "1302");
        // 事实要原样递进去，模型才有东西可写
        assertThat(requestBodies.get(0)).contains("图片生成", "触发限流", "312");
    }

    @Test
    void rejectsModelOutputThatRepeatsErrorCodes() {
        modelReply = "刚才生图失败了，HTTP 429 说明并发超限（错误码 1302），等几秒再试。";
        String text = narrator().narrate(failure("IMAGE_GENERATION", AiErrorCategory.RATE_LIMITED, "1302"), null);

        assertThat(text).doesNotContain("HTTP", "429", "1302").contains("等");
    }

    @Test
    void fallsBackWhenModelCallFails() {
        status = 500;
        String text = narrator().narrate(failure("IMAGE_VISION", AiErrorCategory.NETWORK_TIMEOUT, null), null);

        assertThat(text).contains("没等到服务回话");
    }

    @Test
    void skipsModelEntirelyWhenKeyOrBalanceIsBroken() {
        AiFailureNarrator narrator = narrator();
        assertThat(narrator.narrate(failure("IMAGE_VISION", AiErrorCategory.AUTH_FAILED, "1001"), null))
                .contains("钥匙");
        assertThat(narrator.narrate(failure("IMAGE_GENERATION", AiErrorCategory.BALANCE_INSUFFICIENT, "1113"), null))
                .contains("欠费");
        assertThat(narrator.narrate(failure("IMAGE_GENERATION", AiErrorCategory.QUOTA_EXHAUSTED, "1308"), null))
                .contains("额度");
        assertThat(calls.get()).isZero();
    }

    @Test
    void skipsModelWhenChatItselfTimedOut() {
        String text = narrator().narrate(failure("CHAT", AiErrorCategory.NETWORK_TIMEOUT, null), null);

        assertThat(calls.get()).isZero();
        assertThat(text).contains("没等到服务回话");
    }

    @Test
    void reusesExplanationForSameKindOfFailure() {
        AiFailureNarrator narrator = narrator();
        AiFailure f = failure("IMAGE_GENERATION", AiErrorCategory.RATE_LIMITED, "1302");
        narrator.narrate(f, null);
        narrator.narrate(f, null);

        assertThat(calls.get()).isEqualTo(1);
    }

    @Test
    void asksForPlainAnswerWithoutChainOfThought() {
        AiFailureNarrator narrator = narrator();
        ReflectionTestUtils.setField(narrator, "disableThinking", true);
        narrator.narrate(failure("IMAGE_GENERATION", AiErrorCategory.RATE_LIMITED, "1302"), null);

        // 写两三句人话不需要推理；关掉后实测从 4–10 秒降到 1–2 秒
        assertThat(requestBodies.get(0)).contains("\"type\":\"disabled\"");
    }
}
