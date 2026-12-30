# CodeArts 五环节过程证据采集清单（资格红线）

> **规则依据**：赛题 1 任务要求①「下载并使用华为云码道 CodeArts 代码智能体」；
> 展示形式②「应体现华为云产品在**需求理解、代码生成、项目构建、问题修复、部署上线**等环节的使用价值」；
> 第六章第 5 条「未采用赛题要求的华为技术的队伍不符合参赛资格」。
>
> ⚠️ **这是入场券，不是加分项。评委只看截图、会话记录与视频，不接受"我们用了"的口头声明。**
> ⚠️ **必须由团队成员真人在码道 IDE 里操作**；工具不能代做、不能事后编造截图、不能用别人的录屏。

---

## 一、先确认环境（操作前）

| 项 | 正确做法 |
| --- | --- |
| 装哪个 | **华为云码道 CodeArts 代码智能体**（AI IDE），不是老的 CodeArts 需求管理/代码托管/流水线网页平台 |
| 装在哪 | 路径无中文、无空格，建议 `D:\CodeArts` 或 `F:\CodeArts` |
| 登录 | 华为账号；未开通套餐先进华为云 → 费用中心 → 订阅管理 → 开通「个人体验版」（免费） |
| 模型 | 设置里选 **DeepSeek-V3.2**（项目原本用 DeepSeek，行为最一致） |
| 打开哪个目录 | `F:\Sekai_Project\Sekai_Competition\华为ICV\memory-14`（**唯一参赛仓**，不要打开 `Sekai_two` 那份镜像） |
| 项目规则 | 根目录 `AGENTS.md` 已写好（码道官方支持的项目级规则文件），打开项目应自动生效；若不生效，见 `docs/码道使用指南.md` FAQ |
| 构建命令 | 只能用 `.\mvnw.cmd -o -DskipTests package`，**不要用系统 `mvn`**（本机 `mvn.cmd` 第 5 行写死 JDK 25，会覆盖 JAVA_HOME 导致 JDK 21 项目编译失败） |

---

## 二、五环节：提问模板 → 截图 → 命名

| 环节 | 在码道里这样问 / 这样做 | 必须截到的画面 | 证据文件名 |
| --- | --- | --- | --- |
| ① **需求理解** | 「阅读本项目根目录 README.md 与 AGENTS.md，说明这个项目做什么、有哪些模块、数据层怎么组织、当前有哪些 Spring profile，画一张结构图。」 | 码道输出的项目结构分析；终端/文件树可见项目名 | `01_需求理解_项目结构.png` |
| ② **代码生成** | 「在不改动业务代码的前提下，为华为云 RDS for MySQL 与 DCS for Redis 新增一个 cloud profile，所有敏感值走环境变量；注意 `spring.autoconfigure.exclude` 同文件只能出现一次。」 | 码道生成/修改 `application-cloud.properties` 的 diff 或编辑界面 | `02_代码生成_cloudProfile.png` |
| ③ **项目构建** | 在码道自带终端执行 `.\mvnw.cmd -o -DskipTests package`，并要求码道解释构建输出 | 终端 `BUILD SUCCESS` + 耗时；若报错，把报错与码道的解释一起截 | `03_项目构建_SUCCESS.png` |
| ④ **问题修复** | 抛出**真实故障**让码道定位（见第三节三个素材），例如：「默认 profile 下 Redis 连不上，`/api/health` 返回 DEGRADED，帮我定位是哪行配置把它关掉的」 | 码道定位到 `spring.autoconfigure.exclude` / `RedisConfig` 的过程 + 修复后的验证结果 | `04_问题修复_Redis排除.png` |
| ⑤ **部署上线** | 让码道协助 `docker build` / `docker compose up` 本地一键复现；上云后协助 ECS 部署与 `SPRING_PROFILES_ACTIVE=native-http,cloud` 启动 | 容器启动日志、公网地址栏、`/api/health` 返回 `UP` + `PONG` | `05_部署上线_云上UP.png` |
| ⑥ **关联云服务**（任务②，额外一张） | 展示码道协助配置 RDS/DCS 连接串与安全组的过程 | 云控制台实例页（**密码打码**）+ 应用侧连接成功日志 | `06_关联RDS_DCS.png` |

