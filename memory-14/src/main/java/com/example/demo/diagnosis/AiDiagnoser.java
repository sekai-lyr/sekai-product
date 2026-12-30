package com.example.demo.diagnosis;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.ConnectException;
import java.net.NoRouteToHostException;
import java.net.UnknownHostException;
import java.net.http.HttpTimeoutException;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.TimeoutException;

/**
 * AI 调用失败归因器。
 *
 * <p>把「上游返回了什么」翻译成「到底出了什么事、下一步该做什么」。归因顺序刻意固定为：
 * 上游业务码 → 上游原文关键词 → HTTP 状态 → 异常类型，因为上游业务码的区分度最高，
 * 而 HTTP 429 同时覆盖了欠费、额度用尽、并发超限、平台过载四种完全不同的情况。
 *
 * <p>典型对照（智谱 BigModel）：
 * <pre>
 *   429 + 1113 账户欠费            → BALANCE_INSUFFICIENT（要充值）
 *   429 + 1304/1308/1310 周期上限  → QUOTA_EXHAUSTED（等重置）
 *   429 + 1302/1303 并发/频率      → RATE_LIMITED（等几秒）
 *   429 + 1305 平台访问量过大      → PLATFORM_BUSY（与你无关）
 * </pre>
 */
public final class AiDiagnoser {

    private static final Logger log = LoggerFactory.getLogger(AiDiagnoser.class);

    /** 上游原文在详情里的截断长度，够定位又不至于刷屏。 */
    private static final int BODY_PREVIEW_LIMIT = 600;

    private AiDiagnoser() {
    }

    /**
     * 归因并返回可直接抛出的异常。
     *
     * @param stage     失败环节
     * @param endpoint  请求端点（会去掉 query）
     * @param httpStatus 上游 HTTP 状态，网络异常时传 null
     * @param body      上游响应体，没有则传 null
     * @param cause     底层异常，没有则传 null
     * @param elapsedMs 本次调用（含重试）总耗时
     * @param attempts  实际尝试次数
     */
    public static AiDiagnosisException fail(AiStage stage, String endpoint, String model,
                                            Integer httpStatus, String body, Throwable cause,
                                            long elapsedMs, int attempts) {
        AiFailure failure = diagnose(stage, endpoint, model, httpStatus, body, cause, elapsedMs, attempts);
        return new AiDiagnosisException(failure, cause);
    }

    /**
     * HTTP 200 但响应体里没有目标字段：网关插页、协议不匹配、上游降级都会这样。
     * 这类问题不该被归成「未知错误」，因为用户需要知道「请求其实成功了，是解析没对上」。
     */
    public static AiDiagnosisException badResponse(AiStage stage, String endpoint, String model,
                                                   String body, String note, long elapsedMs) {
        AiStage safeStage = stage == null ? AiStage.UNKNOWN : stage;
        AiFailure f = diagnose(safeStage, endpoint, model, 200, body, null, elapsedMs, 1);

        // 有些网关会把错误包在 200 里（{"error":{"message":"quota exhausted"}}）。
        // 只要响应体里能识别出明确原因，就按该原因归因，别统一压成「响应异常」。
        boolean identified = !AiErrorCategory.UNKNOWN.name().equals(f.getCategory());
        if (identified) {
            f.setSummary(String.format("%s失败：上游返回 200，但响应里带着错误（%s）。",
                    safeStage.label(), f.getCategoryLabel()));
            f.setDetail("判定依据：HTTP 200 + 响应体内错误 → 归为「" + f.getCategoryLabel() + "」\n" + f.getDetail());
            f.setRetryable(AiErrorCategory.valueOf(f.getCategory()).defaultRetryable());
            log.warn("AI_FAILURE_IN_200 trace={} stage={} cat={} note={}",
                    f.getTraceId(), f.getStage(), f.getCategory(), note);
            return new AiDiagnosisException(f);
        }

        f.setCategory(AiErrorCategory.BAD_RESPONSE.name());
        f.setCategoryLabel(AiErrorCategory.BAD_RESPONSE.label());
        f.setBadge(AiErrorCategory.BAD_RESPONSE.badge());
        f.setSummary(String.format("%s失败：上游返回 200，但%s，响应体里没有可用结果。",
                safeStage.label(), note == null ? "解析不到目标字段" : note));
        f.setSuggestion("展开技术详情看上游原文：常见于网关插入提示页、模型临时降级，"
                + "或返回字段与协议不匹配（IMAGE_PROTOCOL 应设 openai 或 dashscope）。");
        f.setRetryable(false);
        f.setDetail("判定依据：HTTP 200 但响应不可解析 → 归为「响应异常」\n" + f.getDetail());
        log.warn("AI_BAD_RESPONSE trace={} stage={} endpoint={} note={}",
                f.getTraceId(), f.getStage(), f.getEndpoint(), note);
        return new AiDiagnosisException(f);
    }

