# 不加班 AI 工作台｜开发、API 索引与排错总指南

> 本指南整合了项目架构、DSH 原生接口大表、二次开发标准步骤、高频 Bug 排查表与异常提 Issue 流程。**无论人类协作者还是 AI 编程助手，动手改代码前必须先查本指南。**

---

## 1. 协作者 & AI 必读顺序（防踩坑铁律）

1. **[AGENTS.md](../AGENTS.md)**：红线边界、任务→文件定位表、分支规则。
2. **本文件 `docs/DEVELOPER-GUIDE.md`**：搞清系统怎么跑、有哪些现成 DSH API / `/local/v1` 接口可复用、如何正确扩展。
3. **[UI-DESIGN-SPEC.md](UI-DESIGN-SPEC.md)**：只要改界面、CSS、弹窗、侧栏、总控台或创作页，必读。
4. **按需读**：改记忆/知识库再读 [workbench-memory/README.md](../plugins/workbench-memory/README.md) 或 [workbench-knowledge/README.md](../plugins/workbench-knowledge/README.md)。

**三条绝对铁律（AI 看到必守）：**
- **查不到接口就停下来问或提 Issue**，严禁猜 API 名、严禁造假后端/假聊天/假数据糊弄。
- **严禁修改 `node_modules/`、DSH Runtime 或官方安装包**；所有定制只放在 `plugins/workbench-*`、`server/`、`shared/`、`config/`。
- **遇阻不要强改底座或直接合并 `main`**，按本指南第 6 章提交 GitHub Issue。

---

## 2. 项目架构与核心组件

### 2.1 运行时数据流

```text
npm start (scripts/start-workbench.mjs)
  └─ 控制面 server/control/（固定入口 http://127.0.0.1:40986/）
       │  只管空间选择、窗口租约、302 跳转；绝不代理聊天、WS 或 /api
       └─ 空间管理器 server/spaces/（并发锁、租约、进程回收）
            └─ 装配器 server/workbench-app/adapter.ts
                 ├─ 叠加配置 config/workbench-web.patch.yml
                 ├─ 官方 CLI profile 登记（预装/用户插件）
                 └─ 每个空间独占一个官方 DSH Web Host（基线 0.4.0-alpha.1）
                      ├─ 独占可写 DSH_HOME 与动态端口（127.0.0.1:<port>）
                      ├─ 官方 /api/* 与 WebSocket（对话、模型、工具、审批、Team）
                      └─ 本仓库业务路由 /local/v1/*（auth: required）
```

> **空间隔离边界**：同一回环主机不同端口不共享认证 Cookie；每空间独占 `DSH_HOME`、业务根与 Host 进程。控制面默认活动探针返回 0（待接入真实任务/审批计数），有任务或待审批时不得自动回收。

### 2.2 自有插件与目录职责

| 包 / 目录 | 角色 | 构建产物（已跟踪入库） |
|---|---|---|
| `plugins/workbench-sidebar/` | **L4 独立侧栏**：替代官方 `ui-sidebar`，管顶栏、搜索、主题、折叠、拖排、「插件拓展」分组、打开设置弹窗 | `lib/client.js` |
| `plugins/workbench-brand/` | **核心业务前端**：总控台（全景/平面/3D/工作群/团队）、右侧原生分屏对话（`chat/`）、17 个创作页 + 商务/审核双页（`studios/`）、「预装与扩展插件」设置页 | `lib/client.js` |
| `plugins/workbench-business/` | **业务 Host 插件**：挂载 `/local/v1`（团队初始化、批量编排、面板存储、交付复核、Stage3 模板与绑定、创作交付台账 `studio-delivery.js`） | `index.js` |
| `plugins/workbench-team-presets/` | **原生协作预设 + 内置部门 Skill 包（`2.2.0`）**：由 `scripts/generate-team-presets.mjs` 生成（含 `skills/no996-dept-*` 与 `department-skills.json`），**禁止手改** | `index.js` |
| `plugins/workbench-memory/` | **我的记忆**（MyBrain 唯一正式库、默认初始记忆、自动召回、待确认提案、用户/开发者模式，`0.3.0`） | `lib/host.js`、`lib/client.js` |
| `plugins/workbench-knowledge/` | **知识库 V2.0**（多库登记、权限扫描、安全复制/只读使用、会话级开关与回答来源、用户/开发者模式，`0.4.0`） | `lib/host.js`、`lib/client.js` |
| `plugins/workbench-views/` | **离线预览包**（仅开发显式挂载 `src/features/`，不进默认生产启动） | `lib/client.js` |
| `shared/` | 前后端共享契约（`team-presets.ts`、`team-architectures.ts`、`space-contract.ts`、`codex-image-receipt.ts`） | — |

### 2.3 L0–L4 适配与补丁登记表

<a id="patch-registry"></a>

