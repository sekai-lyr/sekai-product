package com.example.demo.travel;

import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/** 金额统一为人民币，以用户报价或已注明来源的估算核算，不查询或编造价格。 */
@Service
public class TravelBudgetService {
    public record Expense(String category, String name, BigDecimal unitAmount, BigDecimal quantity,
                          Boolean estimated, String source) {}
    private static final Set<String> CATEGORIES = Set.of("TRANSPORT", "STAY", "FOOD", "TICKETS", "OTHER");

    public Map<String, Object> calculate(BigDecimal totalBudget, List<Expense> expenses) {
        if (totalBudget == null || totalBudget.signum() <= 0 || totalBudget.compareTo(new BigDecimal("100000000")) > 0)
            throw new IllegalArgumentException("请确认人民币总预算，须大于0且不超过一亿元");
        if (expenses == null || expenses.isEmpty() || expenses.size() > 100)
            throw new IllegalArgumentException("请提供1—100项费用，未知单价保留null");
        Map<String, BigDecimal> subtotals = new LinkedHashMap<>();
        List<Map<String, Object>> lines = new ArrayList<>();
        List<String> unknown = new ArrayList<>();
        boolean hasEstimate = false;
        for (Expense expense : expenses) {
            if (expense == null || expense.category() == null || !CATEGORIES.contains(expense.category())
                    || expense.name() == null || expense.name().isBlank() || expense.name().length() > 200)
                throw new IllegalArgumentException("费用类别或名称无效");
            if (expense.quantity() == null || expense.quantity().signum() <= 0 || expense.quantity().compareTo(new BigDecimal("1000000")) > 0)
                throw new IllegalArgumentException("请确认正数数量（人数、房晚、餐次或票数），不要代填");
            if (expense.unitAmount() != null && (expense.unitAmount().signum() < 0 || expense.unitAmount().compareTo(new BigDecimal("100000000")) > 0))
                throw new IllegalArgumentException("单价须在0至一亿元之间");
            Map<String, Object> line = new LinkedHashMap<>();
            line.put("category", expense.category()); line.put("name", expense.name());
            line.put("unitAmount", expense.unitAmount()); line.put("quantity", expense.quantity());
            if (expense.unitAmount() == null) {
                unknown.add(expense.name()); line.put("status", "PRICE_UNKNOWN");
            } else {
                if (expense.estimated() == null || expense.source() == null || expense.source().isBlank())
                    throw new IllegalArgumentException("已知单价须说明是否估算及来源（例如用户报价），不能将估算当实时价格");
                BigDecimal amount = expense.unitAmount().multiply(expense.quantity()).setScale(2, RoundingMode.HALF_UP);
                subtotals.merge(expense.category(), amount, BigDecimal::add);
                line.put("amount", amount); line.put("estimated", expense.estimated()); line.put("source", expense.source());
                line.put("status", expense.estimated() ? "ESTIMATE" : "QUOTED");
                hasEstimate |= expense.estimated();
            }
            lines.add(line);
        }
        List<String> missing = new ArrayList<>(List.of("TRANSPORT", "STAY", "FOOD", "TICKETS"));
        missing.removeAll(expenses.stream().map(Expense::category).toList());
        BigDecimal total = subtotals.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal difference = totalBudget.subtract(total).setScale(2, RoundingMode.HALF_UP);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("currency", "CNY"); out.put("totalBudget", totalBudget); out.put("knownSubtotal", total);
        out.put("categories", subtotals); out.put("items", lines); out.put("unknownPrices", unknown); out.put("missingCategories", missing);
        out.put("exceededBy", difference.signum() < 0 ? difference.negate() : BigDecimal.ZERO);
        out.put("availableAfterKnownCosts", difference); out.put("hasEstimates", hasEstimate);
        out.put("status", !unknown.isEmpty() || !missing.isEmpty() ? "INCOMPLETE" : difference.signum() < 0 ? "OVER_BUDGET" : "WITHIN_BUDGET");
        out.put("notice", "未涉及的四大费用类别不按0元处理；确认不发生时可提交0元明细。余量仅扣除了已知费用，估算不是实时报价，不代表已付款。");
        return out;
    }
}
