# 08｜官方能力复用与补丁登记

[总计划 §2](super-workbench-plan.md)定义目标范围；这里记录实际适配依据。**V3.0 已落地：0 个 `node_modules`/核心修改，1 个 L4 可撤销侧栏替代包（`PATCH-01`）；旧版已全部删除。** 待核实项不是已知缺陷。

## 最小改动顺序

原样使用 → L0 官方配置 → L1 主题令牌 → L2 公开插槽与服务 → L3 工作台 Client/Host 插件 → L4 固定版本独立 Web 源码的最小可撤销补丁。低级别能解决就停止。禁止大面积覆盖上游、改 Runtime 核心、安装包、ASAR、node_modules 或生成物。

| 核对项 | 优先方案 | 通过条件 | 进度 |
|---|---|---|---|
| 原生聊天、会话、模型、团队、工具与审批 | 直接装配官方 Client/Host | 同一授权根，发送一次；展示、拒绝、停止、重连由官方负责 | 已接入官方 rc.4；真实模型/审批/团队运行未实测 |
| 品牌与布局 | 主题、公开槽、Client 插件 | 单一主题写入者，抽屉、键盘、窄屏和卸载恢复正常 | 品牌插件 32/32；views 43/43；深浅色与卸载已验，窄屏全矩阵未验 |
| 欢迎、预览版提示与配置向导 | 先按 [07](07-startup-distribution.md) 复现，核是否可选 | 无多余阻塞，安全提示保留 | 已用 2 个 L0 字段消除预览/引导；首启 1/1，升级需复核字段 |
| 左侧记忆入口 | 复用现有插件，缺项才扩展 | 单面板、当前空间授权、撤权有效、停用释放 | 原生插件已接真实读写；每轮自动召回注入未接 |

## 变更记录模板

每项按「编号、负责人、版本/来源、许可、能力差异、实际插槽或模块与占用、所选等级、较低等级不可用证据、测试与未验场景、关闭方式」记录。静态存在、目标 profile 已装配、实际交互通过分列。

L4 另填 `PATCH-序号`、上游基线与相对文件、最小差异、重放步骤、冲突范围、撤销步骤、数据影响、验收证据与退役条件。未经评审不进入发行版。每次 [升级](06-upgrades.md) 先关闭补丁验证；可原生替代则删除补丁与调用处并记录退役版本。重放失败保留稳定组合，不在用户机器现场合并源码。

## 本轮复用与补丁登记（2026-12-19）

**L4 官方外壳补丁数量：1（`PATCH-01`）；`node_modules` / 官方源码 / 桌面 ASAR / Runtime 修改：0。** 品牌、业务、记忆与视图定制仍为 L0 配置 + L1 主题令牌 + L2 公开槽/服务 + L3 工作台自有 Host/Client 插件；侧栏因需要 1/2/3 级自定义与拖拽排序，按 L4 通过 `config/workbench-web.patch.yml` 禁用内置 `ui-sidebar` 并装配自有 `@no996/workbench-sidebar`。自有插件通过官方 `--patch` overlay 的绝对入口注入，不写用户 profile/官方安装目录。

