package com.sekai.song.service.media;

public record AudioFileMetadata(String lyricText,
                                Integer durationSeconds,
                                String title,
                                String artist,
                                String album) {
}
