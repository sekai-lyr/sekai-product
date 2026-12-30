package com.sekai.picture.util;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordHashUtilTest {

    @Test
    void bcryptRoundTripAndSaltedOutput() {
        String first = PasswordHashUtil.hash("secret123");
        String second = PasswordHashUtil.hash("secret123");

        assertNotEquals("secret123", first);
        assertNotEquals(first, second, "each hash must use a fresh salt");
        assertTrue(first.startsWith("$2a$"));
        assertTrue(PasswordHashUtil.matches("secret123", first));
        assertFalse(PasswordHashUtil.matches("wrong", first));
        assertTrue(PasswordHashUtil.isHashed(first));
        assertFalse(PasswordHashUtil.needsUpgrade(first));
    }

    @Test
    void legacySha256StillVerifiesAndIsMarkedForUpgrade() {
        String legacy = legacySha256("secret123");

        assertTrue(PasswordHashUtil.matches("secret123", legacy));
        assertFalse(PasswordHashUtil.matches("nope", legacy));
        assertTrue(PasswordHashUtil.isHashed(legacy));
        assertTrue(PasswordHashUtil.needsUpgrade(legacy));
    }

    @Test
    void plaintextStillVerifiesAndIsMarkedForUpgrade() {
        assertTrue(PasswordHashUtil.matches("123456", "123456"));
        assertFalse(PasswordHashUtil.matches("123456", "654321"));
        assertFalse(PasswordHashUtil.isHashed("123456"));
        assertTrue(PasswordHashUtil.needsUpgrade("123456"));
    }

    @Test
    void strengthRequiresMinimumLength() {
        assertFalse(PasswordHashUtil.isStrongEnough(null));
        assertFalse(PasswordHashUtil.isStrongEnough("12345"));
        assertFalse(PasswordHashUtil.isStrongEnough("   "));
        assertTrue(PasswordHashUtil.isStrongEnough("123456"));
    }

    private static String legacySha256(String rawPassword) {
        byte[] salt = new byte[]{1, 2, 3, 4};
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(salt);
            byte[] hash = digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
            return "sha256$" + Base64.getEncoder().encodeToString(salt)
                    + "$" + Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
