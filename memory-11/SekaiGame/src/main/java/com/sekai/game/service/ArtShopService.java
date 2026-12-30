package com.sekai.game.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.game.entity.User;
import com.sekai.game.repository.UserRepository;
import com.sekai.game.repository.UserCardRepository;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.io.IOException;
import java.util.*;

@Service
public class ArtShopService {
    public record Art(String artId, String cardId, String name, int price, String image) {}
    private final UserRepository users;
    private final UserCardRepository cards;
    private final ObjectMapper json = new ObjectMapper();
    private final List<Art> catalog;

    public ArtShopService(UserRepository users, UserCardRepository cards) throws IOException {
        this.users = users;
        this.cards = cards;
        try (var stream = new ClassPathResource("art-shop.json").getInputStream()) {
            catalog = json.readValue(stream, new TypeReference<List<Art>>() {});
        }
    }

    public Map<String, Object> state(Long userId) {
        return state(users.findById(userId).orElseThrow(() -> new IllegalArgumentException("用户不存在")));
    }

    private Map<String, Object> state(User user) {
        return Map.of("success", true, "items", catalog, "artCollection", read(user.getPurchasedArtsJson()),
            "selectedArtByCard", read(user.getSelectedArtsJson()), "duelCoins", user.getDuelCoins());
    }

    @Transactional
    public Map<String, Object> purchase(Long userId, String artId) {
        Art art = find(artId);
        User user = locked(userId);
        requireCard(userId, art.cardId());
        Map<String, Object> owned = read(user.getPurchasedArtsJson());
        if (owned.containsKey(artId)) return state(user);
        if (users.spendDuelCoins(userId, art.price()) != 1) throw new IllegalArgumentException("次元币不足");
        // Atomic debit clears the persistence context: reload before writing ownership.
        user = users.findById(userId).orElseThrow();
        owned.put(artId, 1);
        user.setPurchasedArtsJson(write(owned));
        users.save(user);
        return state(user);
    }

    @Transactional
    public Map<String, Object> select(Long userId, String cardId, String artId) {
        User user = locked(userId);
        requireCard(userId, cardId);
        Map<String, Object> selection = read(user.getSelectedArtsJson());
        if (artId == null || artId.isBlank()) selection.remove(cardId);
        else {
            Art art = find(artId);
            if (!art.cardId().equals(cardId) || !read(user.getPurchasedArtsJson()).containsKey(artId))
                throw new IllegalArgumentException("请先解锁对应卡面");
            selection.put(cardId, artId);
        }
        user.setSelectedArtsJson(write(selection));
        users.save(user);
        return state(user);
    }

    private User locked(Long userId) {
        return users.findLockedById(userId).orElseThrow(() -> new IllegalArgumentException("用户不存在"));
    }

    private void requireCard(Long userId, String cardId) {
        if (cardId == null || cards.findByUserIdAndCardId(userId, cardId).filter(c -> c.getCount() > 0).isEmpty())
            throw new IllegalArgumentException("请先获得对应卡牌");
    }

    private Art find(String artId) {
        return catalog.stream().filter(a -> a.artId().equals(artId)).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("卡面不存在"));
    }

    private Map<String, Object> read(String text) {
        if (text == null || text.isBlank()) return new LinkedHashMap<>();
        try { return json.readValue(text, new TypeReference<LinkedHashMap<String, Object>>() {}); }
        catch (IOException exception) { throw new IllegalStateException("卡面数据读取失败", exception); }
    }

    private String write(Map<String, Object> value) {
        try { return json.writeValueAsString(value); }
        catch (IOException exception) { throw new IllegalStateException("卡面数据保存失败", exception); }
    }
}
