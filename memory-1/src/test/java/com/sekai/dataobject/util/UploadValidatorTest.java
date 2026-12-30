package com.sekai.dataobject.util;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

class UploadValidatorTest {

    @Test
    void acceptsValidPng() {
        byte[] content = new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
        MockMultipartFile file = new MockMultipartFile("imageFile", "cover.png", "image/png", content);

        assertThat(UploadValidator.validateImage(file)).isNull();
    }

    @Test
    void rejectsWrongExtensionAndMismatchedContent() {
        MockMultipartFile textFile = new MockMultipartFile("imageFile", "note.txt", "text/plain", "hello".getBytes());
        assertThat(UploadValidator.validateImage(textFile)).contains("仅支持");

        MockMultipartFile fakePng = new MockMultipartFile("imageFile", "fake.png", "image/png", "not-a-png".getBytes());
        assertThat(UploadValidator.validateImage(fakePng)).contains("不匹配");
    }

    @Test
    void rejectsOversizedImage() {
        byte[] content = Arrays.copyOf(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}, (int) UploadValidator.MAX_IMAGE_BYTES + 1);
        MockMultipartFile file = new MockMultipartFile("imageFile", "big.jpg", "image/jpeg", content);

        assertThat(UploadValidator.validateImage(file)).contains("10MB");
    }

    @Test
    void validatesAudioMimeAndExtension() {
        MockMultipartFile valid = new MockMultipartFile("audioFile", "line.mp3", "audio/mpeg", new byte[]{1, 2, 3});
        assertThat(UploadValidator.validateAudio(valid)).isNull();

        MockMultipartFile invalid = new MockMultipartFile("audioFile", "line.exe", "application/octet-stream", new byte[]{1});
        assertThat(UploadValidator.validateAudio(invalid)).contains("仅支持");
    }
}
