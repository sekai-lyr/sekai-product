package com.sekai.game.controller;

import com.sekai.game.entity.RecruitPool;
import com.sekai.game.repository.CardRepository;
import com.sekai.game.repository.RecruitPoolRepository;
import com.sekai.game.service.StarterDeckService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/users/{userId}/recruit-pools")
@PreAuthorize("@userAccess.isCurrentUser(#userId)")
public class RecruitPoolController {
    private final RecruitPoolRepository pools;
    private final CardRepository cards;
    public RecruitPoolController(RecruitPoolRepository pools, CardRepository cards) {
        this.pools = pools;
        this.cards = cards;
    }
    @ExceptionHandler(ResponseStatusException.class)
    public org.springframework.http.ResponseEntity<?> invalid(ResponseStatusException exception) {
        return org.springframework.http.ResponseEntity.status(exception.getStatusCode())
            .body(Map.of("success", false, "reason", exception.getReason() == null ? "卡池不存在" : exception.getReason()));
    }
    public record PoolInput(String id, String name, List<String> cardIds) {}
    @GetMapping
    public Map<String, Object> list(@PathVariable Long userId) {
        return Map.of("pools", pools.findByUserIdOrderByNameAsc(userId));
    }
    @PostMapping
    @Transactional
    public Map<String, Object> save(@PathVariable Long userId, @RequestBody PoolInput input) {
        if (input.name() == null || input.name().isBlank() || input.name().trim().length() > 60)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "卡池名称需为1至60字");
        List<String> ids = input.cardIds() == null ? List.of() : input.cardIds().stream().distinct().toList();
        if (ids.isEmpty() || ids.size() > 1500)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请选择卡牌");
        var selected = cards.findAllById(ids);
        if (selected.size() != ids.size() || selected.stream().anyMatch(card -> !Boolean.TRUE.equals(card.getEnabled()) || StarterDeckService.STARTER_SERIES.equals(card.getSeries())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "包含不可抽取的卡牌");
        if (selected.stream().noneMatch(card -> Set.of("SR", "SSR", "PR", "UR").contains(card.getRarity())))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "卡池至少需要1张SR、PR或以上卡牌以支持十连保底");
        RecruitPool pool;
        if (input.id() == null || input.id().isBlank()) {
            pool = new RecruitPool(); pool.id = UUID.randomUUID().toString(); pool.userId = userId;
        } else {
            pool = pools.findById(input.id()).filter(value -> value.userId.equals(userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        }
        pool.name = input.name().trim(); pool.cardIds = new ArrayList<>(ids);
        return Map.of("pool", pools.save(pool));
    }
}
