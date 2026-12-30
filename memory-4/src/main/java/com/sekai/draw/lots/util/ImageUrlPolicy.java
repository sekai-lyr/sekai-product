package com.sekai.draw.lots.util;

import java.net.URI;
import java.util.Set;

public final class ImageUrlPolicy {

    private static final Set<String> ALLOWED_HOSTS = Set.of(
            "myanimelist.net", "cdn.myanimelist.net", "images.unsplash.com"
    );

    private ImageUrlPolicy() {
    }

    public static URI validate(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        URI uri;
        try {
            uri = URI.create(value.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("图片地址格式不正确");
        }
        if (!isAllowed(uri)) {
            throw new IllegalArgumentException("图片需使用 MyAnimeList 或 Unsplash 的 HTTPS 地址，也可留空使用默认头像");
        }
        return uri;
    }

    public static boolean isAllowed(URI uri) {
        if (uri == null || !"https".equalsIgnoreCase(uri.getScheme())) {
            return false;
        }
        if (uri.getUserInfo() != null || uri.getFragment() != null) {
            return false;
        }
        if (uri.getPort() != -1 && uri.getPort() != 443) {
            return false;
        }
        String host = uri.getHost();
        return host != null && ALLOWED_HOSTS.contains(host.toLowerCase(java.util.Locale.ROOT));
    }
}
