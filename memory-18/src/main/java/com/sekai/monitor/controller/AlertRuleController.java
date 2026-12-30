package com.sekai.monitor.controller;

import com.sekai.monitor.entity.AlertRule;
import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.repository.AlertRuleRepository;
import com.sekai.monitor.service.RedisCacheService;
import com.sekai.monitor.service.SseHubService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rules")
@RequiredArgsConstructor
public class AlertRuleController {

    private final AlertRuleRepository ruleRepository;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;

    @GetMapping
    public ApiResponse<List<AlertRule>> listRules() {
        return ApiResponse.success(ruleRepository.findAllByOrderByIdAsc());
    }

    @PostMapping
    public ApiResponse<AlertRule> createRule(@Valid @RequestBody MonitorDtos.AlertRuleRequest req) {
        AlertRule rule = AlertRule.builder()
                .name(req.getName().trim())
                .metricType(req.getMetricType().trim().toUpperCase())
                .comparator(req.getComparator() == null ? "GTE" : req.getComparator().trim().toUpperCase())
                .thresholdValue(req.getThresholdValue())
                .severity(req.getSeverity())
                .cooldownSeconds(req.getCooldownSeconds() != null ? Math.max(5, req.getCooldownSeconds()) : 60)
                .description(req.getDescription())
                .enabled(req.getEnabled() != null ? req.getEnabled() : true)
                .build();
        AlertRule saved = ruleRepository.save(rule);
        redisCacheService.delete("dashboard:summary");
        sseHubService.publish("rule_updated", "新增告警规则：" + saved.getName(), "INFO", saved, true);
        return ApiResponse.success(saved);
    }

    @PutMapping("/{id}")
    public ApiResponse<AlertRule> updateRule(
            @PathVariable Long id,
            @Valid @RequestBody MonitorDtos.AlertRuleRequest req
    ) {
        AlertRule rule = ruleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到告警规则 #" + id));
        rule.setName(req.getName().trim());
        rule.setMetricType(req.getMetricType().trim().toUpperCase());
        if (req.getComparator() != null) rule.setComparator(req.getComparator().trim().toUpperCase());
        rule.setThresholdValue(req.getThresholdValue());
        if (req.getSeverity() != null) rule.setSeverity(req.getSeverity());
        if (req.getCooldownSeconds() != null) rule.setCooldownSeconds(Math.max(5, req.getCooldownSeconds()));
        rule.setDescription(req.getDescription());
        if (req.getEnabled() != null) rule.setEnabled(req.getEnabled());
        AlertRule saved = ruleRepository.save(rule);
        redisCacheService.delete("dashboard:summary");
        return ApiResponse.success(saved);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteRule(@PathVariable Long id) {
        if (!ruleRepository.existsById(id)) {
            throw new IllegalArgumentException("未找到告警规则 #" + id);
        }
        ruleRepository.deleteById(id);
        redisCacheService.delete("dashboard:summary");
        return ApiResponse.success(Map.of("deletedId", id));
    }
}
