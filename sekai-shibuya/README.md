# Sekai 涩谷城市漫游

在线地址：https://sekaisong.com/sekai/
本地工程：D:/Sekai_two/sekai-shibuya

城市来源：国土交通省 PLATEAU 涩谷区 2025 年 LOD2 建筑、LOD3 道路。528 个建筑叶瓦片包含 41809 个不同的 bldg:Building 标识。总计 827 个建筑/道路文件，234 张地理院航拍影像；完整发布目录约 480 MB。

功能：雷姆/拉姆选择、地形步行、楼体碰撞、镜头避让、8 处角色交互、4 个项目入口、鸟瞰模式、手机摇杆。数据按需载入并设内存缓存上限。道路材料按道路/人行道属性分别处理，道路与高程地面做高度融合。

范围：真实城区建筑外部。建筑原始外立面分辨率受官方数据限制；店铺室内尚未精建，角色沿用上一版自建模型，尚非完整游戏级角色精模。

验证：npm run build；npm test；1073 个发布文件部署前逐一校验 SHA-256；线上 21 个代表资源及原有项目路由校验；原生 OpenGL 实际数据离线渲染检查。未控制浏览器，未测试手机/电脑实际帧率。

重建：npm ci；python fetch-city.py；python fetch-ground.py；npm run build。
数据出处与许可见 public/THIRD_PARTY_NOTICES.txt。

服务器部署位置：/var/www/sekai
部署前备份：/var/backups/sekai-doors/before-real-shibuya-20261030-143939
源数据已自托管，浏览期间不依赖海外瓦片站。


城市加载修复：禁用父级/兄弟瓦片优先依赖；解析后限制贴图解码尺寸；核心路口两侧模型就绪后才开放入口。node test-streaming.mjs 与 node test-streaming.mjs --mobile 验证实际 Three/glTF/Draco 解析与瓦片可见性；--baseline 可复现旧版只显示一个粗瓦片的问题。此测试不控制浏览器，图像位图用尺寸替身验证内存预算，几何使用真实 WASM 解码。详情见 city-loading-fix-check.json。
