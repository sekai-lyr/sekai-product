package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.chat.ChatMemoryService;
import com.example.demo.chat.ChatMessage;
import com.example.demo.chat.LlmService;
import com.example.demo.chat.VectorStoreService;
import com.example.demo.chat.event.VectorSaveEvent;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.lang.reflect.Method;
import java.lang.reflect.Parameter;
import java.nio.file.Path;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;
import java.util.function.Consumer;

@Slf4j
@Service
public class ToolCallingService {

    private static final int MAX_ITERATIONS = 5;

    private final LlmService llmService;
    private final ChatMemoryService chatMemoryService;
    private final VectorStoreService vectorStoreService;
    private final AssistantKnowledgeService knowledgeService;
    private final org.springframework.context.ApplicationEventPublisher eventPublisher;
    private final Map<String, ToolInfo> toolRegistry = new LinkedHashMap<>();
    private final ExecutorService toolExecutor;

    @Autowired
    public ToolCallingService(LlmService llmService, SpringAiTools springAiTools,
                              TravelTools travelTools, TravelLabTools travelLabTools,
                              ChatMemoryService chatMemoryService,
                              VectorStoreService vectorStoreService,
                              org.springframework.context.ApplicationEventPublisher eventPublisher,
                              AssistantKnowledgeService knowledgeService) {
        this.llmService = llmService;
        this.chatMemoryService = chatMemoryService;
        this.vectorStoreService = vectorStoreService;
        this.knowledgeService = knowledgeService;
        this.eventPublisher = eventPublisher;
        this.toolExecutor = Executors.newFixedThreadPool(
                Math.min(Runtime.getRuntime().availableProcessors(), 4),
                r -> { Thread t = new Thread(r, "tool-executor"); t.setDaemon(true); return t; });
        registerTools(springAiTools);
        registerTools(travelTools);
        registerTools(travelLabTools);
        log.info("ToolCallingService initialized with {} tools + memory + RAG", toolRegistry.size());
    }

    /** 兼容旧测试/旧调用方的简化构造：不注册旅行专用工具。 */
    public ToolCallingService(LlmService llmService, SpringAiTools springAiTools,
                              ChatMemoryService chatMemoryService,
                              VectorStoreService vectorStoreService,
                              org.springframework.context.ApplicationEventPublisher eventPublisher,
                              AssistantKnowledgeService knowledgeService) {
        this(llmService, springAiTools, null, null, chatMemoryService, vectorStoreService,
                eventPublisher, knowledgeService);
    }

    // ============ Public API ============

    public ToolCallResponse chatWithTools(String systemPrompt, String userMessage) {
        return chatWithTools(systemPrompt, userMessage, null, null);
    }

    public ToolCallResponse chatWithTools(String systemPrompt, String userMessage,
                                           Set<String> allowedToolNames) {
        return chatWithTools(systemPrompt, userMessage, allowedToolNames, null);
    }

    /** Full-featured: with conversation memory + RAG context */
    public ToolCallResponse chatWithTools(String systemPrompt, String userMessage,
                                           Set<String> allowedToolNames, String conversationId) {
        return doChatWithTools(systemPrompt, userMessage, allowedToolNames, conversationId, null);
    }

    public ToolCallResponse chatWithToolsStream(String systemPrompt, String userMessage,
                                                Set<String> allowedToolNames, String conversationId,
                                                Consumer<String> onDelta) {
        return doChatWithTools(systemPrompt, userMessage, allowedToolNames, conversationId, onDelta);
    }

