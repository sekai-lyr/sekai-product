package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.config.AuthInterceptor;
import com.sekai.learn.model.Result;
import com.sekai.learn.model.User;
import com.sekai.learn.service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    public Result<?> register(@RequestBody Map<String, String> body, HttpSession session) {
        try {
            String username = body.get("username");
            String password = body.get("password");
            String nickname = body.get("nickname");
            User user = userService.register(username, password, nickname);
            session.setAttribute(AuthInterceptor.SESSION_USER_ID, user.getId());
            return Result.ok(Map.of(
                "userId", user.getId(),
                "username", user.getUsername(),
                "nickname", user.getNickname()
            ));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/login")
    public Result<?> login(@RequestBody Map<String, String> body, HttpSession session) {
        String username = body.get("username");
        String password = body.get("password");
        return userService.login(username, password)
            .map(user -> {
                session.setAttribute(AuthInterceptor.SESSION_USER_ID, user.getId());
                return Result.ok(Map.of(
                    "userId", user.getId(),
                    "username", user.getUsername(),
                    "nickname", user.getNickname(),
                    "coins", user.getCoins(),
                    "level", user.getLevel(),
                    "expPoints", user.getExpPoints()
                ));
            })
            .orElse(Result.fail("用户名或密码错误"));
    }

    @PostMapping("/logout")
    public Result<?> logout(HttpSession session) {
        session.invalidate();
        return Result.ok("已退出登录");
    }

    @GetMapping("/me")
    public Result<?> me() {
        Long userId = AuthContext.currentUserId();
        return userService.getUserById(userId)
            .map(user -> Result.ok(user))
            .orElse(Result.fail("用户不存在"));
    }

    @GetMapping("/me/stats")
    public Result<?> myStats() {
        try {
            return Result.ok(userService.getUserStats(AuthContext.currentUserId()));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }
}
