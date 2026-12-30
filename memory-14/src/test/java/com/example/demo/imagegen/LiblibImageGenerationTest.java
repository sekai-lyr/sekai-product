package com.example.demo.imagegen;

import com.example.demo.config.DashScopeConfig;
import com.example.demo.vision.ImageAnalysisResponse;
import com.sun.net.httpserver.HttpExchange;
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
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * LiblibAI（星流）生图链路：提交任务 → 轮询状态 → 下载成品。
 *
 * <p>这条链路有三个容易悄悄写错、但只在真跑时才暴露的地方，所以都单独断言：
 * 签名参数是否带齐、轮询是否会等到 generateStatus=5、最终是否落盘成真实文件。
 */
class LiblibImageGenerationTest {

    /** 1x1 的合法 PNG，用于让扩展名探测走到 png 分支。 */
    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AF+pwAAAABJRU5ErkJggg==");

    private HttpServer server;
    private String base;

    private final AtomicInteger submitHits = new AtomicInteger();
    private final AtomicInteger customHits = new AtomicInteger();
    private final AtomicInteger statusHits = new AtomicInteger();
    private final List<String> submitQueries = new CopyOnWriteArrayList<>();
    private final List<String> submitBodies = new CopyOnWriteArrayList<>();
    private volatile int successAfterStatusPolls = 2;
    /** 成功那一跳用哪个状态码。5=任务成功；3=已生图（官方语义，同样带图）。 */
    private volatile int successState = 5;
    private Path savedFile;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);

        server.createContext("/api/generate/webui/text2img/ultra", exchange -> {
            submitHits.incrementAndGet();
            submitQueries.add(exchange.getRequestURI().getRawQuery());
            submitBodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            reply(exchange, 200, "{\"code\":0,\"msg\":\"\",\"data\":{\"generateUuid\":\"task-001\"}}");
        });

        // 自定义模型路线（非 ultra）：HttpServer 按最长前缀匹配，ultra 请求仍会走上面那个 context
        server.createContext("/api/generate/webui/text2img", exchange -> {
            customHits.incrementAndGet();
            submitQueries.add(exchange.getRequestURI().getRawQuery());
            submitBodies.add(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            reply(exchange, 200, "{\"code\":0,\"msg\":\"\",\"data\":{\"generateUuid\":\"task-002\"}}");
        });

        server.createContext("/api/generate/webui/status", exchange -> {
            exchange.getRequestBody().readAllBytes();
            int n = statusHits.incrementAndGet();
            if (n < successAfterStatusPolls) {
                // 处理中：刻意给一个非 5 的状态，验证轮询不会把它当成功
                reply(exchange, 200, "{\"code\":0,\"data\":{\"generateUuid\":\"task-001\","
                        + "\"generateStatus\":2,\"generateMsg\":\"处理中\"}}");
            } else {
                String imgUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/img.png";
                reply(exchange, 200, "{\"code\":0,\"data\":{\"generateUuid\":\"task-001\","
                        + "\"generateStatus\":" + successState + ",\"pointsCost\":10,\"accountBalance\":5000,"
                        + "\"images\":[{\"imageUrl\":\"" + imgUrl + "\",\"seed\":42,\"auditStatus\":3}]}}");
            }
        });

        server.createContext("/img.png", exchange -> {
            exchange.getRequestBody().readAllBytes();
            exchange.getResponseHeaders().set("Content-Type", "image/png");
            exchange.sendResponseHeaders(200, PNG.length);
            exchange.getResponseBody().write(PNG);
            exchange.close();
        });

        server.start();
        base = "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @AfterEach
    void stopServer() throws IOException {
        server.stop(0);
        if (savedFile != null) {
            Files.deleteIfExists(savedFile);
        }
    }

    private static void reply(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    private ImageGenerationService service() {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "imageBaseUrl", base);
        ReflectionTestUtils.setField(config, "imageProtocol", "liblib");
        ReflectionTestUtils.setField(config, "liblibAccessKey", "AKtest123456");
        ReflectionTestUtils.setField(config, "liblibSecretKey", "SKtest123456789012345678");
        ReflectionTestUtils.setField(config, "liblibTemplateUuid", "5d7e67009b344550bc1aa6ccbfa1d7f4");
        ReflectionTestUtils.setField(config, "liblibPollIntervalSeconds", 1);
        ReflectionTestUtils.setField(config, "liblibTimeoutSeconds", 20);
        ReflectionTestUtils.setField(config, "liblibTranslatePrompt", false);
        config.init();
        return new ImageGenerationService(config);
    }

    @Test
    void submitsThenPollsUntilSuccessAndSavesFile() throws Exception {
        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setTitle("银发少女");
        analysis.setDescription("站在樱花树下的少女");

        savedFile = Path.of(service().generateImage(analysis, "anime"));

        assertThat(submitHits.get()).isEqualTo(1);
        assertThat(statusHits.get()).isEqualTo(2);       // 第一次「处理中」，第二次成功
        assertThat(Files.exists(savedFile)).isTrue();
        assertThat(Files.readAllBytes(savedFile)).isEqualTo(PNG);
    }

    /**
     * 官方把「3 已生图」和「5 任务成功」都算成功，且 3 阶段 images 里已经有可用地址。
     * 早期把 3 当失败，会让本来出好图的任务直接抛错并浪费一次积分。
     */
    @Test
    void statusThreeWithImagesIsTreatedAsSuccess() throws Exception {
        successAfterStatusPolls = 1;
        successState = 3;

        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setDescription("已生图状态");

        savedFile = Path.of(service().generateImage(analysis, null));

        assertThat(Files.exists(savedFile)).isTrue();
        assertThat(Files.readAllBytes(savedFile)).isEqualTo(PNG);
    }

    @Test
    void submitCarriesAllFourSignatureParams() throws Exception {        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setDescription("test");

        savedFile = Path.of(service().generateImage(analysis, null));

        String query = submitQueries.get(0);
        assertThat(query).contains("AccessKey=AKtest123456")
                .contains("Signature=")
                .contains("Timestamp=")
                .contains("SignatureNonce=");
        // 签名里不能出现明文密钥
        assertThat(query).doesNotContain("SKtest123456789012345678");
    }

    @Test
    void submitBodyUsesTemplateUuidAndEnglishFriendlyParams() throws Exception {
        ImageAnalysisResponse analysis = new ImageAnalysisResponse();
        analysis.setDescription("test");

        savedFile = Path.of(service().generateImage(analysis, null));

        String body = submitBodies.get(0);
        assertThat(body).contains("5d7e67009b344550bc1aa6ccbfa1d7f4")
                .contains("\"aspectRatio\":\"square\"")
                .contains("\"imgCount\":1");
    }
}
