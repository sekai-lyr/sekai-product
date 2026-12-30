# Sekai Watch · 实时问题监测与告警平台 (`memory-18`)

前后端一体化 Spring Boot 实时问题监测系统，监听端口 **`8098`**，数据全部持久化至本地 **MySQL**（`sekai_monitor`），热点大盘/工单/实时事件流/告警冷却锁接入本地 **Redis** 缓存，并通过 **SSE (Server-Sent Events)** 实时推送至浏览器控制台。

## 核心能力

- **实时大盘 (`http://localhost:8098/`)**：活跃问题 KPI、P0/P1 严重告警计数、监测目标在线矩阵、实时 Canvas 探测延迟 & JVM 堆内存双轨趋势图、实时事件流 Ticker。
- **自动巡检与故障闭环**：后台定时巡检 `HTTP`、`TCP`、`MYSQL`、`REDIS`、`INTERNAL_JVM` 五类目标；连续失败自动建单并去重累加，目标恢复后自动将巡检工单标记为 `RESOLVED` 并写入时间线。
- **问题工单全生命周期**：支持 `OPEN → INVESTIGATING → RESOLVED → CLOSED` 状态流转、指派负责人、处理结论、排查备注时间线、多维筛选与全文检索。
- **Webhook 实时接入**：任意外部后端、前端脚本或机器人均可通过 `POST /api/ingest/event` 实时上报问题，按 `fingerprint` 自动去重并累加复发次数。
- **本地 MySQL 持久化**：存储于 `sekai_friend` 数据库，自动维护 `sekai_mon_target`、`sekai_mon_issue`、`sekai_mon_issue_event`、`sekai_mon_probe_log`、`sekai_mon_alert_rule` 五张表（参考 [database/schema.sql](database/schema.sql)）。
- **本地 Redis 缓存可观测**：
  - `sekai:monitor:dashboard:summary`（大盘汇总，TTL 15s，变更即主动失效）
  - `sekai:monitor:issues:active`（活跃问题列表，TTL 30s）
  - `sekai:monitor:issue:{id}`（工单详情与时间线，TTL 60s）
  - `sekai:monitor:targets:all`（监测目标列表，TTL 20s）
  - `sekai:monitor:stream:recent`（Redis List 保存最近 60 条实时事件）
  - `sekai:monitor:cooldown:*`（告警规则冷却防风暴锁）
  - `sekai:monitor:metrics:cache`（Redis 命中率、Hits/Misses/Writes/Evictions 统计，可在界面「MySQL & Redis」页实时查看并一键清空缓存）。

## 快速启动

直接运行一键启动脚本（会自动检查并拉起本地 MySQL `3306` 与 Redis `6379`，随后启动 `8098` 服务）：

```powershell
powershell -ExecutionPolicy Bypass -File F:\Sekai_Project\Sekai_two\memory-18\start-all.ps1
```

或手动运行：

```powershell
$env:JAVA_HOME = "F:\Sekai_Development_Tools\JDK-2"
cd F:\Sekai_Project\Sekai_two\memory-18
mvn spring-boot:run
```

打开浏览器访问：<http://localhost:8098>

## 常用配置环境变量

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `SERVER_PORT` | `8098` | 服务监听端口 |
| `MYSQL_JDBC_URL` | `jdbc:mysql://127.0.0.1:3306/sekai_monitor?...` | 本地 MySQL 连接地址 |
| `MYSQL_USERNAME` | `sekai` | MySQL 用户名 |
| `MYSQL_PASSWORD` | `20070831miku` | MySQL 密码 |
| `REDIS_HOST` | `127.0.0.1` | Redis 地址 |
| `REDIS_PORT` | `6379` | Redis 端口 |
| `REDIS_PASSWORD` | *(空)* | Redis 密码 |

## Webhook & 哨兵遥测三接口

1. **告警上报**：`POST http://localhost:8098/api/ingest/event`（同 `fingerprint` 自动去重累加）
2. **故障恢复自动消警**：`POST http://localhost:8098/api/ingest/resolve`
3. **1 Hz 实时遥测心跳**：`POST http://localhost:8098/api/ingest/telemetry`（超过 5 秒无心跳自动建 `CRITICAL` 离线工单，恢复心跳后自动消警）
4. **查询最新遥测 / 历史曲线**：`GET /api/telemetry/latest`、`GET /api/telemetry/{robotId}/history?limit=60`

```bash
curl -X POST http://localhost:8098/api/ingest/resolve \
  -H "Content-Type: application/json" \
  -d '{"fingerprint":"sentry:usb:big_yaw_lost","resolutionNote":"大转盘反馈恢复至 50.0Hz"}'
```
