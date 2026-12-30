package com.sekai.monitor.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueStatus;
import com.sekai.monitor.model.enums.TargetStatus;
import com.sekai.monitor.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryUsage;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final MonitorIssueRepository issueRepository;
    private final MonitorTargetRepository targetRepository;
    private final ProbeLogRepository probeLogRepository;
    private final AlertRuleRepository alertRuleRepository;
    private final IssueEventRepository issueEventRepository;
    private final TelemetrySnapshotRepository telemetrySnapshotRepository;
    private final MonitorLogRepository monitorLogRepository;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;
    private final JdbcTemplate jdbcTemplate;

    @Value("${monitor.cache.summary-ttl-seconds:15}")
    private long summaryTtlSeconds;

    public IssueService.CachedData<Map<String, Object>> getSummary() {
        Optional<Map<String, Object>> cached = redisCacheService.get(
                "dashboard:summary", new TypeReference<Map<String, Object>>() {});
        if (cached.isPresent()) {
            Map<String, Object> copy = new LinkedHashMap<>(cached.get());
            copy.put("sseClients", sseHubService.getActiveClientCount());
            return new IssueService.CachedData<>(copy, true);
        }

        Map<String, Object> summary = computeSummary();
        redisCacheService.set("dashboard:summary", summary, summaryTtlSeconds);
        return new IssueService.CachedData<>(summary, false);
    }

    public Map<String, Object> computeSummary() {
        Map<String, Object> data = new LinkedHashMap<>();

        long openCount = issueRepository.countByStatusIn(List.of(IssueStatus.OPEN));
        long investigatingCount = issueRepository.countByStatusIn(List.of(IssueStatus.INVESTIGATING));
        long activeIssues = openCount + investigatingCount;
        long criticalActive = issueRepository.countBySeverityAndStatusIn(IssueSeverity.CRITICAL, IssueService.ACTIVE_STATUSES);
        long highActive = issueRepository.countBySeverityAndStatusIn(IssueSeverity.HIGH, IssueService.ACTIVE_STATUSES);
        long resolvedToday = issueRepository.countByStatusAndResolvedAtAfter(
                IssueStatus.RESOLVED, LocalDate.now().atStartOfDay());
        long totalIssues = issueRepository.count();

        List<MonitorTarget> targets = targetRepository.findAllByOrderByIdAsc();
        long upCount = targets.stream().filter(t -> t.getStatus() == TargetStatus.UP).count();
        long degradedCount = targets.stream().filter(t -> t.getStatus() == TargetStatus.DEGRADED).count();
        long downCount = targets.stream().filter(t -> t.getStatus() == TargetStatus.DOWN).count();
        double avgLatency = targets.stream()
                .map(MonitorTarget::getLastLatencyMs)
                .filter(Objects::nonNull)
                .mapToLong(Long::longValue)
                .average()
                .orElse(0.0);

        Map<String, Object> issueStats = new LinkedHashMap<>();
        issueStats.put("open", openCount);
        issueStats.put("investigating", investigatingCount);
        issueStats.put("active", activeIssues);
        issueStats.put("criticalActive", criticalActive);
        issueStats.put("highActive", highActive);
        issueStats.put("resolvedToday", resolvedToday);
        issueStats.put("total", totalIssues);
        data.put("issues", issueStats);

        Map<String, Object> targetStats = new LinkedHashMap<>();
        targetStats.put("total", targets.size());
        targetStats.put("enabled", targets.stream().filter(t -> Boolean.TRUE.equals(t.getEnabled())).count());
        targetStats.put("up", upCount);
        targetStats.put("degraded", degradedCount);
        targetStats.put("down", downCount);
        targetStats.put("avgLatencyMs", Math.round(avgLatency * 10.0) / 10.0);
        data.put("targets", targetStats);

        data.put("jvm", getJvmTelemetry());
        data.put("mysql", getMysqlHealth());
        data.put("redis", redisCacheService.getCacheStatus());
        data.put("sseClients", sseHubService.getActiveClientCount());
        data.put("generatedAt", LocalDateTime.now().toString());
        return data;
    }

    public Map<String, Object> getJvmTelemetry() {
        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        long usedMb = heap.getUsed() / (1024 * 1024);
        long maxMb = Math.max(1, heap.getMax() / (1024 * 1024));
        double heapPct = Math.round((heap.getUsed() * 10000.0) / Math.max(1, heap.getMax())) / 100.0;
        int threads = ManagementFactory.getThreadMXBean().getThreadCount();
        long uptimeSec = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;
        double loadAvg = ManagementFactory.getOperatingSystemMXBean().getSystemLoadAverage();

        Map<String, Object> jvm = new LinkedHashMap<>();
        jvm.put("heapUsedMb", usedMb);
        jvm.put("heapMaxMb", maxMb);
        jvm.put("heapPercent", heapPct);
        jvm.put("threadCount", threads);
        jvm.put("uptimeSeconds", uptimeSec);
        jvm.put("systemLoadAvg", loadAvg < 0 ? 0.0 : Math.round(loadAvg * 100.0) / 100.0);
        return jvm;
    }

    public Map<String, Object> getMysqlHealth() {
        Map<String, Object> mysql = new LinkedHashMap<>();
        long start = System.nanoTime();
        try {
            Integer ping = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            long latency = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
            mysql.put("connected", Integer.valueOf(1).equals(ping));
            mysql.put("latencyMs", latency);
            Map<String, Object> tables = new LinkedHashMap<>();
            tables.put("sekai_mon_target", targetRepository.count());
            tables.put("sekai_mon_issue", issueRepository.count());
            tables.put("sekai_mon_issue_event", issueEventRepository.count());
            tables.put("sekai_mon_probe_log", probeLogRepository.count());
            tables.put("sekai_mon_alert_rule", alertRuleRepository.count());
            tables.put("sekai_mon_telemetry", telemetrySnapshotRepository.count());
            tables.put("sekai_mon_log", monitorLogRepository.count());
            mysql.put("tables", tables);
        } catch (Exception e) {
            mysql.put("connected", false);
            mysql.put("error", e.getMessage());
        }
        return mysql;
    }
}
