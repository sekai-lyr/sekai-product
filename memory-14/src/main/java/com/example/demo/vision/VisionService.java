package com.example.demo.vision;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.DashScopeConfig;
import com.example.demo.diagnosis.AiDiagnoser;
import com.example.demo.diagnosis.AiDiagnosisException;
import com.example.demo.diagnosis.AiErrorCategory;
import com.example.demo.diagnosis.AiFailure;
import com.example.demo.diagnosis.AiStage;
import com.example.demo.utils.SafeHttpClientFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.Semaphore;

@Service
/**
图片视觉分析服务。
 * 调用DashScope多模态API对图片进行内容分析、文字提取和场景理解。
 */
public class VisionService {

    private static final Logger logger = LoggerFactory.getLogger(VisionService.class);

    /** 429 的退避间隔。免费档按分钟计配额，短间隔重试往往仍在限流窗口内。 */
    private static final long[] RATE_LIMIT_BACKOFF_MILLIS = {2000L, 6000L};

    private final DashScopeConfig config;
    private final ReferenceImageOptimizer referenceImageOptimizer;
    private volatile HttpClient httpClient;
    /** 通道列表：[主通道] 或 [主通道, 备用通道]，懒加载一次后固定。 */
    private volatile List<VisionChannel> channels;

    @org.springframework.beans.factory.annotation.Autowired
    public VisionService(DashScopeConfig config, ReferenceImageOptimizer referenceImageOptimizer) {
        this.config = config;
        this.referenceImageOptimizer = referenceImageOptimizer;
    }

    /** 兼容旧调用（单测里直接 new）：不带参考图压缩能力。 */
    public VisionService(DashScopeConfig config) {
        this(config, null);
    }

    /**
     * 一条识图通道的全部连接参数。
     *
     * <p>把「端点 / 模型 / 密钥 / 并发 / 超时 / 是否认 thinking」收成一个对象，
     * 主通道与备用通道各自持有一份，故障切换只是换一个对象重发同一条消息。
     * 通道之间唯一的共同点是协议（OpenAI 兼容 /chat/completions），其余全部独立，
     * 所以主通道欠费或整站限流都不会传染到备用通道。
     */
    private static final class VisionChannel {
        private final String name;
        private final String baseUrl;
        private final String model;
        private final String apiKey;
        private final int maxConcurrency;
        private final int timeoutSeconds;
        private final String thinkingHosts;
        private volatile Semaphore gate;

        private VisionChannel(String name, String baseUrl, String model, String apiKey,
                              int maxConcurrency, int timeoutSeconds, String thinkingHosts) {
            this.name = name;
            this.baseUrl = baseUrl == null ? "" : baseUrl.trim();
            this.model = model == null ? "" : model.trim();
            this.apiKey = apiKey == null ? "" : apiKey.trim();
            this.maxConcurrency = maxConcurrency;
            this.timeoutSeconds = timeoutSeconds;
            this.thinkingHosts = thinkingHosts == null ? "" : thinkingHosts;
        }

        private String chatEndpoint() {
            String base = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
            return base + "/chat/completions";
        }

        private Duration timeout() {
            return Duration.ofSeconds(Math.max(5, timeoutSeconds));
        }

        private Semaphore gate() {
            Semaphore current = gate;
            if (current == null) {
                synchronized (this) {
                    current = gate;
                    if (current == null) {
                        int permits = Math.max(1, maxConcurrency);
                        current = new Semaphore(permits, true);
                        gate = current;
                        logger.info("Vision 通道 {} 并发闸门初始化：maxConcurrency={}", name, permits);
                    }
                }
            }
            return current;
        }

        /** 该端点是否接受 thinking.type=disabled（厂商私有参数，发错可能直接 400）。 */
        private boolean supportsThinking() {
            if (baseUrl.isEmpty() || thinkingHosts.isBlank()) return false;
            for (String host : thinkingHosts.split(",")) {
                String trimmed = host.trim();
                if (!trimmed.isEmpty() && baseUrl.contains(trimmed)) return true;
            }
            return false;
        }
    }

