# 第 07 步补验｜按空间插件策略面向用户控制页 UI（控制页 + 真实官方 Host + Chrome）

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮在 [space-policy-07.md](space-policy-07.md) 已落地的后端/控制面 API 之上，为控制页每张空间卡片补齐“插件策略”开关面板，并用临时 dataRoot 下真实官方 Host + headless Chrome 走完 **停用 → 重启生效 → 第二空间隔离 → 恢复生效** 全流程。**未 commit/push，未改 `plugins/**`、`shared/**`、其他 `server/**`、`package.json/node_modules`、既有 `tests/local/workbench-app/e2e-spaces.mjs`、总纲/交接；未触碰个人 profile/凭据，未调用真实模型；未修改 `server/control/server.ts`。**

本轮改动文件（仅这些）：

- `server/control/page.ts`：内嵌 CSS 与 `CONTROL_PAGE_JS`（控制页 UI、状态与保存逻辑）。
- `tests/local/control/control-page.test.ts`：扩展 Node vm 假 DOM 桩（属性/checkbox/拦截 fetch）并新增 2 个插件策略交互测试。
- `tests/local/workbench-stage3/e2e-plugin-policy07.mjs`：新增真实浏览器 E2E。
- `docs/probes/plugin-policy-ui-07.md`：本报告。

## 0. 结论摘要

- 控制页每张空间卡片新增可访问的“插件策略”开关按钮（`data-plugin-policy-toggle="<spaceId>"`，带 `aria-expanded` / `aria-controls`），展开面板列出 5 个复选框（`data-plugin-policy-checkbox="<pluginId>"`，中文标签 + canonical id），初始勾选严格来自 `summary.disabledPlugins`（已启用 = 未出现在禁用列表）。
- 保存按钮 `data-plugin-policy-save="<spaceId>"` 只调用既有 `POST /local/v1/spaces/:id/plugin-policy`（`Authorization: Bearer` + 浏览器同源 `Origin`，请求体严格 `{disabledPlugins: string[]}`）。保存期间按钮禁用并显示“正在保存…”，复选框禁用；成功后更新本地 `spaces`/`summary` 并 `render()`，面板保持展开、已保存勾选不被重置，`data-plugin-policy-message="<spaceId>"` 显示“启用/停用已保存；当前空间正在运行，请停止后重新进入使其生效”或“启用/停用已保存；下次启动生效”；失败时既有 `#notice` 显示服务端字面错误，面板内消息为错误态，未保存勾选保留可重试。
- 真实官方 Host + Chrome 终版 E2E：**65 assertions / 65 pass / 0 fail**；控制面单测 **22/22 pass**；`tsc -p tsconfig.local.json --noEmit` 通过。
- 真实浏览器观察：A 停用 brand + memory 并停止重进后，官方 Host 标题回到原生 `DeepSeek Harness`，`[data-no996-brand-root]` / `[data-no996-brand-mark]` / `[data-stage3-root]` / `.no996-s3` 全部不存在，“首页”“记忆”精确文本计数均为 0，记忆 API 返回 `404 not found`；B 仍为品牌首页 `data-stage3-root`、空间切换器 `data-no996-space-label="空间B"`、记忆面板可用，`/local/v1/stage3/state` 的 `adoptedTemplateId` 为 `null`（A 已采纳 `brand-delivery`）；A 恢复并停止重进后品牌首页与记忆入口/API 均恢复。落盘 `.spaces-registry.json` 与 `state/plugin-policy.json` 断言通过。

## 1. 实现（`server/control/page.ts`）

### 1.1 模块状态与数据来源

`CONTROL_PAGE_JS` 顶部新增模块状态（`render()` 重建卡片后仍保持）：

