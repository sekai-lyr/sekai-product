package com.sekai.song.service.media;

import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;

public record AudioCandidate(MultipartFile file,
                             Path path,
                             String originalName,
                             String extension,
                             String normalizedName,
                             String lyricText,
                             Integer durationSeconds,
                             String title,
                             String artist,
                             String album) {
}
