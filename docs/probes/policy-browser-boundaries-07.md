# 第 07 步补验｜真实浏览器边界：双控制页标签并发、B 空间 rail 触发器、更多插件真实禁停/恢复

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮只新增独立真实浏览器探针与本节报告，**未改生产代码**（`server/control/page.ts`、`server/control/server.ts` 均为其他任务的既有工作区改动，本轮未触碰），未改既有 `tests/local/workbench-stage3/e2e-plugin-policy07.mjs`、`tests/local/workbench-app/e2e-spaces.mjs`、其他 server/shared/package/插件/测试/总纲/交接；未重建品牌客户端，只读使用最终构建 `plugins/workbench-brand/lib/client.js` **3,066,724 B**（mtime 2026-12-19 23:04:27.196 +0800，含侧栏/协作/交接面板）。未 commit/push；仅临时 dataRoot、合成策略操作、无模型/真实凭据/外网。

本轮新增：

- `tests/local/workbench-stage3/e2e-policy-boundaries07.mjs`（新，真实官方 Host + headless Chrome）
- `docs/probes/policy-browser-boundaries-07.md`（本报告）

## 0. 结论摘要

| 项目 | 结果 |
|---|---|
| 既有 `e2e-plugin-policy07.mjs` 回归（当前最终构建） | **65/65 assertions PASS，exit 0**（未修改旧脚本；`summary.json` `ok:true`） |
| 新边界探针 `e2e-policy-boundaries07.mjs` | **106/106 assertions PASS，exit 0**；连续运行 2 次均 106/106；`pageErrors=0` |
| 是否发现真实生产 bug | **未发现**；未改生产代码 |
| 双控制页标签同步语义（实际观察） | 控制页**无轮询/推送/自动同步**：另一标签新建空间 B、或保存策略后，当前标签不会自动更新，需 reload/goto 重新读取 `GET /local/v1/spaces` |
| 双标签顺序保存 / 同时保存 | 陈旧草稿后写**最后写入胜出**（覆盖先写结果，不合并、不丢字段/不损坏）；两标签 `Promise.all` 同时点保存均 `200`、各自响应合法、磁盘最终为其中一个完整 canonical 策略；两页 reload 后显示一致；无 500/partial/corrupt/临时文件残留 |
| B 空间 rail 触发器 | 真实 280→56px rail 收起后，空间切换触发器仍可见可点、38×38 图标按钮（纯图标）、`aria-label="空间B · 切换工作空间"`、`state=ready`；点击打开弹层含“当前后台空间 空间B”及 B 的 spaceId；Escape 关闭并把焦点还给触发器；点官方按钮恢复 280px 宽栏后仍显示“当前空间 空间B” |
| 知识库插件真实禁停/恢复 | 仅停用 `no996-workbench-knowledge` 后：品牌首页仍在、`知识库` 侧栏条目精确文本 0 / nav 按钮 0、`/api/workbench-knowledge/projects` **404**、项目面板显示停用提示且“打开知识库面板”安全失败（不跳未知面板、不崩溃）；恢复后条目/API 200/知识库主面板恢复，已采用 `brand-delivery` 模板数据保留；`state/plugin-policy.json` 与官方 profile 落盘随停用/恢复变化 |
| 业务域 + 团队预设真实禁停/恢复 | 同时停用二者并重启后：品牌首页仍有根节点，`/local/v1/collaboration/state`、`/local/v1/stage3/state`、`/local/v1/capabilities/catalog`、`/local/v1/system/overview` 均 **404**；runtime overlay 去掉 business 保留 brand；`state/plugin-policy.json` 记录 team-presets；官方 profile 不含 team-presets bundle、依赖/链接保留；恢复后 API 200、overlay/profile 恢复、模板数据保留 |
| 截图 | 16 张（见 §7），均在 `.verify/phase3/policy-boundaries-ui07/e2e/` |

**证据路径（未跟踪）**

