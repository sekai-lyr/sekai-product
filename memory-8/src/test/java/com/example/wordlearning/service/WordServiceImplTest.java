package com.example.wordlearning.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.wordlearning.dataobject.LearningStatusDO;
import com.example.wordlearning.dataobject.UserWordDO;
import com.example.wordlearning.dataobject.WordDO;
import com.example.wordlearning.dataobject.WrongWordDO;
import com.example.wordlearning.model.CheckAnswerRequest;
import com.example.wordlearning.model.CheckAnswerResponse;
import com.example.wordlearning.model.WordDetailResponse;
import com.example.wordlearning.repository.LearningStatusRepository;
import com.example.wordlearning.repository.MasteredWordRepository;
import com.example.wordlearning.repository.UserWordRepository;
import com.example.wordlearning.repository.WordRepository;
import com.example.wordlearning.repository.WrongWordRepository;
import com.example.wordlearning.service.impl.WordServiceImpl;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WordServiceImplTest {
    @Mock
    private WordRepository wordRepository;

    @Mock
    private UserWordRepository userWordRepository;

    @Mock
    private LearningStatusRepository learningStatusRepository;

    @Mock
    private MasteredWordRepository masteredWordRepository;

    @Mock
    private WrongWordRepository wrongWordRepository;

    @Mock
    private MembershipService membershipService;

    @Mock
    private RandomWordPicker randomWordPicker;

    private WordServiceImpl wordService;

    @BeforeEach
    void setUp() {
        wordService = new WordServiceImpl(
                wordRepository,
                userWordRepository,
                learningStatusRepository,
                masteredWordRepository,
                wrongWordRepository,
                membershipService,
                randomWordPicker
        );
    }

    @Test
    void checkAnswerMatchesPublicWordMeaning() {
        when(wordRepository.findById(1L)).thenReturn(Optional.of(word(1L, "various", "各种各样的；多方面的")));

        CheckAnswerResponse response = wordService.checkAnswer(9L, request(1L, "public", "多方面的"));

        assertThat(response.isCorrect()).isTrue();
        assertThat(response.getCorrectAnswer()).isEqualTo("各种各样的；多方面的");
        verify(userWordRepository, never()).findByIdAndUserId(any(), any());
    }

    @Test
    void checkAnswerRejectsUserWordOwnedByAnotherAccount() {
        when(userWordRepository.findByIdAndUserId(5L, 9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> wordService.checkAnswer(9L, request(5L, "user", "测试")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("单词不存在");
        verify(userWordRepository, never()).findById(5L);
    }

    @Test
    void checkAnswerAcceptsOwnedUserWord() {
        when(userWordRepository.findByIdAndUserId(5L, 9L)).thenReturn(Optional.of(userWord(5L, 9L, "custom", "自定义的")));

        CheckAnswerResponse response = wordService.checkAnswer(9L, request(5L, "user", "自定义的"));

        assertThat(response.isCorrect()).isTrue();
        assertThat(response.getWordType()).isEqualTo("user");
    }

    @Test
    void detailRejectsUserWordOwnedByAnotherAccount() {
        when(userWordRepository.findByIdAndUserId(5L, 9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> wordService.detail(9L, 5L, "user"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("单词不存在");
        verify(userWordRepository, never()).findById(5L);
    }

    @Test
    void detailReadsWrongWordCountsOnce() {
        when(userWordRepository.findByIdAndUserId(5L, 9L)).thenReturn(Optional.of(userWord(5L, 9L, "custom", "自定义的")));
        LearningStatusDO status = new LearningStatusDO();
        status.setStatus("LEARNING");
        status.setCorrectCount(3);
        when(learningStatusRepository.findByUserIdAndWordIdAndWordType(9L, 5L, "user"))
                .thenReturn(Optional.of(status));
        WrongWordDO wrong = new WrongWordDO();
        wrong.setWrongCount(4);
        wrong.setUnknownCount(2);
        when(wrongWordRepository.findByUserIdAndWordIdAndWordType(9L, 5L, "user"))
                .thenReturn(Optional.of(wrong));
        when(masteredWordRepository.existsByUserIdAndWordIdAndWordType(9L, 5L, "user")).thenReturn(false);

        WordDetailResponse response = wordService.detail(9L, 5L, "user");

        assertThat(response.getWrongCount()).isEqualTo(4);
        assertThat(response.getUnknownCount()).isEqualTo(2);
        verify(wrongWordRepository, times(1)).findByUserIdAndWordIdAndWordType(9L, 5L, "user");
    }

    private CheckAnswerRequest request(Long wordId, String wordType, String answer) {
        CheckAnswerRequest request = new CheckAnswerRequest();
        request.setWordId(wordId);
        request.setWordType(wordType);
        request.setAnswer(answer);
        return request;
    }

    private WordDO word(Long id, String english, String chinese) {
        WordDO word = new WordDO();
        word.setId(id);
        word.setEnglish(english);
        word.setChinese(chinese);
        return word;
    }

    private UserWordDO userWord(Long id, Long userId, String english, String chinese) {
        UserWordDO word = new UserWordDO();
        word.setId(id);
        word.setUserId(userId);
        word.setEnglish(english);
        word.setChinese(chinese);
        return word;
    }
}
