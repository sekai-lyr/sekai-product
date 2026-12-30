package com.sekai.picture.service;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Small in-memory throttler for the login form. A key (client address + login
 * name) is locked for a while after too many failures in a sliding window.
 * This is intentionally dependency-free; a distributed deployment would swap
 * this for a shared store such as Redis.
 */
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration WINDOW = Duration.ofMinutes(10);
    private static final Duration LOCK = Duration.ofMinutes(10);

    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null) {
            return false;
        }
        return attempt.lockedUntil() != null && Instant.now().isBefore(attempt.lockedUntil());
    }

    public void recordFailure(String key) {
        Instant now = Instant.now();
        attempts.compute(key, (ignored, existing) -> {
            if (existing == null || now.isAfter(existing.windowStart().plus(WINDOW))) {
                return new Attempt(1, now, null);
            }
            int failures = existing.failures() + 1;
            Instant lockedUntil = failures >= MAX_FAILURES ? now.plus(LOCK) : null;
            return new Attempt(failures, existing.windowStart(), lockedUntil);
        });
    }

    public void reset(String key) {
        attempts.remove(key);
    }

    public int maxFailures() {
        return MAX_FAILURES;
    }

    public Duration lockDuration() {
        return LOCK;
    }

    private record Attempt(int failures, Instant windowStart, Instant lockedUntil) {
    }
}