- 回归日志：`.verify/phase3/policy-boundaries-ui07/e2e-plugin-policy-regression.log`
- 新探针日志：`.verify/phase3/policy-boundaries-ui07/e2e-policy-boundaries.log`、`e2e-policy-boundaries-repeat.log`、`e2e-policy-boundaries-run1-success.log`
- 新探针 `summary.json`：`.verify/phase3/policy-boundaries-ui07/e2e/summary.json`
- 首轮测试自身测量缺陷证据（非产品失败）：`.verify/phase3/policy-boundaries-ui07/e2e-policy-boundaries-run1-test-measurement-fail.log`、`summary-run1-test-measurement-fail.json`

## 1. 环境、命令与脚本自身的一次修正

- 运行器：仓库自带 Node v24.22.3：`node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-policy-boundaries07.mjs`。
- 服务：`startWorkbenchService({ repoRoot, dataRoot: <outDir>/data, port: 0, bootstrapCode: <测试固定码>, autoEnter: true, onEvent })`；真实官方 DSH Host + Playwright 启动 `C:/Program Files/Google/Chrome/Application/chrome.exe` headless（`--no-sandbox`），视口 1440×900。每次运行重建独立临时 dataRoot（位于未跟踪证据目录）。
- 第一轮新探针在 B rail 恢复后失败于**探针自己的宽度测量**：当时 DOM 已是宽栏（`switcherClass="no996-space-switcher is-wide"`、`data-sidebar-collapsed=false`、toggle `aria-label="收起侧边栏"`、触发器 rect 248×43.78、toggle x=244），但脚本沿祖先遍历取到的容器宽仍是 56，导致断言误判。产品 UI 实际已恢复宽栏。修改新脚本 `sidebarSnapshot` 直接测量包含 toggle 的侧栏根节点（并记录 `rootClass`/`frameColumns`），未放宽任何语义断言；修正后连续 2 次 106/106 通过。首轮失败日志与 summary 已保留（见上）；既有 `e2e-plugin-policy07.mjs` 未改。

## 2. 既有策略 E2E 最终构建回归（未改旧脚本）

命令：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-plugin-policy07.mjs
```

- 结果：**65 assertions / 65 pass / 0 fail，EXIT=0**；`summary.json` `ok:true`；日志 `.verify/phase3/policy-boundaries-ui07/e2e-plugin-policy-regression.log`。
- 旧脚本仍写入 `.verify/phase3/plugin-policy-ui-07/e2e/`（该目录含旧脚本自己生成的 `summary.json` 与 9 张截图 + 临时 dataRoot；本轮运行重建）；未出现 `CONTROL_NAV_FAIL` 或 keepalive 400；65 条含当前最终构建（含新面板/侧栏）下的 A 停用 brand+memory、B 隔离、恢复流程。
- 说明：旧脚本首次运行即全绿，未修改 `e2e-plugin-policy07.mjs`，没有削弱任何断言/等待。

## 3. 双控制页标签并发 / 外部变更（新探针 §1–§3、§5）

### 3.1 两个控制页标签与共享状态

- tab1 经 `bootstrapUrl` 进入 A 建立基线并采用 `brand-delivery`（`/local/v1/stage3/state` `adoptedTemplateId='brand-delivery'`）；随后 `goto service.controlUrl` 回到控制选择页。
- tab2 在同 BrowserContext 新开页面 `goto ${service.controlUrl}#space=`：新标签无 sessionStorage token，控制页经回环 `POST /local/v1/control/reenter` 取得自己的会话；因带 `space=` 参数保持在控制选择页（未自动进入 A）。两个标签 session token 各自非空且不同（43 字符，distinct=true）。
- tab1 通过真实控制页表单创建 `空间B`：`POST /local/v1/spaces` **201 ok:true**，B 得到不同 id，`disabledPlugins:[]`。
- **tab2 初始不自动出现 B**：tab1 创建后等待约 1.1s，tab2 卡片仍仅 `["默认工作区"]`；`log TAB2_EXTERNAL_CREATE_OBSERVATION autoRefreshed:false`。`gotoControl`/reload 后 tab2 卡片为 `["默认工作区","空间B"]`。结论：控制页无自动刷新/轮询，跨标签新建空间需重新加载/重新打开控制页读取 `GET /local/v1/spaces`。