    public static AiFailure diagnose(AiStage stage, String endpoint, String model,
                                     Integer httpStatus, String body, Throwable cause,
                                     long elapsedMs, int attempts) {        AiStage safeStage = stage == null ? AiStage.UNKNOWN : stage;
        String provider = providerOf(endpoint);
        String safeBody = body == null ? null : body.trim();

        JSONObject parsed = tryParse(safeBody);
        String code = pickCode(parsed);
        String upstreamMessage = pickMessage(parsed, safeBody);
        String probe = ((code == null ? "" : code) + " " + (upstreamMessage == null ? "" : upstreamMessage)).toLowerCase(Locale.ROOT);

        AiErrorCategory category = classify(httpStatus, code, probe, cause);
        boolean retryable = resolveRetryable(category, attempts);

        AiFailure failure = new AiFailure();
        failure.setTraceId(newTraceId());
        failure.setStage(safeStage.name());
        failure.setStageLabel(safeStage.label());
        failure.setProvider(provider);
        failure.setModel(model);
        failure.setEndpoint(stripQuery(endpoint));
        failure.setHttpStatus(httpStatus);
        failure.setProviderCode(code);
        failure.setProviderMessage(truncate(upstreamMessage, 400));
        failure.setCategory(category.name());
        failure.setCategoryLabel(category.label());
        failure.setBadge(category.badge());
        failure.setSummary(buildSummary(safeStage, category, provider, upstreamMessage, cause, elapsedMs, attempts));
        failure.setSuggestion(buildSuggestion(safeStage, category, provider, model, attempts));
        // 先落基础字段再拼 detail：detail 里要带耗时/尝试次数，
        // 顺序反了会永远显示「0 毫秒（尝试 0 次）」。
        failure.setRetryable(retryable);
        failure.setAttempts(Math.max(attempts, 1));
        failure.setElapsedMs(elapsedMs);
        failure.setDetail(buildDetail(failure, cause, safeBody));

        log.warn("AI_FAILURE trace={} stage={} cat={} http={} code={} model={} provider={} attempts={} elapsed={}ms msg={}",
                failure.getTraceId(), failure.getStage(), failure.getCategory(), httpStatus,
                code, model, provider, failure.getAttempts(), elapsedMs, failure.getProviderMessage());
        return failure;
    }

    // ---------------------------------------------------------------- 归因

