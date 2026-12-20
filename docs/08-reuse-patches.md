# DSH 适配与补丁登记

基线 `0.3.0-rc.4`。先用官方原生能力，不足再逐级扩展。不改官方源码、Runtime、ASAR、`node_modules` 或生成物。

| 等级 | 当前用途 | 撤销方式 |
|---|---|---|
| L0 配置 | [首启配置](../config/workbench-web.patch.yml)：`credentialOnboarding: false`、`welcomeNoticeVersion: '2026-09-28.1'` | 移除对应覆盖，复验原版提示，不屏蔽权限或许可 |
| L1 主题 · L2 插槽 | [品牌插件](../plugins/workbench-brand/src/client/index.tsx)：主题令牌、品牌、业务导航、主面板、原生对话与设置入口 | `--disable-plugin no996-workbench-brand`，核对官方品牌恢复和样式释放 |
| L3 插件 | [装配器](../server/workbench-app/adapter.ts) 通过 overlay 加载侧栏、品牌、业务；[profile 登记](../server/workbench-app/bundle-registration.ts)管理记忆、知识库、团队预设。views 仅显式开发装载 | 按插件停用并重启，检查路由、槽位和订阅释放，不删业务数据 |
| L4 `PATCH-01` | [独立侧栏](../plugins/workbench-sidebar/src/client/) 替代 `@deepseek-ai/dsh-client-ui-sidebar`；原生平铺列表无法提供分层拖排。配置禁用 `ui-sidebar`，替代包独占 `sidebar` 及子槽 | 同时停用 `no996-workbench-sidebar` 并撤销 `ui-sidebar` 的禁用配置，重启核对官方侧栏。`--baseline` 只停自有插件，仍应用基础配置 |

## PATCH-01 升级检查

- 核对插件注入、子槽归属、工作区、拖拽和键盘排序、主题同步与恢复默认。检查[框架样式](../plugins/workbench-sidebar/src/client/sidebar.css)的顶栏留位、圆角、竖缝和拖柄：`[data-rightbar-col]`、`[data-side="sidebar"]`、`:has(.no996-l4-sidebar)`。
- 新补丁记录编号、版本与来源、低级方案不足、最小差异、复验、撤销和数据影响。上游支持等价能力就移除替代包与禁用项；冲突时保留[稳定组合](06-upgrades.md)。

## 右侧分屏对话（官方 `sidebarRight` + 业务页嵌入式分栏）

- **官方机制边界**（已核实 `@deepseek-ai/dsh-client-ui-sidebar-right/src/client/service.ts`）：`ctx.sidebarRight` 强绑定主对话面板（`activePanelId === null`）。当用户位于 `总控台`、17 个内容创作工坊、`记忆`、`知识库` 或 `自动化任务` 等业务面板时，`ctx.sidebarRight.mounted` 为 `undefined`，直接调用无反应。
- **统一实现方案（零自绘聊天、零第二发送器）**：
  - 主对话页（「超级对话」，`activePanelId === null`）：直接复用官方 `ctx.sidebarRight.openResource('dsh-resource://subagentchat/session/<id>', { kind: 'subagentchat', destination: 'sidebar' | 'float' })`。
  - 全部业务页（`activePanelId !== null`）：通过 [register.ts](../plugins/workbench-brand/src/client/chat/register.ts) + [NativeChatDock.tsx](../plugins/workbench-brand/src/client/chat/NativeChatDock.tsx) + [ConversationHost.tsx](../plugins/workbench-brand/src/client/chat/ConversationHost.tsx) 挂载官方 `conversation.content`（`variant: 'embedded'`）。
  - **布局契约**：停靠态（`dock`）严格位于 `38px` 全局顶栏下方（`top: 38px`），并通过 `--no996-split-width` + `html[data-no996-split-open="true"]` 推动主内容列（`margin-right`）自适应让宽，不遮挡顶栏与左侧业务页；背景与分割线复用 `--dsw-alias-bg-base` / `--dsw-alias-border-l1`，支持左边缘拖拽调宽。
  - **业务页执行联动**：[studio-execution-bridge.ts](../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts) 使用官方 `session/create` → `session/state` → `session/prompt` → `session/wait` → `session/cancel` RPC，每页独立绑定一个官方会话；默认不自动弹开右侧栏，点开即可看到同一会话的实时运行过程。

## 升级不丢壳边界清单（面向 DSH `0.3.0-rc.5` / `0.3.1`）

所有定制均位于仓库自有插件（`plugins/workbench-brand/`、`plugins/workbench-sidebar/`）与叠加配置（`config/workbench-web.patch.yml`），**零修改 `node_modules` / Runtime / ASAR**。升级 DSH 时只需核对以下 3 项公开契约：

| 依赖层 | 使用的官方公开契约 | 升级自检点 |
|---|---|---|
| 对话渲染 | `conversation.content` Component Factory（`variant: 'embedded'`） | 核对仍接收 `{ phase, hero, onWorkspaceSelected }` |
| 浮窗与缩放几何 | `@deepseek-ai/dsh-client-ui-dockkit/client`（`FLOAT_MIN_SIZE`、`resizedRect`） | 核对导出名未变更 |
| 会话 RPC 与固定入口 | `session/create`、`session/state`、`session/prompt`、`session/wait`、`session/cancel`；固定控制面 `http://127.0.0.1:40986/`（`302` 跳转当前动态端口 Host） | 核对请求信封与返回字段未破坏 |