### 3.2 陈旧草稿顺序保存：最后写入胜出

| 步骤 | 真实 UI/HTTP/磁盘观察 |
|---|---|
| tab1 打开 A 策略面板 | 初始 5 项全勾选；取消勾选 `no996-workbench-brand` 后**不保存**，草稿仅 brand 未勾 |
| tab2 打开 A 策略面板 | 从持久 summary 读得 5 项全勾选；仅取消 `no996-workbench-memory` 并点击真实保存按钮 |
| tab2 保存响应 | `200 ok:true`，请求体 `{"disabledPlugins":["no996-workbench-memory"]}`，响应 `disabledPlugins=["no996-workbench-memory"]`、`restartRequired:true`（A 运行中，revision 4）；消息 `停用已保存；当前空间正在运行，请停止后重新进入使其生效。`（`data-kind=ok`、`role=status`）；磁盘与 `GET /local/v1/spaces` 均 memory-only |
| tab1 未保存前 UI | 仍显示自己的旧草稿（brand 未勾、memory 仍勾），toggle 文案还是“插件策略”，未获知 tab2 已保存；`log TAB1/TAB2_EXTERNAL` 记录此现象 |
| tab1 保存旧草稿 | `200 ok:true`，请求体 `{"disabledPlugins":["no996-workbench-brand"]}`，响应 `disabledPlugins=["no996-workbench-brand"]`、`restartRequired:true`（revision 5） |
| 最终磁盘/摘要 | `.spaces-registry.json` 与 `GET /local/v1/spaces`（tab2 读取）均为 `["no996-workbench-brand"]`；tab2 的 memory-only 被覆盖而非合并/部分混合；无 500/损坏 JSON/`.tmp`/`.lock` 残留 |
| 两页 reload 后 | 两页 A 面板均显示 brand 未勾、memory 勾选；两页 toggle 文案均“插件策略（已停用 1 项）” |

语义：控制页保存是**整组 `disabledPlugins` 最后提交覆盖**，不是字段级合并；旧标签保存旧草稿会覆盖其他标签的新保存，这是按空间策略 persisted 值的 last-write-wins，服务端最终为完整合法集合，无丢字段/损坏；不是乐观并发/冲突检测。

### 3.3 两标签同时点击保存两个不同合法策略

- 准备：两页 reload 后分别用真实复选框设 tab1 草稿 `[memory, knowledge]`（brand/business/team-presets 勾选），tab2 草稿 `[brand, business]`（memory/knowledge/team-presets 勾选）；两页均打开面板。
- 并发：`Promise.all([savePolicy(page1), savePolicy(page2)])` 同时点击两页保存按钮。
- 响应（两次运行一致）：

| 标签 | 请求体 | 响应状态/值 | revision | 消息 |
|---|---|---|---|---|
| tab2 | `{"disabledPlugins":["no996-workbench-brand","no996-workbench-business"]}` | `200 ok:true`，`disabledPlugins` 同请求体，`restartRequired:true` | 6 | `停用已保存；当前空间正在运行，请停止后重新进入使其生效。` |
| tab1 | `{"disabledPlugins":["no996-workbench-memory","no996-workbench-knowledge"]}` | `200 ok:true`，`disabledPlugins` 同请求体，`restartRequired:true` | 7 | `启用/停用已保存；当前空间正在运行，请停止后重新进入使其生效。` |

