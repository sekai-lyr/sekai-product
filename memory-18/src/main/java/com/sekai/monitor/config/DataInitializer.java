package com.sekai.monitor.config;

import com.sekai.monitor.entity.AlertRule;
import com.sekai.monitor.entity.MonitorTarget;
import com.sekai.monitor.model.enums.*;
import com.sekai.monitor.repository.AlertRuleRepository;
import com.sekai.monitor.repository.MonitorIssueRepository;
import com.sekai.monitor.repository.MonitorTargetRepository;
import com.sekai.monitor.service.IssueService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final MonitorTargetRepository targetRepository;
    private final AlertRuleRepository alertRuleRepository;
    private final MonitorIssueRepository issueRepository;
    private final IssueService issueService;

    @Value("${monitor.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${server.port:8098}")
    private int serverPort;

    @Override
    public void run(String... args) {
        if (!seedEnabled) return;

        if (targetRepository.count() == 0) {
            log.info("Seeding default monitor targets into local MySQL...");
            targetRepository.saveAll(List.of(
                    MonitorTarget.builder()
                            .name("监测控制台 API 自检")
                            .serviceCode("sekai-monitor-api")
                            .probeType(ProbeType.HTTP)
                            .endpoint("http://127.0.0.1:" + serverPort + "/api/health")
                            .httpMethod("GET")
                            .expectedStatus(200)
                            .timeoutMs(2500)
                            .intervalSeconds(10)
                            .latencyThresholdMs(500)
                            .failThreshold(2)
                            .enabled(true)
                            .build(),
                    MonitorTarget.builder()
                            .name("本地 MySQL 数据库")
                            .serviceCode("local-mysql")
                            .probeType(ProbeType.MYSQL)
                            .endpoint("127.0.0.1:3306/sekai_friend")
                            .timeoutMs(2500)
                            .intervalSeconds(10)
                            .latencyThresholdMs(300)
                            .failThreshold(2)
                            .enabled(true)
                            .build(),
                    MonitorTarget.builder()
                            .name("本地 Redis 缓存引擎")
                            .serviceCode("local-redis")
                            .probeType(ProbeType.REDIS)
                            .endpoint("127.0.0.1:6379")
                            .timeoutMs(2000)
                            .intervalSeconds(10)
                            .latencyThresholdMs(150)
                            .failThreshold(2)
                            .enabled(true)
                            .build(),
                    MonitorTarget.builder()
                            .name("本机 JVM 运行时资源")
                            .serviceCode("local-jvm-runtime")
                            .probeType(ProbeType.INTERNAL_JVM)
                            .endpoint("jvm://heap-and-threads")
                            .timeoutMs(2000)
                            .intervalSeconds(10)
                            .latencyThresholdMs(500)
                            .failThreshold(2)
                            .enabled(true)
                            .build(),
                    MonitorTarget.builder()
                            .name("MySQL 端口 TCP 连通")
                            .serviceCode("local-mysql-tcp")
                            .probeType(ProbeType.TCP)
                            .endpoint("127.0.0.1:3306")
                            .timeoutMs(2000)
                            .intervalSeconds(15)
                            .latencyThresholdMs(200)
                            .failThreshold(2)
                            .enabled(true)
                            .build()
            ));
        }

        if (alertRuleRepository.count() == 0) {
            log.info("Seeding default alert rules into local MySQL...");
            alertRuleRepository.saveAll(List.of(
                    AlertRule.builder()
                            .name("接口响应高延迟告警")
                            .metricType("LATENCY_MS")
                            .comparator("GTE")
                            .thresholdValue(1000.0)
                            .severity(IssueSeverity.HIGH)
                            .cooldownSeconds(60)
                            .description("任一探测目标单次响应耗时 >= 1000ms 时触发高优告警")
                            .enabled(true)
                            .build(),
                    AlertRule.builder()
                            .name("连续探测失败熔断告警")
                            .metricType("CONSECUTIVE_FAIL")
                            .comparator("GTE")
                            .thresholdValue(2.0)
                            .severity(IssueSeverity.CRITICAL)
                            .cooldownSeconds(60)
                            .description("目标连续失败达到 2 次时触发 P0 严重告警")
                            .enabled(true)
                            .build(),
                    AlertRule.builder()
                            .name("JVM 堆内存高水位告警")
                            .metricType("JVM_HEAP_PCT")
                            .comparator("GTE")
                            .thresholdValue(85.0)
                            .severity(IssueSeverity.HIGH)
                            .cooldownSeconds(120)
                            .description("JVM 堆内存使用率达到 85% 时触发资源告警")
                            .enabled(true)
                            .build()
            ));
        }

        if (issueRepository.count() == 0) {
            log.info("Seeding starter sample issues into local MySQL...");
            issueService.createOrDeduplicateIssue(
                    "订单支付回调接口 P99 延迟抖动",
                    "近 5 分钟内 /api/pay/callback 出现间歇性 1.4s 响应毛刺，建议排查 MySQL 慢查询与 Redis 连接池配置。",
                    IssueSource.WEBHOOK,
                    IssueCategory.LATENCY,
                    IssueSeverity.HIGH,
                    null,
                    "payment-gateway",
                    "seed:payment-latency",
                    "sekai",
                    "system-seed"
            );
            issueService.createOrDeduplicateIssue(
                    "实时监测平台初始化完成（欢迎工单）",
                    "所有数据已持久化到本地 MySQL (sekai_friend / sekai_mon_*)，热点大盘与工单详情已接入本地 Redis 缓存。你可以直接点击右侧状态按钮体验实时 SSE 推送，或在「规则与 Webhook」页一键模拟故障。",
                    IssueSource.MANUAL,
                    IssueCategory.BUSINESS,
                    IssueSeverity.LOW,
                    null,
                    "sekai-monitor-api",
                    "seed:welcome-issue",
                    "sekai",
                    "system-seed"
            );
        }
    }
}
