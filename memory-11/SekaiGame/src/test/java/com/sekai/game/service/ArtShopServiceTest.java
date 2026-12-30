package com.sekai.game.service;
import com.sekai.game.entity.User;
import com.sekai.game.entity.UserCard;
import com.sekai.game.repository.UserRepository;
import com.sekai.game.repository.UserCardRepository;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.util.Optional;

class ArtShopServiceTest {
    private final UserRepository users = mock(UserRepository.class);
    private final UserCardRepository cards = mock(UserCardRepository.class);
    private final User user = new User();
    private ArtShopService shop() throws Exception { return new ArtShopService(users, cards); }
    private void ownsCard() {
        when(users.findLockedById(1L)).thenReturn(Optional.of(user));
        when(cards.findByUserIdAndCardId(1L, "picture_ssr7_017")).thenReturn(Optional.of(new UserCard()));
    }
    @Test void purchaseDebitsOnceAndRetryIsFree() throws Exception {
        ownsCard(); user.setDuelCoins(2400);
        when(users.spendDuelCoins(1L, 1200)).thenAnswer(inv -> { user.setDuelCoins(1200); return 1; });
        when(users.findById(1L)).thenReturn(Optional.of(user));
        var shop = shop();
        assertEquals(1200, shop.purchase(1L,"night-prayer").get("duelCoins"));
        assertTrue(user.getPurchasedArtsJson().contains("night-prayer"));
        shop.purchase(1L,"night-prayer");
        verify(users,times(1)).spendDuelCoins(1L,1200);
    }
    @Test void insufficientFundsDoNotUnlock() throws Exception {
        ownsCard();
        assertThrows(IllegalArgumentException.class,()->shop().purchase(1L,"night-prayer"));
        assertEquals("{}",user.getPurchasedArtsJson()); verify(users,never()).save(any());
    }
    @Test void missingCardCannotPurchase() throws Exception {
        when(users.findLockedById(1L)).thenReturn(Optional.of(user));
        assertThrows(IllegalArgumentException.class,()->shop().purchase(1L,"night-prayer"));
        verify(users,never()).spendDuelCoins(anyLong(),anyInt());
    }
    @Test void lockedOrMismatchedArtCannotEquipAndDefaultIsFree() throws Exception {
        ownsCard(); var shop=shop();
        assertThrows(IllegalArgumentException.class,()->shop.select(1L,"picture_ssr7_017","night-prayer"));
        user.setPurchasedArtsJson("{\"night-prayer\":1,\"crimson-theatre\":1}");
        assertThrows(IllegalArgumentException.class,()->shop.select(1L,"picture_ssr7_017","crimson-theatre"));
        shop.select(1L,"picture_ssr7_017","night-prayer");
        assertTrue(user.getSelectedArtsJson().contains("night-prayer"));
        shop.select(1L,"picture_ssr7_017","");
        assertEquals("{}",user.getSelectedArtsJson());
        verify(users,never()).spendDuelCoins(anyLong(),anyInt());
    }
    @Test void unknownArtIsRejected() throws Exception {
        assertThrows(IllegalArgumentException.class,()->shop().purchase(1L,"forged-id"));
        verifyNoInteractions(users,cards);
    }
}
