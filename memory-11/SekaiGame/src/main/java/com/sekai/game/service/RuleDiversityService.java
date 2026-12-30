package com.sekai.game.service;

import com.sekai.game.entity.Card;
import com.sekai.game.repository.CardRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RuleDiversityService {
    private final CardRepository cards;
    public RuleDiversityService(CardRepository cards) { this.cards = cards; }

    public Map<String, Object> audit() {
        List<Card> rules = cards.findByType("rule").stream().filter(c -> "ai_poster".equals(c.getSeries())).toList();
        List<Card> ready = rules.stream().filter(c -> Boolean.TRUE.equals(c.getEnabled())
            && "verified-independent".equals(c.getRuleDesignStatus()) && c.getRuleCore() != null).toList();
        var grouped = ready.stream().collect(Collectors.groupingBy(Card::getRuleCore));
        var collisions = grouped.entrySet().stream().filter(e -> e.getValue().size() > 1)
            .map(e -> Map.of("coreMechanic", e.getKey(), "cardIds", e.getValue().stream().map(Card::getId).toList())).toList();
        return Map.of("totalIds", rules.size(), "independentImplemented", ready.size(),
            "uniqueCoreMechanics", grouped.size(), "remaining", rules.size() - ready.size(),
            "duplicateImplementedGroups", collisions, "complete", rules.size() == 885 && ready.size() == rules.size() && collisions.isEmpty());
    }
}
