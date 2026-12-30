package com.example.demo.agent.search;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * 百度千帆 AI 搜索通道（主通道）。
 *
 * 这是本机网络环境下唯一能做到「中文多词查询语义正确」的通道：
 * 同一句「2026年 日本 动画电影」，搜狗会给一半贴片站，必应只会返回万年历，
 * 而这里直接返回《祈念守护人》这类真实条目，并附带 date、website、
 * rerank_score（相关性重排分）与 authority_score（来源权威度）。
 *
 * 关键设计：排序与可信度直接用服务端的 rerank_score / authority_score，
 * 不在本地重写一套相关性打分——服务端已经用完整语料做过重排，本地规则只会更差。
 * 本地唯一做的事是：字段清洗、按服务端分数排序、剔除无 url 的条目。
 */
public class BaiduAiSearchProvider implements SearchProvider {

    private static final MediaType JSON_TYPE = MediaType.parse("application/json; charset=utf-8");

    /** 正文摘要保留长度：百度返回的 content 是精炼过的正文，截太短会丢掉档期和制作方。 */
    private static final int CONTENT_MAX = 500;

    private final String apiUrl;
    private final String apiKey;
    private final OkHttpClient http;

    public BaiduAiSearchProvider(String apiUrl, String apiKey, OkHttpClient http) {
        this.apiUrl = apiUrl;
        this.apiKey = apiKey;
        this.http = http;
    }

    @Override
    public String name() {
        return "baidu-ai-search";
    }

    @Override
    public List<SearchItem> search(String query, SearchOptions options) throws Exception {
        int want = options == null ? 10 : options.maxResults();

        JSONObject body = new JSONObject();
        JSONArray messages = new JSONArray();
        JSONObject user = new JSONObject();
        user.put("role", "user");
        user.put("content", query);
        messages.add(user);
        body.put("messages", messages);
        body.put("search_source", "baidu_search_v2");

        JSONArray filter = new JSONArray();
        JSONObject web = new JSONObject();
        web.put("type", "web");
        // 多取一些，服务端排序后本地再按分数截断，避免刚好把高权威条目挤掉
        web.put("top_k", Math.min(want * 2, 30));
        filter.add(web);
        body.put("resource_type_filter", filter);

        String recency = toRecency(options == null ? null : options.freshness());
        if (recency != null) body.put("search_recency_filter", recency);

        Request request = new Request.Builder()
                .url(apiUrl)
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .post(RequestBody.create(JSON.toJSONString(body), JSON_TYPE))
                .build();

        try (Response response = http.newCall(request).execute()) {
            if (!response.isSuccessful() || response.body() == null) {
                String detail = "";
                try {
                    detail = response.body() == null ? "" : response.body().string();
                } catch (Exception ignored) {
                    // 读错误体失败不影响主流程，继续抛状态码
                }
                // 鉴权/额度类错误单独说明，避免被上层当成「没搜到」
                if (response.code() == 401 || response.code() == 403) {
                    throw new IOException("baidu-ai-search 鉴权失败(" + response.code()
                            + ")，请检查 baidu.search.api-key 是否有效且已开通千帆 AI 搜索");
                }
                if (response.code() == 429) {
                    throw new IOException("baidu-ai-search 触发限流(429)");
                }
                throw new IOException("baidu-ai-search HTTP " + response.code()
                        + (detail.isBlank() ? "" : " " + HtmlText.clean(detail, 120)));
            }

            JSONObject json = JSON.parseObject(response.body().string());
            JSONArray refs = json == null ? null : json.getJSONArray("references");
            if (refs == null) return List.of();

            List<Scored> scored = new ArrayList<>();
            for (int i = 0; i < refs.size(); i++) {
                JSONObject ref = refs.getJSONObject(i);
                if (ref == null) continue;

                String url = ref.getString("url");
                if (url == null || !url.startsWith("http")) continue;

                String title = HtmlText.clean(ref.getString("title"), 0);
                if (title.isBlank()) title = HtmlText.clean(ref.getString("website"), 0);
                if (title.isBlank()) continue;

                String text = ref.getString("content");
                if (text == null || text.isBlank()) text = ref.getString("snippet");
                String snippet = HtmlText.clean(text, CONTENT_MAX);

                // 服务端分数：rerank 是相关性，authority 是来源权威度，缺省按 0 处理
                double rerank = ref.getDoubleValue("rerank_score");
                double authority = ref.getDoubleValue("authority_score");
                double score = rerank * 0.7 + authority * 0.3;

                String date = ref.getString("date");
                String website = HtmlText.clean(ref.getString("website"), 0);

                scored.add(new Scored(
                        new SearchItem(title, url, decorate(snippet, website, date), name(), score,
                                SearchItem.parseDate(date)),
                        score));
            }

            scored.sort(Comparator.comparingDouble(Scored::score).reversed());
            List<SearchItem> items = new ArrayList<>();
            for (Scored s : scored) {
                if (items.size() >= want) break;
                items.add(s.item());
            }
            return items;
        }
    }

    /** 把来源站点与日期拼进摘要，模型排期时不用再点开链接。 */
    private static String decorate(String snippet, String website, String date) {
        StringBuilder sb = new StringBuilder();
        if (website != null && !website.isBlank()) sb.append("〔").append(website).append("〕");
        if (date != null && !date.isBlank()) {
            sb.append("发布 ").append(date.length() > 10 ? date.substring(0, 10) : date).append("：");
        }
        if (snippet != null && !snippet.isBlank()) sb.append(snippet);
        return sb.toString();
    }

    /** freshness → 千帆 AI 搜索的时间范围枚举。 */
    private static String toRecency(String freshness) {
        if (freshness == null) return null;
        return switch (freshness.trim().toLowerCase()) {
            case "day" -> "day";
            case "week" -> "week";
            case "month" -> "month";
            case "year" -> "year";
            default -> null;
        };
    }

    private record Scored(SearchItem item, double score) {
    }
}
