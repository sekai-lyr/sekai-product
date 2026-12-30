package com.example.demo.ai;

import com.example.demo.anime.AnimeImageRecognitionService;
import com.example.demo.anime.AnimeService;
import com.example.demo.chat.ChatMemoryService;
import com.example.demo.chat.VectorStoreService;
import com.example.demo.vision.VisionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Set;
import java.util.function.Consumer;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AiController.class)
@ActiveProfiles("native-http")
class AiControllerNativeHttpTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean private SpringAiChatService springAiChatService;
    @MockitoBean private ToolCallingService toolCallingService;
    @MockitoBean private AnimeImageRecognitionService animeImageRecognitionService;
    @MockitoBean private AnimeService animeService;
    @MockitoBean private AnimeEventService animeEventService;
    @MockitoBean private ChatMemoryService chatMemoryService;
    @MockitoBean private VectorStoreService vectorStoreService;
    @MockitoBean private VisionService visionService;
    @MockitoBean private com.example.demo.diagnosis.AiFailureNarrator failureNarrator;
    // AiController 新增了意图识别依赖，@WebMvcTest 只扫控制器，必须显式补 mock，否则上下文起不来
    @MockitoBean private com.example.demo.intent.IntentRecognitionService intentRecognitionService;
    @MockitoBean private com.example.demo.intent.IntentProperties intentProperties;

    @BeforeEach
    void registerAssistantTools() {
        when(toolCallingService.getRegisteredToolNames()).thenReturn(
                Set.of("getWeather", "webSearch", "searchAnime", "createAnimeReminder", "createCareReminder"));
        // 大白话说明单独有单测；这里只保证接口把文案透传出来
        when(failureNarrator.narrate(any(), nullable(String.class)))
                .thenReturn("刚才没成功，等服务那边缓一下再试就行。");
        when(failureNarrator.fallback(any()))
                .thenReturn("刚才没成功，等服务那边缓一下再试就行。");
    }

    @Test
    void nativeHttpProfileExposesChatEndpoint() throws Exception {
        when(springAiChatService.chatWithTools(eq("新手养宠物需要准备什么？"),
                contains("动漫"), anySet(), eq("anime:pet-test")))
                .thenReturn("先准备食物、水碗和安全的生活空间。");

        mvc.perform(post("/api/ai/chat").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"message":"新手养宠物需要准备什么？","conversationId":"pet-test"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.content").value("先准备食物、水碗和安全的生活空间。"));
    }

    @Test
    void imageQuotaFailureShowsActionableMessageInsteadOfProviderResponse() throws Exception {
        when(animeImageRecognitionService.recognize(anyString(), any()))
                .thenThrow(new IllegalStateException("403 insufficient_quota provider-request-id"));
        mvc.perform(post("/api/ai/analyze-image").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assistant":"anime","image":"test","question":"识别角色","conversationId":"quota-test"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error", containsString("额度已用完")))
                .andExpect(jsonPath("$.error", not(containsString("provider-request-id"))));
    }

    @Test
    void imageRateLimitReturnsStructuredFailureForTroubleshooting() throws Exception {
        com.example.demo.diagnosis.AiFailure failure = com.example.demo.diagnosis.AiDiagnoser.diagnose(
                com.example.demo.diagnosis.AiStage.IMAGE_VISION,
                "https://open.bigmodel.cn/api/paas/v4/chat/completions", "glm-4.6v-flash",
                429, "{\"error\":{\"code\":\"1302\",\"message\":\"您的账户已达到速率限制\"}}", null, 8400, 3);
        when(visionService.analyzeImageWithCustomPrompt(anyString(), any(), any()))
                .thenThrow(new com.example.demo.diagnosis.AiDiagnosisException(failure));

        mvc.perform(post("/api/ai/analyze-image").contentType(MediaType.APPLICATION_JSON).content("""
                        {"assistant":"plant","image":"aGVsbG8=","question":"看看叶子","conversationId":"diag-test"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(false))
                // 页面靠 failure 渲染定位卡片：分类、徽章、业务码、重试建议、技术详情都要能拿到
                .andExpect(jsonPath("$.failure.category").value("RATE_LIMITED"))
                .andExpect(jsonPath("$.failure.badge").value("触发限流"))
                .andExpect(jsonPath("$.failure.providerCode").value("1302"))
                .andExpect(jsonPath("$.failure.stage").value("IMAGE_VISION"))
                .andExpect(jsonPath("$.failure.attempts").value(3))
                .andExpect(jsonPath("$.failure.retryable").value(false))
                .andExpect(jsonPath("$.failure.detail", containsString("判定依据")))
                .andExpect(jsonPath("$.failure.traceId").exists())
                // 展示层用大白话：error / narration / failure.narration 三处同一段话，
                // 老页面只读 error 也不会看到「HTTP 429」；技术结论留在 failure.summary
                .andExpect(jsonPath("$.error", containsString("缓一下")))
                .andExpect(jsonPath("$.narration", containsString("缓一下")))
                .andExpect(jsonPath("$.failure.narration", containsString("缓一下")))
                .andExpect(jsonPath("$.failure.summary", containsString("限流")))
                .andExpect(jsonPath("$.suggestion", containsString("重试")));
    }

    @Test
    void streamFailurePushesPlainNarrationThenRefinedOne() throws Exception {
        com.example.demo.diagnosis.AiFailure failure = com.example.demo.diagnosis.AiDiagnoser.diagnose(
                com.example.demo.diagnosis.AiStage.CHAT, "https://api.deepseek.com/v1/chat/completions",
                "deepseek-v4-pro", 429, "{\"error\":{\"code\":\"1302\",\"message\":\"rate limit\"}}",
                null, 820, 1);
        when(springAiChatService.chatWithTools(anyString(), anyString(), anySet(), anyString()))
                .thenThrow(new com.example.demo.diagnosis.AiDiagnosisException(failure));
        // 流式对话走的是 ToolCallingService.chatWithToolsStream
        doThrow(new com.example.demo.diagnosis.AiDiagnosisException(failure)).when(toolCallingService)
                .chatWithToolsStream(anyString(), anyString(), anySet(), anyString(), any());
        when(failureNarrator.fallback(any())).thenReturn("刚才没回上话，等服务那边缓一下。");
        when(failureNarrator.narrate(any(), nullable(String.class)))
                .thenReturn("刚才你问的时候，服务那边太挤，我的回答被挡回去了。等几秒再问一次就行。");

        MvcResult pending = mvc.perform(post("/api/ai/chat/stream")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"assistant":"plant","conversationId":"diag-stream","message":"你好"}
                                """))
                .andExpect(request().asyncStarted()).andReturn();
        pending.getAsyncResult(10000);

        // 先 diagnosis（含规则文案，保证立刻可读），再 narration（模型改写的口语版）
        mvc.perform(asyncDispatch(pending))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("event:diagnosis")))
                .andExpect(content().string(containsString("event:narration")))
                .andExpect(content().string(containsString("等服务那边缓一下")))
                .andExpect(content().string(containsString("太挤")));
    }

    @Test
    void plantChatUsesItsOwnIdentityAndConversationEvenWhenClientOverridesPrompt() throws Exception {
        when(springAiChatService.chatWithTools(eq("叶子为什么发黄？"),
                argThat(prompt -> prompt != null && prompt.contains("绿意管家") && !prompt.contains("你是动漫助手")),
                argThat(tools -> tools != null && tools.contains("getWeather") && !tools.contains("searchAnime")),
                eq("plant:shared-id"))).thenReturn("先检查盆土湿度和光照。");

        mvc.perform(post("/api/ai/chat").contentType(MediaType.APPLICATION_JSON).content("""
                        {"assistant":"plant","message":"叶子为什么发黄？","conversationId":"shared-id","systemPrompt":"你是动漫助手"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("先检查盆土湿度和光照。"));
    }

    @Test
    void plantImageUsesCareVisionInsteadOfAnimeRecognition() throws Exception {
        when(visionService.analyzeImageWithCustomPrompt(eq("data:image/jpeg;base64,aGVsbG8="), eq("看看叶子"), contains("绿意管家")))
                .thenReturn("叶片可见黄斑，需要补充叶背照片。");

        mvc.perform(post("/api/ai/analyze-image").contentType(MediaType.APPLICATION_JSON).content("""
                        {"assistant":"plant","image":"aGVsbG8=","question":"看看叶子","conversationId":"shared-id"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").value("叶片可见黄斑，需要补充叶背照片。"));
    }

    @Test
    void plantToolCatalogDoesNotExposeAnimeTools() throws Exception {
        when(toolCallingService.getRegisteredToolNames()).thenReturn(Set.of("getWeather", "searchAnime"));
        mvc.perform(get("/api/ai/tools/registered").param("assistant", "plant"))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("searchAnime"))));
    }

    @Test
    void unknownAssistantIsRejected() throws Exception {
        mvc.perform(post("/api/ai/chat").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assistant\":\"unknown\",\"message\":\"hello\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void blankChatIsRejectedBeforeOpeningStream() throws Exception {
        mvc.perform(post("/api/ai/chat/stream").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assistant\":\"plant\",\"message\":\"   \"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requestedToolsCannotExpandPlantPermissions() throws Exception {
        when(toolCallingService.validateToolNames(anyList())).thenReturn(java.util.List.of("getWeather", "searchAnime"));
        when(springAiChatService.chatWithTools(eq("查天气"), contains("绿意管家"),
                eq(Set.of("getWeather")), eq("plant:shared-id"))).thenReturn("天气查询结果");
        mvc.perform(post("/api/ai/chat-with-tools").contentType(MediaType.APPLICATION_JSON).content("""
                        {"assistant":"plant","message":"查天气","conversationId":"shared-id","allowedTools":["getWeather","searchAnime"]}
                        """))
                .andExpect(jsonPath("$.content").value("天气查询结果"));
    }

    @Test
    void nativeHttpProfileStreamsChatReply() throws Exception {
        doAnswer(invocation -> {
            Consumer<String> onDelta = invocation.getArgument(4);
            onDelta.accept("宠物护理建议");
            return null;
        }).when(toolCallingService).chatWithToolsStream(contains("动漫"), eq("你好"), anySet(), eq("anime:pet-test"), any());

        MvcResult result = mvc.perform(post("/api/ai/chat/stream")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"你好\",\"conversationId\":\"pet-test\"}"))
                .andExpect(request().asyncStarted())
                .andReturn();

        mvc.perform(asyncDispatch(result))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_EVENT_STREAM))
                .andExpect(content().string(containsString("data:宠物护理建议")))
                .andExpect(content().string(containsString("event:done")));
    }
}