    public static AiErrorCategory classify(Integer httpStatus, String code, String probe, Throwable cause) {
        // 1) 上游业务码：区分度最高，优先
        if (code != null && !code.isBlank()) {
            AiErrorCategory byCode = byCode(code.trim());
            if (byCode != null) return byCode;
        }
        // 2) 上游原文关键词
        if (probe != null && !probe.isBlank()) {
            if (probe.contains("insufficient_quota") || probe.contains("free quota exhausted")
                    || probe.contains("quota_exhausted") || probe.contains("exceeded your current quota")
                    || probe.contains("quota") || probe.contains("额度")
                    || probe.contains("用量上限") || probe.contains("使用上限")) {
                return AiErrorCategory.QUOTA_EXHAUSTED;
            }
            if (probe.contains("arrearage") || probe.contains("欠费") || probe.contains("余额不足")) {
                return AiErrorCategory.BALANCE_INSUFFICIENT;
            }
            if (probe.contains("rate limit") || probe.contains("rate_limit") || probe.contains("throttl")
                    || probe.contains("too many requests") || probe.contains("频率") || probe.contains("并发")) {
                return AiErrorCategory.RATE_LIMITED;
            }
            if (probe.contains("overload") || probe.contains("访问量过大") || probe.contains("busy")) {
                return AiErrorCategory.PLATFORM_BUSY;
            }
            if (probe.contains("invalid api key") || probe.contains("invalid_api_key")
                    || probe.contains("incorrect api key") || probe.contains("unauthorized")
                    || probe.contains("authentication")) {
                return AiErrorCategory.AUTH_FAILED;
            }
            if (probe.contains("data_inspection") || probe.contains("datainspection")
                    || probe.contains("content_policy") || probe.contains("敏感") || probe.contains("不安全")) {
                return AiErrorCategory.CONTENT_BLOCKED;
            }
            if (probe.contains("model not found") || probe.contains("model_not_found")
                    || probe.contains("does not exist") || probe.contains("模型不存在")) {
                return AiErrorCategory.MODEL_UNAVAILABLE;
            }
            if (probe.contains("timeout") || probe.contains("timed out") || probe.contains("超时")) {
                return AiErrorCategory.NETWORK_TIMEOUT;
            }
        }
        // 3) HTTP 状态兜底
        if (httpStatus != null) {
            return byStatus(httpStatus);
        }
        // 4) 异常类型兜底
        if (cause != null) {
            return byCause(cause);
        }
        return AiErrorCategory.UNKNOWN;
    }

    private static AiErrorCategory byCode(String code) {
        switch (code) {
            // 智谱部分端点直接复用 HTTP 语义作为业务码（实测错误 key 返回 code:"401"）
            case "401":
            case "1000":
            case "1001":
            case "1002":
            case "1003":
            case "1004":
            case "1005":
                return AiErrorCategory.AUTH_FAILED;
            case "403":
                return AiErrorCategory.PERMISSION_DENIED;
            case "404":
                return AiErrorCategory.MODEL_UNAVAILABLE;
            case "429":
                return AiErrorCategory.RATE_LIMITED;
            case "1110":
            case "1111":
            case "1112":
            case "1113":
            case "1120":
            case "1121":
                return AiErrorCategory.BALANCE_INSUFFICIENT;
            case "1200":
            case "1230":
            case "1234":
                return AiErrorCategory.UPSTREAM_ERROR;
            case "1210":
            case "1213":
            case "1214":
            case "1215":
                return AiErrorCategory.BAD_REQUEST;
            case "1211":
            case "1221":
            case "1222":
                return AiErrorCategory.MODEL_UNAVAILABLE;
            case "1220":
                return AiErrorCategory.PERMISSION_DENIED;
            case "1261":
                return AiErrorCategory.PROMPT_TOO_LONG;
            case "1300":
            case "1301":
                return AiErrorCategory.CONTENT_BLOCKED;
            case "1302":
            case "1303":
            case "1313":
                return AiErrorCategory.RATE_LIMITED;
            case "1304":
            case "1308":
            case "1310":
                return AiErrorCategory.QUOTA_EXHAUSTED;
            case "1305":
            case "1312":
                return AiErrorCategory.PLATFORM_BUSY;
            case "1309":
            case "1311":
                return AiErrorCategory.PERMISSION_DENIED;
            default:
                break;
        }
        String lower = code.toLowerCase(Locale.ROOT);
        if (lower.startsWith("throttling")) return AiErrorCategory.RATE_LIMITED;
        if (lower.equals("invalidapikey") || lower.equals("invalid_api_key")) return AiErrorCategory.AUTH_FAILED;
        if (lower.equals("arrearage")) return AiErrorCategory.BALANCE_INSUFFICIENT;
        if (lower.contains("datainspection")) return AiErrorCategory.CONTENT_BLOCKED;
        if (lower.contains("invalidparameter")) return AiErrorCategory.BAD_REQUEST;
        if (lower.contains("modelnotfound") || lower.contains("model_not_found")) return AiErrorCategory.MODEL_UNAVAILABLE;
        return null;
    }

