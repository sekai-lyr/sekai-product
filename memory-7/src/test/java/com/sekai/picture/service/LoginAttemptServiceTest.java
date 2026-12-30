package com.sekai.picture.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LoginAttemptServiceTest {

    @Test
    void blocksAfterTooManyFailuresAndAllowsReset() {
        LoginAttemptService service = new LoginAttemptService();
        String key = "127.0.0.1|alice";

        for (int i = 0; i < service.maxFailures() - 1; i++) {
            service.recordFailure(key);
            assertFalse(service.isBlocked(key), "must not block before the limit");
        }
        service.recordFailure(key);
        assertTrue(service.isBlocked(key));

        service.reset(key);
        assertFalse(service.isBlocked(key));
    }

    @Test
    void failuresAreIsolatedPerKey() {
        LoginAttemptService service = new LoginAttemptService();
        for (int i = 0; i < service.maxFailures(); i++) {
            service.recordFailure("127.0.0.1|alice");
        }

        assertTrue(service.isBlocked("127.0.0.1|alice"));
        assertFalse(service.isBlocked("127.0.0.1|bob"));
    }
}
