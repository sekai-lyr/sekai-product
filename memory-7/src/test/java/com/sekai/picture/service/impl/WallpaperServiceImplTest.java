package com.sekai.picture.service.impl;

import com.sekai.picture.dataobject.SekaiPictureWallpaperDO;
import com.sekai.picture.mapper.SekaiPictureCategoryMapper;
import com.sekai.picture.mapper.SekaiPictureFavoriteMapper;
import com.sekai.picture.mapper.SekaiPictureWallpaperMapper;
import com.sekai.picture.model.Result;
import com.sekai.picture.model.Wallpaper;
import com.sekai.picture.service.ImageStorage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WallpaperServiceImplTest {

    @Mock
    private ImageStorage storage;

    @Mock
    private SekaiPictureWallpaperMapper wallpaperMapper;

    @Mock
    private SekaiPictureCategoryMapper categoryMapper;

    @Mock
    private SekaiPictureFavoriteMapper favoriteMapper;

    @InjectMocks
    private WallpaperServiceImpl service;

    @TempDir
    Path tempDir;

    @Test
    void reuploadingTrashedDuplicateRestoresInsteadOfFailing() throws Exception {
        Path existing = tempDir.resolve("20260101").resolve("existing.jpg");
        Files.createDirectories(existing.getParent());
        Files.writeString(existing, "image");

        SekaiPictureWallpaperDO duplicate = new SekaiPictureWallpaperDO();
        duplicate.setId(9L);
        duplicate.setUserId(1L);
        duplicate.setTitle("Old title");
        duplicate.setImageUrl("/wallpaper-image/20260101/existing.jpg");
        duplicate.setDeletedAt(LocalDateTime.now().minusDays(1));

        stubDecodeAndHash();
        when(storage.resolve(duplicate.getImageUrl())).thenReturn(existing);
        when(wallpaperMapper.findHash(1L, "hash-1")).thenReturn(duplicate);
        when(wallpaperMapper.restore(9L, 1L)).thenReturn(1);
        when(wallpaperMapper.updateMeta(any(SekaiPictureWallpaperDO.class))).thenReturn(1);
        SekaiPictureWallpaperDO restored = new SekaiPictureWallpaperDO();
        restored.setId(9L);
        restored.setTitle("New title");
        when(wallpaperMapper.selectByIdAndUserId(9L, 1L)).thenReturn(restored);

        Result<Wallpaper> result = service.upload(uploadWithTitle("New title"), imageFile());

        assertTrue(result.isSuccess());
        assertTrue(result.getMessage().contains("恢复"));
        verify(wallpaperMapper).restore(9L, 1L);
        verify(wallpaperMapper, never()).insert(any());
        verify(wallpaperMapper, never()).purge(anyLong(), anyLong());
    }

    @Test
    void activeDuplicateIsStillRejected() throws Exception {
        SekaiPictureWallpaperDO duplicate = new SekaiPictureWallpaperDO();
        duplicate.setId(9L);
        duplicate.setUserId(1L);
        duplicate.setTitle("Existing title");

        stubDecodeAndHash();
        when(wallpaperMapper.findHash(1L, "hash-1")).thenReturn(duplicate);

        Result<Wallpaper> result = service.upload(uploadWithTitle("Another title"), imageFile());

        assertFalse(result.isSuccess());
        assertTrue(result.getMessage().contains("已在图库中"));
        verify(wallpaperMapper, never()).restore(anyLong(), anyLong());
        verify(wallpaperMapper, never()).insert(any());
    }

    private void stubDecodeAndHash() throws Exception {
        when(storage.root()).thenReturn(tempDir);
        when(storage.decode(any(Path.class))).thenReturn(new ImageStorage.Decoded(
                new BufferedImage(40, 20, BufferedImage.TYPE_INT_RGB), "jpg"));
        when(storage.hash(any(Path.class))).thenReturn("hash-1");
        when(wallpaperMapper.listUnhashed(1L)).thenReturn(List.of());
    }

    private static Wallpaper uploadWithTitle(String title) {
        Wallpaper wallpaper = new Wallpaper();
        wallpaper.setUserId(1L);
        wallpaper.setTitle(title);
        wallpaper.setOriginal(true);
        return wallpaper;
    }

    private static MockMultipartFile imageFile() {
        return new MockMultipartFile("file", "wallpaper.jpg", "image/jpeg", new byte[]{1, 2, 3, 4});
    }
}
