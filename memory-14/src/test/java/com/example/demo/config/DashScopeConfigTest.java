package com.example.demo.config;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

/** 确保视觉与生图可以只改配置就换供应商，且密钥回退顺序正确。 */
class DashScopeConfigTest {

    private DashScopeConfig withFields(String visionKey, String imageKey) {
        DashScopeConfig config = new DashScopeConfig();
        ReflectionTestUtils.setField(config, "dashscopeApiKey", "dashscope-key");
        ReflectionTestUtils.setField(config, "visionBaseUrl", "https://open.bigmodel.cn/api/paas/v4");
        ReflectionTestUtils.setField(config, "visionModel", "glm-4v-flash");
        ReflectionTestUtils.setField(config, "visionApiKeyOverride", visionKey);
        ReflectionTestUtils.setField(config, "imageBaseUrl", "https://open.bigmodel.cn/api/paas/v4/images/generations");
        ReflectionTestUtils.setField(config, "imageModel", "cogview-3-flash");
        ReflectionTestUtils.setField(config, "imageProtocol", "openai");
        ReflectionTestUtils.setField(config, "imageSize", "1024x1024");
        ReflectionTestUtils.setField(config, "imageApiKeyOverride", imageKey);
        config.init();
        return config;
    }

    @Test
    void customProviderSettingsTakeEffect() {
        DashScopeConfig config = withFields("glm-key", "image-key");

        assertThat(config.getVision().getBaseUrl()).isEqualTo("https://open.bigmodel.cn/api/paas/v4");
        assertThat(config.getVision().getModel()).isEqualTo("glm-4v-flash");
        assertThat(config.getVision().getApiKey()).isEqualTo("glm-key");
        assertThat(config.getImage().getBaseUrl()).contains("images/generations");
        assertThat(config.getImage().getModel()).isEqualTo("cogview-3-flash");
        assertThat(config.getImage().isOpenAiProtocol()).isTrue();
        assertThat(config.getImageApiKey()).isEqualTo("image-key");
    }

    @Test
    void fallsBackToDashScopeKeyWhenNoOverride() {
        DashScopeConfig config = withFields("", "");

        assertThat(config.getVision().getApiKey()).isEqualTo("dashscope-key");
        assertThat(config.getImageApiKey()).isEqualTo("dashscope-key");
    }

    @Test
    void dashScopeProtocolIsExplicit() {
        DashScopeConfig config = withFields("", "");
        ReflectionTestUtils.setField(config, "imageProtocol", "dashscope");
        config.init();

        assertThat(config.getImage().isOpenAiProtocol()).isFalse();
    }
}
