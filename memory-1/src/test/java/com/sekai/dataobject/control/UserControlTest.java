package com.sekai.dataobject.control;

import com.sekai.dataobject.model.Result;
import com.sekai.dataobject.model.User;
import com.sekai.dataobject.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.flash;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class UserControlTest {

    @Mock
    private UserService userService;

    @InjectMocks
    private UserControl userControl;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(userControl).build();
    }

    @Test
    void registerRejectsMismatchedPassword() throws Exception {
        mockMvc.perform(post("/user/register")
                        .param("userName", "alice")
                        .param("password", "secret1")
                        .param("confirmPassword", "secret2"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/register"))
                .andExpect(flash().attribute("error", "两次输入的密码不一致"));

        verify(userService, never()).register(any());
    }

    @Test
    void registerRedirectsToLoginOnSuccess() throws Exception {
        Result<User> result = new Result<>();
        result.setSuccess(true);
        result.setCode("200");
        result.setMessage("注册成功");
        when(userService.register(any())).thenReturn(result);

        mockMvc.perform(post("/user/register")
                        .param("userName", "alice")
                        .param("nickName", "Alice")
                        .param("password", "secret1")
                        .param("confirmPassword", "secret1"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"))
                .andExpect(flash().attribute("message", "注册成功，请登录"));

        verify(userService).register(any());
    }
}
