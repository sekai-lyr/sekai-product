package com.sekai.picture.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Locale;
import java.util.Set;

/**
 * Session-backed CSRF protection for the server-rendered forms and the upload
 * JSON endpoint. A random token is stored in the session and must be echoed by
 * mutating requests either as the {@code _csrf} parameter or the
 * {@code X-CSRF-Token} header. Static assets are skipped so browsing pages does
 * not allocate sessions for them.
 */
@Component
public class CsrfFilter extends OncePerRequestFilter {

    public static final String SESSION_ATTRIBUTE = CsrfFilter.class.getName() + ".TOKEN";
    public static final String REQUEST_ATTRIBUTE = "_csrf";
    public static final String PARAMETER = "_csrf";
    public static final String HEADER = "X-CSRF-Token";

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");
    private static final Set<String> SKIP_PREFIXES = Set.of(
            "/css/", "/js/", "/images/", "/favicon.ico", "/webjars/",
            "/media/", "/download/", "/uploads/", "/wallpaper-image/");
    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path != null && SKIP_PREFIXES.stream().anyMatch(path::startsWith);
    }

    @Override
    protected boolean shouldNotFilterErrorDispatch() {
        return true;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String method = request.getMethod();
        if (SAFE_METHODS.contains(method)) {
            String token = ensureToken(request.getSession(true));
            request.setAttribute(REQUEST_ATTRIBUTE, token);
            chain.doFilter(request, response);
            return;
        }

        HttpSession session = request.getSession(false);
        String expected = session == null ? null : (String) session.getAttribute(SESSION_ATTRIBUTE);
        if (expected != null) {
            request.setAttribute(REQUEST_ATTRIBUTE, expected);
        }
        String provided = providedToken(request);
        if (expected == null || provided == null || !constantTimeEquals(expected, provided)) {
            deny(request, response);
            return;
        }
        chain.doFilter(request, response);
    }

    private String providedToken(HttpServletRequest request) {
        String provided = request.getHeader(HEADER);
        if (hasText(provided)) {
            return provided;
        }
        // Read the query string without triggering body parsing, which matters for uploads.
        provided = queryToken(request.getQueryString());
        if (hasText(provided)) {
            return provided;
        }
        String contentType = request.getContentType();
        if (contentType != null && contentType.toLowerCase(Locale.ROOT).startsWith("multipart/")) {
            return multipartToken(request);
        }
        return request.getParameter(PARAMETER);
    }

    private String queryToken(String query) {
        if (query == null || query.isEmpty()) {
            return null;
        }
        for (String pair : query.split("&")) {
            int equals = pair.indexOf('=');
            if (equals <= 0) {
                continue;
            }
            try {
                String key = URLDecoder.decode(pair.substring(0, equals), StandardCharsets.UTF_8);
                if (PARAMETER.equals(key)) {
                    return URLDecoder.decode(pair.substring(equals + 1), StandardCharsets.UTF_8);
                }
            } catch (IllegalArgumentException ignored) {
                // Ignore malformed pairs; validation will simply fail closed.
            }
        }
        return null;
    }

    private String multipartToken(HttpServletRequest request) {
        try {
            for (var part : request.getParts()) {
                if (PARAMETER.equals(part.getName())) {
                    try (var input = part.getInputStream()) {
                        return new String(input.readAllBytes(), StandardCharsets.UTF_8).trim();
                    }
                }
            }
        } catch (Exception ignored) {
            // Oversized or malformed multipart bodies fall through to rejection.
        }
        return null;
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String ensureToken(HttpSession session) {
        Object existing = session.getAttribute(SESSION_ATTRIBUTE);
        if (existing instanceof String token && !token.isBlank()) {
            return token;
        }
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        session.setAttribute(SESSION_ATTRIBUTE, token);
        return token;
    }

    private void deny(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setHeader("Cache-Control", "no-store");
        String path = request.getRequestURI();
        if (path != null && path.startsWith("/api/")) {
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"isSuccess\":false,\"code\":\"403\",\"message\":\"安全校验失败，请刷新页面后重试\"}");
        } else {
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("安全校验失败，请刷新页面后重试");
        }
    }

    private boolean constantTimeEquals(String expected, String provided) {
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8));
    }
}