- 并发结果：无 500；两个响应均为对应的完整合法 canonical 集合；修订号互不相同（6/7）。磁盘与 `GET /local/v1/spaces` 最终等于最大修订号（tab1 rev7）的 `["no996-workbench-memory","no996-workbench-knowledge"]`，不是两个请求的混合（例如不会出现 brand+memory+knowledge 或丢字段）；无 `.tmp`/`.lock` 残留。
- 两页 reload 后：两页面板均显示 memory、knowledge 未勾，brand、business、team-presets 已勾；两页 toggle 均为“插件策略（已停用 2 项）”，与磁盘/摘要一致。
- 说明：真实浏览器 UI 同时并发仅 2 个请求；更高并发（20 个 HTTP 请求、20 个 manager 更新）见 [policy-boundaries-07.md](policy-boundaries-07.md)，本轮不重复宣称。

### 3.4 外部变更后重新加载更新 facts

- tab2（未 reload）把 A 改为仅停用 `no996-workbench-knowledge` 并保存（`200 ok:true`、`requestBody={"disabledPlugins":["no996-workbench-knowledge"]}`、`restartRequired:true`，revision 8，消息“启用已保存；当前空间正在运行…”）；磁盘/summary 立即变为 knowledge-only。
- tab1 未 reload 时仍显示上一次两标签并发后的旧状态（memory、knowledge 未勾，即旧服务端快照），**未自动同步**；日志 `TAB1_EXTERNAL_POLICY_OBSERVATION` 记录。tab1 reload 后打开 A 面板，显示仅 knowledge 未勾、其余 4 项已勾，与磁盘/summary 一致。
- 恢复知识库时反向验证：tab1 保存 `disabledPlugins:[]` 后，tab2 reload 打开 A 面板，5 项全勾且 toggle 文案回到“插件策略”（无“已停用”）。

结论：控制页保存成功后仅更新本标签本地 `spaces` 并 `render()`；其他已打开标签不会实时收到变更，需要 reload/重新打开后读取 `GET /local/v1/spaces` 才更新 facts。同一服务端最终状态完整、可复现，无部分写入/损坏。

## 4. B 空间真实 rail 触发器（新探针 §4）

进入 B（通过控制页表单真实新建 `空间B`，点击“进入空间”启动并跳转到 B 的独立官方 Host origin；默认全启用，品牌首页正常）。以下为真实 DOM/计算几何/点击结果（截图 06–09）：

| 状态 | 观察 |
|---|---|
| 宽栏基线 | 侧栏宽 **280px**；toggle `[data-sidebar-toggle]` `aria-label="收起侧边栏"`；切换器根 `.no996-space-switcher.is-wide`；触发器 `[data-no996-space-switch]` `state="ready"`、`data-no996-space-label="空间B"`、`aria-label="空间B · 切换工作空间"`、文本“当前空间/空间B”、rect **248×43.78**，可见可点 |
| 点击 `[data-sidebar-toggle]` 收起 | 侧栏宽 **56px**；`frameSidebarCollapsed=true`；toggle `aria-label="打开侧边栏"` 且**焦点留在 toggle**；切换器根 `.no996-space-switcher.is-rail`；触发器仍可见可点，rect **38×38**（位于 rail 底部），`aria-label="空间B · 切换工作空间"`、`title="当前空间：空间B（切换）"`、`state="ready"`、`data-no996-space-label="空间B"`，文本为空（纯图标，无“当前空间”小字/箭头） |
| rail 下点击触发器 | 弹出 `[data-no996-space-switch-dialog]` 可见：`role="dialog"`、`aria-label="切换工作空间"`、触发器 `aria-expanded="true"`；内容含“当前后台空间”“空间B”及 B 的真实 spaceId；弹层 310×258.77、位于 (62,577.23)，完全在 1440×900 视口内 |
| 按 Escape | 弹层移除、`aria-expanded="false"`、焦点返回空间切换触发器；B Host 页面未跳转 |
| 再点官方 `[data-sidebar-toggle]` 恢复 | 侧栏宽 **280px**，toggle `aria-label="收起侧边栏"`；切换器根 `.is-wide`；触发器宽 248、可见，文本再次显示“当前空间/空间B”，`aria-label` 含 `空间B`；截图 `09-b-sidebar-wide-restored.png` |

