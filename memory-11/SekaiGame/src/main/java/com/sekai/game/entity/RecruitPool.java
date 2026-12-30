package com.sekai.game.entity;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sekai_game_recruit_pools")
public class RecruitPool {
    @Id
    public String id;
    @Column(nullable = false)
    public Long userId;
    @Column(nullable = false, length = 60)
    public String name;
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "sekai_game_recruit_pool_cards", joinColumns = @JoinColumn(name = "pool_id"))
    @Column(name = "card_id", length = 50)
    public List<String> cardIds = new ArrayList<>();
}
