package com.example.demo.vision;

import com.example.demo.core.TtlCache;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Base64;
import java.util.Iterator;

/**
 * 候选参考图压缩器：把外部图片（AniList 的角色立绘、封面）下载后缩到长边 160px，
 * 以 data URL 形式内联进多模态请求。
 *
 * <p>为什么要做：{@code analyzeImageWithReferences} 原来直接把 URL 交给模型平台，
 * 12 张候选图要由平台逐张回源抓取，一次比较耗时 26–34 秒（实测 glm-4.6v-flash）。
 * 改成内联小图后省掉这段回源，且图片本身只有几十 KB，请求体仍然很小。</p>
 *
 * <p>失败一律回退原始 URL —— 这里只做加速，不能成为新的失败点。</p>
 */
@Component
public class ReferenceImageOptimizer {

    private static final Logger log = LoggerFactory.getLogger(ReferenceImageOptimizer.class);

    /** 长边像素。角色立绘缩到这个尺寸仍能分辨发色、瞳色与服装轮廓。 */
    private static final int MAX_EDGE = 160;
    private static final float JPEG_QUALITY = 0.8f;
    /** 单张原图上限，超过直接放弃压缩（多半不是头像）。 */
    private static final int MAX_DOWNLOAD_BYTES = 4 * 1024 * 1024;

    /** URL → data URL。图片内容不会变，给足 6 小时；最多缓存 256 张。 */
    private final TtlCache<String, String> cache = new TtlCache<>(6 * 3600 * 1000L, 256);

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(4))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    /**
     * @return 可直接放进 image_url 的字符串：压缩成功为 data:image/jpeg;base64,...；
     *         失败或超限则原样返回入参 URL
     */
    public String toInlineDataUrl(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) return imageUrl;
        if (imageUrl.startsWith("data:")) return imageUrl;

        String cached = cache.get(imageUrl);
        if (cached != null) return cached;

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(imageUrl))
                    .timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "SekaiAI/1.0")
                    .GET()
                    .build();
            HttpResponse<byte[]> response = httpClient.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (response.statusCode() != 200) {
                log.debug("reference image fetch failed: status={}, url={}", response.statusCode(), imageUrl);
                return imageUrl;
            }
            byte[] original = response.body();
            if (original == null || original.length == 0 || original.length > MAX_DOWNLOAD_BYTES) return imageUrl;

            BufferedImage source = ImageIO.read(new ByteArrayInputStream(original));
            if (source == null) return imageUrl;

            byte[] jpeg = toJpeg(scaleDown(source));
            if (jpeg == null) return imageUrl;

            String dataUrl = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(jpeg);
            cache.put(imageUrl, dataUrl);
            return dataUrl;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return imageUrl;
        } catch (Exception e) {
            // 网络抖动、图片格式怪异都只是「没能加速」，不该影响识图主流程
            log.debug("reference image optimization skipped: {}, reason={}", imageUrl, e.toString());
            return imageUrl;
        }
    }

    /** 长边超过 {@link #MAX_EDGE} 才缩放，并统一转成 RGB（JPEG 不支持透明通道）。 */
    private BufferedImage scaleDown(BufferedImage source) {
        int width = source.getWidth();
        int height = source.getHeight();
        double factor = Math.min(1.0, (double) MAX_EDGE / Math.max(width, height));
        int targetWidth = Math.max(1, (int) Math.round(width * factor));
        int targetHeight = Math.max(1, (int) Math.round(height * factor));

        BufferedImage target = new BufferedImage(targetWidth, targetHeight, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, targetWidth, targetHeight);
            graphics.drawImage(source, 0, 0, targetWidth, targetHeight, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private byte[] toJpeg(BufferedImage image) {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) return null;
        ImageWriter writer = writers.next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream stream = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(stream);
            ImageWriteParam param = writer.getDefaultWriteParam();
            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(JPEG_QUALITY);
            }
            writer.write(null, new IIOImage(image, null, null), param);
            return out.toByteArray();
        } catch (Exception e) {
            log.debug("jpeg encode failed: {}", e.toString());
            return null;
        } finally {
            writer.dispose();
        }
    }

    /** 供测试与监控使用：当前已缓存的参考图数量。 */
    public int cachedCount() {
        return cache.size();
    }
}
