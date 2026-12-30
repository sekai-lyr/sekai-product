package com.example.demo.service;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.config.AmapConfig;
import com.example.demo.core.TtlCache;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
/**
高德地图服务。
 * 调用高德地图API提供地理编码、逆地理编码、POI搜索等功能。
 */
public class AmapService {

    private static final Logger log = LoggerFactory.getLogger(AmapService.class);

    private final OkHttpClient okHttpClient;
    private final AmapConfig amapConfig;

    /** 地理编码缓存：地址+城市 为键，24 小时过期（地理编码结果基本不变） */
    private final TtlCache<String, GeocodeResult> geocodeCache = new TtlCache<>(24 * 3600 * 1000L, 512);

    public AmapService(OkHttpClient okHttpClient, AmapConfig amapConfig) {
        this.okHttpClient = okHttpClient;
        this.amapConfig = amapConfig;
    }

    public GeocodeResult geocode(String address) throws IOException {
        return geocode(address, null);
    }

    public GeocodeResult geocode(String address, String city) throws IOException {
        String cacheKey = (address == null ? "" : address.trim().toLowerCase())
                + "|" + (city == null ? "" : city.trim().toLowerCase());
        GeocodeResult cached = geocodeCache.get(cacheKey);
        if (cached != null) return cached;

        StringBuilder url = new StringBuilder(amapConfig.getBaseUrl())
                .append("/geocode/geo?key=").append(amapConfig.getApiKey())
                .append("&address=").append(urlEncode(address));
        if (city != null && !city.isBlank()) {
            url.append("&city=").append(urlEncode(city));
        }
        url.append("&output=JSON");

        String body = executeGet(url.toString());
        log.debug("[Amap] Geocode response: {}", body);

        JSONObject json = JSON.parseObject(body);
        if (!"1".equals(json.getString("status"))) {
            throw new IOException("高德地理编码错误: " + json.getString("info"));
        }

        JSONArray geocodes = json.getJSONArray("geocodes");
        if (geocodes == null || geocodes.isEmpty()) {
            throw new IOException("未找到地址对应的坐标: " + address);
        }

        JSONObject geo = geocodes.getJSONObject(0);
        String location = geo.getString("location");
        String[] parts = location.split(",");

        GeocodeResult result = new GeocodeResult();
        result.setLng(parts[0]);
        result.setLat(parts[1]);
        result.setFormattedAddress(geo.getString("formatted_address"));
        result.setProvince(geo.getString("province"));
        result.setCity(geo.getString("city"));
        result.setDistrict(geo.getString("district"));
        result.setAdcode(geo.getString("adcode"));
        geocodeCache.put(cacheKey, result);
        return result;
    }

    public List<PoiItem> searchNearbyPois(String lngLat, String keyword, int radius, int offset) throws IOException {
        String url = amapConfig.getBaseUrl() + "/place/around?key=" + amapConfig.getApiKey()
                + "&location=" + lngLat
                + "&keywords=" + urlEncode(keyword)
                + "&radius=" + radius
                + "&offset=" + offset
                + "&extensions=base"
                + "&output=JSON";

        String body = executeGet(url);
        log.debug("[Amap] POI search response: {}", body);

        JSONObject json = JSON.parseObject(body);
        if (!"1".equals(json.getString("status"))) {
            throw new IOException("高德POI搜索错误: " + json.getString("info"));
        }

        JSONArray pois = json.getJSONArray("pois");
        List<PoiItem> results = new ArrayList<>();
        if (pois == null) return results;

        for (int i = 0; i < pois.size(); i++) {
            JSONObject p = pois.getJSONObject(i);
            PoiItem item = new PoiItem();
            item.setId(p.getString("id"));
            item.setName(p.getString("name"));
            item.setAddress(p.getString("address"));
            item.setTel(p.getString("tel"));
            item.setBusinessArea(p.getString("business_area"));
            item.setType(p.getString("type"));
            item.setDistance(p.getString("distance"));

            String loc = p.getString("location");
            if (loc != null) {
                String[] parts = loc.split(",");
                item.setLng(parts.length > 0 ? parts[0] : null);
                item.setLat(parts.length > 1 ? parts[1] : null);
            }

            results.add(item);
        }

        return results;
    }

