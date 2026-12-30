package com.sekai.learn.control;

import com.sekai.learn.config.AuthContext;
import com.sekai.learn.model.Paper;
import com.sekai.learn.model.Result;
import com.sekai.learn.service.PaperService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/paper")
public class PaperController {

    @Autowired
    private PaperService paperService;

    @PostMapping("/upload")
    public Result<?> uploadPaper(@RequestBody Map<String, Object> body) {
        try {
            Long userId = AuthContext.currentUserId();
            String title = (String) body.get("title");
            String contentText = (String) body.get("contentText");
            String fileType = (String) body.getOrDefault("fileType", "txt");
            String characterId = (String) body.get("characterId");
            return Result.ok(paperService.uploadPaper(userId, title, contentText, fileType, characterId));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @GetMapping("/me")
    public Result<?> getMyPapers() {
        return Result.ok(paperService.getPapersByUserId(AuthContext.currentUserId()));
    }

    @GetMapping("/{paperId}")
    public Result<?> getPaper(@PathVariable Long paperId) {
        Optional<Paper> paper = paperService.getPaperById(paperId);
        if (paper.isEmpty() || !belongsToCurrentUser(paper.get())) {
            return Result.fail("论文不存在");
        }
        return Result.ok(paper.get());
    }

    @GetMapping("/{paperId}/scenes")
    public Result<?> getScenes(@PathVariable Long paperId) {
        Optional<Paper> paper = paperService.getPaperById(paperId);
        if (paper.isEmpty() || !belongsToCurrentUser(paper.get())) {
            return Result.fail("论文不存在");
        }
        return Result.ok(paperService.getScenesByPaperId(paperId));
    }

    @PostMapping("/{paperId}/generate")
    public Result<?> generateScenes(@PathVariable Long paperId) {
        try {
            Optional<Paper> paper = paperService.getPaperById(paperId);
            if (paper.isEmpty() || !belongsToCurrentUser(paper.get())) {
                return Result.fail("论文不存在");
            }
            return Result.ok(paperService.generateScenes(paperId));
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    @DeleteMapping("/{paperId}")
    public Result<?> deletePaper(@PathVariable Long paperId) {
        try {
            paperService.deletePaper(paperId, AuthContext.currentUserId());
            return Result.ok("删除成功");
        } catch (RuntimeException e) {
            return Result.fail(e.getMessage());
        }
    }

    private boolean belongsToCurrentUser(Paper paper) {
        return paper.getUserId() != null && paper.getUserId().equals(AuthContext.currentUserId());
    }
}
