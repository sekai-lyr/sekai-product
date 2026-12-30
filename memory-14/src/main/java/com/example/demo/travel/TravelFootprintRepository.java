package com.example.demo.travel;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TravelFootprintRepository extends JpaRepository<TravelFootprint, Long> {
    List<TravelFootprint> findByUserIdOrderByVisitDateDescCreatedTimeDesc(String userId);
}
