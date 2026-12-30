-- Incremental upgrade for databases that were created before Flyway was introduced.
-- Each statement is guarded by information_schema so it is safe to run repeatedly.
-- Flyway baselines an existing non-empty schema at version 0, then executes V1 and V2.

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_track ADD COLUMN local_audio_url VARCHAR(800)',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_track' AND column_name = 'local_audio_url');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_track ADD COLUMN local_video_url VARCHAR(800)',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_track' AND column_name = 'local_video_url');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_feedback ADD COLUMN parent_id BIGINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback' AND column_name = 'parent_id');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_feedback ADD COLUMN reply_to_id BIGINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback' AND column_name = 'reply_to_id');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_listen_session ADD COLUMN reported_ms BIGINT NOT NULL DEFAULT 0',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_listen_session' AND column_name = 'reported_ms');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_listen_daily ADD COLUMN stage VARCHAR(24) NOT NULL DEFAULT ''disc''',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_listen_daily' AND column_name = 'stage');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'CREATE INDEX idx_library_recent ON sekai_song_track(user_id, create_time, id)',
        'SELECT 1')
    FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_track' AND index_name = 'idx_library_recent');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'CREATE INDEX idx_library_listening ON sekai_song_listen_session(user_id, song_id, start_day)',
        'SELECT 1')
    FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_listen_session' AND index_name = 'idx_library_listening');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'CREATE INDEX idx_feedback_parent_status ON sekai_song_feedback(parent_id, status, id)',
        'SELECT 1')
    FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback' AND index_name = 'idx_feedback_parent_status');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_feedback ADD COLUMN usability TINYINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback' AND column_name = 'usability');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) > 0,
        'ALTER TABLE sekai_song_feedback MODIFY COLUMN usability TINYINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback'
      AND column_name = 'usability' AND is_nullable = 'NO');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) = 0,
        'ALTER TABLE sekai_song_feedback ADD COLUMN innovation TINYINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback' AND column_name = 'innovation');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;

SET @ddl = (SELECT IF(COUNT(*) > 0,
        'ALTER TABLE sekai_song_feedback MODIFY COLUMN innovation TINYINT NULL',
        'SELECT 1')
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'sekai_song_feedback'
      AND column_name = 'innovation' AND is_nullable = 'NO');
PREPARE sekai_stmt FROM @ddl;
EXECUTE sekai_stmt;
DEALLOCATE PREPARE sekai_stmt;
