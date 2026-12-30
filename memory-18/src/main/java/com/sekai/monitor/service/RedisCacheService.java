package com.sekai.monitor.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

@Slf4j
@Service
@RequiredArgsConstructor
public class RedisCacheService {

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    @Value("${monitor.cache.prefix:sekai:monitor:}")
    private String prefix;

    @Value("${monitor.cache.recent-events-limit:60}")
    private int recentEventsLimit;

    private final AtomicLong localHits = new AtomicLong(0);
    private final AtomicLong localMisses = new AtomicLong(0);
    private final AtomicLong localWrites = new AtomicLong(0);
    private final AtomicLong localEvictions = new AtomicLong(0);

    public String key(String suffix) {
        return prefix + suffix;
    }

    public <T> Optional<T> get(String suffix, Class<T> clazz) {
        try {
            String raw = redisTemplate.opsForValue().get(key(suffix));
            if (raw == null) {
                recordMetric("misses", localMisses);
                return Optional.empty();
            }
            recordMetric("hits", localHits);
            return Optional.of(objectMapper.readValue(raw, clazz));
        } catch (Exception e) {
            recordMetric("misses", localMisses);
            log.debug("Redis get fallback for {}: {}", suffix, e.getMessage());
            return Optional.empty();
        }
    }

    public <T> Optional<T> get(String suffix, TypeReference<T> typeRef) {
        try {
            String raw = redisTemplate.opsForValue().get(key(suffix));
            if (raw == null) {
                recordMetric("misses", localMisses);
                return Optional.empty();
            }
            recordMetric("hits", localHits);
            return Optional.of(objectMapper.readValue(raw, typeRef));
        } catch (Exception e) {
            recordMetric("misses", localMisses);
            log.debug("Redis get(TypeRef) fallback for {}: {}", suffix, e.getMessage());
            return Optional.empty();
        }
    }

    public void set(String suffix, Object value, long ttlSeconds) {
        try {
            String json = objectMapper.writeValueAsString(value);
            redisTemplate.opsForValue().set(key(suffix), json, Duration.ofSeconds(Math.max(1, ttlSeconds)));
            recordMetric("writes", localWrites);
        } catch (Exception e) {
            log.debug("Redis set skipped for {}: {}", suffix, e.getMessage());
        }
    }

    public void delete(String suffix) {
        try {
            Boolean deleted = redisTemplate.delete(key(suffix));
            if (Boolean.TRUE.equals(deleted)) {
                recordMetric("evictions", localEvictions);
            }
        } catch (Exception e) {
            log.debug("Redis delete skipped for {}: {}", suffix, e.getMessage());
        }
    }

    public long deleteByPattern(String suffixPattern) {
        try {
            Set<String> keys = redisTemplate.keys(key(suffixPattern));
            if (keys == null || keys.isEmpty()) {
                return 0;
            }
            Long removed = redisTemplate.delete(keys);
            long count = removed == null ? 0 : removed;
            if (count > 0) {
                localEvictions.addAndGet(count);
                try {
                    redisTemplate.opsForHash().increment(key("metrics:cache"), "evictions", count);
                } catch (Exception ignored) {
                }
            }
            return count;
        } catch (Exception e) {
            log.debug("Redis deleteByPattern skipped for {}: {}", suffixPattern, e.getMessage());
            return 0;
        }
    }

    public boolean tryAcquireCooldown(String suffix, long cooldownSeconds) {
        try {
            Boolean acquired = redisTemplate.opsForValue()
                    .setIfAbsent(key("cooldown:" + suffix), "1", Duration.ofSeconds(Math.max(1, cooldownSeconds)));
            return Boolean.TRUE.equals(acquired);
        } catch (Exception e) {
            return true;
        }
    }

    public void pushRecentEvent(Map<String, Object> event) {
        try {
            String listKey = key("stream:recent");
            String json = objectMapper.writeValueAsString(event);
            redisTemplate.opsForList().leftPush(listKey, json);
            redisTemplate.opsForList().trim(listKey, 0, Math.max(10, recentEventsLimit) - 1L);
            redisTemplate.expire(listKey, Duration.ofHours(12));
        } catch (Exception e) {
            log.debug("Redis pushRecentEvent skipped: {}", e.getMessage());
        }
    }

    public List<Map<String, Object>> getRecentEvents(int limit) {
        return getListItems("stream:recent", limit);
    }

    public void addSetMember(String suffix, String member) {
        try {
            redisTemplate.opsForSet().add(key(suffix), member);
        } catch (Exception e) {
            log.debug("Redis addSetMember skipped for {}: {}", suffix, e.getMessage());
        }
    }

