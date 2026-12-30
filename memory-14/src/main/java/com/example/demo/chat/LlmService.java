package com.example.demo.chat;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.chat.event.VectorSaveEvent;
import com.example.demo.config.DashScopeConfig;
import com.example.demo.diagnosis.AiDiagnoser;
import com.example.demo.diagnosis.AiStage;
import com.example.demo.utils.JsonUtils;
import com.example.demo.weather.tool.WeatherTool;
import org.apache.hc.client5.http.classic.methods.HttpPost;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.CloseableHttpResponse;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.HttpEntity;
import org.apache.hc.core5.http.io.entity.EntityUtils;
import org.apache.hc.core5.http.io.entity.StringEntity;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.List;

@Service
/**
大语言模型调用服务。
 * 封装对DashScope等LLM API的HTTP调用，支持普通对话和带记忆的对话。
 */
public class LlmService {

    private static final Logger logger = LoggerFactory.getLogger(LlmService.class);

    private final DashScopeConfig config;
    private final ChatMemoryService chatMemoryService;
    private final CloseableHttpClient httpClient;
    private final org.springframework.context.ApplicationEventPublisher eventPublisher;

    @Autowired
    private VectorStoreService vectorStoreService;

    @Autowired
    private WeatherTool weatherTool;

    public LlmService(DashScopeConfig config, ChatMemoryService chatMemoryService,
                      org.springframework.context.ApplicationEventPublisher eventPublisher) {
        this.config = config;
        this.chatMemoryService = chatMemoryService;
        this.eventPublisher = eventPublisher;
        // 显式给建连/响应超时：默认不限时，网络卡住时会一直挂着，用户只能看到无限等待，
        // 也无法把它和「额度不足」「限流」区分开。
        this.httpClient = HttpClients.custom()
                .setDefaultRequestConfig(org.apache.hc.client5.http.config.RequestConfig.custom()
                        .setConnectTimeout(org.apache.hc.core5.util.Timeout.ofSeconds(10))
                        .setResponseTimeout(org.apache.hc.core5.util.Timeout.ofSeconds(120))
                        .setConnectionRequestTimeout(org.apache.hc.core5.util.Timeout.ofSeconds(10))
                        .build())
                .build();
    }

    /** 对话端点，用于诊断信息展示。 */
    private String chatEndpoint() {
        return config.getBaseUrl() + "/chat/completions";
    }

    public String chat(String userMessage) throws IOException {
        return chat(userMessage, null);
    }

    public String chat(String userMessage, String systemPrompt) throws IOException {
        JSONObject requestBody = new JSONObject();
        requestBody.put("model", config.getModel());
        
        JSONArray messages = new JSONArray();
        
        if (systemPrompt != null && !systemPrompt.isEmpty()) {
            JSONObject systemMessage = new JSONObject();
            systemMessage.put("role", "system");
            systemMessage.put("content", systemPrompt);
            messages.add(systemMessage);
        }
        
        JSONObject userMessageObj = new JSONObject();
        userMessageObj.put("role", "user");
        userMessageObj.put("content", userMessage);
        
        messages.add(userMessageObj);
        requestBody.put("messages", messages);
        
        return executeChatRequest(requestBody);
    }
    
    private String executeChatRequest(JSONObject requestBody) throws IOException {
        JSONObject response = executeChatRequestWithResponse(requestBody);
        return parseResponse(JSON.toJSONString(response));
    }

    public JSONObject executeChatRequestWithResponse(JSONObject requestBody) throws IOException {
        String jsonRequest = JSON.toJSONString(requestBody);
        long start = System.currentTimeMillis();

        HttpPost httpPost = new HttpPost(chatEndpoint());
        httpPost.setHeader("Content-Type", "application/json");
        httpPost.setHeader("Authorization", "Bearer " + config.getApiKey());
        httpPost.setEntity(new StringEntity(jsonRequest, ContentType.APPLICATION_JSON));
        
        try (CloseableHttpResponse response = httpClient.execute(httpPost)) {
            HttpEntity entity = response.getEntity();
            String responseBody = "";
            if (entity != null) {
                responseBody = EntityUtils.toString(entity, "UTF-8");
            }
            
            logger.info("LLM API response status: {}, body: {}", response.getCode(), responseBody);
            
            if (response.getCode() != 200) {
                throw AiDiagnoser.fail(AiStage.CHAT, chatEndpoint(), config.getModel(),
                        response.getCode(), responseBody, null,
                        System.currentTimeMillis() - start, 1);
            }
            
            JSONObject parsed = JSON.parseObject(responseBody);
            stripNativeMarkersFromResponse(parsed);
            return parsed;
        } catch (org.apache.hc.core5.http.ParseException e) {
            throw new IOException("Failed to parse LLM response", e);
        }
    }