    private static AiErrorCategory byStatus(int status) {
        if (status == 401) return AiErrorCategory.AUTH_FAILED;
        if (status == 403) return AiErrorCategory.PERMISSION_DENIED;
        if (status == 404) return AiErrorCategory.MODEL_UNAVAILABLE;
        if (status == 408) return AiErrorCategory.NETWORK_TIMEOUT;
        if (status == 413) return AiErrorCategory.PROMPT_TOO_LONG;
        if (status == 429) return AiErrorCategory.RATE_LIMITED;
        if (status == 400 || status == 422) return AiErrorCategory.BAD_REQUEST;
        if (status >= 500) return AiErrorCategory.UPSTREAM_ERROR;
        return AiErrorCategory.UNKNOWN;
    }

    private static AiErrorCategory byCause(Throwable cause) {
        if (cause instanceof HttpTimeoutException || cause instanceof TimeoutException
                || cause instanceof java.net.SocketTimeoutException) {
            return AiErrorCategory.NETWORK_TIMEOUT;
        }
        if (cause instanceof UnknownHostException || cause instanceof ConnectException
                || cause instanceof NoRouteToHostException) {
            return AiErrorCategory.NETWORK_UNREACHABLE;
        }
        String msg = cause.getMessage() == null ? "" : cause.getMessage().toLowerCase(Locale.ROOT);
        if (msg.contains("timeout") || msg.contains("timed out")) return AiErrorCategory.NETWORK_TIMEOUT;
        if (msg.contains("connection refused") || msg.contains("no route to host")
                || msg.contains("unknown host") || msg.contains("network is unreachable")
                || msg.contains("handshake")) {
            return AiErrorCategory.NETWORK_UNREACHABLE;
        }
        if (cause instanceof InterruptedException) return AiErrorCategory.NETWORK_TIMEOUT;
        return AiErrorCategory.UNKNOWN;
    }

    // ---------------------------------------------------------------- 文案

    private static boolean resolveRetryable(AiErrorCategory category, int attempts) {
        if (!category.defaultRetryable()) return false;
        // 限流类已经在送进来之前退避重试过，还失败说明窗口更长，需要人工等
        return !(category == AiErrorCategory.RATE_LIMITED && attempts >= 3);
    }

    private static String buildSummary(AiStage stage, AiErrorCategory category, String provider,
                                       String message, Throwable cause, long elapsedMs, int attempts) {
        String stageLabel = stage.label();
        switch (category) {
            case RATE_LIMITED:
                return String.format("%s触发限流：同一账号的并发/频率超过了免费档上限，额度并没有用完。", stageLabel);
            case QUOTA_EXHAUSTED:
                return String.format("%s失败：本计费周期的调用额度已经用尽，和并发无关。", stageLabel);
            case BALANCE_INSUFFICIENT:
                return String.format("%s失败：%s账户欠费或余额不足，所有计费接口都会被拒绝。", stageLabel, provider);
            case PLATFORM_BUSY:
                return String.format("%s失败：%s当前访问量过大，属于平台侧过载，与你的额度无关。", stageLabel, provider);
            case AUTH_FAILED:
                return String.format("%s失败：鉴权被拒绝，密钥无效、已过期，或与这个端点不是同一家平台。", stageLabel);
            case PERMISSION_DENIED:
                return String.format("%s失败：当前账号或密钥没有该模型/接口的调用权限。", stageLabel);
            case CONTENT_BLOCKED:
                return String.format("%s失败：提示词或图片被上游内容安全策略拦截。", stageLabel);
            case NETWORK_TIMEOUT:
                return String.format("%s超时：%.1f 秒内没有等到上游响应（网络或上游响应慢，不是额度问题）。",
                        stageLabel, elapsedMs / 1000.0);
            case NETWORK_UNREACHABLE:
                return String.format("%s失败：连不上服务端（DNS/代理/网络不通）。", stageLabel);
            case BAD_REQUEST:
                return String.format("%s失败：请求参数不合法，被上游直接拒绝。", stageLabel);
            case MODEL_UNAVAILABLE:
                return String.format("%s失败：模型代码或接口地址不存在（可能已下线或拼错）。", stageLabel);
            case PROMPT_TOO_LONG:
                return String.format("%s失败：输入内容超出模型长度上限。", stageLabel);
            case UPSTREAM_ERROR:
                return String.format("%s失败：上游服务返回 5xx，属于服务端故障。", stageLabel);
            case BAD_RESPONSE:
                return String.format("%s失败：上游返回了 200，但响应体不是可解析的结果。", stageLabel);
            case TOOL_FAILED:
                return String.format("%s失败：工具自身执行出错。", stageLabel);
            default:
                String extra = message == null || message.isBlank() ? "" : "：" + truncate(message, 120);
                return String.format("%s失败，原因未识别%s。", stageLabel, extra);
        }
    }

