package com.example.demo.travel;

import com.example.demo.config.AmapConfig;
import com.example.demo.service.AmapService;
import com.example.demo.web.Result;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 足迹接口：用户身份始终取自登录会话。 */
@RestController
@RequestMapping("/api/travel")
public class FootprintController {
    private final FootprintService footprints;
    private final GeoDataService geo;
    private final AmapService amap;
    private final AmapConfig amapConfig;

    public FootprintController(FootprintService footprints, GeoDataService geo,
                               AmapService amap, AmapConfig amapConfig) {
        this.footprints = footprints;
        this.geo = geo;
        this.amap = amap;
        this.amapConfig = amapConfig;
    }

    @GetMapping("/footprints")
    public Result<List<Map<String, Object>>> list(HttpSession session) {
        return footprints.list(owner(session));
    }

    @PostMapping("/footprints")
    public Result<Map<String, Object>> create(@RequestBody Map<String, Object> body, HttpSession session) {
        return footprints.create(body, owner(session));
    }

    @PutMapping("/footprints/{id}")
    public Result<Map<String, Object>> update(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                             HttpSession session) {
        return footprints.update(id, body, owner(session));
    }

    @DeleteMapping("/footprints/{id}")
    public Result<String> delete(@PathVariable Long id, HttpSession session) {
        return footprints.delete(id, owner(session));
    }

    @PostMapping("/footprints/images")
    public Result<Map<String, Object>> upload(@RequestParam("file") MultipartFile file, HttpSession session) {
        return footprints.upload(file, owner(session));
    }

    /** 航线地图的落点搜索：把城市名换成坐标与行政区，供新增足迹使用。 */
    @GetMapping("/footprints/geocode")
    public Result<Map<String, Object>> geocode(@RequestParam("keyword") String keyword, HttpSession session) {
        owner(session);
        String query = keyword == null ? "" : keyword.trim();
        if (query.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请输入城市或地点名称");
        }
        if (query.length() > 60) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "搜索词过长");
        }
        String key = amapConfig.getApiKey();
        if (key == null || key.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "未配置高德 Key，请使用本地城市搜索");
        }
        try {
            AmapService.GeocodeResult result = amap.geocode(query);
            Map<String, Object> data = new LinkedHashMap<>();
            data.put("lng", Double.parseDouble(result.getLng()));
            data.put("lat", Double.parseDouble(result.getLat()));
            data.put("province", blank(result.getProvince()) ? "" : result.getProvince());
            data.put("city", blank(result.getCity()) ? "" : result.getCity());
            data.put("district", blank(result.getDistrict()) ? "" : result.getDistrict());
            data.put("adcode", blank(result.getAdcode()) ? "" : result.getAdcode());
            data.put("address", blank(result.getFormattedAddress()) ? "" : result.getFormattedAddress());
            String regionName = !blank(result.getCity()) ? result.getCity()
                    : !blank(result.getDistrict()) ? result.getDistrict() : result.getProvince();
            data.put("regionName", blank(regionName) ? query : regionName);
            data.put("parentName", blank(result.getProvince()) ? "" : result.getProvince());
            data.put("regionCode", provinceCode(result.getAdcode()));
            return Result.success(data);
        } catch (IOException error) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "地点搜索失败：" + error.getMessage());
        }
    }

    /** 把六位 adcode 归并到省级（前两位 + 0000），用于点亮省份。 */
    private static String provinceCode(String adcode) {
        if (adcode == null || !adcode.matches("\\d{6}")) {
            return "";
        }
        return adcode.substring(0, 2) + "0000";
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank() || "[]".equals(value);
    }

    @GetMapping(value = "/geo/children", produces = "application/json;charset=UTF-8")
    public String children(@RequestParam String adcode, HttpSession session) {
        owner(session);
        return geo.children(adcode);
    }

    private String owner(HttpSession session) {
        Object user = session.getAttribute("user");
        if (user == null || user.toString().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
        }
        return user.toString();
    }
}
