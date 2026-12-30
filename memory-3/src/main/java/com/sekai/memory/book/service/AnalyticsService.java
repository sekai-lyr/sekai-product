package com.sekai.memory.book.service;

import com.sekai.memory.book.model.AdvancedInsights;
import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.YearlyReport;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class AnalyticsService {

    private final DashboardService dashboard;

    public AnalyticsService(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    public List<Integer> findAvailableYears(List<Anime> animeList,
                                            List<CharacterFavorite> characterList,
                                            List<Quote> quoteList) {
        List<Integer> years = new ArrayList<>();
        animeList.stream()
                .map(Anime::getCreateTime)
                .filter(Objects::nonNull)
                .map(LocalDateTime::getYear)
                .forEach(year -> addDistinctYear(years, year));
        characterList.stream()
                .map(CharacterFavorite::getCreateTime)
                .filter(Objects::nonNull)
                .map(LocalDateTime::getYear)
                .forEach(year -> addDistinctYear(years, year));
        quoteList.stream()
                .map(Quote::getCreateTime)
                .filter(Objects::nonNull)
                .map(LocalDateTime::getYear)
                .forEach(year -> addDistinctYear(years, year));
        addDistinctYear(years, LocalDate.now().getYear());
        years.sort(Collections.reverseOrder());
        return years;
    }

    public YearlyReport buildYearlyReport(int year,
                                          List<Anime> animeList,
                                          List<CharacterFavorite> characterList,
                                          List<Quote> quoteList) {
        List<Anime> yearlyAnime = animeList.stream()
                .filter(anime -> hasYear(anime.getCreateTime(), year))
                .toList();
        List<CharacterFavorite> yearlyCharacters = characterList.stream()
                .filter(character -> hasYear(character.getCreateTime(), year))
                .toList();
        List<Quote> yearlyQuotes = quoteList.stream()
                .filter(quote -> hasYear(quote.getCreateTime(), year))
                .toList();

        YearlyReport report = new YearlyReport();
        report.setYear(year);
        report.setAnimeCount(yearlyAnime.size());
        report.setWatchedCount((int) yearlyAnime.stream().filter(dashboard::isWatched).count());
        report.setCharacterCount(yearlyCharacters.size());
        report.setQuoteCount(yearlyQuotes.size());
        report.setAverageScore(calculateAverageScore(yearlyAnime));
        report.setTopType(dashboard.findMostFrequent(yearlyAnime.stream()
                .map(Anime::getType)
                .filter(value -> value != null && !value.isBlank())
                .toList()));
        report.setTagRanks(dashboard.rankTexts(yearlyAnime.stream()
                .flatMap(anime -> dashboard.splitTags(anime.getTags()).stream())
                .toList(), 5));
        report.setTopTag(report.getTagRanks().isEmpty() ? "暂无" : report.getTagRanks().get(0).getText());
        report.setQuoteTagRanks(dashboard.rankTexts(yearlyQuotes.stream()
                .flatMap(quote -> dashboard.splitTags(quote.getTag()).stream())
                .toList(), 5));
        report.setMonthlyCounts(buildMonthlyCounts(year, yearlyAnime, yearlyCharacters, yearlyQuotes));
        report.setTopMonth(findTopMonth(report.getMonthlyCounts()));
        report.setHighestScoreAnime(yearlyAnime.stream()
                .filter(anime -> anime.getScore() != null)
                .max(Comparator.comparing(Anime::getScore))
                .orElse(null));
        report.setFavoriteCharacter(yearlyCharacters.stream()
                .filter(character -> character.getFavoriteLevel() != null)
                .max(Comparator.comparing(CharacterFavorite::getFavoriteLevel))
                .orElse(null));
        report.setMemorableQuote(yearlyQuotes.stream()
                .max(Comparator.comparing(Quote::getCreateTime, Comparator.nullsLast(Comparator.naturalOrder())))
                .orElse(null));
        return report;
    }

    public AdvancedInsights buildAdvancedInsights(List<Anime> animeList,
                                                  List<CharacterFavorite> characterList,
                                                  List<Quote> quoteList) {
        AdvancedInsights insights = new AdvancedInsights();
        insights.setTagRanks(rankAdvancedTexts(animeList.stream()
                .flatMap(anime -> dashboard.splitTags(anime.getTags()).stream())
                .toList(), 8));
        insights.setEmotionRanks(rankAdvancedTexts(collectEmotionWords(animeList, characterList, quoteList), 8));
        insights.setProgressLanes(buildProgressLanes(animeList));
        insights.setContinueWatching(animeList.stream()
                .filter(anime -> matchesStatus(anime, "在看"))
                .limit(6)
                .toList());
        insights.setShareCandidates(animeList.stream()
                .filter(anime -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank())
                .limit(6)
                .toList());
        insights.setRecommendations(buildRecommendations(animeList, characterList, quoteList));
        insights.setActionItems(buildActionItems(animeList, characterList, quoteList));
        insights.setScoreBands(buildScoreBands(animeList));
        return insights;
    }

    public String buildMemoryGraphJson(List<Anime> animeList,
                                       List<CharacterFavorite> characterList,
                                       List<Quote> quoteList) {
        StringBuilder json = new StringBuilder();
        Map<Long, Anime> animeById = dashboard.buildAnimeById(animeList);
        Map<String, String> characterNodeByAnimeAndName = new HashMap<>();
        Map<String, String> tagNodeByName = new LinkedHashMap<>();

        json.append("{\"nodes\":[");
        boolean firstNode = true;
        for (Anime anime : animeList) {
            firstNode = appendGraphNode(json, firstNode,
                    "anime-" + anime.getId(),
                    anime.getTitle(),
                    "anime",
                    dashboard.compactJoin(anime.getStatus(), anime.getType(),
                            anime.getScore() == null ? null : anime.getScore() + " 分",
                            anime.getTotalEpisodes() == null ? null : anime.getTotalEpisodes() + " 集"),
                    "/anime/" + anime.getId(),
                    anime.getCoverUrl(),
                    anime.getScore() == null ? 16 : Math.min(28, 16 + anime.getScore().intValue()),
                    anime.getTags());
            for (String tag : dashboard.splitTags(anime.getTags())) {
                if (!tagNodeByName.containsKey(tag)) {
                    tagNodeByName.put(tag, "tag-" + tagNodeByName.size());
                }
            }
        }
        for (CharacterFavorite character : characterList) {
            String nodeId = "character-" + character.getId();
            if (character.getAnimeId() != null && character.getCharacterName() != null) {
                characterNodeByAnimeAndName.put(character.getAnimeId() + "::" + character.getCharacterName(), nodeId);
            }
            firstNode = appendGraphNode(json, firstNode,
                    nodeId,
                    character.getCharacterName(),
                    "character",
                    dashboard.compactJoin(dashboard.findAnimeTitle(animeById, character.getAnimeId()), character.getReason()),
                    !animeById.containsKey(character.getAnimeId()) ? "/characters" : "/anime/" + character.getAnimeId(),
                    character.getImageUrl(),
                    character.getFavoriteLevel() == null ? 12 : Math.min(22, 12 + character.getFavoriteLevel() * 2),
                    null);
        }
        for (Quote quote : quoteList) {
            firstNode = appendGraphNode(json, firstNode,
                    "quote-" + quote.getId(),
                    compactLabel(quote.getContent(), 34),
                    "quote",
                    dashboard.compactJoin(dashboard.findAnimeTitle(animeById, quote.getAnimeId()),
                            quote.getCharacterName(), quote.getTag(), quote.getFeeling()),
                    !animeById.containsKey(quote.getAnimeId()) ? "/quotes" : "/anime/" + quote.getAnimeId(),
                    null,
                    10,
                    quote.getTag());
        }
        for (Map.Entry<String, String> entry : tagNodeByName.entrySet()) {
            firstNode = appendGraphNode(json, firstNode,
                    entry.getValue(),
                    entry.getKey(),
                    "tag",
                    "标签：" + entry.getKey(),
                    "/anime?keyword=" + entry.getKey(),
                    null,
                    9,
                    null);
        }

        json.append("],\"edges\":[");
        boolean firstEdge = true;
        for (CharacterFavorite character : characterList) {
            if (character.getAnimeId() != null && animeById.containsKey(character.getAnimeId())) {
                firstEdge = appendGraphEdge(json, firstEdge, "anime-" + character.getAnimeId(), "character-" + character.getId(), "cast");
            }
        }
        for (Quote quote : quoteList) {
            if (quote.getAnimeId() != null && animeById.containsKey(quote.getAnimeId())) {
                firstEdge = appendGraphEdge(json, firstEdge, "anime-" + quote.getAnimeId(), "quote-" + quote.getId(), "quote");
            }
            if (quote.getAnimeId() != null && quote.getCharacterName() != null) {
                String characterNodeId = characterNodeByAnimeAndName.get(quote.getAnimeId() + "::" + quote.getCharacterName());
                if (characterNodeId != null) {
                    firstEdge = appendGraphEdge(json, firstEdge, characterNodeId, "quote-" + quote.getId(), "says");
                }
            }
        }
        for (Anime anime : animeList) {
            for (String tag : dashboard.splitTags(anime.getTags())) {
                String tagNodeId = tagNodeByName.get(tag);
                if (tagNodeId != null) {
                    firstEdge = appendGraphEdge(json, firstEdge, "anime-" + anime.getId(), tagNodeId, "tag");
                }
            }
        }
        json.append("]}");
        return json.toString();
    }

    public List<HealthIssue> buildHealthIssues(List<Anime> animeList,
                                               List<CharacterFavorite> characterList,
                                               List<Quote> quoteList) {
        Map<Long, Integer> characterCountByAnime = dashboard.countByAnimeId(characterList.stream()
                .map(CharacterFavorite::getAnimeId)
                .toList());
        Map<Long, Integer> quoteCountByAnime = dashboard.countByAnimeId(quoteList.stream()
                .map(Quote::getAnimeId)
                .toList());
        List<HealthIssue> issues = new ArrayList<>();
        for (Anime anime : animeList) {
            if (anime.getCoverUrl() == null || anime.getCoverUrl().isBlank()) {
                issues.add(new HealthIssue("缺封面", anime.getTitle(), "补一张高清封面，公开主页和分享卡会更像作品集。", "/anime/" + anime.getId(), "high"));
            }
            if (anime.getMemoryText() == null || anime.getMemoryText().isBlank()) {
                issues.add(new HealthIssue("缺回忆", anime.getTitle(), "写 2-3 句当时为什么喜欢它，比单纯记录标题更有价值。", "/anime/" + anime.getId(), "medium"));
            }
            if (anime.getScore() == null) {
                issues.add(new HealthIssue("缺评分", anime.getTitle(), "补评分后，年度报告和高分榜会更完整。", "/anime/" + anime.getId(), "low"));
            }
            if (characterCountByAnime.getOrDefault(anime.getId(), 0) == 0) {
                issues.add(new HealthIssue("缺角色", anime.getTitle(), "至少收藏一个代表角色，后续可以生成角色偏好报告。", "/anime/" + anime.getId(), "medium"));
            }
            if (quoteCountByAnime.getOrDefault(anime.getId(), 0) == 0) {
                issues.add(new HealthIssue("缺台词", anime.getTitle(), "摘一句名台词，公开展馆会更有记忆点。", "/anime/" + anime.getId(), "medium"));
            }
        }
        return issues.stream().limit(30).toList();
    }

    public List<DuplicateGroup> buildDuplicateGroups(List<Anime> animeList,
                                                     List<CharacterFavorite> characterList,
                                                     List<Quote> quoteList) {
        Map<Long, Anime> animeById = dashboard.buildAnimeById(animeList);
        List<DuplicateGroup> groups = new ArrayList<>();
        collectDuplicateAnime(animeList).forEach((key, values) ->
                groups.add(new DuplicateGroup("anime", "番剧", key, values.stream()
                        .map(anime -> new DuplicateItem(
                                anime.getId(),
                                anime.getTitle(),
                                dashboard.compactJoin(anime.getStatus(),
                                        anime.getScore() == null ? null : anime.getScore().stripTrailingZeros().toPlainString() + " 分",
                                        anime.getTags()),
                                anime.getUpdateTime() == null ? anime.getCreateTime() : anime.getUpdateTime(),
                                "/anime/" + anime.getId()))
                        .toList())));
        collectDuplicateCharacters(characterList).forEach((key, values) ->
                groups.add(new DuplicateGroup("character", "角色", key, values.stream()
                        .map(character -> new DuplicateItem(
                                character.getId(),
                                character.getCharacterName(),
                                dashboard.compactJoin(character.getFavoriteLevel() == null ? null : character.getFavoriteLevel() + " 星", character.getReason()),
                                character.getCreateTime(),
                                !animeById.containsKey(character.getAnimeId()) ? "/characters" : "/anime/" + character.getAnimeId()))
                        .toList())));
        collectDuplicateQuotes(quoteList).forEach((key, values) ->
                groups.add(new DuplicateGroup("quote", "台词", key, values.stream()
                        .map(quote -> new DuplicateItem(
                                quote.getId(),
                                quote.getContent(),
                                dashboard.compactJoin(quote.getCharacterName(), quote.getTag(), quote.getFeeling()),
                                quote.getCreateTime(),
                                !animeById.containsKey(quote.getAnimeId()) ? "/quotes" : "/anime/" + quote.getAnimeId()))
                        .toList())));
        return groups.stream()
                .sorted(Comparator.comparing(DuplicateGroup::typeLabel).thenComparing(DuplicateGroup::key))
                .limit(60)
                .toList();
    }

    private List<AdvancedInsights.Recommendation> buildRecommendations(List<Anime> animeList,
                                                                      List<CharacterFavorite> characterList,
                                                                      List<Quote> quoteList) {
        Set<String> favoriteTags = new HashSet<>();
        Set<String> favoriteTypes = new HashSet<>();
        animeList.stream()
                .filter(anime -> anime.getScore() != null && anime.getScore().compareTo(BigDecimal.valueOf(8.5)) >= 0)
                .forEach(anime -> {
                    favoriteTags.addAll(dashboard.splitTags(anime.getTags()));
                    if (anime.getType() != null && !anime.getType().isBlank()) {
                        favoriteTypes.add(anime.getType().trim());
                    }
                });

        Map<Long, Integer> characterCounts = dashboard.countByAnimeId(characterList.stream()
                .map(CharacterFavorite::getAnimeId)
                .toList());
        Map<Long, Integer> quoteCounts = dashboard.countByAnimeId(quoteList.stream()
                .map(Quote::getAnimeId)
                .toList());

        return animeList.stream()
                .filter(anime -> !dashboard.isWatched(anime))
                .map(anime -> buildRecommendation(anime, favoriteTags, favoriteTypes,
                        characterCounts.getOrDefault(anime.getId(), 0), quoteCounts.getOrDefault(anime.getId(), 0)))
                .filter(recommendation -> recommendation.getMatchScore() > 0)
                .sorted(Comparator.comparingInt(AdvancedInsights.Recommendation::getMatchScore).reversed())
                .limit(5)
                .toList();
    }

    private AdvancedInsights.Recommendation buildRecommendation(Anime anime,
                                                               Set<String> favoriteTags,
                                                               Set<String> favoriteTypes,
                                                               int characterCount,
                                                               int quoteCount) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        List<String> matchedTags = dashboard.splitTags(anime.getTags()).stream()
                .filter(favoriteTags::contains)
                .limit(3)
                .toList();
        if (!matchedTags.isEmpty()) {
            score += matchedTags.size() * 22;
            reasons.add("命中偏好标签：" + String.join("、", matchedTags));
        }
        if (anime.getType() != null && favoriteTypes.contains(anime.getType().trim())) {
            score += 18;
            reasons.add("类型接近高分作品");
        }
        if (matchesStatus(anime, "在看") || matchesStatus(anime, "想看")) {
            score += 14;
            reasons.add("当前适合继续推进");
        }
        if (characterCount > 0) {
            score += Math.min(characterCount * 8, 18);
            reasons.add(characterCount + " 个已收藏角色");
        }
        if (quoteCount > 0) {
            score += Math.min(quoteCount * 7, 14);
            reasons.add(quoteCount + " 条台词摘录");
        }
        if (anime.getMemoryText() != null && !anime.getMemoryText().isBlank()) {
            score += 8;
            reasons.add("已有观后感线索");
        }

        return new AdvancedInsights.Recommendation(anime, Math.min(score, 99),
                reasons.isEmpty() ? "可以作为下一部补完候选" : String.join("；", reasons));
    }

    private List<AdvancedInsights.ActionItem> buildActionItems(List<Anime> animeList,
                                                              List<CharacterFavorite> characterList,
                                                              List<Quote> quoteList) {
        List<AdvancedInsights.ActionItem> actionItems = new ArrayList<>();
        animeList.stream()
                .filter(anime -> matchesStatus(anime, "在看") && anime.getLastWatchDate() != null
                        && anime.getLastWatchDate().isBefore(LocalDate.now().minusDays(14)))
                .limit(3)
                .forEach(anime -> actionItems.add(new AdvancedInsights.ActionItem(
                        "追番提醒",
                        anime.getTitle() + " 已经 " + (LocalDate.now().toEpochDay() - anime.getLastWatchDate().toEpochDay()) + " 天没更新观看进度",
                        "/anime/" + anime.getId(),
                        "high")));
        animeList.stream()
                .filter(anime -> anime.getCoverUrl() == null || anime.getCoverUrl().isBlank())
                .limit(3)
                .forEach(anime -> actionItems.add(new AdvancedInsights.ActionItem(
                        "补封面",
                        anime.getTitle() + " 还没有封面，分享卡片会更单薄",
                        "/anime/" + anime.getId(),
                        "medium")));
        animeList.stream()
                .filter(anime -> anime.getMemoryText() == null || anime.getMemoryText().isBlank())
                .limit(3)
                .forEach(anime -> actionItems.add(new AdvancedInsights.ActionItem(
                        "补观后感",
                        anime.getTitle() + " 还缺一段自己的记忆注释",
                        "/anime/" + anime.getId(),
                        "low")));
        if (characterList.isEmpty() && !animeList.isEmpty()) {
            actionItems.add(new AdvancedInsights.ActionItem("建立角色墙", "先给喜欢的作品补 1 个角色收藏", "/characters", "medium"));
        }
        if (quoteList.isEmpty() && !animeList.isEmpty()) {
            actionItems.add(new AdvancedInsights.ActionItem("摘录台词", "保存一句最能代表当前心情的台词", "/quotes", "medium"));
        }
        return actionItems.stream().limit(6).toList();
    }

    private List<AdvancedInsights.ScoreBand> buildScoreBands(List<Anime> animeList) {
        int excellent = 0;
        int good = 0;
        int normal = 0;
        int low = 0;
        int unrated = 0;
        for (Anime anime : animeList) {
            BigDecimal score = anime.getScore();
            if (score == null) {
                unrated++;
            } else if (score.compareTo(BigDecimal.valueOf(9)) >= 0) {
                excellent++;
            } else if (score.compareTo(BigDecimal.valueOf(8)) >= 0) {
                good++;
            } else if (score.compareTo(BigDecimal.valueOf(7)) >= 0) {
                normal++;
            } else {
                low++;
            }
        }
        int total = animeList.size();
        return List.of(
                new AdvancedInsights.ScoreBand("9 分以上", excellent, total),
                new AdvancedInsights.ScoreBand("8-8.9 分", good, total),
                new AdvancedInsights.ScoreBand("7-7.9 分", normal, total),
                new AdvancedInsights.ScoreBand("7 分以下", low, total),
                new AdvancedInsights.ScoreBand("未评分", unrated, total));
    }

    private List<AdvancedInsights.ProgressLane> buildProgressLanes(List<Anime> animeList) {
        List<String> statuses = List.of("想看", "在看", "看完", "搁置");
        int total = animeList.size();
        return statuses.stream()
                .map(status -> {
                    List<Anime> laneAnime = animeList.stream()
                            .filter(anime -> matchesStatus(anime, status))
                            .limit(5)
                            .toList();
                    int count = (int) animeList.stream().filter(anime -> matchesStatus(anime, status)).count();
                    return new AdvancedInsights.ProgressLane(status, count, total, laneAnime);
                })
                .toList();
    }

    private boolean matchesStatus(Anime anime, String status) {
        return anime.getStatus() != null && anime.getStatus().contains(status);
    }

    private List<String> collectEmotionWords(List<Anime> animeList,
                                             List<CharacterFavorite> characterList,
                                             List<Quote> quoteList) {
        Map<String, List<String>> emotionKeywords = new LinkedHashMap<>();
        emotionKeywords.put("治愈", List.of("治愈", "温柔", "舒服", "安心", "温暖"));
        emotionKeywords.put("燃", List.of("燃", "热血", "激动", "震撼", "爽"));
        emotionKeywords.put("甜", List.of("甜", "恋爱", "可爱", "心动", "糖"));
        emotionKeywords.put("刀", List.of("刀", "哭", "泪", "难过", "虐"));
        emotionKeywords.put("压抑", List.of("压抑", "沉重", "黑暗", "绝望", "窒息"));
        emotionKeywords.put("怀旧", List.of("怀旧", "青春", "回忆", "夏天", "旧"));

        List<String> texts = new ArrayList<>();
        animeList.forEach(anime -> texts.add(dashboard.compactJoin(anime.getTags(), anime.getMemoryText(), anime.getType())));
        characterList.forEach(character -> texts.add(character.getReason()));
        quoteList.forEach(quote -> texts.add(dashboard.compactJoin(quote.getTag(), quote.getFeeling(), quote.getContent())));

        List<String> emotions = new ArrayList<>();
        texts.stream()
                .filter(Objects::nonNull)
                .forEach(text -> emotionKeywords.forEach((emotion, keywords) -> {
                    if (keywords.stream().anyMatch(text::contains)) {
                        emotions.add(emotion);
                    }
                }));
        return emotions;
    }

    private List<AdvancedInsights.RankedText> rankAdvancedTexts(List<String> values, int limit) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        values.stream()
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .forEach(value -> counts.merge(value, 1, Integer::sum));
        int maxCount = counts.values().stream().max(Integer::compareTo).orElse(0);
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(limit)
                .map(entry -> new AdvancedInsights.RankedText(entry.getKey(), entry.getValue(), maxCount))
                .toList();
    }

    private List<YearlyReport.MonthlyCount> buildMonthlyCounts(int year,
                                                               List<Anime> animeList,
                                                               List<CharacterFavorite> characterList,
                                                               List<Quote> quoteList) {
        int[] counts = new int[12];
        animeList.stream().map(Anime::getCreateTime).forEach(time -> addMonthCount(counts, time, year));
        characterList.stream().map(CharacterFavorite::getCreateTime).forEach(time -> addMonthCount(counts, time, year));
        quoteList.stream().map(Quote::getCreateTime).forEach(time -> addMonthCount(counts, time, year));
        int maxCount = Arrays.stream(counts).max().orElse(0);
        List<YearlyReport.MonthlyCount> monthlyCounts = new ArrayList<>();
        for (int index = 0; index < counts.length; index++) {
            monthlyCounts.add(new YearlyReport.MonthlyCount(index + 1, counts[index], maxCount));
        }
        return monthlyCounts;
    }

    private void addMonthCount(int[] counts, LocalDateTime time, int year) {
        if (time != null && time.getYear() == year) {
            counts[time.getMonthValue() - 1]++;
        }
    }

    private String findTopMonth(List<YearlyReport.MonthlyCount> monthlyCounts) {
        return monthlyCounts.stream()
                .max(Comparator.comparingInt(YearlyReport.MonthlyCount::getCount))
                .filter(month -> month.getCount() > 0)
                .map(YearlyReport.MonthlyCount::getLabel)
                .orElse("暂无");
    }

    private void addDistinctYear(List<Integer> years, Integer year) {
        if (year != null && !years.contains(year)) {
            years.add(year);
        }
    }

    private boolean hasYear(LocalDateTime time, int year) {
        return time != null && time.getYear() == year;
    }

    private BigDecimal calculateAverageScore(List<Anime> animeList) {
        List<BigDecimal> scores = animeList.stream()
                .map(Anime::getScore)
                .filter(Objects::nonNull)
                .toList();
        if (scores.isEmpty()) {
            return null;
        }
        BigDecimal total = scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return total.divide(BigDecimal.valueOf(scores.size()), 1, RoundingMode.HALF_UP);
    }

    private Map<String, List<Anime>> collectDuplicateAnime(List<Anime> animeList) {
        Map<String, List<Anime>> groups = new LinkedHashMap<>();
        animeList.forEach(anime -> addDuplicateCandidate(groups, normalizeDuplicateKey(anime.getTitle()), anime));
        return onlyDuplicates(groups);
    }

    private Map<String, List<CharacterFavorite>> collectDuplicateCharacters(List<CharacterFavorite> characterList) {
        Map<String, List<CharacterFavorite>> groups = new LinkedHashMap<>();
        characterList.forEach(character -> addDuplicateCandidate(groups,
                normalizeDuplicateKey(character.getCharacterName()) + "#" + (character.getAnimeId() == null ? 0 : character.getAnimeId()),
                character));
        return onlyDuplicates(groups);
    }

    private Map<String, List<Quote>> collectDuplicateQuotes(List<Quote> quoteList) {
        Map<String, List<Quote>> groups = new LinkedHashMap<>();
        quoteList.forEach(quote -> addDuplicateCandidate(groups,
                normalizeDuplicateKey(quote.getContent()) + "#" + (quote.getAnimeId() == null ? 0 : quote.getAnimeId()),
                quote));
        return onlyDuplicates(groups);
    }

    private <T> void addDuplicateCandidate(Map<String, List<T>> groups, String key, T value) {
        if (key != null && !key.isBlank()) {
            groups.computeIfAbsent(key, ignored -> new ArrayList<>()).add(value);
        }
    }

    private <T> Map<String, List<T>> onlyDuplicates(Map<String, List<T>> groups) {
        return groups.entrySet().stream()
                .filter(entry -> entry.getValue().size() > 1)
                .collect(LinkedHashMap::new,
                        (result, entry) -> result.put(entry.getKey(), entry.getValue()),
                        LinkedHashMap::putAll);
    }

    private String normalizeDuplicateKey(String value) {
        if (value == null) {
            return null;
        }
        return value.toLowerCase()
                .replaceAll("[\\s　:：!！?？·・,，.。\\-—_《》\\[\\]【】()（）]", "")
                .trim();
    }

    private boolean appendGraphNode(StringBuilder json,
                                    boolean first,
                                    String id,
                                    String label,
                                    String type,
                                    String detail,
                                    String href,
                                    String image,
                                    int size,
                                    String tags) {
        if (!first) {
            json.append(',');
        }
        json.append('{')
                .append("\"id\":\"").append(escapeJson(id)).append("\",")
                .append("\"label\":\"").append(escapeJson(label)).append("\",")
                .append("\"type\":\"").append(escapeJson(type)).append("\",")
                .append("\"detail\":\"").append(escapeJson(detail)).append("\",")
                .append("\"href\":\"").append(escapeJson(href)).append("\",")
                .append("\"image\":\"").append(escapeJson(image)).append("\",")
                .append("\"size\":").append(size).append(',')
                .append("\"tags\":\"").append(escapeJson(tags)).append("\"")
                .append('}');
        return false;
    }

    private boolean appendGraphEdge(StringBuilder json, boolean first, String source, String target, String type) {
        if (!first) {
            json.append(',');
        }
        json.append('{')
                .append("\"source\":\"").append(escapeJson(source)).append("\",")
                .append("\"target\":\"").append(escapeJson(target)).append("\",")
                .append("\"type\":\"").append(escapeJson(type)).append("\"")
                .append('}');
        return false;
    }

    private String compactLabel(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength) + "...";
    }

    private String escapeJson(String value) {
        if (value == null) {
            return "";
        }
        StringBuilder escaped = new StringBuilder(value.length() + 16);
        for (int index = 0; index < value.length(); index++) {
            char current = value.charAt(index);
            switch (current) {
                case '\\' -> escaped.append("\\\\");
                case '"' -> escaped.append("\\\"");
                case '\n' -> escaped.append("\\n");
                case '\r' -> escaped.append("\\r");
                case '\t' -> escaped.append("\\t");
                default -> escaped.append(current);
            }
        }
        return escaped.toString();
    }

    public record HealthIssue(String type, String title, String message, String href, String level) {
    }

    public record DuplicateGroup(String type, String typeLabel, String key, List<DuplicateItem> items) {
    }

    public record DuplicateItem(Long id, String title, String detail, LocalDateTime time, String href) {
    }
}

