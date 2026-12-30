# 全卡池结算对象与特效对象审查

审查日期：2026-12-09。

## 第二轮：从对象记录追到最终绘制坐标

上一轮的对象记录核验没有覆盖到主图集实际落点；本轮确认并修复了图集位置与目标参数脱节的问题。

| 新发现 | 修复 |
|---|---|
| 图集仅在 attack 阶段采用目标位置，spell/trap 仍画在发动位置 | spell/trap 与 attack 都采用实际目标坐标，summon/destroy 保持原来源坐标 |
| 无图集的魔法／陷阱粒子最后回到来源附近 | 最后一帧抵达实际目标 |
| 图集加载期间 DOM 刷新，读取到新卡坐标 | 发动时立即保存来源和目标坐标，再等待图集解码 |
| 已离场卡找不到元素，默认回退到第一个怪兽槽 | 无实例且无明确到达槽位时不生成错误锚点；新进场卡仍允许明确索引 |
| 无效侦察仍添加手牌特效；观星已排序或心理博弈展示没有落点 | 依据成功结算与实际区域存在性添加展示对象，失败不添加 |
| 盖放动画用最后一个有卡槽而非本张卡 | 按 instanceId 定位本张卡的槽位 |

本轮核验：

- 5,772 次真实效果处理器核验同时拒绝遗漏与额外卡牌／LP／卡组对象；0 失败。
- 当前登记的 368 套图集 × 5 个阶段 × 常规／减弱动画，合计 3,680 次实际样式坐标断言；全部通过。场景函数实际创建 DOM 节点，检查图集节点 left/top；没有启动浏览器。
- 无图集魔法／陷阱常规与减弱动画的最终关键帧、异步图集等待后的目标坐标：5 项测试通过。
- 扩展回归共 138 项，133 通过、5 失败。三项涉及规则卡无专属阶段、同名规则卡档案引用；两项涉及陷阱图集结界颜色与素材透明规范。这些不等于目标核验失败，但仍是未通过项目，未修改图片或放宽断言。详情见 effect-visual-final-regression.log。
- 8091 返回的 9 个运行时文件 HTTP 200，逐字节匹配源码；布局和图集保护 7/7 通过。

边界：程序化坐标与节点断言不代表逐帧视觉观感验收，也不证明无限对局状态组合。890 张规则卡仍单列为无独立定向动画，不能将其声称为已完成专属演出审查。

## 结果与范围

卡池共 1,258 张：218 张怪兽、105 张魔法、45 张陷阱具有独立效果，共 481 条效果定义、89 种效果／主题动作。双方座位、自动／指定目标、六组固定随机数共运行 5,772 次真实效果处理器；独立比对 LP、场上卡牌状态与区域移动，未发现遗漏的动画对象，所有效果至少在正向场景中产生实际对象记录。六组随机数涵盖硬币两面与骰子 1–6。

890 张规则卡不含独立 effects，走持续规则与独立规则槽逻辑，原本没有逐对象命中特效，已在 JSON 中逐张列出。它们不计入上述“动画对象核验通过”的 368 张卡。规则对魔法目标的改向发生在结算记录之前，动画使用改向后的实际结果。

这是处理器、控制器和 DOM 节点的程序化核验，未操作浏览器，也未逐帧观看现有动画；有限场景不能证明所有对局组合。独立效果的费用与发动合法性由既有引擎测试负责，本矩阵直接执行真实处理器以覆盖每条定义。

## 确认的问题与修复

| 问题 | 修复后的行为 |
|---|---|
| 依赖效果名称和第一只怪兽猜目标 | 记录实际结算前后受影响的卡、玩家与区域 |
| 复合效果只表现第一段 | 伤害、恢复、抽牌、回收、状态变化分别落在实际对象上 |
| 状态、辅助和随机动作落在发动卡／战场中央 | 使用本次实际改变的对象；硬币／骰子按真实结果显示 |
| 战斗陷阱给自身槽位播放增益 | 强化本次守方，破坏与封锁命中本次实际攻击者 |
| 亡语回退到最后一个己方／第一个敌方槽位 | 删除这些错误回退；使用实际亡语结算记录 |
| 目标离场或刷新后丢失坐标 | 结算前保存原目标坐标；进场与转移使用实际区域 |
| 未触发、条件不满足或无变化时仍显示命中 | 不生成没有实际结果的对象特效 |
| 新旧入口重复播放、旧发动目标残留 | 按发动批次保存记录，同一记录仅播放一次 |
| 联机从最终快照再次猜目标 | 发送无 DOM 的对象记录；接收端翻转座位并保存本地坐标 |
| 周期伤害缺少玩家目标信息 | 明确传入状态持有者，命中其 LP，状态来源仍可显示提示 |

现有专属演出保留，并将主演出落点连接到实际对象；多个对象的独立命中由结算记录逐个展示。卡图与冻结布局未修改。

## 验证

