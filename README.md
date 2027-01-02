# 岐黄智诊（QiHuang CDSS）

> 面向基层中医馆/诊所的 **中医临床辅助决策系统（TCM CDSS）**：医生录入四诊信息后，系统以「辨证 → 选方 → 审方」智能体工作流给出**可溯源**的辅助建议；处方经「硬规则 + 大模型」双通道审方后流转至药师人工审核，全程医生终审、操作留痕、可审计。

**开发状态：M1 工程骨架已完成（v0.1）。** 本文档描述项目目标和当前进度；标注为“规划中”的能力尚未实现，路线图只勾选已经验证通过的内容。

**定位声明**：本项目为 AI **辅助**决策工具，不替代医生诊断；所有 AI 建议必须经医生确认与药师审核方可生效。

---

## 当前进度

> 最近更新：2027-01-02

| 模块 | 当前状态 | 说明 |
|---|---|---|
| 项目文档 | 已完成 | 立项、技术方案、接口文档、开发指引、面试题库已整理到 `docs/` |
| 前端 | 登录联调完成 | Vue 3 + TypeScript 工程、登录页、认证状态管理、统一请求拦截、token 自动刷新已接通；其余业务页面为骨架，待 M2+ 接入后端接口 |
| Java 后端 | M1 已完成 | Java 21 + Spring Boot 多模块骨架、健康检查、springdoc Swagger、统一异常处理、MyBatis-Plus、Spring Security 6 + JWT + Redis 认证闭环（login / refresh / me / logout） |
| Python Agent | 骨架已完成 | FastAPI 服务、`GET /internal/health`、`/docs` 可访问；RAG 与辨证工作流在 M3+ 接入 |
| 部署编排 | 最小基础设施已完成 | Docker Compose 运行 MySQL 8.0（宿主机 3307）和 Redis 7.2（6379）；其余中间件后续按里程碑按需加入 |
| 核心 AI 链路 | 未开始 | 典籍 RAG、辨证、选方、双通道审方属于 M3–M5 |

## 项目简介（目标）

基层中医馆普遍面临中医师辨证经验不足、中药配伍禁忌审方依赖个人经验、病历结构化程度低等问题。岐黄智诊希望把“辨证 → 选方 → 审方”的过程工程化：

- **辨证有依据**：结合中医典籍知识库进行 RAG 检索，输出证型、证候依据、置信度与典籍原文引用
- **选方有出处**：结合方剂/中药库与证型关系，给出主方、加减、剂量和煎服法建议
- **审方有兜底**：Java 侧确定性硬规则负责拦截十八反、十九畏、剂量和妊娠禁忌，LLM 软审方补充语义风险提示
- **全过程可追溯**：AI 建议、医生确认/改判、药师审核和处方流转均留痕，可回溯到模型、提示词与检索配置

## 核心功能（规划中）

```
四诊信息录入 → AI 辨证（证型 + 依据 + 典籍引用）→ 方剂推荐
    → 采纳生成处方 → 双通道审方 → 药师人工审核 → 发药流转
    → 医案沉淀 / 随访管理 / 全链路审计
```

- **智能辨证**：LangGraph 工作流（急重症护栏 → 查询改写 → 双路检索 → 流式生成 → 结构化校验），SSE 流式展示过程与结果
- **方剂推荐**：向量检索 + 知识图谱一跳扩展，支持人工编辑
- **双通道审方**：Java 硬规则引擎 + LLM 软审方，模型故障时硬规则仍可独立工作
- **处方流转**：草稿 → 提交 → 待审核 → 通过/驳回 → 发药，状态机 + 分布式锁保证并发正确
- **评测与观测**：自建标注测试集回归、Langfuse 全链路追踪、模型路由与语义缓存降本

## 系统架构（目标架构，尚未全部实现）

