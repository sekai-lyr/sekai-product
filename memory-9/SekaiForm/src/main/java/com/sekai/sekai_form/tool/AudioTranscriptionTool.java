package com.sekai.sekai_form.tool;

import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sekai.sekai_form.agent.AgentAttachment;
import com.sekai.sekai_form.agent.AgentExecutionContext;
import com.sekai.sekai_form.agent.ToolResult;
import com.sekai.sekai_form.service.AsrService;
import org.springframework.stereotype.Component;

/** Transcribes an uploaded audio attachment through a configured ASR provider. */
@Component
public class AudioTranscriptionTool implements AgentTool {
    private final AsrService asrService;

    public AudioTranscriptionTool(AsrService asrService) {
        this.asrService = asrService;
    }

    @Override public String name() { return "transcribe_audio"; }
    @Override public String description() { return "将用户上传的语音通过已配置的 ASR 服务转写为文字；未配置时明确提示。"; }
    @Override public ObjectNode getParametersSchema() { return AgentToolSupport.schema(new String[][]{{"prompt", "string", "语音相关问题"}}); }

    @Override public ToolResult<?> execute(ObjectNode args, AgentExecutionContext context) {
        AgentAttachment audio = findAudio(context);
        if (audio == null) return ToolResult.failure("没有可处理的语音附件", false);
        try {
            String text = asrService.transcribe(audio);
            if (text == null || text.isBlank()) return ToolResult.failure("语音转写没有返回文字", true);
            return ToolResult.success("语音转写完成", text.trim());
        } catch (AsrService.UnavailableException ex) {
            return ToolResult.failure("未配置语音转写服务，请设置 ASR_API_URL 与 ASR_API_KEY", false);
        } catch (Exception ex) {
            return ToolResult.failure("语音转写服务暂时不可用", true);
        }
    }

    private AgentAttachment findAudio(AgentExecutionContext context) {
        for (AgentAttachment item : context.getRequest().getAttachments()) {
            if (item.isAudio()) return item;
        }
        AgentAttachment last = context.getSessionStateService().getLastAttachment(context.getRequest().getConversationId());
        return last != null && last.isAudio() ? last : null;
    }
}
