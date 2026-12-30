# SekaiAI 多 Agent 助手平台

> 第十一届华为 ICT 大赛 · 中国创新赛 · **赛题 1：基于华为云产品打造 AI 创新应用**
>
> 三个并列隔离的 Agent——动漫伙伴、绿意管家、远行向导——共用一个工具编排内核（33 个工具，按 Agent 裁剪后分别是 32 / 6 / 8 个），
> 人格提示词、工具白名单、记忆命名空间按 Agent 隔离；可本地跑，也可切华为云 RDS / DCS 部署。

![Java](https://img.shields.io/badge/Java-21-orange?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.14-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## 一、这是什么

平台不是"一个助手什么都能答"，而是 **三个并列的 Agent，共用一套工具编排内核**：

| Agent | 入口 | 人格 | 工具面 | 记忆命名空间 |
| --- | --- | --- | --- | --- |
| 动漫伙伴「天空放映室」 | `/chat` | 识图认番、番剧推荐、漫展与圣地巡礼 | 32 个 | `anime:{conversationId}` |
| 绿意管家 | `/chat?assistant=plant` | 绿植养护、病虫害初排、宠物安全 | 5 个（时间 / 天气 / 搜索 / 知识库 / 护理提醒） | `plant:{conversationId}` |
| 远行向导 | `/chat?assistant=travel` | 行程规划、景点与住宿区域、美食与交通衔接、出行天气 | 7 个（时间 / 天气 / 搜索 / 旅行资料库 / 地理编码 / 生图 / 语音导览） | `travel:{conversationId}` |

三件事由 `ai/AssistantProfile.java` 统一定义：**人格提示词 + `tools()` 白名单裁剪 + `conversationId()` 命名空间前缀**；模型只看得见本 Agent 的工具，切换助手即切换上下文。这是"多 Agent **并列隔离**"，不做 Agent 间委派与共享黑板。

动漫主链路：上传截图 → 识别角色/作品 → 检索推荐 → 对话陪伴 → 追番提醒，识别结果作为上下文继续追问。

配套 7 个可视化页面（落地页 / 登录 / 注册 / 助手广场 / 对话 / 商城 / 商品发布），全部为静态 HTML + 原生 JS，由 Spring Boot 直接托管，**无需前端构建**。

## 二、核心能力

| 能力 | 实现要点 |
| --- | --- |
| 动漫截图识别 | 三级链路：trace.moe 精确检索 → AniList 元数据补全 → 本地 CLIP(ONNX) 向量兜底；再交给视觉大模型（智谱 glm-4.6v-flash）做语义确认 |
| 多 Agent 隔离 | `AssistantProfile` 枚举承载人格提示词、工具白名单与记忆命名空间；接口实测动漫 32 / 绿意 6 / 远行 8 |
| 多轮对话 | 自研 OpenAI 兼容 HTTP 客户端 + 工具调用引擎，反射调度 `@Tool` 注解方法，支持多轮工具循环 |
| 检索增强（RAG） | 三个助手各一套独立资料库（动漫 4.1 万条、植物 1,010 条、旅行 4,042 篇），先简繁折叠再双向关键词召回，注入前按段落节选；可选本地 ONNX 语义重排，见 2.1 |
| 记忆与缓存 | Redis 热缓存 + MySQL 持久化双层记忆，Redis 不可用时自动降级到内存，不阻断服务 |
| 追番提醒 | 定时任务扫描追番表，到点推送 |
| 周边商城 | 商品 / 分类 CRUD，BCrypt 密码加密 |
| 文档问答 | 聊天框可直接拖入 / 选择 pdf、docx、txt、md、csv、json、log（≤10MB），落盘后由 `analyzeFile` 工具解析成文本或摘要再作答；超过 4000 token 自动先摘要 |
| 语音合成 | 三通道降级：百度发音（免密钥，默认）→ Edge 神经语音 → 讯飞流式合成；任一家故障仍能出声 |
| 天气 | 心知天气为主，境外城市（免费档不覆盖）自动切 Open-Meteo，避免「403 无权限」直接抛给用户 |

### 2.1 三套资料库怎么检索

- **资料本身**：`knowledge/{anime,plant,travel}` 下由 `tools/import_open_knowledge.py` 从公开快照生成，另有一份可选的 `tools/enrich_anime_anilist.py` 补动漫剧情与评分。逐条来源、许可、导入日期随条目返回，`GET /api/ai/knowledge` 可查条目数。
- **召回**：问句与索引都做简繁折叠（3,399 单字映射），再走「标题命中 → 关键词双向命中（问句里的简称也算）→ 中文二字片段覆盖度」三段打分，取前 3 条。
- **注入**：每篇按段落挑最相关的一段，上限 1,200 字、整段上下文 3,800 字。维基导游最长一篇七万字，整篇注入会直接吃掉提示词预算。
- **商用**：`KNOWLEDGE_BLOCKED_LICENSES=CC-BY-NC-SA-4.0` 可整批剔除非商用语料（植物 980 条）。
- **语义重排**：`KNOWLEDGE_SEMANTIC_ENABLED=true` 时用本地 bge-small-zh 重排词法前 12 条候选；模型缺失自动退回纯词法。默认关闭。

## 三、技术栈（真实，勿照抄旧文档）

- **语言 / 框架**：Java 21、Spring Boot 3.5.14、Spring AI 1.0.9（BOM 管理）
- **持久化**：MySQL 8.0 + Spring Data JPA（`ddl-auto` 可控）；本地向量库 SQLite
- **缓存**：Redis（Lettuce 客户端，支持密码 / SSL / 逻辑库）
- **前端**：静态 HTML + CSS + 原生 JS（无 Node 构建链）
- **推理**：ONNX Runtime（本地 CLIP / embedding）、视觉理解与文生图走智谱开放平台（`glm-4.6v-flash` / `cogview-3-flash`，OpenAI 兼容协议，端点与模型均可配置）
- **部署**：Docker（`eclipse-temurin:21-jre` 运行时）/ 华为云 ECS 或 CCE
- **云服务**：华为云 RDS for MySQL、DCS for Redis

## 四、快速开始（本地）

### 4.1 前置条件

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| JDK | **21** | 项目 `pom.xml` 锁定 `java.version=21`，用 25 编译可能触发 Lombok 报错 |
| Maven | 用自带 `mvnw` | **不要用系统 `mvn`**：本机 `mvn.cmd` 可能把 `JAVA_HOME` 写死 |
| MySQL | 8.0+ | 库名 `ykd_anime_ai`，可用 `createDatabaseIfNotExist` 自动建 |
| Redis | 可选 | 不启动也能跑，缓存自动降级到内存 |

### 4.2 启动

```bash
# 1) 准备密钥文件（已被 .gitignore 忽略）
cp .env.example .env          # 按需填写 DEEPSEEK_API_KEY 等

# 2) 编译打包（离线可跑，依赖在本地仓库）
./mvnw -o -DskipTests package

# 3) 运行
java -jar target/anime-ai-1.0.0-SNAPSHOT.jar
```

打开 <http://localhost:8094> ；健康检查 <http://localhost:8094/api/health>。

### 4.3 Windows 一键脚本（位于仓库外的 `../赛道一准备/` 目录）

```bat
..\赛道一准备\一键启动.bat     :: 自动指定 JDK21 + 打包 + 启动 + 开浏览器
..\赛道一准备\环境自检.bat     :: 检查 JDK / mvnw / 3306 / 6379 / 8094 / jar
```

## 五、华为云部署（cloud profile）

`cloud` profile 只覆盖数据层，把本地 MySQL/Redis 换成 **华为云 RDS for MySQL + DCS for Redis**，业务代码零改动。

```bash
# 1) 复制并填写云上连接信息
cp .env.example .env

# 2) 以 cloud profile 启动（与 native-http 叠加）
SPRING_PROFILES_ACTIVE=native-http,cloud java -jar target/anime-ai-1.0.0-SNAPSHOT.jar
```

关键环境变量（完整清单见 [`.env.example`](.env.example)）：

| 变量 | 说明 |
| --- | --- |
| `RDS_JDBC_URL` | RDS 内网 JDBC 地址（也可用 `RDS_HOST/PORT/DATABASE` 分开给） |
| `RDS_USERNAME` / `RDS_PASSWORD` | RDS 账号密码，**不要写进配置文件** |
| `DCS_HOST` / `DCS_PORT` / `DCS_PASSWORD` | DCS 实例地址与密码 |
| `DCS_SSL_ENABLED` | DCS 开启 TLS 时置 `true` |
| `IMAGE_BASE_URL` / `IMAGE_MODEL` / `IMAGE_API_KEY` | 生图供应商。默认智谱 `cogview-3-flash`；可换火山方舟 `doubao-seedream-5-5-261028`（OpenAI 兼容，需先在方舟控制台「开通管理」开通模型） |
| `VISION_API_KEY` / `IMAGE_API_KEY` | 火山方舟 API Key（`ark-...`），视觉与生图共用一把；不填才回退 `DASHSCOPE_API_KEY`，但那样必须把端点也改回对应平台，否则会 401 |
| `VISION_BASE_URL` / `IMAGE_BASE_URL` | 当前配置 `https://ark.cn-beijing.volces.com/api/v3` 与 `/images/generations`，已完全脱离千问/百炼；代码内置兜底仍是智谱免费档，便于没有方舟账号时快速起跑 |
| `VISION_MODEL` / `IMAGE_MODEL` | 当前配置 `doubao-seed-2-1-pro-260915` / `doubao-seedream-5-5-261028`（付费按量），端点均由配置决定，换供应商无需改代码 |
| `VISION_MAX_CONCURRENCY` | 本地识图并发闸门，默认 8。上游并发额度更小（预览/免费模型常见为 1）时必须调低，否则队尾请求会吃满超时 |
| `VISION_FALLBACK_*` | 备用视觉通道（Qwen3-VL-8B）。主通道鉴权失败/欠费/限流/5xx/超时/模型下线/200 但不可解析时自动接管；只有 400/422 与超长不切换。**不填 `VISION_FALLBACK_API_KEY` 即关闭**，行为与单通道一致。端点必须是另一家平台，否则主通道欠费时备用一起躺 |
| `IMAGE_EDIT_BASE_URL` | 图生图端点，默认**留空**（免费档无此能力）。等价的「识图→重绘」见 `/api/file/process` 的 `style` 参数 |
| `IMAGE_PROTOCOL` | `openai`（默认）/ `dashscope` / `liblib`。`liblib` 走星流异步任务：提交拿 `generateUuid`，轮询 `generateStatus` 取图（**5 成功、3 已生图都算成功，6 才是失败；4 审核中继续等**），鉴权为 AccessKey+SecretKey 的 HMAC-SHA1 查询串签名 |
| `LIBLIB_ACCESS_KEY` / `LIBLIB_SECRET_KEY` | 星流开放平台密钥，在 liblib.art 领取试用积分或购买 API 积分后生成。选了 `liblib` 协议但没配齐，调用会直接报配置错误。**SecretKey 里大小写 `I`/小写 `l` 抄错一个字符就返回 401「签名验证失败」** |
| `LIBLIB_TEMPLATE_UUID` | 默认官方 Star-3 Alpha 文生图模板。要还原特定官方画风，应在站内用 Illustrious / NoobAI + LoRA 出图并存成模板，再把模板 UUID 填这里 |
| `LIBLIB_TRANSLATE_PROMPT` | 平台只吃英文提示词，默认 `true` 会把中文描述交给对话模型翻成 booru 标签；翻译失败自动退回原文，不会拖垮整次生图 |
| `LIBLIB_TRANSLATE_BASE_URL` / `_MODEL` / `_API_KEY` | 标签翻译专用快通道（OpenAI 兼容）。主对话若是推理档模型，翻译会吃掉 40 秒以上；填一个轻量模型（如 `Qwen/Qwen2.5-7B-Instruct`）可压到 1–2 秒。留空则退回主对话模型 |
| `IMAGE_QUALITY` | 画质档位，留空不下发。`gpt-image-1` 用 `low`/`medium`/`high`，`dall-e-3` 用 `standard`/`hd`。**GPT-Image 只认 1024x1024 / 1536x1024 / 1024x1536**，代码会按 `IMAGE_SIZE` 的宽高关系自动映射，不会因为尺寸 400 |

> **2026-11-15 实测**：`glm-4.6v-flash` 识图约 1–3 秒、`cogview-3-flash` 生图约 8–11 秒，均正常返回。
> 免费档限制是**账号并发**而不是按次额度，短时间并发会返回 `429/1302`，等几秒重试即可；
> `429/1113` 才是余额/资源包问题。同平台的 `glm-4v-flash` 对当前账号返回 1113，不能直接替换。
> 换到硅基流动或魔搭只需改 `VISION_BASE_URL`、`IMAGE_BASE_URL`、两个模型名和两把 key，清单见 [`.env.example`](.env.example)。

容器方式：

```bash
docker build -t anime-ai:1.0.0 .
docker run -d -p 8094:8094 --env-file .env anime-ai:1.0.0
```

本地想先验证 cloud 配置是否可用（不花云资源）：

```bash
docker compose up -d      # 起 MySQL8 + Redis7 + App，端口 13306 / 16379 / 8094
```

开通顺序、安全组、白名单、验收命令详见 **[docs/华为云迁移部署指南.md](docs/华为云迁移部署指南.md)**。

## 六、健康检查

`GET /api/health`，返回应用、MySQL、Redis 三部分状态：

```json
{
  "status": "UP",
  "app": "anime-ai",
  "profiles": "native-http,cloud",
  "components": {
    "mysql": { "status": "UP", "database": "ykd_anime_ai", "latencyMs": 4 },
    "redis": { "status": "UP", "ping": "PONG", "latencyMs": 2 }
  }
}
```

- MySQL 不可用 → HTTP 503（应用无法服务）
- Redis 不可用 → HTTP 200 + `DEGRADED`（自动降级到内存缓存）

### 检索用量与费用

`GET /api/search/usage`，返回当日检索请求数、缓存命中率、各通道调用次数与估算花费：

```json
{
  "time": "2026-11-15T11:31:49Z",
  "usage": {
    "date": "2026-11-15",
    "requests": 12, "cacheHits": 5, "cacheHitRate": 0.417,
    "totalCalls": 9, "totalCostYuan": 0.324,
    "channels": [
      { "channel": "baidu-ai-search", "calls": 8, "succeeded": 8, "failed": 0,
        "items": 72, "avgLatencyMs": 1729, "unitPriceYuan": 0.036, "costYuan": 0.288 },
      { "channel": "bocha", "calls": 1, "succeeded": 1, "failed": 0,
        "items": 10, "avgLatencyMs": 927, "unitPriceYuan": 0.036, "costYuan": 0.036 }
    ],
    "note": "按目录价 × 尝试次数估算，含失败尝试；以服务商账单为准"
  }
}
```

口径是按官网目录价（元/次）× 尝试次数估算，含失败尝试，只能用于内部成本观察，**不作为账单依据**。
单价与落盘位置在 `application.properties` 的 `search.price.*` / `search.usage-file` 中配置，跨自然日自动汇总并清零。

## 七、用码道（CodeArts 代码智能体）开发本项目

本项目全程使用 **华为云码道 CodeArts 代码智能体** 开发。仓库根目录的 [`AGENTS.md`](AGENTS.md) 是**项目级规则文件**——码道会自动识别并应用，让 AI 遵守本项目的技术栈约束、构建方式与代码规范，不用每次对话重复交代。

`AGENTS.md` 固化了以下内容：

- **技术栈红线**：JDK 21 / Spring Boot 3.5.14 / 端口 8094，不得更改
- **唯一正确的构建命令**：`.\mvnw.cmd -o -DskipTests compile`（配合 `JAVA_HOME` 指向 JDK 21），并说明了为什么**不能用系统 `mvn`**
- **Profile 约定**：`native-http`（本地）与 `native-http,cloud`（云上）的差异与叠加规则
- **九条禁止事项**：不随意改依赖、不写明文密码、不动平行副本、不擅自 git 提交等
- **交付自检标准**：`BUILD SUCCESS` + `/api/health` 的判定口径

五个环节的具体操作脚本、提问模板与截图清单，见 **[docs/码道使用指南.md](docs/码道使用指南.md)**：

| 环节 | 本项目怎么落地 |
| --- | --- |
| 需求理解 | 让码道输出模块结构表、对话调用链、`@Tool` 清单、记忆层设计 |
| 代码生成 | 从"首页加推荐卡片"到"跨三层的新接口"，附 diff 截图 |
| 项目构建 | 码道执行 `mvnw.cmd package`，留存 `BUILD SUCCESS` |
| 问题修复 | 三个现成真实故障（JDK 写死 / Redis 服务路径 / profile 排除），修复前后成对存证 |
| 部署上线 | 上传 jar → 装 JDK → 配环境变量 → 启服务 → `health=UP` → 公网访问 |

## 八、目录结构

```
memory-14/
├── src/main/java/com/example/demo/
│   ├── agent/        工具调用引擎、Agent 执行循环
│   ├── ai/           对话与知识库接口
│   ├── anime/        识番、番剧元数据
│   ├── auth/         登录注册、BCrypt
│   ├── chat/         对话记忆（Redis + MySQL 双层）、会话服务
│   ├── core/         页面路由、文件上传、健康检查、Web 配置
│   ├── ebusiness/    周边商城（商品 / 分类）
│   ├── movie/        追番与提醒
│   ├── vision/       视觉识别链路
│   ├── weather/      天气工具
│   └── ...
├── src/main/resources/
│   ├── application.properties          本地默认配置（native-http）
│   ├── application-cloud.properties    华为云 RDS/DCS 覆盖配置
│   ├── db/anime_schema.sql             建表脚本
│   └── static/                         8 个前端页面
├── docs/                               部署与比赛材料
├── AGENTS.md                           码道项目级规则（技术栈红线 / 构建命令 / 禁止事项）
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

## 九、常见问题

| 现象 | 处理 |
| --- | --- |
| 编译报 Lombok 相关错误 | 用了 JDK 25，改回 21；用 `mvnw` 而非系统 `mvn` |
| 启动报数据库连接失败 | 确认 MySQL 已启动、`.env`/`local-secret.properties` 中密码正确 |
| `Port 8094 was already in use` | 结束残留的 `java.exe` 进程 |
| Redis 连接失败但应用仍在跑 | 正常降级；补 `DCS_PASSWORD` 或启动本地 Redis 即可 |
| 云上访问超时 | 检查 ECS 安全组是否放通 8094、RDS/DCS 是否加入同一 VPC 白名单 |
| 码道生成的代码风格不对 | 确认根目录有 `AGENTS.md`；对话开头补一句「先读 AGENTS.md 再回答」 |

### 9.1 AI 调用失败怎么判断（归因口径）

识图 / 生图 / 对话 / 语音失败时，后端统一返回 `failure` 结构（分类、上游业务码、端点、耗时、traceId、处置建议），
聊天页会把它渲染成「问题定位卡片」，技术详情可展开。判定顺序是：上游业务码 → 上游原文关键词 → HTTP 状态 → 异常类型。

| 上游返回 | 归类 | 真实含义 | 处理 |
| --- | --- | --- | --- |
| 429 + 1302 / 1303 | 触发限流 | 并发或频率超限，**额度并没有用完** | 等 3–5 秒；演示时别连点、别并发批量 |
| 429 + 1304 / 1308 / 1310 | 额度用尽 | 本周期调用次数到顶，会按 `next_flush_time` 重置 | 等重置、换免费模型或升配 |
| 429 + 1113 | 余额不足 | 账户欠费/余额为 0 | 充值，改代码无效 |
| 429 + 1305 / 1312 | 平台过载 | 平台侧访问量过大，与账号无关 | 稍后重试，高峰期更易出现 |
| 401 / 1000–1004 | 鉴权失败 | key 无效、过期，或与端点不是同一平台 | 控制台重新创建 key |
| 400 + 1301 | 内容拦截 | 内容安全策略命中 | 换措辞或换图，重试无效 |
| 400 + 1211 / 1222 | 模型不可用 | 模型代码写错或已下线 | 核对 `IMAGE_MODEL` / `VISION_MODEL` |
| 无 HTTP 响应、耗时≈超时阈值 | 网络超时 | 请求发出但没等到响应 | 查代理；调 `VISION_TIMEOUT_SECONDS` / `IMAGE_TIMEOUT_SECONDS` |
| 连接阶段即失败 | 网络不可达 | DNS / 代理 / 防火墙 | 浏览器打开对应域名自查 |

实测样本（2026-11，免费档 `cogview-3-flash`）：8 个并发生图请求 → 7 个在 **0.3 秒内**返回 `429 / 1302`，1 个 200（11.3 秒）。
所以「秒回 429」是限流，「等很久才失败」才是超时，两者在耗时上就能分开。

免费生图模型（`cogview-3-flash`）按官方定价为 0 元/张，不按 token 计费，也不消耗新用户赠送的 token 额度；
它的限制是**账号维度的并发**，不是「送你多少张、用完为止」。

### 9.2 会话里怎么把错误讲成人话

`failure` 是给排查用的，直接摆给用户就是一串错误码。真正展示的那段文案由 `AiFailureNarrator` 出：

1. **先规则、后模型**：失败瞬间先按「环节 × 分类」拼一句内置文案（`fallback`），立即可读；
   随后（SSE 场景）异步让对话模型把这套事实重写成 2–3 句口语，作为 `narration` 帧补上并替换卡片正文。
2. **不该问模型的时候不问**：鉴权失败、余额不足、额度用尽意味着对话模型自己多半也调不通；
   对话环节本身超时/限流时同理。这两类直接给规则文案，不会白等一个超时。
3. **模型输出要过闸**：出现 `429`、`HTTP`、`token`、`trace` 等词，或长度超限，整段作废回退规则文案，
   宁可少点文采也不让技术词漏到用户面前。
4. **失败不影响主流程**：说明文案的请求超时 8 秒、异常全部静默，任何情况下都有兜底文案。
5. **省 token**：同一「环节 + 分类 + 业务码」的说明缓存 10 分钟，同类错误只花一次调用；
   写人话不需要推理，`NARRATION_DISABLE_THINKING=true` 把耗时从 4–10 秒降到 1–2 秒。

实测（`deepseek-v4-pro`，关思考）：生图限流 2.2s / 71 字，生图超时 2.2s / 95 字，识图参数错误 1.6s / 76 字。

### 9.3 语音合成为什么不只用讯飞

讯飞的 `APIKey` / `APISecret` 必须与「语音合成（流式版）」服务同屏取值，配错即 `401 HMAC signature does not match`；
免费额度还要实名认证。演示现场把功能压在一家凭据上风险太高，因此改成三通道降级：

| 顺序 | 通道 | 密钥 | 说明 |
| --- | --- | --- | --- |
| 1 | 百度翻译发音（默认） | 不需要 | 纯 HTTP GET，单次 ≤90 字自动切段拼接，最稳 |
| 2 | Edge 神经语音 | 不需要 | 音质最好；微软 2024 年后加了 `Sec-MS-GEC` DRM 校验，部分网络直接 403 |
| 3 | 讯飞流式合成 | 需要 | `TTS_PROVIDER=xfyun` 时才作主通道 |

`tts.provider` 决定主通道，`tts.fallback-enabled=false` 可关闭降级。任一家失败日志会写明是哪个通道、什么原因。

### 9.4 文档问答的范围

聊天框可上传 `pdf / docx / txt / md / csv / json / log`（≤10MB）。上传只负责落盘并返回 `/uploads/...`，
真正解析由 `analyzeFile` 工具按需触发：消息里会带上「已上传文件：名称，路径」，模型据此调用工具；
文本超 4000 token 自动先摘要。`xlsx / pptx / doc` 暂不支持，接口会回 `400` 并给出支持清单。

### 9.5 天气为什么有两家

心知天气免费档只覆盖中国大陆城市，查东京 / 大阪会返回 `403 AP010006`，而这正是动漫、旅行助手的高频问法。
因此心知失败（或已知不覆盖）时自动切 `wttr.in`（免密钥、支持中文城市名），并把命中结果记入 6 小时负缓存，
避免每次都先撞一次 403。`WeatherResponse.provider` 会标明本次数据来自哪一家。

## 十、开源协议

[MIT License](LICENSE)（`LICENSE` 中的版权人请替换为实际队伍名称）

---

## 十一、参赛材料与复现说明

本仓库为第十一届华为 ICT 大赛 · 中国创新赛 · **赛题 1** 参赛仓。初赛 / 决赛的全部工作稿集中在
[`docs/参赛材料/`](docs/参赛材料/)：

| 文件 | 内容 |
| --- | --- |
| `00-总览与分工.md` | 四层优化状态、各阶段材料矩阵、责任分工、倒排时间线 |
| `01-初赛-作品信息收集表内容稿.md` | 官方模板1 五项必呈内容的成稿，可直接粘贴 |
| `02-PPT页纲.md` | 作品介绍 PPT 12 页 + 决赛增补 4 页 |
| `03-演示脚本与录屏清单.md` | 主链路逐镜头脚本、截图命名、录屏红线 |
| `04-CodeArts五环节证据采集清单.md` | 资格红线的过程证据采集规范 |
| `05-作品改进说明.md` | 对应规则六·9，声明相对既有项目的改进 |
| `06-量化指标表.md` | 实测口径、数据、待补指标 |
| `07-合规与仓库治理.md` | git 重建记录、凭据轮换清单、第三方许可风险 |
| `08-提交前自检清单.md` | 报名 / 初赛 / 决赛逐项打勾 |
| `量化指标-实测.json` | `tools/benchmark.py` 生成的原始实测数据 |

**一键复跑量化指标**（JDK 21 + 本机 MySQL，Redis 可选）：

```bash
python tools/benchmark.py --build      # 打包计时 + 启动 + 冒烟 + 静态统计
python tools/benchmark.py --no-app    # 只统计静态代码指标
```

**从零复现的口径**：`data/`、`target/`、`*.db`、`generated-open-data.json` 等运行时产物不入库，
分别由 `tools/anime_index.py`、`tools/import_open_knowledge.py`、`docker compose up -d` 与
`.\mvnw.cmd -o -DskipTests package` 再生；数据库结构见 `src/main/resources/db/anime_schema.sql`。
提交前请逐项核对 `docs/参赛材料/08-提交前自检清单.md`。
