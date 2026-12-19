# 交接文档｜把不加班 UI 融入原生 DSH（只做 UI）

> 下文截图、草图和槽位调查保留为基线。新实施以[阶段三](phases/03-workbench.md)和[逐页处置表](phases/03-views.md)为准：不强制选区、不套预览壳、不重建聊天，截图「工作区」标题旁优先放当前空间下拉。

> 状态：**尚未开始实现，只有需求梳理、源码核对和基线截图。** 本文交给接手 UI 的 AI；记忆、知识库、后台空间等由其他 AI 负责，不要改他们的插件。

## 1. 先看哪里：需求与计划出处

用户本轮需求原文在对话中，已整理为本文件 §2～§5。仓库内相关计划：

| 文档 | 与本任务的关系 |
|---|---|
| [双插件实施书 §10](desktop-memory-knowledge-plan.md) | 导航、主题和区域的交互要求。本文是调查与验收依据，不代替具体改壳工单。 |
| [super-workbench-plan.md](super-workbench-plan.md) §4「位置与行为」、§5、§8 | 品牌、布局、43 视图的原始设计目标与历史台账；其中旧版「左侧一级固定 74px + 二级栏」已被本轮需求取代，**不要按旧的双层壳实现** |
| [ui-guidelines.md](ui-guidelines.md) | 当前 UI 约束；其中「43 视图经壳挂载」的旧描述随本轮 UI 改造更新 |
| [架构](architecture.md)、[复用与补丁](08-reuse-patches.md) | 官方 DSH Web 0.3.0-rc.4 + brand/views/memory/knowledge/business 五个插件；双包现状见 [M1 交付记录](phase1-memory-knowledge-handoff.md) |
| [brand README](../plugins/workbench-brand/README.md)、[views README](../plugins/workbench-views/README.md) | 现有两个 UI 插件的扩展点、构建、验证、回退 |

## 2. 产品方向（用户原话提炼）

**最终交付的是一个经过深度品牌化和业务定制的 DSH，而不是一个运行在 DSH 插件面板里的独立工作台。**

- 只有一个应用外壳、一条左侧导航、一套视觉体系。
- 原来预览壳里那条带图标的导航栏，**就是原生 DSH 侧栏收起后的形态**，不是第二条导航。
- 业务页面进入原生主区域时只渲染页面正文，不再嵌入顶栏、内层侧栏、底部提示条等整套预览壳。
- 保留官方原生聊天、输入框、设置、插件管理、工作区与会话能力。
- 既有 43 个页面只作为**业务页面设计资产**筛选、复用，不再作为完整应用嵌入。

## 3. 任务边界：谁做什么

| 负责方 | 范围 |
|---|---|
| **接手 UI 的 AI（本交接）** | `plugins/workbench-brand/` 与 `plugins/workbench-views/` 的 UI 改造；导航、侧栏展开/收起设计、页面直接挂载、统一品牌视觉、工作区域选择器 UI |
| 其他 AI（进行中） | `plugins/workbench-memory/`、`plugins/workbench-knowledge/`（包括 Host 路由、Client 面板、右栏、知识库目录/更新/Skill 等）与后台空间机制 |
| 不要做 | 不实现/重构记忆和知识库数据逻辑；不改 `plugins/workbench-memory/`、`plugins/workbench-knowledge/`；不改 DSH 核心、`node_modules`、安装包；不恢复旧版入口/SDK/自研壳；不 commit/push |

**当前工作区要避让的未提交内容**（接手前用 `git status` 重新确认）：

```text
?? docs/desktop-memory-knowledge-plan.md
?? plugins/workbench-knowledge/
```

分支：`feat/desktop-plugin`（已跟踪 `origin/feat/desktop-plugin`；禁止推 `main`）。

已知其他 AI 的接口：

- 记忆插件 `no996-workbench-memory` 已注册 `main` key `no996.workbench-memory`，并在 `sidebar.panellist` 注册标签「我的记忆」（order 40）。
- 知识库插件 `plugins/workbench-knowledge/` 目前只看到 `src/host.js`，Client 尚未完成；**知识库的 main key 以接手时实际源码为准**（不要假设，先读它注册的 key/label）。若尚未加载，导航里要优雅降级（隐藏或不可用说明），不能拿预览副本冒充正式插件。
- 后台空间：多空间 Host、独立 HOME、数据隔离已在 `server/spaces`、`server/control` 实现，但当前每个空间的官方 Host 内**没有已核实的空间列表/切换公开接口**。UI 先做选择器形态与状态；真实切换需另一个专项/其他 AI 提供同源受控接口，不能在前端伪造成功。

