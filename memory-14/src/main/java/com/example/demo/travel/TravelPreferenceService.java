package com.example.demo.travel;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

/** 长期偏好与会话临时条件分开，只接受当前登录用户的明确保存或删除操作。 */
@Service
@RequiredArgsConstructor
public class TravelPreferenceService {
    private final JdbcTemplate jdbc;
    public static final Set<String> FIELDS = Set.of("clothingStyle", "temperatureSensitivity", "cuisinePreferences",
            "dietaryRestrictions", "foodBudgetPerPerson", "hotelBudgetPerNight", "roomPreferences",
            "preferredArea", "transportMode", "accessibilityNeeds");

    @PostConstruct
    void initialize() throws Exception {
        jdbc.execute(new ClassPathResource("db/travel_preferences.sql").getContentAsString(StandardCharsets.UTF_8));
    }

    public Map<String, String> get(String owner) {
        TravelPlanningService.requireOwner(owner);
        Map<String, String> result = new LinkedHashMap<>();
        jdbc.query("SELECT preference_key, preference_value FROM travel_preference WHERE owner_name=? ORDER BY preference_key",
                (org.springframework.jdbc.core.RowCallbackHandler) rs -> result.put(rs.getString(1), rs.getString(2)), owner);
        return result;
    }

    @org.springframework.transaction.annotation.Transactional
    public Map<String, String> update(String owner, Map<String, String> changes) {
        TravelPlanningService.requireOwner(owner);
        if (changes == null || changes.isEmpty()) throw new IllegalArgumentException("请提供需要修改的偏好");
        for (var entry : changes.entrySet()) {
            checkKey(entry.getKey());
            if (entry.getValue() != null && entry.getValue().length() > 500)
                throw new IllegalArgumentException("单项偏好不能超过500字");
        }
        for (var entry : changes.entrySet()) {
            String value = entry.getValue();
            if (value == null || value.isBlank()) {
                jdbc.update("DELETE FROM travel_preference WHERE owner_name=? AND preference_key=?", owner, entry.getKey());
            } else {
                jdbc.update("INSERT INTO travel_preference(owner_name,preference_key,preference_value,updated_at) VALUES(?,?,?,?) "
                                + "ON DUPLICATE KEY UPDATE preference_value=VALUES(preference_value),updated_at=VALUES(updated_at)",
                        owner, entry.getKey(), value.trim(), LocalDateTime.now(ZoneId.of("Asia/Shanghai")));
            }
        }
        return get(owner);
    }

    @org.springframework.transaction.annotation.Transactional
    public Map<String, String> delete(String owner, List<String> keys) {
        TravelPlanningService.requireOwner(owner);
        if (keys == null || keys.isEmpty()) throw new IllegalArgumentException("请指定要删除的偏好，全部删除使用[ALL]");
        if (keys.equals(List.of("ALL"))) jdbc.update("DELETE FROM travel_preference WHERE owner_name=?", owner);
        else {
            keys.forEach(TravelPreferenceService::checkKey);
            keys.forEach(key -> jdbc.update("DELETE FROM travel_preference WHERE owner_name=? AND preference_key=?", owner, key));
        }
        return get(owner);
    }

    private static void checkKey(String key) {
        if (key == null || !FIELDS.contains(key)) throw new IllegalArgumentException("不支持的偏好字段：" + key);
    }
}
