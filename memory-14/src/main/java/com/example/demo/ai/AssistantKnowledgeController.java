package com.example.demo.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai/knowledge")
@RequiredArgsConstructor
public class AssistantKnowledgeController {
    private final AssistantKnowledgeService knowledge;

    @GetMapping
    public Map<String, Integer> counts() { return knowledge.counts(); }

    @GetMapping("/search")
    public Object search(@RequestParam String assistant, @RequestParam String query) {
        return knowledge.search(AssistantProfile.resolve(assistant).id(), query);
    }
}
