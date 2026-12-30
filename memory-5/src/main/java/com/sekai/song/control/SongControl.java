package com.sekai.song.control;

import com.sekai.song.model.User;
import com.sekai.song.service.SongService;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class SongControl {
    private final SongService songService;

    public SongControl(SongService songService) {
        this.songService = songService;
    }

    @InitBinder
    public void restrictMediaBinding(WebDataBinder binder) {
        binder.setDisallowedFields("localAudioUrl", "localVideoUrl");
    }

    /** 歌曲库功能已下线：歌曲由歌单页和导入流程统一管理。 */
    @PostMapping("/songs/favorite/{id}")
    public String favoriteSong(@PathVariable Long id,
                               HttpSession session,
                               @RequestParam(value = "returnTo", required = false) String returnTo) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        songService.toggleFavorite(id, user.getId());
        return redirectTo(returnTo, "/playlists");
    }

    private String redirectTo(String returnTo, String fallback) {
        if (returnTo != null && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
            return "redirect:" + returnTo;
        }
        return "redirect:" + fallback;
    }

    private User requireUser(HttpSession session) {
        Object loginUser = session.getAttribute("loginUser");
        return loginUser instanceof User user ? user : null;
    }
}
