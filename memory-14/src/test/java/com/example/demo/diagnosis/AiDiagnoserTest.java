package com.example.demo.diagnosis;

import org.junit.jupiter.api.Test;

import java.net.ConnectException;
import java.net.UnknownHostException;
import java.net.http.HttpTimeoutException;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 归因规则测试。
 *
 * <p>重点验证「四种 429」不会混为一谈：并发超限可以等几秒重试，
 * 而额度用尽、欠费、平台过载的处置动作完全不同，混错会把排查带偏。
 */
class AiDiagnoserTest {

    private static final String IMAGE_ENDPOINT = "https://open.bigmodel.cn/api/paas/v4/images/generations";

    private AiFailure zhipu(int httpStatus, String code, String message) {
        String body = String.format("{\"error\":{\"code\":\"%s\",\"message\":\"%s\"}}", code, message);
        return AiDiagnoser.diagnose(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT, "cogview-3-flash",
                httpStatus, body, null, 8400, 1);
    }

    @Test
    void concurrentLimitIsRateLimitedNotQuota() {
        AiFailure f = zhipu(429, "1302", "您的账户已达到速率限制，请您控制请求频率");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.RATE_LIMITED.name());
        assertThat(f.getSummary()).contains("限流").contains("额度并没有用完");
        assertThat(f.isRetryable()).isTrue();
        assertThat(f.getSuggestion()).contains("并发");
    }

    @Test
    void platformOverloadIsNotAccountQuota() {
        AiFailure f = zhipu(429, "1305", "该模型当前访问量过大，请您稍后再试");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.PLATFORM_BUSY.name());
        assertThat(f.getSummary()).contains("平台侧过载").contains("与你的额度无关");
    }

    @Test
    void periodQuotaExhaustedKeepsResetHint() {
        AiFailure f = zhipu(429, "1308", "已达到 50 次/天的使用上限。您的限额将在 2026-11-15 00:00:00 重置");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.QUOTA_EXHAUSTED.name());
        assertThat(f.getSummary()).contains("额度已经用尽");
        assertThat(f.isRetryable()).isFalse();
        assertThat(f.getProviderMessage()).contains("重置");
    }

    @Test
    void arrearsIsBalanceProblemNotQuota() {
        AiFailure f = zhipu(429, "1113", "您的账户已欠费，请充值后重试");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.BALANCE_INSUFFICIENT.name());
        assertThat(f.getSummary()).contains("欠费");
        assertThat(f.getSuggestion()).contains("bigmodel.cn/finance/pay");
    }

    @Test
    void invalidKeyIsAuthFailure() {
        AiFailure f = zhipu(401, "1000", "身份验证失败");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.AUTH_FAILED.name());
        assertThat(f.isRetryable()).isFalse();
        assertThat(f.getSuggestion()).contains("open.bigmodel.cn");
    }

    @Test
    void contentBlockedIsNotRetryable() {
        AiFailure f = zhipu(400, "1301", "系统检测到输入或生成内容可能包含不安全或敏感内容");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.CONTENT_BLOCKED.name());
        assertThat(f.isRetryable()).isFalse();
    }

    @Test
    void modelCodeMismatchPointsToConfig() {
        AiFailure f = zhipu(400, "1211", "模型不存在，请检查模型代码");

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.MODEL_UNAVAILABLE.name());
        assertThat(f.getSuggestion()).contains("cogview-3-flash");
    }

    @Test
    void dashScopeStyleErrorBodyIsParsed() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.IMAGE_VISION,
                "https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation",
                "qwen-vl-plus", 400, "{\"code\":\"InvalidApiKey\",\"message\":\"Invalid API-key provided.\"}",
                null, 120, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.AUTH_FAILED.name());
        assertThat(f.getProvider()).isEqualTo("阿里云百炼 DashScope");
        assertThat(f.getProviderCode()).isEqualTo("InvalidApiKey");
    }

    @Test
    void dashScopeThrottlingIsRateLimited() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.IMAGE_VISION,
                "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
                "qwen-vl-plus", 429, "{\"code\":\"Throttling.RateQuota\",\"message\":\"Requests rate limit exceeded\"}",
                null, 900, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.RATE_LIMITED.name());
    }

    @Test
    void timeoutIsNetworkCategoryAndShowsElapsed() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT, "cogview-3-flash",
                null, null, new HttpTimeoutException("request timed out"), 90000, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.NETWORK_TIMEOUT.name());
        assertThat(f.getSummary()).contains("超时").contains("90.0 秒");
        assertThat(f.getDetail()).contains("判定依据").contains("未拿到响应");
    }

    @Test
    void unreachableHostIsDistinguishedFromTimeout() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.CHAT, "https://open.bigmodel.cn/api/paas/v4/chat/completions",
                "glm-4.6v-flash", null, null, new UnknownHostException("open.bigmodel.cn"), 300, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.NETWORK_UNREACHABLE.name());
        assertThat(f.getSuggestion()).contains("域名").contains("代理");
    }

    @Test
    void connectRefusedAlsoMapsToUnreachable() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.CHAT, "http://127.0.0.1:1/v1/chat/completions",
                "local", null, null, new ConnectException("Connection refused"), 12, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.NETWORK_UNREACHABLE.name());
    }

    @Test
    void badResponseIsFlaggedNotUnknown() {
        AiDiagnosisException e = AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT,
                "cogview-3-flash", "{\"code\":\"200\"}", "响应中缺少 data[0].url", 1500);

        assertThat(e.getFailure().getCategory()).isEqualTo(AiErrorCategory.BAD_RESPONSE.name());
        assertThat(e.getFailure().getSummary()).contains("返回 200").contains("没有可用结果");
    }

    @Test
    void endpointQueryIsStrippedAndTraceIdPresent() {
        AiFailure f = AiDiagnoser.diagnose(AiStage.IMAGE_VISION,
                "https://open.bigmodel.cn/api/paas/v4/chat/completions?api_key=secret-value",
                "glm-4.6v-flash", 500, "{\"error\":{\"code\":\"1234\",\"message\":\"网络错误\"}}", null, 800, 2);

        assertThat(f.getEndpoint()).doesNotContain("secret-value").doesNotContain("?");
        assertThat(f.getTraceId()).hasSize(8);
        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.UPSTREAM_ERROR.name());
        assertThat(f.getAttempts()).isEqualTo(2);
    }

    @Test
    void errorWrappedInHttp200StillGetsRealCause() {
        // 有些网关把错误包在 200 里，不能一律当「响应异常」
        AiDiagnosisException e = AiDiagnoser.badResponse(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT,
                "cogview-3-flash", "{\"error\":{\"message\":\"quota exhausted\"}}", "响应里没有图片地址", 1200);

        assertThat(e.getFailure().getCategory()).isEqualTo(AiErrorCategory.QUOTA_EXHAUSTED.name());
        assertThat(e.getFailure().getSummary()).contains("返回 200").contains("额度用尽");
        assertThat(e.getFailure().getDetail()).contains("quota exhausted");
    }

    @Test
    void httpLikeBusinessCodeIsAccepted() {
        // 实测：错误 key 打智谱生图端点，返回 {"error":{"code":"401","message":"令牌已过期或验证不正确"}}
        AiFailure f = AiDiagnoser.diagnose(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT, "cogview-3-flash", 401,
                "{\"error\":{\"code\":\"401\",\"message\":\"令牌已过期或验证不正确\"}}", null, 120, 1);

        assertThat(f.getCategory()).isEqualTo(AiErrorCategory.AUTH_FAILED.name());
        assertThat(f.getProviderCode()).isEqualTo("401");
        assertThat(f.getSuggestion()).contains("重新创建");
    }

    @Test
    void detailCarriesSpeedHintToSeparateLimitFromTimeout() {
        AiFailure limited = zhipu(429, "1302", "您的账户已达到速率限制，请您控制请求频率");
        AiFailure timeout = AiDiagnoser.diagnose(AiStage.IMAGE_GENERATION, IMAGE_ENDPOINT, "cogview-3-flash",
                null, null, new HttpTimeoutException("timed out"), 90000, 1);

        assertThat(limited.getDetail()).contains("判断提示").contains("429");
        assertThat(timeout.getDetail()).contains("判断提示").contains("超时阈值");
    }

    @Test
    void messageIsReadableForModelRelay() {
        AiFailure f = zhipu(429, "1302", "您的账户已达到速率限制");
        AiDiagnosisException e = new AiDiagnosisException(f);

        // 工具失败时会把这段文本交给模型转述，必须自带原因与建议
        assertThat(e.getMessage()).contains("限流").contains("建议");
        assertThat(f.toPlainText()).contains("图片生成").contains("判定依据");
    }

    @Test
    void detailCarriesRealElapsedAndAttempts() {
        // detail 要在基础字段赋值之后拼，否则耗时永远是 0——「秒回 429」这个判据就没了
        AiFailure fast = AiDiagnoser.diagnose(AiStage.IMAGE_VISION, IMAGE_ENDPOINT, "glm-4.6v-flash",
                429, "{\"error\":{\"code\":\"1302\",\"message\":\"请求过于频繁\"}}", null, 496, 1);
        AiFailure slow = AiDiagnoser.diagnose(AiStage.IMAGE_GENERATION,
                "https://open.bigmodel.cn/api/paas/v4/images/generations", "cogview-3-flash",
                null, null, new java.net.http.HttpTimeoutException("timed out"), 90000, 2);

        assertThat(fast.getDetail()).contains("496 毫秒").contains("尝试 1 次").doesNotContain("0.00 秒");
        assertThat(slow.getDetail()).contains("90.00 秒").contains("尝试 2 次");
    }
}
