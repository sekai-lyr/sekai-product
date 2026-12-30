package com.example.demo.agent.search;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * 检索费用与调用量计量。
 *
 * 解决的问题很具体：博查按次计费、百度千帆按次计费、搜狗免费但会反爬，
 * 三个通道混在一条链路里跑，不记账的话「这个月花了多少钱」只能等账单来告诉，
 * 而账单无法回答「哪条链路在烧钱」「缓存到底省了多少」。
 *
 * 口径说明（重要，避免把估算当成账单）：
 *  - 单价是**目录价**，写在配置里，可随官网调价改；程序按「尝试次数」记账，
 *    包括失败与限流的尝试——上游多为触发即计费，宁可高估，不要少算；
 *  - 鉴权失败这类根本没进入计费流程的请求没有单独剔除，所以数字是**上限估算**；
 *  - 缓存命中单独计次，成本为 0，这是缓存的真实收益，必须能看见。
 *
 * 状态按自然日滚动：跨天时先把前一天汇总打到日志，再清零。
 * 进程内计数 + 一个小的 JSON 快照文件（可关闭）——重启不会让当天的账凭空消失。
 */
public class SearchMeter {

    private static final Logger logger = LoggerFactory.getLogger(SearchMeter.class);

    /** 单价单位：微元（1 元 = 1_000_000），用整数累加避免浮点误差把 0.036 累成 0.03599999。 */
    private static final long MICROS_PER_YUAN = 1_000_000L;

    private final Map<String, Long> unitPriceMicros;
    private final Path stateFile;

    private final Map<String, Channel> channels = new LinkedHashMap<>();
    private LocalDate day = LocalDate.now();
    private long requests;
    private long cacheHits;

    /**
     * @param unitPriceMicros 通道名 → 每次调用单价（微元）
     * @param stateFile       当天计数的落盘位置；null 表示只在内存里记
     */
    public SearchMeter(Map<String, Long> unitPriceMicros, Path stateFile) {
        this.unitPriceMicros = Map.copyOf(unitPriceMicros);
        this.stateFile = stateFile;
        load();
    }

    /** 一次工具调用（对应一个用户提问里的一次检索），用于算缓存命中率。 */
    public synchronized void recordRequest() {
        rollover();
        requests++;
    }

    public synchronized void recordCacheHit() {
        rollover();
        cacheHits++;
    }

    /**
     * 一次通道调用。
     *
     * @param success 是否拿到响应（空结果也算成功——通道是通的）
     * @param items   该通道返回的条目数
     */
    public synchronized void recordCall(String provider, boolean success, int items, long elapsedMs) {
        rollover();
        Channel ch = channels.computeIfAbsent(provider, Channel::new);
        ch.calls++;
        if (success) {
            ch.succeeded++;
        } else {
            ch.failed++;
        }
        ch.items += Math.max(items, 0);
        ch.latencyMs += Math.max(elapsedMs, 0);
        ch.costMicros += unitPriceMicros.getOrDefault(provider, 0L);
        persist();
    }

    /** 本次调用产生的费用，用于逐次日志；未配置单价的通道返回 0。 */
    public synchronized String costOfCall(String provider) {
        return yuan(unitPriceMicros.getOrDefault(provider, 0L));
    }

    /** 给日志用的一行摘要：今天的账，一行看完。 */
    public synchronized String briefLine() {
        long totalCalls = channels.values().stream().mapToLong(c -> c.calls).sum();
        return "今日 " + yuan(totalCostMicros()) + "｜通道调用 " + totalCalls + " 次｜缓存命中 "
                + cacheHits + "/" + requests;
    }

    /** 全量快照，供 /api/search/usage 输出，也用于跨天日志。 */
    public synchronized Map<String, Object> snapshot() {
        Map<String, Object> root = new LinkedHashMap<>();
        root.put("date", day.toString());
        root.put("requests", requests);
        root.put("cacheHits", cacheHits);
        root.put("cacheHitRate", requests == 0 ? 0.0 : round((double) cacheHits / requests, 3));
        root.put("totalCalls", channels.values().stream().mapToLong(c -> c.calls).sum());
        root.put("totalCostYuan", round(totalCostMicros() / (double) MICROS_PER_YUAN, 4));

        List<Map<String, Object>> detail = new java.util.ArrayList<>();
        for (Channel ch : channels.values()) {
            Map<String, Object> one = new LinkedHashMap<>();
            one.put("channel", ch.name);
            one.put("calls", ch.calls);
            one.put("succeeded", ch.succeeded);
            one.put("failed", ch.failed);
            one.put("items", ch.items);
            one.put("avgLatencyMs", ch.calls == 0 ? 0 : ch.latencyMs / ch.calls);
            one.put("unitPriceYuan", round(unitPriceMicros.getOrDefault(ch.name, 0L) / (double) MICROS_PER_YUAN, 4));
            one.put("costYuan", round(ch.costMicros / (double) MICROS_PER_YUAN, 4));
            detail.add(one);
        }
        root.put("channels", detail);
        root.put("note", "按目录价 × 尝试次数估算，含失败尝试；以服务商账单为准");
        return root;
    }

