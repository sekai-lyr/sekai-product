# 三个助手的独立参考资料库

会话历史用于偏好与上下文记忆，不作为参考资料入库。除 15 条人工整理的基础摘要外，另有三批公开语料，并有一份可选的动漫剧情补充：

| 助手 | 基础摘要 | 公开语料 | 可选补充 |
| --- | --- | --- | --- |
| 天空放映室 | 5 条 | 41,537 条作品元数据 | AniList 剧情与评分（按热度取前 1,000 部） |
| 绿意管家 | 5 条 | 980 条物种护理资料 | 30 条症状排查与常见物种（本项目手写） |
| 远行向导 | 5 条 | 4,042 篇中文维基导游 | — |

批量数据保留来源、许可和导入日期，标记为 `community-import`，**未逐条核验**。动漫主要是片名、别名、标签、集数、时长、季度、制作公司，**不含完整剧情**；植物库不等于专业宠物诊疗库；维基导游是社区指南，可能过期。

手写的 30 条植物条目（`src/main/resources/knowledge/plant/symptoms.json`）覆盖黄叶、烂根、化水、黑斑病、白粉病、红蜘蛛、介壳虫、肥害、晒伤、换盆缓苗等排查路径，以及宠物误食处置原则和铜钱草、茶花、绣球、月季、多肉、香草等常见物种。它们是通用园艺共识的整理，`reviewStatus` 为 `manual`，不含药剂剂量。

## 批量数据与更新

```bash
python tools/import_open_knowledge.py                  # 复用本地缓存，重建三个语料文件
python tools/import_open_knowledge.py --only travel    # 只重建某个域
python tools/import_open_knowledge.py --refresh        # 忽略缓存，重新下载快照（升级数据时用）
python tools/enrich_anime_anilist.py --limit 1000      # 可选：抓 AniList 剧情与评分
```

生成文件位于各域的 `generated-open-data.json`，服务重启后加载。脚本只替换这个文件，不修改手写资料。原始下载在 `data/knowledge-downloads` 缓存；`knowledge/import-manifest.json` 记录条目数、大小、原始 URL 与 SHA-256。缓存及生成文件不提交 Git，迁移环境后需重新运行导入脚本。

**旅行正文统一转简体**：维基导游相当一部分条目用繁体书写，简体问句会一个字面都匹配不上，因此导入时用 `zhconv` 折叠为简体（`pip install zhconv`，缺失时脚本降级为不转换并告警）。清理后只剩小节标题、正文不足 60 字的占位页不入库，共剔除 184 篇。标题之外还收录小节标题与列表项名称作为关键词，否则「大三巴牌坊」这类实体只能靠正文片段碰运气。

**动漫剧情补充**：`tools/enrich_anime_anilist.py` 按热度取前 N 部，抓取 AniList 的简介与用户评分，写入 `knowledge/anime/synopsis.json`（不提交 Git）。装载时会按标题把它并进同名的元数据条目，避免同一部作品以「元数据」和「剧情简介」两条身份同时占榜。删掉这个文件即退回纯元数据检索。简介是英文原文，回答时由模型转述为中文；动漫域注入预算放宽到 2,600 字，让简介随元数据一起进入上下文。若网络可达 `api.bgm.tv`，可再跑 `python tools/enrich_anime_bangumi.py --limit 1000` 抓 Bangumi 的**中文**条目（中文名/评分/中文简介），产出 `knowledge/anime/bangumi.json`（不提交 Git），填补英文简介缺口。

**时效**：动漫采用固定的 `2026-27` 发布快照；植物及旅行 URL 取下载时版本；AniList 补充带抓取日期。重复运行默认复用本地缓存，**不会自动更新联网数据**。升级时先 `--refresh`（或更新脚本中的发布 URL），再重新生成并重启。导入过程中不调用 LLM 或付费 embedding。

## 许可与商用

每条资料都带 `license` 字段：