    private static String buildSuggestion(AiStage stage, AiErrorCategory category, String provider,
                                          String model, int attempts) {
        switch (category) {
            case RATE_LIMITED:
                return String.format("等 3–5 秒后重试即可恢复（本次已自动重试 %d 次）。免费档按账号限并发，"
                        + "同一账号下换 key 也照样受限；实测新账号 8 个并发生图只有 1 个成功，其余秒回 429。"
                        + "演示时不要连点或并行批量，需要多张图就串行生成。", attempts);
            case QUOTA_EXHAUSTED:
                return "本次周期额度已用尽，按上游给的 next_flush_time 自动恢复。到 "
                        + "https://open.bigmodel.cn/usercenter/proj-mgmt/account 看用量与限额；"
                        + "临时方案是换一个免费模型（如 glm-4.6v-flash）或改用付费档。";
            case BALANCE_INSUFFICIENT:
                return "这是账户级问题，改代码没用：先充值/补缴 https://bigmodel.cn/finance/pay ，"
                        + "再到控制台确认「仅使用免费额度」开关与资源包状态。";
            case PLATFORM_BUSY:
                return "不用改配置，等 5–10 秒重试；工作日 15:00–18:00 是高峰，更容易撞上。"
                        + "演示前建议错峰或准备一张预生成图片兜底。";
            case AUTH_FAILED:
                return "核对密钥与端点是否为同一平台：智谱 key 只能打 open.bigmodel.cn，百炼 key 只能打 dashscope.aliyuncs.com。"
                        + "若上游提示「令牌已过期或验证不正确」，到 https://open.bigmodel.cn/usercenter/proj-mgmt/apikeys "
                        + "重新创建一个 key 并替换 local-secret.properties（注意别留空格/换行）。";
            case PERMISSION_DENIED:
                return "到控制台确认该模型是否已开通、是否在当前套餐权益内；必要时申请提额或换模型。";
            case CONTENT_BLOCKED:
                return "换一种描述方式或换一张图再试；避免暴力、政治、真人肖像等易触发审核的表述。";
            case NETWORK_TIMEOUT:
                return "检查本机网络/代理/VPN；生图可调大 IMAGE_TIMEOUT_SECONDS，识图可调大 dashscope.vision.timeout-seconds。"
                        + "演示前先发一次预热请求，避开首包冷启动。";
            case NETWORK_UNREACHABLE:
                return "确认能访问 " + provider + " 域名（浏览器打开控制台即可验证），关闭系统代理或给 Java 配好代理后再试。";
            case BAD_REQUEST:
                if (stage == AiStage.IMAGE_VISION) {
                    // 识图被 400 基本是图片本身坏了/太大，扯生图尺寸只会把人带偏
                    return "问题在图片本身，不在提示词：换一张正常的 jpeg/png（10MB 以内）再试；"
                            + "如果图片来自其他程序导出，先重新另存一次再上传。";
                }
                return "按上游原文改参数：图片尺寸要在该模型支持范围内（cogview-3-flash 常用 1024x1024 / 768x1344），"
                        + "协议要与端点匹配（IMAGE_PROTOCOL=openai|dashscope）。";
            case MODEL_UNAVAILABLE:
                return "核对 IMAGE_MODEL / VISION_MODEL 是否是该平台在售模型名；智谱免费视觉是 glm-4.6v-flash，"
                        + "免费生图是 cogview-3-flash。";
            case PROMPT_TOO_LONG:
                return "缩短提示词，或先让模型压缩描述再提交；图片先降采样到 2MB 以内。";
            case UPSTREAM_ERROR:
                return "上游临时故障，稍后重试；连续多次 5xx 就换备选模型，并在提交材料里注明降级路径。";
            case BAD_RESPONSE:
                return "展开技术详情看原文；若是 HTML 或空响应，多为网关拦截或返回格式变更，需要按原文调整解析。";
            default:
                return "展开技术详情查看上游原文；若反复出现，把 traceId 一并记录以便回溯。";
        }
    }

