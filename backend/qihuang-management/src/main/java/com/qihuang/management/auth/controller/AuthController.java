package com.qihuang.management.auth.controller;

import com.qihuang.common.result.Result;
import com.qihuang.management.auth.dto.AuthDtos;
import com.qihuang.management.auth.security.AuthUser;
import com.qihuang.management.auth.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "认证", description = "登录、刷新令牌、当前用户、登出")
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "登录")
    @PostMapping("/login")
    public Result<AuthDtos.LoginResponse> login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return Result.ok(authService.login(request));
    }

    @Operation(summary = "刷新令牌")
    @PostMapping("/refresh")
    public Result<AuthDtos.TokenResponse> refresh(@Valid @RequestBody AuthDtos.RefreshRequest request) {
        return Result.ok(authService.refresh(request.refreshToken()));
    }

    @Operation(summary = "当前登录用户")
    @SecurityRequirement(name = "bearerAuth")
    @GetMapping("/me")
    public Result<AuthDtos.UserDTO> me(@AuthenticationPrincipal AuthUser user) {
        return Result.ok(authService.me(user.id()));
    }

    @Operation(summary = "登出")
    @SecurityRequirement(name = "bearerAuth")
    @PostMapping("/logout")
    public Result<Void> logout(@AuthenticationPrincipal AuthUser user) {
        authService.logout(user.id());
        return Result.ok(null);
    }
}