```js
var openPolicySpaces = {}   // spaceId -> 是否展开
var policyDrafts = {}       // spaceId -> { pluginId: 已启用(boolean) }（未保存草稿）
var policyPending = {}      // spaceId -> 保存请求进行中
var policyMessages = {}     // spaceId -> { kind: 'ok'|'error', text }
var PLUGIN_POLICY_OPTIONS = [
  { id: 'no996-workbench-brand', label: '不加班品牌/首页' },
  { id: 'no996-workbench-memory', label: '记忆' },
  { id: 'no996-workbench-knowledge', label: '知识库' },
  { id: 'no996-workbench-business', label: '业务域（stage3/面板/交付）' },
  { id: 'no996-workbench-team-presets', label: '团队岗位预设（29 个 Agent 预设）' },
]
var PLUGIN_POLICY_NOTE = '停用只影响此空间；记忆/团队预设官方 profile 将不再启用，运行中的空间需停止并重新进入后生效；不影响其他空间；不删数据。'
```

- 初次展开面板时 `policyDraftFromSummary(summary)` 按 `summary.disabledPlugins` 生成草稿：`checked = !(disabledPlugins 含该 canonical id)`，不写死全启用；重新加载控制页时草稿为空，会再次从服务端列表投影初始化（E2E 中重新加载页面后 brand/memory 仍为未勾选已验证）。
- `policyDraftFor(summary)` 只创建一次草稿，之后展开/收起、保存中/失败后的 `render()` 均使用同一草稿，不会静默重置用户未保存的勾选。
- 保存请求体从**提交时快照** `copyPolicyDraft(draft)` 计算，只发送 canonical 顺序且未启用的 id。

### 1.2 卡片 DOM、数据属性与可访问性

每张 `.space-card` 在既有操作按钮之后渲染：

| 元素 | 数据/可访问属性 | 说明 |
|---|---|---|
| 开关按钮 `.btn.ghost.policy-toggle` | `data-plugin-policy-toggle="<spaceId>"`、`aria-expanded="true|false"`、`aria-controls="plugin-policy-panel-<spaceId>"`、`type="button"` | 文案 `插件策略`；已停用 >0 项时为 `插件策略（已停用 N 项）`。点击仅切换 `openPolicySpaces[spaceId]`（首次展开初始化草稿）并 `render()`；原生按钮支持键盘 Enter/Space。 |
| 面板 `.policy-panel` | `id="plugin-policy-panel-<spaceId>"`、`data-plugin-policy-panel="<spaceId>"`、`role="group"`、`aria-label="插件策略：<空间名>"` | 仅展开时渲染；先渲染 `.policy-note` 说明（含“停用只影响此空间；记忆/团队预设官方 profile 将不再启用，运行中的空间需停止并重新进入后生效；不影响其他空间；不删数据。”）。 |
| 5 个复选框 `input.policy-checkbox` | `type="checkbox"`、`data-plugin-policy-checkbox="<pluginId>"`、`data-plugin-policy-space="<spaceId>"` | 包在 `label.policy-option` 内，文本框 `.policy-option-text` 为 `中文建议（canonical id）`，原生 label 关联；`checked` 来自草稿（初始来自 summary）；`change` 只更新草稿；`disabled = pending || busy`。 |
| 保存按钮 `.btn.primary` | `data-plugin-policy-save="<spaceId>"`、`type="button"` | 正常文案 `保存插件策略`；请求中 `正在保存…` 且 `disabled=true`（全局 `busy` 时也禁用）；点击调用 `savePluginPolicy(spaceId)`。 |
| 结果消息 `.policy-message` | `data-plugin-policy-message="<spaceId>"`、`data-kind="ok|error"`、`role="status|alert"` | 保存后渲染在面板底部；面板收起再展开或后续 `render()` 仍保留在 `policyMessages` 中。 |

样式仅追加在 `CONTROL_PAGE_CSS`，全部使用既有主题变量（`--panel-border`、`--bg`、`--muted`、`--accent`、`--ok-soft/--ok`、`--danger-soft/--danger` 等），沿用 `color-scheme: light dark` 与 `@media (prefers-color-scheme: dark)`；未引入外部资源、内联脚本或内联样式。复选框补充了 `:focus-visible` 轮廓，按钮沿用既有 `.btn:focus-visible`。

