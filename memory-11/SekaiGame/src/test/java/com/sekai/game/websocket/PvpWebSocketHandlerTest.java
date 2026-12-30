package com.sekai.game.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.game.service.DeckService;
import com.sekai.game.service.DuelRecordService;
import com.sekai.game.service.RuleResolutionService;
import org.junit.jupiter.api.Test;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PvpWebSocketHandlerTest {
    final ObjectMapper json = new ObjectMapper();
    final DeckService decks = mock(DeckService.class);
    final DuelRecordService records = mock(DuelRecordService.class);
    final RuleResolutionService rules = mock(RuleResolutionService.class);
    final PvpWebSocketHandler handler = new PvpWebSocketHandler(decks, rules, records);
    final Map<String, JsonNode> last = new HashMap<>();

    WebSocketSession session(String id) throws Exception {
        var ws = mock(WebSocketSession.class);
        when(ws.getId()).thenReturn(id);
        when(ws.getPrincipal()).thenReturn(() -> id);
        when(ws.isOpen()).thenReturn(true);
        doAnswer(call -> {
            TextMessage message = call.getArgument(0);
            last.put(id, json.readTree(message.getPayload()));
            return null;
        }).when(ws).sendMessage(any(TextMessage.class));
        return ws;
    }

    JsonNode send(WebSocketSession ws, Object body) throws Exception {
        last.remove(ws.getId());
        handler.handleTextMessage(ws, new TextMessage(json.writeValueAsString(body)));
        return last.get(ws.getId());
    }

    @Test
    void roomControlsTurnAndSettlesOnlyOnce() throws Exception {
        var host = session("1");
        var guest = session("2");
        var room = send(host, Map.of("type", "create_room", "name", "A")).get("roomId");
        send(guest, Map.of("type", "join_room", "roomId", room, "name", "B"));
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < 40; i++) ids.add("card" + i);
        var deck = Map.of("type", "set_deck", "deck", ids);
        doThrow(new IllegalArgumentException()).doNothing().when(decks).validateOwnedDeck(1L, ids, List.of(), List.of());
        assertEquals("error", send(host, deck).path("type").asText());
        send(host, deck);
        int first = send(guest, deck).get("firstPlayer").asInt();
        var a = first == 0 ? host : guest;
        var b = first == 0 ? guest : host;
        assertEquals("error", send(a, Map.of("type", "game_over", "winner", 0)).get("type").asText());
        verifyNoInteractions(records);
        when(rules.playPvp(anyMap())).thenReturn(Map.of("success", true, "state", Map.of("gameOver", false)));
        var end = Map.of("type", "end_turn", "requestId", "a", "state", Map.of("turn", 1));
        assertEquals(1-first, send(a, end).get("turn").asInt());
        assertEquals(first, send(b, Map.of("type", "end_turn", "requestId", "b", "state", Map.of("turn", 2))).get("turn").asInt());
        assertNull(send(a, end));
        verify(rules, times(2)).playPvp(anyMap());
        when(rules.playPvp(anyMap())).thenReturn(Map.of("success", true, "state",
            Map.of("gameOver", true, "isDraw", true, "players", List.of(Map.of("lp", 0), Map.of("lp", 0)))));
        var action = Map.of("type", "game_action", "action", Map.of("type", "attack", "turnNumber", 3));
        assertTrue(send(a, action).get("winner").isNull());
        assertNull(send(a, action));
        verify(records).settleRoom(1L, 2L, "A", "B", -1, 3, 0, 0);
    }
}
