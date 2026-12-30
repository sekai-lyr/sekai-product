package com.sekai.game2048.security;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RequestRateLimiter {

    private final Map<String, Deque<Long>> events = new ConcurrentHashMap<>();

    public synchronized boolean tryAcquire(String key, int maxEvents, long windowMs, long minGapMs) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = events.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        while (!timestamps.isEmpty() && now - timestamps.peekFirst() > windowMs) {
            timestamps.pollFirst();
        }
        if (!timestamps.isEmpty() && now - timestamps.peekLast() < minGapMs) {
            return false;
        }
        if (timestamps.size() >= maxEvents) {
            return false;
        }
        timestamps.addLast(now);
        return true;
    }

    public synchronized void clear(String key) {
        events.remove(key);
    }
}