## 4. 目标界面（用户给的最终形态）

### 4.1 展开态（原生侧栏宽态）

```text
┌────────────────┬────────────────────────┐
│ 不加班      ◀  │                        │
│                │                        │
│  首页          │                        │
│  对话          │                        │
│  智能体        │     当前业务页面        │
│  工具          │                        │
│  项目          │     直接渲染页面正文     │
│  记忆          │                        │
│  知识库        │                        │
│                │                        │
│  工作区域  ▾   │                        │
│  工作区        │                        │
│  会话列表      │                        │
│                │                        │
│  设置          │                        │
└────────────────┴────────────────────────┘
```

### 4.2 收起态（同一个原生侧栏的 56px 窄态，**不是新增第二条栏**）

```text
┌──────┬──────────────────────────────────┐
│ Logo │                                  │
│ 首页 │                                  │
│ 对话 │                                  │
│智能体│                                  │
│ 工具 │          当前业务页面             │
│ 项目 │                                  │
│ 记忆 │                                  │
│知识库│                                  │
│      │                                  │
│ 设置 │                                  │
└──────┴──────────────────────────────────┘
```

### 4.3 三个动作必须区分，不能互相代替

| 点击位置 | 实际行为 |
|---|---|
| 首页 / 对话 / 智能体 / 工具 / 项目 / 记忆 / 知识库 | 同一空间内切换主区域页面；**记忆、知识库必须打开对应正式插件面板** |
| 工作区域 → 例如「剪辑区」 | 切换独立后台空间（独立 Host / HOME / 工作区 / 会话 / 数据）；需要真实多空间能力 |
| 原生「工作区」及其列表 | 选择当前空间内的官方工作目录，保留官方工作区/会话管理 |

补充要求：

- 展开/收起不切页面、不重建会话；选中项、草稿、滚动位置尽量保留。
- 官方原生能力仍可达：新会话、聊天/输入框、工作区搜索/新建/重命名/会话行操作、设置、插件管理、自动化任务等。
- 视觉：全局配色、主题、强调色、字体、圆角、选中态由品牌层统一管理；浅/深色同构；记忆、知识库、业务页继承同一组官方语义令牌。不再维护第二套全局主题开关。
- 43 个页面里，仅 UI 预览页面保持「离线 UI 预览 / 未连接」标注；设置/插件管理/模型等优先用官方原生能力，不把预览副本当正式设置。

## 5. 源码现状（我核对到的事实，供接手快速定位）

### 5.1 当前 UI 插件实际在做什么

**`plugins/workbench-brand`（目前是一个首页 + 品牌色插件）**

- `src/client/index.tsx`：
  - 注入 `<style data-no996-brand>`；
  - `ctx.theme.overrideTokens('no996-workbench-brand', ...)`（目前只覆盖主色/主按钮 hover 两个 token）；
  - 用 priority `-10` 遮蔽 `sidebar.brand.mark` / `sidebar.brand.name`，显示不加班 Logo 与「不加班｜AI 工作台」；
  - 注册 `sidebar.panellist` 的 `no996.workbench` 项（标签「不加班 · 平面指挥」，order -10）+ 同 key 的 `main`；冷启动 `landOnWorkbench()` 落到它；
  - 追加 `conversation.input.right` 的小 Logo 按钮、`settings.section/icon` 的「不加班品牌」分节。
- `src/client/views.tsx`：`WorkbenchHome` 是自写的欢迎/介绍式首页（3 张入口卡），不是正式业务主页面；还有 `BrandName`、`ComposerBrandButton`、`BrandSettingsSection`。
- `src/client/brand.css`：约 800 行，现有样式只作用在 `.no996-*` 自有类上；未改原生侧栏/工作区/会话行样式。
- 构建：`node plugins/workbench-brand/scripts/build-client.mjs` → `lib/client.js`；自检 `node plugins/workbench-brand/scripts/check-package.mjs`（旧自检可能断言旧标签/旧首页，需要按新 UI 更新）。

**`plugins/workbench-views`（当前是把旧整套预览壳嵌进原生主区）**

