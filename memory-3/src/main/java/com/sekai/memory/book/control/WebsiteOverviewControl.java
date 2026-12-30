package com.sekai.memory.book.control;

import com.sekai.memory.book.config.WebsiteAdminAccess;
import com.sekai.memory.book.model.User;
import com.sekai.memory.book.service.WebsiteOverviewService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.server.ResponseStatusException;

@Controller
public class WebsiteOverviewControl {
    private final WebsiteOverviewService overview;
    private final WebsiteAdminAccess admin;

    public WebsiteOverviewControl(WebsiteOverviewService overview, WebsiteAdminAccess admin) {
        this.overview = overview;
        this.admin = admin;
    }

    @GetMapping("/admin/overview")
    public String overview(HttpSession session, HttpServletResponse response, Model model) {
        response.setHeader("Cache-Control", "private, no-store");
        if (!(session.getAttribute("loginUser") instanceof User user)) {
            return "redirect:/login";
        }
        if (!admin.allowed(user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        model.addAttribute("overview", overview.overview());
        model.addAttribute("updatedAt", java.time.ZonedDateTime.now(java.time.ZoneId.of("Asia/Shanghai"))
                .format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        return "website-overview";
    }
}
