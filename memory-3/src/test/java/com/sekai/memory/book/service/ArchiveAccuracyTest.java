package com.sekai.memory.book.service;

import com.sekai.memory.book.model.*;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class ArchiveAccuracyTest {
    final DashboardService dashboard = new DashboardService();

    @Test void releaseAndCollectionAreIndependent() {
        Anime anime = new Anime();
        anime.setWatchDate(LocalDate.of(2021, 1, 1));
        anime.setCreateTime(LocalDate.of(2025, 12, 31).atTime(23,59));
        assertNull(dashboard.resolveAnimeTimelineTime(anime));
        anime.setReleaseDate(LocalDate.of(2010, 1, 1));
        assertEquals(2010, dashboard.resolveAnimeTimelineTime(anime).getYear());
        AnalyticsService analytics = new AnalyticsService(dashboard);
        var all = List.of(anime, new Anime());
        var report = analytics.buildYearlyReport(2025, all, List.of(), List.of());
        assertEquals(1, report.getAnimeCount());
        assertEquals(1, report.getMonthlyCounts().get(11).getCount());
        assertEquals(0, analytics.buildYearlyReport(2010,all,List.of(),List.of()).getAnimeCount());
        assertNull(report.getAverageScore());
    }

    @Test void seasonAndRelatedEntries() {
        Anime a = new Anime(), b = new Anime();
        a.setId(1L); a.setTitle("Ｓｅｋａｉ 第二季");
        b.setId(2L); b.setTitle("Sekai Season 20");
        Quote q = new Quote(); q.setAnimeId(1L); q.setContent("星空");
        CharacterFavorite c = new CharacterFavorite(); c.setAnimeId(1L); c.setCharacterName("小猫");
        var search = new SearchService(dashboard);
        var results = search.search("sekai S2",List.of(b,a),List.of(c),List.of(q));
        assertEquals(3, results.size());
        assertEquals(a.getTitle(), results.getFirst().getTitle());
        assertEquals(2, search.search("星空",List.of(b,a),List.of(c),List.of(q)).size());
        assertEquals(2, search.search("小猫",List.of(b,a),List.of(c),List.of(q)).size());
    }
    @Test void orphanAndTemplate() throws Exception {
        var anime = new Anime(); anime.setId(1L); anime.setTitle("作品甲");
        var c = new CharacterFavorite(); c.setAnimeId(9L); c.setCharacterName("测试");
        var hits = new SearchService(dashboard).search("测试", List.of(anime), List.of(c), List.of());
        assertEquals("/characters", hits.getFirst().getHref());
        var engine = new org.thymeleaf.spring6.SpringTemplateEngine();
        var context = new org.thymeleaf.context.Context();
        context.setVariable("animeOptions", List.of(anime));
        context.setVariable("character", c);
        String template = java.nio.file.Files.readString(java.nio.file.Path.of("src/main/resources/templates/characters.html"));
        String fragment = template.substring(template.indexOf("<th:block th:with=\"linked="));
        fragment = fragment.substring(0, fragment.indexOf("</th:block>")+11).replace("th:href", "data-url");
        assertTrue(engine.process(fragment,context).contains("待重新关联"));
        c.setAnimeId(1L);
        assertTrue(engine.process(fragment,context).contains("作品甲"));
    }
    @Test void metadataDoesNotInventHistory() {
        var anime = new Anime(); anime.setTitle("测试"); anime.setTotalEpisodes(12);
        var builder = org.springframework.web.client.RestClient.builder().baseUrl("https://example.test");
        var mock = org.springframework.test.web.client.MockRestServiceServer.bindTo(builder).build();
        mock.expect(org.springframework.test.web.client.match.MockRestRequestMatchers.anything())
                .andRespond(org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess("{}",org.springframework.http.MediaType.APPLICATION_JSON));
        new MetadataEnrichmentService(builder.build()).enrichAnime(anime, 123L);
        assertNull(anime.getWatchDate()); assertNull(anime.getLastWatchDate());
        assertNull(anime.getCurrentEpisode()); assertEquals("未标记", anime.getStatus());
    }
}
