package com.example.demo.intent;

import com.alibaba.fastjson2.JSONObject;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** 交叉验证只看合成规则，不联网：任何一条规则回退都要能被这里拦住。 */
class CrossValidationEngineTest {

    private final IntentProperties properties = new IntentProperties();
    private final CrossValidationEngine engine = new CrossValidationEngine(properties);

    private static IntentVerdict vote(String judge, String domain, String primary, List<String> intents,
                                      Map<String, Object> slots, double confidence) {
        return new IntentVerdict(judge, 1.0, IntentDomain.fromId(domain), primary, intents, List.of(),
                slots, confidence, "test", 100, null);
    }

    @Test
    void 三个模型一致时直接放行() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "anime", "EVENT", List.of("EVENT"), Map.of("city", "上海"), 0.92),
                vote("ark", "anime", "EVENT", List.of("EVENT"), Map.of("city", "上海"), 0.88),
                vote("qwen", "anime", "EVENT", List.of("EVENT"), Map.of("city", "上海"), 0.90)
        ), 300);

        assertEquals(IntentDomain.ANIME, result.domain());
        assertEquals("EVENT", result.primaryIntent());
        assertEquals("unanimous", result.validation());
        assertFalse(result.disputed());
        assertFalse(result.needsClarify());
        assertNull(result.clarifyQuestion());
        assertEquals(0.9, result.confidence(), 0.01);
        assertTrue(result.toolHints().contains("searchAnimeEventsChina"));
    }

    @Test
    void 两票一致算多数但标记分歧() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "anime", "EVENT", List.of("EVENT"), Map.of(), 0.9),
                vote("ark", "anime", "EVENT", List.of("EVENT"), Map.of(), 0.8),
                vote("qwen", "travel", "PLAN", List.of("PLAN"), Map.of(), 0.6)
        ), 300);

        assertEquals(IntentDomain.ANIME, result.domain());
        assertEquals("majority", result.validation());
        assertTrue(result.disputed());
        assertEquals(0.67, result.agreement(), 0.01);
    }

    @Test
    void 三个域各一票判为分裂并强制澄清() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "anime", "EVENT", List.of("EVENT"), Map.of(), 0.8),
                vote("ark", "plant", "CARE", List.of("CARE"), Map.of(), 0.8),
                vote("qwen", "travel", "PLAN", List.of("PLAN"), Map.of(), 0.8)
        ), 300);

        assertEquals("split", result.validation());
        assertTrue(result.needsClarify());
        assertNotNull(result.clarifyQuestion());
    }

    @Test
    void 只有一个模型时标记为单模型判定() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "plant", "PET_SAFETY", List.of("PET_SAFETY"), Map.of(), 0.9)
        ), 120);

        assertEquals("single", result.validation());
        assertFalse(result.disputed());
        assertFalse(result.needsClarify());
    }

    @Test
    void 全部模型失败时返回未知并要求澄清() {
        IntentJudgement result = engine.validate(List.of(
                IntentVerdict.failure("deepseek", 1.0, 10, "timeout"),
                IntentVerdict.failure("ark", 1.0, 10, "401")
        ), 9000);

        assertEquals(IntentDomain.UNKNOWN, result.domain());
        assertEquals("none", result.validation());
        assertTrue(result.needsClarify());
        assertEquals(2, result.traces().size());
    }

    @Test
    void 意图标签按支持度过半过滤() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "anime", "EVENT", List.of("EVENT", "TICKET"), Map.of(), 0.9),
                vote("ark", "anime", "EVENT", List.of("EVENT"), Map.of(), 0.9),
                vote("qwen", "anime", "EVENT", List.of("EVENT"), Map.of(), 0.9)
        ), 300);

        assertEquals(List.of("EVENT"), result.intents());
    }

    @Test
    void 槽位冲突时取多数值() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "travel", "PLAN", List.of("PLAN"), Map.of("city", "上海"), 0.9),
                vote("ark", "travel", "PLAN", List.of("PLAN"), Map.of("city", "上海"), 0.9),
                vote("qwen", "travel", "PLAN", List.of("PLAN"), Map.of("city", "北京"), 0.9)
        ), 300);

        assertEquals("上海", result.slots().get("city"));
    }

    @Test
    void 槽位没有多数时直接丢弃而不是猜() {
        properties.setMinConfidence(0.1);
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "travel", "PLAN", List.of("PLAN"), Map.of("days", "2"), 0.9),
                vote("ark", "travel", "PLAN", List.of("PLAN"), Map.of("days", "3"), 0.9)
        ), 300);

        assertNull(result.slots().get("days"));
    }

    @Test
    void 三个模型都说未知时判为未知() {
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "unknown", "UNKNOWN", List.of(), Map.of(), 0.4),
                vote("ark", "unknown", "UNKNOWN", List.of(), Map.of(), 0.3),
                vote("qwen", "unknown", "UNKNOWN", List.of(), Map.of(), 0.5)
        ), 300);

        assertEquals(IntentDomain.UNKNOWN, result.domain());
        assertTrue(result.needsClarify());
    }

    @Test
    void 置信度低于阈值时要求澄清() {
        properties.setMinConfidence(0.8);
        IntentJudgement result = engine.validate(List.of(
                vote("deepseek", "plant", "CARE", List.of("CARE"), Map.of(), 0.7),
                vote("ark", "plant", "CARE", List.of("CARE"), Map.of(), 0.7)
        ), 300);

        assertTrue(result.needsClarify());
        assertNotNull(result.clarifyQuestion());
    }

    @Test
    void 跨域提示写进次要域() {
        IntentVerdict cross = new IntentVerdict("deepseek", 1.0, IntentDomain.ANIME, "EVENT",
                List.of("EVENT"), List.of(IntentDomain.TRAVEL), Map.of("city", "上海"), 0.9, "跨域", 100, null);
        IntentJudgement result = engine.validate(List.of(cross), 100);

        assertEquals(List.of(IntentDomain.TRAVEL), result.secondaryDomains());
        assertNotNull(result.note());
    }

    @Test
    void 解析器能吃掉代码块与尾随逗号() {
        JSONObject fenced = IntentJudge.extractJson("""
                ```json
                {"domain":"anime","primaryIntent":"EVENT","confidence":0.9,}
                ```
                """);
        assertNotNull(fenced);
        assertEquals("anime", fenced.getString("domain"));

        JSONObject chatty = IntentJudge.extractJson("好的，结果如下：{\"domain\":\"plant\"} 以上。");
        assertNotNull(chatty);
        assertEquals("plant", chatty.getString("domain"));

        assertNull(IntentJudge.extractJson("完全不是 JSON"));
    }
}