    private long totalCostMicros() {
        return channels.values().stream().mapToLong(c -> c.costMicros).sum();
    }

    /* ================= 跨天与落盘 ================= */

    private void rollover() {
        LocalDate today = LocalDate.now();
        if (today.equals(day)) return;
        logger.info("[SearchMeter] {} 检索汇总：{} 次请求，缓存命中 {}，总费用 {}，通道明细 {}",
                day, requests, cacheHits, yuan(totalCostMicros()), snapshot().get("channels"));
        day = today;
        requests = 0;
        cacheHits = 0;
        channels.clear();
        persist();
    }

    private void load() {
        if (stateFile == null || !Files.isRegularFile(stateFile)) return;
        try {
            JSONObject json = JSON.parseObject(Files.readString(stateFile, StandardCharsets.UTF_8));
            if (json == null) return;
            LocalDate saved = LocalDate.parse(json.getString("date"));
            if (!saved.equals(LocalDate.now())) return;   // 隔天的账不继承
            day = saved;
            requests = json.getLongValue("requests");
            cacheHits = json.getLongValue("cacheHits");
            JSONArray list = json.getJSONArray("channels");
            if (list != null) {
                for (int i = 0; i < list.size(); i++) {
                    JSONObject one = list.getJSONObject(i);
                    if (one == null) continue;
                    Channel ch = new Channel(one.getString("name"));
                    ch.calls = one.getLongValue("calls");
                    ch.succeeded = one.getLongValue("succeeded");
                    ch.failed = one.getLongValue("failed");
                    ch.items = one.getLongValue("items");
                    ch.latencyMs = one.getLongValue("latencyMs");
                    ch.costMicros = one.getLongValue("costMicros");
                    channels.put(ch.name, ch);
                }
            }
            logger.info("[SearchMeter] 已恢复今日计数：{}", briefLine());
        } catch (Exception e) {
            // 计量文件坏了绝不能影响检索本身
            logger.warn("[SearchMeter] 恢复计数失败，从零开始：{}", e.toString());
        }
    }

    private void persist() {
        if (stateFile == null) return;
        try {
            if (stateFile.getParent() != null) Files.createDirectories(stateFile.getParent());
            JSONObject json = new JSONObject();
            json.put("date", day.toString());
            json.put("requests", requests);
            json.put("cacheHits", cacheHits);
            JSONArray list = new JSONArray();
            for (Channel ch : channels.values()) {
                JSONObject one = new JSONObject();
                one.put("name", ch.name);
                one.put("calls", ch.calls);
                one.put("succeeded", ch.succeeded);
                one.put("failed", ch.failed);
                one.put("items", ch.items);
                one.put("latencyMs", ch.latencyMs);
                one.put("costMicros", ch.costMicros);
                list.add(one);
            }
            json.put("channels", list);
            Files.writeString(stateFile, json.toJSONString(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            logger.warn("[SearchMeter] 写计数文件失败（不影响检索）：{}", e.toString());
        }
    }

    private static String yuan(long micros) {
        return "¥" + String.format(Locale.ROOT, "%.3f", micros / (double) MICROS_PER_YUAN);
    }

    private static double round(double v, int scale) {
        double factor = Math.pow(10, scale);
        return Math.round(v * factor) / factor;
    }

    /** 单个通道的累计值（可变，读写在 SearchMeter 的 synchronized 方法内）。 */
    private static final class Channel {
        private final String name;
        private long calls;
        private long succeeded;
        private long failed;
        private long items;
        private long latencyMs;
        private long costMicros;

        private Channel(String name) {
            this.name = name == null ? "unknown" : name;
        }
    }
}
