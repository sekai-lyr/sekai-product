package com.example.demo.vision;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.core.TtlCache;
import com.example.demo.utils.SafeHttpClientFactory;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

/**
 * 通用网上原图反搜：走百度识图，面向实拍照片（绿植、宠物、地标、票据等）。
 *
 * <p>定位与 SauceNAO 互补：SauceNAO 的图库以动漫/插画/游戏素材为主，对植物、宠物、
 * 旅行景点的实拍照片几乎查不到——给绿意管家和远行向导接它等于白搜。通用识图引擎
 * 索引的是全网图片，实拍照片覆盖好，结果卡片自带来源页网址与来源页标题
 * （标题往往直接写出了植物品种或地标名），正好喂给「证据注入 → 模型核对」这套
 * 与 SauceNAO 相同的架构，只有引擎不同。
 *
 * <p>接口要点（graph.baidu.com 非公开接口，靠客户端抓包行为对齐）：
 * <ul>
 *   <li>第一步 multipart 上传图片（字段名 image），返回 {@code data.url} 结果页地址；</li>
 *   <li>第二步把结果页地址的 {@code /s?} 换成 {@code /ajax/pcsimi?}，拿到相似图列表 JSON，
 *       每条含 {@code fromUrl}（来源页）、{@code name}（来源页标题）、{@code thumbUrl}；</li>
 *   <li>非公开接口可能随百度改版失效：任何一步失败都返回 null 静默降级，不影响识图主流程。</li>
 * </ul>
 */
@Slf4j
@Service
public class GeneralImageSearchService {

    /** 最多采几张来源卡：第一张通常是主来源，后面两张的标题可以帮模型交叉确认品种/地标名。 */
    private static final int MAX_CARDS = 3;

    /** 反搜结果缓存：图片 SHA-256 为键，1 小时过期，与 SauceNAO 通道策略一致。 */
    private final TtlCache<String, GeneralMatch> cache = new TtlCache<>(3600 * 1000L, 128);

    private final java.net.http.HttpClient httpClient =
            SafeHttpClientFactory.create(Duration.ofSeconds(12));

    /**
     * 一条可用的反搜结论：pageUrl 是主来源页网址，title 是它的页面标题，
     * otherTitles 是其余相似来源的标题（交叉确认用，可为空）。
     */
    public record GeneralMatch(String pageUrl, String title, String otherTitles) {}

    /** 通用入口：直接吃 data URL，与 SauceNaoService.search(String) 形态一致。失败返回 null。 */
    public GeneralMatch search(String imageDataUrl) {
        ImageData image = decode(imageDataUrl);
        if (image == null || image.bytes().length == 0) return null;
        String hash = sha256(image.bytes());
        GeneralMatch cached = cache.get(hash);
        if (cached != null) {
            log.info("general image search cache hit: {}", cached.title());
            return cached;
        }
        try {
            String resultPageUrl = upload(image.bytes(), image.mimeType());
            if (resultPageUrl == null) return null;
            GeneralMatch match = fetchSimilar(resultPageUrl);
            if (match != null) cache.put(hash, match);
            return match;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            log.warn("general image search failed: {}", e.toString());
            return null;
        }
    }

