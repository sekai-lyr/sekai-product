package com.example.demo.imagegen;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.DashScopeConfig;
import com.example.demo.diagnosis.AiDiagnoser;
import com.example.demo.diagnosis.AiStage;
import com.example.demo.vision.ImageAnalysisResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;

/**
AI图片生成与编辑服务。
 * 调用DashScope等AI图像API进行文生图、图片编辑和风格转换。
 */
@Service
public class ImageGenerationService {

    private static final Logger logger = LoggerFactory.getLogger(ImageGenerationService.class);

    private final DashScopeConfig config;
    private final org.springframework.beans.factory.ObjectProvider<com.example.demo.chat.LlmService> llmServiceProvider;
    private volatile HttpClient httpClient;

    /**
     * LlmService 用 ObjectProvider 延迟取：它间接依赖工具层，而工具层又依赖本服务，
     * 构造期直接注入会形成循环。翻译提示词只在 liblib 链路用得上，取不到就退回原文。
     */
    @org.springframework.beans.factory.annotation.Autowired
    public ImageGenerationService(DashScopeConfig config,
                                  org.springframework.beans.factory.ObjectProvider<com.example.demo.chat.LlmService> llmServiceProvider) {
        this.config = config;
        this.llmServiceProvider = llmServiceProvider;
    }

    /** 单测/离线场景用：不带提示词翻译能力。 */
    public ImageGenerationService(DashScopeConfig config) {
        this(config, null);
    }

    private HttpClient getHttpClient() {
        HttpClient current = httpClient;
        if (current == null) {
            synchronized (this) {
                current = httpClient;
                if (current == null) {
                    // 没有建连超时时，DNS 卡住会一直挂着，用户只能看到无限转圈
                    current = HttpClient.newBuilder()
                            .connectTimeout(java.time.Duration.ofSeconds(10))
                            .build();
                    httpClient = current;
                }
            }
        }
        return current;
    }

    private java.time.Duration requestTimeout() {
        return java.time.Duration.ofSeconds(Math.max(10, config.getImage().getTimeoutSeconds()));
    }

    /**
     * @return local file path (e.g. "C:\\...\\uploads\\gen_abc.png")
     */
    public String generateImage(ImageAnalysisResponse analysis, String targetStyle) throws IOException, InterruptedException {
        String style = targetStyle != null && !targetStyle.trim().isEmpty() ? targetStyle : config.getImage().getDefaultStyle();

        String prompt = buildPrompt(analysis, style);

        if (config.getImage().isLiblibProtocol()) {
            return generateViaLiblib(prompt);
        }

        JSONObject jsonRequest = config.getImage().isOpenAiProtocol()
                ? buildOpenAiRequest(prompt)
                : buildDashScopeRequest(prompt);

        return executeImageApi(jsonRequest, "Image generation");
    }

    /** 标准 OpenAI 图片协议：智谱 CogView、硅基流动 FLUX、GPT-Image 等均为此格式，响应为 data[0].url 或 b64_json。 */
    private JSONObject buildOpenAiRequest(String prompt) {
        JSONObject jsonRequest = new JSONObject();
        String model = config.getImage().getModel();
        jsonRequest.put("model", model);
        jsonRequest.put("prompt", prompt);
        jsonRequest.put("size", normalizeOpenAiSize(model, config.getImage().getDefaultResolution()));
        jsonRequest.put("n", 1);
        String quality = config.getImage().getQuality();
        if (quality != null && !quality.isBlank()) {
            jsonRequest.put("quality", quality);
        }
        String baseUrl = config.getImage().getBaseUrl();
        // 各平台的水印开关字段名不同：智谱用 watermark_enabled，火山方舟用 watermark。
        // 统一由 IMAGE_WATERMARK 控制，换平台后行为保持一致。
        if (baseUrl != null && baseUrl.contains("bigmodel.cn")) {
            jsonRequest.put("watermark_enabled", config.getImage().isWatermark());
        } else if (baseUrl != null && baseUrl.contains("volces.com")) {
            jsonRequest.put("watermark", config.getImage().isWatermark());
        }
        return jsonRequest;
    }

