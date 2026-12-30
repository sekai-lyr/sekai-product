package com.example.demo.travel;

import com.example.demo.web.Result;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** 旅程点记录：地球上的图文足迹，数据按登录用户隔离。 */
@org.springframework.stereotype.Service
public class FootprintService {
    private static final Logger log = LoggerFactory.getLogger(FootprintService.class);
    private static final long MAX_IMAGE_BYTES = 8L * 1024 * 1024;
    private static final Path IMAGE_DIR = Paths.get("uploads", "footprints");

    private final TravelFootprintRepository repository;

    public FootprintService(TravelFootprintRepository repository) {
        this.repository = repository;
    }

    public Result<List<Map<String, Object>>> list(String userId) {
        List<Map<String, Object>> data = repository
                .findByUserIdOrderByVisitDateDescCreatedTimeDesc(userId)
                .stream().map(this::row).toList();
        return Result.success(data);
    }

    public Result<Map<String, Object>> create(Map<String, Object> body, String userId) {
        TravelFootprint footprint = new TravelFootprint();
        footprint.setUserId(userId);
        apply(footprint, body);
        TravelFootprint saved = repository.save(footprint);
        log.info("新增旅程点 user={} id={} title={} 坐标={},{}",
                userId, saved.getId(), saved.getTitle(), saved.getLng(), saved.getLat());
        return Result.success(row(saved));
    }

    public Result<Map<String, Object>> update(Long id,
                                              Map<String, Object> body,
                                              String userId) {
        TravelFootprint footprint = owned(id, userId);
        apply(footprint, body);
        return Result.success(row(repository.save(footprint)));
    }

    public Result<String> delete(Long id, String userId) {
        repository.delete(owned(id, userId));
        log.info("删除旅程点 user={} id={}", userId, id);
        return Result.success("已删除");
    }

    /** 上传旅程点图片，返回可直接访问的相对路径。 */
    public Result<Map<String, Object>> upload(MultipartFile file, String userId) {
        if (file == null || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请选择图片");
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "图片请小于 8MB");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType();
        String extension = switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "image/jpeg", "image/jpg" -> ".jpg";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "仅支持 PNG、JPEG、WebP、GIF 图片");
        };
        try {
            Files.createDirectories(IMAGE_DIR);
            String name = UUID.randomUUID().toString().replace("-", "") + extension;
            Path target = IMAGE_DIR.resolve(name);
            file.transferTo(target.toAbsolutePath());
            String url = "/uploads/footprints/" + name;
            return Result.success(Map.of("url", url));
        } catch (IOException error) {
            log.warn("旅程点图片保存失败 原因={}", error.toString());
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "图片保存失败，请稍后重试", error);
        }
    }

    private TravelFootprint owned(Long id, String userId) {
        TravelFootprint footprint = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "旅程点不存在"));
        if (!userId.equals(footprint.getUserId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "无权操作该旅程点");
        }
        return footprint;
    }

    private void apply(TravelFootprint footprint, Map<String, Object> body) {
        String title = text(body.get("title"));
        if (title.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请填写旅程点标题");
        Double lng = number(body.get("lng"));
        Double lat = number(body.get("lat"));
        if (lng == null || lat == null || lng < -180 || lng > 180 || lat < -90 || lat > 90) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "缺少坐标，请在地球上选择位置");
        }
        footprint.setTitle(title.length() > 120 ? title.substring(0, 120) : title);
        footprint.setLng(lng);
        footprint.setLat(lat);
        footprint.setLocationName(text(body.get("locationName")));
        footprint.setCity(text(body.get("city")));
        footprint.setAdcode(text(body.get("adcode")));
        footprint.setNote(text(body.get("note")));
        footprint.setCoverImage(text(body.get("coverImage")));
        footprint.setRegionCode(text(body.get("regionCode")));
        footprint.setRegionName(text(body.get("regionName")));
        footprint.setCountryCode(text(body.get("countryCode")));
        footprint.setParentCode(text(body.get("parentCode")));
        footprint.setParentName(text(body.get("parentName")));
        String visitDate = text(body.get("visitDate"));
        if (visitDate.isBlank()) {
            footprint.setVisitDate(null);
        } else {
            try {
                footprint.setVisitDate(LocalDate.parse(visitDate));
            } catch (DateTimeParseException error) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "到访日期格式应为 yyyy-MM-dd");
            }
        }
    }

    private Map<String, Object> row(TravelFootprint footprint) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", footprint.getId());
        row.put("title", footprint.getTitle());
        row.put("lng", footprint.getLng());
        row.put("lat", footprint.getLat());
        row.put("locationName", footprint.getLocationName());
        row.put("city", footprint.getCity());
        row.put("adcode", footprint.getAdcode());
        row.put("note", footprint.getNote());
        row.put("visitDate", footprint.getVisitDate());
        row.put("coverImage", footprint.getCoverImage());
        row.put("regionCode", footprint.getRegionCode());
        row.put("regionName", footprint.getRegionName());
        row.put("countryCode", footprint.getCountryCode());
        row.put("parentCode", footprint.getParentCode());
        row.put("parentName", footprint.getParentName());
        row.put("createdTime", footprint.getCreatedTime());
        row.put("updatedTime", footprint.getUpdatedTime());
        return row;
    }

    private static String text(Object value) {
        return value == null ? "" : String.valueOf(value).strip();
    }

    private static Double number(Object value) {
        if (value == null) return null;
        try {
            double parsed = Double.parseDouble(String.valueOf(value));
            return Double.isFinite(parsed) ? parsed : null;
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
