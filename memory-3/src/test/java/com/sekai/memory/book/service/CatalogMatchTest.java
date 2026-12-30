package com.sekai.memory.book.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/**
 * 验证「只有 Bangumi 挂掉、只剩本地 B站索引」时，名字正确的番剧仍能匹配上。
 *
 * <p>这是线上真实场景：api.bgm.tv 从阿里云机房根不可达。
 */
class CatalogMatchTest {

    private static final String PAGE_JSON = """
            {"code":0,"data":{"has_next":0,"list":[
              {"season_id":400602,"title":"葬送的芙莉莲","cover":"https://i0.hdslb.com/a.png",
               "index_show":"全28话","score":"9.5"},
              {"season_id":28519,"title":"进击的巨人","cover":"https://i0.hdslb.com/b.png",
               "index_show":"全25话","score":"9.2"},
              {"season_id":328609,"title":"孤独摇滚！","cover":"https://i0.hdslb.com/c.png",
               "index_show":"全12话","score":"9.6"},
              {"season_id":386809,"title":"【我推的孩子】","cover":"https://i0.hdslb.com/d.png",
               "index_show":"全11话","score":"8.9"}
            ]}}
            """;

    private BilibiliCatalog buildCatalog() {
        RestClient.Builder biliBuilder = RestClient.builder().baseUrl("https://api.bilibili.com");
        MockRestServiceServer biliServer = MockRestServiceServer.bindTo(biliBuilder).build();
        // 索引拉取：第一页有数据，之后 has_next=0 停止
        for (int i = 0; i < 3; i++) {
            biliServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bilibili.com")))
                    .andRespond(withSuccess(PAGE_JSON, MediaType.APPLICATION_JSON));
        }
        var catalog = new BilibiliCatalog(biliBuilder.build(), Path.of("target/test-bili-index.json"));
        catalog.refresh();
        return catalog;
    }

    @Test
    void catalogAcceptsFullIndexShape() {
        var catalog = buildCatalog();
        assertTrue(catalog.isReady());
        assertEquals(4, catalog.size());
        var entry = catalog.entries().stream()
                .filter(e -> e.title().equals("葬送的芙莉莲")).findFirst().orElseThrow();
        assertEquals(400602, entry.seasonId());
        assertEquals(28, entry.episodes());
        assertTrue(entry.cover().startsWith("https://"));
    }

    @Test
    void matchesCorrectNameWhenBangumiIsDown() {
        var catalog = buildCatalog();

        RestClient.Builder bangumiBuilder = RestClient.builder().baseUrl("https://api.bgm.tv");
        MockRestServiceServer bangumiServer = MockRestServiceServer.bindTo(bangumiBuilder).build();
        for (int i = 0; i < 8; i++) {
            bangumiServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bgm.tv")))
                    .andRespond(withException(new java.net.SocketTimeoutException("connect timed out")));
        }

        var service = new MetadataEnrichmentService(bangumiBuilder.build(), null, null, catalog);

        record Case(String query, String expectTitle) {}
        var cases = new Case[]{
                new Case("葬送的芙莉莲", "葬送的芙莉莲"),
                new Case("进击的巨人", "进击的巨人"),
                new Case("孤独摇滚", "孤独摇滚！"),
                new Case("我推的孩子", "【我推的孩子】"),
        };
        for (Case c : cases) {
            var result = service.searchAnime(c.query());
            assertFalse(result.candidates().isEmpty(), c.query() + " 应有候选");
            assertNotNull(result.recommendedSubjectId(), c.query() + " 应自动推荐");
            var top = result.candidates().getFirst();
            assertEquals(c.expectTitle(), top.anime().getTitle(), c.query());
            assertNotNull(top.anime().getCoverUrl(), c.query() + " 应有封面");
            assertTrue(BiliBiliAnimeSource.isBiliId(top.subjectId()), c.query() + " 应来自 B站索引");
        }
    }

    @Test
    void unrelatedNameGetsNoAutomaticPick() {
        var catalog = buildCatalog();
        RestClient.Builder bangumiBuilder = RestClient.builder().baseUrl("https://api.bgm.tv");
        MockRestServiceServer bangumiServer = MockRestServiceServer.bindTo(bangumiBuilder).build();
        for (int i = 0; i < 8; i++) {
            bangumiServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bgm.tv")))
                    .andRespond(withException(new java.net.SocketTimeoutException("connect timed out")));
        }
        var service = new MetadataEnrichmentService(bangumiBuilder.build(), null, null, catalog);

        // 索引里没有任何相关条目、Bangumi 又不可达：
        // 应把网络异常传给上层，让前端提示「资料源连接失败」，而不是谎报「查无此片」。
        var exception = assertThrows(RuntimeException.class,
                () -> service.searchAnime("完全不相干的作品名"));
        assertTrue(exception.getMessage() == null
                || exception.getMessage().contains("timed out")
                || exception.getMessage().contains("I/O error"),
                "应保留网络错误信息，实际: " + exception.getMessage());
    }

    @Test
    void unrelatedNameReturnsEmptyWhenSourcesReachable() {
        var catalog = buildCatalog();
        RestClient.Builder bangumiBuilder = RestClient.builder().baseUrl("https://api.bgm.tv");
        MockRestServiceServer bangumiServer = MockRestServiceServer.bindTo(bangumiBuilder).build();
        bangumiServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bgm.tv")))
                .andRespond(withSuccess("{\"data\":[]}", MediaType.APPLICATION_JSON));

        var service = new MetadataEnrichmentService(bangumiBuilder.build(), null, null, catalog);
        var result = service.searchAnime("完全不相干的作品名");
        assertTrue(result.candidates().isEmpty(), "不相关名称不应凭空返回候选");
        assertNull(result.recommendedSubjectId());
    }
}
