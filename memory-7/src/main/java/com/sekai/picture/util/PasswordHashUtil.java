package com.sekai.picture.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;

/**
 * Password hashing. New passwords are stored with BCrypt. Legacy unsalted/salted
 * SHA-256 values and plaintext values are still verified so existing accounts can
 * log in, then transparently upgraded to BCrypt.
 */
public final class PasswordHashUtil {

    public static final int MIN_LENGTH = 6;
    private static final int BCRYPT_STRENGTH = 12;
    private static final String LEGACY_PREFIX = "sha256$";
    private static final BCryptPasswordEncoder BCRYPT = new BCryptPasswordEncoder(BCRYPT_STRENGTH);

    private PasswordHashUtil() {
    }

    public static String hash(String rawPassword) {
        if (rawPassword == null) {
            throw new IllegalArgumentException("password is required");
        }
        return BCRYPT.encode(rawPassword);
    }

    public static boolean matches(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (isBcrypt(storedPassword)) {
            try {
                return BCRYPT.matches(rawPassword, storedPassword);
            } catch (IllegalArgumentException e) {
                return false;
            }
        }
        if (isLegacySha256(storedPassword)) {
            return matchesLegacy(rawPassword, storedPassword);
        }
        // Very old rows may contain a plaintext password; compare in constant time.
        return MessageDigest.isEqual(
                rawPassword.getBytes(StandardCharsets.UTF_8),
                storedPassword.getBytes(StandardCharsets.UTF_8));
    }

    public static boolean isHashed(String storedPassword) {
        return isBcrypt(storedPassword) || isLegacySha256(storedPassword);
    }

    /** True when a successful login should rehash the stored value into BCrypt. */
    public static boolean needsUpgrade(String storedPassword) {
        return storedPassword != null && !isBcrypt(storedPassword);
    }

    public static boolean isStrongEnough(String rawPassword) {
        return rawPassword != null && rawPassword.trim().length() >= MIN_LENGTH;
    }

    private static boolean isBcrypt(String value) {
        return value != null
                && (value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$"));
    }

    private static boolean isLegacySha256(String value) {
        return value != null && value.startsWith(LEGACY_PREFIX);
    }

    private static boolean matchesLegacy(String rawPassword, String storedPassword) {
        String[] parts = storedPassword.split("\\$");
        if (parts.length != 3) {
            return false;
        }
        try {
            byte[] salt = Base64.getDecoder().decode(parts[1]);
            byte[] expected = Base64.getDecoder().decode(parts[2]);
            return MessageDigest.isEqual(expected, legacyDigest(salt, rawPassword));
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static byte[] legacyDigest(byte[] salt, String rawPassword) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(salt);
            return digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}
