package com.sekai.song.service.media;

import com.sekai.song.model.Song;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Service
public class AudioMatchingService {
    public record Match(AudioCandidate candidate, int score) {
    }

    private final MediaStorageService storage;

    public AudioMatchingService(MediaStorageService storage) {
        this.storage = storage;
    }

    public Match findBestMatch(Song song, List<AudioCandidate> files, Set<AudioCandidate> usedFiles) {
        String title = storage.normalizeForMatch(song.getTitle());
        String artist = storage.normalizeForMatch(song.getArtist());
        String artistTitle = artist + title;
        String titleArtist = title + artist;
        return files.stream()
                .filter(file -> !usedFiles.contains(file))
                .map(file -> new Match(file, matchScore(file, title, artist, artistTitle, titleArtist)))
                .filter(match -> match.score() >= 70)
                .max(Comparator.comparingInt(Match::score))
                .orElse(null);
    }

    public int matchScore(AudioCandidate file, String title, String artist, String artistTitle, String titleArtist) {
        String name = file.normalizedName();
        if (name.isBlank() || title.isBlank()) {
            return 0;
        }
        int score = 0;
        if (name.equals(artistTitle) || name.equals(titleArtist)) {
            score = 130;
        } else if (name.equals(title)) {
            score = 115;
        } else if (name.contains(title)) {
            score = 75 + Math.min(title.length(), 25);
        } else if (title.contains(name) && name.length() >= 4) {
            score = 70;
        }
        if (!artist.isBlank() && name.contains(artist)) {
            score += 25;
        }
        return score;
    }
}
