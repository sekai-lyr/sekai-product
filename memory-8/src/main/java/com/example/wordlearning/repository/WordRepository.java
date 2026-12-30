package com.example.wordlearning.repository;

import com.example.wordlearning.dataobject.WordDO;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WordRepository extends JpaRepository<WordDO, Long> {
    List<WordDO> findByEnglishIgnoreCaseContaining(String english);

    List<WordDO> findByEnglishIgnoreCaseContaining(String english, Pageable pageable);

    List<WordDO> findByChineseContaining(String chinese);

    List<WordDO> findByChineseContaining(String chinese, Pageable pageable);

    List<WordDO> findByCategoryOrderByEnglishAsc(String category);

    List<WordDO> findByCategoryOrderByEnglishAsc(String category, Pageable pageable);

    List<WordDO> findAllByOrderByEnglishAsc(Pageable pageable);

    long countByCategory(String category);

    @Query("select distinct w.category from WordDO w where w.category is not null and w.category <> '' order by w.category")
    List<String> findCategories();

    @Query("select w.category, count(w) from WordDO w group by w.category order by count(w) desc")
    List<Object[]> countByCategory();

    @Query("select w from WordDO w where lower(w.english) in :words")
    List<WordDO> findByEnglishLowerIn(@Param("words") Collection<String> words);
}

