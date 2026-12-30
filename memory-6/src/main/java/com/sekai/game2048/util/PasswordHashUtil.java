package com.sekai.game2048.util;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.util.Base64;

public final class PasswordHashUtil {

    private static final String PBKDF2_PREFIX = "pbkdf2$";
    private static final String LEGACY_PREFIX = "sha256$";
    private static final String ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int ITERATIONS = 210_000;
    private static final int MIN_ITERATIONS = 100_000;
    private static final int MAX_ITERATIONS = 2_000_000;
    private static final int SALT_BYTES = 16;
    private static final int KEY_BITS = 256;
    private static final SecureRandom RANDOM = new SecureRandom();

    private PasswordHashUtil() {
    }

    public static String hash(String rawPassword) {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        byte[] derived = derive(rawPassword, salt, ITERATIONS);
        return PBKDF2_PREFIX + ITERATIONS + "$" + encode(salt) + "$" + encode(derived);
    }

    public static boolean matches(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null) {
            return false;
        }
        if (storedPassword.startsWith(PBKDF2_PREFIX)) {
            return matchesPbkdf2(rawPassword, storedPassword);
        }
        if (storedPassword.startsWith(LEGACY_PREFIX)) {
            return matchesLegacySha256(rawPassword, storedPassword);
        }
        return constantTimeEquals(rawPassword.getBytes(StandardCharsets.UTF_8),
                storedPassword.getBytes(StandardCharsets.UTF_8));
    }

    public static boolean needsUpgrade(String storedPassword) {
        return storedPassword != null && !storedPassword.startsWith(PBKDF2_PREFIX);
    }

    public static boolean isHashed(String password) {
        return password != null && (password.startsWith(PBKDF2_PREFIX) || password.startsWith(LEGACY_PREFIX));
    }

    private static boolean matchesPbkdf2(String rawPassword, String storedPassword) {
        String[] parts = storedPassword.split("\\$");
        if (parts.length != 4) {
            return false;
        }
        try {
            int iterations = Integer.parseInt(parts[1]);
            if (iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
                return false;
            }
            byte[] salt = Base64.getDecoder().decode(parts[2]);
            byte[] expected = Base64.getDecoder().decode(parts[3]);
            if (salt.length < SALT_BYTES || expected.length < 16) {
                return false;
            }
            byte[] actual = derive(rawPassword, salt, iterations, expected.length * 8);
            return constantTimeEquals(expected, actual);
        } catch (IllegalArgumentException error) {
            return false;
        }
    }

    private static boolean matchesLegacySha256(String rawPassword, String storedPassword) {
        String[] parts = storedPassword.split("\\$");
        if (parts.length != 3) {
            return false;
        }
        String expected = sha256Hex(parts[1] + rawPassword);
        return constantTimeEquals(expected.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] derive(String rawPassword, byte[] salt, int iterations) {
        return derive(rawPassword, salt, iterations, KEY_BITS);
    }

    private static byte[] derive(String rawPassword, byte[] salt, int iterations, int keyBits) {
        PBEKeySpec spec = new PBEKeySpec(rawPassword.toCharArray(), salt, iterations, keyBits);
        try {
            return SecretKeyFactory.getInstance(ALGORITHM).generateSecret(spec).getEncoded();
        } catch (NoSuchAlgorithmException | InvalidKeySpecException error) {
            throw new IllegalStateException("Password hashing is not available", error);
        } finally {
            spec.clearPassword();
        }
    }

    private static String sha256Hex(String value) {
        try {
            return java.util.HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 is not available", error);
        }
    }

    private static String encode(byte[] value) {
        return Base64.getEncoder().encodeToString(value);
    }

    private static boolean constantTimeEquals(byte[] left, byte[] right) {
        return MessageDigest.isEqual(left, right);
    }
}
