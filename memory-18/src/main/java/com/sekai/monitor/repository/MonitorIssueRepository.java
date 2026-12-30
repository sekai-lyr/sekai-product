package com.sekai.monitor.repository;

import com.sekai.monitor.entity.MonitorIssue;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface MonitorIssueRepository extends JpaRepository<MonitorIssue, Long> {

    Optional<MonitorIssue> findByIssueKey(String issueKey);

    Optional<MonitorIssue> findFirstByFingerprintAndStatusInOrderByIdDesc(
            String fingerprint, Collection<IssueStatus> statuses);

    List<MonitorIssue> findByFingerprintAndStatusInOrderByIdDesc(
            String fingerprint, Collection<IssueStatus> statuses);

    List<MonitorIssue> findByTargetIdAndStatusIn(Long targetId, Collection<IssueStatus> statuses);

    List<MonitorIssue> findByStatusInOrderByLastSeenAtDesc(Collection<IssueStatus> statuses);

    List<MonitorIssue> findAllByOrderByLastSeenAtDesc();

    long countByStatusIn(Collection<IssueStatus> statuses);

    long countBySeverityAndStatusIn(IssueSeverity severity, Collection<IssueStatus> statuses);

    long countByStatusAndResolvedAtAfter(IssueStatus status, LocalDateTime after);

    @Query("""
            SELECT i FROM MonitorIssue i
            WHERE (:status IS NULL OR i.status = :status)
              AND (:severity IS NULL OR i.severity = :severity)
              AND (:category IS NULL OR i.category = :category)
              AND (:keyword IS NULL OR :keyword = ''
                   OR LOWER(i.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(i.issueKey) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(i.serviceName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(i.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY i.lastSeenAt DESC
            """)
    List<MonitorIssue> searchIssues(
            @Param("status") IssueStatus status,
            @Param("severity") IssueSeverity severity,
            @Param("category") com.sekai.monitor.model.enums.IssueCategory category,
            @Param("keyword") String keyword
    );
}
