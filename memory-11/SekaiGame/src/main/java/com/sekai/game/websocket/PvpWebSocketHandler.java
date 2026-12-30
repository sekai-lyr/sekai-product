package com.sekai.game.websocket;

import com.sekai.game.service.DeckService;
import com.sekai.game.service.DuelRecordService;
import com.sekai.game.service.RuleResolutionService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class PvpWebSocketHandler extends TextWebSocketHandler {

    private final DeckService decks;
    private final RuleResolutionService rules;
    private final DuelRecordService records;

    public PvpWebSocketHandler(DeckService decks, RuleResolutionService rules, DuelRecordService records) {
        this.decks = decks;
        this.rules = rules;
        this.records = records;
    }

    private static final Logger logger = LoggerFactory.getLogger(PvpWebSocketHandler.class);
    // 保留旧客户端发送完整战局时所需的消息容量，结算只读取动作字段。
    private static final int MAX_MESSAGE_LENGTH = 512 * 1024;
    private static final int MIN_DECK_SIZE = 40;
    private static final int MAX_DECK_SIZE = 60;
    private static final int MAX_NAME_LENGTH = 40;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final SecureRandom secureRandom = new SecureRandom();

    // Room management
    private final Map<String, PvpRoom> rooms = new ConcurrentHashMap<>();

    // Session to room mapping
    private final Map<String, PvpPlayer> sessionPlayers = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        String sessionId = session.getId();
        logger.info("PvP connection established: {}", sessionId);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        String sessionId = session.getId();
        PvpPlayer player = sessionPlayers.remove(sessionId);
        if (player != null && player.roomId != null) {
            PvpRoom room = rooms.get(player.roomId);
            if (room != null) {
                // Notify opponent
                WebSocketSession opponent = room.getOpponent(session);
                if (!room.finished && opponent != null && opponent.isOpen()) {
                    sendJson(opponent, Map.of("type", "opponent_disconnected"));
                }
                // 房间销毁时必须同时清掉双方会话记录：只清关闭方会让对手的连接
                // 永远停留在"你已经在房间中"，必须刷新页面才能再次建房/加入。
                if (opponent != null) sessionPlayers.remove(opponent.getId());
                rooms.remove(player.roomId);
                logger.info("Room {} closed", player.roomId);
            }
        }
        logger.info("PvP connection closed: {}", sessionId);
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        try {
            if (message.getPayloadLength() > MAX_MESSAGE_LENGTH) {
                sendJson(session, Map.of("type", "error", "reason", "消息过大"));
                session.close(new CloseStatus(1009, "Message too big"));
                return;
            }
            JsonNode msg = objectMapper.readTree(message.getPayload());
            String type = msg.has("type") ? msg.get("type").asText() : "";

            switch (type) {
                case "create_room" -> handleCreateRoom(session, msg);
                case "join_room" -> handleJoinRoom(session, msg);
                case "set_deck" -> handleSetDeck(session, msg);
                case "game_action" -> play(session, msg, false);
                case "end_turn" -> play(session, msg, true);
                case "game_over" -> sendJson(session, Map.of("type", "error", "reason", "胜负由服务器裁定"));
                case "chat" -> handleChat(session, msg);
                case "ping" -> sendJson(session, Map.of("type", "pong", "at", msg.path("at").asLong(0)));
                default -> logger.warn("Unknown message type: {}", type);
            }
        } catch (Exception e) {
            logger.error("Error handling message", e);
        }
    }

    private void handleCreateRoom(WebSocketSession session, JsonNode msg) throws IOException {
        if (sessionPlayers.containsKey(session.getId())) {
            sendJson(session, Map.of("type", "error", "reason", "你已经在房间中"));
            return;
        }
        String roomId;
        do {
            roomId = String.valueOf(100000 + secureRandom.nextInt(900000));
        } while (rooms.containsKey(roomId));
        String playerName = normalizeName(msg.path("name").asText(null), "Player 1");

        PvpRoom room = new PvpRoom();
        room.host = session;
        room.hostName = playerName;
        room.seed = generateSeed();
        rooms.put(roomId, room);

        PvpPlayer player = new PvpPlayer();
        player.session = session;
        player.roomId = roomId;
        player.playerIndex = 0;
        player.playerName = playerName;
        sessionPlayers.put(session.getId(), player);

        sendJson(session, Map.of("type", "room_created", "roomId", roomId));
        logger.info("Room {} created by {}", roomId, playerName);
    }

    private void handleJoinRoom(WebSocketSession session, JsonNode msg) throws IOException {
        String roomId = msg.has("roomId") ? msg.get("roomId").asText() : "";
        if (sessionPlayers.containsKey(session.getId()) || !roomId.matches("\\d{6}")) {
            sendJson(session, Map.of("type", "error", "reason", "房间号无效"));
            return;
        }
        PvpRoom room = rooms.get(roomId);

        if (room == null) {
            sendJson(session, Map.of("type", "error", "reason", "房间不存在"));
            return;
        }
        synchronized (room) {
            if (room.guest != null) {
                sendJson(session, Map.of("type", "error", "reason", "房间已满"));
                return;
            }

            String playerName = normalizeName(msg.path("name").asText(null), "Player 2");
            room.guest = session;
            room.guestName = playerName;

            PvpPlayer player = new PvpPlayer();
            player.session = session;
            player.roomId = roomId;
            player.playerIndex = 1;
            player.playerName = playerName;
            sessionPlayers.put(session.getId(), player);

            // Notify host
            sendJson(room.host, Map.of("type", "opponent_joined", "name", playerName));
            // Notify guest
            sendJson(session, Map.of("type", "room_joined", "roomId", roomId, "opponent", room.hostName));

            logger.info("{} joined room {}", playerName, roomId);
        }
    }

    private void handleSetDeck(WebSocketSession session, JsonNode msg) throws IOException {
        PvpPlayer player = sessionPlayers.get(session.getId());
        if (player == null) return;

        PvpRoom room = rooms.get(player.roomId);
        if (room == null) return;

        JsonNode deck = msg.has("deck") ? msg.get("deck") : objectMapper.createArrayNode();
        if (room.gameStarted || !isValidDeck(deck)) {
            sendJson(session, Map.of("type", "error", "reason", "卡组必须为40至60张，且同名卡不超过3张"));
            return;
        }
        if (session.getPrincipal() == null) {
            sendJson(session, Map.of("type", "error", "reason", "请登录后再联机"));
            return;
        }
        Long userId = Long.valueOf(session.getPrincipal().getName());
        List<String> ids = new ArrayList<>();
        deck.forEach(card -> ids.add(card.asText()));
        try {
            decks.validateOwnedDeck(userId, ids, List.of(), List.of());
        } catch (RuntimeException invalid) {
            sendJson(session, Map.of("type", "error", "reason", "卡组校验失败，请检查持卡数量及可用状态"));
            return;
        }
        synchronized (room) {
            if (room.gameStarted) return;
            if (userId.equals(room.users[1 - player.playerIndex])) {
                sendJson(session, Map.of("type", "error", "reason", "双方须使用不同账号"));
                return;
            }
            room.users[player.playerIndex] = userId;
            if (player.playerIndex == 0) room.hostDeck = deck;
            else room.guestDeck = deck;
            room.ready.add(player.playerIndex);
            if (room.ready.size() < 2 || room.hostDeck == null || room.guestDeck == null) return;

            room.hostDeck = shuffleDeck(room.hostDeck);
            room.guestDeck = shuffleDeck(room.guestDeck);
            room.gameStarted = true;
            int firstPlayer = secureRandom.nextInt(2);
            room.turn = firstPlayer;

            // Send game_start to both players
            ObjectNode hostMsg = objectMapper.createObjectNode();
            hostMsg.put("type", "game_start");
            hostMsg.put("yourIndex", 0);
            hostMsg.put("firstPlayer", firstPlayer);
            hostMsg.put("seed", room.seed);
            hostMsg.set("deck", room.hostDeck);
            hostMsg.put("opponentName", room.guestName);
            hostMsg.set("opponentDeck", room.guestDeck);
            sendJson(room.host, hostMsg);

            ObjectNode guestMsg = objectMapper.createObjectNode();
            guestMsg.put("type", "game_start");
            guestMsg.put("yourIndex", 1);
            guestMsg.put("firstPlayer", firstPlayer);
            guestMsg.put("seed", room.seed);
            guestMsg.set("deck", room.guestDeck);
            guestMsg.put("opponentName", room.hostName);
            guestMsg.set("opponentDeck", room.hostDeck);
            sendJson(room.guest, guestMsg);

            logger.info("Room {}: game started, first={}, seed={}", player.roomId, firstPlayer, room.seed.substring(0, 8));
        }
    }

    private void play(WebSocketSession session, JsonNode msg, boolean ending) throws IOException {
        PvpPlayer player = sessionPlayers.get(session.getId());
        if (player == null) return;
        PvpRoom room = rooms.get(player.roomId);
        if (room == null) return;
        synchronized (room) {
            if (!room.gameStarted || room.finished) return;
            int seat = player.playerIndex;
            String requestId = msg.path("requestId").asText("");
            JsonNode source = ending ? msg.path("state") : msg.path("action");
            int turn = source.path(ending ? "turn" : "turnNumber").asInt(-1);
            if (room.turn != seat || turn != room.number) {
                if (ending && room.turn != seat) sendJson(session, Map.of("type", "turn_changed", "turn", room.turn, "requestId", requestId));
                return;
            }
            ObjectNode action = objectMapper.createObjectNode();
            if (ending) {
                if (requestId.isBlank() || requestId.length() > 128 || requestId.equals(room.lastEnd[seat])) return;
                action.put("type", "endTurn");
            } else {
                if (!source.isObject() || source.path("type").asText().equals("endTurn")) return;
                action.setAll((ObjectNode) source);
                action.remove("state");
            }
            Map<String, Object> input = new HashMap<>();
            input.put("turn", room.number);
            input.put("seat", seat);
            input.put("action", action);
            input.put("state", room.state);
            input.put("names", seat == 0 ? List.of(room.hostName, room.guestName) : List.of(room.guestName, room.hostName));
            if (room.state == null) input.put("decks", seat == 0 ? List.of(room.hostDeck, room.guestDeck) : List.of(room.guestDeck, room.hostDeck));
            var response = rules.playPvp(input);
            if (!Boolean.TRUE.equals(response.get("success"))) {
                ObjectNode error = objectMapper.createObjectNode();
                error.put("type", "action_rejected");
                error.put("reason", String.valueOf(response.get("error")));
                if (room.state != null) error.set("state", room.state);
                error.put("remote", room.lastSeat != seat);
                sendJson(session, error);
                return;
            }
            JsonNode next = objectMapper.valueToTree(response.get("state"));
            boolean finished = next.path("gameOver").asBoolean();
            int winner = next.path("isDraw").asBoolean() ? -1 : seat ^ next.path("winner").asInt();
            if (finished) {
                records.settleRoom(room.users[0], room.users[1], room.hostName, room.guestName, winner, room.number,
                    next.path("players").path(seat).path("lp").asInt(), next.path("players").path(1-seat).path("lp").asInt());
                room.finished = true;
            }
            room.state = next;
            room.lastSeat = seat;
            if (ending) action.put("type", "syncState");
            action.set("state", next);
            if (ending && !finished) {
                room.lastEnd[seat] = requestId;
                room.number++;
                room.turn = 1 - seat;
            }
            sendJson(room.getOpponent(session), Map.of("type", "game_action", "action", action, "playerIndex", seat));
            sendJson(session, Map.of("type", "action_confirmed", "state", next));
            if (finished) {
                ObjectNode result = objectMapper.createObjectNode().put("type", "game_over");
                if (winner < 0) result.putNull("winner");
                else result.put("winner", winner);
                result.set("reason", next.path("winReason"));
                sendJson(room.host, result);
                sendJson(room.guest, result);
            } else if (ending) {
                var changed = Map.of("type", "turn_changed", "turn", room.turn, "requestId", requestId);
                sendJson(room.host, changed);
                sendJson(room.guest, changed);
            }
        }
    }

    private void handleChat(WebSocketSession session, JsonNode msg) throws IOException {
        PvpPlayer player = sessionPlayers.get(session.getId());
        if (player == null) return;

        PvpRoom room = rooms.get(player.roomId);
        if (room == null) return;

        WebSocketSession opponent = room.getOpponent(session);
        if (opponent != null && opponent.isOpen()) {
            String message = normalizeMessage(msg.path("message").asText(null));
            if (message.isBlank()) return;
            ObjectNode chatMsg = objectMapper.createObjectNode();
            chatMsg.put("type", "chat");
            chatMsg.put("name", player.playerName);
            chatMsg.put("message", message);
            sendJson(opponent, chatMsg);
        }
    }

    private boolean isValidDeck(JsonNode deck) {
        if (deck == null || !deck.isArray() || deck.size() < MIN_DECK_SIZE || deck.size() > MAX_DECK_SIZE) {
            return false;
        }
        Map<String, Integer> counts = new HashMap<>();
        for (JsonNode card : deck) {
            if (!card.isTextual() || card.asText().isBlank() || card.asText().length() > 50) return false;
            String cardId = card.asText();
            int count = counts.merge(cardId, 1, Integer::sum);
            if (count > 3) return false;
        }
        return true;
    }

    private String normalizeName(String value, String fallback) {
        if (value == null) return fallback;
        String normalized = value.trim();
        return normalized.isBlank() ? fallback : normalized.substring(0, Math.min(MAX_NAME_LENGTH, normalized.length()));
    }

    private String normalizeMessage(String value) {
        if (value == null) return "";
        String normalized = value.trim();
        return normalized.substring(0, Math.min(500, normalized.length()));
    }

    private void sendJson(WebSocketSession session, Object data) {
        if (session == null || !session.isOpen()) return;
        try {
            String json = objectMapper.writeValueAsString(data);
            synchronized (session) {
                if (session.isOpen()) session.sendMessage(new TextMessage(json));
            }
        } catch (Exception e) {
            logger.error("Error sending message", e);
        }
    }

    private String generateSeed() {
        byte[] bytes = new byte[16];
        secureRandom.nextBytes(bytes);
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private ArrayNode shuffleDeck(JsonNode deck) {
        List<JsonNode> cards = new ArrayList<>();
        deck.forEach(cards::add);
        Collections.shuffle(cards, secureRandom);
        ArrayNode shuffled = objectMapper.createArrayNode();
        shuffled.addAll(cards);
        return shuffled;
    }

    // Inner classes
    static class PvpRoom {
        WebSocketSession host;
        WebSocketSession guest;
        String hostName;
        String guestName;
        JsonNode hostDeck;
        JsonNode guestDeck;
        String seed;
        int turn;
        boolean gameStarted;
        int number = 1;
        int lastSeat = -1;
        volatile boolean finished;
        JsonNode state;
        final Long[] users = new Long[2];
        final String[] lastEnd = new String[2];
        Set<Integer> ready = new HashSet<>();

        WebSocketSession getOpponent(WebSocketSession session) {
            if (session == host) return guest;
            if (session == guest) return host;
            return null;
        }
    }

    static class PvpPlayer {
        WebSocketSession session;
        String roomId;
        int playerIndex;
        String playerName;
    }
}
