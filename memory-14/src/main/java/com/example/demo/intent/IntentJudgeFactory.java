package com.example.demo.intent;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;

/**
 * 按配置装配判定模型。
 *
 * <p>不依赖 {@code spring-ai-starter-model-openai} 的自动配置：那套只认一份
 * {@code spring.ai.openai.*}，凑不出三个异构模型。这里每个模型自己建一个 {@link OpenAiChatModel}，
 * 互不干扰，也不影响主对话链路正在用的那个。
 *
 * <p>任何一个模型装配失败都只影响它自己：日志警告 + 跳过，服务照常启动。只有一个模型可用时
 * 交叉验证退化为单模型判定，结果里 validation=single，前端能看到这个降级。
 */
@Component
public class IntentJudgeFactory {

    private static final Logger log = LoggerFactory.getLogger(IntentJudgeFactory.class);

    private final IntentProperties properties;
    private final List<IntentJudge> judges = new ArrayList<>();

    public IntentJudgeFactory(IntentProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    void init() {
        for (IntentProperties.Judge spec : properties.getJudges()) {
            if (!spec.usable()) {
                log.info("[intent] 跳过判定模型 {}（配置不全或已禁用）", spec.getName());
                continue;
            }
            try {
                judges.add(build(spec));
                log.info("[intent] 判定模型已装配：{} model={} weight={}", spec.getName(), spec.getModel(), spec.getWeight());
            } catch (Exception e) {
                log.warn("[intent] 判定模型 {} 装配失败，已跳过：{}", spec.getName(), e.toString());
            }
        }
        if (judges.isEmpty()) {
            log.warn("[intent] 没有任何可用的判定模型，意图识别层将返回 UNKNOWN。请检查 intent.judges[*].api-key");
        } else if (judges.size() == 1) {
            log.warn("[intent] 只有 1 个判定模型（{}），交叉验证退化为单模型", judges.get(0).name());
        } else {
            log.info("[intent] 交叉验证就绪，共 {} 个模型：{}", judges.size(), IntentJudge.names(judges));
        }
    }

    private IntentJudge build(IntentProperties.Judge spec) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(spec.getConnectTimeoutMs());
        requestFactory.setReadTimeout(spec.getReadTimeoutMs());

        OpenAiApi api = OpenAiApi.builder()
                .baseUrl(spec.getBaseUrl())
                .apiKey(spec.getApiKey())
                .completionsPath(spec.getCompletionsPath())
                .restClientBuilder(RestClient.builder().requestFactory(requestFactory))
                .build();

        OpenAiChatOptions options = OpenAiChatOptions.builder()
                .model(spec.getModel())
                .temperature(0.0)
                .maxTokens(800)
                .build();

        // 默认重试策略是十次指数退避：一次读超时会被重试成 16 秒，直接顶穿判定超时。
        // 交叉验证本身就有冗余，单个模型失败交给其余模型投票即可，所以这里只跑一次。
        RetryTemplate retry = RetryTemplate.builder()
                .maxAttempts(1)
                .noBackoff()
                .build();

        OpenAiChatModel model = OpenAiChatModel.builder()
                .openAiApi(api)
                .defaultOptions(options)
                .retryTemplate(retry)
                .build();

        return new IntentJudge(spec.getName(), spec.getWeight(), ChatClient.create(model));
    }

    public List<IntentJudge> judges() {
        return List.copyOf(judges);
    }
}