### 1.3 保存流程（`savePluginPolicy(spaceId)`）

1. 防护重入 `if (policyPending[spaceId]) return`；找到当前空间视图，取 `previousDisabled = summary.disabledPlugins`、草稿快照，组装 `disabledPlugins`。
2. 置 `policyPending[spaceId]=true`、清该空间旧消息、清全局 `notice`，同步 `render()`：按钮变“正在保存…”且禁用、复选框禁用，面板仍展开，勾选由草稿保持。
3. `api('/local/v1/spaces/' + encodeURIComponent(spaceId) + '/plugin-policy', { method:'POST', body:{ disabledPlugins } })`；非 `200 / ok:true` 抛 `payloadError(res, fallback)`（保留服务端字面消息，如 `SPACE_INVALID_PLUGIN_POLICY` 的未知 id 消息）。
4. 成功：
   - 若有 `value.space.summary` 则替换本地 `spaces[k]` 为该最新视图，再强制 `spaces[k].summary.disabledPlugins = saved.slice()`（以响应的 canonical `value.disabledPlugins` 为准）；
   - 若当前草稿仍等于提交快照（保存期间没有更新的未保存变化）才把草稿同步为服务端结果；否则保留更新的草稿；
   - 依据保存前/后相对变化得出 `启用已保存` / `停用已保存` / `启用/停用已保存`（幂等重提按当前是否停用选择“停用已保存”或“启用已保存”）；
   - 后缀由 `value.restartRequired === true` 决定：`；当前空间正在运行，请停止后重新进入使其生效。` 或 `；下次启动生效。`；
   - `policyMessages[spaceId] = { kind:'ok', text }`，并 `setNotice('info', message)`，`policyPending=false` 后 `render()`；面板保持展开、消息节点可见。
5. 失败：`CONTROL_UNAUTHORIZED` 走既有 `showAuthError` 并清 pending；其余错误 `literal = fmtError(err)` → `setNotice('error', literal)`（既有 `#notice` 字面错误）+ `policyMessages[spaceId] = { kind:'error', text:'保存失败：' + literal }`，保留草稿，清 pending 后 `render()`，保存按钮与复选框恢复可用。

不自动调用 stop/start；运行中的空间只返回 `restartRequired=true` 并提示用户显式停止/重新进入，活跃任务/审批语义保持由既有控制面 `stop` 保护决定。

## 2. 测试与结果

### 2.1 控制面测试（Node vm 假 DOM + 真实控制面 HTTP + fake Host）

`tests/local/control/control-page.test.ts`：

- 扩展 `FakeElement` 支持 `checked`、`attributes`、`setAttribute/getAttribute`；`runPage` 增加可选 `fetchWrapper` 拦截，用于验证 pending 与失败路径。
- 新增测试 1：两空间 + 预置 `space-other` 持久策略；断言面板初始收起、`aria-expanded/aria-controls`、说明文案 5 个要点、5 个复选框顺序与初始全勾选、标签含中文建议与 canonical id；`space-other` 从 summary 读取知识库未勾选；取消 brand/memory 后未保存前服务端为空；点击保存 → 消息 `停用已保存；下次启动生效。`、`data-kind/role`、notice、面板保持展开、勾选保持、开关文案“已停用 2 项”、`GET /local/v1/spaces` 精确 `["no996-workbench-brand","no996-workbench-memory"]`、`space-other` 保持 `["no996-workbench-knowledge"]`；全部重新勾选保存 → `启用已保存；下次启动生效。`、summary 清空。
- 新增测试 2：拦截 `POST .../plugin-policy` 挂起请求，断言保存期间按钮禁用/“正在保存…”/复选框禁用/面板与勾选保持；释放后返回 `400 SPACE_INVALID_PLUGIN_POLICY` 字面错误 → `#notice` 为字面错误、内联消息 `data-kind="error"` `role="alert"`、未保存勾选（brand 未勾）保留、按钮恢复；重试成功 → 提交的是保留草稿（仅 brand 停用），消息成功态，summary 精确。

