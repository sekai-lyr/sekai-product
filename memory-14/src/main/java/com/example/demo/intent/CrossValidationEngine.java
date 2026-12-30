package com.example.demo.intent;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 交叉验证：把多个异构模型的判定合成一个结论。
 *
 * <p>只做纯计算，不碰网络，方便单测。三个模型并行投票，规则如下：
 * <ol>
 *   <li>域按权重投票，权重占比即一致率 agreement；</li>
 *   <li>意图只保留「同意该域的模型里过半数支持」的标签，避免一个模型的幻觉直接进白名单；</li>
 *   <li>槽位同键冲突时取多数值，没有多数就丢弃——宁可回问，也不拿错的日期/城市去调工具；</li>
 *   <li>一致率不足一半 → split，强制澄清；置信度低于阈值 → 澄清。</li>
 * </ol>
 */
@Component
public class CrossValidationEngine {

    private final IntentProperties properties;

    public CrossValidationEngine(IntentProperties properties) {
        this.properties = properties;
    }

    public IntentJudgement validate(List<IntentVerdict> verdicts, long costMs) {
        List<IntentVerdict> ok = verdicts == null ? List.of()
                : verdicts.stream().filter(IntentVerdict::ok).toList();
        if (ok.isEmpty()) {
            return IntentJudgement.unknown("所有判定模型都失败", verdicts, costMs);
        }

        Map<IntentDomain, Double> weightByDomain = new EnumMap<>(IntentDomain.class);
        Map<IntentDomain, Double> weightedConfByDomain = new EnumMap<>(IntentDomain.class);
        double totalWeight = 0;
        for (IntentVerdict verdict : ok) {
            weightByDomain.merge(verdict.domain(), verdict.weight(), Double::sum);
            weightedConfByDomain.merge(verdict.domain(), verdict.weight() * verdict.confidence(), Double::sum);
            totalWeight += verdict.weight();
        }

        IntentDomain winner = IntentDomain.UNKNOWN;
        double winnerWeight = -1;
        for (Map.Entry<IntentDomain, Double> entry : weightByDomain.entrySet()) {
            double weight = entry.getValue();
            if (weight > winnerWeight + 1e-9) {
                winner = entry.getKey();
                winnerWeight = weight;
            } else if (Math.abs(weight - winnerWeight) <= 1e-9) {
                // 权重打平，用平均把握度决胜，避免结果随 map 顺序漂移
                double current = weightedConfByDomain.getOrDefault(entry.getKey(), 0.0) / Math.max(weight, 1e-9);
                double previous = weightedConfByDomain.getOrDefault(winner, 0.0) / Math.max(winnerWeight, 1e-9);
                if (current > previous + 1e-9) winner = entry.getKey();
            }
        }

        double agreement = totalWeight <= 0 ? 0 : winnerWeight / totalWeight;

        if (!winner.isVotable()) {
            IntentJudgement unknown = IntentJudgement.unknown("模型判定为未知域", verdicts, costMs);
            return new IntentJudgement(unknown.domain(), unknown.primaryIntent(), unknown.intents(),
                    unknown.secondaryDomains(), unknown.slots(), 0, agreement, "split", true, true,
                    "能说一下你大概想问哪方面吗？动漫、植物养护，还是出行安排？", Set.of(), verdicts, costMs,
                    unknown.note());
        }

        // lambda 只能捕获 effectively-final 变量，而 winner 上面是在循环里反复赋值的，
        // 这里先定格一份，后面所有 stream 都用这个副本
        final IntentDomain winnerDomain = winner;
        List<IntentVerdict> agreeing = ok.stream().filter(v -> v.domain() == winnerDomain).toList();
        double agreeingWeight = agreeing.stream().mapToDouble(IntentVerdict::weight).sum();
        IntentVerdict reference = agreeing.stream()
                .max((a, b) -> Double.compare(a.confidence() * a.weight(), b.confidence() * b.weight()))
                .orElse(agreeing.get(0));

        List<String> intents = mergeIntents(agreeing, agreeingWeight, reference);
        String primary = votePrimary(agreeing, intents, reference);
        Map<String, Object> slots = mergeSlots(agreeing, agreeingWeight);
        List<IntentDomain> secondary = mergeSecondaryDomains(agreeing);
        Set<String> toolHints = IntentCatalog.toolsFor(winner, intents);

        double meanConfidence = agreeingWeight <= 0 ? 0
                : agreeing.stream().mapToDouble(v -> v.confidence() * v.weight()).sum() / agreeingWeight;
        double confidence = Math.min(0.99, agreement * meanConfidence);

        String validation = validationOf(ok.size(), agreement);
        boolean disputed = ok.size() > 1 && agreement < 0.999;
        boolean needsClarify = "split".equals(validation)
                || intents.isEmpty()
                || confidence < properties.getMinConfidence();
        String clarify = needsClarify ? clarifyQuestion(winner, intents, primary, validation) : null;

        String note = null;
        if (!secondary.isEmpty()) {
            note = "跨域提示：" + secondary.stream().map(IntentDomain::label).toList();
        } else if (agreement < 0.999) {
            note = "模型分歧，" + Math.round(agreement * 100) + "% 权重同意 " + winner.label();
        }

        return new IntentJudgement(winner, primary, intents, secondary, slots, confidence, agreement,
                validation, disputed, needsClarify, clarify, toolHints, verdicts, costMs, note);
    }

