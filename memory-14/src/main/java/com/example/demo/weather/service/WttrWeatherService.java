package com.example.demo.weather.service;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONArray;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.weather.exception.WeatherApiException;
import com.example.demo.weather.model.WeatherResponse;
import lombok.extern.slf4j.Slf4j;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * 境外城市天气兜底（wttr.in）。
 *
 * <p>心知天气免费档只覆盖中国大陆城市，查「东京 / 大阪 / 伦敦」会返回
 * {@code 403 {"status_code":"AP010006"}}——而动漫、旅行两个助手的典型问法恰恰是境外城市。
 *
 * <p>选 wttr.in 而不是 Open-Meteo：本机到 {@code api.open-meteo.com} 的 TLS 握手会超时，
 * 而 wttr.in 免密钥、支持中文城市名、1 秒内返回，实测稳定。
 */
@Slf4j
@Service
public class WttrWeatherService {

    private static final String ENDPOINT = "https://wttr.in/";
    /** 常见天气现象的中英对照，wttr 的 lang_zh 偶尔仍返回英文。 */
    private static final Map<String, String> CONDITION_ZH = Map.ofEntries(
            Map.entry("Sunny", "晴"), Map.entry("Clear", "晴"),
            Map.entry("Partly cloudy", "局部多云"), Map.entry("Cloudy", "多云"),
            Map.entry("Overcast", "阴"), Map.entry("Mist", "薄雾"), Map.entry("Fog", "雾"),
            Map.entry("Haze", "霾"), Map.entry("Smog", "霾"),
            Map.entry("Patchy rain nearby", "局部有雨"), Map.entry("Patchy rain possible", "局部有雨"),
            Map.entry("Light rain", "小雨"), Map.entry("Moderate rain", "中雨"),
            Map.entry("Heavy rain", "大雨"), Map.entry("Light drizzle", "毛毛雨"),
            Map.entry("Patchy light rain", "零星小雨"), Map.entry("Thundery outbreaks possible", "可能有雷阵雨"),
            Map.entry("Light snow", "小雪"), Map.entry("Moderate snow", "中雪"), Map.entry("Heavy snow", "大雪"));

    private final OkHttpClient client;

    public WttrWeatherService(OkHttpClient okHttpClient) {
        this.client = okHttpClient;
    }

    public WeatherResponse getWeatherByCity(String city) {
        String url = ENDPOINT + URLEncoder.encode(city, StandardCharsets.UTF_8) + "?format=j1&lang=zh";
        JSONObject body = get(url);
        JSONArray conditions = body.getJSONArray("current_condition");
        if (conditions == null || conditions.isEmpty()) {
            throw new WeatherApiException("wttr.in 未返回实时天气", 502);
        }
        JSONObject cc = conditions.getJSONObject(0);

        WeatherResponse.CurrentWeather current = WeatherResponse.CurrentWeather.builder()
                .temperature(toDouble(cc.getString("temp_C")))
                .feelsLike(toDouble(cc.getString("FeelsLikeC")))
                .weather(localized(cc))
                .weatherCode(cc.getString("weatherCode"))
                .humidity(toDouble(cc.getString("humidity")))
                .windSpeed(toDouble(cc.getString("windspeedKmph")))
                .windDirection(cc.getString("winddir16Point"))
                .pressure(toDouble(cc.getString("pressure")))
                .visibility(toDouble(cc.getString("visibility")))
                .build();

        return WeatherResponse.builder()
                .city(city)
                .country(countryOf(body))
                .updateTime(cc.getString("observation_time"))
                .provider("wttr.in")
                .current(current)
                .forecast(buildForecast(body.getJSONArray("weather")))
                .build();
    }

    private JSONObject get(String url) {
        Request request = new Request.Builder()
                .url(url)
                .header("User-Agent", "curl/8.4.0")
                .get()
                .build();
        try (Response response = client.newCall(request).execute()) {
            ResponseBody body = response.body();
            if (!response.isSuccessful() || body == null) {
                throw new WeatherApiException("wttr.in 请求失败，状态码: " + response.code(), response.code());
            }
            String text = body.string();
            if (!text.trim().startsWith("{")) {
                // wttr 找不到城市时返回纯文本 "Unknown location"
                throw new WeatherApiException("wttr.in 未识别该城市", 404);
            }
            return JSON.parseObject(text);
        } catch (IOException e) {
            throw new WeatherApiException("wttr.in 网络异常: " + e.getMessage(), e);
        }
    }

    private String countryOf(JSONObject body) {
        JSONArray nearest = body.getJSONArray("nearest_area");
        if (nearest == null || nearest.isEmpty()) {
            return null;
        }
        JSONArray country = nearest.getJSONObject(0).getJSONArray("country");
        return country == null || country.isEmpty() ? null : country.getJSONObject(0).getString("value");
    }

    private String localized(JSONObject condition) {
        JSONArray zh = condition.getJSONArray("lang_zh");
        if (zh != null && !zh.isEmpty()) {
            String value = zh.getJSONObject(0).getString("value");
            if (value != null && value.codePoints().anyMatch(c -> c >= 0x4E00 && c <= 0x9FFF)) {
                return value;
            }
            if (value != null && CONDITION_ZH.containsKey(value.trim())) {
                return CONDITION_ZH.get(value.trim());
            }
        }
        JSONArray desc = condition.getJSONArray("weatherDesc");
        if (desc != null && !desc.isEmpty()) {
            String value = desc.getJSONObject(0).getString("value");
            return value == null ? null : CONDITION_ZH.getOrDefault(value.trim(), value.trim());
        }
        return null;
    }

    private List<WeatherResponse.ForecastDay> buildForecast(JSONArray weather) {
        List<WeatherResponse.ForecastDay> list = new ArrayList<>();
        if (weather == null) {
            return list;
        }
        for (int i = 0; i < weather.size(); i++) {
            JSONObject day = weather.getJSONObject(i);
            String dayWeather = null;
            JSONArray hourly = day.getJSONArray("hourly");
            if (hourly != null && hourly.size() > 4) {
                JSONObject noon = hourly.getJSONObject(4);
                dayWeather = localized(noon);
            }
            list.add(WeatherResponse.ForecastDay.builder()
                    .date(day.getString("date"))
                    .highTemp(toDouble(day.getString("maxtempC")))
                    .lowTemp(toDouble(day.getString("mintempC")))
                    .dayWeather(dayWeather)
                    .nightWeather(dayWeather)
                    .build());
        }
        return list;
    }

    private Double toDouble(String value) {
        try {
            return value == null ? null : Double.valueOf(value);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
