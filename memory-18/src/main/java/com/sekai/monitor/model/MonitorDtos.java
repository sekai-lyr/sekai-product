package com.sekai.monitor.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.sekai.monitor.model.enums.IssueCategory;
import com.sekai.monitor.model.enums.IssueSeverity;
import com.sekai.monitor.model.enums.IssueSource;
import com.sekai.monitor.model.enums.IssueStatus;
import com.sekai.monitor.model.enums.ProbeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

public class MonitorDtos {

    @Data
    public static class CreateIssueRequest {
        @NotBlank(message = "问题标题不能为空")
        private String title;
        private String description;
        private IssueSource source = IssueSource.MANUAL;
        private IssueCategory category = IssueCategory.EXCEPTION;
        private IssueSeverity severity = IssueSeverity.HIGH;
        private Long targetId;
        private String serviceName = "default-service";
        private String fingerprint;
        private String assignee;
        private String actor = "operator";
    }

    @Data
    public static class UpdateIssueRequest {
        private String title;
        private String description;
        private IssueSeverity severity;
        private IssueCategory category;
        private IssueStatus status;
        private String assignee;
        private String resolutionNote;
        private String actor = "operator";
    }

    @Data
    public static class AddCommentRequest {
        private String actor = "operator";
        @NotBlank(message = "排查备注不能为空")
        private String detail;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class WebhookIngestRequest {
        @NotBlank(message = "告警标题不能为空")
        private String title;
        private String description;
        private String serviceName = "external-webhook";
        private IssueCategory category = IssueCategory.EXCEPTION;
        private IssueSeverity severity = IssueSeverity.HIGH;
        private String fingerprint;
        private String assignee;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ResolveByFingerprintRequest {
        @NotBlank(message = "fingerprint 不能为空")
        private String fingerprint;
        private String resolutionNote;
        private String actor = "webhook-resolve";
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class TelemetryIngestRequest {
        @NotBlank(message = "robotId 不能为空")
        private String robotId = "sentry-01";
        private Long timestampMs;
        private LidarMetrics lidar;
        private NavMetrics nav;
        private UsbMetrics usb;
        private AutoaimMetrics autoaim;
        private SystemMetrics system;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class LidarMetrics {
        private Boolean pingOk;
        private Double cloudHz;
        private Double scanHz;
        private Integer scanValidRays;
        private Double nearestObstacleM;
        private Double nearestObstacleDeg;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class NavMetrics {
        private String state;
        private Double odomHz;
        private Double poseX;
        private Double poseY;
        private Double poseYawDeg;
        private Double distanceRemainingM;
        private Integer localCostmapLethal;
        private Integer localCostmapInflated;
        private Double cmdVx;
        private Double cmdVy;
        private Double cmdWz;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class UsbMetrics {
        private Boolean portPresent;
        private Double bigYawHz;
        private Double bigYawRad;
        private Double autoaimPoseHz;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class AutoaimMetrics {
        private Double poseYawDeg;
        private Double posePitchDeg;
        private Double targetHz;
        private Double targetMaxGapMs;
        private Boolean targetLocked;
        private Integer targetId;
        private Double targetDistanceM;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class SystemMetrics {
        private Double cpuPercent;
        private Double memPercent;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class LogIngestRequest {
        private String logType = "system";
        private String level = "INFO";
        private String source = "external";
        @NotBlank(message = "日志内容 message 不能为空")
        private String message;
        private String detail;
    }

    @Data
    public static class TargetRequest {
        @NotBlank(message = "目标名称不能为空")
        private String name;
        @NotBlank(message = "服务标识不能为空")
        private String serviceCode;
        @NotNull(message = "探测类型不能为空")
        private ProbeType probeType = ProbeType.HTTP;
        @NotBlank(message = "探测地址不能为空")
        private String endpoint;
        private String httpMethod = "GET";
        private Integer expectedStatus = 200;
        private Integer timeoutMs = 3000;
        private Integer intervalSeconds = 10;
        private Integer latencyThresholdMs = 800;
        private Integer failThreshold = 2;
        private Boolean enabled = true;
    }

    @Data
    public static class AlertRuleRequest {
        @NotBlank(message = "规则名称不能为空")
        private String name;
        @NotBlank(message = "指标类型不能为空")
        private String metricType;
        private String comparator = "GTE";
        @NotNull(message = "阈值不能为空")
        private Double thresholdValue;
        private IssueSeverity severity = IssueSeverity.HIGH;
        private Integer cooldownSeconds = 60;
        private String description;
        private Boolean enabled = true;
    }
}
