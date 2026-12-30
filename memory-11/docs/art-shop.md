# 卡面商店 · 夜境风景画廊

入口：游戏底部「卡面商店」。完整项目运行于 http://localhost:8091 ，沿用现有 Spring Boot + MySQL 启动方式。重启后如认证失效，重新登录即可。

首发 3 款，每款 1200 次元币，需先拥有卡牌：
- 鸦羽祭司·夜祷 → 月弧圣殿
- 绯月傀儡师·血契 → 星海遗庭
- 樱花光隙的幻惑结界 → 樱庭暮境

购买前可预览，购买后点击「使用卡面」，也可在图鉴插画栏切换；原卡面始终免费可用。卡面不改变属性、不含卡牌本体、不从普通卡包随机赠送。拥有与当前选择保存在账号，登录时同步。后端校验商品、所属卡牌与余额，锁定用户并原子扣币，重复购买不重复收费；其他账号不能访问。数据库通过项目现有 Hibernate update 配置新增 purchased_arts_json 和 selected_arts_json。

## 可编辑源文件与素材
- 后端商品源：SekaiGame/src/main/resources/art-shop.json
- 修改后运行 node SekaiGame/src/main/resources/static/scripts/sync-art-shop-catalog.mjs，同步前端静态商品目录。
- 后端：service/ArtShopService.java、controller/ArtShopController.java、entity/User.java、repository/UserRepository.java（均在 SekaiGame/src/main/java/com/sekai/game/）。
- 前端：SekaiGame/src/main/resources/static/js/app.js、catalog.js、main.js、api.js、css/art-shop.css 和 index.html。
- 原始 1024×1536 PNG 与两档 WebP：SekaiGame/src/main/resources/static/assets/card-skins/。
- 生成脚本：.tools/generate-art-shop.py；实际提示词、种子和本机 ComfyUI 任务记录：.tools/art-shop-generation.json；使用已有本机 Krea2 Turbo 工作流，未训练模型。

## 验收记录
- 通过：3 张完整竖版原图人工查看，尺寸检查；6 个网页 WebP 衍生资源。
- 通过：后端 10 项测试，其中卡面购买/不足余额/缺少卡牌/使用权限/原图恢复/无效商品专项 5 项。
- 通过：真实 HTTP 新建临时账号；两次并发购买只扣一次；重新获取拥有和选择；免费切回原图；余额不足与未解锁/错配卡面拒绝；跨账号 403；9 个素材均 HTTP 200；临时账号数据清理完成。
- 通过：node .tools/verify-art-shop.mjs，覆盖商品、预览、确认、购买、使用/重置、属性保持、抽卡不赠送付费卡面、游客及无卡牌禁用；图鉴、招募及演出专项回归通过。
- 通过：JS 语法与商店 CSS 解析检查。
- 失败：npm test 的第一阶段共 527 项，443 通过、84 失败；包含旧卡池数量和已移除卡牌的断言。后续测试阶段因前序失败未执行。完整输出 .tools/art-shop-frontend-tests.log；未宣称全量回归通过。
- 未验证：浏览器真实布局、移动设备触摸和端到端实际对战渲染；未自动控制浏览器。


## 非角色卡面更新
按最新要求，当前上架的 3 款已全部改为纯环境插画：月夜建筑、樱庭结界、星空遗迹。使用内置 image_gen 直接生成，没有调用本机 ComfyUI/Krea2；原始 PNG 和网页缩略版本已保存到项目。商品 artId、对应卡牌和价格不变，已有购买记录继续生效；旧素材未删除。当前文件为 moon-sanctuary-v2、sakura-garden-v2、star-observatory-v2（各含 PNG、thumb/card WebP）。完整实际提示词见 docs/environment-card-prompts.json。逐张查看无人物、无文字/水印，尺寸均 1024×1536；商店 DOM 回归通过。浏览器真实页面视觉仍未验证。
