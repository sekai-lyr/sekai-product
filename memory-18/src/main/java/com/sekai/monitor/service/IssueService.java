package com.sekai.monitor.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.sekai.monitor.entity.IssueEvent;
import com.sekai.monitor.entity.MonitorIssue;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.model.enums.IssueCategory;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueSource;
import com.sekai.monitor.model.enums.IssueStatus;
import com.sekai.monitor.repository.IssueEventRepository;
import com.sekai.monitor.repository.MonitorIssueRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class IssueService {

    public static final List<IssueStatus> ACTIVE_STATUSES = List.of(IssueStatus.OPEN, IssueStatus.INVESTIGATING);
    private static final DateTimeFormatter KEY_DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final MonitorIssueRepository issueRepository;
    private final IssueEventRepository eventRepository;
    private final RedisCacheService redisCacheService;
    private final SseHubService sseHubService;
    private final LogService logService;

    @Value("${monitor.cache.issues-ttl-seconds:30}")
    private long issuesTtlSeconds;

    @Value("${monitor.cache.issue-detail-ttl-seconds:60}")
    private long issueDetailTtlSeconds;

    public record CachedData<T>(T data, boolean fromCache) {}

    public CachedData<List<MonitorIssue>> listIssues(
            IssueStatus status, IssueSeverity severity, IssueCategory category, String keyword, boolean activeOnly) {

        boolean useActiveCache = activeOnly && status == null && severity == null && category == null
                && (keyword == null || keyword.isBlank());

        if (useActiveCache) {
            Optional<List<MonitorIssue>> cached = redisCacheService.get(
                    "issues:active", new TypeReference<List<MonitorIssue>>() {});
            if (cached.isPresent()) {
                return new CachedData<>(cached.get(), true);
            }
            List<MonitorIssue> active = issueRepository.findByStatusInOrderByLastSeenAtDesc(ACTIVE_STATUSES);
            redisCacheService.set("issues:active", active, issuesTtlSeconds);
            return new CachedData<>(active, false);
        }

        List<MonitorIssue> issues;
        if (activeOnly && status == null) {
            issues = issueRepository.searchIssues(null, severity, category, keyword)
                    .stream()
                    .filter(i -> ACTIVE_STATUSES.contains(i.getStatus()))
                    .toList();
        } else {
            issues = issueRepository.searchIssues(status, severity, category, keyword);
        }
        return new CachedData<>(issues, false);
    }

    public CachedData<Map<String, Object>> getIssueDetail(Long id) {
        String cacheKey = "issue:" + id;
        Optional<Map<String, Object>> cached = redisCacheService.get(
                cacheKey, new TypeReference<Map<String, Object>>() {});
        if (cached.isPresent()) {
            return new CachedData<>(cached.get(), true);
        }

        MonitorIssue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到问题记录 #" + id));
        List<IssueEvent> events = eventRepository.findByIssueIdOrderByCreatedAtDesc(id);

        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("issue", issue);
        detail.put("events", events);
        redisCacheService.set(cacheKey, detail, issueDetailTtlSeconds);
        return new CachedData<>(detail, false);
    }

    @Transactional
    public MonitorIssue createManualIssue(MonitorDtos.CreateIssueRequest req) {
        return createOrDeduplicateIssue(
                req.getTitle(),
                req.getDescription(),
                req.getSource() != null ? req.getSource() : IssueSource.MANUAL,
                req.getCategory() != null ? req.getCategory() : IssueCategory.EXCEPTION,
                req.getSeverity() != null ? req.getSeverity() : IssueSeverity.HIGH,
                req.getTargetId(),
                req.getServiceName(),
                req.getFingerprint(),
                req.getAssignee(),
                req.getActor()
        );
    }

    @Transactional
    public MonitorIssue ingestWebhookEvent(MonitorDtos.WebhookIngestRequest req) {
        String fp = (req.getFingerprint() != null && !req.getFingerprint().isBlank())
                ? req.getFingerprint().trim()
                : ("webhook:" + sanitize(req.getServiceName()) + ":" + sanitize(req.getTitle()));
        return createOrDeduplicateIssue(
                req.getTitle(),
                req.getDescription(),
                IssueSource.WEBHOOK,
                req.getCategory() != null ? req.getCategory() : IssueCategory.EXCEPTION,
                req.getSeverity() != null ? req.getSeverity() : IssueSeverity.HIGH,
                null,
                req.getServiceName(),
                fp,
                req.getAssignee(),
                "webhook-ingest"
        );
    }

    @Transactional
    public MonitorIssue createOrDeduplicateIssue(
            String title,
            String description,
            IssueSource source,
            IssueCategory category,
            IssueSeverity severity,
            Long targetId,
            String serviceName,
            String fingerprint,
            String assignee,
            String actor
    ) {
        LocalDateTime now = LocalDateTime.now();
        String safeService = (serviceName == null || serviceName.isBlank()) ? "default-service" : serviceName.trim();
        String safeActor = (actor == null || actor.isBlank()) ? "system" : actor.trim();

        if (fingerprint != null && !fingerprint.isBlank()) {
            Optional<MonitorIssue> existingOpt = issueRepository
                    .findFirstByFingerprintAndStatusInOrderByIdDesc(fingerprint.trim(), ACTIVE_STATUSES);
            if (existingOpt.isPresent()) {
                MonitorIssue existing = existingOpt.get();
                existing.setOccurrenceCount(existing.getOccurrenceCount() + 1);
                existing.setLastSeenAt(now);
                if (severityRank(severity) > severityRank(existing.getSeverity())) {
                    existing.setSeverity(severity);
                }
                if (description != null && !description.isBlank()) {
                    existing.setDescription(description);
                }
                MonitorIssue saved = issueRepository.save(existing);
                addEvent(saved.getId(), "REOCCURRED", safeActor,
                        "问题再次触发（累计 " + saved.getOccurrenceCount() + " 次）：" + (description == null ? title : description));
                redisCacheService.evictDashboardAndIssueCaches(saved.getId());
                sseHubService.publish(
                        "issue_updated",
                        "[" + saved.getIssueKey() + "] 复发 #" + saved.getOccurrenceCount() + " · " + saved.getTitle(),
                        saved.getSeverity().name(),
                        saved,
                        true
                );
                logService.append(
                        LogService.inferTypeFromService(saved.getServiceName(), saved.getFingerprint()),
                        saved.getSeverity().name(),
                        saved.getServiceName(),
                        "[复发 x" + saved.getOccurrenceCount() + "] " + saved.getTitle(),
                        description
                );
                return saved;
            }
        }

        MonitorIssue issue = MonitorIssue.builder()
                .issueKey(generateIssueKey())
                .title(title.trim())
                .description(description)
                .source(source != null ? source : IssueSource.MANUAL)
                .category(category != null ? category : IssueCategory.EXCEPTION)
                .severity(severity != null ? severity : IssueSeverity.HIGH)
                .status(IssueStatus.OPEN)
                .targetId(targetId)
                .serviceName(safeService)
                .fingerprint(fingerprint != null && !fingerprint.isBlank() ? fingerprint.trim() : null)
                .occurrenceCount(1)
                .assignee(assignee)
                .firstSeenAt(now)
                .lastSeenAt(now)
                .build();

        MonitorIssue saved = issueRepository.save(issue);
        addEvent(saved.getId(), "CREATED", safeActor,
                "新建告警 [" + saved.getSeverity() + "] 来源=" + saved.getSource() + " 服务=" + saved.getServiceName());
        redisCacheService.evictDashboardAndIssueCaches(saved.getId());
        sseHubService.publish(
                "issue_created",
                "[" + saved.getIssueKey() + "] " + saved.getTitle(),
                saved.getSeverity().name(),
                saved,
                true
        );
        logService.append(
                LogService.inferTypeFromService(saved.getServiceName(), saved.getFingerprint()),
                saved.getSeverity().name(),
                saved.getServiceName(),
                "[" + saved.getIssueKey() + "] " + saved.getTitle(),
                description
        );
        return saved;
    }

    @Transactional
    public MonitorIssue updateIssue(Long id, MonitorDtos.UpdateIssueRequest req) {
        MonitorIssue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到问题记录 #" + id));

        String actor = (req.getActor() == null || req.getActor().isBlank()) ? "operator" : req.getActor().trim();
        List<String> changes = new ArrayList<>();

        if (req.getTitle() != null && !req.getTitle().isBlank() && !req.getTitle().equals(issue.getTitle())) {
            issue.setTitle(req.getTitle().trim());
            changes.add("更新标题");
        }
        if (req.getDescription() != null) {
            issue.setDescription(req.getDescription());
        }
        if (req.getSeverity() != null && req.getSeverity() != issue.getSeverity()) {
            changes.add("级别 " + issue.getSeverity() + " -> " + req.getSeverity());
            issue.setSeverity(req.getSeverity());
        }
        if (req.getCategory() != null && req.getCategory() != issue.getCategory()) {
            changes.add("分类 " + issue.getCategory() + " -> " + req.getCategory());
            issue.setCategory(req.getCategory());
        }
        if (req.getAssignee() != null && !Objects.equals(req.getAssignee(), issue.getAssignee())) {
            String prev = issue.getAssignee() == null ? "未分配" : issue.getAssignee();
            issue.setAssignee(req.getAssignee().isBlank() ? null : req.getAssignee().trim());
            changes.add("指派 " + prev + " -> " + (issue.getAssignee() == null ? "未分配" : issue.getAssignee()));
        }
        if (req.getResolutionNote() != null) {
            issue.setResolutionNote(req.getResolutionNote());
        }

        boolean statusChanged = false;
        if (req.getStatus() != null && req.getStatus() != issue.getStatus()) {
            IssueStatus oldStatus = issue.getStatus();
            issue.setStatus(req.getStatus());
            statusChanged = true;
            LocalDateTime now = LocalDateTime.now();
            if (req.getStatus() == IssueStatus.INVESTIGATING && issue.getAcknowledgedAt() == null) {
                issue.setAcknowledgedAt(now);
            }
            if ((req.getStatus() == IssueStatus.RESOLVED || req.getStatus() == IssueStatus.CLOSED)
                    && issue.getResolvedAt() == null) {
                issue.setResolvedAt(now);
            }
            if (req.getStatus() == IssueStatus.OPEN) {
                issue.setResolvedAt(null);
            }
            changes.add("状态 " + oldStatus + " -> " + req.getStatus());
        }

        MonitorIssue saved = issueRepository.save(issue);
        if (!changes.isEmpty() || (req.getResolutionNote() != null && !req.getResolutionNote().isBlank())) {
            String detail = String.join("；", changes);
            if (req.getResolutionNote() != null && !req.getResolutionNote().isBlank()) {
                detail = detail.isEmpty()
                        ? "处理结论：" + req.getResolutionNote()
                        : detail + " | 结论：" + req.getResolutionNote();
            }
            addEvent(saved.getId(), statusChanged ? "STATUS_CHANGED" : "ASSIGNED", actor, detail);
        }

        redisCacheService.evictDashboardAndIssueCaches(saved.getId());
        sseHubService.publish(
                "issue_updated",
                "[" + saved.getIssueKey() + "] " + (changes.isEmpty() ? "已更新" : String.join("，", changes)),
                saved.getStatus() == IssueStatus.RESOLVED || saved.getStatus() == IssueStatus.CLOSED ? "INFO" : saved.getSeverity().name(),
                saved,
                true
        );
        return saved;
    }

    @Transactional
    public IssueEvent addComment(Long id, MonitorDtos.AddCommentRequest req) {
        MonitorIssue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到问题记录 #" + id));
        String actor = (req.getActor() == null || req.getActor().isBlank()) ? "operator" : req.getActor().trim();
        IssueEvent event = addEvent(issue.getId(), "COMMENT", actor, req.getDetail().trim());
        redisCacheService.delete("issue:" + id);
        sseHubService.publish(
                "issue_comment",
                "[" + issue.getIssueKey() + "] " + actor + " 添加排查备注",
                "INFO",
                Map.of("issueId", id, "issueKey", issue.getIssueKey(), "event", event),
                true
        );
        return event;
    }

    @Transactional
    public void deleteIssue(Long id) {
        MonitorIssue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("未找到问题记录 #" + id));
        eventRepository.deleteByIssueId(id);
        issueRepository.delete(issue);
        redisCacheService.evictDashboardAndIssueCaches(id);
        sseHubService.publish(
                "issue_deleted",
                "[" + issue.getIssueKey() + "] 已删除",
                "INFO",
                Map.of("id", id, "issueKey", issue.getIssueKey()),
                true
        );
    }

    @Transactional
    public Map<String, Object> resolveByFingerprint(String fingerprint, String resolutionNote, String actor) {
        String fp = fingerprint.trim();
        String safeActor = (actor == null || actor.isBlank()) ? "webhook-resolve" : actor.trim();
        String safeNote = (resolutionNote == null || resolutionNote.isBlank())
                ? "外部恢复信号已确认，自动消警（fingerprint=" + fp + "）"
                : resolutionNote.trim();

        List<MonitorIssue> activeMatches = issueRepository
                .findByFingerprintAndStatusInOrderByIdDesc(fp, ACTIVE_STATUSES);

        LocalDateTime now = LocalDateTime.now();
        List<String> resolvedKeys = new ArrayList<>();
        List<Long> resolvedIds = new ArrayList<>();

        for (MonitorIssue issue : activeMatches) {
            issue.setStatus(IssueStatus.RESOLVED);
            issue.setResolvedAt(now);
            issue.setResolutionNote(safeNote);
            MonitorIssue saved = issueRepository.save(issue);
            addEvent(saved.getId(), "AUTO_RESOLVED", safeActor, safeNote);
            redisCacheService.evictDashboardAndIssueCaches(saved.getId());
            sseHubService.publish(
                    "issue_updated",
                    "[" + saved.getIssueKey() + "] 已自动消警 · " + safeNote,
                    "INFO",
                    saved,
                    true
            );
            logService.append(
                    LogService.inferTypeFromService(saved.getServiceName(), saved.getFingerprint()),
                    "INFO",
                    saved.getServiceName(),
                    "[已恢复] " + saved.getTitle() + " -> " + safeNote,
                    "fingerprint=" + fp
            );
            resolvedKeys.add(saved.getIssueKey());
            resolvedIds.add(saved.getId());
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("fingerprint", fp);
        result.put("resolvedCount", resolvedKeys.size());
        result.put("resolvedIssueKeys", resolvedKeys);
        result.put("resolvedIds", resolvedIds);
        return result;
    }

    @Transactional
    public int autoResolveByTarget(Long targetId, String reason) {
        List<MonitorIssue> openIssues = issueRepository.findByTargetIdAndStatusIn(targetId, ACTIVE_STATUSES);
        int resolvedCount = 0;
        LocalDateTime now = LocalDateTime.now();
        for (MonitorIssue issue : openIssues) {
            if (issue.getSource() != IssueSource.AUTO_PROBE) {
                continue;
            }
            issue.setStatus(IssueStatus.RESOLVED);
            issue.setResolvedAt(now);
            issue.setResolutionNote(reason);
            MonitorIssue saved = issueRepository.save(issue);
            addEvent(saved.getId(), "AUTO_RESOLVED", "probe-engine", reason);
            redisCacheService.evictDashboardAndIssueCaches(saved.getId());
            sseHubService.publish(
                    "issue_updated",
                    "[" + saved.getIssueKey() + "] 自动恢复 · " + saved.getTitle(),
                    "INFO",
                    saved,
                    true
            );
            resolvedCount++;
        }
        return resolvedCount;
    }

    private IssueEvent addEvent(Long issueId, String eventType, String actor, String detail) {
        IssueEvent event = IssueEvent.builder()
                .issueId(issueId)
                .eventType(eventType)
                .actor(actor)
                .detail(detail)
                .build();
        return eventRepository.save(event);
    }

    private String generateIssueKey() {
        String datePart = LocalDateTime.now().format(KEY_DATE_FMT);
        for (int attempt = 0; attempt < 8; attempt++) {
            int rand = ThreadLocalRandom.current().nextInt(1000, 9999);
            String candidate = "ISS-" + datePart + "-" + rand;
            if (issueRepository.findByIssueKey(candidate).isEmpty()) {
                return candidate;
            }
        }
        return "ISS-" + datePart + "-" + (System.currentTimeMillis() % 100000);
    }

    private int severityRank(IssueSeverity s) {
        if (s == null) return 0;
        return switch (s) {
            case LOW -> 1;
            case MEDIUM -> 2;
            case HIGH -> 3;
            case CRITICAL -> 4;
        };
    }

    private String sanitize(String input) {
        if (input == null) return "unknown";
        String clean = input.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\u4e00-\\u9fa5_-]+", "-");
        return clean.length() > 48 ? clean.substring(0, 48) : clean;
    }
}