| 编号 | 等级 | 包/配置 | 实际占用与能力 | 撤销/回退 | 证据与未验 |
|---|---|---|---|---|---|
| CFG-996-01 | L0 | `config/workbench-web.patch.yml` | 仅覆盖官方已声明字段：`ui-settings-models.credentialOnboarding=false`、`ui-settings-general.welcomeNoticeVersion='2026-09-28.1'`，消除预览说明与强制模型引导；不禁用 `ui-brand-official`，不屏蔽权限/许可/审批 | `--baseline` 或去掉该 overlay；升级字段失效即复现原版重核 | A1 首启测试 1/1、`.verify/p1-native/`；仅 rc.4，其他版本未验 |
| EXT-996-BRAND | L1/L2/L3 | `plugins/workbench-brand` | 官方 `sidebar.brand.mark/name`（single priority -10 遮蔽）、`sidebar.panellist`、`main` keyed `no996.workbench`、`conversation.input.right`、`settings.section/icon`、`ctx.theme.overrideTokens`（品牌橙 + `--dsw-specific-sidebar-fill` `{ light: '#F4F5F7', dark: '#0E0F11' }` 成对值）、样式 `<style data-no996-brand>`；无官方占位被移除 | `--disable-plugin no996-workbench-brand` 或停用 bundle；实测恢复官方品牌/主题/界面，无数据影响 | 32/32 实机检查 `.verify/p1-brand/`、lead rollback；仅 Chrome/rc.4，未跨版本 |
| EXT-996-VIEWS | L2/L3 | `@no996/workbench-views` | 打包复用既有 43 视图（离线预览）；`main` 锚点 + `shell.overlay` portal 保活 + 侧栏入口/角标 + 输入区显式按钮；全部 CSS 构建期限域于 `[data-no996-views]`；不新建 root/iframe/网络/存储 | `--disable-plugin no996-workbench-views` 或官方 remove；释放槽位、portal、样式；不影响官方状态 | 43/43 与 31 项 `.verify/p2-views/`；仅离线 UI，未逐页真实接线 |
| **PATCH-01** | **L4** | `plugins/workbench-sidebar` (`@no996/workbench-sidebar`) + `config/workbench-web.patch.yml` | 替代内置 `@deepseek-ai/dsh-client-ui-sidebar@0.3.0-rc.4`：原生 React 接管 `sidebar` 及 8 个标准子槽与 `sidebar.panel.icon/trailing` 工厂槽，实现 1/2/3 级分组折叠、卡片式拖拽排序（含 `Alt+↑/↓` 与恢复默认）、移除顶部大号「新会话」、常驻工作区行右侧 `+` 新建会话、`38px` 顶栏；主题通过 `inject: ['theme']` 调用官方 `ctx.theme.setTheme('light' \| 'dark')` 并订阅 `theme/change`；外框圆角、去 `0.5px` 竖缝与隐藏拖拽条使用版本受限的稳定属性锚点（`div:has(> [data-rightbar-col])`、`[data-side="sidebar"]`、`:has(.no996-l4-sidebar)`），样式经 `ctx.effect` 注入 `<style data-no996-l4-sidebar>`；未修改 `node_modules` | 启动加 `--baseline` 或移除 `config/workbench-web.patch.yml` 中 `ui-sidebar: disabled: true`，立即恢复官方原版侧栏与样式；无业务数据影响 | `build-client.mjs`、`shell.test.mjs` 9/9、`typecheck` 通过；待实机浏览器复验去竖线与浅深色双向同步 |
| EXT-996-MEMORY | L2/L3 | `no996-workbench-memory` | Host 注册 `/api/workbench-memory/*`（官方 required 认证/owner Peer）透传既有 brain/memory-engine handler；Client 注册侧栏「我的记忆」与同 key main；数据根由 `WORKBENCH_MEMORY_DATA_ROOT` 显式注入 | 去掉插件或停用；路由释放，MyBrain/engine 数据保留；不建第二库 | 单测 3/3、官方集成 1/1、浏览器 12 项 `.verify/p4-memory/`、`docs/probes/memory-native.md`；未接每轮模型注入/跨 HOME 共享 |
| EXT-996-BUSINESS | L2/L3 | `no996-workbench-business` | Host 注册 5 个精确 `/local/v1` 前缀（team/panels/deliverables/capabilities/system），复用既有领域 handler 与存储契约，官方 owner 认证；未接旧执行器的发送/确认诚实 503 | 去掉 overlay 行；disposer 移除路由并关闭服务；不改/删业务数据 | 单测 6/6、官方实机 26 项 `.verify/p4-business/`、lead E2E overview/catalog 200；UI 未全部迁入官方客户端 |

**版本兼容声明**：以上插件 `engines.dsh` 均限定 `>=0.3.0-rc.4 <0.4.0-0`，只在 `0.3.0-rc.4` + Node 24.22.3 实机验证；升级到任何新版本前按 06 去掉自定义层跑原版、核对槽位/配置/认证/路由后逐层恢复。
