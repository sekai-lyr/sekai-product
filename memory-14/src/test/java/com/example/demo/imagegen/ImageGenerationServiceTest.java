package com.example.demo.imagegen;

import com.example.demo.config.DashScopeConfig;
import com.example.demo.vision.ImageAnalysisResponse;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** 校验两种图片生成协议的请求体与响应解析，确保换供应商只改配置。 */
class ImageGenerationServiceTest {

    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
    private static HttpServer server;
    private static String baseUrl;
    private static final List<String> requests = new ArrayList<>();
    private static String responseBody;

    @BeforeAll
    static void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/generate", exchange -> {
            requests.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] body = responseBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.createContext("/image.png", exchange -> {
            exchange.getResponseHeaders().set("Content-Type", "image/png");
            exchange.sendResponseHeaders(200, PNG.length);
            exchange.getResponseBody().write(PNG);
            exchange.close();
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/generate";
    }

    @AfterAll
    static void stopServer() {
        server.stop(0);
    }

    @BeforeEach
    void reset() {
        requests.clear();
    }

    private DashScopeConfig config(String protocol, String model) {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "dashscopeApiKey", "test-key");
        ReflectionTestUtils.setField(config, "imageBaseUrl", baseUrl);
        ReflectionTestUtils.setField(config, "imageModel", model);
        ReflectionTestUtils.setField(config, "imageProtocol", protocol);
        config.init();
        return config;
    }

    private ImageAnalysisResponse analysis() {
        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setTitle("窗边的猫");
        analysis.setDescription("一只三花猫趴在阳光下的窗台");
        analysis.setTags(List.of("猫", "窗台"));
        return analysis;
    }

    @Test
    void openAiProtocolSendsPromptAndReadsDataUrl() throws Exception {
        responseBody = "{\"created\":1,\"data\":[{\"url\":\"" + baseUrl.replace("/generate", "/image.png") + "\"}]}";
        String path = new ImageGenerationService(config("openai", "cogview-3-flash"))
                .generateImage(analysis(), "水彩");

        String request = requests.getFirst();
        assertThat(request).contains("\"model\":\"cogview-3-flash\"", "\"prompt\"", "\"size\":\"1024x1024\"")
                .doesNotContain("\"input\"");
        assertThat(path).endsWith(".png");
        assertThat(Files.size(Path.of(path))).isEqualTo(PNG.length);
        Files.deleteIfExists(Path.of(path));
    }

    @Test
    void dashScopeProtocolKeepsNativeShapeAndStarSize() throws Exception {
        responseBody = "{\"output\":{\"choices\":[{\"message\":{\"content\":[{\"image\":\""
                + baseUrl.replace("/generate", "/image.png") + "\"}]}}]}}";
        String path = new ImageGenerationService(config("dashscope", "qwen-image-2.0"))
                .generateImage(analysis(), "水彩");

        String request = requests.getFirst();
        assertThat(request).contains("\"input\"", "\"messages\"", "\"size\":\"1024*1024\"")
                .doesNotContain("\"prompt\":\"");
        assertThat(path).endsWith(".png");
        Files.deleteIfExists(Path.of(path));
    }

    @Test
    void openAiProtocolReportsUpstreamBodyWhenNoImageReturned() {
        responseBody = "{\"error\":{\"message\":\"quota exhausted\"}}";
        ImageGenerationService service = new ImageGenerationService(config("openai", "cogview-3-flash"));
        Throwable thrown = org.assertj.core.api.Assertions.catchThrowable(() -> service.generateImage(analysis(), "水彩"));
        // 200 但响应体里带错误：要按响应体归因（额度用尽），并把上游原文留在详情里
        assertThat(thrown).isInstanceOf(com.example.demo.diagnosis.AiDiagnosisException.class);
        com.example.demo.diagnosis.AiFailure failure =
                ((com.example.demo.diagnosis.AiDiagnosisException) thrown).getFailure();
        assertThat(failure.getCategory()).isEqualTo("QUOTA_EXHAUSTED");
        assertThat(failure.getSummary()).contains("额度");
        assertThat(failure.getDetail()).contains("quota exhausted");
    }
}
