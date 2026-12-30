package com.sekai.animevideo.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Set;

@Component
public class CsrfInterceptor implements HandlerInterceptor {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");
    private static final String[] PROXY_PREFIXES = {
            "/proxy/", "/direct/", "/_nuxt/", "/_next/"
    };

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws Exception {
        String method = request.getMethod().toUpperCase();
        if (SAFE_METHODS.contains(method)) {
            return true;
        }
        String path = request.getRequestURI();
        for (String prefix : PROXY_PREFIXES) {
            if (path.startsWith(prefix)) {
                return true;
            }
        }

        String token = request.getParameter("_csrf");
        if (token == null || token.isBlank()) {
            token = request.getHeader("X-CSRF-Token");
        }
        HttpSession session = request.getSession(false);
        if (!CsrfTokenUtil.isValid(session, token)) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Invalid CSRF token");
            return false;
        }
        return true;
    }
}