    /** 非流式响应里若混入原生工具调用标记，直接剔除，避免当作回答返回给用户。 */
    private void stripNativeMarkersFromResponse(JSONObject response) {
        if (response == null) return;
        JSONArray choices = response.getJSONArray("choices");
        if (choices == null) return;
        for (int i = 0; i < choices.size(); i++) {
            JSONObject message = choices.getJSONObject(i) == null ? null : choices.getJSONObject(i).getJSONObject("message");
            if (message == null) continue;
            String text = message.getString("content");
            if (containsNativeToolMarkers(text)) {
                message.put("content", stripNativeToolMarkers(text));
                logger.warn("Stripped native tool-call markers from assistant content");
            }
        }
    }

    public JSONObject chatWithTools(JSONArray messages, JSONArray tools) throws IOException {
        JSONObject requestBody = new JSONObject();
        requestBody.put("model", config.getModel());
        requestBody.put("messages", messages);
        
        if (tools != null && !tools.isEmpty()) {
            requestBody.put("tools", tools);
            requestBody.put("tool_choice", "auto");
        }
        
        logger.debug("Chat with tools request, tools count: {}", tools != null ? tools.size() : 0);
        
        return executeChatRequestWithResponse(requestBody);
    }

    public String chatWithMemory(String conversationId, String userMessage) throws IOException {
        return chatWithMemory(conversationId, userMessage, null);
    }

    public String chatWithMemory(String conversationId, String userMessage, String systemPrompt) throws IOException {
        logger.info("Chat with memory, conversationId: {}, userMessage: {}", conversationId, userMessage);
        
        List<ChatMessage> promptMessages = chatMemoryService.buildPromptMessages(conversationId, systemPrompt, userMessage);
        
        String ragContext = retrieveRagContext(userMessage, conversationId);
        if (ragContext != null && !ragContext.isEmpty()) {
            String ragSystemMessage = "参考以下历史对话信息，帮助回答用户当前问题：\n\n" + ragContext;
            if (systemPrompt == null) {
                systemPrompt = ragSystemMessage;
            } else {
                systemPrompt = systemPrompt + "\n\n" + ragSystemMessage;
            }
            logger.info("RAG context retrieved, length: {} chars", ragContext.length());
        }
        
        if (systemPrompt != null && !systemPrompt.isEmpty()) {
            ChatMessage systemMsg = new ChatMessage("system", systemPrompt);
            if (promptMessages.isEmpty() || !"system".equals(promptMessages.get(0).getRole())) {
                promptMessages.add(0, systemMsg);
            } else {
                promptMessages.set(0, systemMsg);
            }
        }
        
        JSONObject requestBody = new JSONObject();
        requestBody.put("model", config.getModel());
        
        JSONArray messages = new JSONArray();
        for (ChatMessage msg : promptMessages) {
            JSONObject messageObj = new JSONObject();
            messageObj.put("role", msg.getRole());
            messageObj.put("content", msg.getContent());
            messages.add(messageObj);
        }
        requestBody.put("messages", messages);
        
        if (weatherTool != null && WeatherTool.matchesIntent(userMessage)) {
            String city = WeatherTool.extractCity(userMessage);
            if (city != null) {
                JSONObject weatherParams = new JSONObject();
                weatherParams.put("city", city);
                String weatherData = weatherTool.execute(weatherParams).getData();
                String toolInfo = "你可以使用以下工具获取实时数据：\n" +
                    "工具名称: getWeather\n" +
                    "功能描述: 查询指定城市的天气信息\n" +
                    "已获取到天气数据：\n" + weatherData;
                
                JSONObject toolMessage = new JSONObject();
                toolMessage.put("role", "system");
                toolMessage.put("content", toolInfo);
                messages.add(toolMessage);
                
                logger.info("Weather tool injected into prompt, city: {}", city);
            }
        }
        
        logger.debug("Full request with history: {}", JSON.toJSONString(requestBody));
        
        String reply = executeChatRequest(requestBody);
        chatMemoryService.saveMessagePair(conversationId, userMessage, reply);
        
        asyncSaveVector(conversationId, userMessage, reply);
        
        return reply;
    }
    
