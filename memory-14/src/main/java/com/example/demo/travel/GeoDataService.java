package com.example.demo.travel;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;

/** 行政区划边界数据：按 adcode 拉取下级区域轮廓，本地磁盘缓存后复用。 */
@org.springframework.stereotype.Service
public class GeoDataService {

    private static final Logger log = LoggerFactory.getLogger(GeoDataService.class);
    private static final String BASE = "https://geo.datav.aliyun.com/areas_v3/bound/";
    private static final Path CACHE_DIR = Paths.get("geo-cache");
    private static final HttpClient CLIENT = com.example.demo.utils.SafeHttpClientFactory.create(Duration.ofSeconds(8), HttpClient.Version.HTTP_1_1);

    public String children(String adcode) {
        if (adcode == null || !adcode.matches("\\d{6}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "adcode 格式不正确");
        }
        return load(adcode);
    }

    private String load(String adcode) {
        Path file = CACHE_DIR.resolve(adcode + ".json");
        try {
            if (Files.exists(file)) {
                return Files.readString(file, StandardCharsets.UTF_8);
            }
        } catch (Exception error) {
            log.warn("行政区划缓存读取失败 adcode={} 原因={}", adcode, error.toString());
        }
        String body = fetch(BASE + adcode + "_full.json");
        if (body == null) {
            body = fetch(BASE + adcode + ".json");
        }
        if (body == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "该区域边界数据暂不可用");
        }
        try {
            Files.createDirectories(CACHE_DIR);
            Files.writeString(file, body, StandardCharsets.UTF_8);
        } catch (Exception error) {
            log.warn("行政区划缓存写入失败 adcode={} 原因={}", adcode, error.toString());
        }
        return body;
    }

    private String fetch(String url) {
        if (CLIENT == null) return null;
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(15))
                    .header("User-Agent", "Mozilla/5.0")
                    .GET()
                    .build();
            HttpResponse<String> response = CLIENT.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200) return null;
            String body = response.body();
            return body != null && body.contains("FeatureCollection") ? body : null;
        } catch (Exception error) {
            log.warn("行政区划拉取失败 url={} 原因={}", url, error.toString());
            return null;
        }
    }
}
