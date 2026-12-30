package com.sekai.sekai_form.service;

/** Turns text into playable speech audio bytes. */
public interface TtsService {
    byte[] synthesize(String text) throws Exception;

    /** Raised when no real speech synthesis provider is configured. */
    final class UnavailableException extends RuntimeException {
        public UnavailableException(String message) { super(message); }
    }
}
