package com.sekai.memory.book.service;

import com.sekai.memory.book.model.Anime;
import com.sekai.memory.book.model.CharacterFavorite;
import com.sekai.memory.book.model.Quote;
import com.sekai.memory.book.model.User;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ExportService {

    private final DashboardService dashboard;
    private final ProFeatureService proFeatureService;

    public ExportService(DashboardService dashboard, ProFeatureService proFeatureService) {
        this.dashboard = dashboard;
        this.proFeatureService = proFeatureService;
    }

    public Map<String, Object> exportJson(User user,
                                          List<Anime> animeList,
                                          List<CharacterFavorite> characterList,
                                          List<Quote> quoteList) {
        return Map.of(
                "userName", user.getUserName(),
                "exportedAt", LocalDateTime.now().toString(),
                "animeList", animeList,
                "characterList", characterList,
                "quoteList", quoteList
        );
    }

    public void writeAnimeCsv(List<Anime> animeList, HttpServletResponse response) throws IOException {
        prepareCsv(response, "sekai-anime.csv");
        response.getWriter().println("标题,状态,评分,类型,标签,观看日期,总集数,当前集数,备注");
        for (Anime anime : animeList) {
            response.getWriter().println(String.join(",",
                    csv(anime.getTitle()),
                    csv(anime.getStatus()),
                    csv(anime.getScore() == null ? null : anime.getScore().toString()),
                    csv(anime.getType()),
                    csv(anime.getTags()),
                    csv(anime.getWatchDate() == null ? null : anime.getWatchDate().toString()),
                    csv(anime.getTotalEpisodes() == null ? null : anime.getTotalEpisodes().toString()),
                    csv(anime.getCurrentEpisode() == null ? null : anime.getCurrentEpisode().toString()),
                    csv(anime.getMemoryText())
            ));
        }
    }

    public void writeCharacterCsv(List<CharacterFavorite> characterList,
                                  List<Anime> animeList,
                                  HttpServletResponse response) throws IOException {
        Map<Long, Anime> animeById = dashboard.buildAnimeById(animeList);
        prepareCsv(response, "sekai-characters.csv");
        response.getWriter().println("character,anime,favorite_level,reason,image_url,created_at");
        for (CharacterFavorite character : characterList) {
            response.getWriter().println(String.join(",",
                    csv(character.getCharacterName()),
                    csv(dashboard.findAnimeTitle(animeById, character.getAnimeId())),
                    csv(character.getFavoriteLevel() == null ? null : character.getFavoriteLevel().toString()),
                    csv(character.getReason()),
                    csv(character.getImageUrl()),
                    csv(character.getCreateTime() == null ? null : character.getCreateTime().toString())
            ));
        }
    }

    public void writeQuoteCsv(List<Quote> quoteList,
                              List<Anime> animeList,
                              HttpServletResponse response) throws IOException {
        Map<Long, Anime> animeById = dashboard.buildAnimeById(animeList);
        prepareCsv(response, "sekai-quotes.csv");
        response.getWriter().println("quote,character,anime,tag,feeling,video_url,created_at");
        for (Quote quote : quoteList) {
            response.getWriter().println(String.join(",",
                    csv(quote.getContent()),
                    csv(quote.getCharacterName()),
                    csv(dashboard.findAnimeTitle(animeById, quote.getAnimeId())),
                    csv(quote.getTag()),
                    csv(quote.getFeeling()),
                    csv(quote.getVideoUrl()),
                    csv(quote.getCreateTime() == null ? null : quote.getCreateTime().toString())
            ));
        }
    }

    public void writeWatchCalendar(User user, List<Anime> animeList, HttpServletResponse response) throws IOException {
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType("text/calendar;charset=UTF-8");
        response.setHeader("Content-Disposition", attachmentName("sekai-watch-calendar.ics"));
        response.getWriter().write(proFeatureService.buildWatchCalendarIcs(
                user, proFeatureService.buildWatchPlan(animeList)));
    }

    private void prepareCsv(HttpServletResponse response, String fileName) throws IOException {
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType("text/csv;charset=UTF-8");
        response.setHeader("Content-Disposition", attachmentName(fileName));
        response.getWriter().write('\ufeff');
    }

    private String attachmentName(String fileName) {
        String encoded = URLEncoder.encode(fileName, StandardCharsets.UTF_8).replace("+", "%20");
        return "attachment; filename=\"" + fileName + "\"; filename*=UTF-8''" + encoded;
    }

    private String csv(String value) {
        if (value == null) {
            return "";
        }
        return "\"" + value.replace("\"", "\"\"").replace("\r", " ").replace("\n", " ") + "\"";
    }
}
