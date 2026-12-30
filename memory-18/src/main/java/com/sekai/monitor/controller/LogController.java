package com.sekai.monitor.controller;

import com.sekai.monitor.entity.MonitorLog;
import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.service.IssueService;
import com.sekai.monitor.service.LogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/logs")
@RequiredArgsConstructor
public class LogController {

    private final LogService logService;

    @GetMapping
    public ApiResponse<List<Map<String, Object>>> listLogs(
            @RequestParam(required = false) String logType,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "150") int limit
    ) {
        IssueService.CachedData<List<Map<String, Object>>> res =
                logService.queryLogs(logType, level, keyword, limit);
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @GetMapping("/stats")
    public ApiResponse<Map<String, Object>> getLogStats() {
        IssueService.CachedData<Map<String, Object>> res = logService.getStats();
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @PostMapping
    public ApiResponse<MonitorLog> ingestLog(@Valid @RequestBody MonitorDtos.LogIngestRequest req) {
        return ApiResponse.success(logService.append(
                req.getLogType(), req.getLevel(), req.getSource(), req.getMessage(), req.getDetail()));
    }

    @PostMapping("/batch")
    public ApiResponse<Map<String, Object>> ingestBatch(@RequestBody List<MonitorDtos.LogIngestRequest> items) {
        List<MonitorLog> saved = logService.appendBatch(items);
        return ApiResponse.success(Map.of("accepted", saved.size()));
    }

    @DeleteMapping
    public ApiResponse<Map<String, Object>> clearLogs() {
        long removed = logService.clearAllLogs();
        return ApiResponse.success(Map.of("removed", removed));
    }
}