    /**
     * GPT-Image 只接受固定几档尺寸，传 768x1024 这种自由尺寸会直接 400。
     * 按原比例的宽高关系映射到最近的一档，保持「想要竖图还是横图」的意图不变。
     * DALL·E 3 的档位与 GPT-Image 不同，单独一档；其他模型原样透传。
     */
    private String normalizeOpenAiSize(String model, String resolution) {
        String m = model == null ? "" : model.toLowerCase();
        String res = resolution == null ? "" : resolution.trim().toLowerCase();

        if (m.startsWith("gpt-image") || m.contains("gpt-image")) {
            return switch (orientationOf(res)) {
                case "portrait" -> "1024x1536";
                case "landscape" -> "1536x1024";
                default -> "1024x1024";
            };
        }
        if (m.startsWith("dall-e-3") || m.contains("dall-e-3")) {
            return switch (orientationOf(res)) {
                case "portrait" -> "1024x1792";
                case "landscape" -> "1792x1024";
                default -> "1024x1024";
            };
        }
        return resolution;
    }

    /** "768x1024" → portrait；"1280x720" → landscape；解析不了就当 square。 */
    private String orientationOf(String resolution) {
        if (resolution == null || resolution.isBlank()) return "square";
        String[] parts = resolution.toLowerCase().split("x");
        if (parts.length != 2) return "square";
        try {
            int w = Integer.parseInt(parts[0].trim());
            int h = Integer.parseInt(parts[1].trim());
            if (h == w) return "square";
            // 只差一点点（如 1024x1025）视为正方形，避免把近方图硬拉成 3:2
            if (Math.abs(h - w) <= w * 0.1) return "square";
            return h > w ? "portrait" : "landscape";
        } catch (NumberFormatException e) {
            return "square";
        }
    }

    /** DashScope 原生多模态协议：input.messages + parameters。 */
    private JSONObject buildDashScopeRequest(String prompt) {
        JSONObject jsonRequest = new JSONObject();
        jsonRequest.put("model", config.getImage().getModel());
        JSONObject input = new JSONObject();
        JSONArray messages = new JSONArray();
        JSONObject msg = new JSONObject();
        msg.put("role", "user");
        JSONArray content = new JSONArray();
        JSONObject textContent = new JSONObject();
        textContent.put("text", prompt);
        content.add(textContent);
        msg.put("content", content);
        messages.add(msg);
        input.put("messages", messages);
        jsonRequest.put("input", input);
        JSONObject parameters = new JSONObject();
        parameters.put("size", config.getImage().getDefaultResolution().replace('x', '*'));
        parameters.put("n", 1);
        jsonRequest.put("parameters", parameters);
        return jsonRequest;
    }
    
    // ================================================================ LiblibAI（星流）
    // 与上面两条链路最大的不同：它是异步任务。提交只拿到 generateUuid，
    // 成品要再轮询 /api/generate/webui/status，且鉴权走 AccessKey+SecretKey 的 HMAC-SHA1 签名，
    // 不是 Bearer。所以整条链路单独实现，复用现有协议的代码一行都不掺进来。

    /** 模板路线：底模与 LoRA 绑在控制台保存的模板里，请求只能覆盖提示词与尺寸。 */
    private static final String LIBLIB_SUBMIT_URI = "/api/generate/webui/text2img/ultra";
    /**
     * 自定义模型路线：直接认 {@code checkPointId} 与 {@code additionalNetwork}，
     * 一次请求就能指定底模、LoRA、采样器、CFG、负面提示词，不必先去控制台存模板。
     *
     * <p>实测同尺寸下这条路 5 积分，模板路线 10 积分；差别在于模板路线固定套用了模板里的
     * 采样参数，而 v-pred 类底模（NoobAI）采样器一错就会整张发灰，所以能自己指定更稳。
     */
    private static final String LIBLIB_CUSTOM_SUBMIT_URI = "/api/generate/webui/text2img";
    private static final String LIBLIB_STATUS_URI = "/api/generate/webui/status";

    /**
     * 官方状态码（实测返回与文档一致）：
     * 1 等待执行、2 执行中、3 已生图、4 审核中、5 任务成功、6 任务失败。
     *
     * <p>注意「3 已生图」不是失败——它是图片已经产出、还在等审核盖章的阶段，
     * images 里通常已经有可用的 imageUrl；「4 审核中」同样只是还没结束。
     * 只有 6 才是真失败。早期把 3 当失败、4 当超时，会让本来成功的任务直接报错。
     */
    private static final int LIBLIB_STATUS_IMAGE_READY = 3;
    private static final int LIBLIB_STATUS_SUCCESS = 5;
    private static final int LIBLIB_STATUS_FAILED = 6;

    private String generateViaLiblib(String chinesePrompt) throws IOException, InterruptedException {
        DashScopeConfig.Image img = config.getImage();
        String base = trimTrailingSlash(img.getBaseUrl());

        if (!img.hasLiblibCredentials()) {
            throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + LIBLIB_SUBMIT_URI, img.getModel(),
                    null, null, new IllegalStateException(
                            "生图协议是 liblib，但 LIBLIB_ACCESS_KEY / LIBLIB_SECRET_KEY 没配齐"), 0, 1);
        }

