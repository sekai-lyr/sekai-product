# AGENTS.md — 项目级规则（华为云码道 CodeArts 代码智能体）

> 本文件是**项目级**规则，优先级高于个人级规则。码道在这个项目里的所有回答与代码生成，都必须遵守本文件。
> 修改本项目代码前，先读完第 2、3、5 节；第 3 节列出的三个坑，踩中任意一个都会让构建失败。

---

## 1. 项目是什么

**动漫 AI 助手平台**（Anime AI Assistant）——第十一届华为 ICT 大赛 · 创新赛 · **赛题 1：基于华为云产品打造 AI 创新应用**的参赛作品。

一个 Spring Boot 单体应用，提供：动漫角色对话、动漫图片识别、文生图、语音合成/识别、天气与旅行等业务模块，Agent 工具调用（`@Tool`）驱动。

主要包结构（`src/main/java/com/example/demo/`）：

| 包 | 职责 |
| --- | --- |
| `core` | 启动、Web 配置、页面路由、**健康检查** |
| `chat` | 对话主链路、会话记忆、Redis 配置 |
| `ai` / `agent` | LLM 调用封装、Agent 工具编排 |
| `anime` / `vision` / `imagegen` | 动漫识别、图像理解、文生图 |
| `tts` / `asr` | 语音合成、语音识别 |
| `auth` | 登录与会话 |
| `ebusiness` / `weather` / `movie` | 业务扩展模块 |
| `router` / `service` / `utils` | 意图路由、公共服务、工具类 |

---

## 2. 技术栈与硬约束

| 项 | 值 | 说明 |
| --- | --- | --- |
| JDK | **21** | `pom.xml` 中 `<java.version>21</java.version>`。**不要改成 25、17 或其他版本** |
| Spring Boot | 3.5.14 | 不要升级 |
| 构建 | Maven Wrapper（`mvnw.cmd`） | 见第 3 节，**禁止用系统 `mvn`** |
| 端口 | **8094** | 不是 8080，改端口要同步改部署文档 |
| 数据库 | MySQL 8.0，库名 `ykd_anime_ai` | 云上是华为云 RDS for MySQL |
| 缓存 | Redis | 云上是华为云 DCS for Redis；默认 profile 下被排除，`cloud` profile 下启用 |
| Web 形态 | Servlet（Tomcat），非 WebFlux | `spring.main.web-application-type=Servlet` |

---

## 3. 构建与运行：唯一正确的三条命令

### 3.1 坑一：系统 `mvn` 被写死成 Java 25，**绝对不要用**

`F:\Sekai_Development_Tools\apache-maven-3.9.11\bin\mvn.cmd` 第 5 行硬编码了
`set JAVA_HOME=...\JDK\jdk-25.0.2`，会无视环境变量。用它构建必然在 Lombok / 编译插件阶段报错。

**一律用项目自带的 `mvnw.cmd`**，它不写死 JDK，且 Maven 3.9.16 已缓存在本机，可离线构建。

### 3.2 坑二：JDK 21 在非默认路径，必须先设 `JAVA_HOME`

系统默认 `JAVA_HOME` 指向 Java 25。本项目可用的 JDK 21 在 `F:\Sekai_Development_Tools\JDK_3`。

### 3.3 坑三：Windows PowerShell 与 CMD 语法不同

码道终端默认可能是 PowerShell。设环境变量用 `$env:` 前缀，不要用 `set X=Y`。

### 3.4 命令（PowerShell，项目根目录执行）

```powershell
# 编译（最快，验证改动是否能过编译）
$env:JAVA_HOME="F:\Sekai_Development_Tools\JDK_3"; .\mvnw.cmd -o -DskipTests compile

# 打包（产出 target\anime-ai-1.0.0-SNAPSHOT.jar）
$env:JAVA_HOME="F:\Sekai_Development_Tools\JDK_3"; .\mvnw.cmd -o -DskipTests package

# 本地运行（默认 profile：native-http）
$env:JAVA_HOME="F:\Sekai_Development_Tools\JDK_3"; & "$env:JAVA_HOME\bin\java.exe" -jar target\anime-ai-1.0.0-SNAPSHOT.jar
```

**成功判据**：出现 `BUILD SUCCESS`（编译约 9 秒，打包约 15 秒）。没有这一行就是没成功，不要向用户报告"已完成"。

---

## 4. Profile 约定

