# 持续重做执行中

用户要求剩余262张全部完成后才停止。角色必须动漫感丰富，禁止无关真实人物脸；保持角色发型、眼睛、服装和标志道具。仅使用本机推理。

- 当前唯一成品清单：`quality-redo/accepted.json`，数量实时以文件为准。旧fresh批次不算成品。
- 逐卡原创分镜：`quality-redo/briefs.json`；两种独立构图，每候选原生1536×2304、12步，逐张视觉选片。
- 执行工具：`quality_jobs.py submit --ids ...`；`status`同步真实历史和耗时；`sheet --ids ...`制作候选比较。
- 只有明确逐张视觉复核后才运行`accept --ids ... --variant ... --review ...`。工具核验每卡实际生成总耗时至少300秒、分辨率和交付SHA-256，并阻止已退回候选交付。
- 正式归档沿用旧版文件夹和已有同名文件的旧编号。替换旧JPG前先备份到`quality-redo/backups/replaced-old-layout`，复制校验成功后才移出旧JPG，避免新旧文件同时混在成品分类中。
- 名称不熟悉的角色核对官方设定；来源和参考保存在`quality-redo/identity-research-links.json`及`official-identity`，只用于外观辨识，不照搬旧构图。
- 上述目标仍在执行，未宣称全量完成。

# 卡牌重新生成工作记录

## 质量重做与正式交付（2026-12-02）

- 用户否定上一批统一画风和动作，旧 `fresh-status.json` 全批不作为正式交付依据，索引见 `quality-redo/rejected-fresh-batch.json`。两个旧批量进程已停止。
- 每卡至少投入5分钟进行独立构图、候选比较、细节生成和视觉检查；不以等待时间或采样步数代替质量。
- 先对横版105张做跨目录抽样；参考其材质、明暗、叙事和不同绘画方式，不照搬旧图的横幅构图。
- 白庭双生：三种构图、一次高分辨率细化均保留为候选；细化版明暗变平，不采用。最终选用原生1536×2304、12步、DetailSlider 0.65的独立重画。
- 本轮4张已交付：白庭双生·终幕、粉樱星轨·弥音、浊心斯卡蒂·深海夜宴、澄湖栈桥的余晖；其余262张尚未重做完成。粉樱钢琴候选因手部反射不自然而退回，采用天文台第二版。
- 已验收、已导出的记录仅见 `quality-redo/accepted.json`。首张已复制至“世界决斗卡牌/角色/7星/SSR”及“krea2/竖版”，并核验SHA-256一致。
- 正式分类沿用旧版类型/星级/稀有度；13项现存同名旧图的分类均与manifest一致。无同名旧文件的项目使用manifest中的旧配置。完整映射见 `quality-redo/old-layout-export-map.json`。
- 后续采用逐卡撰写的工作流，不启动未经逐张视觉复核的全量导出。候选工作流、生成状态和退回原因保存于 `quality-redo`。

## 此前方向（2026-12-01）

用户已改为本机按卡名全新生成，不再使用旧图、参考扩图或主体像素保留。

- 实际当前 manifest.json 有266项；下方历史记录中的326不代表当前批量数量。
- 新入口：`python generate_fresh.py`，默认顺序处理当前清单，支持已完成项目断点跳过。
- `python generate_fresh.py --prepare-only` 仅准备清单和工作流；`--limit 1` 验证首张。
- 新清单：fresh-manifest.json，逐卡保留原名、编号、种子和分类，按角色、事件、风景区分构图指令。
- 工作流：workflow_fresh_api.json，Krea2 Turbo FP8 + Qwen3VL + Qwen Image VAE，1024×1536、8步、CFG 1、Euler/simple；沿用 local-recipe-api.json 的绘画提示词尾缀。
- 新输出：`F:/Sekai_Development_Tools/ComfyUI/ComfyUI/output/sekai_fresh`；执行状态：fresh-status.json。
- 新图先独立保存，视觉复核状态单独记录；不自动替换游戏资产。
- 本次恢复：发现原批次106张完成、1张中断失败，从 `picture_ex_075` 继续；运行日志为 `fresh-resume.log` / `fresh-resume.err.log`。
- 去除全部卡牌共用的低机位、伸手与冷色限制，为后续已知角色增加外观及场景锚点。已生成项目不会因提示词更新而自动重跑。
- 质量复核：`picture_ex_074` 角色辨识和场景不足，需重做；新 `picture_ex_075` 已有晓袍、轮回眼和村落场景，但面部穿孔及护额仍有偏差，精细度尚不能认定达到横版参考。`complete` 只代表文件生成成功，不代表视觉验收通过。

以下为已被最新方向取代的历史试验记录。

## 当前范围

- 原卡图：已从旧版 JAR 找回全部326张，保存在 reference-originals，映射见 reference-map.json。
- 当前方向：使用每张原图自身的角色、构图要素和画风，不新增角色或统一成新画风。
- 输出目标：1024×1536（2:3）；先保留原图主体，仅生成需要扩展的画布区域。原图只进行等比例近似像素对齐缩放，主体不由文生图重画。
- 正式输出：尚未批量导出或恢复进游戏，现有42张有效卡牌未被替换。

## 实际试验

1. 纯文字原创样张：1张，方向已被用户否定，不采用；状态保存在 generation-status-rejected-text-only.json。
2. 整体原图参考重绘：water_008_original_v1，出现笔触简化与额外文字，不采用。
3. 保留主体、生成边缘：water_008_00001_，1024×1536，主体中心区域与等比例原图的RGB平均绝对差约0.87/255；边缘仍需人工视觉复核，未宣称成品。
4. 原生Krea2 LoRA训练试验：两次失败，无检查点。首次在检查点重计算中原生Aborted；关闭动态显存/异步卸载并降低分辨率后发生Windows访问冲突。配置与结果见 workflow_train_* 和 training-result.json。

## 可执行来源

- generate.py：本机ComfyUI API客户端，使用 workflow_preserve_outpaint_api.json 和 manifest.json；不会使用纯文生图批量新增角色。
- 单张样例：`python generate.py --ids water_008`
- 样例验收后才导出：`python generate.py --ids water_008 --export`
- 已保存样例不会重复生成；支持断点继续。`--limit` 与 `--start` 用于分批，但尚未启动全量批次。
- `--export`会复制到manifest指定的krea2/竖版及世界决斗卡牌/类型/星级/稀有度目录，不改游戏数据库。
- 当前本机推理服务：http://127.0.0.1:8188。

## 训练待解决

现有本机传统训练脚本实际是SDXL训练器，不能把其LoRA混称为Krea2 LoRA。ComfyUI原生训练节点可以接受测试工作流，但当前两次实际执行均崩溃。官方工作路线是RAW训练、Turbo推理；本次测试用的是本机已有Turbo FP8，因此不能把失败归结为单一原因，需单独修复和验证训练环境。
官方说明：https://github.com/Comfy-Org/docs/blob/main/changelog/index.mdx

用户已选择：先补原图参考扩图资源，训练暂缓。批量范围326张，完成后同时导出至krea2/竖版及世界决斗卡牌分类目录。主体像素保留误差会逐图核验。

图片重新生成、改比例或学习原图风格本身不构成版权授权，也没有作出不侵权保证。
