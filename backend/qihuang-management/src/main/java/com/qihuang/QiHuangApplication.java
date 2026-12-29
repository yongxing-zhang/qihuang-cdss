package com.qihuang;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * 岐黄智诊后端启动类。
 * 放在 com.qihuang 根包下，Spring Boot 会自动扫描 com.qihuang 下的所有组件。
 */
@SpringBootApplication
public class QiHuangApplication {

    public static void main(String[] args) {
        SpringApplication.run(QiHuangApplication.class, args);
    }
}