- `src/client/index.tsx`：
  - 注册 `main` key `no996.workbench.views`（实际只渲染一个隐藏锚点 `MainAnchor`）；
  - 在 `shell.overlay` 注册 `WorkbenchKeeper`，用 `createPortal` 把 `SuperWorkbenchPreview` 渲染到 fixed 容器 `[data-no996-views-portal]`，按 `main` 锚点矩形定位；切走时 `display:none` 保活。
  - 这就是用户说的「应用里面又套一个应用」：`SuperWorkbenchPreview` 自带 `.swb-topbar`、`.swb-rail`（74px 图标栏）、`.swb-sidebar`/`.swb-menu`（二级页菜单）、业务页和右侧离线助手、底部提示条。
  - 另外还注册 `sidebar.panellist` 的 `no996.workbench.views`（「不加班 · 全部视图」）、角标 43、输入区「工作台视图」按钮。
- `src/client/router-shim.tsx`：把 `react-router-dom` 适配为内存路由（`?swb=<pageId>`）；`PreviewPageLink` 依赖它做页内跳转。
- `src/client/theme-shim.ts`：把旧 `useTheme()` 桥到官方 `ctx.theme`（读写同一个主题）；`bridge.css` 把旧 `--foreground/--primary/...` 映射到官方 `--dsw-alias-*`，还含 portal host 定位样式。
- `src/client/registry-shim.ts`：同源导入 `ui02..ui07/register.tsx`，用 `collectSuperPageRegistrations` 汇总 42 个业务页面 + 壳自带 `index`，共 43。页面源码在 `src/features/super-workbench-pages/ui0{2..7}/`，页面契约/model 在 `src/features/super-workbench/`。
- 构建：`node plugins/workbench-views/scripts/build-client.mjs`。它把 7 份源 CSS 用 PostCSS 统一限域到 `[data-no996-views]`、把 `html.dark` 适配为 `:is(html.dark, body[data-ds-dark-theme])`，注入 `bridge.css`；**CSS 限域守卫必须保留**。
- 现测试：`tests/local/workbench-brand/brand.test.mjs`、`tests/local/workbench-views/plugin-static.test.mjs`，以及根 `npm run typecheck` 中的 views tsconfig；旧断言围绕旧壳/旧首页，需同步更新而不是绕过。

### 5.2 旧预览壳里的业务分组（供 UI 归位参考）

`src/features/super-workbench/model.ts` 中 `SUPER_NAV_GROUPS` / `SUPER_PAGES` 的分组：

