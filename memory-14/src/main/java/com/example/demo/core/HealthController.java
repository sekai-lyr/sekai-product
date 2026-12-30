package com.example.demo.core;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 运行状态检查端点。
 *
 * <p>不引入 spring-boot-starter-actuator，避免额外依赖；直接暴露：
 * <ul>
 *   <li>应用自身状态与激活的 profile</li>
 *   <li>MySQL / RDS 连通性（驱动层 isValid）</li>
 *   <li>Redis / DCS 连通性（PING）</li>
 * </ul>
 *
 * <p>用于：华为云 ECS 部署后的验收、容器健康探针、决赛评审复现材料中的"可运行"证明。
 * 访问：GET /api/health
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    private static final Logger logger = LoggerFactory.getLogger(HealthController.class);

    private final DataSource dataSource;
    private final StringRedisTemplate redisTemplate;

    @Value("${spring.application.name:anime-ai}")
    private String appName;

    @Value("${server.port:8094}")
    private String serverPort;

    @Value("${spring.profiles.active:default}")
    private String activeProfiles;

    public HealthController(DataSource dataSource, StringRedisTemplate redisTemplate) {
        this.dataSource = dataSource;
        this.redisTemplate = redisTemplate;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "UP");
        body.put("app", appName);
        body.put("profiles", activeProfiles);
        body.put("port", serverPort);
        body.put("time", Instant.now().toString());

        Map<String, Object> components = new LinkedHashMap<>();
        boolean dbUp = checkDatabase(components);
        boolean redisUp = checkRedis(components);
        body.put("components", components);

        if (!dbUp) {
            // 数据库不可用时应用无法提供正常服务，返回 503，便于负载均衡/探针摘除
            body.put("status", "DOWN");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(body);
        }
        if (!redisUp) {
            // Redis 不可用时应用降级到内存缓存，仍可服务，故只标记 DEGRADED
            body.put("status", "DEGRADED");
        }
        return ResponseEntity.ok(body);
    }

    private boolean checkDatabase(Map<String, Object> components) {
        Map<String, Object> db = new LinkedHashMap<>();
        long start = System.currentTimeMillis();
        try (Connection connection = dataSource.getConnection()) {
            boolean valid = connection.isValid(2);
            db.put("status", valid ? "UP" : "DOWN");
            db.put("database", connection.getCatalog());
            db.put("latencyMs", System.currentTimeMillis() - start);
            components.put("mysql", db);
            return valid;
        } catch (Exception e) {
            db.put("status", "DOWN");
            db.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            db.put("latencyMs", System.currentTimeMillis() - start);
            components.put("mysql", db);
            logger.warn("Health check: MySQL unavailable - {}", e.getMessage());
            return false;
        }
    }

    private boolean checkRedis(Map<String, Object> components) {
        Map<String, Object> redis = new LinkedHashMap<>();
        long start = System.currentTimeMillis();
        try (RedisConnection connection = redisTemplate.getConnectionFactory().getConnection()) {
            String pong = connection.ping();
            redis.put("status", "UP");
            redis.put("ping", pong);
            redis.put("latencyMs", System.currentTimeMillis() - start);
            components.put("redis", redis);
            return true;
        } catch (Exception e) {
            redis.put("status", "DOWN");
            redis.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
            redis.put("latencyMs", System.currentTimeMillis() - start);
            components.put("redis", redis);
            logger.warn("Health check: Redis unavailable - {}", e.getMessage());
            return false;
        }
    }
}
