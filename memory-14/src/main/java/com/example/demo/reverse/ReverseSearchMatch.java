package com.example.demo.reverse;

/**
 * 网上反搜层的统一结果记录：三个助手共用一个形状，各域解析细节留在各自的 Provider 里。
 *
 * @param similarity 相似度（百分数）。注意不同域口径不同：SauceNAO 是真相似度（70+ 才可用），
 *                   未提供分数的网页命中用 NaN 表示未知，不能捏造为 100；
 *                   PlantNet 的 score 折算百分数后使用，不是校准后的身份正确概率。
 *                   阈值语义由各 Provider 自己解释，调用方不做横向比较。
 * @param primaryUrl 主网址：动漫=原图投稿页；养护=PlantNet 参考图；旅行=包含此图的网页
 * @param sourceName 来源名称（站点或服务名），允许为空
 * @param title      标题 / 学名 / 页面名，允许为空
 * @param author     作者 / 上传者，允许为空
 * @param tags       域内附加标签（图站标签、科属、页面实体等），允许为空
 */
public record ReverseSearchMatch(double similarity, String primaryUrl, String sourceName,
                                 String title, String author, String tags) {

    /** 附加标签拼接：过滤空段，用「 / 」连接；全空返回 null。 */
    public static String joinTags(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String part : parts) {
            if (part == null || part.isBlank()) continue;
            if (sb.length() > 0) sb.append(" / ");
            sb.append(part.trim());
        }
        return sb.isEmpty() ? null : sb.toString();
    }
}
