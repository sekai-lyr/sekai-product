<div align="center">

# 📔 Sekai Memory Book · 二次元回忆录

> ⭐ Sekai 系列实战项目 03 / 14 · 单项目独立仓库

![Java](https://img.shields.io/badge/Java-21+-red?style=flat-square&logo=openjdk&logoColor=white) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0.5-6DB33F?style=flat-square&logo=springboot&logoColor=white) ![Spring Security](https://img.shields.io/badge/Spring%20Security-7-6DB33F?style=flat-square&logo=springsecurity&logoColor=white) ![MyBatis](https://img.shields.io/badge/MyBatis-3.5-blue?style=flat-square) ![Thymeleaf](https://img.shields.io/badge/Thymeleaf-3.1-blue?style=flat-square) ![Flyway](https://img.shields.io/badge/Flyway-11-CC0200?style=flat-square) ![MySQL](https://img.shields.io/badge/MySQL-8%2B-blue?style=flat-square)

[![Stars](https://img.shields.io/github/stars/sekai-lyr/sekai-product?style=flat-square&logo=github)](https://github.com/sekai-lyr/sekai-product/stargazers) [![合集](https://img.shields.io/badge/📚_全系列合集-sekai--product-8250DF?style=flat-square)](https://github.com/sekai-lyr/sekai-product)

</div>

---

一个用于记录番剧、角色与台词的私人二次元回忆录，同时提供统计回顾、Pro 会员工具、多源番剧资料补全、PWA 与 Android 离线版。

## 功能

### 核心记录

- 用户注册、登录、退出、手机号找回密码
- 番剧新增 / 编辑 / 删除 / 搜索 / 分页 / 拖拽排序
- 角色收藏新增 / 编辑 / 删除 / 分页
- 台词摘录新增 / 编辑 / 删除 / 分页，支持上传台词视频
- 截图导入（Pro）：上传截图并快速建立番剧记录

### 回顾与分析

- 首页仪表盘：番剧 / 角色 / 台词数量、平均分、最常看的类型与标签
- 时间线：按番剧上映 / 开播日期回顾
- 年度报告：年度数量、月度分布、最高分作品、最爱角色、最难忘台词
- 高级洞察：标签与情绪排行、进度泳道、下一部推荐、待办、评分分布
- 记忆图谱：番剧—角色—台词—标签的关系图
- 全局搜索、数据健康检查、重复项检测

### Pro 会员

免费版额度：番剧 50 / 角色 20 / 台词 30。Pro 提供：

- 按状态 / 标签批量修改
- 重复项清理
- 数据体检
- 追番计划与 7 天日历（可导出 `.ics`）
- 主题片单、资产完成度与分享文案
- 导出 JSON / CSV / 日历

> 当前支付为演示流程（`/pro/activate-demo`），真实支付回调可替换 `MembershipOrderService`。

### 番剧资料补全

新增番剧时可自动匹配标题并补全封面、类型、开播日期、集数与标签。检索链路：

```
Bangumi（主源，失败熔断 30 分钟）
  → B站本地索引（13,000+ 条，零网络）
  → B站在线搜索
  → AniList GraphQL
  → 主标题 / 别名 / 译名重试
```

本地索引由 `BilibiliCatalogWarmer` 启动后预热，并每 12 小时刷新；搜索结果缓存在 `data/metadata/anime/`。

### 多端

- **Web / PWA**：响应式页面、Service Worker 离线缓存、可安装
- **Windows 便携版**：`tools/package-windows.ps1` 打包 jlink 运行时 + H2 数据库
- **Android 离线版**：`android-app/` 是独立的 WebView 应用，数据保存在 localStorage，支持 JSON 导入 / 导出

## 技术栈

| 层 | 技术 |
|---|---|
| 语言 / 运行时 | Java 21+ |
| Web | Spring Boot 4.0.5、Spring MVC、Thymeleaf |
| 安全 | Spring Security 7、BCrypt、CSRF、ADMIN/PRO/FREE 角色 |
| 持久化 | MyBatis 3.5、MySQL 8+、H2（桌面版） |
| 迁移 | Flyway 11 |
| 测试 | JUnit 5、Mockito、Spring Test、Spring Security Test |
| 前端 | 原生 HTML/CSS/JS、Service Worker、Web Animations API |

## 项目结构

```
memory-3/
├─ src/main/java/com/sekai/memory/book/
│  ├─ control/        PageControl、MemoryControl、UserControl、ImageControl、WebsiteOverviewControl
│  ├─ service/        Dashboard/Analytics/Search/ProFeature/Export 等服务
│  ├─ mapper/         MyBatis Mapper
│  ├─ dataobject/     DO
│  ├─ model/          领域与视图模型
│  ├─ config/         SecurityConfig、SessionAuthenticationFilter、上传/后台配置
│  └─ util/           PasswordHashUtil、UploadPathUtil、RemoteUrlGuard
├─ src/main/resources/
│  ├─ application.properties / application-desktop.properties
│  ├─ db/migration/   Flyway 迁移脚本
│  ├─ schema-desktop.sql
│  ├─ templates/      31 个 Thymeleaf 页面
│  └─ static/         CSS/JS/PWA 资源
├─ src/test/java/     单元与集成测试
├─ build-data/        初始化与种子 SQL
├─ data/metadata/     番剧匹配缓存与 B站索引
├─ deploy/            systemd、Nginx、运维说明
├─ tools/             Windows 打包、台词缓存导入
└─ android-app/       离线 WebView APK
```

更多设计说明见 [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)。

## 本地运行

### 1. 配置环境变量

复制 `.env.example` 并按需修改，或直接在启动前导出：

```powershell
$env:SEKAI_DB_URL="jdbc:mysql://127.0.0.1:3306/sekai_friend?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8&useSSL=false&allowPublicKeyRetrieval=true"
$env:SEKAI_DB_USERNAME="sekai"
$env:SEKAI_DB_PASSWORD="change-me"
$env:SEKAI_ADMIN_USER_ID="3"
$env:SEKAI_UPLOAD_ROOT="F:\Sekai_Project\Sekai_two\memory-3\uploads"
```

| 变量 | 说明 | 默认值 |
|---|---|---|
| `SEKAI_DB_URL` | JDBC 连接串 | 本地 `sekai_friend` |
| `SEKAI_DB_USERNAME` | 数据库用户名 | `sekai` |
| `SEKAI_DB_PASSWORD` | 数据库密码 | 空 |
| `SEKAI_ADMIN_USER_ID` | 可访问 `/admin/overview` 的用户 ID | `3` |
| `SEKAI_UPLOAD_ROOT` | 台词视频 / 截图上传目录 | 项目内 `uploads/` |
| `SEKAI_DESKTOP_DATA_DIR` | 桌面版 H2 数据目录 | `./data` |

### 2. 初始化数据库

推荐直接启动，Flyway 会自动建表并兼容已有库：

```powershell
mvn spring-boot:run
```

也可手动执行旧版脚本：

```powershell
cmd /c "mysql -uroot -p --default-character-set=utf8mb4 < build-data\sekai.sql"
cmd /c "mysql -uroot -p --default-character-set=utf8mb4 < build-data\user3-anime-seed.sql"
cmd /c "mysql -uroot -p --default-character-set=utf8mb4 < build-data\user3-anime-seed-2.sql"
cmd /c "mysql -uroot -p --default-character-set=utf8mb4 < build-data\sekai-anime-watch-date.sql"
```

### 3. 访问

- Web：`http://localhost:8083`
- 站长数据概览：`http://localhost:8083/admin/overview`（需 `SEKAI_ADMIN_USER_ID` 对应用户）
- 桌面版：`http://localhost:18083`（`--spring.profiles.active=desktop`）

## 测试

```powershell
mvn test
```

- 默认测试使用 H2 内存库，不依赖本地 MySQL。
- `RealSearchPipelineTest` 等真实网络诊断用例默认 `@Disabled`，需要联网时手动开启。

## 安全说明

- 数据库、管理员 ID、上传目录均通过环境变量注入，仓库不保存明文凭据。
- 密码使用 BCrypt；旧的 `sha256$...` 与明文记录在登录成功后自动升级。
- Spring Security 提供会话认证、CSRF（`XSRF-TOKEN` + `X-XSRF-TOKEN`）与 `ADMIN / PRO / FREE` 角色。
- `/admin/**` 仅 `ADMIN` 可访问。
- 图片代理 / 缓存使用 `RemoteUrlGuard` 拒绝私网、回环、链路本地、组播与 IPv6 本地地址，并限制 8MB、禁止重定向。
- 生产环境请通过 HTTPS 反向代理访问，并设置强数据库密码。

## 部署

服务器使用 systemd + Nginx 子路径 `/SekaiMemory/`：

```bash
# 构建
mvn -q -DskipTests package

# 服务器目录
/opt/sekai-memory/app.jar
/opt/sekai-memory/application-prod.properties
/opt/sekai-memory/uploads
/opt/sekai-memory/data
```

`application-prod.properties` 中配置数据库与管理员：

```properties
spring.datasource.url=${SEKAI_DB_URL}
spring.datasource.username=${SEKAI_DB_USERNAME}
spring.datasource.password=${SEKAI_DB_PASSWORD}
sekai.website.admin-user-id=${SEKAI_ADMIN_USER_ID:3}
```

参考 `deploy/sekai-memory.service`、`deploy/sekai-memory-location.conf` 与 `deploy/overview.md`。

### Windows 便携版

```powershell
.\tools\package-windows.ps1
```

输出 `dist/SekaiMemoryBook/`，内含 jlink 运行时、H2 数据目录、上传目录与启动脚本。

## 数据资产

- `data/metadata/bilibili-index.json`：B站番剧 / 剧场版 / 国创索引
- `data/metadata/anime/`：按标题哈希缓存的资料检索结果
- `build-data/`：建库脚本、多批种子数据、数据修复脚本
- `reports/`：番剧匹配审计与改进记录

---

## 🗺️ Sekai 项目全景导航

本项目是 **Sekai 系列作品集** 的一员，全部 14 个实战项目：

| 项目 | 简介 |
|------|------|
| [`memory-1`](../memory-1/) | 📊 二次元数据中心 |
| [`memory-2`](../memory-2/) | 🛒 二次元电商商城 |
| [`memory-3`](https://github.com/sekai-lyr/sekai-product) | 📔 二次元回忆录 |
| [`memory-4`](../memory-4/) | 🎋 角色抽签与今日运势 |
| [`memory-5`](../memory-5/) | 🎵 歌词同步音乐播放器 |
| [`memory-6`](../memory-6/) | 🎮 原创角色合成小游戏 |
| [`memory-7`](../memory-7/) | 🖼️ 二次元壁纸图库系统 |
| [`memory-8`](../memory-8/) | 📖 英语单词学习系统 |
| [`memory-9`](../memory-9/) | 📝 表单收集与 AI 对话系统 |
| [`memory-10`](../memory-10/) | 📺 动漫视频导航站 |
| [`memory-11`](../memory-11/) | ⚔️ 游戏王规则卡牌对战 |
| [`memory-12`](../memory-12/) | 🎓 游戏化学习平台 |
| [`memory-13`](../memory-13/) | 🎭 Ren'Py 视觉小说 |
| [`memory-14`](../memory-14/) | 🤖 识番推荐与 RAG 助手平台 |

📦 **一站式浏览全部项目**：[sekai-lyr/sekai-product](https://github.com/sekai-lyr/sekai-product)（monorepo 合集）

<div align="center">

**如果这个项目对你有帮助或启发，欢迎点一个 ⭐ Star 支持一下！**

*Made with ❤️ by [sekai-lyr](https://github.com/sekai-lyr)*

</div>
