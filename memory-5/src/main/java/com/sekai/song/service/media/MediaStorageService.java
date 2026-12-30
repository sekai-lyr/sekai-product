package com.sekai.song.service.media;

import com.sekai.song.model.Song;
import com.sekai.song.util.UploadPathUtil;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;

@Service
public class MediaStorageService {
    public static final Set<String> AUDIO_EXTENSIONS = Set.of(".mp3", ".flac", ".m4a", ".wav", ".ogg", ".aac");
    public static final Set<String> VIDEO_EXTENSIONS = Set.of(".mp4", ".webm", ".m4v", ".mov", ".mkv");
    public static final Set<String> COVER_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp");
    public static final Set<String> LYRIC_EXTENSIONS = AudioMetadataService.LYRIC_EXTENSIONS;

    private final Path audioUploadRoot = UploadPathUtil.uploadRoot().resolve("audio").normalize();
    private final Path videoUploadRoot = UploadPathUtil.uploadRoot().resolve("video").normalize();
    private final Path coverUploadRoot = UploadPathUtil.uploadRoot().resolve("covers").normalize();
    private final Path externalUploadRoot = resolveExternalUploadRoot();

    public Path audioUploadRoot() {
        return audioUploadRoot;
    }

    public Path videoUploadRoot() {
        return videoUploadRoot;
    }

    public Path coverUploadRoot() {
        return coverUploadRoot;
    }

    public Path externalUploadRoot() {
        return externalUploadRoot;
    }

    public boolean isAudio(String extension) {
        return AUDIO_EXTENSIONS.contains(extension);
    }

    public boolean isVideo(String extension) {
        return VIDEO_EXTENSIONS.contains(extension);
    }

    public boolean isCover(String extension) {
        return COVER_EXTENSIONS.contains(extension);
    }

    public boolean isLyric(String extension) {
        return LYRIC_EXTENSIONS.contains(extension);
    }

    public String storeAudio(MultipartFile file, Long userId, Long songId) throws IOException {
        return store(file, userId, songId, audioUploadRoot, "audio");
    }

    public String storeVideo(MultipartFile file, Long userId, Long songId) throws IOException {
        return store(file, userId, songId, videoUploadRoot, "video");
    }

    public String storeCover(MultipartFile file, Long userId, Long songId) throws IOException {
        return store(file, userId, songId, coverUploadRoot, "covers");
    }

    private String store(MultipartFile file, Long userId, Long songId, Path root, String folder) throws IOException {
        Files.createDirectories(root);
        String fileName = userId + "-" + songId + "-" + System.currentTimeMillis() + extensionOf(file.getOriginalFilename());
        Path target = root.resolve(fileName).normalize();
        if (!target.startsWith(root)) {
            throw new IOException("文件名不安全");
        }
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        return "/uploads/" + folder + "/" + fileName;
    }

    public Path resolveLocalAudioPath(String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        String cleanUrl = url.trim().replace('\\', '/');
        if (cleanUrl.startsWith("/uploads/audio/")) {
            String fileName = cleanUrl.substring("/uploads/audio/".length());
            Path path = audioUploadRoot.resolve(fileName).normalize();
            return path.startsWith(audioUploadRoot) ? path : null;
        }
        if (cleanUrl.startsWith("/external-uploads/audio/")) {
            String fileName = cleanUrl.substring("/external-uploads/audio/".length());
            Path externalAudioRoot = externalUploadRoot.resolve("audio").normalize();
            Path path = externalAudioRoot.resolve(fileName).normalize();
            return path.startsWith(externalAudioRoot) ? path : null;
        }
        return null;
    }

    public void copyCandidate(AudioCandidate candidate, Path target) throws IOException {
        if (candidate.file() != null) {
            Files.copy(candidate.file().getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return;
        }
        Files.copy(candidate.path(), target, StandardCopyOption.REPLACE_EXISTING);
    }

    public String extensionOf(String fileName) {
        if (fileName == null) {
            return "";
        }
        int dot = fileName.lastIndexOf('.');
        return dot >= 0 ? fileName.substring(dot).toLowerCase(Locale.ROOT) : "";
    }

    public String baseName(String fileName) {
        if (fileName == null) {
            return "";
        }
        String normalizedPath = fileName.replace('\\', '/');
        String name = normalizedPath.substring(normalizedPath.lastIndexOf('/') + 1);
        int dot = name.lastIndexOf('.');
        return dot >= 0 ? name.substring(0, dot) : name;
    }

    public String normalizeForMatch(String value) {
        if (value == null) {
            return "";
        }
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        StringBuilder builder = new StringBuilder(normalized.length());
        for (int i = 0; i < normalized.length(); i++) {
            char ch = normalized.charAt(i);
            if (Character.isLetterOrDigit(ch)) {
                builder.append(ch);
            }
        }
        return builder.toString();
    }

    public String fit(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }

    public String compactSongName(Song song) {
        if (song == null) {
            return "未知歌曲";
        }
        String title = song.getTitle() == null ? "未知歌曲" : song.getTitle();
        if (song.getArtist() == null || song.getArtist().isBlank()) {
            return title;
        }
        return song.getArtist() + " - " + title;
    }

    public boolean isBilibiliVideoSong(Song song) {
        return song != null
                && song.getAudioUrl() != null
                && song.getAudioUrl().contains("bilibili.com");
    }

    private static Path resolveExternalUploadRoot() {
        String configured = System.getProperty("sekai.externalUploadRoot");
        if (configured == null || configured.isBlank()) {
            configured = System.getenv("SEKAI_EXTERNAL_UPLOAD_ROOT");
        }
        if (configured == null || configured.isBlank()) {
            configured = "D:/SekaiSongExternalUploads/memory-5/uploads";
        }
        return Paths.get(configured).toAbsolutePath().normalize();
    }
}
