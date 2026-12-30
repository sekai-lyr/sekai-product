package com.sekai.sekai_form.security;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * AES-GCM helper for secrets that must be stored at rest (for example the model API key).
 * When no key is configured a local key file is generated so the database never keeps
 * provider keys in plain text; production deployments should set SEKAI_CRYPTO_KEY.
 */
@Component
public class SecretCipher {
    private static final Logger logger = LoggerFactory.getLogger(SecretCipher.class);
    private static final String PREFIX = "enc:v1:";
    private static final int IV_LENGTH = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Path LOCAL_KEY_FILE = Paths.get("data", ".sekai-crypto.key");

    private final String configuredKey;
    private SecretKeySpec key;

    public SecretCipher(@Value("${sekai.crypto.key:}") String configuredKey) {
        this.configuredKey = configuredKey == null ? "" : configuredKey.trim();
    }

    @PostConstruct
    void init() {
        try {
            byte[] keyBytes = configuredKey.isBlank()
                    ? loadOrCreateLocalKey()
                    : MessageDigest.getInstance("SHA-256").digest(configuredKey.getBytes(StandardCharsets.UTF_8));
            this.key = new SecretKeySpec(keyBytes, "AES");
        } catch (Exception ex) {
            throw new IllegalStateException("无法初始化本地加密密钥", ex);
        }
    }

    public boolean isEncrypted(String value) {
        return value != null && value.startsWith(PREFIX);
    }

    public String encrypt(String plaintext) {
        if (plaintext == null || plaintext.isBlank() || isEncrypted(plaintext)) return plaintext;
        try {
            byte[] iv = new byte[IV_LENGTH];
            RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            byte[] cipherText = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
            byte[] combined = ByteBuffer.allocate(iv.length + cipherText.length).put(iv).put(cipherText).array();
            return PREFIX + Base64.getEncoder().encodeToString(combined);
        } catch (Exception ex) {
            throw new IllegalStateException("敏感字段加密失败", ex);
        }
    }

    public String decrypt(String value) {
        if (value == null || value.isBlank() || !isEncrypted(value)) return value;
        try {
            byte[] combined = Base64.getDecoder().decode(value.substring(PREFIX.length()));
            if (combined.length <= IV_LENGTH) return value;
            byte[] iv = new byte[IV_LENGTH];
            System.arraycopy(combined, 0, iv, 0, IV_LENGTH);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            byte[] plain = cipher.doFinal(combined, IV_LENGTH, combined.length - IV_LENGTH);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (Exception ex) {
            logger.warn("敏感字段解密失败，按原值处理: {}", ex.getClass().getSimpleName());
            return value;
        }
    }

    private byte[] loadOrCreateLocalKey() throws Exception {
        Path absolute = LOCAL_KEY_FILE.toAbsolutePath();
        Files.createDirectories(absolute.getParent());
        if (Files.exists(absolute)) {
            String stored = Files.readString(absolute, StandardCharsets.UTF_8).trim();
            return Base64.getDecoder().decode(stored);
        }
        byte[] generated = new byte[32];
        RANDOM.nextBytes(generated);
        Files.writeString(absolute, Base64.getEncoder().encodeToString(generated), StandardCharsets.UTF_8,
                StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        try {
            Files.setPosixFilePermissions(absolute, PosixFilePermissions.fromString("rw-------"));
        } catch (UnsupportedOperationException ignored) {
            // Windows 不提供 POSIX 权限；密钥文件仍位于被 .gitignore 忽略的 data 目录。
        }
        logger.warn("未配置 SEKAI_CRYPTO_KEY，已生成本地密钥 {}；生产环境请改用环境变量。", absolute);
        return generated;
    }
}
