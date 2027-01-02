package com.qihuang.common.exception;

/**
 * 业务错误码枚举，对应接口文档 1.6 错误码表。
 * 每个错误码包含：业务 code、默认提示 message、对应 HTTP 状态码。
 */
public enum ErrorCode {

    BAD_REQUEST(40000, "参数校验失败", 400),
    UNAUTHORIZED(40100, "未登录或登录已过期", 401),
    FORBIDDEN(40300, "无权限", 403),
    ACCOUNT_DISABLED(40302, "账号已停用", 403),
    NOT_FOUND(40400, "资源不存在", 404),
    METHOD_NOT_ALLOWED(40500, "请求方法不支持", 405),
    CONFLICT(40900, "状态冲突", 409),
    TOO_MANY_REQUESTS(42900, "请求过于频繁", 429),
    SYSTEM_ERROR(50000, "系统异常", 500),
    AI_UNAVAILABLE(50010, "AI 服务不可用", 503),
    AI_TIMEOUT(50011, "AI 调用超时", 504),
    REVIEW_BLOCKED(60001, "审方未通过", 200);

    private final int code;
    private final String message;
    private final int httpStatus;

    ErrorCode(int code, String message, int httpStatus) {
        this.code = code;
        this.message = message;
        this.httpStatus = httpStatus;
    }

    public int code() {
        return code;
    }

    public String message() {
        return message;
    }

    public int httpStatus() {
        return httpStatus;
    }
}
