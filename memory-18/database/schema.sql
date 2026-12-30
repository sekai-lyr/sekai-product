-- Sekai Watch Real-time Issue Monitoring Platform
-- Local MySQL Schema Reference (Hibernate ddl-auto=update also maintains these tables automatically)

USE `sekai_friend`;

CREATE TABLE IF NOT EXISTS `sekai_mon_target` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `service_code` VARCHAR(64) NOT NULL,
  `probe_type` VARCHAR(32) NOT NULL COMMENT 'HTTP, TCP, MYSQL, REDIS, INTERNAL_JVM',
  `endpoint` VARCHAR(512) NOT NULL,
  `http_method` VARCHAR(16) NOT NULL DEFAULT 'GET',
  `expected_status` INT NOT NULL DEFAULT 200,
  `timeout_ms` INT NOT NULL DEFAULT 3000,
  `interval_seconds` INT NOT NULL DEFAULT 10,
  `latency_threshold_ms` INT NOT NULL DEFAULT 800,
  `fail_threshold` INT NOT NULL DEFAULT 2,
  `consecutive_failures` INT NOT NULL DEFAULT 0,
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `status` VARCHAR(24) NOT NULL DEFAULT 'UNKNOWN' COMMENT 'UP, DEGRADED, DOWN, UNKNOWN',
  `last_latency_ms` BIGINT DEFAULT NULL,
  `last_status_code` INT DEFAULT NULL,
  `last_message` VARCHAR(500) DEFAULT NULL,
  `last_checked_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_target_service_code` (`service_code`),
  KEY `idx_target_status` (`status`),
  KEY `idx_target_enabled` (`enabled`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_issue` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `issue_key` VARCHAR(32) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT,
  `source` VARCHAR(32) NOT NULL COMMENT 'AUTO_PROBE, WEBHOOK, MANUAL, RULE_ENGINE',
  `category` VARCHAR(32) NOT NULL COMMENT 'AVAILABILITY, LATENCY, EXCEPTION, RESOURCE, BUSINESS, SECURITY',
  `severity` VARCHAR(16) NOT NULL COMMENT 'CRITICAL, HIGH, MEDIUM, LOW',
  `status` VARCHAR(24) NOT NULL COMMENT 'OPEN, INVESTIGATING, RESOLVED, CLOSED',
  `target_id` BIGINT DEFAULT NULL,
  `service_name` VARCHAR(120) NOT NULL,
  `fingerprint` VARCHAR(160) DEFAULT NULL,
  `occurrence_count` INT NOT NULL DEFAULT 1,
  `assignee` VARCHAR(64) DEFAULT NULL,
  `resolution_note` TEXT,
  `first_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `acknowledged_at` DATETIME DEFAULT NULL,
  `resolved_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_issue_key` (`issue_key`),
  KEY `idx_issue_status_severity` (`status`, `severity`),
  KEY `idx_issue_fingerprint` (`fingerprint`),
  KEY `idx_issue_last_seen` (`last_seen_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_issue_event` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `issue_id` BIGINT NOT NULL,
  `event_type` VARCHAR(32) NOT NULL COMMENT 'CREATED, STATUS_CHANGED, COMMENT, REOCCURRED, ASSIGNED, AUTO_RESOLVED',
  `actor` VARCHAR(64) NOT NULL,
  `detail` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_issue_event_issue_id` (`issue_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_probe_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `target_id` BIGINT NOT NULL,
  `target_name` VARCHAR(120) NOT NULL,
  `probe_type` VARCHAR(32) NOT NULL,
  `success` TINYINT(1) NOT NULL,
  `status_code` INT DEFAULT NULL,
  `latency_ms` BIGINT NOT NULL,
  `message` VARCHAR(500) DEFAULT NULL,
  `checked_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_probe_log_target_time` (`target_id`, `checked_at`),
  KEY `idx_probe_log_checked_at` (`checked_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_alert_rule` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `metric_type` VARCHAR(32) NOT NULL COMMENT 'LATENCY_MS, CONSECUTIVE_FAIL, JVM_HEAP_PCT, OPEN_CRITICAL_COUNT',
  `comparator` VARCHAR(16) NOT NULL DEFAULT 'GTE' COMMENT 'GT, GTE',
  `threshold_value` DOUBLE NOT NULL,
  `severity` VARCHAR(16) NOT NULL DEFAULT 'HIGH',
  `cooldown_seconds` INT NOT NULL DEFAULT 60,
  `description` VARCHAR(300) DEFAULT NULL,
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `last_triggered_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_telemetry` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `robot_id` VARCHAR(64) NOT NULL,
  `client_timestamp_ms` BIGINT DEFAULT NULL,
  `lidar_ping_ok` TINYINT(1) DEFAULT NULL,
  `lidar_cloud_hz` DOUBLE DEFAULT NULL,
  `lidar_scan_hz` DOUBLE DEFAULT NULL,
  `nearest_obstacle_m` DOUBLE DEFAULT NULL,
  `nav_state` VARCHAR(32) DEFAULT NULL,
  `odom_hz` DOUBLE DEFAULT NULL,
  `pose_x` DOUBLE DEFAULT NULL,
  `pose_y` DOUBLE DEFAULT NULL,
  `pose_yaw_deg` DOUBLE DEFAULT NULL,
  `cmd_vx` DOUBLE DEFAULT NULL,
  `cmd_vy` DOUBLE DEFAULT NULL,
  `cmd_wz` DOUBLE DEFAULT NULL,
  `usb_port_present` TINYINT(1) DEFAULT NULL,
  `big_yaw_hz` DOUBLE DEFAULT NULL,
  `autoaim_pose_hz` DOUBLE DEFAULT NULL,
  `target_hz` DOUBLE DEFAULT NULL,
  `target_max_gap_ms` DOUBLE DEFAULT NULL,
  `target_locked` TINYINT(1) DEFAULT NULL,
  `target_id` INT DEFAULT NULL,
  `target_distance_m` DOUBLE DEFAULT NULL,
  `cpu_percent` DOUBLE DEFAULT NULL,
  `mem_percent` DOUBLE DEFAULT NULL,
  `payload_json` TEXT,
  `received_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mon_tele_robot_time` (`robot_id`, `received_at`),
  KEY `idx_mon_tele_received_at` (`received_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sekai_mon_log` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `log_type` VARCHAR(32) NOT NULL COMMENT 'lidar, nav, usb, autoaim, system',
  `level` VARCHAR(16) NOT NULL COMMENT 'ERROR, WARN, INFO, DEBUG',
  `source` VARCHAR(80) NOT NULL,
  `message` VARCHAR(1000) NOT NULL,
  `detail` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mon_log_type_time` (`log_type`, `created_at`),
  KEY `idx_mon_log_level_time` (`level`, `created_at`),
  KEY `idx_mon_log_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
