package com.example.demo.travel;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.URLEncoder;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.time.*;

/** 万象数据只读余票查询；该接口无需密钥，不提供票价。 */
@Slf4j
@Service
public class TrainAvailabilityService {
    private static final ZoneId ZONE = ZoneId.of("Asia/Shanghai");

    public String query(String origin, String destination, String date, String preferences) {
        String timestamp = ZonedDateTime.now(ZONE).toString();
        String header = "查询条件：" + origin + " → " + destination + "，乘车日期 " + date
                + "，偏好：" + (preferences == null ? "不限" : preferences)
                + "\n查询时间（北京时间）：" + timestamp
                + "\n来源：[万象数据余票接口](https://api.vsaa.cn/detail/119)（第三方查询）"
                + "\n[铁路12306官方查询与购票](https://www.12306.cn/index/)"
                + "\n票价：暂不可用，此接口未提供票价，不得根据旧时刻表或其他车次推算价格。"
                + "\n本系统未创建订单；官方入口需自行填写日期、车站并核对余票。\n";
        LocalDate travelDate = LocalDate.parse(date);
        if (travelDate.isAfter(LocalDate.now(ZONE).plusDays(14)))
            return header + "超出接口支持的15天（含今天）查询范围，未发起请求；这不代表无票。";
        try {
            URI uri = URI.create("https://api.vsaa.cn/api/toolbox/train/train.php?from=" + encode(origin)
                    + "&to=" + encode(destination) + "&date=" + encode(date) + "&limit=500");
            // 阻塞连接避免 Windows NIO 回环管道故障影响查询；禁止重定向到其他主机。
            HttpURLConnection connection = (HttpURLConnection) uri.toURL().openConnection();
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(25000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("Accept", "application/json");
            try {
                if (connection.getResponseCode() != 200) throw new IllegalStateException("上游HTTP状态异常");
                try (var input = connection.getInputStream()) {
                    return header + render(JSON.parseObject(new String(input.readAllBytes(), StandardCharsets.UTF_8)), date);
                }
            } finally {
                connection.disconnect();
            }
        } catch (Exception error) {
            log.warn("余票查询失败：{} → {}，异常类型={}", origin, destination, error.getClass().getSimpleName());
            return header + "余票查询失败，未确认余票，不代表无票，请打开12306核实。";
        }
    }

    static String render(JSONObject root, String date) {
        if (root == null || root.getIntValue("code") != 1)
            throw new IllegalStateException("上游未返回成功状态");
        JSONObject data = root.getJSONObject("data");
        if (data == null || !date.equals(data.getString("date")))
            throw new IllegalStateException("上游日期不匹配");
        JSONArray trains = data.getJSONArray("trains");
        if (trains == null) throw new IllegalStateException("缺少车次数据");
        StringBuilder out = new StringBuilder("上游缓存：")
                .append(data.getBoolean("cached")).append("；旧缓存回退：").append(data.getBoolean("stale"))
                .append("。上游文档说明可能缓存5分钟；本次查询时间不等于原始采集时间，原始采集时间未提供。\n");
        if (data.getBoolean("cached") == null || data.getBoolean("stale") == null
                || data.getBooleanValue("stale"))
            return out.append("上游数据新鲜度无法确认，不作为当前余票展示，请到12306核实。\n").toString();
        out.append("以下为查询快照，余票随时变化。只保留与指定车站匹配的记录；城市查询保留同城站。\n")
                .append("|车次|出发站|到达站|出发|到达|历时|各席别余票|票价|\n|---|---|---|---|---|---|---|---|\n");
        int matched = 0;
        for (int i = 0; i < trains.size(); i++) {
            JSONObject train = trains.getJSONObject(i);
            if (!matches(data.getJSONObject("from"), train, "from")
                    || !matches(data.getJSONObject("to"), train, "to")) continue;
            matched++;
            if (matched > 80) continue;
            StringBuilder seats = new StringBuilder();
            JSONArray values = train.getJSONArray("seats");
            if (values != null) for (int j = 0; j < values.size(); j++) {
                JSONObject seat = values.getJSONObject(j);
                if (!seats.isEmpty()) seats.append("；");
                seats.append(cell(seat.getString("name"))).append("：")
                        .append(cell(seat.getString("value")));
            }
            for (String key : new String[]{"code", "from", "to", "start", "arrive", "duration"})
                out.append('|').append(cell(train.getString(key)));
            out.append('|').append(seats.isEmpty() ? "未提供" : seats).append("|暂不可用|\n");
        }
        out.append("匹配车次数：").append(matched).append("；最多展示前80班，偏好由助手在上述实际返回班次中筛选，不得补造班次。\n");
        if (matched == 0) out.append("本次没有匹配车次，不能据此判定售罄，请核对车站和官方查询。\n");
        return out.toString();
    }

    private static boolean matches(JSONObject station, JSONObject train, String key) {
        if (station == null) throw new IllegalStateException("缺少站点解析信息");
        String match = station.getString("match");
        if ("city".equals(match)) return true;
        if (!"station".equals(match) && !"code".equals(match))
            throw new IllegalStateException("站点仅模糊匹配，需指定准确车站");
        return station.getString("name") != null && station.getString("name").equals(train.getString(key));
    }
    private static String cell(String value) {
        return value == null || value.isBlank() ? "未提供" : value.replace("|", "／").replace('\n', ' ').replace('\r', ' ');
    }
    private static String encode(String value) { return URLEncoder.encode(value, StandardCharsets.UTF_8); }
}
