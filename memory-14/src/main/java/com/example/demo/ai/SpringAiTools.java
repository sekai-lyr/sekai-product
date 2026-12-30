
package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.agent.tools.*;
import com.example.demo.anime.AnimeService;
import com.example.demo.chat.entity.Product;
import com.example.demo.ebusiness.ProductService;
import com.example.demo.movie.ReminderService;
import com.example.demo.service.AmapService;
import com.example.demo.weather.model.WeatherResponse;
import com.example.demo.weather.service.WeatherService;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class SpringAiTools {

    /** Jikan 不可用时的熔断截止时间；60 秒后自动重试，避免一次网络抖动把工具永久打成不可用。 */
    private static volatile long jikanBlockedUntil = 0L;
    private static final long JIKAN_COOLDOWN_MS = 60_000L;
    private static final String JIKAN_FALLBACK = "[Jikan unavailable, use webSearch]";

    private final WeatherService weatherService;
    private final WebSearchTool webSearchTool;
    private final ImageAnalysisTool imageAnalysisTool;
    private final AnimeService animeService;
    private final AmapService amapService;
    private final ReminderService reminderService;
    private final SpringAiChatService chatService;
    private final ProductService productService;
    private final AnimeEventService animeEventService;
    private final ImageGenerationTool imageGenerationTool;
    private final TtsTool ttsTool;
    private final FileAnalysisTool fileAnalysisTool;
    private final AssistantKnowledgeService knowledgeService;

    public SpringAiTools(WeatherService weatherService,
                         WebSearchTool webSearchTool,
                         ImageAnalysisTool imageAnalysisTool,
                         AnimeService animeService,
                         AmapService amapService,
                         @Lazy SpringAiChatService chatService,
                         ReminderService reminderService,
                         ProductService productService,
                         AnimeEventService animeEventService,
                         ImageGenerationTool imageGenerationTool,
                         TtsTool ttsTool,
                         FileAnalysisTool fileAnalysisTool,
                         AssistantKnowledgeService knowledgeService) {
        this.weatherService = weatherService;
        this.webSearchTool = webSearchTool;
        this.imageAnalysisTool = imageAnalysisTool;
        this.animeService = animeService;
        this.amapService = amapService;
        this.chatService = chatService;
        this.reminderService = reminderService;
        this.productService = productService;
        this.animeEventService = animeEventService;
        this.imageGenerationTool = imageGenerationTool;
        this.ttsTool = ttsTool;
        this.fileAnalysisTool = fileAnalysisTool;
        this.knowledgeService = knowledgeService;
    }

    @Tool(name = "generateImage", description = "Generate an original image from a description. Returns a downloadable image link or an error; never claim success on error.")
    public String generateImage(@ToolParam(description = "Detailed image description") String prompt) {
        JSONObject params = new JSONObject();
        params.put("prompt", prompt);
        return mediaLink(imageGenerationTool.execute(params), "查看生成图片");
    }

    @Tool(name = "synthesizeSpeech", description = "Convert text to MP3 speech. Returns an audio download link or an error.")
    public String synthesizeSpeech(@ToolParam(description = "Text to read aloud") String text) {
        JSONObject params = new JSONObject();
        params.put("text", text);
        return mediaLink(ttsTool.execute(params), "播放或下载语音");
    }

    private String mediaLink(ToolResult<String> result, String label) {
        if (!result.isSuccess()) return "操作失败：" + result.getMessage();
        String filename = java.nio.file.Path.of(result.getData()).getFileName().toString();
        return "[" + label + "](/uploads/" + filename + ")";
    }

    @Tool(name = "analyzeFile", description = "Read a document the user uploaded (txt/md/json/csv/log/pdf/docx) and answer questions about its content. Call this whenever the message contains 已上传文件 with a /uploads/ path; never guess file contents from the file name.")
    public String analyzeFile(
            @ToolParam(description = "File path or URL, e.g. /uploads/chat_ab12.pdf") String fileUrl,
            @ToolParam(description = "Original file name including extension") String fileName,
            @ToolParam(description = "What the user wants to know about the file; leave empty for a summary") String userQuery) {
        JSONObject params = new JSONObject();
        params.put("fileUrl", fileUrl);
        params.put("fileName", fileName);
        if (userQuery != null && !userQuery.isBlank()) {
            params.put("userQuery", userQuery);
        }
        ToolResult<Map<String, Object>> result = fileAnalysisTool.execute(params);
        if (!result.isSuccess()) {
            return "读取失败：" + result.getMessage();
        }
        Object summary = result.getData() == null ? null : result.getData().get("summary");
        return summary == null ? "文件已读取，但没有可展示的内容。" : String.valueOf(summary);
    }

    @Tool(name = "searchLocalKnowledge", description = "Search the current assistant's independent reference library (anime, plant/pet care, or travel). Returns sourced offline summaries and verification dates, never chat history. Live schedules, prices and medical guidance still need verification.")
    public String searchLocalKnowledge(@ToolParam(description = "Search query") String query) {
        return knowledgeService.context(AssistantProfile.knowledgeDomain(UserContextHolder.getConversationId()), query);
    }

    @PostConstruct
    public void init() { log.info("AnimeAI SpringAiTools initialized"); }

    private String jikanCall(String toolName, java.util.function.Supplier<String> call) {
        if (System.currentTimeMillis() < jikanBlockedUntil) return JIKAN_FALLBACK;
        try {
            String result = call.get();
            if (result == null) {
                jikanBlockedUntil = System.currentTimeMillis() + JIKAN_COOLDOWN_MS;
                return JIKAN_FALLBACK;
            }
            jikanBlockedUntil = 0L;
            return result;
        } catch (Exception e) {
            log.warn("工具 {} 调用 Jikan 失败，{} 秒内不再重试：{}", toolName, JIKAN_COOLDOWN_MS / 1000, e.toString());
            jikanBlockedUntil = System.currentTimeMillis() + JIKAN_COOLDOWN_MS;
            return JIKAN_FALLBACK;
        }
    }

    @Tool(name = "getCurrentTime", description = "Get current system time and date")
    public String getCurrentTime() {
        return LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss EEEE"));
    }

    @Tool(name = "getWeather", description = "Query real-time weather for a city")
    public WeatherResponse getWeather(@ToolParam(description = "City name") String city) {
        return weatherService.getWeatherByCity(city);
    }

    @Tool(name = "webSearch",
            description = "联网检索网页，用于核对需要验证的时效信息与事实：官方公告与政策、开放时间与预约规则、"
                    + "价格与票务、事件动态、疾病与用药的权威说明。结果不受地区限制，某个地区查不到不代表它不存在——"
                    + "查到其他地区的信息就照实说明地区，不要因为「本地没有」就断言不存在。"
                    + "检索词里带上机构名、官方字样或专业术语能显著提高来源质量（例如「卫健委 接种 规定」而非「接种 规定」）。"
                    + "需要把来源限定到官方站点，或把自媒体/内容农场排除掉时，用 sites / excludeSites 参数。"
                    + "每条结果都带来源类型标注（政府机关 / 高校 / 科研文献 / 百科 / 新闻媒体 / 自媒体 / 社区讨论 / "
                    + "商业平台 / 机构官网 / 普通网站），据此判断该信到什么程度，不必自己猜域名是什么站；"
                    + "结果末尾还有「来源构成」，可据此判断这批结果是不是全来自自媒体。"
                    + "返回的条目未按你的问题做过语义过滤，由你判断哪几条真正回答了问题；"
                    + "「无结果」与「通道失败」都不等于「没有这个信息」，不要据此断言不存在。")
    public String webSearch(
            @ToolParam(description = "检索关键词。写「主体 + 时间 + 要查的属性」的短语，比整句更容易命中。"
                    + "示例：景区类「西湖 预约 门票 官方」；健康类「猫 百合 中毒 症状」；作品类「日本 动画电影 2026 上映」。"
                    + "要权威结论时把机构/官方/指南写进词里。") String query,
            @ToolParam(description = "可选：day / week / month / year，只看近期消息；不填不限时间", required = false) String freshness,
            @ToolParam(description = "可选：只在指定站点内检索，多个域名用 | 分隔，如「gov.cn|edu.cn」。"
                    + "需要官方/权威来源时用；当前不支持的通道会被自动跳过", required = false) String sites,
            @ToolParam(description = "可选：排除指定站点，多个域名用 | 分隔，如「baijiahao.baidu.com|mp.weixin.qq.com」。"
                    + "权威源不确定但自媒体灌水严重时，用它比白名单更有效", required = false) String excludeSites,
            @ToolParam(description = "可选：返回条数 3-20，默认 10", required = false) Integer maxResults) {
        JSONObject params = new JSONObject();
        params.put("query", query);
        if (freshness != null && !freshness.isBlank()) params.put("freshness", freshness);
        if (sites != null && !sites.isBlank()) params.put("sites", sites);
        if (excludeSites != null && !excludeSites.isBlank()) params.put("excludeSites", excludeSites);
        if (maxResults != null) params.put("maxResults", maxResults);

        ToolResult<String> result = webSearchTool.execute(params);
        // 失败时直接回传工具给出的归因说明，不再加英文前缀，
        // 否则模型会把「搜索服务故障」读成「搜索没结果」。
        return result.isSuccess() ? result.getData() : result.getMessage();
    }

    @Tool(name = "searchAnime", description = "Search anime by title. AniList first (real scores), Jikan fallback.")
    public String searchAnime(
            @ToolParam(description = "Anime title") String query,
            @ToolParam(description = "Type filter: tv/movie/ova") String type,
            @ToolParam(description = "Page, default 1") int page,
            @ToolParam(description = "Max 1-25, default 5") int limit) {
        int p = page < 1 ? 1 : page;
        int l = (limit < 1 || limit > 25) ? 5 : limit;
        if ("movie".equalsIgnoreCase(type)) {
            String mr = animeService.searchAnimeMovie(query, l);
            if (mr != null) return mr;
        }
        String aniResult = animeService.searchAnimeAniList(query, l);
        if (aniResult != null) return aniResult;
        return jikanCall("searchAnime", () -> animeService.searchAnime(query, type, p, l));
    }

    @Tool(name = "searchAnimeMovie", description = "Search for anime MOVIES specifically. Returns title, score, release date, duration.")
    public String searchAnimeMovie(
            @ToolParam(description = "Movie title to search") String query,
            @ToolParam(description = "Max results 1-10, default 5") int limit) {
        if (limit < 1 || limit > 10) limit = 5;
        String result = animeService.searchAnimeMovie(query, limit);
        return result != null ? result : "[No movie found. Try searchAnime with type=movie or use webSearch.]";
    }

    @Tool(name = "getUpcomingMovies", description = "Get upcoming anime MOVIES not yet released. Shows release dates.")
    public String getUpcomingMovies(
            @ToolParam(description = "Max results 1-10, default 5") int limit) {
        if (limit < 1 || limit > 10) limit = 5;
        String result = animeService.getUpcomingMoviesAniList(limit);
        // 上游查不到时以前直接返回 Java null，模型会把字面量 "null" 当答案念给用户听
        return result != null && !result.isBlank() ? result
                : "AniList 暂未返回未上映剧场版记录（属数据源缺档，不代表没有片单），建议用 webSearch 核对官方定档消息。";
    }

    @Tool(name = "getRecentAnimeMovies",
            description = "最近两个月上映的动画电影清单，含中国大陆暂未引进的作品。"
                    + "票务只是附加标注，查不到票务不会剔除影片，也不影响影片是否列出。")
    public String getRecentAnimeMovies(
            @ToolParam(description = "Max results 1-20, default 12") int limit) {
        int safeLimit = limit < 1 || limit > 20 ? 12 : limit;
        String result = animeService.getRecentAnimeMoviesAniList(safeLimit);
        return result != null && !result.isBlank() ? result
                : "AniList 近两个月无返回记录（属数据源缺档，不代表没有影片上映），"
                        + "建议改用 webSearch 检索「" + LocalDateTime.now().getYear() + "年 日本 动画电影 上映」。";
    }

    @Tool(name = "listAnimeMoviesByYear",
            description = "按年份列出剧场版动画作品，地区无关、不查票务。"
                    + "回答「今年 / 明年 / 某年有什么动画电影」时优先用它拿到作品清单，"
                    + "再按需补充上映地区与票务，不要因为国内没引进就不列。")
    public String listAnimeMoviesByYear(
            @ToolParam(description = "Year, e.g. 2026") int year,
            @ToolParam(description = "Max results 1-30, default 15") int limit) {
        int safeLimit = limit < 1 || limit > 30 ? 15 : limit;
        String result = animeService.getAnimeMoviesByYear(year, safeLimit);
        return result != null && !result.isBlank() ? result
                : "AniList 未返回 " + year + " 年的剧场版记录（属数据源缺档，不代表该年没有动画电影），"
                        + "建议改用 webSearch 检索「" + year + "年 日本 动画电影 上映」再核实。";
    }

    @Tool(name = "getAnimeDetail", description = "Get full anime detail by MAL ID: score, episodes, studio, genres. AniList first, Jikan fallback.")
    public String getAnimeDetail(@ToolParam(description = "MAL anime ID") int animeId) {
        String detail = animeService.getAnimeDetailAniList(animeId);
        if (detail != null && !detail.isBlank()) return detail;
        return jikanCall("getAnimeDetail", () -> animeService.getAnimeById(animeId));
    }

    @Tool(name = "getCurrentSeasonAnime", description = "Currently airing seasonal anime. AniList first, Jikan fallback.")
    public String getCurrentSeasonAnime() {
        java.time.LocalDate now = java.time.LocalDate.now();
        int y = now.getYear(); int m = now.getMonthValue();
        String s = m <= 3 ? "winter" : m <= 6 ? "spring" : m <= 9 ? "summer" : "fall";
        String result = animeService.getSeasonalAniList(s, y);
        if (result != null) return result;
        return jikanCall("getCurrentSeasonAnime", () -> animeService.getCurrentSeasonAnime());
    }

    @Tool(name = "getSeasonAnime", description = "Anime for a year/season. AniList first, Jikan fallback.")
    public String getSeasonAnime(
            @ToolParam(description = "Year, e.g. 2026") int year,
            @ToolParam(description = "Season: winter/spring/summer/fall") String season) {
        String result = animeService.getSeasonalAniList(season, year);
        if (result != null) return result;
        return jikanCall("getSeasonAnime", () -> animeService.getSeasonAnime(year, season));
    }

    @Tool(name = "getUpcomingAnime", description = "Upcoming anime about to air. AniList first.")
    public String getUpcomingAnime() {
        String result = animeService.getUpcomingAnimeAniList(10);
        if (result != null && !result.isBlank()) return result;
        String jikan = jikanCall("getUpcomingAnime", () -> animeService.getUpcomingAnime());
        // AniList 与 Jikan 同时拿不到时，别把内部降级标记当答案交给用户
        return JIKAN_FALLBACK.equals(jikan)
                ? "暂时没有查到即将播出的番剧日程，建议用 webSearch 查官方放送表。"
                : jikan;
    }

    @Tool(name = "getTopAnime", description = "Top anime by rating or popularity. AniList first.")
    public String getTopAnime(
            @ToolParam(description = "Filter: rating/popular. Default: rating") String filter,
            @ToolParam(description = "Max 1-25, default 10") int limit) {
        int l2 = (limit < 1 || limit > 25) ? 10 : limit;
        if ("popular".equalsIgnoreCase(filter) || "bypopularity".equalsIgnoreCase(filter)) {
            String r = animeService.getPopularAnimeAniList(l2);
            if (r != null) return r;
        }
        String r = animeService.getTopAnimeAniList(l2);
        if (r != null) return r;
        return jikanCall("getTopAnime", () -> animeService.getTopAnime(filter, l2));
    }

    @Tool(name = "searchAnimeCharacter", description = "Search anime characters. Jikan first, AI knowledge fallback.")
    public String searchAnimeCharacter(
            @ToolParam(description = "Character name") String query,
            @ToolParam(description = "Page, default 1") int page,
            @ToolParam(description = "Max 1-25, default 5") int limit) {
        if (page < 1) page = 1; if (limit < 1 || limit > 25) limit = 5;
        String r = animeService.searchCharacter(query, page, limit);
        if (r != null) return "[Jikan] " + r;
        try { return "[AI Knowledge] " + chatService.chatWithTools(query, "Describe anime character: " + query + ". Include name, anime, role, personality. Under 200 words.", null, null); }
        catch (Exception e) { return "Character not found."; }
    }

    @Tool(name = "getAnimeNews", description = "Trending and newly released anime right now. AniList first, Jikan fallback. For actual news headlines use searchAnimeNews or webSearch.")
    public String getAnimeNews(
            @ToolParam(description = "Page, default 1") int page,
            @ToolParam(description = "Max 1-25, default 10") int limit) {
        int p4 = page < 1 ? 1 : page; int l4 = (limit < 1 || limit > 25) ? 10 : limit;
        String trending = animeService.getAnimeNewsAniList(l4);
        if (trending != null && !trending.isBlank()) return trending;
        return jikanCall("getAnimeNews", () -> animeService.getAnimeNews(p4, l4));
    }

    @Tool(name = "searchNearbyTheater", description = "Search nearby movie theaters with Amap navigation links.")
    public String searchNearbyTheater(
            @ToolParam(description = "City/location") String location,
            @ToolParam(description = "Keyword, e.g. cinema") String keywords) {
        try {
            AmapService.GeocodeResult geo = amapService.geocode(location);
            String lngLat = geo.getLng() + "," + geo.getLat();
            List<AmapService.PoiItem> pois = amapService.searchNearbyPois(lngLat,
                    keywords != null && !keywords.isBlank() ? keywords : "cinema", 5000, 10);
            if (pois.isEmpty()) return "No theaters found near " + location;
            StringBuilder sb = new StringBuilder();
            sb.append("=== Nearby Theaters ===\nLocation: ").append(geo.getFormattedAddress()).append("\n\n");
            int count = Math.min(pois.size(), 5);
            for (int i = 0; i < count; i++) {
                AmapService.PoiItem poi = pois.get(i);
                sb.append("[").append(i + 1).append("] ").append(poi.getName()).append("\n");
                sb.append("    Address: ").append(poi.getAddress()).append("\n");
                if (poi.getTel() != null && !poi.getTel().isBlank()) sb.append("    Phone: ").append(poi.getTel()).append("\n");
                if (poi.getDistance() != null) sb.append("    Distance: ").append(poi.getDistance()).append("m\n");
                sb.append("    [Navigation Link] ").append(amapService.buildWebNavigationUrl(geo.getLng(), geo.getLat(), "Your Location", poi.getLng(), poi.getLat(), poi.getName())).append("\n\n");
            }
            return sb.toString();
        } catch (Exception e) { return "Theater search error: " + e.getMessage(); }
    }

    @Tool(name = "getLocationInfo", description = "Geocode an address to coordinates.")
    public String getLocationInfo(@ToolParam(description = "Address") String address) {
        try {
            AmapService.GeocodeResult geo = amapService.geocode(address);
            return String.format("Location: %s\nCity: %s\nCoordinates: %s,%s", geo.getFormattedAddress(), geo.getCity(), geo.getLng(), geo.getLat());
        } catch (Exception e) { return "Location lookup failed: " + e.getMessage(); }
    }

    @Tool(name = "createAnimeReminder", description = "Create an in-app anime reminder that will be delivered inside the current chat at the specified local date and time.")
    public String createAnimeReminder(
            @ToolParam(description = "Current conversation ID from the system context") String conversationId,
            @ToolParam(description = "Reminder title") String title,
            @ToolParam(description = "Date in YYYY-MM-DD") String date,
            @ToolParam(description = "Time in HH:mm") String time) {
        try {
            String currentConversationId = UserContextHolder.getConversationId();
            if (currentConversationId != null && !currentConversationId.isBlank()) conversationId = currentConversationId;
            if (conversationId == null || conversationId.isBlank()) return "无法创建提醒：缺少当前会话 ID。";
            LocalDateTime remindTime = LocalDateTime.parse(date + " " + time,
                    DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
            reminderService.createReminder(conversationId, title, remindTime);
            return "提醒已创建：" + title + "｜" + remindTime.format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))
                    + "。到点后会在当前聊天中发送消息。";
        } catch (Exception error) {
            return "提醒创建失败：" + error.getMessage();
        }
    }

    @Tool(name = "createCareReminder", description = "Create a one-time plant or pet care reminder in the current chat. Confirm the task, date and time first. No recurring or offline push reminders.")
    public String createCareReminder(
            @ToolParam(description = "Care task to remember") String title,
            @ToolParam(description = "Date in YYYY-MM-DD") String date,
            @ToolParam(description = "Time in HH:mm, Asia/Shanghai") String time) {
        return createAnimeReminder(UserContextHolder.getConversationId(), title, date, time);
    }

    @Tool(name = "getDomesticMovieTicketLinks", description = "Get Chinese movie ticket purchase links for a selected movie.")
    public String getDomesticMovieTicketLinks(@ToolParam(description = "Movie title") String movieTitle) {
        return animeService.getDomesticMovieTicketLink(movieTitle)
                + "\n告诉我城市、区县或商圈后，我还能搜索附近影院并生成高德导航链接。";
    }

    @Tool(name = "getAnimeAiringSchedule", description = "Get the real-time anime episode airing schedule for a date.")
    public String getAnimeAiringSchedule(
            @ToolParam(description = "Date in YYYY-MM-DD; leave blank for today") String date,
            @ToolParam(description = "Max results 1-30, default 15") int limit) {
        java.time.LocalDate target = date == null || date.isBlank()
                ? java.time.LocalDate.now() : java.time.LocalDate.parse(date);
        String result = animeService.getAnimeAiringSchedule(target, limit < 1 || limit > 30 ? 15 : limit);
        return result != null ? result + "\n选定作品后可以让我生成更新提醒。" : "播出日历暂时不可用，请稍后重试。";
    }

    @Tool(name = "getAnimeWatchLinks", description = "Find official streaming links for an anime.")
    public String getAnimeWatchLinks(@ToolParam(description = "Anime title") String animeTitle) {
        String result = animeService.getAnimeWatchLinks(animeTitle);
        return result != null ? result : "没有找到播放入口。请告诉我国家或地区，我将搜索当地正版平台。";
    }

    @Tool(name = "getAnimeRelations", description = "Get sequel, prequel and side-story relations.")
    public String getAnimeRelations(@ToolParam(description = "Anime title") String animeTitle) {
        String result = animeService.getAnimeRelations(animeTitle);
        return result != null ? result : "没有找到作品关系。";
    }

    @Tool(name = "getAnimeRecommendations", description = "Get AniList recommendations for an anime.")
    public String getAnimeRecommendations(
            @ToolParam(description = "Anime title") String animeTitle,
            @ToolParam(description = "Max results 1-15, default 8") int limit) {
        String result = animeService.getAnimeRecommendations(animeTitle, limit < 1 || limit > 15 ? 8 : limit);
        return result != null ? result : "暂时没有找到相关推荐。";
    }

    @Tool(name = "recommendAnimeRestaurants", description = "Search nearby restaurants using food keywords and Amap navigation links. These POI matches do NOT verify an anime theme, collaboration or current opening status. Ask location when missing.")
    public String recommendAnimeRestaurants(
            @ToolParam(description = "City, district, venue or business area") String location,
            @ToolParam(description = "Anime title or desired food/theme") String animeTheme) {
        if (location == null || location.isBlank()) return "请先告诉我城市、区县、场馆或商圈，我才能推荐附近餐厅。";
        try {
            AmapService.GeocodeResult origin = amapService.geocode(location);
            String keyword = foodKeyword(animeTheme);
            List<AmapService.PoiItem> restaurants = amapService.searchNearbyPois(
                    origin.getLng() + "," + origin.getLat(), keyword, 5000, 10);
            if (restaurants.isEmpty()) return "附近没有找到符合“" + keyword + "”的餐厅，可以换一个口味。";
            StringBuilder result = new StringBuilder("根据《").append(animeTheme).append("》风格，为你搜索：")
                    .append(keyword).append("\n位置：").append(origin.getFormattedAddress()).append("\n\n");
            result.append("以下仅为地图关键词匹配，未核实动漫主题、联名活动或当前营业状态。\n\n");
            for (int index = 0; index < Math.min(5, restaurants.size()); index++) {
                AmapService.PoiItem restaurant = restaurants.get(index);
                result.append(index + 1).append(". ").append(restaurant.getName()).append("\n   地址：")
                        .append(restaurant.getAddress());
                if (restaurant.getDistance() != null) result.append("｜距离：").append(restaurant.getDistance()).append("米");
                if (restaurant.getTel() != null && !restaurant.getTel().isBlank()) result.append("｜电话：").append(restaurant.getTel());
                result.append("\n   高德导航：").append(amapService.buildWebNavigationUrl(
                        origin.getLng(), origin.getLat(), location,
                        restaurant.getLng(), restaurant.getLat(), restaurant.getName())).append("\n\n");
            }
            result.append("大众点评/美团没有稳定公开的排队取号 API；如餐厅提供电话，建议先电话确认排队和营业状态。 ");
            return result.toString();
        } catch (Exception error) {
            return "餐厅查询失败：" + error.getMessage();
        }
    }

    @Tool(name = "searchAnimeEventsChina", description = "Multi-source real-time Chinese anime event intelligence. Search confirmed dates, cities, venues and prices; discover organizer accounts and official announcements; cross-check Bilibili schedules, guests, postponements, ticket clues and social-platform source links. Preserve exact event names. Use for any convention, doujin event, anime festival and follow-up question; results may take longer because multiple live sources are queried.")
    public String searchAnimeEventsChina(
            @ToolParam(description = "City or region") String city,
            @ToolParam(description = "IP, guest, event type or date keywords") String keywords) {
        if (animeEventService != null) return animeEventService.searchIntelligence(city, keywords, 8);
        String query = (city == null ? "" : city) + " " + (keywords == null ? "" : keywords)
                + " 漫展 同人展 动漫演唱会 票务 2026 site:bilibili.com OR site:damai.cn OR site:showstart.com OR site:cpp.cn";
        JSONObject params = JSONObject.of("query", query.trim());
        ToolResult<String> result = webSearchTool.execute(params);
        if (!result.isSuccess()) return "活动查询失败：" + result.getMessage();
        return result.getData() + "\n请告诉我你感兴趣的活动，我可以继续查询场馆、高德路线、天气和周边餐厅。";
    }

    @Tool(name = "recommendAnimeMerchandise", description = "Search the local anime merchandise store by IP, character and product type.")
    public String recommendAnimeMerchandise(
            @ToolParam(description = "Anime IP or character") String ipOrCharacter,
            @ToolParam(description = "Product type, e.g. figure, badge, acrylic stand") String productType) {
        String query = ((ipOrCharacter == null ? "" : ipOrCharacter) + " " + (productType == null ? "" : productType)).trim();
        List<Product> products = productService.findAll().stream()
                .filter(product -> "ON".equalsIgnoreCase(product.getStatus()))
                .filter(product -> contains(product.getName(), query) || contains(product.getDescription(), ipOrCharacter)
                        || contains(product.getDetail(), ipOrCharacter))
                .limit(8).toList();
        if (products.isEmpty()) return "本地商城暂时没有匹配“" + query + "”的周边。要不要我改为联网查官方周边信息？";
        StringBuilder result = new StringBuilder("商城周边推荐\n\n");
        for (Product product : products) {
            result.append("- ").append(product.getName()).append("｜￥").append(product.getPrice())
                    .append("｜库存 ").append(product.getStock()).append("\n  详情：/shop?productId=")
                    .append(product.getId()).append("\n");
        }
        return result.toString();
    }

    @Tool(name = "planAnimeEventTrip", description = "Combine weather and Amap venue location for an anime convention or outdoor event trip.")
    public String planAnimeEventTrip(
            @ToolParam(description = "City") String city,
            @ToolParam(description = "Venue or event address") String venue,
            @ToolParam(description = "Event date in YYYY-MM-DD") String date) {
        if (city == null || city.isBlank() || venue == null || venue.isBlank()) return "请提供城市和场馆名称。";
        try {
            WeatherResponse weather = weatherService.getWeatherByCity(city);
            AmapService.GeocodeResult place = amapService.geocode(venue, city);
            return "漫展出行方案（" + date + "）\n场馆：" + place.getFormattedAddress()
                    + "\n高德地图：" + amapService.buildMarkerUrl(place.getLng(), place.getLat(), venue)
                    + "\n天气数据：" + JSON.toJSONString(weather)
                    + "\n建议：根据降雨、温度准备雨具、防晒和补水；临近出发前再次确认天气与活动公告。";
        } catch (Exception error) {
            return "行程规划失败：" + error.getMessage();
        }
    }

    @Tool(name = "recommendGamesFromAnime", description = "Recommend games or films based on an anime's themes, combat style and world setting, using real-time web sources.")
    public String recommendGamesFromAnime(
            @ToolParam(description = "Anime title") String animeTitle,
            @ToolParam(description = "Platform such as PC, PS5, Switch or mobile") String platform) {
        JSONObject params = JSONObject.of("query", animeTitle + " similar games recommendation " + platform
                + " official Steam PlayStation Nintendo 2026");
        ToolResult<String> result = webSearchTool.execute(params);
        return result.isSuccess() ? result.getData() + "\n告诉我更看重世界观、战斗、剧情还是难度，我可以继续筛选。"
                : "游戏推荐查询失败：" + result.getMessage();
    }

    private String foodKeyword(String animeTheme) {
        if (animeTheme == null) return "特色餐厅";
        if (animeTheme.contains("食戟") || animeTheme.contains("中华一番")) return "创意料理 日料";
        if (animeTheme.contains("孤独美食家")) return "当地特色 小馆";
        if (animeTheme.contains("摇曳露营")) return "烧烤 露营餐厅";
        if (animeTheme.contains("女仆") || animeTheme.contains("咖啡")) return "女仆咖啡 动漫主题餐厅";
        return animeTheme + " 主题餐厅";
    }

    private boolean contains(String value, String keyword) {
        return value != null && keyword != null && !keyword.isBlank() && value.toLowerCase().contains(keyword.toLowerCase());
    }
}
