# /anime-ai/ 后端部署说明（memory-14）

线上地址：https://sekaisong.com/anime-ai/
后端：Spring Boot 3.5 / Java 21，监听 `127.0.0.1:8094`，由 `sekai-anime.service` 托管。

## 服务器上的目录

| 路径 | 内容 |
|---|---|
| `/opt/sekai-anime/app.jar` | 后端 jar（约 227MB） |
| `/opt/sekai-anime/data/` | 数据目录（含 `clip-model/vision_model.onnx`，约 336MB） |
| `/opt/sekai-anime/uploads/` | 运行时上传目录（映射 `/uploads/**`） |
| `/opt/sekai-anime/rag_knowledge.sqlite` | 启动时自动创建的 RAG 向量库 |
| `/etc/sekai-anime/local-secret.properties` | 密钥与数据库凭据（`600 root:sekai`） |
| `/etc/systemd/system/sekai-anime.service` | 服务单元 |

## 数据库

- 库：`ykd_anime_ai`（utf8mb4），账号 `anime_ai`@`127.0.0.1`
- 表由 `spring.jpa.hibernate.ddl-auto=update` 自动创建，共 8 张：
  `users`、`conversations`、`messages`、`products`、`categories`、`reminder`、
  `anime_character_profile`、`anime_series_profile`
- 不需要导入 `db/anime_schema.sql`（那是 SQLite 语法）

## 密钥清单

`local-secret.properties` 需要这 11 个键：

```
MYSQL_USERNAME / MYSQL_PASSWORD
DEEPSEEK_API_KEY
DASHSCOPE_API_KEY / DASHSCOPE_COMPATIBLE_BASE_URL / DASHSCOPE_VISION_MODEL
WEATHER_API_KEY
AMAP_API_KEY
XUNFEI_TTS_APP_ID / XUNFEI_TTS_API_KEY / XUNFEI_TTS_API_SECRET
```

源文件在本地 `memory-14/local-secret.properties`（已被 .gitignore 忽略）。
`MYSQL_*` 为服务器上新建的专用账号，**不要**用本地那份覆盖。

## 从零重建的步骤

```bash
# 1. 目录与用户
mkdir -p /opt/sekai-anime/{data,uploads} /etc/sekai-anime
chown -R sekai:sekai /opt/sekai-anime

# 2. 上传产物（本地执行）
scp target/anime-ai-1.0.0-SNAPSHOT.jar root@<host>:/opt/sekai-anime/app.jar
tar cf - -C data . | ssh root@<host> "tar xf - -C /opt/sekai-anime/data"

# 3. 密钥（本地生成不含 MYSQL_* 的副本后上传合并）
grep -vE '^MYSQL_(USERNAME|PASSWORD)=' local-secret.properties > /tmp/secrets-extra.properties
scp /tmp/secrets-extra.properties root@<host>:/tmp/
ssh root@<host> "cat /tmp/secrets-extra.properties >> /etc/sekai-anime/local-secret.properties && rm -f /tmp/secrets-extra.properties"
chmod 600 /etc/sekai-anime/local-secret.properties

# 4. 数据库
mysql -u root -e "CREATE DATABASE IF NOT EXISTS ykd_anime_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
# 账号密码写入 /etc/sekai-anime/local-secret.properties 的 MYSQL_* 两个键

# 5. 服务
cp sekai-anime.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now sekai-anime

# 6. nginx：把 nginx-anime-api.snippet.conf 插入 443 server 块
nginx -t && systemctl reload nginx
```

## 验证

```bash
# 后端存活
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8094/api/auth/me   # 期望 200

# 线上真实对话（返回 SSE）
curl -N -X POST https://sekaisong.com/api/ai/chat/stream \
  -H 'Content-Type: application/json' \
  -d '{"message":"你好","conversationId":"probe","assistant":"anime"}'
```

## 已知限制

