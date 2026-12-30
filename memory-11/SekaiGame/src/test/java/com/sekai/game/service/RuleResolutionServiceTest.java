package com.sekai.game.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.game.entity.Card;
import com.sekai.game.repository.CardRepository;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RuleResolutionServiceTest {
    private final ObjectMapper mapper = new ObjectMapper();

    private Card rule(String kind) throws Exception {
        for (JsonNode row : mapper.readTree(Files.readString(Path.of("src/main/resources/full-card-pool.json")))) {
            if (kind.equals(row.path("ruleKind").asText()) && row.path("enabled").asBoolean()) {
                var card = new Card(row.path("id").asText());
                card.setType("rule"); card.setEnabled(true); card.setRuleKind(kind);
                return card;
            }
        }
        throw new AssertionError("No implemented rule " + kind);
    }

    private Map<String, Object> run(String kind, String action, int lpA, int lpB) throws Exception {
        Card card = rule(kind);
        var repository = mock(CardRepository.class);
        when(repository.findById(card.getId())).thenReturn(Optional.of(card));
        var first = new HashMap<String, Object>();
        first.put("lp", lpA);
        first.put("ruleZone", Map.of("card", Map.of("id", card.getId(), "ruleKind", "forged-kind")));
        first.put("monsterZone", List.of(Map.of("id", "water_007", "instanceId", "role-a")));
        var second = Map.of("lp", lpB, "monsterZone", List.of());
        var state = Map.of("players", List.of(first, second), "currentPlayerIndex", 0, "turn", 2, "phase", "main_1");
        return new RuleResolutionService(repository).resolve(Map.of("ruleId", card.getId(), "state", state, "action", Map.of("type", action)));
    }

    @Test
    void serverExecutesDifferentLifeAndControlRulesOnTheSameBoard() throws Exception {
        var balance = run("shared_vitality", "endTurn", 1001, 2000);
        var exchange = run("field_exchange", "endTurn", 1001, 2000);
        assertEquals(true, balance.get("success"), balance.toString());
        assertEquals(true, exchange.get("success"), exchange.toString());
        var balanced = mapper.valueToTree(balance).path("state").path("players");
        var swapped = mapper.valueToTree(exchange).path("state").path("players");
        assertEquals(1501, balanced.get(0).path("lp").asInt());
        assertEquals(1500, balanced.get(1).path("lp").asInt());
        assertEquals(1001, swapped.get(0).path("lp").asInt());
        assertEquals(2000, swapped.get(1).path("lp").asInt());
        assertEquals(0, swapped.get(0).path("monsterZone").size());
        assertEquals("role-a", swapped.get(1).path("monsterZone").get(0).path("instanceId").asText());
        assertEquals("server-shared-engine", balance.get("execution"));
        assertEquals(false, balance.get("authoritativeSession"));
    }

    @Test
    void serverExecutesDistinctDeckOrderingOperations() throws Exception {
        for (String kind : List.of("deck_inversion", "grave_weave")) {
            Card card = rule(kind);
            var repository = mock(CardRepository.class);
            when(repository.findById(card.getId())).thenReturn(Optional.of(card));
            var player = Map.of("ruleZone", Map.of("card", Map.of("id", card.getId())),
                    "deck", List.of("water_007", "water_007"),
                    "graveyard", List.of("water_007"));
            var result = new RuleResolutionService(repository).resolve(Map.of(
                    "ruleId", card.getId(), "state", Map.of("players", List.of(player, Map.of())),
                    "action", Map.of("type", "endTurn")));
            assertEquals(true, result.get("success"), result.toString());
            var settled = mapper.valueToTree(result).path("state").path("players").get(0);
            var deck = settled.path("deck");
            if (kind.equals("deck_inversion")) {
                assertEquals(2, deck.size());
                assertEquals("water_007:server:1", deck.get(0).path("instanceId").asText());
                assertEquals(1, settled.path("graveyard").size());
            } else {
                assertEquals(3, deck.size());
                assertEquals("water_007:server:2", deck.get(1).path("instanceId").asText());
                assertEquals(0, settled.path("graveyard").size());
            }
            assertEquals(0, settled.path("hand").size());
        }
    }

    @Test
    void serverIgnoresClientSuppliedRuleKindAndRejectsCodeExecutionRequests() throws Exception {
        var result = run("shared_vitality", "eval", 1001, 2000);
        assertEquals(false, result.get("success"));
        assertEquals("不支持的结算动作", result.get("error"));
    }

    @Test
    void unfinishedRuleCannotBeExecuted() {
        var repository = mock(CardRepository.class);
        var card = new Card("unfinished"); card.setType("rule"); card.setEnabled(false);
        when(repository.findById("unfinished")).thenReturn(Optional.of(card));
        assertEquals(false, new RuleResolutionService(repository).resolve(Map.of("ruleId", "unfinished")).get("success"));
    }

    @Test
    void diversityAuditDoesNotCountNamesOrIdsAsDifferentGameplay() {
        var first = new Card("a"); first.setType("rule"); first.setSeries("ai_poster"); first.setEnabled(true);
        first.setRuleCore("same-operation"); first.setRuleDesignStatus("verified-independent");
        var second = new Card("b"); second.setType("rule"); second.setSeries("ai_poster"); second.setEnabled(true);
        second.setRuleCore("same-operation"); second.setRuleDesignStatus("verified-independent");
        var repository = mock(CardRepository.class);
        when(repository.findByType("rule")).thenReturn(List.of(first, second));
        var audit = new RuleDiversityService(repository).audit();
        assertEquals(1, audit.get("uniqueCoreMechanics"));
        assertEquals(1, ((List<?>) audit.get("duplicateImplementedGroups")).size());
        assertEquals(false, audit.get("complete"));
    }
}
