package com.sekai.sekai_form.util;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Salted PBKDF2 password hashing. Legacy unsalted SHA-256 hashes created by older
 * versions are still accepted once and upgraded on the next successful login.
 */
public final class PasswordHashUtil {
    private static final String SCHEME = "pbkdf2-sha256";
    private static final int ITERATIONS = 210_000;
    private static final int SALT_BYTES = 16;
    private static final int KEY_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordHashUtil() { }

    public static String hash(String password) {
        if (password == null || password.isEmpty()) throw new IllegalArgumentException("密码不能为空");
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        byte[] derived = pbkdf2(password, salt, ITERATIONS);
        return SCHEME + "$" + ITERATIONS + "$" + b64(salt) + "$" + b64(derived);
    }

    public static boolean verify(String password, String stored) {
        if (password == null || stored == null || stored.isBlank()) return false;
        if (stored.startsWith(SCHEME + "$")) {
            String[] parts = stored.split("\\$");
            if (parts.length != 4) return false;
            try {
                int iterations = Integer.parseInt(parts[1]);
                if (iterations <= 0) return false;
                byte[] salt = Base64.getDecoder().decode(parts[2]);
                byte[] expected = Base64.getDecoder().decode(parts[3]);
                byte[] actual = pbkdf2(password, salt, iterations);
                return MessageDigest.isEqual(expected, actual);
            } catch (RuntimeException ex) {
                return false;
            }
        }
        return MessageDigest.isEqual(
                legacyHash(password).getBytes(StandardCharsets.UTF_8),
                stored.getBytes(StandardCharsets.UTF_8));
    }

    /** True for the old unsalted SHA-256 format, which should be re-hashed after login. */
    public static boolean needsUpgrade(String stored) {
        return stored != null && !stored.isBlank() && !stored.startsWith(SCHEME + "$");
    }

    private static byte[] pbkdf2(String password, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, KEY_BITS);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (Exception ex) {
            throw new IllegalStateException("密码哈希失败", ex);
        }
    }

    private static String legacyHash(String password) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return Base64.getEncoder().encodeToString(md.digest(password.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("密码哈希失败", ex);
        }
    }

    private static String b64(byte[] value) {
        return Base64.getEncoder().encodeToString(value);
    }
}
