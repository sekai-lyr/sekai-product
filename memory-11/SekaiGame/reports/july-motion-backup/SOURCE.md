# 七月抽卡与出卡动画移植

来源：父级仓库 Sekai_two，提交 c30d7c81（2026-07-22）。
原文件：memory-11/Nightcord-Duel-Network-IDEA-v1.4.0-yugioh-rules/nightcord-server/src/main/resources/static/js/effects.js。

当前实现：src/main/resources/static/js/card-transfer.js；effects.js 将出牌 options 继续传入动画。
恢复抽卡 400ms 升起、600ms 冲向镜头、1000ms 停留、1200ms 回退；出牌 200ms 弹起、300ms 放大、300ms 回落。
恢复亮度、动态模糊、旋转、拖尾和落点闪光；保留当前移动端放大上限、倍速、减少动画和取消清理。
场地震动改为独立呈现层震动，不覆盖冻结布局的 transform。
本目录 *.before-july-restore 是移植前的源码备份。

验证：16 项相关测试通过、npm run check 通过、7 项布局不变性检查通过。
未进行浏览器视觉核验。
