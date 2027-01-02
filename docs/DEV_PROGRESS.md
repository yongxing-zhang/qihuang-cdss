# 开发进度

> 本文件只记录“步骤、状态、验收标准、对应 commit”，用于随时查看当前开发进度；详细说明见 `docs/04-分模块开发思路指引.md`，各里程碑结束再更新根目录 `README.md`。

## 当前状态

- **当前里程碑**：M1 工程骨架（已完成）
- **当前步骤**：M2 认证 + 患者 + 接诊（待开始）
- **最近完成**：1-7 M1 收尾：全链路自查、更新 README、打 tag `v0.1`
- **M1 状态**：已完成（7 / 7）

## 总里程碑

| 里程碑 | 内容 | 状态 |
|---|---|---|
| M1 | 工程骨架：三端骨架、最小基础设施、登录闭环 | ✅ 已完成 |
| M2 | 认证 + 患者 + 接诊 | 待开始 |
| M3 | 辨证链路（RAG + LangGraph + SSE） | 待开始 |
| M4 | 方剂推荐 | 待开始 |
| M5 | 审方 + 处方流转 | 待开始 |
| M6 | 医案 + 知识库 + 审计 | 待开始 |
| M7 | 评测 + 观测 + 优化 | 待开始 |

## M1 步骤总览

| 步骤 | 做什么 | 状态 | 完成后的验收标准 | 建议 commit 信息 |
|---|---|---|---|---|
| 1-1 | 后端 Spring Boot 多模块骨架 + 健康检查 | ✅ 已完成 | Maven 多模块 `BUILD SUCCESS`；`GET /api/v1/health` 返回 `code: 0`、`status: ok` | `feat(backend): initialize Spring Boot multi-module skeleton` |
| 1-2 | 后端接口文档（springdoc Swagger UI）+ 统一异常处理 + 分页基础结构 | ✅ 已完成 | `/api/v1/swagger-ui/index.html` 可打开；`/api/v1/v3/api-docs` 可导入 Apifox；异常返回统一 `Result` | `feat(backend): add OpenAPI docs and global exception handling` |
| 1-3 | Python Agent FastAPI 骨架 | ✅ 已完成 | `agent/app/main.py` 可启动；`GET /internal/health` 返回 `status: ok`；`/docs` 与 `/openapi.json` 可访问 | `feat(agent): initialize FastAPI service skeleton` |
| 1-4 | M1 最小基础设施（MySQL + Redis）并接入配置 | ✅ 已完成 | 虚拟机 Docker Compose 启动 MySQL（宿主机 3307→3306）和 Redis（6379），`/api/v1/actuator/health` 中 `db`、`redis` 均为 `UP` | `chore(deploy): add minimal MySQL and Redis dev environment` |
| 1-5 | 后端最小认证闭环 | ✅ 已完成 | `login`、`refresh`、`me`、`logout` 可调用；返回双 token；带 token 调 `me` 成功；错误 token 返回 `40100`；停用账号返回 `40302`；`/actuator/health` 中 `db`、`redis` 均为 `UP` | `feat(auth): implement JWT authentication with MyBatis-Plus and Spring Security` |
| 1-6 | 前端登录页与后端认证联调 | ✅ 已完成 | 浏览器能用测试账号登录进入首页；刷新可恢复登录态；accessToken 失效自动 refresh 并重放原请求；退出登录清除本地登录态；请求失败有统一提示 | `feat(frontend): connect login flow with backend auth` |
| 1-7 | M1 收尾：全链路自查、更新 README、打 tag | ✅ 已完成 | 三端可启动；健康检查与登录验证通过；README 更新为 M1 已完成；tag `v0.1` | `docs(readme): update M1 progress` + tag `v0.1` |

## M1 备注

