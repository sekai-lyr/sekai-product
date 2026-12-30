package com.sekai.monitor.service;

import com.sekai.monitor.entity.MonitorLog;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.repository.MonitorLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class LogService {

    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS");
    public static final List<String> KNOWN_TYPES = List.of("lidar", "nav", "usb", "autoaim", "system");
    public static final List<String> KNOWN_LEVELS = List.of("ERROR", "WARN", "INFO", "DEBUG");

    private final MonitorLogRepository logRepository;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;

    @Value("${monitor.scheduler.enabled:true}")
    private boolean schedulerEnabled;

    public MonitorLog append(String logType, String level, String source, String message, String detail) {
        String normType = normalizeType(logType, source);
        String normLevel = normalizeLevel(level);
        String safeSource = (source == null || source.isBlank()) ? normType : truncate(source.trim(), 80);
        String safeMsg = truncate(message == null ? "" : message.trim(), 980);

        MonitorLog entity = MonitorLog.builder()
                .logType(normType)
                .level(normLevel)
                .source(safeSource)
                .message(safeMsg)
                .detail(detail)
                .createdAt(LocalDateTime.now())
                .build();

        MonitorLog saved = logRepository.save(entity);
        Map<String, Object> dto = toMap(saved);

        // Cache hot logs in Redis (recent global list + per-type list)
        redisCacheService.pushListItem("logs:recent", dto, 300, 12);
        redisCacheService.pushListItem("logs:type:" + normType, dto, 150, 12);
        redisCacheService.delete("logs:stats");

        // Push to connected browsers immediately over SSE
        sseHubService.publish(
                "log",
                "[" + normType.toUpperCase(Locale.ROOT) + "] " + safeMsg,
                normLevel,
                dto,
                false
        );
        return saved;
    }

    public List<MonitorLog> appendBatch(List<MonitorDtos.LogIngestRequest> items) {
        if (items == null || items.isEmpty()) return Collections.emptyList();
        List<MonitorLog> savedList = new ArrayList<>(items.size());
        for (MonitorDtos.LogIngestRequest item : items) {
            if (item == null || item.getMessage() == null || item.getMessage().isBlank()) continue;
            savedList.add(append(item.getLogType(), item.getLevel(), item.getSource(), item.getMessage(), item.getDetail()));
        }
        return savedList;
    }

    public IssueService.CachedData<List<Map<String, Object>>> queryLogs(
            String logType, String level, String keyword, int limit
    ) {
        int safeLimit = Math.min(300, Math.max(1, limit));
        boolean noLevel = (level == null || level.isBlank());
        boolean noKeyword = (keyword == null || keyword.isBlank());
        String normType = (logType == null || logType.isBlank() || "all".equalsIgnoreCase(logType))
                ? null : logType.trim().toLowerCase(Locale.ROOT);

        // Fast path from Redis cache when viewing all logs or a single category without search filter
        if (noLevel && noKeyword) {
            String redisKey = normType == null ? "logs:recent" : "logs:type:" + normType;
            List<Map<String, Object>> cached = redisCacheService.getListItems(redisKey, safeLimit);
            if (!cached.isEmpty()) {
                return new IssueService.CachedData<>(cached, true);
            }
        }

        // Query MySQL
        List<MonitorLog> rows = logRepository.searchLogs(
                normType,
                noLevel ? null : level.trim().toUpperCase(Locale.ROOT),
                noKeyword ? null : keyword.trim(),
                PageRequest.of(0, safeLimit)
        );
        List<Map<String, Object>> result = rows.stream().map(this::toMap).toList();
        return new IssueService.CachedData<>(result, false);
    }

    public IssueService.CachedData<Map<String, Object>> getStats() {
        Optional<Map<String, Object>> cached = redisCacheService.get(
                "logs:stats", new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
        if (cached.isPresent()) {
            return new IssueService.CachedData<>(cached.get(), true);
        }

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("total", logRepository.count());

        Map<String, Long> byType = new LinkedHashMap<>();
        for (String t : KNOWN_TYPES) {
            byType.put(t, logRepository.countByLogType(t));
        }
        stats.put("byType", byType);

        Map<String, Long> byLevel = new LinkedHashMap<>();
        for (String lv : KNOWN_LEVELS) {
            byLevel.put(lv, logRepository.countByLevel(lv));
        }
        stats.put("byLevel", byLevel);

        redisCacheService.set("logs:stats", stats, 10);
        return new IssueService.CachedData<>(stats, false);
    }

    @Transactional
    public long clearAllLogs() {
        long count = logRepository.count();
        logRepository.deleteAllInBatch();
        redisCacheService.delete("logs:recent");
        redisCacheService.delete("logs:stats");
        redisCacheService.deleteByPattern("logs:type:*");
        return count;
    }

    @Transactional
    @Scheduled(fixedDelay = 3600000, initialDelay = 180000)
    public void pruneOldLogs() {
        if (!schedulerEnabled) return;
        long removed = logRepository.deleteByCreatedAtBefore(LocalDateTime.now().minusDays(3));
        if (removed > 0) {
            log.info("Pruned {} old sekai_mon_log entries (>3d)", removed);
        }
    }

    public static String inferTypeFromService(String serviceName, String fingerprint) {
        String s = ((serviceName == null ? "" : serviceName) + " " + (fingerprint == null ? "" : fingerprint))
                .toLowerCase(Locale.ROOT);
        if (s.contains("lidar") || s.contains("scan") || s.contains("cloud")) return "lidar";
        if (s.contains("nav") || s.contains("odom") || s.contains("costmap") || s.contains("cmd_vel")) return "nav";
        if (s.contains("usb") || s.contains("serial") || s.contains("big_yaw") || s.contains("tty")) return "usb";
        if (s.contains("autoaim") || s.contains("aim") || s.contains("vision") || s.contains("target")) return "autoaim";
        return "system";
    }

    private String normalizeType(String logType, String source) {
        if (logType == null || logType.isBlank()) {
            return inferTypeFromService(source, null);
        }
        String clean = logType.trim().toLowerCase(Locale.ROOT);
        if (clean.contains("lidar")) return "lidar";
        if (clean.contains("nav") || clean.contains("odom")) return "nav";
        if (clean.contains("usb") || clean.contains("serial")) return "usb";
        if (clean.contains("aim") || clean.contains("vision")) return "autoaim";
        if (clean.contains("sys") || clean.contains("probe") || clean.contains("mysql") || clean.contains("redis")) return "system";
        return truncate(clean, 32);
    }

    private String normalizeLevel(String level) {
        if (level == null || level.isBlank()) return "INFO";
        String up = level.trim().toUpperCase(Locale.ROOT);
        return switch (up) {
            case "CRITICAL", "FATAL", "ERR", "ERROR" -> "ERROR";
            case "HIGH", "WARNING", "WARN" -> "WARN";
            case "DEBUG", "TRACE" -> "DEBUG";
            default -> "INFO";
        };
    }

    private Map<String, Object> toMap(MonitorLog row) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", row.getId());
        m.put("logType", row.getLogType());
        m.put("level", row.getLevel());
        m.put("source", row.getSource());
        m.put("message", row.getMessage());
        m.put("detail", row.getDetail());
        m.put("createdAt", row.getCreatedAt() == null ? "" : row.getCreatedAt().format(TS_FMT));
        return m;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max);
    }
}