```
┌──────────────────────────────┐
│ 前端：Vue3 + TypeScript       │  医生工作站 / 药师审核台 / 管理后台
│ Element Plus + Pinia + Vite  │
└──────────────┬───────────────┘
               │ HTTPS：REST(JSON) + SSE(辨证流式)
┌──────────────▼─────────────────────────────────────┐
│ Java 21 · Spring Boot 3.4（8080）                   │
│ 认证授权(RBAC+JWT) · 患者/接诊/处方状态机             │
│ 审方硬规则引擎 · 审计日志 · RabbitMQ 消费者 · XXL-Job │
└───────┬───────────────────────────────┬────────────┘
        │                               │ HTTP/SSE（内网，鉴权）
┌───────▼────────────┐   ┌──────────────▼──────────────────────┐
│ MySQL 8   业务库    │   │ Python 3.12 · FastAPI（8000）         │
│ Redis 7   缓存/锁   │   │ LangGraph 编排：护栏→改写→检索→生成→   │
│ Elasticsearch 8    │   │ 校验→确认；RAG：解析→父子块→混合召回   │
│ RabbitMQ 3.x       │   │ →重排→典籍溯源；语义缓存；评测          │
└────────────────────┘   └──────┬──────────────────┬─────────────┘
                     ┌──────────▼────────┐  ┌──────▼─────────────┐
                     │ PostgreSQL 16     │  │ Milvus 2.x         │
                     │ 会话/父块/评测     │  │ 子块向量+BM25       │
                     └───────────────────┘  └────────────────────┘
                     Langfuse（可观测）· Ollama / OpenAI 兼容 API（模型）
```

## 技术栈

| 层 | M1 已接入 | 后续里程碑规划 |
|---|---|---|
| 前端 | Vue 3、TypeScript、Vite、Element Plus、Pinia、Vue Router、axios、@microsoft/fetch-event-source、ECharts | 各业务页面接入 M2+ 接口 |
| 后端 | Java 21、Spring Boot 3.4、Spring Security 6、JWT（JJWT）、MyBatis-Plus 3.5.9、MySQL 8、Redis 7、springdoc OpenAPI、Lombok | RabbitMQ、Elasticsearch、XXL-Job、Redisson 等按里程碑接入 |
| Agent | Python 3.12、FastAPI、uvicorn、pydantic-settings | SQLAlchemy(async)、LangChain、LangGraph、pymilvus、BGE-M3、bge-reranker、MinerU、Langfuse |
| 基础设施 | Docker Compose（MySQL 8.0 + Redis 7.2） | Nginx、MinIO、RabbitMQ、PostgreSQL、Milvus、Ollama 等 |

## 仓库结构

```
qihuang-cdss/
├── frontend/          # Vue3 + TS 前端（登录联调完成，业务页面骨架待 M2+ 接入）
├── backend/           # Java 21 Maven 多模块后端（健康检查、统一异常、OpenAPI、认证闭环）
├── agent/             # Python 3.12 FastAPI Agent（健康检查骨架，AI 工作流 M3+）
├── deploy/            # 开发环境基础设施（M1：MySQL + Redis 的 Docker Compose 配置）
└── docs/              # 项目文档
    ├── 01-立项文档.md
    ├── 02-技术方案与数据库设计.md
    ├── 03-接口文档.md
    ├── 04-分模块开发思路指引.md
    └── 05-简历包装与面试题库.md
```

## 当前运行方式（M1）

开发环境要求：Java 21、Maven 3.9+、Node 18+、Python 3.12（建议 `uv`）、Docker + Docker Compose。

### 1. 启动基础设施（虚拟机 Docker Compose）

在虚拟机进入 `deploy/`，按 `deploy/README.md` 配置 `.env` 后启动 MySQL 和 Redis：

```bash
cd /root/qihuang-cdss/deploy
docker compose up -d
docker compose ps
```

MySQL 映射宿主机 `3307`（避开虚拟机自带 MySQL 的 `3306`），Redis 为 `6379`；`.env` 不提交 Git。

### 2. 启动 Java 后端（IDEA）

在 IDEA 中打开 `backend/`，为 `QiHuangApplication` 运行配置设置环境变量：

`DB_HOST`、`DB_PORT`、`DB_NAME`、`DB_USERNAME`、`DB_PASSWORD`、`REDIS_HOST`、`REDIS_PORT`、`REDIS_PASSWORD`、`JWT_SECRET`（至少 32 字节，不要写进仓库）。

启动后可访问：

- 健康检查：`http://localhost:8080/api/v1/health`
- Actuator：`http://localhost:8080/api/v1/actuator/health`（`db`、`redis` 均为 `UP`）
- Swagger UI：`http://localhost:8080/api/v1/swagger-ui/index.html`
- OpenAPI JSON：`http://localhost:8080/api/v1/v3/api-docs`

