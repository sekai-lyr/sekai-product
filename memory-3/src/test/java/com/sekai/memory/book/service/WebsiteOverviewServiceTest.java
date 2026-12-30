package com.sekai.memory.book.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

class WebsiteOverviewServiceTest {
    private JdbcTemplate jdbc;
    private WebsiteOverviewService service;

    @BeforeEach
    void setup() {
        jdbc = new JdbcTemplate(new DriverManagerDataSource("jdbc:h2:mem:" + UUID.randomUUID()
                + ";MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1", "sa", ""));
        jdbc.execute("CREATE TABLE sekai_memory_book_user(id BIGINT PRIMARY KEY, username VARCHAR(50), nickname VARCHAR(50))");
        jdbc.update("INSERT INTO sekai_memory_book_user VALUES (3, 'sekai', '站长'), (4, 'visitor', '旅人')");
        service = new WebsiteOverviewService(jdbc);
        jdbc.execute("""
                CREATE TABLE IF NOT EXISTS sekai_memory_book_login_daily (
                    user_id BIGINT NOT NULL,
                    login_day DATE NOT NULL,
                    login_count INT NOT NULL DEFAULT 0,
                    last_login_ms BIGINT,
                    last_seen_ms BIGINT NOT NULL,
                    PRIMARY KEY (user_id, login_day)
                )
                """);
    }

    @Test
    void repeatedLoginsCountAttemptsButDeduplicateAccounts() {
        service.recordLogin(3L);
        service.recordLogin(3L);
        service.recordLogin(4L);
        var result = service.overview();
        assertEquals(2, result.registered());
        assertEquals(2, result.todayUsers());
        assertEquals(3, result.todayLogins());
        assertEquals(2, result.totalLoginUsers());
        assertEquals(2, result.active7Days());
        assertEquals(2, result.recentActive());
        assertEquals(7, result.trend().size());
        assertEquals(2, result.trend().get(6).users());
        assertEquals(3, result.trend().get(6).logins());
        assertEquals(100, result.trend().get(6).percent());
        assertEquals(2, result.recent().size());
    }

    @Test
    void activityWithoutNewLoginDoesNotInventLoginHistory() {
        service.recordActivity(3L);
        service.recordActivity(3L);
        var result = service.overview();
        assertEquals(1, result.recentActive());
        assertEquals(0, result.todayUsers());
        assertEquals(0, result.todayLogins());
        assertEquals(0, result.totalLoginUsers());
        assertEquals(0, result.recent().size());
    }

    @Test
    void olderLoginsRemainInTotalsButNotTodayOrActiveWindow() {
        LocalDate oldDay = LocalDate.now(ZoneId.of("Asia/Shanghai")).minusDays(8);
        jdbc.update("INSERT INTO sekai_memory_book_login_daily VALUES (?, ?, ?, ?, ?)",
                3L, Date.valueOf(oldDay), 2, 1L, 1L);
        var result = service.overview();
        assertEquals(1, result.totalLoginUsers());
        assertEquals(0, result.todayUsers());
        assertEquals(0, result.active7Days());
        assertEquals(0, result.recentActive());
        assertEquals(2, result.recent().getFirst().logins());
    }
}