        // Star-3 / Illustrious 系只吃英文 booru 标签；翻译失败就用原文硬上，至少不会整条链路失败
        String prompt = img.isLiblibTranslatePrompt() ? toEnglishBooruTags(chinesePrompt) : chinesePrompt;

        JSONObject generateParams = new JSONObject();
        generateParams.put("prompt", prompt);
        generateParams.put("imgCount", 1);

        JSONObject body = new JSONObject();
        String submitUri;
        if (img.hasLiblibCheckpoint()) {
            // ---- 自定义模型路线：底模 / LoRA / 采样参数全部由配置决定
            int[] size = parseResolution(img.getDefaultResolution());
            generateParams.put("negativePrompt", img.getLiblibNegativePrompt());
            generateParams.put("checkPointId", img.getLiblibCheckpointId());
            generateParams.put("width", size[0]);
            generateParams.put("height", size[1]);
            generateParams.put("steps", Math.max(8, img.getLiblibSteps()));
            generateParams.put("cfgScale", img.getLiblibCfgScale());
            generateParams.put("sampler", img.getLiblibSampler());
            generateParams.put("clipSkip", img.getLiblibClipSkip());
            generateParams.put("seed", -1);
            generateParams.put("randnSource", 0);
            generateParams.put("restoreFaces", 0);

            var loras = img.getLiblibLoraList();
            if (!loras.isEmpty()) {
                JSONArray network = new JSONArray();
                for (String[] lora : loras) {
                    network.add(JSONObject.of("modelId", lora[0],
                            "weight", Double.parseDouble(lora[1])));
                }
                generateParams.put("additionalNetwork", network);
            }
            submitUri = LIBLIB_CUSTOM_SUBMIT_URI;
        } else {
            // ---- 模板路线：底模与 LoRA 由模板携带
            generateParams.put("aspectRatio", aspectRatioOf(img.getDefaultResolution()));
            generateParams.put("steps", 30);
            body.put("templateUuid", img.getLiblibTemplateUuid());
            submitUri = LIBLIB_SUBMIT_URI;
        }
        body.put("generateParams", generateParams);

