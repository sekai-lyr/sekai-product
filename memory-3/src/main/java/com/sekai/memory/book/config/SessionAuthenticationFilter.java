package com.sekai.memory.book.config;

import com.sekai.memory.book.model.User;
import com.sekai.memory.book.service.WebsiteOverviewService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * Bridges the legacy session attribute ({@code loginUser}) into Spring
 * Security's context, and replaces the former handwritten activity interceptor.
 */
public class SessionAuthenticationFilter extends OncePerRequestFilter {

    private static final long ACTIVITY_INTERVAL_MILLIS = 60_000L;

    private final WebsiteOverviewService overview;
    private final Long adminUserId;

    public SessionAuthenticationFilter(WebsiteOverviewService overview,
                                       @Value("${sekai.website.admin-user-id:3}") Long adminUserId) {
        this.overview = overview;
        this.adminUserId = adminUserId;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        if (path == null) {
            return true;
        }
        return path.startsWith("/css/")
                || path.startsWith("/js/")
                || path.startsWith("/images/")
                || path.startsWith("/uploads/")
                || path.equals("/sw.js")
                || path.equals("/manifest.webmanifest")
                || path.equals("/favicon.ico")
                || path.equals("/logout")
                || path.equals("/user/login");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute("loginUser") instanceof User user) {
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(user.getUserName(), null, authorities(user)));

            Long previous = (Long) session.getAttribute("overviewLastSeen");
            long now = System.currentTimeMillis();
            if (previous == null || now - previous >= ACTIVITY_INTERVAL_MILLIS) {
                overview.recordActivity(user.getId());
                session.setAttribute("overviewLastSeen", now);
            }
        }
        filterChain.doFilter(request, response);
    }

    private List<SimpleGrantedAuthority> authorities(User user) {
        List<SimpleGrantedAuthority> roles = new ArrayList<>();
        boolean admin = adminUserId != null && adminUserId.equals(user.getId());
        if (admin) {
            roles.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
        }
        if (admin || user.isPro()) {
            roles.add(new SimpleGrantedAuthority("ROLE_PRO"));
        } else {
            roles.add(new SimpleGrantedAuthority("ROLE_FREE"));
        }
        return roles;
    }
}