> 每环节至少 1 张截图，建议 2 张（提问 + 结果）。截图里要能看到**码道界面**与**项目文件名**，否则证明力不足。

---

## 三、可直接使用的三个真实故障素材（不要编）

| # | 故障 | 现象 | 码道应定位到 | 修复 |
| --- | --- | --- | --- | --- |
| 1 | 系统 Maven 写死 JDK | `F:\Sekai_Development_Tools\apache-maven-3.9.11\bin\mvn.cmd` 第 5 行 `set JAVA_HOME=...\jdk-25.0.2`，覆盖环境变量，JDK 21 项目编译失败 | mvn.cmd 第 5 行 | 改用项目自带 `mvnw.cmd`，或固定 `JAVA_HOME=F:\Sekai_Development_Tools\JDK_3` |
| 2 | Redis 被配置关掉 | `application.properties` 与 `application-native-http.properties` 通过 `spring.autoconfigure.exclude` 排除了 `RedisAutoConfiguration`；`RedisConfig` 也不支持密码/SSL | 排除清单 + `RedisConfig.java` | cloud profile 复刻清单并去掉两条 Redis 排除项；补 `RedisPassword.of()` 与 `useSsl()` |
| 3 | Redis 服务注册路径失效 | Windows 服务 `Redis` 的 PathName 指向不存在的 `E:\redis\redis-server.exe` | 服务配置 | 修正 binPath 指向 `F:\Sekai_Development_Tools\Redis`（或改用 `docker compose` 起 Redis） |

这三个素材都来自本机实测，`docs/码道使用指南.md` 里有完整提问模板与讲解话术，直接用即可。

---

## 四、目录与归档规范

```
F:\Sekai_Project\Sekai_Competition\华为ICV\证据\
└── 2026-11-14\
    ├── 01_需求理解_项目结构.png
    ├── 02_代码生成_cloudProfile.png
    ├── 03_项目构建_SUCCESS.png
    ├── 04_问题修复_Redis排除.png
    ├── 05_部署上线_云上UP.png
    ├── 06_关联RDS_DCS.png
    ├── CodeArts_五环节_20261114.mp4
    ├── 会话导出_20261114.md            ← 码道任务历史/会话记录导出
    └── 索引.md                        ← 每张图一句话说明 + 对应规则条款
```

- **码道会话记录每周导出一次存档**（任务历史 / 会话记录），这是"我确实用了"最硬的证据；
- 精选 6–8 张复制到参赛仓 `docs/证据/`，并在 `docs/证据/README.md` 写索引；
- 整理成 `docs/CodeArts过程证据.md`：按五环节小节，每节贴截图 + 一句"这一步用了华为云产品的什么能力"；
- 原始证据保留在工作区 `证据/`，**不要把几十 MB 的原始录屏提交进 Git**。

---

## 五、红线与常见翻车

| 别这么做 | 原因 |
| --- | --- |
| 只在 PPT 写"使用了 CodeArts"，没有截图 | 资格红线，六·5 直接不符合参赛资格 |
| 用别的 AI IDE 截图冒充 | 界面、项目规则文件名（`AGENTS.md`）、会话导出对不上 |
| 截图里露出 API Key / RDS 密码 / Access Key | 开源后是公开事故；所有连接串与密码必须打码 |
| 打开 `Sekai_two\memory-14` 那份镜像操作 | 与主仓分叉，证据里的文件路径对不上参赛仓 |
| 让工具代写"过程证据"文档当作已用 | 文档只是索引，不能替代真实操作痕迹 |
| 等到决赛前补截图 | 时间戳与云资源开通记录对不上，容易被质疑 |

> 完成后在 `08-提交前自检清单.md` 里勾掉「CodeArts 五环节过程证据齐全」这一项。
