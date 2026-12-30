package com.example.demo.intent;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * 意图识别层配置。
 *
 * <p>判定模型刻意与主对话模型分开配：判定只需要短输入短输出，换端点、换供应商、切到华为云
 * MaaS 都只改这里，不会碰到对话链路。密钥留空即停用该模型，不会让服务起不来。
 */
@Component
@ConfigurationProperties(prefix = "intent")
public class IntentProperties {

    /** 总开关。关闭时判定层直接返回 UNKNOWN，聊天链路行为与改造前一致。 */
    private boolean enabled = false;

    /** 判定出的工具子集是否真的用来裁剪白名单。只有 enabled=true 时才起作用。 */
    private boolean narrowTools = true;

    /** 单个模型判定的超时；交叉验证是并行的，总耗时约等于这个值。 */
    private long judgeTimeoutMs = 9000;

    /** 单次判定保留的意图上限，超过按模型给出的顺序截断。 */
    private int maxIntents = 4;

    /** 低于该置信度则请求澄清，避免拿不准还硬猜。 */
    private double minConfidence = 0.55;

    /**
     * 级联模式（默认开）：判官 1 先答，"不理解"才升级到全部模型交叉验证。
     * 省 token 的关键开关——常见轮次只花 1 次调用的积分，歧义轮次才花 3 次。
     */
    private boolean cascade = true;

    /**
     * 级联模式下判官 1 独自裁决的置信度门槛。必须高于 minConfidence：
     * 单票模式没有第二票兜底，门槛要比三票交叉验证更严。
     */
    private double cascadeConfidence = 0.65;

    private List<Judge> judges = new ArrayList<>();

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public boolean isNarrowTools() {
        return narrowTools;
    }

    public void setNarrowTools(boolean narrowTools) {
        this.narrowTools = narrowTools;
    }

    public long getJudgeTimeoutMs() {
        return judgeTimeoutMs;
    }

    public void setJudgeTimeoutMs(long judgeTimeoutMs) {
        this.judgeTimeoutMs = judgeTimeoutMs;
    }

    public int getMaxIntents() {
        return maxIntents;
    }

    public void setMaxIntents(int maxIntents) {
        this.maxIntents = maxIntents;
    }

    public double getMinConfidence() {
        return minConfidence;
    }

    public void setMinConfidence(double minConfidence) {
        this.minConfidence = minConfidence;
    }

    public boolean isCascade() {
        return cascade;
    }

    public void setCascade(boolean cascade) {
        this.cascade = cascade;
    }

    public double getCascadeConfidence() {
        return cascadeConfidence;
    }

    public void setCascadeConfidence(double cascadeConfidence) {
        this.cascadeConfidence = cascadeConfidence;
    }

    public List<Judge> getJudges() {
        return judges;
    }

    public void setJudges(List<Judge> judges) {
        this.judges = judges == null ? new ArrayList<>() : judges;
    }

    /** 一个参与交叉验证的模型。 */
    public static class Judge {

        private String name;
        private String baseUrl;
        private String apiKey;
        private String model;
        private double weight = 1.0;
        private boolean enabled = true;
        private int connectTimeoutMs = 3000;
        private int readTimeoutMs = 7000;
        /**
         * 补全路径。DeepSeek 的 baseUrl 已经是 https://api.deepseek.com，走默认 /v1/chat/completions；
         * 火山方舟（/api/v3）、DashScope 兼容模式（/compatible-mode/v1）、智谱（/api/paas/v4）
         * 的 baseUrl 里已经带了版本段，必须改成 /chat/completions，否则会 404。
         */
        private String completionsPath = "/v1/chat/completions";

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getBaseUrl() {
            return baseUrl;
        }

        public void setBaseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
        }

        public String getApiKey() {
            return apiKey;
        }

        public void setApiKey(String apiKey) {
            this.apiKey = apiKey;
        }

        public String getModel() {
            return model;
        }

        public void setModel(String model) {
            this.model = model;
        }

        public double getWeight() {
            return weight;
        }

        public void setWeight(double weight) {
            this.weight = weight;
        }

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public int getConnectTimeoutMs() {
            return connectTimeoutMs;
        }

        public void setConnectTimeoutMs(int connectTimeoutMs) {
            this.connectTimeoutMs = connectTimeoutMs;
        }

        public int getReadTimeoutMs() {
            return readTimeoutMs;
        }

        public void setReadTimeoutMs(int readTimeoutMs) {
            this.readTimeoutMs = readTimeoutMs;
        }

        public String getCompletionsPath() {
            return completionsPath;
        }

        public void setCompletionsPath(String completionsPath) {
            this.completionsPath = completionsPath;
        }

        /** 配置不全的模型直接跳过，不要拿空 key 去请求再吃 401。 */
        public boolean usable() {
            return enabled
                    && name != null && !name.isBlank()
                    && baseUrl != null && !baseUrl.isBlank()
                    && apiKey != null && !apiKey.isBlank()
                    && model != null && !model.isBlank();
        }
    }
}