命令与结果：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/control/control-page.test.ts tests/local/control/control-http.test.ts tests/local/control/control-plane.test.ts
```

- **22 tests / 22 pass / 0 fail**（`control-page.test.ts` 6、`control-http.test.ts` 7、`control-plane.test.ts` 9；仓库自带 Node v24.22.3）。
- 类型检查：`node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false` → **exit 0，无输出**。

### 2.2 真实浏览器 E2E

脚本：`tests/local/workbench-stage3/e2e-plugin-policy07.mjs`

```powershell
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-plugin-policy07.mjs
```

- 启动 `startWorkbenchService({ repoRoot, dataRoot: <outDir>/data, port: 0, autoEnter: true, bootstrapCode: <测试固定码> })`，真实官方 DSH Host + Playwright `chromium` 启动 `C:/Program Files/Google/Chrome/Application/chrome.exe` headless；仅使用临时 dataRoot 与合成数据，不使用模型/真实凭据。
- 初始经 `service.bootstrapUrl` 进入 A 后，同一标签页经 `page.goto(service.controlUrl)` 回控制页；控制页凭本标签页 `sessionStorage` 的控制面 token 停留在选择页（不意外 autoEnter）。本轮所有控制页 `page.goto` 均返回 `200`，**未复现 keepalive 失败**（无 `CONTROL_NAV_FAIL`），因此未改 `server/control/server.ts`。
- 输出目录：`<repo>/.verify/phase3/plugin-policy-ui-07/e2e/`（未跟踪；`summary.json`、截图、临时 dataRoot 每次运行重建）。
- 终版结果：**65 assertions / 65 pass / 0 fail**；终版脚本连续运行两次均 65/65 通过（每次重建独立临时 dataRoot），`summary.json` 的 `ok: true`。主日志 `.verify/phase3/plugin-policy-ui-07/e2e-run.log`，重复运行日志 `.verify/phase3/plugin-policy-ui-07/e2e-run-repeat.log`。

#### 关键真实结果（终版运行）

| 阶段 | 断言/观察 | 真实结果 |
|---|---|---|
| 初次进入 A | 品牌首页基线 | `document.title === '不加班 AI 工作台'`，存在 `[data-stage3-root]`、`[data-no996-brand-root]`、品牌 mark；点击采纳 `brand-delivery` 后 `/local/v1/stage3/state` `adoptedTemplateId === 'brand-delivery'`。截图 `01-space-a-default-enabled.png`。 |
| 控制页打开 A 面板 | 初始勾选/标签/说明/暗色/键盘 | 5 个复选框初始全部 `checked`；标签依次为“不加班品牌/首页（no996-workbench-brand）”“记忆（no996-workbench-memory）”“知识库（no996-workbench-knowledge）”“业务域（stage3/面板/交付）（no996-workbench-business）”“团队岗位预设（29 个 Agent 预设）（no996-workbench-team-presets）”；说明 5 个要点齐全。模拟 `colorScheme: dark` 后 `.policy-panel`/卡片/文字计算颜色均变化（截图 `02b-control-policy-a-dark.png`）；重新加载页面后对 A 开关按真实键盘 Enter 展开成功（`aria-expanded=true`）。 |
| A 取消 brand+memory 保存 | POST 请求/响应/消息/面板/持久化 | 请求体严格 `{"disabledPlugins":["no996-workbench-brand","no996-workbench-memory"]}`；响应 `200 ok:true`、`disabledPlugins` 精确两项、`restartRequired:true`（A 正在运行）；消息为 `停用已保存；当前空间正在运行，请停止后重新进入使其生效。`（`data-kind="ok"`、`role="status"`，`#notice` 同文）；面板保持展开，brand/memory 仍未勾、其余仍勾，开关文案“插件策略（已停用 2 项）”；`GET /local/v1/spaces` 与 `.spaces-registry.json` 均为精确两项。截图 `02-control-policy-a-open.png`、`03-control-policy-a-saved.png`。 |
| 停止 A 并重新进入（策略生效） | 官方 Host 真实 UI | 控制页 A 卡片点“停止”返回 `200 ok:true` 后出现“仅启动”，再点进入；新 Host 地址（端口不同）。`title === 'DeepSeek Harness'`（不再是品牌标题）；`[data-no996-brand-root]` / `[data-no996-brand-mark]`（含 `.no996-brand-mark`）/ `[data-stage3-root]` / `.no996-s3` 均为 false；`getByText('首页',{exact:true}).count() === 0`、`getByText('记忆',{exact:true}).count() === 0`，无 `[class*="nwm-"]`；`POST /api/workbench-memory/brain/snapshot` 返回 **404**（body `not found`）；页面仍为官方原生壳（侧栏含“插件/自动化任务/知识库/更多/工作区 默认工作区”，主区“探索未至之境 / 新会话”，无品牌/记忆自有入口）。截图 `04-space-a-disabled-brand-memory.png`。`spaces/space-main/state/plugin-policy.json` 为 `{"version":1,"policyDisabled":["no996-workbench-memory"]}`，`.spaces-registry.json` 仍为精确两项。事件：`plugin-skipped no996-workbench-brand:disabled`、`bundle-disabled no996-workbench-memory:...:disabled-by-option`。 |
| 控制页新建并进入 B | UI 表单/默认全启用/隔离 | 真实填 `#space-label` = `空间B` 提交 `#create-form`，`201 ok:true`，卡片出现；B 的 id 由管理器生成（与 `space-main` 不同），`disabledPlugins: []`；B 策略面板初始 5 项全勾选，A 的“已停用 2 项”不串到 B（截图 `05-control-two-spaces-and-b-policy.png`）。进入 B：独立官方 Host authority；`title === '不加班 AI 工作台'`，`[data-stage3-root]`/`[data-no996-brand-root]`/品牌 mark 均存在；sidebar footer 空间切换器 `data-no996-space-switch-state="ready"` 且 `data-no996-space-label="空间B"`；精确文本“记忆”计数 1，真实点击后出现“新建记忆”按钮且 snapshot API `200`；`/local/v1/stage3/state` `adoptedTemplateId === null`（A 为 `brand-delivery`）；事件显示 B 三个受管 bundle 均 `added`。截图 `06-space-b-default-enabled.png`。 |
| 回控制页重新加载并恢复 A | summary 初始化/键盘/保存/持久化 | 重新打开控制页后对 A 用键盘 Enter 展开面板：初始勾选来自持久 summary —— brand/memory 未勾，knowledge/business/team-presets 已勾；勾选 brand+memory 后保存，请求体 `{"disabledPlugins":[]}`、响应 `200 ok:true`、`disabledPlugins:[]`、`restartRequired:true`；消息 `启用已保存；当前空间正在运行，请停止后重新进入使其生效。`；面板保持展开且 5 项全勾；`GET /local/v1/spaces` 与 `.spaces-registry.json` 中 A、B 均为 `[]`。截图 `08-control-policy-a-restored.png`。 |
| 停止 A 再进入（恢复生效） | 品牌首页/记忆入口/状态保持 | `title === '不加班 AI 工作台'`、`[data-stage3-root]`/`[data-no996-brand-root]`/品牌 mark 恢复；精确文本“记忆”计数 1、snapshot API `200`、真实点击记忆入口出现“新建记忆”按钮；先前采纳的 `brand-delivery` 仍在（`/local/v1/stage3/state` `adoptedTemplateId === 'brand-delivery'`）；事件 `bundle-enabled no996-workbench-memory:...:policy-restored`；`state/plugin-policy.json` 变为 `{"version":1,"policyDisabled":[]}`。截图 `09-space-a-restored.png`。 |
| 收尾 | 错误/关闭 | `PAGE_ERRORS count=0`；`BAD_RESPONSES` 仅 1 条为刻意检查的 A 停用后 `/api/workbench-memory/brain/snapshot` 404；`REQUEST_FAILURES` 6 条为官方 Host 启动/切页时被中止的 `open-in-app/apps`、`api/cuaAccess/systemStatus`、`api/skills/list`、`api/session/create`、`api/workspace/initializeDefault` 类启动请求（`net::ERR_ABORTED`），无断言受影响。`service.close()` 后 A（恢复态 Host）与 B 的官方 Host 监听端口/进程均释放（2 项断言通过）。 |