    /** 主通道在前、备用通道在后；备用通道未配置时列表只有一个元素。 */
    private List<VisionChannel> channels() {
        List<VisionChannel> current = channels;
        if (current == null) {
            synchronized (this) {
                current = channels;
                if (current == null) {
                    DashScopeConfig.Vision v = config.getVision();
                    List<VisionChannel> built = new ArrayList<>(2);
                    built.add(new VisionChannel("primary", v.getBaseUrl(), v.getModel(), v.getApiKey(),
                            v.getMaxConcurrency(), v.getTimeoutSeconds(), v.getThinkingHosts()));
                    if (v.isFallbackUsable()) {
                        built.add(new VisionChannel("fallback", v.getFallbackBaseUrl(), v.getFallbackModel(),
                                v.getFallbackApiKey(), v.getFallbackMaxConcurrency(),
                                v.getFallbackTimeoutSeconds(), v.getFallbackThinkingHosts()));
                    }
                    current = List.copyOf(built);
                    channels = current;
                }
            }
        }
        return current;
    }

    private HttpClient getHttpClient() throws IOException {
        HttpClient current = httpClient;
        if (current == null) {
            synchronized (this) {
                current = httpClient;
                if (current == null) {
                    // 建连超时单独给：DNS 解析或 TCP 握手卡住时，能尽快归因为「网络不可达」，
                    // 而不是等到整体读超时才失败。
                    // 强制 HTTP/1.1：本机网络下 Java 默认 HTTP/2 会出现握手卡满超时的随机失败
                    // （graphql.anilist.co 实测 3 次里 2 次超时，HTTP/1.1 全部 1 秒返回），
                    // 识图链路的可用性比协议先进性更重要。
                    current = SafeHttpClientFactory.create(Duration.ofSeconds(10), HttpClient.Version.HTTP_1_1);
                    if (current == null) {
                        throw new IOException("视觉 HTTP 客户端创建失败（本机网络栈异常），请检查防火墙/杀毒软件/VPN");
                    }
                    httpClient = current;
                }
            }
        }
        return current;
    }

    private static final String PROMPT = "请分析图片内容，并以纯JSON格式返回以下信息，不要包含markdown标记：" +
            "{\"title\": \"图片标题\", \"description\": \"详细描述\", \"objects\": [\"物体1\",\"物体2\"], " +
            "\"scene\": \"场景描述\", \"emotion\": \"情感色彩\", \"tags\": [\"标签1\",\"标签2\"], \"text\": \"图片中的文字\"}";

    private static final String MULTIMODAL_SYSTEM_PROMPT = "你是一个智能助手。当用户发送图片后，紧接着发送文本指令时，请将这两者视为同一个任务。请结合图片内容进行理解，并直接执行文本中的提取或修改要求。如果用户只发了图片没有发指令，请礼貌地询问用户需要对图片做什么操作。";

    public ImageAnalysisResponse analyzeImage(byte[] imageBytes) throws IOException {
        String base64Image = Base64.getEncoder().encodeToString(imageBytes);
        return analyzeImageWithUrl("data:image/jpeg;base64," + base64Image);
    }

    public ImageAnalysisResponse analyzeImageWithUrl(String imageUrl) throws IOException {
        JSONObject requestBody = new JSONObject();
        
        JSONArray messages = new JSONArray();
        JSONObject message = new JSONObject();
        message.put("role", "user");
        
        JSONArray content = new JSONArray();
        
        JSONObject textContent = new JSONObject();
        textContent.put("type", "text");
        textContent.put("text", PROMPT);
        content.add(textContent);
        
        JSONObject imageContent = new JSONObject();
        imageContent.put("type", "image_url");
        JSONObject imageUrlObj = new JSONObject();
        imageUrlObj.put("url", imageUrl);
        imageContent.put("image_url", imageUrlObj);
        content.add(imageContent);
        
        message.put("content", content);
        messages.add(message);
        requestBody.put("messages", messages);
        
        requestBody.put("stream", false);

        String responseBody = sendForBody(requestBody);
        return parseVisionResponse(responseBody);
    }

