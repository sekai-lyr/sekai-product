package com.example.demo.travel;

import com.alibaba.fastjson2.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

/** 通过飞猪官方CLI完成签名和MCP传输，仅调用搜索，不创建订单。 */
@Slf4j
@Service
public class FlyaiTravelService {
    private final String apiKey, nodeCommand, runnerPath;
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");
    private static final Map<String, String> FLAGS = Map.ofEntries(
            Map.entry("origin", "--origin"), Map.entry("destination", "--destination"), Map.entry("depDate", "--dep-date"),
            Map.entry("seatClassName", "--seat-class-name"), Map.entry("transportNo", "--transport-no"),
            Map.entry("depHourStart", "--dep-hour-start"), Map.entry("depHourEnd", "--dep-hour-end"),
            Map.entry("maxPrice", "--max-price"), Map.entry("destName", "--dest-name"), Map.entry("keyWords", "--key-words"),
            Map.entry("poiName", "--poi-name"), Map.entry("checkInDate", "--check-in-date"), Map.entry("checkOutDate", "--check-out-date"),
            Map.entry("hotelBedTypes", "--hotel-bed-types"), Map.entry("hotelStars", "--hotel-stars"), Map.entry("sort", "--sort"),
            Map.entry("cityName", "--city-name"), Map.entry("keyword", "--keyword"));

    public FlyaiTravelService(@Value("${flyai.api-key:}") String apiKey,
                             @Value("${flyai.node-command:node}") String nodeCommand,
                             @Value("${flyai.runner-path:tools/flyai-runner.cjs}") String runnerPath) {
        this.apiKey = apiKey; this.nodeCommand = nodeCommand; this.runnerPath = runnerPath;
    }
    public boolean configured() { return apiKey != null && !apiKey.isBlank(); }

