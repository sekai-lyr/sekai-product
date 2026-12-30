package com.sekai.song.service.media;

import com.sekai.song.model.Playlist;
import com.sekai.song.model.Song;
import com.sekai.song.model.User;
import com.sekai.song.service.CloudLyricService;
import com.sekai.song.service.PlaylistService;
import com.sekai.song.service.SongService;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class LocalAudioLibraryService {
    public record BulkBindResult(boolean success, String message) {
    }

    public record LocalAudioImportResult(boolean success, Long playlistId, String message) {
    }

    public record MetadataSyncResult(boolean success, String message) {
    }

    private final SongService songService;
    private final PlaylistService playlistService;
    private final CloudLyricService cloudLyricService;
    private final AudioMetadataService metadataService;
    private final AudioMatchingService matchingService;
    private final MediaStorageService storage;

    public LocalAudioLibraryService(SongService songService,
                                    PlaylistService playlistService,
                                    CloudLyricService cloudLyricService,
                                    AudioMetadataService metadataService,
                                    AudioMatchingService matchingService,
                                    MediaStorageService storage) {
        this.songService = songService;
        this.playlistService = playlistService;
        this.cloudLyricService = cloudLyricService;
        this.metadataService = metadataService;
        this.matchingService = matchingService;
        this.storage = storage;
    }

    public BulkBindResult bindAudioCandidates(List<Song> songs, List<AudioCandidate> candidates, Long userId) {
        int matched = 0;
        int syncedLyrics = 0;
        int syncedTimeline = 0;
        List<String> unmatchedSongs = new ArrayList<>();
        Set<AudioCandidate> usedFiles = new HashSet<>();
        try {
            Files.createDirectories(storage.audioUploadRoot());
            for (Song song : songs) {
                AudioMatchingService.Match match = matchingService.findBestMatch(song, candidates, usedFiles);
                if (match == null) {
                    unmatchedSongs.add(storage.compactSongName(song));
                    continue;
                }
                AudioCandidate candidate = match.candidate();
                String extension = candidate.extension();
                String fileName = userId + "-" + song.getId() + "-" + System.currentTimeMillis() + extension;
                Path target = storage.audioUploadRoot().resolve(fileName).normalize();
                if (!target.startsWith(storage.audioUploadRoot())) {
                    continue;
                }
                storage.copyCandidate(candidate, target);
                AudioCandidate enrichedCandidate = enrichCandidateWithAudioFile(candidate, target);
                AudioFileMetadata syncedMetadata = withCloudLyricFallback(song,
                        new AudioFileMetadata(enrichedCandidate.lyricText(), enrichedCandidate.durationSeconds(),
                                enrichedCandidate.title(), enrichedCandidate.artist(), enrichedCandidate.album()));
                boolean updated = songService.updateLocalAudioMetadata(
                        song.getId(),
                        userId,
                        "/uploads/audio/" + fileName,
                        syncedMetadata.lyricText(),
                        syncedMetadata.durationSeconds());
                if (!updated) {
                    Files.deleteIfExists(target);
                    continue;
                }
                usedFiles.add(candidate);
                matched++;
                if (syncedMetadata.lyricText() != null) {
                    syncedLyrics++;
                }
                if (metadataService.hasTimedLyrics(syncedMetadata.lyricText())) {
                    syncedTimeline++;
                }
            }
        } catch (IOException e) {
            return new BulkBindResult(false, "批量绑定失败，请确认文件夹里的音频文件可以正常读取");
        }

        StringBuilder message = new StringBuilder("已自动绑定 " + matched + " 首本地音频");
        if (syncedLyrics > 0) {
            message.append("，同步歌词 ").append(syncedLyrics).append(" 首");
        }
        if (syncedTimeline > 0) {
            message.append("，同步时间轴 ").append(syncedTimeline).append(" 首");
        }
        if (!unmatchedSongs.isEmpty()) {
            message.append("，未匹配 ").append(unmatchedSongs.size()).append(" 首：")
                    .append(String.join("、", unmatchedSongs.stream().limit(8).toList()));
            if (unmatchedSongs.size() > 8) {
                message.append(" 等");
            }
        }
        return new BulkBindResult(matched > 0, message.toString());
    }

    public LocalAudioImportResult importAudioCandidatesAsPlaylist(List<AudioCandidate> candidates,
                                                                  Long playlistId,
                                                                  String playlistName,
                                                                  String coverUrl,
                                                                  User user) {
        Playlist playlist = resolveImportPlaylist(playlistId, playlistName, coverUrl, user);
        if (playlist == null) {
            return new LocalAudioImportResult(false, null, "请选择已有歌单，或填写新歌单名称后再导入");
        }
        int imported = 0;
        int syncedLyrics = 0;
        int syncedTimeline = 0;
        List<String> failedFiles = new ArrayList<>();
        try {
            Files.createDirectories(storage.audioUploadRoot());
            for (AudioCandidate candidate : candidates.stream()
                    .sorted(Comparator.comparing(this::candidateName, String.CASE_INSENSITIVE_ORDER))
                    .toList()) {
                String storedName = user.getId() + "-local-" + System.currentTimeMillis() + "-" + UUID.randomUUID() + candidate.extension();
                Path target = storage.audioUploadRoot().resolve(storedName).normalize();
                if (!target.startsWith(storage.audioUploadRoot())) {
                    failedFiles.add(candidate.originalName());
                    continue;
                }
                storage.copyCandidate(candidate, target);
                AudioCandidate enrichedCandidate = enrichCandidateWithAudioFile(candidate, target);

                Song song = buildLocalAudioSong(enrichedCandidate, playlist, user.getId(), "/uploads/audio/" + storedName);
                if (!songService.add(song)) {
                    Files.deleteIfExists(target);
                    failedFiles.add(enrichedCandidate.originalName());
                    continue;
                }
                playlistService.addSong(playlist.getId(), song.getId(), user.getId());
                imported++;
                if (song.getLyricText() != null) {
                    syncedLyrics++;
                }
                if (metadataService.hasTimedLyrics(song.getLyricText())) {
                    syncedTimeline++;
                }
            }
        } catch (IOException e) {
            return new LocalAudioImportResult(false, playlist.getId(), "本地音频导入失败，请确认文件可以正常读取");
        }

        StringBuilder message = new StringBuilder("已从本地文件夹导入 " + imported + " 首歌曲到歌单「" + playlist.getName() + "」");
        if (syncedLyrics > 0) {
            message.append("，同步歌词 ").append(syncedLyrics).append(" 首");
        }
        if (syncedTimeline > 0) {
            message.append("，同步时间轴 ").append(syncedTimeline).append(" 首");
        }
        if (!failedFiles.isEmpty()) {
            message.append("，失败 ").append(failedFiles.size()).append(" 个文件：")
                    .append(String.join("、", failedFiles.stream().limit(6).map(this::baseName).toList()));
            if (failedFiles.size() > 6) {
                message.append(" 等");
            }
        }
        return new LocalAudioImportResult(imported > 0, playlist.getId(), message.toString());
    }

    public MetadataSyncResult resyncLocalAudioMetadata(List<Song> songs, Long userId) {
        if (songs == null || songs.isEmpty()) {
            return new MetadataSyncResult(false, "没有可扫描的歌曲");
        }
        int scanned = 0;
        int updated = 0;
        int syncedLyrics = 0;
        int syncedDuration = 0;
        int missingFiles = 0;
        for (Song song : songs) {
            if (song == null || song.getId() == null || song.getLocalAudioUrl() == null || song.getLocalAudioUrl().isBlank()) {
                continue;
            }
            Path audioPath = storage.resolveLocalAudioPath(song.getLocalAudioUrl());
            if (audioPath == null || !Files.isRegularFile(audioPath)) {
                missingFiles++;
                continue;
            }
            scanned++;
            AudioFileMetadata metadata = metadataService.read(audioPath);
            metadata = withCloudLyricFallback(song, metadata);
            if (metadata.lyricText() == null && metadata.durationSeconds() == null) {
                continue;
            }
            boolean success = songService.updateLocalAudioMetadata(
                    song.getId(),
                    userId,
                    song.getLocalAudioUrl(),
                    metadata.lyricText(),
                    metadata.durationSeconds());
            if (success) {
                updated++;
                if (metadata.lyricText() != null) {
                    syncedLyrics++;
                }
                if (metadata.durationSeconds() != null) {
                    syncedDuration++;
                }
            }
        }
        if (updated == 0) {
            String message = scanned == 0
                    ? "没有找到已绑定的本地音频文件"
                    : "已扫描本地音频，但文件里没有可读取的内嵌歌词；请放同名 .lrc 后再批量绑定";
            if (missingFiles > 0) {
                message += "，缺失文件 " + missingFiles + " 个";
            }
            return new MetadataSyncResult(false, message);
        }
        String message = "已重新读取 " + scanned + " 个本地音频，更新 " + updated + " 首";
        if (syncedLyrics > 0) {
            message += "，同步歌词 " + syncedLyrics + " 首";
        }
        if (syncedDuration > 0) {
            message += "，同步时长 " + syncedDuration + " 首";
        }
        if (missingFiles > 0) {
            message += "，缺失文件 " + missingFiles + " 个";
        }
        return new MetadataSyncResult(true, message);
    }

    public List<AudioCandidate> usableAudioFiles(MultipartFile[] files) {
        if (files == null || files.length == 0) {
            return List.of();
        }
        Map<String, MultipartFile> lyricFiles = new HashMap<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            String originalName = file.getOriginalFilename();
            if (storage.isLyric(storage.extensionOf(originalName))) {
                lyricFiles.putIfAbsent(storage.normalizeForMatch(baseName(originalName)), file);
            }
        }
        List<AudioCandidate> usableFiles = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                continue;
            }
            String originalName = file.getOriginalFilename();
            String extension = storage.extensionOf(originalName);
            if (storage.isAudio(extension)) {
                String normalizedName = storage.normalizeForMatch(baseName(originalName));
                String lyricText = metadataService.readLyricSafely(lyricFiles.get(normalizedName));
                usableFiles.add(new AudioCandidate(
                        file,
                        null,
                        originalName,
                        extension,
                        normalizedName,
                        lyricText,
                        metadataService.inferDurationSeconds(lyricText),
                        null,
                        null,
                        null));
            }
        }
        return usableFiles;
    }

    public List<AudioCandidate> scanAudioFolder(String folderPath) throws IOException {
        if (folderPath == null || folderPath.isBlank()) {
            return List.of();
        }
        Path root = Paths.get(folderPath.trim()).toAbsolutePath().normalize();
        if (!Files.isDirectory(root)) {
            return List.of();
        }
        List<Path> audioPaths = new ArrayList<>();
        Map<String, Path> lyricFiles = new HashMap<>();
        try (Stream<Path> paths = Files.walk(root, 8)) {
            paths.filter(Files::isRegularFile)
                    .forEach(path -> {
                        String fileName = path.getFileName().toString();
                        String extension = storage.extensionOf(fileName);
                        if (storage.isLyric(extension)) {
                            lyricFiles.putIfAbsent(storage.normalizeForMatch(baseName(fileName)), path.toAbsolutePath().normalize());
                            return;
                        }
                        if (storage.isAudio(extension) && audioPaths.size() < 5000) {
                            audioPaths.add(path.toAbsolutePath().normalize());
                        }
                    });
        }
        List<AudioCandidate> candidates = new ArrayList<>();
        for (Path audioPath : audioPaths.stream()
                .sorted(Comparator.comparing(path -> path.getFileName().toString(), String.CASE_INSENSITIVE_ORDER))
                .toList()) {
            String fileName = audioPath.getFileName().toString();
            String extension = storage.extensionOf(fileName);
            String normalizedName = storage.normalizeForMatch(baseName(fileName));
            String lyricText = metadataService.readLyricSafely(lyricFiles.get(normalizedName));
            candidates.add(new AudioCandidate(
                    null,
                    audioPath,
                    fileName,
                    extension,
                    normalizedName,
                    lyricText,
                    metadataService.inferDurationSeconds(lyricText),
                    null,
                    null,
                    null));
        }
        return candidates;
    }

    public AudioCandidate enrichCandidateWithAudioFile(AudioCandidate candidate, Path audioPath) {
        AudioFileMetadata metadata = metadataService.read(audioPath);
        String lyricText = metadataService.firstNonBlank(candidate.lyricText(), metadata.lyricText());
        Integer durationSeconds = candidate.durationSeconds() != null
                ? candidate.durationSeconds()
                : metadata.durationSeconds();
        if (durationSeconds == null) {
            durationSeconds = metadataService.inferDurationSeconds(lyricText);
        }
        return new AudioCandidate(
                candidate.file(),
                candidate.path(),
                candidate.originalName(),
                candidate.extension(),
                candidate.normalizedName(),
                lyricText,
                durationSeconds,
                metadata.title(),
                metadata.artist(),
                metadata.album());
    }

    public String cloudLyricForSong(Song song) {
        String neteaseSongId = song.getNeteaseSongId();
        if (neteaseSongId != null && !neteaseSongId.isBlank()) {
            String lyricText = cloudLyricService.fetchNeteaseLyric(neteaseSongId);
            if (lyricText != null && !lyricText.isBlank()) {
                return lyricText;
            }
        }
        String qqValue = song.getQqSongMid();
        if (qqValue != null && !qqValue.isBlank()) {
            String lyricText;
            if (qqValue.chars().allMatch(Character::isDigit)) {
                lyricText = cloudLyricService.fetchQqLyric(null, Long.parseLong(qqValue));
            } else {
                lyricText = cloudLyricService.fetchQqLyric(qqValue, null);
            }
            if (lyricText != null && !lyricText.isBlank()) {
                return lyricText;
            }
        }
        return cloudLyricService.fetchBestLyric(song.getTitle(), song.getArtist(), song.getAlbumName(), song.getDurationSeconds());
    }

    public AudioFileMetadata withCloudLyricFallback(Song song, AudioFileMetadata metadata) {
        if (metadata == null) {
            metadata = new AudioFileMetadata(null, null, null, null, null);
        }
        if (metadataService.hasTimedLyrics(metadata.lyricText()) || song == null) {
            return metadata;
        }
        String lyricText = cloudLyricForSong(song);
        return lyricText == null
                ? metadata
                : new AudioFileMetadata(lyricText, metadata.durationSeconds(),
                        metadata.title(), metadata.artist(), metadata.album());
    }

    private Playlist resolveImportPlaylist(Long playlistId, String playlistName, String coverUrl, User user) {
        if (playlistId != null && playlistId > 0) {
            return playlistService.getByIdAndUserId(playlistId, user.getId());
        }
        String cleanName = playlistName == null || playlistName.isBlank()
                ? "本地音乐导入"
                : playlistName.trim();
        Playlist playlist = new Playlist();
        playlist.setUserId(user.getId());
        playlist.setName(cleanName);
        playlist.setDescription("从本地音频文件夹直接导入");
        playlist.setCoverUrl(coverUrl == null || coverUrl.isBlank() ? "/images/login-music-room.png" : coverUrl.trim());
        return playlistService.add(playlist) ? playlist : null;
    }

    private Song buildLocalAudioSong(AudioCandidate candidate, Playlist playlist, Long userId, String localAudioUrl) {
        AudioMetadata inferred = metadataService.inferFromFileName(candidate.originalName());
        String title = metadataService.firstNonBlank(candidate.title(), inferred.title());
        String artist = metadataService.firstNonBlank(candidate.artist(), inferred.artist());
        String album = metadataService.firstNonBlank(candidate.album(), playlist.getName());
        Song song = new Song();
        song.setUserId(userId);
        song.setTitle(storage.fit(title, 160));
        song.setArtist(storage.fit(artist, 160));
        song.setAnimeTitle("本地音乐");
        song.setAlbumName(storage.fit(album, 160));
        song.setCoverUrl(playlist.getCoverUrl());
        song.setAudioUrl("");
        song.setLocalAudioUrl(localAudioUrl);
        song.setSkinUrl("/images/login-music-room.png");
        song.setTags("本地导入");
        song.setMood("本地");
        String extractedLyric = candidate.lyricText();
        String lyricText = metadataService.hasTimedLyrics(extractedLyric)
                ? extractedLyric
                : cloudLyricService.fetchBestLyric(song.getTitle(), song.getArtist(), song.getAlbumName(), song.getDurationSeconds());
        song.setLyricText(metadataService.firstNonBlank(lyricText, extractedLyric));
        song.setDurationSeconds(candidate.durationSeconds());
        song.setFavorite(false);
        return song;
    }

    private String candidateName(AudioCandidate candidate) {
        return candidate == null || candidate.originalName() == null ? "" : candidate.originalName();
    }

    private String baseName(String fileName) {
        return storage.baseName(fileName);
    }
}
