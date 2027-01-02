package com.qihuang.management.auth.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
public class AuthSessionStore {

    private static final String KEY_PREFIX = "auth:token:";

    private final StringRedisTemplate redisTemplate;

    public void saveRefreshToken(Long userId, String refreshToken, Duration ttl) {
        redisTemplate.opsForValue().set(KEY_PREFIX + userId, refreshToken, ttl);
    }

    public String getRefreshToken(Long userId) {
        return redisTemplate.opsForValue().get(KEY_PREFIX + userId);
    }

    public boolean hasSession(Long userId) {
        return Boolean.TRUE.equals(redisTemplate.hasKey(KEY_PREFIX + userId));
    }

    public void removeSession(Long userId) {
        redisTemplate.delete(KEY_PREFIX + userId);
    }
}
