package com.sekai.game.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.game.entity.Card;
import com.sekai.game.entity.User;
import com.sekai.game.repository.CardRepository;
import com.sekai.game.repository.UserCardRepository;
import com.sekai.game.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CollectionServiceTest {

    @Test
    void savingCollectionPreservesOwnedUnfinishedRulesWithoutGrantingMoreCopies() {
        User user = new User(); user.setId(1L);
        Card archived = new Card("poster_archived"); archived.setSeries("ai_poster");
        archived.setRuleDesignStatus("redesign-required"); archived.setEnabled(false);
        var owned = new com.sekai.game.entity.UserCard();
        owned.setUser(user); owned.setCard(archived); owned.setCount(2);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userCardRepository.findByUserId(1L)).thenReturn(List.of(owned));
        when(cardRepository.findById("poster_archived")).thenReturn(Optional.of(archived));
        collectionService.saveCollection(1L, Map.of("cards", Map.of("poster_archived", 3)));
        verify(userCardRepository).saveAll(org.mockito.ArgumentMatchers.argThat(items -> {
            var iterator = items.iterator();
            if (!iterator.hasNext()) return false;
            var saved = iterator.next();
            return saved.getCard().getId().equals("poster_archived") && saved.getCount() == 2 && !iterator.hasNext();
        }));
    }

    @Test
    void emptyRulePosterPoolDoesNotSpendCurrency() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(cardRepository.findAll()).thenReturn(List.of());
        Map<String, Object> result = collectionService.openPack(1L, "poster:rule", 1);
        assertEquals(false, result.get("success"));
        org.mockito.Mockito.verify(userRepository, org.mockito.Mockito.never()).spendDuelCoins(any(), any(Integer.class));
    }

    @Test
    void categorizedPosterPoolDrawsOnlyMatchingPrRules() {
        User user = new User();
        user.setId(1L);
        user.setDuelCoins(10000);
        Card rule = new Card("poster_rule");
        rule.setName("独奏时刻·卡面");
        rule.setType("rule");
        rule.setSeries("ai_poster");
        rule.setRarity("PR");
        rule.setRuleKind("solo");
        rule.setRuleCategory("战斗秩序");
        Card unrelated = new Card("poster_other");
        unrelated.setType("rule");
        unrelated.setSeries("ai_poster");
        unrelated.setRarity("PR");
        unrelated.setRuleKind("silent");
        unrelated.setRuleCategory("行动限制");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(cardRepository.findAll()).thenReturn(List.of(rule, unrelated));
        when(cardRepository.findById(rule.getId())).thenReturn(Optional.of(rule));
        when(userRepository.spendDuelCoins(1L, 300)).thenReturn(1);

        Map<String, Object> result = collectionService.openPack(1L, "poster:battle", 1);
        assertEquals(true, result.get("success"));
        var cards = (List<?>) result.get("cards");
        assertEquals(1, cards.size());
        assertEquals("poster_rule", ((Map<?, ?>) cards.get(0)).get("id"));
        verify(userRepository).spendDuelCoins(1L, 300);
    }

    @Mock
    private UserCardRepository userCardRepository;

    @Mock
    private CardRepository cardRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private CollectionService collectionService;

    @Test
    void saveCollectionPersistsCardsButIgnoresClientEconomy() throws Exception {
        User user = new User();
        user.setId(1L);
        user.setUsername("sekai");

        Card card = new Card("card-1");
        card.setEnabled(true);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(cardRepository.findById("card-1")).thenReturn(Optional.of(card));

        Map<String, Object> body = new HashMap<>();
        body.put("cards", Map.of("card-1", 1));
        body.put("duelCoins", 1234);
        body.put("packsOpened", 7);
        body.put("shards", Map.of("UR", 200));
        body.put("pityCounters", Map.of(
            "nightcord_pack_001", Map.of("packsSinceUR", 7)
        ));

        Map<String, Object> result = collectionService.saveCollection(1L, body);

        assertEquals(1, result.get("cards"));
        assertEquals(2000, user.getDuelCoins());
        assertEquals(0, user.getPacksOpened());
        assertEquals(0, new ObjectMapper().readTree(user.getShardsJson()).get("UR").asInt());
        assertEquals("{}", user.getPityCountersJson());
    }

    @Test
    void singleSummonReturnsOneCardAndCostsThreeHundredDimensionCoins() {
        User user = new User();
        user.setId(1L);
        user.setDuelCoins(2000);

        Card card = new Card("card-1");
        card.setName("测试卡");
        card.setRarity("N");
        card.setType("monster");
        card.setEnabled(true);

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(cardRepository.findAll()).thenReturn(List.of(card));
        when(cardRepository.findById("card-1")).thenReturn(Optional.of(card));
        when(userCardRepository.findByUserId(1L)).thenReturn(List.of());
        when(userCardRepository.findByUserIdAndCardId(1L, "card-1")).thenReturn(Optional.empty());
        doAnswer(invocation -> {
            user.setDuelCoins(user.getDuelCoins() - 300);
            return 1;
        }).when(userRepository).spendDuelCoins(1L, 300);

        Map<String, Object> result = collectionService.openPack(1L, "nightcord", 1);

        assertEquals(true, result.get("success"));
        assertEquals(1, ((List<?>) result.get("cards")).size());
        assertEquals(1700, result.get("duelCoins"));
        assertEquals(1, result.get("packsOpened"));
        verify(userRepository).spendDuelCoins(1L, 300);
        verify(userRepository).save(any(User.class));
    }

    @Test
    void legacyEightCardRequestIsRejected() {
        Map<String, Object> result = collectionService.openPack(1L, "nightcord", 8);

        assertEquals(false, result.get("success"));
        assertEquals("一次只能单抽或十连", result.get("reason"));
    }
}
