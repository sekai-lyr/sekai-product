package com.sekai.memory.book.util;

import org.junit.jupiter.api.Test;

import java.net.InetAddress;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RemoteUrlGuardTest {

    @Test
    void rejectsNonHttpSchemes() {
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("file:///etc/passwd"));
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("ftp://example.com/a.png"));
    }

    @Test
    void rejectsLoopbackAndPrivateHosts() {
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("http://127.0.0.1/a.png"));
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("http://localhost/a.png"));
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("http://10.0.0.8/a.png"));
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("http://192.168.1.10/a.png"));
        assertThrows(IllegalArgumentException.class, () -> RemoteUrlGuard.requirePublicHttpUrl("http://[::1]/a.png"));
    }

    @Test
    void acceptsPublicAddress() {
        assertEquals("http://8.8.8.8/a.png",
                RemoteUrlGuard.requirePublicHttpUrl("http://8.8.8.8/a.png").toString());
    }

    @Test
    void classifiesAddresses() throws Exception {
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("127.0.0.1")));
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("10.1.2.3")));
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("172.16.0.1")));
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("192.168.0.1")));
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("169.254.1.1")));
        assertFalse(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("::1")));
        assertTrue(RemoteUrlGuard.isPublicAddress(InetAddress.getByName("8.8.8.8")));
    }
}
