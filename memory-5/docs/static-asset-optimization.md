# 静态舞台资源与按需加载

## 现状

- `src/main/resources/static` 约 **81 MB**，其中 `js/vendor` 约 **78.6 MB**，`js/vendor/folia-gallery` 约 **70.8 MB**。
- 非 vendor 资源约 **2.6 MB**，包含页面脚本、样式、封面和 PWA 文件。
- `folia-sekai-source.zip` 约 **5.3 MB**，仅作为源码下载，不在运行时加载。
- 精确重复的大文件很少（>10 KB 仅 2 组，浪费约 0.1 MB），体积主要来自各 Folia 引擎的独立构建产物。

## 已实现的按需加载

1. `lyrics-stage.js` 只有在舞台元素存在时才初始化；`disc` 模式不会加载 Folia。
2. `folia-*` 与 `derived-*` 引擎通过动态 `import()` 加载：
   - Folia 上游引擎：`/js/vendor/folia-gallery/gallery.js`
   - 原创派生引擎：`/js/derived-performances.js`（再按需导入 `derived-scenes.js`、`star-trails.js`）
   - 旧版 `folia`：动态注入 `/js/vendor/folia-sonnet.js`
3. `player.html` 现在按 `stageMode` 条件加载：
   - `disc`：只加载 `player-stage.js`
   - 其他模式：只加载 `lyrics-stage.js`
   - 两者不再同时请求。
4. 底部脚本统一使用 `defer`，避免阻塞解析。

因此首次进入唱片舞台不会下载 70 MB 的 Folia 资源；只有用户切换到对应演出时才加载所需引擎。

## 进一步压缩传输

使用 `tools/optimize-static-assets.ps1` 生成预压缩文件：

```powershell
pwsh tools/optimize-static-assets.ps1              # 只输出体积/重复报告
pwsh tools/optimize-static-assets.ps1 -Compress    # 生成 .gz
pwsh tools/optimize-static-assets.ps1 -Clean       # 清理 .gz
```

在 Nginx 中启用：

```nginx
gzip_static on;
gzip on;
gzip_types application/javascript text/css application/json image/svg+xml text/plain text/html;
```

注意：

- `.gz` 仅用于 Nginx 静态服务，不要把 `.gz` 直接当下载地址发给用户。
- 如果应用由 Spring Boot 直接提供静态资源，需要额外配置预压缩资源处理，或继续让 Nginx 承担静态层。
- 发布包若不需要源码下载，可在部署时排除 `folia-sekai-source.zip`，减少约 5.3 MB。

## 可选的进一步优化

- 将 `js/vendor/folia-gallery` 按引擎拆成独立部署目录，由 Nginx 独立缓存；
- 对 `folia-gallery` 使用内容哈希长缓存（`Cache-Control: public, max-age=31536000, immutable`）；
- 将头像/表情 PNG 转为 WebP/AVIF（需评估画质与兼容性）；
- 若不需要全部 14 种 Folia 引擎，可在构建时裁剪未使用的入口与 chunk；
- 为舞台资源增加 `prefetch` 提示，在用户打开模式菜单时预热常用引擎。

## 相关文件

- `src/main/resources/templates/player.html`
- `src/main/resources/static/js/lyrics-stage.js`
- `src/main/resources/static/js/derived-performances.js`
- `src/main/resources/static/js/derived-scenes.js`
- `src/main/resources/static/js/star-trails.js`
- `src/main/resources/static/js/stage-catalog.js`
- `src/main/resources/static/js/vendor/folia-gallery/`
