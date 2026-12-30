package com.sekai.dataobject.control;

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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.flash;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class DataControlTest {

    @Mock
    private SeriesService seriesService;

    @Mock
    private CharacterService characterService;

    @Mock
    private QuoteService quoteService;

    @InjectMocks
    private DataControl dataControl;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(dataControl).build();
    }

    @Test
    void invalidCoverUploadIsRejectedBeforeSaving() throws Exception {
        MockMultipartFile file = new MockMultipartFile("coverFile", "note.txt", "text/plain", "hello".getBytes());

        mockMvc.perform(multipart("/series/add").file(file).param("title", "测试番剧"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/series"))
                .andExpect(flash().attribute("error", "仅支持 jpg、jpeg、png、webp、gif 图片"));

        verify(seriesService, never()).add(any(Series.class));
    }
}
