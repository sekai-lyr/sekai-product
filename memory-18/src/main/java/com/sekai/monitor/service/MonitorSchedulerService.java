package com.sekai.monitor.service;

import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.repository.MonitorTargetRepository;
import com.sekai.monitor.repository.ProbeLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MonitorSchedulerService {

    private final MonitorTargetRepository targetRepository;
    private final ProbeLogRepository probeLogRepository;
    private final MonitorProbeService probeService;
    private final DashboardService dashboardService;
    private final SseHubService sseHubService;

    @Value("${monitor.scheduler.enabled:true}")
    private boolean schedulerEnabled;

    @Scheduled(fixedDelayString = "${monitor.scheduler.tick-ms:5000}", initialDelay = 3000)
    public void runProbeCycle() {
        if (!schedulerEnabled) return;

        LocalDateTime now = LocalDateTime.now();
        List<MonitorTarget> enabledTargets = targetRepository.findByEnabledTrueOrderByIdAsc();
        for (MonitorTarget target : enabledTargets) {
            try {
                boolean due = target.getLastCheckedAt() == null
                        || Duration.between(target.getLastCheckedAt(), now).getSeconds() >= Math.max(5, target.getIntervalSeconds());
                if (due) {
                    probeService.executeProbe(target);
                }
            } catch (Exception e) {
                log.warn("Probe cycle error for target {}: {}", target.getName(), e.getMessage());
            }
        }

        try {
            Map<String, Object> tick = new LinkedHashMap<>();
            tick.put("jvm", dashboardService.getJvmTelemetry());
            tick.put("summary", dashboardService.getSummary().data());
            sseHubService.publish("metric_tick", "实时指标心跳", "INFO", tick, false);
        } catch (Exception e) {
            log.debug("Metric tick skipped: {}", e.getMessage());
        }
    }

    @Scheduled(fixedDelay = 20000, initialDelay = 15000)
    public void heartbeat() {
        sseHubService.sendHeartbeat();
    }

    @Transactional
    @Scheduled(fixedDelay = 3600000, initialDelay = 60000)
    public void pruneOldProbeLogs() {
        if (!schedulerEnabled) return;
        long removed = probeLogRepository.deleteByCheckedAtBefore(LocalDateTime.now().minusHours(24));
        if (removed > 0) {
            log.info("Pruned {} old probe_log entries (>24h)", removed);
        }
    }
}
