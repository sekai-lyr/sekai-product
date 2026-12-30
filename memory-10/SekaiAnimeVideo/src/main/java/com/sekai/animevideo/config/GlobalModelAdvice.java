package com.sekai.animevideo.config;

import jakarta.servlet.http.HttpSession;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class GlobalModelAdvice {

    @ModelAttribute
    public void addCsrfToken(HttpSession session, Model model) {
        model.addAttribute("csrfToken", CsrfTokenUtil.getOrCreate(session));
    }
}
