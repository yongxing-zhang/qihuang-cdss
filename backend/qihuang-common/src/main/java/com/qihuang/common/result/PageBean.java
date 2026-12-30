package com.qihuang.common.result;

import java.util.List;

/**
 * 统一分页返回结构，对应接口文档的 { "total": ..., "list": [...] }。
 */
public record PageBean<T>(long total, List<T> list) {

    // 分页工厂方法：list 为 null 时返回空列表，避免前端拿到 null
    public static <T> PageBean<T> of(long total, List<T> list) {
        return new PageBean<>(total, list == null ? List.of() : list);
    }
}
