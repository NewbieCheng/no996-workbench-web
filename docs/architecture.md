# V3.0｜产品架构与数据归属

## 唯一执行链（P1.1–P5 已完成，2026-12-19）

旧版自研 SDK 执行链、旧入口、旧运行时插件与旧文档已全部删除，仓库只保留以下新链。L4 官方外壳补丁为 0，未修改官方源码、`node_modules` 或桌面 DSH。

```text
浏览器唯一入口 http://127.0.0.1:40986/（--port 可配）
  └─ server/control 最小控制面：一次性 bootstrap + Bearer、空间/窗口/epoch、整页跳转
       │ 不代理 /api、WebSocket、模型、聊天；只把窗口受控送到目标空间
       ▼
每个空间一个官方 DSH Web Host（server/workbench-app/adapter.ts → server/native/）
  • 独占 DSH_HOME / workspace / workbench / 进程 / 回环端口；0.3.0-rc.4
  • 官方原生：/api、WebSocket、会话、流式消息、停止、工具、审批、模型设置、插件管理、Agent Teams
  • L0 配置：config/workbench-web.patch.yml（关闭预览欢迎与强制模型引导）
• 五个默认自有插件（品牌、业务走 overlay；记忆、知识库、团队岗位预设按空间登记为官方 profile bundle，不重复加载；views 仅保留为显式开发验收资产，不在生产默认列表）：
workbench-brand    品牌主题、首页三视图与五套架构采用、设置分节
workbench-team-presets  29 个官方 Agent 岗位预设声明（5 套模板，按空间受管登记）
      workbench-memory   /api/workbench-memory/* → 现有 MyBrain / No996 Memory Engine（单写）
      workbench-knowledge /api/workbench-knowledge/* → 本地知识库、项目绑定与变更监听
      workbench-business /local/v1/{team,panels,deliverables,capabilities,system} → 现有业务服务
```

## 关键设计

- **认证分离**：启动器从官方 CLI 输出捕获带 token 登录 URL，只保留在内存；控制面激活响应把 URL 交给发起窗口，由官方 Host 自己签发按 authority 命名的 HttpOnly Cookie。控制面自己的 Bearer/sessionStorage 仅保护空间管理，与官方登录态完全独立。
- **地址分配**：官方 token auth 原生支持同 hostname 不同 port authority（独立 Cookie、origin、localStorage），因此默认统一 `127.0.0.1` + 独立端口；`per-space-ip` 仅保留显式实验模式。真实 Chrome 从控制面跨站导航到独立 IP 的 403 问题已由该设计规避；实测两个 authority 的两个 `dsh-auth-*` Cookie 共存。
- **空间数据布局**：`<dataRoot>/spaces/<id>/{dsh-home,workspace,workbench,state}`。`workbench/` 是业务与记忆根（`MyBrain/`、`workbench/memory-engine`、`workbench/{panels,deliverables,team}`），不跨空间写；`WORKBENCH_MEMORY_DATA_ROOT` 与 `NO996_WORKBENCH_DATA_ROOT` 均显式注入当前空间 `workbench/`。
- **官方插件**：通过 `--patch` 将自有插件绝对入口注入各空间官方 Host，不写用户 profile/官方安装目录；停用仅用 `--disable-plugin` 或 `--baseline`。
- **旧版退役**：旧 `server/local`、`server/runtime`、`server/workbench`、旧运行时插件、旧前端、旧依赖、旧测试/文档已删除，详见 [05-migration.md](05-migration.md)。保留的业务服务仅因新插件复用：`server/brain`、`server/memory-engine`、`server/team`、`server/panels`、`server/deliverables`、`server/business`。

## 模块职责

| 模块 | 职责 |
|---|---|
| `scripts/start-workbench.mjs` | 唯一入口：构建插件、启动服务、打开/写一次性入口、信号清理 |
| `scripts/build-workbench.mjs` | 依次构建默认生产插件产物（brand/memory/knowledge/business/team-presets）；views 需显式参数才构建 |
| `server/native/` | 官方 DSH Web Host 子进程启动、登录 URL 捕获/脱敏、HOME 锁、健康与进程树回收 |
| `server/spaces/` | 空间注册表、独占目录、锁、租约、挂载/启停、活跃探针、失败恢复、authority 分配 |
| `server/control/` | 最小控制面：空间管理、窗口 epoch/绑定、一次性 bootstrap、静态控制页、受控跳转；无代理/无 WS |
| `server/workbench-app/` | 装配默认空间、SpaceManager、控制面与官方 Host launcher；生成绝对路径插件 overlay；注入数据根环境 |
| `server/brain/` | MyBrain 唯一正式写入、严格 schema、版本/哈希 CAS、幂等、提案审核、搜索/历史/墓碑 |
| `server/memory-engine/` | 作用域绑定、召回 trace、规则捕获仅生成提案、设置与降级状态；不建第二库 |
| `server/team/`、`server/panels/`、`server/deliverables/` | 既有真实业务 domain、存储与路由，被 business 插件复用 |
| `server/business/` | 新业务路由分发（仅 system/capabilities/panels/team/deliverables）、能力目录、只读官方架构概览 |
| `plugins/workbench-brand/` | L1/L2/L3 品牌原生插件（公开槽位 + 主题令牌 + 设置分节） |
| `plugins/workbench-views/` | 仅开发验收显式装载的 L2/L3 静态 bundle：27 个业务预览资产、作用域 CSS；不在生产默认列表 |
| `plugins/workbench-memory/` | L2/L3 Host 路由与 Client 记忆面板；真实读写当前空间 MyBrain/引擎 |
| `plugins/workbench-knowledge/` | 独立 Host 与 Client 插件；知识库主面板、会话右栏、本地更新与 Skill 识别 |
| `plugins/workbench-business/` | L2/L3 Host 业务路由；官方 owner 认证；未接旧执行器的发送/确认诚实 503 |
| `src/features/super-workbench*/` | 保留给后续移植的 27 个业务预览资产 UI 源码（ui02/ui05/ui06 各 9） |
| `shared/` | 业务/空间 Zod 合同与类型（brain/memory-engine/panel/team/deliverable/capability/system/workbench/space） |

## 边界与未接

- 浏览器不持有模型密钥；官方凭证留在空间私有 `DSH_HOME`。真实模型、工具、审批、Agent Teams 执行由当前空间官方 Host 负责。
- `/local/v1` 只承载自有业务与空间控制面，不代理官方 `/api` 或模型聊天；官方使用受信同源 `/api` 与 WebSocket。
- 未接：官方运行时活跃任务/待审批计数尚未接入控制面探针（默认 0）；旧执行链相关的团队发送/计划确认返回 503，原生 Agent Teams 的三视图接线属于后续第 06/09 步；27 个业务预览资产逐页真实业务动作未接，仍为离线预览且默认不装载。
- P6 独立分发、真实模型/账号验证、跨版本升级兼容未完成，详见 [README](../README.md) 与 [总计划](super-workbench-plan.md) §8。
