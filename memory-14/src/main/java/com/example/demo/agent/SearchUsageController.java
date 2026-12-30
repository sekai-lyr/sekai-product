package com.example.demo.agent;

import com.example.demo.agent.tools.WebSearchTool;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 检索用量与费用查询端点。
 *
 * <p>三个助手共用一套联网检索，博查与百度千帆都按次计费，所以「花了多少、花在哪个通道、
 * 缓存省了多少」必须是可查的，而不是只能等账单。访问：GET /api/search/usage
 *
 * <p>返回的是**按目录价的估算**：单价 × 尝试次数，含失败尝试，以服务商账单为准。
 * 这里不返回任何 key 或请求内容，只给计数与金额。
 */
@RestController
@RequestMapping("/api/search")
public class SearchUsageController {

    private final WebSearchTool webSearchTool;

    public SearchUsageController(WebSearchTool webSearchTool) {
        this.webSearchTool = webSearchTool;
    }

    @GetMapping("/usage")
    public ResponseEntity<Map<String, Object>> usage() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("time", Instant.now().toString());
        body.put("usage", webSearchTool.usageSnapshot());
        return ResponseEntity.ok(body);
    }
}
