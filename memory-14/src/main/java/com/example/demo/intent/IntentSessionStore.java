package com.example.demo.intent;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 每会话上一轮的意图判定，用于追问消歧（「那这部呢」「换成水仙」）。
 *
 * <p>只存一行摘要字符串，不存消息本身：判定层不该变成第二套会话记忆。
 * 超过上限直接清空，避免无界增长——这里丢历史只影响追问的先验，不影响正确性。
 */
@Component
public class IntentSessionStore {

    private static final int MAX_ENTRIES = 5000;

    private final Map<String, String> lastHint = new ConcurrentHashMap<>();

    public String hint(String conversationId) {
        return conversationId == null || conversationId.isBlank() ? null : lastHint.get(conversationId);
    }

    public void remember(String conversationId, IntentJudgement judgement) {
        if (conversationId == null || conversationId.isBlank() || judgement == null) return;
        if (!judgement.domain().isVotable() || judgement.primaryIntent() == null) return;
        if (lastHint.size() > MAX_ENTRIES) lastHint.clear();
        StringBuilder sb = new StringBuilder()
                .append(judgement.domain().id()).append('/').append(judgement.primaryIntent());
        if (!judgement.slots().isEmpty()) sb.append(' ').append(judgement.slots());
        lastHint.put(conversationId, sb.toString());
    }

    public void forget(String conversationId) {
        if (conversationId != null) lastHint.remove(conversationId);
    }
}