| 等级 | 当前实现 | 撤销 / 回退方式 |
|---|---|---|
| **L0 配置** | `config/workbench-web.patch.yml`：`credentialOnboarding: false`、`welcomeNoticeVersion` | 移除对应覆盖并复验原版提示 |
| **L1 主题 / L2 插槽** | `workbench-brand`：品牌、业务入口、总控台、设置页扩展 | `--disable-plugin no996-workbench-brand` |
| **L3 插件** | `adapter.ts` 通过 overlay 加载 `sidebar/brand/business`；通过官方 CLI 登记 `memory/knowledge/team-presets/codex/video-editor` | 按插件 `--disable-plugin <id>` 并重启空间 |
| **L4 `PATCH-01`** | `workbench-sidebar` 替代 `@deepseek-ai/dsh-client-ui-sidebar`（配置禁用 `ui-sidebar`，独占 `sidebar` 及子槽） | **同时**停用 `no996-workbench-sidebar` 并撤销禁用 `ui-sidebar`；勿只停其一 |

**升级 DSH 时必检的 3 项公开契约**（零修改 `node_modules`）：
1. `conversation.content` Component Factory（`variant: 'embedded'`）仍接收 `{ phase, hero, onWorkspaceSelected }`。
2. `@deepseek-ai/dsh-client-ui-dockkit/client` 的 `FLOAT_MIN_SIZE`、`resizedRect` 导出名未变。
3. 会话 RPC 信封（`session/create`、`state`、`prompt`、`wait`、`cancel`）与固定入口 `http://127.0.0.1:40986/` `302` 跳转正常。

---

### 内核升级保留项：聊天运行状态（基线 DSH 0.3.0-rc.4）

- **升级只替换内核依赖，不用上游目录覆盖工作台插件、配置或本文档。** 保留上表的配置及插件注册，特别是 `plugins/workbench-brand/src/client/` 中 `index.tsx` 的 `conversation.hero.frame` 注册、`ChaseHeroFrame.tsx` 的 `RunningBrand`、`shell/brand-logo.tsx` 的双色标志和 `brand.css` 的 `no996-working` 动画。不要改 `node_modules` 或靠备份旧构建产物恢复。
- **源码保留不等于兼容。** 升级后先查 `factory:conversation.content` 是否新增运行状态专槽，有则优先迁移。当前仅借外层 frame 定位，依赖原生 `RunningStatus` 的唯一非 `data-holding` 的 `[data-chat-running]`、`role=status`、装饰图标、`[data-shimmer]` 正文和 `data-shimmer-text` 流光副本，以及中文前缀「深度求索中」。若变更，核对新版 `RunningStatus`、`RunningWhaleTail`、`TextShimmer`，仅调整插件；结构不匹配时保留原生行，不替换整个聊天流。
- **升级验收**：重新打包品牌插件并刷新工作台，主对话及嵌入聊天各发一次消息，检查亮暗主题下只有一个不加班 Logo、轻微浮动、显示「正在工作中，用时 …」且秒数递增、流光无旧字。减少动态效果时 Logo 静止；切会话、取消及完成后无残留。回退时移除 `RunningBrand` 挂载并重打包，保留首页品牌功能。

## 3. DSH 原生 API、插槽与 `/local/v1` 总索引表

> **能复用绝不造轮子！** 动手写任何 `fetch`、RPC 或组件前，先查下面 4 张表。

### 3.1 官方 DSH Host RPC（同源 `POST /api/<method>`）与客户端服务

| 方法 / 服务 | 用途 | 仓库调用位置 | 关键注意事项 |
|---|---|---|---|
| `session/create` | 创建空白官方会话（可指定 `agentPreset`） | `chat/register.ts`、`studio-execution-bridge.ts`、`stage3/api.ts` | 浏览器直接调同源 `/api`，不要经控制面代理 |
| `session/selectModel` | 为会话选定模型 | `studio-execution-bridge.ts` | 不静默替用户换模型 |
| `session/state` | 只读查询会话当前状态（运行中/等待输入/空闲） | `studio-execution-bridge.ts` | 刷新恢复用只读核对，不自动重发 |
| `session/prompt` | 向官方会话提交本轮用户/Skill 指令 | `studio-execution-bridge.ts` | 聊天页用户输入走官方输入框，禁止自造第二发送器 |
| `session/wait` / `session/cancel` | 等待本轮结束 / 取消运行 | `studio-execution-bridge.ts` | 取消只发给精确 `sessionId` |
| `session/events` | 读取会话事件回执（如 `codex_image_generate`） | `studio-execution-bridge.ts` | 图片必须核验回执与附件 |
| `session/projections` | 读取真实团队成员、共享任务板与运行态投影 | `stage3/api.ts` | 四视图共用的真实状态源 |
| `agentTeams/setEnabled` | 为总控台绑定的 `no996-team-lead` 根会话开启团队模式 | `stage3/api.ts` | 开启后回读 `agentTeam.enabled`，不能对成员调用 |
| `subagents/prompt` | 向可续聊子成员发送定向续聊消息 | `stage3/api.ts` | 按精确子会话 ID 定向，不回退到主管根 |
| `remote.pluginManager.listBundles()` | 列出当前空间已安装/已启用 DSH 插件 | `workbench-sidebar/src/client/index.tsx`、`ExtensionsSettingsSection.tsx` | 感知纯能力外部插件（如 Codex） |
| `ctx.shortcuts.catalog` | 读取已注册全局快捷键（含 `settings.open`） | `workbench-sidebar/src/client/index.tsx` | Web 端 `settings.open` 默认是 **`Ctrl+Alt+,`**（macOS `Cmd+Alt+,`），**不是 `Ctrl+,`** |
| `ctx.theme.setTheme()` / `theme/change` | 读写官方深浅主题 | `workbench-sidebar/src/client/index.tsx` | 同步 `html.dark` 和 `body[data-ds-dark-theme]` |
| `ctx.sidebarRight.openResource()` | 主对话页打开官方右侧分屏 | `workbench-sidebar/src/client/index.tsx` | **仅在 `activePanelId === null`（主对话页）有效**；业务页 `mounted` 为 `undefined`，需走 `chatDock` |

