package com.example.demo.diagnosis;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.DashScopeConfig;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 把结构化诊断翻译成大白话。
 *
 * <p>{@link AiDiagnoser} 产出的是给排查用的快照（分类、业务码、端点、耗时），
 * 直接摆到会话里用户看不懂「HTTP 429 / 1302 / 并发超限」这些词。这个类负责两件事：
 * <ol>
 *   <li>{@link #fallback(AiFailure)}：不依赖任何外部服务，按「环节 × 分类」拼一句人话，
 *       保证失败时立刻有可读文案，也是 LLM 不可用时的兜底；</li>
 *   <li>{@link #narrate(AiFailure, String)}：让对话模型把这些事实重写成 2–3 句口语，
 *       只允许复述已知事实，禁止出现错误码/英文术语。结果按「环节+分类+业务码」缓存，
 *       同类错误只花一次 token。</li>
 * </ol>
 *
 * <p>刻意不抛异常、不返回 null：说明文案属于「锦上添花」，任何失败都应静默降级到规则文案，
 * 不能因为它把用户的原始错误盖掉，或者让已经失败的请求再多等一轮超时。
 */
@Service
@RequiredArgsConstructor
public class AiFailureNarrator {

    private static final Logger log = LoggerFactory.getLogger(AiFailureNarrator.class);

    /** 同类错误的说明文案缓存时长：错误码的含义不会几分钟就变。 */
    private static final long CACHE_TTL_MS = 10 * 60 * 1000L;
    /** 给模型的上游原文截断长度，太长的 body 只会干扰它。 */
    private static final int BODY_LIMIT = 300;
    /** 输出硬上限：超过就按句号截断，避免模型写小作文。 */
    private static final int TEXT_LIMIT = 220;

    /** 出现这些词说明模型没听话、把技术细节说给用户了，整段丢弃改用规则文案。 */
    private static final String[] FORBIDDEN = {
            "http", "trace", "endpoint", "token", "exception", "stack", "null",
            "429", "401", "403", "500", "502", "503", "1301", "1302", "1303", "1304",
            "1305", "1308", "1310", "1113", "1211", "1261", "insufficient", "quota",
            "rate limit", "timeout", "api"
    };

    private static final String SYSTEM_PROMPT = """
            你是「Sekai AI」助手本人，现在某项功能出错了，你要跟用户说明情况。
            用户完全不懂技术，看不到日志，也不知道「接口、模型、令牌、并发」是什么意思。

            写作要求：
            1. 只输出 2~3 句中文，总长不超过 110 字，不分段、不列点、不加标题、不用 markdown。
            2. 第一句讲「刚才发生了什么」，第二句讲「为什么会这样」，第三句讲「用户现在可以怎么做」。
               第二句只有在给的资料能确定原因时才写，不确定就直说看不出来，不要猜。
            3. 用「我」指代自己，「你」称呼用户；语气平和自然，像同事随口解释。
               最多道歉一次，不要卖萌，不要用感叹号堆砌。
            4. 严禁出现：错误码、HTTP 状态码、英文字段名、trace 号、模型名、网址、异常类名，
               以及「上游/接口/调用/token/额度池/并发」这类词。要提额度就写「免费额度」。
            5. 不要编造资料里没有的事实，也不要承诺你做不到的事（例如「我已经充好值了」「我马上重试」）。
            6. 直接输出说明本身，不要加「说明：」「回复：」之类的前缀。
            """;

    private final DashScopeConfig config;

    private final Map<String, Cached> cache = new ConcurrentHashMap<>();
    private volatile HttpClient httpClient;

    @Value("${NARRATION_ENABLED:true}")
    private boolean enabled;

    @Value("${NARRATION_TIMEOUT_SECONDS:8}")
    private int timeoutSeconds;

    /** 说明文案专用模型；留空则跟随主对话模型。 */
    @Value("${NARRATION_MODEL:}")
    private String narrationModel;

    /** 写大白话不需要推理，关掉思考链能从 4–10 秒降到 1 秒量级。 */
    @Value("${NARRATION_DISABLE_THINKING:true}")
    private boolean disableThinking;

    /**
     * 生成给用户看的大白话说明。永不返回 null、永不抛异常。
     *
     * @param failure      诊断快照
     * @param userQuestion 用户原始问题，用于让说明更贴题，可为 null
     */
    public String narrate(AiFailure failure, String userQuestion) {
        if (failure == null) {
            return "这次请求没成功，具体原因我这边也看不出来。可以再试一次。";
        }
        String fallback = fallback(failure);
        if (!enabled || !shouldAskModel(failure)) {
            return fallback;
        }
        String key = cacheKey(failure);
        Cached hit = cache.get(key);
        if (hit != null && !hit.expired()) {
            return hit.text;
        }
        String text = askModel(failure, userQuestion);
        if (text == null) {
            return fallback;
        }
        cache.put(key, new Cached(text, System.currentTimeMillis() + CACHE_TTL_MS));
        return text;
    }

    /**
     * 不依赖外部服务的规则文案：按「环节 × 分类」拼人话。
     * 也是前端先展示的第一版，LLM 版本随后替换。
     */
    public String fallback(AiFailure failure) {
        AiStage stage = AiStage.of(failure.getStage());
        AiErrorCategory category = categoryOf(failure);
        String doing = doing(stage);
        switch (category) {
            case RATE_LIMITED:
                return "刚才我正要" + doing + "，但同一时间请求太多，被服务那边挡回来了。"
                        + "这不是你的问题，免费额度也没被扣掉。等三五秒再发一次，通常就通了。";
            case QUOTA_EXHAUSTED:
                return "这个模型的免费额度在这个周期里用完了，所以" + doing + "没做成。"
                        + "等它自动恢复，或者去控制台充值，之后就能继续用，不用改任何设置。";
            case BALANCE_INSUFFICIENT:
                return "模型服务的账户欠费了，所有请求都会被拒绝，" + doing + "自然也没成。"
                        + "得先去充值，充完立刻就能用。";
            case AUTH_FAILED:
                return "我用来连模型服务的钥匙对不上，被服务直接拒了，所以" + doing + "没做成。"
                        + "这个得去配置里换一把有效的密钥，我自己修不了，你先别反复重试。";
            case PERMISSION_DENIED:
                return "这项服务在你的账号下还没开通权限，服务不让我用。"
                        + "去控制台把对应服务开通一下，" + doing + "就能恢复正常。";
            case PLATFORM_BUSY:
                return "服务那边现在整体很忙，跟你的账号和额度都没关系。"
                        + "过一会儿再让我" + doing + "，一般就能通。";
            case NETWORK_TIMEOUT:
                return "我等了很久也没等到服务回话，多半是网络卡住了，或者那边处理得太慢。"
                        + "再试一次通常就好；如果一直这样，建议看看网络或代理是否正常。";
            case NETWORK_UNREACHABLE:
                return "我这边连不上模型服务，像是网络断了或者服务地址不通，所以" + doing + "没做成。"
                        + "先确认网络正常，再重试一次。";
            case CONTENT_BLOCKED:
                return "这次的内容被服务的安全策略拦下来了，不是故障。"
                        + "换个说法，或者换一张图再试，就能正常" + doing + "。";
            case PROMPT_TOO_LONG:
                return "这次给的内容太长了，服务装不下，所以" + doing + "没做成。"
                        + "把问题或图片精简一下再发就行。";
            case BAD_REQUEST:
                return "我发过去的请求格式不对，被服务退回来了，这是我这边的问题，不是你操作错了。"
                        + "可以再试一次；如果还不行，说明这个功能需要我这边改。";
            case MODEL_UNAVAILABLE:
                return "我请求的模型现在用不了，可能改名或者下线了，所以" + doing + "没做成。"
                        + "需要换成还在服务的模型，这个得改配置。";
            case BAD_RESPONSE:
                return "服务回话了，但内容我解析不了，等于白跑一趟。"
                        + "再试一次通常就好；连续出现的话，说明接口返回的格式变了。";
            case UPSTREAM_ERROR:
                return "服务端自己出了点状况，跟你的操作无关，" + doing + "也就没完成。"
                        + "稍等一下再让我试就行。";
            case TOOL_FAILED:
                return "我调用的那个小工具没跑成功，所以这次没拿到结果。"
                        + "可以再试一次，或者换个说法问问。";
            default:
                return "这次" + doing + "没成功，具体原因我这边也看不出来。"
                        + "可以再试一次；要是反复失败，把技术详情里的编号发我，我去翻日志。";
        }
    }

    // ---------------------------------------------------------------- 内部实现

    /**
     * 判断值不值得再找模型写说明。
     *
     * <p>两种情况必须跳过：密钥/余额/额度类问题意味着对话模型自己也调不通，
     * 再请求一次只会白等一个超时；对话环节本身就失败时同理。
     */
    private boolean shouldAskModel(AiFailure failure) {
        AiErrorCategory category = categoryOf(failure);
        switch (category) {
            case AUTH_FAILED:
            case PERMISSION_DENIED:
            case BALANCE_INSUFFICIENT:
            case QUOTA_EXHAUSTED:
                return false;
            default:
                break;
        }
        // 对话模型自己挂了：网络/限流/超时，再问它一次大概率同样失败，直接给规则文案。
        return AiStage.of(failure.getStage()) != AiStage.CHAT
                || !(category == AiErrorCategory.NETWORK_TIMEOUT
                || category == AiErrorCategory.NETWORK_UNREACHABLE
                || category == AiErrorCategory.RATE_LIMITED
                || category == AiErrorCategory.UPSTREAM_ERROR);
    }

    private String askModel(AiFailure failure, String userQuestion) {
        long start = System.currentTimeMillis();
        try {
            JSONObject body = new JSONObject();
            body.put("model", narrationModel == null || narrationModel.isBlank()
                    ? config.getModel() : narrationModel);
            body.put("temperature", 0.3);
            // 推理模型的思考过程会先吃掉配额：给少了直接 finish_reason=length 且 content 为空，
            // 等于每次都退回规则文案；给宽一点再靠提示词约束长度。
            body.put("max_tokens", 1200);
            body.put("stream", false);
            if (disableThinking) {
                // 实测关掉思考后 1.1s 出结果（不关 4–10s），而写两三句人话不需要推理
                body.put("thinking", JSONObject.of("type", "disabled"));
            }
            JSONArray messages = new JSONArray();
            messages.add(JSONObject.of("role", "system", "content", SYSTEM_PROMPT));
            messages.add(JSONObject.of("role", "user", "content", buildFacts(failure, userQuestion)));
            body.put("messages", messages);

            HttpResponse<String> response = post(body);
            if (response.statusCode() == 400 && body.containsKey("thinking")) {
                // 换供应商/换模型时可能不认 thinking 字段，去掉再试一次，别因此丢掉整段说明
                body.remove("thinking");
                response = post(body);
            }
            if (response.statusCode() != 200) {
                log.debug("narrator skipped: status={}", response.statusCode());
                return null;
            }
            String text = clean(extractContent(response.body()));
            if (text == null) {
                log.debug("narrator output rejected (empty or contains technical terms)");
                return null;
            }
            log.info("narrator ok in {}ms: {}", System.currentTimeMillis() - start,
                    text.length() > 40 ? text.substring(0, 40) + "..." : text);
            return text;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            // 说明文案是附加信息，失败一律静默，交给规则文案
            log.debug("narrator failed: {}", e.toString());
            return null;
        }
    }

    private HttpResponse<String> post(JSONObject body) throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(config.getBaseUrl() + "/chat/completions"))
                .timeout(Duration.ofSeconds(Math.max(2, timeoutSeconds)))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + config.getApiKey())
                .POST(HttpRequest.BodyPublishers.ofString(JSON.toJSONString(body)))
                .build();
        return getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
    }

    private String buildFacts(AiFailure failure, String userQuestion) {
        StringBuilder sb = new StringBuilder();
        sb.append("出错环节：").append(orDash(failure.getStageLabel(), "AI 调用")).append('\n');
        sb.append("问题类型：").append(orDash(failure.getCategoryLabel(), "未知")).append('\n');
        sb.append("一句话结论：").append(orDash(failure.getSummary(), "-")).append('\n');
        if (failure.getSuggestion() != null && !failure.getSuggestion().isBlank()) {
            sb.append("建议做法：").append(failure.getSuggestion()).append('\n');
        }
        sb.append("处理耗时：").append(failure.getElapsedMs()).append(" 毫秒");
        sb.append("；自动重试 ").append(Math.max(1, failure.getAttempts())).append(" 次后放弃\n");
        String providerMessage = failure.getProviderMessage();
        if (providerMessage != null && !providerMessage.isBlank()) {
            sb.append("服务返回的原始说明（只供理解原因，不要照抄、不要提错误码）：")
                    .append(abbreviate(providerMessage, BODY_LIMIT)).append('\n');
        }
        if (userQuestion != null && !userQuestion.isBlank()) {
            sb.append("用户当时在说：").append(abbreviate(userQuestion, 80)).append('\n');
        }
        sb.append("\n按规则写 2~3 句大白话。");
        return sb.toString();
    }

    private String extractContent(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) return null;
        JSONObject json = JSON.parseObject(responseBody);
        JSONArray choices = json == null ? null : json.getJSONArray("choices");
        if (choices == null || choices.isEmpty()) return null;
        JSONObject message = choices.getJSONObject(0).getJSONObject("message");
        return message == null ? null : message.getString("content");
    }

    /** 去掉模型偶尔带的 markdown 与多余空行；含技术术语则整段作废。 */
    private String clean(String raw) {
        if (raw == null) return null;
        String text = raw.trim()
                .replaceAll("```[a-zA-Z]*\\n?", "")
                .replaceAll("\\*\\*", "")
                .replaceAll("(?m)^\\s*#{1,6}\\s*", "")
                .replaceAll("(?m)^\\s*[-*+]\\s+", "")
                .replaceAll("(?m)^\\s*\\d+[.、)]\\s+", "")
                .replaceAll("`", "")
                .replaceAll("\\s*\\n+\\s*", " ")
                .replaceAll("\\s{2,}", " ")
                .trim();
        if (text.isEmpty()) return null;
        String probe = text.toLowerCase();
        for (String word : FORBIDDEN) {
            if (probe.contains(word)) return null;
        }
        if (text.length() > TEXT_LIMIT) {
            int cut = text.lastIndexOf('。', TEXT_LIMIT);
            text = cut > 40 ? text.substring(0, cut + 1) : text.substring(0, TEXT_LIMIT) + "…";
        }
        return text;
    }

    private HttpClient getHttpClient() {
        HttpClient current = httpClient;
        if (current == null) {
            synchronized (this) {
                current = httpClient;
                if (current == null) {
                    current = HttpClient.newBuilder()
                            .connectTimeout(Duration.ofSeconds(5))
                            .build();
                    httpClient = current;
                }
            }
        }
        return current;
    }

    private String cacheKey(AiFailure failure) {
        return failure.getStage() + "|" + failure.getCategory() + "|" + failure.getProviderCode();
    }

    private static AiErrorCategory categoryOf(AiFailure failure) {
        try {
            return AiErrorCategory.valueOf(failure.getCategory());
        } catch (Exception e) {
            return AiErrorCategory.UNKNOWN;
        }
    }

    /** 环节对应的口语动作，拼进「我正要……」。 */
    private static String doing(AiStage stage) {
        switch (stage) {
            case IMAGE_VISION:
                return "看这张图";
            case IMAGE_GENERATION:
                return "把这张图画出来";
            case IMAGE_EDIT:
                return "按你的要求改这张图";
            case CHAT:
                return "回答你";
            case TTS:
                return "把这段文字读出来";
            case TOOL:
                return "查这个信息";
            default:
                return "处理这个请求";
        }
    }

    private static String orDash(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    private static String abbreviate(String text, int limit) {
        if (text == null) return "";
        String flat = text.replaceAll("\\s+", " ").trim();
        return flat.length() <= limit ? flat : flat.substring(0, limit) + "…";
    }

    private record Cached(String text, long expireAt) {
        boolean expired() {
            return System.currentTimeMillis() > expireAt;
        }
    }
}
