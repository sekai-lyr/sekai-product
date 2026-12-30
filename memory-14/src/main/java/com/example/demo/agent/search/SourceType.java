package com.example.demo.agent.search;

import java.net.URI;
import java.util.List;
import java.util.Locale;

/**
 * 来源类型标注：按域名把一条结果粗分成「政府机关 / 高校 / 科研文献 / 百科 / 新闻媒体 / 自媒体 / 社区讨论 / 商业平台 / 机构官网 / 普通网站」。
 *
 * 为什么放在这里：三个助手（动漫 / 植物 / 旅行）共用同一个检索工具，但对来源的信任门槛完全不同——
 * 植物要兽医机构与期刊，旅行要政府文旅与景区官网，动漫看官网与官方社媒。
 * 工具不替它们判断「该信谁」（那是各画像的事），只负责把**域名事实**标出来，
 * 让模型不必自己盯着 URL 猜「baijiahao 是什么站」。
 *
 * 这是**域名分类表**，不是相关性判断，也不是权威度打分：
 *  - 只看域名后缀和少量知名站点，不做内容判断；
 *  - 判定不出来就老老实实标「普通网站」，不猜、不升格；
 *  - 分类结果不参与排序、不过滤，只作为输出里的一个标签。
 * 这张表需要随站点变化维护，所以集中在这一个文件里，改的时候不用翻业务代码。
 */
public enum SourceType {

    GOVERNMENT("政府机关"),
    UNIVERSITY("高校"),
    RESEARCH("科研文献"),
    ENCYCLOPEDIA("百科"),
    SELF_MEDIA("自媒体"),
    COMMUNITY("社区讨论"),
    COMMERCE("商业平台"),
    NEWS("新闻媒体"),
    INSTITUTION("机构官网"),
    OTHER("普通网站");

    private final String label;

