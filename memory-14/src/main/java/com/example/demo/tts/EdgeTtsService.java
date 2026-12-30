package com.example.demo.tts;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okio.ByteString;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * Edge TTS：微软 Edge 浏览器的「朗读」通道，免密钥、免注册，中文音色自然。
 *
 * <p>为什么换掉讯飞：讯飞控制台的 APIKey / APISecret 需要与「语音合成（流式版）」服务同屏取，
 * 配错即 401，且免费额度要实名认证。演示环境里这条依赖太脆，改成免密钥通道后不会再因为凭据挡住功能。
 *
 * <p>协议要点（2024 年后微软加了 DRM 校验，少了 {@code Sec-MS-GEC} 会直接 403）：
 * <ol>
 *   <li>握手 URL 带 {@code TrustedClientToken}、{@code ConnectionId}、{@code Sec-MS-GEC}；</li>
 *   <li>先发 {@code Path:speech.config} 声明输出格式；</li>
 *   <li>再发 {@code Path:ssml} 送正文；</li>
 *   <li>二进制帧前 2 字节是头长度，头里带 {@code Path:audio}，其后才是 MP3 数据；</li>
 *   <li>收到 {@code Path:turn.end} 表示结束。</li>
 * </ol>
 */
@Service
public class EdgeTtsService {

    private static final Logger log = LoggerFactory.getLogger(EdgeTtsService.class);

    private static final String TRUSTED_CLIENT_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
    /** 与 token 一起参与 DRM 计算，版本号跟 Edge 浏览器保持一致即可。 */
    private static final String CHROMIUM_FULL_VERSION = "130.0.2849.68";
    private static final String SEC_MS_GEC_VERSION = "1-" + CHROMIUM_FULL_VERSION;
    /** Windows FILETIME 纪元到 Unix 纪元的秒差。 */
    private static final long WINDOWS_EPOCH_OFFSET_SECONDS = 11644473600L;
    private static final String WSS_URL = "wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1";
    private static final String OUTPUT_FORMAT = "audio-24khz-48kbitrate-mono-mp3";
    /** 单次 SSML 不宜过长，按标点切段后逐段合成再拼接。 */
    private static final int MAX_CHUNK_CHARS = 600;

    private final OkHttpClient client;

    /** 下面三个字段带默认值：单测里不走 Spring，@Value 不会注入，留空会导致超时 0 秒直接返回。 */
    @Value("${tts.edge.voice:zh-CN-XiaoxiaoNeural}")
    private String voice = "zh-CN-XiaoxiaoNeural";

    @Value("${tts.edge.rate:+0%}")
    private String rate = "+0%";

    @Value("${tts.timeout-seconds:25}")
    private int timeoutSeconds = 25;

    public EdgeTtsService(OkHttpClient okHttpClient) {
        this.client = okHttpClient.newBuilder()
                .connectTimeout(10, TimeUnit.SECONDS)
                .readTimeout(45, TimeUnit.SECONDS)
                .build();
    }