    private List<String> mergeIntents(List<IntentVerdict> agreeing, double agreeingWeight, IntentVerdict reference) {
        Map<String, Double> support = new LinkedHashMap<>();
        for (IntentVerdict verdict : agreeing) {
            for (String intent : verdict.intents()) {
                support.merge(intent, verdict.weight(), Double::sum);
            }
        }
        double threshold = agreeingWeight * 0.5;
        Set<String> kept = new LinkedHashSet<>();
        for (Map.Entry<String, Double> entry : support.entrySet()) {
            // 必须「过半数」，恰好一半不算：两个模型各说一个标签时不能两个都留下
            if (entry.getValue() > threshold + 1e-9) kept.add(entry.getKey());
        }
        if (kept.isEmpty()) {
            // 没有任何标签过半（三个模型各说一个），退回把握度最高那个模型的第一个标签
            return reference.intents().isEmpty() ? List.of() : List.of(reference.intents().get(0));
        }
        // 顺序沿用参考模型（执行依赖顺序），其余标签按支持度补在后面
        List<String> ordered = new ArrayList<>();
        for (String intent : reference.intents()) {
            if (kept.contains(intent)) ordered.add(intent);
        }
        support.entrySet().stream()
                .filter(e -> kept.contains(e.getKey()) && !ordered.contains(e.getKey()))
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .forEach(e -> ordered.add(e.getKey()));
        int max = Math.max(1, properties.getMaxIntents());
        return ordered.size() > max ? ordered.subList(0, max) : ordered;
    }

    private String votePrimary(List<IntentVerdict> agreeing, List<String> intents, IntentVerdict reference) {
        if (intents.isEmpty()) return null;
        Map<String, Double> votes = new LinkedHashMap<>();
        for (IntentVerdict verdict : agreeing) {
            String primary = verdict.primaryIntent();
            if (primary != null && intents.contains(primary)) votes.merge(primary, verdict.weight(), Double::sum);
        }
        return votes.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(intents.get(0));
    }

    private Map<String, Object> mergeSlots(List<IntentVerdict> agreeing, double agreeingWeight) {
        Map<String, Map<String, Double>> byKey = new LinkedHashMap<>();
        for (IntentVerdict verdict : agreeing) {
            for (Map.Entry<String, Object> slot : verdict.slots().entrySet()) {
                String value = String.valueOf(slot.getValue());
                byKey.computeIfAbsent(slot.getKey(), k -> new LinkedHashMap<>())
                        .merge(value, verdict.weight(), Double::sum);
            }
        }
        Map<String, Object> merged = new LinkedHashMap<>();
        byKey.forEach((key, values) -> values.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .filter(e -> e.getValue() > agreeingWeight * 0.5 + 1e-9)
                .ifPresent(e -> merged.put(key, e.getKey())));
        return merged;
    }

    private List<IntentDomain> mergeSecondaryDomains(List<IntentVerdict> agreeing) {
        Set<IntentDomain> domains = new LinkedHashSet<>();
        for (IntentVerdict verdict : agreeing) domains.addAll(verdict.secondaryDomains());
        return new ArrayList<>(domains);
    }

    private String validationOf(int modelCount, double agreement) {
        // 规则只有一份，落在 WeightedConsensus 里：角色识别的二次裁决也走同一套分级
        return com.example.demo.vision.WeightedConsensus.validation(modelCount, agreement);
    }

    private String clarifyQuestion(IntentDomain domain, List<String> intents, String primary, String validation) {
        if ("split".equals(validation)) {
            return "这句话我有两种理解，能确认一下吗？是「" + domain.label() + "」相关，还是别的方向？";
        }
        IntentCatalog.IntentDef def = IntentCatalog.find(domain, primary).orElse(null);
        String label = def == null ? (intents.isEmpty() ? "这件事" : intents.get(0)) : def.label();
        return "我理解你是想了解「" + label + "」，如果理解错了，告诉我换个方向就行。";
    }
}
