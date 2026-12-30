package com.sekai.game.controller;

import com.sekai.game.entity.Card;
import com.sekai.game.entity.RecruitPool;
import com.sekai.game.repository.CardRepository;
import com.sekai.game.repository.RecruitPoolRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RecruitPoolControllerTest {
    @Test
    void savesChosenCardsAndPreventsEditingAnotherOwnersPool() {
        var repository = mock(RecruitPoolRepository.class);
        var cards = mock(CardRepository.class);
        var controller = new RecruitPoolController(repository, cards);
        Card card = new Card("portrait"); card.setRarity("SSR"); card.setEnabled(true);
        when(cards.findAllById(List.of("portrait"))).thenReturn(List.of(card));
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));
        var result = controller.save(1L, new RecruitPoolController.PoolInput(null, "  测试卡池  ", List.of("portrait", "portrait")));
        var saved = (RecruitPool) result.get("pool");
        assertEquals(1L, saved.userId); assertEquals("测试卡池", saved.name); assertEquals(List.of("portrait"), saved.cardIds);
        saved.userId = 2L; when(repository.findById(saved.id)).thenReturn(Optional.of(saved));
        assertThrows(ResponseStatusException.class, () -> controller.save(1L, new RecruitPoolController.PoolInput(saved.id, "非法编辑", List.of("portrait"))));
        verify(repository, times(1)).save(any());
    }
    @Test
    void rejectsEmptyUnknownAndLowRarityOnlyPools() {
        var repository = mock(RecruitPoolRepository.class); var cards = mock(CardRepository.class);
        var controller = new RecruitPoolController(repository, cards);
        assertThrows(ResponseStatusException.class, () -> controller.save(1L, new RecruitPoolController.PoolInput(null, "", List.of())));
        assertThrows(ResponseStatusException.class, () -> controller.save(1L, new RecruitPoolController.PoolInput(null, "卡池", List.of("missing"))));
        Card low = new Card("r"); low.setRarity("R"); low.setEnabled(true);
        when(cards.findAllById(List.of("r"))).thenReturn(List.of(low));
        assertThrows(ResponseStatusException.class, () -> controller.save(1L, new RecruitPoolController.PoolInput(null, "卡池", List.of("r"))));
        verify(repository, never()).save(any());
    }
}
