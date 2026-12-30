# 多实例部署说明

本文说明 `memory-5` 在单机之外的水平扩容限制、改造点与推荐部署方式。

## 当前单实例假设

| 组件 | 位置 | 单实例原因 |
|---|---|---|
| HTTP Session | Tomcat 内存 | `loginUser` 只存在本机 Session，多实例需共享 |
| 登录节流 | `UserServiceImpl.LoginThrottle` | `LinkedHashMap` 内存计数 |
| 导入任务 | `ImportTaskService` | 单线程 `ScheduledExecutorService` + 数据库轮询 |
| 设备共享 | `DeviceRelay` | WebSocket 会话、设备连接、传输队列均在 JVM 内存 |
| 上传文件 | 本地/外部目录 | `/uploads/**`、`/external-uploads/**` 映射本机磁盘 |
| 数据库迁移 | Flyway 启动执行 | 多实例同时启动会竞争迁移 |
| 管理员白名单 | `sekai.website.admin-user-id` | 配置项，需各实例一致 |
| 反馈/登录/收听统计 | MySQL | 已可共享，但需统一时区 |

## 推荐目标架构

```
                 ┌──────────────┐
   Browser/App → │ 负载均衡/Nginx │ → 实例 A / 实例 B / 实例 C
                 └──────┬───────┘
                        │
        ┌───────────────┼────────────────┐
        │               │                │
   Shared Session   MySQL (主从)     Redis / 队列
   (Redis/JDBC)     Flyway 单点     导入任务、限流
        │
   NFS / S3 共享媒体目录
        │
   独立设备中继服务（可选）
```

## 分项改造

### 1. 共享 Session

任选其一：

- **Spring Session JDBC（推荐，改动小）**  
  增加 `spring-session-jdbc`，创建 `SPRING_SESSION` / `SPRING_SESSION_ATTRIBUTES` 表，Session 自动落库。
- **Spring Session Redis**  
  增加 `spring-session-data-redis`，配置 `spring.data.redis.host`。

配置示例（JDBC）：

```properties
spring.session.store-type=jdbc
spring.session.jdbc.initialize-schema=never
server.servlet.session.cookie.name=JSESSIONID_M5
```

注意：`User` 对象需可序列化，或改为只存 `userId` 并在每次请求重新加载用户。

### 2. 登录节流与限流

`LoginThrottle` 当前是进程内计数。多实例下建议：

- 用 Redis 计数器 + 过期时间实现按用户名/IP 的失败次数；
- 或在网关层（Nginx `limit_req`、API Gateway）统一限流；
- 保留进程内实现作为单实例降级方案。

### 3. 导入任务

`ImportTaskService` 目前每 1 秒扫描 `sekai_song_import_task` 的 `queued` 任务，并用单线程执行。

多实例下有两种方案：

1. **数据库抢占式消费（最小改造）**  
   利用 `UPDATE ... SET state='running' WHERE id=? AND state='queued'` 抢占；每个实例都可消费，但需保证同一任务只被一个实例执行。  
   当前代码已有条件更新，但 `poll()` 只取一条且没有实例标识，建议增加 `worker_id`、`lease_until`，并在失败时释放租约。
2. **外部队列（推荐）**  
   提交任务写入 Redis Stream / RabbitMQ / Kafka；消费者独立部署，失败重试与死信队列交给队列系统。数据库仅保存任务快照。

无论哪种方案，单次导入仍应限制并发（当前每用户最多 3 个排队任务）。

### 4. 设备共享（WebSocket）

`DeviceRelay` 的设备连接和流式传输与 JVM 强绑定，不能简单多实例共享。可选方案：

