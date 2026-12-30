package com.sekai.dataobject.security;

import com.sekai.dataobject.dataobject.SekaiDataObjectUserDO;
import com.sekai.dataobject.mapper.SekaiDataObjectUserMapper;
import jakarta.annotation.Resource;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsPasswordService;
import org.springframework.stereotype.Service;

@Service
public class SekaiUserDetailsPasswordService implements UserDetailsPasswordService {

    @Resource
    private SekaiDataObjectUserMapper userMapper;

    @Override
    public UserDetails updatePassword(UserDetails user, String newPassword) {
        SekaiDataObjectUserDO userDO = userMapper.selectByUserName(user.getUsername());
        if (userDO == null) {
            return user;
        }
        userDO.setPassword(newPassword);
        userMapper.updateByPrimaryKeySelective(userDO);
        SekaiDataObjectUserDO updated = userMapper.selectByPrimaryKey(userDO.getId());
        return new SekaiUserDetails(updated.convertToUser());
    }
}
