package com.sekai.memory.book.control;

import com.sekai.memory.book.model.User;
import com.sekai.memory.book.util.PasswordHashUtil;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.containsString;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:overview-page;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa", "spring.datasource.password=",
        "spring.flyway.enabled=false",
        "spring.sql.init.mode=always", "spring.sql.init.schema-locations=classpath:schema-desktop.sql"
})
class WebsiteOverviewPageTest {
    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    @Test
    void rendersRealTemplateForOwnerAndDeniesOtherVisitors() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        mvc.perform(get("/admin/overview")).andExpect(status().is3xxRedirection());
        User user = new User();
        user.setId(4L);
        var session = new MockHttpSession();
        session.setAttribute("loginUser", user);
        mvc.perform(get("/admin/overview").session(session)).andExpect(status().isForbidden());
        user.setId(3L);
        mvc.perform(get("/admin/overview").session(session))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "private, no-store"))
                .andExpect(content().string(containsString("今日登录人数")))
                .andExpect(content().string(containsString("近 7 天登录趋势")))
                .andExpect(content().string(containsString("还没有登录记录")));
        jdbc.update("INSERT INTO sekai_memory_book_user(id, username, password, nickname) VALUES (3, 'sekai', ?, '站长')",
                PasswordHashUtil.hash("overview-test-password"));
        var loginSession = new MockHttpSession();
        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/user/login").session(loginSession).with(csrf())
                    .param("userName", "sekai").param("password", "overview-test-password"))
                    .andExpect(redirectedUrl("/home"));
        }
        mvc.perform(get("/admin/overview").session(loginSession))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<td>sekai</td>")))
                .andExpect(content().string(containsString("<td>2</td>")));
        mvc.perform(get("/home").session(loginSession)).andExpect(status().isOk())
                .andExpect(content().string(containsString("数据概览")));
    }
}
