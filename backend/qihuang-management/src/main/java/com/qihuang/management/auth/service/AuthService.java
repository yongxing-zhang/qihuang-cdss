package com.qihuang.management.auth.service;

import com.qihuang.common.exception.BusinessException;
import com.qihuang.common.exception.ErrorCode;
import com.qihuang.entities.user.SysUser;
import com.qihuang.management.auth.dto.AuthDtos;
import com.qihuang.management.auth.mapper.SysUserMapper;
import com.qihuang.management.auth.security.AuthUser;
import com.qihuang.management.auth.security.AuthUserPrincipal;
import com.qihuang.management.auth.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final SysUserMapper sysUserMapper;
    private final JwtService jwtService;
    private final AuthSessionStore sessionStore;

    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username(), request.password()));
        } catch (DisabledException ex) {
            throw new BusinessException(ErrorCode.ACCOUNT_DISABLED, "账号已停用");
        } catch (AuthenticationException ex) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "账号或密码错误");
        }

        AuthUserPrincipal user = (AuthUserPrincipal) authentication.getPrincipal();
        String accessToken = jwtService.createAccessToken(user.getId(), user.getUsername(), user.getRole());
        String refreshToken = jwtService.createRefreshToken(user.getId(), user.getUsername(), user.getRole());
        sessionStore.saveRefreshToken(user.getId(), refreshToken,
                Duration.ofSeconds(jwtService.refreshExpireSeconds()));

        return new AuthDtos.LoginResponse(
                accessToken,
                refreshToken,
                jwtService.accessExpireSeconds(),
                AuthDtos.UserDTO.from(user)
        );
    }

    public AuthDtos.TokenResponse refresh(String refreshToken) {
        AuthUser tokenUser = jwtService.parseRefreshToken(refreshToken);
        String storedToken = sessionStore.getRefreshToken(tokenUser.id());
        if (storedToken == null || !storedToken.equals(refreshToken)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "刷新令牌无效或已过期");
        }

        SysUser user = sysUserMapper.selectById(tokenUser.id());
        if (user == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "用户不存在");
        }
        if (!user.isEnabled()) {
            throw new BusinessException(ErrorCode.ACCOUNT_DISABLED, "账号已停用");
        }

        String accessToken = jwtService.createAccessToken(user.getId(), user.getUsername(), user.getRole());
        String newRefreshToken = jwtService.createRefreshToken(user.getId(), user.getUsername(), user.getRole());
        sessionStore.saveRefreshToken(user.getId(), newRefreshToken,
                Duration.ofSeconds(jwtService.refreshExpireSeconds()));

        return new AuthDtos.TokenResponse(accessToken, newRefreshToken, jwtService.accessExpireSeconds());
    }

    public AuthDtos.UserDTO me(Long userId) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "用户不存在");
        }
        if (!user.isEnabled()) {
            throw new BusinessException(ErrorCode.ACCOUNT_DISABLED, "账号已停用");
        }
        return AuthDtos.UserDTO.from(user);
    }

    public void logout(Long userId) {
        sessionStore.removeSession(userId);
    }
}
