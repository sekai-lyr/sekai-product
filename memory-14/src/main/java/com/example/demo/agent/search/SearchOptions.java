package com.example.demo.agent.search;

/**
 * 单次检索的可选约束。
 *
 * @param freshness 时效档位：day/week/month/year/all，null 或 all 表示不限；不支持该参数的通道会忽略
 * @param maxResults 单通道期望条数
 * @param sites 限定检索的站点（include），多个用 | 分隔，如 "gov.cn|edu.cn"；null 表示不限
 * @param excludeSites 排除的站点（exclude），多个用 | 分隔，如 "baijiahao.baidu.com|mp.weixin.qq.com"
 */
public record SearchOptions(String freshness, int maxResults, String sites, String excludeSites) {

    public static SearchOptions of(String freshness, int maxResults) {
        return new SearchOptions(freshness, maxResults, null, null);
    }

    public static SearchOptions of(String freshness, int maxResults, String sites, String excludeSites) {
        return new SearchOptions(freshness, maxResults, blankToNull(sites), blankToNull(excludeSites));
    }

    /** 是否要求站点过滤。要求过滤时，不支持该能力的通道不能拿来凑数，否则结果会违反用户限定。 */
    public boolean hasSiteFilter() {
        return sites != null || excludeSites != null;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
