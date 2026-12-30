package com.example.demo.intent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 交叉验证后的最终判定。
 *
 * @param domain         一致的域；全部分歧时为 UNKNOWN
 * @param primaryIntent  主意图
 * @param intents        多标签意图（已通过支持度过滤）
 * @param secondaryDomains 次要域，跨域时非空
 * @param slots          槽位并集（只保留至少两个模型都给出的键值一致项，或唯一模型给出的非冲突项）
 * @param confidence     一致率 × 平均自评置信度
 * @param agreement      一致性：同意该域的模型权重占比
 * @param validation     unanimous / majority / split / single / none
 * @param disputed       是否出现模型分歧
 * @param needsClarify   是否需要向用户澄清一次
 * @param clarifyQuestion 澄清问句（needsClarify 时非空）
 * @param toolHints      该意图需要的工具子集；调用方与 AssistantProfile.tools() 取交集
 * @param traces         每个模型的原始判定，供页面展开与排查
 * @param costMs         判定总耗时
 * @param note           降级/跳过原因
 */
public record IntentJudgement(
        IntentDomain domain,
        String primaryIntent,
        List<String> intents,
        List<IntentDomain> secondaryDomains,
        Map<String, Object> slots,
        double confidence,
        double agreement,
        String validation,
        boolean disputed,
        boolean needsClarify,
        String clarifyQuestion,
        Set<String> toolHints,
        List<IntentVerdict> traces,
        long costMs,
        String note) {

    public IntentJudgement {
        domain = domain == null ? IntentDomain.UNKNOWN : domain;
        intents = intents == null ? List.of() : List.copyOf(intents);
        secondaryDomains = secondaryDomains == null ? List.of() : List.copyOf(secondaryDomains);
        slots = slots == null ? Map.of() : Map.copyOf(slots);
        toolHints = toolHints == null ? Set.of() : Set.copyOf(toolHints);
        traces = traces == null ? List.of() : List.copyOf(traces);
        validation = validation == null ? "none" : validation;
    }

    public static IntentJudgement disabled(long costMs) {
        return new IntentJudgement(IntentDomain.UNKNOWN, null, List.of(), List.of(), Map.of(),
                0, 0, "none", false, false, null, Set.of(), List.of(), costMs, "intent.enabled=false，未执行判定");
    }

    public static IntentJudgement unknown(String note, List<IntentVerdict> traces, long costMs) {
        return new IntentJudgement(IntentDomain.UNKNOWN, null, List.of(), List.of(), Map.of(),
                0, 0, "none", false, true, "抱歉，我没听出你要问哪一类，能换个说法或者告诉我大概方向吗？",
                Set.of(), traces, costMs, note);
    }

    /** 追加说明（保留原 note），用于级联升级等链路标记。 */
    public IntentJudgement withNote(String extra) {
        String merged = note == null || note.isBlank() ? extra : note + "；" + extra;
        return new IntentJudgement(domain, primaryIntent, intents, secondaryDomains, slots, confidence,
                agreement, validation, disputed, needsClarify, clarifyQuestion, toolHints, traces, costMs, merged);
    }

    /** 给前端/日志用的精简视图：不回传每个模型的完整 JSON。 */
    public Map<String, Object> summary() {        Map<String, Object> map = new LinkedHashMap<>();
        map.put("domain", domain.id());
        map.put("primaryIntent", primaryIntent);
        map.put("intents", intents);
        map.put("secondaryDomains", secondaryDomains.stream().map(IntentDomain::id).toList());
        map.put("slots", slots);
        map.put("confidence", round(confidence));
        map.put("agreement", round(agreement));
        map.put("validation", validation);
        map.put("disputed", disputed);
        map.put("needsClarify", needsClarify);
        map.put("toolHints", toolHints);
        map.put("costMs", costMs);
        map.put("judges", traces.stream().map(v -> Map.of(
                "judge", v.judge(),
                "domain", v.domain().id(),
                "intent", v.primaryIntent() == null ? "" : v.primaryIntent(),
                "confidence", round(v.confidence()),
                "latencyMs", v.latencyMs(),
                "error", v.error() == null ? "" : v.error())).toList());
        if (note != null) map.put("note", note);
        return map;
    }

    private static double round(double value) {
        return Math.round(value * 100) / 100.0;
    }
}
