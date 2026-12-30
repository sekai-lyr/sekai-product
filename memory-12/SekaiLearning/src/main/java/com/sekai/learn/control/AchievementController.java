package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.model.Result;
import com.sekai.learn.service.AchievementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/achievement")
public class AchievementController {

    @Autowired
    private AchievementService achievementService;

    @GetMapping("/list")
    public Result<?> getAllAchievements() {
        return Result.ok(achievementService.getAllAchievements());
    }

    @GetMapping("/me")
    public Result<?> getMyAchievements() {
        return Result.ok(achievementService.getUserAchievements(AuthContext.currentUserId()));
    }

    @PostMapping("/check")
    public Result<?> checkAchievements() {
        try {
            achievementService.checkAndUnlock(AuthContext.currentUserId());
            return Result.ok("成就检查完成");
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }
}