    private ToolCallResponse doChatWithTools(String systemPrompt, String userMessage,
                                             Set<String> allowedToolNames, String conversationId,
                                             Consumer<String> onDelta) {
        String traceId = UUID.randomUUID().toString().substring(0, 8);
        MDC.put("traceId", traceId);
        log.info("[Trace:{}] Tool chat started, convId={}, msgLen={}",
                traceId, conversationId, userMessage.length());

        // Set conversation context for tools
        if (conversationId != null && !conversationId.isBlank()) {
            UserContextHolder.setConversationId(conversationId);
        }

        JSONArray messages = new JSONArray();

        // 1. System prompt (with optional RAG)
        String effectivePrompt = systemPrompt;
        String assistant = AssistantProfile.knowledgeDomain(conversationId);
        effectivePrompt += "\n\n# Independent reference library\n" + knowledgeService.context(assistant, userMessage);
        if (conversationId != null && !conversationId.isBlank()) {
            effectivePrompt += "\n\n# Runtime Context\nCurrent conversationId: " + conversationId
                    + "\nUse this exact conversationId when calling reminder tools.";
        }
        if (conversationId != null && !conversationId.isBlank() && vectorStoreService != null) {
            try {
                List<String> ragResults = vectorStoreService.searchSimilar(userMessage, conversationId);
                if (ragResults != null && !ragResults.isEmpty()) {
                    StringBuilder ragCtx = new StringBuilder("\n\n# Local conversation records (RAG; historical statements, not verified reference sources)\n");
                    for (int i = 0; i < Math.min(ragResults.size(), 3); i++) {
                        ragCtx.append("[").append(i + 1).append("] ").append(ragResults.get(i)).append("\n");
                    }
                    effectivePrompt += ragCtx.toString();
                } else {
                    effectivePrompt += "\n本轮自动检索没有找到匹配的本地会话记录，不代表联网搜索无结果。";
                }
            } catch (Exception e) { log.debug("RAG skipped: {}", e.getMessage()); }
        }

        JSONObject sysMsg = new JSONObject();
        sysMsg.put("role", "system");
        sysMsg.put("content", effectivePrompt != null ? effectivePrompt : "");
        messages.add(sysMsg);

        // 2. Conversation history from MySQL (rolling summary)
        if (conversationId != null && !conversationId.isBlank() && chatMemoryService != null) {
            try {
                List<ChatMessage> history = chatMemoryService.buildPromptMessages(
                        conversationId, null, userMessage);
                // Skip first (system) and last (current user), add middle ones
                for (int i = 0; i < history.size(); i++) {
                    ChatMessage msg = history.get(i);
                    if (msg.getRole().equals("system")) {
                        if (msg.getContent() != null && msg.getContent().startsWith("【对话摘要】")) {
                            JSONObject summaryMsg = new JSONObject();
                            summaryMsg.put("role", "system");
                            summaryMsg.put("content", msg.getContent());
                            messages.add(summaryMsg);
                        }
                        continue;
                    }
                    JSONObject histMsg = new JSONObject();
                    histMsg.put("role", msg.getRole());
                    histMsg.put("content", msg.getContent());
                    messages.add(histMsg);
                }
            } catch (Exception e) {
                log.warn("History load failed: {}", e.getMessage());
                JSONObject userMsg = new JSONObject();
                userMsg.put("role", "user");
                userMsg.put("content", userMessage);
                messages.add(userMsg);
            }
        } else {
            // No history: just add current user message
            JSONObject userMsg = new JSONObject();
            userMsg.put("role", "user");
            userMsg.put("content", userMessage);
            messages.add(userMsg);
        }

        // 3. Execute tool loop
        try {
            ToolCallResponse response = executeToolLoop(messages, allowedToolNames, traceId, conversationId, onDelta);

            // 4. Save to memory
            if (conversationId != null && !conversationId.isBlank() && chatMemoryService != null && response.getText() != null) {
                try {
                    // MySQL 历史同步保存（保证下一轮可读到）
                    chatMemoryService.saveMessagePair(conversationId, userMessage, response.getText());
                    // 向量保存（embedding+SQLite 写）走异步事件，移出请求路径
                    eventPublisher.publishEvent(
                            new VectorSaveEvent(conversationId, userMessage, response.getText()));
                } catch (Exception e) { log.warn("Failed to save memory: {}", e.getMessage()); }
            }
            return response;
        } finally {
            UserContextHolder.clear();
            MDC.remove("traceId");
        }
    }