截图路径（均在 `.verify/phase3/plugin-policy-ui-07/e2e/`，未跟踪）：

- `01-space-a-default-enabled.png`
- `02-control-policy-a-open.png`
- `02b-control-policy-a-dark.png`
- `03-control-policy-a-saved.png`
- `04-space-a-disabled-brand-memory.png`
- `05-control-two-spaces-and-b-policy.png`
- `06-space-b-default-enabled.png`
- `08-control-policy-a-restored.png`
- `09-space-a-restored.png`

证据文件：`.verify/phase3/plugin-policy-ui-07/e2e/summary.json`、`.verify/phase3/plugin-policy-ui-07/e2e-run.log`、`.verify/phase3/plugin-policy-ui-07/e2e-run-repeat.log`。

## 3. 持久化落盘（真实文件断言）

- `<dataRoot>/.spaces-registry.json`：`spaces[].disabledPlugins` 是唯一策略持久来源。E2E 在每次保存后立即读文件断言：A 为 `["no996-workbench-brand","no996-workbench-memory"]`；B 为 `[]`；恢复后 A/B 均为 `[]`；停止/重启官方 Host 后仍保持。
- `<dataRoot>/spaces/<spaceId>/state/plugin-policy.json`：受管 bundle 的策略停用记录。A 停用并重启后为 `{"version":1,"policyDisabled":["no996-workbench-memory"]}`（brand 是 runtime overlay，不在受管 bundle 记录中）；恢复并重启后为 `{"version":1,"policyDisabled":[]}`。

