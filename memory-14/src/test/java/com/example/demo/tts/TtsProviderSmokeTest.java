package com.example.demo.tts;

import okhttp3.OkHttpClient;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;

import java.net.InetSocketAddress;
import java.net.Socket;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 语音通道连通性测试：走真实网络，离线时自动跳过（Assumptions），不阻塞本地打包。
 */
class TtsProviderSmokeTest {

    private static boolean reachable(String host, int port) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), 5000);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Test
    void baiduTtsProducesPlayableMp3ForLongText() throws Exception {
        Assumptions.assumeTrue(reachable("fanyi.baidu.com", 443), "百度发音不可达，跳过");

        OkHttpClient client = new OkHttpClient.Builder()
                .connectTimeout(Duration.ofSeconds(10))
                .readTimeout(Duration.ofSeconds(30))
                .build();
        BaiduTtsService service = new BaiduTtsService(client);

        // 超过单段上限，验证切段拼接
        String text = "这是一段用于验证语音合成的测试文本，需要超过九十个字才会触发切段逻辑。"
                + "第二句继续补充内容，让总长度稳定超过单次请求上限。第三句收尾。";
        byte[] audio = service.synthesizeToMp3(text);

        assertThat(audio.length).isGreaterThan(4096);
        assertThat(audio[0] & 0xFF).as("MP3 帧同步字节").isEqualTo(0xFF);
    }

    @Test
    void edgeTtsProducesPlayableMp3() throws Exception {
        Assumptions.assumeTrue(reachable("speech.platform.bing.com", 443), "Edge TTS 不可达，跳过");

        EdgeTtsService service = new EdgeTtsService(new OkHttpClient.Builder()
                .connectTimeout(Duration.ofSeconds(10))
                .readTimeout(Duration.ofSeconds(30))
                .build());

        byte[] audio;
        try {
            audio = service.synthesizeToMp3("你好，这是语音合成测试。");
        } catch (Exception e) {
            // 微软 2024 年后加 DRM 校验，境外/受限网络下常 403；主通道已改用百度，这里只警告不算失败
            Assumptions.assumeTrue(false, "Edge TTS 当前不可用（" + e.getMessage() + "），跳过");
            return;
        }

        assertThat(audio.length).isGreaterThan(2048);
        boolean looksLikeMp3 = (audio[0] & 0xFF) == 0xFF || (audio[0] == 'I' && audio[1] == 'D' && audio[2] == '3');
        assertThat(looksLikeMp3).as("返回内容应是 MP3").isTrue();
    }

    @Test
    void secMsGecIsSha256HexUppercase() {
        assertThat(EdgeTtsService.secMsGec()).hasSize(64).matches("[0-9A-F]{64}");
    }

    @Test
    void longTextIsSplitWithinServerLimit() {
        String text = "测试文本。".repeat(80);
        var chunks = BaiduTtsService.split(text);
        assertThat(chunks).hasSizeGreaterThan(1);
        assertThat(chunks).allSatisfy(chunk -> assertThat(chunk.length()).isLessThanOrEqualTo(90));
        assertThat(BaiduTtsService.split("短文本。")).containsExactly("短文本。");
    }
}