| 新一级导航 | 可考虑承接的现有视图（业务设计资产） | 说明 |
|---|---|---|
| 首页 | `control` 平面指挥（另可加 `space` 3D 空间、`review` 待我审核） | 用户当前目标是首页直接展示业务正文，不再是旧 `WorkbenchHome` 介绍页 |
| 对话 | 官方原生 `conversation` 主面板 | **不要再用旧 `chat` 预览页冒充原生对话**；原生对话必须走 `selectPanel(null)` |
| 智能体 | `group` 团队沟通、`team` 我的团队、`roles` 岗位预设、`architecture` 编辑架构 | |
| 工具 | `persona`、`archive`、`product-hub`、`position`、`titles`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article`、`panels`、`product-images`、`posters`、`poster-remake`、`detail-page`、`moments`、`voice`、`digital-human`、`extension` | 18 个内容/电商/音视频预览页 |
| 项目 | `projects` 我的项目、`tasks` 我的任务（`review` 也可放这里） | |
| 记忆 | 正式记忆插件面板 `no996.workbench-memory` | 不再用预览 `memory` 等 9 页替代 |
| 知识库 | 正式知识库插件面板（key 待确认） | 不再用预览 `knowledge` 等 9 页替代 |
| 底部「设置」 | 官方原生设置（官方侧栏底部现有设置入口/弹窗） | 预览 `settings/models/permissions/plugins/automations` 是设计参考，不要替代官方设置/插件管理 |

> 注意：哪些预览页进入正式一级导航、每组的入口页/页内二级导航怎么做，建议先做最小实现：一级入口进入该组的一个默认业务页或组内入口页，页内用紧凑的 tab/返回条进入同组其他页。**不要再恢复一条全局二级侧栏。**

## 6. 官方 DSH 0.3.0-rc.4 的关键契约（已核对源码，避免走弯路）

本机 `node_modules/@deepseek-ai/` 下直接带有 rc.4 的未压缩源码（`src/client`），改前可只读核对：

- `dsh-client-ui-layout/src/client/{AppFrame.tsx,AppFrame.module.css,service.ts}`：
  - 三栏 frame：侧栏默认 280px（可拖 264–420），收起宽 56px；<768 变抽屉；<1024 自动收起（窄态展开记在 `narrowExpanded`）。
  - `ctx.layout.selectPanel(id | null)`：`null` 显示当前/原生对话；其他 id 必须已有对应 `main` keyed 注册，否则抛错。
  - `ctx.layout.panelInfo`（可 `getSnapshot()`/subscribe）暴露 `activePanelId`。**原生对话时 `activePanelId === null`；不要用 `selectPanel('conversation')` 冒充**：官方 `DocumentTitle` 与 `shortcuts.ts` 等多处以 `activePanelId === null` 判断“正在对话”，选成非 null 会破坏标题和会话快捷键。
  - `ctx.layout.toggleSidebar()` 只切原生侧栏，不切页面。
  - `ctx.layout.beginNavigation()` 可拿取消信号（异步跳转用）。
  - `AppFrame` 提供 `data-sidebar-collapsed`、`data-sidebar-drawer`、`data-global-panel` 等属性可用于受控样式。
- `dsh-client-ui-sidebar/src/client/{SidebarRoot.tsx,index.ts,contract/slots.ts}`：
  - **不要改/替换 `root`**（会遮蔽整个 AppFrame 及其子槽）。
  - `sidebar.brand.mark` / `sidebar.brand.name` 是 single，品牌插件已按较低 priority 遮蔽。
  - `sidebar.panellist` 是 list，官方 owner 负责渲染展开/收起两态的行（图标由贡献组件拿到 `size/active` 绘制，文字来自 `label`；点击由 owner 执行 `selectPanel(id)`，所以 **id 必须对应一个已注册的 `main` key**）。
  - `sidebar.panellist.trailing` 行尾/角标（同 id）。
  - `sidebar.panellist.actions` 是「更多」下拉里的内容，不是某个面板行。
  - `sidebar.session.action` 是 **hoc**：包裹「新会话」行原生内容（`children`），可追加自有控件；不是替换原生 `main`。原生 `新会话` 按钮在 `startSession()` 时创建/打开空白会话。
  - `sidebar.workspaces` 是 single，当前由 `dsh-client-ui-workspace` 占用：原生「工作区」标题、搜索、添加工作区、分组树、会话列表、右键/悬浮操作都在里面；**不要在没有替代实现时覆盖它**。
  - `sidebar.settings` 是 single，当前由官方设置 trigger + 弹窗占用；`sidebar.footer.action` 是底部追加动作列表。
  - `sidebar.panellist` 的行由官方 CSS module 绘制；若要用自有 UI 替换视觉，需清楚这是对官方壳的 DOM/样式适配（见 §6 风险）。
- `dsh-client-ui-workspace/src/client/rows/{WorkspaceBrowser,Rows}.tsx` 与 CSS：
  - 原生工作区区域有稳定测试锚点 `[data-sidebar-workspace-header]`（工具栏）与 `[data-sidebar-list-area]`（列表），行上有 `[data-row-key]`、`role="treeitem"`；这些比哈希类名（如 `hHd-Xa_*`）更稳。
  - 官方侧栏源码中 `data-sidebar-toggle`、`data-sidebar-scrollport` 可作受控 DOM 锚点；`[data-slot="sidebar.workspaces"]` 等槽包装节点常是 `display: contents`，不要依赖其 `getBoundingClientRect()`。
  - 原生工作区的「工作区」与业务「工作区域」是两个概念，UI 文案要按用户图示区分清楚。
- 主题：官方 `ctx.theme` 是唯一主题 owner；现有品牌 token 覆盖是：
  - `--dsw-alias-brand-primary`：亮 `#C44812` / 暗 `#FF8A4C`
  - `--dsw-alias-button-primary-hover`：亮 `#A63A0D` / 暗 `#FFA66E`
  - 可用 token 名（rc.4 实测）：`--dsw-alias-bg-base`、`--dsw-alias-bg-layer-1/2/3`、`--dsw-alias-label-primary/secondary/tertiary`、`--dsw-alias-border-l1/l2/l3`、`--dsw-alias-interactive-bg-hover`、`--dsw-specific-sidebar-fill`、`--dsw-radius-sm/md/lg/xl`、`--dsw-font-family`、`--dsw-alias-button-elevated-fill`、`--dsw-alias-button-floating-hover` 等。深色标记在 `body[data-ds-dark-theme]`。
