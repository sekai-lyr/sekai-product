package com.sekai.dataobject.security;

import com.sekai.dataobject.dataobject.SekaiDataObjectUserDO;
import com.sekai.dataobject.mapper.SekaiDataObjectUserMapper;
import jakarta.annotation.Resource;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class SekaiUserDetailsService implements UserDetailsService {

    @Resource
    private SekaiDataObjectUserMapper userMapper;

    @Override
    public UserDetails loadUserByUsername(String loginName) throws UsernameNotFoundException {
        SekaiDataObjectUserDO userDO = userMapper.selectByLoginName(loginName);
        if (userDO == null) {
            throw new UsernameNotFoundException("用户名不存在，请先注册");
        }
        return new SekaiUserDetails(userDO.convertToUser());
    }
}