认证接口：`POST /auth/login`、`POST /auth/refresh`、`GET /auth/me`、`POST /auth/logout`。测试账号由 `deploy/mysql/init/02_sys_user.sql` 初始化（`doctor01`、`pharmacist01`、`admin`）。

### 3. 启动前端（Vite）

```bash
cd frontend
npm install
npm run dev
```

访问 `http://localhost:5173`；开发服务器会把 `/api` 代理到本机 Java 后端 `8080`，可使用测试账号登录进入首页。

### 4. 启动 Python Agent（PyCharm 或终端）

在 PyCharm 中打开 `agent/` 并运行 `app/main.py`；或在 `agent/` 目录执行：

```bash
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

验证：

- 健康检查：`http://localhost:8000/internal/health`（返回 `status: ok`）
- 接口文档：`http://localhost:8000/docs`

## 核心设计目标

1. **双通道审方**：确定性的十八反/十九畏/剂量/妊娠禁忌由 Java 硬规则负责，规则内命中必拦且可单测；LLM 软审方只输出警示建议（WARN/PASS）
2. **典籍级知识溯源**：RAG 采用父子块切分 + 稠密向量/BM25 混合召回 + 重排；无有效引用拒绝输出结论
3. **可回溯的人机协同**：AI 建议与医生最终决定分状态存储，并记录模型、提示词版本和检索配置
4. **可评测**：自建标注测试集与入库语料隔离，改 prompt/检索参数后可一键回归对比
5. **降本与可观测**：小模型负责意图/改写、大模型负责生成；语义缓存；Langfuse 记录节点耗时、token 与检索命中

## 评测指标（目标值，尚未产生实测结果）

| 指标 | 目标 |
|---|---|
| 辨证证型命中率（100 条标注集） | ≥ 85%（较裸模型基线提升 ≥15 个百分点） |
| 审方硬规则拦截率 | 100%（规则库内禁忌必拦） |
| 软审方风险识别准确率（50 条） | ≥ 90% |
| 引用准确率（抽样 100 条） | ≥ 95% |
| 首 token 延迟（P95） | ≤ 3s |
| 单次辨证成本（模型路由 + 语义缓存后） | 较直连下降 ≥ 40% |

## 路线图

- [x] 初始化 monorepo、Git 仓库与项目文档
- [x] 生成前端页面与组件骨架（Vue3 + TypeScript）
- [x] **M1 工程骨架**：Java Spring Boot 多模块、Python FastAPI 服务、健康检查接口、Docker Compose 基础依赖（MySQL + Redis）、前端登录联调
- [ ] **M2 认证 + 患者 + 接诊**：Spring Security + JWT、RBAC、患者档案、四诊录入
- [ ] **M3 辨证链路**：典籍 RAG 入库、辨证工作流、SSE 流式输出与溯源展示
- [ ] **M4 方剂推荐**：方剂/中药库、选方工作流、草稿处方生成
- [ ] **M5 审方 + 处方流转**：双通道审方、处方状态机、药师审核台
- [ ] **M6 医案 + 知识库 + 审计**
- [ ] **M7 评测 + 观测 + 优化**

## 文档导航

| 文档 | 内容 |
|---|---|
| [01-立项文档](docs/01-立项文档.md) | 项目背景、需求清单、MVP 边界、里程碑、成功指标 |
| [02-技术方案与数据库设计](docs/02-技术方案与数据库设计.md) | 架构、选型、关键设计决策、MySQL 表设计、核心时序 |
| [03-接口文档](docs/03-接口文档.md) | 前端↔Java REST、Java↔Python 内部接口、SSE 事件协议、Agent 工具定义 |
| [04-分模块开发思路指引](docs/04-分模块开发思路指引.md) | M1–M7 实现思路、卡点、自查清单、演示剧本 |
| [05-简历包装与面试题库](docs/05-简历包装与面试题库.md) | 简历写法与面试高频问答 |

## 安全与合规

- 定位为**辅助决策**：医生终审、药师复核，AI 输出不自动生效
- 危急重症护栏：识别急重症信号后引导立即线下就医
- 患者敏感信息（身份证）AES 加密存储、展示脱敏；医案入库前脱敏
- 全链路操作审计（含 AI 调用 token/耗时），支持本地化部署
- 演示数据仅供学习，中医内容以权威教材/典籍为准，建议由执业医师审校

## License

[MIT](LICENSE) © 2026 张涌杏