- `ctx.slots.inject(slotName, () => ctx.slots.register(...))` 注册随 `ctx.effect` 释放；所有样式节点、DOM 监听、定时器、portal 必须在插件卸载时清理。只通过公开槽位/主题/服务；DOM 适配只做无法用槽位完成的部分，并且必须版本固定、失败跳过、可逆。

## 7. 推荐实施顺序（UI 专项）

### 第一步：先确定导航到面板的映射并搭最小骨架

1. 决定哪些 `main` key 由谁拥有，列一张映射表：
   - 品牌/首页/分组入口：建议由 `workbench-brand` 或新的品牌内导航模块统一注册顶层 `sidebar.panellist` 项，使用稳定 id（例如 `no996.workbench.home`、`no996.nav.agents`、`no996.nav.tools`、`no996.nav.projects`）；`views` 用同名 `main` key 提供业务页面容器。
   - 记忆：沿用 `no996.workbench-memory`（不要改记忆插件；品牌侧只负责导航展示/顺序）。
   - 知识库：等实际 Client key 出来后复用。
   - 对话：原生 `selectPanel(null)`。
2. 关键难点「对话」入口的高亮与点击：
   - `sidebar.panellist` 不能直接表达 `selectPanel(null)`；把 `conversation` 注册进去会调用 `selectPanel('conversation')`，导致 `activePanelId` 非 null（见 §6 风险）。
   - 方案 A（优先评估）：用 `sidebar.session.action` HOC 封装原生新会话行，在其中渲染「对话」入口（点击 `ctx.layout.selectPanel(null)`），并把原生 `children` 作为小而明确的「新会话」动作保留（至少展开/键盘可达）。注意该行位于 `sidebar.panellist` 之前，需处理与「首页」的顺序（可用 HOC 同时放首页+对话，或仅把该 HOC 当对话行并让首页排第一——但 DOM 顺序是 HOC 先于 panellist，需要自有布局/CSS 或 DOM 适配解决）。
   - 方案 B：给「对话」造一个进入后立即 `selectPanel(null)` 的桥接项——不推荐，闪烁且 active 态仍错。
   - 方案 C（DOM 适配，需严格限定）：在原生 `nav[aria-label="全局面板"]` 中插入/映射一个「对话」按钮，点击调用 `selectPanel(null)`，并用 `activePanelId === null` 同步高亮。仅当 A/B 无法满足视觉/排序时使用，并确保卸载后移除节点/监听、原 nav 恢复。
3. 顶部导航顺序与图标：首页、对话、智能体、工具、项目、记忆、知识库（用统一线性图标，风格参考现有 `no996-sidebar-icon`/`brand-mark.tsx`）。隐藏/替换旧「不加班 · 全部视图 43」「插件」「自动化任务」「更多」等旧入口时，必须保留这些能力的可达路径（官方设置里有插件管理；自动化任务可在设置/更多或工具内保留入口；不能静默丢失官方能力）。「全部视图 43」开发索引不应出现在正式一级导航（可仅在开发模式/隐藏入口保留或移除旧注册）。
4. 底部「设置」：保留官方 `sidebar.settings`（原生设置弹窗）。如收进紧凑样式，确保展开/收起都可点、有 accessible name、能打开官方设置。品牌设置的「回到平面指挥」更新为新首页 id。

### 第二步：重写 `workbench-views` 为「原生主区直接渲染」

目标：不再挂载 `SuperWorkbenchPreview`，不再有 `.swb-topbar` / `.swb-rail` / `.swb-sidebar` / `.swb-menu` / `.swb-main` 这套完整外层壳；主区只渲染选中的业务页面正文。

