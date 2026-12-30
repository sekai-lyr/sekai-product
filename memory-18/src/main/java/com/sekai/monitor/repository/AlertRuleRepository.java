package com.sekai.monitor.repository;

import com.sekai.monitor.entity.AlertRule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AlertRuleRepository extends JpaRepository<AlertRule, Long> {
    List<AlertRule> findByEnabledTrueOrderByIdAsc();
    List<AlertRule> findAllByOrderByIdAsc();
}
