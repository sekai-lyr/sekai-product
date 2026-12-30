package com.sekai.memory.book.config;

import com.sekai.memory.book.model.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class WebsiteAdminAccess {
    private final Long adminId;

    public WebsiteAdminAccess(@Value("${sekai.website.admin-user-id:3}") Long adminId) {
        this.adminId = adminId;
    }

    public boolean allowed(User user) {
        return user != null && adminId.equals(user.getId());
    }

    @ModelAttribute("websiteAdmin")
    public boolean websiteAdmin(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return session != null && session.getAttribute("loginUser") instanceof User user && allowed(user);
    }
}
