package com.sekai.game2048.security;

import com.sekai.game2048.model.User;
import com.sekai.game2048.service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;

@Component
public class SessionUserSupport {

    private final UserService userService;

    public SessionUserSupport(UserService userService) {
        this.userService = userService;
    }

    public User current(HttpSession session) {
        Object value = session.getAttribute("loginUser");
        if (!(value instanceof User cached) || cached.getId() == null) {
            return null;
        }
        User fresh = userService.findById(cached.getId());
        if (fresh == null) {
            session.removeAttribute("loginUser");
            return null;
        }
        session.setAttribute("loginUser", fresh);
        return fresh;
    }
}
