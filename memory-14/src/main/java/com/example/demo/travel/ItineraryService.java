package com.example.demo.travel;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * 结构化行程：逐日时间线 → 一键转成日历提醒 → 出行清单。
 *
 * <p>为什么要有这一层：上一版「行程规划」完全交给模型自由发挥，结果是四段文字，
 * 没有日期锚点、没有可勾选的准备项，也没法落到日历里。这里把模型给的行程收成
 * 一份可以再加工的结构（天 → 时间点 → 交通耗时），再由此派生提醒和清单。
 *
 * <p>三条硬约束：
 * <ol>
 *   <li>不做检索。交通耗时、开放时间这类实时信息由 searchTravelTickets / webSearch 提供，
 *       这里只负责「把已确认的行程排成表」，不替模型编造班次和票价。</li>
 *   <li>落库失败不能连累行程本身：行程先进库，提醒与清单分开落，任何一步失败都如实写在返回文本里。</li>
 *   <li>行程里明确写出「建议提前 X 分钟衔接」的假设，让用户看得见哪一段是估算。</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ItineraryService {

    private final JdbcTemplate jdbc;
    private final TravelPlanningService plans;

    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("MM月dd日", Locale.CHINA);
    private static final DateTimeFormatter DAY_FULL = DateTimeFormatter.ofPattern("yyyy-MM-dd", Locale.CHINA);

    /** 一次行程最多 30 天、每天最多 20 个时间点：这是给对话用的，不是行程表软件。 */
    private static final int MAX_DAYS = 30;
    private static final int MAX_STOPS_PER_DAY = 20;
    private static final int MAX_TITLE = 200;
    private static final int MAX_ACTIVITY = 300;
    /** 提醒默认提前量（分钟）：交通类要早，普通游览可以晚一点。 */
    private static final int DEFAULT_LEAD_TRANSIT = 60;
    private static final int DEFAULT_LEAD_SIGHT = 30;

    public record Stop(String date, String time, String activity, Integer durationMinutes, String transport) {}
    /** 建行程的结果：编号 + 可直接回给用户的正文。编号为 null 表示落库失败（正文已说明）。 */
    public record Trip(String id, String text) {}
    public record StopView(int dayIndex, LocalDate date, LocalTime time, String activity,
                           Integer durationMinutes, String transport, LocalTime endAt, String gapNote) {}
    public record Day(LocalDate date, List<StopView> stops) {}
    public record Itinerary(String id, String title, String city, LocalDate start, LocalDate end, List<Day> days) {}

    /** 出行清单项：group 是「证件 / 装备 / 交通 / 住宿 / 预约 / 应急」这类分组，checked 只是展示用。 */
    public record ChecklistItem(String group, String text) {}

    // ---------------------------------------------------------------- 建行程

    /**
     * 把模型给的行程收进库里，并返回可直接回给用户的逐日时间线。
     *
     * @param stops 形如 [{"date":"2026-11-28","time":"08:00","activity":"南京南站乘 G7603 至杭州东",...}]
     */
    public Trip createTrip(String owner, String title, String city, List<Stop> stops) {
        TravelPlanningService.requireOwner(owner);
        String name = required(title, "行程标题", MAX_TITLE);
        String place = required(city, "目的地", 100);
        List<Stop> cleaned = normalize(stops);
        if (cleaned.isEmpty()) throw new IllegalArgumentException("行程至少要有一个时间点");

        LocalDate start = LocalDate.parse(cleaned.get(0).date());
        LocalDate end = LocalDate.parse(cleaned.get(cleaned.size() - 1).date());
        if (start.isBefore(LocalDate.now(ZONE))) throw new IllegalArgumentException("行程日期不能早于今天");
        if (java.time.temporal.ChronoUnit.DAYS.between(start, end) + 1 > MAX_DAYS)
            throw new IllegalArgumentException("单次行程最多 " + MAX_DAYS + " 天");

        Itinerary itinerary = build(java.util.UUID.randomUUID().toString(), name, place, start, end, cleaned);
        String timeline = render(itinerary);

        String recordId = null;
        String saveNote;
        try {
            recordId = plans.saveInfo(owner, "ITINERARY", place + " · " + start + " 起 " + cleaned.size() + " 项",
                    name + "\n" + timeline).id();
            saveNote = "已保存为行程记录，编号：" + recordId + "；统一管理见 /travel。";
        } catch (RuntimeException error) {
            log.warn("行程保存失败，本次只返回时间线：owner={} title={} error={}", owner, name, error.toString());
            saveNote = "本次行程未能保存到旅行服务管理，可直接复制下方时间线；稍后可在 /travel 重试。";
        }
        return new Trip(recordId, compose(name, place, start, end, cleaned.size(), itinerary, timeline, recordId, saveNote));
    }

    /** 只要文本的调用方（工具）用这个。 */
    public String create(String owner, String title, String city, List<Stop> stops) {
        return createTrip(owner, title, city, stops).text();
    }

    private static String compose(String name, String place, LocalDate start, LocalDate end, int count,
                                  Itinerary itinerary, String timeline, String recordId, String saveNote) {
        StringBuilder sb = new StringBuilder();
        sb.append("**").append(name).append("**（").append(place).append("，").append(start).append(" ~ ").append(end)
                .append("，共 ").append(itinerary.days().size()).append(" 天 / ").append(count).append(" 个时间点）\n");
        sb.append(timeline);
        String id = recordId == null ? "{行程编号}" : recordId;
        sb.append("\n**下一步**\n");
        sb.append("- 转成日历提醒：POST `/api/travel/itineraries/").append(id).append("/reminders`")
                .append(recordId == null ? "" : "（或在 /travel 页点「一键转提醒」）").append('\n');
        sb.append("- 看出行清单：GET `/api/travel/itineraries/").append(id).append("/checklist`")
                .append(recordId == null ? "" : "（或在 /travel 页点「出行清单」）").append('\n');
        sb.append("- 看时间轴：打开 `/itinerary-gantt?id=").append(id).append("`")
                .append(recordId == null ? "" : "（或在 /travel 页点「时间轴」）")
                .append("，每天一列、色块高度即时长，衔接偏紧与重叠会标出来").append('\n');
        sb.append('\n').append(saveNote).append('\n');
        sb.append("时间按北京时间；标「估算」的衔接用的是通用留白假设，实际车次、班次与开放时间仍需实时核实。");
        return sb.toString();
    }

    // ---------------------------------------------------------------- 一键转提醒

    /**
     * 一键把行程的每个时间点转成日历提醒。
     *
     * <p>幂等：同一行程重复调用不会重复建提醒——已有同标题 + 同时间的有效提醒会被跳过，
     * 这样用户点两次按钮不会得到两份重复事件。
     */
    public Map<String, Object> toReminders(String owner, String itineraryId) {
        TravelPlanningService.requireOwner(owner);
        TravelPlanningService.Item trip = plans.find(owner, itineraryId)
                .filter(item -> "ITINERARY".equals(item.category()) && "INFO".equals(item.status()))
                .orElseThrow(() -> new IllegalArgumentException("没有可转提醒的行程，请确认行程编号"));

        List<Stop> stops = parseStops(trip.details());
        if (stops.isEmpty()) throw new IllegalArgumentException("这份行程里没有可解析的时间点");

        Set<String> existing = new java.util.HashSet<>();
        for (TravelPlanningService.Item item : plans.list(owner)) {
            if ("REMINDER".equals(item.category()) && "ACTIVE".equals(item.status()))
                existing.add(item.title() + "|" + item.eventAt());
        }

        List<Map<String, Object>> created = new ArrayList<>();
        List<String> skipped = new ArrayList<>();
        List<String> failed = new ArrayList<>();
        int lead = 0;
        for (Stop stop : stops) {
            LocalTime time = parseTimeOrNull(stop.time());
            if (time == null) { skipped.add(stop.activity() + "（没有具体时间）"); continue; }
            java.time.LocalDateTime at = LocalDate.parse(stop.date()).atTime(time);
            if (!at.isAfter(java.time.LocalDateTime.now(ZONE))) { skipped.add(stop.activity() + "（时间已过）"); continue; }
            String title = trimText("行程 · " + cleanStopActivity(stop.activity()), MAX_TITLE);
            int leadMinutes = isTransit(stop) ? DEFAULT_LEAD_TRANSIT : DEFAULT_LEAD_SIGHT;
            if (at.minusMinutes(leadMinutes).isBefore(java.time.LocalDateTime.now(ZONE))) leadMinutes = 0;
            if (existing.contains(title + "|" + at)) { skipped.add(stop.activity() + "（已建过提醒）"); continue; }
            try {
                var item = plans.reminder(owner, title, at.toString(), leadMinutes);
                existing.add(title + "|" + at);
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", item.id());
                row.put("title", item.title());
                row.put("eventAt", item.eventAt().toString());
                row.put("remindAt", item.remindAt().toString());
                row.put("calendar", "/api/travel/reminders/" + item.id() + "/calendar");
                created.add(row);
                lead += leadMinutes;
            } catch (RuntimeException error) {
                failed.add(stop.activity() + "：" + error.getMessage());
                log.warn("行程转提醒失败：owner={} activity={} error={}", owner, stop.activity(), error.toString());
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("itinerary", trip.id());
        out.put("created", created);
        out.put("skipped", skipped);
        out.put("failed", failed);
        out.put("summary", "已生成 " + created.size() + " 条提醒，跳过 " + skipped.size() + " 项，失败 "
                + failed.size() + " 项；全部为北京时间，网页打开时提示，导入系统日历后由日历通知。");
        if (!failed.isEmpty()) out.put("note", "失败的项不影响已成功的提醒；可稍后在 /travel 手动补建。");
        return out;
    }

    // ---------------------------------------------------------------- 出行清单

    /**
     * 按行程派生出行清单。
     *
     * <p>清单只由「行程本身 + 日期跨度 + 是否含交通」推出来，不联网：
     * 证件与预约类是固定项，装备类按天数给量，交通类只在行程里真有交通段时才出现。
     * 这些项用户可以删，但系统不会替他决定「要不要带伞」——那要看天气，由 getWeather 回答。
     */
    public Map<String, Object> checklist(String owner, String itineraryId) {
        TravelPlanningService.requireOwner(owner);
        TravelPlanningService.Item trip = plans.find(owner, itineraryId)
                .filter(item -> "ITINERARY".equals(item.category()))
                .orElseThrow(() -> new IllegalArgumentException("没有可生成清单的行程，请确认行程编号"));
        List<Stop> stops = parseStops(trip.details());
        LocalDate start = stops.isEmpty() ? LocalDate.now(ZONE) : LocalDate.parse(stops.get(0).date());
        LocalDate end = stops.isEmpty() ? start : LocalDate.parse(stops.get(stops.size() - 1).date());
        long days = Math.max(1, java.time.temporal.ChronoUnit.DAYS.between(start, end) + 1);
        boolean hasTransit = stops.stream().anyMatch(ItineraryService::isTransit);
        boolean hasHotel = stops.stream().anyMatch(stop -> containsAny(stop.activity(), "酒店", "民宿", "入住", "住宿"));

        List<ChecklistItem> items = buildChecklist(days, hasTransit, hasHotel);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("itinerary", trip.id());
        out.put("days", days);
        out.put("items", items);
        out.put("text", checklistText(trip.title(), days, items));
        return out;
    }

    static List<ChecklistItem> buildChecklist(long days, boolean hasTransit, boolean hasHotel) {
        List<ChecklistItem> items = new ArrayList<>();
        items.add(new ChecklistItem("证件", "身份证（儿童带户口本）"));
        if (hasTransit) {
            items.add(new ChecklistItem("证件", "学生证 / 老年证等优惠证件（景区半票要用）"));
            items.add(new ChecklistItem("交通", "车票或航班信息截图（12306 / 航司 App 离线可查）"));
        }
        items.add(new ChecklistItem("装备", "充电器与充电宝（≤100Wh，随身不托运）"));
        items.add(new ChecklistItem("装备", "换洗衣物 " + Math.min(days, 7) + " 套 + 1 套备用"));
        items.add(new ChecklistItem("装备", "常用药：退烧、肠胃、创可贴、个人处方药"));
        if (days >= 3) items.add(new ChecklistItem("装备", "洗漱包（" + days + " 天以上，酒店用品按需自备）"));
        if (hasHotel) {
            items.add(new ChecklistItem("住宿", "入住人姓名与手机号与订单一致"));
            items.add(new ChecklistItem("住宿", "退房时间与行李寄存方案（早到 / 晚走时用）"));
        }
        items.add(new ChecklistItem("预约", "景点门票与预约码（多数景区需提前实名预约，出发前一天再确认）"));
        items.add(new ChecklistItem("预约", "热门餐厅 / 博物馆的放号时间（提前 1–7 天不等）"));
        items.add(new ChecklistItem("应急", "紧急联系人电话 + 当地急救 120 / 报警 110"));
        items.add(new ChecklistItem("应急", "小额现金（景区、乡镇摊位常不收扫码）"));
        return items;
    }

    private static String checklistText(String title, long days, List<ChecklistItem> items) {
        StringBuilder sb = new StringBuilder();
        sb.append("**").append(title).append(" · 出行清单**（").append(days).append(" 天）\n\n");
        String group = null;
        for (ChecklistItem item : items) {
            if (!item.group().equals(group)) {
                group = item.group();
                sb.append("\n**").append(group).append("**\n");
            }
            sb.append("- [ ] ").append(item.text()).append('\n');
        }
        sb.append("\n清单由行程日期与交通/住宿段落推导，未联网；天气相关（雨具、防晒）请用 getWeather 后再补。\n");
        return sb.toString();
    }

    // ---------------------------------------------------------------- 查询

    /** 列出当前用户的行程，供前端渲染卡片（不含提醒与查询记录）。 */
    public List<Map<String, Object>> list(String owner) {
        TravelPlanningService.requireOwner(owner);
        List<Map<String, Object>> out = new ArrayList<>();
        for (TravelPlanningService.Item item : plans.list(owner)) {
            if (!"ITINERARY".equals(item.category())) continue;
            List<Stop> stops = parseStops(item.details());
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", item.id());
            row.put("title", item.title());
            row.put("status", item.status());
            row.put("createdAt", item.createdAt() == null ? null : item.createdAt().toString());
            row.put("stops", stops);
            row.put("days", stops.isEmpty() ? 0
                    : java.time.temporal.ChronoUnit.DAYS.between(
                            LocalDate.parse(stops.get(0).date()),
                            LocalDate.parse(stops.get(stops.size() - 1).date())) + 1);
            out.add(row);
        }
        return out;
    }

    public String timelineText(String owner, String itineraryId) {
        TravelPlanningService.requireOwner(owner);
        TravelPlanningService.Item trip = plans.find(owner, itineraryId)
                .orElseThrow(() -> new IllegalArgumentException("没有这份行程，请确认编号"));
        List<Stop> stops = parseStops(trip.details());
        return render(build(trip.id(), trip.title(), "", LocalDate.now(ZONE), LocalDate.now(ZONE), stops));
    }

    // ---------------------------------------------------------------- 解析与渲染

    /**
     * 把数据库里存的行程正文还原成 Stop 列表。
     *
     * <p>存的是同一份可读文本，不另存 JSON：用户和模型都看得到「行程如何被记录」，
     * 也避免出现「数据库里有一份结构化行程、页面上却是另一份文字」的两套事实。
     * 行格式：`- 2026-11-28 08:00 活动（约120分钟）｜交通：高铁1.5h`
     */
    static List<Stop> parseStops(String details) {
        List<Stop> stops = new ArrayList<>();
        if (details == null) return stops;
        for (String raw : details.split("\n")) {
            String line = raw.trim();
            if (!line.startsWith("- ")) continue;
            String body = line.substring(2).trim();
            if (body.length() < 16) continue;
            String date = body.substring(0, 10);
            if (!date.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
            String rest = body.substring(10).trim();
            String time = "";
            // 行里是「08:00–09:35 活动」：先把起止时间整段摘掉，否则「–09:35」会被当成活动正文
            var span = java.util.regex.Pattern.compile("^(\\d{1,2}:\\d{2})\\s*[–\\-~]\\s*\\d{1,2}:\\d{2}\\s*").matcher(rest);
            if (span.find()) {
                time = normalizeTime(span.group(1));
                rest = rest.substring(span.end()).trim();
            } else if (rest.length() >= 5 && rest.substring(0, 5).matches("\\d{2}:\\d{2}")) {
                time = rest.substring(0, 5);
                rest = rest.substring(5).trim();
            }
            rest = rest.replaceFirst("^（时段待定）\\s*", "").trim();
            int gapAt = rest.indexOf("⤷");
            if (gapAt >= 0) rest = rest.substring(0, gapAt).strip();
            Integer duration = null;
            String transport = "";
            int bar = rest.lastIndexOf('｜');
            if (bar >= 0) {
                String tail = rest.substring(bar + 1).trim();
                rest = rest.substring(0, bar).trim();
                if (tail.startsWith("交通：")) transport = tail.substring(3).trim();
            }
            var dur = java.util.regex.Pattern.compile("（约(\\d+)分钟）$").matcher(rest);
            if (dur.find()) {
                duration = Integer.parseInt(dur.group(1));
                rest = rest.substring(0, dur.start()).trim();
            }
            try {
                LocalDate.parse(date);
            } catch (DateTimeException e) {
                continue;
            }
            stops.add(new Stop(date, time, rest, duration, transport));
        }
        return stops;
    }

    private static List<Stop> normalize(List<Stop> stops) {
        if (stops == null) return List.of();
        List<Stop> cleaned = new ArrayList<>();
        for (Stop stop : stops) {
            if (stop == null) continue;
            String date = required(stop.date(), "日期", 10);
            LocalDate.parse(date);
            String time = stop.time() == null || stop.time().isBlank() ? "" : normalizeTime(stop.time());
            String activity = required(stop.activity(), "活动", MAX_ACTIVITY);
            Integer duration = stop.durationMinutes();
            if (duration != null && (duration <= 0 || duration > 24 * 60))
                throw new IllegalArgumentException("单项活动时长须在 1–1440 分钟之间");
            String transport = cleanText(stop.transport(), 100);
            cleaned.add(new Stop(date, time, activity, duration, transport));
            if (cleaned.size() > MAX_DAYS * MAX_STOPS_PER_DAY)
                throw new IllegalArgumentException("行程时间点过多（上限 " + (MAX_DAYS * MAX_STOPS_PER_DAY) + " 项）");
        }
        cleaned.sort(java.util.Comparator
                .comparing(Stop::date)
                .thenComparing(stop -> stop.time() == null || stop.time().isBlank() ? "99:99" : stop.time()));
        return cleaned;
    }

    /** 接受 8:5 / 08:05 / 08:05:00 / 8点 这几种写法，统一成 HH:mm；无法识别就当成无具体时间。 */
    static String normalizeTime(String value) {
        String text = value.trim();
        var m = java.util.regex.Pattern.compile("^(\\d{1,2})[:：点时](\\d{1,2})?分?$").matcher(text);
        if (m.find()) {
            int hour = Integer.parseInt(m.group(1));
            int minute = m.group(2) == null ? 0 : Integer.parseInt(m.group(2));
            if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return "";
            return String.format("%02d:%02d", hour, minute);
        }
        return "";
    }

    private static LocalTime parseTimeOrNull(String value) {
        String normalized = normalizeTime(value == null ? "" : value);
        if (normalized.isBlank()) return null;
        return LocalTime.parse(normalized);
    }

    static Itinerary build(String id, String title, String city, LocalDate start, LocalDate end, List<Stop> stops) {
        Map<LocalDate, List<StopView>> byDay = new LinkedHashMap<>();
        for (Stop stop : stops) {
            LocalDate date = LocalDate.parse(stop.date());
            LocalTime time = parseTimeOrNull(stop.time());
            LocalTime endAt = time == null || stop.durationMinutes() == null ? null : time.plusMinutes(stop.durationMinutes());
            List<StopView> list = byDay.computeIfAbsent(date, d -> new ArrayList<>());
            list.add(new StopView(0, date, time, stop.activity(), stop.durationMinutes(), stop.transport(), endAt, ""));
        }
        List<Day> days = new ArrayList<>();
        int index = 1;
        for (Map.Entry<LocalDate, List<StopView>> entry : byDay.entrySet()) {
            List<StopView> views = new ArrayList<>();
            StopView previous = null;
            for (StopView view : entry.getValue()) {
                String gap = gapNote(previous, view);
                StopView withIndex = new StopView(index, view.date(), view.time(), view.activity(),
                        view.durationMinutes(), view.transport(), view.endAt(), gap);
                views.add(withIndex);
                previous = withIndex;
            }
            days.add(new Day(entry.getKey(), views));
            index++;
        }
        return new Itinerary(id, title, city, start, end, days);
    }

    /**
     * 两段之间的衔接提示。
     *
     * <p>这里刻意只做「算术 + 一句明说是估算」：上一段结束时间到下一条开始时间，
     * 够不够走完交通，是用户最关心的，但真实耗时取决于交通方式与路况。
     * 系统不查地图，所以只给「差额 + 估算字样」，不假装知道具体几公里几分钟。
     */
    static String gapNote(StopView previous, StopView current) {
        if (previous == null) return "";
        if (previous.endAt() == null || current.time() == null) return "";
        long minutes = java.time.Duration.between(previous.endAt(), current.time()).toMinutes();
        if (minutes < 0) return "与上一段重叠 " + (-minutes) + " 分钟，请核对";
        if (minutes < 30) return "仅 " + minutes + " 分钟衔接，估算偏紧（含进出站/步行），建议留 45 分钟以上";
        return minutes + " 分钟空档（估算，未计排队与换乘绕行）";
    }

    static String render(Itinerary itinerary) {
        StringBuilder sb = new StringBuilder();
        for (Day day : itinerary.days()) {
            String weekday = switch (day.date().getDayOfWeek()) {
                case SATURDAY, SUNDAY -> "周末，景区与车站人多";
                default -> "";
            };
            sb.append("\n**第").append(day.stops().isEmpty() ? "-" : day.stops().get(0).dayIndex()).append("天 · ")
                    .append(DAY_FMT.format(day.date())).append("（").append(DAY_FULL.format(day.date()))
                    .append(weekday.isEmpty() ? "" : "，" + weekday).append("）**\n");
            for (StopView stop : day.stops()) {
                sb.append("- ").append(DAY_FULL.format(stop.date())).append(' ');
                if (stop.time() != null) {
                    sb.append(stop.time());
                    if (stop.endAt() != null) sb.append("–").append(stop.endAt());
                    sb.append(' ');
                } else {
                    sb.append("（时段待定） ");
                }
                sb.append(stop.activity());
                if (stop.durationMinutes() != null) sb.append("（约").append(stop.durationMinutes()).append("分钟）");
                if (stop.transport() != null && !stop.transport().isBlank())
                    sb.append("｜交通：").append(stop.transport());
                if (stop.gapNote() != null && !stop.gapNote().isBlank()) sb.append("　⤷ ").append(stop.gapNote());
                sb.append('\n');
            }
        }
        return sb.toString();
    }

    // ---------------------------------------------------------------- 小工具

    /** 活动正文里可能带着解析时残留的时长与衔接说明，提醒标题只留活动本体。 */
    static String cleanStopActivity(String activity) {
        if (activity == null) return "";
        String text = activity.replaceFirst("（约\\d+分钟）$", "")
                .replaceFirst("\\s*⤷.*$", "")
                .trim();
        return text;
    }

    private static boolean isTransit(Stop stop) {
        return containsAny(stop.activity(), "车", "航班", "机场", "高铁", "地铁", "出发", "抵达", "乘车")
                || (stop.transport() != null && !stop.transport().isBlank());
    }

    private static boolean containsAny(String text, String... keywords) {
        if (text == null) return false;
        for (String keyword : keywords) if (text.contains(keyword)) return true;
        return false;
    }

    private static String cleanText(String text, int max) {
        if (text == null) return "";
        String value = text.replace('\n', ' ').replace('\r', ' ').trim();
        return value.length() > max ? value.substring(0, max) + "…" : value;
    }

    private static String trimText(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    private static String required(String text, String label, int max) {
        if (text == null || text.isBlank() || text.length() > max) throw new IllegalArgumentException(label + "为空或过长");
        return text.trim();
    }
}