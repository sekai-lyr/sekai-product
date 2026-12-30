<div align="center">

# ⚔️ 异世界冒险 · 二次元 RPG (`anime_rpg`)

一款使用 **Godot 4 + Live2D Cubism** 开发的二次元异世界转生 RPG 游戏原型，融合 **ATB 即时回合制战斗** 与 **多分支表情对话系统**。

![Godot 4](https://img.shields.io/badge/Godot-4.x-478cbf?style=for-the-badge&logo=godotengine&logoColor=white)
![GDScript](https://img.shields.io/badge/Language-GDScript-355570?style=for-the-badge)
![Live2D](https://img.shields.io/badge/Live2D-Cubism%20Native-ff69b4?style=for-the-badge)

</div>

---

## ✨ 游戏特色

- **ATB 即时回合制战斗**：角色速度实时影响行动条填充，支持攻击、技能、防御、道具、逃跑五类指令。
- **Live2D 动态角色**：集成 Live2D Cubism，支持剧情对话中的角色实时表情切换与互动演出。
- **自由探索与随机遇敌**：支持 WASD / 方向键移动、空格交互，串联村庄、野外与地下城区域。
- **分支好感度对话**：打字机文本演出 + 选项分支影响角色好感度。

## 👤 登场角色

- **主角 (`aidang_2`)**：从现代穿越至异世界的勇者。
- **Haru (`haru`)**：异世界的神秘少女，主角的向导与冒险伙伴。

## 📁 项目结构

```text
anime_rpg/
├── assets/          # 美术与 Live2D 资源
├── scenes/          # Godot 场景文件
├── scripts/         # 核心系统脚本（GameManager / EventBus / SaveSystem / ATB）
├── data/            # 角色、技能与剧情数据
├── resources/       # Godot 自定义资源
└── addons/          # 引擎插件
```

## 🚀 运行方法

1. 使用 **Godot 4.x** 打开 `anime_rpg/project.godot`
2. 按 `F5` 运行项目

## 📌 开发进度

- [x] 项目基础架构与核心管理器（`GameManager` / `EventBus` / `SaveSystem`）
- [x] 角色数据与 ATB 即时回合制战斗系统
- [x] 主菜单与分支表情对话系统
- [ ] 完整多区域关卡设计、音效 BGM 与更多敌人技能