    SourceType(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /* ================= 规则表：显式站点在前，域名后缀在后 ================= */

    /** 科研文献与循证医学来源：域名本身就是文献库或期刊社。 */
    private static final List<String> RESEARCH_HOSTS = List.of(
            "doi.org", "arxiv.org", "ncbi.nlm.nih.gov", "pubmed", "cnki.net", "cnki.com.cn",
            "wanfangdata.com.cn", "cqvip.com", "sciencedirect.com", "springer.com", "nature.com",
            "science.org", "cell.com", "thelancet.com", "bmj.com", "jamanetwork.com", "nejm.org",
            "ieee.org", "acm.org", "who.int", "msdmanuals.cn", "msdmanuals.com", "uptodate.com",
            "cochrane.org", "frontiersin.org", "mdpi.com", "plos.org", "biomedcentral.com");

    /** 百科：词条，可作实体背景，但不能作为时效与结论的唯一依据。 */
    private static final List<String> ENCYCLOPEDIA_HOSTS = List.of(
            "baike.baidu.com", "wikipedia.org", "wikiwand.com", "baike.sogou.com", "baike.com",
            "moegirl.org.cn");

    /** 自媒体：个人或机构号发布，转载与二次加工多，事实核验成本高。 */
    private static final List<String> SELF_MEDIA_HOSTS = List.of(
            "baijiahao.baidu.com", "mp.weixin.qq.com", "toutiao.com", "ixigua.com",
            "haokan.baidu.com", "sohu.com/a", "163.com/dy", "new.qq.com/omn", "kuaishou.com",
            "xiaohongshu.com");

    /** 社区讨论：经验帖与问答，可作线索，不能当结论。 */
    private static final List<String> COMMUNITY_HOSTS = List.of(
            "zhihu.com", "douban.com", "tieba.baidu.com", "weibo.com", "bilibili.com",
            "nga.cn", "ngabbs.com", "v2ex.com", "reddit.com", "hupu.com", "52pojie.cn");

    /** 商业平台：电商、OTA、票务——价格与库存以页面为准，但规则说明常缺失。 */
    private static final List<String> COMMERCE_HOSTS = List.of(
            "taobao.com", "tmall.com", "jd.com", "1688.com", "pinduoduo.com", "ctrip.com",
            "qunar.com", "meituan.com", "dianping.com", "fliggy.com", "maoyan.com",
            "damai.cn", "taopiaopiao.com", "elong.com");

    /** 新闻媒体：有编辑部与署名，时效强；深度与准确性看具体媒体。 */
    private static final List<String> NEWS_HOSTS = List.of(
            "xinhuanet.com", "news.cn", "people.com.cn", "cctv.com", "chinadaily.com.cn",
            "thepaper.cn", "jiemian.com", "yicai.com", "caixin.com", "36kr.com", "huxiu.com",
            "163.com", "sina.com.cn", "sohu.com", "qq.com", "ifeng.com", "huanqiu.com",
            "guancha.cn", "zaobao.com", "stcn.com", "cnstock.com", "eastmoney.com");

    /**
     * 判定来源类型。传入的是结果 URL。
     *
     * 顺序是刻意的：**显式站点表在前，域名后缀在后**。
     * 因为「pubmed.ncbi.nlm.nih.gov」这类站既在站点表里、又以 .gov 结尾，
     * 站点表给出的「科研文献」比后缀推出的「政府机关」更准确。
     * 站点表内部也有顺序——mp.weixin.qq.com 必须先于 qq.com 命中，否则会被当成新闻媒体。
     */
    public static SourceType of(String url) {
        String host = host(url);
        if (host.isEmpty()) return OTHER;
        String lowerUrl = url == null ? "" : url.trim().toLowerCase(Locale.ROOT);

        if (matches(host, lowerUrl, RESEARCH_HOSTS)) return RESEARCH;
        if (matches(host, lowerUrl, ENCYCLOPEDIA_HOSTS)) return ENCYCLOPEDIA;
        if (matches(host, lowerUrl, SELF_MEDIA_HOSTS)) return SELF_MEDIA;
        if (matches(host, lowerUrl, COMMUNITY_HOSTS)) return COMMUNITY;
        if (matches(host, lowerUrl, COMMERCE_HOSTS)) return COMMERCE;
        if (matches(host, lowerUrl, NEWS_HOSTS)) return NEWS;

        // 政府机关：.gov.cn / .gov / 地区型 .gov.hk 等
        if (host.endsWith(".gov.cn") || host.equals("gov.cn")
                || host.endsWith(".gov") || host.contains(".gov.")) {
            return GOVERNMENT;
        }
        // 高校与科研院所：.edu.cn / .edu / .ac.cn / .ac.uk
        if (host.endsWith(".edu.cn") || host.endsWith(".edu")
                || host.endsWith(".ac.cn") || host.endsWith(".ac.uk")) {
            return UNIVERSITY;
        }
        if (host.endsWith(".org") || host.endsWith(".org.cn")) return INSTITUTION;
        return OTHER;
    }

    /** 便于在输出里带上域名，模型和用户都能自己复核。 */
    public static String host(String url) {
        if (url == null || url.isBlank()) return "";
        String u = url.trim();
        try {
            String h = URI.create(u).getHost();
            if (h != null && !h.isBlank()) return h.toLowerCase(Locale.ROOT);
        } catch (Exception ignored) {
            // URI 解析不了（少见，如含中文或空格的裸域名）时走下面的兜底
        }
        int scheme = u.indexOf("://");
        if (scheme >= 0) u = u.substring(scheme + 3);
        int slash = u.indexOf('/');
        if (slash > 0) u = u.substring(0, slash);
        int colon = u.indexOf(':');
        if (colon > 0) u = u.substring(0, colon);
        return u.toLowerCase(Locale.ROOT);
    }

    /**
     * 站点表匹配。
     * 带路径的规则（sohu.com/a、163.com/dy）按完整 URL 匹配——这类站的自媒体区在路径上，
     * 光看域名区分不出来；纯域名规则按 host 匹配，允许子域（news.qq.com 命中 qq.com）。
     */
    private static boolean matches(String host, String lowerUrl, List<String> patterns) {
        for (String p : patterns) {
            if (p.indexOf('/') >= 0) {
                if (lowerUrl.contains(p)) return true;
            } else if (host.equals(p) || host.endsWith("." + p) || host.startsWith(p + ".")) {
                return true;
            }
        }
        return false;
    }
}
