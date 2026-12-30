package com.sekai.game2048.config;

import com.sekai.game2048.security.SecureTokens;
import jakarta.servlet.http.HttpSession;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class CsrfModelAdvice {

    @ModelAttribute
    public void exposeCsrfToken(HttpSession session, Model model) {
        String token = (String) session.getAttribute(CsrfInterceptor.SESSION_KEY);
        if (token == null || token.isBlank()) {
            token = SecureTokens.randomToken();
            session.setAttribute(CsrfInterceptor.SESSION_KEY, token);
        }
        model.addAttribute("csrfToken", token);
    }
}
