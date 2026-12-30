package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import com.example.demo.movie.ReminderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.ai.tool.annotation.Tool;

import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.*;

/** Explicit opt-in: these probes call real external services and create test reminders/media. */
@EnabledIfEnvironmentVariable(named = "SEKAI_LIVE_CHECKS", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
class LiveToolSmokeTest {
    @Autowired SpringAiTools tools;
    @Autowired ReminderRepository reminders;

    private static final String DOC_FIXTURE = "/uploads/audit-tool-fixture.txt";

    @Test
    void probeEveryRegisteredToolWithRealDependencies() throws Exception {
        Path output = Path.of("outputs/full-verification/root-tool-results.json");
        Files.createDirectories(output.getParent());
        Path fixture = Path.of("." + DOC_FIXTURE);
        Files.createDirectories(fixture.getParent());
        Files.writeString(fixture, "AUDIT 工具检测文档\n可用率 99.9%\n平均响应 18 毫秒\n");
        List<Map<String, Object>> results = new ArrayList<>();
        var executor = Executors.newFixedThreadPool(3);
        try {
            List<Future<Map<String, Object>>> pending = new ArrayList<>();
            for (Method method : SpringAiTools.class.getDeclaredMethods()) {
                Tool annotation = method.getAnnotation(Tool.class);
                if (annotation == null) continue;
                String name = annotation.name().isEmpty() ? method.getName() : annotation.name();
                String filter = System.getenv("SEKAI_LIVE_TOOL_FILTER");
                if (filter != null && !Set.of(filter.split(",")).contains(name)) continue;
                pending.add(executor.submit(() -> {
                    Map<String, Object> result = new LinkedHashMap<>();
                    result.put("tool", name);
                    long start = System.nanoTime();
                    UserContextHolder.setConversationId(name.equals("createCareReminder") ? "plant:verify-tools" : "anime:verify-tools");
                    try {
                        Object value = method.invoke(tools, arguments(name, method));
                        String text = value instanceof String s ? s : JSON.toJSONString(value);
                        result.put("transport", "RESPONDED");
                        result.put("result", text.length() > 5000 ? text.substring(0, 5000) : text);
                    } catch (Exception e) {
                        Throwable error = e.getCause() == null ? e : e.getCause();
                        result.put("transport", "ERROR");
                        result.put("result", String.valueOf(error.getMessage()));
                    } finally {
                        result.put("milliseconds", TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start));
                        UserContextHolder.clear();
                    }
                    synchronized (results) {
                        results.add(result);
                        Files.writeString(output, JSON.toJSONString(results));
                    }
                    return result;
                }));
            }
            for (Future<?> future : pending) future.get(8, TimeUnit.MINUTES);
        } finally {
            executor.shutdownNow();
            reminders.deleteAll(reminders.findAll().stream()
                    .filter(reminder -> Set.of("anime:verify-tools", "plant:verify-tools").contains(reminder.getConversationId()))
                    .toList());
            Files.deleteIfExists(fixture);
        }
    }

    private Object[] arguments(String name, Method method) {
        String date = LocalDate.now().plusDays(1).toString();
        Map<String, Object[]> cases = Map.ofEntries(
                Map.entry("analyzeFile", new Object[]{DOC_FIXTURE, "audit-tool-fixture.txt", "列出文档里的指标"}),
                Map.entry("generateImage", new Object[]{"简洁的蓝色天空与白云，无文字"}),
                Map.entry("synthesizeSpeech", new Object[]{"这是本地语音功能测试。"}),
                Map.entry("searchLocalKnowledge", new Object[]{"葬送的芙莉莲"}),
                Map.entry("getWeather", new Object[]{"上海"}),
                Map.entry("webSearch", new Object[]{"葬送的芙莉莲 官方网站"}),
                Map.entry("searchAnime", new Object[]{"Frieren", "tv", 1, 3}),
                Map.entry("searchAnimeMovie", new Object[]{"Suzume", 3}),
                Map.entry("getUpcomingMovies", new Object[]{3}),
                Map.entry("getRecentAnimeMovies", new Object[]{3}),
                Map.entry("listAnimeMoviesByYear", new Object[]{2026, 5}),
                Map.entry("getAnimeDetail", new Object[]{52991}),
                Map.entry("getSeasonAnime", new Object[]{2026, "fall"}),
                Map.entry("getTopAnime", new Object[]{"rating", 3}),
                Map.entry("searchAnimeCharacter", new Object[]{"Frieren", 1, 3}),
                Map.entry("getAnimeNews", new Object[]{1, 3}),
                Map.entry("searchNearbyTheater", new Object[]{"上海人民广场", "电影院"}),
                Map.entry("getLocationInfo", new Object[]{"上海人民广场"}),
                Map.entry("createAnimeReminder", new Object[]{"anime:verify-tools", "VERIFY 工具提醒", date, "12:00"}),
                Map.entry("createCareReminder", new Object[]{"VERIFY 护理提醒", date, "12:00"}),
                Map.entry("getDomesticMovieTicketLinks", new Object[]{"铃芽之旅"}),
                Map.entry("getAnimeAiringSchedule", new Object[]{LocalDate.now().toString(), 3}),
                Map.entry("getAnimeWatchLinks", new Object[]{"葬送的芙莉莲"}),
                Map.entry("getAnimeRelations", new Object[]{"Frieren"}),
                Map.entry("getAnimeRecommendations", new Object[]{"Frieren", 3}),
                Map.entry("recommendAnimeRestaurants", new Object[]{"上海人民广场", "拉面"}),
                Map.entry("searchAnimeEventsChina", new Object[]{"上海", "漫展"}),
                Map.entry("recommendAnimeMerchandise", new Object[]{"芙莉莲", "徽章"}),
                Map.entry("planAnimeEventTrip", new Object[]{"上海", "国家会展中心", date}),
                Map.entry("recommendGamesFromAnime", new Object[]{"Frieren", "PC"}));
        Object[] values = cases.get(name);
        if (values == null && method.getParameterCount() == 0) return new Object[0];
        if (values == null) throw new IllegalArgumentException("No live fixture for " + name);
        return values;
    }
}
