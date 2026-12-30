package com.example.demo.intent;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 意图识别层的对外入口。
 *
 * <p>单独开接口而不是直接塞进聊天链路，是为了两件事：能在不改聊天行为的前提下做标注集回归，
 * 能在页面上展开「三个模型各判了什么」。跑通之后再决定要不要接管聊天。
 */
@RestController
@RequestMapping("/api/ai/intent")
public class IntentController {

    private final IntentRecognitionService recognitionService;
    private final IntentJudgeFactory judgeFactory;
    private final IntentProperties properties;

    public IntentController(IntentRecognitionService recognitionService,
                            IntentJudgeFactory judgeFactory,
                            IntentProperties properties) {
        this.recognitionService = recognitionService;
        this.judgeFactory = judgeFactory;
        this.properties = properties;
    }

    @PostMapping("/recognize")
    public Map<String, Object> recognize(@RequestBody Map<String, Object> request,
                                         @RequestParam(defaultValue = "false") boolean verbose) {
        String message = request.get("message") == null ? null : String.valueOf(request.get("message"));
        String conversationId = request.get("conversationId") == null ? null : String.valueOf(request.get("conversationId"));

        long start = System.currentTimeMillis();
        IntentJudgement judgement = recognitionService.recognizeForConversation(message, conversationId);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("intent", judgement.summary());
        response.put("elapsedMs", System.currentTimeMillis() - start);
        if (verbose) {
            response.put("slots", judgement.slots());
            response.put("clarifyQuestion", judgement.clarifyQuestion());
            response.put("verdicts", rawVerdicts(judgement));
        }
        return response;
    }

    @GetMapping("/judges")
    public Map<String, Object> judges() {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (IntentJudge judge : judgeFactory.judges()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("name", judge.name());
            row.put("weight", judge.weight());
            rows.add(row);
        }
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("enabled", properties.isEnabled());
        response.put("narrowTools", properties.isNarrowTools());
        response.put("judgeTimeoutMs", properties.getJudgeTimeoutMs());
        response.put("minConfidence", properties.getMinConfidence());
        response.put("count", rows.size());
        response.put("judges", rows);
        response.put("note", rows.size() >= 2 ? "交叉验证生效" : "不足 2 个模型，退化为单模型判定");
        return response;
    }

    private List<Map<String, Object>> rawVerdicts(IntentJudgement judgement) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (IntentVerdict verdict : judgement.traces()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("judge", verdict.judge());
            row.put("domain", verdict.domain().id());
            row.put("primaryIntent", verdict.primaryIntent());
            row.put("intents", verdict.intents());
            row.put("secondaryDomains", verdict.secondaryDomains().stream().map(IntentDomain::id).toList());
            row.put("slots", verdict.slots());
            row.put("confidence", verdict.confidence());
            row.put("reason", verdict.reason());
            row.put("latencyMs", verdict.latencyMs());
            row.put("error", verdict.error());
            rows.add(row);
        }
        return rows;
    }
}
