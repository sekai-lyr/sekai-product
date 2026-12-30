package com.example.demo.agent.search;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 搜狗网页通道（中文补充通道）。
 *
 * 实测 200 / 约 480KB / class="vrwrap" 结果块可解析，中文源覆盖比必应 RSS 更全，
 * 也是唯二在本机网络环境下可直连的通用搜索入口（baidu.com/s、cn.bing.com、
 * duckduckgo 均连接失败）。反爬触发时抛异常，由上层记为该通道故障。
 */
public class SogouSearchProvider implements SearchProvider {

    private static final String UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

    private static final Pattern BLOCK_MARK =
            Pattern.compile("<div[^>]*class=\"[^\"]*\\bvrwrap\\b[^\"]*\"", Pattern.CASE_INSENSITIVE);

    private static final Pattern TITLE_ANCHOR = Pattern.compile(
            "<h3[^>]*class=\"[^\"]*vr-title[^\"]*\"[^>]*>\\s*<a[^>]*href=\"([^\"]+)\"[^>]*>(.*?)</a>",
            Pattern.DOTALL | Pattern.CASE_INSENSITIVE);

    private final OkHttpClient http;

    /**
     * 实测：同一 IP 第二发请求（哪怕间隔 2 秒）即触发「请输入验证码」反爬页。
     * 这里保证同一实例两次请求之间的最小间隔，避免用户连续追问就被封。
     */
    private static final long MIN_INTERVAL_MS = 3500L;
    private static volatile long lastRequestAt = 0L;

    public SogouSearchProvider(OkHttpClient http) {
        this.http = http;
    }

    private synchronized void throttle() {
        long wait = MIN_INTERVAL_MS - (System.currentTimeMillis() - lastRequestAt);
        if (wait > 0 && wait <= MIN_INTERVAL_MS) {
            try {
                Thread.sleep(wait);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        lastRequestAt = System.currentTimeMillis();
    }

    @Override
    public String name() {
        return "sogou";
    }

    @Override
    public List<SearchItem> search(String query, SearchOptions options) throws Exception {
        int want = options == null ? 10 : options.maxResults();
        String tsn = toTsn(options == null ? null : options.freshness());
        String url = "https://www.sogou.com/web?query=" + URLEncoder.encode(query, StandardCharsets.UTF_8)
                + (tsn == null ? "" : "&tsn=" + tsn);

        throttle();

        Request request = new Request.Builder()
                .url(url)
                .header("User-Agent", UA)
                .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                .header("Accept-Language", "zh-CN,zh;q=0.9")
                .header("Referer", "https://www.sogou.com/")
                .get()
                .build();

        try (Response response = http.newCall(request).execute()) {
            if (!response.isSuccessful() || response.body() == null) {
                throw new IOException("sogou HTTP " + response.code());
            }
            String html = response.body().string();
            if (html.isBlank()) throw new IOException("sogou 返回空 body");
            if (html.contains("请输入验证码") || html.contains("antispider") || html.contains("反爬")) {
                throw new IOException("sogou 触发反爬验证");
            }

            List<Integer> starts = new ArrayList<>();
            Matcher mark = BLOCK_MARK.matcher(html);
            while (mark.find()) starts.add(mark.start());
            if (starts.isEmpty()) return List.of();

            List<SearchItem> items = new ArrayList<>();
            for (int i = 0; i < starts.size() && items.size() < want; i++) {
                int from = starts.get(i);
                int to = i + 1 < starts.size() ? starts.get(i + 1) : html.length();
                String block = html.substring(from, Math.min(to, from + 6000));

                Matcher anchor = TITLE_ANCHOR.matcher(block);
                if (!anchor.find()) continue;

                String href = HtmlText.decode(anchor.group(1)).trim();
                String title = HtmlText.clean(anchor.group(2), 0);
                if (title.length() < 4) continue;
                if (href.startsWith("/")) href = "https://www.sogou.com" + href;
                if (!href.startsWith("http")) continue;

                String snippet = HtmlText.clean(block.substring(anchor.end()), 320);
                items.add(SearchItem.withoutDate(title, href, snippet, name(), 0));
            }
            return items;
        }
    }

    /** 搜狗时效档位：1 一天 / 2 一周 / 3 一月 / 4 一年。 */
    private static String toTsn(String freshness) {
        if (freshness == null) return null;
        return switch (freshness.trim().toLowerCase()) {
            case "day" -> "1";
            case "week" -> "2";
            case "month" -> "3";
            case "year" -> "4";
            default -> null;
        };
    }
}
