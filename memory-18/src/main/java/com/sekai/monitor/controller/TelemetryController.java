package com.sekai.monitor.controller;

import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.service.TelemetryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TelemetryController {

    private final TelemetryService telemetryService;

    @PostMapping("/ingest/telemetry")
    public ApiResponse<Map<String, Object>> ingestTelemetry(
            @Valid @RequestBody MonitorDtos.TelemetryIngestRequest req
    ) {
        return ApiResponse.success(telemetryService.ingestTelemetry(req));
    }

    @GetMapping("/telemetry/latest")
    public ApiResponse<List<Map<String, Object>>> getLatestTelemetry() {
        return ApiResponse.success(telemetryService.getLatestAll(), true);
    }

    @GetMapping("/telemetry/{robotId}/history")
    public ApiResponse<List<Map<String, Object>>> getTelemetryHistory(
            @PathVariable String robotId,
            @RequestParam(defaultValue = "60") int limit
    ) {
        return ApiResponse.success(telemetryService.getHistory(robotId, limit), true);
    }
}
