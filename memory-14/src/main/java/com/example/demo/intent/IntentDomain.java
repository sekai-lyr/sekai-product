package com.example.demo.intent;

/** 意图识别的一级域。一个域对应一个 AI（人格 + 工具白名单 + 记忆命名空间）。 */
public enum IntentDomain {

    ANIME("anime", "动漫"),
    PLANT("plant", "绿意"),
    TRAVEL("travel", "远行"),
    COMMON("common", "通用"),
    UNKNOWN("unknown", "未知");

    private final String id;
    private final String label;

    IntentDomain(String id, String label) {
        this.id = id;
        this.label = label;
    }

    public String id() {
        return id;
    }

    public String label() {
        return label;
    }

    /** 只有三个业务域和通用域参与投票，UNKNOWN 仅作为兜底标记。 */
    public boolean isVotable() {
        return this != UNKNOWN;
    }

    public static IntentDomain fromId(String id) {
        if (id == null) return UNKNOWN;
        String normalized = id.trim().toLowerCase();
        for (IntentDomain domain : values()) {
            if (domain.id.equals(normalized)) return domain;
        }
        return UNKNOWN;
    }
}