### 3.2 官方 DSH Client 插槽与挂载点

| 插槽 / 锚点 | 归属 / 用途 | 注意事项 |
|---|---|---|
| `sidebar` | `workbench-sidebar` 独占（L4 `PATCH-01`） | 保留全部 8 个标准子槽，防止 `SlotOwnershipError` |
| `sidebar.panellist` / `main` | 各业务插件与外部插件注册入口和主面板 | 外部带 UI 插件会自动进入左侧「插件拓展」分组 |
| `conversation.content` | 官方对话渲染工厂（`variant: 'embedded'`） | 业务页右侧 `NativeChatDock` 与 `ConversationHost` 挂载它 |
| `no996.stage3.composer` | 总控台底部官方悬浮输入框 | **演示模式与正式模式共用同一个真实输入框** |
| `settings.section` / `settings.section.icon` | 官方设置弹窗新增侧栏标签 | 「预装与扩展插件」和「自定义侧栏」注册在此 |
| `settings.launcher` | **已被 `@deepseek-ai/dsh-client-ui-settings-account` 占用** | 它渲染的是左下角「… 更多」菜单，**不是**设置弹窗按钮！打开设置请用 `openNativeSettings()` |

### 3.3 业务后端与插件接口

| 前缀 / 路由 | 方法 | 作用 | 实现位置 |
|---|---|---|---|
| `/local/v1/stage3/templates` | GET | 读取可用组织模板 | `server/business/stage3.ts` |
| `/local/v1/stage3/state` / `adopt` | GET / POST | 当前架构状态与采用 | `server/business/stage3.ts` |
| `/local/v1/stage3/bindings` / `bindings/resolve` | GET / POST | 读取与解析角色↔真实成员绑定 | `server/business/stage3.ts` |
| `/local/v1/stage3/initialize` | POST | 按架构（`quick/parallel/delivery/multimedia`）创建真实团队与任务 | `plugins/workbench-business/src/initialize-team.js` |
| `/local/v1/stage3/batch/preview` / `confirm` | POST | 多行批量 Skill 计划预览与一次确认（一个主管根 + 一张共享板） | `plugins/workbench-business/src/studio-batch.js` |
| `/local/v1/collaboration/state` / `deliveries` / `reviews` | GET / POST | 交付物、独立审核与退回返工（禁止自审 409；按需拉取，不随对话每轮调用） | `server/business/collaboration.ts` |
| `/local/v1/studio-deliveries/*` | POST | 任务完成通知与跨包交付台账（未读角标、点击自动切到对应创作页 `历史` 页签） | `plugins/workbench-business/src/studio-delivery.js` |
| `/local/v1/capabilities/catalog` / `system/overview` / `space/context` | GET | 能力目录、只读系统概览、当前空间上下文 | `server/business/` |
| `/api/workbench-memory/{brain,engine,auto}/*` | GET / POST | MyBrain 正式记忆、会话绑定与自动召回 | `plugins/workbench-memory/` |
| `/api/workbench-knowledge/*` | GET / POST | 本地知识库资料、项目与归档 | `plugins/workbench-knowledge/` |
| `/local/v1/panels/studio/*` | POST | `snapshot`、`draft/save`、`history/save`、`run/save` 等；`skill` 单独做会话技能预检 | `server/panels/studio.ts`、`plugins/workbench-business/src/host.js` |
| `/local/v1/control/session` / `reenter` / `spaces*` / `windows*` / `health` | GET / POST | 控制面空间管理、窗口租约与健康检查 | `server/control/server.ts` |

### 3.4 默认预装与可选插件清单

| 插件 ID | 包名 / 路径 | 默认预装 | 说明 |
|---|---|---|---|
| `no996-codex-subscription` | `dsh-codex-subscription@3.6.3` | 是 | ChatGPT / Codex 订阅与 `codex_image_generate` 出图 |
| `no996-workbench-memory` | `plugins/workbench-memory` | 是 | 我的记忆（MyBrain） |
| `no996-workbench-knowledge` | `plugins/workbench-knowledge` | 是 | 知识库 |
| `no996-video-editor` | `@newbiecheng/dsh-no996-editor@0.31.0` | 是 | 视频创作台（`no996-openfilm` 面板 + `openfilm-video-editing` 预设） |
| `no996-workbench-team-presets` | `plugins/workbench-team-presets` | 是 | 主管、总参谋、调度员、商务、文本、图片、产品运营、独立审核；实际剪辑引用外部预设 |
| — | `dsh-opencode-go` | **否（可选）** | 可选文本/识图模型插件，由用户自行安装配置 |

> **版本保护**：`server/workbench-app/bundle-registration.ts` 的 `inspectProfileBundle` 会识别用户自行通过 npm 安装的更高版本（非 `link:/file:`），重启时**不会降级覆盖**（如用户本地已装 `dsh-codex-subscription@3.5.1`）。

