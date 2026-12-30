package com.sekai.game.service;

import com.sekai.game.entity.Card;
import com.sekai.game.entity.Deck;
import com.sekai.game.entity.DeckCard;
import com.sekai.game.entity.User;
import com.sekai.game.entity.UserCard;
import com.sekai.game.repository.DeckCardRepository;
import com.sekai.game.repository.DeckRepository;
import com.sekai.game.repository.UserCardRepository;
import com.sekai.game.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class StarterDeckService {

    public static final int COLLECTION_VERSION = 8;
    public static final String STARTER_SERIES = "starter_ygo";

    private final UserCardRepository userCardRepository;
    private final DeckRepository deckRepository;
    private final DeckCardRepository deckCardRepository;
    private final UserRepository userRepository;

    public StarterDeckService(
        UserCardRepository userCardRepository,
        DeckRepository deckRepository,
        DeckCardRepository deckCardRepository,
        UserRepository userRepository
    ) {
        this.userCardRepository = userCardRepository;
        this.deckRepository = deckRepository;
        this.deckCardRepository = deckCardRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void resetToStarterCollection(User user, List<Card> starterCards) {
        List<UserCard> preserved = userCardRepository.findByUserId(user.getId()).stream()
            .filter(owned -> starterCards.stream().noneMatch(card -> card.getId().equals(owned.getCard().getId())))
            .filter(owned -> !owned.getCard().getId().startsWith("starter_n_"))
            .filter(owned -> !owned.getCard().getId().startsWith("ygo_n_"))
            .toList();
        userCardRepository.deleteByUserId(user.getId());
        userCardRepository.flush();

        List<UserCard> inventory = new ArrayList<>(preserved.stream().map(previous -> {
            UserCard owned = new UserCard();
            owned.setUser(user);
            owned.setCard(previous.getCard());
            owned.setCount(previous.getCount());
            return owned;
        }).toList());
        inventory.addAll(starterCards.stream().map(card -> {
            UserCard owned = new UserCard();
            owned.setUser(user);
            owned.setCard(card);
            owned.setCount(3);
            return owned;
        }).toList());
        userCardRepository.saveAll(inventory);

        for (Deck deck : deckRepository.findByUserIdAndIsPreset(user.getId(), true)) {
            deckCardRepository.deleteByDeckId(deck.getId());
            deckRepository.delete(deck);
        }

        Deck deck = new Deck();
        deck.setId("starter_" + user.getId());
        deck.setUser(user);
        deck.setName("竖版入门卡组");
        deck.setCoverCardId(starterCards.getFirst().getId());
        deck.setDescription("系统赠送的40张竖版入门卡组");
        deck.setDifficulty("beginner");
        deck.setStrategy("balanced");
        deck.setIsPreset(true);
        deckRepository.save(deck);

        List<Card> selectedCards = selectMainDeck(starterCards);
        List<DeckCard> deckCards = new ArrayList<>();
        for (int index = 0; index < selectedCards.size(); index++) {
            DeckCard deckCard = new DeckCard();
            deckCard.setDeck(deck);
            deckCard.setCardId(selectedCards.get(index).getId());
            deckCard.setSlotType("main");
            deckCard.setPosition(index);
            deckCards.add(deckCard);
        }
        deckCardRepository.saveAll(deckCards);

        user.setSelectedDeckId(deck.getId());
        user.setCollectionVersion(COLLECTION_VERSION);
        userRepository.save(user);
    }

    private List<Card> selectMainDeck(List<Card> starterCards) {
        List<Card> mainDeck = new ArrayList<>();
        List<Card> ordered = starterCards.stream().sorted(java.util.Comparator
            .comparingInt((Card card) -> "monster".equals(card.getType()) ? (card.getLevel() == null ? 0 : card.getLevel()) : ("trap".equals(card.getType()) ? 19 : 20))
            .thenComparing(Card::getId)).toList();
        for (Card card : ordered) {
            int limit = Math.max(card.getAttack() == null ? 0 : card.getAttack(), card.getDefense() == null ? 0 : card.getDefense()) >= 4000 ? 1 : 3;
            for (int copy = 0; copy < limit && mainDeck.size() < 24 && "monster".equals(card.getType()); copy++) mainDeck.add(card);
        }
        for (Card card : ordered) {
            if ("monster".equals(card.getType())) continue;
            for (int copy = 0; copy < 3 && mainDeck.size() < 40; copy++) mainDeck.add(card);
        }
        for (Card card : ordered) {
            int limit = Math.max(card.getAttack() == null ? 0 : card.getAttack(), card.getDefense() == null ? 0 : card.getDefense()) >= 4000 ? 1 : 3;
            while (mainDeck.size() < 40 && mainDeck.stream().filter(value -> value.getId().equals(card.getId())).count() < limit) mainDeck.add(card);
        }
        if (mainDeck.size() != 40) throw new IllegalStateException("当前卡池不足以构建40张入门卡组");
        return mainDeck;
    }

}
