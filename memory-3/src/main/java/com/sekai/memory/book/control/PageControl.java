package com.sekai.memory.book.control;

import com.sekai.memory.book.model.AdvancedInsights;
import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.User;
import com.sekai.memory.book.service.AnalyticsService;
import com.sekai.memory.book.service.AnimeOrderService;
import com.sekai.memory.book.service.AnimeService;
import com.sekai.memory.book.service.CharacterFavoriteService;
import com.sekai.memory.book.service.DashboardService;
import com.sekai.memory.book.service.ExportService;
import com.sekai.memory.book.service.MembershipOrderService;
import com.sekai.memory.book.service.ProFeatureService;
import com.sekai.memory.book.service.QuoteService;
import com.sekai.memory.book.service.SearchService;
import com.sekai.memory.book.service.UserService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.io.IOException;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Controller
public class PageControl {

    @Resource
    private AnimeService animeService;

    @Resource
    private AnimeOrderService animeOrderService;

    @Resource
    private CharacterFavoriteService characterFavoriteService;

    @Resource
    private QuoteService quoteService;

    @Resource
    private UserService userService;

    @Resource
    private MembershipOrderService membershipOrderService;

    @Resource
    private DashboardService dashboardService;

    @Resource
    private AnalyticsService analyticsService;

    @Resource
    private ProFeatureService proFeatureService;

    @Resource
    private SearchService searchService;

    @Resource
    private ExportService exportService;

    @GetMapping({"/", "/login"})
    public String login() {
        return "login";
    }

    @GetMapping("/register")
    public String register() {
        return "register";
    }

    @GetMapping("/forgot-password")
    public String forgotPassword() {
        return "forgot-password";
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
    public String home(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        addDashboard(model, user);
        return "home";
    }

    @GetMapping("/anime")
    public String anime(HttpSession session,
                        Model model,
                        @RequestParam(value = "keyword", required = false) String keyword,
                        @RequestParam(value = "page", defaultValue = "1") int page,
                        @RequestParam(value = "autoSort", defaultValue = "false") boolean autoSort,
                        @RequestParam(value = "mode", required = false) String mode,
                        @RequestParam(value = "sort", defaultValue = "default") String sort) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        String viewMode = mode == null ? (String) session.getAttribute("animeViewMode") : mode;
        boolean continuous = "continuous".equals(viewMode);
        viewMode = continuous ? "continuous" : "paged";
        session.setAttribute("animeViewMode", viewMode);
        String sortOrder = Set.of("release-asc", "release-desc", "added-asc", "added-desc").contains(sort)
                ? sort : (autoSort ? "release-asc" : "default");
        boolean automaticSort = !"default".equals(sortOrder);
        int pageSize = 8;
        List<Anime> matches = keyword == null || keyword.isBlank() ? null
                : searchService.searchAnime(keyword, animeService.listByUserId(user.getId()));
        int total = matches == null ? animeService.countByUserId(user.getId(), null) : matches.size();
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        model.addAttribute("loginUser", user);
        List<Anime> animeList;
        if (matches != null) {
            animeList = automaticSort ? sortAnimeList(new java.util.ArrayList<>(matches), sortOrder) : matches;
            if (!continuous) {
                int from = Math.min((currentPage - 1) * pageSize, animeList.size());
                animeList = animeList.subList(from, Math.min(from + pageSize, animeList.size()));
            }
        } else if (automaticSort) {
            if (continuous) {
                animeList = sortAnimeList(animeService.listByUserId(user.getId(), keyword), sortOrder);
            } else {
                animeList = animeService.listByUserId(user.getId(), keyword, currentPage, pageSize, sortOrder);
            }
        } else if (continuous) {
            animeList = animeOrderService.sort(user.getId(), animeService.listByUserId(user.getId(), keyword));
        } else {
            animeList = animeService.listByUserId(user.getId(), keyword, currentPage, pageSize);
        }
        model.addAttribute("animeList", animeList);
        model.addAttribute("viewMode", viewMode);
        model.addAttribute("continuous", continuous);
        model.addAttribute("canReorder", continuous && (keyword == null || keyword.isBlank()));
        model.addAttribute("keyword", keyword == null ? "" : keyword);
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        model.addAttribute("autoSortActive", automaticSort);
        model.addAttribute("sortOrder", sortOrder);
        model.addAttribute("sortLabel", switch (sortOrder) {
            case "release-asc" -> "放映日期：从早到晚";
            case "release-desc" -> "放映日期：从晚到早";
            case "added-asc" -> "加入时间：从早到晚";
            case "added-desc" -> "加入时间：从晚到早";
            default -> "默认顺序";
        });
        return "anime";
    }

