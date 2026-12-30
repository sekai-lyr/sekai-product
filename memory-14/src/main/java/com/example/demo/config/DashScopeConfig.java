package com.example.demo.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DashScopeConfig {

    private static final Logger log = LoggerFactory.getLogger(DashScopeConfig.class);

    @Value("${anime.llm.api-key:}")
    private String apiKey;

    @Value("${anime.llm.base-url:}")
    private String baseUrl;

    @Value("${anime.llm.model:}")
    private String model;

    private final Vision vision = new Vision();
    private final Image image = new Image();

    @Value("${DASHSCOPE_API_KEY:}")
    private String dashscopeApiKey;

    @Value("${dashscope.vision.base-url:https://open.bigmodel.cn/api/paas/v4}")
    private String visionBaseUrl;

    @Value("${dashscope.vision.model:glm-4.6v-flash}")
    private String visionModel;

    /** 视觉服务单独的密钥；不填则回退到 DASHSCOPE_API_KEY，便于整体切到别家而不动原有配置。 */
    @Value("${VISION_API_KEY:}")
    private String visionApiKeyOverride;

    // ---------------------------------------------------------------- 备用视觉通道
    // 主通道是火山方舟豆包，备用通道是 Qwen3-VL-8B（硅基流动）。
    // 备用通道存在的意义只有一条：主通道挂了（欠费/限流/5xx/超时）时，识图还能出结果，
    // 而不是把整条链路一起拖死。所以它必须是另一家平台、另一把 key、另一份余额。

    /** 备用通道总开关。即使打开，没配 key 也不会启用，避免半配置状态把错误掩盖掉。 */
    @Value("${VISION_FALLBACK_ENABLED:true}")
    private boolean visionFallbackEnabled;

    @Value("${VISION_FALLBACK_BASE_URL:https://api.siliconflow.cn/v1}")
    private String visionFallbackBaseUrl;

    @Value("${VISION_FALLBACK_MODEL:Qwen/Qwen3-VL-8B-Instruct}")
    private String visionFallbackModel;

    @Value("${VISION_FALLBACK_API_KEY:}")
    private String visionFallbackApiKey;

    @Value("${VISION_FALLBACK_TIMEOUT_SECONDS:60}")
    private int visionFallbackTimeoutSeconds;

    @Value("${VISION_FALLBACK_MAX_CONCURRENCY:8}")
    private int visionFallbackMaxConcurrency;

    /** 备用端点是否接受 thinking 参数。Qwen3-VL-Instruct 不支持，默认留空即不发送。 */
    @Value("${VISION_FALLBACK_THINKING_HOSTS:}")
    private String visionFallbackThinkingHosts;

    /** 关闭视觉模型的思维链。智谱免费档默认带链式思考，识图会被拖到 14–20 秒，关掉后约 3 秒。 */
    @Value("${VISION_DISABLE_THINKING:false}")
    private boolean visionDisableThinking;

    /** 允许发送 thinking 参数的端点域名（逗号分隔）。智谱与火山实测均接受 thinking.type=disabled。 */
    @Value("${VISION_THINKING_HOSTS:bigmodel.cn,volces.com}")
    private String visionThinkingHosts;

    // ---------------------------------------------------------------- 第三意见（二次裁决）
    // 主通道（火山豆包）与备用通道（硅基 Qwen3-VL）都认不出来时，再找一家「不同厂商、不同训练数据」的
    // 模型看一遍。它的作用不是替代前两个，而是当第三个独立证人：三家对同一个名字投票，
    // 才能把「两个模型一起错」和「只有一个模型看对了」区分开。
    // 默认选智谱 GLM-4.5V（硅基流动托管，与 Qwen 同平台但不同家族），不额外申请账号。

    /** 二次裁决总开关。关掉后退化成原来的「双模型 + 校验」两段式。 */
    @Value("${VISION_READJUDICATE_ENABLED:true}")
    private boolean visionReadjudicateEnabled;

    /**
     * 校验环节的「罗马字补查」：模型给的中文名直查 AniList 失败时（原神/星穹铁道查不到是天花板，
     * 但《我推的孩子》这类正经动画失手纯粹因为 AniList 只认罗马字），先用一个便宜的文字模型
     * 把角色名翻译成 AniList 风格罗马字再查一次。实测能把《命运石之门》《孤独摇滚》等动漫的
     * 校验通过率从 0 拉回正常水平。
     */
    @Value("${VISION_VERIFY_TRANSLATE_ENABLED:true}")
    private boolean visionVerifyTranslateEnabled;

    /** 负责翻译的模型。DeepSeek-V3 对动漫角色罗马字的把握明显好于小参数通用模型。 */
    @Value("${VISION_VERIFY_TRANSLATE_MODEL:deepseek-ai/DeepSeek-V3}")
    private String visionVerifyTranslateModel;

    @Value("${VISION_TERTIARY_ENABLED:true}")
    private boolean visionTertiaryEnabled;

    @Value("${VISION_TERTIARY_BASE_URL:https://api.siliconflow.cn/v1}")
    private String visionTertiaryBaseUrl;

    @Value("${VISION_TERTIARY_MODEL:zai-org/GLM-4.5V}")
    private String visionTertiaryModel;

    @Value("${VISION_TERTIARY_API_KEY:}")
    private String visionTertiaryApiKey;

    @Value("${VISION_TERTIARY_TIMEOUT_SECONDS:90}")
    private int visionTertiaryTimeoutSeconds;

    @Value("${VISION_TERTIARY_MAX_CONCURRENCY:4}")
    private int visionTertiaryMaxConcurrency;

    /**
     * 本机同时向上游发起的识图请求上限。供应商的并发额度和应用线程数不是一回事，
     * 预览/免费模型常见并发为 1–2，请求一拥而上会让队尾直接吃满超时。
     */
    @Value("${VISION_MAX_CONCURRENCY:8}")
    private int visionMaxConcurrency;

    /** 图片生成端点：默认智谱 CogView-3-Flash（官方定价 0 元）。 */
    @Value("${IMAGE_BASE_URL:https://open.bigmodel.cn/api/paas/v4/images/generations}")
    private String imageBaseUrl;

    @Value("${IMAGE_MODEL:cogview-3-flash}")
    private String imageModel;

    /** 图片生成协议：openai 走标准 prompt/size/data[0].url；dashscope 走 input.messages/output.choices。 */
    @Value("${IMAGE_PROTOCOL:openai}")
    private String imageProtocol;

    @Value("${IMAGE_SIZE:1024x1024}")
    private String imageSize;

    @Value("${IMAGE_WATERMARK:true}")
    private boolean imageWatermark;

    /**
     * 生图质量档位：low / medium / high / auto，留空则不下发该字段。
     * gpt-image-1 靠它换画质与成本（high 单价约为 medium 的数倍），
     * 不认这个字段的平台留空即可。
     */
    @Value("${IMAGE_QUALITY:}")
    private String imageQuality;

    /** 图生图端点单独配置：免费档无此能力，默认留空，不再悄悄打千问消耗额度。 */
    @Value("${IMAGE_EDIT_BASE_URL:}")
    private String imageEditBaseUrl;

    /**
     * 识图请求的整体超时（秒）。不给 HttpRequest 设超时，网络卡住时会一直挂着，
     * 用户只看到"一直在转圈"，无法归因为「网络超时」。
     */
    @Value("${VISION_TIMEOUT_SECONDS:60}")
    private int visionTimeoutSeconds;

    /** 生图请求的整体超时（秒）。免费档高峰时段单张可能十几秒，留足余量。 */
    @Value("${IMAGE_TIMEOUT_SECONDS:90}")
    private int imageTimeoutSeconds;

    /** 图片生成单独的密钥；不填则回退到 DASHSCOPE_API_KEY。 */
    @Value("${IMAGE_API_KEY:}")
    private String imageApiKeyOverride;

    // ---------------------------------------------------------------- LiblibAI（星流）生图
    // 换掉通用美学模型的原因：Illustrious / NoobAI 这类底座是 Danbooru 训练的，
    // 认识角色名、官方服装和官方画风，还能挂 LoRA 锁风格；通用模型描述得再细也只能画出「像动漫的插画」。
    // 它的接口是「提交任务 → 轮询状态」，鉴权也不是 Bearer，所以单独一组配置。

    @Value("${LIBLIB_ACCESS_KEY:}")
    private String liblibAccessKey;

    @Value("${LIBLIB_SECRET_KEY:}")
    private String liblibSecretKey;

    /** 模板 UUID。默认是官方「星流 Star-3 Alpha 文生图」；换成自己在控制台保存的 Illustrious/NoobAI 模板即可。 */
    @Value("${LIBLIB_TEMPLATE_UUID:5d7e67009b344550bc1aa6ccbfa1d7f4}")
    private String liblibTemplateUuid;

    /**
     * 自定义模型路线：直接给底模的版本 UUID，不再依赖控制台里手工保存的模板。
     *
     * <p>实测 {@code /api/generate/webui/text2img}（非 ultra）认 {@code checkPointId} 与
     * {@code additionalNetwork} 两个字段，因此底模、LoRA、采样器、CFG、负面提示词都能在请求里下发，
     * 比模板路线更可控，也更便宜（同尺寸 5 积分 vs 10 积分）。
     * 填了这个就优先走自定义路线；留空则退回 {@code templateUuid} 模板路线。
     */
    @Value("${LIBLIB_CHECKPOINT_ID:}")
    private String liblibCheckpointId;

    /** LoRA 叠加，格式 {@code 版本UUID:权重,版本UUID:权重}，省略权重按 0.8。 */
    @Value("${LIBLIB_LORAS:}")
    private String liblibLoras;

    /** 负面提示词。没有它也能出图，但手指数量、背景杂物会明显变差。 */
    @Value("${LIBLIB_NEGATIVE_PROMPT:worst quality, low quality, lowres, bad anatomy, bad hands, extra digits, watermark, text, signature}")
    private String liblibNegativePrompt;

    /** 采样器编号（平台枚举）。Illustrious 系用 1；NoobAI v-pred 只能用 Euler。 */
    @Value("${LIBLIB_SAMPLER:1}")
    private int liblibSampler;

    /** CFG。Illustrious 系 5–7；NoobAI v-pred 必须压到 4–5，否则发灰或过曝。 */
    @Value("${LIBLIB_CFG_SCALE:7}")
    private double liblibCfgScale;

    /** CLIP skip。Illustrious / NoobAI / Pony 都建议 2。 */
    @Value("${LIBLIB_CLIP_SKIP:2}")
    private int liblibClipSkip;

    /** 采样步数。Illustrious 28 足够；NoobAI 官方建议 28–35。 */
    @Value("${LIBLIB_STEPS:28}")
    private int liblibSteps;

    /** 轮询间隔（秒）。平台单任务普遍 20–60 秒，2 秒一次足够，也不会把 QPS 打满。 */
    @Value("${LIBLIB_POLL_INTERVAL_SECONDS:2}")
    private int liblibPollIntervalSeconds;

    /** 单次生图总等待上限（秒），超过即判定超时。 */
    @Value("${LIBLIB_TIMEOUT_SECONDS:120}")
    private int liblibTimeoutSeconds;

    /** 是否把中文描述翻成英文 booru 标签。Star-3 / Illustrious 系只认英文提示词。 */
    @Value("${LIBLIB_TRANSLATE_PROMPT:true}")
    private boolean liblibTranslatePrompt;

    /**
     * 标签翻译专用的快模型。主对话模型是 DeepSeek 推理档，翻 20 个标签要 45 秒，
     * 而整条生图链路里生图本身只要 11 秒——不能让翻译成为主要耗时。
     * 实测硅基流动 Qwen2.5-7B 同一条提示词 1.4 秒返回，质量够用。
     * 三项留空则退回主对话模型（慢但可用）。
     */
    @Value("${LIBLIB_TRANSLATE_BASE_URL:}")
    private String liblibTranslateBaseUrl;

    @Value("${LIBLIB_TRANSLATE_MODEL:}")
    private String liblibTranslateModel;

    @Value("${LIBLIB_TRANSLATE_API_KEY:}")
    private String liblibTranslateApiKey;

    @PostConstruct
    public void init() {
        if (visionBaseUrl != null && !visionBaseUrl.isBlank()) vision.setBaseUrl(visionBaseUrl);
        if (visionModel != null && !visionModel.isBlank()) vision.setModel(visionModel);
        vision.setDisableThinking(visionDisableThinking);
        if (visionMaxConcurrency > 0) {
            vision.setMaxConcurrency(visionMaxConcurrency);
        }
        if (visionThinkingHosts != null && !visionThinkingHosts.isBlank()) {
            vision.setThinkingHosts(visionThinkingHosts);
        }
        vision.setTimeoutSeconds(visionTimeoutSeconds);
        applyFallbackVisionSettings();
        applyTertiaryVisionSettings();
        image.setTimeoutSeconds(imageTimeoutSeconds);
        if (visionApiKeyOverride != null && !visionApiKeyOverride.isBlank()) {
            vision.setApiKey(visionApiKeyOverride);
        } else if (dashscopeApiKey != null && !dashscopeApiKey.isBlank()) {
            vision.setApiKey(dashscopeApiKey);
        }
        if (imageBaseUrl != null && !imageBaseUrl.isBlank()) image.setBaseUrl(imageBaseUrl);
        if (imageModel != null && !imageModel.isBlank()) image.setModel(imageModel);
        if (imageProtocol != null && !imageProtocol.isBlank()) image.setProtocol(imageProtocol);
        if (imageSize != null && !imageSize.isBlank()) image.setDefaultResolution(imageSize);
        if (imageEditBaseUrl != null && !imageEditBaseUrl.isBlank()) image.setEditBaseUrl(imageEditBaseUrl);
        image.setWatermark(imageWatermark);
        image.setQuality(imageQuality);
        applyLiblibSettings();
        if (imageApiKeyOverride != null && !imageApiKeyOverride.isBlank()) {
            image.setApiKey(imageApiKeyOverride);
        }
        log.info("DashScopeConfig: baseUrl={}, model={}, vision={} @ {}, image={} @ {} (protocol={})",
                baseUrl, model, vision.getModel(), vision.getBaseUrl(),
                image.getModel(), image.getBaseUrl(), image.getProtocol());
        if (vision.isFallbackUsable()) {
            log.info("视觉备用通道已就绪：{} @ {}", vision.getFallbackModel(), vision.getFallbackBaseUrl());
        } else {
            log.info("视觉备用通道未启用（VISION_FALLBACK_API_KEY 为空或 VISION_FALLBACK_ENABLED=false），"
                    + "主通道失败时将直接抛错");
        }
        if (vision.isTertiaryUsable()) {
            log.info("视觉第三意见通道已就绪（二次裁决）：{} @ {}", vision.getTertiaryModel(), vision.getTertiaryBaseUrl());
        } else {
            log.info("视觉第三意见通道未启用，角色识别只在「双模型 + 工具校验」范围内做裁决");
        }
    }

    /** 把备用通道的 @Value 注入值搬到 Vision 对象上（Vision 是纯 POJO，不参与 Spring 注入）。 */    private void applyFallbackVisionSettings() {
        vision.setFallbackEnabled(visionFallbackEnabled);
        if (visionFallbackBaseUrl != null && !visionFallbackBaseUrl.isBlank()) {
            vision.setFallbackBaseUrl(visionFallbackBaseUrl);
        }
        if (visionFallbackModel != null && !visionFallbackModel.isBlank()) {
            vision.setFallbackModel(visionFallbackModel);
        }
        if (visionFallbackApiKey != null && !visionFallbackApiKey.isBlank()) {
            vision.setFallbackApiKey(visionFallbackApiKey.trim());
        }
        if (visionFallbackTimeoutSeconds > 0) {
            vision.setFallbackTimeoutSeconds(visionFallbackTimeoutSeconds);
        }
        if (visionFallbackMaxConcurrency > 0) {
            vision.setFallbackMaxConcurrency(visionFallbackMaxConcurrency);
        }
        if (visionFallbackThinkingHosts != null && !visionFallbackThinkingHosts.isBlank()) {
            vision.setFallbackThinkingHosts(visionFallbackThinkingHosts);
        }
        vision.setVerifyTranslateEnabled(visionVerifyTranslateEnabled);
        if (visionVerifyTranslateModel != null && !visionVerifyTranslateModel.isBlank()) {
            vision.setVerifyTranslateModel(visionVerifyTranslateModel);
        }
    }

    /** 第三意见通道：只在「二次裁决」时调用，所以并发额度给小一点，别跟前两个抢带宽。 */
    private void applyTertiaryVisionSettings() {
        vision.setReadjudicateEnabled(visionReadjudicateEnabled);
        vision.setTertiaryEnabled(visionTertiaryEnabled);
        if (visionTertiaryBaseUrl != null && !visionTertiaryBaseUrl.isBlank()) {
            vision.setTertiaryBaseUrl(visionTertiaryBaseUrl);
        }
        if (visionTertiaryModel != null && !visionTertiaryModel.isBlank()) {
            vision.setTertiaryModel(visionTertiaryModel);
        }
        if (visionTertiaryApiKey != null && !visionTertiaryApiKey.isBlank()) {
            vision.setTertiaryApiKey(visionTertiaryApiKey.trim());
        }
        if (visionTertiaryTimeoutSeconds > 0) {
            vision.setTertiaryTimeoutSeconds(visionTertiaryTimeoutSeconds);
        }
        if (visionTertiaryMaxConcurrency > 0) {
            vision.setTertiaryMaxConcurrency(visionTertiaryMaxConcurrency);
        }
    }

    /** LiblibAI 的生图参数同样是纯 POJO 字段，这里一次性搬过去。 */
    private void applyLiblibSettings() {
        if (liblibAccessKey != null && !liblibAccessKey.isBlank()) {
            image.setLiblibAccessKey(liblibAccessKey.trim());
        }
        if (liblibSecretKey != null && !liblibSecretKey.isBlank()) {
            image.setLiblibSecretKey(liblibSecretKey.trim());
        }
        if (liblibTemplateUuid != null && !liblibTemplateUuid.isBlank()) {
            image.setLiblibTemplateUuid(liblibTemplateUuid.trim());
        }
        image.setLiblibCheckpointId(liblibCheckpointId);
        image.setLiblibLoras(liblibLoras);
        image.setLiblibNegativePrompt(liblibNegativePrompt);
        image.setLiblibSampler(liblibSampler);
        image.setLiblibCfgScale(liblibCfgScale);
        image.setLiblibClipSkip(liblibClipSkip);
        image.setLiblibSteps(liblibSteps);
        if (liblibPollIntervalSeconds > 0) {
            image.setLiblibPollIntervalSeconds(liblibPollIntervalSeconds);
        }
        if (liblibTimeoutSeconds > 0) {
            image.setLiblibTimeoutSeconds(liblibTimeoutSeconds);
        }
        image.setLiblibTranslatePrompt(liblibTranslatePrompt);
        image.setLiblibTranslateBaseUrl(liblibTranslateBaseUrl);
        image.setLiblibTranslateModel(liblibTranslateModel);
        image.setLiblibTranslateApiKey(liblibTranslateApiKey);
        if (image.isLiblibProtocol()) {
            if (image.hasLiblibCheckpoint()) {
                log.info("生图协议=liblib（星流·自定义模型）：checkpoint={}, loras={}, sampler={}, cfg={}, steps={}, clipSkip={}",
                        image.getLiblibCheckpointId(),
                        image.getLiblibLoraList().isEmpty() ? "无" : image.getLiblibLoraList(),
                        image.getLiblibSampler(), image.getLiblibCfgScale(),
                        image.getLiblibSteps(), image.getLiblibClipSkip());
            } else {
                log.info("生图协议=liblib（星流·模板）：template={}, accessKey={}…, 轮询 {}s/最久 {}s, 提示词翻译={}",
                        image.getLiblibTemplateUuid(),
                        image.getLiblibAccessKey().length() > 4 ? image.getLiblibAccessKey().substring(0, 4) : "未配置",
                        image.getLiblibPollIntervalSeconds(), image.getLiblibTimeoutSeconds(),
                        image.isLiblibTranslatePrompt());
            }
            if (!image.hasLiblibCredentials()) {
                log.warn("生图协议选了 liblib，但 LIBLIB_ACCESS_KEY / LIBLIB_SECRET_KEY 没配齐，实际调用会失败");
            }
        }
    }

    public String getApiKey() { return apiKey; }
    /** 图片生成密钥：优先 IMAGE_API_KEY，回退 DASHSCOPE_API_KEY。 */
    public String getImageApiKey() {
        String own = image.getApiKey();
        if (own != null && !own.isBlank()) return own;
        return dashscopeApiKey;
    }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public Vision getVision() { return vision; }
    public Image getImage() { return image; }

    public static class Vision {
        @Value("${DASHSCOPE_API_KEY:}")
        private String apiKey = "";

        @Value("${VISION_BASE_URL:https://open.bigmodel.cn/api/paas/v4}")
        private String baseUrl = "https://open.bigmodel.cn/api/paas/v4";

        @Value("${dashscope.vision.model:glm-4.6v-flash}")
        private String model = "glm-4.6v-flash";

        /** 是否在请求体里带 thinking.type=disabled。 */
        private boolean disableThinking = false;

        /** 允许发送 thinking 参数的端点域名（逗号分隔），换到不认该参数的平台时不会被误发。 */
        private String thinkingHosts = "bigmodel.cn,volces.com";

        /** 本机同时向上游发起的识图请求上限。 */
        private int maxConcurrency = 8;

        // ------------------------------------------------ 备用通道（Qwen3-VL-8B）
        // 只在主通道失败时使用，与主通道是「不同平台 + 不同 key + 不同余额」，
        // 这样主通道欠费或整站限流时备用通道仍然可用。

        private boolean fallbackEnabled = true;
        private String fallbackBaseUrl = "https://api.siliconflow.cn/v1";
        private String fallbackModel = "Qwen/Qwen3-VL-8B-Instruct";
        private String fallbackApiKey = "";
        private int fallbackTimeoutSeconds = 60;
        private int fallbackMaxConcurrency = 8;
        private String fallbackThinkingHosts = "";

        /**
         * 备用通道是否可真正启用：开关打开 + key 非空。
         * 半配置（只填了 baseUrl 没填 key）时宁可不用，也不要让一个必然 401 的通道
         * 在主通道失败后接管请求，把真实原因盖住。
         */
        public boolean isFallbackUsable() {
            return fallbackEnabled
                    && fallbackApiKey != null && !fallbackApiKey.isBlank()
                    && fallbackBaseUrl != null && !fallbackBaseUrl.isBlank()
                    && fallbackModel != null && !fallbackModel.isBlank();
        }

        public boolean isFallbackEnabled() { return fallbackEnabled; }
        public void setFallbackEnabled(boolean fallbackEnabled) { this.fallbackEnabled = fallbackEnabled; }
        public String getFallbackBaseUrl() { return fallbackBaseUrl; }
        public void setFallbackBaseUrl(String fallbackBaseUrl) { this.fallbackBaseUrl = fallbackBaseUrl; }
        public String getFallbackModel() { return fallbackModel; }
        public void setFallbackModel(String fallbackModel) { this.fallbackModel = fallbackModel; }
        public String getFallbackApiKey() { return fallbackApiKey; }
        public void setFallbackApiKey(String fallbackApiKey) { this.fallbackApiKey = fallbackApiKey; }
        public int getFallbackTimeoutSeconds() { return fallbackTimeoutSeconds; }
        public void setFallbackTimeoutSeconds(int fallbackTimeoutSeconds) { this.fallbackTimeoutSeconds = fallbackTimeoutSeconds; }
        public int getFallbackMaxConcurrency() { return fallbackMaxConcurrency; }
        public void setFallbackMaxConcurrency(int fallbackMaxConcurrency) { this.fallbackMaxConcurrency = fallbackMaxConcurrency; }
        public String getFallbackThinkingHosts() { return fallbackThinkingHosts; }
        public void setFallbackThinkingHosts(String fallbackThinkingHosts) { this.fallbackThinkingHosts = fallbackThinkingHosts; }

        // ------------------------------------------------ 第三意见 / 二次裁决
        // 前两个模型都认不出来（或认出来但查不到实体）时，再让第三个异构模型看一遍。
        // 它只在失败样本上触发，所以配额压力很小，但对「冷门角色认不出」的收益最直接。

        /** 二次裁决总开关。 */
        private boolean readjudicateEnabled = true;

        /** 校验环节「中文角色名 -> 罗马字补查」开关与翻译模型。 */
        private boolean verifyTranslateEnabled = true;
        private String verifyTranslateModel = "deepseek-ai/DeepSeek-V3";

        private boolean tertiaryEnabled = true;
        private String tertiaryBaseUrl = "https://api.siliconflow.cn/v1";
        private String tertiaryModel = "zai-org/GLM-4.5V";
        private String tertiaryApiKey = "";
        private int tertiaryTimeoutSeconds = 90;
        private int tertiaryMaxConcurrency = 4;

        /** 第三意见是否可用：开关 + key + 地址 + 模型名齐全。半配置时静默跳过，不影响主流程。 */
        public boolean isTertiaryUsable() {
            return readjudicateEnabled && tertiaryEnabled
                    && tertiaryApiKey != null && !tertiaryApiKey.isBlank()
                    && tertiaryBaseUrl != null && !tertiaryBaseUrl.isBlank()
                    && tertiaryModel != null && !tertiaryModel.isBlank();
        }

        public boolean isReadjudicateEnabled() { return readjudicateEnabled; }
        public void setReadjudicateEnabled(boolean readjudicateEnabled) { this.readjudicateEnabled = readjudicateEnabled; }

        public boolean isVerifyTranslateEnabled() { return verifyTranslateEnabled; }
        public void setVerifyTranslateEnabled(boolean verifyTranslateEnabled) { this.verifyTranslateEnabled = verifyTranslateEnabled; }
        public String getVerifyTranslateModel() { return verifyTranslateModel; }
        public void setVerifyTranslateModel(String verifyTranslateModel) { this.verifyTranslateModel = verifyTranslateModel; }
        public boolean isTertiaryEnabled() { return tertiaryEnabled; }
        public void setTertiaryEnabled(boolean tertiaryEnabled) { this.tertiaryEnabled = tertiaryEnabled; }
        public String getTertiaryBaseUrl() { return tertiaryBaseUrl; }
        public void setTertiaryBaseUrl(String tertiaryBaseUrl) { this.tertiaryBaseUrl = tertiaryBaseUrl; }
        public String getTertiaryModel() { return tertiaryModel; }
        public void setTertiaryModel(String tertiaryModel) { this.tertiaryModel = tertiaryModel; }
        public String getTertiaryApiKey() { return tertiaryApiKey; }
        public void setTertiaryApiKey(String tertiaryApiKey) { this.tertiaryApiKey = tertiaryApiKey; }
        public int getTertiaryTimeoutSeconds() { return tertiaryTimeoutSeconds; }
        public void setTertiaryTimeoutSeconds(int t) { this.tertiaryTimeoutSeconds = t; }
        public int getTertiaryMaxConcurrency() { return tertiaryMaxConcurrency; }
        public void setTertiaryMaxConcurrency(int c) { this.tertiaryMaxConcurrency = c; }

        public int getMaxConcurrency() { return maxConcurrency; }
        public void setMaxConcurrency(int maxConcurrency) { this.maxConcurrency = maxConcurrency; }

        /** 单次识图请求的超时秒数。 */
        private int timeoutSeconds = 60;

        public String getThinkingHosts() { return thinkingHosts; }
        public void setThinkingHosts(String thinkingHosts) { this.thinkingHosts = thinkingHosts; }

        public int getTimeoutSeconds() { return timeoutSeconds; }
        public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }

        public boolean isDisableThinking() { return disableThinking; }
        public void setDisableThinking(boolean disableThinking) { this.disableThinking = disableThinking; }

        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
    }

    public static class Image {
        private String baseUrl = "https://open.bigmodel.cn/api/paas/v4/images/generations";
        private String defaultResolution = "1024x1024";
        private String defaultStyle = "";
        private String model = "cogview-3-flash";
        private String protocol = "openai";
        private String apiKey = "";
        private boolean watermark = true;
        /** 质量档位，留空不下发。gpt-image-1 用 low/medium/high，DALL·E 3 用 standard/hd。 */
        private String quality = "";
        private String editBaseUrl = "";

        /** 单次生图请求的超时秒数。 */
        private int timeoutSeconds = 90;

        // ------------------------------------------------ LiblibAI（星流）专用
        // 与 OpenAI 兼容协议不共用：鉴权是 AccessKey+SecretKey 签名，调用是提交+轮询。

        private String liblibAccessKey = "";
        private String liblibSecretKey = "";
        private String liblibTemplateUuid = "5d7e67009b344550bc1aa6ccbfa1d7f4";
        private String liblibCheckpointId = "";
        private String liblibLoras = "";
        private String liblibNegativePrompt = "worst quality, low quality, lowres, bad anatomy, bad hands, extra digits, watermark, text, signature";
        private int liblibSampler = 1;
        private double liblibCfgScale = 7;
        private int liblibClipSkip = 2;
        private int liblibSteps = 28;
        private int liblibPollIntervalSeconds = 2;
        private int liblibTimeoutSeconds = 120;
        private boolean liblibTranslatePrompt = true;
        private String liblibTranslateBaseUrl = "";
        private String liblibTranslateModel = "";
        private String liblibTranslateApiKey = "";

        public boolean isLiblibProtocol() {
            return "liblib".equalsIgnoreCase(protocol);
        }

        public boolean hasLiblibCredentials() {
            return liblibAccessKey != null && !liblibAccessKey.isBlank()
                    && liblibSecretKey != null && !liblibSecretKey.isBlank();
        }

        public String getLiblibAccessKey() { return liblibAccessKey; }
        public void setLiblibAccessKey(String liblibAccessKey) { this.liblibAccessKey = liblibAccessKey; }
        public String getLiblibSecretKey() { return liblibSecretKey; }
        public void setLiblibSecretKey(String liblibSecretKey) { this.liblibSecretKey = liblibSecretKey; }
        public String getLiblibTemplateUuid() { return liblibTemplateUuid; }
        public void setLiblibTemplateUuid(String liblibTemplateUuid) { this.liblibTemplateUuid = liblibTemplateUuid; }

        public String getLiblibCheckpointId() { return liblibCheckpointId; }
        public void setLiblibCheckpointId(String v) { this.liblibCheckpointId = v == null ? "" : v.trim(); }

        public String getLiblibLoras() { return liblibLoras; }
        public void setLiblibLoras(String v) { this.liblibLoras = v == null ? "" : v.trim(); }

        /**
         * 把 {@code uuid:权重, uuid:权重} 解析成 [uuid, 权重] 列表。
         * 允许只写 uuid（权重按 0.8）；权重超出 0–2 会被夹紧，避免手误写成 20 直接出废图。
         */
        public java.util.List<String[]> getLiblibLoraList() {
            java.util.List<String[]> list = new java.util.ArrayList<>();
            if (liblibLoras == null || liblibLoras.isBlank()) return list;
            for (String part : liblibLoras.split(",")) {
                String item = part.trim();
                if (item.isEmpty()) continue;
                String id = item;
                double weight = 0.8;
                int colon = item.lastIndexOf(':');
                if (colon > 0) {
                    id = item.substring(0, colon).trim();
                    try {
                        weight = Double.parseDouble(item.substring(colon + 1).trim());
                    } catch (NumberFormatException ignored) {
                        weight = 0.8;
                    }
                }
                if (id.isEmpty()) continue;
                weight = Math.max(0, Math.min(2, weight));
                list.add(new String[]{id, String.valueOf(weight)});
            }
            return list;
        }

        /** 配了底模 ID 就走自定义模型路线，否则退回模板路线。 */
        public boolean hasLiblibCheckpoint() {
            return liblibCheckpointId != null && !liblibCheckpointId.isBlank();
        }

        public String getLiblibNegativePrompt() { return liblibNegativePrompt; }
        public void setLiblibNegativePrompt(String v) { this.liblibNegativePrompt = v == null ? "" : v; }
        public int getLiblibSampler() { return liblibSampler; }
        public void setLiblibSampler(int v) { this.liblibSampler = v; }
        public double getLiblibCfgScale() { return liblibCfgScale; }
        public void setLiblibCfgScale(double v) { this.liblibCfgScale = v; }
        public int getLiblibClipSkip() { return liblibClipSkip; }
        public void setLiblibClipSkip(int v) { this.liblibClipSkip = v; }
        public int getLiblibSteps() { return liblibSteps; }
        public void setLiblibSteps(int v) { this.liblibSteps = v; }
        public int getLiblibPollIntervalSeconds() { return liblibPollIntervalSeconds; }
        public void setLiblibPollIntervalSeconds(int v) { this.liblibPollIntervalSeconds = v; }
        public int getLiblibTimeoutSeconds() { return liblibTimeoutSeconds; }
        public void setLiblibTimeoutSeconds(int v) { this.liblibTimeoutSeconds = v; }
        public boolean isLiblibTranslatePrompt() { return liblibTranslatePrompt; }
        public void setLiblibTranslatePrompt(boolean v) { this.liblibTranslatePrompt = v; }
        public String getLiblibTranslateBaseUrl() { return liblibTranslateBaseUrl; }
        public void setLiblibTranslateBaseUrl(String v) { this.liblibTranslateBaseUrl = v == null ? "" : v.trim(); }
        public String getLiblibTranslateModel() { return liblibTranslateModel; }
        public void setLiblibTranslateModel(String v) { this.liblibTranslateModel = v == null ? "" : v.trim(); }
        public String getLiblibTranslateApiKey() { return liblibTranslateApiKey; }
        public void setLiblibTranslateApiKey(String v) { this.liblibTranslateApiKey = v == null ? "" : v.trim(); }

        /** 配齐了快通道才用，否则退回主对话模型。 */
        public boolean hasFastTranslator() {
            return !liblibTranslateBaseUrl.isBlank() && !liblibTranslateModel.isBlank()
                    && !liblibTranslateApiKey.isBlank();
        }

        public int getTimeoutSeconds() { return timeoutSeconds; }
        public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }

        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getDefaultResolution() { return defaultResolution; }
        public void setDefaultResolution(String defaultResolution) { this.defaultResolution = defaultResolution; }
        public String getDefaultStyle() { return defaultStyle; }
        public void setDefaultStyle(String defaultStyle) { this.defaultStyle = defaultStyle; }
        public String getModel() { return model; }
        public void setModel(String model) { this.model = model; }
        public String getProtocol() { return protocol; }
        public void setProtocol(String protocol) { this.protocol = protocol; }
        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
        public boolean isWatermark() { return watermark; }
        public String getQuality() { return quality == null ? "" : quality.trim(); }
        public void setQuality(String v) { this.quality = v == null ? "" : v.trim(); }
        public void setWatermark(boolean watermark) { this.watermark = watermark; }
        public String getEditBaseUrl() { return editBaseUrl; }
        public void setEditBaseUrl(String editBaseUrl) { this.editBaseUrl = editBaseUrl; }
        /** 标准 OpenAI 图片协议（智谱、硅基流动等）使用 prompt/size/data[0].url。 */
        public boolean isOpenAiProtocol() { return !"dashscope".equalsIgnoreCase(protocol); }
    }
}
