# Sekai Memory Book 架构说明

## 1. 定位

Sekai Memory Book（`memory-3`）是一个以番剧、角色、台词为核心的私人记忆档案系统，同时提供统计分析、Pro 会员工具、多源资料补全、PWA 与 Android 离线版。

运行时有两种形态：

| 形态 | 入口 | 数据库 | 端口 |
|---|---|---|---|
| Web / 服务器 | `SekaiMemoryBookApplication` + MySQL | Flyway 管理 | 8083 |
| Windows 便携 / 桌面 | `desktop` profile + H2 | `schema-desktop.sql` | 18083 |

Android 版是独立的离线 WebView 应用，不连接本后端。

## 2. 分层

```
Controller
  ├─ PageControl            页面路由 + 模型装配
  ├─ MemoryControl          番剧 / 角色 / 台词写操作
  ├─ UserControl            注册 / 登录 / 找回密码 / Pro 演示开通
  ├─ ImageControl           图片代理与缓存
  └─ WebsiteOverviewControl 站长登录数据概览
        │
        ▼
Service
  ├─ DashboardService       统计、时间线、标签等通用计算
  ├─ AnalyticsService       年度报告、高级洞察、记忆图谱、体检、重复项
  ├─ SearchService          全局搜索
  ├─ ProFeatureService      Pro 片单、追番计划、资产评分、批量工具、ICS
  ├─ ExportService          JSON / CSV / ICS 导出
  ├─ AnimeService           番剧 CRUD 与分页
  ├─ CharacterFavoriteService
  ├─ QuoteService
  ├─ UserService            注册、登录、密码重置、Pro 开通
  ├─ MembershipOrderService 订单
  ├─ AnimeOrderService      自定义排序
  ├─ WebsiteOverviewService 登录 / 活跃统计
  ├─ MetadataEnrichmentService 多源资料聚合
  └─ BilibiliCatalog / BiliBiliAnimeSource / AniListAnimeSource / AnimeTitleMatcher
        │
        ▼
Persistence
  ├─ MyBatis Mapper + XML → MySQL / H2
  └─ JdbcTemplate → 排序表、登录统计表
```

设计原则：

- 控制器只做参数绑定、登录态判断、调用服务与装配 `Model`。
- 统计与导出等纯逻辑放在服务层，便于单元测试。
- 数据访问统一走 Mapper；少量跨表统计使用 `JdbcTemplate`。
- 表结构由 Flyway 管理，运行时不再通过 `@PostConstruct` 建表。

## 3. 数据模型

### 3.1 业务表

| 表 | 说明 | 关键字段 |
|---|---|---|
| `sekai_memory_book_user` | 用户 | username、password、phone_number、membership_plan、pro_expire_time |
| `sekai_memory_book_anime` | 番剧回忆 | title、type、status、score、cover_url、watch_date、release_date、total/current_episode、memory_text、tags |
| `sekai_memory_book_character_favorite` | 角色收藏 | anime_id、character_name、image_url、reason、favorite_level |
| `sekai_memory_book_quote` | 台词摘录 | anime_id、character_name、content、feeling、tag、video_url |
| `sekai_memory_book_order` | 会员订单 | order_no、plan_code、amount、pay_channel、status、paid_time |

### 3.2 辅助表

| 表 | 说明 |
|---|---|
| `sekai_memory_book_anime_order` | 用户维度的番剧自定义顺序 |
| `sekai_memory_book_login_daily` | 按用户 + 自然日的登录次数与最近活跃时间 |

### 3.3 迁移

- `src/main/resources/db/migration/V1__init.sql`：MySQL 基线，全部使用 `CREATE TABLE IF NOT EXISTS`。
- `spring.flyway.baseline-on-migrate=true`，已有数据库会以 version 0 建立基线后继续执行。
- 桌面 profile 关闭 Flyway，使用 `schema-desktop.sql`（H2 MySQL 兼容模式）。

## 4. 认证与授权

### 4.1 登录流程

1. `POST /user/login` 由 `UserControl` 处理。
2. `UserService.login` 校验 BCrypt / 旧 SHA-256 / 旧明文密码。
3. 登录成功后：
   - 旧哈希自动升级为 BCrypt。
   - `WebsiteOverviewService.recordLogin` 记录登录。
   - `session.setAttribute("loginUser", user)`。
4. `SessionAuthenticationFilter` 在后续请求中把 `loginUser` 转换为 Spring Security `Authentication`。

### 4.2 角色

| 条件 | 角色 |
|---|---|
| 用户 ID == `sekai.website.admin-user-id` | `ROLE_ADMIN` + `ROLE_PRO` |
| `user.isPro()` | `ROLE_PRO` |
| 其他 | `ROLE_FREE` |

URL 规则：

- `/admin/**`：`hasRole("ADMIN")`
- `/`、登录注册、找回密码、法务页、公开主页、分享页、静态资源：`permitAll`
- 其他：`authenticated`

### 4.3 CSRF

