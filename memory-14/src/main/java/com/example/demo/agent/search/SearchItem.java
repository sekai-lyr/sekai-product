package com.example.demo.agent.search;

import java.time.LocalDate;

/**
 * 单条搜索结果。
 * relevance 为 0~1 的相关度，仅用于过滤与排序，不对外暴露打分口径。
 * publishedAt 是上游给的发布日期，解析不出来就是 null——宁可没有，也不猜一个日期出来。
 */
public record SearchItem(String title, String url, String snippet, String provider, double relevance,
                         LocalDate publishedAt) {

    /** 没有日期信息时用它，避免各个通道各写一个 null。 */
    public static SearchItem withoutDate(String title, String url, String snippet, String provider, double relevance) {
        return new SearchItem(title, url, snippet, provider, relevance, null);
    }

    /** 去重用的规范化 URL：去掉 query 串与锚点，避免同一页面的不同跟踪链接重复占位。 */
    public String dedupeKey() {
        if (url == null || url.isBlank()) return (title == null ? "" : title).trim();
        String u = url.trim();
        int cut = u.indexOf('#');
        if (cut > 0) u = u.substring(0, cut);
        cut = u.indexOf('?');
        if (cut > 0) u = u.substring(0, cut);
        return u.toLowerCase();
    }

    public SearchItem withRelevance(double score) {
        return new SearchItem(title, url, snippet, provider, score, publishedAt);
    }

    /**
     * 上游日期字符串 → LocalDate。
     *
     * 各通道格式不统一（"2026-11-10"、"2026-11-10T09:30:00"、"2026-11-10 09:30:00"），
     * 取前 10 位交给 LocalDate.parse；带时区后缀、相对时间（"3天前"）都不认，直接返回 null。
     * 不在这里做猜测式解析——一个错的日期会让时新性排序把旧文排到前面，比没有日期更糟。
     */
    public static LocalDate parseDate(String raw) {
        if (raw == null) return null;
        String s = raw.trim();
        if (s.length() < 10) return null;
        try {
            return LocalDate.parse(s.substring(0, 10));
        } catch (Exception e) {
            return null;
        }
    }
}
