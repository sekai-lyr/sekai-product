package com.sekai.monitor.controller;

import com.sekai.monitor.entity.ProbeLog;
import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;
    private final MonitorProbeService probeService;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;

    @GetMapping("/health")
    public ApiResponse<Map<String, Object>> health() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("status", "UP");
        data.put("service", "sekai-watch-monitor");
        data.put("timestamp", LocalDateTime.now().toString());
        return ApiResponse.success(data);
    }

    @GetMapping("/dashboard/summary")
    public ApiResponse<Map<String, Object>> getSummary() {
        IssueService.CachedData<Map<String, Object>> res = dashboardService.getSummary();
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @GetMapping("/dashboard/metrics-series")
    public ApiResponse<List<ProbeLog>> getMetricsSeries(@RequestParam(defaultValue = "60") int limit) {
        List<ProbeLog> logs = new ArrayList<>(probeService.getRecentLogs(limit));
        Collections.reverse(logs);
        return ApiResponse.success(logs);
    }

    @GetMapping("/events/recent")
    public ApiResponse<List<Map<String, Object>>> getRecentEvents(@RequestParam(defaultValue = "40") int limit) {
        return ApiResponse.success(sseHubService.getRecentEvents(limit), true);
    }

    @GetMapping("/cache/status")
    public ApiResponse<Map<String, Object>> getCacheStatus() {
        return ApiResponse.success(redisCacheService.getCacheStatus());
    }

    @PostMapping("/cache/flush")
    public ApiResponse<Map<String, Object>> flushCache() {
        long removed = redisCacheService.flushMonitorCache();
        sseHubService.publish("cache_flushed", "手动清理 Redis 缓存（移除 " + removed + " 个键）", "INFO",
                Map.of("removedKeys", removed), true);
        return ApiResponse.success(Map.of("removedKeys", removed));
    }
}
