package com.sekai.monitor.entity;

import com.sekai.monitor.model.enums.ProbeType;
import com.sekai.monitor.model.enums.TargetStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_target", indexes = {
        @Index(name = "idx_mon_target_status", columnList = "status"),
        @Index(name = "idx_mon_target_enabled", columnList = "enabled")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonitorTarget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "service_code", nullable = false, unique = true, length = 64)
    private String serviceCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "probe_type", nullable = false, length = 32)
    private ProbeType probeType;

    @Column(nullable = false, length = 512)
    private String endpoint;

    @Builder.Default
    @Column(name = "http_method", nullable = false, length = 16)
    private String httpMethod = "GET";

    @Builder.Default
    @Column(name = "expected_status", nullable = false)
    private Integer expectedStatus = 200;

    @Builder.Default
    @Column(name = "timeout_ms", nullable = false)
    private Integer timeoutMs = 3000;

    @Builder.Default
    @Column(name = "interval_seconds", nullable = false)
    private Integer intervalSeconds = 10;

    @Builder.Default
    @Column(name = "latency_threshold_ms", nullable = false)
    private Integer latencyThresholdMs = 800;

    @Builder.Default
    @Column(name = "fail_threshold", nullable = false)
    private Integer failThreshold = 2;

    @Builder.Default
    @Column(name = "consecutive_failures", nullable = false)
    private Integer consecutiveFailures = 0;

    @Builder.Default
    @Column(nullable = false)
    private Boolean enabled = true;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private TargetStatus status = TargetStatus.UNKNOWN;

    @Column(name = "last_latency_ms")
    private Long lastLatencyMs;

    @Column(name = "last_status_code")
    private Integer lastStatusCode;

    @Column(name = "last_message", length = 500)
    private String lastMessage;

    @Column(name = "last_checked_at")
    private LocalDateTime lastCheckedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (status == null) status = TargetStatus.UNKNOWN;
        if (enabled == null) enabled = true;
        if (consecutiveFailures == null) consecutiveFailures = 0;
        if (httpMethod == null || httpMethod.isBlank()) httpMethod = "GET";
        if (expectedStatus == null) expectedStatus = 200;
        if (timeoutMs == null) timeoutMs = 3000;
        if (intervalSeconds == null) intervalSeconds = 10;
        if (latencyThresholdMs == null) latencyThresholdMs = 800;
        if (failThreshold == null) failThreshold = 2;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
