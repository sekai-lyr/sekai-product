package com.sekai.monitor.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {
    private boolean ok;
    private String message;
    private T data;
    private boolean fromCache;
    private LocalDateTime timestamp;

    public static <T> ApiResponse<T> success(T data) {
        return ApiResponse.<T>builder()
                .ok(true)
                .message("ok")
                .data(data)
                .fromCache(false)
                .timestamp(LocalDateTime.now())
                .build();
    }

    public static <T> ApiResponse<T> success(T data, boolean fromCache) {
        return ApiResponse.<T>builder()
                .ok(true)
                .message("ok")
                .data(data)
                .fromCache(fromCache)
                .timestamp(LocalDateTime.now())
                .build();
    }

    public static <T> ApiResponse<T> error(String message) {
        return ApiResponse.<T>builder()
                .ok(false)
                .message(message)
                .fromCache(false)
                .timestamp(LocalDateTime.now())
                .build();
    }
}
