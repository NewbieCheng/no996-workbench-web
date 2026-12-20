# 第 06 步探针｜原生侧栏信息架构（公开 slots 最小增量）

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮只改品牌客户端与其测试/探针，未 commit/push，未改 `providers/**`、`stage3/{Stage3Home,Stage3Island,api,SpaceSwitcher}.tsx`、`stage3/providers-api.ts`、`stage3/space-switcher.css`、`server/**`、`shared/**`、其他插件包、`package.json`/`node_modules`、既有 `e2e-spaces.mjs` 或总纲/交接文档；所有验证使用临时数据根、合成响应与本地 loopback，无真实凭据、无模型调用。

## 1. 公开扩展点事实（DSH `0.3.0-rc.4`）

核对来源：

- `node_modules/@deepseek-ai/dsh-client-ui-sidebar/lib/types/client/contract/slots.d.ts`（及对应 `src/client/index.ts`、`SidebarRoot.tsx`）
- `node_modules/@deepseek-ai/dsh-client-ui-layout/src/client/service.ts`
- 官方 `ui-plugin-manager`、`ui-schedule` 的 `sidebar.panellist` 注册；邻接插件 `plugins/workbench-memory/src/client/index.tsx`、`plugins/workbench-knowledge/src/client/index.tsx`
- 官方 `ui-sidebar` 的 `SidebarRoot` 渲染结构

结论：

1. **`sidebar.panellist` 只能追加“切主面板”的图标行。** 它是 `list` 槽，owner props 只有 `{ size, active }`；行本身由官方 `SidebarRoot` 的 `PanelRow` 渲染（`<button aria-label={label}>`），点击固定调用 `selectPanel(id)`，标题来自注册的 `label`，按 `order` 升序排列。`LayoutController.selectPanel(panelId)` 对未注册的 `main` key 直接抛错。因此每个新增 panellist 项都必须有一个同 key 的真实 `main` 面板；不能把 panellist 行当作自定义下拉、命令按钮或 `selectPanel(null)` 触发器（图标组件被包在官方 `<button>` 内，嵌套按钮也不合法）。
2. **官方当前已有入口不能靠排序/分组移走。** 官方插件管理 `plugins`（`order: 0`）、自动化任务 `schedules`（`order: 10`），以及同空间邻接插件记忆 `no996.workbench-memory`（`order: 40`）、知识库 `no996.workbench-knowledge`（`order: 45`）都注册在 `sidebar.panellist`；“更多”菜单由 `sidebar.panellist.actions`（官方 entry-customization）追加。遮蔽/移除它们需要替换官方注册，本轮不做。
3. **官方「新会话」在 panellist 之外。** 它是 `SidebarRoot` 的独立按钮（`startSession()`，显示「新会话」/`aria-label="新建会话"`）；会话树位于 `sidebar.workspaces`（`single`，被官方 WorkspaceBrowser 占用）内。所以“对话”这个目标入口已由官方「新会话」+ 原生会话列表承接；若在 panellist 增加同名的“对话”行，必须注册一个同 key 的假 `main` 面板或改官方外壳，本轮不做。
4. **`main` 是可增 key 的 keyed 槽。** `key: 'conversation'` 保留给官方对话；其他 key 没有 Session 绑定。`selectPanel(null)` 回到当前原生对话，`selectPanel('plugins')` 打开官方插件管理，`selectPanel('no996.workbench-knowledge')` 打开知识库主面板（key 从知识库客户端 `PANEL_KEY` 源码核实）。后两者只有对应插件已注册时才成功，否则抛错。
5. **未占用其他单槽。** `sidebar.workspaces`、`sidebar.settings` 均保持官方占用；`sidebar.footer.action`（list）继续只放本插件已有的空间切换 `no996-space-switch`（`order: -50`），未新增第二枚 footer action；`sidebar.brand.mark`/`sidebar.brand.name` 保持既有 `priority: -10` 品牌对；`conversation.input.right`、两个 `settings.section` 与其 icon 全部保持。

## 2. 已新增入口、main key 与数据来源

本轮新增 3 个 `sidebar.panellist` 项 + 3 个同 key `main` 面板；连同既有首页/首页 main，注册总数从 **10 → 16**（`brand.test.mjs` 断言）。实际侧栏 DOM 顺序：

```text
首页 / 智能体 / 工具 / 项目 / 插件(官方) / 自动化任务(官方) / 记忆(官方邻接) / 知识库(官方邻接) / 更多
```

底部空间切换器（`no996-space-switch`）保持原位，官方「新会话」「工作区/会话树」、插件/自动化/记忆/知识库/更多入口全部保留。

