package com.sekai.memory.book.service;

import com.sekai.memory.book.model.AdvancedInsights;
import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.User;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;

@Service
public class ProFeatureService {

    private final DashboardService dashboard;
    private final AnalyticsService analytics;

    public ProFeatureService(DashboardService dashboard, AnalyticsService analytics) {
        this.dashboard = dashboard;
        this.analytics = analytics;
    }

    public Anime chooseNextAnime(AdvancedInsights insights, List<Anime> animeList) {
        if (!insights.getRecommendations().isEmpty()) {
            return insights.getRecommendations().get(0).getAnime();
        }
        return animeList.stream()
                .filter(anime -> !dashboard.isWatched(anime))
                .findFirst()
                .orElse(animeList.stream()
                        .filter(anime -> anime.getScore() != null)
                        .max(Comparator.comparing(Anime::getScore))
                        .orElse(animeList.stream().findFirst().orElse(null)));
    }

    public List<ShareSnippet> buildShareSnippets(List<Anime> animeList, List<Quote> quoteList) {
        Map<Long, List<Quote>> quotesByAnime = new HashMap<>();
        quoteList.stream()
                .filter(quote -> quote.getAnimeId() != null)
                .forEach(quote -> quotesByAnime.computeIfAbsent(quote.getAnimeId(), key -> new ArrayList<>()).add(quote));
        return animeList.stream()
                .filter(anime -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank())
                .sorted(Comparator.comparing(Anime::getScore, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(anime -> new ShareSnippet(
                        anime,
                        buildShareCopy(anime, quotesByAnime.getOrDefault(anime.getId(), List.of()).stream().findFirst().orElse(null)),
                        "/share/anime/" + anime.getId()))
                .toList();
    }

    public List<ProAssetInsight> buildProAssetInsights(List<Anime> animeList,
                                                       List<CharacterFavorite> characterList,
                                                       List<Quote> quoteList) {
        Map<Long, Integer> characterCounts = dashboard.countByAnimeId(characterList.stream()
                .map(CharacterFavorite::getAnimeId)
                .toList());
        Map<Long, Integer> quoteCounts = dashboard.countByAnimeId(quoteList.stream()
                .map(Quote::getAnimeId)
                .toList());
        Map<Long, List<Quote>> quotesByAnime = new HashMap<>();
        quoteList.stream()
                .filter(quote -> quote.getAnimeId() != null)
                .forEach(quote -> quotesByAnime.computeIfAbsent(quote.getAnimeId(), key -> new ArrayList<>()).add(quote));

        return animeList.stream()
                .map(anime -> {
                    int characters = characterCounts.getOrDefault(anime.getId(), 0);
                    int quotes = quoteCounts.getOrDefault(anime.getId(), 0);
                    List<String> strengths = new ArrayList<>();
                    List<String> gaps = new ArrayList<>();
                    int score = 0;

                    if (anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank()) {
                        score += 18;
                        strengths.add("有封面，适合展示");
                    } else {
                        gaps.add("补一张清晰封面");
                    }
                    if (anime.getScore() != null) {
                        score += 14;
                        strengths.add("已评分");
                    } else {
                        gaps.add("补评分");
                    }
                    if (anime.getMemoryText() != null && !anime.getMemoryText().isBlank()) {
                        score += 18;
                        strengths.add("有个人短评");
                    } else {
                        gaps.add("补一段看完感想");
                    }
                    if (anime.getWatchDate() != null || anime.getReleaseDate() != null) {
                        score += 10;
                        strengths.add("有时间线信息");
                    } else {
                        gaps.add("补观看日期或开播日期");
                    }
                    if (anime.getTags() != null && !dashboard.splitTags(anime.getTags()).isEmpty()) {
                        score += 12;
                        strengths.add("有标签");
                    } else {
                        gaps.add("补 2-4 个标签");
                    }
                    if (characters > 0) {
                        score += Math.min(14, 6 + characters * 4);
                        strengths.add(characters + " 个关联角色");
                    } else {
                        gaps.add("补主要角色");
                    }
                    if (quotes > 0) {
                        score += Math.min(14, 6 + quotes * 4);
                        strengths.add(quotes + " 条台词资产");
                    } else {
                        gaps.add("补一句名台词");
                    }

                    int finalScore = Math.min(score, 100);
                    String level = finalScore >= 80 ? "可出售级" : (finalScore >= 58 ? "可分享级" : "待补全");
                    Quote quote = quotesByAnime.getOrDefault(anime.getId(), List.of()).stream().findFirst().orElse(null);
                    String copy = buildAssetShareCopy(anime, quote, characters, quotes, finalScore);
                    return new ProAssetInsight(anime, finalScore, level, strengths, gaps, copy, characters, quotes, "/anime/" + anime.getId());
                })
                .sorted(Comparator.comparing(ProAssetInsight::score).reversed())
                .toList();
    }

    public List<ProGoal> buildProGoals(List<Anime> animeList,
                                       List<CharacterFavorite> characterList,
                                       List<Quote> quoteList,
                                       List<AnalyticsService.HealthIssue> issues) {
        List<ProGoal> goals = new ArrayList<>();
        goals.add(new ProGoal("本周补全", Math.min(issues.size(), 8), "优先处理体检里最影响分享效果的记录"));
        goals.add(new ProGoal("可分享作品", (int) animeList.stream()
                .filter(anime -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank())
                .count(), "有封面的作品可以直接生成公开分享页"));
        goals.add(new ProGoal("角色密度", characterList.size(), "角色越多，回忆录越不像普通记事本"));
        goals.add(new ProGoal("台词资产", quoteList.size(), "台词会让公开页和年度报告更有情绪记忆点"));
        return goals;
    }

    public List<ProPlaylist> buildProPlaylists(List<Anime> animeList) {
        List<ProPlaylist> playlists = new ArrayList<>();
        playlists.add(new ProPlaylist("高分神作片单", "适合当作主页门面展示",
                pickPlaylist(animeList, anime -> anime.getScore() != null
                        && anime.getScore().compareTo(BigDecimal.valueOf(9)) >= 0, 8)));
        playlists.add(new ProPlaylist("治愈放松片单", "适合睡前、低压、想恢复能量的时候看",
                pickPlaylist(animeList, anime -> textContainsAny(dashboard.compactJoin(anime.getTags(), anime.getType(), anime.getMemoryText()),
                        "治愈", "日常", "温柔", "美食", "百合"), 8)));
        playlists.add(new ProPlaylist("热血战斗片单", "适合想燃起来、想找战斗爽感的时候看",
                pickPlaylist(animeList, anime -> textContainsAny(dashboard.compactJoin(anime.getTags(), anime.getType(), anime.getMemoryText()),
                        "热血", "战斗", "冒险", "竞技", "魔法"), 8)));
        playlists.add(new ProPlaylist("恋爱青春片单", "适合做成分享页，情绪记忆点强",
                pickPlaylist(animeList, anime -> textContainsAny(dashboard.compactJoin(anime.getTags(), anime.getType(), anime.getMemoryText()),
                        "恋爱", "青春", "校园", "后宫", "美少女"), 8)));
        playlists.add(new ProPlaylist("待补完片单", "把想看和在看的作品集中起来，减少半途搁置",
                pickPlaylist(animeList, anime -> !dashboard.isWatched(anime), 8)));
        playlists.add(new ProPlaylist("最适合分享片单", "有封面、有评分、有感想的作品最适合拿出去展示",
                pickPlaylist(animeList, anime -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank()
                        && anime.getScore() != null
                        && anime.getMemoryText() != null && !anime.getMemoryText().isBlank(), 8)));
        return playlists.stream()
                .filter(playlist -> !playlist.animeList().isEmpty())
                .toList();
    }

    public List<WatchPlanDay> buildWatchPlan(List<Anime> animeList) {
        List<Anime> candidates = animeList.stream()
                .filter(anime -> !dashboard.isWatched(anime))
                .sorted(Comparator
                        .comparing((Anime anime) -> priorityStatus(anime.getStatus())).reversed()
                        .thenComparing(Anime::getScore, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(Anime::getUpdateTime, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(21)
                .toList();
        if (candidates.isEmpty()) {
            return List.of();
        }
        List<WatchPlanDay> plan = new ArrayList<>();
        for (int dayIndex = 0; dayIndex < 7; dayIndex++) {
            LocalDate date = LocalDate.now().plusDays(dayIndex);
            Anime anime = candidates.get(dayIndex % candidates.size());
            int current = anime.getCurrentEpisode() == null ? 0 : anime.getCurrentEpisode();
            int total = anime.getTotalEpisodes() == null ? 0 : anime.getTotalEpisodes();
            int remain = total > current ? total - current : 1;
            int episodes = Math.max(1, Math.min(3, remain));
            String focus = dayIndex == 0 ? "先启动" : (episodes >= 3 ? "集中推进" : "轻量保持");
            String reason = buildWatchPlanReason(anime, episodes, remain);
            plan.add(new WatchPlanDay(date, dayIndex + 1, anime, episodes, focus, reason));
        }
        return plan;
    }

    public String buildWatchCalendarIcs(User user, List<WatchPlanDay> watchPlan) {
        String now = LocalDateTime.now().format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss"));
        StringBuilder builder = new StringBuilder();
        builder.append("BEGIN:VCALENDAR\r\n");
        builder.append("VERSION:2.0\r\n");
        builder.append("PRODID:-//Sekai Memory Book//Watch Calendar//ZH-CN\r\n");
        builder.append("CALSCALE:GREGORIAN\r\n");
        builder.append("X-WR-CALNAME:Sekai 追番日历\r\n");
        for (WatchPlanDay day : watchPlan) {
            String start = day.date().format(java.time.format.DateTimeFormatter.BASIC_ISO_DATE);
            String end = day.date().plusDays(1).format(java.time.format.DateTimeFormatter.BASIC_ISO_DATE);
            String title = day.anime() == null ? "追番任务" : day.anime().getTitle();
            builder.append("BEGIN:VEVENT\r\n");
            builder.append("UID:sekai-")
                    .append(escapeIcs(user.getUserName()))
                    .append("-")
                    .append(start)
                    .append("-")
                    .append(day.dayNumber())
                    .append("@memory-book\r\n");
            builder.append("DTSTAMP:").append(now).append("\r\n");
            builder.append("DTSTART;VALUE=DATE:").append(start).append("\r\n");
            builder.append("DTEND;VALUE=DATE:").append(end).append("\r\n");
            builder.append("SUMMARY:").append(escapeIcs("补番：" + title)).append("\r\n");
            builder.append("DESCRIPTION:").append(escapeIcs("建议看 " + day.episodes() + " 集。" + day.reason())).append("\r\n");
            builder.append("END:VEVENT\r\n");
        }
        builder.append("END:VCALENDAR\r\n");
        return builder.toString();
    }

    public List<Anime> filterBatchAnime(List<Anime> animeList, String filter) {
        return animeList.stream()
                .filter(anime -> switch (filter) {
                    case "cover" -> anime.getCoverUrl() == null || anime.getCoverUrl().isBlank();
                    case "score" -> anime.getScore() == null;
                    case "memory" -> anime.getMemoryText() == null || anime.getMemoryText().isBlank();
                    case "watching" -> !dashboard.isWatched(anime);
                    case "shareable" -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank()
                            && anime.getScore() != null
                            && anime.getMemoryText() != null && !anime.getMemoryText().isBlank();
                    case "all" -> true;
                    default -> anime.getCoverUrl() == null || anime.getCoverUrl().isBlank()
                            || anime.getScore() == null
                            || anime.getMemoryText() == null || anime.getMemoryText().isBlank();
                })
                .limit(80)
                .toList();
    }

    public Map<String, Integer> buildBatchStats(List<Anime> animeList) {
        Map<String, Integer> stats = new LinkedHashMap<>();
        stats.put("missing", (int) filterBatchAnime(animeList, "missing").stream().count());
        stats.put("cover", (int) animeList.stream().filter(anime -> anime.getCoverUrl() == null || anime.getCoverUrl().isBlank()).count());
        stats.put("score", (int) animeList.stream().filter(anime -> anime.getScore() == null).count());
        stats.put("memory", (int) animeList.stream().filter(anime -> anime.getMemoryText() == null || anime.getMemoryText().isBlank()).count());
        stats.put("watching", (int) animeList.stream().filter(anime -> !dashboard.isWatched(anime)).count());
        stats.put("shareable", (int) filterBatchAnime(animeList, "shareable").stream().count());
        stats.put("all", animeList.size());
        return stats;
    }

    public String appendDistinctTag(String tags, String newTag) {
        List<String> values = new ArrayList<>(dashboard.splitTags(tags));
        boolean exists = values.stream().anyMatch(value -> value.equalsIgnoreCase(newTag));
        if (!exists) {
            values.add(newTag);
        }
        return String.join(", ", values);
    }

    private String buildShareCopy(Anime anime, Quote quote) {
        String scorePart = anime.getScore() == null ? "私藏推荐" : anime.getScore().stripTrailingZeros().toPlainString() + " 分推荐";
        String quotePart = quote == null || quote.getContent() == null || quote.getContent().isBlank()
                ? "这部作品已经放进我的番剧回忆录。"
                : "记住的一句台词：" + quote.getContent();
        return "《" + anime.getTitle() + "》" + scorePart + "。"
                + quotePart + " 来我的 Sekai Memory Book 看完整记录。";
    }

    private String buildAssetShareCopy(Anime anime, Quote quote, int characterCount, int quoteCount, int score) {
        String scoreText = anime.getScore() == null ? "私人推荐" : anime.getScore().stripTrailingZeros().toPlainString() + " 分推荐";
        String quoteText = quote == null || quote.getContent() == null || quote.getContent().isBlank()
                ? "这部作品已经被我收进番剧回忆录。"
                : "记住的一句台词：" + quote.getContent();
        return "《" + anime.getTitle() + "》" + scoreText + "。档案完成度 " + score
                + "%，已整理 " + characterCount + " 个角色、" + quoteCount + " 条台词。" + quoteText;
    }

    private List<Anime> pickPlaylist(List<Anime> animeList, Predicate<Anime> predicate, int limit) {
        return animeList.stream()
                .filter(predicate)
                .sorted(Comparator.comparing(Anime::getScore, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(limit)
                .toList();
    }

    private boolean textContainsAny(String text, String... keywords) {
        if (text == null || text.isBlank()) {
            return false;
        }
        return Arrays.stream(keywords).anyMatch(text::contains);
    }

    private int priorityStatus(String status) {
        if (status == null) {
            return 0;
        }
        if (status.contains("在看")) {
            return 4;
        }
        if (status.contains("想看")) {
            return 3;
        }
        if (status.contains("搁置")) {
            return 1;
        }
        return 2;
    }

    private String buildWatchPlanReason(Anime anime, int episodes, int remain) {
        List<String> parts = new ArrayList<>();
        if (anime.getStatus() != null && !anime.getStatus().isBlank()) {
            parts.add(anime.getStatus());
        }
        if (anime.getScore() != null) {
            parts.add(anime.getScore().stripTrailingZeros().toPlainString() + " 分");
        }
        if (anime.getTags() != null && !anime.getTags().isBlank()) {
            parts.add(anime.getTags());
        }
        String prefix = parts.isEmpty() ? "适合作为今天的补番任务" : String.join(" / ", parts);
        return prefix + "。建议看 " + episodes + " 集，预计还剩 " + Math.max(remain - episodes, 0) + " 集。";
    }

    private String escapeIcs(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("\\", "\\\\")
                .replace(";", "\\;")
                .replace(",", "\\,")
                .replace("\r", "")
                .replace("\n", "\\n");
    }

    public record ShareSnippet(Anime anime, String copy, String href) {
    }

    public record ProGoal(String title, int value, String detail) {
    }

    public record ProPlaylist(String title, String description, List<Anime> animeList) {
    }

    public record ProAssetInsight(Anime anime, int score, String level, List<String> strengths, List<String> gaps,
                                  String shareCopy, int characterCount, int quoteCount, String actionHref) {
    }

    public record WatchPlanDay(LocalDate date, int dayNumber, Anime anime, int episodes, String focus, String reason) {
    }
}
