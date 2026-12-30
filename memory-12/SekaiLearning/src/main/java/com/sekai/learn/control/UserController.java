package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.model.Result;
import com.sekai.learn.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/user")
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping("/checkin")
    public Result<?> checkin() {
        try {
            return Result.ok(userService.checkin(AuthContext.currentUserId()));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @PutMapping("/me")
    public Result<?> updateUser(@RequestBody Map<String, Object> updates) {
        try {
            return Result.ok(userService.updateUser(AuthContext.currentUserId(), updates));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/coins")
    public Result<?> getCoinLogs() {
        return Result.ok(userService.getCoinLogs(AuthContext.currentUserId()));
    }
}
