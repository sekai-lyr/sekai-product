package com.sekai.song.control;

import com.sekai.song.model.Playlist;
import com.sekai.song.model.Song;
import com.sekai.song.model.User;
import com.sekai.song.service.PlaylistService;
import com.sekai.song.service.SongService;
import com.sekai.song.service.media.AudioFileMetadata;
import com.sekai.song.service.media.AudioMetadataService;
import com.sekai.song.service.media.LocalAudioLibraryService;
import com.sekai.song.service.media.MediaStorageService;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.InitBinder;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

@Controller
public class MusicControl {
    @Resource
    private SongService songService;

    @Resource
    private PlaylistService playlistService;

    @Resource
    private MediaStorageService storage;

    @Resource
    private AudioMetadataService metadataService;

    @Resource
    private LocalAudioLibraryService localAudioLibrary;

    @InitBinder
    public void restrictMediaBinding(WebDataBinder binder) {
        binder.setDisallowedFields("localAudioUrl", "localVideoUrl");
    }

    @PostMapping("/songs/audio/{id}")
    public String uploadAudio(@PathVariable Long id,
                              @RequestParam("audioFile") MultipartFile audioFile,
                              @RequestParam(value = "returnTo", required = false) String returnTo,
                              HttpSession session,
                              RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Song song = songService.getByIdAndUserId(id, user.getId());
        if (song == null) {
            redirectAttributes.addFlashAttribute("error", "歌曲不存在");
            return "redirect:/playlists";
        }
        if (audioFile == null || audioFile.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "请选择一个音频文件");
            return redirectTo(returnTo, "/player/" + id);
        }
        String extension = storage.extensionOf(audioFile.getOriginalFilename());
        if (!storage.isAudio(extension)) {
            redirectAttributes.addFlashAttribute("error", "只支持 mp3、flac、m4a、wav、ogg、aac 音频文件");
            return redirectTo(returnTo, "/player/" + id);
        }
        try {
            String audioUrl = storage.storeAudio(audioFile, user.getId(), id);
            AudioFileMetadata metadata = metadataService.read(storage.resolveLocalAudioPath(audioUrl));
            boolean extractedTimedLyric = metadataService.hasTimedLyrics(metadata.lyricText());
            boolean extractedPlainLyric = metadata.lyricText() != null && !metadata.lyricText().isBlank();
            metadata = localAudioLibrary.withCloudLyricFallback(song, metadata);
            songService.updateLocalAudioMetadata(id, user.getId(), audioUrl, metadata.lyricText(), metadata.durationSeconds());
            String message = "本地音频已上传，现在优先使用项目播放器播放";
            if (extractedTimedLyric) {
                message += "；已提取文件内或同名文件中的同步歌词";
            } else if (metadataService.hasTimedLyrics(metadata.lyricText())) {
                message += "；文件未带同步歌词，已从云端自动补全";
            } else if (extractedPlainLyric) {
                message += "；已提取纯文本歌词，但原文件没有时间戳";
            } else {
                message += "；文件未包含歌词且云端未匹配，请提供同名 LRC";
            }
            redirectAttributes.addFlashAttribute("message", message);
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "音频上传失败，请换一个文件再试");
        }
        return redirectTo(returnTo, "/player/" + id);
    }

    @PostMapping("/songs/audio/{id}/metadata/resync")
    public String resyncSongAudioMetadata(@PathVariable Long id,
                                          @RequestParam(value = "returnTo", required = false) String returnTo,
                                          HttpSession session,
                                          RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Song song = songService.getByIdAndUserId(id, user.getId());
        if (song == null) {
            redirectAttributes.addFlashAttribute("error", "歌曲不存在");
            return "redirect:/playlists";
        }
        LocalAudioLibraryService.MetadataSyncResult result =
                localAudioLibrary.resyncLocalAudioMetadata(List.of(song), user.getId());
        redirectAttributes.addFlashAttribute(result.success() ? "message" : "error", result.message());
        return redirectTo(returnTo, "/player/" + id);
    }

    @PostMapping("/songs/lyrics/{id}/fetch")
    public String fetchCloudLyrics(@PathVariable Long id,
                                   @RequestParam(value = "returnTo", required = false) String returnTo,
                                   @RequestParam(value = "force", defaultValue = "false") boolean force,
                                   HttpSession session,
                                   RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Song song = songService.getByIdAndUserId(id, user.getId());
        if (song == null) {
            redirectAttributes.addFlashAttribute("error", "歌曲不存在");
            return "redirect:/playlists";
        }
        if (!force && song.getLyricText() != null && !song.getLyricText().isBlank()) {
            redirectAttributes.addFlashAttribute("message", "这首歌已经有歌词了，无需重复获取");
            return redirectTo(returnTo, "/player/" + id);
        }
        String lyricText = localAudioLibrary.cloudLyricForSong(song);
        if (lyricText == null) {
            redirectAttributes.addFlashAttribute("error", "网易云、QQ 音乐和 LRCLIB 均未找到可靠的同步歌词；请检查歌曲标题/歌手，或手动导入 LRC");
            return redirectTo(returnTo, "/player/" + id);
        }
        songService.updateLyricMetadata(id, user.getId(), lyricText);
        redirectAttributes.addFlashAttribute("message", force ? "已重新匹配并更新同步歌词" : "已从云端获取同步歌词，四种演出将共用这条时间轴");
        return redirectTo(returnTo, "/player/" + id);
    }

    @PostMapping("/songs/cover/{id}")
    public String uploadCover(@PathVariable Long id,
                              @RequestParam("coverFile") MultipartFile coverFile,
                              @RequestParam(value = "returnTo", required = false) String returnTo,
                              HttpSession session,
                              RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Song song = songService.getByIdAndUserId(id, user.getId());
        if (song == null) {
            redirectAttributes.addFlashAttribute("error", "歌曲不存在");
            return "redirect:/playlists";
        }
        if (coverFile == null || coverFile.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "请选择一张封面图片");
            return redirectTo(returnTo, "/player/" + id);
        }
        String extension = storage.extensionOf(coverFile.getOriginalFilename()).toLowerCase(Locale.ROOT);
        if (!storage.isCover(extension)) {
            redirectAttributes.addFlashAttribute("error", "只支持 jpg、jpeg、png、webp、gif、bmp 图片文件");
            return redirectTo(returnTo, "/player/" + id);
        }
        if (coverFile.getSize() > 15L * 1024 * 1024) {
            redirectAttributes.addFlashAttribute("error", "封面图片不能超过 15MB");
            return redirectTo(returnTo, "/player/" + id);
        }
        try {
            String coverUrl = storage.storeCover(coverFile, user.getId(), id);
            songService.updateCoverUrl(id, user.getId(), coverUrl);
            redirectAttributes.addFlashAttribute("message", "封面已更新，播放页左侧封面与转盘效果将使用这张图片");
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "封面上传失败，请换一张图片再试");
        }
        return redirectTo(returnTo, "/player/" + id);
    }

    @PostMapping("/songs/video/{id}")
    public String uploadVideo(@PathVariable Long id,
                              @RequestParam("videoFile") MultipartFile videoFile,
                              @RequestParam(value = "returnTo", required = false) String returnTo,
                              HttpSession session,
                              RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Song song = songService.getByIdAndUserId(id, user.getId());
        if (song == null) {
            redirectAttributes.addFlashAttribute("error", "歌曲不存在");
            return "redirect:/playlists";
        }
        if (!storage.isBilibiliVideoSong(song)) {
            redirectAttributes.addFlashAttribute("error", "只有 B站视频音乐可以绑定本地视频");
            return redirectTo(returnTo, "/player/" + id);
        }
        if (videoFile == null || videoFile.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "请选择一个本地视频文件");
            return redirectTo(returnTo, "/player/" + id);
        }
        String extension = storage.extensionOf(videoFile.getOriginalFilename());
        if (!storage.isVideo(extension)) {
            redirectAttributes.addFlashAttribute("error", "只支持 mp4、webm、m4v、mov、mkv 视频文件");
            return redirectTo(returnTo, "/player/" + id);
        }
        try {
            String videoUrl = storage.storeVideo(videoFile, user.getId(), id);
            songService.updateLocalVideoUrl(id, user.getId(), videoUrl);
            redirectAttributes.addFlashAttribute("message", "本地视频已绑定，这首 B站视频现在优先使用本地文件播放");
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "视频上传失败，请换一个文件再试");
        }
        return redirectTo(returnTo, "/player/" + id);
    }

    public String bindAudioFolder(@PathVariable Long playlistId,
                                  @RequestParam("audioFiles") MultipartFile[] audioFiles,
                                  HttpSession session,
                                  RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Playlist playlist = playlistService.getByIdAndUserId(playlistId, user.getId());
        if (playlist == null) {
            redirectAttributes.addFlashAttribute("error", "歌单不存在");
            return "redirect:/playlists";
        }
        List<Song> songs = playlistService.listSongs(playlistId, user.getId());
        if (songs.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "这个歌单还没有歌曲，先导入歌单后再批量绑定音频");
            return "redirect:/playlists/" + playlistId;
        }
        List<com.sekai.song.service.media.AudioCandidate> candidates = localAudioLibrary.usableAudioFiles(audioFiles);
        if (candidates.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "请选择包含 mp3、flac、m4a、wav、ogg 或 aac 的音乐文件夹");
            return "redirect:/playlists/" + playlistId;
        }
        LocalAudioLibraryService.BulkBindResult bindResult =
                localAudioLibrary.bindAudioCandidates(songs, candidates, user.getId());
        redirectAttributes.addFlashAttribute(bindResult.success() ? "message" : "error", bindResult.message());
        return "redirect:/playlists/" + playlistId;
    }

    public String bindAudioFolderPath(@PathVariable Long playlistId,
                                      @RequestParam(value = "folderPath", required = false) String folderPath,
                                      HttpSession session,
                                      RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Playlist playlist = playlistService.getByIdAndUserId(playlistId, user.getId());
        if (playlist == null) {
            redirectAttributes.addFlashAttribute("error", "歌单不存在");
            return "redirect:/playlists";
        }
        List<Song> songs = playlistService.listSongs(playlistId, user.getId());
        if (songs.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "这个歌单还没有歌曲，先导入歌单后再批量绑定音频");
            return "redirect:/playlists/" + playlistId;
        }
        List<com.sekai.song.service.media.AudioCandidate> candidates;
        try {
            candidates = localAudioLibrary.scanAudioFolder(folderPath);
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "读取本机音乐文件夹失败，请确认路径存在且项目有读取权限");
            return "redirect:/playlists/" + playlistId;
        }
        if (candidates.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "这个路径下没有找到可用音频文件");
            return "redirect:/playlists/" + playlistId;
        }
        LocalAudioLibraryService.BulkBindResult bindResult =
                localAudioLibrary.bindAudioCandidates(songs, candidates, user.getId());
        redirectAttributes.addFlashAttribute(bindResult.success() ? "message" : "error", bindResult.message());
        return "redirect:/playlists/" + playlistId;
    }

    @PostMapping("/playlists/{playlistId}/audio-metadata/resync")
    public String resyncPlaylistAudioMetadata(@PathVariable Long playlistId,
                                              HttpSession session,
                                              RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        Playlist playlist = playlistService.getByIdAndUserId(playlistId, user.getId());
        if (playlist == null) {
            redirectAttributes.addFlashAttribute("error", "歌单不存在");
            return "redirect:/playlists";
        }
        LocalAudioLibraryService.MetadataSyncResult result =
                localAudioLibrary.resyncLocalAudioMetadata(playlistService.listSongs(playlistId, user.getId()), user.getId());
        redirectAttributes.addFlashAttribute(result.success() ? "message" : "error", result.message());
        return "redirect:/playlists/" + playlistId;
    }

    public String importLocalAudioFolder(@RequestParam(value = "playlistId", required = false) Long playlistId,
                                         @RequestParam(value = "playlistName", required = false) String playlistName,
                                         @RequestParam(value = "coverUrl", required = false) String coverUrl,
                                         @RequestParam("audioFiles") MultipartFile[] audioFiles,
                                         HttpSession session,
                                         RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<com.sekai.song.service.media.AudioCandidate> candidates = localAudioLibrary.usableAudioFiles(audioFiles);
        if (candidates.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "请选择包含 mp3、flac、m4a、wav、ogg 或 aac 的本地音乐文件夹");
            return "redirect:/playlists";
        }
        LocalAudioLibraryService.LocalAudioImportResult result =
                localAudioLibrary.importAudioCandidatesAsPlaylist(candidates, playlistId, playlistName, coverUrl, user);
        redirectAttributes.addFlashAttribute(result.success() ? "message" : "error", result.message());
        return result.playlistId() == null ? "redirect:/playlists" : "redirect:/playlists/" + result.playlistId();
    }

    public String importLocalAudioFolderPath(@RequestParam(value = "playlistId", required = false) Long playlistId,
                                             @RequestParam(value = "playlistName", required = false) String playlistName,
                                             @RequestParam(value = "coverUrl", required = false) String coverUrl,
                                             @RequestParam(value = "folderPath", required = false) String folderPath,
                                             HttpSession session,
                                             RedirectAttributes redirectAttributes) {
        User user = requireUser(session);
        if (user == null) {
            return "redirect:/login";
        }
        List<com.sekai.song.service.media.AudioCandidate> candidates;
        try {
            candidates = localAudioLibrary.scanAudioFolder(folderPath);
        } catch (IOException e) {
            redirectAttributes.addFlashAttribute("error", "读取本机音乐文件夹失败，请确认路径存在且项目有读取权限");
            return "redirect:/playlists";
        }
        if (candidates.isEmpty()) {
            redirectAttributes.addFlashAttribute("error", "这个路径下没有找到可用音频文件");
            return "redirect:/playlists";
        }
        LocalAudioLibraryService.LocalAudioImportResult result =
                localAudioLibrary.importAudioCandidatesAsPlaylist(candidates, playlistId, playlistName, coverUrl, user);
        redirectAttributes.addFlashAttribute(result.success() ? "message" : "error", result.message());
        return result.playlistId() == null ? "redirect:/playlists" : "redirect:/playlists/" + result.playlistId();
    }

    private String redirectTo(String returnTo, String fallback) {
        if (returnTo != null && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
            return "redirect:" + returnTo;
        }
        return "redirect:" + fallback;
    }

    private User requireUser(HttpSession session) {
        Object loginUser = session.getAttribute("loginUser");
        if (loginUser instanceof User user) {
            return user;
        }
        return null;
    }
}
