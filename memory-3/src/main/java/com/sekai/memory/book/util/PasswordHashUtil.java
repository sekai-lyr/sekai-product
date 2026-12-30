package com.sekai.memory.book.util;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Password hashing with BCrypt and a migration path for legacy records.
 *
 * <p>New passwords are stored as BCrypt hashes. Existing records that use the
 * old {@code sha256$salt$digest} format (or plain text) still verify, and are
 * transparently upgraded to BCrypt on the next successful login.
 */
public final class PasswordHashUtil {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final BCryptPasswordEncoder BCRYPT = new BCryptPasswordEncoder(12);
    private static final String SHA256_PREFIX = "sha256$";

    private PasswordHashUtil() {
    }

    public static String hash(String rawPassword) {
        return BCRYPT.encode(rawPassword);
    }

    public static boolean matches(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (isBcrypt(storedPassword)) {
            return BCRYPT.matches(rawPassword, storedPassword);
        }
        if (isSha256(storedPassword)) {
            return matchesSha256(rawPassword, storedPassword);
        }
        return rawPassword.equals(storedPassword);
    }

    public static boolean isHashed(String storedPassword) {
        return isBcrypt(storedPassword) || isSha256(storedPassword);
    }

    /**
     * Returns true when a stored password should be re-hashed with the current
     * algorithm after a successful login.
     */
    public static boolean needsUpgrade(String storedPassword) {
        return storedPassword != null && !isBcrypt(storedPassword);
    }

    private static boolean isBcrypt(String value) {
        return value != null
                && (value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$"));
    }

    private static boolean isSha256(String value) {
        return value != null && value.startsWith(SHA256_PREFIX);
    }

    private static boolean matchesSha256(String rawPassword, String storedPassword) {
        String[] parts = storedPassword.split("\\$");
        if (parts.length != 3) {
            return false;
        }
        try {
            byte[] salt = Base64.getDecoder().decode(parts[1]);
            byte[] expected = Base64.getDecoder().decode(parts[2]);
            return MessageDigest.isEqual(expected, digestSha256(salt, rawPassword));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    private static byte[] digestSha256(byte[] salt, String rawPassword) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(salt);
            return digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    /**
     * Test helper: builds a legacy SHA-256 record so migration behavior can be
     * exercised without keeping a hard-coded fixture.
     */
    static String legacySha256(String rawPassword) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        byte[] digest = digestSha256(salt, rawPassword);
        return SHA256_PREFIX + Base64.getEncoder().encodeToString(salt) + "$"
                + Base64.getEncoder().encodeToString(digest);
    }
}
