-- Sekai Memory Book baseline schema.
-- Uses IF NOT EXISTS so an existing database can be adopted with
-- spring.flyway.baseline-on-migrate=true without destructive changes.

CREATE TABLE IF NOT EXISTS sekai_memory_book_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(100) NOT NULL,
    nickname VARCHAR(50) DEFAULT NULL,
    avatar VARCHAR(1000) DEFAULT NULL,
    phone_number VARCHAR(20) DEFAULT NULL,
    membership_plan VARCHAR(20) NOT NULL DEFAULT 'FREE',
    pro_expire_time DATETIME DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_memory_user_username UNIQUE (username),
    CONSTRAINT uk_memory_user_phone_number UNIQUE (phone_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_anime (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(100) NOT NULL,
    type VARCHAR(50) DEFAULT NULL,
    status VARCHAR(20) DEFAULT NULL,
    score DECIMAL(3,1) DEFAULT NULL,
    cover_url VARCHAR(1000) DEFAULT NULL,
    watch_date DATE DEFAULT NULL,
    release_date DATE DEFAULT NULL,
    total_episodes INT DEFAULT NULL,
    current_episode INT DEFAULT NULL,
    last_watch_date DATE DEFAULT NULL,
    memory_text TEXT DEFAULT NULL,
    tags VARCHAR(255) DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_anime_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_character_favorite (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    anime_id BIGINT DEFAULT NULL,
    character_name VARCHAR(100) NOT NULL,
    image_url VARCHAR(1000) DEFAULT NULL,
    reason VARCHAR(255) DEFAULT NULL,
    favorite_level TINYINT DEFAULT 5,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_character_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_quote (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    anime_id BIGINT DEFAULT NULL,
    character_name VARCHAR(100) DEFAULT NULL,
    content VARCHAR(500) NOT NULL,
    feeling TEXT DEFAULT NULL,
    tag VARCHAR(50) DEFAULT NULL,
    video_url VARCHAR(1000) DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_quote_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_order (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    order_no VARCHAR(64) NOT NULL,
    user_id BIGINT NOT NULL,
    plan_code VARCHAR(50) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    pay_channel VARCHAR(30) NOT NULL DEFAULT 'DEMO',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    paid_time DATETIME DEFAULT NULL,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_memory_order_no UNIQUE (order_no),
    INDEX idx_order_user_id (user_id),
    INDEX idx_order_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_anime_order (
    user_id BIGINT NOT NULL,
    anime_id BIGINT NOT NULL,
    position_index INT NOT NULL,
    PRIMARY KEY (user_id, anime_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_memory_book_login_daily (
    user_id BIGINT NOT NULL,
    login_day DATE NOT NULL,
    login_count INT NOT NULL DEFAULT 0,
    last_login_ms BIGINT DEFAULT NULL,
    last_seen_ms BIGINT NOT NULL,
    PRIMARY KEY (user_id, login_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
