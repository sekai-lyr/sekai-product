package com.sekai.sekai_form.util;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class PasswordHashUtilTest {
    @Test void newHashesAreSaltedAndVerifiable() {
        String first = PasswordHashUtil.hash("correct horse");
        String second = PasswordHashUtil.hash("correct horse");
        assertNotEquals(first, second);
        assertTrue(first.startsWith("pbkdf2-sha256$"));
        assertTrue(PasswordHashUtil.verify("correct horse", first));
        assertFalse(PasswordHashUtil.verify("wrong horse", first));
        assertFalse(PasswordHashUtil.needsUpgrade(first));
    }

    @Test void legacySha256HashesRemainVerifiableAndAreFlaggedForUpgrade() throws Exception {
        String legacy = Base64.getEncoder().encodeToString(
                MessageDigest.getInstance("SHA-256").digest("legacy-password".getBytes(StandardCharsets.UTF_8)));
        assertTrue(PasswordHashUtil.verify("legacy-password", legacy));
        assertFalse(PasswordHashUtil.verify("other", legacy));
        assertTrue(PasswordHashUtil.needsUpgrade(legacy));
    }
}
