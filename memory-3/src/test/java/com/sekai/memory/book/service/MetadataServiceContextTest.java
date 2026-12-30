package com.sekai.memory.book.service;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

import static org.junit.jupiter.api.Assertions.*;

/**
 * 验证 Spring 容器能装配 MetadataEnrichmentService。
 *
 * <p>线上曾因为构造器签名变化导致 No default constructor found 启动失败，
 * 这里用最小上下文做一次回归检查，防止再次踩坑。
 */
class MetadataServiceContextTest {

    @Test
    void springCanInstantiateServiceWithBilibiliSources() {
        var context = new AnnotationConfigApplicationContext();
        context.register(BiliBiliAnimeSource.class, BilibiliCatalog.class,
                AniListAnimeSource.class, MetadataEnrichmentService.class);
        context.refresh();
        try {
            var service = context.getBean(MetadataEnrichmentService.class);
            assertNotNull(service, "容器应能创建 MetadataEnrichmentService");
        } finally {
            context.close();
        }
    }
}
