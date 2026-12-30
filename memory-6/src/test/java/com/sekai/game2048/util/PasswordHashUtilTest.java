package com.sekai.game2048.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordHashUtilTest {

    @Test
    void hashAndMatchPassword() {
        String hash = PasswordHashUtil.hash("sekai2048");

        assertTrue(hash.startsWith("pbkdf2$"));
        assertTrue(PasswordHashUtil.isHashed(hash));
        assertTrue(PasswordHashUtil.matches("sekai2048", hash));
        assertFalse(PasswordHashUtil.matches("wrong", hash));
        assertFalse(PasswordHashUtil.needsUpgrade(hash));
    }

    @Test
    void matchAndUpgradeLegacySha256Hash() {
        String legacy = "sha256$abcdef0123456789$"
                + sha256Hex("abcdef0123456789" + "sekai2048");

        assertTrue(PasswordHashUtil.matches("sekai2048", legacy));
        assertFalse(PasswordHashUtil.matches("wrong", legacy));
        assertTrue(PasswordHashUtil.needsUpgrade(legacy));
    }

    @Test
    void matchLegacyPlaintextForMigration() {
        assertTrue(PasswordHashUtil.matches("plain-secret", "plain-secret"));
        assertFalse(PasswordHashUtil.matches("plain-secret", "other-secret"));
        assertTrue(PasswordHashUtil.needsUpgrade("plain-secret"));
    }

    private String sha256Hex(String value) {
        try {
            return java.util.HexFormat.of().formatHex(
                    java.security.MessageDigest.getInstance("SHA-256")
                            .digest(value.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }
}
