package com.sekai.animevideo.config;

import jakarta.servlet.http.HttpSession;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

public final class CsrfTokenUtil {

    public static final String SESSION_KEY = "SEKAI_CSRF_TOKEN";
    private static final SecureRandom RANDOM = new SecureRandom();

    private CsrfTokenUtil() {}

    public static String getOrCreate(HttpSession session) {
        Object existing = session.getAttribute(SESSION_KEY);
        if (existing instanceof String token && !token.isBlank()) {
            return token;
        }
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        session.setAttribute(SESSION_KEY, token);
        return token;
    }

    public static boolean isValid(HttpSession session, String token) {
        if (session == null || token == null) return false;
        Object expected = session.getAttribute(SESSION_KEY);
        if (!(expected instanceof String expectedToken) || expectedToken.isBlank()) {
            return false;
        }
        return MessageDigest.isEqual(
                expectedToken.getBytes(StandardCharsets.UTF_8),
                token.getBytes(StandardCharsets.UTF_8)
        );
    }
}
