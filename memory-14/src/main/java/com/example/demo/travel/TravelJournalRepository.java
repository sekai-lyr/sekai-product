package com.example.demo.travel;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TravelJournalRepository extends JpaRepository<TravelJournal, Long> {

    List<TravelJournal> findByUserIdOrderByUpdatedTimeDesc(String userId);
}
