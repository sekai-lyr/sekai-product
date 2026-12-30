package com.sekai.monitor.repository;

import com.sekai.monitor.entity.MonitorLog;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MonitorLogRepository extends JpaRepository<MonitorLog, Long> {

    List<MonitorLog> findAllByOrderByIdDesc(Pageable pageable);

    List<MonitorLog> findByLogTypeOrderByIdDesc(String logType, Pageable pageable);

    long countByLogType(String logType);

    long countByLevel(String level);

    long deleteByCreatedAtBefore(LocalDateTime cutoff);

    @Query("""
            SELECT l FROM MonitorLog l
            WHERE (:logType IS NULL OR :logType = '' OR l.logType = :logType)
              AND (:level IS NULL OR :level = '' OR l.level = :level)
              AND (:keyword IS NULL OR :keyword = ''
                   OR LOWER(l.message) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(l.source) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(l.detail, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY l.id DESC
            """)
    List<MonitorLog> searchLogs(
            @Param("logType") String logType,
            @Param("level") String level,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
