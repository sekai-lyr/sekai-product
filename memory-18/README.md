<div align="center">

# 📡 Sekai Watch · 实时问题监测与告警平台 (`memory-18`)

**前后端一体化 Spring Boot 实时问题监测、自动巡检与哨兵遥测平台**，集成 MySQL 持久化、Redis 缓存可观测与 SSE 实时事件流推送。

![Java](https://img.shields.io/badge/Java-17%20%7C%2021-orange?style=for-the-badge)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x-brightgreen?style=for-the-badge)
![MySQL](https://img.shields.io/badge/MySQL-8-4479a1?style=for-the-badge)
![Redis](https://img.shields.io/badge/Redis-Cache%20%26%20Lock-dc382d?style=for-the-badge)
![SSE](https://img.shields.io/badge/SSE-Realtime-6366f1?style=for-the-badge)

<br />

<img src="../demo/sekai-watch.webp" width="760" alt="Sekai Watch 实时监测与日志台实机演示" />

<sub>▲ 实时分类日志台（雷达 / 导航 / 串口 / 自瞄 / 系统）· MySQL & Redis 实时延迟 · SSE 毫秒推送</sub>

</div>

---

## ✨ 核心能力

- **实时监测大盘（`http://localhost:8098/`）**：活跃问题 KPI、P0/P1 严重告警计数、监测目标在线矩阵、Canvas 双轨实时趋势图（探测延迟 & JVM 堆内存）以及实时事件流 Ticker。
- **五类目标自动巡检与故障自愈**：后台定时巡检 `HTTP`、`TCP`、`MYSQL`、`REDIS`、`INTERNAL_JVM`；连续失败自动建单并按指纹去重累加，目标恢复后自动将工单流转为 `RESOLVED` 并追加时间线。
- **问题工单全生命周期**：支持 `OPEN → INVESTIGATING → RESOLVED → CLOSED` 状态流转、指派负责人、处理结论、排查备注时间线、多维筛选与全文检索。
- **Webhook 与 1 Hz 哨兵遥测接入**：支持外部业务、机器人或硬件终端实时上报事件、自动消警与心跳监测（超时 5 秒自动触发 `CRITICAL` 离线工单，恢复心跳后自动消警）。
- **MySQL 持久化 + Redis 缓存可观测**：
  - 数据库自动维护 `sekai_mon_target`、`sekai_mon_issue`、`sekai_mon_issue_event`、`sekai_mon_probe_log`、`sekai_mon_alert_rule` 五张表（见 [database/schema.sql](database/schema.sql)）。
  - Redis 承担大盘汇总、活跃工单、目标列表、最近 60 条实时事件流、告警冷却防风暴锁及缓存命中率统计（可在「MySQL & Redis」面板实时查看命中率并一键清空）。

---

## 🚀 快速启动

### 方式一：一键脚本启动（自动拉起本地 MySQL `3306` 与 Redis `6379`）

```powershell
cd memory-18
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```

### 方式二：Maven 手动启动

```powershell
cd memory-18
mvn spring-boot:run
```

启动完成后访问：<http://localhost:8098>

---

## ⚙️ 常用环境变量

| 变量名 | 默认值 | 说明 |
| --- | --- | --- |
| `SERVER_PORT` | `8098` | 服务监听端口 |
| `MYSQL_JDBC_URL` | `jdbc:mysql://127.0.0.1:3306/sekai_monitor?...` | MySQL 连接地址 |
| `MYSQL_USERNAME` | `sekai` | MySQL 用户名 |
| `MYSQL_PASSWORD` | `*(通过环境变量配置)*` | MySQL 密码 |
| `REDIS_HOST` | `127.0.0.1` | Redis 地址 |
| `REDIS_PORT` | `6379` | Redis 端口 |
| `REDIS_PASSWORD` | `*(空)*` | Redis 密码 |

---

## 🔌 Webhook & 哨兵遥测接口

| 接口 | 方法与路径 | 说明 |
| --- | --- | --- |
| **告警上报** | `POST /api/ingest/event` | 按 `fingerprint` 自动去重并累加复发次数 |
| **自动消警** | `POST /api/ingest/resolve` | 故障恢复后自动关闭/解决对应工单 |
| **遥测心跳** | `POST /api/ingest/telemetry` | 1 Hz 实时遥测，断联超 5 秒自动建 `CRITICAL` 工单 |
| **遥测查询** | `GET /api/telemetry/latest` · `GET /api/telemetry/{robotId}/history?limit=60` | 获取最新遥测状态与历史曲线 |

```bash
curl -X POST http://localhost:8098/api/ingest/resolve \
  -H "Content-Type: application/json" \
  -d '{"fingerprint":"sentry:usb:big_yaw_lost","resolutionNote":"大转盘反馈恢复至 50.0Hz"}'
```