| Profile | 用途 | 数据层 | 启动方式 |
| --- | --- | --- | --- |
| `native-http`（默认） | 本地开发 | 本地 MySQL；**Redis 自动配置被排除** | 直接 `java -jar` |
| `native-http,cloud` | 云上/联调 | 华为云 RDS + DCS，**Redis 真正启用** | 加 `--spring.profiles.active=native-http,cloud` |

`cloud` profile 必须与 `native-http` **叠加**使用：`native-http` 负责关掉 Spring AI 的 OpenAI 自动装配（本项目 LLM 走自研的 OpenAI 兼容 HTTP 客户端），`cloud` 只覆盖数据层。单独用 `cloud` 会启动失败。

配置文件：
- `src/main/resources/application.properties` — 本地默认
- `src/main/resources/application-native-http.properties` — LLM/WebFlux 相关排除项
- `src/main/resources/application-cloud.properties` — **数据层云化，敏感值全部走环境变量**

---

## 5. 禁止事项（红线）

1. **不要用系统 `mvn`**，只用 `.\mvnw.cmd`。
2. **不要改 `pom.xml` 里的 JDK 版本、Spring Boot 版本**，也不要为了加功能随意引入新依赖——本机 Maven 仓库是离线的，新依赖会让构建直接失败。需要新依赖时，先说明用途并等用户确认。
3. **不要在配置文件里写明文密码/密钥**。所有敏感值只能从环境变量读取（`RDS_PASSWORD`、`DCS_PASSWORD`、各模型 API Key 等）。本地密钥放在 `local-secret.properties`（已被 `.gitignore` 忽略）。
4. **不要把 `redis` 两条排除项加回 `cloud` profile**。`spring.autoconfigure.exclude` 在 `application-cloud.properties` 里是整体覆盖写法，删除任何一条都要同步核对清单。
5. **不要修改 `spring.autoconfigure.exclude` 的清单**，除非明确知道在做什么。少一条会导致启动冲突，多一条会导致云上 Redis 不生效（直接丢掉赛题"关联 REDIS"的评分点）。
6. **不要动 `Sekai_two\memory-14`** 这份平行副本（个人版）。本目录（`华为ICV\memory-14`）是**唯一**参赛主仓，所有改动只落在这里。
7. **不要执行 `git commit` / `git push` / `git reset --hard`** 等会改写历史或推送到远端的操作，除非用户明确要求。当前仓库 remote 指向无关项目，尚未整理。
8. **不要删除 `data/`、`knowledge/`、`outputs/` 下的文件**，这些是运行时数据资产。
9. 不要批量重命名、不要大范围格式化、不要"顺手重构"。改动范围以用户当次需求为边界。

---

## 6. 代码规范

- **注释与文档用中文**；变量名、方法名用英文。
- 遵循现有分层：Controller 只做参数校验与组装，业务逻辑放 Service，外部调用封装在各自模块的 client/service 内。
- 新增 HTTP 接口时，路径统一挂在 `/api/` 下，返回 JSON；已有页面路由在 `core` 包的 PageController 中，不要混用。
- 新增配置项必须写进对应的 `.properties`，并在 `README.md` 的配置表中补充说明。云上要用的配置项，同时补到 `application-cloud.properties` 与 `.env.example`。
- 日志用 SLF4J（`LoggerFactory.getLogger`），不要用 `System.out.println`。
- 异常不要吞掉：捕获后至少要 `logger.warn/error` 记录上下文。

---

## 7. 交付前的自检（每次改完都要做）

1. `.\mvnw.cmd -o -DskipTests compile` → `BUILD SUCCESS`
2. 启动后访问 `http://localhost:8094/api/health`，返回 JSON：
   - `status=UP` 表示数据库与 Redis 都正常
   - `status=DEGRADED` 且 `redis.down` 表示 Redis 未连上（应用已降级到内存缓存，不算故障）
   - HTTP 503 表示**数据库**没连上，属于真故障，必须修
3. 首页 `http://localhost:8094/` 返回 200
4. 改了数据层相关代码，额外用 `cloud` profile 起一次验证

把这三条的实际输出贴给用户，不要只说"已完成"。

---

## 8. 比赛语境下的额外要求

本项目的每一处改动，都可能被写进参赛材料。因此：

- 涉及**华为云产品**（RDS、DCS、OBS、ECS、ModelArts 等）的改动，优先考虑并说明"为什么用华为云"的业务价值，而不只是"能跑通"。
- 完成一个有价值的改动后，主动提示用户**截图存证**（需求理解 / 代码生成 / 项目构建 / 问题修复 / 部署上线 五个环节）。
- 不要编造未验证的云上结果。没有实际连通华为云资源时，明确说"未验证，需等云资源开通"。
