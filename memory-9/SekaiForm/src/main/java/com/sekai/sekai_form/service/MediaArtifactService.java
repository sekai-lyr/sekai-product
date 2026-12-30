package com.sekai.sekai_form.service;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class MediaArtifactService {
    private final Path root = Paths.get("data", "agent-media").toAbsolutePath().normalize();
    private final Map<String, Path> artifacts = new ConcurrentHashMap<>();

    /** Persists real audio bytes produced by a speech provider and returns its public URL. */
    public String saveAudio(byte[] data, String extension) throws IOException {
        if (data == null || data.length == 0) throw new IOException("empty audio");
        String ext = normalizeExtension(extension);
        Files.createDirectories(root);
        String id = UUID.randomUUID().toString();
        Path target = root.resolve(id + "." + ext).normalize();
        if (!target.startsWith(root)) throw new IOException("invalid artifact");
        Files.write(target, data);
        artifacts.put(id, target);
        return "/api/live2d/agent-media/" + id;
    }

    public Path resolve(String id) {
        Path path = artifacts.get(id);
        if (path == null || !path.startsWith(root) || !Files.exists(path)) return null;
        return path;
    }

    private static String normalizeExtension(String extension) {
        String value = extension == null ? "" : extension.trim().toLowerCase();
        if (!value.matches("[a-z0-9]{1,8}")) return "wav";
        return value;
    }
}
