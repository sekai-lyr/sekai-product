package com.example.demo.core;

import com.example.demo.vision.CharacterRecognitionResult;
import com.example.demo.vision.CharacterRecognitionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 角色识别接口：给一张图，回答「这是谁、出自哪部作品、凭什么认出来的」。
 *
 * <p>与 {@code /api/file/process} 的区别：那条链路产出的是「图片描述」，
 * 用来喂给生图模型；这条链路产出的是「角色身份」，用来回答用户真正关心的问题。
 * 两者共用同一个视觉模型，但提示词和校验策略完全不同，所以分成两个入口。
 */
@RestController
@RequestMapping("/api/character")
public class CharacterController {

    private static final Logger logger = LoggerFactory.getLogger(CharacterController.class);

    private final CharacterRecognitionService recognitionService;

    public CharacterController(CharacterRecognitionService recognitionService) {
        this.recognitionService = recognitionService;
    }

    @PostMapping("/identify")
    public ResponseEntity<Map<String, Object>> identify(@RequestParam("file") MultipartFile file) {
        Map<String, Object> response = new LinkedHashMap<>();
        try {
            if (file == null || file.isEmpty()) {
                response.put("error", "文件不能为空");
                return ResponseEntity.badRequest().body(response);
            }
            String name = file.getOriginalFilename();
            if (name == null || name.isBlank()) {
                response.put("error", "文件名不能为空");
                return ResponseEntity.badRequest().body(response);
            }
            String lower = name.toLowerCase();
            if (!(lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png")
                    || lower.endsWith(".webp") || lower.endsWith(".bmp"))) {
                response.put("error", "仅支持 jpg / png / webp / bmp 图片");
                return ResponseEntity.badRequest().body(response);
            }

            CharacterRecognitionResult result = recognitionService.identify(file.getBytes());
            response.put("filename", name);
            response.put("verdict", result.getVerdict());
            response.put("characterCount", result.getCharacters().size());
            response.put("characters", result.getCharacters());
            response.put("modelVotes", result.getModelVotes());
            response.put("readjudicated", result.isReadjudicated());
            response.put("agreement", result.getAgreement());
            response.put("validation", result.getValidation());
            response.put("elapsedMs", result.getElapsedMs());
            response.put("summary", summarize(result));
            response.put("source", "llm+vision+tools(anilist)，未使用数据库与记忆层");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("角色识别失败", e);
            response.put("error", "角色识别失败：" + e.getMessage());
            return ResponseEntity.internalServerError().body(response);
        }
    }

    /** 拼一句人能直接读的结论，省得调用方自己去拼字段。 */
    private String summarize(CharacterRecognitionResult r) {
        if (r.getCharacters().isEmpty()) {
            return "未识别出可确认的角色";
        }
        StringBuilder sb = new StringBuilder();
        int i = 0;
        for (CharacterRecognitionResult.Character c : r.getCharacters()) {
            if (i++ > 0) sb.append("；");
            sb.append(c.getName());
            if (c.getSeries() != null && !c.getSeries().isBlank()) {
                sb.append("（").append(c.getSeries()).append("）");
            }
            if (c.isVerified()) {
                sb.append("[已校验]");
            } else {
                sb.append("[未校验]");
            }
        }
        return sb.toString();
    }
}
