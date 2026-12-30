package com.sekai.monitor.repository;

import com.sekai.monitor.entity.IssueEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IssueEventRepository extends JpaRepository<IssueEvent, Long> {
    List<IssueEvent> findByIssueIdOrderByCreatedAtDesc(Long issueId);
    void deleteByIssueId(Long issueId);
}
