# 不加班 AI 工作台 · 文档索引（V3.0）

> 本目录只保留**当前生效**的规范、架构、补丁台账与阶段规格。已交付的历史交接单、单次探针与旧返工工单已清理（可在 Git 历史中查阅），避免上下文膨胀和规则冲突。

## 开工必读（按顺序）

| 文档 | 用途 | 何时读 |
|---|---|---|
| [AGENTS.md](../AGENTS.md) | 项目总约束、分支边界、插件推送与开发红线 | 每次开工前 |
| [UI 规范与 DSH 插件修改方法](ui-guidelines.md) | **最新 UI 开发与修改规范**（主题单一写入、`ctx.theme`、稳定 `data-*` 锚点、静态 Client 构建+重启流程） | 修改任何前端样式、侧栏、顶栏、主题或槽位前 |
| [复用原则（#reuse）](rework/README.md#reuse) | 定制外壳 vs 复用官方 DSH 对话的边界定义 | 涉及对话、工作群、侧栏或容器改动前 |
| [官方能力复用与补丁登记](08-reuse-patches.md) | L0–L4 分级台账（含 `PATCH-01` `@no996/workbench-sidebar`）与撤销方式 | 新增/修改配置覆盖、插件或外壳补丁时 |
| [系统架构](architecture.md) | 控制面、多空间官方 Host 与 6 个自有插件的整体拓扑 | 理解运行链路或排查进程/通信问题时 |

## 专题与排期

| 文档 | 内容 |
|---|---|
| [总计划与台账](super-workbench-plan.md) | 唯一排期、01–12 步进度与验收标准（§5） |
| [官方复用架构决策](decisions/web-ui-reuse.md) | V3.0 放弃自研 SDK、直接复用 DSH Web 的决策依据 |
| [多空间设计](04-spaces.md) | 独立 `DSH_HOME`、端口 authority 与空间切换机制 |
| [P5 迁移与清理记录](05-migration.md) | 已退役旧版模块与保留清单 |
| [升级与回退](06-upgrades.md) | DSH 升版基线对比与补丁复验流程 |
| [启动与分发](07-startup-distribution.md) | 首启无弹窗、本地控制页与独立分发目标 |
| [阶段规格目录](phases/) | `01~05` 各阶段详细功能与视图规格（首页三视图、五套团队、三供应商等） |
| [记忆原生探针](probes/memory-native.md) | MyBrain / No996 Memory Engine 接入边界参考 |

## 插件就近手册

- [plugins/workbench-sidebar/README.md](../plugins/workbench-sidebar/README.md) — L4 侧栏替代包（`PATCH-01`）
- [plugins/workbench-brand/README.md](../plugins/workbench-brand/README.md) — 品牌主题令牌、首页三视图与创作页
- [plugins/workbench-memory/README.md](../plugins/workbench-memory/README.md) — 记忆插件（MyBrain / M2）
- [plugins/workbench-knowledge/README.md](../plugins/workbench-knowledge/README.md) — 本地知识库插件
- [plugins/workbench-business/README.md](../plugins/workbench-business/README.md) — `/local/v1` 业务服务插件
- [plugins/workbench-team-presets/README.md](../plugins/workbench-team-presets/README.md) — 五套架构 29 岗位官方预设
- [plugins/workbench-views/README.md](../plugins/workbench-views/README.md) — 离线业务预览资产（仅开发验收显式装载）
