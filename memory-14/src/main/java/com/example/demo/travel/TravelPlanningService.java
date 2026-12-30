package com.example.demo.travel;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.agent.tools.ToolResult;
import com.example.demo.agent.tools.WebSearchTool;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** 衣食住行查询记录和日历提醒共用一个持久化入口，不创建票务或酒店订单。 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TravelPlanningService {
    private final JdbcTemplate jdbc;
    private final WebSearchTool search;
    private final TrainAvailabilityService trains;
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    public record Item(String id, String category, String title, String details,
                       LocalDateTime eventAt, LocalDateTime remindAt, String status, LocalDateTime createdAt) {}

    @PostConstruct
    void initialize() throws Exception {
        jdbc.execute(new ClassPathResource("db/travel_services.sql").getContentAsString(StandardCharsets.UTF_8));
    }

    public List<Item> list(String owner) {
        requireOwner(owner);
        return jdbc.query("SELECT * FROM travel_plan_item WHERE owner_name=? ORDER BY created_at DESC LIMIT 200",
                (rs, row) -> new Item(rs.getString("id"), rs.getString("category"), rs.getString("title"),
                        rs.getString("details"), rs.getObject("event_at", LocalDateTime.class),
                        rs.getObject("remind_at", LocalDateTime.class), rs.getString("status"),
                        rs.getObject("created_at", LocalDateTime.class)), owner);
    }

    public Item reminder(String owner, String title, String eventTime, Integer minutesBefore) {
        requireOwner(owner);
        String text = required(title, "提醒标题", 200);
        LocalDateTime event = LocalDateTime.parse(required(eventTime, "提醒时间", 32));
        int lead = minutesBefore == null ? 30 : minutesBefore;
        if (lead < 0 || lead > 10080) throw new IllegalArgumentException("提前提醒分钟数须在 0–10080 之间");
        LocalDateTime now = LocalDateTime.now(ZONE);
        if (!event.isAfter(now) || event.minusMinutes(lead).isBefore(now))
            throw new IllegalArgumentException("事件和提醒时间必须在未来，请确认北京时间及提前量");
        return save(owner, "REMINDER", text, "网页打开时显示到期提示；导入系统日历后由日历负责通知。", event,
                event.minusMinutes(lead), "ACTIVE");
    }

    /**
     * 只落一条「信息类」记录，不触发检索。
     *
     * <p>行程规划（{@link ItineraryService}）已经把结构写好了，再走 {@link #lookup} 会平白多打一次
     * 付费检索，还会把结构化正文换成检索正文。所以这里开一个纯落库入口。
     */
    public Item saveInfo(String owner, String category, String title, String details) {
        requireOwner(owner);
        String text = required(title, "记录标题", 200);
        if (details == null || details.isBlank()) throw new IllegalArgumentException("记录正文为空");
        return save(owner, required(category, "记录类别", 16), text, trimDetails(details, 20000), null, null, "INFO");
    }

    /** 按编号取一条记录（含已取消），供行程的「转提醒 / 生成清单」复用。 */
    public java.util.Optional<Item> find(String owner, String id) {
        requireOwner(owner);
        if (id == null || id.isBlank()) return java.util.Optional.empty();
        return list(owner).stream().filter(item -> item.id().equals(id.trim())).findFirst();
    }

    public void cancel(String owner, String id) {
        requireOwner(owner);
        if (jdbc.update("UPDATE travel_plan_item SET status='CANCELLED' WHERE id=? AND owner_name=? AND status<>'CANCELLED'", id, owner) != 1)
            throw new IllegalArgumentException("记录不存在、无权访问或已取消");
    }

    public String essentials(String owner, String category, String city, String date, String preferences) {
        if (!Set.of("CLOTHING", "FOOD").contains(category)) throw new IllegalArgumentException("查询类别无效");
        day(date);
        String topic = category.equals("CLOTHING") ? "穿衣 行李准备 当地气候 旅行注意事项" : "当地美食 餐厅 营业时间 饮食禁忌 商户详情 团购预订";
        return lookup(owner, category, city + " · " + date,
                city + " " + date + " " + topic + " " + optional(preferences),
                category.equals("FOOD") ? new TravelBookingLinks.Query("FOOD", null, city, date) : null);
    }

    public String tickets(String owner, String type, String origin, String destination, String date, String preferences) {
        day(date);
        if (!Set.of("TRAIN", "FLIGHT", "ATTRACTION").contains(type)) throw new IllegalArgumentException("票种须为 TRAIN、FLIGHT 或 ATTRACTION");
        if (!type.equals("ATTRACTION")) required(origin, "出发地", 100);
        if (type.equals("TRAIN")) {
            requireOwner(owner);
            String details = trains.query(required(origin, "出发地", 100), required(destination, "目的地", 100), date, preferences);
            try {
                Item item = saveInfo(owner, "TRANSPORT", origin + " → " + destination + " · " + date, details);
                return details + "\n已保存到[旅行服务管理](/travel)，记录编号：" + item.id();
            } catch (RuntimeException error) {
                log.warn("余票查询记录保存失败：{} → {}", origin, destination, error);
                return details + "\n本次查询未能保存到旅行服务管理。";
            }
        }
        String topic = type.equals("FLIGHT") ? "航班 机票 票价 航线预订" : "景区门票 官方预约 门票预订 具体景点详情";
        // 检索词必须「出发地 → 目的地」：之前写成「目的地 + 日期 + 出发地 + 关键词」，
        // 实测拼出「杭州 2026-11-28 南京 火车」，搜狗按首词理解成杭州出发，结果只返回 12306 首页。
        String route = type.equals("ATTRACTION") ? destination : required(origin, "出发地", 100) + " 到 " + destination;
        String query = route + " " + date + " " + topic + (preferences == null || preferences.isBlank() ? "" : " " + preferences);
        return lookup(owner, "TRANSPORT", destination + " · " + date, query, new TravelBookingLinks.Query(type, origin, destination, date));
    }

    public String hotels(String owner, String city, String checkIn, String checkOut, Integer guests, String preferences) {
        LocalDate in = day(checkIn), out = day(checkOut);
        if (!out.isAfter(in)) throw new IllegalArgumentException("退房日期必须晚于入住日期");
        int people = guests == null ? 1 : guests;
        if (people < 1 || people > 20) throw new IllegalArgumentException("入住人数须为 1–20");
        long nights = java.time.temporal.ChronoUnit.DAYS.between(in, out);
        return lookup(owner, "STAY", city + " · " + checkIn,
                city + " 酒店 " + checkIn + " 入住 " + checkOut + " 退房 共 " + nights + " 晚 " + people + " 人 "
                        + (preferences == null || preferences.isBlank() ? "" : preferences),
                new TravelBookingLinks.Query("HOTEL", null, city, checkIn));
    }

    /** 检索返回的原始正文里会带整段搜索结果页、重复行和超长网址，存库和页面都受不了，这里按字节裁一次。 */
    private static String trimDetails(String text, int max) {
        if (text == null) return "";
        StringBuilder out = new StringBuilder();
        int bytes = 0;
        for (int offset = 0; offset < text.length();) {
            int point = text.codePointAt(offset);
            String character = new String(Character.toChars(point));
            bytes += character.getBytes(StandardCharsets.UTF_8).length;
            if (bytes > max) return out.append("\n…（原始检索内容过长，已截断；完整来源见检索链接）").toString();
            out.append(character);
            offset += Character.charCount(point);
        }
        return out.toString();
    }

    /** 记录落库失败不能连累这次回答：资料已经查回来了，先给用户结果，再把保存失败如实写在末尾。 */
    private String lookup(String owner, String category, String title, String query, TravelBookingLinks.Query booking) {
        requireOwner(owner);
        JSONObject options = JSONObject.of("query", query, "maxResults", 8, "freshness", "month");
        if (category.equals("STAY")) options.put("sites", "ctrip.com|booking.com");
        ToolResult<String> result = search.execute(options);
        if (!result.isSuccess()) throw new IllegalStateException("查询未完成：" + result.getMessage());
        String raw = result.getData();
        var candidates = TravelBookingLinks.select(raw, booking);
        if (booking != null && candidates.isEmpty()) {
            String sites = switch (booking.kind()) {
                case "FLIGHT" -> "flights.ctrip.com";
                case "HOTEL" -> "hotels.ctrip.com|booking.com";
                case "ATTRACTION" -> "piao.qunar.com|ctrip.com";
                case "FOOD" -> "dianping.com|meituan.com";
                default -> "";
            };
            String target = booking.kind().equals("FLIGHT") ? booking.origin() + " 到 " + booking.destination() : booking.destination();
            var extra = search.execute(JSONObject.of("query", target + " " + (booking.kind().equals("HOTEL") ? "酒店预订 酒店详情" : "预订 购买 详情"),
                    "sites", sites, "maxResults", 8));
            if (extra.isSuccess()) {
                candidates = TravelBookingLinks.select(extra.getData(), booking);
                raw += "\n具体页面补充检索：\n" + extra.getData();
            }
        }
        String details = "查询条件：" + query + "\n查询时间（北京时间）：" + ZonedDateTime.now(ZONE) + "\n"
                + TravelBookingLinks.render(candidates, booking)
                + "\n以下仅为资料来源，不自动视为购买入口：\n" + trimDetails(raw, 6000)
                + "\n只展示与日期、方向、人数及商品条件相符的已查证报价，其余标为价格待核实。网页资料不保证实时可售；本系统未创建订单。";
        try {
            Item item = save(owner, category, title, details, null, null, "INFO");
            return details + "\n已保存到[旅行服务管理](/travel)，记录编号：" + item.id();
        } catch (RuntimeException error) {
            log.warn("旅行查询记录保存失败，本次仅返回结果：category={} title={} error={}", category, title, error.toString());
            return details + "\n本次结果未能保存到旅行服务管理，稍后可在页面重新查询。";
        }
    }

    private Item save(String owner, String category, String title, String details, LocalDateTime event, LocalDateTime remind, String status) {
        Item item = new Item(UUID.randomUUID().toString(), category, title, details, event, remind, status, LocalDateTime.now(ZONE));
        jdbc.update("INSERT INTO travel_plan_item(id,owner_name,category,title,details,event_at,remind_at,status,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
                item.id(), owner, category, title, details, event, remind, status, item.createdAt());
        return item;
    }

    public String calendar(String owner, String id) {
        Item item = list(owner).stream().filter(i -> i.id().equals(id) && i.category().equals("REMINDER") && i.status().equals("ACTIVE"))
                .findFirst().orElseThrow(() -> new IllegalArgumentException("没有可导出的有效提醒"));
        long minutes = Duration.between(item.remindAt(), item.eventAt()).toMinutes();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
        String stamp = fmt.format(ZonedDateTime.now(ZoneOffset.UTC));
        String time = fmt.format(item.eventAt().atZone(ZONE).withZoneSameInstant(ZoneOffset.UTC));
        return foldCalendar("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SekaiAI//Travel//ZH\r\nBEGIN:VEVENT\r\nUID:" + id
                + "@sekai\r\nDTSTAMP:" + stamp + "\r\nDTSTART:" + time + "\r\nSUMMARY:" + escapeCalendar(item.title())
                + "\r\nBEGIN:VALARM\r\nTRIGGER:-PT" + minutes + "M\r\nACTION:DISPLAY\r\nDESCRIPTION:旅行提醒\r\nEND:VALARM\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n");
    }
    // iCalendar 每行不超过 75 个 UTF-8 字节；折行不切断中文字符。
    static String foldCalendar(String value) {
        StringBuilder out = new StringBuilder();
        for (String line : value.split("\r\n")) {
            int bytes = 0;
            for (int offset = 0; offset < line.length();) {
                int point = line.codePointAt(offset);
                String character = new String(Character.toChars(point));
                int length = character.getBytes(StandardCharsets.UTF_8).length;
                if (bytes + length > 75) { out.append("\r\n "); bytes = 1; }
                out.append(character); bytes += length; offset += Character.charCount(point);
            }
            out.append("\r\n");
        }
        return out.toString();
    }
    static String escapeCalendar(String value) {
        return value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\r\n", "\n").replace("\r", "\n").replace("\n", "\\n");
    }
    private static LocalDate day(String value) {
        LocalDate date = LocalDate.parse(required(value, "日期", 10));
        if (date.isBefore(LocalDate.now(ZONE))) throw new IllegalArgumentException("查询日期不能早于今天");
        return date;
    }
    public static void requireOwner(String owner) {
        if (owner == null || owner.isBlank()) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "请先登录");
    }
    private static String required(String text, String label, int max) {
        if (text == null || text.isBlank() || text.length() > max) throw new IllegalArgumentException(label + "为空或过长");
        return text.trim();
    }
    private static String optional(String text) { return text == null ? "" : required(text.isBlank() ? "不限" : text, "偏好", 500); }
}
