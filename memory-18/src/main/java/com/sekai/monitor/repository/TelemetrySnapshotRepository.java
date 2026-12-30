package com.sekai.monitor.repository;

import com.sekai.monitor.entity.TelemetrySnapshot;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TelemetrySnapshotRepository extends JpaRepository<TelemetrySnapshot, Long> {
    List<TelemetrySnapshot> findByRobotIdOrderByReceivedAtDesc(String robotId, Pageable pageable);
    Optional<TelemetrySnapshot> findFirstByRobotIdOrderByReceivedAtDesc(String robotId);
    long deleteByReceivedAtBefore(LocalDateTime cutoff);
}
