package com.example.demo.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * 页面路由回归测试。
 *
 * <p>起因：商城页里写的都是无后缀路径（/shop、/shop-publish），而 Spring Boot 的静态资源
 * 只认 /shop.html。少了转发映射时这两个链接会直接 404，之前就是这么变成死链的。</p>
 */
class PageControllerTest {

    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new PageController()).build();

    private static MockHttpSession loggedIn() {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute("user", "tester");
        return session;
    }

    @Test
    @DisplayName("未登录访问 /shop 与 /shop-publish 都跳登录页")
    void shopPagesRequireLogin() throws Exception {
        mvc.perform(get("/shop")).andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/login"));
        mvc.perform(get("/shop-publish")).andExpect(status().is3xxRedirection()).andExpect(redirectedUrl("/login"));
    }

    @Test
    @DisplayName("登录后 /shop 转发到 shop.html，不再 404")
    void shopForwardsToStaticPage() throws Exception {
        mvc.perform(get("/shop").session(loggedIn())).andExpect(status().isOk()).andExpect(forwardedUrl("/shop.html"));
    }

    @Test
    @DisplayName("登录后 /shop-publish 转发到 shop-publish.html")
    void shopPublishForwardsToStaticPage() throws Exception {
        mvc.perform(get("/shop-publish").session(loggedIn()))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/shop-publish.html"));
    }
}
