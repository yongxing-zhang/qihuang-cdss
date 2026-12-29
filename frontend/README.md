# 岐黄智诊 · 前端（front）

按《03-接口文档.md》与《02-技术方案与数据库设计.md》实现的完整前端：
Vue 3 + TypeScript + Vite + Element Plus + Pinia + Vue Router + axios + @microsoft/fetch-event-source + ECharts。

## 快速开始

```bash
npm install
npm run dev
# 访问 http://localhost:5173
```

- 开发环境请求前缀：`VITE_API_BASE=/api/v1`（`.env.development`）。
- Vite 已将 `/api` 代理到 Java 后端 `http://localhost:8080`（`vite.config.ts`），SSE 流式接口走同一代理。
- 后端未启动时页面会提示网络异常，属正常现象；联调时先启动 Java 后端。

## 目录结构

```
src/
├── api/          # 15 个模块，与《03-接口文档》第 2 部分一一对应
├── components/   # SSE 辨证/选方面板、处方编辑器、审方结果弹窗、引用弹窗、状态标签
├── layout/       # 主布局（角色菜单）
├── router/       # 路由 + 角色守卫
├── stores/       # Pinia（auth）
├── types/        # 全部 DTO 与枚举（与接口文档 1.7 节一致）
├── utils/        # request（401 刷新队列）、sse、auth
└── views/        # 14 个业务页面
```

## 关键实现说明（与文档对齐）

| 文档约定 | 前端实现 |
|---|---|
| 统一响应 `{code, message, data}` | `utils/request.ts`：code=0 返回 data；40100 单飞刷新重放一次；60001（审方拦截）由调用方处理 |
| JWT 双 token | `utils/auth.ts` 存 localStorage；`stores/auth.ts` 管理 |
| SSE 事件协议（meta/stage/token/sources/result/done/error） | `utils/sse.ts` + `SyndromeStreamPanel.vue` / `FormulaStreamPanel.vue`（阶段进度条 + 流式文本 + 结构化卡片 + 引用弹窗） |
| 双通道审方（60001 拦截返回 reviews） | `PrescriptionEditor.vue` 提交后弹 `ReviewResultDialog.vue` 展示硬规则/软审方记录 |
| 角色权限（DOCTOR/PHARMACIST/ADMIN） | 路由 `meta.roles` 守卫 + 菜单按角色过滤 |
| 处方状态机 | 编辑仅 DRAFT；审核台仅 SUBMITTED；详情页流转时间线 |
| 幂等/限流 | 所有请求自动携带 `X-Request-Id`（request.ts） |

## 备注
- 图谱/向量/审方等能力由后端提供，前端只按接口文档消费。
- 生产部署：`npm run build` 后由 Nginx 托管 dist，并将 `/api` 反代到 Java 8080（见项目 deploy 目录规划）。
