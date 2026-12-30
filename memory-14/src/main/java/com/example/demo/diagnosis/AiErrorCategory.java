package com.example.demo.diagnosis;

/**
 * AI 调用失败的归因分类。
 *
 * <p>这里刻意把「额度不够」拆成三种，因为它们的处置动作完全不同：
 * <ul>
 *   <li>{@link #BALANCE_INSUFFICIENT}：账户欠费/余额为 0，所有计费接口全挂；</li>
 *   <li>{@link #QUOTA_EXHAUSTED}：本周期（日/周/月）调用次数用尽，会按上游给的时间点自动恢复；</li>
 *   <li>{@link #RATE_LIMITED}：并发/频率超限，等几秒就恢复，和总量无关；</li>
 *   <li>{@link #PLATFORM_BUSY}：平台整体过载，跟本账号无关，换时间点即可。</li>
 * </ul>
 * 把 4 种都笼统说成「额度不够」，排查时会南辕北辙。
 */
public enum AiErrorCategory {

    /** 连接/读取超时：请求发出去了但没在阈值内拿到响应。 */
    NETWORK_TIMEOUT("网络超时", "请求超时", true),
    /** DNS 失败、连接被拒、断网、代理配置错误。 */
    NETWORK_UNREACHABLE("网络不可达", "网络不可达", true),
    /** 密钥无效、key 与端点不匹配、未收到鉴权头。 */
    AUTH_FAILED("鉴权失败", "密钥无效", false),
    /** 账号/模型没有调用权限、权益等级不够。 */
    PERMISSION_DENIED("权限不足", "无调用权限", false),
    /** 欠费、余额不足（智谱 1113、DashScope Arrearage）。 */
    BALANCE_INSUFFICIENT("余额不足", "账户欠费", false),
    /** 本周期额度用尽（1304/1308/1310、insufficient_quota、free tier exhausted）。 */
    QUOTA_EXHAUSTED("额度用尽", "额度用尽", false),
    /** 并发或频率超限（1302/1303/1313、Throttling、rate limit）。 */
    RATE_LIMITED("触发限流", "触发限流", true),
    /** 平台侧过载（1305），与账号额度无关。 */
    PLATFORM_BUSY("平台过载", "平台繁忙", true),
    /** 内容安全策略拦截（1301、DataInspectionFailed）。 */
    CONTENT_BLOCKED("内容拦截", "内容被拦截", false),
    /** 参数不合法：尺寸、协议字段、缺少必填项。 */
    BAD_REQUEST("参数错误", "请求参数错误", false),
    /** 模型代码不存在、接口已下线、端点写错。 */
    MODEL_UNAVAILABLE("模型不可用", "模型不可用", false),
    /** 提示词/图片超出长度限制（1261）。 */
    PROMPT_TOO_LONG("输入超长", "输入超长", false),
    /** 上游 5xx 或调用流程异常（1200/1230/1234）。 */
    UPSTREAM_ERROR("上游异常", "上游服务异常", true),
    /** HTTP 200 但响应体不可解析。 */
    BAD_RESPONSE("响应异常", "响应无法解析", false),
    /** 工具自身业务失败（不是 AI 平台问题）。 */
    TOOL_FAILED("工具失败", "工具执行失败", false),
    /** 无法归类。 */
    UNKNOWN("未知错误", "未知错误", false);

    private final String label;
    private final String badge;
    private final boolean defaultRetryable;

    AiErrorCategory(String label, String badge, boolean defaultRetryable) {
        this.label = label;
        this.badge = badge;
        this.defaultRetryable = defaultRetryable;
    }

    /** 完整分类名，用于结论句。 */
    public String label() {
        return label;
    }

    /** 短标签，用于前端徽章。 */
    public String badge() {
        return badge;
    }

    /** 不额外判断时，该分类是否值得原样重试。 */
    public boolean defaultRetryable() {
        return defaultRetryable;
    }
}