- 全效果矩阵：5,772 / 5,772，无遗漏对象；详见 effect-visual-target-audit.json 的逐卡逐效果记录。
- 上一轮目标／控制器／状态／联机／动画／盖放魔法回归：106 / 106；本轮扩展结果见第二轮段落。
- 布局与图集保护：7 / 7。
- JavaScript 语法检查通过。
- 规则相关回归：1,839 项，1,821 通过、18 失败。关闭本次新增的效果观察器后，同样 18 个项目失败；没有将它们计为本次通过，失败详情保存在 effect-visual-rule-regression.log 与 effect-visual-rule-without-observers.log。
- 8091 端口监听，九个运行时文件 HTTP 200，返回内容与源码逐字节一致；哈希保存在 effect-visual-service-verification.json。仅核对文件加载，未进行浏览器运行时视觉验收。

复现命令（仓库 SekaiGame 目录）：

```powershell
node scripts/audit-effect-visual-targets.mjs
node --test src/test/js/effect-visual-receipts.test.js src/test/js/effect-targets.test.js
node tools/verify-duel-layout-invariants.mjs
```

## 效果种类覆盖

| 效果／动作 | 效果定义数 | 双方及随机分支检查数 |
|---|---:|---:|
| additionalNormalSummon | 1 | 12 |
| banishEnemyGraveyard | 1 | 12 |
| buffAllAlliesAttack | 1 | 12 |
| buffAllyOnDestroy | 1 | 12 |
| buffSelfAttack | 3 | 36 |
| buffSelfDefense | 2 | 24 |
| cannotAttack | 2 | 24 |
| conditionalBuff | 1 | 12 |
| counterAndDamage | 1 | 12 |
| damageAndHeal | 1 | 12 |
| damageBothPlayers | 1 | 12 |
| debuffAllEnemyAttack | 1 | 12 |
| debuffEnemyAttack | 3 | 36 |
| debuffEnemyDefense | 2 | 24 |
| destroyAllAttackers | 1 | 12 |
| destroyAllEnemyMonsters | 1 | 12 |
| destroyAllEnemySpellTraps | 1 | 12 |
| destroyAttacker | 1 | 12 |
| destroySpellTrap | 3 | 36 |
| destroyTarget | 4 | 48 |
| directAttackDamage | 1 | 12 |
| directDamage | 4 | 48 |
| discardCards | 2 | 24 |
| drawCards | 2 | 24 |
| gainAttackByCount | 1 | 12 |
| healPlayer | 4 | 48 |
| lockAttack | 1 | 12 |
| modifyStat | 1 | 12 |
| priorityTarget | 1 | 12 |
| recoverMonster | 1 | 12 |
| reduceDamage | 3 | 36 |
| reflectDamage | 1 | 12 |
| returnToHand | 1 | 12 |
| searchDeck | 2 | 24 |
| targetProtect | 1 | 12 |
| temporaryBanish | 1 | 12 |
| themedAction:ambush | 1 | 12 |
| themedAction:bleed | 6 | 72 |
| themedAction:bomb | 6 | 72 |
| themedAction:burst | 3 | 36 |
| themedAction:charge | 36 | 432 |
| themedAction:chorus | 18 | 216 |
| themedAction:combust | 1 | 12 |
| themedAction:curse | 4 | 48 |
| themedAction:deploy | 9 | 108 |
| themedAction:detonate | 5 | 60 |
| themedAction:dice | 2 | 24 |
| themedAction:disarm | 4 | 48 |
| themedAction:domain | 4 | 48 |
| themedAction:emotion | 8 | 96 |
| themedAction:ensemble | 1 | 12 |
| themedAction:exchange | 9 | 108 |
| themedAction:exile | 3 | 36 |
| themedAction:freeze | 7 | 84 |
| themedAction:gamble | 2 | 24 |
| themedAction:ignite | 4 | 48 |
| themedAction:infinity | 1 | 12 |
| themedAction:inherit | 2 | 24 |
| themedAction:intercept | 1 | 12 |
| themedAction:mindgame | 4 | 48 |
| themedAction:mirror | 2 | 24 |
| themedAction:paralyze | 3 | 36 |
| themedAction:pierce | 11 | 132 |
| themedAction:poison | 9 | 108 |
| themedAction:prepare | 6 | 72 |
| themedAction:purify | 9 | 108 |
| themedAction:railgun | 1 | 12 |
| themedAction:recall | 10 | 120 |
| themedAction:recon | 4 | 48 |
| themedAction:recover | 17 | 204 |
| themedAction:recycle | 5 | 60 |
| themedAction:reprisal | 1 | 12 |
| themedAction:rescue | 1 | 12 |
| themedAction:retreat | 1 | 12 |
| themedAction:reversal | 1 | 12 |
| themedAction:revive | 9 | 108 |
| themedAction:sanctuary | 8 | 96 |
| themedAction:scout | 42 | 504 |
| themedAction:scry | 7 | 84 |
| themedAction:seal | 13 | 156 |
| themedAction:shelter | 17 | 204 |
| themedAction:sleep | 13 | 156 |
| themedAction:study | 41 | 492 |
| themedAction:tempoStrike | 1 | 12 |
| themedAction:token | 7 | 84 |
| themedAction:twin | 5 | 60 |
| themedAction:venom | 2 | 24 |
| themedAction:ward | 34 | 408 |
| tokenSummon | 1 | 12 |
