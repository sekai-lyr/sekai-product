package com.sekai.sekai_form.tool;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sekai.sekai_form.agent.AgentExecutionContext;
import com.sekai.sekai_form.agent.ToolResult;
import com.sekai.sekai_form.service.MediaArtifactService;
import com.sekai.sekai_form.service.TtsService;
import org.springframework.stereotype.Component;

/** Generates real speech audio through a configured TTS provider. */
@Component
public class SpeechSynthesisTool implements AgentTool {
    private final TtsService ttsService;
    private final MediaArtifactService artifactService;

    public SpeechSynthesisTool(TtsService ttsService, MediaArtifactService artifactService) {
        this.ttsService = ttsService;
        this.artifactService = artifactService;
    }

    @Override public String name() { return "synthesize_speech"; }
    @Override public String description() { return "将最终文本通过已配置的 TTS 服务生成可播放的语音附件；未配置时明确提示。"; }
    @Override public ObjectNode getParametersSchema() { return AgentToolSupport.schema(new String[][]{{"text", "string", "需要输出为语音的文本"}}, "text"); }

    @Override public ToolResult<?> execute(ObjectNode args, AgentExecutionContext context) {
        String text = args.path("text").asText(context.getRequest().getMessage());
        try {
            byte[] audio = ttsService.synthesize(text);
            String url = artifactService.saveAudio(audio, "wav");
            return ToolResult.success("语音输出已生成", "audioUrl=" + url);
        } catch (TtsService.UnavailableException ex) {
            return ToolResult.failure("未配置语音输出服务，请设置 TTS_API_URL 与 TTS_API_KEY", false);
        } catch (Exception ex) {
            return ToolResult.failure("语音输出暂时不可用", true);
        }
    }
}
