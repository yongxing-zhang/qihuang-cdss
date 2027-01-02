package com.qihuang.management.auth.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.qihuang.entities.user.SysUser;
import com.qihuang.management.auth.security.AuthUserPrincipal;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "用户名不能为空") String username,
            @NotBlank(message = "密码不能为空") String password
    ) {
    }

    public record RefreshRequest(
            @NotBlank(message = "refreshToken 不能为空") String refreshToken
    ) {
    }

    public record UserDTO(
            Long id,
            String username,
            String realName,
            String role,
            String phone,
            Integer status,
            @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss") LocalDateTime createdAt
    ) {
        public static UserDTO from(SysUser user) {
            return of(user.getId(), user.getUsername(), user.getRealName(), user.getRole(),
                    user.getPhone(), user.getStatus(), user.getCreatedAt());
        }

        public static UserDTO from(AuthUserPrincipal principal) {
            return of(principal.getId(), principal.getUsername(), principal.getRealName(),
                    principal.getRole(), principal.getPhone(), principal.getStatus(), principal.getCreatedAt());
        }

        private static UserDTO of(Long id, String username, String realName, String role,
                                  String phone, Integer status, LocalDateTime createdAt) {
            return new UserDTO(id, username, realName, role, maskPhone(phone), status, createdAt);
        }

        private static String maskPhone(String phone) {
            if (phone == null || phone.length() < 11) {
                return phone;
            }
            return phone.substring(0, 3) + "****" + phone.substring(phone.length() - 4);
        }
    }

    public record LoginResponse(
            String accessToken,
            String refreshToken,
            long expiresIn,
            UserDTO user
    ) {
    }

    public record TokenResponse(
            String accessToken,
            String refreshToken,
            long expiresIn
    ) {
    }
}
