package com.example.demo.intent;

import java.util.List;
import java.util.Map;

/**
 * 单个模型的一次判定。交叉验证的输入单元。
 *
 * @param judge            模型名（配置里的 intent.judges[i].name）
 * @param weight           该模型在投票中的权重
 * @param domain           主导域
 * @param primaryIntent    主意图
 * @param intents          多标签意图，按执行依赖排序
 * @param secondaryDomains 次要域，用于跨域提示；单域为空
 * @param slots            已明确填出的槽位，缺的不要猜
 * @param confidence       模型自评置信度 0–1
 * @param reason           一句话理由，写进 trace 供排查
 * @param latencyMs        该模型耗时
 * @param error            失败原因；为 null 表示判定成功
 */
public record IntentVerdict(
        String judge,
        double weight,
        IntentDomain domain,
        String primaryIntent,
        List<String> intents,
        List<IntentDomain> secondaryDomains,
        Map<String, Object> slots,
        double confidence,
        String reason,
        long latencyMs,
        String error) {

    public IntentVerdict {
        intents = intents == null ? List.of() : List.copyOf(intents);
        secondaryDomains = secondaryDomains == null ? List.of() : List.copyOf(secondaryDomains);
        slots = slots == null ? Map.of() : Map.copyOf(slots);
        domain = domain == null ? IntentDomain.UNKNOWN : domain;
    }

    public boolean ok() {
        return error == null;
    }

    public static IntentVerdict failure(String judge, double weight, long latencyMs, String error) {
        return new IntentVerdict(judge, weight, IntentDomain.UNKNOWN, "UNKNOWN", List.of(), List.of(),
                Map.of(), 0.0, null, latencyMs, error == null ? "unknown error" : error);
    }
}
