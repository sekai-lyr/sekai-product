CREATE TABLE IF NOT EXISTS travel_preference (
 owner_name VARCHAR(100) NOT NULL,
 preference_key VARCHAR(40) NOT NULL,
 preference_value VARCHAR(500) NOT NULL,
 updated_at DATETIME NOT NULL,
 PRIMARY KEY(owner_name, preference_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
