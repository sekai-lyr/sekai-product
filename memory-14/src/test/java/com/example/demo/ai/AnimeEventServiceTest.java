package com.example.demo.ai;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.spy;

class AnimeEventServiceTest {
    private String event(String title, String date, String status) {
        return "<tr><td><strong>" + title + "</strong></td><td>" + date
                + "</td><td><div class=\"venue-text\">国际会展中心</div></td><td>80元</td>"
                + "<td><span class=\"badge " + status + "\">售票中</span></td></tr>";
    }

    @Test
    void returnsLiveEventsAndExcludesExpiredAndCancelledEntries() throws Exception {
        AnimeEventService service = spy(new AnimeEventService());
        doReturn(event("杭州同人展", "2099-12-01 至 2099-12-02", "active")
                + event("过期漫展", "2020-01-01 至 2020-01-02", "ended")
                + event("取消的漫展", "2099-12-01 至 2099-12-02", "cancelled"))
                .when(service).fetch(anyString());

        assertThat(service.searchUpcoming("杭州", 8)).contains("杭州同人展", "2099-12-01", "国际会展中心", "80元")
                .doesNotContain("过期漫展", "取消的漫展", "disabled");
    }

    @Test
    void keepsPrimaryResultsWhenBilibiliIsBlocked() throws Exception {
        AnimeEventService service = spy(new AnimeEventService());
        doReturn(event("杭州同人展", "2099-12-01 至 2099-12-02", "active"))
                .when(service).fetch(contains("yunmanzhan.com"));
        doThrow(new IllegalStateException("HTTP 412")).when(service).fetch(contains("api.bilibili.com"));

        assertThat(service.searchIntelligence("杭州", "", 8)).contains("杭州同人展", "B站实时检索暂时不可用")
                .doesNotContain("temporarily disabled");
    }

    @Test
    void doesNotTreatBilibiliApiErrorsAsAnEmptySuccessfulSearch() throws Exception {
        AnimeEventService service = spy(new AnimeEventService());
        doReturn("").when(service).fetch(contains("yunmanzhan.com"));
        doReturn("{\"code\":-412,\"message\":\"blocked\"}")
                .when(service).fetch(contains("api.bilibili.com"));

        assertThat(service.searchIntelligence("杭州", "", 8)).contains("访问保护或接口错误", "-412")
                .doesNotContain("暂未找到相关 B站内容", "当前公开信息里尚未官宣");
    }

    @Test
    void respectsPureAnimeFilterAndLimit() throws Exception {
        AnimeEventService service = spy(new AnimeEventService());
        doReturn(event("原神游戏展", "2099-12-01 至 2099-12-02", "active")
                + event("同人交流展", "2099-12-01 至 2099-12-02", "active")
                + event("动漫交流展", "2099-12-01 至 2099-12-02", "active"))
                .when(service).fetch(anyString());

        assertThat(service.searchUpcoming("杭州", 1, true)).contains("同人交流展")
                .doesNotContain("原神游戏展", "动漫交流展");
    }
}
