package com.sekai.animevideo.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordHashUtilTest {

    @Test
    void hashesAndVerifiesPassword() {
        String hash = PasswordHashUtil.hash("correct horse battery staple");
        assertTrue(hash.startsWith("pbkdf2$"));
        assertTrue(PasswordHashUtil.matches("correct horse battery staple", hash));
        assertFalse(PasswordHashUtil.matches("wrong", hash));
        assertFalse(PasswordHashUtil.needsUpgrade(hash));
    }

    @Test
    void stillAcceptsLegacyPlaintextSeedButMarksItForUpgrade() {
        assertTrue(PasswordHashUtil.matches("123456", "123456"));
        assertTrue(PasswordHashUtil.needsUpgrade("123456"));
    }

    @Test
    void rejectsMalformedStoredValues() {
        assertFalse(PasswordHashUtil.matches("x", "pbkdf2$broken"));
        assertFalse(PasswordHashUtil.matches("x", "sha256$broken"));
        assertFalse(PasswordHashUtil.matches("x", null));
    }
}