    private static String buildDetail(AiFailure f, Throwable cause, String body) {
        StringBuilder sb = new StringBuilder();
        sb.append("判定依据：")
                .append(f.getHttpStatus() == null ? "无 HTTP 状态（未拿到响应）" : "HTTP " + f.getHttpStatus())
                .append(f.getProviderCode() == null ? "" : " + 业务码 " + f.getProviderCode())
                .append(" → 归为「").append(f.getCategoryLabel()).append("」");
        sb.append("\n环节：").append(f.getStageLabel()).append("（").append(f.getStage()).append("）");
        sb.append("\n平台：").append(f.getProvider());
        if (f.getModel() != null && !f.getModel().isBlank()) sb.append("\n模型：").append(f.getModel());
        sb.append("\n端点：").append(f.getEndpoint());
        // 大多数失败在 1 秒内返回（比如 429/400 被直接拒），统一按「秒」会全变成 0.00，
        // 恰好抹掉了「秒回=上游直接拒绝」这个最有用的判据。
        sb.append("\n耗时：").append(f.getElapsedMs() < 1000
                        ? f.getElapsedMs() + " 毫秒"
                        : String.format("%.2f 秒", f.getElapsedMs() / 1000.0))
                .append("（尝试 ").append(f.getAttempts()).append(" 次）");
        if (f.getProviderMessage() != null && !f.getProviderMessage().isBlank()) {
            sb.append("\n上游说明：").append(f.getProviderMessage());
        }
        if (cause != null) {
            sb.append("\n底层异常：").append(cause.getClass().getSimpleName());
            if (cause.getMessage() != null && !cause.getMessage().isBlank()) {
                sb.append(" - ").append(truncate(cause.getMessage(), 200));
            }
        }
        if (body != null && !body.isBlank()) {
            sb.append("\n上游原文：").append(truncate(body.replaceAll("\\s+", " "), BODY_PREVIEW_LIMIT));
        }
        sb.append("\n判断提示：").append(hintFor(f));
        sb.append("\ntraceId：").append(f.getTraceId()).append("（时间 ").append(f.getOccurredAt()).append("）");
        return sb.toString();
    }

