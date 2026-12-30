package com.example.demo.ai;

import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 文档工具必须对三个助手都可见，否则前端上传了文件模型也调不到。
 */
class AssistantDocumentToolTest {

    private static final Set<String> REGISTERED = Set.of(
            "analyzeFile", "generateImage", "synthesizeSpeech", "getCurrentTime", "getWeather",
            "webSearch", "searchLocalKnowledge", "getLocationInfo", "createCareReminder",
            "createAnimeReminder", "searchAnime");

    @Test
    void everyAssistantCanReadUploadedDocuments() {
        assertThat(AssistantProfile.ANIME.tools(REGISTERED)).contains("analyzeFile");
        assertThat(AssistantProfile.PLANT.tools(REGISTERED)).contains("analyzeFile");
        assertThat(AssistantProfile.TRAVEL.tools(REGISTERED)).contains("analyzeFile");
    }

    @Test
    void documentPromptTellsModelToCallTheTool() {
        for (AssistantProfile profile : AssistantProfile.values()) {
            assertThat(profile.systemPrompt())
                    .as(profile.name())
                    .contains("已上传文件")
                    .contains("analyzeFile");
        }
    }
}
