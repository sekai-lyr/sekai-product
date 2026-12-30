package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.SearchResult;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Locale;

@Service
public class SearchService {

    private final DashboardService dashboard;

    public SearchService(DashboardService dashboard) {
        this.dashboard = dashboard;
    }

    public List<SearchResult> search(String q,
                                     List<Anime> animeList,
                                     List<CharacterFavorite> characterList,
                                     List<Quote> quoteList) {
        String keyword = q == null ? "" : q.strip().toLowerCase(Locale.ROOT);
        if (keyword.isEmpty()) {
            return List.of();
        }
        Map<Long, Anime> animeById = dashboard.buildAnimeById(animeList);
        List<SearchResult> results = new ArrayList<>();
        var ranks = rankAnime(keyword, animeList);
        List<CharacterFavorite> characters = characterList.stream()
                .filter(c -> ranks.getOrDefault(c.getAnimeId(), 2) < 2 || containsAny(keyword, c.getCharacterName(), c.getReason()))
                .toList();
        List<Quote> quotes = quoteList.stream()
                .filter(qt -> ranks.getOrDefault(qt.getAnimeId(), 2) < 2 || containsAny(keyword, qt.getContent(),
                        qt.getCharacterName(), qt.getFeeling(), qt.getTag(), qt.getVideoUrl()))
                .toList();
        characters.forEach(c -> ranks.putIfAbsent(c.getAnimeId(), 2));
        quotes.forEach(qt -> ranks.putIfAbsent(qt.getAnimeId(), 2));
        animeList.stream()
                .filter(anime -> ranks.containsKey(anime.getId()))
                .sorted(java.util.Comparator.comparingInt(anime -> ranks.get(anime.getId())))
                .forEach(anime -> results.add(new SearchResult("番剧", anime.getTitle(),
                        dashboard.compactJoin(anime.getStatus(), anime.getType(), anime.getScore() == null ? null : anime.getScore() + " 分"),
                        anime.getMemoryText(), "/anime/" + anime.getId())));
        characters.stream()
                .forEach(character -> results.add(new SearchResult("角色", character.getCharacterName(),
                        dashboard.findAnimeTitle(animeById, character.getAnimeId()), character.getReason(),
                        !animeById.containsKey(character.getAnimeId()) ? "/characters" : "/anime/" + character.getAnimeId())));
        quotes.stream()
                .forEach(quote -> results.add(new SearchResult("台词", quote.getContent(),
                        dashboard.compactJoin(dashboard.findAnimeTitle(animeById, quote.getAnimeId()), quote.getCharacterName(), quote.getTag()),
                        quote.getFeeling(), !animeById.containsKey(quote.getAnimeId()) ? "/quotes" : "/anime/" + quote.getAnimeId())));
        return results;
    }

    public List<Anime> searchAnime(String query, List<Anime> animeList) {
        var ranks = rankAnime(query.strip().toLowerCase(Locale.ROOT), animeList);
        return animeList.stream().filter(a -> ranks.containsKey(a.getId()))
                .sorted(java.util.Comparator.comparingInt(a -> ranks.get(a.getId()))).toList();
    }

    private Map<Long, Integer> rankAnime(String keyword, List<Anime> animeList) {
        String titleKey = AnimeTitleMatcher.normalize(keyword);
        Map<Long, Integer> ranks = new java.util.HashMap<>();
        var season = titleKey.matches(".*season[0-9]+")
                ? java.util.regex.Pattern.compile(java.util.regex.Pattern.quote(titleKey) + "(?![0-9])") : null;
        for (Anime anime : animeList) {
            String key = AnimeTitleMatcher.normalize(anime.getTitle());
            if (anime.getTitle() != null && anime.getTitle().strip().equalsIgnoreCase(keyword)) {
                ranks.put(anime.getId(), -1);
            } else if (!titleKey.isBlank() && (season == null ? key.contains(titleKey) : season.matcher(key).find())) {
                ranks.put(anime.getId(), key.equals(titleKey) ? 0 : 1);
            } else if (containsAny(keyword, anime.getType(), anime.getStatus(), anime.getTags(), anime.getMemoryText())) {
                ranks.put(anime.getId(), 2);
            }
        }
        return ranks;
    }

    private boolean containsAny(String keyword, String... values) {
        return Arrays.stream(values)
                .filter(Objects::nonNull)
                .map(value -> value.toLowerCase(Locale.ROOT))
                .anyMatch(value -> value.contains(keyword));
    }
}

