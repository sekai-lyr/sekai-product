package com.sekai.monitor.entity;

import com.sekai.monitor.model.enums.IssueSeverity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_alert_rule")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "metric_type", nullable = false, length = 32)
    private String metricType;

    @Builder.Default
    @Column(nullable = false, length = 16)
    private String comparator = "GTE";

    @Column(name = "threshold_value", nullable = false)
    private Double thresholdValue;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private IssueSeverity severity = IssueSeverity.HIGH;

    @Builder.Default
    @Column(name = "cooldown_seconds", nullable = false)
    private Integer cooldownSeconds = 60;

    @Column(length = 300)
    private String description;

    @Builder.Default
    @Column(nullable = false)
    private Boolean enabled = true;

    @Column(name = "last_triggered_at")
    private LocalDateTime lastTriggeredAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
        if (comparator == null || comparator.isBlank()) comparator = "GTE";
        if (severity == null) severity = IssueSeverity.HIGH;
        if (cooldownSeconds == null) cooldownSeconds = 60;
        if (enabled == null) enabled = true;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