    // ============ Tool Registry ============

    public Set<String> getRegisteredToolNames() { return new HashSet<>(toolRegistry.keySet()); }

    public JSONArray buildToolsSchema() { return buildToolsSchema(null); }

    public JSONArray buildToolsSchema(Set<String> allowedToolNames) {
        JSONArray tools = new JSONArray();
        for (Map.Entry<String, ToolInfo> entry : toolRegistry.entrySet()) {
            if (allowedToolNames != null && !allowedToolNames.contains(entry.getKey())) continue;
            ToolInfo ti = entry.getValue();
            JSONObject tool = new JSONObject();
            tool.put("type", "function");
            JSONObject fn = new JSONObject();
            fn.put("name", entry.getKey());
            fn.put("description", ti.annotation.description().isEmpty() ? entry.getKey() : ti.annotation.description());
            fn.put("parameters", buildParametersSchema(ti.method));
            tool.put("function", fn);
            tools.add(tool);
        }
        return tools;
    }

    public List<String> validateToolNames(List<String> requestedTools) {
        if (requestedTools == null || requestedTools.isEmpty()) return new ArrayList<>(toolRegistry.keySet());
        return requestedTools.stream().filter(toolRegistry::containsKey).collect(Collectors.toList());
    }

    // ============ Internals (unchanged) ============

    private void registerTools(Object obj) {
        if (obj == null) return;
        for (Method m : obj.getClass().getDeclaredMethods()) {
            Tool ann = m.getAnnotation(Tool.class);
            if (ann != null) {
                String name = ann.name().isEmpty() ? m.getName() : ann.name();
                toolRegistry.put(name, new ToolInfo(obj, m, ann));
            }
        }
    }

    private JSONObject buildParametersSchema(Method method) {
        JSONObject p = new JSONObject(); p.put("type", "object");
        JSONObject props = new JSONObject(); JSONArray req = new JSONArray();
        for (Parameter param : method.getParameters()) {
            JSONObject ps = new JSONObject(); ps.put("type", getJsonType(param.getType()));
            ToolParam pa = param.getAnnotation(ToolParam.class);
            ps.put("description", pa != null && !pa.description().isEmpty() ? pa.description() : "Param: " + param.getName());
            props.put(param.getName(), ps);
            if (pa == null || pa.required()) req.add(param.getName());
        }
        p.put("properties", props);
        if (!req.isEmpty()) p.put("required", req);
        return p;
    }

    private String getJsonType(Class<?> t) {
        if (t == String.class) return "string";
        if (t == int.class || t == Integer.class || t == long.class || t == Long.class) return "integer";
        if (t == double.class || t == Double.class || t == float.class || t == Float.class) return "number";
        if (t == boolean.class || t == Boolean.class) return "boolean";
        if (t.isArray() || List.class.isAssignableFrom(t)) return "array";
        return "object";
    }