        JSONObject submit = liblibPost(base, submitUri, body);
        JSONObject submitData = submit.getJSONObject("data");
        String taskUuid = submitData == null ? null : submitData.getString("generateUuid");
        if (taskUuid == null || taskUuid.isBlank()) {
            throw AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, base + submitUri, img.getModel(),
                    JSON.toJSONString(submit), "提交成功但响应里没有 data.generateUuid", 0);
        }
        logger.info("LiblibAI 任务已提交：uuid={}, 路线={}, 底模={}, prompt={}", taskUuid,
                img.hasLiblibCheckpoint() ? "自定义模型" : "模板",
                img.hasLiblibCheckpoint() ? img.getLiblibCheckpointId() : img.getLiblibTemplateUuid(),
                prompt);

        return pollLiblibTask(base, taskUuid);
    }

    /** 把 "768x1024" 这类配置解析成宽高；解析不出来时按 SDXL 竖图桶 768×1024 兜底。 */
    private int[] parseResolution(String resolution) {
        if (resolution != null) {
            int x = resolution.toLowerCase().indexOf('x');
            if (x > 0) {
                try {
                    int w = Integer.parseInt(resolution.substring(0, x).trim());
                    int h = Integer.parseInt(resolution.substring(x + 1).trim());
                    if (w >= 512 && h >= 512) {
                        return new int[]{w, h};
                    }
                } catch (NumberFormatException ignored) {
                    // 落到兜底
                }
            }
        }
        return new int[]{768, 1024};
    }

    private String pollLiblibTask(String base, String taskUuid) throws IOException, InterruptedException {
        DashScopeConfig.Image img = config.getImage();
        long pollMillis = Math.max(500L, img.getLiblibPollIntervalSeconds() * 1000L);
        long deadline = System.currentTimeMillis() + Math.max(30, img.getLiblibTimeoutSeconds()) * 1000L;
        String lastMessage = null;

        while (System.currentTimeMillis() < deadline) {
            Thread.sleep(pollMillis);
            JSONObject status = liblibPost(base, LIBLIB_STATUS_URI, JSONObject.of("generateUuid", taskUuid));
            JSONObject data = status.getJSONObject("data");
            if (data == null) continue;

            int state = data.getIntValue("generateStatus");
            lastMessage = data.getString("generateMsg");
            JSONArray images = data.getJSONArray("images");

            // 3 已生图 / 5 成功，只要有图就直接交付；3 但图还没同步过来时继续等
            boolean ready = (state == LIBLIB_STATUS_IMAGE_READY || state == LIBLIB_STATUS_SUCCESS)
                    && images != null && !images.isEmpty();
            if (ready) {
                String imageUrl = images.getJSONObject(0).getString("imageUrl");
                if (imageUrl == null || imageUrl.isBlank()) {
                    throw AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, base + LIBLIB_STATUS_URI,
                            img.getModel(), JSON.toJSONString(data), "任务已完成但图片地址为空", 0);
                }
                logger.info("LiblibAI 出图完成：uuid={}, state={}, 消耗积分={}, 余额={}",
                        taskUuid, state, data.getIntValue("pointsCost"), data.getIntValue("accountBalance"));
                return downloadAndSaveImage(imageUrl);
            }
            if (state == LIBLIB_STATUS_SUCCESS) {
                throw AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, base + LIBLIB_STATUS_URI,
                        img.getModel(), JSON.toJSONString(data),
                        "任务成功但没有返回图片（可能全部未过审核）", 0);
            }
            if (state == LIBLIB_STATUS_FAILED) {
                throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + LIBLIB_STATUS_URI, img.getModel(),
                        null, lastMessage == null ? "任务状态 6（执行失败）" : lastMessage, null, 0, 1);
            }
        }
        throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + LIBLIB_STATUS_URI, img.getModel(),
                null, "轮询 " + img.getLiblibTimeoutSeconds() + " 秒仍未完成（最后一个状态：" + lastMessage + "）",
                null, 0, 1);
    }

    /** 发一个带签名的 POST。LiblibAI 用外层 code 表达业务错误，code!=0 一律按失败归因。 */
    private JSONObject liblibPost(String base, String uri, JSONObject body) throws IOException, InterruptedException {
        String url = base + uri + "?" + liblibSignedQuery(uri);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Content-Type", "application/json")
                .timeout(requestTimeout())
                .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(body)))
                .build();

        long start = System.currentTimeMillis();
        HttpResponse<String> response;
        try {
            response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + uri, config.getImage().getLiblibTemplateUuid(),
                    null, null, e, System.currentTimeMillis() - start, 1);
        } catch (IOException e) {
            throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + uri, config.getImage().getLiblibTemplateUuid(),
                    null, null, e, System.currentTimeMillis() - start, 1);
        }
        long elapsed = System.currentTimeMillis() - start;
        String responseBody = response.body();

        if (response.statusCode() != 200) {
            // 签名错、时间戳偏离超过 5 分钟、欠费都会走到这里，归因器能按原文分开
            throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + uri, config.getImage().getLiblibTemplateUuid(),
                    response.statusCode(), responseBody, null, elapsed, 1);
        }
        JSONObject json = JSON.parseObject(responseBody);
        if (json == null) {
            throw AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, base + uri,
                    config.getImage().getLiblibTemplateUuid(), responseBody, "响应不是 JSON", elapsed);
        }
        if (json.getIntValue("code") != 0) {
            throw AiDiagnoser.fail(AiStage.IMAGE_GENERATION, base + uri, config.getImage().getLiblibTemplateUuid(),
                    response.statusCode(), responseBody, null, elapsed, 1);
        }
        return json;
    }

    /**
     * 生成鉴权查询串。原文 = uri + "&" + 毫秒时间戳 + "&" + nonce，
     * HMAC-SHA1 后做 URL 安全 Base64 并去掉尾部填充。
     * 注意时间戳有效期 5 分钟——本机时钟偏差过大时会一直签名失败。
     */
    private String liblibSignedQuery(String uri) {
        DashScopeConfig.Image img = config.getImage();
        String timestamp = String.valueOf(System.currentTimeMillis());
        String nonce = UUID.randomUUID().toString().replace("-", "");
        String content = uri + "&" + timestamp + "&" + nonce;
        try {
            javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA1");
            mac.init(new javax.crypto.spec.SecretKeySpec(
                    img.getLiblibSecretKey().getBytes(java.nio.charset.StandardCharsets.UTF_8), "HmacSHA1"));
            byte[] digest = mac.doFinal(content.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            String signature = Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
            return "AccessKey=" + img.getLiblibAccessKey()
                    + "&Signature=" + signature
                    + "&Timestamp=" + timestamp
                    + "&SignatureNonce=" + nonce;
        } catch (Exception e) {
            throw new IllegalStateException("LiblibAI 签名计算失败（HmacSHA1 不可用）：" + e.getMessage(), e);
        }
    }

    /** "1024x1024" → square / portrait / landscape：平台只认这三个预设。 */
    private String aspectRatioOf(String resolution) {
        if (resolution == null) return "square";
        String[] parts = resolution.toLowerCase().split("x");
        if (parts.length != 2) return "square";
        try {
            int w = Integer.parseInt(parts[0].trim());
            int h = Integer.parseInt(parts[1].trim());
            if (w > h) return "landscape";
            if (h > w) return "portrait";
            return "square";
        } catch (NumberFormatException e) {
            return "square";
        }
    }

    /**
     * 把中文画面描述翻成英文 booru 标签。
     * 翻译失败不抛错——退回中文原文，让平台自己去理解，总比整次生图失败好。
     */
    private static final String BOORU_SYSTEM_PROMPT =
            "你是 Danbooru 标签专家。把用户的中文画面描述转换成英文 booru 标签，"
                    + "逗号分隔，只输出标签本身，不要解释、不要换行、不要加引号。"
                    + "固定以 masterpiece, best quality, 开头；人物用 1girl / 1boy / 2girls 描述；"
                    + "依次覆盖 hair / eyes / expression / clothes / pose / background / lighting。"
                    + "如果是知名动漫角色，直接把角色名和作品名写成标签。总标签数不超过 60 个。";

    /**
     * 画面描述里带有「AI生成」「水印」这类词时，视觉模型会把它们当成画面元素写进描述，
     * 再翻译成标签就变成 watermark, text —— 生成出来的图会自己长出角标。
     * 这里按词干剔除，宁可少一个标签也不要污染画面。
     */
    private static final String[] JUNK_TAG_STEMS = {
            "watermark", "ai-generated", "ai_generated", "ai generate", "signature", "logo",
            "english text", "chinese text", "copyright", "username"
    };

    private String toEnglishBooruTags(String chinesePrompt) {
        DashScopeConfig.Image img = config.getImage();

        // 快通道：小模型 1–2 秒出标签；主对话模型是推理档，同一条要 45 秒，会让整条链路堵在翻译上
        if (img.hasFastTranslator()) {
            try {
                long start = System.currentTimeMillis();
                String tags = fastTranslate(chinesePrompt);
                if (tags != null && !tags.isBlank()) {
                    String cleaned = sanitizeTags(tags);
                    logger.info("LiblibAI 提示词已转换（快通道 {}，{}ms，{} 字符）",
                            img.getLiblibTranslateModel(), System.currentTimeMillis() - start, cleaned.length());
                    return cleaned;
                }
            } catch (Exception e) {
                logger.warn("快通道翻译失败，改用主对话模型：{}", e.getMessage());
            }
        }

        if (llmServiceProvider == null) return chinesePrompt;
        try {
            var llm = llmServiceProvider.getIfAvailable();
            if (llm == null) return chinesePrompt;
            String tags = llm.chat(chinesePrompt, BOORU_SYSTEM_PROMPT);
            if (tags == null || tags.isBlank()) return chinesePrompt;
            String cleaned = sanitizeTags(tags);
            logger.info("LiblibAI 提示词已转换为英文标签（{} 字符）", cleaned.length());
            return cleaned;
        } catch (Exception e) {
            logger.warn("LiblibAI 提示词翻译失败，退回中文原文：{}", e.getMessage());
            return chinesePrompt;
        }
    }

    /** 走 OpenAI 兼容 /chat/completions 的轻量翻译，不签名、不带思维链、限长输出。 */
    private String fastTranslate(String chinesePrompt) throws IOException, InterruptedException {
        DashScopeConfig.Image img = config.getImage();
        String base = trimTrailingSlash(img.getLiblibTranslateBaseUrl());

        JSONObject body = new JSONObject();
        body.put("model", img.getLiblibTranslateModel());
        body.put("max_tokens", 220);
        body.put("temperature", 0.3);
        JSONArray messages = new JSONArray();
        messages.add(JSONObject.of("role", "system", "content", BOORU_SYSTEM_PROMPT));
        messages.add(JSONObject.of("role", "user", "content", chinesePrompt));
        body.put("messages", messages);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(base + "/chat/completions"))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + img.getLiblibTranslateApiKey())
                .timeout(Duration.ofSeconds(30))
                .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(body)))
                .build();

        HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new IOException("翻译接口返回 " + response.statusCode() + "：" + response.body());
        }
        JSONObject json = JSON.parseObject(response.body());
        JSONArray choices = json == null ? null : json.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) {
            return null;
        }
        JSONObject message = choices.getJSONObject(0).getJSONObject("message");
        return message == null ? null : message.getString("content");
    }

    /** 去掉代码围栏/换行/引号，剔除水印类污染标签，并保证以 masterpiece 开头。 */
    private String sanitizeTags(String raw) {
        String cleaned = raw.replace("```", "")
                .replace("\n", ", ")
                .replace("，", ",")
                .replace("\"", "")
                .trim();

        StringBuilder kept = new StringBuilder();
        for (String tag : cleaned.split(",")) {
            String t = tag.trim();
            if (t.isEmpty()) continue;
            String lower = t.toLowerCase();
            boolean junk = false;
            for (String stem : JUNK_TAG_STEMS) {
                if (lower.contains(stem)) {
                    junk = true;
                    break;
                }
            }
            if (junk) continue;
            if (kept.length() > 0) kept.append(", ");
            kept.append(t);
        }

        String result = kept.toString().trim();
        if (result.isEmpty()) return "masterpiece, best quality";
        if (!result.toLowerCase().contains("masterpiece")) {
            result = "masterpiece, best quality, " + result;
        }
        return result;
    }

    private static String trimTrailingSlash(String url) {
        if (url == null) return "";
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private String executeImageApi(JSONObject jsonRequest, String operationName) throws IOException, InterruptedException {
        return executeImageApi(jsonRequest, operationName, config.getImage().getBaseUrl(), config.getImage().isOpenAiProtocol());
    }

    private String executeImageApi(JSONObject jsonRequest, String operationName, String baseUrl,
                                   boolean openAiProtocol) throws IOException, InterruptedException {
        AiStage stage = "Image edit".equals(operationName) ? AiStage.IMAGE_EDIT : AiStage.IMAGE_GENERATION;
        String jsonStr = JSON.toJSONString(jsonRequest);
        logger.info("{} request: {}", operationName, jsonStr);

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(baseUrl))
            .header("Authorization", "Bearer " + config.getImageApiKey())
            .header("Content-Type", "application/json")
            .timeout(requestTimeout())
            .POST(HttpRequest.BodyPublishers.ofString(jsonStr))
            .build();

        long start = System.currentTimeMillis();
        HttpResponse<String> response;
        try {
            response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw AiDiagnoser.fail(stage, baseUrl, config.getImage().getModel(),
                    null, null, e, System.currentTimeMillis() - start, 1);
        } catch (IOException e) {
            throw AiDiagnoser.fail(stage, baseUrl, config.getImage().getModel(),
                    null, null, e, System.currentTimeMillis() - start, 1);
        }

        long elapsed = System.currentTimeMillis() - start;
        String responseBody = response.body();

        logger.info("{} response status: {}, elapsed: {}ms, body: {}",
                operationName, response.statusCode(), elapsed, responseBody);

        if (response.statusCode() != 200) {
            throw AiDiagnoser.fail(stage, baseUrl, config.getImage().getModel(),
                    response.statusCode(), responseBody, null, elapsed, 1);
        }

        JSONObject responseJson = JSON.parseObject(responseBody);

        if (openAiProtocol) {
            JSONArray data = responseJson.getJSONArray("data");
            if (data != null && !data.isEmpty()) {
                JSONObject item = data.getJSONObject(0);
                String url = item.getString("url");
                String base64 = item.getString("b64_json");
                String imageValue = url != null && !url.isBlank() ? url : base64;
                if (imageValue != null && !imageValue.isBlank()) {
                    return downloadAndSaveImage(imageValue);
                }
            }
            throw AiDiagnoser.badResponse(stage, baseUrl, config.getImage().getModel(), responseBody,
                    "响应中缺少 data[0].url / b64_json", elapsed);
        }

        JSONObject output = responseJson.getJSONObject("output");
        if (output == null) {
            throw AiDiagnoser.badResponse(stage, baseUrl, config.getImage().getModel(), responseBody,
                    "响应里没有 output 节点（协议可能是 openai 而不是 dashscope）", elapsed);
        }

        JSONArray choices = output.getJSONArray("choices");
        if (choices != null && !choices.isEmpty()) {
            JSONObject choice = choices.getJSONObject(0);
            JSONObject message = choice.getJSONObject("message");
            if (message != null) {
                JSONArray contentArr = message.getJSONArray("content");
                if (contentArr != null && !contentArr.isEmpty()) {
                    JSONObject contentItem = contentArr.getJSONObject(0);
                    String imageValue = contentItem.getString("image");
                    if (imageValue != null && !imageValue.isEmpty()) {
                        logger.info("Raw image value from API (first 100 chars): [{}]",
                                imageValue.length() > 100 ? imageValue.substring(0, 100) + "..." : imageValue);
                        return downloadAndSaveImage(imageValue);
                    }
                }
            }
        }

        throw new RuntimeException("Failed to get image URL from " + operationName + " response: " + responseBody);
    }

    /**
     * Downloads the image (from remote URL or decodes from base64) and saves it locally.
     * Always returns a local file path.
     */
    private String downloadAndSaveImage(String imageValue) throws IOException, InterruptedException {
        byte[] imageBytes;
        String extension;

        if (imageValue.startsWith("http://") || imageValue.startsWith("https://")) {
            // Remote URL — download with auth headers in case the MaaS CDN requires them
            String url = extractUrlFromText(imageValue);
            logger.info("Downloading generated image from: {}", url);
            HttpRequest downloadReq = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .header("Authorization", "Bearer " + config.getImageApiKey())
                .timeout(requestTimeout())
                .GET()
                .build();
            HttpResponse<InputStream> downloadResp = getHttpClient().send(downloadReq, HttpResponse.BodyHandlers.ofInputStream());
            if (downloadResp.statusCode() != 200) {
                // Retry without auth (public OSS signed URL)
                logger.info("Auth download returned {}, retrying without auth", downloadResp.statusCode());
                HttpRequest retryReq = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(requestTimeout())
                        .GET()
                        .build();
                downloadResp = getHttpClient().send(retryReq, HttpResponse.BodyHandlers.ofInputStream());
                if (downloadResp.statusCode() != 200) {
                    // 图片已生成但拿不到文件：属于 CDN 侧问题，与生成额度无关
                    throw new IOException("图片已生成，但从 CDN 下载失败（HTTP " + downloadResp.statusCode()
                            + "，地址 " + AiDiagnoser.stripQuery(url) + "），请稍后重试");
                }
            }
            try (InputStream is = downloadResp.body()) {
                imageBytes = is.readAllBytes();
            }
            // Detect format from URL or magic bytes
            extension = extractExtensionFromUrl(url);
        } else {
            // Base64 data
            String b64;
            if (imageValue.contains(";base64,")) {
                int commaIdx = imageValue.indexOf(";base64,") + 8;
                b64 = imageValue.substring(commaIdx);
            } else {
                b64 = imageValue;
            }
            imageBytes = Base64.getDecoder().decode(b64);
            extension = ".png";
        }

        // Use magic bytes to determine real extension
        String detectedExt = detectExtensionFromBytes(imageBytes);
        if (detectedExt != null) {
            extension = detectedExt;
        }

        Path uploadsPath = Paths.get("./uploads");
        if (!Files.exists(uploadsPath)) {
            Files.createDirectories(uploadsPath);
        }

        String filename = "gen_" + UUID.randomUUID() + extension;
        Path targetPath = uploadsPath.resolve(filename);
        Files.write(targetPath, imageBytes);
        logger.info("Saved generated image to: {} ({} bytes)", targetPath.toAbsolutePath(), imageBytes.length);
        return targetPath.toAbsolutePath().toString();
    }

    private byte[] convertPngToJpeg(byte[] pngData) throws IOException {
        java.io.ByteArrayInputStream bis = new java.io.ByteArrayInputStream(pngData);
        java.awt.image.BufferedImage img = javax.imageio.ImageIO.read(bis);
        if (img == null) return null;
        // Remove alpha channel: draw on white background
        java.awt.image.BufferedImage rgbImg = new java.awt.image.BufferedImage(
            img.getWidth(), img.getHeight(), java.awt.image.BufferedImage.TYPE_INT_RGB);
        java.awt.Graphics2D g = rgbImg.createGraphics();
        g.setColor(java.awt.Color.WHITE);
        g.fillRect(0, 0, img.getWidth(), img.getHeight());
        g.drawImage(img, 0, 0, null);
        g.dispose();
        java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(rgbImg, "JPEG", bos);
        return bos.toByteArray();
    }

    private String extractUrlFromText(String text) {
        if (text == null || text.isEmpty()) {
            return "";
        }
        int startIdx = text.indexOf("https://");
        if (startIdx == -1) {
            startIdx = text.indexOf("http://");
        }
        if (startIdx == -1) {
            return text.trim();
        }
        int endIdx = text.indexOf(" ", startIdx);
        if (endIdx == -1) {
            endIdx = text.length();
        }
        return text.substring(startIdx, endIdx).trim();
    }

    private String extractExtensionFromUrl(String url) {
        if (url == null) return ".png";
        String path = url;
        int qIdx = path.indexOf('?');
        if (qIdx > 0) path = path.substring(0, qIdx);
        int dotIdx = path.lastIndexOf('.');
        if (dotIdx > 0 && dotIdx < path.length() - 1) {
            String ext = path.substring(dotIdx + 1).toLowerCase();
            if (ext.matches("^(png|jpe?g|gif|bmp|webp)$")) {
                return "." + ext.replace("jpeg", "jpg");
            }
        }
        return ".png";
    }

    private String detectExtensionFromBytes(byte[] data) {
        if (data == null || data.length < 4) return null;
        if ((data[0] & 0xff) == 0xff && data[1] == (byte)0xd8) return ".jpg";
        if (data[0] == (byte)0x89 && data[1] == 'P' && data[2] == 'N' && data[3] == 'G') return ".png";
        if (data[0] == 'G' && data[1] == 'I' && data[2] == 'F') return ".gif";
        if (data[0] == 'B' && data[1] == 'M') return ".bmp";
        if (data.length >= 12 && data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P') return ".webp";
        return null;
    }

    private String buildPrompt(ImageAnalysisResponse analysis, String style) {
        StringBuilder prompt = new StringBuilder();

        if (analysis.getTitle() != null && !analysis.getTitle().isEmpty()) {
            prompt.append(analysis.getTitle()).append("，");
        }

        if (analysis.getDescription() != null && !analysis.getDescription().isEmpty()) {
            prompt.append(analysis.getDescription()).append("，");
        }

        if (analysis.getObjects() != null && !analysis.getObjects().isEmpty()) {
            prompt.append("包含：").append(String.join("、", analysis.getObjects())).append("，");
        }

        if (analysis.getScene() != null && !analysis.getScene().isEmpty()) {
            prompt.append("场景：").append(analysis.getScene()).append("，");
        }

        if (analysis.getEmotion() != null && !analysis.getEmotion().isEmpty()) {
            prompt.append("情感：").append(analysis.getEmotion()).append("，");
        }

        if (analysis.getTags() != null && !analysis.getTags().isEmpty()) {
            prompt.append("标签：").append(String.join("、", analysis.getTags())).append("，");
        }

        if (style != null && !style.isBlank()) {
            prompt.append("风格：").append(style);
        } else if (prompt.length() > 0 && prompt.charAt(prompt.length() - 1) == '，') {
            prompt.setLength(prompt.length() - 1);
        }

        return prompt.toString();
    }

    public String editImage(String imageBase64, String instruction) throws IOException, InterruptedException {
        String editBaseUrl = config.getImage().getEditBaseUrl();
        if (editBaseUrl == null || editBaseUrl.isBlank()) {
            // 免费档没有图生图能力。以前默认指向 DashScope，会在用户不知情时消耗千问额度，
            // 且拿着智谱/其他平台的 key 打阿里云端点只会得到 401，排查成本极高。
            throw new IOException("图生图服务未配置：请设置 IMAGE_EDIT_BASE_URL 及对应平台密钥；"
                    + "或改用 /api/file/process 的 style 参数走「识图→重绘」免费链路。");
        }
        JSONObject jsonRequest = new JSONObject();
        jsonRequest.put("model", config.getImage().getModel());

        JSONObject input = new JSONObject();
        JSONArray messages = new JSONArray();
        JSONObject msg = new JSONObject();
        msg.put("role", "user");

        JSONArray content = new JSONArray();

        JSONObject imageContent = new JSONObject();
        String imageValue = imageBase64;
        if (!imageBase64.startsWith("data:")) {
            imageValue = "data:image/jpeg;base64," + imageBase64;
        }
        imageContent.put("image", imageValue);
        content.add(imageContent);

        JSONObject textContent = new JSONObject();
        textContent.put("text", instruction);
        content.add(textContent);

        msg.put("content", content);
        messages.add(msg);
        input.put("messages", messages);
        jsonRequest.put("input", input);

        JSONObject parameters = new JSONObject();
        parameters.put("n", 1);
        parameters.put("size", config.getImage().getDefaultResolution().replace('x', '*'));
        parameters.put("prompt_extend", true);
        jsonRequest.put("parameters", parameters);

        // 图生图走独立端点与原生协议，不受 IMAGE_PROTOCOL 影响
        return executeImageApi(jsonRequest, "Image edit", editBaseUrl, false);
    }
}