- `CookieCsrfTokenRepository.withHttpOnlyFalse()` 写入 `XSRF-TOKEN`。
- Thymeleaf `th:action` 表单自动注入隐藏字段。
- `anime-metadata.js`、`anime-order.js`、`image-lab.html` 对 `fetch` POST 添加 `X-XSRF-TOKEN`。
- `CsrfCookieFilter` 在每次请求强制解析 token，保证 SPA 式请求能读到 Cookie。
- `/admin/` 不进入 Service Worker 缓存。

### 4.4 密码

- 新密码：BCrypt（cost 12）。
- 兼容：`sha256$salt$digest` 与历史明文。
- `PasswordHashUtil.needsUpgrade` 决定登录后是否重写为 BCrypt。

## 5. 番剧资料补全

`MetadataEnrichmentService` 按以下顺序降级：

1. **Bangumi** `api.bgm.tv`：主源，3 秒连接 / 8 秒读取；连续失败 1 次熔断 30 分钟。
2. **B站本地索引** `data/metadata/bilibili-index.json`：番剧 / 剧场版 / 国创，约 13,000+ 条，零网络。
3. **B站在线搜索**：覆盖索引中没有的新番。
4. **AniList GraphQL**：补齐 B站未引进的作品。
5. **标题重试**：去掉副标题、别名、译名再次检索。

`AnimeTitleMatcher` 负责：

- 简繁转换、副标题与季数归一化
- 剧场版 / TV / OVA 平台识别
- 候选打分、置信度判断、同系列区分

缓存：

- 搜索响应按标题哈希写入 `data/metadata/anime/*.json`。
- `BilibiliCatalogWarmer` 启动 30 秒后预热本地索引，每 12 小时刷新一次。

## 6. 统计与导出

| 能力 | 服务 | 说明 |
|---|---|---|
| 仪表盘 | `DashboardService` | 数量、平均分、类型 / 标签排行 |
| 时间线 | `DashboardService` | 按上映 / 开播日期倒序 |
| 年度报告 | `AnalyticsService` | 年度计数、月度分布、最高分、最爱角色、最难忘台词 |
| 高级洞察 | `AnalyticsService` | 标签 / 情绪排行、进度泳道、推荐、待办、评分分布 |
| 记忆图谱 | `AnalyticsService` | 服务端拼装 nodes / edges JSON |
| 数据体检 | `AnalyticsService` | 缺封面 / 回忆 / 评分 / 角色 / 台词 |
| 重复项 | `AnalyticsService` | 标题 / 角色 / 台词归一化分组 |
| 全局搜索 | `SearchService` | 番剧、角色、台词统一结果 |
| Pro 工具 | `ProFeatureService` | 片单、追番计划、资产评分、批量、ICS |
| 导出 | `ExportService` | JSON、CSV、`.ics` |

## 7. 分页

- 番剧列表默认使用 `selectPageByUserId`，SQL 内完成关键字过滤、排序与 `LIMIT/OFFSET`。
- 支持 `default`、`release-asc`、`release-desc`、`added-asc`、`added-desc`。
- 连续模式（`mode=continuous`）仍加载全部并应用用户自定义顺序，这是该模式的预期行为。
- 角色、台词使用 Mapper 的 `selectPageByUserId` / `countByUserId`。

## 8. 上传与图片

- 台词视频：`uploads/quote-videos/`，仅允许 mp4 / webm / ogg / mov / m4v，单文件上限 50MB。
- 截图：`uploads/screenshots/`，Pro 功能。
- `/uploads/**` 由 `UploadResourceConfig` 映射到上传根目录。
- `/image/proxy`：带 UA / Referer 代理远程图，8MB 上限，内容类型嗅探，6 小时缓存。
- `/image/cache`：下载并分析尺寸，8MB 上限。
- `RemoteUrlGuard`：
  - 仅允许 http / https
  - 拒绝 loopback、私网、链路本地、组播、CGNAT、IPv6 唯一本地地址
  - 禁止 URL user-info
  - 关闭重定向

## 9. 部署

### 服务器

- systemd：`deploy/sekai-memory.service`
- Nginx 子路径：`deploy/sekai-memory-location.conf`
- 数据库与管理员通过外部 `application-prod.properties` / 环境变量注入。

### Windows 便携

- `tools/package-windows.ps1`
- jlink 生成精简 JRE
- `desktop` profile 使用 H2 文件库
- 启动脚本自动打开 `http://localhost:18083/login`

### Android

- `android-app/` 独立 Gradle 工程
- WebView 加载 `assets/www`
- 数据存 localStorage
- 通过 `AndroidBridge` 导出 JSON

## 10. 测试

- 控制层：Mockito 注入服务，验证参数、分页、模型属性。
- 服务层：标题匹配、资料回退、目录匹配、排序、密码、URL 守卫。
- 集成：`WebsiteOverviewPageTest` 使用 H2 + Spring Security + CSRF 验证真实模板与权限。
- 真实网络诊断用例默认 `@Disabled`。

## 11. 已知边界

- 外部资料源为非官方接口，可能变更或限流；已有熔断与本地缓存。
- Pro 支付为演示流程，未接入真实支付回调。
- 年 / 月统计为内存计算，数据量很大时可进一步下推 SQL。
- 桌面版与服务器版共用同一套控制器；H2 方言兼容性由 `MODE=MySQL` 保证。
