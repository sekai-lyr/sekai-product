package com.sekai.memory.book.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/**
 * 验证 Bangumi 不可达时，B站备用源能兜住中文番剧名。
 *
 * <p>这是线上真实故障场景：api.bgm.tv 从阿里云机房连不通，导致大量名字正确的
 * 番剧匹配不上。这里用 Mock 模拟 Bangumi 超时。
 */
class BilibiliFallbackTest {

    private RestClient bangumiClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        return RestClient.builder()
                .baseUrl("https://api.bgm.tv")
                .requestFactory(factory)
                .build();
    }

    @Test
    void bilibiliSearchProducesBangumiShapedSubjects() {
        RestClient.Builder biliBuilder = RestClient.builder().baseUrl("https://api.bilibili.com");
        MockRestServiceServer biliServer = MockRestServiceServer.bindTo(biliBuilder).build();
        biliServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bilibili.com")))
                .andRespond(withSuccess("""
                        {"code":0,"message":"OK","data":{"result":[
                          {"media_id":26650111,
                           "title":"<em class=\\"keyword\\">葬送的芙莉莲</em> 第一季",
                           "org_title":"<em class=\\"keyword\\">葬送</em>のフリーレン",
                           "cover":"http://i0.hdslb.com/bfs/bangumi/image/x.png",
                           "styles":"奇幻/冒险/治愈",
                           "media_type":1,
                           "season_type_name":"番剧",
                           "pub_date":1695916800,
                           "episodes":[{"id":1},{"id":2},{"id":3}]}
                        ]}}
                        """, MediaType.APPLICATION_JSON));

        var source = new BiliBiliAnimeSource(biliBuilder.build());
        var result = source.search("葬送的芙莉莲");
        var data = result.path("data");
        org.junit.jupiter.api.Assertions.assertEquals(1, data.size());
        var subject = data.get(0);
        org.junit.jupiter.api.Assertions.assertEquals("葬送的芙莉莲 第一季", subject.path("name_cn").asText());
        org.junit.jupiter.api.Assertions.assertEquals("葬送のフリーレン", subject.path("name").asText());
        org.junit.jupiter.api.Assertions.assertTrue(subject.path("id").asLong() >= BiliBiliAnimeSource.ID_OFFSET);
        org.junit.jupiter.api.Assertions.assertEquals("2023-09-28", subject.path("date").asText());
        org.junit.jupiter.api.Assertions.assertEquals(3, subject.path("eps").asInt());
        org.junit.jupiter.api.Assertions.assertTrue(
                subject.path("images").path("large").asText().startsWith("https://"));
        biliServer.verify();
    }

    @Test
    void fallsBackToBilibiliWhenBangumiTimesOut() {
        RestClient.Builder bangumiBuilder = RestClient.builder().baseUrl("https://api.bgm.tv");
        MockRestServiceServer bangumiServer = MockRestServiceServer.bindTo(bangumiBuilder).build();
        // Bangumi 全部超时
        for (int i = 0; i < 6; i++) {
            bangumiServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bgm.tv")))
                    .andRespond(withException(new java.net.SocketTimeoutException("connect timed out")));
        }

        RestClient.Builder biliBuilder = RestClient.builder().baseUrl("https://api.bilibili.com");
        MockRestServiceServer biliServer = MockRestServiceServer.bindTo(biliBuilder).build();
        for (int i = 0; i < 6; i++) {
            biliServer.expect(requestTo(org.hamcrest.Matchers.containsString("api.bilibili.com")))
                    .andRespond(withSuccess("""
                            {"code":0,"message":"OK","data":{"result":[
                              {"media_id":26650111,"title":"葬送的芙莉莲","org_title":"葬送のフリーレン",
                               "cover":"https://i0.hdslb.com/x.png","season_type_name":"番剧",
                               "pub_date":1695916800,"episodes":[{"id":1}]}
                            ]}}
                            """, MediaType.APPLICATION_JSON));
        }

        var service = new MetadataEnrichmentService(bangumiBuilder.build(), null,
                new BiliBiliAnimeSource(biliBuilder.build()));
        var result = service.searchAnime("葬送的芙莉莲");

        org.junit.jupiter.api.Assertions.assertFalse(result.candidates().isEmpty(), "B站兜底应返回候选");
        org.junit.jupiter.api.Assertions.assertNotNull(result.recommendedSubjectId(),
                "名字正确时应自动推荐");
        var top = result.candidates().getFirst();
        org.junit.jupiter.api.Assertions.assertTrue(BiliBiliAnimeSource.isBiliId(top.subjectId()));
        org.junit.jupiter.api.Assertions.assertEquals("葬送的芙莉莲", top.anime().getTitle());
        org.junit.jupiter.api.Assertions.assertNotNull(top.anime().getCoverUrl());
    }
}
