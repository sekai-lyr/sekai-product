package com.example.demo.travel;

import java.net.URI;
import java.util.*;
import java.util.regex.Pattern;

/** 购买入口只接受检索返回的具体页面，不用平台首页或攻略凑数。 */
final class TravelBookingLinks {
    record Query(String kind, String origin, String destination, String date) {}
    record Link(String title, String url) {}
    private static final Pattern TITLE = Pattern.compile("^\\d+\\. \\*\\*(.+)\\*\\*$");
    private static final Pattern FLIGHT = Pattern.compile("(?i)(?:/online/list/oneway-|/(?:domestic/)?booking/)([a-z]{3})-([a-z]{3})(?:-day-1\\.html)?/?$");
    private TravelBookingLinks() {}

    static List<Link> select(String raw, Query query) {
        if (raw == null || query == null) return List.of();
        Map<String, Link> links = new LinkedHashMap<>();
        String title = "";
        for (String line : raw.split("\n")) {
            var heading = TITLE.matcher(line.trim());
            if (heading.matches()) { title = heading.group(1); continue; }
            int marker = line.indexOf("🔗 ");
            if (marker < 0) continue;
            String value = line.substring(marker + 3).trim();
            try {
                URI uri = URI.create(value);
                if (!Set.of("https", "http").contains(uri.getScheme()) || uri.getUserInfo() != null
                        || uri.getHost() == null || (uri.getPort() != -1 && uri.getPort() != 443)) continue;
                String host = uri.getHost().toLowerCase(Locale.ROOT);
                String path = Objects.toString(uri.getPath(), "");
                boolean accepted = false;
                switch (query.kind()) {
                    case "FLIGHT" -> {
                        var route = FLIGHT.matcher(path);
                        int from = title.indexOf(normalizeCity(query.origin()));
                        int to = title.indexOf(normalizeCity(query.destination()));
                        if (host.equals("flights.ctrip.com") && route.matches()
                                && from >= 0 && to > from && !route.group(1).equalsIgnoreCase(route.group(2))) {
                            // 城市码取自实际搜索URL；只将对应航线的日期切换到用户指定日期。
                            value = "https://flights.ctrip.com/online/list/oneway-"
                                    + route.group(1).toLowerCase(Locale.ROOT) + "-" + route.group(2).toLowerCase(Locale.ROOT)
                                    + "?depdate=" + java.time.LocalDate.parse(query.date());
                            accepted = true;
                        }
                    }
                    case "HOTEL" -> accepted = (host.equals("hotels.ctrip.com") && path.matches("/hotels/[0-9]+\\.html"))
                            || (host.equals("www.booking.com") && path.matches("/hotel/[^/]+/[^/]+\\.html"));
                    case "ATTRACTION" -> accepted = (host.equals("touch.piao.qunar.com") && path.matches("/touch/detail_[0-9]+\\.html"))
                            || (host.equals("piao.qunar.com") && path.matches("/ticket/detail\\.htm") && uri.getQuery() != null)
                            || (host.equals("m.ctrip.com") && path.matches("/webapp/ticket/dest/t[0-9]+\\.html"))
                            || (host.equals("piao.ctrip.com") && path.matches("/ticket/dest/t[0-9]+\\.html"));
                    case "FOOD" -> accepted = ((host.equals("www.dianping.com") || host.equals("m.dianping.com"))
                            && path.matches("/shop/[a-zA-Z0-9]+/?"))
                            || (host.equals("www.meituan.com") && path.matches("/meishi/[0-9]+/?"))
                            || (host.equals("i.meituan.com") && path.matches("/(?:deal|poi)/[0-9]+(?:\\.html)?/?"));
                    default -> { }
                }
                if (accepted && !title.isBlank()) links.putIfAbsent(value, new Link(title, value));
            } catch (IllegalArgumentException error) {
                org.slf4j.LoggerFactory.getLogger(TravelBookingLinks.class).warn("忽略格式无效的购买链接，kind={} type={}", query.kind(), error.getClass().getSimpleName());
            }
        }
        return links.values().stream().limit(5).toList();
    }

    static String render(List<Link> links, Query query) {
        if (query == null) return "";
        if (links.isEmpty()) return "具体购买入口：本次未找到符合规则的具体页面。不要用首页、攻略、新闻替代，不要编造商品编号或预约网址。若原始结果有景区官方专属预约页，可核对对象后作为补充；仅首页不算。";
        StringBuilder out = new StringBuilder("具体页面候选（须与推荐的对象逐项对应，不匹配的忽略）：\n");
        for (Link link : links) out.append("- [").append(link.title().replace("[", "（").replace("]", "）"))
                .append("](").append(link.url()).append(")\n");
        if (query.kind().equals("FLIGHT")) out.append("航线页已带入出行日期；这是具体航线列表，不是已选定某一航班，舱位、人数与某一班次未预选。\n");
        else out.append("以上是具体商品或商户详情页；出行日期、人数、票种/房型是否已带入尚未确认，不能声称已选好。\n");
        return out.append("链接来自网页检索，未验证实际浏览器落地、免登录或当前可售；只称具体页面候选，不称已验证可直接支付。不得把资料来源链接改称购买入口。平台可能要求登录后下单。\n").toString();
    }
    private static String normalizeCity(String city) { return city == null ? "" : city.trim().replaceFirst("市$", ""); }
}
