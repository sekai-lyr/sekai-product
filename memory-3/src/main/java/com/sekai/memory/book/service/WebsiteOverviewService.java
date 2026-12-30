package com.sekai.memory.book.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class WebsiteOverviewService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    private final JdbcTemplate jdbc;

    public WebsiteOverviewService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void recordLogin(Long userId) {
        long now = System.currentTimeMillis();
        jdbc.update("""
                INSERT INTO sekai_memory_book_login_daily(user_id, login_day, login_count, last_login_ms, last_seen_ms)
                VALUES (?, ?, 1, ?, ?)
                ON DUPLICATE KEY UPDATE login_count=login_count+1, last_login_ms=VALUES(last_login_ms),
                    last_seen_ms=VALUES(last_seen_ms)
                """, userId, Date.valueOf(LocalDate.now(ZONE)), now, now);
    }

    public void recordActivity(Long userId) {
        jdbc.update("""
                INSERT INTO sekai_memory_book_login_daily(user_id, login_day, login_count, last_seen_ms)
                VALUES (?, ?, 0, ?)
                ON DUPLICATE KEY UPDATE last_seen_ms=VALUES(last_seen_ms)
                """, userId, Date.valueOf(LocalDate.now(ZONE)), System.currentTimeMillis());
    }

    public record Trend(String day, long users, long logins, int percent) {}
    public record RecentUser(String username, String nickname, String lastLogin, long logins) {}
    public record Overview(long registered, long totalLoginUsers, long todayUsers, long todayLogins,
                           long recentActive, long active7Days, List<Trend> trend, List<RecentUser> recent) {}

    public Overview overview() {
        LocalDate today = LocalDate.now(ZONE);
        List<Map<String, Object>> days = jdbc.queryForList("""
                SELECT login_day, COUNT(*) AS users, SUM(login_count) AS logins
                FROM sekai_memory_book_login_daily WHERE login_day>=? AND login_day<=? AND login_count>0
                GROUP BY login_day ORDER BY login_day
                """, Date.valueOf(today.minusDays(6)), Date.valueOf(today));
        long peak = days.stream().mapToLong(row -> ((Number) row.get("users")).longValue()).max().orElse(1);
        List<Trend> trend = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            String day = today.minusDays(i).toString();
            Map<String, Object> row = days.stream().filter(item -> item.get("login_day").toString().equals(day))
                    .findFirst().orElse(Map.of("users", 0, "logins", 0));
            long users = ((Number) row.get("users")).longValue();
            trend.add(new Trend(day, users, ((Number) row.get("logins")).longValue(),
                    peak == 0 ? 0 : (int) (users * 100 / peak)));
        }
        List<RecentUser> recent = jdbc.query("""
                SELECT u.username, u.nickname, MAX(d.last_login_ms) AS last_login, SUM(d.login_count) AS logins
                FROM sekai_memory_book_login_daily d JOIN sekai_memory_book_user u ON u.id=d.user_id
                WHERE d.login_count>0 GROUP BY u.id, u.username, u.nickname
                ORDER BY last_login DESC, u.id DESC LIMIT 20
                """, (row, index) -> new RecentUser(row.getString("username"), row.getString("nickname"),
                java.time.Instant.ofEpochMilli(row.getLong("last_login")).atZone(ZONE)
                        .format(java.time.format.DateTimeFormatter.ofPattern("MM-dd HH:mm:ss")), row.getLong("logins")));
        return new Overview(count("SELECT COUNT(*) FROM sekai_memory_book_user"),
                count("SELECT COUNT(DISTINCT user_id) FROM sekai_memory_book_login_daily WHERE login_count>0"),
                count("SELECT COUNT(*) FROM sekai_memory_book_login_daily WHERE login_day=? AND login_count>0", Date.valueOf(today)),
                count("SELECT COALESCE(SUM(login_count),0) FROM sekai_memory_book_login_daily WHERE login_day=?", Date.valueOf(today)),
                count("SELECT COUNT(DISTINCT user_id) FROM sekai_memory_book_login_daily WHERE last_seen_ms>?", System.currentTimeMillis() - 300000),
                count("SELECT COUNT(DISTINCT user_id) FROM sekai_memory_book_login_daily WHERE login_day>=? AND login_count>0", Date.valueOf(today.minusDays(6))),
                trend, recent);
    }

    private long count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0 : value;
    }
}
