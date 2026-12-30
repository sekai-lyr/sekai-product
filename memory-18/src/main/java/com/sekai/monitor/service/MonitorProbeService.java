package com.sekai.monitor.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.sekai.monitor.entity.AlertRule;
import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.entity.ProbeLog;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.model.enums.*;
import com.sekai.monitor.repository.AlertRuleRepository;
import com.sekai.monitor.repository.MonitorIssueRepository;
import com.sekai.monitor.repository.MonitorTargetRepository;
import com.sekai.monitor.repository.ProbeLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryMXBean;
import java.lang.management.MemoryUsage;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class MonitorProbeService {

    private final MonitorTargetRepository targetRepository;
    private final ProbeLogRepository probeLogRepository;
    private final AlertRuleRepository alertRuleRepository;
    private final MonitorIssueRepository issueRepository;
    private final IssueService issueService;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;
    private final LogService logService;
    private final HttpClient monitorHttpClient;
    private final JdbcTemplate jdbcTemplate;

    @Value("${monitor.cache.targets-ttl-seconds:20}")
    private long targetsTtlSeconds;

    public record ProbeOutcome(boolean success, Integer statusCode, long latencyMs, String message, Double metricValue) {}

    public IssueService.CachedData<List<MonitorTarget>> listTargets() {
        Optional<List<MonitorTarget>> cached = redisCacheService.get(
                "targets:all", new TypeReference<List<MonitorTarget>>() {});
        if (cached.isPresent()) {
            return new IssueService.CachedData<>(cached.get(), true);
        }
        List<MonitorTarget> all = targetRepository.findAllByOrderByIdAsc();
        redisCacheService.set("targets:all", all, targetsTtlSeconds);
        return new IssueService.CachedData<>(all, false);
    }

    @Transactional
    public MonitorTarget createTarget(MonitorDtos.TargetRequest req) {
        if (targetRepository.findByServiceCode(req.getServiceCode().trim()).isPresent()) {
            throw new IllegalArgumentException("服务标识已存在: " + req.getServiceCode());
        }
        MonitorTarget target = MonitorTarget.builder()
                .name(req.getName().trim())
                .serviceCode(req.getServiceCode().trim())
                .probeType(req.getProbeType())
                .endpoint(req.getEndpoint().trim())
                .httpMethod(req.getHttpMethod() == null || req.getHttpMethod().isBlank() ? "GET" : req.getHttpMethod().toUpperCase(Locale.ROOT))
                .expectedStatus(req.getExpectedStatus() != null ? req.getExpectedStatus() : 200)
                .timeoutMs(req.getTimeoutMs() != null ? req.getTimeoutMs() : 3000)
                .intervalSeconds(req.getIntervalSeconds() != null ? Math.max(5, req.getIntervalSeconds()) : 10)
                .latencyThresholdMs(req.getLatencyThresholdMs() != null ? req.getLatencyThresholdMs() : 800)
                .failThreshold(req.getFailThreshold() != null ? Math.max(1, req.getFailThreshold()) : 2)
                .enabled(req.getEnabled() != null ? req.getEnabled() : true)
                .status(TargetStatus.UNKNOWN)
                .build();
        MonitorTarget saved = targetRepository.save(target);
        redisCacheService.evictTargetCaches();
        sseHubService.publish("target_updated", "新增监测目标：" + saved.getName(), "INFO", saved, true);
        return saved;
    }

    @Transactional
    public MonitorTarget updateTarget(Long id, MonitorDtos.TargetRequest req) {
        MonitorTarget target = targetRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到监测目标 #" + id));
        target.setName(req.getName().trim());
        target.setServiceCode(req.getServiceCode().trim());
        target.setProbeType(req.getProbeType());
        target.setEndpoint(req.getEndpoint().trim());
        if (req.getHttpMethod() != null && !req.getHttpMethod().isBlank()) {
            target.setHttpMethod(req.getHttpMethod().toUpperCase(Locale.ROOT));
        }
        if (req.getExpectedStatus() != null) target.setExpectedStatus(req.getExpectedStatus());
        if (req.getTimeoutMs() != null) target.setTimeoutMs(Math.max(500, req.getTimeoutMs()));
        if (req.getIntervalSeconds() != null) target.setIntervalSeconds(Math.max(5, req.getIntervalSeconds()));
        if (req.getLatencyThresholdMs() != null) target.setLatencyThresholdMs(Math.max(50, req.getLatencyThresholdMs()));
        if (req.getFailThreshold() != null) target.setFailThreshold(Math.max(1, req.getFailThreshold()));
        if (req.getEnabled() != null) target.setEnabled(req.getEnabled());

        MonitorTarget saved = targetRepository.save(target);
        redisCacheService.evictTargetCaches();
        sseHubService.publish("target_updated", "更新监测目标：" + saved.getName(), "INFO", saved, false);
        return saved;
    }

    @Transactional
    public void deleteTarget(Long id) {
        MonitorTarget target = targetRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到监测目标 #" + id));
        targetRepository.delete(target);
        redisCacheService.evictTargetCaches();
        sseHubService.publish("target_updated", "删除监测目标：" + target.getName(), "INFO", Map.of("id", id), true);
    }

    public List<ProbeLog> getTargetLogs(Long targetId, int limit) {
        return probeLogRepository.findByTargetIdOrderByCheckedAtDesc(targetId, PageRequest.of(0, Math.min(200, Math.max(1, limit))));
    }

    public List<ProbeLog> getRecentLogs(int limit) {
        return probeLogRepository.findAllByOrderByCheckedAtDesc(PageRequest.of(0, Math.min(200, Math.max(1, limit))));
    }

    public Map<String, Object> probeTargetById(Long id) {
        MonitorTarget target = targetRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到监测目标 #" + id));
        return executeProbe(target);
    }

    public Map<String, Object> executeProbe(MonitorTarget target) {
        ProbeOutcome outcome = runSingleProbe(target);
        LocalDateTime now = LocalDateTime.now();

        ProbeLog logEntry = ProbeLog.builder()
                .targetId(target.getId())
                .targetName(target.getName())
                .probeType(target.getProbeType())
                .success(outcome.success())
                .statusCode(outcome.statusCode())
                .latencyMs(outcome.latencyMs())
                .message(truncate(outcome.message(), 480))
                .checkedAt(now)
                .build();
        probeLogRepository.save(logEntry);

        TargetStatus previousStatus = target.getStatus();
        target.setLastLatencyMs(outcome.latencyMs());
        target.setLastStatusCode(outcome.statusCode());
        target.setLastMessage(truncate(outcome.message(), 480));
        target.setLastCheckedAt(now);

        if (!outcome.success()) {
            target.setConsecutiveFailures(target.getConsecutiveFailures() + 1);
            if (target.getConsecutiveFailures() >= target.getFailThreshold()) {
                target.setStatus(TargetStatus.DOWN);
            } else {
                target.setStatus(TargetStatus.DEGRADED);
            }
        } else {
            target.setConsecutiveFailures(0);
            if (outcome.latencyMs() >= target.getLatencyThresholdMs()) {
                target.setStatus(TargetStatus.DEGRADED);
            } else {
                target.setStatus(TargetStatus.UP);
            }
        }

        MonitorTarget saved = targetRepository.save(target);
        redisCacheService.evictTargetCaches();

        // Auto issue lifecycle based on probe state
        if (saved.getStatus() == TargetStatus.DOWN) {
            issueService.createOrDeduplicateIssue(
                    "目标不可达: " + saved.getName(),
                    "探测类型=" + saved.getProbeType() + "，地址=" + saved.getEndpoint()
                            + "，连续失败 " + saved.getConsecutiveFailures() + " 次，详情：" + saved.getLastMessage(),
                    IssueSource.AUTO_PROBE,
                    IssueCategory.AVAILABILITY,
                    IssueSeverity.CRITICAL,
                    saved.getId(),
                    saved.getServiceCode(),
                    "probe:down:" + saved.getServiceCode(),
                    null,
                    "probe-engine"
            );
        } else if (saved.getStatus() == TargetStatus.DEGRADED && outcome.success()) {
            issueService.createOrDeduplicateIssue(
                    "响应延迟偏高: " + saved.getName(),
                    "当前延迟 " + outcome.latencyMs() + "ms，超过阈值 " + saved.getLatencyThresholdMs() + "ms（地址：" + saved.getEndpoint() + "）",
                    IssueSource.AUTO_PROBE,
                    IssueCategory.LATENCY,
                    IssueSeverity.HIGH,
                    saved.getId(),
                    saved.getServiceCode(),
                    "probe:latency:" + saved.getServiceCode(),
                    null,
                    "probe-engine"
            );
        } else if (saved.getStatus() == TargetStatus.UP
                && (previousStatus == TargetStatus.DOWN || previousStatus == TargetStatus.DEGRADED)) {
            issueService.autoResolveByTarget(
                    saved.getId(),
                    "目标 [" + saved.getName() + "] 探测恢复正常（耗时 " + outcome.latencyMs() + "ms）");
        }

        evaluateRules(saved, outcome);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("target", saved);
        result.put("log", logEntry);

        boolean notable = saved.getStatus() != TargetStatus.UP || previousStatus != saved.getStatus();
        sseHubService.publish(
                "probe",
                saved.getName() + " [" + saved.getStatus() + "] " + outcome.latencyMs() + "ms",
                saved.getStatus() == TargetStatus.DOWN ? "CRITICAL"
                        : (saved.getStatus() == TargetStatus.DEGRADED ? "HIGH" : "INFO"),
                result,
                notable
        );
        String probeLogLevel = saved.getStatus() == TargetStatus.DOWN ? "ERROR"
                : (saved.getStatus() == TargetStatus.DEGRADED ? "WARN" : "DEBUG");
        logService.append("system", probeLogLevel, saved.getServiceCode(),
                saved.getName() + " [" + saved.getStatus() + "] " + outcome.latencyMs() + "ms · " + outcome.message(),
                null);
        return result;
    }

    private ProbeOutcome runSingleProbe(MonitorTarget target) {
        long start = System.nanoTime();
        try {
            return switch (target.getProbeType()) {
                case HTTP -> probeHttp(target, start);
                case TCP -> probeTcp(target, start);
                case MYSQL -> probeMysql(start);
                case REDIS -> probeRedis(start);
                case INTERNAL_JVM -> probeJvm(start);
            };
        } catch (Exception e) {
            long elapsed = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
            return new ProbeOutcome(false, null, elapsed, e.getClass().getSimpleName() + ": " + e.getMessage(), null);
        }
    }

    private ProbeOutcome probeHttp(MonitorTarget target, long start) throws Exception {
        int timeoutMs = target.getTimeoutMs() != null ? target.getTimeoutMs() : 3000;
        String method = target.getHttpMethod() == null ? "GET" : target.getHttpMethod().toUpperCase(Locale.ROOT);
        HttpRequest.Builder reqBuilder = HttpRequest.newBuilder()
                .uri(URI.create(target.getEndpoint()))
                .timeout(Duration.ofMillis(timeoutMs));
        if ("HEAD".equals(method)) {
            reqBuilder.method("HEAD", HttpRequest.BodyPublishers.noBody());
        } else {
            reqBuilder.GET();
        }
        HttpResponse<String> resp = monitorHttpClient.send(reqBuilder.build(), HttpResponse.BodyHandlers.ofString());
        long elapsed = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
        int expected = target.getExpectedStatus() != null ? target.getExpectedStatus() : 200;
        boolean ok = resp.statusCode() == expected;
        String msg = ok ? "HTTP " + resp.statusCode() + " OK (" + elapsed + "ms)"
                : "HTTP 状态异常: 期望 " + expected + "，实际 " + resp.statusCode();
        return new ProbeOutcome(ok, resp.statusCode(), elapsed, msg, (double) elapsed);
    }

    private ProbeOutcome probeTcp(MonitorTarget target, long start) throws Exception {
        String[] parts = target.getEndpoint().replace("tcp://", "").split(":");
        if (parts.length != 2) {
            throw new IllegalArgumentException("TCP 地址格式应为 host:port");
        }
        String host = parts[0].trim();
        int port = Integer.parseInt(parts[1].trim());
        int timeoutMs = target.getTimeoutMs() != null ? target.getTimeoutMs() : 3000;
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), timeoutMs);
        }
        long elapsed = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
        return new ProbeOutcome(true, 200, elapsed, "TCP " + host + ":" + port + " 连通正常 (" + elapsed + "ms)", (double) elapsed);
    }

    private ProbeOutcome probeMysql(long start) {
        Integer res = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        long elapsed = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
        boolean ok = Integer.valueOf(1).equals(res);
        return new ProbeOutcome(ok, ok ? 200 : 500, elapsed,
                ok ? "MySQL SELECT 1 正常 (" + elapsed + "ms)" : "MySQL 心跳异常", (double) elapsed);
    }

    private ProbeOutcome probeRedis(long start) {
        long latency = redisCacheService.pingLatencyMs();
        return new ProbeOutcome(true, 200, latency, "Redis PING PONG 正常 (" + latency + "ms)", (double) latency);
    }

    private ProbeOutcome probeJvm(long start) {
        MemoryMXBean memBean = ManagementFactory.getMemoryMXBean();
        MemoryUsage heap = memBean.getHeapMemoryUsage();
        long usedMb = heap.getUsed() / (1024 * 1024);
        long maxMb = Math.max(1, heap.getMax() / (1024 * 1024));
        double pct = Math.round((heap.getUsed() * 10000.0) / Math.max(1, heap.getMax())) / 100.0;
        int threads = ManagementFactory.getThreadMXBean().getThreadCount();
        long elapsed = Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
        String msg = String.format(Locale.ROOT, "JVM 堆内存 %d/%d MB (%.1f%%)，活跃线程 %d", usedMb, maxMb, pct, threads);
        return new ProbeOutcome(pct < 92.0, 200, elapsed, msg, pct);
    }

    private void evaluateRules(MonitorTarget target, ProbeOutcome outcome) {
        List<AlertRule> rules = alertRuleRepository.findByEnabledTrueOrderByIdAsc();
        if (rules.isEmpty()) return;

        for (AlertRule rule : rules) {
            Double currentVal = switch (rule.getMetricType()) {
                case "LATENCY_MS" -> (double) outcome.latencyMs();
                case "CONSECUTIVE_FAIL" -> (double) target.getConsecutiveFailures();
                case "JVM_HEAP_PCT" -> target.getProbeType() == ProbeType.INTERNAL_JVM ? outcome.metricValue() : null;
                case "OPEN_CRITICAL_COUNT" -> (double) issueRepository.countBySeverityAndStatusIn(
                        IssueSeverity.CRITICAL, IssueService.ACTIVE_STATUSES);
                default -> null;
            };
            if (currentVal == null) continue;

            boolean matched = "GT".equalsIgnoreCase(rule.getComparator())
                    ? currentVal > rule.getThresholdValue()
                    : currentVal >= rule.getThresholdValue();

            if (!matched) continue;

            String cooldownKey = "rule:" + rule.getId() + ":" + target.getServiceCode();
            if (!redisCacheService.tryAcquireCooldown(cooldownKey, rule.getCooldownSeconds())) {
                continue;
            }

            rule.setLastTriggeredAt(LocalDateTime.now());
            alertRuleRepository.save(rule);

            IssueCategory cat = switch (rule.getMetricType()) {
                case "LATENCY_MS" -> IssueCategory.LATENCY;
                case "JVM_HEAP_PCT" -> IssueCategory.RESOURCE;
                default -> IssueCategory.AVAILABILITY;
            };

            issueService.createOrDeduplicateIssue(
                    "触发规则 [" + rule.getName() + "] - " + target.getName(),
                    String.format(Locale.ROOT, "指标 %s 当前值 %.2f 触发阈值 (%s %.2f)。目标：%s (%s)",
                            rule.getMetricType(), currentVal, rule.getComparator(),
                            rule.getThresholdValue(), target.getName(), target.getEndpoint()),
                    IssueSource.RULE_ENGINE,
                    cat,
                    rule.getSeverity(),
                    target.getId(),
                    target.getServiceCode(),
                    "rule:" + rule.getId() + ":" + target.getServiceCode(),
                    null,
                    "rule-engine"
            );
        }
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }
}