- 建议新建一个轻量 `NativePageHost`（放 `plugins/workbench-views/src/client/`）：
  - 接收 `pageId`（由 main key 或模块级 route store 决定），从 `SUPER_PAGE_REGISTRY` 取组件；
  - 提供旧页面组件需要的 `SuperPageProps`：`page`、`scope`（空间/工作区示例数据可用已有 `SUPER_PREVIEW_FIXTURE`，但标注离线示例）、`appearance`（dark 从官方主题桥读取、glow 可用固定/开关状态）、`capabilities`（`SUP_PREVIEW_CAPABILITIES`）、`missingCapabilities`、共享 `draft`/`setDraft`、`assistant`（离线助手不再作为全局第二栏；可以保留为页内可选轻量面板或不暴露/禁用唤起，具体确保页面现有按钮不崩）、`notify`（页内 toast/notice）、`overlayContainer`（无，需处理 `null`；页面用到时需补一个局部 portal 容器或适配）、`preview: true`。
  - 用外层薄包装设置 `[data-no996-views]`、`--swb-*`/旧变量桥接、背景/颜色/字体、滚动容器（替代旧 `.swb-viewport`）；页面 CSS 已限域在 `[data-no996-views]` 内。注意原业务页依赖 `--swb-surface/--swb-line/--swb-accent/...` 与 `.ui02/.ui05` 等根变量，`bridge.css` 需要补齐这些在薄包装上的语义映射与暗色适配，并把旧的全局 `.swb` 样式裁掉或不再打包不需要的壳 CSS。
  - 保留 `router-shim` 的内存路由能力，让 `PreviewPageLink` 等页内跳转仍可用；跳转目标应更新当前原生面板（`ctx.layout.selectPanel(...)` 或模块级 route + 通过订阅让主区刷新），不要改浏览器 URL、不创建会话。
  - 移除 `WorkbenchKeeper`/`MainAnchor`/portal 保活方案；原生 keyed `main` 已是官方主区座位。若需要切面板保活页面状态，优先使用原生 `main` 生命周期，不要重新用 fixed portal 覆盖主区。如确实需要保活，单独论证且不能遮住原生面板/浮层。
- 页面挂载建议（可先做最小可用）：
  - 至少把「首页=平面指挥 control」变成一个真正原生 `main` 面板并替换旧 `WorkbenchHome` 欢迎页；其余 6 个一级入口各挂一个组内默认页或组内入口页。
  - 同一组其余页面用一个不占整栏的页内二级导航（横向 tab / 顶部页内工具条）或首页卡片进入；不要重建旧 `.swb-rail`/`.swb-sidebar`。
  - 保留离线预览说明（「UI 预览 · 布局」「离线预览 · 未连接执行服务」等）不要假称真实接通；但不要让它变成又一条全局底栏，可放页内紧凑标签。
  - 移除/替换旧 `sidebar.panellist` 的「不加班 · 全部视图」与 43 角标、输入区「工作台视图」按钮（或改名为新首页/工具入口）；不要同时保留两套导航入口。
  - 旧的 `SuperWorkbenchPreview.tsx` 与壳 CSS 可以保留为设计资产不打包；如果删除打包引用，更新 `scripts/build-client.mjs` 的入口/适配器和静态测试（HTML/字面量检查等），保留 CSS 限域守卫与 no-iframe/no-new-root/no-network 守卫。

### 第三步：改原生侧栏视觉（展开/收起同一套）

- 展开态目标：
  - 品牌行左侧 `BrandMark` + 「不加班」字样（可保留小号「AI 工作台」标签），右侧收起按钮（原生 `[data-sidebar-toggle]`），视觉轻量、不抢主内容。
  - 一级导航：圆角行，图标 + 文字，当前项用暖橙强调（淡橙底/橙色文字或图标，与现有品牌色一致；参考现有 `brand.css` 的 `--no996-accent` 系列和 `PanelIcon` 的 active 态）。行高约 36–38px，间距紧凑但有呼吸感。
  - 导航之后：原生「工作区」标题旁追加当前空间下拉，保留搜索、添加、目录与会话列表。不增加第二条导航。
  - 底部：官方「设置」保持固定底部；可采用图标+文字单行，收起时只剩图标。
- 收起态（56px）：
  - 顶部 Logo（现由原生 toggle 按钮内 railMark 显示；可与品牌 mark 统一），下面只留一级图标：首页、对话、智能体、工具、项目、记忆、知识库；底部设置。**不要出现内层第二条 rail/菜单。**
  - 选中态仍要明显；hover/focus-visible 完整；tooltip 可沿用官方。
