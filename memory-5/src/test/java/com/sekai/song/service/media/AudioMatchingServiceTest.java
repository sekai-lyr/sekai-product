package com.sekai.song.service.media;

import com.sekai.song.model.Song;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AudioMatchingServiceTest {
    private final MediaStorageService storage = new MediaStorageService();
    private final AudioMatchingService service = new AudioMatchingService(storage);

    private Song song(String title, String artist) {
        Song song = new Song();
        song.setTitle(title);
        song.setArtist(artist);
        return song;
    }

    private AudioCandidate candidate(String normalizedName) {
        return new AudioCandidate(null, null, normalizedName + ".flac", ".flac",
                normalizedName, null, null, null, null, null);
    }

    @Test
    void scoresExactArtistTitleHighest() {
        int score = service.matchScore(candidate("artisttitle"), "title", "artist",
                "artisttitle", "titleartist");
        assertEquals(155, score);
    }

    @Test
    void scoresContainedTitle() {
        int score = service.matchScore(candidate("myartisttitleextra"), "title", "artist",
                "artisttitle", "titleartist");
        assertTrue(score >= 100);
    }

    @Test
    void findsBestMatchingCandidate() {
        Song target = song("Title", "Artist");
        AudioCandidate exact = candidate("artisttitle");
        AudioCandidate other = candidate("somethingelse");
        AudioMatchingService.Match match = service.findBestMatch(target, List.of(other, exact), Set.of());
        assertNotNull(match);
        assertEquals(exact, match.candidate());
    }

    @Test
    void ignoresLowScoreCandidates() {
        Song target = song("Title", "Artist");
        assertNull(service.findBestMatch(target, List.of(candidate("zzz")), Set.of()));
    }
}
