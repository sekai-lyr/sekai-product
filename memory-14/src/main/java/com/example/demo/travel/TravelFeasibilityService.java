package com.example.demo.travel;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.agent.tools.WebSearchTool;
import com.example.demo.service.AmapService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.time.*;
import java.util.*;
import java.util.concurrent.CancellationException;

/** 只检查当前草案，不修改行程。路线由地图查询，开放与预约规则保留来源及未知状态。 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TravelFeasibilityService {
    private final AmapService amap;
    private final WebSearchTool search;
    public record Stop(String name, String address, String startAt, Integer durationMinutes, String modeFromPrevious,
                       String openAt, String closeAt, Boolean reservationRequired, Boolean reservationConfirmed,
                       String ruleSource, String ruleCheckedOn) {}

    public Map<String, Object> check(String city, List<Stop> stops) {
        if (city == null || city.isBlank() || stops == null || stops.isEmpty() || stops.size() > 8)
            throw new IllegalArgumentException("请确认城市及1—8个按时间顺序排列的地点；更长行程按天或分段检查");
        List<LocalDateTime> starts = new ArrayList<>();
        for (Stop stop : stops) {
            if (stop == null || stop.name() == null || stop.name().isBlank() || stop.address() == null || stop.address().isBlank()
                    || stop.startAt() == null || stop.startAt().isBlank() || stop.durationMinutes() == null || stop.durationMinutes() < 1 || stop.durationMinutes() > 1440)
                throw new IllegalArgumentException("每个地点须提供名称、明确地址、时间与1—1440分钟停留时长");
            LocalDateTime start = LocalDateTime.parse(stop.startAt());
            if (!starts.isEmpty() && start.isBefore(starts.getLast())) throw new IllegalArgumentException("时间点须按先后顺序提供");
            starts.add(start);
            // 先验证全部输入，避免后段参数无效时前段已经产生外部查询。
            if (stop.modeFromPrevious() != null && !Set.of("walking", "transit", "driving").contains(stop.modeFromPrevious()))
                throw new IllegalArgumentException("交通方式须为walking、transit或driving，未知则留空");
            if (stop.openAt() != null && !stop.openAt().isBlank()) LocalDateTime.parse(stop.openAt());
            if (stop.closeAt() != null && !stop.closeAt().isBlank()) LocalDateTime.parse(stop.closeAt());
            if (stop.openAt() != null && !stop.openAt().isBlank() && stop.closeAt() != null && !stop.closeAt().isBlank()
                    && !LocalDateTime.parse(stop.closeAt()).isAfter(LocalDateTime.parse(stop.openAt())))
                throw new IllegalArgumentException("关闭时间必须晚于开放时间，跨夜需写明次日日期");
            if (stop.ruleCheckedOn() != null && !stop.ruleCheckedOn().isBlank()) LocalDate.parse(stop.ruleCheckedOn());
        }
        List<Map<String, Object>> checks = new ArrayList<>();
        boolean conflicts = false, incomplete = false;
        int ruleLookups = 0;
        for (int i = 0; i < stops.size(); i++) {
            cancelled();
            Stop stop = stops.get(i);
            LocalDateTime start = starts.get(i), end = start.plusMinutes(stop.durationMinutes());
            List<String> issues = new ArrayList<>(), pending = new ArrayList<>();
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", stop.name()); item.put("startAt", start.toString()); item.put("endAt", end.toString());
            boolean sourceProvided = stop.ruleSource() != null && (stop.ruleSource().startsWith("https://")
                    || stop.ruleSource().startsWith("http://") || stop.ruleSource().startsWith("USER:"));
            boolean dated = stop.ruleCheckedOn() != null && !stop.ruleCheckedOn().isBlank()
                    && LocalDate.parse(stop.ruleCheckedOn()).equals(LocalDate.now(ZoneId.of("Asia/Shanghai")));
            boolean window = stop.openAt() != null && !stop.openAt().isBlank() && stop.closeAt() != null && !stop.closeAt().isBlank();
            if (!sourceProvided || !dated) pending.add("开放/预约规则缺少来源或当日核对日期，不能视为已核实");
            if (window) {
                LocalDateTime open = LocalDateTime.parse(stop.openAt()), close = LocalDateTime.parse(stop.closeAt());
                if (start.isBefore(open)) issues.add("计划到访早于开放时间");
                if (end.isAfter(close)) issues.add("计划停留结束晚于关闭时间");
                item.put("openingWindow", List.of(open.toString(), close.toString()));
            } else pending.add("缺少适用于到访日的开放时间，需核实闭馆日/临时关闭");
            item.put("ruleSource", stop.ruleSource()); item.put("ruleCheckedOn", stop.ruleCheckedOn());
            item.put("ruleEvidence", sourceProvided && dated ? "PROVIDED_WITH_SOURCE" : "UNVERIFIED");
            if (stop.reservationRequired() == null) pending.add("是否需要预约尚未核实");
            else if (stop.reservationRequired() && !Boolean.TRUE.equals(stop.reservationConfirmed())) issues.add("需要预约，但尚未确认预约成功");
            if ((!sourceProvided || !dated || !window || stop.reservationRequired() == null) && ruleLookups++ < 2) {
                try {
                    var result = search.execute(JSONObject.of("query", city + " " + stop.name() + " " + start.toLocalDate()
                            + " 官方 开放时间 闭馆 预约", "maxResults", 3, "freshness", "month"));
                    item.put("ruleSearchStatus", result.isSuccess() ? "RESULTS_REQUIRE_REVIEW" : "UNAVAILABLE");
                    String text = result.isSuccess() ? result.getData() : result.getMessage();
                    item.put("ruleSearch", text == null ? "" : text.substring(0, Math.min(text.length(), 4000)));
                } catch (CancellationException cancelled) { throw cancelled;
                } catch (Exception error) {
                    log.warn("行程开放规则查询失败：stop={} type={}", stop.name(), error.getClass().getSimpleName());
                    item.put("ruleSearchStatus", "UNAVAILABLE");
                }
            }
            if (i > 0) {
                long gapSeconds = Duration.between(starts.get(i - 1).plusMinutes(stops.get(i - 1).durationMinutes()), start).getSeconds();
                item.put("scheduledTransferSeconds", gapSeconds);
                if (gapSeconds < 0) issues.add("与上一个活动时间重叠");
                if (stop.modeFromPrevious() == null) pending.add("未确认交通方式，无法核对路程耗时");
                else {
                    try {
                        JSONObject route = amap.route(stops.get(i - 1).address(), stop.address(), city, stop.modeFromPrevious());
                        var alternatives = route.getJSONArray("alternatives");
                        long seconds = alternatives.stream().map(JSONObject.class::cast).map(row -> row.getString("durationSeconds"))
                                .filter(value -> value != null && value.matches("[0-9]+"))
                                .mapToLong(Long::parseLong).min().orElseThrow(() -> new IllegalStateException("路线缺少耗时"));
                        item.put("route", route); item.put("shortestTransferSeconds", seconds);
                        if (seconds > gapSeconds) issues.add("最短查询路线也赶不上下一时间点，至少差" + ((seconds - gapSeconds + 59) / 60) + "分钟");
                        else if (gapSeconds - seconds < 900) issues.add("交通衔接余量不足15分钟，建议放宽时间");
                    } catch (CancellationException cancelled) { throw cancelled;
                    } catch (Exception error) {
                        log.warn("行程路程核对失败：stop={} type={}", stop.name(), error.getClass().getSimpleName());
                        pending.add("路线查询未完成，不能确认交通衔接");
                    }
                }
            }
            conflicts |= !issues.isEmpty(); incomplete |= !pending.isEmpty();
            item.put("issues", issues); item.put("pending", pending); checks.add(item);
        }
        return Map.of("status", conflicts ? "CONFLICTS_FOUND" : incomplete ? "INCOMPLETE" : "NO_CONFLICT_FOUND",
                "hasUnknowns", incomplete, "checks", checks, "timezone", "Asia/Shanghai",
                "notice", "路线为查询时估算，未来日期不代表实时路况。开放及预约规则由用户或模型根据来源整理，本工具不独立验证原文；检索摘要不自动视为规则确认。15分钟衔接余量为明确的检查假设；无冲突不等于保证可行。不会修改行程或代办预约。");
    }

    private static void cancelled() {
        if (Thread.currentThread().isInterrupted()) throw new CancellationException("对话已取消");
    }
}
