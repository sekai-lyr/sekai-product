<div align="center">

# 📺 SekaiAnimeVideo · 动漫视频导航站

> ⭐ Sekai 系列实战项目 10 / 14 · 单项目独立仓库

![Java](https://img.shields.io/badge/Java-red?style=flat-square&logo=openjdk&logoColor=white) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-6DB33F?style=flat-square&logo=springboot&logoColor=white) ![MyBatis](https://img.shields.io/badge/MyBatis-blue?style=flat-square) ![Thymeleaf](https://img.shields.io/badge/Thymeleaf-blue?style=flat-square) ![MySQL](https://img.shields.io/badge/MySQL-blue?style=flat-square)

[![Stars](https://img.shields.io/github/stars/sekai-lyr/sekai-product?style=flat-square&logo=github)](https://github.com/sekai-lyr/sekai-product/stargazers) [![合集](https://img.shields.io/badge/📚_全系列合集-sekai--product-8250DF?style=flat-square)](https://github.com/sekai-lyr/sekai-product)

</div>

---

一个基于 **Spring Boot** 的动漫视频站点导航/聚合项目，作为动漫流媒体站点入口。

## 功能

- 动漫视频站点聚合与导航
- 站点跳转（redirect）服务

## 项目结构

- `SekaiAnimeVideo/`：Spring Boot 主项目
  - `database/`：数据库脚本
  - `src/`：源码（control / service / dataobject / model 分层）

## 运行

```powershell
# 数据库口令不再写进仓库，请先设置环境变量
$env:SEKAI_DB_USERNAME = "sekai"
$env:SEKAI_DB_PASSWORD = "你的数据库密码"

cd SekaiAnimeVideo
mvn spring-boot:run
```

可选环境变量：

| 变量 | 默认值 |
|------|--------|
| `SEKAI_DB_URL` | `jdbc:mysql://127.0.0.1:3306/sekai_friend?...` |
| `SEKAI_DB_USERNAME` | `sekai` |
| `SEKAI_DB_PASSWORD` | 无，必须设置 |

## 安全说明

- 代理入口 `/proxy/**`、`/direct/**`、`/_nuxt/**`、`/_next/**` 现在必须登录后才能访问。
- 代理目标只允许 `http/https`，并会拒绝回环、内网、链路本地地址与非常规端口，避免 SSRF。
- 应用自身的 Session Cookie 不会转发给外部站点；上游 Cookie 与缓存按登录用户隔离。
- 所有 POST 表单启用 CSRF Token；退出登录改为 POST。
- 密码使用 PBKDF2-HMAC-SHA256 存储，登录时自动升级旧的 SHA-256 / 明文种子密码。
- 本项目仍是作品集/学习项目，代理第三方站点的版权与合规风险需要自行评估。

## 说明

- 根目录的 `一键看番.bat` 用于启动服务并打开浏览器。
- 本地调试脚本、运行日志、Cookie 和测试截图不属于项目运行所需文件。

---

## 🗺️ Sekai 项目全景导航

本项目是 **Sekai 系列作品集** 的一员，全部 14 个实战项目：

| 项目 | 简介 |
|------|------|
| [`memory-1`](../memory-1/) | 📊 二次元数据中心 |
| [`memory-2`](../memory-2/) | 🛒 二次元电商商城 |
| [`memory-3`](../memory-3/) | 📔 二次元回忆录 |
| [`memory-4`](../memory-4/) | 🎋 角色抽签与今日运势 |
| [`memory-5`](../memory-5/) | 🎵 歌词同步音乐播放器 |
| [`memory-6`](../memory-6/) | 🎮 原创角色合成小游戏 |
| [`memory-7`](../memory-7/) | 🖼️ 二次元壁纸图库系统 |
| [`memory-8`](../memory-8/) | 📖 英语单词学习系统 |
| [`memory-9`](../memory-9/) | 📝 表单收集与 AI 对话系统 |
| [`memory-10`](https://github.com/sekai-lyr/sekai-product) | 📺 动漫视频导航站 |
| [`memory-11`](../memory-11/) | ⚔️ 游戏王规则卡牌对战 |
| [`memory-12`](../memory-12/) | 🎓 游戏化学习平台 |
| [`memory-13`](../memory-13/) | 🎭 Ren'Py 视觉小说 |
| [`memory-14`](../memory-14/) | 🤖 识番推荐与 RAG 助手平台 |

📦 **一站式浏览全部项目**：[sekai-lyr/sekai-product](https://github.com/sekai-lyr/sekai-product)（monorepo 合集）

<div align="center">

**如果这个项目对你有帮助或启发，欢迎点一个 ⭐ Star 支持一下！**

*Made with ❤️ by [sekai-lyr](https://github.com/sekai-lyr)*

</div>
