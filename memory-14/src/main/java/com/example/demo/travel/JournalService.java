package com.example.demo.travel;

import com.example.demo.chat.LlmService;
import com.example.demo.web.Result;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 旅行日记的读写与文案草稿。
 *
 * <p>正文结构（payload）由前端排版器生成，后端只存不改，避免两边各维护一套版式。
 * 唯一需要「算」的是每日文案：优先调用已有的大模型，失败或无 Key 时退化为
 * 事实型占位文案（真实存在的日期 / 地点 / 张数 + 一句留白提示），
 * 不编造旅途细节。
 */
@Service
public class JournalService {

    private static final Logger log = LoggerFactory.getLogger(JournalService.class);

    /** 单本日记的 JSON 上限，约 400 张图的引用信息。 */
    private static final int MAX_PAYLOAD_CHARS = 1_500_000;
    private static final int MAX_DAYS = 10;

    private final TravelJournalRepository repository;
    private final ObjectMapper mapper;
    private final LlmService llmService;

    public JournalService(TravelJournalRepository repository, ObjectMapper mapper, LlmService llmService) {
        this.repository = repository;
        this.mapper = mapper;
        this.llmService = llmService;
    }

    public Result<List<Map<String, Object>>> list(String userId) {
        List<Map<String, Object>> data = repository.findByUserIdOrderByUpdatedTimeDesc(userId)
                .stream().map(this::summary).toList();
        return Result.success(data);
    }

    public Result<Map<String, Object>> detail(Long id, String userId) {
        TravelJournal journal = owned(id, userId);
        Map<String, Object> row = summary(journal);
        row.put("payload", readPayload(journal.getPayload()));
        return Result.success(row);
    }

