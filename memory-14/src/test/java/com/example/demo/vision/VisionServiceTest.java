package com.example.demo.vision;

import com.example.demo.config.DashScopeConfig;
import com.example.demo.diagnosis.AiDiagnosisException;
import com.example.demo.diagnosis.AiErrorCategory;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

/**
 * 走真实 HTTP 链路验证：上游返回非 200 时，VisionService 抛出的必须是可归因的诊断异常，
 * 而不是一串 "status: 401, body: {...}" 的原始文本。
 */
class VisionServiceTest {

    private HttpServer server;
    private String baseUrl;
    private volatile int responseStatus;
    private volatile String responseBody;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/chat/completions", exchange -> {
            exchange.getRequestBody().readAllBytes();
            byte[] bytes = responseBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(responseStatus, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/v1";
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private VisionService vision() {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "visionBaseUrl", baseUrl);
        ReflectionTestUtils.setField(config, "visionModel", "glm-4.6v-flash");
        ReflectionTestUtils.setField(config, "visionApiKeyOverride", "test-key");
        ReflectionTestUtils.setField(config, "visionDisableThinking", true);
        config.init();
        return new VisionService(config);
    }

    @Test
    void unauthorizedBecomesAuthFailureWithUpstreamCode() {
        responseStatus = 401;
        responseBody = "{\"error\":{\"code\":\"1000\",\"message\":\"身份验证失败\"}}";

        Throwable thrown = catchThrowable(() ->
                vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图"));

        assertThat(thrown).isInstanceOf(AiDiagnosisException.class);
        var failure = ((AiDiagnosisException) thrown).getFailure();
        assertThat(failure.getCategory()).isEqualTo(AiErrorCategory.AUTH_FAILED.name());
        assertThat(failure.getHttpStatus()).isEqualTo(401);
        assertThat(failure.getProviderCode()).isEqualTo("1000");
        assertThat(failure.getSummary()).contains("鉴权").contains("密钥");
        assertThat(failure.getAttempts()).isEqualTo(1);
        assertThat(failure.getEndpoint()).contains("127.0.0.1").doesNotContain("test-key");
    }

    @Test
    void contentBlockedIsReportedAsBlockedNotGenericFailure() {
        responseStatus = 400;
        responseBody = "{\"error\":{\"code\":\"1301\",\"message\":\"系统检测到输入或生成内容可能包含不安全或敏感内容\"}}";

        Throwable thrown = catchThrowable(() ->
                vision().analyzeImageWithCustomPrompt("data:image/jpeg;base64,AAAA", "描述这张图"));

        assertThat(thrown).isInstanceOf(AiDiagnosisException.class);
        var failure = ((AiDiagnosisException) thrown).getFailure();
        assertThat(failure.getCategory()).isEqualTo(AiErrorCategory.CONTENT_BLOCKED.name());
        assertThat(failure.isRetryable()).isFalse();
        assertThat(failure.getDetail()).contains("判定依据").contains("1301");
    }
}
