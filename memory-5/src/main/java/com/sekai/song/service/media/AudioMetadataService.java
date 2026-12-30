package com.sekai.song.service.media;

import org.jaudiotagger.audio.AudioFile;
import org.jaudiotagger.audio.AudioFileIO;
import org.jaudiotagger.audio.AudioHeader;
import org.jaudiotagger.tag.FieldKey;
import org.jaudiotagger.tag.Tag;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class AudioMetadataService {
    public static final Charset GB18030 = Charset.forName("GB18030");
    public static final Pattern LRC_TIMESTAMP = Pattern.compile("\\[(\\d{1,2}):(\\d{2})(?:\\.(\\d{1,3}))?]");
    public static final java.util.Set<String> LYRIC_EXTENSIONS = java.util.Set.of(".lrc", ".txt");

    public AudioFileMetadata read(Path audioPath) {
        if (audioPath == null || !Files.isRegularFile(audioPath)) {
            return new AudioFileMetadata(null, null, null, null, null);
        }
        String sidecarLyric = readSidecarLyric(audioPath);
        try {
            AudioFile audioFile = AudioFileIO.read(audioPath.toFile());
            String lyricText = firstNonBlank(sidecarLyric, readEmbeddedLyrics(audioFile.getTag()));
            Integer durationSeconds = readDurationSeconds(audioFile.getAudioHeader());
            if (durationSeconds == null) {
                durationSeconds = inferDurationSeconds(lyricText);
            }
            Tag tag = audioFile.getTag();
            return new AudioFileMetadata(
                    lyricText,
                    durationSeconds,
                    safeTagValue(tag, FieldKey.TITLE),
                    safeTagValue(tag, FieldKey.ARTIST),
                    safeTagValue(tag, FieldKey.ALBUM));
        } catch (Exception e) {
            return new AudioFileMetadata(sidecarLyric, inferDurationSeconds(sidecarLyric), null, null, null);
        }
    }

    public String readSidecarLyric(Path audioPath) {
        if (audioPath == null || audioPath.getParent() == null) {
            return null;
        }
        String baseName = baseName(audioPath.getFileName().toString());
        for (String extension : LYRIC_EXTENSIONS) {
            String lyricFileName = baseName + extension;
            String upperLyricFileName = baseName + extension.toUpperCase(Locale.ROOT);
            String lowerLyricFileName = baseName + extension.toLowerCase(Locale.ROOT);
            String lyric = firstNonBlank(
                    readLyricSafely(audioPath.getParent().resolve(lyricFileName)),
                    readLyricSafely(audioPath.getParent().resolve(upperLyricFileName)),
                    readLyricSafely(audioPath.getParent().resolve(lowerLyricFileName)));
            if (lyric != null) {
                return lyric;
            }
        }
        return null;
    }

    public String readEmbeddedLyrics(Tag tag) {
        if (tag == null) {
            return null;
        }
        return firstNonBlank(
                safeTagValue(tag, FieldKey.LYRICS),
                safeTagValue(tag, "LYRICS"),
                safeTagValue(tag, "UNSYNCEDLYRICS"),
                safeTagValue(tag, "SYNCEDLYRICS"),
                safeTagValue(tag, "UNSYNCED LYRICS"),
                safeTagValue(tag, "SYNCLYRICS"));
    }

    public String safeTagValue(Tag tag, FieldKey key) {
        try {
            return cleanLyric(tag.getFirst(key));
        } catch (Exception e) {
            return null;
        }
    }

    public String safeTagValue(Tag tag, String key) {
        try {
            return cleanLyric(tag.getFirst(key));
        } catch (Exception e) {
            return null;
        }
    }

    public Integer readDurationSeconds(AudioHeader header) {
        if (header == null) {
            return null;
        }
        double preciseLength = header.getPreciseTrackLength();
        if (Double.isFinite(preciseLength) && preciseLength > 0) {
            return Math.max(1, (int) Math.round(preciseLength));
        }
        int trackLength = header.getTrackLength();
        return trackLength > 0 ? trackLength : null;
    }

    public String readLyricSafely(MultipartFile lyricFile) {
        if (lyricFile == null || lyricFile.isEmpty()) {
            return null;
        }
        try {
            byte[] bytes = lyricFile.getBytes();
            String text = new String(bytes, StandardCharsets.UTF_8);
            if (looksBrokenEncoding(text)) {
                text = new String(bytes, GB18030);
            }
            return cleanLyric(text);
        } catch (IOException e) {
            return null;
        }
    }

    public String readLyricSafely(Path lyricPath) {
        if (lyricPath == null || !Files.isRegularFile(lyricPath)) {
            return null;
        }
        try {
            return cleanLyric(Files.readString(lyricPath, StandardCharsets.UTF_8));
        } catch (IOException e) {
            try {
                return cleanLyric(Files.readString(lyricPath, GB18030));
            } catch (IOException ignored) {
                return null;
            }
        }
    }

    public Integer inferDurationSeconds(String lyricText) {
        if (lyricText == null || lyricText.isBlank()) {
            return null;
        }
        Matcher matcher = LRC_TIMESTAMP.matcher(lyricText);
        int maxSeconds = -1;
        while (matcher.find()) {
            int minutes = Integer.parseInt(matcher.group(1));
            int seconds = Integer.parseInt(matcher.group(2));
            maxSeconds = Math.max(maxSeconds, minutes * 60 + seconds);
        }
        return maxSeconds >= 0 ? Math.min(maxSeconds + 8, 24 * 60 * 60) : null;
    }

    public boolean hasTimedLyrics(String lyricText) {
        return lyricText != null && LRC_TIMESTAMP.matcher(lyricText).find();
    }

    public String cleanLyric(String text) {
        if (text == null) {
            return null;
        }
        String cleaned = text.replace("\uFEFF", "")
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    public boolean looksBrokenEncoding(String text) {
        return text != null && (text.indexOf('\uFFFD') >= 0 || text.contains("\u951F\u65A4\u62F7"));
    }

    public String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String value : values) {
            String cleaned = cleanLyric(value);
            if (cleaned != null) {
                return cleaned;
            }
        }
        return null;
    }

    public AudioMetadata inferFromFileName(String originalName) {
        String name = baseName(originalName).replaceFirst("^\\d{1,3}[.\\-_\\s]+", "").trim();
        String[] separators = {" - ", " – ", " — ", "_-_"};
        for (String separator : separators) {
            int index = name.indexOf(separator);
            if (index > 0 && index < name.length() - separator.length()) {
                String artist = name.substring(0, index).trim();
                String title = name.substring(index + separator.length()).trim();
                return new AudioMetadata(title.isBlank() ? name : title, artist.isBlank() ? "本地文件" : artist);
            }
        }
        return new AudioMetadata(name.isBlank() ? "未命名歌曲" : name, "本地文件");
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
}