    public Result<Map<String, Object>> save(Map<String, Object> body, String userId) {
        Long id = number(body.get("id"));
        TravelJournal journal = id == null ? new TravelJournal() : owned(id, userId);
        journal.setUserId(userId);

        String title = text(body.get("title"));
        if (title.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请给这本日记起个标题");
        }
        journal.setTitle(cut(title, 160));

        Object rawPayload = body.get("payload");
        if (rawPayload == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "日记内容为空");
        }
        String payload;
        try {
            payload = rawPayload instanceof String s ? s : mapper.writeValueAsString(rawPayload);
        } catch (Exception error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "日记内容格式不正确");
        }
        if (payload.length() > MAX_PAYLOAD_CHARS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "日记内容过大，请减少照片数量");
        }
        journal.setPayload(payload);

        JsonNode root = readPayload(payload);
        journal.setLocation(cut(text(body.get("location")), 160));
        journal.setCompanions(cut(text(body.get("companions")), 120));
        journal.setCoverImage(cut(firstPhoto(root), 500));
        journal.setPhotoCount(countPhotos(root));
        journal.setStartDate(date(body.get("startDate"), root.path("startDate").asText(null)));
        journal.setEndDate(date(body.get("endDate"), root.path("endDate").asText(null)));

        TravelJournal saved = repository.save(journal);
        log.info("保存旅行日记 user={} id={} title={} 照片={} 天={}",
                userId, saved.getId(), saved.getTitle(), saved.getPhotoCount(), countDays(root));
        return Result.success(summary(saved));
    }

    public Result<String> delete(Long id, String userId) {
        repository.delete(owned(id, userId));
        return Result.success("已删除");
    }

    /**
     * 生成每日文案草稿。
     *
     * <p>入参：{ title, location, startDate, companions, tone, days:[{date, photoCount}] }。
     * 返回：{ ai: true|false, days:[{title, lead, texts:[...], note}] }。
     * ai=false 表示大模型不可用，返回的是事实型占位文案。
     */
    public Result<Map<String, Object>> draft(Map<String, Object> body) {
        String location = cut(text(body.get("location")), 40);
        String title = cut(text(body.get("title")), 40);
        String companions = cut(text(body.get("companions")), 20);
        String tone = cut(text(body.get("tone")), 12);
        List<Map<String, Object>> days = normalizeDays(body.get("days"));

        Map<String, Object> data = new LinkedHashMap<>();
        List<Map<String, Object>> generated = null;
        try {
            generated = askModel(title, location, companions, tone, days);
        } catch (Exception error) {
            log.info("日记文案生成降级为模板 原因={}", error.toString());
        }
        boolean ai = generated != null && generated.size() == days.size();
        data.put("ai", ai);
        data.put("days", ai ? generated : templateDays(location, days));
        return Result.success(data);
    }

    /* ==================== 大模型 ==================== */

    private List<Map<String, Object>> askModel(String title, String location, String companions,
                                               String tone, List<Map<String, Object>> days) throws Exception {
        StringBuilder plan = new StringBuilder();
        for (int i = 0; i < days.size(); i++) {
            Map<String, Object> day = days.get(i);
            plan.append("第").append(i + 1).append("天 ")
                    .append(text(day.get("date"))).append("，")
                    .append(day.get("photoCount")).append(" 张照片\n");
        }
        String style = tone.isBlank() ? "克制、具体、少形容词" : tone;
        String system = "你是中文旅行随笔编辑。只输出 JSON，不要解释、不要 Markdown。";
        String user = """
                为一次旅行写每日随笔。已知信息：
                标题：%s
                地点：%s
                同行：%s
                文风：%s

                行程：
                %s

                请输出 JSON 数组，每天一个对象，顺序与行程一致，字段：
                title：当天小标题，4-8 个汉字，不要编号
                lead：一句导语，20-34 字，不要出现「今天」开头
                texts：两个字符串，每段 45-80 字，第一人称，写具体动作与细节
                note：一句手写体批注，6-16 字

                硬性要求：不要编造具体地名之外的景点名、不要写票价与营业时间、不要用「令人」「不禁」「美不胜收」这类套话。
                """.formatted(nullToDash(title), nullToDash(location), nullToDash(companions), style, plan);
        String raw = llmService.chat(user, system);
        return parseDays(raw, days.size());
    }

    private List<Map<String, Object>> parseDays(String raw, int expected) throws Exception {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String json = raw.trim();
        int start = json.indexOf('[');
        int end = json.lastIndexOf(']');
        if (start < 0 || end <= start) {
            return null;
        }
        JsonNode array = mapper.readTree(json.substring(start, end + 1));
        if (!array.isArray() || array.size() < expected) {
            return null;
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = 0; i < expected; i++) {
            JsonNode node = array.get(i);
            Map<String, Object> day = new LinkedHashMap<>();
            day.put("title", cut(node.path("title").asText(""), 24));
            day.put("lead", cut(node.path("lead").asText(""), 80));
            List<String> texts = new ArrayList<>();
            JsonNode textsNode = node.path("texts");
            if (textsNode.isArray()) {
                for (JsonNode t : textsNode) {
                    String value = cut(t.asText(""), 200);
                    if (!value.isBlank()) {
                        texts.add(value);
                    }
                }
            }
            day.put("texts", texts);
            day.put("note", cut(node.path("note").asText(""), 40));
            out.add(day);
        }
        return out;
    }

    /* ==================== 模板兜底 ==================== */

    private List<Map<String, Object>> templateDays(String location, List<Map<String, Object>> days) {
        String where = location.isBlank() ? "这里" : location;
        List<Map<String, Object>> out = new ArrayList<>();
        for (int i = 0; i < days.size(); i++) {
            Map<String, Object> source = days.get(i);
            String rawDate = text(source.get("date"));
            String stamp = prettyDate(rawDate);
            int count = (int) toNumber(source.get("photoCount"), 0);
            Map<String, Object> day = new LinkedHashMap<>();
            day.put("title", switch (i) {
                case 0 -> "抵达";
                case 1 -> "在" + where + "醒来";
                default -> i == days.size() - 1 ? "回程之前" : "第 " + (i + 1) + " 天";
            });
            day.put("lead", stamp.isBlank()
                    ? "在" + where + "，第 " + (i + 1) + " 天。"
                    : stamp + "，" + where + "。");
            List<String> texts = new ArrayList<>();
            texts.add("这一天留下了 " + count + " 张照片，路上没有安排太满。");
            texts.add("（这里留给你：今天最想记住的一个细节。）");
            day.put("texts", texts);
            day.put("note", count > 0 ? count + " 张 · " + where : where);
            out.add(day);
        }
        return out;
    }

    private List<Map<String, Object>> normalizeDays(Object rawDays) {
        List<Map<String, Object>> out = new ArrayList<>();
        if (rawDays instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> map) {
                    Map<String, Object> day = new LinkedHashMap<>();
                    day.put("date", text(map.get("date")));
                    day.put("photoCount", (int) toNumber(map.get("photoCount"), 0));
                    out.add(day);
                }
                if (out.size() >= MAX_DAYS) {
                    break;
                }
            }
        }
        if (out.isEmpty()) {
            Map<String, Object> day = new LinkedHashMap<>();
            day.put("date", LocalDate.now().toString());
            day.put("photoCount", 0);
            out.add(day);
        }
        return out;
    }

    /* ==================== 工具 ==================== */

    private TravelJournal owned(Long id, String userId) {
        TravelJournal journal = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "日记不存在"));
        if (!userId.equals(journal.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "无权操作这本日记");
        }
        return journal;
    }

    private Map<String, Object> summary(TravelJournal journal) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", journal.getId());
        row.put("title", journal.getTitle());
        row.put("location", journal.getLocation());
        row.put("companions", journal.getCompanions());
        row.put("startDate", journal.getStartDate() == null ? "" : journal.getStartDate().toString());
        row.put("endDate", journal.getEndDate() == null ? "" : journal.getEndDate().toString());
        row.put("coverImage", journal.getCoverImage());
        row.put("photoCount", journal.getPhotoCount() == null ? 0 : journal.getPhotoCount());
        row.put("updatedTime", journal.getUpdatedTime() == null ? "" : journal.getUpdatedTime().toString());
        return row;
    }

    private JsonNode readPayload(String payload) {
        try {
            return payload == null || payload.isBlank() ? mapper.createObjectNode() : mapper.readTree(payload);
        } catch (Exception error) {
            return mapper.createObjectNode();
        }
    }

    private int countPhotos(JsonNode root) {
        JsonNode all = root.path("photos");
        if (all.isArray() && all.size() > 0) {
            return all.size();
        }
        int total = 0;
        for (JsonNode day : root.path("days")) {
            total += day.path("photos").size();
        }
        return total;
    }

    private int countDays(JsonNode root) {
        return root.path("days").size();
    }

    private String firstPhoto(JsonNode root) {
        for (JsonNode day : root.path("days")) {
            JsonNode photos = day.path("photos");
            if (photos.isArray() && photos.size() > 0) {
                String url = photos.get(0).path("url").asText("");
                if (!url.isBlank()) {
                    return url;
                }
            }
        }
        return "";
    }

    private String prettyDate(String iso) {
        try {
            LocalDate date = LocalDate.parse(iso);
            DayOfWeek week = date.getDayOfWeek();
            String weekday = switch (week) {
                case MONDAY -> "周一";
                case TUESDAY -> "周二";
                case WEDNESDAY -> "周三";
                case THURSDAY -> "周四";
                case FRIDAY -> "周五";
                case SATURDAY -> "周六";
                case SUNDAY -> "周日";
            };
            return date.format(DateTimeFormatter.ofPattern("M 月 d 日")) + " " + weekday;
        } catch (Exception ignore) {
            return iso == null ? "" : iso;
        }
    }

    private LocalDate date(Object value, String fallback) {
        String raw = text(value);
        if (raw.isBlank()) {
            raw = fallback == null ? "" : fallback;
        }
        try {
            return raw.isBlank() ? null : LocalDate.parse(raw);
        } catch (Exception ignore) {
            return null;
        }
    }

    private static String nullToDash(String value) {
        return value == null || value.isBlank() ? "（未填）" : value;
    }

    private static String text(Object value) {
        return value == null ? "" : String.valueOf(value).trim();
    }

    private static String cut(String value, int max) {
        if (value == null) {
            return "";
        }
        return value.length() > max ? value.substring(0, max) : value;
    }

    private static Long number(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return Long.parseLong(String.valueOf(value).trim());
        } catch (Exception ignore) {
            return null;
        }
    }

    private static double toNumber(Object value, double fallback) {
        if (value == null) {
            return fallback;
        }
        try {
            return Double.parseDouble(String.valueOf(value).trim());
        } catch (Exception ignore) {
            return fallback;
        }
    }
}
