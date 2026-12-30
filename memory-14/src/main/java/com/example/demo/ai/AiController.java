package com.example.demo.ai;

import com.example.demo.anime.AnimeImageRecognitionService;
import com.example.demo.anime.AnimeService;
import com.example.demo.chat.ChatMemoryService;
import com.example.demo.chat.VectorStoreService;
import com.example.demo.diagnosis.AiDiagnosisException;
import com.example.demo.diagnosis.AiFailure;
import com.example.demo.diagnosis.AiFailureNarrator;
import com.example.demo.intent.IntentDomain;
import com.example.demo.intent.IntentJudgement;
import com.example.demo.intent.IntentProperties;
import com.example.demo.intent.IntentRecognitionService;
import com.example.demo.vision.VisionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Collectors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "spring.ai.enabled", havingValue = "true", matchIfMissing = false)
public class AiController {

    private final SpringAiChatService springAiChatService;
    private final ToolCallingService toolCallingService;
    private final AnimeImageRecognitionService animeImageRecognitionService;
    private final AnimeService animeService;
    private final AnimeEventService animeEventService;
    private final ChatMemoryService chatMemoryService;
    private final VectorStoreService vectorStoreService;
    private final VisionService visionService;
    private final AiFailureNarrator failureNarrator;
    private final IntentRecognitionService intentRecognitionService;
    private final IntentProperties intentProperties;
    private final Map<String, String> conversationCities = new ConcurrentHashMap<>();

    /** SSE 流式对话执行器：虚拟线程，任务结束即释放 */
    private final ExecutorService streamExecutor = Executors.newVirtualThreadPerTaskExecutor();