## 4. 未验证 / 已知边界

1. **双窗口/多标签页并发**：单页控制流程 + 重新加载读 summary 已验证；两个控制页/窗口同时保存同一空间、或另一标签页自动刷新策略未验证（当前无轮询/推送同步，需刷新或重新打开控制页读取最新 `GET /local/v1/spaces`）。
2. **B 的 rail（收起侧栏）切换器**：仅验证宽栏 footer `data-no996-space-switch-state="ready"` 与 `data-no996-space-label="空间B"`；未在折叠 rail 宽度下验证空间切换器展示。
3. **活跃任务/待审批 busy 保护**：E2E 使用控制面默认 `activityProbe`（activeTasks/pendingApprovals 均为 0），未在真实有活跃任务/待审批时点击“停止”；`SPACE_BUSY` 保护由既有控制面单测覆盖，但真实任务下策略重启需用户等任务结束后手动停止，本轮未做真实任务注入。
4. **五个插件并非全部逐个在浏览器验证效果**：E2E 端到端验证 `no996-workbench-brand` + `no996-workbench-memory` 的停用/恢复与 B 的全启用隔离；`knowledge`/`business`/`team-presets` 的复选框渲染、初始勾选、API 保存同路径由静态测试与面板断言覆盖，但未逐一在真实浏览器里取消保存并检查对应面板/功能消失（`knowledge` 侧栏入口在 A 停用 brand/memory 时仍可见，符合未被禁用）。
5. **真实服务端失败注入/网络中断**：保存失败字面错误、pending 禁用、草稿保留由 `control-page.test.ts` 的拦截 fetch 验证；E2E 仅覆盖真实成功路径与 A 停用后记忆 API 404。
6. **官方 Host 暗色主题**：控制页暗色验证为 Playwright `emulateMedia({ colorScheme: 'dark' })` 下 `.policy-panel`/卡片/文字颜色变化与截图；不涉及官方 Host 的暗色渲染。
7. **控制面 keepalive**：本轮真实 E2E 的 `page.goto(service.controlUrl)` 均返回 200，未观测到 keepalive 失败或 `ECONNRESET`；未修改 `server/control/server.ts`。
