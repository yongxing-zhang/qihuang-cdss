package com.qihuang.common.exception;

/**
 * 业务异常：用于抛出可预期的业务错误，由全局异常处理器转换成统一 Result。
 */
public class BusinessException extends RuntimeException {

    private final ErrorCode errorCode;

    // 使用错误码默认提示文案
    public BusinessException(ErrorCode errorCode) {
        super(errorCode.message());
        this.errorCode = errorCode;
    }

    // 使用错误码，但自定义更具体的提示文案
    public BusinessException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
