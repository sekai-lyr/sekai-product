package com.example.demo.diagnosis;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 一次 AI 调用失败的完整诊断快照。
 *
 * <p>设计目标：前端只靠这一个对象就能说清「哪一步、什么原因、要不要重试、去哪儿处理」，
 * 不必再从异常字符串里正则捞信息。
 */
public class AiFailure {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /** 短追踪号，和日志里的 [Trace:xxx] 对得上，方便回看会话。 */
    private String traceId;
    /** AiStage 枚举名，如 IMAGE_GENERATION。 */
    private String stage;
    /** 环节中文名，如「图片生成」。 */
    private String stageLabel;
    /** 平台名，如「智谱 BigModel」。 */
    private String provider;
    private String model;
    /** 已去掉 query 的端点，避免泄露 key。 */
    private String endpoint;
    private Integer httpStatus;
    /** 上游业务码，如 1302 / InvalidApiKey / Throttling.RateQuota。 */
    private String providerCode;
    /** 上游原始 message。 */
    private String providerMessage;
    /** AiErrorCategory 枚举名。 */
    private String category;
    private String categoryLabel;
    private String badge;
    /** 一句话结论（分清限流 / 额度 / 欠费 / 平台过载）。 */
    private String summary;
    /** 可执行的处置建议。 */
    private String suggestion;
    /** 多行技术详情，供折叠展示。 */
    private String detail;
    private boolean retryable;
    /** 实际尝试次数（含 429 退避重试）。 */
    private int attempts = 1;
    private long elapsedMs;
    private String occurredAt = LocalDateTime.now().format(TIME);

    public Map<String, Object> toMap() {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("traceId", traceId);
        map.put("stage", stage);
        map.put("stageLabel", stageLabel);
        map.put("provider", provider);
        map.put("model", model);
        map.put("endpoint", endpoint);
        map.put("httpStatus", httpStatus);
        map.put("providerCode", providerCode);
        map.put("providerMessage", providerMessage);
        map.put("category", category);
        map.put("categoryLabel", categoryLabel);
        map.put("badge", badge);
        map.put("summary", summary);
        map.put("suggestion", suggestion);
        map.put("detail", detail);
        map.put("retryable", retryable);
        map.put("attempts", attempts);
        map.put("elapsedMs", elapsedMs);
        map.put("occurredAt", occurredAt);
        return map;
    }

    /** 给模型/日志看的纯文本版本：模型转述给用户时信息不丢。 */
    public String toPlainText() {
        StringBuilder sb = new StringBuilder();
        sb.append(summary == null ? "AI 调用失败" : summary);
        if (suggestion != null && !suggestion.isBlank()) {
            sb.append("\n建议：").append(suggestion);
        }
        if (detail != null && !detail.isBlank()) {
            sb.append("\n").append(detail.replace("\n", "；"));
        }
        return sb.toString();
    }

    public String getTraceId() { return traceId; }
    public void setTraceId(String traceId) { this.traceId = traceId; }

    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }

    public String getStageLabel() { return stageLabel; }
    public void setStageLabel(String stageLabel) { this.stageLabel = stageLabel; }

    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String endpoint) { this.endpoint = endpoint; }

    public Integer getHttpStatus() { return httpStatus; }
    public void setHttpStatus(Integer httpStatus) { this.httpStatus = httpStatus; }

    public String getProviderCode() { return providerCode; }
    public void setProviderCode(String providerCode) { this.providerCode = providerCode; }

    public String getProviderMessage() { return providerMessage; }
    public void setProviderMessage(String providerMessage) { this.providerMessage = providerMessage; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getCategoryLabel() { return categoryLabel; }
    public void setCategoryLabel(String categoryLabel) { this.categoryLabel = categoryLabel; }

    public String getBadge() { return badge; }
    public void setBadge(String badge) { this.badge = badge; }

    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }

    public String getSuggestion() { return suggestion; }
    public void setSuggestion(String suggestion) { this.suggestion = suggestion; }

    public String getDetail() { return detail; }
    public void setDetail(String detail) { this.detail = detail; }

    public boolean isRetryable() { return retryable; }
    public void setRetryable(boolean retryable) { this.retryable = retryable; }

    public int getAttempts() { return attempts; }
    public void setAttempts(int attempts) { this.attempts = attempts; }

    public long getElapsedMs() { return elapsedMs; }
    public void setElapsedMs(long elapsedMs) { this.elapsedMs = elapsedMs; }

    public String getOccurredAt() { return occurredAt; }
    public void setOccurredAt(String occurredAt) { this.occurredAt = occurredAt; }
}
