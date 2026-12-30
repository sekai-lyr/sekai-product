package com.example.demo.ai;

import com.example.demo.agent.tools.ImageGenerationTool;
import com.example.demo.agent.tools.TtsTool;
import com.example.demo.agent.tools.ToolResult;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class SpringAiMediaToolsTest {
    @Test
    void exposesMediaLinksAndScopesLocalRetrievalToCurrentConversation() {
        ImageGenerationTool images = mock(ImageGenerationTool.class);
        TtsTool speech = mock(TtsTool.class);
        AssistantKnowledgeService knowledge = mock(AssistantKnowledgeService.class);
        SpringAiTools tools = new SpringAiTools(null, null, null, null, null, null,
                null, null, null, images, speech, null, knowledge);
        ToolCallingService registry = new ToolCallingService(null, tools, null, null, event -> {}, knowledge);
        try {
            assertThat(registry.getRegisteredToolNames())
                    .contains("generateImage", "synthesizeSpeech", "searchLocalKnowledge");
            assertThat(AssistantProfile.PLANT.tools(registry.getRegisteredToolNames()))
                    .contains("searchLocalKnowledge").doesNotContain("generateImage", "synthesizeSpeech");
            when(images.execute(any())).thenReturn(ToolResult.success("./uploads/test.png"));
            when(speech.execute(any())).thenReturn(ToolResult.failure("额度不足"));
            assertThat(tools.generateImage("奇幻壁纸")).contains("/uploads/test.png").doesNotContain("./uploads");
            assertThat(tools.synthesizeSpeech("你好")).contains("操作失败", "额度不足");
            UserContextHolder.setConversationId("anime:test");
            when(knowledge.context("anime", "芙莉莲")).thenReturn("独立资料库没有匹配条目");
            assertThat(tools.searchLocalKnowledge("芙莉莲")).contains("没有匹配条目");
            verify(knowledge).context("anime", "芙莉莲");
        } finally {
            UserContextHolder.clear();
            registry.shutdown();
        }
    }
}
