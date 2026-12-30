package com.qihuang.management.controller;

import com.qihuang.common.result.Result;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Tag(name = "健康检查", description = "服务健康状态检查")
@RestController
public class HealthController {

    @Operation(summary = "后端健康检查", description = "返回后端服务是否正常运行")
    @GetMapping("/health")
    public Result<Map<String, Object>> health() {
        return Result.ok(Map.of(
                "status", "ok",
                "service", "qihuang-management"
        ));
    }
}
