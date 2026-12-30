package com.example.demo.reverse;

/**
 * 网上反搜 Provider：一套架构、按域换端点与解析。
 *
 * <p>反搜层在三助手上的用法完全一致（识图前先查图库，命中把证据拼进提示词），
 * 差异只在「查哪家的库、结果怎么解析」：
 * <ul>
 *   <li>动漫 → SauceNAO（pixiv/danbooru 图站，索引二次元投稿图）；</li>
 *   <li>绿植 → PlantNet（植物识别图库，返回学名与科属）；</li>
 *   <li>旅行 → 可配置的通用视觉反搜端点（默认 Bing Visual Search，URL/密钥/鉴权头均可换）。</li>
 * </ul>
 *
 * <p>实现约定：
 * <ul>
 *   <li>{@link #search} 查不到、请求失败、低于阈值一律返回 null，绝不硬凑——
 *       「没有」就必须真的是没有，这是反搜层区别于其它链路的铁律；</li>
 *   <li>{@link #enabled} 不满足启用条件（如密钥未配）返回 false，调用方直接跳过本层，
 *       不影响识图主流程；</li>
 *   <li>结果缓存、超时、相似度阈值由各 Provider 自理，互相不掺和。</li>
 * </ul>
 */
public interface ReverseImageSearchProvider {

    /** 是否启用：密钥/依赖未配齐时返回 false，调用方跳过本层。 */
    boolean enabled();

    /**
     * 反搜入口：吃 data URL（三助手图片的统一形态）。
     * 命中返回证据记录；图库没有这张图、请求失败或解析不出可用结果返回 null。
     */
    ReverseSearchMatch search(String imageDataUrl);

    /** 命中证据渲染成给视觉模型看的上下文，措辞按域定制。 */
    String contextFor(ReverseSearchMatch match);
}