    /** 第一步：上传图片，返回结果页地址（含 sign/sessionid 参数）。 */
    private String upload(byte[] imageBytes, String mimeType) throws Exception {
        String boundary = "----GeneralSearch" + UUID.randomUUID();
        byte[] prefix = ("--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"image\"; filename=\"image\"\r\n"
                + "Content-Type: " + mimeType + "\r\n\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] suffix = ("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] body = new byte[prefix.length + imageBytes.length + suffix.length];
        System.arraycopy(prefix, 0, body, 0, prefix.length);
        System.arraycopy(imageBytes, 0, body, prefix.length, imageBytes.length);
        System.arraycopy(suffix, 0, body, prefix.length + imageBytes.length, suffix.length);

        String uploadUrl = "https://graph.baidu.com/upload?uptime=" + System.currentTimeMillis()
                + "&tn=pc&from=pc&image_source=PC_UPLOAD_IMAGE_FILE"
                + "&range=%7B%22page_from%22%3A%20%22searchIndex%22%7D&ext=%7B%22pos%22%3A%20%22pc%22%7D";
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(uploadUrl))
                .timeout(Duration.ofSeconds(12))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .header("User-Agent", BROWSER_UA)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("general image search upload failed: status={}", response.statusCode());
            return null;
        }
        JSONObject data = JSON.parseObject(response.body()).getJSONObject("data");
        if (data == null) return null;
        String url = data.getString("url");
        return url == null || url.isBlank() ? null : url;
    }

    /** 第二步：按结果页地址拉相似图列表，取前几张带来源页的卡片。 */
    private GeneralMatch fetchSimilar(String resultPageUrl) throws Exception {
        String ajaxUrl = resultPageUrl.replace("/s?", "/ajax/pcsimi?");
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(ajaxUrl))
                .timeout(Duration.ofSeconds(12))
                .header("User-Agent", BROWSER_UA)
                .header("Referer", resultPageUrl)
                .GET()
                .build();
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            log.warn("general image search pcsimi failed: status={}", response.statusCode());
            return null;
        }
        JSONObject data = JSON.parseObject(response.body()).getJSONObject("data");
        JSONArray list = data == null ? null : data.getJSONArray("list");
        if (list == null || list.isEmpty()) {
            log.info("general image search: no similar result");
            return null;
        }
        String pageUrl = null;
        String title = null;
        List<String> others = new ArrayList<>();
        for (int i = 0; i < list.size() && others.size() < MAX_CARDS; i++) {
            JSONObject card = list.getJSONObject(i);
            if (card == null) continue;
            String fromUrl = card.getString("fromUrl");
            String name = clean(card.getString("name"));
            if (name == null) name = clean(card.getString("fromPageTitle"));
            if (fromUrl == null || fromUrl.isBlank() || name == null) continue;
            if (pageUrl == null) {
                pageUrl = fromUrl;
                title = name;
            } else {
                others.add(name);
            }
        }
        if (pageUrl == null) return null;
        String otherTitles = others.isEmpty() ? null : String.join("；", others);
        log.info("general image search matched: {}", title);
        return new GeneralMatch(pageUrl, title, otherTitles);
    }

    /** 与 SauceNAO 通道同构的证据渲染：注入 → 模型核对 → 回答末尾保留原图行。 */
    public String contextFor(GeneralMatch match, String domainHint) {
        StringBuilder sb = new StringBuilder();
        sb.append("【相似网页检索线索】通用图库检索找到相似图片所在网页，不证明已找到原图，"
                + "来源页标题往往写明了对象名称，但可能张冠李戴，必须先与画面特征核对一致后再采信。\n")
                .append("相似来源：").append(match.pageUrl()).append('\n')
                .append("来源：百度识图");
        if (match.title() != null) sb.append("\n来源页标题：").append(match.title());
        if (match.otherTitles() != null) sb.append("\n其他相似来源标题：").append(match.otherTitles());
        if (domainHint != null && !domainHint.isBlank()) sb.append('\n').append(domainHint.trim());
        sb.append("\n引用时标注「相似来源：").append(match.pageUrl())
                .append("」，不得当作原图出处或身份已确认的证据。");
        return sb.toString();
    }

    private static final String BROWSER_UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

    private record ImageData(String mimeType, byte[] bytes) {}

    private static ImageData decode(String imageDataUrl) {
        if (imageDataUrl == null) return null;
        int comma = imageDataUrl.indexOf(',');
        if (comma <= 0 || !imageDataUrl.startsWith("data:")) return null;
        String metadata = imageDataUrl.substring(5, comma);
        int semicolon = metadata.indexOf(';');
        String mimeType = semicolon > 0 ? metadata.substring(0, semicolon) : "image/jpeg";
        try {
            return new ImageData(mimeType, Base64.getDecoder().decode(imageDataUrl.substring(comma + 1)));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String sha256(byte[] bytes) {
        try {
            return java.util.HexFormat.of().formatHex(
                    java.security.MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (Exception e) {
            return UUID.randomUUID().toString();
        }
    }

    private static String clean(String s) {
        if (s == null || s.isBlank()) return null;
        String t = s.replaceAll("<[^>]+>", "").replaceAll("\\s+", " ").trim();
        return t.isEmpty() ? null : t;
    }
}
