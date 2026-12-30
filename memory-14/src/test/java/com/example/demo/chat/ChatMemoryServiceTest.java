package com.example.demo.chat;

import com.example.demo.chat.repository.InMemoryChatMemoryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class ChatMemoryServiceTest {
    private ChatMemoryService memory(int messages, long tokens) {
        ChatMemoryService memory = new ChatMemoryService(new InMemoryChatMemoryRepository());
        memory.setMaxMessages(messages);
        memory.setMaxTokens(tokens);
        ReflectionTestUtils.setField(memory, "summaryThreshold", 3000L);
        ReflectionTestUtils.setField(memory, "summaryKeepRecent", 1);
        return memory;
    }

    @Test
    void summarizesBeforeTokenLimitAndKeepsPreferencesWhenTrimming() throws Exception {
        ChatMemoryService memory = memory(3, 100);
        LlmService llm = mock(LlmService.class);
        when(llm.chat(anyString(), anyString())).thenReturn("喜欢奇幻，图片识别失败。");
        ReflectionTestUtils.setField(memory, "llmService", llm);
        memory.saveMessagePair("test", "喜欢奇幻".repeat(20), "推荐作品".repeat(20));
        memory.saveMessagePair("test", "测试图片", "图片识别失败".repeat(20));

        List<ChatMessage> prompt = memory.buildPromptMessages("test", null, "总结测试");

        verify(llm).chat(anyString(), anyString());
        assertThat(prompt.getFirst().getContent()).contains("【对话摘要】", "喜欢奇幻", "失败");
        assertThat(prompt.getLast().getContent()).isEqualTo("总结测试");
    }

    @Test
    void countingMessagesUpdatesTokenBudgetInsteadOfDiscardingRecentHistoryTwice() {
        ChatMemoryService memory = memory(3, 25);
        ReflectionTestUtils.setField(memory, "summaryThreshold", 10000L);
        ReflectionTestUtils.setField(memory, "summaryKeepRecent", 10);
        memory.saveMessagePair("test", "old11111", "old22222");
        memory.saveMessagePair("test", "recent", "answer");

        List<ChatMessage> prompt = memory.buildPromptMessages("test", null, "now");

        assertThat(prompt).extracting(ChatMessage::getContent).containsExactly("recent", "answer", "now");
    }

    @Test
    void alwaysKeepsCurrentQuestionEvenWhenItExceedsBudget() {
        ChatMemoryService memory = memory(10, 5);
        ReflectionTestUtils.setField(memory, "summaryKeepRecent", 10);
        memory.saveMessagePair("test", "older", "answer");
        String question = "当前问题".repeat(30);

        assertThat(memory.buildPromptMessages("test", null, question))
                .extracting(ChatMessage::getContent).containsExactly(question);
    }

    @Test
    void summaryFailureDoesNotDiscardHistoryThatStillFits() throws Exception {
        ChatMemoryService memory = memory(10, 1000);
        ReflectionTestUtils.setField(memory, "summaryThreshold", 10L);
        LlmService llm = mock(LlmService.class);
        when(llm.chat(anyString(), anyString())).thenThrow(new java.io.IOException("offline"));
        ReflectionTestUtils.setField(memory, "llmService", llm);
        memory.saveMessagePair("test", "喜欢奇幻", "已记住");

        assertThat(memory.buildPromptMessages("test", null, "总结测试"))
                .extracting(ChatMessage::getContent).containsExactly("喜欢奇幻", "已记住", "总结测试");
    }
}
