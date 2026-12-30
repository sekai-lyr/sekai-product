package com.sekai.monitor.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_log", indexes = {
        @Index(name = "idx_mon_log_type_time", columnList = "log_type,created_at"),
        @Index(name = "idx_mon_log_level_time", columnList = "level,created_at"),
        @Index(name = "idx_mon_log_created_at", columnList = "created_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonitorLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "log_type", nullable = false, length = 32)
    private String logType;

    @Column(nullable = false, length = 16)
    private String level;

    @Column(nullable = false, length = 80)
    private String source;

    @Column(nullable = false, length = 1000)
    private String message;

    @Column(columnDefinition = "TEXT")
    private String detail;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (logType == null || logType.isBlank()) logType = "system";
        if (level == null || level.isBlank()) level = "INFO";
        if (source == null || source.isBlank()) source = "system";
    }
}
