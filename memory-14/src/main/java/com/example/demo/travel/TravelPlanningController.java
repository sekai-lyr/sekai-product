package com.example.demo.travel;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

/** 管理接口的归属来自登录态，不接受前端或模型指定用户。 */
@RestController
@RequestMapping("/api/travel")
@RequiredArgsConstructor
public class TravelPlanningController {
    private final TravelPlanningService service;
    public record ReminderRequest(String title, String eventTime, Integer minutesBefore) {}
    private String owner(HttpSession session) {
        String owner = (String) session.getAttribute("user");
        TravelPlanningService.requireOwner(owner);
        return owner;
    }
    @GetMapping("/items")
    public List<TravelPlanningService.Item> list(HttpSession session) { return service.list(owner(session)); }
    @PostMapping("/reminders")
    public TravelPlanningService.Item reminder(@RequestBody ReminderRequest request, HttpSession session) {
        return service.reminder(owner(session), request.title(), request.eventTime(), request.minutesBefore());
    }
    @PostMapping("/items/{id}/cancel")
    public Map<String, Boolean> cancel(@PathVariable String id, HttpSession session) {
        service.cancel(owner(session), id); return Map.of("success", true);
    }
    @GetMapping("/reminders/{id}/calendar")
    public ResponseEntity<String> calendar(@PathVariable String id, HttpSession session) {
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("text/calendar;charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=travel-reminder.ics")
                .body(service.calendar(owner(session), id));
    }
    @ExceptionHandler({IllegalArgumentException.class, java.time.DateTimeException.class})
    public ResponseEntity<Map<String, String>> invalid(RuntimeException error) {
        return ResponseEntity.badRequest().body(Map.of("error", "参数无效，请检查日期、时间或记录状态"));
    }
}
