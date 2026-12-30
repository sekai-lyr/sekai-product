package com.sekai.song.service.media;

import com.sekai.song.model.Song;
import com.sekai.song.service.CloudLyricService;
import com.sekai.song.service.PlaylistService;
import com.sekai.song.service.SongService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LocalAudioLibraryServiceTest {
    private final SongService songService = mock(SongService.class);
    private final PlaylistService playlistService = mock(PlaylistService.class);
    private final CloudLyricService cloudLyricService = mock(CloudLyricService.class);
    private final AudioMetadataService metadataService = new AudioMetadataService();
    private final MediaStorageService storage = new MediaStorageService();
    private final LocalAudioLibraryService service = new LocalAudioLibraryService(
            songService, playlistService, cloudLyricService, metadataService,
            new AudioMatchingService(storage), storage);

    @Test
    void buildsCandidatesFromUploadedAudioAndSidecarLyric() {
        MultipartFile audio = new MockMultipartFile("audioFiles", "Artist - Title.mp3",
                "audio/mpeg", new byte[]{1, 2, 3});
        MultipartFile lyric = new MockMultipartFile("audioFiles", "Artist - Title.lrc",
                "text/plain", "[00:01.00]hello".getBytes(StandardCharsets.UTF_8));

        List<AudioCandidate> candidates = service.usableAudioFiles(new MultipartFile[]{audio, lyric});

        assertEquals(1, candidates.size());
        AudioCandidate candidate = candidates.get(0);
        assertEquals("artisttitle", candidate.normalizedName());
        assertEquals("[00:01.00]hello", candidate.lyricText());
        assertEquals(9, candidate.durationSeconds());
    }

    @Test
    void scansFolderAndAttachesSidecarLyric(@TempDir Path dir) throws Exception {
        Files.write(dir.resolve("Artist - Title.mp3"), new byte[]{1});
        Files.writeString(dir.resolve("Artist - Title.lrc"), "[00:02.00]line", StandardCharsets.UTF_8);

        List<AudioCandidate> candidates = service.scanAudioFolder(dir.toString());

        assertEquals(1, candidates.size());
        assertEquals("[00:02.00]line", candidates.get(0).lyricText());
        assertTrue(candidates.get(0).path().startsWith(dir.toAbsolutePath().normalize()));
    }

    @Test
    void keepsTimedLyricsWithoutCallingCloud() {
        Song song = song("Title", "Artist");
        AudioFileMetadata metadata = new AudioFileMetadata("[00:01.00]local", 10, null, null, null);

        AudioFileMetadata result = service.withCloudLyricFallback(song, metadata);

        assertEquals("[00:01.00]local", result.lyricText());
        verify(cloudLyricService, never()).fetchBestLyric(any(), any(), any(), any());
    }

    @Test
    void fallsBackToCloudWhenMetadataHasNoTimedLyric() {
        Song song = song("Title", "Artist");
        when(cloudLyricService.fetchBestLyric("Title", "Artist", "Album", 10))
                .thenReturn("[00:03.00]cloud");
        AudioFileMetadata metadata = new AudioFileMetadata(null, 10, null, null, "Album");

        AudioFileMetadata result = service.withCloudLyricFallback(song, metadata);

        assertEquals("[00:03.00]cloud", result.lyricText());
        assertEquals(10, result.durationSeconds());
    }

    private Song song(String title, String artist) {
        Song song = new Song();
        song.setTitle(title);
        song.setArtist(artist);
        song.setAlbumName("Album");
        song.setDurationSeconds(10);
        return song;
    }
}
