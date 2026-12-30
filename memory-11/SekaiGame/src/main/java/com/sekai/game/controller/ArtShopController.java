package com.sekai.game.controller;

import com.sekai.game.service.ArtShopService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;

@RestController
@RequestMapping("/api/users/{userId}/art-shop")
public class ArtShopController {
    private final ArtShopService shop;
    public ArtShopController(ArtShopService shop) { this.shop = shop; }
    public record Purchase(String artId) {}
    public record Selection(String cardId, String artId) {}
    @GetMapping
    @PreAuthorize("@userAccess.isCurrentUser(#userId)")
    public Map<String, Object> state(@PathVariable Long userId) { return shop.state(userId); }
    @PostMapping("/purchase")
    @PreAuthorize("@userAccess.isCurrentUser(#userId)")
    public Map<String, Object> purchase(@PathVariable Long userId, @RequestBody Purchase input) {
        return shop.purchase(userId, input.artId());
    }
    @PostMapping("/select")
    @PreAuthorize("@userAccess.isCurrentUser(#userId)")
    public Map<String, Object> select(@PathVariable Long userId, @RequestBody Selection input) {
        return shop.select(userId, input.cardId(), input.artId());
    }
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalid(IllegalArgumentException exception) {
        return ResponseEntity.badRequest().body(Map.of("success", false, "reason", exception.getMessage()));
    }
}