- anime-offline-database：ODbL 1.0 + DbCL 1.0，派生数据保留署名、许可和同方式共享要求；未下载或再发布封面图片。
- Plantfolio：**CC BY-NC-SA 4.0，仅非商业使用**。商业部署前把 `KNOWLEDGE_BLOCKED_LICENSES` 设为 `CC-BY-NC-SA-4.0`，装载阶段会整批剔除这 980 条，其余资料不受影响。不能把 GitHub 公开等同于任意商用。
- 中文维基导游：CC BY-SA 4.0，保留修订链接、作者历史及许可；清理维基标记，正文转简体。
- AniList 补充：按 AniList API 条款仅供非商业使用，`license` 记为 `AniList-API-TOS`，同样可被上面的开关剔除。
- 手写摘要（15 + 30 条）：本项目整理，不设 `license` 限制。

详细来源比较见 `GITHUB_RESEARCH.md`。各数据源保留独立归属和许可，不改变其他项目代码的许可证。

## 资料位置与检索

| 助手 | 随应用打包的基础资料 | 本地追加目录 |
| --- | --- | --- |
| 天空放映室 | `src/main/resources/knowledge/anime/references.json` | `knowledge/anime/*.json` |
| 绿意管家 | `src/main/resources/knowledge/plant/references.json` + `symptoms.json` | `knowledge/plant/*.json` |
| 远行向导 | `src/main/resources/knowledge/travel/references.json` | `knowledge/travel/*.json` |

三个域都在进程内检索，不需要 conversationId、聊天记录或远端 embedding。`GET /api/ai/knowledge` 查看条目数；`GET /api/ai/knowledge/search?assistant=anime&query=芙莉莲` 检查命中条目与打分依据。

召回规则（`AssistantKnowledgeService`）：

1. 问句与索引都先做**简繁折叠**（`src/main/resources/knowledge/simplified-fold.tsv`，3,399 个单字映射），所以「台北」能查到「臺北」。
2. **标题命中** +100；**关键词双向命中**：关键词出现在问句里，或问句里的词被某条关键词包含（+12 / +6）。后者解决「芙莉莲」这类简称——中文全名是关键词，但用户只说其中一段。
3. **中文二字片段覆盖度**参与打分与阈值，避免长文档靠零散字面蒙到高分；首条为标题级强命中时，把远低于首条的条目当噪声丢弃。
4. 取前 3 条注入，**每篇按段落节选，上限 1,200 字，整段上下文不超过 3,800 字**——维基导游最长一篇七万字符，整篇塞进去会直接吃掉提示词预算。

打分表示文本匹配程度，不是事实可信度或向量相似度。离线模式不消耗远端额度，但不具备完整语义检索能力。

**语义重排（可选）**：`KNOWLEDGE_SEMANTIC_ENABLED=true` 时，用本地 bge-small-zh 对词法前 12 条候选重排（六成语义四成词法）。只对候选算向量、不做全库向量化；模型文件缺失时自动退回纯词法，不报错也不阻塞回答。默认关闭。

## 追加资料

在相应的本地目录添加 UTF-8 JSON 数组文件，重启对应服务即可加载，无需修改 Java 或重新打包：

```json
[
  {
    "id": "unique-document-id",
    "title": "资料标题",
    "keywords": ["中文关键词", "常用别名"],
    "content": "根据原始来源整理的简短摘要，不要放入聊天记录或虚构事实。",
    "source": "https://原始来源页面",
    "verifiedOn": "2026-11-15",
    "license": "可选，例如 CC-BY-NC-SA-4.0"
  }
]
```

动漫和植物的本地同 id 资料覆盖打包条目。删除本地旅行文件不会自动删除已入库资料。避免静默删除已有数据。

基础资料不包含天气、余票、价格、营业时间、上映日程等实时信息，这些仍须调用实时工具。宠物急症、药物或中毒处理仍需可靠实时来源及兽医指导。来源网页可能更新，资料维护者应定期复核并更新 verifiedOn。

初始来源：动漫作品官网与发行方；ASPCA、加州大学 IPM、马里兰大学推广资料、RHS 园艺建议；UNESCO 世界遗产中心。具体链接保存在各条目的 source 字段，不复制整篇原文。