    public JSONObject query(String owner, String kind, JSONObject arguments) {
        TravelPlanningService.requireOwner(owner);
        List<String> command = command(kind, arguments);
        if (!configured()) return JSONObject.of("status", "NOT_CONFIGURED", "notice", "未配置飞猪FLYAI_API_KEY，未查询报价。");
        try { return normalize(kind, arguments, run(command)); }
        catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            log.warn("飞猪搜索被取消：kind={}", kind);
            return JSONObject.of("status", "CANCELLED", "notice", "查询已取消，未确认报价或购买入口。");
        } catch (Exception error) {
            log.warn("飞猪搜索失败：kind={} type={}", kind, error.getClass().getSimpleName());
            return JSONObject.of("status", "UNAVAILABLE", "provider", "飞猪AI开放平台", "queriedAt", ZonedDateTime.now(ZONE).toString(),
                    "notice", "飞猪接口未完成，不能确认报价或购买链接，不代表售罄。请检查Key、额度或CLI运行环境。");
        }
    }

    static List<String> command(String kind, JSONObject arguments) {
        if (arguments == null) throw new IllegalArgumentException("请提供查询条件");
        Set<String> allowed;
        String name;
        switch (kind) {
            case "FLIGHT" -> {
                name = "search-flight";
                allowed = Set.of("origin", "destination", "depDate", "seatClassName", "transportNo", "depHourStart", "depHourEnd", "maxPrice");
                text(arguments, "origin"); text(arguments, "destination"); day(arguments.getString("depDate"));
            }
            case "HOTEL" -> {
                name = "search-hotel";
                allowed = Set.of("destName", "keyWords", "poiName", "checkInDate", "checkOutDate", "hotelBedTypes", "hotelStars", "maxPrice", "sort");
                text(arguments, "destName"); day(arguments.getString("checkInDate")); day(arguments.getString("checkOutDate"));
                if (!LocalDate.parse(arguments.getString("checkOutDate")).isAfter(LocalDate.parse(arguments.getString("checkInDate"))))
                    throw new IllegalArgumentException("退房须晚于入住");
            }
            case "ATTRACTION" -> { name = "search-poi"; allowed = Set.of("cityName", "keyword"); text(arguments, "cityName"); text(arguments, "keyword"); }
            default -> throw new IllegalArgumentException("类型须为FLIGHT/HOTEL/ATTRACTION");
        }
        List<String> result = new ArrayList<>(List.of(name));
        for (String key : arguments.keySet()) {
            if (!allowed.contains(key)) throw new IllegalArgumentException("不支持的查询字段：" + key);
            String value = text(arguments, key);
            if (Set.of("depHourStart", "depHourEnd").contains(key)) {
                int hour = Integer.parseInt(value); if (hour < 0 || hour > 23) throw new IllegalArgumentException("时段须在0—23点");
            }
            if (key.equals("maxPrice") && new java.math.BigDecimal(value).signum() <= 0) throw new IllegalArgumentException("价格上限须为正数");
            result.add(FLAGS.get(key)); result.add(value);
        }
        return result;
    }

    JSONObject run(List<String> arguments) throws Exception {
        if (!Files.isRegularFile(Path.of(runnerPath))) throw new IllegalStateException("飞猪CLI启动文件不存在");
        List<String> command = new ArrayList<>(List.of(nodeCommand, runnerPath)); command.addAll(arguments);
        ProcessBuilder builder = new ProcessBuilder(command);
        builder.environment().put("FLYAI_API_KEY", apiKey); builder.environment().put("FLYAI_JSON", "1");
        builder.environment().keySet().removeIf(key -> key.startsWith("DEBUG_FLYAI"));
        Process process = builder.start();
        CompletableFuture<byte[]> output = CompletableFuture.supplyAsync(() -> read(process.getInputStream()));
        CompletableFuture<byte[]> errors = CompletableFuture.supplyAsync(() -> read(process.getErrorStream()));
        try {
            if (!process.waitFor(40, TimeUnit.SECONDS)) throw new TimeoutException("飞猪查询超时");
            byte[] bytes = output.get(2, TimeUnit.SECONDS); byte[] stderr = errors.get(2, TimeUnit.SECONDS);
            if (process.exitValue() != 0 || bytes.length > 1000000) throw new IllegalStateException("飞猪CLI未正常返回");
            if (stderr.length > 0) log.warn("飞猪CLI返回诊断信息，长度={}", stderr.length);
            return JSON.parseObject(new String(bytes, StandardCharsets.UTF_8));
        } finally {
            if (process.isAlive()) process.destroyForcibly();
            process.getInputStream().close(); process.getErrorStream().close(); process.getOutputStream().close();
        }
    }
    private static byte[] read(java.io.InputStream input) {
        try { return input.readNBytes(1000001); }
        catch (java.io.IOException error) { throw new CompletionException(error); }
    }

    static JSONObject normalize(String kind, JSONObject arguments, JSONObject root) {
        if (root == null || root.getInteger("status") == null || root.getIntValue("status") != 0
                || root.getJSONObject("data") == null || root.getJSONObject("data").getJSONArray("itemList") == null)
            throw new IllegalStateException("飞猪业务查询未成功");
        JSONArray source = root.getJSONObject("data").getJSONArray("itemList"), items = new JSONArray();
        for (int i = 0; i < Math.min(10, source.size()); i++) {
            JSONObject row = source.getJSONObject(i);
            if (kind.equals("FLIGHT")) {
                JSONArray journeys = row.getJSONArray("journeys");
                JSONArray segments = journeys == null || journeys.isEmpty() ? null : journeys.getJSONObject(0).getJSONArray("segments");
                if (segments == null || segments.isEmpty() || segments.getJSONObject(0).getString("depDateTime") == null
                        || !segments.getJSONObject(0).getString("depDateTime").startsWith(arguments.getString("depDate") + " "))
                    throw new IllegalStateException("飞猪返回航班日期不匹配");
            }
            JSONObject item = new JSONObject();
            String[] fields = kind.equals("FLIGHT") ? new String[]{"journeys", "ticketPrice", "totalDuration", "tags"}
                    : kind.equals("HOTEL") ? new String[]{"name", "address", "price", "rate", "star", "interestsPoi", "latitude", "longitude"}
                    : new String[]{"name", "address", "category", "poiLevel", "ticketInfo", "freePoiStatus", "latitude", "longitude"};
            for (String field : fields) if (row.containsKey(field)) item.put(field, row.get(field));
            String link = row.getString(kind.equals("HOTEL") ? "detailUrl" : "jumpUrl");
            item.put("bookingUrl", productLink(link) ? link : null);
            items.add(item);
        }
        return JSONObject.of("status", items.isEmpty() ? "NO_RESULTS" : "OK", "provider", "飞猪AI开放平台（官方CLI 1.0.16）",
                "source", "https://flyai.open.fliggy.com/docs", "queriedAt", ZonedDateTime.now(ZONE).toString(),
                "providerUpdatedAt", null, "requestedConditions", arguments, "items", items,
                "notice", "价格为供应商本次返回快照，未给出的价格/税费/房型保持未知，不按0元或免费补齐。未提供原始更新时间或缓存标记，查询时间不等于采集时间。接口无人数参数，不把显示价当多人总价；quantity为供应商显示值，不保证精确库存。"
                        + "bookingUrl是对应商品的原始跳转链接，须原样保留，不改成首页、不重写商品ID。可能要求登录或在手机打开；最终价格、日期、人数、房型/票种及取消规则以供应商页面为准。未创建订单或付款。");
    }
    static boolean productLink(String value) {
        if (value == null) return false;
        try {
            URI uri = URI.create(value); String host = uri.getHost();
            return "https".equals(uri.getScheme()) && uri.getUserInfo() == null && host != null
                    && (host.equals("router.feizhu.com") || host.endsWith(".fliggy.com") || host.endsWith(".taobao.com"))
                    && (uri.getPort() == -1 || uri.getPort() == 443) && uri.getPath() != null && !uri.getPath().isBlank() && !uri.getPath().equals("/");
        } catch (IllegalArgumentException error) {
            log.warn("飞猪返回的商品链接格式无效"); return false;
        }
    }
    private static String text(JSONObject value, String field) {
        String text = value.getString(field);
        if (text == null || text.isBlank() || text.length() > 300 || text.indexOf('\0') >= 0) throw new IllegalArgumentException("查询字段无效：" + field);
        return text.trim();
    }
    private static void day(String value) {
        if (value == null || LocalDate.parse(value).isBefore(LocalDate.now(ZONE))) throw new IllegalArgumentException("日期须为今天或未来");
    }
}
