<div align="center">

# 🏮 Sekai 3D 小型项目街区 (`memory-17`)

**基于 Three.js 构建的二次元 3D 交互街区门户**，用一座可自由漫步的 3D 短街把线上已部署的 Sekai 应用串成真实可逛的街区体验。

[![Live Demo](https://img.shields.io/badge/在线体验-sekaisong.com/sekai-ff69b4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://sekaisong.com/sekai/?v=district2)
[![Three.js](https://img.shields.io/badge/Three.js-GLB%20%2B%20Draco-black?style=for-the-badge)](https://threejs.org/)
[![Bundle](https://img.shields.io/badge/站点资源-~7.1%20MiB-10b981?style=for-the-badge)](#-核心亮点)

<img src="../sekai-shibuya/district-street.png" width="720" alt="Sekai 小型项目街区实机画面" />

<sub>▲ 雷姆 / 拉姆 3D 街区漫步实景 —— 走近门店与店员对话即可进入对应线上项目</sub>

</div>

---

## ✨ 核心亮点

- **角色漫游与镜头避让**：支持切换 **雷姆 / 拉姆**，支持键盘行走、手机虚拟摇杆、鸟瞰俯瞰模式与建筑碰撞 / 镜头防穿模。
- **轻量级 4 栋门店场景**：精选裁切并重编排的四栋建筑（模型共约 `6.3 MiB`，站点总资源约 `7.1 MiB`），配有独立招牌、窗框、百叶、阳台与店铺陈设，首屏加载轻快。
- **真实线上项目直达**：四栋门店分别对应四个已上线应用，靠近店员交互即可跳转：
  - 🎵 **音乐空间**（`/home`）
  - 🎋 **灵感伙伴签**（`/fortune/`）
  - 🤖 **识番 AI**（`/anime-ai/`）
  - ✨ **心光**（`/heartlight/`）
- **边界围挡与扩展预留**：44 米短街与中央支路均设实体围挡与告示牌，后续新项目上线时可沿封闭支路直接扩建新街段。

---

## 📁 目录说明

```text
memory-17/
├── serve.js                # 本地静态预览服务
└── sekai/
    ├── index.html          # 街区入口页
    ├── shibuya-app.js      # 主渲染与角色交互逻辑
    ├── district/models/    # 4 栋门店 GLB 模型（music / fortune / heartlight / nexus）
    ├── draco/              # Draco WASM 解码器
    ├── characters/         # 角色立绘与资源
    └── textures/           # 招牌、海报与街景贴图
```

> 完整的 3D 场景构建脚本、PLATEAU 涩谷大城市场景及自动化测试详见 [`sekai-shibuya/`](../sekai-shibuya/)。

---

## 🚀 本地预览

```powershell
cd memory-17
node serve.js
```

启动后按控制台提示地址在浏览器打开即可体验。
