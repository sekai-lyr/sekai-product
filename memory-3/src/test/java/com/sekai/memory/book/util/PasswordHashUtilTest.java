package com.sekai.memory.book.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PasswordHashUtilTest {

    @Test
    void hashShouldMatchOriginalPasswordOnly() {
        String hashed = PasswordHashUtil.hash("sekai-password");

        assertTrue(PasswordHashUtil.isHashed(hashed));
        assertTrue(PasswordHashUtil.matches("sekai-password", hashed));
        assertFalse(PasswordHashUtil.matches("wrong-password", hashed));
        assertNotEquals("sekai-password", hashed);
    }

    @Test
    void legacyPlainTextPasswordShouldStillMatchAndBeUpgraded() {
        assertTrue(PasswordHashUtil.matches("123456", "123456"));
        assertFalse(PasswordHashUtil.matches("123456", "654321"));
        assertTrue(PasswordHashUtil.needsUpgrade("123456"));
    }

    @Test
    void legacySha256PasswordStillMatchesAndIsMarkedForUpgrade() {
        String legacy = PasswordHashUtil.legacySha256("sekai-password");

        assertTrue(PasswordHashUtil.isHashed(legacy));
        assertTrue(PasswordHashUtil.matches("sekai-password", legacy));
        assertFalse(PasswordHashUtil.matches("wrong-password", legacy));
        assertTrue(PasswordHashUtil.needsUpgrade(legacy));
    }

    @Test
    void bcryptHashDoesNotNeedUpgrade() {
        String hashed = PasswordHashUtil.hash("sekai-password");

        assertFalse(PasswordHashUtil.needsUpgrade(hashed));
    }
}
