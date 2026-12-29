package com.qihuang.common.result;

import java.util.UUID;

/**
 * 统一接口返回结构，对应接口文档 1.2 节：
 * { code, message, data, traceId, timestamp }
 */
public record Result<T>(int code, String message, T data, String traceId, long timestamp) {

    // 成功返回：code 固定为 0，traceId 用 UUID 生成，timestamp 用当前毫秒时间
    public static <T> Result<T> ok(T data) {
        return new Result<>(0, "success", data, UUID.randomUUID().toString(), System.currentTimeMillis());
    }

    // 失败返回：传入业务错误码和提示信息，data 为空
    public static <T> Result<T> error(int code, String message) {
        return new Result<>(code, message, null, UUID.randomUUID().toString(), System.currentTimeMillis());
    }
}
