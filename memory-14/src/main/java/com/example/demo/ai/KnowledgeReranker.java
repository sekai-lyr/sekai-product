package com.example.demo.ai;

import java.util.List;

/**
 * 词法召回之后的语义重排扩展点。
 * 实现不可用时必须原样返回候选，绝不吞掉结果；默认不注册实现，检索仍走纯词法路径。
 */
public interface KnowledgeReranker {

    /** 重排候选；实现不可用或失败时返回入参本身。 */
    List<AssistantKnowledgeService.Hit> rerank(String query, List<AssistantKnowledgeService.Hit> candidates);

    /** 当前是否真的能做语义计算（模型可加载、开关已打开）。 */
    boolean available();
}
