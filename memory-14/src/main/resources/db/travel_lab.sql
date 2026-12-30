CREATE TABLE IF NOT EXISTS travel_case (
 id VARCHAR(36) PRIMARY KEY, owner_name VARCHAR(100) NOT NULL,
 kind VARCHAR(24) NOT NULL, title VARCHAR(200) NOT NULL, payload MEDIUMTEXT NOT NULL,
 revision INT NOT NULL, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL,
 INDEX idx_case_owner(owner_name,kind,updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS travel_group_member (
 case_id VARCHAR(36) NOT NULL, user_name VARCHAR(100) NOT NULL, accepted BOOLEAN NOT NULL,
 PRIMARY KEY(case_id,user_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS travel_evidence_file (
 id VARCHAR(36) PRIMARY KEY, owner_name VARCHAR(100) NOT NULL, created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