| 项 | 状态 |
|---|---|
| 综合伙伴 / 绿意管家 | 可用（走 `/api/ai`，DeepSeek） |
| 远行向导 | 可用（走 `/api/travel` → `sekai-travel` 8096，匿名会话身份，见下节） |
| 语音输入 / 输出 | 无 HTTP 端点、前端无录音与播放入口；`DashScopeAsrService`、`XfTtsService` 已装配但无人调用 |
| 图像生成 / 编辑 | 仅 ykd-7 侧具备（`generate_image` 等工具），memory-14 未接线 |
| RAG 知识库 | 空库（0 vectors）；本地 embedding 模型路径默认是 Windows 路径，已降级 |
| 本地角色索引 | 未构建（日志提示需 `tools/setup_anime_index.ps1`） |
| `/uploads/` | 未走 nginx 代理（音乐站对该路径有独立鉴权），文件类工具产物可能无法直接访问 |
| 内存 | 三个 Java 服务合计约 660MB；服务器 1.6GB + 2GB swap，实测有 swap 换入 |

## 回滚

```bash
systemctl disable --now sekai-anime     # 停服务
# nginx：恢复 /var/backups/sekai-services/sekai-https.conf.bak-<ts>
nginx -t && systemctl reload nginx
```

静态页仍可由 nginx 直接服务，停掉后端后 `/anime-ai/` 页面照常打开，只是聊天不可用。

---

## 远行向导（ykd-7）

第三个助手不是 memory-14 自己的逻辑，而是一个独立 Spring Boot 应用（`claw-1.0.0.jar`，
源码 `memory-14/integrations/ykd-7`）。链路：

```
浏览器 /api/travel/*  →  nginx  →  8094 memory-14 网关  →  8096 ykd-7 /api/sekai/*
```

### 服务

| 项 | 值 |
|---|---|
| 单元 | `/etc/systemd/system/sekai-travel.service`（模板见 `server/patch/`） |
| 程序 | `/opt/sekai-travel/app.jar`（170MB，sha256 与本地 `integrations/ykd-7/target/claw-1.0.0.jar` 一致） |
| 监听 | `127.0.0.1:8096`（profile `sekai`，`app.cli.enabled=false`、`webui.enabled=false`） |
| 堆 | `-Xmx288m`，实测 RSS ≈ 335MB |
| 数据库 | MySQL `ykd_travel_ai`，专用账号 `travel_ai`，`ddl-auto=update` 自动建表（14 张） |
| 密钥 | `EnvironmentFile` 叠加 `/etc/sekai-anime/local-secret.properties` + `/etc/sekai-travel/env`（后者仅 MYSQL_USERNAME/PASSWORD，覆盖前者） |
| 日志 | `journalctl -u sekai-travel` |

### 网关补丁

`/api/travel` 原本要求 `session.user`，匿名访客必 401。补丁让登录用户走账号身份、
未登录走会话级匿名 ID。编译与替换步骤、两个必踩的坑见 **`server/patch/README.md`**。

### 验收命令

```bash
systemctl is-active sekai-travel
curl -s http://127.0.0.1:8096/api/sekai/health
curl -N -X POST https://sekaisong.com/api/travel/chat/stream \
  -H 'Content-Type: application/json' \
  -d '{"assistant":"travel","conversationId":"probe","message":"一句话介绍你自己"}'
curl -s "https://sekaisong.com/api/travel/reminders/pending?assistant=travel&conversationId=probe"
```

### 该后端自带的多模态工具

`analyze_image`、`ocr_extract`、`recognize_speech`、`speak_text`、`generate_image`、
`generate_video`、`classify_subject`。也就是说旅行助手在**模型层**比另外两个更完整，
缺的只是前端录音/播放入口。

### 回滚

```bash
systemctl disable --now sekai-travel
cp /var/backups/sekai-services/app.jar.bak-<ts> /opt/sekai-anime/app.jar && systemctl restart sekai-anime
```

### 已知限制

- `flyai.executable` 指向 `node_modules/.bin/flyai`（Windows CLI），Linux 上不存在，
  酒店/机票/火车票检索会降级；需要时 `npm i -g @fly-ai/flyai-cli` 并配 `FLYAI_API_KEY`。
- 内存：`sekai-anime` 401MB + `sekai-travel` 335MB + song/fortune 55MB ≈ 790MB，
  服务器 1.6GB + 2GB swap，实测 swap 已用约 600MB。再加 Java 服务前先评估。