    public byte[] synthesizeToMp3(String text) throws Exception {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("待合成文本为空");
        }
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        for (String chunk : split(text)) {
            all.write(synthesizeChunk(chunk));
        }
        byte[] audio = all.toByteArray();
        if (audio.length < 1024) {
            throw new IllegalStateException("Edge TTS 返回的音频过短（" + audio.length + " 字节），可能被服务端拒绝");
        }
        return audio;
    }

    private byte[] synthesizeChunk(String text) throws Exception {
        String connectionId = UUID.randomUUID().toString().replace("-", "");
        String url = WSS_URL
                + "?TrustedClientToken=" + TRUSTED_CLIENT_TOKEN
                + "&ConnectionId=" + connectionId
                + "&Sec-MS-GEC=" + secMsGec()
                + "&Sec-MS-GEC-Version=" + SEC_MS_GEC_VERSION;

        Request request = new Request.Builder()
                .url(url)
                .header("Origin", "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold")
                .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                        + "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0")
                .header("Pragma", "no-cache")
                .header("Cache-Control", "no-cache")
                .build();

        AudioCollector collector = new AudioCollector(text);
        WebSocket ws = client.newWebSocket(request, collector);
        try {
            collector.await(timeoutSeconds);
            if (collector.failure != null) {
                throw new IllegalStateException("Edge TTS 连接失败: " + collector.failure.getMessage()
                        + (collector.httpCode > 0 ? "（HTTP " + collector.httpCode + "）" : ""));
            }
            if (collector.audio.size() == 0) {
                throw new IllegalStateException("Edge TTS 未返回音频数据"
                        + (collector.httpCode > 0 ? "（HTTP " + collector.httpCode + "）" : ""));
            }
            return collector.audio.toByteArray();
        } finally {
            ws.close(1000, "done");
            ws.cancel();
        }
    }

    /** DRM 参数：Windows FILETIME tick 向下取整到 5 分钟，再与 token 一起 SHA-256。 */
    static String secMsGec() {
        long ticks = (System.currentTimeMillis() / 1000 + WINDOWS_EPOCH_OFFSET_SECONDS) * 10_000_000L;
        ticks -= ticks % 3_000_000_000L;
        return sha256Upper(ticks + TRUSTED_CLIENT_TOKEN).toUpperCase(Locale.ROOT);
    }

    private static String sha256Upper(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.US_ASCII));
            StringBuilder sb = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                sb.append(String.format("%02X", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException("无法计算 Sec-MS-GEC", e);
        }
    }

    private String configMessage() {
        return "X-Timestamp:" + timestamp() + "\r\n"
                + "Content-Type:application/json; charset=utf-8\r\n"
                + "Path:speech.config\r\n\r\n"
                + "{\"context\":{\"synthesis\":{\"audio\":{\"metadataoptions\":{"
                + "\"sentenceBoundaryEnabled\":\"false\",\"wordBoundaryEnabled\":\"false\"},"
                + "\"outputFormat\":\"" + OUTPUT_FORMAT + "\"}}}}";
    }

    private String ssmlMessage(String text) {
        String ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'>"
                + "<voice name='" + voice + "'>"
                + "<prosody pitch='+0Hz' rate='" + rate + "' volume='+0%'>"
                + escapeXml(text)
                + "</prosody></voice></speak>";
        return "X-RequestId:" + UUID.randomUUID().toString().replace("-", "") + "\r\n"
                + "Content-Type:application/ssml+xml\r\n"
                + "X-Timestamp:" + timestamp() + "\r\n"
                + "Path:ssml\r\n\r\n"
                + ssml;
    }

    private String timestamp() {
        SimpleDateFormat format = new SimpleDateFormat(
                "EEE MMM dd yyyy HH:mm:ss 'GMT+0000 (Coordinated Universal Time)'", Locale.US);
        format.setTimeZone(TimeZone.getTimeZone("UTC"));
        return format.format(new Date());
    }

    private static String escapeXml(String text) {
        return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&apos;");
    }

    /** 按句号/换行切段，避免一次送太长被拒。 */
    static List<String> split(String text) {
        List<String> chunks = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String line : text.split("\\n")) {
            if (!current.isEmpty()) {
                current.append('\n');
            }
            for (int i = 0; i < line.length(); i++) {
                current.append(line.charAt(i));
                boolean sentenceEnd = "。！？!?；;".indexOf(line.charAt(i)) >= 0;
                if (sentenceEnd || current.length() >= MAX_CHUNK_CHARS) {
                    chunks.add(current.toString());
                    current.setLength(0);
                }
            }
            if (current.length() >= MAX_CHUNK_CHARS) {
                chunks.add(current.toString());
                current.setLength(0);
            }
        }
        if (!current.isEmpty()) {
            chunks.add(current.toString());
        }
        if (chunks.isEmpty()) {
            chunks.add(text);
        }
        return chunks;
    }

    private class AudioCollector extends WebSocketListener {
        private final ByteArrayOutputStream audio = new ByteArrayOutputStream();
        private final CountDownLatch done = new CountDownLatch(1);
        /** 必须在 onOpen 里发送，所以创建时注入。 */
        private final String pendingText;
        private volatile Throwable failure;
        private volatile int httpCode;

        AudioCollector(String pendingText) {
            this.pendingText = pendingText;
        }

        @Override
        public void onOpen(WebSocket webSocket, Response response) {
            httpCode = response.code();
            webSocket.send(configMessage());
            webSocket.send(ssmlMessage(pendingText));
        }

        void await(int seconds) throws InterruptedException {
            done.await(seconds, TimeUnit.SECONDS);
        }

        @Override
        public void onMessage(WebSocket webSocket, String text) {
            if (text != null && text.contains("Path:turn.end")) {
                done.countDown();
            }
        }

        @Override
        public void onMessage(WebSocket webSocket, ByteString bytes) {
            byte[] raw = bytes.toByteArray();
            if (raw.length < 2) {
                return;
            }
            int headerLength = ((raw[0] & 0xFF) << 8) | (raw[1] & 0xFF);
            if (raw.length < 2 + headerLength) {
                return;
            }
            String header = new String(raw, 2, headerLength, StandardCharsets.UTF_8);
            if (!header.contains("Path:audio")) {
                return;
            }
            audio.write(raw, 2 + headerLength, raw.length - 2 - headerLength);
        }

        @Override
        public void onFailure(WebSocket webSocket, Throwable t, Response response) {
            failure = t;
            if (response != null) {
                httpCode = response.code();
                String body = "";
                try {
                    if (response.body() != null) {
                        body = response.body().string();
                    }
                } catch (Exception ignored) {
                    // 读不到就算了，日志里已有状态码
                }
                log.warn("Edge TTS 握手失败: HTTP {}, body={}", httpCode,
                        body.length() > 300 ? body.substring(0, 300) : body);
            } else {
                log.warn("Edge TTS 连接异常: {}", t.toString());
            }
            done.countDown();
        }

        @Override
        public void onClosed(WebSocket webSocket, int code, String reason) {
            if (audio.size() == 0) {
                log.warn("Edge TTS 关闭且无音频: code={}, reason={}", code, reason);
            }
            done.countDown();
        }
    }
}