---

## 4. 常见二次开发实战手册

### 4.1 新增一个业务面板 / 创作页
1. **先决定面板身份与目录。** 创作页在 `plugins/workbench-brand/src/client/studios/pages.ts` 登记稳定 `pageId`、`StudioHost` 分发；业务代码放 `studios/restored/<业务名>/`，入口同名 `*.tsx` 只做组合，视图放 `components/` 或 `views/`，交互/异步/取消放 `hooks/`，纯规则放 `model.ts`/`options.ts`/`examples.ts`/`columns.tsx`。不要新建 `ui08`、`stage4`、`restored2` 等编号/批次目录。
2. **复用共享壳与公共控件。**
   - 顶栏：`RestoredHeader` + `StudioTopbarExtras` + `StudioAssetMenu`（知识库/归档/记忆提案收进顶栏二级菜单，禁止堆在正文顶部）
   - 报错提示：瞬态提示/保存失败走右下角 `StudioToastStack`；加载用内容区 `SkeletonRows`，错误用 `Banner` + 重试并保留输入，空态用 `EmptyState`，不在正文顶部堆常驻红框。
   - 标准按钮/输入/文本域/搜索/选择/分段/复选/开关/弹层统一从 `shared/workbench-ui/client/ui.tsx` 导入（`Button`、`IconButton`、`Pressable`、`Input`、`TextArea`、`SearchField`、`Select`、`Segmented`、`Checkbox`、`CheckboxGroup`、`Switch`、`MenuButton`、`Dialog`、`ConfirmDialog`、`SideSheet`、`Banner`、`EmptyState`、`SkeletonRows`、`Chip`）；创作页外壳、历史、表格、步骤、操作栏用 `studios/restored/shared/restored.tsx`、`history.tsx`、`studio-ui.tsx`。`Button` 仅 `variant=primary|secondary`、`tone=neutral|danger`、`size=md|sm`，`IconButton` 只留 `tone/size` 与必填 `label`；多选组用 `CheckboxGroup`；`Segmented` 支持 `appearance="toolbar"` 与 `mode="toggle"`（可 `allowClear`）。领域行/卡式可点击元素用 `Pressable` + 领域类。专用原生能力（文件选择、提词器、画布、官方聊天等）保留并登记例外。
3. **登记与门禁。** 在 `plugins/workbench-brand/src/client/index.tsx` 注册 `sidebar.panellist` 与 `main`；在 `config/panel-registry.json` 新增面板条目（`strict: true`、`migrated: true`、零违规 `baseline`、登记 `compositeSlots`），再运行 `npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`、`npm run typecheck`。未登记新页面或出现未豁免原生控件/皮肤违规会非零退出，详见 4.9。
4. **标准 AI 动作。** 先在 `shared/studio-actions.ts` 登记，走 `studio-action.ts` 和 `studio-execution-bridge.ts`，保存版本时记录 `source`。生成不必展开右栏；用户查看时才用 `chatDock.open({ target: sessionId, presentation: 'dock' })` 打开精确会话。打开会话不代表已写回页面。**禁止自写聊天窗口或第二发送器。**

### 4.2 新增一个内置 npm DSH 插件（2 步）
1. 在根 `package.json` 的 `dependencies` 添加包并 `npm install`。
2. 在以下 3 处各加一行：
   - `server/workbench-app/adapter.ts` → `DEFAULT_WORKBENCH_PLUGINS`（`{ id, packageName }`）
   - `server/workbench-app/bundle-registration.ts` → `WORKBENCH_BUNDLE_PLUGIN_IDS`
   - `shared/space-contract.ts` → `WORKBENCH_PLUGIN_POLICY_IDS` 与 `WORKBENCH_PLUGIN_POLICY_ALIASES`
- 带 UI 的插件会自动进入左侧 **「插件拓展」**（默认展开、带 `NEW` 徽标、接入 `Ctrl+K` 搜索与 64px 窄栏）；纯能力插件在分组底部显示配置行，点击直达官方「插件」管理页。

### 4.3 新建或修改协作团队 / 架构 / 预设
1. **预设定义**：编辑 `shared/team-presets.ts`（自有 8 个预设，另引用外部 `openfilm-video-editing`）。
2. **架构定义**：编辑 `shared/team-architectures.ts`（`quick` / `parallel` / `delivery` / `multimedia`）。
3. **重新生成 presets 包**（**严禁手改 `plugins/workbench-team-presets/`**）：
   ```sh
   node scripts/generate-team-presets.mjs
   node scripts/generate-team-presets.mjs --check
   ```
