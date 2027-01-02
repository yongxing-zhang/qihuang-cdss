package com.qihuang.management.auth.security;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.qihuang.entities.user.SysUser;
import com.qihuang.management.auth.mapper.SysUserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final SysUserMapper sysUserMapper;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        SysUser user = sysUserMapper.selectOne(
                Wrappers.<SysUser>lambdaQuery().eq(SysUser::getUsername, username)
        );
        if (user == null) {
            throw new UsernameNotFoundException("账号或密码错误");
        }
        return AuthUserPrincipal.from(user);
    }
}
