package com.sekai.sekai_form.service;

import com.sekai.sekai_form.agent.AgentAttachment;

/** Translates an uploaded audio attachment into text. */
public interface AsrService {
    String transcribe(AgentAttachment audio) throws Exception;

    /** Raised when no real speech recognition provider is configured. */
    final class UnavailableException extends RuntimeException {
        public UnavailableException(String message) { super(message); }
    }
}