4. **实际运行逻辑**：
   - 默认对话：总控台按空间恢复或创建主管，确认 Team 后挂载官方输入框。主管通过原生工具创建共享任务，按需复用或创建总参谋、调度员与六部门员工。普通聊天不自动升级；手动关闭后可在总控台恢复。团队已开启不代表模型已经派工，必须核对任务、成员与实际交付。
   - 高级派工：前端 `Stage3Home.tsx` → `POST /local/v1/stage3/initialize`（固定架构派工）或 `batch/preview|confirm`（批量计划）→ 后端调用官方 `agentTeams` / `subagents`。该路径要求空白主管，不得在官方消息发送后重复调用。
   - 平面指挥（`BoardCanvas`）、3D 空间（`Stage3Island`）、工作群（`GroupWork`）共用同一份 `OrchestrationSnapshot` 与 `runtimeStatus.ts` **7 态状态模型**（严格区分「模型此刻在跑」与「有待办任务」）。
   - **演示模式**：入口收在总控台「更多」分组，用户版默认不显示；演示与正式模式共用唯一官方悬浮输入框（`no996.stage3.composer`），演示数据与真实任务/回执/历史物理隔离。

### 4.4 修改侧边栏、顶栏、设置页与主题
- 容器、顶栏、搜索、主题切换、打开设置弹窗在 `plugins/workbench-sidebar/src/client/`。
- 业务入口、总控台、「预装与扩展插件」设置页在 `plugins/workbench-brand/src/client/`。
- **深色模式**：必须同时维护 `html.dark` 和 `body[data-ds-dark-theme]`，并在 CSS 里用双选择器覆盖深色变量。
- **打开官方设置弹窗**：调用注入的 `openNativeSettings()`（动态派发 `settings.open` 快捷键 `Ctrl+Alt+,`），不要点击 `.no996-l4-sidebar__settingsSlot button`。

### 4.5 图片生成与 Codex 回执核验
- 统一解析器：`shared/codex-image-receipt.ts`（校验真实回执与附件，不伪造成功）。
- 无额度离线自检：`node scripts/verify-codex-image-live.mjs --dry-run`
- 额度恢复后实测：`node scripts/verify-codex-image-live.mjs --live --url http://127.0.0.1:<port>`

### 4.6 任务完成通知与跳转方案（Studio Delivery）
- **单一台账 + 跨包同步**：Host 侧 `plugins/workbench-business/src/studio-delivery.js` 持久化完成通知记录；浏览器侧 `shared/workbench-delivery-store.ts` 挂在 `Symbol.for('no996.workbench.delivery-store.v1')` 上，让独立打包的 `sidebar`、`brand`、`stage3` 订阅同一份状态。
- **展示入口**：左侧栏 `StudioDeliveryOverlay.tsx` 显示未读数/角标，总控台岗位详情 `AgentDeliveries.tsx` 显示智能体已完成成果摘要。
- **点击跳转链路**：调用 `requestOpenDelivery(delivery)` → 触发 `STUDIO_DELIVERY_OPEN_EVENT` 切换至目标创作页 → 触发 `STUDIO_DELIVERY_FOCUS_EVENT`（由 `useStudioDeliveryHistoryFocus` 监听）自动切到该页 **`历史`** 页签定位真实持久化记录，并调用 `announceDeliveryViewed` 消未读，不复制正文或造假聊天。

### 4.7 部门与真实 Skill 单一事实源
- 页面动作清单见 `shared/studio-skill-manifest.ts`；6 部门的路由子集见 `shared/department-skills.ts`，其中另含团队内置 `no996-dept-business-brief` / `no996-dept-legal-compliance`。清单、会话可见、技能实际加载和产物回执是不同证据。
- 生成校验：`node --experimental-strip-types scripts/generate-team-presets.mjs --check` 与 `node --experimental-strip-types scripts/studio-skills.mjs --check`；单测强制校验每个部门至少绑定 ≥ 1 个真实 Skill。
- 左侧栏默认分组：**核心入口 / 内容创作 / 音视频 / 商务与审核（合规审核、商务提案）/ 插件拓展** 全部默认展开（`DEFAULT_COLLAPSED_GROUPS = []`、`audio-video.defaultCollapsed = false`）。

### 4.8 前端页面与自有插件的可维护性规范（强制）

**组件复用先查清单：** [组件复用分级与组件库沉淀计划](COMPONENT-LIBRARY.md) 列出了已稳定公共组件、领域可复用组件、禁止抽象的业务内聚部分与提升公共组件的门槛；新增页面或控件前必须先核对，再决定复用或新增。

**记忆与知识库双模式：** [用户模式 / 开发者模式设计](MEMORY-KNOWLEDGE-MODES.md) 定义了日常视图、齿轮设置入口、开发者高级信息的边界与首次初始化的 16 条可编辑默认记忆规则；两插件统一复用 `shared/workbench-ui/client/ui-mode.tsx`，不要各自另写模式状态或文案。

**适用范围**：所有自有 `plugins/workbench-*` 的页面、设置分区、总控台/侧栏、业务面板、样式与前端纯逻辑，以及记忆、知识库、商务审核等内置业务插件。第三方安装的扩展插件、DSH 官方源码和生成的团队预设包不属于改造范围；只通过公开插槽/API 适配，不复制或重写其内部实现。新增功能从第一行就按本节组织；存量文件按[前端可维护性规范](STUDIO-MAINTAINABILITY-PLAN.md)增量治理，不再在长入口里继续堆新功能。

#### 4.8.1 单一职责与目录分层

<!-- maintainability-layer-contract -->

