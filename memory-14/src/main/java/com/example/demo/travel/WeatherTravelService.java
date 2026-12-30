package com.example.demo.travel;

import com.alibaba.fastjson2.JSONObject;
import com.example.demo.service.AmapService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.concurrent.CancellationException;

/** 按对话中已确认的城市、查询中心和类型查询周边地点，不由天气查询自动触发。 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WeatherTravelService {
    private final AmapService amap;

    public JSONObject nearby(String city, String anchor, String keyword) throws java.io.IOException {
        if (city == null || city.isBlank() || anchor == null || anchor.isBlank() || keyword == null || keyword.isBlank())
            throw new IllegalArgumentException("请提供城市、查询中心和地点类型");
        var geo = amap.geocode(anchor, city);
        var section = new JSONObject();
        addPlaces(section, geo.getLng() + "," + geo.getLat(), keyword, city);
        section.put("searchCenter", geo.getFormattedAddress());
        section.put("queriedAt", ZonedDateTime.now(ZoneId.of("Asia/Shanghai")).toString());
        return section;
    }

    private void addPlaces(JSONObject section, String center, String keyword, String city) {
        checkCancelled();
        try {
            var places = amap.searchNearbyPois(center, keyword, 5000, 3);
            section.put("status", places.isEmpty() ? "EMPTY" : "OK");
            section.put("places", places.stream().map(p -> JSONObject.of("name", p.getName(), "address", p.getAddress(),
                    "distanceMeters", p.getDistance(), "mapUrl", amap.buildMarkerUrl(p.getLng(), p.getLat(), p.getName()))).toList());
            section.put("provider", "高德地图");
            section.put("notice", "距查询中心5公里内的地图地点候选，非个人当前位置；营业、价格、饮食禁忌及房态需另行核实。");
        } catch (CancellationException cancelled) {
            throw cancelled;
        } catch (Exception error) {
            log.warn("旅行周边查询失败：city={} keyword={} type={}", city, keyword, error.getClass().getSimpleName());
            section.put("status", "UNAVAILABLE");
            section.put("notice", "本项地图查询未完成，没有已核实的地点候选。");
        }
    }

    private static void checkCancelled() {
        if (Thread.currentThread().isInterrupted()) throw new CancellationException("对话已取消");
    }
}