| 入口 | panellist id / main key | order / label | 组件 | 只读数据来源（全部同源 GET） | 真实动作 |
|---|---|---|---|---|---|
| 首页（既有） | `no996.workbench` | `-10` / 首页 | `WorkbenchHome → Stage3Home` | 既有三视图/阶段三接口 | 既有行为不变 |
| 智能体（新增） | `no996.agents` | `-5` / 智能体 | `sidebar/AgentsPanel.tsx` | 直接 import 复用 `stage3/api.ts`：`getTemplates`、`getStage3State`（`/local/v1/stage3/*`）、`getTeamProjection`（官方 `session/projections`，根投影 + 子会话 `agentPreset`）、`readRootSessions(sessions)` | 「回到首页」`openWorkbench` → `selectPanel('no996.workbench')`；「进入原生对话」`openConversation` → `selectPanel(null)`；成员「打开成员会话」优先 `uiWorkspace.openSession(id)`，不可用回落原生对话 |
| 工具（新增） | `no996.tools` | `-3` / 工具 | `sidebar/ToolsPanel.tsx` | `GET /local/v1/capabilities/catalog` 与 `GET /local/v1/system/overview`；在 `sidebar/model.ts` 只保留白名单字段 | 「打开官方插件管理」`openPlugins` → `selectPanel('plugins')`；失败时返回 `false` 并在面板内提示，不静默无动作；「回到首页」 |
| 项目（新增） | `no996.projects` | `-1` / 项目 | `sidebar/ProjectsPanel.tsx` | `GET /api/workbench-knowledge/projects`（知识库维护项目主数据；仅白名单 id/name/category/owner/goal/next/delivery/drafts 数量，丢弃 hash/路径等） | 「打开知识库面板」`openKnowledge` → `selectPanel('no996.workbench-knowledge')`；失败时返回 `false` 并提示；「回到首页」 |

### 各面板诚实边界

- **智能体**：展示当前空间 `templates` 的真实数量（临时空间为 5 套 / 29 个岗位预设，实时计算，不硬编码）与各模板岗位 chip；已采用模板从 `/local/v1/stage3/state` 读取，未采用时显示空态与「去首页预览并采用」。官方 Agent Teams 区读取最近根会话的 `session/projections`：无根会话 → `unbound` 空态；有根会话但 `agentTeam.enabled=false` → `disabled` 说明；启用时才显示真实 `subagentCatalog` 成员与 `agentTeam.tasks` 摘要。成员岗位**只按** `agentPreset === role.presetId` 精确匹配（匹配不到显示“未映射到当前岗位预设”，绝不按姓名/标签猜）；任务状态只读原文/既定标签，不生成百分比、不伪造成员或进度，不提供派发/发送/执行按钮。
- **工具**：能力目录展示真实 `items`（临时空间 23 项，全部 `preview_only`；`textReady/imageReady/teamObservedReady` 均为 false），用 `可用 / 待配置 / 仅预览（未接线） / 未知` 如实标注；若 `ready===0` 明确提示“没有任何标记为可用的项目”。系统概览展示真实 `product/architecture/dshVersion/nodeVersion/observedAt/subscription.note` 与插件自述条目，并在界面明确声明：**该摘要是业务服务的只读自述，不等同于官方插件管理页的实时启停/授权状态**，以官方插件管理为准；不读凭据、不登录、不执行工具、不改插件状态。
- **项目**：只读镜像知识库公开项目摘要。临时空间真实返回 0 个项目 → 显示“知识库当前没有项目”空态 + 打开知识库面板，不显示示例项目。项目卡片仅展示真实字段；缺失的负责人/目标/下一步保持 `待补充`；`delivery` 只读（人工确认的最新交付与文件是否存在），`drafts` 只提示数量且不替换正式交付。界面明确说明：项目详情/创建/交付确认在知识库「项目」页签，公开扩展点只能切到知识库**主面板**，无法定位到具体项目（知识库的 `requestKnowledgeIntent` 是模块内私有函数，未导出）；任务链接、待复核与业务复核状态尚未接入，本页不伪造。

### 输入与失败语义

