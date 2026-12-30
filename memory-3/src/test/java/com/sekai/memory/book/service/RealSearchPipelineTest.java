package com.sekai.memory.book.service;

import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;

/** 真实 API 诊断用例；默认跳过，需要联网时手动移除 @Disabled。 */
@Disabled("Live network diagnostics; enable manually when validating external providers")
class RealSearchPipelineTest {
    @Test
    void diag() throws Exception {
        String[] titles = {
                "辉夜大小姐想让我告白 -Ultra Romantic-",
                "进击的巨人",
                "排球少年 第二季"
        };
        var svc = new MetadataEnrichmentService(RestClient.builder().baseUrl("https://api.bgm.tv").build());
        for (String t : titles) {
            var r = svc.searchAnime(t);
            System.out.printf("%-42s candidates=%d recommended=%s%n", t, r.candidates().size(), r.recommendedSubjectId());
            r.candidates().stream().limit(3).forEach(c ->
                    System.out.println("    " + c.subjectId() + " " + c.anime().getTitle() + " | " + c.matchReason()));
        }
    }
}