    public String analyzeImageWithCustomPrompt(byte[] imageBytes, String prompt) throws IOException {
        String base64Image = Base64.getEncoder().encodeToString(imageBytes);
        return analyzeImageWithCustomPrompt("data:image/jpeg;base64," + base64Image, prompt);
    }

    public String analyzeImageWithCustomPrompt(String imageUrl, String prompt) throws IOException {
        return analyzeImageWithCustomPrompt(imageUrl, prompt, MULTIMODAL_SYSTEM_PROMPT);
    }

    public String analyzeImageWithCustomPrompt(String imageUrl, String prompt, String systemPrompt) throws IOException {
        JSONObject requestBody = new JSONObject();
        
        JSONArray messages = new JSONArray();
        
        JSONObject systemMessage = new JSONObject();
        systemMessage.put("role", "system");
        systemMessage.put("content", systemPrompt);
        messages.add(systemMessage);
        
        JSONObject userMessage = new JSONObject();
        userMessage.put("role", "user");
        
        JSONArray content = new JSONArray();
        
        JSONObject imageContent = new JSONObject();
        imageContent.put("type", "image_url");
        JSONObject imageUrlObj = new JSONObject();
        imageUrlObj.put("url", imageUrl);
        imageContent.put("image_url", imageUrlObj);
        content.add(imageContent);
        
        JSONObject textContent = new JSONObject();
        textContent.put("type", "text");
        textContent.put("text", prompt);
        content.add(textContent);
        
        userMessage.put("content", content);
        messages.add(userMessage);
        requestBody.put("messages", messages);
        
        requestBody.put("stream", false);

        String responseBody = sendForBody(requestBody);
        return parseVisionResponseToText(responseBody);
    }

    public String analyzeImageWithReferences(String imageUrl, String prompt, List<String> referenceUrls) throws IOException {
        return analyzeImageWithReferences(imageUrl, prompt, referenceUrls, false);
    }

    /**
     * @param inlineReferences 是否把候选图下载后压成小图内联进请求。角色立绘比较用 true（省掉平台回源，
     *                         一次比较从 26–34 秒降到数秒量级）；番剧封面比较用 false（封面上的标题字
     *                         缩小后不可读，会直接影响选番准确率）。
     */
    public String analyzeImageWithReferences(String imageUrl, String prompt, List<String> referenceUrls,
                                             boolean inlineReferences) throws IOException {
        JSONObject requestBody = new JSONObject();

        JSONArray content = new JSONArray();
        content.add(imageContent(imageUrl));
        JSONObject instruction = new JSONObject();
        instruction.put("type", "text");
        instruction.put("text", prompt);
        content.add(instruction);
        int inlineCount = 0;
        for (int i = 0; i < referenceUrls.size(); i++) {
            JSONObject label = new JSONObject();
            label.put("type", "text");
            label.put("text", "候选角色图 " + (i + 1));
            content.add(label);
            String reference = referenceUrls.get(i);
            if (inlineReferences && referenceImageOptimizer != null) {
                String optimized = referenceImageOptimizer.toInlineDataUrl(reference);
                if (optimized != null && optimized.startsWith("data:")) inlineCount++;
                reference = optimized;
            }
            content.add(imageContent(reference));
        }
        logger.info("Vision request with references: count={}, inline={}, promptChars={}",
                referenceUrls.size(), inlineCount, prompt.length());

        JSONObject userMessage = new JSONObject();
        userMessage.put("role", "user");
        userMessage.put("content", content);
        JSONArray messages = new JSONArray();
        messages.add(userMessage);
        requestBody.put("messages", messages);
        requestBody.put("stream", false);
        // 这条链路只要五行结论，输出上限卡住能省掉模型「多写两句」的时间
        requestBody.put("max_tokens", 400);

        String body = sendForBody(requestBody);
        logger.info("Vision reference comparison done: references={}, promptChars={}", referenceUrls.size(), prompt.length());
        return parseVisionResponseToText(body);
    }