    private ToolCallResponse executeToolLoop(JSONArray messages, Set<String> allowedToolNames, String traceId,
                                              String conversationId, Consumer<String> onDelta) {
        JSONArray tools = buildToolsSchema(allowedToolNames);
        List<ToolCallResult> history = new ArrayList<>();
        List<Path> files = new ArrayList<>();
        StringBuilder text = new StringBuilder();
        long tokens = 0;
        // 工具在线程池里执行，Servlet 线程的 Session 不会自动传过去；先取一次登录态再带进子线程。
        String userId = UserContextHolder.getUserId();
        String navigationId = UserContextHolder.getNavigationId();

        for (int i = 0; i < MAX_ITERATIONS; i++) {
            log.info("[Trace:{}] Iteration {}/{}", traceId, i + 1, MAX_ITERATIONS);
            try {
                JSONObject resp = onDelta == null ? llmService.chatWithTools(messages, tools)
                        : llmService.streamChatWithTools(messages, tools, onDelta);
                tokens += extractTokens(resp);
                if (hasToolCalls(resp)) {
                    JSONObject am = getAssistantMessage(resp);
                    if (am != null) messages.add(am);
                    List<ToolCallInfo> calls = parseToolCalls(resp);
                    for (ToolCallInfo tc : calls) {
                        Future<ToolCallResult> future = toolExecutor.submit(() -> {
                            long start = System.currentTimeMillis();
                            try {
                                if (allowedToolNames != null && !allowedToolNames.contains(tc.toolName)) {
                                    throw new IllegalArgumentException("Tool is not available for this assistant: " + tc.toolName);
                                }
                                UserContextHolder.setUserId(userId);
                                UserContextHolder.setNavigationId(navigationId);
                                UserContextHolder.setConversationId(conversationId);
                                String r = executeTool(tc.toolName, tc.arguments);
                                long dur = System.currentTimeMillis() - start;
                                return ToolCallResult.success(traceId, tc.toolName, tc.arguments, r, dur);
                            } catch (Exception e) {
                                String message;
                                if (e instanceof com.example.demo.diagnosis.AiDiagnosisException ade) {
                                    // 工具里的 AI 调用失败（限流/额度/鉴权）要连同归因一起交给模型，
                                    // 否则模型只能笼统说"工具失败了"，用户看不出是不是额度问题。
                                    // 后面这句是给模型的写作要求：归因文本里全是错误码，直接转述等于没解释。
                                    message = ade.getFailure().toPlainText()
                                            + "\n\n[以下是给你的写作要求，不要原样输出给用户] 用大白话向用户解释："
                                            + "先说哪一步没做成，再说大概是什么原因，最后说现在能怎么办。"
                                            + "不要出现错误码、HTTP 状态码和英文术语。";
                                } else {
                                    // 异常信息为空时退回类名，避免用户只看到「异常：null」
                                    message = e.getMessage() == null || e.getMessage().isBlank()
                                            ? e.getClass().getSimpleName() : e.getMessage();
                                }
                                log.warn("[Trace:{}] Tool {} threw {}", traceId, tc.toolName, e.toString());
                                return ToolCallResult.error(traceId, tc.toolName, tc.arguments, message,
                                        System.currentTimeMillis() - start);
                            } finally {
                                UserContextHolder.clear();
                            }
                        });
                        ToolCallResult cr;
                        try {
                            long timeout = "generateImage".equals(tc.toolName) ? 90
                                    : "synthesizeSpeech".equals(tc.toolName) ? 30 : 10;
                            cr = future.get(timeout, TimeUnit.SECONDS);
                        } catch (TimeoutException te) {
                            future.cancel(true);
                            log.warn("[Trace:{}] Tool {} timed out, cancelled", traceId, tc.toolName);
                            cr = ToolCallResult.error(traceId, tc.toolName, tc.arguments,
                                    "工具执行超时，未能确认操作完成。", 0L);
                        }
                        history.add(cr);
                        log.info("[Trace:{}] Tool {} {} in {}ms -> {}", traceId, cr.getToolName(),
                                cr.isSuccess() ? "ok" : "failed", cr.getDurationMs(),
                                abbreviate(cr.getResult() == null ? cr.getErrorMessage() : cr.getResult(), 300));
                        files.addAll(extractGeneratedFiles(cr.getResult()));
                        JSONObject tm = new JSONObject();
                        tm.put("role", "tool"); tm.put("tool_call_id", tc.id);
                        tm.put("content", cr.getResult()); messages.add(tm);
                    }
                    if (allowedToolNames != null && allowedToolNames.size() == 1) {
                        tools = new JSONArray();
                    }
                } else {
                    String c = getTextContent(resp);
                    if (c != null && !c.isBlank()) text.append(c);
                    break;
                }
            } catch (com.example.demo.diagnosis.AiDiagnosisException ade) {
                // 保留归因信息向上冒泡，SSE 层才能把「限流 / 额度 / 超时」原样告诉前端
                log.error("[Trace:{}] Iteration {} failed: {}", traceId, i, ade.getFailure().getSummary());
                throw ade;
            } catch (Exception e) {
                log.error("[Trace:{}] Iteration {} failed: {}", traceId, i, e.getMessage());
                throw new IllegalStateException("AI 服务调用失败", e);
            }
        }
        // 迭代次数用尽但模型还没给出结论时，关闭工具再请求一次，让它基于已拿到的结果作答。
        // 否则只能把工具原始输出（典型是搜索结果全文）直接当回答推给用户。
        if (text.isEmpty() && !history.isEmpty()) {
            try {
                JSONArray closingMessages = new JSONArray();
                closingMessages.addAll(messages);
                closingMessages.add(JSONObject.of("role", "user", "content",
                        "请基于以上工具返回的结果，直接回答我最初的问题。不要再调用工具，"
                                + "也不要原样粘贴工具输出；结果不足就说明缺什么，不要编造。"));
                JSONObject closing = onDelta == null
                        ? llmService.chatWithTools(closingMessages, new JSONArray())
                        : llmService.streamChatWithTools(closingMessages, new JSONArray(), onDelta);
                String summary = getTextContent(closing);
                if (summary != null && !summary.isBlank()) {
                    text.append(summary);
                    log.info("[Trace:{}] Closing summary produced {} chars after {} tool calls",
                            traceId, summary.length(), history.size());
                } else {
                    log.warn("[Trace:{}] Closing summary returned empty content", traceId);
                }
            } catch (Exception e) {
                log.warn("[Trace:{}] Closing summary failed: {}", traceId, e.getMessage());
            }
        }
        if (text.isEmpty()) {
            for (int index = history.size() - 1; index >= 0; index--) {
                ToolCallResult result = history.get(index);
                if (result.isSuccess() && result.getResult() != null && !result.getResult().isBlank()) {
                    // 最后兜底也要标明这是未经整理的原始结果，避免被当成结论
                    String fallback = "工具已返回结果，但我没能整理成结论。以下是原始内容：\n\n" + result.getResult();
                    text.append(fallback);
                    if (onDelta != null) onDelta.accept(fallback);
                    break;
                }
            }
        }
        if (text.isEmpty()) throw new IllegalStateException("AI 未返回回复内容，请稍后重试");
        return ToolCallResponse.builder().text(text.toString()).toolCallHistory(history)
                .generatedFiles(files).totalIterations(history.size()).totalTokens(tokens).traceId(traceId).build();
    }

