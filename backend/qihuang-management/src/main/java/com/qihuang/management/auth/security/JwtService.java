package com.qihuang.management.auth.security;

import com.qihuang.common.exception.BusinessException;
import com.qihuang.common.exception.ErrorCode;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey key;
    private final long accessExpireSeconds;
    private final long refreshExpireSeconds;

    public JwtService(
            @Value("${qihuang.jwt.secret}") String secret,
            @Value("${qihuang.jwt.access-expire-seconds:7200}") long accessExpireSeconds,
            @Value("${qihuang.jwt.refresh-expire-seconds:604800}") long refreshExpireSeconds
    ) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET 长度至少需要 32 个字节");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.accessExpireSeconds = accessExpireSeconds;
        this.refreshExpireSeconds = refreshExpireSeconds;
    }

    public String createAccessToken(Long userId, String username, String role) {
        return createToken(userId, username, role, "access", accessExpireSeconds);
    }

    public String createRefreshToken(Long userId, String username, String role) {
        return createToken(userId, username, role, "refresh", refreshExpireSeconds);
    }

    public AuthUser parseAccessToken(String token) {
        return parseToken(token, "access");
    }

    public AuthUser parseRefreshToken(String token) {
        return parseToken(token, "refresh");
    }

    private String createToken(Long userId, String username, String role, String type, long expireSeconds) {
        Instant now = Instant.now();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(String.valueOf(userId))
                .claim("username", username)
                .claim("role", role)
                .claim("type", type)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(expireSeconds)))
                .signWith(key)
                .compact();
    }

    private AuthUser parseToken(String token, String expectedType) {
        Claims claims = parseClaims(token);
        String type = claims.get("type", String.class);
        if (!expectedType.equals(type)) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "token 类型不正确");
        }
        try {
            Long userId = Long.valueOf(claims.getSubject());
            String username = claims.get("username", String.class);
            String role = claims.get("role", String.class);
            return new AuthUser(userId, username, role);
        } catch (RuntimeException ex) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "token 内容不正确");
        }
    }

    private Claims parseClaims(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (JwtException | IllegalArgumentException ex) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "token 无效或已过期");
        }
    }

    public long accessExpireSeconds() {
        return accessExpireSeconds;
    }

    public long refreshExpireSeconds() {
        return refreshExpireSeconds;
    }
}