- `sidebar/api.ts` 中所有请求均为 `method: 'GET'`、`credentials: 'same-origin'`、`cache: 'no-store'`；无 POST/PUT/PATCH/DELETE、无 `localStorage/sessionStorage/indexedDB/document.cookie/window.open/postMessage`、无 `dangerouslySetInnerHTML`、无轮询定时器（`AgentsPanel` 只在挂载/手动刷新/切换会话时读取；若注入的 `sessions.list.subscribe` 存在则订阅并在清理时退订）。每次异步读取使用 `AbortController` + `alive`/effect cleanup，迟到响应不会写入已卸载或已切换的面板。
- 加载中：`role="status"` + `data-no996-side-state="loading"`；失败：`role="alert"` + 面板内重试按钮 `data-no996-side-retry`，不回落样例；工具面板两路数据用 `Promise.allSettled` 独立容错，状态区分 `ready / partial / error`；项目 404 额外提示“知识库插件可能已在本空间停用，或项目资料路由尚未接线”，非 404 显示服务端真实错误信息。
- `openPlugins`/`openKnowledge` 捕获 `layout.selectPanel` 的抛错并返回布尔值；失败时在面板显示 `data-no996-side-error="navigation"` 提示，不改变当前选中面板。

## 3. 可访问性、样式与停用释放

- 每个新面板根节点：`<section data-no996-sidebar-panel="agents|tools|projects" data-no996-side-state="..." aria-label="不加班 · …概览" aria-labelledby="...">`；语义化 `h1/h2/h3`、`dl/dt/dd`、`ul/li`；所有交互均为原生 `<button type="button">` 或带 `<label>` 的原生 `<select>`；`aria-current` 选中态由官方侧栏维护；`data-no996-side-icon="agents|tools|projects"` 与 `active` 态反映在图标。
- 样式全部在新建 `plugins/workbench-brand/src/client/sidebar.css`，选择器限定在 `.no996-side-*` / 插件自有属性；经 `index.tsx` 的 `import sidebarCss from './sidebar.css'` 拼入既有 `<style data-no996-brand>` 注入并在 `ctx.effect` 释放时一起移除。未改 `stage3.css`（无需额外改动）。无 `:root` 改写、无官方类名覆盖。
- 颜色使用 `--dsw-alias-*` / `--dsw-radius-*` 语义令牌与回退；对 `body[data-ds-dark-theme]` / `html.dark` 提供显式暗色覆盖；窄屏断点 `980 / 760 / 560px`、`min-width: 0`、`overflow-wrap: anywhere`、`overflow-x: hidden`、原生 `select` 宽 100%；`prefers-reduced-motion: reduce` 下压缩动效；`button:focus-visible`/`select:focus-visible` 有 2px 品牌描边。
- 卸载/停用清理：所有 slot 注册包在 `ctx.effect(ctx.slots.inject(...))` 中；新增面板不注册全局监听器/定时器，effect cleanup 取消 fetch 并退订 sessions 订阅；品牌插件停用时入口、面板、样式随既有注册/样式 disposer 一并释放（`brand.test.mjs` 断言 16 个注册全部 `disposed`、样式节点移除、dispose 后无非预期导航）。

## 4. 测试、构建与真实浏览器证据

### 4.1 本地单测

```sh
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-brand/*.test.mjs
```

结果：**10 tests / 10 pass / 0 fail**。

- 更新 `tests/local/workbench-brand/brand.test.mjs`：注册总数 16；`sidebar.panellist` 4 项（`no996.workbench -10 首页`、`no996.agents -5 智能体`、`no996.tools -3 工具`、`no996.projects -1 项目`，首页保持第一且新增项在官方 order 0 插件之前）；4 个 main 与 panellist 同 key；未注册 `sidebar/root/sidebar.workspaces/sidebar.settings/sidebar.session.action/sidebar.toggle.badge` 等遮蔽槽；`sidebar.footer.action` 仍只有空间切换 `order -50`；两个 `settings.section` 与两个 icon 保持；新 main 注入的 `openWorkbench/openConversation/openPlugins/openKnowledge` 行为（`openConversation` 选 null、`openPlugins` 选 `plugins`、`openKnowledge` 在未注册时返回 false 且不导航并告警、模拟注册知识库 main 后只选 `no996.workbench-knowledge`）；样式含 `.no996-side-page`/`.no996-side-glyph` 且不含 `:root`；构建产物含新 key、数据属性、只读同源路由与知识库 key。
- 新增 `tests/local/workbench-brand/sidebar.test.mjs`：`model.ts` 纯函数归一化/白名单（能力目录、系统概览、知识库项目、组织模板与采用状态）、`preview_only` 诚实标签、缺失布尔值保持未知、项目缺失字段保持空（UI 显示“待补充”）、`delivery/drafts` 计数、`agentPreset` 精确匹配（按名称永不匹配）、未知任务状态不被猜测、`formatTimestamp`/错误提示；静态检查 `sidebar/api.ts` 仅 GET、无存储/凭据/弹窗/消息通道、面板无直接 `fetch`、无伪造样例夹具、三面板 `aria-label`/`role=alert/status`/重试属性存在、`sidebar.css` 无 `:root` 且规则限于 `.no996-side-*`。

