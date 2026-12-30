package com.example.wordlearning.service.impl;

import com.example.wordlearning.dataobject.WordDO;
import com.example.wordlearning.repository.WordRepository;
import com.example.wordlearning.service.RandomWordPicker;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

@Component
public class RandomWordPickerImpl implements RandomWordPicker {
    private final WordRepository wordRepository;
    private final SecureRandom random = new SecureRandom();

    public RandomWordPickerImpl(WordRepository wordRepository) {
        this.wordRepository = wordRepository;
    }

    @Override
    public WordDO pickOne(String category) {
        String normalized = normalizeCategory(category);
        long total = totalCount(normalized);
        if (total <= 0) {
            return null;
        }
        int offset = random.nextInt((int) Math.min(total, Integer.MAX_VALUE));
        List<WordDO> slice = slice(normalized, offset, 1);
        if (slice.isEmpty()) {
            slice = slice(normalized, 0, 1);
        }
        return slice.isEmpty() ? null : slice.get(0);
    }

    @Override
    public List<WordDO> pick(int count, String category) {
        int limit = Math.max(1, count);
        String normalized = normalizeCategory(category);
        long total = totalCount(normalized);
        if (total <= 0) {
            return List.of();
        }
        if (total <= limit) {
            List<WordDO> all = normalized == null
                    ? wordRepository.findAll()
                    : wordRepository.findByCategoryOrderByEnglishAsc(normalized);
            List<WordDO> shuffled = new ArrayList<>(all);
            Collections.shuffle(shuffled, random);
            return shuffled;
        }
        int maxOffset = (int) Math.min(total - limit, Integer.MAX_VALUE);
        int offset = random.nextInt(maxOffset + 1);
        List<WordDO> result = new ArrayList<>(slice(normalized, offset, limit));
        if (result.size() < limit) {
            Set<Long> ids = new HashSet<>();
            result.forEach(item -> ids.add(item.getId()));
            slice(normalized, 0, limit).stream()
                    .filter(item -> ids.add(item.getId()))
                    .limit(limit - result.size())
                    .forEach(result::add);
        }
        Collections.shuffle(result, random);
        return result;
    }

    private List<WordDO> slice(String category, int offset, int limit) {
        PageRequest page = PageRequest.of(offset, limit);
        return category == null
                ? wordRepository.findAllByOrderByEnglishAsc(page)
                : wordRepository.findByCategoryOrderByEnglishAsc(category, page);
    }

    private long totalCount(String category) {
        return category == null ? wordRepository.count() : wordRepository.countByCategory(category);
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) {
            return null;
        }
        return category.trim();
    }
}
