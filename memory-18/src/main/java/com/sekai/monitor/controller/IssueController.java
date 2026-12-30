package com.sekai.monitor.controller;

import com.sekai.monitor.entity.IssueEvent;
import com.sekai.monitor.entity.MonitorIssue;
import com.sekai.monitor.model.ApiResponse;
import com.sekai.monitor.model.MonitorDtos;
import com.sekai.monitor.model.enums.IssueCategory;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueStatus;
import com.sekai.monitor.service.IssueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class IssueController {

    private final IssueService issueService;

    @GetMapping("/issues")
    public ApiResponse<List<MonitorIssue>> listIssues(
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) IssueSeverity severity,
            @RequestParam(required = false) IssueCategory category,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "false") boolean activeOnly
    ) {
        IssueService.CachedData<List<MonitorIssue>> res =
                issueService.listIssues(status, severity, category, keyword, activeOnly);
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @GetMapping("/issues/{id}")
    public ApiResponse<Map<String, Object>> getIssueDetail(@PathVariable Long id) {
        IssueService.CachedData<Map<String, Object>> res = issueService.getIssueDetail(id);
        return ApiResponse.success(res.data(), res.fromCache());
    }

    @PostMapping("/issues")
    public ApiResponse<MonitorIssue> createIssue(@Valid @RequestBody MonitorDtos.CreateIssueRequest req) {
        return ApiResponse.success(issueService.createManualIssue(req));
    }

    @PatchMapping("/issues/{id}")
    public ApiResponse<MonitorIssue> updateIssue(
            @PathVariable Long id,
            @RequestBody MonitorDtos.UpdateIssueRequest req
    ) {
        return ApiResponse.success(issueService.updateIssue(id, req));
    }

    @PostMapping("/issues/{id}/comments")
    public ApiResponse<IssueEvent> addComment(
            @PathVariable Long id,
            @Valid @RequestBody MonitorDtos.AddCommentRequest req
    ) {
        return ApiResponse.success(issueService.addComment(id, req));
    }

    @DeleteMapping("/issues/{id}")
    public ApiResponse<Map<String, Object>> deleteIssue(@PathVariable Long id) {
        issueService.deleteIssue(id);
        return ApiResponse.success(Map.of("deletedId", id));
    }

    @PostMapping("/ingest/event")
    public ApiResponse<MonitorIssue> ingestWebhook(@Valid @RequestBody MonitorDtos.WebhookIngestRequest req) {
        return ApiResponse.success(issueService.ingestWebhookEvent(req));
    }

    @PostMapping("/ingest/resolve")
    public ApiResponse<Map<String, Object>> resolveByFingerprint(
            @Valid @RequestBody MonitorDtos.ResolveByFingerprintRequest req
    ) {
        return ApiResponse.success(issueService.resolveByFingerprint(
                req.getFingerprint(), req.getResolutionNote(), req.getActor()));
    }
}
