-- Sekai Song Player baseline schema.
-- Safe to run against an existing database: every table uses IF NOT EXISTS.
-- Existing deployments are baselined at version 0 by Flyway, then V1/V2 run.

CREATE TABLE IF NOT EXISTS sekai_song_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_name VARCHAR(64) NOT NULL UNIQUE,
    password VARCHAR(128) NOT NULL,
    nick_name VARCHAR(64) NOT NULL,
    avatar_url VARCHAR(500),
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_track (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    title VARCHAR(160) NOT NULL,
    artist VARCHAR(160),
    anime_title VARCHAR(160),
    album_name VARCHAR(160),
    cover_url VARCHAR(800),
    audio_url VARCHAR(800),
    local_audio_url VARCHAR(800),
    local_video_url VARCHAR(800),
    skin_url VARCHAR(800),
    tags VARCHAR(300),
    mood VARCHAR(80),
    lyric_text TEXT,
    duration_seconds INT,
    favorite TINYINT(1) NOT NULL DEFAULT 0,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sekai_song_track_user (user_id),
    CONSTRAINT fk_sekai_song_track_user FOREIGN KEY (user_id) REFERENCES sekai_song_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_playlist (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    cover_url VARCHAR(800),
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sekai_song_playlist_user (user_id),
    CONSTRAINT fk_sekai_song_playlist_user FOREIGN KEY (user_id) REFERENCES sekai_song_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_playlist_song (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    playlist_id BIGINT NOT NULL,
    song_id BIGINT NOT NULL,
    create_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_sekai_song_playlist_song (playlist_id, song_id),
    CONSTRAINT fk_sekai_song_playlist_song_playlist FOREIGN KEY (playlist_id) REFERENCES sekai_song_playlist(id) ON DELETE CASCADE,
    CONSTRAINT fk_sekai_song_playlist_song_track FOREIGN KEY (song_id) REFERENCES sekai_song_track(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_feedback (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    usability TINYINT NULL,
    innovation TINYINT NULL,
    content VARCHAR(1000) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    created_ms BIGINT NOT NULL,
    reviewed_ms BIGINT,
    parent_id BIGINT NULL,
    reply_to_id BIGINT NULL,
    INDEX idx_feedback_status (status, id),
    INDEX idx_feedback_user (user_id, created_ms),
    INDEX idx_feedback_parent_status (parent_id, status, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_feedback_like (
    feedback_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    PRIMARY KEY (feedback_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_login_daily (
    user_id BIGINT NOT NULL,
    day DATE NOT NULL,
    login_count INT NOT NULL DEFAULT 0,
    last_ms BIGINT NOT NULL,
    PRIMARY KEY (user_id, day),
    INDEX idx_login_day (day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_listen_session (
    id VARCHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    song_id BIGINT NOT NULL,
    start_day DATE NOT NULL,
    played_ms BIGINT NOT NULL DEFAULT 0,
    reported_ms BIGINT NOT NULL DEFAULT 0,
    last_ms BIGINT NOT NULL,
    INDEX idx_listen_user (user_id, start_day),
    INDEX idx_listen_day (start_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_listen_daily (
    user_id BIGINT NOT NULL,
    day DATE NOT NULL,
    stage VARCHAR(24) NOT NULL,
    played_ms BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day, stage),
    INDEX idx_listen_daily_day (day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_local_binding (
    song_id BIGINT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    file_name VARCHAR(255),
    file_size BIGINT,
    last_modified BIGINT,
    lyric_file_name VARCHAR(255),
    preferences_json JSON NOT NULL,
    update_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_song_local_binding_user (user_id),
    CONSTRAINT fk_song_local_binding_song FOREIGN KEY (song_id) REFERENCES sekai_song_track(id) ON DELETE CASCADE,
    CONSTRAINT fk_song_local_binding_user FOREIGN KEY (user_id) REFERENCES sekai_song_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_import_task (
    id VARCHAR(36) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    source VARCHAR(16) NOT NULL,
    playlist_id BIGINT NULL,
    state VARCHAR(16) NOT NULL DEFAULT 'queued',
    items_json JSON NOT NULL,
    created_ms BIGINT NOT NULL,
    updated_ms BIGINT NOT NULL,
    INDEX idx_import_owner (user_id, created_ms),
    INDEX idx_import_queue (state, created_ms)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sekai_song_device (
    id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    user_id BIGINT NOT NULL,
    name VARCHAR(80) NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_device_owner (user_id),
    CONSTRAINT fk_device_owner FOREIGN KEY (user_id) REFERENCES sekai_song_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sekai_song_device_pairing (
    code_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    user_id BIGINT NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX idx_device_pairing_owner (user_id, expires_at),
    CONSTRAINT fk_device_pairing_owner FOREIGN KEY (user_id) REFERENCES sekai_song_user(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
