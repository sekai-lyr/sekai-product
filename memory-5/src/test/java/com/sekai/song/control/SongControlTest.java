package com.sekai.song.control;

import com.sekai.song.model.Song;
import com.sekai.song.model.User;
import com.sekai.song.service.SongService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.bind.WebDataBinder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class SongControlTest {
    @Test
    void anonymousUserCannotFavoriteSong() {
        SongService service = mock(SongService.class);
        assertEquals("redirect:/login", new SongControl(service)
                .favoriteSong(1L, new MockHttpSession(), null));
        verifyNoInteractions(service);
    }

    @Test
    void songUpdatesCannotBindLocalMediaPaths() {
        WebDataBinder binder = new WebDataBinder(new Song());
        new SongControl(mock(SongService.class)).restrictMediaBinding(binder);
        assertEquals(2, binder.getDisallowedFields().length);
    }

    @Test
    void favoriteWithoutReturnToGoesBackToPlaylists() {
        // 歌曲库页面已下线：收藏后的默认回退是歌单页
        SongService service = mock(SongService.class);
        User user = new User();
        user.setId(7L);
        MockHttpSession session = new MockHttpSession();
        session.setAttribute("loginUser", user);
        assertEquals("redirect:/playlists", new SongControl(service).favoriteSong(3L, session, null));
    }

    @Test
    void favoriteHonorsSafeReturnToTarget() {
        SongService service = mock(SongService.class);
        User user = new User();
        user.setId(7L);
        MockHttpSession session = new MockHttpSession();
        session.setAttribute("loginUser", user);
        assertTrue(new SongControl(service).favoriteSong(3L, session, "/player/3")
                .startsWith("redirect:/player/3"));
    }
}
