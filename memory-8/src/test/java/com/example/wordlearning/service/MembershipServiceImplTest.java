package com.example.wordlearning.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.wordlearning.dataobject.ActivationCodeDO;
import com.example.wordlearning.dataobject.UserSubscriptionDO;
import com.example.wordlearning.model.ActivationCodeRequest;
import com.example.wordlearning.model.ActivationCodeResponse;
import com.example.wordlearning.model.MembershipResponse;
import com.example.wordlearning.repository.ActivationCodeRepository;
import com.example.wordlearning.repository.ActivationRedemptionRepository;
import com.example.wordlearning.repository.UserSubscriptionRepository;
import com.example.wordlearning.service.impl.MembershipServiceImpl;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class MembershipServiceImplTest {
    @Mock
    private UserSubscriptionRepository userSubscriptionRepository;

    @Mock
    private ActivationCodeRepository activationCodeRepository;

    @Mock
    private ActivationRedemptionRepository activationRedemptionRepository;

    private MembershipServiceImpl membershipService;

    @BeforeEach
    void setUp() {
        membershipService = new MembershipServiceImpl(
                userSubscriptionRepository,
                activationCodeRepository,
                activationRedemptionRepository,
                "admin-secret"
        );
    }

    @Test
    void missingSubscriptionReturnsFreeMembershipWithLockedProFeatures() {
        when(userSubscriptionRepository.findByUserId(1L)).thenReturn(Optional.empty());

        MembershipResponse response = membershipService.getMembership(1L);

        assertThat(response.pro()).isFalse();
        assertThat(response.planType()).isEqualTo("FREE");
        assertThat(response.lockedFeatures()).contains("表格批量导入", "智能复习队列");
    }

    @Test
    void adminCanCreateActivationCode() {
        when(activationCodeRepository.existsByCode("PRO-TEST")).thenReturn(false);
        when(activationCodeRepository.save(any(ActivationCodeDO.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ActivationCodeResponse response = membershipService.createActivationCode(
                "admin-secret",
                new ActivationCodeRequest("pro-test", 30, 1, new java.math.BigDecimal("19.90"), "manual sale")
        );

        assertThat(response.code()).isEqualTo("PRO-TEST");
        assertThat(response.planType()).isEqualTo("PRO");
        assertThat(response.durationDays()).isEqualTo(30);
        assertThat(response.maxUses()).isEqualTo(1);
        assertThat(response.priceYuan()).isEqualByComparingTo("19.90");
    }

    @Test
    void redeemUsesWriteLockAndIncrementsUsedCount() {
        ActivationCodeDO code = activationCode("PRO-LOCK", 0, 1);
        when(activationCodeRepository.findByCodeForUpdate("PRO-LOCK")).thenReturn(Optional.of(code));
        when(userSubscriptionRepository.findByUserId(9L)).thenReturn(Optional.empty());
        when(userSubscriptionRepository.save(any(UserSubscriptionDO.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(activationCodeRepository.save(any(ActivationCodeDO.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        MembershipResponse response = membershipService.redeem(9L, "pro-lock");

        assertThat(response.pro()).isTrue();
        assertThat(code.getUsedCount()).isEqualTo(1);
        verify(activationCodeRepository).findByCodeForUpdate("PRO-LOCK");
        verify(activationCodeRepository).save(code);
        verify(activationRedemptionRepository).save(any());
    }

    @Test
    void redeemRejectsFullyUsedCodeBeforeCreatingSubscription() {
        ActivationCodeDO code = activationCode("PRO-USED", 1, 1);
        when(activationCodeRepository.findByCodeForUpdate("PRO-USED")).thenReturn(Optional.of(code));

        assertThatThrownBy(() -> membershipService.redeem(9L, "PRO-USED"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("fully used");
        verify(userSubscriptionRepository, never()).save(any());
    }

    @Test
    void adminOperationsFailWhenAdminSecretIsNotConfigured() {
        MembershipServiceImpl service = new MembershipServiceImpl(
                userSubscriptionRepository,
                activationCodeRepository,
                activationRedemptionRepository,
                " "
        );

        assertThatThrownBy(() -> service.createActivationCode(
                "anything",
                new ActivationCodeRequest("PRO-X", 30, 1, new BigDecimal("19.90"), null)
        )).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_SECRET");
    }

    private ActivationCodeDO activationCode(String codeValue, int usedCount, int maxUses) {
        ActivationCodeDO code = new ActivationCodeDO();
        code.setCode(codeValue);
        code.setPlanType("PRO");
        code.setDurationDays(30);
        code.setMaxUses(maxUses);
        code.setUsedCount(usedCount);
        code.setPriceYuan(new BigDecimal("19.90"));
        code.setStatus("ACTIVE");
        code.setNote(null);
        return code;
    }
}