- 实现方式建议：
  - 一级入口的图标/文字用 `sidebar.panellist` 贡献组件与 label；品牌行用 `sidebar.brand.*`。
  - 原生工作区浏览器/设置/更多菜单的视觉如必须覆盖官方 CSS module，建议在 `brand.css` 中写**限定在 `[data-slot="sidebar"]` / `[data-no996-brand-sidebar]` 下的适配规则**，避免改全局 class；不要依赖哈希类名，尽量用稳定属性（`[data-sidebar-toggle]`、`[data-sidebar-scrollport]`、`nav[aria-label="全局面板"]`、`[data-slot="sidebar.workspaces"]`、`[data-slot="sidebar.settings"]`、`[data-sidebar-workspace-header]`、`[data-sidebar-list-area]`、`[data-row-key]`、`[role="treeitem"]` 等）。如果必须使用 class，按 rc.4 固定并写“失败即不生效”的降级规则与注释。
  - 所有 DOM 操作（如需要挂载工作区域浮层）放在 `ctx.effect` 中，处理重复挂载/热重载、节点缺失时跳过，卸载时移除节点、监听、portal、属性。不能改官方源码、不能破坏官方弹窗/浮层 stacking，抽屉模式（<768px）和 1240/1440 宽都要验证。
- 收起/展开不能靠自建状态重建侧栏；使用官方原生 toggle 与 `data-sidebar-collapsed` / 宽态渲染差异。若要「收起态保留入口」，原生 panellist 在收起时默认就显示所有项的图标。

### 第四步：工作区域选择器（UI 先做，真实切换按后端就绪）

- 位置：优先在 `工作区` 标题旁；没有安全追加位置时放紧邻上方的可用扩展点，收起保留可聚焦入口，不替换原生工作区树。
- 形态：「当前空间名 ▾」+ portal 菜单，只列真实获准的空间，当前项有选中标记；底部提供管理入口。
- 行为语义：
  - 真实多空间可用时：选择某个区域 = 切换独立后台空间（不是筛选列表/切页面），显示连接/启动状态（准备中、就绪、失败重试），切换前检查当前空间是否有运行中任务/待审批（若状态可得），失败保留安全状态。数据必须来自真实 Space 控制面；不要在 Host 内读取其他 HOME 数据或伪造。
  - 后端未接时：只显示当前空间/当前默认工作区（来自真实可用的当前 Host 信息）与禁用/说明性的「新建区域」入口，明确写「多工作区域切换待接入」，**绝不能点击后假装切换成功**，也不能把当前空间内的工作区改名冒充区域。
  - 当前 Host 内如何拿空间列表：目前未核实到接口；可能需要控制面暴露同源/受控 API 或由另一个 AI 提供 Host 桥接。此项依赖外部时，先把选择器组件、读当前空间信息、无后端降级态与样式做好，并把所需接口写入交接/工单，不要硬造。
- 现有出处：`server/spaces/`、`server/control/`、`server/workbench-app/` 与 `docs/04-spaces.md`；品牌插件现在只跑在每个空间的官方 Host 内，不能直接复用控制面内存。

### 第五步：统一主题与全局视觉

- 单一主题 owner 仍是 `ctx.theme`；在 `tokens.ts` 扩充 `TOKEN_OVERRIDES`（只覆盖官方 alias token，亮/暗分别给值）。可统一主色、hover、选中态（可用现有 `--dsw-alias-interactive-bg-hover` 或安全覆盖）、圆角、字体；不要写第二套 `:root`/body 主题变量或 localStorage 主题开关。
- 新增 UI 的所有颜色用 `var(--dsw-alias-*)`、`var(--dsw-radius-*)`、`var(--dsw-font-family)` 或品牌自有变量（基于 token 派生）；不要硬编码与深浅色冲突的白/黑背景。
- 现有记忆面板（`plugins/workbench-memory/src/client/panel.css`）已用 `--dsw-alias-*` 变量；品牌覆盖主色后它会跟随。知识库面板将来也要求同一套。不要在本次改其他 AI 的 CSS 文件；需要全局 token 就通过品牌层提供。
- 页面 CSS 仍限域 `[data-no996-views]`；侧栏适配 CSS 限域在品牌/原生侧栏根；任何样式卸载都要彻底恢复官方外观。

## 8. 验收清单（建议给接手 AI 的 Definition of Done）

用隔离环境与临时 `DSH_HOME`/数据根，不调用真实模型、付费服务或真实用户数据。至少覆盖：

