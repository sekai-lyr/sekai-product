package com.example.demo.ai;

/**
 * 用户上下文持有者。
 * 基于ThreadLocal存储当前请求的用户ID和会话ID，使工具方法无需传参即可获取当前用户信息。
 */
public class UserContextHolder {

    private static final ThreadLocal<String> NAVIGATION_HOLDER = new ThreadLocal<>();
    private static final ThreadLocal<String> USER_HOLDER = new ThreadLocal<>();
    private static final ThreadLocal<String> CONVERSATION_HOLDER = new ThreadLocal<>();

    public static void setUserId(String userId) {
        USER_HOLDER.set(userId);
    }

    public static String getUserId() {
        String user = USER_HOLDER.get();
        if (user != null) return user;
        var attributes = org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
        if (attributes instanceof org.springframework.web.context.request.ServletRequestAttributes request) {
            var session = request.getRequest().getSession(false);
            return session == null ? null : (String) session.getAttribute("user");
        }
        return null;
    }

    public static void setNavigationId(String id) {
        NAVIGATION_HOLDER.set(id);
    }

    public static String getNavigationId() {
        String value = NAVIGATION_HOLDER.get();
        if (value != null) return value;
        var attributes = org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
        if (attributes instanceof org.springframework.web.context.request.ServletRequestAttributes request) {
            var session = request.getRequest().getSession(false);
            return session == null ? null : (String) session.getAttribute(com.example.demo.travel.LiveTravelController.SESSION_KEY);
        }
        return null;
    }

    public static void setConversationId(String conversationId) {
        CONVERSATION_HOLDER.set(conversationId);
    }

    public static String getConversationId() {
        return CONVERSATION_HOLDER.get();
    }

    public static void clear() {
        NAVIGATION_HOLDER.remove();
        USER_HOLDER.remove();
        CONVERSATION_HOLDER.remove();
    }
}
