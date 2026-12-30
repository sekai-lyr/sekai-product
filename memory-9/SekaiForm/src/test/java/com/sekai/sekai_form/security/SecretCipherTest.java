package com.sekai.sekai_form.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SecretCipherTest {
    @Test void configuredKeyRoundTripsAndLegacyPlaintextPassesThrough() {
        SecretCipher cipher = new SecretCipher("unit-test-key");
        cipher.init();
        String encrypted = cipher.encrypt("sk-provider-secret");
        assertTrue(cipher.isEncrypted(encrypted));
        assertFalse(encrypted.contains("sk-provider-secret"));
        assertEquals("sk-provider-secret", cipher.decrypt(encrypted));
        assertEquals("legacy-plain", cipher.decrypt("legacy-plain"));
        assertEquals(encrypted, cipher.encrypt(encrypted));
        assertNull(cipher.encrypt(null));
    }
}
