package com.example.wordlearning.service;

import com.example.wordlearning.dataobject.WordDO;
import java.util.List;

public interface RandomWordPicker {
    WordDO pickOne(String category);

    List<WordDO> pick(int count, String category);
}
