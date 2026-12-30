package com.example.demo.web;

import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

    @GetMapping("/login")
    public String login() {
        return "forward:/login.html";
    }

    @GetMapping("/register")
    public String register() {
        return "forward:/register.html";
    }

    @GetMapping("/")
    public String index(HttpSession session) {
        if (session.getAttribute("user") != null) {
            return "redirect:/assistants";
        }
        return "forward:/index.html";
    }

    @GetMapping("/home")
    public String home(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "redirect:/assistants";
    }

    @GetMapping("/assistants")
    public String assistants(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/assistants.html";
    }

    @GetMapping("/chat")
    public String chat(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/chat.html";
    }

    /** 能力中心：把工具注册表按助手白名单可视化。 */
    @GetMapping("/capabilities")
    public String capabilities(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/capabilities.html";
    }

    /** 系统状态看板：聚合 /api/health、知识库条目数与检索用量。 */
    @GetMapping("/status")
    public String status(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/status.html";
    }

    @GetMapping("/travel")
    public String travel(HttpSession session) {
        return session.getAttribute("user") == null ? "redirect:/login" : "forward:/travel.html";
    }

    @GetMapping("/travel-lab")
    public String travelLab(HttpSession session) {
        return session.getAttribute("user") == null ? "redirect:/login" : "forward:/travel-lab.html";
    }

    @GetMapping("/trip-globe")
    public String tripGlobe(HttpSession session) {
        return session.getAttribute("user") == null ? "redirect:/login" : "forward:/trip-globe.html";
    }

    /** 行程时间轴：把一份行程的时间点画成甘特图。 */
    @GetMapping("/itinerary-gantt")
    public String itineraryGantt(HttpSession session) {
        return session.getAttribute("user") == null ? "redirect:/login" : "forward:/itinerary-gantt.html";
    }

    /** 旅行日记：把一次行程的照片排成可翻阅、可导出的册子。 */
    @GetMapping("/journal")
    public String journal(HttpSession session) {
        return session.getAttribute("user") == null ? "redirect:/login" : "forward:/journal.html";
    }

    /** 商城首页。页面里用的是无后缀路径（/shop），必须在这里显式转发，否则只会 404。 */
    @GetMapping("/shop")
    public String shop(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/shop.html";
    }

    /** 发布商品页。 */
    @GetMapping("/shop-publish")
    public String shopPublish(HttpSession session) {
        if (session.getAttribute("user") == null) {
            return "redirect:/login";
        }
        return "forward:/shop-publish.html";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }
}