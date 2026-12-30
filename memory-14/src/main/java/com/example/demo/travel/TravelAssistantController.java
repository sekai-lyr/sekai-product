package com.example.demo.travel;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.*;

/** 偏好归属只取登录态；预算与行程检查为只读计算。 */
@RestController
@RequestMapping("/api/travel")
@RequiredArgsConstructor
public class TravelAssistantController {
    private final TravelPreferenceService preferences;
    private final TravelBudgetService budget;
    private final TravelFeasibilityService feasibility;
    public record DeleteRequest(List<String> keys) {}
    public record BudgetRequest(BigDecimal totalBudget, List<TravelBudgetService.Expense> expenses) {}
    public record FeasibilityRequest(String city, List<TravelFeasibilityService.Stop> stops) {}
    private String owner(HttpSession session) {
        String owner = (String) session.getAttribute("user");
        TravelPlanningService.requireOwner(owner); return owner;
    }
    @GetMapping("/preferences")
    public Map<String, String> get(HttpSession session) { return preferences.get(owner(session)); }
    @PatchMapping("/preferences")
    public Map<String, String> update(@RequestBody Map<String, String> changes, HttpSession session) {
        return preferences.update(owner(session), changes);
    }
    @DeleteMapping("/preferences")
    public Map<String, String> delete(@RequestBody DeleteRequest request, HttpSession session) {
        return preferences.delete(owner(session), request.keys());
    }
    @PostMapping("/budget")
    public Map<String, Object> budget(@RequestBody BudgetRequest request, HttpSession session) {
        owner(session); return budget.calculate(request.totalBudget(), request.expenses());
    }
    @PostMapping("/feasibility")
    public Map<String, Object> feasibility(@RequestBody FeasibilityRequest request, HttpSession session) {
        owner(session); return feasibility.check(request.city(), request.stops());
    }
    @ExceptionHandler({IllegalArgumentException.class, java.time.DateTimeException.class})
    public ResponseEntity<Map<String, String>> invalid(RuntimeException error) {
        return ResponseEntity.badRequest().body(Map.of("error", error.getMessage() == null ? "旅行服务参数无效" : error.getMessage()));
    }
}
