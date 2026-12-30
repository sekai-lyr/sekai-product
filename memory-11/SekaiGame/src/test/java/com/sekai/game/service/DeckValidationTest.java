package com.sekai.game.service;

import com.sekai.game.entity.Card;
import com.sekai.game.entity.UserCard;
import com.sekai.game.repository.CardRepository;
import com.sekai.game.repository.UserCardRepository;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DeckValidationTest {
    @Test
    void mainExtraAndSideShareOwnershipAndCopyLimits() {
        var service = new DeckService();
        var cards = mock(CardRepository.class);
        var collection = mock(UserCardRepository.class);
        ReflectionTestUtils.setField(service, "cardRepository", cards);
        ReflectionTestUtils.setField(service, "userCardRepository", collection);
        List<UserCard> inventory = new ArrayList<>();
        List<String> main = new ArrayList<>();
        for (int i = 0; i < 41; i++) {
            var card = new Card();
            card.setId("unit" + i);
            card.setType(i == 40 ? "fusion" : "monster");
            card.setEnabled(true);
            when(cards.findById(card.getId())).thenReturn(Optional.of(card));
            var owned = new UserCard();
            owned.setCard(card);
            owned.setCount(2);
            inventory.add(owned);
            if (i < 40) main.add(card.getId());
        }
        when(collection.findByUserId(1L)).thenReturn(inventory);
        service.validateOwnedDeck(1L, main, List.of("unit40"), List.of("unit0"));
        assertThrows(RuntimeException.class, () -> service.validateOwnedDeck(1L, main, List.of("unit0"), List.of()));
        assertThrows(RuntimeException.class, () -> service.validateOwnedDeck(1L, main, List.of(), List.of("unit0", "unit0")));
        inventory.getFirst().getCard().setAttack(4000);
        assertThrows(RuntimeException.class, () -> service.validateOwnedDeck(1L, main, List.of(), List.of("unit0")));
        inventory.getFirst().getCard().setEnabled(false);
        assertThrows(RuntimeException.class, () -> service.validateOwnedDeck(1L, main, List.of(), List.of()));
    }
}
