package com.example.demo.imagegen;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.DashScopeConfig;
import com.example.demo.vision.ImageAnalysisResponse;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * GPT-Image 走 OpenAI 兼容中转时的请求构造。
 *
 * <p>它和普通 OpenAI 生图有三处差异，任何一处没对上都是 400：
 * 尺寸只认 1024x1024 / 1536x1024 / 1024x1536；只返回 b64_json 不返回 url；
 * 画质子档位由 quality 控制。
 */
class GptImageProtocolTest {

    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");

    private HttpServer server;
    private String endpoint;
    private final List<String> bodies = new CopyOnWriteArrayList<>();
    private Path savedFile;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/images/generations", exchange -> {
            bodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            // gpt-image-1 的典型响应：只有 b64_json，没有 url
            String body = "{\"created\":1700000000,\"data\":[{\"b64_json\":\""
                    + Base64.getEncoder().encodeToString(PNG) + "\"}]}";
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        endpoint = "http://127.0.0.1:" + server.getAddress().getPort() + "/v1/images/generations";
    }

    @AfterEach
    void stopServer() throws IOException {
        server.stop(0);
        if (savedFile != null) {
            Files.deleteIfExists(savedFile);
        }
    }

    private ImageGenerationService service(String model, String size, String quality) {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "imageBaseUrl", endpoint);
        ReflectionTestUtils.setField(config, "imageProtocol", "openai");
        ReflectionTestUtils.setField(config, "imageModel", model);
        ReflectionTestUtils.setField(config, "imageSize", size);
        ReflectionTestUtils.setField(config, "imageQuality", quality);
        ReflectionTestUtils.setField(config, "imageApiKeyOverride", "sk-relay-test");
        config.init();
        return new ImageGenerationService(config);
    }

    private JSONObject lastBody() {
        return JSON.parseObject(bodies.get(bodies.size() - 1));
    }

    private ImageAnalysisResponse analysis() {
        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setTitle("银发少女");
        analysis.setDescription("站在樱花树下的银发少女");
        return analysis;
    }

    @Test
    void portraitRequestIsMappedToGptImagePortraitSize() throws Exception {
        savedFile = Path.of(service("gpt-image-1", "768x1024", "").generateImage(analysis(), "anime"));

        assertThat(lastBody().getString("size")).isEqualTo("1024x1536");
        assertThat(Files.readAllBytes(savedFile)).isEqualTo(PNG);
    }

    @Test
    void landscapeAndSquareAreMappedToTheirOwnTiers() throws Exception {
        service("gpt-image-1", "1280x720", "").generateImage(analysis(), null);
        assertThat(lastBody().getString("size")).isEqualTo("1536x1024");

        service("gpt-image-1", "1024x1024", "").generateImage(analysis(), null);
        assertThat(lastBody().getString("size")).isEqualTo("1024x1024");

        // 1050x1024 这种近方图不该被硬拉成 3:2
        service("gpt-image-1", "1050x1024", "").generateImage(analysis(), null);
        assertThat(lastBody().getString("size")).isEqualTo("1024x1024");
    }

    @Test
    void qualityIsForwardedOnlyWhenConfigured() throws Exception {
        service("gpt-image-1", "1024x1024", "high").generateImage(analysis(), null);
        assertThat(lastBody().getString("quality")).isEqualTo("high");

        service("gpt-image-1", "1024x1024", "").generateImage(analysis(), null);
        assertThat(lastBody().containsKey("quality")).isFalse();
    }

    @Test
    void nonGptModelsKeepTheirOriginalSize() throws Exception {
        service("cogview-3-flash", "768x1024", "").generateImage(analysis(), null);
        assertThat(lastBody().getString("size")).isEqualTo("768x1024");
    }

    @Test
    void dallE3UsesItsOwnSizeTiers() throws Exception {
        service("dall-e-3", "768x1024", "").generateImage(analysis(), null);
        assertThat(lastBody().getString("size")).isEqualTo("1024x1792");
    }
}
