# 阶段三 04–05 交接：预览视图清理与原生团队前置验证（2026-12-19）

分支：`feat/desktop-plugin`（本轮未 commit / push / 发布）。
范围按用户指示执行：**完成总纲第 04、05 步；第 07–08 步后置慢慢做，不开始 06 的首页/五套模板/3D 移植**。三种订阅插件兼容性按用户在自己电脑上已实测、**默认通过打勾**，AI 不再重复兼容性测试；本轮不需要用户登录或安装供应商插件。只使用临时 HOME、合成数据、假模型适配器与 port 0。

## 第 04 步｜43 个预览视图复用与清理

**结果：43 → 27 个保留的离线业务预览资产；预览套壳退出生产默认，不再出现在默认菜单/构建默认任务中。**

| 保留分组 | 数量 | 清单 |
|---|---:|---|
| UI-02 指挥/团队/项目复核 | 9 | `control`、`space`、`group`、`team`、`roles`、`architecture`、`projects`、`tasks`、`review` |
| UI-05 内容/产品工具 | 9 | `persona`、`archive`、`product-hub`、`position`、`titles`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article` |
| UI-06 图片/媒体/素材工具 | 9 | `panels`、`product-images`、`posters`、`poster-remake`、`detail-page`、`moments`、`voice`、`digital-human`、`extension` |

**已删除/移除（16 项）：**

- 开发索引 `index`；明确不做项 `graph`（神经记忆图谱）、`shelf`（3D 书架）。
- 重复模拟对话：`chat`（官方原生会话承接）。
- 记忆/知识重复预览：`memory`、`scope`、`proposals`、`knowledge`、`corpus`、`styles`、`manuals`（正式记忆/知识库插件承接）。
- 设置/模型/权限/插件/自动化重复预览：`settings`、`models`、`permissions`、`plugins`、`automations`（官方原生承接）。
- 已从源码删除 `src/features/super-workbench-pages/{ui03,ui04,ui07}` 整个目录（29 个文件），`model.ts`/`page-contract.ts`/`shell-model.ts` 收敛为 27 个 ID；未删 ui02 平面协作图/3D 工位或 ui05/ui06 保留页。

**生产默认收口：**

- `server/workbench-app/adapter.ts` 的 `DEFAULT_WORKBENCH_PLUGINS` 只包含：`no996-workbench-brand`、`no996-workbench-memory`、`no996-workbench-knowledge`、`no996-workbench-business`。`no996-workbench-views` 不在默认列表、不出现在 runtime overlay、不占生产菜单。
- 视图预览包仅保留作**开发验收资产**：需要时显式 `pluginSpecs` 加 `{ id:'no996-workbench-views', dir:'plugins/workbench-views' }`；构建用 `node scripts/build-workbench.mjs workbench-views`，默认 `npm run build`/启动不构建。包已不再有 43 角标、“全部视图”入口、模拟聊天/假会话浮窗、助手放大模式；保留 27 资产离线草稿侧栏与显式退出原生会话。`lib/client.js` 重建为约 568.8 KiB（原 845KB，-31.1%）。
- 系统概览：`no996-workbench-views` 标为 `enabled:false/connected:false`，文案“27 个开发预览资产，默认未启用”；业务插件 `index.js` 已重建。空间 E2E 断言默认侧栏没有预览入口（同时修正了旧的“我的记忆”文案断言）。
- 文档：`docs/phases/03-views.md` 已追加实施结果；根 README/架构/构建脚本/视图 README/注释同步；旧 43 运营记录保留为历史。

**第 04 步验证：**

- `node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false` 与 `plugins/workbench-views/tsconfig.json` 均通过。
- `tests/local/workbench-views/plugin-static.test.mjs` + `tests/local/workbench-app/adapter.test.ts`：20/20 通过（27 资产、3 owner、移除源码不存在、默认不含 views、显式开发装载、CSS 限域、无网络/新 React root 等）。
- 完整 `npm run test:local`：**229/229** 通过。
- 真实浏览器 `tests/local/workbench-app/e2e-spaces.mjs`：**21 项断言通过**、0 pageErrors/坏响应；默认插件列表只有 brand/memory/knowledge/business，不显示预览入口；“记忆”真实读写跨空间隔离与双 Cookie 正常（证据 `.verify/lead-p1/e2e-spaces/summary.json`、截图）。另外把 `space-manager.test.ts` 一处固定 35ms 等待改为 `until(...)` 消除并行负载下的时序抖动（未改生产逻辑）。

**保留风险/后续：** 27 个资产仍是离线 UI 预览，尚未逐页接真实业务动作/原生入口；正式三视图、五套模板、工具任务面板、空间切换与主题属于第 06–09 步。本轮仅清理生产默认暴露，未删除任何用户数据或官方功能。

## 第 05 步｜3D 来源、订阅兼容性与原生 Agent Teams 实验

### 1. 首版 3D 小岛来源核验（只读，未移植）

- 来源提交 `9b985296230aa0612e97eaaad372128b56e18cb9:src/features/home/island`，目录 tree `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5`；`18feb95` 同目录 tree 相同。共 18 文件：14 源码/样式/许可 + 4 张 WebP 宽窄日夜背景。
- 目录内 `LICENSE` 为 MIT，`Copyright (c) 2026 huxint`；`stage.ts` 注明 Adapted from huxint/dsh-team's Tideline Atelier (MIT)。上游 `package.json` 固定 `three@0.185.1` / `@types/three@0.185.0`；**当前工作树已无这两依赖**，06 移植需重新装回并验构建/渲染/降级。
- 只读导出与 18 文件 SHA-256 在 `.verify/phase3/3d-source/`；报告 [3d-source-05.md](probes/3d-source-05.md)；`MIGRATION_PROVENANCE.md` 与 `03-home.md` 已补记。本轮没有把 3D 场景接入首页。

### 2. 三种订阅插件兼容性（用户本机实测，默认通过）

- 用户明确说明 Codex 订阅、豆包工作、OpenCode Go 的兼容性已在自己电脑上试过，按默认通过打勾，本轮不复测、无需用户辅助登录。
- 已在 [03-providers.md](phases/03-providers.md) 三行表加粗记录“**兼容性：用户本机实测默认通过（免 AI 复测）**”；仍保留边界：本仓库三包预装分发、真实授权/额度/生图属于第 09/11/12 步，不把兼容性勾写成已预装或已真实调用。

### 3. 官方 DSH Agent Teams 两成员一任务隔离实验

- 新增可重复探针 `tests/local/workbench-teams05/`（`team05.test.mjs`、`probe-plugin.mjs`、`probe.patch.yml`、合成 `preset-bundle/`、README）；报告 [team-05.md](probes/team-05.md)。
- 运行：`node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-teams05/team05.test.mjs` → **89/89 通过**，约 16 秒。证据 `.verify/phase3/team05/2026-12-19T11-41-48-962Z-b8b330f2/`（summary/facts、两代 Host events 与最终请求、`session/projections`/`session/page` 等原始 RPC 回包）；临时 HOME/workspace 已清理。
- 实测走通：官方 Host 0.3.0-rc.4 + 假模型；Team 默认关，`agentTeams/setEnabled` 开启后 root 下一请求获得 `team_task_*` 与策略；真实 `subagent` 创建两个 continuable 成员 A/B（三者 session id 不同，`agentTeam`/`subagentCatalog` 投影可读）；一个共享任务 `task-1` rev1 pending → rev2/3 A → rev4 A completed → rev5 reopen → rev6/7 B → rev8 B completed（结果引用写 description）；A→B、B→lead `send_message` 只进目标收件箱带 sender 归属；浏览器 `subagents/prompt` 定向给 A/B 返回 `{messageId}` 且私聊不串；A 忙（hold 回合未结束）时给 B 定向，B 独立完成而 A 回合/请求/激活计数不变；重名/幽灵目标/失败回合显式报错且可续接；重启同 HOME 后任务板与团队模式仍在，恢复活根后同 childSessionId 冷恢复保留历史；本地 preset bundle 经官方 CLI 安装 → 重启后 `agentPresets/list|read` 可见 → `session/create{agentPreset}` 独立岗位会话与父预设 `allowedAgentPresets` 下 `subagent{agent_preset}` 真实挂载岗位 persona 及角色工具面。
- **对 06/09 的硬约束/缺口：**
  - 任务写只存在模型工具 `team_task_*`；服务 CRUD 未标 `@Remote`，没有浏览器直接写任务的 RPC。读用 root `session/projections` 的 `agentTeam`。
  - Task schema 无独立 result/产物/version 字段，只能写 description/subject 或绑定业务交付引用；任务完成不自动释放所有权。
  - 预设没有 Web 写/更新 RPC，只能生成官方 `@deepseek-ai/dsh-agent-preset` 声明 bundle 经官方 CLI/profile 安装后重启/刷新读取；`agentPresets/list|read` 只读；已启动历史会话切换预设被锁；stock `standard` 子代理 schema 无 `agent_preset`，需父预设开放 `allowedAgentPresets`。
  - 原生不解析 `@`：root 输入字面 `@member-a` 和无 @ 都只到 root。三视图群内 @ 必须由界面显式选收件人再 `subagents/prompt` 到成员 ID；不能把文本 @ 当投递，也不存在原生群聊广播。
  - 子代理 sessionId 直接调 `agentPresets/composed` 返回 `session/agent-busy: owned by subagent routing`；成员预设从 header/事件读取。无活根的冷成员定向返回 `subagent/delivery-unavailable`，须先恢复主会话，不自动换人/另建同名。
  - 本轮未验：浏览器 UI 点击/E2E、`session/follow` WebSocket 流、Team 关闭再开、预设版本更新/冲突回退、撤权/重连不重发（07）、失败任务所有权释放。06/09 接线时按这些边界设计，任务板 UI 写操作需明确走官方模型工具或用户确认的原生会话，不能假装有直写 RPC。

## 交接结论

- 第 04 步完成；第 05 步在用户给定范围（3D 来源核验、三订阅兼容性默认通过、两成员实验）完成。**未 commit/push/发布**，所有改动保留在 `feat/desktop-plugin` 工作树。
- 下一步从 **第 06 步** 接续（五套组织模板/首页三视图/3D 移植）；用户明确第 07–08 步后置慢慢做。用户回来补验的真实模型/真实绘图工具仍在阶段二交接中单列。
