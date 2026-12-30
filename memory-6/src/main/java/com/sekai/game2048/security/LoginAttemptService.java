package com.sekai.game2048.security;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class LoginAttemptService {

    private static final int MAX_USER_ATTEMPTS = 5;
    private static final int MAX_IP_ATTEMPTS = 20;
    private static final long WINDOW_MS = 15 * 60 * 1000L;
    private static final long LOCK_MS = 15 * 60 * 1000L;
    private static final int PURGE_EVERY = 256;

    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();
    private final AtomicInteger operations = new AtomicInteger();

    public boolean isBlocked(String userKey, String ipKey) {
        return isBlocked(userKey) || isBlocked(ipKey);
    }

    public boolean isBlocked(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null) {
            return false;
        }
        long now = System.currentTimeMillis();
        if (attempt.lockedUntil() > now) {
            return true;
        }
        if (now - attempt.windowStart() > WINDOW_MS) {
            attempts.remove(key, attempt);
        }
        return false;
    }

    public void recordFailure(String key, int maxAttempts) {
        long now = System.currentTimeMillis();
        attempts.compute(key, (ignored, current) -> {
            if (current == null || now - current.windowStart() > WINDOW_MS) {
                return new Attempt(1, now, 0L);
            }
            int count = current.count() + 1;
            long lockedUntil = count >= maxAttempts ? now + LOCK_MS : current.lockedUntil();
            return new Attempt(count, current.windowStart(), lockedUntil);
        });
        if (operations.incrementAndGet() % PURGE_EVERY == 0) {
            attempts.entrySet().removeIf(entry -> {
                Attempt attempt = entry.getValue();
                return attempt.lockedUntil() <= now && now - attempt.windowStart() > WINDOW_MS;
            });
        }
    }

    public void recordFailure(String userKey, String ipKey) {
        recordFailure(userKey, MAX_USER_ATTEMPTS);
        recordFailure(ipKey, MAX_IP_ATTEMPTS);
    }

    public void reset(String userKey, String ipKey) {
        attempts.remove(userKey);
        attempts.remove(ipKey);
    }

    public long retryAfterSeconds(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null) {
            return 0L;
        }
        long remaining = attempt.lockedUntil() - System.currentTimeMillis();
        return remaining <= 0 ? 0L : Math.max(1L, remaining / 1000L);
    }

    public long retryAfterSeconds(String userKey, String ipKey) {
        return Math.max(retryAfterSeconds(userKey), retryAfterSeconds(ipKey));
    }

    private record Attempt(int count, long windowStart, long lockedUntil) {
    }
}
