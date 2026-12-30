package com.sekai.monitor.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.monitor.entity.TelemetrySnapshot;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.model.enums.IssueCategory;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueSource;
import com.sekai.monitor.repository.TelemetrySnapshotRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class TelemetryService {

    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final long LATEST_TTL_SECONDS = 3600;

    private final TelemetrySnapshotRepository telemetryRepository;
    private final RedisCacheService redisCacheService;
    private final IssueService issueService;
    private final SseHubService sseHubService;
    private final LogService logService;
    private final ObjectMapper objectMapper;

    @Value("${monitor.scheduler.enabled:true}")
    private boolean schedulerEnabled;

    @Value("${monitor.telemetry.offline-timeout-ms:5000}")
    private long offlineTimeoutMs;

    @Value("${monitor.telemetry.history-limit:120}")
    private int historyLimit;

    @Value("${monitor.telemetry.retention-hours:24}")
    private int retentionHours;

    private static class HeartbeatTracker {
        volatile long lastReceivedAtMs;
        volatile boolean offlineAlerted;
        volatile LocalDateTime lastReceivedTime;

        HeartbeatTracker(long nowMs, LocalDateTime now) {
            this.lastReceivedAtMs = nowMs;
            this.offlineAlerted = false;
            this.lastReceivedTime = now;
        }
    }

    private final ConcurrentHashMap<String, HeartbeatTracker> trackers = new ConcurrentHashMap<>();

    public static String offlineFingerprint(String robotId) {
        return "sentry:heartbeat:offline:" + robotId;
    }

    public Map<String, Object> ingestTelemetry(MonitorDtos.TelemetryIngestRequest req) {
        String robotId = (req.getRobotId() == null || req.getRobotId().isBlank())
                ? "sentry-01"
                : req.getRobotId().trim();
        long nowMs = System.currentTimeMillis();
        LocalDateTime now = LocalDateTime.now();

        HeartbeatTracker tracker = trackers.compute(robotId, (k, prev) -> {
            if (prev == null) {
                return new HeartbeatTracker(nowMs, now);
            }
            prev.lastReceivedAtMs = nowMs;
            prev.lastReceivedTime = now;
            return prev;
        });

        boolean recoveredFromOffline = false;
        if (tracker.offlineAlerted) {
            tracker.offlineAlerted = false;
            recoveredFromOffline = true;
        }

        // Always attempt idempotent auto-resolve for offline fingerprint if an active alert exists
        Map<String, Object> resolveResult = issueService.resolveByFingerprint(
                offlineFingerprint(robotId),
                "哨兵 [" + robotId + "] 遥测心跳已恢复（" + now.format(TS_FMT) + "）",
                "telemetry-watchdog"
        );
        if (((Number) resolveResult.getOrDefault("resolvedCount", 0)).intValue() > 0) {
            recoveredFromOffline = true;
        }

        // Persist structured telemetry row to local MySQL
        TelemetrySnapshot entity = buildEntity(robotId, req, now);
        TelemetrySnapshot saved = telemetryRepository.save(entity);

        // Build enriched live snapshot for Redis & SSE
        Map<String, Object> snapshot = buildLiveSnapshot(saved.getId(), robotId, req, nowMs, now, true, 0L);

        redisCacheService.addSetMember("telemetry:robots", robotId);
        redisCacheService.set("telemetry:latest:" + robotId, snapshot, LATEST_TTL_SECONDS);
        redisCacheService.pushListItem("telemetry:history:" + robotId, snapshot, historyLimit, 6);

        sseHubService.publish(
                "telemetry",
                "哨兵遥测 [" + robotId + "] " + (req.getNav() != null && req.getNav().getState() != null ? req.getNav().getState() : "ONLINE"),
                "INFO",
                snapshot,
                recoveredFromOffline
        );

        emitTelemetryLogs(robotId, req);

        Map<String, Object> ack = new LinkedHashMap<>();
        ack.put("id", saved.getId());
        ack.put("robotId", robotId);
        ack.put("online", true);
        ack.put("recoveredFromOffline", recoveredFromOffline);
        ack.put("receivedAt", now.format(TS_FMT));
        ack.put("offlineTimeoutMs", offlineTimeoutMs);
        return ack;
    }

    public List<Map<String, Object>> getLatestAll() {
        Set<String> robotIds = new TreeSet<>(trackers.keySet());
        robotIds.addAll(redisCacheService.getSetMembers("telemetry:robots"));

        long nowMs = System.currentTimeMillis();
        List<Map<String, Object>> results = new ArrayList<>();
        for (String robotId : robotIds) {
            Optional<Map<String, Object>> cached = redisCacheService.get(
                    "telemetry:latest:" + robotId, new TypeReference<Map<String, Object>>() {});
            if (cached.isPresent()) {
                Map<String, Object> snap = new LinkedHashMap<>(cached.get());
                long recvMs = parseLong(snap.get("receivedAtMs"), nowMs);
                long ageMs = Math.max(0L, nowMs - recvMs);
                boolean online = ageMs <= offlineTimeoutMs;
                snap.put("ageMs", ageMs);
                snap.put("online", online);
                results.add(snap);
            }
        }
        return results;
    }

    public List<Map<String, Object>> getHistory(String robotId, int limit) {
        int safeLimit = Math.min(240, Math.max(1, limit));
        List<Map<String, Object>> fromRedis = redisCacheService.getListItems("telemetry:history:" + robotId, safeLimit);
        if (!fromRedis.isEmpty()) {
            List<Map<String, Object>> ordered = new ArrayList<>(fromRedis);
            Collections.reverse(ordered);
            return ordered;
        }
        // Fallback to MySQL if Redis history was flushed
        List<TelemetrySnapshot> rows = telemetryRepository.findByRobotIdOrderByReceivedAtDesc(
                robotId, PageRequest.of(0, safeLimit));
        List<Map<String, Object>> out = new ArrayList<>(rows.size());
        for (int i = rows.size() - 1; i >= 0; i--) {
            TelemetrySnapshot r = rows.get(i);
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("robotId", r.getRobotId());
            m.put("receivedAt", r.getReceivedAt().format(TS_FMT));
            m.put("lidar", Map.of(
                    "cloudHz", nvl(r.getLidarCloudHz()),
                    "scanHz", nvl(r.getLidarScanHz()),
                    "nearestObstacleM", nvl(r.getNearestObstacleM())
            ));
            m.put("nav", Map.of(
                    "state", r.getNavState() == null ? "UNKNOWN" : r.getNavState(),
                    "odomHz", nvl(r.getOdomHz()),
                    "cmdVx", nvl(r.getCmdVx()),
                    "cmdWz", nvl(r.getCmdWz())
            ));
            m.put("autoaim", Map.of(
                    "targetHz", nvl(r.getTargetHz()),
                    "targetMaxGapMs", nvl(r.getTargetMaxGapMs()),
                    "targetLocked", Boolean.TRUE.equals(r.getTargetLocked())
            ));
            m.put("system", Map.of(
                    "cpuPercent", nvl(r.getCpuPercent()),
                    "memPercent", nvl(r.getMemPercent())
            ));
            out.add(m);
        }
        return out;
    }

    @Scheduled(fixedDelay = 1000, initialDelay = 2000)
    public void scheduledHeartbeatWatchdog() {
        if (!schedulerEnabled) return;
        checkHeartbeats(System.currentTimeMillis());
    }

    public int checkHeartbeats(long nowMs) {
        int newlyOffline = 0;
        for (Map.Entry<String, HeartbeatTracker> entry : trackers.entrySet()) {
            String robotId = entry.getKey();
            HeartbeatTracker tracker = entry.getValue();
            long elapsedMs = nowMs - tracker.lastReceivedAtMs;
            if (elapsedMs > offlineTimeoutMs && !tracker.offlineAlerted) {
                tracker.offlineAlerted = true;
                newlyOffline++;
                double elapsedSec = Math.round(elapsedMs / 100.0) / 10.0;
                String lastTimeStr = tracker.lastReceivedTime != null
                        ? tracker.lastReceivedTime.format(TS_FMT)
                        : Instant.ofEpochMilli(tracker.lastReceivedAtMs).toString();

                // Update Redis latest snapshot to online=false
                redisCacheService.get("telemetry:latest:" + robotId, new TypeReference<Map<String, Object>>() {})
                        .ifPresent(snap -> {
                            Map<String, Object> updated = new LinkedHashMap<>(snap);
                            updated.put("online", false);
                            updated.put("ageMs", elapsedMs);
                            redisCacheService.set("telemetry:latest:" + robotId, updated, LATEST_TTL_SECONDS);
                        });

                issueService.createOrDeduplicateIssue(
                        "哨兵心跳失联: " + robotId + "（超过 " + (offlineTimeoutMs / 1000) + " 秒无遥测）",
                        "小电脑 " + robotId + " 最近一次上报时间：" + lastTimeStr
                                + "，已失联 " + elapsedSec + " 秒。请检查小电脑供电、局域网连通性或上报进程是否退出。",
                        IssueSource.AUTO_PROBE,
                        IssueCategory.AVAILABILITY,
                        IssueSeverity.CRITICAL,
                        null,
                        robotId,
                        offlineFingerprint(robotId),
                        null,
                        "telemetry-watchdog"
                );

                sseHubService.publish(
                        "telemetry_offline",
                        "哨兵失联告警 [" + robotId + "] 已 " + elapsedSec + "s 未收到心跳",
                        "CRITICAL",
                        Map.of("robotId", robotId, "online", false, "ageMs", elapsedMs, "lastReceivedAt", lastTimeStr),
                        true
                );
            }
        }
        return newlyOffline;
    }

    @Transactional
    @Scheduled(fixedDelay = 1800000, initialDelay = 120000)
    public void pruneOldTelemetry() {
        if (!schedulerEnabled) return;
        long removed = telemetryRepository.deleteByReceivedAtBefore(LocalDateTime.now().minusHours(Math.max(1, retentionHours)));
        if (removed > 0) {
            log.info("Pruned {} old telemetry rows (>{}h)", removed, retentionHours);
        }
    }

    private TelemetrySnapshot buildEntity(String robotId, MonitorDtos.TelemetryIngestRequest req, LocalDateTime now) {
        String rawJson = null;
        try {
            rawJson = objectMapper.writeValueAsString(req);
        } catch (Exception ignored) {
        }
        MonitorDtos.LidarMetrics l = req.getLidar();
        MonitorDtos.NavMetrics n = req.getNav();
        MonitorDtos.UsbMetrics u = req.getUsb();
        MonitorDtos.AutoaimMetrics a = req.getAutoaim();
        MonitorDtos.SystemMetrics s = req.getSystem();

        return TelemetrySnapshot.builder()
                .robotId(robotId)
                .clientTimestampMs(req.getTimestampMs())
                .lidarPingOk(l != null ? l.getPingOk() : null)
                .lidarCloudHz(l != null ? l.getCloudHz() : null)
                .lidarScanHz(l != null ? l.getScanHz() : null)
                .nearestObstacleM(l != null ? l.getNearestObstacleM() : null)
                .navState(n != null ? n.getState() : null)
                .odomHz(n != null ? n.getOdomHz() : null)
                .poseX(n != null ? n.getPoseX() : null)
                .poseY(n != null ? n.getPoseY() : null)
                .poseYawDeg(n != null ? n.getPoseYawDeg() : null)
                .cmdVx(n != null ? n.getCmdVx() : null)
                .cmdVy(n != null ? n.getCmdVy() : null)
                .cmdWz(n != null ? n.getCmdWz() : null)
                .usbPortPresent(u != null ? u.getPortPresent() : null)
                .bigYawHz(u != null ? u.getBigYawHz() : null)
                .autoaimPoseHz(u != null ? u.getAutoaimPoseHz() : null)
                .targetHz(a != null ? a.getTargetHz() : null)
                .targetMaxGapMs(a != null ? a.getTargetMaxGapMs() : null)
                .targetLocked(a != null ? a.getTargetLocked() : null)
                .targetId(a != null ? a.getTargetId() : null)
                .targetDistanceM(a != null ? a.getTargetDistanceM() : null)
                .cpuPercent(s != null ? s.getCpuPercent() : null)
                .memPercent(s != null ? s.getMemPercent() : null)
                .payloadJson(rawJson)
                .receivedAt(now)
                .build();
    }

    private Map<String, Object> buildLiveSnapshot(
            Long id, String robotId, MonitorDtos.TelemetryIngestRequest req,
            long nowMs, LocalDateTime now, boolean online, long ageMs
    ) {
        Map<String, Object> snap = new LinkedHashMap<>();
        snap.put("id", id);
        snap.put("robotId", robotId);
        snap.put("timestampMs", req.getTimestampMs());
        snap.put("receivedAtMs", nowMs);
        snap.put("receivedAt", now.format(TS_FMT));
        snap.put("online", online);
        snap.put("ageMs", ageMs);
        snap.put("lidar", req.getLidar());
        snap.put("nav", req.getNav());
        snap.put("usb", req.getUsb());
        snap.put("autoaim", req.getAutoaim());
        snap.put("system", req.getSystem());
        return snap;
    }

    private long parseLong(Object val, long fallback) {
        if (val == null) return fallback;
        try {
            return Long.parseLong(val.toString());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private double nvl(Double d) {
        return d == null ? 0.0 : d;
    }

    private void emitTelemetryLogs(String robotId, MonitorDtos.TelemetryIngestRequest req) {
        if (req.getLidar() != null) {
            var l = req.getLidar();
            boolean bad = Boolean.FALSE.equals(l.getPingOk()) || nvl(l.getCloudHz()) < 5.0 || nvl(l.getScanHz()) < 5.0;
            String lv = bad ? "ERROR" : (l.getNearestObstacleM() != null && l.getNearestObstacleM() < 0.5 ? "WARN" : "INFO");
            logService.append("lidar", lv, robotId + "/lidar",
                    String.format(Locale.ROOT, "ping=%s cloud=%.1fHz scan=%.1fHz 射线=%s 最近障碍=%.2fm(%.0f°)",
                            Boolean.TRUE.equals(l.getPingOk()) ? "OK" : "FAIL",
                            nvl(l.getCloudHz()), nvl(l.getScanHz()),
                            l.getScanValidRays() == null ? "-" : l.getScanValidRays(),
                            nvl(l.getNearestObstacleM()), nvl(l.getNearestObstacleDeg())),
                    null);
        }
        if (req.getNav() != null) {
            var n = req.getNav();
            boolean overLimit = Math.abs(nvl(n.getCmdVx())) > 0.36 || Math.abs(nvl(n.getCmdWz())) > 0.52;
            String lv = overLimit ? "ERROR" : (nvl(n.getOdomHz()) < 5.0 ? "WARN" : "INFO");
            logService.append("nav", lv, robotId + "/nav",
                    String.format(Locale.ROOT, "state=%s odom=%.1fHz pos=(%.2f,%.2f,%.1f°) 剩=%.2fm cmd=(vx=%.2f,vy=%.2f,wz=%.2f)%s",
                            n.getState() == null ? "-" : n.getState(),
                            nvl(n.getOdomHz()), nvl(n.getPoseX()), nvl(n.getPoseY()), nvl(n.getPoseYawDeg()),
                            nvl(n.getDistanceRemainingM()), nvl(n.getCmdVx()), nvl(n.getCmdVy()), nvl(n.getCmdWz()),
                            overLimit ? " [超限速!]" : ""),
                    null);
        }
        if (req.getUsb() != null) {
            var u = req.getUsb();
            boolean bad = Boolean.FALSE.equals(u.getPortPresent()) || nvl(u.getBigYawHz()) < 10.0;
            logService.append("usb", bad ? "ERROR" : "INFO", robotId + "/usb",
                    String.format(Locale.ROOT, "usb=%s big_yaw=%.1fHz(%.3frad) autoaim_pose=%.1fHz",
                            Boolean.TRUE.equals(u.getPortPresent()) ? "OK" : "MISSING",
                            nvl(u.getBigYawHz()), nvl(u.getBigYawRad()), nvl(u.getAutoaimPoseHz())),
                    null);
        }
        if (req.getAutoaim() != null) {
            var a = req.getAutoaim();
            boolean lag = nvl(a.getTargetMaxGapMs()) > 150.0;
            logService.append("autoaim", lag ? "WARN" : "INFO", robotId + "/autoaim",
                    String.format(Locale.ROOT, "%s target=%.1fHz maxGap=%.1fms dist=%.2fm gimbal=(yaw=%.1f°,pitch=%.1f°)",
                            Boolean.TRUE.equals(a.getTargetLocked()) ? ("LOCKED#" + (a.getTargetId() == null ? "?" : a.getTargetId())) : "SEARCHING",
                            nvl(a.getTargetHz()), nvl(a.getTargetMaxGapMs()), nvl(a.getTargetDistanceM()),
                            nvl(a.getPoseYawDeg()), nvl(a.getPosePitchDeg())),
                    null);
        }
        if (req.getSystem() != null) {
            var s = req.getSystem();
            boolean high = nvl(s.getCpuPercent()) > 85.0 || nvl(s.getMemPercent()) > 85.0;
            logService.append("system", high ? "WARN" : "DEBUG", robotId + "/sys",
                    String.format(Locale.ROOT, "CPU=%.1f%% MEM=%.1f%%", nvl(s.getCpuPercent()), nvl(s.getMemPercent())),
                    null);
        }
    }
}