- 1-4 采用虚拟机 Docker Compose（`deploy/docker-compose.yml`）运行 MySQL 8.0 + Redis 7.2，MySQL 映射宿主机 3307 避开虚拟机自带 MySQL 的 3306；Windows 本机 IDEA 通过环境变量 `DB_HOST` / `DB_PORT` / `REDIS_HOST` / `REDIS_PASSWORD` 等连接虚拟机（`192.168.150.101`）。
- 后端配置已改为环境变量注入（`application.yml` 不保存密码），IDEA `QiHuangApplication` 运行配置中需要保留 `DB_*`、`REDIS_*` 环境变量。
- M1 基础设施保持最小化，只先接 MySQL、Redis；ES、RabbitMQ、Milvus、XXL-Job、Langfuse 等后续里程碑按需加入。
- 1-2 接口文档使用 springdoc 官方 Swagger UI，未使用上游 Knife4j 4.5.0（它与 Spring Boot 3.4+ 不兼容）；OpenAPI JSON 地址保持 `/api/v1/v3/api-docs`，可直接导入 Apifox。
- 1-5 认证链路采用按功能分包（`management/auth/{controller,dto,service,mapper,security}`）：MyBatis-Plus 查询 `sys_user`，Spring Security 6 负责认证过滤器链，JWT 签发双 token（access 2h / refresh 7d），Redis 以 `auth:token:{userId}` 保存 refreshToken 并支撑刷新轮换和登出失效；密码使用 BCrypt 哈希，接口 DTO 不返回密码，手机号脱敏；Lombok 用于实体 getter/setter 和构造器注入。
- 1-6 前端开发环境通过 Vite 代理 `/api` → 本机 Java 8080；`utils/request.ts` 对 HTTP 401 + `code=40100` 做单飞 refresh 并重放一次请求；`stores/auth.ts` + 路由守卫在刷新页面后通过 `/auth/me` 恢复登录态；登录页支持记住账号；`/dashboard/summary` 尚未实现时首页静默降级为空数据。
- 1-7 全链路自查：后端 `/api/v1/health` 返回 `code=0`、Actuator 中 `db`/`redis` 均为 `UP`，`doctor01` 登录、`/auth/me`、登出正常；Agent 以 `uvicorn app.main:app` 启动后 `/internal/health` 返回 `status=ok`；前端 Vite `/login` 与 `/api/v1/health` 代理正常，`npm run build` 通过；根 README 与部署 README 更新为 M1/v0.1 状态。

## 进展记录

- **2026-12-29**：完成 1-1，搭建 `qihuang-backend` 父工程和 `qihuang-common` / `qihuang-entities` / `qihuang-management` 三个子模块，实现 `/api/v1/health` 健康检查，Maven 构建成功并推送 GitHub（`99e7b14`）。
- **2026-12-30**：完成 1-2，接入 springdoc OpenAPI 文档（Swagger UI），新增 `PageBean`、`ErrorCode`、`BusinessException` 和 `GlobalExceptionHandler`，404 等异常统一返回 `Result`，已提交并推送 GitHub（`aa68c6d`）。
- **2027-01-01**：完成 1-3，搭建 FastAPI Agent 骨架，实现 `GET /internal/health`、`/docs` 与 `/openapi.json`，配置 `pydantic-settings` 与统一日志，已提交并推送 GitHub（`5c6397c`）。
- **2027-01-01**：完成 1-4，虚拟机 Docker Compose 启动 MySQL 8.0（3307→3306）与 Redis 7.2（6379），后端新增 JDBC、MySQL 驱动、Redis 依赖并改为环境变量注入；`/api/v1/actuator/health` 验证 `db`、`redis` 均为 `UP`（`70917c1`）。
- **2027-01-02**：完成 1-5，后端认证改为 MyBatis-Plus + Spring Security 6 + JWT + Redis + Lombok，实现 `login`、`refresh`、`me`、`logout` 闭环；验证登录双 token、刷新轮换、登出失效、错误/停用账号错误码、OpenAPI Bearer 认证及 Actuator 健康检查；已提交（`8d51464`）。
- **2027-01-02**：完成 1-6，前端登录页与后端认证联调：接入统一错误处理、40100 单飞刷新并重放、刷新页面通过 `/auth/me` 恢复登录态、记住账号、退出登录清理；浏览器验证登录、错误密码、刷新恢复、accessToken 失效自动刷新、登出及未登录路由拦截；`vue-tsc` 与 `npm run build` 通过；已提交（`eb75be9`）。
- **2027-01-02**：完成 1-7，M1 收尾：三端自查通过（后端健康检查、Actuator、登录/当前用户/登出；Agent `/internal/health`；前端登录页、Vite 代理与生产构建），更新根 README 与 `deploy/README.md`，清理 Agent 重复 import；已提交并打里程碑 tag `v0.1`。