- 官方侧栏折叠/展开控件是 `[data-sidebar-toggle]`（见 `node_modules/@deepseek-ai/dsh-client-ui-sidebar`），本轮真实点击与焦点行为已断言。
- 首轮探针宽度测量缺陷已在本报告 §1 说明；最终探针 106/106 连续两次通过。

## 5. 更多插件真实禁停/恢复（新探针 §5–§6）

所有操作均为 A 空间控制页真实策略 UI 保存 → 点击“停止”（`200 ok:true`）→ “进入空间”启动新官方 Host；断言持久文件、官方 profile、运行时 overlay、服务事件与真实浏览器行为。`state/plugin-policy.json` 只记录受管 bundle（memory/knowledge/team-presets），不记录 runtime overlay 行（brand/business）。

### 5.1 仅停用知识库 `no996-workbench-knowledge`

- 保存：tab2 UI 勾掉知识库 → `POST .../plugin-policy` **200 ok:true**，请求体 `{"disabledPlugins":["no996-workbench-knowledge"]}`，响应 `disabledPlugins=["no996-workbench-knowledge"]`、`restartRequired:true`（A 运行中）；`.spaces-registry.json` 落盘 `["no996-workbench-knowledge"]`。
- 停止 A（`200 ok:true`，卡片变为“仅启动/进入空间”）并重新进入新 Host origin，真实观察：

| 断言/观察 | 实际值 |
|---|---|
| 品牌首页是否仍存在 | `document.title === "不加班 AI 工作台"`，`[data-no996-brand-root]`、品牌 mark、`[data-stage3-root]` 均存在；`首页` 精确文本计数 1 |
| `知识库` 侧栏入口 | 精确文本计数 **0**；`nav button[aria-label="知识库"]` 数量 **0**；保留 `记忆` 精确文本 1 / nav 按钮 1 |
| `/api/workbench-knowledge/projects` | **404**，响应体 `not found`（非 200/不可达） |
| 记忆与模板 API | `POST /api/workbench-memory/brain/snapshot` **200**；`GET /local/v1/stage3/state` **200**，`adoptedTemplateId="brand-delivery"` |
| `state/plugin-policy.json` | `{"version":1,"policyDisabled":["no996-workbench-knowledge"]}` |
| 官方 profile `dsh.profile.bundles` | 不含 `no996-workbench-knowledge`；仍含 `no996-workbench-memory`、`no996-workbench-team-presets`；`dependencies` 仍含 knowledge/memory/team-presets（保留安装/链接） |
| runtime overlay `<space>/workbench/.runtime/<id>/plugins.patch.yml` | 仍含 `no996-workbench-brand` 与 `no996-workbench-business`（只停用知识库） |
| 服务事件 | `bundle-disabled no996-workbench-knowledge:no996-workbench-knowledge:disabled-by-option` |
| 项目面板 | 打开侧栏「项目」后 `data-no996-side-state="error"`，显示“请求失败（404）知识库插件可能已在本空间停用，或项目资料路由尚未接线。本页不会用示例项目代替真实数据。”+重试；点击“打开知识库面板”出现 `[data-no996-side-error="navigation"]`：“知识库面板当前不可用（可能已在本空间停用，或尚未装配）。本页不会跳转到未知面板。”；仍停留在项目面板，无 `[data-workbench-knowledge-panel]`，页面未崩溃 |

- 恢复：tab1 重新勾选知识库保存 → `200 ok:true`，请求体 `{"disabledPlugins":[]}`，`restartRequired:true`（revision 13），`.spaces-registry.json` 清空 → tab2 reload 看到 5 项全勾、toggle“插件策略”。停止 A 并重新进入新 Host：