    private List<Anime> sortAnimeList(List<Anime> anime, String sortOrder) {
        Comparator<Anime> comparator = switch (sortOrder) {
            case "release-desc" -> Comparator.comparing(Anime::getReleaseDate, Comparator.nullsLast(Comparator.reverseOrder()));
            case "added-asc" -> Comparator.comparing(Anime::getCreateTime, Comparator.nullsLast(Comparator.naturalOrder()));
            case "added-desc" -> Comparator.comparing(Anime::getCreateTime, Comparator.nullsLast(Comparator.reverseOrder()));
            default -> Comparator.comparing(Anime::getReleaseDate, Comparator.nullsLast(Comparator.naturalOrder()));
        };
        return anime.stream().sorted(comparator.thenComparing(Anime::getId, Comparator.nullsLast(Comparator.naturalOrder()))).toList();
    }

    @GetMapping("/anime/{id}")
    public String animeDetail(@PathVariable Long id, HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Anime anime = animeService.getByIdAndUserId(id, user.getId());
        if (anime == null) {
            return "redirect:/anime";
        }
        List<CharacterFavorite> relatedCharacters = characterFavoriteService.listByUserId(user.getId()).stream()
                .filter(character -> Objects.equals(character.getAnimeId(), anime.getId()))
                .toList();
        List<Quote> relatedQuotes = quoteService.listByUserId(user.getId()).stream()
                .filter(quote -> Objects.equals(quote.getAnimeId(), anime.getId()))
                .toList();
        model.addAttribute("loginUser", user);
        model.addAttribute("anime", anime);
        model.addAttribute("tagList", dashboardService.splitTags(anime.getTags()));
        model.addAttribute("relatedCharacters", relatedCharacters);
        model.addAttribute("relatedQuotes", relatedQuotes);
        return "anime-detail";
    }