```text
页面入口（注册/组合/作用域 key）
  ├─ views/          受控展示组件：只接收数据与回调，不直接读写宿主存储、不自己发请求
  ├─ hooks/          交互状态、生命周期、保存队列、订阅清理、请求竞态保护
  ├─ model.ts        纯函数：校验、归一化、格式化、派生数据（不依赖 React/DOM/宿主）
  ├─ options.ts      选项、枚举、展示名、稳定 ID、默认值（与业务规则分离）
  ├─ examples.ts     示例、教程、演示文案（不得混入真实数据或正式回执）
  └─ columns.tsx     仅含业务表格列定义；事件回调由页面/Hook 注入
```

- 页面入口只负责组合，不把表单、列表、弹窗、请求、归一化全写在一个文件；不要把巨石换名成 `useMegaPage.ts`，也不要把整个 context 和几十个 setter 打包传给视图。
- 纯逻辑优先放 `model.ts` / `options.ts` / `examples.ts`；跨端校验已有 `shared/studio-domains/` 时以它为准，前端不复制第二份枚举。
- 数据、状态、执行、存储、权限只能来自现有宿主上下文与已授权 API；配置只描述展示与业务选项，不得开启权限、替换服务或读取密钥。示例/演示数据与真实结果、历史、附件回执必须物理分离。
- 新页面或新功能先查现有公共层，再决定是否新增：`shared/workbench-ui/client/ui.tsx` 与 `ui/*`（通用控件、样式注入）、`studios/restored/shared/restored.tsx` 与 `shell/`（页面外壳）、`studio-ui.tsx`（表格、操作栏、分区、步骤）、`history.tsx` 与 `history/`（历史与交付定位）、`studios/clipboard.ts`（复制成功/降级/失败结果）。只有至少两个真实消费者、契约稳定后才提升为公共组件；平台差异用变体/受控 props 保留，不造“大一统”数据模型。
- 复制统一调用 `copyTextToClipboard` 并按 `.ok` 判断，页面自己保留业务提示；空白文本是否 trim 由调用方决定，不能改变稿件换行。表格优先扩展已有泛型组件；弹窗只在 Esc、遮罩、焦点恢复、滚动锁语义一致时复用，全屏提词器等有独立生命周期的交互单独保留。

#### 4.8.2 样式与资产归属

- CSS 跟随组件/页面归属，禁止一个业务页新增对其他业务页 CSS 的依赖；跨页共享前先列选择器消费者并核对加载顺序。样式必须使用作用域根类与语义令牌（`--dsw-*` / `--s3-*` / `--wb-*` / `--slr-*`），同时覆盖 `html.dark` 与 `body[data-ds-dark-theme]`；不得改 `:root`、第三方类或脆弱哈希类名。
- 控件皮肤归公共层：`shared/workbench-ui/client/tokens.css` 是唯一外观来源；`--wb-*` 只在 `.wb-ui` 作用域，工坊 `RestoredRoot` 已带 `wb-ui`。领域 CSS 只写布局与领域可视化，不用 `.wb-*` 覆盖外观、不给有皮肤的公共控件挂领域皮肤类、不做裸 `button/input/textarea/select` 重置；`Pressable` 无皮肤，可挂领域类实现行/卡/图标芯片，`*.shared-controls.css` 只保留布局适配。`button-skin` 与 `control-skin` 当前均零存量，新增违规即失败，不保留历史豁免。
- 动态样式/监听/定时器/订阅随组件卸载或 `ctx.effect` 释放；不新增浏览器持久化（如 `localStorage`）作为业务数据的第二存储源。静态构建产物只由 `npm run build` 生成，不手改 `lib/client.js` / 打包后的 `index.js`。

#### 4.8.3 文件规模、评审与测试门槛

<!-- maintainability-size-gates -->

- **新增/修改文件规模**：页面入口目标不超过约 300 行；新增模块原则上不超过 500 行；单文件超过 500 行须在评审中说明为何不能按职责拆分，超过 1,000 行必须先给出拆分方案再合入。行数是预警，不是把逻辑机械切碎的理由；同一职责拆成多个小文件但共享全局可变状态，同样不合格。
- **新功能 Definition of Done**：
  1. 入口、视图、Hook、纯逻辑、配置职责清楚；无硬编码的 mock/示例/长教程混入正式数据。
  2. 复用已有控件/工具；新增公共抽象有至少两个真实调用方和清晰契约。
  3. 纯逻辑有单元测试；关键交互有 SSR/浏览器行为测试，至少覆盖空态、失败、取消/重试、作用域切换或竞态（适用时）；源码字符串断言只用于稳定边界，不代替行为测试。
  4. `npm run typecheck`、相关测试通过；修改自有静态前端后运行 `npm run build` 并重启对应 Host 刷新验证。未测/已知失败单独列出，不能把模拟结果写成真实模型或附件成功。
  5. 迁移后删除旧实现或只保留薄 facade/明确的兼容导出，不保留两套同时写入的副本；公开入口、历史键、`pageId + spaceId + projectId` 隔离、官方聊天/唯一输入框、权限与所有既有交付链路保持兼容。
- **重构任务执行规则**：每次只迁移一个职责边界；先补/核对行为保护与基线，再移动代码、删除旧实现；测试若断言旧文件位置，应更新为对真实归属的准确断言，不得靠注释关键字或删除断言“修绿”。并发 AI 先声明写入范围，公共层/构建产物由集成人单写；未经授权不提交、不推送。执行边界与验证命令见 [前端可维护性规范](STUDIO-MAINTAINABILITY-PLAN.md)。