| 断言/观察 | 实际值 |
|---|---|
| 品牌首页/侧栏 | 标题、brand root、stage3 root 存在；`知识库` 精确文本 **1**、nav 按钮 **1**；`记忆` 精确文本 **1**、nav 按钮 **1** |
| `/api/workbench-knowledge/projects` | **200**，`{"projects":[],"revision":0}`（临时库为空；真实接口 200） |
| 记忆/模板 API | memory snapshot **200**；`/local/v1/stage3/state` **200** `adoptedTemplateId="brand-delivery"`（采用数据保留） |
| 知识库主面板 | 真实点击 `nav button[aria-label="知识库"]` 后 `[data-workbench-knowledge-panel]` 可见 |
| `state/plugin-policy.json` | `{"version":1,"policyDisabled":[]}` |
| 官方 profile | 重新含 `no996-workbench-knowledge`（memory/team-presets 仍在） |
| 服务事件 | `bundle-enabled no996-workbench-knowledge:no996-workbench-knowledge:policy-restored` |

截图：`10-a-knowledge-disabled.png`、`11-a-knowledge-disabled-projects-error.png`、`12-a-knowledge-restored.png`、`13-a-knowledge-restored-panel.png`。

### 5.2 业务域 + 团队预设 `no996-workbench-business` + `no996-workbench-team-presets`

- 保存：同时取消勾选业务域、团队岗位预设并保存：`200 ok:true`，请求体 `{"disabledPlugins":["no996-workbench-business","no996-workbench-team-presets"]}`，响应同值、`restartRequired:true`（运行中 revision 18），消息“停用已保存；当前空间正在运行，请停止后重新进入使其生效。”；registry 落盘同两项。
- 停止并重新进入新 Host（仅 business + team-presets 停用，品牌/记忆/知识库仍启用）：

| 断言/观察 | 实际值 |
|---|---|
| 品牌首页是否仍有根节点 | 标题仍 `不加班 AI 工作台`，brand root、品牌 mark、`[data-stage3-root]` 存在；**页面文本显示“推荐预览 · 尚未采用 / 尚未采用任何架构 / 0 个 AI 岗位”**，因为 `/local/v1/stage3/templates` 与 `/local/v1/stage3/state` 均 404（品牌壳仍在，业务数据不可读）；已持久化的 `brand-delivery` 恢复后仍在 |
| 业务/协作 API | `/local/v1/collaboration/state` **404**（无 body）；`/local/v1/stage3/state` **404**；`/local/v1/capabilities/catalog` **404**；`/local/v1/system/overview` **404** |
| 仍在启用的插件 | `/api/workbench-knowledge/projects` **200**、memory snapshot **200**；`知识库` 精确文本 1 / nav 按钮 1，`记忆` 1 / nav 1 |
| `state/plugin-policy.json` | `{"version":1,"policyDisabled":["no996-workbench-team-presets"]}`（business 是 runtime overlay，不在该文件） |
| 官方 profile `dsh.profile.bundles` | 不含 `no996-workbench-team-presets`；仍含 memory、knowledge；`dependencies` 仍含 knowledge/memory/team-presets（保留安装/链接） |
| runtime overlay `plugins.patch.yml` | 只剩 `no996-workbench-brand` 行，`no996-workbench-business` 行被移除 |
| 服务事件 | `plugin-skipped no996-workbench-business:disabled`；`bundle-disabled no996-workbench-team-presets:no996-workbench-team-presets:disabled-by-option` |
| 项目面板（验证知识库仍在） | 知识库启用下打开「项目」面板为 `ready`（知识库 API 200），点击“打开知识库面板”成功打开 `[data-workbench-knowledge-panel]` |

- 恢复：取消停用（全勾选）保存 → `200 ok:true`，请求体 `{"disabledPlugins":[]}`，`restartRequired:true`（revision 23）→ 停止并重新进入新 Host：

