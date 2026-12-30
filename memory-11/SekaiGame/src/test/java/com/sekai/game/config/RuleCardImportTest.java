package com.sekai.game.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.sekai.game.entity.Card;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RuleCardImportTest {
    @Test
    void ruleImportsOnlyPrWithoutCharacterProperties() throws Exception {
        var mapper = new ObjectMapper();
        var initializer = mock(DataInitializer.class, CALLS_REAL_METHODS);
        var parse = DataInitializer.class.getDeclaredMethod("parseCardNode", JsonNode.class);
        parse.setAccessible(true);
        var input = mapper.readTree("""
            {"id":"rule_test","type":"rule","ruleKind":"solo","ruleCategory":"战斗秩序","rarity":"UR","attribute":"dark",
             "race":"spellcaster","level":8,"attack":3000,"defense":2500}
            """);
        var card = (Card) parse.invoke(initializer, input);
        assertEquals("PR", card.getRarity());
        assertEquals("solo", card.getRuleKind());
        assertEquals("战斗秩序", card.getRuleCategory());
        assertNull(card.getAttribute());
        assertNull(card.getRace());
        assertNull(card.getLevel());
        assertNull(card.getAttack());
        assertNull(card.getDefense());
        assertNull(card.getCost());
        var json = mapper.valueToTree(card);
        for (var key : new String[]{"attribute", "race", "level", "attack", "defense", "cost"}) {
            assertFalse(json.has(key), key);
        }
    }
}
