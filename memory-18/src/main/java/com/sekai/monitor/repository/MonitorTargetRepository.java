package com.sekai.monitor.repository;

import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.model.enums.TargetStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MonitorTargetRepository extends JpaRepository<MonitorTarget, Long> {
    Optional<MonitorTarget> findByServiceCode(String serviceCode);
    List<MonitorTarget> findByEnabledTrueOrderByIdAsc();
    List<MonitorTarget> findAllByOrderByIdAsc();
    long countByStatus(TargetStatus status);
    long countByEnabledTrue();
}
