package com.sekai.dataobject.service.impl;

import com.sekai.dataobject.mapper.SekaiDataObjectCharacterMapper;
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
class CharacterServiceImplTest {

    @Mock
    private SekaiDataObjectCharacterMapper characterMapper;

    @Mock
    private QuoteService quoteService;

    @InjectMocks
    private CharacterServiceImpl characterService;

    @Test
    void deleteClearsQuoteCharacterReference() {
        when(characterMapper.deleteByPrimaryKey(9L)).thenReturn(1);

        assertThat(characterService.delete(9L)).isTrue();

        verify(quoteService).clearCharacterId(9L);
        verify(characterMapper).deleteByPrimaryKey(9L);
    }
}
