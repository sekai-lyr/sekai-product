package com.sekai.dataobject.control;

import com.sekai.dataobject.model.User;
import com.sekai.dataobject.security.SekaiUserDetails;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ModelAttribute;

@ControllerAdvice
public class GlobalModelAttributes {

    @ModelAttribute("loginUser")
    public User loginUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null
                && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof SekaiUserDetails details) {
            User source = details.getUser();
            User user = new User();
            user.setId(source.getId());
            user.setUserName(source.getUserName());
            user.setNickName(source.getNickName());
            user.setAvatar(source.getAvatar());
            user.setCreateTime(source.getCreateTime());
            return user;
        }
        return null;
    }
}
