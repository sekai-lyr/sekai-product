package com.example.wordlearning.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.wordlearning.dataobject.UserWordDO;
import com.example.wordlearning.exception.PremiumRequiredException;
import com.example.wordlearning.model.UserWordRequest;
import com.example.wordlearning.repository.UserWordRepository;
import com.example.wordlearning.service.impl.UserWordServiceImpl;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;

@ExtendWith(MockitoExtension.class)
class UserWordServiceImplTest {
    @Mock
    private UserWordRepository userWordRepository;

    @Mock
    private MembershipService membershipService;

    private UserWordServiceImpl userWordService;

    @BeforeEach
    void setUp() {
        userWordService = new UserWordServiceImpl(userWordRepository, membershipService);
    }

    @Test
    void freeUserCannotExceedCustomWordLimit() {
        when(membershipService.isPro(3L)).thenReturn(false);
        when(userWordRepository.countByUserId(3L)).thenReturn(20L);

        assertThatThrownBy(() -> userWordService.add(3L, request("extra", "额外的")))
                .isInstanceOf(PremiumRequiredException.class);
    }

    @Test
    void updateRejectsWordOwnedByAnotherAccount() {
        when(userWordRepository.findByIdAndUserId(8L, 3L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userWordService.update(3L, 8L, request("custom", "自定义的")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("单词不存在");
        verify(userWordRepository).findByIdAndUserId(8L, 3L);
    }

    @Test
    void deleteRejectsWordOwnedByAnotherAccount() {
        when(userWordRepository.findByIdAndUserId(8L, 3L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userWordService.delete(3L, 8L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("单词不存在");
    }

    @Test
    void listUsesRequestedPageAndSize() {
        when(userWordRepository.findByUserIdOrderByIdDesc(3L, PageRequest.of(2, 20)))
                .thenReturn(List.of(userWord(8L, 3L)));

        List<?> response = userWordService.list(3L, "", 2, 20);

        assertThat(response).hasSize(1);
        ArgumentCaptor<PageRequest> captor = ArgumentCaptor.forClass(PageRequest.class);
        verify(userWordRepository).findByUserIdOrderByIdDesc(eq(3L), captor.capture());
        assertThat(captor.getValue().getPageNumber()).isEqualTo(2);
        assertThat(captor.getValue().getPageSize()).isEqualTo(20);
    }

    private UserWordRequest request(String english, String chinese) {
        UserWordRequest request = new UserWordRequest();
        request.setEnglish(english);
        request.setChinese(chinese);
        return request;
    }

    private UserWordDO userWord(Long id, Long userId) {
        UserWordDO word = new UserWordDO();
        word.setId(id);
        word.setUserId(userId);
        word.setEnglish("custom");
        word.setChinese("自定义的");
        return word;
    }
}
