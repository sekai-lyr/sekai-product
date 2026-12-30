package com.sekai.game.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.game.repository.CardRepository;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.Semaphore;

@Service
public class RuleResolutionService {
    private final CardRepository cards;
    private final ObjectMapper mapper = new ObjectMapper();
    private final Semaphore workerSlots = new Semaphore(2);

    public RuleResolutionService(CardRepository cards) { this.cards = cards; }

    // Stateless server-side resolution, not a replacement for authoritative PvP sessions.
    public Map<String, Object> resolve(Map<String, Object> request) {
        if (request == null) return Map.of("success", false, "error", "缺少结算请求");
        String ruleId = String.valueOf(request.get("ruleId"));
        var card = cards.findById(ruleId).orElse(null);
        if (card == null || !"rule".equals(card.getType()) || !Boolean.TRUE.equals(card.getEnabled())) {
            return Map.of("success", false, "error", "规则不存在或尚未实现");
        }
        return execute(request, "backend-rule-resolver.mjs");
    }

    public Map<String, Object> playPvp(Map<String, Object> request) {
        return execute(request, "pvp-resolver.mjs");
    }

    private Map<String, Object> execute(Map<String, Object> request, String script) {
        if (!workerSlots.tryAcquire()) return Map.of("success", false, "error", "规则执行器繁忙");
        Process process = null;
        try {
            byte[] payload = mapper.writeValueAsBytes(request);
            if (payload.length > 1_000_000) return Map.of("success", false, "error", "对局输入过大");
            var worker = Path.of("src/main/resources/static/scripts", script).toAbsolutePath();
            process = new ProcessBuilder("node", worker.toString()).start();
            Process running = process;
            var output = CompletableFuture.supplyAsync(() -> {
                try { return running.getInputStream().readAllBytes(); }
                catch (Exception error) { throw new IllegalStateException(error); }
            });
            var errors = CompletableFuture.supplyAsync(() -> {
                try { return running.getErrorStream().readAllBytes(); }
                catch (Exception error) { throw new IllegalStateException(error); }
            });
            try (var stdin = process.getOutputStream()) { stdin.write(payload); }
            if (!process.waitFor(5, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                return Map.of("success", false, "error", "规则结算超时");
            }
            if (process.exitValue() != 0) {
                errors.get(1, TimeUnit.SECONDS);
                return Map.of("success", false, "error", "规则执行进程失败");
            }
            return mapper.readValue(new String(output.get(1, TimeUnit.SECONDS), StandardCharsets.UTF_8), new TypeReference<>() {});
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            return Map.of("success", false, "error", "规则执行中断");
        } catch (Exception error) {
            return Map.of("success", false, "error", "规则执行服务不可用");
        } finally {
            if (process != null && process.isAlive()) process.destroyForcibly();
            workerSlots.release();
        }
    }
}
