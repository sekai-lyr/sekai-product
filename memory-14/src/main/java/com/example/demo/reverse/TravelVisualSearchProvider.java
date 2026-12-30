package com.example.demo.reverse;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.core.TtlCache;
import com.example.demo.utils.SafeHttpClientFactory;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;

/**
 * 旅行域反搜：通用视觉反搜端点，默认 Bing Visual Search v7。
 *
 * <p>与另外两个域同架构：图片指纹缓存 → multipart 直传 → 取可用首条 → 渲染证据上下文。
 * 领域差异只在端点与解析——地标/景区照片既不在 pixiv 图库（SauceNAO）也不在植物图库
 * （PlantNet）里，必须用通用网络图库反搜，找「哪些网页包含这张图」。
 *
 * <p>端点可整体替换（反搜层「按域换网址」的落点）：URL、鉴权头名、密钥三项都是配置，
 * 换供应商（如 Google Vision images:annotate、或其它兼容服务）时改配置并按新响应
 * 调整 {@link #parseMatch} 即可，调用方与架构不动。密钥未配时本 Provider 自动停用。
 *
 * <p>解析按 Bing Visual Search v7 的 tags → actions 结构走，全部防御式取值：
 * PagesIncluding action 的 value 列表就是「包含此图的网页」，反向匹配本身是确定的，
 * 但不代表画面身份一定正确；没有提供分数时记为未知，不设置身份确认阈值。
 * Bing 查不到时 pagesWithMatchingImages 为空，
 * 我们返回 null，不会硬凑。
 */
@Slf4j
@Service
public class TravelVisualSearchProvider implements ReverseImageSearchProvider {

    private final TtlCache<String, ReverseSearchMatch> cache = new TtlCache<>(3600 * 1000L, 128);

    private final java.net.http.HttpClient httpClient =
            SafeHttpClientFactory.create(Duration.ofSeconds(15));

    /** 视觉反搜端点。默认 Bing Visual Search；换供应商改这里。 */
    @Value("${reverse.travel.url:https://api.bing.microsoft.com/v7.0/images/visualsearch}")
    private String endpointUrl = "https://api.bing.microsoft.com/v7.0/images/visualsearch";

    /** API 密钥。留空即停用旅行域反搜。 */
    @Value("${reverse.travel.api-key:}")
    private String apiKey;

    /** 鉴权头名：Bing 用 Ocp-Apim-Subscription-Key；换供应商时跟着端点一起换。 */
    @Value("${reverse.travel.auth-header:Ocp-Apim-Subscription-Key}")
    private String authHeader = "Ocp-Apim-Subscription-Key";

    /** 单次请求超时（秒）。 */
    @Value("${reverse.travel.timeout-seconds:15}")
    private long timeoutSeconds = 15;

    @Override
    public boolean enabled() {
        return apiKey != null && !apiKey.isBlank();
    }

    @Override
    public ReverseSearchMatch search(String imageDataUrl) {
        if (!enabled()) return null;

        ImageData image = decode(imageDataUrl);
        if (image == null || image.bytes().length == 0) return null;
        String imageHash = sha256(image.bytes());

        ReverseSearchMatch cached = cache.get(imageHash);
        if (cached != null) {
            log.info("travel reverse search cache hit: {}", cached.primaryUrl());
            return cached;
        }

        String boundary = "----TravelReverse" + UUID.randomUUID();
        byte[] prefix = ("--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"image\"; filename=\"image\"\r\n"
                + "Content-Type: " + image.mimeType() + "\r\n\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] suffix = ("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] body = new byte[prefix.length + image.bytes().length + suffix.length];
        System.arraycopy(prefix, 0, body, 0, prefix.length);
        System.arraycopy(image.bytes(), 0, body, prefix.length, image.bytes().length);
        System.arraycopy(suffix, 0, body, prefix.length + image.bytes().length, suffix.length);

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpointUrl))
                    .timeout(Duration.ofSeconds(Math.max(5, timeoutSeconds)))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .header(authHeader, apiKey)
                    .header("User-Agent", "SekaiAI/1.0")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("travel reverse search failed: status={}", response.statusCode());
                return null;
            }
            JSONObject root = JSON.parseObject(response.body());
            ReverseSearchMatch match = parseMatch(root);
            if (match == null) {
                log.info("travel reverse search: no matching page for {}", imageHash.substring(0, 12));
                return null;
            }
            cache.put(imageHash, match);
            log.info("travel reverse search matched: {}", match.primaryUrl());
            return match;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            log.warn("travel reverse search failed: {}", e.toString());
            return null;
        }
    }

    /**
     * 防御式解析：tags[].actions[] 里找 PagesIncluding，取第一条带网址的记录。
     * 任何结构不合预期都返回 null，由调用方走纯视觉模型链路。
     */
    private ReverseSearchMatch parseMatch(JSONObject root) {
        if (root == null) return null;
        JSONArray tags = root.getJSONArray("tags");
        if (tags == null) return null;
        for (int i = 0; i < tags.size(); i++) {
            JSONObject tag = tags.getJSONObject(i);
            if (tag == null) continue;
            JSONArray actions = tag.getJSONArray("actions");
            if (actions == null) continue;
            for (int j = 0; j < actions.size(); j++) {
                JSONObject action = actions.getJSONObject(j);
                if (action == null || !"PagesIncluding".equals(action.getString("actionType"))) continue;
                JSONObject data = action.getJSONObject("data");
                JSONArray value = data == null ? null : data.getJSONArray("value");
                if (value == null || value.isEmpty()) continue;
                for (int k = 0; k < value.size(); k++) {
                    JSONObject page = value.getJSONObject(k);
                    if (page == null) continue;
                    String url = page.getString("hostPageUrl");
                    if (url == null || url.isBlank()) url = page.getString("webSearchUrl");
                    if (url == null || url.isBlank()) continue;
                    return new ReverseSearchMatch(
                            Double.NaN,
                            url,
                            "视觉反搜（包含此图的网页）",
                            textOrNull(page.getString("name")),
                            textOrNull(page.getString("hostPageDisplayUrl")),
                            null);
                }
            }
        }
        return null;
    }

    @Override
    public String contextFor(ReverseSearchMatch match) {
        StringBuilder sb = new StringBuilder();
        sb.append("【系统补充：网络图片反搜结果】网络图库检索到包含该图片的网页，以下信息来自网页元数据，"
                + "必须先与画面特征核对一致后再采信，冲突时以画面为准。\n")
                .append("来源网页：").append(match.primaryUrl()).append('\n')
                .append("来源：").append(match.sourceName() == null ? "网络图库" : match.sourceName());
        if (match.title() != null) sb.append("\n页面标题：").append(match.title());
        if (match.author() != null) sb.append("\n站点：").append(match.author());
        if (match.tags() != null) sb.append("\n").append(match.tags());
        sb.append("\n页面标题只能说明「这张图被用在什么页面」，不说明「画面里是什么」，结论仍需结合画面给出。");
        return sb.toString();
    }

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

    private static String textOrNull(String s) {
        if (s == null || s.isBlank()) return null;
        String t = s.replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim();
        return t.isEmpty() ? null : t;
    }
}
