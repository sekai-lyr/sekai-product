<div align="center">

# 🏙️ Sekai 涩谷 3D 城市漫游 & 小型项目街区

**基于日本国土交通省 PLATEAU 真实涩谷数据与 Three.js 打造的 Web 3D 城市漫游引擎与轻量级项目街区。**

[![Live District](https://img.shields.io/badge/在线街区-sekaisong.com/sekai-ff69b4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://sekaisong.com/sekai/?v=district2)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20Tiles%20%2B%20Draco-black?style=for-the-badge)](https://threejs.org/)
[![PLATEAU](https://img.shields.io/badge/Data-PLATEAU%20LOD2%2FLOD3-3b82f6?style=for-the-badge)](public/THIRD_PARTY_NOTICES.txt)

<table>
  <tr>
    <td align="center"><img src="shibuya-crossing.png" width="380" alt="涩谷十字路口 3D 实景" /><br /><sub>▲ 真实涩谷 LOD2/LOD3 建筑与道路实景</sub></td>
    <td align="center"><img src="district-street.png" width="380" alt="小型项目街区实机视角" /><br /><sub>▲ 轻量级 4 栋项目街区与角色交互</sub></td>
  </tr>
</table>

</div>

---

## ✨ 两种场景形态

1. **涩谷大城市实景漫游**（`https://sekaisong.com/sekai/`）
   - 采用 PLATEAU 2025 年涩谷区 **LOD2 建筑 + LOD3 道路**（528 个叶瓦片，含 41,809 个独立 `bldg:Building` 标识、234 张地理院航拍影像），全量数据自托管、不依赖海外瓦片源。
   - 支持 **雷姆 / 拉姆** 角色切换、地形步行、楼体碰撞、镜头避让、鸟瞰模式、手机虚拟摇杆、8 处角色交互与 4 个项目入口。
   - 内置流式加载与内存预算控制：禁用父级/兄弟瓦片阻塞依赖、限制贴图解码尺寸，核心路口双侧模型就绪后立即开放探索。
2. **小型项目街区**（`https://sekaisong.com/sekai/?v=district2`，详见 [README-DISTRICT.md](README-DISTRICT.md)）
   - 精选裁切并重编排 4 栋独立门店小楼（总资源约 `7.1 MiB`），直连 **音乐空间**、**灵感伙伴签**、**识番 AI**、**心光** 四个已上线项目。

---

## 🚀 数据重建与验证

> 为保持 Git 仓库轻量，约 456 MB 的原始 `.b3dm` 城市瓦片与预览渲染缓存未提交至仓库，可通过脚本一键拉取重建。

```bash
# 1. 安装依赖
npm ci

# 2. 拉取 PLATEAU 城市瓦片与高程数据（仅大城市场景需要）
python fetch-city.py
python fetch-ground.py

# 3. 构建并运行自动化验证
npm run build
npm test

# 4. 流式加载与移动端内存预算回归测试（真实 Draco WASM 解码）
node test-streaming.mjs
node test-streaming.mjs --mobile
```

---

## 📚 更多文档

- [README-DISTRICT.md](README-DISTRICT.md) —— 小型项目街区架构、扩展新街段指南与更新记录
- [server/README.md](server/README.md) —— 线上 Nginx / Systemd 服务与 AI 网关部署说明
- [public/THIRD_PARTY_NOTICES.txt](public/THIRD_PARTY_NOTICES.txt) —— PLATEAU / 地理院数据出处与开源许可