### 4.9 面板登记、复用率与架构门禁

持续强制执行的复用与架构门禁（实现：`scripts/architecture/`，说明见 [scripts/architecture/README.md](../scripts/architecture/README.md)）：

```sh
npm run test:panel-reuse                       # 全量面板：生产与离线预览分榜
npm run test:panel-reuse -- --panel <id>       # 单面板；未知 id 非零退出
npm run test:panel-reuse -- --panel <id> --json
npm run test:architecture                      # 面板登记 + 依赖/循环/文件规模 + 全量面板复用 + 未归属生产 UI 全局守卫
npm run typecheck
npm run build                                  # 生产插件；预览包另跑 node scripts/build-workbench.mjs workbench-views
```

- **登记来源只有一处**：`config/panel-registry.json`。创作页 ID 从 `studios/pages.ts`、预览 ID 从 `src/features/super-workbench-pages/*/register.tsx` 自动发现并双向核对；脚本无法解析的真实 slot 注册也会报未登记。当前数量、面板清单与例外以该文件及门禁输出为准，不在文档里写死。
- **两项复用率分别过线**：① 标准基础组件复用率 = 实际解析到 `shared/workbench-ui/client/ui.tsx` 或其 `ui/*` 实现控件符号的调用点 ÷ 全部标准控件调用点；原生 `button/input/textarea/select/option` 及从其他来源导入的同类控件/包装器都计入分母，仅用颜色变量、`createElement` 绕过或同名本地组件不计分子。② 业务组合组件复用率按登记的 `compositeSlots` 用 AST 核验真实调用点；无适用位置时记 `N/A` 并填写原因，不伪造 100%。
- **按钮皮肤（`button-skin`）**：公共 `Button`/`IconButton`/`MenuButton` 不得携带领域 `*btn*` 类，`variant/tone/size` 只允许 `primary|secondary`、`neutral|danger`、`md|sm`（`baseline.buttonSkin` 缺省 0）；领域行/卡式可点击元素用 `Pressable` + 领域类。验收为零违规，新增违规立即失败。
- **控件皮肤覆盖（`control-skin`）**：领域 CSS 不得以 `.wb-*` 选择器设置非布局属性、把领域皮肤类挂到有皮肤的公共控件上（交叉引用）、或做元素级 `button/input/textarea/select` 重置；纯布局声明放行，`Pressable` 作为无皮肤原语豁免。`*.shared-controls.css` 只保留布局适配，不承载控件皮肤。当前所有登记面板及未归属生产 CSS 均 **零存量**：逐面板 `baseline.controlSkin` 为 0、全局基线为空，新增违规即失败，不再保留历史豁免；扫描口径与纯布局属性白名单以 `scripts/architecture/lib/control-skin.mjs` 为准。
- **严格基线**：已登记面板全部要求 `strict: true` / `migrated: true` / `legacy: false`，未豁免违规与缺失组合位为 0；新增/迁移面板两项复用率必须 100%（或如实说明 `N/A`），不能带违规债务。`legacy` 机制仅为未来经审批的过渡保留，不得把严格面板降级为 legacy。
- **未归属生产 UI 全局守卫**：`test:architecture` 额外扫描 `plugins/**/src/client/**` 与 `src/features/super-workbench*/**` 中不属于任何登记面板的 TS/TSX 生产 UI（排除 `.d.ts`、测试/规格文件），要求原生控件、非公共包装器与控件皮肤覆盖门禁通过；受保护只读左栏 `plugins/workbench-sidebar/src/client/**` 为固定豁免，其余未归属文件必须零违规（结果见 JSON `globalReuse`）。
- **架构基线**：`config/architecture-baseline.json` 冻结依赖、模块循环与超 1000 行文件快照；当前状态以该文件与 `test:architecture` 输出为准，不在文档中复制易变计数。新增违规或超长文件增长先修代码/样式；`node scripts/architecture/update-baseline.mjs` 只能在人工评审后使用，禁止自动刷新掩盖回归。
- **验证层级与边界**：静态门禁、`npm run typecheck`、纯 Node/SSR 测试与 `npm run build`（含 `workbench-views` 单独构建）只证明对应层；浏览器视觉/键盘焦点/深浅主题/窄屏与真实模型或真实 Host 验收需另行授权，并以隔离临时 `--home` 与合成数据的实际结果记录。环境导致的测试失败如实单列，不写成通过。
- **新面板流程**：先查 `docs/COMPONENT-LIBRARY.md` 与 `shared/workbench-ui/client/ui.tsx` → 按业务建目录/登记路由 → 在 `config/panel-registry.json` 登记 ID、入口、roots、`compositeSlots`、例外（若确需）与零违规基线 → 运行逐面板与架构检查 → `npm run typecheck`、相关纯 Node/SSR 测试、`npm run build`（及 views 单独构建）。浏览器视觉/键盘/深浅主题/窄屏验收需另行获得授权。

---

## 5. 构建、隔离验证与高频 Bug 排查大表

### 5.1 常用命令

