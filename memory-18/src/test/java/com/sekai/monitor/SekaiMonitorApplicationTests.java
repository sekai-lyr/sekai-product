package com.sekai.monitor;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.monitor.service.TelemetryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SekaiMonitorApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private TelemetryService telemetryService;

    @Test
    void healthAndDashboardSummaryWork() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.data.status").value("UP"));

        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true))
                .andExpect(jsonPath("$.data.issues.total").isNumber());
    }

    @Test
    void issueLifecycleAndWebhookDeduplicationWork() throws Exception {
        String webhookPayload = """
                {
                  "serviceName": "orders-api",
                  "severity": "HIGH",
                  "category": "EXCEPTION",
                  "fingerprint": "test-fp-001",
                  "title": "数据库连接池超时",
                  "description": "first error"
                }
                """;

        MvcResult first = mockMvc.perform(post("/api/ingest/event")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.occurrenceCount").value(1))
                .andReturn();

        JsonNode firstJson = objectMapper.readTree(first.getResponse().getContentAsString());
        long issueId = firstJson.path("data").path("id").asLong();

        // Second webhook with same fingerprint should deduplicate & increment count
        mockMvc.perform(post("/api/ingest/event")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(issueId))
                .andExpect(jsonPath("$.data.occurrenceCount").value(2));

        // Add comment & resolve
        mockMvc.perform(post("/api/issues/" + issueId + "/comments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"actor\":\"tester\",\"detail\":\"已扩容连接池\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eventType").value("COMMENT"));

        mockMvc.perform(patch("/api/issues/" + issueId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"resolutionNote\":\"固定最大连接数为32\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("RESOLVED"));

        MvcResult detail = mockMvc.perform(get("/api/issues/" + issueId))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode detailJson = objectMapper.readTree(detail.getResponse().getContentAsString());
        assertThat(detailJson.path("data").path("events").size()).isGreaterThanOrEqualTo(4);
    }

    @Test
    void targetAndRuleCrudWork() throws Exception {
        String targetBody = """
                {
                  "name": "测试内部 JVM",
                  "serviceCode": "test-jvm-node",
                  "probeType": "INTERNAL_JVM",
                  "endpoint": "jvm://test",
                  "intervalSeconds": 10
                }
                """;
        MvcResult created = mockMvc.perform(post("/api/targets")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(targetBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.serviceCode").value("test-jvm-node"))
                .andReturn();

        long targetId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/targets/" + targetId + "/probe"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.log.success").value(true));
    }

    @Test
    void ingestResolveAndTelemetryWatchdogWork() throws Exception {
        // 1. Trigger a sentry event and resolve by fingerprint
        String eventJson = """
                {
                  "serviceName": "sentry-usb",
                  "severity": "CRITICAL",
                  "category": "AVAILABILITY",
                  "fingerprint": "sentry:usb:big_yaw_lost",
                  "title": "/big_yaw/joint_states 断流 > 1.0s",
                  "description": "big_yaw hz=0.0"
                }
                """;
        mockMvc.perform(post("/api/ingest/event")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("OPEN"));

        String resolveJson = """
                {
                  "fingerprint": "sentry:usb:big_yaw_lost",
                  "resolutionNote": "大转盘反馈恢复至 50.0Hz"
                }
                """;
        mockMvc.perform(post("/api/ingest/resolve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(resolveJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resolvedCount").value(1));

        // Idempotent second resolve should return 0 without error
        mockMvc.perform(post("/api/ingest/resolve")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(resolveJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resolvedCount").value(0));

        // 2. Post 1Hz telemetry
        String teleJson = """
                {
                  "robotId": "sentry-test-01",
                  "timestampMs": 1795700000000,
                  "lidar": { "pingOk": true, "cloudHz": 10.0, "scanHz": 10.0, "scanValidRays": 680, "nearestObstacleM": 0.787, "nearestObstacleDeg": -159.0 },
                  "nav": { "state": "NAVIGATING", "odomHz": 10.0, "poseX": 0.12, "poseY": -0.05, "poseYawDeg": 3.4, "distanceRemainingM": 1.24, "localCostmapLethal": 20012, "localCostmapInflated": 3639, "cmdVx": 0.16, "cmdVy": 0.0, "cmdWz": 0.20 },
                  "usb": { "portPresent": true, "bigYawHz": 50.0, "bigYawRad": 0.002, "autoaimPoseHz": 100.0 },
                  "autoaim": { "poseYawDeg": 1.2, "posePitchDeg": -0.5, "targetHz": 98.5, "targetMaxGapMs": 14.2, "targetLocked": true, "targetId": 3, "targetDistanceM": 2.4 },
                  "system": { "cpuPercent": 34.5, "memPercent": 41.2 }
                }
                """;
        mockMvc.perform(post("/api/ingest/telemetry")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(teleJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.robotId").value("sentry-test-01"))
                .andExpect(jsonPath("$.data.online").value(true));

        // 3. Simulate 6 seconds passing -> watchdog should raise CRITICAL offline issue
        int offlineCount = telemetryService.checkHeartbeats(System.currentTimeMillis() + 6500L);
        assertThat(offlineCount).isGreaterThanOrEqualTo(1);

        // 4. Another telemetry heartbeat arrives -> auto-resolves the offline alert!
        mockMvc.perform(post("/api/ingest/telemetry")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(teleJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recoveredFromOffline").value(true));

        // 5. Categorized log ingestion & query
        String batchLogs = """
                [
                  {"logType":"lidar","level":"INFO","source":"sentry-lidar","message":"cloud 10.0Hz ok"},
                  {"logType":"usb","level":"ERROR","source":"sentry-usb","message":"ttyACM0 disconnected"}
                ]
                """;
        mockMvc.perform(post("/api/logs/batch")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(batchLogs))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accepted").value(2));

        mockMvc.perform(get("/api/logs?logType=usb&level=ERROR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].logType").value("usb"))
                .andExpect(jsonPath("$.data[0].level").value("ERROR"));
    }
}