### 4.2 构建

```sh
node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs
```

最终产物：`plugins/workbench-brand/lib/client.js` **2,971,449 bytes**，mtime **2026-12-19 21:59:59.588 +0800**；`lib/client.js.map` 3,449,157 bytes（同一 mtime）。构建只有既有 `stage3/island/island.css` 被标记为无副作用的 ignored-bare-import 警告（该 CSS 由 `Stage3Island` 显式注入，非本轮新增问题）。最终构建后未再修改客户端源码（仅更新测试/探针脚本/文档）。

### 4.3 独立真实浏览器 E2E（新探针，临时数据）

脚本：`.verify/sidebar06/e2e-sidebar.mjs`（未跟踪证据；`startWorkbenchService` 临时 dataRoot + 真实官方 Host + 无头 Chrome，`port: 0`，无模型调用）。

结果：**ALL_OK assertions=27，exit 0；`pageErrors=[]`**。唯一 `badResponses` 是探针主动注入的 `404 /api/workbench-knowledge/projects`（期望中的失败态验证）。日志：`.verify/sidebar06/e2e-sidebar.log`，结构化结果：`.verify/sidebar06/summary.json`。

覆盖：

- 侧栏 DOM：官方「首页/插件/自动化任务/记忆/知识库/更多」与底部空间切换器都保留；三个新入口 glyph 存在；顺序为 `首页 → 智能体 → 工具 → 项目 → 插件 → 自动化任务 → 记忆 → 知识库 → 更多`；点「智能体」后图标 `active` 更新。
- 智能体：真实 `/local/v1/stage3/templates` 得 5 套模板、29 个岗位 chip；`adoptedTemplateId=null` 显示未采用空态；官方投影初始空态可能观察到 `unbound` 或 `disabled`（有根会话但未启用团队），均为明确空态；「进入原生对话」通过 `selectPanel(null)` 切回官方对话（无第二聊天面板）。
- 工具：真实能力目录 23 项与系统自述 5 个插件条目全部与接口计数一致；`counts=23:0:0:23:0`（23 项全部仅预览）、`ready=0` 警告出现；显示“不等同官方插件管理实时状态”说明；点「打开官方插件管理」后官方 `插件` 行 `aria-current=page` 且本面板卸载。
- 项目：真实 `/api/workbench-knowledge/projects` 返回 200 `{projects:[]}`、界面 `ready` + 0 项空态（无示例项目）；注入 404 后界面 `error` + 停用/未接线提示 + 重试按钮，取消注入并重试恢复真实状态；注入合成 200（仅客户端渲染验证，非真实项目）后单卡片显示真实白名单字段、缺失字段 `待补充`、`drafts` 提示、未泄露 `/secret/path` 额外字段；点「打开知识库面板」后官方邻接 `知识库` 行 `aria-current=page`。
- 主题/响应式：1440 浅/暗下三个面板卡片背景/文字随 `body[data-ds-dark-theme]` 切换（`pageBg=rgb(21,21,23)`、`cardBg=rgb(35,35,36)`、`cardColor=rgb(249,250,251)`）；三个面板分别在 1440 暗色、820 与 390 窄屏检查 `documentElement.scrollWidth <= innerWidth + 1` 均通过（截图见下）。
- 合成官方投影客户端绑定（明确不是真实团队运行）：在独立 page 拦截 `/api/session/projections` 返回合成响应（2 名成员、2 条任务 + 子会话 `agentPreset`），经官方「新建会话」得到根会话后打开「智能体」→ `data-no996-side-team="enabled"`，2 个成员/2 条任务渲染；`child-copy` 的 `agentPreset=no996-brand-copywriter` 精确匹配为「品牌整案交付组 · 文案岗」；`child-extra` 的未知 preset 如实显示“未映射到当前岗位预设”；任务状态 `in_progress/completed` 与标题/负责人如实；「刷新只读状态」后仍保持 2 名成员。未点击合成的「打开成员会话」，未调用 `subagents/prompt` 或任何写入接口。
- 截图（`.verify/sidebar06/`，未跟踪）：`01-agents-light-1440.png`、`02-tools-light-1440.png`、`03-projects-light-1440.png`、`03b-knowledge-opened.png`、`04-agents-dark-1440.png`、`05-tools-dark-1440.png`、`06-projects-dark-1440.png`、`07-projects-narrow-820.png`、`08-projects-narrow-390.png`、`09-agents-projection-synthetic.png`、`10-tools-narrow-820.png`、`11-agents-narrow-820.png`、`12-agents-narrow-390.png`。