    /** 返回结构化路线摘要，距离为米、耗时为秒；不返回超长轨迹。 */
    public JSONObject route(String origin, String destination, String city, String mode) throws IOException {
        if (origin == null || origin.isBlank() || destination == null || destination.isBlank())
            throw new IllegalArgumentException("请提供明确的出发地和目的地");
        if (!java.util.Set.of("walking", "driving", "transit").contains(mode))
            throw new IllegalArgumentException("交通方式须为 walking、driving 或 transit");
        if (city == null || city.isBlank()) throw new IllegalArgumentException("请提供所在城市，避免同名地点歧义");
        GeocodeResult from = geocode(origin, city), to = geocode(destination, city);
        String path = mode.equals("transit") ? "transit/integrated" : mode;
        String url = amapConfig.getBaseUrl() + "/direction/" + path + "?key=" + amapConfig.getApiKey()
                + "&origin=" + urlEncode(from.getLng() + "," + from.getLat())
                + "&destination=" + urlEncode(to.getLng() + "," + to.getLat())
                + "&city=" + urlEncode(city) + "&cityd=" + urlEncode(to.getCity()) + "&extensions=base&output=JSON";
        JSONObject json = JSON.parseObject(executeGet(url));
        if (!"1".equals(json.getString("status"))) throw new IOException("高德路线查询失败: " + json.getString("info"));
        JSONObject route = json.getJSONObject("route");
        JSONArray paths = route == null ? null : route.getJSONArray(mode.equals("transit") ? "transits" : "paths");
        if (paths == null || paths.isEmpty()) throw new IOException("未查到该交通方式的路线，请换一种方式或细化地址");
        JSONArray alternatives = new JSONArray();
        for (int i = 0; i < Math.min(3, paths.size()); i++) {
            JSONObject item = paths.getJSONObject(i);
            JSONArray instructions = new JSONArray();
            JSONArray steps = item.getJSONArray("steps");
            if (steps != null) for (int j = 0; j < Math.min(15, steps.size()); j++)
                instructions.add(steps.getJSONObject(j).getString("instruction"));
            JSONArray segments = item.getJSONArray("segments");
            if (segments != null) for (int j = 0; j < Math.min(10, segments.size()); j++) {
                JSONObject bus = segments.getJSONObject(j).getJSONObject("bus");
                JSONArray lines = bus == null ? null : bus.getJSONArray("buslines");
                if (lines != null && !lines.isEmpty()) instructions.add(lines.getJSONObject(0).getString("name"));
            }
            StringBuilder geometry = new StringBuilder();
            if (steps != null) for (int j = 0; j < steps.size(); j++)
                geometry.append(java.util.Objects.toString(steps.getJSONObject(j).getString("polyline"), ""));
            if (segments != null) for (int j = 0; j < segments.size(); j++) {
                JSONObject segment = segments.getJSONObject(j);
                JSONObject walking = segment.getJSONObject("walking");
                JSONArray walkingSteps = walking == null ? null : walking.getJSONArray("steps");
                if (walkingSteps != null) for (int k = 0; k < walkingSteps.size(); k++)
                    geometry.append(java.util.Objects.toString(walkingSteps.getJSONObject(k).getString("polyline"), ""));
                JSONObject bus = segment.getJSONObject("bus");
                JSONArray lines = bus == null ? null : bus.getJSONArray("buslines");
                if (lines != null && !lines.isEmpty()) geometry.append(java.util.Objects.toString(lines.getJSONObject(0).getString("polyline"), ""));
            }
            String fingerprint = null;
            if (!geometry.isEmpty()) try {
                fingerprint = java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256")
                        .digest((mode + "|" + from.getLng() + "," + from.getLat() + "|" + to.getLng() + "," + to.getLat() + "|" + geometry)
                                .getBytes(StandardCharsets.UTF_8)));
            } catch (java.security.NoSuchAlgorithmException error) { throw new IllegalStateException(error); }
            alternatives.add(JSONObject.of("routeFingerprint", fingerprint, "distanceMeters", item.getString("distance"),
                    "durationSeconds", item.getString("duration"), "instructions", instructions));
        }
        String nav = buildWebNavigationUrl(from.getLng(), from.getLat(), origin, to.getLng(), to.getLat(), destination)
                .replace("mode=car", "mode=" + (mode.equals("walking") ? "walk" : mode.equals("transit") ? "bus" : "car"));
        return JSONObject.of("provider", "高德地图", "queriedAt", java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Shanghai")).toString(),
                "origin", from.getFormattedAddress(), "destination", to.getFormattedAddress(), "mode", mode,
                "alternatives", alternatives, "navigationUrl", nav, "notice", "路线耗时为查询时估算，实际路况以高德导航为准，不是持续实时导航。");
    }

    /** 浏览器WGS84坐标通过官方接口转为高德坐标，避免坐标系混用。 */
    public JSONObject convertGps(double longitude,double latitude)throws IOException{
        String point=String.format(java.util.Locale.ROOT,"%.6f,%.6f",longitude,latitude);
        JSONObject value=JSON.parseObject(executeGet(amapConfig.getBaseUrl()+"/assistant/coordinate/convert?key="+amapConfig.getApiKey()
                +"&locations="+urlEncode(point)+"&coordsys=gps&output=JSON"));
        if(!"1".equals(value.getString("status")))throw new IOException("高德坐标转换未完成");
        JSONArray converted=liveCoordinates(value.getString("locations"));
        return JSONObject.of("longitude",converted.getDouble(0),"latitude",converted.getDouble(1),"coordinateSystem","GCJ02");
    }
    /** 道路与设施数据库资料，不是对实时障碍的观测。 */
    public JSONObject regionAt(double longitude,double latitude,int radius)throws IOException{
        String point=String.format(java.util.Locale.ROOT,"%.6f,%.6f",longitude,latitude);
        JSONObject value=JSON.parseObject(executeGet(amapConfig.getBaseUrl()+"/geocode/regeo?key="+amapConfig.getApiKey()
                +"&location="+urlEncode(point)+"&radius="+radius+"&extensions=all&roadlevel=0&output=JSON"));
        if(!"1".equals(value.getString("status"))||value.getJSONObject("regeocode")==null)throw new IOException("高德周边道路查询未完成");
        JSONObject geo=value.getJSONObject("regeocode");
        JSONArray roads=new JSONArray(),crossings=new JSONArray(),pois=new JSONArray();
        for(Object raw:geo.getJSONArray("roads")==null?new JSONArray():geo.getJSONArray("roads")){
            JSONObject row=(JSONObject)raw;roads.add(JSONObject.of("name",row.getString("name"),"distanceMeters",row.getString("distance"),"direction",row.getString("direction"),"location",row.getString("location")));
            if(roads.size()>=10)break;
        }
        for(Object raw:geo.getJSONArray("roadinters")==null?new JSONArray():geo.getJSONArray("roadinters")){
            JSONObject row=(JSONObject)raw;crossings.add(JSONObject.of("distanceMeters",row.getString("distance"),"direction",row.getString("direction"),
                    "firstRoad",row.getString("first_name"),"secondRoad",row.getString("second_name"),"location",row.getString("location")));
            if(crossings.size()>=10)break;
        }
        for(Object raw:geo.getJSONArray("pois")==null?new JSONArray():geo.getJSONArray("pois")){
            JSONObject row=(JSONObject)raw;pois.add(JSONObject.of("name",row.getString("name"),"type",row.getString("type"),"address",row.getString("address"),
                    "distanceMeters",row.getString("distance"),"location",row.getString("location")));
            if(pois.size()>=15)break;
        }
        return JSONObject.of("provider","高德地图","address",geo.getString("formatted_address"),"roads",roads,"crossings",crossings,"places",pois,
                "radiusMeters",radius,"queriedAt",java.time.Instant.now().toString(),"sourceType","MAP_DATABASE",
                "notice","道路和地点资料不证明当前坡道、电梯、施工、人流或台阶状态；未覆盖的区域保留未知。");
    }
    /** 从设备当前位置规划步行，保留逐段几何用于进度和偏离检测。 */
    public JSONObject walkingAt(double longitude,double latitude,String city,String destination)throws IOException{
        if(city==null||city.isBlank()||destination==null||destination.isBlank())throw new IllegalArgumentException("请确认目标城市和具体入口");
        GeocodeResult target=geocode(destination,city);
        String point=String.format(java.util.Locale.ROOT,"%.6f,%.6f",longitude,latitude);
        JSONObject value=JSON.parseObject(executeGet(amapConfig.getBaseUrl()+"/direction/walking?key="+amapConfig.getApiKey()
                +"&origin="+urlEncode(point)+"&destination="+urlEncode(target.getLng()+","+target.getLat())+"&output=JSON"));
        JSONObject route=value.getJSONObject("route");
        if(!"1".equals(value.getString("status"))||route==null||route.getJSONArray("paths")==null||route.getJSONArray("paths").isEmpty())
            throw new IOException("当前位置步行路线未查到");
        JSONObject path=route.getJSONArray("paths").getJSONObject(0);
        JSONArray steps=new JSONArray(),points=new JSONArray();boolean truncated=false;
        JSONArray rawSteps=path.getJSONArray("steps");
        if(rawSteps!=null)for(Object raw:rawSteps){
            if(steps.size()>=300){truncated=true;break;}
            JSONObject step=(JSONObject)raw;JSONArray geometry=new JSONArray();
            String polyline=step.getString("polyline");
            if(polyline!=null)for(String pair:polyline.split(";")){
                if(points.size()>=30000){truncated=true;break;}
                JSONArray coordinates=liveCoordinates(pair);
                geometry.add(coordinates);points.add(coordinates);
            }
            steps.add(JSONObject.of("instruction",step.getString("instruction"),"road",step.getString("road"),
                    "distanceMeters",step.getString("distance"),"durationSeconds",step.getString("duration"),"points",geometry));
        }
        return JSONObject.of("provider","高德地图","coordinateSystem","GCJ02","origin",JSONArray.of(longitude,latitude),
                "destination",target.getFormattedAddress(),"target",liveCoordinates(target.getLng()+","+target.getLat()),
                "steps",steps,"points",points,"distanceMeters",path.getString("distance"),"durationSeconds",path.getString("duration"),
                "geometryComplete",!truncated&&points.size()>=2&&steps.stream().map(JSONObject.class::cast).allMatch(step->step.getJSONArray("points").size()>=2),
                "queriedAt",java.time.Instant.now().toString(),"navigationUrl",buildWebNavigationUrl(String.valueOf(longitude),String.valueOf(latitude),"设备当前位置",
                        target.getLng(),target.getLat(),destination).replace("mode=car","mode=walk"),
                "notice","道路级步行路线，不是无障碍通行证明；摄像头与人工核对仍不能保证完整覆盖环境。");
    }

    private static JSONArray liveCoordinates(String value)throws IOException{
        try{
            String[] parts=value.split(",");if(parts.length!=2)throw new IllegalArgumentException();
            double lon=Double.parseDouble(parts[0]),lat=Double.parseDouble(parts[1]);
            if(!Double.isFinite(lon)||!Double.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>90)throw new IllegalArgumentException();
            return JSONArray.of(lon,lat);
        }catch(RuntimeException error){throw new IOException("地图坐标无效，暂停定位匹配",error);}
    }

    public String buildWebNavigationUrl(String fromLng, String fromLat, String fromName,
                                        String toLng, String toLat, String toName) {
        return amapConfig.getWebNavBaseUrl() + "/navigation"
                + "?from=" + fromLng + "," + fromLat
                + "&fromname=" + urlEncode(fromName != null ? fromName : "我的位置")
                + "&to=" + toLng + "," + toLat
                + "&toname=" + urlEncode(toName)
                + "&mode=car"
                + "&coordinate=gaode"
                + "&callnative=1";
    }

    public String buildWebNavigationUrl(String fromLng, String fromLat, String fromName,
                                        PoiItem target) {
        return buildWebNavigationUrl(fromLng, fromLat, fromName,
                target.getLng(), target.getLat(), target.getName());
    }

    public String buildMarkerUrl(String lng, String lat, String name) {
        return amapConfig.getWebNavBaseUrl() + "/marker"
                + "?position=" + lng + "," + lat
                + "&name=" + urlEncode(name)
                + "&coordinate=gaode";
    }

    private String executeGet(String url) throws IOException {
        Request request = new Request.Builder()
                .url(url)
                .get()
                .build();

        try (Response response = okHttpClient.newCall(request).execute()) {
            if (!response.isSuccessful()) {
                throw new IOException("HTTP request failed: " + response.code());
            }
            ResponseBody body = response.body();
            if (body == null) {
                throw new IOException("Empty response body");
            }
            return body.string();
        }
    }

    private String urlEncode(String s) {
        if (s == null) return "";
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    public static class GeocodeResult {
        private String lng;
        private String lat;
        private String formattedAddress;
        private String province;
        private String city;
        private String district;
        private String adcode;

        public String getLng() { return lng; }
        public void setLng(String lng) { this.lng = lng; }
        public String getLat() { return lat; }
        public void setLat(String lat) { this.lat = lat; }
        public String getFormattedAddress() { return formattedAddress; }
        public void setFormattedAddress(String formattedAddress) { this.formattedAddress = formattedAddress; }
        public String getProvince() { return province; }
        public void setProvince(String province) { this.province = province; }
        public String getCity() { return city; }
        public void setCity(String city) { this.city = city; }
        public String getDistrict() { return district; }
        public void setDistrict(String district) { this.district = district; }
        public String getAdcode() { return adcode; }
        public void setAdcode(String adcode) { this.adcode = adcode; }
    }

    public static class PoiItem {
        private String id;
        private String name;
        private String address;
        private String tel;
        private String distance;
        private String lng;
        private String lat;
        private String type;
        private String businessArea;

        public String getId() { return id; }
        public void setId(String id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
        public String getTel() { return tel; }
        public void setTel(String tel) { this.tel = tel; }
        public String getDistance() { return distance; }
        public void setDistance(String distance) { this.distance = distance; }
        public String getLng() { return lng; }
        public void setLng(String lng) { this.lng = lng; }
        public String getLat() { return lat; }
        public void setLat(String lat) { this.lat = lat; }
        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public String getBusinessArea() { return businessArea; }
        public void setBusinessArea(String businessArea) { this.businessArea = businessArea; }
    }
}
