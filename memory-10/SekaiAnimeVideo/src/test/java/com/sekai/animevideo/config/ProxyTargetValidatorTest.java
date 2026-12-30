package com.sekai.animevideo.config;

import org.junit.jupiter.api.Test;

import java.net.InetAddress;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProxyTargetValidatorTest {

    @Test
    void acceptsPublicHttpTargets() {
        ProxyTargetValidator.validate("https://www.fankuhub.com/path?q=1");
        ProxyTargetValidator.validate("http://8.8.8.8/");
    }

    @Test
    void rejectsInternalAndUnusualTargets() {
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://127.0.0.1/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://localhost:8080/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://169.254.169.254/latest/meta-data/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://10.0.0.1/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://192.168.1.1/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://[::1]/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://[::ffff:127.0.0.1]/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("file:///etc/passwd"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://example.com:22/"));
        assertThrows(IllegalArgumentException.class, () -> ProxyTargetValidator.validate("http://user:pass@example.com/"));
    }

    @Test
    void blocksPrivateAddressesFromDns() throws Exception {
        assertTrue(ProxyTargetValidator.isBlockedAddress(InetAddress.getByName("127.0.0.1")));
        assertTrue(ProxyTargetValidator.isBlockedAddress(InetAddress.getByName("10.1.2.3")));
        assertTrue(ProxyTargetValidator.isBlockedAddress(InetAddress.getByName("169.254.169.254")));
        assertFalse(ProxyTargetValidator.isBlockedAddress(InetAddress.getByName("8.8.8.8")));
    }
}
