package com.example.demo.tts;

import okhttp3.HttpUrl;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * 百度翻译发音通道：免密钥、纯 HTTP GET、返回 MP3。
 *
 * <p>选它当默认主通道的原因很实际：迅雷/讯飞的凭据要求严（key 与 secret 必须同服务同屏取），
 * Edge 朗读通道 2024 年后加了 DRM 校验（{@code Sec-MS-GEC}），服务端在国内网络下常直接 403；
 * 而百度这个接口只要能上网就能出声，稳定性最高。
 *
 * <p>限制：单次 URL 里的文本太长会被服务端 503，所以按 90 字切段后逐段合成、按顺序拼接音频。
 */
@Service
public class BaiduTtsService {

    private static final Logger log = LoggerFactory.getLogger(BaiduTtsService.class);
    private static final String ENDPOINT = "https://fanyi.baidu.com/gettts";
    /** 实测 114 字可过、500 字 503；取 90 留余量（URL 编码后中文会膨胀 9 倍）。 */
    private static final int MAX_CHUNK_CHARS = 90;

    private final OkHttpClient client;

    public BaiduTtsService(OkHttpClient okHttpClient) {
        this.client = okHttpClient;
    }

    public byte[] synthesizeToMp3(String text) throws IOException {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("待合成文本为空");
        }
        String language = containsChinese(text) ? "zh" : "en";
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        java.util.List<String> chunks = split(text);
        for (int i = 0; i < chunks.size(); i++) {
            if (i > 0) {
                // 连续请求同一个接口容易被判成爬虫并返回 503，段间留一点间隔
                sleepQuietly(250);
            }
            all.write(request(chunks.get(i), language));
        }
        byte[] audio = all.toByteArray();
        if (audio.length < 512) {
            throw new IllegalStateException("百度发音返回的音频过短（" + audio.length + " 字节）");
        }
        return audio;
    }

    private void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private byte[] request(String text, String language) throws IOException {
        HttpUrl url = HttpUrl.parse(ENDPOINT).newBuilder()
                .addQueryParameter("lan", language)
                .addQueryParameter("text", text)
                .addQueryParameter("spd", "5")
                .addQueryParameter("source", "web")
                .build();
        Request request = new Request.Builder()
                .url(url)
                .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                .header("Referer", "https://fanyi.baidu.com/")
                .get()
                .build();

        IOException last = null;
        for (int attempt = 0; attempt < 2; attempt++) {
            if (attempt > 0) {
                sleepQuietly(700);
            }
            try (Response response = client.newCall(request).execute()) {
                ResponseBody body = response.body();
                String contentType = response.header("Content-Type", "");
                if (response.isSuccessful() && body != null && contentType.startsWith("audio")) {
                    byte[] data = body.bytes();
                    log.debug("百度发音成功: {} 字 → {} 字节", text.length(), data.length);
                    return data;
                }
                String preview = body == null ? "" : body.string();
                last = new IOException("百度发音失败，HTTP " + response.code()
                        + "，Content-Type=" + contentType
                        + (preview.isEmpty() ? "" : "，body=" + preview.substring(0, Math.min(preview.length(), 120))));
                // 5xx / 429 多为限流，值得重试；4xx 其余直接失败
                if (response.code() < 500 && response.code() != 429) {
                    throw last;
                }
                log.warn("百度发音第 {} 次失败（{}），准备重试", attempt + 1, response.code());
            }
        }
        throw last == null ? new IOException("百度发音失败") : last;
    }

    private static boolean containsChinese(String text) {
        return text.codePoints().anyMatch(c -> c >= 0x4E00 && c <= 0x9FFF);
    }

    /** 优先在标点处切，避免把词切断导致读音生硬。 */
    static List<String> split(String text) {
        List<String> chunks = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String line : text.split("\\n")) {
            if (!line.isBlank() && !current.isEmpty()) {
                current.append(' ');
            }
            for (int i = 0; i < line.length(); i++) {
                char c = line.charAt(i);
                current.append(c);
                boolean atPunctuation = "。！？；，、.!?,;".indexOf(c) >= 0;
                if (current.length() >= MAX_CHUNK_CHARS || (atPunctuation && current.length() >= 60)) {
                    chunks.add(current.toString());
                    current.setLength(0);
                }
            }
        }
        if (!current.isEmpty()) {
            chunks.add(current.toString());
        }
        return chunks.isEmpty() ? List.of(text) : chunks;
    }
}
