package com.sekai.dataobject.control;

import com.sekai.dataobject.model.CharacterInfo;
import com.sekai.dataobject.model.DashboardStats;
import com.sekai.dataobject.model.Quote;
import com.sekai.dataobject.model.Series;
import com.sekai.dataobject.service.CharacterService;
import com.sekai.dataobject.service.QuoteService;
import com.sekai.dataobject.service.SeriesService;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Controller
public class PageControl {

    @Resource
    private SeriesService seriesService;

    @Resource
    private CharacterService characterService;

    @Resource
    private QuoteService quoteService;

    @GetMapping({"/", "/login"})
    public String login(@RequestParam(value = "error", required = false) String error,
                        @RequestParam(value = "logout", required = false) String logout,
                        Model model) {
        if (error != null) {
            model.addAttribute("error", "用户名或密码不正确");
        }
        if (logout != null) {
            model.addAttribute("message", "已安全退出");
        }
        return "login";
    }

    @GetMapping("/register")
    public String register() {
        return "register";
    }

    @GetMapping("/user/register")
    public String registerFallback() {
        return "redirect:/register";
    }

    @GetMapping("/user/login")
    public String loginFallback() {
        return "redirect:/login";
    }

    @GetMapping("/home")
    public String home(Model model) {
        DashboardStats stats = new DashboardStats();
        stats.setSeriesCount(seriesService.count(null));
        stats.setCharacterCount(characterService.count(null, null));
        stats.setQuoteCount(quoteService.count(null, null, null));
        stats.setAudioCount(quoteService.countWithAudio());

        List<Series> recentSeriesList = seriesService.listPage(null, 1, 6);
        List<CharacterInfo> topCharacterList = characterService.listPage(null, null, 1, 8);
        List<Quote> recentQuoteList = quoteService.listPage(null, null, null, 1, 6);

        Set<Long> seriesIds = new HashSet<>();
        topCharacterList.stream().map(CharacterInfo::getSeriesId).filter(java.util.Objects::nonNull)
                .forEach(seriesIds::add);
        recentQuoteList.stream().map(Quote::getSeriesId).filter(java.util.Objects::nonNull)
                .forEach(seriesIds::add);

        model.addAttribute("stats", stats);
        model.addAttribute("recentSeriesList", recentSeriesList);
        model.addAttribute("topCharacterList", topCharacterList);
        model.addAttribute("recentQuoteList", recentQuoteList);
        model.addAttribute("seriesById", buildSeriesById(seriesService.listByIds(seriesIds)));
        return "home";
    }

    @GetMapping("/series")
    public String series(Model model,
                         @RequestParam(value = "keyword", required = false) String keyword,
                         @RequestParam(value = "page", defaultValue = "1") int page) {
        int pageSize = 8;
        int total = seriesService.count(keyword);
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        model.addAttribute("seriesList", seriesService.listPage(keyword, currentPage, pageSize));
        model.addAttribute("keyword", keyword == null ? "" : keyword);
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        return "series";
    }

    @GetMapping("/series/{id}")
    public String seriesDetail(@PathVariable Long id, Model model) {
        Series series = seriesService.getById(id);
        if (series == null) {
            return "redirect:/series";
        }
        List<CharacterInfo> characters = characterService.listBySeriesId(id);
        List<Quote> quotes = quoteService.listBySeriesId(id);
        model.addAttribute("series", series);
        model.addAttribute("characterList", characters);
        model.addAttribute("quoteList", quotes);
        model.addAttribute("tagList", splitTags(series.getTags()));
        return "series-detail";
    }

    @GetMapping("/characters")
    public String characters(Model model,
                             @RequestParam(value = "keyword", required = false) String keyword,
                             @RequestParam(value = "seriesId", required = false) Long seriesId,
                             @RequestParam(value = "page", defaultValue = "1") int page) {
        int pageSize = 8;
        int total = characterService.count(keyword, seriesId);
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        List<CharacterInfo> characterList = characterService.listPage(keyword, seriesId, currentPage, pageSize);
        List<Series> seriesOptions = seriesService.listOptions();
        model.addAttribute("seriesOptions", seriesOptions);
        model.addAttribute("characterList", characterList);
        model.addAttribute("seriesById", buildSeriesById(seriesOptions));
        model.addAttribute("keyword", keyword == null ? "" : keyword);
        model.addAttribute("filterSeriesId", seriesId);
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        return "characters";
    }

    @GetMapping("/quotes")
    public String quotes(Model model,
                         @RequestParam(value = "keyword", required = false) String keyword,
                         @RequestParam(value = "seriesId", required = false) Long seriesId,
                         @RequestParam(value = "page", defaultValue = "1") int page) {
        int pageSize = 8;
        int total = quoteService.count(keyword, seriesId, null);
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        List<Quote> quoteList = quoteService.listPage(keyword, seriesId, null, currentPage, pageSize);
        List<Series> seriesOptions = seriesService.listOptions();
        model.addAttribute("seriesOptions", seriesOptions);
        model.addAttribute("quoteList", quoteList);
        model.addAttribute("seriesById", buildSeriesById(seriesOptions));
        model.addAttribute("keyword", keyword == null ? "" : keyword);
        model.addAttribute("filterSeriesId", seriesId);
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        return "quotes";
    }

    @GetMapping("/characters/options")
    @ResponseBody
    public List<Map<String, Object>> characterOptions(
            @RequestParam(value = "seriesId", required = false) Long seriesId) {
        if (seriesId == null) {
            return List.of();
        }
        return characterService.listBySeriesId(seriesId).stream()
                .map(character -> Map.<String, Object>of("id", character.getId(), "name", character.getName()))
                .toList();
    }

    private Map<Long, Series> buildSeriesById(List<Series> seriesList) {
        return seriesList.stream()
                .collect(Collectors.toMap(Series::getId, Function.identity(), (a, b) -> a));
    }

    private List<String> splitTags(String tags) {
        if (tags == null || tags.isBlank()) {
            return List.of();
        }
        return List.of(tags.split(",")).stream()
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .toList();
    }
}
