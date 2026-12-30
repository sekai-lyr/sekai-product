package com.sekai.picture.service.impl;

import com.sekai.picture.dataobject.SekaiPictureUserDO;
import com.sekai.picture.mapper.SekaiPictureUserMapper;
import com.sekai.picture.model.Result;
import com.sekai.picture.model.User;
import com.sekai.picture.util.PasswordHashUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private SekaiPictureUserMapper userMapper;

    @InjectMocks
    private UserServiceImpl service;

    @Test
    void registerStoresBcryptHash() {
        User input = new User();
        input.setUserName("alice");
        input.setPassword("secret123");
        when(userMapper.selectByUserName("alice")).thenReturn(null);
        when(userMapper.insert(any(SekaiPictureUserDO.class))).thenAnswer(invocation -> {
            SekaiPictureUserDO stored = invocation.getArgument(0);
            stored.setId(1L);
            return 1;
        });
        SekaiPictureUserDO stored = storedUser(1L, "alice", PasswordHashUtil.hash("secret123"));
        when(userMapper.selectByPrimaryKey(1L)).thenReturn(stored);

        Result<User> result = service.register(input);

        assertTrue(result.isSuccess());
        ArgumentCaptor<SekaiPictureUserDO> captor = ArgumentCaptor.forClass(SekaiPictureUserDO.class);
        verify(userMapper).insert(captor.capture());
        String persisted = captor.getValue().getPassword();
        assertNotEquals("secret123", persisted);
        assertTrue(PasswordHashUtil.matches("secret123", persisted));
        assertFalse(PasswordHashUtil.needsUpgrade(persisted));
    }

    @Test
    void registerRejectsShortPassword() {
        User input = new User();
        input.setUserName("alice");
        input.setPassword("12345");

        Result<User> result = service.register(input);

        assertFalse(result.isSuccess());
        verifyNoInteractions(userMapper);
    }

    @Test
    void loginUpgradesLegacySha256ToBcrypt() {
        SekaiPictureUserDO stored = storedUser(2L, "alice", legacySha256("secret123"));
        when(userMapper.selectByLoginName("alice")).thenReturn(stored);

        Result<User> result = service.login("alice", "secret123");

        assertTrue(result.isSuccess());
        ArgumentCaptor<SekaiPictureUserDO> captor = ArgumentCaptor.forClass(SekaiPictureUserDO.class);
        verify(userMapper).updateByPrimaryKeySelective(captor.capture());
        String upgraded = captor.getValue().getPassword();
        assertTrue(upgraded.startsWith("$2"));
        assertTrue(PasswordHashUtil.matches("secret123", upgraded));
    }

    @Test
    void loginWithBcryptDoesNotRewritePassword() {
        SekaiPictureUserDO stored = storedUser(3L, "alice", PasswordHashUtil.hash("secret123"));
        when(userMapper.selectByLoginName("alice")).thenReturn(stored);

        Result<User> result = service.login("alice", "secret123");

        assertTrue(result.isSuccess());
        verify(userMapper, never()).updateByPrimaryKeySelective(any());
    }

    @Test
    void loginWithWrongPasswordFails() {
        SekaiPictureUserDO stored = storedUser(4L, "alice", PasswordHashUtil.hash("secret123"));
        when(userMapper.selectByLoginName("alice")).thenReturn(stored);

        Result<User> result = service.login("alice", "wrong-password");

        assertFalse(result.isSuccess());
        verify(userMapper, never()).updateByPrimaryKeySelective(any());
    }

    private static SekaiPictureUserDO storedUser(Long id, String userName, String password) {
        SekaiPictureUserDO user = new SekaiPictureUserDO();
        user.setId(id);
        user.setUserName(userName);
        user.setNickName(userName);
        user.setPassword(password);
        return user;
    }

    private static String legacySha256(String rawPassword) {
        byte[] salt = new byte[]{9, 8, 7, 6};
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            digest.update(salt);
            byte[] hash = digest.digest(rawPassword.getBytes(StandardCharsets.UTF_8));
            return "sha256$" + Base64.getEncoder().encodeToString(salt)
                    + "$" + Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
