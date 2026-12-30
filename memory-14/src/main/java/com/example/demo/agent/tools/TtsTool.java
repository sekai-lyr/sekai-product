package com.example.demo.agent.tools;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.tts.BaiduTtsService;
import com.example.demo.tts.EdgeTtsService;
import com.example.demo.tts.XfTtsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
/**
语音合成工具。
 *
 * <p>按 {@code TTS_PROVIDER} 决定主通道，失败后按「百度 → Edge → 讯飞」的顺序降级：
 * <ul>
 *   <li>baidu：百度翻译发音，免密钥，纯 HTTP，稳定性最高（默认）；</li>
 *   <li>edge：微软神经语音，免密钥，音质最好，但 2024 年后 DRM 校验常返回 403；</li>
 *   <li>xfyun：讯飞流式合成，需要正确的 APIKey/APISecret。</li>
 * </ul>
 * 这样演示时不会再因为某一家凭据配错，导致「语音功能不可用」。
 */
public class TtsTool extends BaseTool {

    private static final Logger logger = LoggerFactory.getLogger(TtsTool.class);
    private static final String TOOL_NAME = "synthesizeSpeech";
    private static final String TOOL_DESCRIPTION = "将文本内容合成为语音，返回MP3音频文件";
    private static final String UPLOAD_DIR = "./uploads";

    private final XfTtsService xfTtsService;
    private final EdgeTtsService edgeTtsService;
    private final BaiduTtsService baiduTtsService;
    private final ToolDefinition toolDefinition;

    @Value("${tts.provider:baidu}")
    private String provider = "baidu";

    @Value("${tts.fallback-enabled:true}")
    private boolean fallbackEnabled = true;

    public TtsTool(XfTtsService xfTtsService, EdgeTtsService edgeTtsService,
                   BaiduTtsService baiduTtsService) {
        this.xfTtsService = xfTtsService;
        this.edgeTtsService = edgeTtsService;
        this.baiduTtsService = baiduTtsService;
        this.toolDefinition = ToolDefinition.builder()
                .name(TOOL_NAME)
                .description(TOOL_DESCRIPTION)
                .parameter("text", "string", "待合成的文本内容")
                .required("text")
                .build();
    }

    @Override
    public String getName() {
        return TOOL_NAME;
    }

    @Override
    public String getDescription() {
        return TOOL_DESCRIPTION;
    }

    @Override
    public ToolDefinition getDefinition() {
        return toolDefinition;
    }

    @Override
    public ToolResult<String> execute(JSONObject params) {
        String text = params.getString("text");

        if (text == null || text.trim().isEmpty()) {
            return ToolResult.failure("请提供需要合成语音的文本内容");
        }

        logger.info("Executing TTS tool for text (first 50 chars): {}",
                text.length() > 50 ? text.substring(0, 50) + "..." : text);

        List<String> failures = new ArrayList<>();
        for (String channel : channelOrder()) {
            try {
                byte[] audioData = synthesize(channel, text);
                String filePath = saveAudioToFile(audioData);
                if (!failures.isEmpty()) {
                    logger.warn("语音合成主通道失败，已由 {} 兜底：{}", channel, failures);
                }
                logger.info("TTS synthesis completed via {}, saved to: {}", channel, filePath);
                return ToolResult.success(filePath);
            } catch (Exception e) {
                String reason = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
                logger.warn("TTS channel {} failed: {}", channel, reason);
                failures.add(label(channel) + "：" + reason);
                if (!fallbackEnabled) {
                    break;
                }
            }
        }
        return ToolResult.failure("语音合成失败（" + String.join("；", failures) + "）");
    }

    private byte[] synthesize(String channel, String text) throws Exception {
        switch (channel) {
            case "xfyun":
                return xfTtsService.synthesizeToMp3(text);
            case "edge":
                return edgeTtsService.synthesizeToMp3(text);
            case "baidu":
            default:
                return baiduTtsService.synthesizeToMp3(text);
        }
    }

    /** 主通道由配置决定，其余按可靠性依次兜底。 */
    private List<String> channelOrder() {
        String primary = provider == null ? "baidu" : provider.trim().toLowerCase();
        switch (primary) {
            case "xfyun":
                return List.of("xfyun", "baidu", "edge");
            case "edge":
                return List.of("edge", "baidu", "xfyun");
            case "baidu":
            default:
                return List.of("baidu", "edge", "xfyun");
        }
    }

    private String label(String channel) {
        switch (channel) {
            case "xfyun":
                return "讯飞";
            case "edge":
                return "Edge";
            default:
                return "百度";
        }
    }

    private String saveAudioToFile(byte[] audioData) throws IOException {
        Path uploadPath = Paths.get(UPLOAD_DIR);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String fileName = "tts_" + UUID.randomUUID().toString() + ".mp3";
        Path filePath = uploadPath.resolve(fileName);

        try (FileOutputStream fos = new FileOutputStream(filePath.toFile())) {
            fos.write(audioData);
        }

        return filePath.toAbsolutePath().toString();
    }
}
