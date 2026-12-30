package com.sekai.animevideo.config;

import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Set;

/**
 * Rejects proxy targets that could reach the local machine, private networks,
 * cloud metadata services or unusual ports.
 */
public final class ProxyTargetValidator {

    private static final Set<Integer> ALLOWED_PORTS = Set.of(80, 443, 8080, 8443);
    private static final String[] BLOCKED_HOST_SUFFIXES = {
            ".localhost", ".local", ".internal", ".home.arpa"
    };
    private static final String[] BLOCKED_HOSTS = {
            "localhost", "metadata", "metadata.google.internal", "instance-data",
            "host.docker.internal", "gateway.docker.internal"
    };

    private ProxyTargetValidator() {}

    public static void validate(String url) {
        if (url == null || url.isBlank()) {
            throw new IllegalArgumentException("Empty proxy target");
        }
        URI uri;
        try {
            uri = URI.create(url.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid proxy target", e);
        }
        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
            throw new IllegalArgumentException("Only http/https proxy targets are allowed");
        }
        if (uri.getUserInfo() != null) {
            throw new IllegalArgumentException("Credentials in proxy target are not allowed");
        }
        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new IllegalArgumentException("Proxy target has no host");
        }
        int port = uri.getPort();
        if (port != -1 && !ALLOWED_PORTS.contains(port)) {
            throw new IllegalArgumentException("Proxy target port is not allowed");
        }

        String normalized = host.toLowerCase();
        if (normalized.startsWith("[") && normalized.endsWith("]")) {
            normalized = normalized.substring(1, normalized.length() - 1);
        }
        for (String blocked : BLOCKED_HOSTS) {
            if (normalized.equals(blocked)) {
                throw new IllegalArgumentException("Proxy target host is blocked");
            }
        }
        for (String suffix : BLOCKED_HOST_SUFFIXES) {
            if (normalized.endsWith(suffix)) {
                throw new IllegalArgumentException("Proxy target host is blocked");
            }
        }
        if (isIpv4Literal(normalized)) {
            if (isBlockedIpv4(parseIpv4(normalized))) {
                throw new IllegalArgumentException("Private proxy target is blocked");
            }
        } else if (normalized.indexOf(':') >= 0) {
            // IPv6 literal (including IPv4-mapped forms such as ::ffff:127.0.0.1)
            try {
                if (isBlockedAddress(InetAddress.getByName(normalized))) {
                    throw new IllegalArgumentException("Private proxy target is blocked");
                }
            } catch (UnknownHostException ignored) {
                // Not a valid literal; SafeDns will handle it.
            }
        }
    }

    public static boolean isBlockedAddress(InetAddress address) {
        if (address == null) return true;
        if (address.isAnyLocalAddress() || address.isLoopbackAddress()
                || address.isLinkLocalAddress() || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return true;
        }
        byte[] bytes = address.getAddress();
        if (address instanceof Inet4Address) {
            return isBlockedIpv4(bytes);
        }
        if (bytes.length == 16) {
            if (isIpv4Mapped(bytes)) {
                byte[] ipv4 = new byte[] { bytes[12], bytes[13], bytes[14], bytes[15] };
                return isBlockedIpv4(ipv4);
            }
            // fc00::/7 unique local addresses
            if ((bytes[0] & 0xFE) == 0xFC) return true;
            // 2001:db8::/32 documentation range
            if ((bytes[0] & 0xFF) == 0x20 && (bytes[1] & 0xFF) == 0x01
                    && (bytes[2] & 0xFF) == 0x0D && (bytes[3] & 0xFF) == 0xB8) {
                return true;
            }
        }
        return false;
    }

    private static boolean isIpv4Mapped(byte[] bytes) {
        for (int i = 0; i < 10; i++) {
            if (bytes[i] != 0) return false;
        }
        return bytes[10] == (byte) 0xFF && bytes[11] == (byte) 0xFF;
    }

    private static boolean isIpv4Literal(String host) {
        String[] parts = host.split("\\.", -1);
        if (parts.length != 4) return false;
        for (String part : parts) {
            if (part.isEmpty() || part.length() > 3) return false;
            try {
                int value = Integer.parseInt(part);
                if (value < 0 || value > 255) return false;
            } catch (NumberFormatException e) {
                return false;
            }
        }
        return true;
    }

    private static byte[] parseIpv4(String host) {
        String[] parts = host.split("\\.");
        byte[] result = new byte[4];
        for (int i = 0; i < 4; i++) {
            result[i] = (byte) Integer.parseInt(parts[i]);
        }
        return result;
    }

    private static boolean isBlockedIpv4(byte[] b) {
        int a = b[0] & 0xFF;
        int c = b[1] & 0xFF;
        int d = b[2] & 0xFF;
        // 0.0.0.0/8, 10/8, 100.64/10, 127/8, 169.254/16, 172.16/12,
        // 192.0.0/24, 192.0.2/24, 192.168/16, 198.18/15, 198.51.100/24,
        // 203.0.113/24, 224/4 multicast, 240/4 reserved
        if (a == 0 || a == 10 || a == 127) return true;
        if (a == 100 && c >= 64 && c <= 127) return true;
        if (a == 169 && c == 254) return true;
        if (a == 172 && c >= 16 && c <= 31) return true;
        if (a == 192 && (c == 168 || (c == 0 && (d == 0 || d == 2)))) return true;
        if (a == 198 && (c == 18 || c == 19 || (c == 51 && d == 100))) return true;
        if (a == 203 && c == 0 && d == 113) return true;
        return a >= 224;
    }
}