    /**
     * 用「耗时特征」佐证归因：被上游秒拒和等到超时是两种完全不同的故障，
     * 但页面上都只显示"失败"，这条提示帮人快速排除误判。
     */
    private static String hintFor(AiFailure f) {
        AiErrorCategory category;
        try {
            category = AiErrorCategory.valueOf(f.getCategory());
        } catch (Exception ignored) {
            return "无法进一步判断，请结合上游原文排查";
        }
        switch (category) {
            case NETWORK_TIMEOUT:
                return "耗时接近超时阈值，请求已发出但没等到响应 → 网络链路或上游响应慢，不是账号额度问题";
            case NETWORK_UNREACHABLE:
                return "连接阶段就失败，HTTP 会话没建立 → DNS / 代理 / 防火墙 / 域名写错";
            case RATE_LIMITED:
                return "上游在极短时间内直接返回 429 → 并发或频率超限，等几秒再试即可";
            case QUOTA_EXHAUSTED:
                return "上游秒拒并给出用量上限 → 本周期额度用尽，等 next_flush_time 或换模型";
            case BALANCE_INSUFFICIENT:
                return "上游秒拒并提示欠费 → 账户余额问题，改代码无效";
            case PLATFORM_BUSY:
                return "上游秒拒并提示访问量过大 → 平台侧过载，与本账号额度无关";
            case AUTH_FAILED:
                return "上游在鉴权阶段直接拒绝 → 密钥/端点不匹配或令牌过期";
            case CONTENT_BLOCKED:
                return "上游已完成内容审核并拦截 → 换措辞或换图，重试无效";
            case UPSTREAM_ERROR:
                return "上游已建立会话但内部报错 → 服务端故障，稍后重试或降级";
            default:
                return "耗时 " + f.getElapsedMs() + "ms，HTTP "
                        + (f.getHttpStatus() == null ? "无响应" : f.getHttpStatus()) + "，结合上游原文判断";
        }
    }

    // ---------------------------------------------------------------- 工具方法

    /** 端点脱敏：只保留 host + path，去掉 query（可能带 key）与 userinfo。 */
    public static String stripQuery(String endpoint) {
        if (endpoint == null) return "";
        int q = endpoint.indexOf('?');
        String base = q > 0 ? endpoint.substring(0, q) : endpoint;
        int at = base.indexOf('@');
        if (at > 0 && base.contains("//")) {
            int slash = base.indexOf("//") + 2;
            base = base.substring(0, slash) + "***" + base.substring(at);
        }
        return base;
    }

    static String providerOf(String endpoint) {
        if (endpoint == null) return "未知平台";
        String e = endpoint.toLowerCase(Locale.ROOT);
        if (e.contains("bigmodel.cn")) return "智谱 BigModel";
        if (e.contains("dashscope")) return "阿里云百炼 DashScope";
        if (e.contains("xfyun.cn")) return "讯飞开放平台";
        if (e.contains("openai.com")) return "OpenAI";
        if (e.contains("siliconflow")) return "硅基流动";
        if (e.contains("volces.com") || e.contains("volcengine")) return "火山引擎方舟";
        if (e.contains("deepseek")) return "DeepSeek";
        try {
            java.net.URI uri = java.net.URI.create(endpoint);
            return uri.getHost() == null ? "未知平台" : uri.getHost();
        } catch (Exception ignored) {
            return "未知平台";
        }
    }

    private static JSONObject tryParse(String body) {
        if (body == null || body.isBlank() || !body.trim().startsWith("{")) return null;
        try {
            return JSON.parseObject(body);
        } catch (Exception ignored) {
            return null;
        }
    }

    /** 兼容 {code,message}、{error:{code,message}}、{error:"字符串"} 三种上游风格。 */
    private static String pickCode(JSONObject body) {
        if (body == null) return null;
        Object top = body.get("code");
        if (top != null) return String.valueOf(top);
        Object err = body.get("error");
        if (err instanceof JSONObject) {
            Object c = ((JSONObject) err).get("code");
            if (c != null) return String.valueOf(c);
        }
        Object status = body.get("status");
        if (status != null && body.get("message") != null) return String.valueOf(status);
        return null;
    }

    private static String pickMessage(JSONObject body, String raw) {
        if (body != null) {
            Object msg = body.get("message");
            if (msg == null) msg = body.get("msg");
            if (msg == null) msg = body.get("error_msg");
            if (msg != null) return String.valueOf(msg);
            Object err = body.get("error");
            if (err instanceof JSONObject) {
                Object m = ((JSONObject) err).get("message");
                if (m != null) return String.valueOf(m);
            } else if (err instanceof String) {
                return (String) err;
            }
        }
        return raw == null ? null : truncate(raw.replaceAll("\\s+", " "), 300);
    }

    private static String truncate(String text, int limit) {
        if (text == null) return null;
        String t = text.trim();
        return t.length() <= limit ? t : t.substring(0, limit) + "…";
    }

    private static String newTraceId() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 8);
    }
}
