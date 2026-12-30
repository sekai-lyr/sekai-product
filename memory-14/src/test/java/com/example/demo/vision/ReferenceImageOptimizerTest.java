package com.example.demo.vision;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 参考图压缩器的行为约束：缩小、转 JPEG、可缓存、失败必须回退原 URL。
 * 这层只是加速，任何失败都不允许影响识图主流程。
 */
class ReferenceImageOptimizerTest {

    private static final String DATA_PREFIX = "data:image/jpeg;base64,";

    private HttpServer server;
    private String baseUrl;
    private final AtomicInteger requests = new AtomicInteger();
    private volatile int status = 200;
    private volatile byte[] payload;

    @BeforeEach
    void startServer() throws IOException {
        payload = tallPng(320, 480);
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/char.png", exchange -> {
            requests.incrementAndGet();
            exchange.getResponseHeaders().set("Content-Type", "image/png");
            exchange.sendResponseHeaders(status, payload.length);
            exchange.getResponseBody().write(payload);
            exchange.close();
        });
        server.start();
        baseUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/char.png";
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private static byte[] tallPng(int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = image.createGraphics();
        graphics.setColor(new Color(90, 140, 200));
        graphics.fillRect(0, 0, width, height);
        graphics.setColor(new Color(230, 200, 120));
        graphics.fillRect(20, 30, width - 40, height / 3);
        graphics.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    @Test
    @DisplayName("长边缩到 160px 并转成 JPEG，体积明显变小")
    void downscalesToJpeg() throws IOException {
        ReferenceImageOptimizer optimizer = new ReferenceImageOptimizer();

        String dataUrl = optimizer.toInlineDataUrl(baseUrl);

        assertThat(dataUrl).startsWith(DATA_PREFIX);
        byte[] jpeg = Base64.getDecoder().decode(dataUrl.substring(DATA_PREFIX.length()));
        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(jpeg));
        assertThat(Math.max(decoded.getWidth(), decoded.getHeight())).isLessThanOrEqualTo(160);
        assertThat(jpeg.length).isLessThan(payload.length);
        assertThat(requests.get()).isEqualTo(1);
    }

    @Test
    @DisplayName("同一 URL 第二次直接命中缓存，不再回源")
    void cachesByUrl() {
        ReferenceImageOptimizer optimizer = new ReferenceImageOptimizer();

        String first = optimizer.toInlineDataUrl(baseUrl);
        String second = optimizer.toInlineDataUrl(baseUrl);

        assertThat(second).isEqualTo(first);
        assertThat(requests.get()).isEqualTo(1);
        assertThat(optimizer.cachedCount()).isEqualTo(1);
    }

    @Test
    @DisplayName("图片取不到时回退原始 URL，不抛异常")
    void fallsBackToOriginalUrl() {
        status = 404;
        ReferenceImageOptimizer optimizer = new ReferenceImageOptimizer();

        assertThat(optimizer.toInlineDataUrl(baseUrl)).isEqualTo(baseUrl);
    }

    @Test
    @DisplayName("已经是 data URL 的输入原样返回")
    void keepsInlineDataUrl() {
        ReferenceImageOptimizer optimizer = new ReferenceImageOptimizer();
        String inline = DATA_PREFIX + "AAAA";

        assertThat(optimizer.toInlineDataUrl(inline)).isEqualTo(inline);
        assertThat(requests.get()).isZero();
    }
}
