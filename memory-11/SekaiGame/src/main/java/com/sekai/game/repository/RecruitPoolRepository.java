package com.sekai.game.repository;

import com.sekai.game.entity.RecruitPool;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RecruitPoolRepository extends JpaRepository<RecruitPool, String> {
    List<RecruitPool> findByUserIdOrderByNameAsc(Long userId);
}