| 断言/观察 | 实际值 |
|---|---|
| 品牌首页 | 标题/roots 存在；已采用模板数据保留，`/local/v1/stage3/state` **200** `adoptedTemplateId="brand-delivery"` |
| API | `/local/v1/collaboration/state` **200**（`{"version":1,"deliveries":[],"reviews":[],"events":[],"summary":{...}}`）；`/local/v1/stage3/state` **200**；`/local/v1/capabilities/catalog` **200**；`/api/workbench-knowledge/projects` **200**；memory snapshot **200** |
| `state/plugin-policy.json` | `{"version":1,"policyDisabled":[]}` |
| 官方 profile / overlay | profile bundles 重新含 `no996-workbench-team-presets`（且含 memory、knowledge）；runtime overlay 重新包含 brand + business 两行 |
| 服务事件 | `bundle-enabled no996-workbench-team-presets:no996-workbench-team-presets:policy-restored` |

截图：`14-a-business-team-disabled.png`、`15-a-business-team-restored.png`。

- **团队预设 UI 层边界（未验，不夸大）**：本轮对 team-presets 的实际验证到“真实官方 Host 启动事件 `bundle-disabled`/`bundle-enabled` + 官方 profile bundle 移除/恢复 + 依赖保留 + 策略文件 + 恢复后业务 API/模板数据正常”为止。未在官方“新建会话 Agent 预设选择器”/Agent Presets 设置页逐个确认 29 个岗位预设卡片消失/恢复，也未调用 remote RPC `agentPresets.list` 或创建真实 session 检查 projections；官方 HTTP `/api/agents/presets` 不是本轮采用的可读 HTTP 验证端点（未把它当作已验接口）。因此不声称官方预设选择器 UI 已亲验。
- **成功停用/恢复的 5 个受管 id 覆盖**：本轮真实停用/重启/恢复覆盖了 `no996-workbench-knowledge`、`no996-workbench-business`、`no996-workbench-team-presets`；`no996-workbench-brand` 与 `no996-workbench-memory` 的停用/恢复效果由既有 65 条回归覆盖（本轮未重复停用它们）。本轮 A 全程保持品牌/记忆启用以隔离验证其余三项。

## 6. 收尾观察、错误与资源释放

- `pageErrors`：**0**（两次成功运行均为 0）。
- `badResponses`：**8**（全部为刻意验证的停用后 404；无 500）：
  - knowledge 停用时 `/api/workbench-knowledge/projects` 404 ×2（项目面板请求 + 直查）；
  - business 停用时 Host 侧 `/local/v1/stage3/templates`、`/local/v1/stage3/state`（页面请求）、`/local/v1/collaboration/state`、`/local/v1/stage3/state`（直查）、`/local/v1/capabilities/catalog`、`/local/v1/system/overview` 各 404。
- `requestFailures`：9–10 条 `net::ERR_ABORTED`（导航离开官方 Host 时 `open-in-app/apps`、`api/cuaAccess/systemStatus`、`api/skills/list` 等启动/切页请求被中止），不影响断言；非策略保存请求。
- 关闭 `service.close()` 后：A（恢复态）与 B 的官方 Host origin 均不可达且 PID 已退出（2 条断言通过）。

## 7. 截图清单（`.verify/phase3/policy-boundaries-ui07/e2e/`，未跟踪）

