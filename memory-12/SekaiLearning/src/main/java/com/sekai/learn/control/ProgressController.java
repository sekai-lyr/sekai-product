package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.model.Result;
import com.sekai.learn.service.ProgressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    @Autowired
    private ProgressService progressService;

    @PostMapping("/lesson/{lessonId}/start")
    public Result<?> startLesson(@PathVariable Long lessonId) {
        try {
            progressService.startLesson(AuthContext.currentUserId(), lessonId);
            return Result.ok("开始学习");
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/lesson/{lessonId}/complete")
    public Result<?> completeLesson(@PathVariable Long lessonId) {
        try {
            progressService.completeLesson(AuthContext.currentUserId(), lessonId);
            return Result.ok("完成学习");
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    @PostMapping("/lesson/{lessonId}/quiz")
    public Result<?> submitQuiz(@PathVariable Long lessonId, @RequestBody(required = false) Map<String, Object> body) {
        try {
            Map<String, Object> answersRaw = body == null ? null : (Map<String, Object>) body.get("answers");
            Map<Long, String> answers = new HashMap<>();
            if (answersRaw != null) {
                for (Map.Entry<String, Object> entry : answersRaw.entrySet()) {
                    answers.put(Long.valueOf(entry.getKey()), entry.getValue().toString());
                }
            }
            return Result.ok(progressService.submitQuiz(AuthContext.currentUserId(), lessonId, answers));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }
}