    private String retrieveRagContext(String query, String conversationId) {
        try {
            if (vectorStoreService == null) {
                return null;
            }
            List<String> similarMessages = vectorStoreService.searchSimilar(query, conversationId);
            if (similarMessages.isEmpty()) {
                return null;
            }
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < similarMessages.size(); i++) {
                sb.append("相关对话 ").append(i + 1).append(":\n");
                sb.append(similarMessages.get(i)).append("\n\n");
            }
            return sb.toString().trim();
        } catch (Exception e) {
            logger.warn("Failed to retrieve RAG context: {}", e.getMessage());
            return null;
        }
    }
    
    @Async
    public void asyncSaveVector(String conversationId, String userMessage, String assistantReply) {
        try {
            if (vectorStoreService != null) {
                vectorStoreService.saveMessage(conversationId, userMessage, assistantReply);
            }
        } catch (Exception e) {
            logger.error("Failed to async save vector", e);
        }
    }

    // ============ SSE 流式对话（纯文本：记忆 + RAG，无工具） ============

    /**
     * 带记忆与 RAG 的流式对话。每个增量文本片段通过 onDelta 回调返回；
     * 结束后同步保存对话历史（MySQL），并发布 VectorSaveEvent 异步写向量库。
     *
     * @param onDelta 增量内容回调；抛出异常可中断读取（用于客户端断连）
     */
    public void chatWithMemoryStream(String conversationId, String userMessage, String systemPrompt,
                                     java.util.function.Consumer<String> onDelta) throws IOException {
        logger.info("Stream chat with memory, conversationId: {}, userMessage: {}", conversationId, userMessage);

        List<ChatMessage> promptMessages = chatMemoryService.buildPromptMessages(conversationId, systemPrompt, userMessage);

        String ragContext = retrieveRagContext(userMessage, conversationId);
        if (ragContext != null && !ragContext.isEmpty()) {
            String ragSystemMessage = "参考以下历史对话信息，帮助回答用户当前问题：\n\n" + ragContext;
            if (systemPrompt == null) {
                systemPrompt = ragSystemMessage;
            } else {
                systemPrompt = systemPrompt + "\n\n" + ragSystemMessage;
            }
        }

        if (systemPrompt != null && !systemPrompt.isEmpty()) {
            ChatMessage systemMsg = new ChatMessage("system", systemPrompt);
            if (promptMessages.isEmpty() || !"system".equals(promptMessages.get(0).getRole())) {
                promptMessages.add(0, systemMsg);
            } else {
                promptMessages.set(0, systemMsg);
            }
        }

        JSONArray messages = new JSONArray();
        for (ChatMessage msg : promptMessages) {
            JSONObject messageObj = new JSONObject();
            messageObj.put("role", msg.getRole());
            messageObj.put("content", msg.getContent());
            messages.add(messageObj);
        }

        StringBuilder full = new StringBuilder();
        streamChat(messages, delta -> {
            full.append(delta);
            onDelta.accept(delta);
        });

        String reply = full.toString();
        if (!reply.isBlank() && conversationId != null && !conversationId.isBlank()) {
            try {
                chatMemoryService.saveMessagePair(conversationId, userMessage, reply);
                eventPublisher.publishEvent(new VectorSaveEvent(conversationId, userMessage, reply));
            } catch (Exception e) {
                logger.warn("Failed to save stream memory: {}", e.getMessage());
            }
        }
    }

    /**
     * 调用 LLM stream=true 接口，逐行解析 SSE data chunk，
     * 把每个 content 增量交给 onDelta。收到 [DONE] 或流结束返回。
     */
    public void streamChat(JSONArray messages, java.util.function.Consumer<String> onDelta) throws IOException {
        streamChatWithTools(messages, null, onDelta);
    }

    /** 合并 OpenAI 流式工具参数片段，文本增量直接返回页面。 */
    public JSONObject streamChatWithTools(JSONArray messages, JSONArray tools,
                                          java.util.function.Consumer<String> onDelta) throws IOException {
        JSONObject requestBody = new JSONObject();
        requestBody.put("model", config.getModel());
        requestBody.put("messages", messages);
        requestBody.put("stream", true);
        if (tools != null && !tools.isEmpty()) {
            requestBody.put("tools", tools);
            requestBody.put("tool_choice", "auto");
        }

        StringBuilder content = new StringBuilder();
        java.util.Map<Integer, JSONObject> toolCalls = new java.util.TreeMap<>();
        JSONObject usage = null;
        // 部分模型会把工具调用写成原生标记文本（如 DeepSeek 的 <｜｜DSML｜｜tool_calls>）。
        // 这类内容不能当回答展示，这里缓冲一小段再判定，同时避免标记跨 chunk 时漏判。
        StringBuilder held = new StringBuilder();
        boolean nativeMarkersSuppressed = false;

        HttpPost httpPost = new HttpPost(chatEndpoint());
        httpPost.setHeader("Content-Type", "application/json");
        httpPost.setHeader("Authorization", "Bearer " + config.getApiKey());
        httpPost.setEntity(new StringEntity(JSON.toJSONString(requestBody), ContentType.APPLICATION_JSON));

        long streamStart = System.currentTimeMillis();
        try (CloseableHttpResponse response = httpClient.execute(httpPost)) {
            if (response.getCode() != 200) {
                String errBody = "";
                if (response.getEntity() != null) {
                    try {
                        errBody = EntityUtils.toString(response.getEntity(), "UTF-8");
                    } catch (org.apache.hc.core5.http.ParseException pe) {
                        errBody = "";
                    }
                }
                throw AiDiagnoser.fail(AiStage.CHAT, chatEndpoint(), config.getModel(),
                        response.getCode(), errBody, null,
                        System.currentTimeMillis() - streamStart, 1);
            }
            HttpEntity entity = response.getEntity();
            if (entity == null) {
                throw new IOException("LLM stream response has no body");
            }
            try (java.io.BufferedReader reader = new java.io.BufferedReader(
                    new java.io.InputStreamReader(entity.getContent(), java.nio.charset.StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) {
                    if (!line.startsWith("data:")) continue;
                    String data = line.substring(5).trim();
                    if (data.isEmpty()) continue;
                    if ("[DONE]".equals(data)) break;
                    JSONObject chunk;
                    try {
                        chunk = JSON.parseObject(data);
                    } catch (com.alibaba.fastjson2.JSONException e) {
                        throw new IOException("Invalid LLM stream response", e);
                    }
                    if (chunk == null) continue;
                    if (chunk.containsKey("error")) throw new IOException("LLM stream returned an error");
                    if (chunk.getJSONObject("usage") != null) usage = chunk.getJSONObject("usage");
                    JSONArray choices = chunk.getJSONArray("choices");
                    if (choices == null || choices.isEmpty()) continue;
                    JSONObject delta = choices.getJSONObject(0).getJSONObject("delta");
                    if (delta == null) continue;
                    String text = delta.getString("content");
                    if (text != null && !text.isEmpty()) {
                        content.append(text);
                        if (!nativeMarkersSuppressed) {
                            held.append(text);
                            if (containsNativeToolMarkers(held.toString())) {
                                nativeMarkersSuppressed = true;
                                held.setLength(0);
                            } else if (held.length() > NATIVE_MARKER_HOLD_BACK) {
                                int emit = held.length() - NATIVE_MARKER_HOLD_BACK;
                                onDelta.accept(held.substring(0, emit));
                                held.delete(0, emit);
                            }
                        }
                    }
                    JSONArray calls = delta.getJSONArray("tool_calls");
                    if (calls == null) continue;
                    for (int i = 0; i < calls.size(); i++) {
                        JSONObject part = calls.getJSONObject(i);
                        JSONObject call = toolCalls.computeIfAbsent(part.getIntValue("index"), key ->
                                JSONObject.of("type", "function", "function", JSONObject.of("name", "", "arguments", "")));
                        if (part.getString("id") != null) call.put("id", part.getString("id"));
                        JSONObject function = part.getJSONObject("function");
                        if (function == null) continue;
                        JSONObject merged = call.getJSONObject("function");
                        for (String field : List.of("name", "arguments")) {
                            if (function.getString(field) != null) {
                                merged.put(field, merged.getString(field) + function.getString(field));
                            }
                        }
                    }
                }
            }
        }
        if (!nativeMarkersSuppressed && held.length() > 0) {
            onDelta.accept(held.toString());
        }
        JSONObject message = JSONObject.of("role", "assistant", "content", stripNativeToolMarkers(content.toString()));
        if (!toolCalls.isEmpty()) message.put("tool_calls", new JSONArray(toolCalls.values()));
        return JSONObject.of("choices", JSONArray.of(JSONObject.of("message", message)), "usage", usage);
    }

    /** 原生工具调用标记：DeepSeek 的 <｜｜DSML｜｜tool_calls> 一类，不能作为回答内容展示。 */
    private static final java.util.regex.Pattern NATIVE_TOOL_MARKER =
            java.util.regex.Pattern.compile("[<＜]?[｜|]{2}\\s*DSML");
    private static final int NATIVE_MARKER_HOLD_BACK = 24;

    private boolean containsNativeToolMarkers(String text) {
        return text != null && NATIVE_TOOL_MARKER.matcher(text).find();
    }

    /** 截掉标记及其后的原生调用块，只保留标记之前的正常内容。 */
    private String stripNativeToolMarkers(String text) {
        if (text == null) return null;
        java.util.regex.Matcher matcher = NATIVE_TOOL_MARKER.matcher(text);
        if (!matcher.find()) return text;
        return text.substring(0, matcher.start()).trim();
    }

    private String parseResponse(String responseBody) {
        logger.debug("Parsing LLM response: {}", responseBody);
        
        JSONObject responseJson = JSON.parseObject(responseBody);
        
        if (responseJson == null || !responseJson.containsKey("choices")) {
            logger.warn("LLM response does not contain choices: {}", responseBody);
            return "抱歉，我现在无法回答你的问题。";
        }
        
        Object choices = responseJson.get("choices");
        JSONArray choicesArray;
        
        if (choices instanceof JSONArray) {
            choicesArray = (JSONArray) choices;
        } else if (choices instanceof Object[]) {
            choicesArray = new JSONArray();
            for (Object item : (Object[]) choices) {
                choicesArray.add(item);
            }
        } else {
            logger.warn("LLM choices is not an array: {}", choices);
            return "抱歉，我现在无法回答你的问题。";
        }
        
        if (choicesArray.isEmpty()) {
            logger.warn("LLM choices array is empty");
            return "抱歉，我现在无法回答你的问题。";
        }
        
        Object choiceObj = choicesArray.get(0);
        if (!(choiceObj instanceof JSONObject)) {
            logger.warn("LLM choice is not a JSONObject: {}", choiceObj);
            return "抱歉，我现在无法回答你的问题。";
        }
        
        JSONObject choice = (JSONObject) choiceObj;
        Object messageObj = choice.get("message");
        if (!(messageObj instanceof JSONObject)) {
            logger.warn("LLM message is not a JSONObject: {}", messageObj);
            return "抱歉，我现在无法回答你的问题。";
        }
        
        JSONObject message = (JSONObject) messageObj;
        String content = message.getString("content");
        
        if (content == null) {
            logger.warn("LLM content is null");
            return "抱歉，我现在无法回答你的问题。";
        }
        
        return formatText(content);
    }

    private String formatText(String text) {
        text = JsonUtils.unescapeJson(text);
        text = text.replaceAll("---+", "");
        text = formatPoetry(text);
        return text;
    }

    private String formatPoetry(String text) {
        StringBuilder sb = new StringBuilder();
        String[] lines = text.split("\n");
        int poemLineCount = 0;
        
        for (String line : lines) {
            line = line.trim();
            if (line.isEmpty()) {
                sb.append("\n");
                poemLineCount = 0;
                continue;
            }
            
            boolean isTitle = line.matches("《.+》");
            boolean isAuthor = line.contains("作者：") || line.contains("作者:");
            
            if (isTitle || isAuthor) {
                sb.append(line).append("\n\n");
                poemLineCount = 0;
                continue;
            }
            
            boolean isPoemLine = line.matches(".*[，。！？、；：].*") && !line.contains("：") && !line.startsWith("\"");
            
            if (isPoemLine) {
                sb.append(line);
                poemLineCount++;
                if (poemLineCount >= 2) {
                    sb.append("\n\n");
                    poemLineCount = 0;
                } else {
                    sb.append("    ");
                }
            } else {
                sb.append(line).append("\n");
                poemLineCount = 0;
            }
        }
        
        return sb.toString().trim();
    }
}