1. `01-a-baseline-adopted.png` — A 已采用 `brand-delivery` 基线
2. `02-tab1-created-b.png` — tab1 控制页，A 与新建 B 卡片
3. `03-tab2-saved-memory-only.png` — tab2 保存 memory-only 后
4. `04-tab1-stale-save-won.png` — tab1 旧草稿 brand-only 最后保存胜出
5. `05-tab1-concurrent-final.png` — 并发保存后 tab1 reload 的最终策略
6. `05-tab2-concurrent-final.png` — 并发保存后 tab2 reload 的最终策略
7. `06-b-sidebar-wide.png` — B 宽栏 280px、触发器“当前空间 空间B”
8. `07-b-sidebar-rail.png` — B 56px rail、38×38 空间切换图标按钮
9. `08-b-rail-dialog.png` — rail 模式打开空间切换弹层（当前后台空间 空间B）
10. `09-b-sidebar-wide-restored.png` — 恢复宽栏后触发器仍显示空间B
11. `10-a-knowledge-disabled.png` — A 仅停用知识库后的品牌首页（无知识库入口）
12. `11-a-knowledge-disabled-projects-error.png` — 项目面板 404 空态与“打开知识库面板”安全失败提示
13. `12-a-knowledge-restored.png` — A 恢复知识库后的品牌首页（知识库入口恢复）
14. `13-a-knowledge-restored-panel.png` — 点击知识库入口打开主面板
15. `14-a-business-team-disabled.png` — 业务+团队预设停用后品牌首页/根仍在
16. `15-a-business-team-restored.png` — 恢复后品牌首页与业务数据恢复

## 8. 未验证 / 剩余风险（诚实边界）

1. **无实时跨标签同步**：本轮确认了控制页不会自动把其他标签的新建空间/策略变更推送到当前标签；需要用户刷新/重新打开控制页。另注意新开无 token 的控制页标签默认经回环 reenter 并 `auto=1` 自动进入默认空间，本轮为让 tab2 留在选择页使用 `controlUrl#space=`；未修改产品行为，也不把“新标签自动进 A”当作缺陷/需求。
2. **记忆文档数据**：本轮未写入记忆文档（未创建新记忆正文/版本），仅验证记忆入口、nav 与 snapshot API 200 在知识库/业务停用期间持续可用；`brand-delivery` 模板采用数据在知识库停用及业务/团队预设停用前后均保留。记忆文档内容跨策略重启保留由既有记忆插件测试/回归覆盖，不在本轮声称。
3. **知识库非空项目/文档数据**：临时库项目为空（恢复后 `/api/workbench-knowledge/projects` 返回 `{"projects":[],"revision":0}`）；未在库内创建项目/文档后停用再确认内容逐字节保留；本轮断言了官方 profile 保留依赖/链接、状态文件清空、API/面板恢复。
4. **团队预设官方 UI/真实团队投影**：如上，未逐个验证官方 Agent 预设选择器/设置页 29 个岗位消失与恢复，也未启用真实 Agent Teams / 派发；仅以真实 Host 启动事件、官方 profile bundle、策略文件、运行时 overlay 与业务 API/模板数据验证。官方预设 UI 的浏览器级验收留待后续专项。
5. **真实活跃任务/待审批 busy 保护**：本轮所有停/启均在无活跃任务（`activeTasks=0, pendingApprovals=0`）下执行；`SPACE_BUSY` 由 [policy-boundaries-07.md](policy-boundaries-07.md) 的 manager + HTTP 测试覆盖，本轮未注入真实任务/审批。
6. **高并发/故障注入**：浏览器仅 2 个 UI 并发保存 + 顺序陈旧草稿覆盖；未在浏览器做 20 并发或磁盘满/权限失败/网络中断注入。后端 20 并发与 stop 交错见既有 `policy-boundaries-07.md` 与 `policy-boundaries.test.ts`。
7. **业务域停用后的品牌首页**：观察到业务 API 404 时品牌首页仍渲染壳与根节点，但退化为“推荐预览·尚未采用/0 个 AI 岗位”文案（因为 templates/state 不可读）；恢复后恢复为已采用 `brand-delivery`。这是实际行为记录，未修改 UI。
8. **最终构建**：仅按记录大小/mtime 只读验证 `plugins/workbench-brand/lib/client.js`（3,066,724 B，2026-12-19 23:04:27）；未重建客户端。控制面 keepalive 400/`CONTROL_NAV_FAIL` 本轮所有 `goto` 均未复现（全部一次 200），未改 `server/control/server.ts`。