```sh
# 1. 全量构建自有插件（含已跟踪的 lib/client.js 与 index.js）
npm run build

# 2. 类型检查
npm run typecheck
#   现覆盖 shared/server（tsconfig.local.json）、workbench-views 与 workbench-brand 三个 tsconfig

# 2.1 复用率与架构门禁（逐面板复用率 / 面板登记 / 依赖方向 / 文件规模 / 控件皮肤）
npm run test:panel-reuse
npm run test:panel-reuse -- --panel legal --json
npm run test:panel-reuse -- --panel unknown-id   # 预期非零退出
npm run test:architecture
node --experimental-strip-types --test tests/local/architecture/*.test.mjs
node --experimental-strip-types --test tests/local/workbench-views/plugin-static.test.mjs

# 3. 隔离启动（务必用仓库外的临时目录，绝不碰个人 %LOCALAPPDATA%\No996Workbench）
npm start -- --home <临时目录> --port 0 --no-open

# 4. 排查单个插件冲突
npm start -- --disable-plugin no996-workbench-brand

# 5. 核心单元测试
node --experimental-strip-types --test \
  tests/local/rework/studio-team-dispatch.test.mjs \
  tests/local/workbench-stage3/orchestration.test.mjs \
  tests/local/rework/sidebar-extensions.test.mjs \
  tests/local/workbench-app/bundle-registration.test.ts \
  tests/local/rework/codex-image-receipt.test.mjs
```

### 5.2 高频故障排查大表

| 现象 | 根因 | 排查文件 | 正确解法 |
|---|---|---|---|
| 改了客户端代码刷新浏览器没变化 | Client 是静态构建产物 | 对应插件 `lib/client.js` | 先 `npm run build`，再重启对应 Host 并用新入口刷新 |
| 业务页点右侧分屏没反应 | `ctx.sidebarRight` 只在主对话挂载 | `chat/register.ts`、`NativeChatDock.tsx` | 业务页统一走 `chatDock` / `no996:split-chat` 事件 |
| 平面指挥卡片竖排成一列直线 | `metricsForWidth` 返回了 `wrap: 1` | `stage3/boardLayout.ts` | 宽屏 `wrap` 保持 `6` / `4` / `3` / `2`，绝不设为 `1` |
| 浅色模式下某创作页卡片/文字发黑 | CSS 未把深色样式限定在深色选择器下 | `studios/restored/*.css`（参考 `script-lab.css`） | 浅色走 `var(--slr-surface, #fff)`，深色加 `body[data-ds-dark-theme]` 与 `html.dark` |
| 切换深色模式闪烁或局部不生效 | 只改了 `body[data-ds-dark-theme]` 漏了 `html.dark` | `workbench-sidebar/src/client/index.tsx` | 同步双标记并保留 `explicitScheme` 防重连回闪 |
| 顶栏点「打开完整设置」没弹窗 | `settingsSlot` 里挂的是「… 更多」菜单 | `workbench-sidebar/src/client/index.tsx` | 派发 `ctx.shortcuts` 的 `settings.open`（Web 为 `Ctrl+Alt+,`） |
| 重启把用户自装 Codex 新版覆盖了 | `inspectProfileBundle` 误判非 `link:` 依赖 | `server/workbench-app/bundle-registration.ts` | 保留 npm 包版本匹配放行逻辑，只补缺失插件 |
| 同时启用记忆+知识库后列表行挤在一起 | 重复拼接 `SHARED_CSS` 覆盖了插件内边距 | `shared/workbench-ui/client/` | 必须通过 `acquireSharedStyle()` 单例注入 |
| `/api/*` 返回 401/403 或串空间 | 走了控制面或跨端口 Cookie 混用 | `server/control/server.ts` | 直连当前空间 Host 端口并保留同源 Cookie |

---

## 6. 发现 Bug 或异常怎么处理（提 Issue，禁止强改或直接合并）

遇到第 5.2 表无法解决的异常、DSH 接口不兼容、或需要越过 `AGENTS.md` 边界时：

1. **禁止行为**：禁止改 `node_modules/` / Runtime；禁止写假聊天/假数据/假接口绕过；禁止直接向 `main` 合并、强推或提交未经验证的补丁。
2. **定位动作**：用临时 `--home` 与 `--disable-plugin <id>` 缩小复现范围，确认是哪个插件/页面/接口的问题。
3. **提交 GitHub Issue**（直接复制下方模板，**严禁粘贴真实 Key、Cookie、`open-url.txt`、个人账号或本机绝对路径**）：

```markdown
### 问题标题
[模块名] 一句话描述异常现象

### 环境与分支
- 分支 / Commit：`feat/desktop-plugin` / `<git rev-parse --short HEAD>`
- 系统与 Node：Windows / macOS，Node `24.x`
- 是否使用临时 `--home` 复现：是 / 否

### 复现步骤
1. ...
2. ...

### 预期行为 vs 实际行为
- 预期：...
- 实际：...

### 脱敏报错 / 截图 / AI 定位
- 控制台报错（`pageerror` / `console.error`，已脱敏）：
- AI 已排查的文件与行号：
- 怀疑根因与是否涉及 DSH 底座边界：
```

4. **分支协同规则**：日常开发只用 `feat/desktop-plugin` 和 `collab/desktop-plugin`（推送时显式指定两个分支名，严禁 `git push --all` / `--mirror`）；未经维护者授权绝不动 `main`。
