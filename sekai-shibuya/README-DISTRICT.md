# Sekai 小型项目街区

在线：https://sekaisong.com/sekai/?v=district2

当前开放四个已上线项目：音乐空间 /home；灵感伙伴签 /fortune/；识番 AI /anime-ai/；心光 /heartlight/。原「伙伴冒险」/nexus/ 仍保留可访问，街区入口已指向新应用。四位店员靠近交谈后进入。雷姆、拉姆可供玩家选择。

只载入四栋裁切并重新编排的小楼，模型共约 6.3 MiB；当前站点资源共约 7.1 MiB。当前页面不请求 /sekai/city/ 的大规模城市瓦片、航拍或高程资源。四栋楼增加不同门面、招牌、窗框、百叶、阳台和店铺陈设。角色与店员没有新增空项目。

活动范围为短街与中央支路，最长约 44 米。四个街道出口有实体围挡和告示；尝试越界时显示暂未开放提示。移动、俯瞰和返回位置均受范围限制。

## 后续加入项目

1. 项目真实上线后，核对其访问路径。
2. 在 district-layout.mjs 的 PLACES 加入项目、店员、模型与小店位置；将对应 GLB 放到 public/district/models。
3. 从一个封闭支路延伸新街段，再更新 withinDistrict 的开放范围与 GATES 围挡位置。同步补充 district-world.mjs 的相应街段。
4. 保持 test-district.mjs 的新入口可达与边界测试通过，然后运行 npm run build、npm test 并部署。

项目新增不是当前网页自动发现服务器进程；新增街段在导入项目时配置并发布。

## 文件与验证

district-layout.mjs：当前项目、店员、边界与扩展口。
district-world.mjs：地面、门面、街道细节和围挡。
district-engine.mjs：四栋模型的实际加载、招牌材质与镜头避让。
make-district-assets.py：从官方素材提取四栋建筑的可复现制作脚本。

验证：npm run build；npm test；四栋 GLB 使用真实 Three.js 解析器检查；四位店员的路径可达检查与封闭边界检查；十个线上文件 SHA-256 校验；四个项目路由正常。未控制浏览器，未实测设备帧率。

原始大城市数据保留作后续素材，没有被删除；当前入口不加载它们。
部署位置 /var/www/sekai。改版前备份 /var/backups/sekai-doors/before-compact-district-20261030-191118。


## 2026-11-13 街区更新

- 「伙伴冒险」店铺替换为 memory-14 `SekaiAI · 动漫智能助手` 门面，入口 `/anime-ai/`。
- `/anime-ai/` 托管 memory-14 的整套前端静态页（本仓库 `landing/anime-ai/`，24 个文件、约 14MB）：入口为 `assistants.html`（`SekaiAI · 选择你的助手`，夜空流星 + 综合伙伴 / 绿意管家 / 远行向导三张卡片），并保留 `chat.html`、`login.html`、`register.html`、`home.html`、`shop.html`、`shop-publish.html` 及 `css/`、`js/`、`assets/`。
- 相对上游源文件只做三类最小改写：绝对资源路径加 `/anime-ai` 前缀、页面跳转改到本地静态页、去掉 `/api/auth/me` 登录跳转（静态版直接以"访客"展示）；`css`/`js`/`assets` 中 14 个文件与源文件字节完全一致。
- 原 `/nexus/` 伙伴冒险静态游戏保持线上可访问，未删除、未覆盖。
- 完整 Spring Boot 后端（AI 聊天 / 识番 / RAG）已于 2026-11-13 上线：`sekai-anime.service` 运行在 `127.0.0.1:8094`，nginx 将 `/api/ai|travel|auth|shop|reminders|basic|file` 七个前缀代理过去。综合伙伴与绿意管家可正常对话；远行向导因上游 8096 未部署仍返回 401。部署与重建步骤见 `server/README.md`。
- 发布：`bash deploy.sh deploy-landing`（整目录 tar 上传 → 暂存校验 → `.new-<ts>` 原子切换，旧版留 `.old-<ts>`；同时校验 nginx 路由）；`bash deploy.sh build` 与 `bash deploy.sh deploy` 发布街区更新；两者均可回滚。
- `geo.mjs` / `city.mjs` 属于旧版涩谷大城市场景（保留历史项目数据），线上当前入口只使用 `district-layout.mjs`，故未改动。

## 2026-11-13 远行向导接通

- `ykd-7`（`claw-1.0.0.jar`）已部署为 `sekai-travel.service`，监听 `127.0.0.1:8096`，profile `sekai`，库 `ykd_travel_ai`（账号 `travel_ai`）。
- `memory-14` 的 `/api/travel` 网关打了补丁：登录用户用账号身份，未登录用会话级 `anon:<sessionId>`，不再一律 401。补丁源码与编译步骤见 `server/patch/README.md`。
- 链路：`/api/travel/*` → nginx → 8094 网关 → 8096 `/api/sekai/*`。
- 实测：文本 2.5s、识图 6.5s、提醒轮询 200；另外两个助手回归正常。
- 该后端自带 `analyze_image / ocr_extract / recognize_speech / speak_text / generate_image / generate_video` 工具，语音与生成能力在模型层已具备，缺前端入口。
