package com.sekai.dataobject.util;

import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.Set;

/**
 * 上传校验：限制扩展名、MIME、文件大小，并校验常见图片魔数。
 * 返回 null 表示校验通过，否则返回面向用户的错误文案。
 */
public final class UploadValidator {

    public static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    public static final long MAX_AUDIO_BYTES = 100L * 1024 * 1024;

    private static final Set<String> IMAGE_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "gif");
    private static final Set<String> AUDIO_EXTENSIONS = Set.of("mp3", "wav", "ogg", "m4a", "flac", "aac");

    private static final Set<String> IMAGE_MIME_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif");

    private static final Set<String> AUDIO_MIME_TYPES = Set.of(
            "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave",
            "audio/ogg", "audio/mp4", "audio/x-m4a", "audio/m4a",
            "audio/flac", "audio/x-flac", "audio/aac");

    private UploadValidator() {
    }

    public static String validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return null;
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            return "图片不能超过 10MB";
        }
        String extension = extension(file);
        if (!IMAGE_EXTENSIONS.contains(extension)) {
            return "仅支持 jpg、jpeg、png、webp、gif 图片";
        }
        String contentType = normalize(file.getContentType());
        if (contentType != null && !IMAGE_MIME_TYPES.contains(contentType)) {
            return "图片类型不合法";
        }
        try (InputStream input = file.getInputStream()) {
            if (!matchesImageMagic(extension, input.readNBytes(12))) {
                return "图片文件内容与扩展名不匹配";
            }
        } catch (IOException e) {
            return "无法读取上传的图片";
        }
        return null;
    }

    public static String validateAudio(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return null;
        }
        if (file.getSize() > MAX_AUDIO_BYTES) {
            return "音频不能超过 100MB";
        }
        String extension = extension(file);
        if (!AUDIO_EXTENSIONS.contains(extension)) {
            return "仅支持 mp3、wav、ogg、m4a、flac、aac 音频";
        }
        String contentType = normalize(file.getContentType());
        if (contentType != null && !AUDIO_MIME_TYPES.contains(contentType)) {
            return "音频类型不合法";
        }
        return null;
    }

    private static String extension(MultipartFile file) {
        String name = file.getOriginalFilename();
        if (name == null || name.lastIndexOf('.') < 0) {
            return "";
        }
        return name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    }

    private static String normalize(String value) {
        return value == null ? null : value.toLowerCase(Locale.ROOT);
    }

    private static boolean matchesImageMagic(String extension, byte[] header) {
        if (header == null || header.length < 4) {
            return false;
        }
        return switch (extension) {
            case "jpg", "jpeg" -> unsigned(header[0]) == 0xFF
                    && unsigned(header[1]) == 0xD8
                    && unsigned(header[2]) == 0xFF;
            case "png" -> unsigned(header[0]) == 0x89
                    && header[1] == 'P' && header[2] == 'N' && header[3] == 'G';
            case "gif" -> header[0] == 'G' && header[1] == 'I' && header[2] == 'F';
            case "webp" -> header.length >= 12
                    && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                    && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P';
            default -> false;
        };
    }

    private static int unsigned(byte value) {
        return value & 0xFF;
    }
}
