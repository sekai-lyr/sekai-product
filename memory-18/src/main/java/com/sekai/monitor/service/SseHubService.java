package com.sekai.monitor.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

@Slf4j
@Service
@RequiredArgsConstructor
public class SseHubService {

    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();
    private final RedisCacheService redisCacheService;

    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(0L);
        emitters.add(emitter);

        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> {
            emitters.remove(emitter);
            emitter.complete();
        });
        emitter.onError(ex -> emitters.remove(emitter));

        try {
            Map<String, Object> welcome = new LinkedHashMap<>();
            welcome.put("id", UUID.randomUUID().toString());
            welcome.put("type", "connected");
            welcome.put("title", "实时事件流已建立连接");
            welcome.put("severity", "INFO");
            welcome.put("timestamp", LocalDateTime.now().format(TS_FMT));
            welcome.put("clients", emitters.size());
            emitter.send(SseEmitter.event().name("connected").data(welcome));
        } catch (IOException e) {
            emitters.remove(emitter);
        }
        return emitter;
    }

    public void publish(String eventType, String title, String severity, Object payload, boolean persistToRecent) {
        Map<String, Object> envelope = new LinkedHashMap<>();
        envelope.put("id", UUID.randomUUID().toString().substring(0, 8));
        envelope.put("type", eventType);
        envelope.put("title", title);
        envelope.put("severity", severity == null ? "INFO" : severity);
        envelope.put("timestamp", LocalDateTime.now().format(TS_FMT));
        envelope.put("payload", payload);

        if (persistToRecent) {
            redisCacheService.pushRecentEvent(envelope);
        }

        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(eventType).data(envelope));
            } catch (Exception ex) {
                emitters.remove(emitter);
            }
        }
    }

    public void sendHeartbeat() {
        if (emitters.isEmpty()) return;
        Map<String, Object> beat = Map.of(
                "timestamp", LocalDateTime.now().format(TS_FMT),
                "clients", emitters.size()
        );
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name("heartbeat").data(beat));
            } catch (Exception ex) {
                emitters.remove(emitter);
            }
        }
    }

    public int getActiveClientCount() {
        return emitters.size();
    }

    public List<Map<String, Object>> getRecentEvents(int limit) {
        return redisCacheService.getRecentEvents(limit);
    }
}
