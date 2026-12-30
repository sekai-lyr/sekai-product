package com.sekai.monitor.repository;

import com.sekai.monitor.entity.ProbeLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ProbeLogRepository extends JpaRepository<ProbeLog, Long> {
    List<ProbeLog> findByTargetIdOrderByCheckedAtDesc(Long targetId, Pageable pageable);
    List<ProbeLog> findAllByOrderByCheckedAtDesc(Pageable pageable);
    long deleteByCheckedAtBefore(LocalDateTime cutoff);
}
