package com.sekai.monitor.entity;

import com.sekai.monitor.model.enums.ProbeType;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "sekai_mon_probe_log", indexes = {
        @Index(name = "idx_mon_probe_target_time", columnList = "target_id,checked_at"),
        @Index(name = "idx_mon_probe_checked_at", columnList = "checked_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProbeLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Column(name = "target_name", nullable = false, length = 120)
    private String targetName;

    @Enumerated(EnumType.STRING)
    @Column(name = "probe_type", nullable = false, length = 32)
    private ProbeType probeType;

    @Column(nullable = false)
    private Boolean success;

    @Column(name = "status_code")
    private Integer statusCode;

    @Column(name = "latency_ms", nullable = false)
    private Long latencyMs;

    @Column(length = 500)
    private String message;

    @Column(name = "checked_at", nullable = false, updatable = false)
    private LocalDateTime checkedAt;

    @PrePersist
    public void prePersist() {
        if (checkedAt == null) checkedAt = LocalDateTime.now();
        if (latencyMs == null) latencyMs = 0L;
    }
}
