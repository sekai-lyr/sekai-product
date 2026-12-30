package com.example.wordlearning.repository;

import com.example.wordlearning.dataobject.ActivationCodeDO;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ActivationCodeRepository extends JpaRepository<ActivationCodeDO, Long> {
    Optional<ActivationCodeDO> findByCode(String code);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ActivationCodeDO c where c.code = :code")
    Optional<ActivationCodeDO> findByCodeForUpdate(@Param("code") String code);

    boolean existsByCode(String code);
}
