-- Fixtures required by the existing integration tests.
-- Tests use QA account ids 3 and 31, and need at least one owned track per account.

INSERT IGNORE INTO sekai_song_user (id, user_name, password, nick_name)
VALUES (3, 'qa_admin', 'unused', 'QA Admin');

INSERT IGNORE INTO sekai_song_user (id, user_name, password, nick_name)
VALUES (31, 'qa_listener', 'unused', 'QA Listener');

INSERT INTO sekai_song_track (id, user_id, title, artist, anime_title, album_name,
                              cover_url, audio_url, local_audio_url, local_video_url,
                              skin_url, tags, mood, lyric_text, duration_seconds, favorite)
SELECT 3001, 3, 'QA Video Track', 'QA', 'QA', 'QA',
       '/images/login-music-room.png', '', NULL, '/uploads/video/qa-existing-video.mp4',
       '/images/login-music-room.png', 'QA', 'QA', '[00:01.00]qa', 30, 0
WHERE NOT EXISTS (SELECT 1 FROM sekai_song_track WHERE id = 3001);

INSERT INTO sekai_song_track (id, user_id, title, artist, anime_title, album_name,
                              cover_url, audio_url, local_audio_url, local_video_url,
                              skin_url, tags, mood, lyric_text, duration_seconds, favorite)
SELECT 3101, 31, 'QA Audio Track', 'QA', 'QA', 'QA',
       '/images/login-music-room.png', '', '/uploads/audio/qa-existing-audio.mp3', NULL,
       '/images/login-music-room.png', 'QA', 'QA', '[00:01.00]qa', 30, 0
WHERE NOT EXISTS (SELECT 1 FROM sekai_song_track WHERE id = 3101);
