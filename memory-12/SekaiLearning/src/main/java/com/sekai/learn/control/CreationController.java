package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.model.Creation;
import com.sekai.learn.model.Result;
import com.sekai.learn.service.CreationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/creation")
public class CreationController {

    @Autowired
    private CreationService creationService;

    @PostMapping
    public Result<?> createCreation(@RequestBody Map<String, Object> body) {
        try {
            String title = (String) body.get("title");
            String content = (String) body.get("content");
            String coverUrl = (String) body.get("coverUrl");
            String creationType = (String) body.get("creationType");
            String tagsJson = (String) body.get("tagsJson");
            return Result.ok(creationService.createCreation(
                AuthContext.currentUserId(), title, content, coverUrl, creationType, tagsJson));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/recent")
    public Result<?> getRecentCreations(@RequestParam(defaultValue = "20") int limit) {
        return Result.ok(creationService.getRecentCreations(limit));
    }

    @GetMapping("/me")
    public Result<?> getMyCreations() {
        return Result.ok(creationService.getUserCreations(AuthContext.currentUserId()));
    }

    @GetMapping("/{id}")
    public Result<?> getCreation(@PathVariable Long id) {
        Creation creation = creationService.getCreationById(id);
        return creation != null ? Result.ok(creation) : Result.fail("作品不存在");
    }

    @DeleteMapping("/{id}")
    public Result<?> deleteCreation(@PathVariable Long id) {
        try {
            creationService.deleteCreation(id, AuthContext.currentUserId());
            return Result.ok("删除成功");
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @PostMapping("/{id}/like")
    public Result<?> toggleLike(@PathVariable Long id) {
        try {
            return Result.ok(creationService.toggleLike(AuthContext.currentUserId(), id));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/{id}/comments")
    public Result<?> getComments(@PathVariable Long id) {
        return Result.ok(creationService.getComments(id));
    }

    @PostMapping("/{id}/comment")
    public Result<?> addComment(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        try {
            String content = (String) body.get("content");
            Long parentId = body.get("parentId") != null ? Long.valueOf(body.get("parentId").toString()) : null;
            return Result.ok(creationService.addComment(AuthContext.currentUserId(), id, content, parentId));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }
}