    // ----- JSON parsing helpers -----
    private boolean hasToolCalls(JSONObject resp) {
        JSONArray choices = resp.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) return false;
        JSONObject msg = choices.getJSONObject(0).getJSONObject("message");
        if (msg == null) return false;
        JSONArray tc = msg.getJSONArray("tool_calls");
        return tc != null && !tc.isEmpty();
    }

    private JSONObject getAssistantMessage(JSONObject resp) {
        JSONArray choices = resp.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) return null;
        return choices.getJSONObject(0).getJSONObject("message");
    }

    private String getTextContent(JSONObject resp) {
        JSONArray choices = resp.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) return null;
        return choices.getJSONObject(0).getJSONObject("message").getString("content");
    }

    private long extractTokens(JSONObject resp) {
        try {
            JSONObject usage = resp.getJSONObject("usage");
            return usage != null ? usage.getLongValue("total_tokens") : 0;
        } catch (Exception e) { return 0; }
    }

    private List<ToolCallInfo> parseToolCalls(JSONObject resp) {
        List<ToolCallInfo> list = new ArrayList<>();
        JSONArray choices = resp.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) return list;
        JSONArray tc = choices.getJSONObject(0).getJSONObject("message").getJSONArray("tool_calls");
        if (tc == null) return list;
        for (int i = 0; i < tc.size(); i++) {
            JSONObject t = tc.getJSONObject(i);
            JSONObject fn = t.getJSONObject("function");
            list.add(new ToolCallInfo(t.getString("id"), fn.getString("name"),
                    fn.getJSONObject("arguments") != null ? fn.getJSONObject("arguments") : new JSONObject()));
        }
        return list;
    }

    // ----- Tool execution -----
    private String executeTool(String name, JSONObject args) throws Exception {
        ToolInfo ti = toolRegistry.get(name);
        if (ti == null) throw new IllegalArgumentException("Unknown tool: " + name);
        Parameter[] params = ti.method.getParameters();
        Object[] argVals = new Object[params.length];
        for (int i = 0; i < params.length; i++) {
            String pn = params[i].getName();
            argVals[i] = args != null && args.containsKey(pn) ? convertArg(args.get(pn), params[i].getType()) : defaultVal(params[i].getType());
        }
        ti.method.setAccessible(true);
        try {
            return convertResult(ti.method.invoke(ti.target, argVals));
        } catch (java.lang.reflect.InvocationTargetException e) {
            // 反射调用会把真实异常包一层，且外层 message 常为 null，这里还原成原始异常
            Throwable cause = e.getCause() != null ? e.getCause() : e;
            if (cause instanceof Exception exception) throw exception;
            if (cause instanceof Error error) throw error;
            throw new IllegalStateException(cause.getClass().getSimpleName(), cause);
        }
    }

    private Object convertArg(Object v, Class<?> t) {
        if (v == null) return defaultVal(t);
        if (t == String.class) return v.toString();
        if (t == int.class || t == Integer.class) return Integer.parseInt(v.toString());
        if (t == long.class || t == Long.class) return Long.parseLong(v.toString());
        if (t == double.class || t == Double.class) return Double.parseDouble(v.toString());
        if (t == boolean.class || t == Boolean.class) return Boolean.parseBoolean(v.toString());
        return v;
    }

    private Object defaultVal(Class<?> t) {
        if (t == String.class) return "";
        if (t == int.class || t == Integer.class) return 0;
        if (t == long.class || t == Long.class) return 0L;
        if (t == double.class || t == Double.class) return 0.0;
        if (t == boolean.class || t == Boolean.class) return false;
        return null;
    }

    private String convertResult(Object r) {
        if (r == null) return "";
        if (r instanceof String) return (String) r;
        return JSON.toJSONString(r);
    }

    private String abbreviate(String value, int max) {
        if (value == null) return "";
        String oneLine = value.replaceAll("\\s+", " ").trim();
        return oneLine.length() > max ? oneLine.substring(0, max) + "..." : oneLine;
    }

    private List<Path> extractGeneratedFiles(String r) {
        List<Path> fs = new ArrayList<>();
        if (r == null) return fs;
        try {
            if (r.startsWith("[IMAGE:") && r.contains("]")) fs.add(Path.of(r.substring(7, r.indexOf("]"))));
            if (r.startsWith("[AUDIO:") && r.contains("]")) fs.add(Path.of(r.substring(7, r.indexOf("]"))));
        } catch (Exception ignored) {}
        return fs;
    }

    public void shutdown() { toolExecutor.shutdown(); try { toolExecutor.awaitTermination(5, TimeUnit.SECONDS); } catch (InterruptedException e) { toolExecutor.shutdownNow(); } }

    private static class ToolInfo { final Object target; final Method method; final Tool annotation;
        ToolInfo(Object t, Method m, Tool a) { this.target = t; this.method = m; this.annotation = a; } }
    private static class ToolCallInfo { final String id, toolName; final JSONObject arguments;
        ToolCallInfo(String i, String n, JSONObject a) { this.id = i; this.toolName = n; this.arguments = a; } }
}