1. **单外壳**：打开任意页面，只有一条左侧导航（原生侧栏），主区没有 `.swb-topbar`/`.swb-rail`/`.swb-sidebar` 或第二条导航；DOM 中不存在内层 portal/框架容器。
2. **展开/收起**：点击原生 toggle，展开 280px、收起 56px（1440×900 与 1720×1000、1240×845；另测窄屏抽屉）；收起态仍能见 Logo 与 7 个一级图标+设置；不切页面、不重建会话；选中项/draft/滚动保持。
3. **导航动作**：首页→平面指挥正文直接渲染；对话→原生对话（`activePanelId === null`，原生输入框/发送/模型可用）；智能体/工具/项目→各自业务页正文；记忆→正式 `no996.workbench-memory` 面板；知识库→正式知识库面板（若插件已加载）；设置→官方原生设置弹窗。依次点击并检查 `aria-current`/选中态正确。
4. **原生能力保留**：新会话仍可创建/打开；原生工作区搜索、新建工作区（若目录选择器可用）、会话列表行正常；原生对话草稿在切到业务页再返回后仍在；插件管理仍能到达并能停用/启用品牌插件。
5. **工作区域**：选择器位于工作区标题上方、展开/收起都能打开；UI 状态与真实后端一致性（未接后端时诚实显示未接入；若接入，切区复用真实 Space 机制，不串空间数据）。
6. **统一视觉**：浅色/深色下侧栏、业务正文、记忆、知识库、原生设置同步；对比度、hover、focus-visible、`prefers-reduced-motion`；无硬编码破色。
7. **卸载恢复**：停用 `@no996/workbench-brand` 和 `@no996/workbench-views` 后，注入 style/节点/监听/portal/主题覆盖全部移除，官方侧栏与主题恢复；重新启用正常；重复开关不重复注入。
8. **技术验收**：`npm run typecheck`；只构建本次涉及的插件（`node plugins/workbench-brand/scripts/build-client.mjs`、`node plugins/workbench-views/scripts/build-client.mjs`）；相应静态/离线测试通过；真实浏览器 E2E（Chrome + Playwright，仓库已有 `playwright-core` 与 `tests/local/workbench-*` 参考）留存截图与脱敏日志到 `.verify/<任务号>/`；`npm run build` 会遍历所有 `plugins/workbench-*`，可能构建到其他 AI 未完成的插件，慎用或等合包时再跑。
9. 不提交 `dist/`、`.verify/`、`.local` 或数据目录；不 commit/push（除非用户另行要求）。

## 9. 我已做的核查与可复用材料

- 核查范围：§1 所列文档、品牌和视图插件、记忆入口注册、知识库包清单、预览页模型和注册代码，以及官方 rc.4 的 layout/sidebar/workspace 关键源码。
- 未修改任何业务源码；只在 `.verify/ui-redesign/` 留有临时基线探针/截图（被 `.gitignore` 忽略，可自行重跑或删除）：
  - 基线截图：`.verify/ui-redesign/expanded.png`、`collapsed.png`、`before-home.png`
  - DOM 探针：`.verify/ui-redesign/sidebar-structure.txt`（原生侧栏展开/收起节点与坐标）、`inspect*.mjs`；注意 `inspect3.mjs` 因槽 wrapper 为 `display: contents`/0 尺寸未取到内部 DOM，需要时改探针再取。
- 启动隔离测试环境参考（已验证可用）：

  ```sh
  # 构建（只构建自己改的插件，避免触碰其他 AI 的包）
  node plugins/workbench-brand/scripts/build-client.mjs
  node plugins/workbench-views/scripts/build-client.mjs

  # 正式装配（默认自动进入默认空间；用隔离临时 home，不要碰真实数据）
  node scripts/start-workbench.mjs --no-build --home .verify/<任务号>/home --port 40990 --no-open
  # 一次性入口在 <home>/open-url.txt；需要自动化时可用 --no-auto-enter 后走控制面
  ```

  之前的隔离服务已停止，不要占用 40990 冲突。

## 10. 快速结论（给接手 AI 的三句话）

1. 你的唯一目标是做好 **原生 DSH 的品牌化 UI**：一条原生侧栏、展开/收起同体、工作区域选择器归位、统一主题、业务页面正文直接进原生主区；不要碰其他 AI 的记忆/知识库插件和后台实现。
2. 当前最大问题在 `plugins/workbench-views`：它用 fixed portal 嵌入了带双层导航的旧预览壳，必须改成原生 `main` 直接渲染业务页；`workbench-brand` 需要扩展为新的品牌导航/侧栏/主题层。
3. 动手前先读 §6 的 rc.4 官方契约和 §7 的「对话入口」陷阱；做完按 §8 给截图/日志/测试证据，不要 commit/push，不要伪造未接入的工作区域切换或真实业务结果。
