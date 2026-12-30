package com.sekai.dataobject.service.impl;

import com.sekai.dataobject.mapper.SekaiDataObjectSeriesMapper;
import com.sekai.dataobject.service.CharacterService;
import com.sekai.dataobject.service.QuoteService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SeriesServiceImplTest {

    @Mock
    private SekaiDataObjectSeriesMapper seriesMapper;

    @Mock
    private CharacterService characterService;

    @Mock
    private QuoteService quoteService;

    @InjectMocks
    private SeriesServiceImpl seriesService;

    @Test
    void deleteCascadesCharactersAndQuotes() {
        when(seriesMapper.deleteByPrimaryKey(5L)).thenReturn(1);

        assertThat(seriesService.delete(5L)).isTrue();

        verify(quoteService).deleteBySeriesId(5L);
        verify(characterService).deleteBySeriesId(5L);
        verify(seriesMapper).deleteByPrimaryKey(5L);
    }
}
