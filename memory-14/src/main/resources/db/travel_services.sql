CREATE TABLE IF NOT EXISTS travel_plan_item (
 id VARCHAR(36) PRIMARY KEY,
 owner_name VARCHAR(100) NOT NULL,
 category VARCHAR(16) NOT NULL,
 title VARCHAR(200) NOT NULL,
 details MEDIUMTEXT NOT NULL,
 event_at DATETIME NULL,
 remind_at DATETIME NULL,
 status VARCHAR(16) NOT NULL,
 created_at DATETIME NOT NULL,
 INDEX idx_travel_owner_time(owner_name, created_at),
 INDEX idx_travel_reminder(owner_name, status, remind_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
