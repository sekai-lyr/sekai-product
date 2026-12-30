package com.sekai.learn.config;

import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

public final class AuthContext {

    public static final String USER_ID_ATTR = "auth.userId";

    private AuthContext() {
    }

    public static Long currentUserId() {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        if (!(attributes instanceof ServletRequestAttributes servletAttributes)) {
            return null;
        }
        Object userId = servletAttributes.getRequest().getAttribute(USER_ID_ATTR);
        return userId instanceof Long ? (Long) userId : null;
    }
}
