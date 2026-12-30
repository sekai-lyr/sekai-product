package com.sekai.song.service.media;

import com.sekai.song.model.Song;
import org.junit.jupiter.api.Test;

import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MediaStorageServiceTest {
    private final MediaStorageService service = new MediaStorageService();

    @Test
    void recognizesExtensions() {
        assertTrue(service.isAudio(".flac"));
        assertTrue(service.isVideo(".mp4"));
        assertTrue(service.isCover(".png"));
        assertTrue(service.isLyric(".lrc"));
        assertFalse(service.isAudio(".exe"));
        assertEquals(".mp3", service.extensionOf("Song.MP3"));
        assertEquals("", service.extensionOf("no-extension"));
    }

    @Test
    void extractsBaseName() {
        assertEquals("Song", service.baseName("folder/Song.mp3"));
        assertEquals("Song", service.baseName("folder\\Song.mp3"));
        assertEquals("Song", service.baseName("Song"));
    }

    @Test
    void normalizesMatchingText() {
        assertEquals("artisttitle", service.normalizeForMatch("Artist - Title!"));
        assertEquals("", service.normalizeForMatch(null));
    }

    @Test
    void fitsLongText() {
        assertEquals("abc", service.fit("  abcdef  ", 3));
        assertNull(service.fit(null, 3));
    }

    @Test
    void resolvesOwnedAudioUrlOnly() {
        Path path = service.resolveLocalAudioPath("/uploads/audio/1-2-3.flac");
        assertTrue(path != null && path.startsWith(service.audioUploadRoot()));
        assertNull(service.resolveLocalAudioPath("/uploads/audio/../secret.flac"));
        assertNull(service.resolveLocalAudioPath("https://example.com/song.mp3"));
    }

    @Test
    void detectsBilibiliVideoSong() {
        Song song = new Song();
        song.setAudioUrl("https://www.bilibili.com/video/BV1xx411c7mD");
        assertTrue(service.isBilibiliVideoSong(song));

        song.setAudioUrl("https://music.163.com/song?id=1");
        assertFalse(service.isBilibiliVideoSong(song));
    }
}
