package com.sekai.dataobject.control;

import com.sekai.dataobject.model.CharacterInfo;
import com.sekai.dataobject.model.DashboardStats;
import com.sekai.dataobject.model.Quote;
import com.sekai.dataobject.model.Series;
import com.sekai.dataobject.service.CharacterService;
import com.sekai.dataobject.service.QuoteService;
import com.sekai.dataobject.service.SeriesService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.servlet.View;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.model;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;

@ExtendWith(MockitoExtension.class)
class PageControlTest {

    @Mock
    private SeriesService seriesService;

    @Mock
    private CharacterService characterService;

    @Mock
    private QuoteService quoteService;

    @InjectMocks
    private PageControl pageControl;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(pageControl)
                .setViewResolvers((viewName, locale) -> new View() {
                    @Override
                    public String getContentType() {
                        return "text/html";
                    }

                    @Override
                    public void render(Map<String, ?> model, HttpServletRequest request, HttpServletResponse response) {
                        // view name assertions are enough for these tests
                    }
                })
                .build();
    }

    @Test
    void homeUsesAggregateCountsAndLimitedQueries() throws Exception {
        Series series = series(1L, "星际牛仔");
        CharacterInfo character = character(10L, 1L, "Spike");
        Quote quote = quote(20L, 1L, "Bang.");

        when(seriesService.count(null)).thenReturn(200);
        when(characterService.count(null, null)).thenReturn(11278);
        when(quoteService.count(null, null, null)).thenReturn(7920);
        when(quoteService.countWithAudio()).thenReturn(0);
        when(seriesService.listPage(null, 1, 6)).thenReturn(List.of(series));
        when(characterService.listPage(null, null, 1, 8)).thenReturn(List.of(character));
        when(quoteService.listPage(null, null, null, 1, 6)).thenReturn(List.of(quote));
        when(seriesService.listByIds(anyCollection())).thenReturn(List.of(series));

        mockMvc.perform(get("/home"))
                .andExpect(status().isOk())
                .andExpect(view().name("home"))
                .andExpect(model().attributeExists("stats", "recentSeriesList", "topCharacterList", "recentQuoteList"))
                .andExpect(model().attribute("stats", org.hamcrest.Matchers.hasProperty("seriesCount")))
                .andExpect(model().attribute("seriesById", org.hamcrest.Matchers.hasKey(1L)));
    }

    @Test
    void seriesListUsesServerSidePagination() throws Exception {
        when(seriesService.count("cowboy")).thenReturn(1);
        when(seriesService.listPage("cowboy", 1, 8)).thenReturn(List.of(series(1L, "星际牛仔")));

        mockMvc.perform(get("/series").param("keyword", "cowboy"))
                .andExpect(status().isOk())
                .andExpect(view().name("series"))
                .andExpect(model().attribute("totalCount", 1))
                .andExpect(model().attribute("currentPage", 1));
    }

    @Test
    void characterOptionsReturnsJsonForSelectedSeries() throws Exception {
        when(characterService.listBySeriesId(1L))
                .thenReturn(List.of(character(10L, 1L, "Spike"), character(11L, 1L, "Jet")));

        mockMvc.perform(get("/characters/options").param("seriesId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(10))
                .andExpect(jsonPath("$[0].name").value("Spike"));
    }

    private Series series(Long id, String title) {
        Series series = new Series();
        series.setId(id);
        series.setTitle(title);
        return series;
    }

    private CharacterInfo character(Long id, Long seriesId, String name) {
        CharacterInfo character = new CharacterInfo();
        character.setId(id);
        character.setSeriesId(seriesId);
        character.setName(name);
        return character;
    }

    private Quote quote(Long id, Long seriesId, String content) {
        Quote quote = new Quote();
        quote.setId(id);
        quote.setSeriesId(seriesId);
        quote.setContent(content);
        return quote;
    }
}
