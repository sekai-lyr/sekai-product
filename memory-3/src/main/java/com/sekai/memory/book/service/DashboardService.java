package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.DashboardStats;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.TimelineItem;
import com.sekai.memory.book.model.YearlyReport;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class DashboardService {

    public DashboardStats buildStats(List<Anime> animeList,
                                     List<CharacterFavorite> characterList,
                                     List<Quote> quoteList) {
        DashboardStats stats = new DashboardStats();
        stats.setAnimeCount(animeList.size());
        stats.setCharacterCount(characterList.size());
        stats.setQuoteCount(quoteList.size());
        stats.setWatchedCount((int) animeList.stream().filter(this::isWatched).count());
        List<BigDecimal> scores = animeList.stream()
                .map(Anime::getScore)
                .filter(Objects::nonNull)
                .toList();
        if (!scores.isEmpty()) {
            BigDecimal total = scores.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            stats.setAverageScore(total.divide(BigDecimal.valueOf(scores.size()), 1, RoundingMode.HALF_UP));
        }
        stats.setTopType(findMostFrequent(animeList.stream()
                .map(Anime::getType)
                .filter(value -> value != null && !value.isBlank())
                .toList()));
        stats.setTopTag(findMostFrequent(animeList.stream()
                .flatMap(anime -> splitTags(anime.getTags()).stream())
                .toList()));
        return stats;
    }

    public List<TimelineItem> buildTimeline(List<Anime> animeList) {
        List<TimelineItem> items = new ArrayList<>();
        animeList.forEach(anime -> {
            TimelineItem item = new TimelineItem();
            item.setType("anime");
            item.setTitle(anime.getTitle());
            item.setSubtitle(compactJoin(
                    anime.getStatus(),
                    anime.getType(),
                    anime.getScore() == null ? null : anime.getScore() + " 分"));
            item.setBody(anime.getMemoryText());
            item.setBadge("番剧");
            item.setHref("/anime/" + anime.getId());
            item.setImageUrl(anime.getCoverUrl());
            item.setOccurredAt(resolveAnimeTimelineTime(anime));
            items.add(item);
        });

        return items.stream()
                .sorted(Comparator.comparing(TimelineItem::getOccurredAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    public Map<Long, Anime> buildAnimeById(List<Anime> animeList) {
        Map<Long, Anime> animeById = new HashMap<>();
        animeList.forEach(anime -> animeById.put(anime.getId(), anime));
        return animeById;
    }

    public Map<Long, String> buildAnimeCoverById(List<Anime> animeList) {
        Map<Long, String> animeCoverById = new HashMap<>();
        animeList.stream()
                .filter(anime -> anime.getId() != null)
                .filter(anime -> anime.getCoverUrl() != null && !anime.getCoverUrl().isBlank())
                .forEach(anime -> animeCoverById.put(anime.getId(), anime.getCoverUrl()));
        return animeCoverById;
    }

    public Map<Long, Integer> countByAnimeId(List<Long> animeIds) {
        Map<Long, Integer> counts = new HashMap<>();
        animeIds.stream()
                .filter(Objects::nonNull)
                .forEach(animeId -> counts.merge(animeId, 1, Integer::sum));
        return counts;
    }

    public boolean isWatched(Anime anime) {
        String status = anime.getStatus();
        return status != null && ("看完".equals(status) || "已看完".equals(status));
    }

    public List<String> splitTags(String tags) {
        if (tags == null || tags.isBlank()) {
            return List.of();
        }
        return Arrays.stream(tags.split("[,，]"))
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .toList();
    }

    public String compactJoin(String... values) {
        return Arrays.stream(values)
                .filter(value -> value != null && !value.isBlank())
                .reduce((left, right) -> left + " · " + right)
                .orElse(null);
    }

    public String findAnimeTitle(Map<Long, Anime> animeById, Long animeId) {
        if (animeId == null) {
            return null;
        }
        Anime anime = animeById.get(animeId);
        return anime == null ? "待重新关联 #" + animeId : anime.getTitle();
    }

    public LocalDateTime resolveAnimeTimelineTime(Anime anime) {
        return anime.getReleaseDate() == null ? null : anime.getReleaseDate().atStartOfDay();
    }

    public String findMostFrequent(List<String> values) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        values.forEach(value -> counts.merge(value.trim(), 1, Integer::sum));
        return counts.entrySet().stream()
                .max(Comparator.comparingInt(Map.Entry::getValue))
                .map(Map.Entry::getKey)
                .orElse("暂无");
    }

    public List<YearlyReport.RankedText> rankTexts(List<String> values, int limit) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        values.stream()
                .filter(value -> value != null && !value.isBlank())
                .map(String::trim)
                .forEach(value -> counts.merge(value, 1, Integer::sum));
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(limit)
                .map(entry -> new YearlyReport.RankedText(entry.getKey(), entry.getValue()))
                .toList();
    }
}
