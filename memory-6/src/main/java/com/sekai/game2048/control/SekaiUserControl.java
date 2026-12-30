package com.sekai.game2048.control;

import com.sekai.game2048.config.CsrfInterceptor;
import com.sekai.game2048.model.Result;
import com.sekai.game2048.model.User;
import com.sekai.game2048.security.LoginAttemptService;
import com.sekai.game2048.security.RequestRateLimiter;
import com.sekai.game2048.security.SecureTokens;
import com.sekai.game2048.service.UserService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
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

    @Resource
    private RequestRateLimiter requestRateLimiter;

    @PostMapping("/user/register")
    public String register(@RequestParam("userName") String userName,
                           @RequestParam(value = "nickName", required = false) String nickName,
                           @RequestParam("password") String password,
                           @RequestParam("confirmPassword") String confirmPassword,
                           HttpServletRequest request,
                           RedirectAttributes redirectAttributes) {
        if (!requestRateLimiter.tryAcquire("register:" + clientIp(request), 10, 60 * 60 * 1000L, 0L)) {
            redirectAttributes.addFlashAttribute("error", "注册过于频繁，请稍后再试");
            return "redirect:/register";
        }
        if (password == null || !password.equals(confirmPassword)) {
            redirectAttributes.addFlashAttribute("error", "两次输入的密码不一致");
            return "redirect:/register";
        }

        User user = new User();
        user.setUserName(userName);
        user.setNickName(nickName);
        user.setPassword(password);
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
        String ip = clientIp(request);
        String userKey = "user:" + (userName == null ? "" : userName.trim().toLowerCase(Locale.ROOT)) + "|" + ip;
        String ipKey = "ip:" + ip;
        if (loginAttemptService.isBlocked(userKey, ipKey)) {
            long retrySeconds = loginAttemptService.retryAfterSeconds(userKey, ipKey);
            long minutes = Math.max(1L, (retrySeconds + 59L) / 60L);
            redirectAttributes.addFlashAttribute("error", "登录尝试过多，请 " + minutes + " 分钟后再试");
            return "redirect:/login";
        }

        Result<User> result = userService.login(userName, password);
        if (!result.isSuccess()) {
            loginAttemptService.recordFailure(userKey, ipKey);
            redirectAttributes.addFlashAttribute("error", result.getMessage());
            return "redirect:/login";
        }

        loginAttemptService.reset(userKey, ipKey);
        request.changeSessionId();
        session.setAttribute("loginUser", result.getData());
        session.setAttribute(CsrfInterceptor.SESSION_KEY, SecureTokens.randomToken());
        return "redirect:/home";
    }

    private String clientIp(HttpServletRequest request) {
        String remote = request.getRemoteAddr();
        return remote == null || remote.isBlank() ? "unknown" : remote;
    }

    @PostMapping("/user/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }
}
