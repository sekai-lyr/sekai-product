package com.sekai.memory.book.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/**
 * 验证 AniList 能补上 B站没引进的作品。
 *
 * <p>线上《进击的巨人》《无职转生》在 B站番剧库中不存在，
 * 本地索引命不中，必须有第三源顶上来。
 */
class AniListFallbackTest {

    private AniListAnimeSource buildSource() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://graphql.anilist.co");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://graphql.anilist.co"))
                .andRespond(withSuccess("""
                        {"data":{"Page":{"media":[
                          {"id":16498,"title":{"romaji":"Shingeki no Kyojin",
                                              "native":"進撃の巨人",
                                              "english":"Attack on Titan"},
                           "synonyms":["进击的巨人","AoT"],
                           "startDate":{"year":2013,"month":4,"day":6},
                           "episodes":25,
                           "format":"TV",
                           "coverImage":{"large":"https://s4.anilist.co/file/x.jpg"},
                           "genres":["Action","Drama"]}
                        ]}}}
                        """, MediaType.APPLICATION_JSON));
        return new AniListAnimeSource(builder.build());
    }

    @Test
    void convertsAniListSubjectWithChineseSynonym() {
        var source = buildSource();
        var data = source.search("进击的巨人").path("data");
        assertEquals(1, data.size());
        var subject = data.get(0);
        assertTrue(AniListAnimeSource.isAniListId(subject.path("id").asLong()));
        // synonyms 里的中文名应作为 name_cn
        assertEquals("进击的巨人", subject.path("name_cn").asText());
        assertEquals("進撃の巨人", subject.path("name").asText());
        assertEquals("2013-04-06", subject.path("date").asText());
        assertEquals(25, subject.path("eps").asInt());
        assertEquals("TV", subject.path("platform").asText());
        assertTrue(subject.path("images").path("large").asText().startsWith("https://"));
    }

    @Test
    void resolvesTitleMissingFromBilibiliCatalog() throws Exception {
        var catalogRest = RestClient.builder().baseUrl("https://api.bilibili.com");
        MockRestServiceServer catalogServer = MockRestServiceServer.bindTo(catalogRest).build();
        // B站索引里没有进击的巨人，只有别的东西
        for (int i = 0; i < 3; i++) {
        catalogServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bilibili.com")))
                .andRespond(withSuccess("""
                        {"code":0,"data":{"has_next":0,"list":[
                          {"season_id":1,"title":"鬼灭之刃","cover":"https://x/a.png","index_show":"全26话"}
                        ]}}
                        """, MediaType.APPLICATION_JSON));
        }
        var catalog = new BilibiliCatalog(catalogRest.build(),
                java.nio.file.Files.createTempDirectory("sekai-bili-catalog-").resolve("index.json"));
        catalog.refresh();

        RestClient.Builder bangumiBuilder = RestClient.builder().baseUrl("https://api.bgm.tv");
        MockRestServiceServer bangumiServer = MockRestServiceServer.bindTo(bangumiBuilder).build();
        for (int i = 0; i < 10; i++) {
            bangumiServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bgm.tv")))
                    .andRespond(withException(new java.net.SocketTimeoutException("connect timed out")));
        }

        RestClient.Builder aniBuilder = RestClient.builder().baseUrl("https://graphql.anilist.co");
        MockRestServiceServer aniServer = MockRestServiceServer.bindTo(aniBuilder).build();
        for (int i = 0; i < 10; i++) {
            aniServer.expect(requestTo("https://graphql.anilist.co"))
                    .andRespond(withSuccess("""
                            {"data":{"Page":{"media":[
                              {"id":16498,"title":{"romaji":"Shingeki no Kyojin",
                                                  "native":"進撃の巨人",
                                                  "english":"Attack on Titan"},
                               "synonyms":["进击的巨人"],
                               "startDate":{"year":2013,"month":4,"day":6},
                               "episodes":25,"format":"TV",
                               "coverImage":{"large":"https://s4.anilist.co/x.jpg"},
                               "genres":["Action"]}
                            ]}}}
                            """, MediaType.APPLICATION_JSON));
        }

        var service = new MetadataEnrichmentService(bangumiBuilder.build(), null, null,
                catalog, new AniListAnimeSource(aniBuilder.build()));
        var result = service.searchAnime("进击的巨人");

        assertFalse(result.candidates().isEmpty(), "AniList 应提供候选");
        assertNotNull(result.recommendedSubjectId(), "名字正确时应自动推荐");
        var top = result.candidates().getFirst();
        assertEquals("进击的巨人", top.anime().getTitle());
        assertEquals(25, top.anime().getTotalEpisodes());
        assertTrue(AniListAnimeSource.isAniListId(top.subjectId()));
    }
}