- **粘性会话 + 单实例中继**：负载均衡按 `deviceId` 或账号做一致性哈希，确保同一设备始终落到同一实例；其他实例通过内部 HTTP 转发到该实例。
- **独立中继服务**：把 `DeviceRelay` 拆为单独部署的 WebSocket 服务，使用 Redis 发布订阅同步设备在线状态与共享开关；媒体流仍由中继服务直接转发。
- **共享注册表**：在 Redis 保存 `deviceId -> instanceId`、在线状态、共享状态；实例间通过消息总线通信。

若短期不改造，建议最多部署 1 个启用设备共享的实例，其余实例关闭该功能：

```properties
sekai.deviceSharing.enabled=false
```

### 5. 上传媒体存储

`/uploads/**` 与 `/external-uploads/**` 指向本机目录。多实例必须使用共享存储：

- NFS / SMB 挂载到各实例同一路径；
- 或对象存储（S3/OSS/MinIO），改为签名 URL 或反向代理；
- 保证 `UploadPathUtil.uploadRoot()` 在所有实例解析到同一物理存储；
- `application.properties` 中 `SEKAI_EXTERNAL_UPLOAD_ROOT` / `-Dsekai.externalUploadRoot` 必须一致。

### 6. 数据库迁移

Flyway 默认在每个实例启动时执行。多实例建议：

- 部署前由 CI/运维单独执行一次迁移（`flyway:migrate` 或启动一个迁移 Job）；
- 应用实例设置 `DB_MIGRATION_ENABLED=false`；
- 或使用 Flyway 的锁机制（默认支持），但要确保所有实例连接同一数据库并具备 DDL 权限；
- 迁移脚本必须保持幂等，避免并发启动时重复执行出错。

### 7. 统计与时区

`WebsiteFeedbackService` 使用 `Asia/Shanghai` 计算自然日，数据库时间字段使用 `CURRENT_TIMESTAMP`。多实例部署时：

- 所有实例与 MySQL 设置同一时区；
- 或统一改为 UTC 存储、应用层转换；
- 避免不同实例写入不同时区的 `day`。

### 8. 日志与可观测性

- 为每个实例增加 `instanceId`（环境变量或主机名）到日志 MDC；
- 导入任务、设备中继、登录节流增加指标（Micrometer）；
- 对 `/actuator/health`、数据库连接池、WebSocket 连接数做监控；
- 设备共享与导入任务建议单独看板。

## 部署检查清单

- [ ] 所有实例使用同一 `DB_URL` / `DB_USERNAME` / `DB_PASSWORD`（来自密钥管理）
- [ ] Session 已共享（JDBC/Redis），或负载均衡启用粘性会话
- [ ] 上传目录为共享存储，且各实例路径一致
- [ ] Flyway 只在一个迁移 Job 中执行，应用实例关闭自动迁移
- [ ] 导入任务有实例租约或外部队列，避免重复消费
- [ ] 设备共享只在一个实例启用，或已改造为独立中继
- [ ] 登录限流改为 Redis/网关级
- [ ] 时区统一为 `Asia/Shanghai` 或全链路 UTC
- [ ] 管理端 `sekai.website.admin-user-id` 在所有实例一致
- [ ] 监控覆盖 Session、导入任务、设备连接、上传目录容量

## 相关配置

```properties
# 关闭启动迁移，交由独立 Job 执行
DB_MIGRATION_ENABLED=false

# 设备共享多实例时默认关闭，除非已做粘性/中继改造
sekai.deviceSharing.enabled=false

# 管理端账号
sekai.website.admin-user-id=3

# 外部上传目录（所有实例必须一致）
SEKAI_EXTERNAL_UPLOAD_ROOT=/srv/sekai/uploads
```

## 参考

- `src/main/java/com/sekai/song/service/ImportTaskService.java`
- `src/main/java/com/sekai/song/service/DeviceRelay.java`
- `src/main/java/com/sekai/song/config/LocalPlaybackConfig.java`
- `src/main/resources/application.properties`
- `tools/deploy/application-prod.properties`
- `docs/superpowers/specs/device-sharing-protocol-v1.md`
