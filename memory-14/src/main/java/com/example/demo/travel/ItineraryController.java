package com.example.demo.travel;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

/**
 * 行程接口：建行程、一键转提醒、出行清单、看时间线。
 *
 * <p>归属一律来自登录态（session 里的 user），路径里的编号只是「哪一份行程」，
 * 换成别人的编号也只会得到 400，不会越权读到别人的行程。
 */
@RestController
@RequestMapping("/api/travel/itineraries")
@RequiredArgsConstructor
public class ItineraryController {
    private final ItineraryService itineraries;

    /** 前端提交的行程体：天/时间点直接用文本，服务端负责排序、校验与格式统一。 */
    public record StopBody(String date, String time, String activity, Integer durationMinutes, String transport) {}
    public record CreateRequest(String title, String city, List<StopBody> stops) {}

    private String owner(HttpSession session) {
        String owner = (String) session.getAttribute("user");
        TravelPlanningService.requireOwner(owner);
        return owner;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        return itineraries.list(owner(session));
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody CreateRequest request, HttpSession session) {
        List<ItineraryService.Stop> stops = new ArrayList<>();
        if (request.stops() != null) {
            for (StopBody stop : request.stops()) {
                if (stop == null) continue;
                stops.add(new ItineraryService.Stop(stop.date(), stop.time(), stop.activity(),
                        stop.durationMinutes(), stop.transport()));
            }
        }
        ItineraryService.Trip trip = itineraries.createTrip(owner(session), request.title(), request.city(), stops);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", trip.id() == null ? "" : trip.id());
        out.put("saved", trip.id() != null);
        out.put("text", trip.text());
        return out;
    }

    @GetMapping("/{id}")
    public Map<String, String> timeline(@PathVariable String id, HttpSession session) {
        return Map.of("text", itineraries.timelineText(owner(session), id));
    }

    @PostMapping("/{id}/reminders")
    public Map<String, Object> reminders(@PathVariable String id, HttpSession session) {
        return itineraries.toReminders(owner(session), id);
    }

    @GetMapping("/{id}/checklist")
    public Map<String, Object> checklist(@PathVariable String id, HttpSession session) {
        return itineraries.checklist(owner(session), id);
    }

    @ExceptionHandler({IllegalArgumentException.class, java.time.DateTimeException.class})
    public ResponseEntity<Map<String, String>> invalid(RuntimeException error) {
        return ResponseEntity.badRequest().body(Map.of("error", "行程参数无效，请检查日期、时间或行程编号"));
    }
}
