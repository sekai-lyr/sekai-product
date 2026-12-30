package com.example.demo.diagnosis;

/**
 * 一次 AI 会话中可能失败的环节。
 * 用于把「哪一步挂了」和「为什么挂了」分开表达：同一个 429，
 * 出现在识图环节和生图环节的处置建议并不相同。
 */
public enum AiStage {

    IMAGE_VISION("图片识别", "视觉模型看懂了图片，但识别结果没拿到"),
    IMAGE_GENERATION("图片生成", "绘图模型没有吐出图片"),
    IMAGE_EDIT("图片编辑", "图生图/改图没有完成"),
    CHAT("对话生成", "对话模型没有返回内容"),
    TTS("语音合成", "文字转语音没有成功"),
    TOOL("工具调用", "助手调用的外部工具执行失败"),
    UNKNOWN("AI 调用", "AI 调用失败");

    private final String label;
    private final String failPrefix;

    AiStage(String label, String failPrefix) {
        this.label = label;
        this.failPrefix = failPrefix;
    }

    public String label() {
        return label;
    }

    public String failPrefix() {
        return failPrefix;
    }

    public static AiStage of(String name) {
        if (name == null) return UNKNOWN;
        for (AiStage stage : values()) {
            if (stage.name().equalsIgnoreCase(name)) return stage;
        }
        return UNKNOWN;
    }
}
