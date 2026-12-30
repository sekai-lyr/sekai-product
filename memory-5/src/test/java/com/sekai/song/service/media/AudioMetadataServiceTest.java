package com.sekai.song.service.media;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AudioMetadataServiceTest {
    private final AudioMetadataService service = new AudioMetadataService();

    @Test
    void infersDurationFromLastLrcTimestamp() {
        String lrc = "[00:10.500]first\n[01:02.000]second";
        assertEquals(70, service.inferDurationSeconds(lrc));
    }

    @Test
    void detectsTimedLyrics() {
        assertTrue(service.hasTimedLyrics("[00:01.00]hello"));
        assertFalse(service.hasTimedLyrics("plain lyric"));
        assertFalse(service.hasTimedLyrics(null));
    }

    @Test
    void cleansBomAndLineEndings() {
        assertEquals("a\nb", service.cleanLyric("\uFEFFa\r\nb\r\n"));
        assertNull(service.cleanLyric("   "));
    }

    @Test
    void returnsFirstNonBlankValue() {
        assertEquals("second", service.firstNonBlank("", "  ", "second", "third"));
        assertNull(service.firstNonBlank(null, ""));
    }

    @Test
    void infersTitleAndArtistFromFileName() {
        AudioMetadata metadata = service.inferFromFileName("01. Artist - Title.flac");
        assertEquals("Title", metadata.title());
        assertEquals("Artist", metadata.artist());

        AudioMetadata plain = service.inferFromFileName("02 - OnlyTitle.mp3");
        assertEquals("OnlyTitle", plain.title());
        assertEquals("本地文件", plain.artist());
    }

    @Test
    void readsUtf8SidecarLyric(@TempDir Path dir) throws Exception {
        Path lrc = dir.resolve("song.lrc");
        Files.writeString(lrc, "[00:01.00]hello");
        assertEquals("[00:01.00]hello", service.readSidecarLyric(dir.resolve("song.mp3")));
    }
}
