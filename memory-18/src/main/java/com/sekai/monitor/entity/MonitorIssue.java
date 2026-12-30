package com.sekai.monitor.entity;

import com.sekai.monitor.model.enums.IssueCategory;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueSource;
import com.sekai.monitor.model.enums.IssueStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_issue", indexes = {
        @Index(name = "idx_mon_issue_status_sev", columnList = "status,severity"),
        @Index(name = "idx_mon_issue_fp", columnList = "fingerprint"),
        @Index(name = "idx_mon_issue_last_seen", columnList = "last_seen_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonitorIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "issue_key", nullable = false, unique = true, length = 32)
    private String issueKey;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private IssueSource source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private IssueCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private IssueSeverity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private IssueStatus status;

    @Column(name = "target_id")
    private Long targetId;

    @Column(name = "service_name", nullable = false, length = 120)
    private String serviceName;

    @Column(length = 160)
    private String fingerprint;

    @Builder.Default
    @Column(name = "occurrence_count", nullable = false)
    private Integer occurrenceCount = 1;

    @Column(length = 64)
    private String assignee;

    @Column(name = "resolution_note", columnDefinition = "TEXT")
    private String resolutionNote;

    @Column(name = "first_seen_at", nullable = false)
    private LocalDateTime firstSeenAt;

    @Column(name = "last_seen_at", nullable = false)
    private LocalDateTime lastSeenAt;

    @Column(name = "acknowledged_at")
    private LocalDateTime acknowledgedAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (firstSeenAt == null) firstSeenAt = now;
        if (lastSeenAt == null) lastSeenAt = now;
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (status == null) status = IssueStatus.OPEN;
        if (severity == null) severity = IssueSeverity.MEDIUM;
        if (source == null) source = IssueSource.MANUAL;
        if (category == null) category = IssueCategory.EXCEPTION;
        if (occurrenceCount == null || occurrenceCount < 1) occurrenceCount = 1;
        if (serviceName == null || serviceName.isBlank()) serviceName = "default-service";
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