    /**
     * 节省模式：只用主视觉通道发一次请求，不切换备用模型。
     * 旅行识图只需要一次结论，避免在主通道限流时陪备用通道再走一遍。
     */
    public String analyzeImageWithPrimaryOnce(String image, String prompt,
                                              List<String> references, List<String> labels) throws IOException {
        if (labels.size() != references.size()) throw new IllegalArgumentException("参考图与标签数量不一致");
        JSONObject requestBody = new JSONObject();
        JSONArray content = new JSONArray();
        JSONObject instruction = new JSONObject();
        instruction.put("type", "text");
        instruction.put("text", prompt);
        content.add(instruction);
        for (int i = 0; i < references.size(); i++) {
            JSONObject label = new JSONObject();
            label.put("type", "text");
            label.put("text", "候选参考图 " + (i + 1) + (labels.get(i) == null || labels.get(i).isBlank() ? "" : "｜" + labels.get(i)));
            content.add(label);
            content.add(imageContent(references.get(i)));
        }
        content.add(JSONObject.of("type", "text", "text", "下面才是唯一待识别主图；只核对主图实际可见内容。"));
        content.add(imageContent(image));
        JSONObject userMessage = new JSONObject();
        userMessage.put("role", "user");
        userMessage.put("content", content);
        JSONArray messages = new JSONArray();
        messages.add(userMessage);
        requestBody.put("messages", messages);
        requestBody.put("stream", false);
        requestBody.put("max_tokens", 1200);
        requestBody.put("temperature", 0);
        String body = sendToChannel(channels().getFirst(), requestBody);
        logger.info("Vision primary-once done: references={}, promptChars={}", references.size(), prompt.length());
        return parseVisionResponseToText(body);
    }
    /**
     * 视觉模型默认开启思维链，简单识图也要几十秒。实测两家都接受
     * {@code thinking.type=disabled} 且形状完全一致：
     * 智谱同一次请求从 14–20 秒降到 3 秒量级，火山 Seed 从 38 秒降到 13 秒
     * （reasoning_tokens 从 1275 降到 0）。
     *
     * <p>换到不认这个参数的平台时把 VISION_DISABLE_THINKING 设为 false 即可，
     * 也可以用 VISION_THINKING_HOSTS（逗号分隔）追加新的域名白名单。
     */
    private void applyThinkingOption(JSONObject requestBody, VisionChannel channel) {
        if (config.getVision().isDisableThinking() && channel.supportsThinking()) {
            requestBody.put("thinking", JSONObject.of("type", "disabled"));
        }
    }

    /**
     * 按「主通道 → 备用通道」的顺序发送同一条消息，返回第一个成功的响应体。
     *
     * <p>切换条件刻意做成白名单式排除：只有「请求本身不合法」（400/422、超长）不切，
     * 因为换个模型照样会被拒；其余（鉴权失败、欠费、限流、5xx、超时、连不上、模型下线、
     * 200 但响应不可解析）一律切。备用通道存在的意义就是接住这些失败，而不是再演一遍。
     *
     * <p>模型名在这里才写入请求体：主备两个通道的 model 不同，
     * 调用方构造的 payload 只描述「问什么」，不描述「用谁问」。
     */
    private String sendForBody(JSONObject requestPayload) {
        List<VisionChannel> list = channels();
        AiDiagnosisException primaryFailure = null;

        for (int i = 0; i < list.size(); i++) {
            VisionChannel channel = list.get(i);
            boolean hasNext = i + 1 < list.size();
            try {
                String body = sendToChannel(channel, requestPayload);
                if (primaryFailure != null) {
                    logger.warn("视觉识图已由备用通道完成：channel={} model={}，主通道此前失败于 {}",
                            channel.name, channel.model, primaryFailure.getFailure().getCategory());
                }
                return body;
            } catch (AiDiagnosisException e) {
                String category = e.getFailure() == null ? "UNKNOWN" : e.getFailure().getCategory();
                if (!hasNext) {
                    // 备用通道也挂了：把主通道的失败原因拼进详情，否则用户只看到最后一跳的错误，
                    // 会误以为是备用通道配错了。
                    if (primaryFailure != null) throw mergeFailures(primaryFailure, e);
                    throw e;
                }
                if (!shouldFailover(e)) {
                    logger.warn("视觉主通道失败但不切换（请求本身不合法）：category={} model={}",
                            category, channel.model);
                    throw e;
                }
                if (primaryFailure == null) primaryFailure = e;
                logger.warn("视觉主通道失败，切换备用通道：category={} http={} model={} -> {}",
                        category, e.getFailure() == null ? null : e.getFailure().getHttpStatus(),
                        channel.model, list.get(i + 1).model);
            }
        }
        throw new IllegalStateException("视觉通道列表为空");
    }

