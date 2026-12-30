# GitHub RAG 数据规模调查（2026-11-13）

没有统一的“RAG 资料库应有多少条”。文档、分块、实体、POI、问答题是不同单位，不能相加后当作同一种规模。

| 项目 | 公开规模 | 单位与用途 | 本项目处理 |
| --- | --- | --- | --- |
| [anime-offline-database](https://github.com/manami-project/anime-offline-database) | 41,537 | 动画作品元数据条目，2026-27 快照 | 已转换全部条目；ODbL 1.0 + DbCL 1.0 |
| [Plantfolio common plants](https://github.com/Luminoid/plantfolio-common-plants) | 实际文件 980；仓库部分旧说明仍写 952 | 植物护理记录，有简体中文 | 已转换 980 条；CC BY-NC-SA 4.0，仅本机非商业测试 |
| [TP-RAG](https://github.com/usail-hkust/TP-RAG) | 85,575 个 POI，18,784 条轨迹，2,348 个查询 | 旅游规划基准，并非同数量的旅行说明文档 | 未直接导入；主要数据在 Google Drive，先核验使用条件与字段 |
| [EnterpriseRAG-Bench](https://github.com/onyx-dot-app/EnterpriseRAG-Bench) | 略超 500,000 篇文档，500 道问题 | 模拟企业内部资料的评测语料 | 仅规模参考，领域不适合本项目 |
| [DPR](https://github.com/facebookresearch/DPR) | 约 21,000,000 个 passages | Wikipedia 切分后的检索段落，不是 2100 万篇文章 | 仅规模参考，未下载 |
| [中文维基导游官方快照](https://dumps.wikimedia.org/zhwikivoyage/latest/) | 下载快照含 5,602 个非重定向主空间页面；清理后保留 4,226 篇有正文指南 | 中文旅行知识，有目的地及旅行主题 | 已转换，随后按 1200 字符与 150 字符重叠分块 |

TP-RAG 规模来自作者论文：[TP-RAG（EMNLP 2025）](https://arxiv.org/abs/2504.08694)。动漫、植物和维基导游的导入数量由实际文件计数，详见 `import-manifest.json`，不使用 GitHub Stars 推算资料规模。

当前阶段总计：41,537 + 980 + 4,226 + 15 = **46,758 条/篇参考资料**。不把动漫别名、跨网站 ID、问题题目或重复分块虚增成独立资料。

现阶段使用离线文本检索；规模扩大不等于已经具备完整语义召回。后续向十万至百万分块扩展，应以测试问题的命中率、引用准确性与延迟决定是否加入全文索引、向量混合检索和重排，而不是先下载无关百科凑数。

已核对的许可链接：

- [动漫数据库许可](https://github.com/manami-project/anime-offline-database/blob/2026-27/LICENSE)
- [Plantfolio 数据许可](https://github.com/Luminoid/plantfolio-common-plants/blob/main/LICENSE)
- [维基导游再利用说明](https://en.wikivoyage.org/wiki/Wikivoyage:How_to_re-use_Wikivoyage_guides)

社区快照不是实时工具：票价、余票、营业时间、天气、签证政策与动漫排期需在线核实。植物毒性和用药问题不能仅依赖社区整理数据。