    public Set<String> getSetMembers(String suffix) {
        try {
            Set<String> members = redisTemplate.opsForSet().members(key(suffix));
            return members == null ? Collections.emptySet() : members;
        } catch (Exception e) {
            log.debug("Redis getSetMembers fallback for {}: {}", suffix, e.getMessage());
            return Collections.emptySet();
        }
    }

    public void pushListItem(String suffix, Object item, int maxLen, long ttlHours) {
        try {
            String listKey = key(suffix);
            String json = objectMapper.writeValueAsString(item);
            redisTemplate.opsForList().leftPush(listKey, json);
            redisTemplate.opsForList().trim(listKey, 0, Math.max(1, maxLen) - 1L);
            redisTemplate.expire(listKey, Duration.ofHours(Math.max(1, ttlHours)));
        } catch (Exception e) {
            log.debug("Redis pushListItem skipped for {}: {}", suffix, e.getMessage());
        }
    }

    public List<Map<String, Object>> getListItems(String suffix, int limit) {
        try {
            String listKey = key(suffix);
            List<String> rawList = redisTemplate.opsForList().range(listKey, 0, Math.max(1, limit) - 1L);
            if (rawList == null || rawList.isEmpty()) {
                return Collections.emptyList();
            }
            List<Map<String, Object>> result = new ArrayList<>(rawList.size());
            for (String item : rawList) {
                try {
                    result.add(objectMapper.readValue(item, new TypeReference<>() {}));
                } catch (Exception ignored) {
                }
            }
            return result;
        } catch (Exception e) {
            log.debug("Redis getListItems fallback for {}: {}", suffix, e.getMessage());
            return Collections.emptyList();
        }
    }

    public void evictDashboardAndIssueCaches(Long issueId) {
        delete("dashboard:summary");
        delete("issues:active");
        if (issueId != null) {
            delete("issue:" + issueId);
        }
    }

    public void evictTargetCaches() {
        delete("dashboard:summary");
        delete("targets:all");
    }

    public long pingLatencyMs() {
        long start = System.nanoTime();
        String pong = redisTemplate.execute((RedisConnection conn) -> conn.ping());
        if (pong == null) {
            throw new IllegalStateException("Redis PING returned null");
        }
        return Math.max(1L, TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
    }

    public Map<String, Object> getCacheStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        try {
            long latency = pingLatencyMs();
            status.put("connected", true);
            status.put("pingLatencyMs", latency);

            Map<Object, Object> hash = redisTemplate.opsForHash().entries(key("metrics:cache"));
            long hits = parseLong(hash.get("hits"), localHits.get());
            long misses = parseLong(hash.get("misses"), localMisses.get());
            long writes = parseLong(hash.get("writes"), localWrites.get());
            long evictions = parseLong(hash.get("evictions"), localEvictions.get());
            long total = hits + misses;
            double hitRate = total == 0 ? 0.0 : Math.round((hits * 10000.0) / total) / 100.0;

            status.put("hits", hits);
            status.put("misses", misses);
            status.put("writes", writes);
            status.put("evictions", evictions);
            status.put("hitRatePercent", hitRate);

            Set<String> keys = redisTemplate.keys(prefix + "*");
            List<Map<String, Object>> keyEntries = new ArrayList<>();
            if (keys != null) {
                List<String> sorted = new ArrayList<>(keys);
                Collections.sort(sorted);
                for (String k : sorted) {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("key", k);
                    entry.put("ttlSeconds", redisTemplate.getExpire(k, TimeUnit.SECONDS));
                    entry.put("type", String.valueOf(redisTemplate.type(k)));
                    keyEntries.add(entry);
                }
            }
            status.put("keyCount", keyEntries.size());
            status.put("keys", keyEntries);
        } catch (Exception e) {
            status.put("connected", false);
            status.put("error", e.getMessage());
            status.put("hits", localHits.get());
            status.put("misses", localMisses.get());
            status.put("writes", localWrites.get());
            status.put("evictions", localEvictions.get());
            status.put("hitRatePercent", 0.0);
            status.put("keyCount", 0);
            status.put("keys", Collections.emptyList());
        }
        return status;
    }

    public long flushMonitorCache() {
        long removed = 0;
        removed += deleteByPattern("dashboard:*");
        removed += deleteByPattern("issues:*");
        removed += deleteByPattern("issue:*");
        removed += deleteByPattern("targets:*");
        return removed;
    }

    private void recordMetric(String field, AtomicLong fallback) {
        fallback.incrementAndGet();
        try {
            redisTemplate.opsForHash().increment(key("metrics:cache"), field, 1);
        } catch (Exception ignored) {
        }
    }

    private long parseLong(Object val, long defaultVal) {
        if (val == null) return defaultVal;
        try {
            return Long.parseLong(val.toString());
        } catch (NumberFormatException e) {
            return defaultVal;
        }
    }
}
