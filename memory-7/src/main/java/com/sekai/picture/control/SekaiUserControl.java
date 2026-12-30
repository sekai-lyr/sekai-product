package com.sekai.picture.control;

import com.sekai.picture.model.Result;
import com.sekai.picture.model.User;
import com.sekai.picture.service.LoginAttemptService;
import com.sekai.picture.service.UserService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.util.Locale;

@Controller
public class SekaiUserControl {

    @Resource
    private UserService userService;

    @Resource
    private LoginAttemptService loginAttemptService;

    @PostMapping("/user/register")
    public String register(@ModelAttribute User user,
                           @RequestParam("confirmPassword") String confirmPassword,
                           RedirectAttributes redirectAttributes) {
        if (user.getPassword() == null || !user.getPassword().equals(confirmPassword)) {
            redirectAttributes.addFlashAttribute("error", "两次输入的密码不一致");
            return "redirect:/register";
        }
        Result<User> result = userService.register(user);
        if (!result.isSuccess()) {
            redirectAttributes.addFlashAttribute("error", result.getMessage());
            return "redirect:/register";
        }
        redirectAttributes.addFlashAttribute("message", "注册成功，请登录");
        return "redirect:/login";
    }

    @PostMapping("/user/login")
    public String login(@RequestParam("userName") String userName,
                        @RequestParam("password") String password,
                        HttpServletRequest request,
                        HttpSession session,
                        RedirectAttributes redirectAttributes) {
        String key = loginKey(request, userName);
        if (loginAttemptService.isBlocked(key)) {
            long minutes = Math.max(1, loginAttemptService.lockDuration().toMinutes());
            redirectAttributes.addFlashAttribute("error", "登录尝试次数过多，请 " + minutes + " 分钟后再试");
            return "redirect:/login";
        }
        Result<User> result = userService.login(userName, password);
        if (!result.isSuccess()) {
            loginAttemptService.recordFailure(key);
            redirectAttributes.addFlashAttribute("error", result.getMessage());
            return "redirect:/login";
        }
        loginAttemptService.reset(key);
        session.setAttribute("loginUser", result.getData());
        request.changeSessionId();
        return "redirect:/home";
    }

    private String loginKey(HttpServletRequest request, String userName) {
        String name = userName == null ? "" : userName.trim().toLowerCase(Locale.ROOT);
        return request.getRemoteAddr() + "|" + name;
    }
}
