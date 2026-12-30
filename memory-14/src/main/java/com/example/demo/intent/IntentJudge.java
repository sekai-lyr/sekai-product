package com.example.demo.intent;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 一个参与交叉验证的判定模型。
 *
 * <p>不用 {@code .entity(Class)} 做结构化输出：部分 OpenAI 兼容服务会忽略格式指令、或在长槽位
 * 里返回非字符串值，解析一处失败就整轮判定失败。这里统一走「取文本 + 宽容解析 + 标签校验」，
 * 和项目里 {@code MessageRouter.parseAiRouteResult} 的处理方式保持一致。
 */
public class IntentJudge {

    private static final Logger log = LoggerFactory.getLogger(IntentJudge.class);

    private final String name;
    private final double weight;
    private final ChatClient client;

    public IntentJudge(String name, double weight, ChatClient client) {
        this.name = name;
        this.weight = weight;
        this.client = client;
    }

    public String name() {
        return name;
    }

    public double weight() {
        return weight;
    }

    public IntentVerdict judge(String message, String priorHint) {
        long start = System.currentTimeMillis();
        try {
            String raw = client.prompt()
                    .system(IntentPrompt.system())
                    .user(IntentPrompt.user(message, priorHint))
                    .call()
                    .content();
            IntentVerdict verdict = parse(raw, System.currentTimeMillis() - start);
            log.debug("[intent:{}] {} -> {}/{} conf={} ({}ms)", name, abbreviate(message),
                    verdict.domain().id(), verdict.primaryIntent(), verdict.confidence(), verdict.latencyMs());
            return verdict;
        } catch (Exception e) {
            long cost = System.currentTimeMillis() - start;
            log.warn("[intent:{}] 判定失败：{}", name, e.toString());
            return IntentVerdict.failure(name, weight, cost, e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage());
        }
    }

    private IntentVerdict parse(String raw, long cost) {
        JSONObject json = extractJson(raw);
        if (json == null) {
            return IntentVerdict.failure(name, weight, cost, "返回内容不是 JSON：" + abbreviate(raw));
        }
        IntentDomain domain = IntentDomain.fromId(json.getString("domain"));
        if (!domain.isVotable()) {
            // 模型明确说了 unknown，保留这一票；后面由一致率决定要不要澄清。
            return new IntentVerdict(name, weight, IntentDomain.UNKNOWN, "UNKNOWN", List.of(), List.of(),
                    Map.of(), clamp(json.getDoubleValue("confidence")), json.getString("reason"), cost, null);
        }

        Set<String> allowed = IntentCatalog.codes(domain);
        List<String> intents = new ArrayList<>();
        JSONArray array = json.getJSONArray("intents");
        if (array != null) {
            for (int i = 0; i < array.size(); i++) {
                String code = array.getString(i);
                if (code == null) continue;
                String normalized = code.trim().toUpperCase();
                if (allowed.contains(normalized) && !intents.contains(normalized)) intents.add(normalized);
            }
        }
        // 主意图必须是该域合法标签，否则退回第一个意图
        String primary = json.getString("primaryIntent");
        primary = primary == null ? null : primary.trim().toUpperCase();
        if (primary == null || !allowed.contains(primary)) {
            primary = intents.isEmpty() ? null : intents.get(0);
        } else if (!intents.contains(primary)) {
            intents.add(0, primary);
        }
        if (intents.isEmpty()) {
            return IntentVerdict.failure(name, weight, cost, "域为 " + domain.id() + " 但没有给出合法意图标签");
        }

        List<IntentDomain> secondary = new ArrayList<>();
        JSONArray secondaryArray = json.getJSONArray("secondaryDomains");
        if (secondaryArray != null) {
            for (int i = 0; i < secondaryArray.size(); i++) {
                IntentDomain other = IntentDomain.fromId(secondaryArray.getString(i));
                if (other.isVotable() && other != domain && !secondary.contains(other)) secondary.add(other);
            }
        }

        Map<String, Object> slots = new LinkedHashMap<>();
        JSONObject slotJson = json.getJSONObject("slots");
        if (slotJson != null) {
            for (String key : slotJson.keySet()) {
                Object value = slotJson.get(key);
                if (value == null) continue;
                String text = String.valueOf(value).trim();
                if (text.isEmpty() || "null".equals(text) || "未知".equals(text)) continue;
                slots.put(key, text);
            }
        }

        return new IntentVerdict(name, weight, domain, primary, intents, secondary, slots,
                clamp(json.getDoubleValue("confidence")), json.getString("reason"), cost, null);
    }

    /** 兼容三类脏输出：整段带 ``` 包裹、JSON 前后有客套话、尾随逗号。 */
    static JSONObject extractJson(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String text = raw.trim();
        if (text.startsWith("```")) {
            int start = text.indexOf('\n');
            int end = text.lastIndexOf("```");
            if (start > 0 && end > start) text = text.substring(start + 1, end).trim();
        }
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) return null;
        String candidate = text.substring(start, end + 1);
        try {
            return JSON.parseObject(candidate);
        } catch (Exception first) {
            try {
                return JSON.parseObject(candidate.replaceAll(",\\s*([}\\]])", "$1"));
            } catch (Exception second) {
                return null;
            }
        }
    }

    private static double clamp(double value) {
        if (value <= 0 || value > 1) return value <= 0 ? 0.5 : 1.0;
        return value;
    }

    private static String abbreviate(String text) {
        if (text == null) return "";
        return text.length() <= 200 ? text : text.substring(0, 200) + "...";
    }

    /** 供启动日志与 /judges 接口展示。 */
    public static Set<String> names(List<IntentJudge> judges) {
        Set<String> names = new LinkedHashSet<>();
        for (IntentJudge judge : judges) names.add(judge.name());
        return names;
    }
}
