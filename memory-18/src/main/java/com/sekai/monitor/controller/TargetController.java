package com.sekai.monitor.controller;

import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.entity.ProbeLog;
import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.service.IssueService;
import com.sekai.monitor.service.MonitorProbeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/targets")
@RequiredArgsConstructor
public class TargetController {

    private final MonitorProbeService probeService;

    @GetMapping
    public ApiResponse<List<MonitorTarget>> listTargets() {
        IssueService.CachedData<List<MonitorTarget>> res = probeService.listTargets();
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @PostMapping
    public ApiResponse<MonitorTarget> createTarget(@Valid @RequestBody MonitorDtos.TargetRequest req) {
        return ApiResponse.success(probeService.createTarget(req));
    }

    @PutMapping("/{id}")
    public ApiResponse<MonitorTarget> updateTarget(
            @PathVariable Long id,
            @Valid @RequestBody MonitorDtos.TargetRequest req
    ) {
        return ApiResponse.success(probeService.updateTarget(id, req));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteTarget(@PathVariable Long id) {
        probeService.deleteTarget(id);
        return ApiResponse.success(Map.of("deletedId", id));
    }

    @PostMapping("/{id}/probe")
    public ApiResponse<Map<String, Object>> probeNow(@PathVariable Long id) {
        return ApiResponse.success(probeService.probeTargetById(id));
    }

    @GetMapping("/{id}/logs")
    public ApiResponse<List<ProbeLog>> getTargetLogs(
            @PathVariable Long id,
            @RequestParam(defaultValue = "30") int limit
    ) {
        return ApiResponse.success(probeService.getTargetLogs(id, limit));
    }
}
