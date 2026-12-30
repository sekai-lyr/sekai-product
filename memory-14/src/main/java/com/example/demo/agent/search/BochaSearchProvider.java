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
import java.util.List;

/**
 * 博查 Bocha Web Search 通道（第二通道，需配置 key 才启用）。
 *
 * 定位：百度千帆是主通道，博查作冗余与互补。
 * 博查不返回每条结果的相关性分数，因此本地**不编造分数**——
 * relevance 统一置 0，由 WebSearchTool 用通道优先级决定排序位置，
 * 这样百度的服务端 rerank 分数始终优先，博查只在百度缺位时补位。
 *
 * 接口：POST https://api.bochaai.com/v1/web-search
 * 鉴权：Authorization: Bearer sk-xxx
 * 响应：{"code":200,"data":{"webPages":{"value":[{name,url,snippet,summary,siteName,datePublished}]}}}
 */
public class BochaSearchProvider implements SearchProvider {

    private static final MediaType JSON_TYPE = MediaType.parse("application/json; charset=utf-8");

    /** summary 是博查做过的正文精炼，比 snippet 信息密度高得多，优先用它。 */
    private static final int TEXT_MAX = 500;

    private final String apiUrl;
    private final String apiKey;
    private final OkHttpClient http;

    public BochaSearchProvider(String apiUrl, String apiKey, OkHttpClient http) {
        this.apiUrl = apiUrl;
        this.apiKey = apiKey;
        this.http = http;
    }

    @Override
    public String name() {
        return "bocha";
    }

    /** 博查是当前唯一支持站点限定的通道（include / exclude），见 Web Search API 文档。 */
    @Override
    public boolean supportsSiteFilter() {
        return true;
    }

    @Override
    public List<SearchItem> search(String query, SearchOptions options) throws Exception {
        int want = options == null ? 10 : options.maxResults();

        JSONObject body = new JSONObject();
        body.put("query", query);
        // summary=true 让博查返回精炼正文，模型不用再点开链接
        body.put("summary", true);
        // 多取一些：博查按次计费，条数不影响价格；转载副本去重后会损失一部分
        body.put("count", Math.min(Math.max(want * 2, 10), 50));
        String freshness = toFreshness(options == null ? null : options.freshness());
        if (freshness != null) body.put("freshness", freshness);
        // 站点限定：博查用 include / exclude 两个独立字段，多个域名用 | 或 , 分隔（上限 100）
        if (options != null && options.sites() != null) body.put("include", options.sites());
        if (options != null && options.excludeSites() != null) body.put("exclude", options.excludeSites());

        Request request = new Request.Builder()
                .url(apiUrl)
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .post(RequestBody.create(JSON.toJSONString(body), JSON_TYPE))
                .build();

        try (Response response = http.newCall(request).execute()) {
            if (!response.isSuccessful() || response.body() == null) {
                if (response.code() == 401 || response.code() == 403) {
                    throw new IOException("bocha 鉴权失败(" + response.code()
                            + ")，请检查 bocha.api-key 是否有效且已领取资源包");
                }
                if (response.code() == 429) {
                    throw new IOException("bocha 触发限流(429)或资源包已用尽");
                }
                throw new IOException("bocha HTTP " + response.code());
            }

            JSONObject json = JSON.parseObject(response.body().string());
            if (json == null) return List.of();

            // 业务码：200 才算成功，其余按通道故障抛出，避免被当成「没搜到」
            Integer code = json.getInteger("code");
            if (code != null && code != 200) {
                throw new IOException("bocha 返回 code=" + code + " msg=" + json.getString("msg"));
            }

            JSONObject data = json.getJSONObject("data");
            JSONObject webPages = data == null ? json.getJSONObject("webPages") : data.getJSONObject("webPages");
            JSONArray values = webPages == null ? null : webPages.getJSONArray("value");
            if (values == null) return List.of();

            List<SearchItem> items = new ArrayList<>();
            for (int i = 0; i < values.size() && items.size() < want; i++) {
                JSONObject v = values.getJSONObject(i);
                if (v == null) continue;

                String url = v.getString("url");
                if (url == null || !url.startsWith("http")) continue;

                String title = HtmlText.clean(v.getString("name"), 0);
                if (title.isBlank()) title = HtmlText.clean(v.getString("siteName"), 0);
                if (title.isBlank()) continue;

                String text = v.getString("summary");
                if (text == null || text.isBlank()) text = v.getString("snippet");

                String site = HtmlText.clean(v.getString("siteName"), 0);
                String date = v.getString("datePublished");
                items.add(new SearchItem(title, url, decorate(HtmlText.clean(text, TEXT_MAX), site, date), name(), 0,
                        SearchItem.parseDate(date)));
            }
            return items;
        }
    }

    private static String decorate(String snippet, String site, String date) {
        StringBuilder sb = new StringBuilder();
        if (site != null && !site.isBlank()) sb.append("〔").append(site).append("〕");
        if (date != null && !date.isBlank()) {
            sb.append("发布 ").append(date.length() > 10 ? date.substring(0, 10) : date).append("：");
        }
        if (snippet != null && !snippet.isBlank()) sb.append(snippet);
        return sb.toString();
    }

    /** freshness → 博查的时间枚举（oneDay / oneWeek / oneMonth / oneYear）。 */
    private static String toFreshness(String freshness) {
        if (freshness == null) return null;
        return switch (freshness.trim().toLowerCase()) {
            case "day" -> "oneDay";
            case "week" -> "oneWeek";
            case "month" -> "oneMonth";
            case "year" -> "oneYear";
            default -> null;
        };
    }
}
