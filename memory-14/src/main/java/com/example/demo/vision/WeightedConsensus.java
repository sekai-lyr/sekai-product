package com.example.demo.vision;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 多模型加权投票：把「几个模型各说各话」压成一个结论。
 *
 * <p>这套规则原本写在 {@code intent.CrossValidationEngine} 里（意图识别用它做三模型交叉验证）：
 * <b>按权重投票 → 过一个「过半」的门槛 → 平票时用平均把握度决胜 → 用一致率给结论分级</b>。
 * 角色识别要的是同一套裁决，只是投票单位从「意图域」换成了「角色身份」，
 * 所以把纯计算那部分抽到这里，两边共用，避免同一套规则在两处慢慢漂移。
 *
 * <p>权重为什么不能都设成 1：三个模型的可信度并不相同。主通道（豆包 Pro）在动漫角色上实测最稳，
 * 备用通道（Qwen3-VL-8B）小一号、偶尔会把画风相近的角色搞混，第三意见（GLM-4.5V）只在失败样本上出现。
 * 权重差体现在「一票否决不了、但两票能压过」这种边界情形里。
 */
public final class WeightedConsensus {

    private WeightedConsensus() {
    }

    /**
     * 投票结果。
     *
     * @param total     参与投票的模型权重之和（只算真正给出了候选的模型）
     * @param support   每个标签获得的加权票数
     * @param winner    票数最高的标签；没有投票时为 null
     * @param agreement 一致率 = 最高票 / 总权重，1.0 表示全票通过
     * @param validation single / unanimous / majority / split
     */
    public record Tally(double total, Map<String, Double> support, String winner,
                        double agreement, String validation) {
    }

    /**
     * 逐标签累加加权票数并给出结论。
     *
     * <p>同一个模型对同一标签只算一次（内部用「模型 → 标签」覆盖写），
     * 否则一个模型把同一个角色列两遍就等于给自己刷票。
     */
    public static Tally tally(Map<String, Double> weightByModel, Map<String, String> labelByModel) {
        Map<String, Double> support = new LinkedHashMap<>();
        double total = 0;
        if (weightByModel != null && labelByModel != null) {
            for (Map.Entry<String, String> e : labelByModel.entrySet()) {
                Double w = weightByModel.get(e.getKey());
                if (w == null || e.getValue() == null) continue;
                support.merge(e.getValue(), w, Double::sum);
                total += w;
            }
        }
        if (support.isEmpty() || total <= 0) {
            return new Tally(0, support, null, 0, "single");
        }
        String winner = null;
        double best = -1;
        for (Map.Entry<String, Double> e : support.entrySet()) {
            if (e.getValue() > best + 1e-9) {
                winner = e.getKey();
                best = e.getValue();
            }
        }
        double agreement = best / total;
        return new Tally(total, support, winner, agreement, validation(weightByModel.size(), agreement));
    }

    /** 一致率分级。模型只有一个时谈不上「一致」，单独给 single。 */
    public static String validation(int modelCount, double agreement) {
        if (modelCount <= 1) return "single";
        if (agreement >= 0.999) return "unanimous";
        if (agreement >= 0.5) return "majority";
        return "split";
    }

    /**
     * 「过半」判定：严格大于一半，恰好一半不算。
     *
     * <p>两个模型各说一个标签时，各占 50%，谁都不能算通过——这正是要的结果：
     * 宁可在结论里标成 split，也不要把 50/50 的分歧当成结论输出。
     */
    public static boolean passes(double support, double total) {
        return total > 0 && support > total * 0.5 + 1e-9;
    }
}