    @GetMapping("/characters")
    public String characters(HttpSession session,
                             Model model,
                             @RequestParam(value = "page", defaultValue = "1") int page) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        int pageSize = 8;
        int total = characterFavoriteService.countByUserId(user.getId());
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        List<Anime> animeOptions = animeService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("animeOptions", animeOptions);
        model.addAttribute("animeCoverById", dashboardService.buildAnimeCoverById(animeOptions));
        model.addAttribute("characterList", characterFavoriteService.listByUserId(user.getId(), currentPage, pageSize));
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        return "characters";
    }

    @GetMapping("/quotes")
    public String quotes(HttpSession session,
                         Model model,
                         @RequestParam(value = "page", defaultValue = "1") int page) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        int pageSize = 8;
        int total = quoteService.countByUserId(user.getId());
        int totalPages = Math.max((int) Math.ceil(total / (double) pageSize), 1);
        int currentPage = Math.min(Math.max(page, 1), totalPages);
        model.addAttribute("loginUser", user);
        model.addAttribute("animeOptions", animeService.listByUserId(user.getId()));
        model.addAttribute("quoteList", quoteService.listByUserId(user.getId(), currentPage, pageSize));
        model.addAttribute("currentPage", currentPage);
        model.addAttribute("totalPages", totalPages);
        model.addAttribute("totalCount", total);
        return "quotes";
    }

    @GetMapping("/timeline")
    public String timeline(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("timelineItems", dashboardService.buildTimeline(animeList));
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        return "timeline";
    }

    @GetMapping("/yearly-report")
    public String yearlyReport(HttpSession session,
                               Model model,
                               @RequestParam(value = "year", required = false) Integer year) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        int selectedYear = year == null ? LocalDate.now().getYear() : year;
        model.addAttribute("loginUser", user);
        model.addAttribute("selectedYear", selectedYear);
        model.addAttribute("availableYears", analyticsService.findAvailableYears(animeList, characterList, quoteList));
        model.addAttribute("report", analyticsService.buildYearlyReport(selectedYear, animeList, characterList, quoteList));
        return "yearly-report";
    }

    @GetMapping("/advanced")
    public String advanced(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("animeList", animeList);
        model.addAttribute("characterList", characterList);
        model.addAttribute("quoteList", quoteList);
        model.addAttribute("animeById", dashboardService.buildAnimeById(animeList));
        model.addAttribute("insights", analyticsService.buildAdvancedInsights(animeList, characterList, quoteList));
        return "advanced";
    }

    @GetMapping("/memory-graph")
    public String memoryGraph(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("graphJson", analyticsService.buildMemoryGraphJson(animeList, characterList, quoteList));
        return "memory-graph";
    }

    @GetMapping("/pro")
    public String proCenter(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("animeList", animeList);
        model.addAttribute("characterList", characterList);
        model.addAttribute("quoteList", quoteList);
        return "pro";
    }

    @GetMapping("/pro/checkout")
    public String proCheckout(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        model.addAttribute("loginUser", user);
        model.addAttribute("orders", membershipOrderService.listByUserId(user.getId()));
        return "pro-checkout";
    }

    @GetMapping("/pro/briefing")
    public String proBriefing(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        AdvancedInsights insights = analyticsService.buildAdvancedInsights(animeList, characterList, quoteList);
        List<AnalyticsService.HealthIssue> issues = analyticsService.buildHealthIssues(animeList, characterList, quoteList);
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("insights", insights);
        model.addAttribute("nextAnime", proFeatureService.chooseNextAnime(insights, animeList));
        model.addAttribute("issues", issues.stream().limit(8).toList());
        model.addAttribute("shareSnippets", proFeatureService.buildShareSnippets(animeList, quoteList));
        model.addAttribute("goals", proFeatureService.buildProGoals(animeList, characterList, quoteList, issues));
        return "pro-briefing";
    }

    @GetMapping("/pro/asset-lab")
    public String proAssetLab(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        List<ProFeatureService.ProAssetInsight> assetInsights =
                proFeatureService.buildProAssetInsights(animeList, characterList, quoteList);
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("assetInsights", assetInsights);
        model.addAttribute("premiumCount", assetInsights.stream().filter(item -> item.score() >= 80).count());
        model.addAttribute("fixCount", assetInsights.stream().filter(item -> !item.gaps().isEmpty()).count());
        return "pro-asset-lab";
    }

    @GetMapping("/pro/playlists")
    public String proPlaylists(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("playlists", proFeatureService.buildProPlaylists(animeList));
        return "pro-playlists";
    }

    @GetMapping("/pro/watch-plan")
    public String proWatchPlan(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("watchPlan", proFeatureService.buildWatchPlan(animeList));
        model.addAttribute("backlogCount", animeList.stream().filter(anime -> !dashboardService.isWatched(anime)).count());
        return "pro-watch-plan";
    }

    @GetMapping("/pro/calendar")
    public String proCalendar(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        List<ProFeatureService.WatchPlanDay> watchPlan = proFeatureService.buildWatchPlan(animeList);
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("watchPlan", watchPlan);
        model.addAttribute("calendarTitle", "Sekai 7 天追番日历");
        model.addAttribute("plannedEpisodes", watchPlan.stream().mapToInt(ProFeatureService.WatchPlanDay::episodes).sum());
        return "pro-calendar";
    }

    @GetMapping("/pro/batch")
    public String proBatch(HttpSession session,
                           Model model,
                           @RequestParam(value = "filter", defaultValue = "missing") String filter) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        List<Anime> candidates = proFeatureService.filterBatchAnime(animeList, filter);
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("filter", filter);
        model.addAttribute("candidates", candidates);
        model.addAttribute("batchStats", proFeatureService.buildBatchStats(animeList));
        return "pro-batch";
    }

    @PostMapping("/pro/batch/status")
    public String batchUpdateStatus(HttpSession session,
                                    @RequestParam(value = "ids", required = false) List<Long> ids,
                                    @RequestParam("status") String status,
                                    @RequestParam(value = "filter", defaultValue = "missing") String filter) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        if (ids != null && status != null && !status.isBlank()) {
            ids.forEach(id -> {
                Anime anime = animeService.getByIdAndUserId(id, user.getId());
                if (anime != null) {
                    anime.setStatus(status.trim());
                    animeService.update(anime, user.getId());
                }
            });
        }
        return "redirect:/pro/batch?filter=" + filter;
    }

    @PostMapping("/pro/batch/tags")
    public String batchAppendTag(HttpSession session,
                                 @RequestParam(value = "ids", required = false) List<Long> ids,
                                 @RequestParam("tag") String tag,
                                 @RequestParam(value = "filter", defaultValue = "missing") String filter) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        if (ids != null && tag != null && !tag.isBlank()) {
            String cleanTag = tag.trim();
            ids.forEach(id -> {
                Anime anime = animeService.getByIdAndUserId(id, user.getId());
                if (anime != null) {
                    anime.setTags(proFeatureService.appendDistinctTag(anime.getTags(), cleanTag));
                    animeService.update(anime, user.getId());
                }
            });
        }
        return "redirect:/pro/batch?filter=" + filter;
    }

    @GetMapping("/pro/duplicates")
    public String proDuplicates(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        List<AnalyticsService.DuplicateGroup> duplicateGroups =
                analyticsService.buildDuplicateGroups(animeList, characterList, quoteList);
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("duplicateGroups", duplicateGroups);
        model.addAttribute("duplicateCount", duplicateGroups.stream().mapToInt(group -> group.items().size() - 1).sum());
        return "pro-duplicates";
    }

    @PostMapping("/pro/duplicates/delete")
    public String deleteDuplicates(HttpSession session,
                                   @RequestParam("type") String type,
                                   @RequestParam(value = "ids", required = false) List<Long> ids) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        if (ids != null) {
            ids.forEach(id -> {
                if ("anime".equals(type)) {
                    animeService.delete(id, user.getId());
                } else if ("character".equals(type)) {
                    characterFavoriteService.delete(id, user.getId());
                } else if ("quote".equals(type)) {
                    quoteService.delete(id, user.getId());
                }
            });
        }
        return "redirect:/pro/duplicates";
    }

    @GetMapping("/pro/health")
    public String proHealth(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        List<AnalyticsService.HealthIssue> issues = analyticsService.buildHealthIssues(animeList, characterList, quoteList);
        int totalChecks = Math.max(animeList.size() * 5, 1);
        int healthScore = Math.max(0, 100 - (int) Math.round(issues.size() * 100.0 / totalChecks));
        model.addAttribute("loginUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("issues", issues);
        model.addAttribute("healthScore", healthScore);
        return "pro-health";
    }

    @GetMapping("/pro/export/json")
    public ResponseEntity<Map<String, Object>> exportJson(HttpSession session) {
        User user = getLoginUser(session);
        if (user == null || !user.isPro()) {
            return ResponseEntity.status(403).body(Map.of("message", "Pro required"));
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=\"sekai-memory-book.json\"")
                .body(exportService.exportJson(user, animeList, characterList, quoteList));
    }

    @GetMapping("/pro/export/anime.csv")
    public void exportAnimeCsv(HttpSession session, HttpServletResponse response) throws IOException {
        User user = getLoginUser(session);
        if (user == null || !user.isPro()) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Pro required");
            return;
        }
        exportService.writeAnimeCsv(animeService.listByUserId(user.getId()), response);
    }

    @GetMapping("/pro/export/characters.csv")
    public void exportCharacterCsv(HttpSession session, HttpServletResponse response) throws IOException {
        User user = getLoginUser(session);
        if (user == null || !user.isPro()) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Pro required");
            return;
        }
        exportService.writeCharacterCsv(
                characterFavoriteService.listByUserId(user.getId()),
                animeService.listByUserId(user.getId()), response);
    }

    @GetMapping("/pro/export/quotes.csv")
    public void exportQuoteCsv(HttpSession session, HttpServletResponse response) throws IOException {
        User user = getLoginUser(session);
        if (user == null || !user.isPro()) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Pro required");
            return;
        }
        exportService.writeQuoteCsv(
                quoteService.listByUserId(user.getId()),
                animeService.listByUserId(user.getId()), response);
    }

    @GetMapping("/pro/export/watch-calendar.ics")
    public void exportWatchCalendar(HttpSession session, HttpServletResponse response) throws IOException {
        User user = getLoginUser(session);
        if (user == null || !user.isPro()) {
            response.sendError(HttpServletResponse.SC_FORBIDDEN, "Pro required");
            return;
        }
        exportService.writeWatchCalendar(user, animeService.listByUserId(user.getId()), response);
    }

    @GetMapping("/terms")
    public String terms() {
        return "terms";
    }

    @GetMapping("/privacy")
    public String privacy() {
        return "privacy";
    }

    @GetMapping("/refund")
    public String refund() {
        return "refund";
    }

    @GetMapping("/import/screenshot")
    public String screenshotImport(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        if (!user.isPro()) {
            return "redirect:/pro";
        }
        model.addAttribute("loginUser", user);
        return "screenshot-import";
    }

    @GetMapping("/u/{userName}")
    public String publicProfile(@PathVariable String userName, Model model) {
        User user = userService.getByUserName(userName);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("publicUser", user);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("animeList", animeList.stream().limit(12).toList());
        model.addAttribute("characterList", characterList.stream().limit(8).toList());
        model.addAttribute("quoteList", quoteList.stream().limit(6).toList());
        model.addAttribute("topTags", dashboardService.rankTexts(animeList.stream()
                .flatMap(anime -> dashboardService.splitTags(anime.getTags()).stream())
                .toList(), 8));
        return "public-profile";
    }

    @GetMapping("/search")
    public String search(HttpSession session,
                         Model model,
                         @RequestParam(value = "q", required = false) String q) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("q", q == null ? "" : q);
        model.addAttribute("results", searchService.search(q, animeList, characterList, quoteList));
        return "search";
    }

    @GetMapping("/image-lab")
    public String imageLab(HttpSession session, Model model) {
        User user = getLoginUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        model.addAttribute("loginUser", user);
        return "image-lab";
    }

    @GetMapping("/share/anime/{id}")
    public String shareAnime(@PathVariable Long id, Model model) {
        Anime anime = animeService.getById(id);
        if (anime == null) {
            return "redirect:/login";
        }
        List<CharacterFavorite> relatedCharacters = characterFavoriteService.listByUserId(anime.getUserId()).stream()
                .filter(character -> Objects.equals(character.getAnimeId(), anime.getId()))
                .toList();
        List<Quote> relatedQuotes = quoteService.listByUserId(anime.getUserId()).stream()
                .filter(quote -> Objects.equals(quote.getAnimeId(), anime.getId()))
                .toList();
        model.addAttribute("anime", anime);
        model.addAttribute("tagList", dashboardService.splitTags(anime.getTags()));
        model.addAttribute("relatedCharacters", relatedCharacters);
        model.addAttribute("relatedQuotes", relatedQuotes);
        return "share-anime";
    }

    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }

    private void addDashboard(Model model, User user) {
        List<Anime> animeList = animeService.listByUserId(user.getId());
        List<CharacterFavorite> characterList = characterFavoriteService.listByUserId(user.getId());
        List<Quote> quoteList = quoteService.listByUserId(user.getId());
        model.addAttribute("loginUser", user);
        model.addAttribute("animeList", animeList);
        model.addAttribute("characterList", characterList);
        model.addAttribute("quoteList", quoteList);
        model.addAttribute("stats", dashboardService.buildStats(animeList, characterList, quoteList));
        model.addAttribute("recentAnimeList", animeList.stream().limit(4).toList());
    }

    private User getLoginUser(HttpSession session) {
        Object loginUser = session.getAttribute("loginUser");
        if (loginUser instanceof User user) {
            return user;
        }
        return null;
    }
}
