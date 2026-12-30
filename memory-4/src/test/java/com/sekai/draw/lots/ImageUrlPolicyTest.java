package com.sekai.draw.lots;

import com.sekai.draw.lots.util.ImageUrlPolicy;
import org.junit.jupiter.api.Test;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.*;

class ImageUrlPolicyTest {

    @Test
    void allowsKnownHttpsHosts() {
        assertTrue(ImageUrlPolicy.isAllowed(URI.create("https://myanimelist.net/images/characters/9/310307.jpg")));
        assertTrue(ImageUrlPolicy.isAllowed(URI.create("https://cdn.myanimelist.net/images/characters/2/241413.jpg")));
        assertTrue(ImageUrlPolicy.isAllowed(URI.create("https://images.unsplash.com/photo-123")));
    }

    @Test
    void rejectsUnsafeUrls() {
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("http://myanimelist.net/a.jpg")));
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("https://evil.example/a.jpg")));
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("https://myanimelist.net.evil.example/a.jpg")));
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("https://myanimelist.net:8443/a.jpg")));
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("https://user:pass@myanimelist.net/a.jpg")));
        assertFalse(ImageUrlPolicy.isAllowed(URI.create("file:///etc/passwd")));
    }

    @Test
    void validateRejectsBlankOnlyByReturningNullAndThrowsForUnsafeHosts() {
        assertNull(ImageUrlPolicy.validate("  "));
        assertThrows(IllegalArgumentException.class,
                () -> ImageUrlPolicy.validate("https://evil.example/a.jpg"));
        assertEquals("https://myanimelist.net/a.jpg",
                ImageUrlPolicy.validate("https://myanimelist.net/a.jpg").toString());
    }
}
