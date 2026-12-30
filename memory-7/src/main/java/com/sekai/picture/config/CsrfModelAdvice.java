package com.sekai.picture.config;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

/** Exposes the CSRF token to Thymeleaf as {@code ${_csrf}} for every view. */
@ControllerAdvice
public class CsrfModelAdvice {

    @ModelAttribute(CsrfFilter.REQUEST_ATTRIBUTE)
    public String csrfToken(HttpServletRequest request) {
        Object token = request.getAttribute(CsrfFilter.REQUEST_ATTRIBUTE);
        return token == null ? "" : token.toString();
    }
}