    @PostMapping("/chat")
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, String> request) {
        AssistantProfile profile = AssistantProfile.resolve(request.get("assistant"));
        String conversationId = profile.conversationId(request.get("conversationId"));
        String message = requireMessage(request.get("message"));
        String systemPrompt = profile.systemPromptNow();
        log.info("{} chat: {}", profile, message.length() > 50 ? message.substring(0, 50) + "..." : message);
        Map<String, Object> response = new HashMap<>();
        try {
            Set<String> tools = narrowToolsByIntent(profile,
                    profile.tools(toolCallingService.getRegisteredToolNames()), message, conversationId, response);
            String result = springAiChatService.chatWithTools(
                    message,
                    systemPrompt,
                    tools,
                    conversationId);
            
            result = sanitizeUnannouncedEventAnswer(result, null);
            response.put("success", true);
            response.put("content", result);
        } catch (Exception e) {
            log.error("AI chat failed", e);
            response.put("success", false);
            attachFailure(response, e, message);
        }
        return ResponseEntity.ok(response);
    }

    /**
     * SSE 流式对话（独立助手身份 + 工具 + 记忆 + RAG）。POST 返回 text/event-stream，
     * 事件：增量 data 帧、event:done、event:error。
     */
    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter chatStream(@RequestBody Map<String, String> request) {
        AssistantProfile profile = AssistantProfile.resolve(request.get("assistant"));
        String message = requireMessage(request.get("message"));
        String conversationId = profile.conversationId(request.get("conversationId"));
        String systemPrompt = profile.systemPromptNow();
        SseEmitter emitter = new SseEmitter(120_000L);
        AtomicBoolean cancelled = new AtomicBoolean(false);
        emitter.onTimeout(() -> { cancelled.set(true); emitter.complete(); });
        emitter.onError(e -> cancelled.set(true));

        // 登录态必须在 Servlet 线程上取到再带进虚拟线程；子线程没有 HttpSession。
        String userId = UserContextHolder.getUserId();
        String navigationId = UserContextHolder.getNavigationId();
        streamExecutor.submit(() -> {
            UserContextHolder.setUserId(userId);
            UserContextHolder.setNavigationId(navigationId);
            try {
                toolCallingService.chatWithToolsStream(systemPrompt, message,
                        profile.tools(toolCallingService.getRegisteredToolNames()), conversationId, delta -> {
                    if (cancelled.get()) throw new IllegalStateException("client disconnected");
                    try {
                        emitter.send(SseEmitter.event().data(delta));
                    } catch (IOException io) {
                        cancelled.set(true);
                        throw new IllegalStateException("send failed", io);
                    }
                });
                emitter.send(SseEmitter.event().name("done").data("[DONE]"));
                emitter.complete();
            } catch (Exception e) {
                log.error("Stream chat failed: {}", e.getMessage());
                try {
                    if (!cancelled.get()) {
                        if (e instanceof AiDiagnosisException ade) {
                            // 先发规则版大白话（立即渲染，不等模型），再让模型把这套事实重写一遍。
                            // 顺序不能反：模型那一步要 2–8 秒，卡在前面会让用户以为又卡死了。
                            AiFailure failure = ade.getFailure();
                            String plain = failureNarrator.fallback(failure);
                            Map<String, Object> payload = failure.toMap();
                            payload.put("narration", plain);
                            emitter.send(SseEmitter.event().name("diagnosis")
                                    .data(com.alibaba.fastjson2.JSON.toJSONString(payload)));
                            emitter.send(SseEmitter.event().name("error").data("⚠️ " + plain));
                            String refined = failureNarrator.narrate(failure, message);
                            if (refined != null && !refined.isBlank() && !refined.equals(plain)
                                    && !cancelled.get()) {
                                emitter.send(SseEmitter.event().name("narration")
                                        .data(com.alibaba.fastjson2.JSON.toJSONString(
                                                Map.of("text", refined))));
                            }
                        } else {
                            emitter.send(SseEmitter.event().name("error")
                                    .data("流式回复中断：" + e.getMessage()));
                        }
                    }
                    emitter.complete();
                } catch (Exception sendError) {
                    emitter.completeWithError(sendError);
                }
            } finally {
                UserContextHolder.clear();
            }
        });
        return emitter;
    }

    /*
     * 这里曾经有个 isRecentAnimeMovieQuestion() 关键字短路：只要消息里同时出现「电影」类词和
     * 「最近 / 今年 / 上映 / 档期」任意一个，就绕过模型直接吐 AniList 片单。
     * 问题是「上映」几乎命中所有电影问句，用户问「最近有什么值得看的动漫电影」时，
     * 联网、口碑、日本票房全被跳过——意图本该由模型判断，写死的关键字只会越加越漏。
     * 现在统一交给模型：片单走 listAnimeMoviesByYear，时效动态走 webSearch。
     */

    private boolean isAnimeEventQuestion(String message) {
        if (message == null) return false;
        String normalized = message.toLowerCase(Locale.ROOT);
        boolean event = normalized.contains("漫展") || normalized.contains("同人展")
                || normalized.contains("动漫节") || normalized.contains("comicup");
        boolean schedule = normalized.contains("最近") || normalized.contains("后面")
                || normalized.contains("接下来") || normalized.contains("日期")
                || normalized.contains("什么时候") || normalized.contains("举行");
        boolean preference = normalized.contains("纯漫展") || normalized.contains("二次元浓度")
                || normalized.contains("不想看") || normalized.contains("排除二游") || normalized.contains("同人向");
        return event && (schedule || preference);
    }

    private Optional<String> extractCity(String message) {
        if (message == null) return Optional.empty();
        Matcher matcher = Pattern.compile("(?:我在|位于|城市是|地点在)([\\p{IsHan}]{2,8}?)(?:市|，|,|。|\\s|最近|后面|接下来)").matcher(message);
        return matcher.find() ? Optional.of(matcher.group(1)) : Optional.empty();
    }

    private String searchAnimeEvents(String message, String conversationId) {
        Optional<String> explicitCity = extractCity(message);
        if (explicitCity.isPresent() && conversationId != null && !conversationId.isBlank()) {
            conversationCities.put(conversationId, explicitCity.get());
        }
        String city = explicitCity.orElseGet(() -> conversationId == null ? "杭州"
                : conversationCities.getOrDefault(conversationId, "杭州"));
        boolean pureAnime = message != null && (message.contains("纯漫展") || message.contains("二次元浓度")
                || message.contains("不想看") || message.contains("排除二游") || message.contains("同人向"));
        return animeEventService.searchIntelligence(city, pureAnime ? message + " 排除二游" : message, 8);
    }

    @PostMapping("/chat-with-tools")
    public ResponseEntity<Map<String, Object>> chatWithTools(@RequestBody Map<String, Object> request) {
        AssistantProfile profile = AssistantProfile.resolve((String) request.get("assistant"));
        String message = requireMessage((String) request.get("message"));
        String systemPrompt = profile.systemPromptNow();
        String conversationId = profile.conversationId((String) request.get("conversationId"));
        @SuppressWarnings("unchecked")
        List<String> allowedTools = (List<String>) request.get("allowedTools");
        log.info("AnimeAI tool chat: tools={}", allowedTools);
        Map<String, Object> response = new HashMap<>();
        try {
            List<String> validatedTools = toolCallingService.validateToolNames(allowedTools);
            Set<String> allowedToolSet = profile.tools(toolCallingService.getRegisteredToolNames());
            allowedToolSet.retainAll(validatedTools);
            if (profile == AssistantProfile.ANIME && isAnimeEventQuestion(message)) {
                allowedToolSet.retainAll(Set.of("searchAnimeEventsChina"));
            }
            allowedToolSet = narrowToolsByIntent(profile, allowedToolSet, message, conversationId, response);
            String result = springAiChatService.chatWithTools(message, systemPrompt, allowedToolSet, conversationId);
            response.put("success", true);
            response.put("content", sanitizeUnannouncedEventAnswer(result, null));
            // response.put("traceId", toolResponse.getTraceId());
            // response.put("totalIterations", toolResponse.getTotalIterations());
            // response.put("totalTokens", toolResponse.getTotalTokens());
            if (false) {
                response.put("toolCallHistory", List.of());
                        
            }
            if (false)
                // response.put("generatedFiles", toolResponse.getGeneratedFiles());
            if (false) {
                // long successCount = toolResponse.getToolCallHistory().stream()
                        
                // response.put("toolsUsed", toolResponse.getToolCallHistory().size());
                // response.put("toolsSucceeded", 0);
            }
        } catch (Exception e) {
            log.error("AI tool chat failed", e);
            response.put("success", false);
            attachFailure(response, e, message);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/analyze-image")
    public ResponseEntity<Map<String, Object>> analyzeImage(@RequestBody Map<String, String> request) {
        AssistantProfile profile = AssistantProfile.resolve(request.get("assistant"));
        String conversationId = profile.conversationId(request.get("conversationId"));
        String question = request.get("question");
        Map<String, Object> response = new HashMap<>();
        try {
            String image = request.get("image");
            if (image == null || image.isBlank()) {
                throw new IllegalArgumentException("请选择图片");
            }
            String imageUrl = image.startsWith("data:") ? image : "data:image/jpeg;base64," + image;
            log.info("{} image analysis: dataLength={}", profile, image.length());
            String result = profile == AssistantProfile.ANIME
                    ? animeImageRecognitionService.recognize(imageUrl, question)
                    : visionService.analyzeImageWithCustomPrompt(imageUrl,
                            question == null || question.isBlank() ? profile.imageQuestion() : question,
                            profile.systemPrompt());
            response.put("success", true);
            response.put("content", result);
            saveShortcutResult(conversationId,
                    "用户上传图片并提问：" + (question == null || question.isBlank() ? "请识别这张图片" : question), result);
        } catch (Exception e) {
            log.error("{} image analysis failed", profile, e);
            response.put("success", false);
            if (e instanceof AiDiagnosisException) {
                attachFailure(response, e, question);
            } else {
                String error = String.valueOf(e.getMessage());
                response.put("error", error.contains("insufficient_quota") || error.contains("Free quota exhausted")
                        ? "图片识别服务额度已用完，请在模型服务控制台充值或关闭“仅使用免费额度”后重试。"
                        : error.contains("status: 429") || error.contains("1305")
                        ? "图片识别服务当前请求过于频繁（免费档有并发限制），请等几秒后重试。"
                        : "图片识别暂时失败，请稍后重试。");
            }
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/tools/registered")
    public ResponseEntity<Map<String, Object>> getRegisteredTools(@RequestParam(required = false) String assistant) {
        Map<String, Object> response = new HashMap<>();
        Set<String> tools = AssistantProfile.resolve(assistant).tools(toolCallingService.getRegisteredToolNames());
        response.put("success", true);
        response.put("data", tools);
        response.put("total", tools.size());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/tools/schema")
    public ResponseEntity<Map<String, Object>> getToolsSchema(@RequestParam(required = false) String assistant) {
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", toolCallingService.buildToolsSchema(
                AssistantProfile.resolve(assistant).tools(toolCallingService.getRegisteredToolNames())));
        return ResponseEntity.ok(response);
    }

    /**
     * 把诊断快照挂到响应上。
     *
     * <p>{@code error} 也换成大白话：老页面只读 error 字段，如果仍放 summary（「HTTP 429 ·
     * 并发超限」）等于绕过了这次改造。技术细节只留在 failure.detail 的折叠区里。
     */
    private void attachFailure(Map<String, Object> response, Exception e, String userMessage) {
        if (e instanceof AiDiagnosisException ade) {
            AiFailure failure = ade.getFailure();
            String narration = failureNarrator.narrate(failure, userMessage);
            Map<String, Object> payload = failure.toMap();
            payload.put("narration", narration);
            response.put("failure", payload);
            response.put("narration", narration);
            response.put("error", narration);
            response.put("suggestion", failure.getSuggestion());
        } else {
            response.put("error", e.getMessage());
        }
    }

    /**
     * 用交叉验证的意图结果裁剪工具面。
     *
     * <p>三个约束，缺一不可：
     * ① 只有 intent.enabled=true 才介入，关闭时链路与改造前完全一致；
     * ② 判定域与当前人格域不一致时不动工具面——人格仍由页面决定，避免用户在看动漫页时
     *    被悄悄切成绿意管家；
     * ③ 裁完不足 2 个工具就放弃裁剪。只剩一个工具时模型没有备选，该工具一失败整轮就哑火，
     *    比不裁剪更糟。
     */
    private Set<String> narrowToolsByIntent(AssistantProfile profile, Set<String> tools, String message,
                                            String conversationId, Map<String, Object> response) {
        if (!intentProperties.isEnabled() || message == null || message.isBlank()) return tools;
        try {
            IntentJudgement judgement = intentRecognitionService.recognizeForConversation(
                    message, conversationId, IntentDomain.fromId(profile.id()));
            response.put("intent", judgement.summary());
            if (!intentProperties.isNarrowTools() || judgement.toolHints().isEmpty()) return tools;
            boolean sameDomain = judgement.domain() == IntentDomain.COMMON
                    || judgement.domain().id().equals(profile.id());
            if (!sameDomain) return tools;
            Set<String> narrowed = new HashSet<>(tools);
            narrowed.retainAll(judgement.toolHints());
            return narrowed.size() >= 2 ? narrowed : tools;
        } catch (Exception e) {
            log.warn("Intent narrowing skipped: {}", e.getMessage());
            return tools;
        }
    }

    private String requireMessage(String message) {
        if (message == null || message.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "消息不能为空");
        }
        return message;
    }

    private Map<String, Object> convertToolCallResult(ToolCallResult result) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("toolName", result.getToolName());
        map.put("success", result.isSuccess());
        map.put("duration", result.getDurationMs() + "ms");
        if (result.isSuccess()) {
            String out = result.getResult();
            map.put("output", out != null && out.length() > 500 ? out.substring(0, 500) + "..." : out);
        } else {
            map.put("error", result.getErrorMessage());
        }
        return map;
    }

    private void saveShortcutResult(String conversationId, String userMessage, String assistantReply) {
        if (conversationId == null || conversationId.isBlank()) return;
        try {
            chatMemoryService.saveMessagePair(conversationId, userMessage, assistantReply);
            vectorStoreService.saveMessage(conversationId, userMessage, assistantReply);
        } catch (Exception e) {
            log.warn("Failed to save shortcut response for conversation {}: {}", conversationId, e.getMessage());
        }
    }

    private String sanitizeUnannouncedEventAnswer(String answer, ToolCallResponse toolResponse) {
        if (answer == null || toolResponse == null || toolResponse.getToolCallHistory() == null) return answer;
        boolean unannounced = toolResponse.getToolCallHistory().stream()
                .filter(result -> "searchAnimeEventsChina".equals(result.getToolName()))
                .map(ToolCallResult::getResult).filter(Objects::nonNull)
                .anyMatch(result -> result.contains("尚未官宣"));
        if (!unannounced) return answer;
        return answer.lines()
                .filter(line -> !line.contains("大概率") && !line.contains("按照往届")
                        && !line.contains("一年一届") && !line.contains("半年一届")
                        && !line.contains("预计在") && !line.contains("可能在")
                        && !line.contains("如果延续") && !line.contains("推测")
                        && !line.contains("一旦官方发布") && !line.contains("官宣后通知")
                        && !(line.contains("设置") && line.contains("活动提醒") && line.contains("官方"))
                        && !line.matches(".*(?:明年|后年|下一年).*(?:春|夏|秋|冬|月|届).*")
                        && !line.matches(".*(?:第八届|下一届).*(?:202[0-9]年|春|夏|秋|冬).*")
                        && !(line.contains("2025年") && line.contains("梦乡")))
                .collect(Collectors.joining("\n"));
    }
}