### 4.4 既有 `e2e-spaces.mjs` 回归

未改、未覆盖 Lead 的既有证据目录：将 `tests/local/workbench-app/e2e-spaces.mjs` 复制到 `.verify/sidebar06/e2e-spaces-regression.mjs`（只把 `outDir` 改为 `.verify/sidebar06/e2e-spaces-regression`），用**最终构建**运行：

结果：**ALL_OK assertions=50，exit 0；`pageErrors=[]`、`badResponses=[]`**。日志：`.verify/sidebar06/e2e-spaces-regression.log`。

回归观察：首页 09 概览与官方设置 09 分节仍 ready；07 空间切换取消/继续/选空间/回原 origin 正常；三视图预览/采用持久化、3D 画布与拖动、强制无 WebGL 降级、键盘/暗色/820、合成投影、定向修改回执、记忆 A/B 隔离与双 Cookie 均通过；回 A 后的侧栏正文已包含 `首页 智能体 工具 项目 插件 自动化任务 记忆 知识库 更多`，既有入口未被挤掉。

## 5. 未实现项、缺口与未验风险

1. **“对话”未作为新 panellist 行加入（公开槽位缺口）。** `sidebar.panellist` 的行点击固定 `selectPanel(id)` 且必须存在同 key main，无法直接用公开槽位在图标行执行 `selectPanel(null)` 或 `startSession`。官方已有「新会话」按钮与原生会话树；首页、智能体、工具、项目面板均提供回到首页/进入原生对话的入口，`conversation.input.right` 品牌快捷入口保持。若产品坚持在侧栏顶部出现名为「对话」的独立图标行，需要上游给 panellist 行动作扩展或走窄 Fork/替换整棵侧栏的专项决策，本轮未做，也未造重复聊天。
2. **侧栏字面顺序仍被官方入口穿插。** 目标顺序“首页 / 对话 / 智能体 / 工具 / 项目 / 记忆 / 知识库”中，官方「插件」（0）与「自动化任务」（10）必然落在「项目」（-1）与「记忆」（40）之间；本轮不遮蔽/不搬移官方入口。首页保持第一，新增三类紧接在首页之后。也未新增自定义分组/折叠条（沿用官方 list、More 菜单与固定机制）。
3. **项目深链/任务复核未接。** 知识库客户端打开具体项目/页签的 `requestKnowledgeIntent` 是模块内私有函数，不是公开布局 API；公开 `layout.selectPanel` 只能打开知识库主面板（不能定位具体项目或「项目」页签），因此项目面板只做只读摘要 + 主面板跳转，不伪造项目深链、任务链接、待复核或业务复核状态。知识库项目页签内现有真实项目详情仍通过知识库原入口使用。
4. **智能体真实团队浏览器联调未做。** 浏览器内启用态成员/任务渲染与精确 `agentPreset` 匹配用合成 `/api/session/projections` 响应验证（仅证明客户端绑定）；真实官方 Host 团队运行/派发/返工仍需后续把真实团队 E2E 与 Node 探针合并验证（见既有 `binding-06.md` 等）。未点击合成成员「打开成员会话」按钮（避免向不存在的合成子会话导航）；该按钮走既有 `uiWorkspace.openSession` 回落逻辑，仅静态/脚本断言存在。
5. **停用/每空间策略的运行时浏览器验证未覆盖。** 品牌插件停用后入口/面板/样式释放由 `brand.test.mjs` 的 fake-context 全部 `disposed` 与样式移除断言覆盖；真实 Host 运行中禁用品牌、或某空间单独停用知识库后打开项目面板的浏览器路径未在本轮专用 E2E 中跑（404/停用错误 UI 用路由注入 404 验证；知识库主面板在默认空间启用态下真实打开成功）。项目非空真实卡片在临时空库中未出现，仅由归一化单测与合成 200 路由的浏览器渲染验证。
6. **未运行全仓 `npm run typecheck` / 完整 `test:local`。** 本轮改动限定在 esbuild 打包的品牌客户端与品牌单测/探针；已运行品牌全部单测、客户端构建、新 E2E 27 断言与既有 `e2e-spaces` 50 断言回归。全仓测试未跑（避免与其他并行子任务的控制面/业务改动相互抢占与误判）。`lib/client.js` 与 `.map` 已按任务要求重建；未改 `package.json`/依赖。
