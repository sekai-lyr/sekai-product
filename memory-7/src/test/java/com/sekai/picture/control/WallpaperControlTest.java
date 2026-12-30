package com.sekai.picture.control;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class WallpaperControlTest {

    @Test
    void keepsAllowedHomeQuery() {
        String target = "/home?keyword=abc&categoryId=2&sort=latest&page=3";
        assertEquals(target, WallpaperControl.safeReturn(target));
    }

    @Test
    void defaultsForMissingOrExternalTargets() {
        assertEquals("/home", WallpaperControl.safeReturn(null));
        assertEquals("/home", WallpaperControl.safeReturn(""));
        assertEquals("/home", WallpaperControl.safeReturn("https://evil.example/steal"));
        assertEquals("/home", WallpaperControl.safeReturn("//evil.example/path"));
        assertEquals("/home", WallpaperControl.safeReturn("/dashboard"));
    }

    @Test
    void rejectsUnexpectedQueryParametersAndFragments() {
        assertEquals("/home", WallpaperControl.safeReturn("/home?redirect=https://evil.example"));
        assertEquals("/home", WallpaperControl.safeReturn("/home?keyword=abc#fragment"));
        assertEquals("/home", WallpaperControl.safeReturn("/home?keyword=abc\r\nSet-Cookie: x"));
    }

    @Test
    void rejectsOverlongTargets() {
        assertEquals("/home", WallpaperControl.safeReturn("/home?keyword=" + "a".repeat(3000)));
    }
}
