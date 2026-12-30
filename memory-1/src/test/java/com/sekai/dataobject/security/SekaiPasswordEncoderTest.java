package com.sekai.dataobject.security;

import com.sekai.dataobject.util.PasswordHashUtil;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SekaiPasswordEncoderTest {

    private final SekaiPasswordEncoder encoder = new SekaiPasswordEncoder();

    @Test
    void newPasswordUsesBcrypt() {
        String hash = encoder.encode("sekai123");

        assertThat(hash).startsWith("$2");
        assertThat(encoder.matches("sekai123", hash)).isTrue();
        assertThat(encoder.matches("wrong-password", hash)).isFalse();
        assertThat(encoder.upgradeEncoding(hash)).isFalse();
    }

    @Test
    void legacySha256PasswordStillMatchesAndNeedsUpgrade() {
        String legacy = PasswordHashUtil.hash("legacy-password");

        assertThat(encoder.matches("legacy-password", legacy)).isTrue();
        assertThat(encoder.matches("other", legacy)).isFalse();
        assertThat(encoder.upgradeEncoding(legacy)).isTrue();
    }
}
