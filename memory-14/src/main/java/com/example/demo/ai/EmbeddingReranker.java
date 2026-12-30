package com.example.demo.ai;

import com.example.demo.chat.EmbeddingService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 用本地 bge-small-zh 对词法候选做语义重排。
 *
 * <p>只对已召回的少量候选计算向量，不是全库向量检索：动漫语料四万条，全量 embedding 既不经济也不必，
 * 词法已经能把候选压到十条以内。模型缺失或推理失败时 {@link #available()} 为 false，检索自动退回词法排序。
 * 开关：knowledge.semantic.enabled（默认关闭，避免演示环境凭空增加耗时）。
 */
@Component
public class EmbeddingReranker implements KnowledgeReranker {

    private static final Logger logger = LoggerFactory.getLogger(EmbeddingReranker.class);
    private static final int CACHE_LIMIT = 4000;
    private static final int DOC_CHARS = 320;
    /** 词法分与语义分的配比：语义占六成，避免把「标题精确命中」的强证据压下去。 */
    private static final double SEMANTIC_WEIGHT = 0.6;

    private final EmbeddingService embeddingService;
    private final boolean enabled;
    private final Map<String, float[]> cache = new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, float[]> eldest) {
            return size() > CACHE_LIMIT;
        }
    };
    private volatile boolean modelMissing = false;

    public EmbeddingReranker(EmbeddingService embeddingService,
                             @Value("${knowledge.semantic.enabled:false}") boolean enabled) {
        this.embeddingService = embeddingService;
        this.enabled = enabled;
    }

    @Override
    public boolean available() {
        return enabled && !modelMissing;
    }

    @Override
    public List<AssistantKnowledgeService.Hit> rerank(String query,
                                                      List<AssistantKnowledgeService.Hit> candidates) {
        if (!available() || candidates.size() < 2) return candidates;
        float[] queryVector = embeddingService.embed(query);
        if (queryVector.length == 0) {
            modelMissing = true;
            logger.info("语义重排已启用但本地向量模型不可用，退回词法排序");
            return candidates;
        }
        int best = candidates.get(0).score();
        List<Scored> scored = new ArrayList<>(candidates.size());
        for (AssistantKnowledgeService.Hit hit : candidates) {
            float[] vector = vector(hit.document());
            if (vector.length == 0) return candidates;
            double lexical = best > 0 ? (double) hit.score() / best : 0;
            double blended = lexical * (1 - SEMANTIC_WEIGHT) + cosine(queryVector, vector) * SEMANTIC_WEIGHT;
            List<String> matched = new ArrayList<>(hit.matched());
            matched.add(String.format("semantic:%.2f", cosine(queryVector, vector)));
            scored.add(new Scored(new AssistantKnowledgeService.Hit(hit.document(),
                    (int) Math.round(blended * 100), List.copyOf(matched)), blended));
        }
        scored.sort(Comparator.comparingDouble(Scored::blended).reversed());
        return scored.stream().map(Scored::hit).toList();
    }

    private record Scored(AssistantKnowledgeService.Hit hit, double blended) {}

    private float[] vector(AssistantKnowledgeService.Document document) {
        synchronized (cache) {
            float[] cached = cache.get(document.id());
            if (cached != null) return cached;
        }
        String text = document.title() + "。"
                + (document.content().length() > DOC_CHARS
                ? document.content().substring(0, DOC_CHARS) : document.content());
        float[] vector = embeddingService.embed(text);
        if (vector.length > 0) {
            synchronized (cache) {
                cache.put(document.id(), vector);
            }
        }
        return vector;
    }

    private double cosine(float[] a, float[] b) {
        if (a.length != b.length || a.length == 0) return 0;
        double dot = 0;
        for (int i = 0; i < a.length; i++) dot += a[i] * b[i];
        return dot;  // 两侧都已 L2 归一化
    }
}
