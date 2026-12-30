package com.sekai.dataobject.security;

import com.sekai.dataobject.util.PasswordHashUtil;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * 新口令统一使用 BCrypt；同时兼容历史 sha256$salt$digest 与早期明文口令。
 * 历史口令在成功登录后由 UserDetailsPasswordService 自动升级为 BCrypt。
 */
public class SekaiPasswordEncoder implements PasswordEncoder {

    private static final String BCRYPT_PREFIX = "$2";

    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    @Override
    public String encode(CharSequence rawPassword) {
        return bcrypt.encode(rawPassword);
    }

    @Override
    public boolean matches(CharSequence rawPassword, String encodedPassword) {
        if (rawPassword == null || encodedPassword == null) {
            return false;
        }
        if (encodedPassword.startsWith(BCRYPT_PREFIX)) {
            return bcrypt.matches(rawPassword, encodedPassword);
        }
        if (encodedPassword.startsWith("sha256$")) {
            return PasswordHashUtil.matches(rawPassword.toString(), encodedPassword);
        }
        return MessageDigest.isEqual(
                rawPassword.toString().getBytes(StandardCharsets.UTF_8),
                encodedPassword.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public boolean upgradeEncoding(String encodedPassword) {
        return encodedPassword == null || !encodedPassword.startsWith(BCRYPT_PREFIX);
    }
}