    /** 发送一次请求并把非 200 统一转成带归因的诊断异常。 */
    private String sendToChannel(VisionChannel channel, JSONObject requestPayload) {
        JSONObject payload = new JSONObject(requestPayload);
        payload.put("model", channel.model);
        applyThinkingOption(payload, channel);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(channel.chatEndpoint()))
                .header("Authorization", "Bearer " + channel.apiKey)
                .header("Content-Type", "application/json")
                .timeout(channel.timeout())
                .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(payload)))
                .build();

        RetryOutcome outcome = sendWithRetry(request, channel);
        HttpResponse<String> response = outcome.response;
        String body = response.body();
        logger.info("Vision API response: channel={} model={} status={} bodyLen={} attempts={} elapsed={}ms",
                channel.name, channel.model, response.statusCode(), body == null ? 0 : body.length(),
                outcome.attempts, outcome.elapsedMs);
        if (response.statusCode() != 200) {
            throw AiDiagnoser.fail(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                    response.statusCode(), body, null, outcome.elapsedMs, outcome.attempts);
        }
        // 200 但没有 choices（网关插页、内容被过滤、协议不符）属于「可切的失败」，
        // 在这里拦下来才能走备用通道；否则会拖到解析阶段变成 RuntimeException，绕开切换逻辑。
        if (!looksLikeCompletion(body)) {
            throw AiDiagnoser.badResponse(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                    body, "响应体里没有 choices 字段", outcome.elapsedMs);
        }
        return body;
    }

    /** 请求本身有问题时换模型也没用，这两类不触发切换。 */
    private boolean shouldFailover(AiDiagnosisException e) {
        if (e.getFailure() == null) return true;
        String category = e.getFailure().getCategory();
        return !AiErrorCategory.BAD_REQUEST.name().equals(category)
                && !AiErrorCategory.PROMPT_TOO_LONG.name().equals(category);
    }

    /** 主备都失败时，把主通道的结论挂到最终异常的详情里。 */
    private AiDiagnosisException mergeFailures(AiDiagnosisException primary, AiDiagnosisException fallback) {
        AiFailure target = fallback.getFailure();
        AiFailure first = primary.getFailure();
        if (target == null) return fallback;
        if (first == null) return fallback;
        target.setSummary(target.getSummary() + "（主备通道均失败）");
        target.setDetail(target.getDetail()
                + "\n\n[备用通道也失败] 主通道结论：" + first.getCategoryLabel()
                + "（HTTP " + first.getHttpStatus() + "，模型 " + first.getModel() + "）"
                + "\n主通道上游说明：" + first.getProviderMessage());
        logger.error("视觉主备通道均失败：primary={} fallback={}",
                first.getCategory(), target.getCategory());
        return fallback;
    }

    /** 轻量校验：OpenAI 兼容的 /chat/completions 成功响应一定带非空 choices。 */
    private boolean looksLikeCompletion(String body) {
        if (body == null || body.isBlank()) return false;
        try {
            JSONArray choices = JSON.parseObject(body).getJSONArray("choices");
            return choices != null && !choices.isEmpty();
        } catch (Exception e) {
            logger.warn("视觉响应体无法解析为 JSON：{}", e.getMessage());
            return false;
        }
    }

    /**
     * 并发受限时会返回 429，等待后重试通常立刻成功；直接抛出会让整次识图失败，
     * 而这与图片内容无关。重试次数与总耗时回传给归因器，用户能看到「已自动重试 N 次」。
     *
     * <p>另外用信号量限制本机同时向上游发起的识图数量：供应商的并发额度往往远低于应用侧线程数，
     * 一拥而上会让排在队尾的请求直接吃满超时（实测预览模型并发为 1 时，2 张并发必有 1 张 60 秒超时）。
     * 限流后请求在本地排队，单次耗时变长但不会整批失败。闸门按通道各自持有：
     * 主通道限流了，备用通道不应该跟着排队。
     */
    private RetryOutcome sendWithRetry(HttpRequest request, VisionChannel channel) {
        long start = System.currentTimeMillis();
        int attempts = 0;
        while (true) {
            attempts++;
            HttpResponse<String> response;
            Semaphore gate = channel.gate();
            try {
                gate.acquire();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw AiDiagnoser.fail(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                        null, null, e, System.currentTimeMillis() - start, attempts);
            }
            try {
                response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw AiDiagnoser.fail(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                        null, null, e, System.currentTimeMillis() - start, attempts);
            } catch (IOException e) {
                throw AiDiagnoser.fail(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                        null, null, e, System.currentTimeMillis() - start, attempts);
            } finally {
                gate.release();
            }
            if (response.statusCode() != 429 || attempts > RATE_LIMIT_BACKOFF_MILLIS.length) {
                return new RetryOutcome(response, attempts, System.currentTimeMillis() - start);
            }
            long waitMillis = RATE_LIMIT_BACKOFF_MILLIS[attempts - 1];
            logger.warn("Vision API rate limited (429) on channel {}, retrying in {}ms (attempt {})",
                    channel.name, waitMillis, attempts);
            try {
                Thread.sleep(waitMillis);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw AiDiagnoser.fail(AiStage.IMAGE_VISION, channel.chatEndpoint(), channel.model,
                        response.statusCode(), response.body(), e, System.currentTimeMillis() - start, attempts);
            }
        }
    }

    /** 一次带重试发送的结果：响应 + 实际尝试次数 + 总耗时。 */
    private static final class RetryOutcome {
        private final HttpResponse<String> response;
        private final int attempts;
        private final long elapsedMs;

        private RetryOutcome(HttpResponse<String> response, int attempts, long elapsedMs) {
            this.response = response;
            this.attempts = attempts;
            this.elapsedMs = elapsedMs;
        }
    }

    private JSONObject imageContent(String imageUrl) {
        JSONObject imageContent = new JSONObject();
        imageContent.put("type", "image_url");
        imageContent.put("image_url", JSONObject.of("url", imageUrl));
        return imageContent;
    }

    private String parseVisionResponseToText(String responseBody) {
        JSONObject responseJson = JSON.parseObject(responseBody);
        
        if (responseJson == null || !responseJson.containsKey("choices")) {
            throw new RuntimeException("Invalid vision API response: " + responseBody);
        }
        
        JSONArray choices = responseJson.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) {
            throw new RuntimeException("No choices in vision API response");
        }
        
        JSONObject choice = choices.getJSONObject(0);
        JSONObject message = choice.getJSONObject("message");
        String content = message.getString("content");
        
        content = content.trim();
        if (content.startsWith("```json")) {
            content = content.substring(7);
        }
        if (content.startsWith("```")) {
            content = content.substring(3);
        }
        if (content.endsWith("```")) {
            content = content.substring(0, content.length() - 3);
        }
        content = content.trim();
        
        return content;
    }

    private ImageAnalysisResponse parseVisionResponse(String responseBody) {
        JSONObject responseJson = JSON.parseObject(responseBody);
        
        if (responseJson == null || !responseJson.containsKey("choices")) {
            throw new RuntimeException("Invalid vision API response: " + responseBody);
        }
        
        JSONArray choices = responseJson.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) {
            throw new RuntimeException("No choices in vision API response");
        }
        
        JSONObject choice = choices.getJSONObject(0);
        JSONObject message = choice.getJSONObject("message");
        String content = message.getString("content");
        
        content = content.trim();
        if (content.startsWith("```json")) {
            content = content.substring(7);
        }
        if (content.startsWith("```")) {
            content = content.substring(3);
        }
        if (content.endsWith("```")) {
            content = content.substring(0, content.length() - 3);
        }
        content = content.trim();
        
        return JSON.parseObject(content, ImageAnalysisResponse.class);
    }
}
