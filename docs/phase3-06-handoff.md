# 阶段三 06–09 交接｜第 06 步首轮落地（2026-12-19）

当前分支 `feat/desktop-plugin`，未 commit/push/发布。本轮把目标接到总纲 06–09；只完成了第 06 步的第一阶段（模板/预设/首页三视图/3D 渲染骨架），**06 仍进行中，07–09 未开始**，不得把本轮当 06 全部验收。

## 第 7 轮实际结果（2026-12-19，收尾；授权边界内完成）

**第 06–09 步在用户授权边界内已完成并留证；真实模型/真实订阅登录/额度/生图仍按用户明确要求待授权补验。** 本轮补验 07 浏览器并发/rail/更多插件禁停、08 真实官方主题点击/窄屏/WebGL 上下文丢失，发现并修复一个真实暗色主按钮对比度缺陷。未 commit/push/发布。

### 07 浏览器边界补验（新增探针，未改生产）

- 新增 `tests/local/workbench-stage3/e2e-policy-boundaries07.mjs` 与报告 `docs/probes/policy-browser-boundaries-07.md`；未改 `server/control/page.ts`/`server.ts`、旧 `e2e-plugin-policy07.mjs`、客户端或后端；证据 `.verify/phase3/policy-boundaries-ui07/`。
- 既有策略 E2E 最终构建回归：`e2e-plugin-policy07.mjs` **65/65 PASS**（日志 `.verify/phase3/policy-boundaries-ui07/e2e-plugin-policy-regression.log`）。
- 新边界 E2E：**106/106 PASS，连续 2 次全绿，pageErrors=0，16 张截图**（`e2e/summary.json`、`e2e-policy-boundaries.log`、`e2e-policy-boundaries-repeat.log`）。首轮仅探针自身侧栏宽度测量过宽（DOM 已宽栏但祖先容器测得 56），改为测侧栏根节点后两次全绿，失败日志保留为 `e2e-policy-boundaries-run1-test-measurement-fail.log`，非产品缺陷。
  - **双控制页标签**：tab2 打开 `controlUrl#space=` 独立 token 停留选择页；tab1 新建 `空间B` 后 tab2 不自动刷新，reload 才见 A+B。陈旧草稿：tab1 未保存取消 brand → tab2 保存 memory-only → tab1 保存旧草稿 brand-only，**最后写入胜出**覆盖，无合并/部分混合，两页 reload 一致。`Promise.all` 双页真实点击保存两个不同合法策略：两响应均 200、完整 canonical 集合、`restartRequired=true`、修订 6/7；磁盘/摘要等于 rev7 完整集合 `[memory, knowledge]`，两页 reload 后一致显示停用 2 项，无 500/JSON 损坏/临时文件残留。外部变更 tab2 knowledge-off 后 tab1 未 reload 仍旧、reload 更新、恢复后另一页 reload 变 5 项全勾。**控制页无实时跨标签推送，需刷新/重开；服务端持久完整、最后写入胜出。**
  - **B 空间 rail**：宽栏 280px trigger 显示“当前空间 空间B”（`aria-label="空间B · 切换工作空间"`，248×43.8）；真实点击 `[data-sidebar-toggle]` 收起至 56px rail、焦点留 toggle；trigger 可见可点 **38×38** 图标、纯图标文本空、state=ready、`aria-label` 仍含空间B；点击弹层 `role=dialog` 含“当前后台空间 空间B”与 spaceId、完全在 1440×900 内；Escape 关闭还焦点给 trigger；再点官方按钮恢复 280px 宽栏仍显示空间B。
  - **knowledge 真实禁停/恢复**：仅停 knowledge 时品牌首页仍存在；侧栏「知识库」精确文本 0/nav 按钮 0；`/api/workbench-knowledge/projects` **404**；项目面板显示停用/404 提示，打开知识库面板不切换不崩溃；`policyDisabled:["no996-workbench-knowledge"]`，官方 profile 移除 bundle 但保留依赖/链接，事件 `bundle-disabled knowledge:disabled-by-option`；恢复后入口/API 200/主面板恢复，`brand-delivery` 数据保留，profile 重新含 knowledge，事件 `bundle-enabled policy-restored`。
  - **business + team-presets 真实禁停/恢复**：停用后品牌壳仍在但显示“推荐预览·尚未采用 0 个 AI 岗位”；`/local/v1/collaboration/state`、`/local/v1/stage3/state`、`/local/v1/capabilities/catalog`、`/local/v1/system/overview` 均 **404**；`policyDisabled:["no996-workbench-team-presets"]`，profile 移除 team-presets 保留依赖，runtime overlay 去掉 business 行，事件 `plugin-skipped business:disabled` 与 `bundle-disabled team-presets:disabled-by-option`；knowledge/memory API 仍 200。恢复后 API 200、overlay/profile 恢复、`adoptedTemplateId="brand-delivery"` 保持、事件 `bundle-enabled team-presets:policy-restored`。
  - 边界：未在官方 Agent 预设选择器/设置页逐张确认 29 个岗位卡片消失恢复（依据真实 Host 启动事件、官方 profile、策略文件与恢复后 API/数据）；未调用 remote preset projection；未写真实记忆/知识库项目文档；无真实任务/审批 busy 注入（后端注入测试已证）。

### 08 真实浏览器补验与真实缺陷修复

- 新增 `tests/local/workbench-stage3/e2e-theme08.mjs` 与报告 `docs/probes/theme-08-browser.md`；证据 `.verify/phase3/theme08/`（`summary.json`、`e2e-theme08.log`、36 张截图）。首轮探针真实结果 **282/285，3 失败同源**；Lead 修复后真实复跑 **285/285 PASS，exit 0**（`.verify/phase3/theme08-round7.log`、更新 `summary.json`）；`pageErrors=[]`、`consoleErrors=[]`、`badResponses=[]`、`externalRequests=[]`。
- **真实官方主题点击**（未直接改 attr/localStorage）：实际路径 侧栏账号菜单 `[aria-label="账号菜单"]`（更多）→ menuitem「设置」→ `role=dialog` → 通用设置 → 外观；三个真实 `type=button`（`aria-pressed`）「浅色」「深色」「跟随系统」。初始 `html[data-ds-theme-source=system]`/`color-scheme:light`/无 body dark 属性/品牌变量 `#C44812`/根背景 `rgb(255,255,255)`；点深色：source `dark`、`color-scheme:dark`、`body[data-ds-dark-theme]` 出现、品牌变量 `#FF8A4C`、根背景 `rgb(21,21,23)`、详情 `rgb(35,35,36)`、标题 `rgb(249,250,251)`、3D `--night=1`，关闭设置保持、重载后仍深色且设置显示深色按下；点浅色：source `light`、暗色属性移除、品牌变量回 `#C44812`，三视图背景/详情/卡片/标题逐项等于基线；补测跟随系统：`emulateMedia({colorScheme:'dark'})` 后真实点跟随系统 → system+暗色生效，改 light 自动回浅色，随后点回浅色。截图 `theme01-settings-dark-1440.png` 等。
- **真实缺陷与修复（Lead）**：官方真实暗色下 `.no996-s3__topActions .no996-s3__btn--primary`（“已采用 · 当前架构”，三视图共用）原 `color:#fff` 配官方暗色品牌变量 `#FF8A4C`，对比度 **2.34:1**（`stage3.css` 第 228 行深色字被后续第 239 行同选择器 `color:#fff` 覆盖；visual08 手工只加 body 属性而品牌变量仍浅色 `#C44812`，白字 4.91 恰好过关，故漏检）。已修 `plugins/workbench-brand/src/client/stage3/stage3.css`：暗色主按钮显式 `background:#ff8a4c; color:#23140c; border-color:transparent`，删除后置白色覆盖；重建最终 `plugins/workbench-brand/lib/client.js` **3,066,695B，mtime 2026-12-19 23:41:18**（build 警告仅首版 Island.tsx side-effect CSS import 被摇掉——由 `Stage3Island` runtime 注入 `island.css` 解决，构建仍 ready）。修复后 `e2e-theme08` 285/285；`e2e-visual08` **296/296 ALL_OK / 23 截图 / 最低暗色对比 5.58**（`.verify/phase3/visual08-round7.log`，原 4.9 提升）；`e2e-spaces` **50/50 ALL_OK / pageErrors=[]/badResponses=[]**（`.verify/phase3/e2e-spaces-round7.log`）。报告顶部已追加修复后最终状态注；其余暗色探测项：平面除主按钮最低 5.58、3D 除主按钮最低 6.79、工作群除主按钮最低 5.58、协作面板 12 项全 ≥4.5；浅色主文本 ≥4.5，辅助小字最低 3.32/3.51 满足 3.2/3.0 辅助门槛。
- **侧栏/窄屏**：1440 宽 280px（toggle 28×28）↔ rail 56px；rail 触发器 38×38、label“默认工作区 · 切换工作空间”、state ready、文本空、可命中；空间弹层 `role=dialog` 310×258.8 完整视口内，3 按钮可命中，Escape 还焦点，再 toggle 恢复 280px。820 自动 rail 56px，真实点「打开侧边栏」手动展开 280px（is-wide、触发器 248px、root 540、无横向溢出），再点回 56px rail+38px 触发器。700（<768 drawer）隐藏抽屉，可见可命中 **28×28** `[data-sidebar-opener]`「打开侧边栏」。480×800/390×844 三视图 doc/body/root scrollWidth==视口；tabs 三枚都在视口/模式条内可真实切换、role/aria/tabindex 正确；详情/协作面板无横向溢出（390 协作面板 ready、scrollWidth 360<=362，最大右缘 363<=390）。390 点 opener 打开 280px 模态抽屉（role=dialog aria-modal=true aria-label=导航，焦点入抽屉）；空间弹层 310×258.8 在 (12,521.2) 完整在内；关弹层焦点回 SpaceSwitcher 且抽屉仍开；点「收起侧边栏」关闭，mask opacity=0/pointer-events=none，焦点回 28px opener。截图 `sidebar-rail-1440.png`、`sidebar-expanded-820.png`、`narrow-390-drawer-open.png`、`narrow-390-group-collab.png` 等。
- **真实 WebGL context lost/恢复/回收**：HeadlessChrome 158，WebGL2，`ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)`。`WEBGL_lose_context.loseContext()` 触发 `isTrusted=true` trusted `webglcontextlost`（defaultPrevented=true），canvas 1→0，`.home-island` 仍 1，应用降级为静态两张 1764×1134 data-URL webp（`.home-island__still` 可见、762×490，naturalWidth>0）非空白；名牌仍可切详情、缩放按钮仍改变 still transform；无 page/console error（`ctx03-context-lost-fallback-1440.png`）。`restoreContext()` 后旧 canvas 触发 trusted `webglcontextrestored` 且旧 gl.isContextLost false，但 canvas 仍 0、旧 canvas detached、静态降级保持 → **自动重挂/自动恢复渲染未实现**（现状，当前静态降级可用）；用户路径真实点平面卸载 island（canvas/home 0，选中岗位保持文案岗）→ 再点 3D 创建全新 WebGL2 canvas（sameCanvasAsLost=false、drawingBuffer 953×653、isLost=false、2 标签、详情仍文案岗；`ctx05-island-remounted-after-loss-1440.png`）。卸载回收：新 canvas 1 → 切平面 → canvas 0/home 0、oldLost=true、旧 context 通过 dispose 回收（observer 1 次 lost）→ 回 3D 新 canvas 不同元素 healthy；`performance.memory` JS 堆示例 57.04MB→54.99MB→56.70MB（噪声大，仅观察，不代表 GPU 显存回收量化）。
- 边界未验：其他浏览器/GPU/纯软件渲染、真实触屏/真机、真实 OS 主题变化（用 emulateMedia + 真实点击官方按钮）、hover/禁用/focus 配色全枚举、其他 `.no996-s3__btn--primary` 实例逐一测量、GPU 显存真实量化、完整屏幕阅读器审计；`restoreContext` 自动重挂为后续增强，当前静态降级 + 切视图恢复路径已验。

### 第 7 轮最终验证与目标状态（Lead 汇总）

- 既有加载回归：完整测试 **310/310**、类型检查通过、预设 29/5 一致（第 6 轮最终，之后仅新增 E2E 探针与暗色 CSS/构建，无单测语义改动）；`e2e-spaces` 最终构建 **50/50**；`e2e-visual08` **296/296**（minDarkContrast 5.58）；`e2e-plugin-policy07` **65/65**；`e2e-policy-boundaries07` **106/106**（两次）；`e2e-theme08` **285/285**；`e2e-collaboration09` **66/66**（第 6 轮最终构建后复跑）；`e2e-transfer06` **39/39**；`tests/local/workbench-brand/*.test.mjs` **10/10**。
- 最终品牌客户端 `lib/client.js` 3,066,695B，2026-12-19 23:41:18。总纲 06–09 行更新为第 7 轮最终状态。证据未跟踪 `.verify/`；未 commit/push/发布。
- **目标在用户授权边界内标记完成**：06/07/08/09 核心实现、自动化验收与证据已具备；明确待授权补验的真实模型、真实订阅登录/额度/生图、真实团队非合成投影浏览器全链路不计为已完成实机验证，后续仅在用户授权时补验，不主动登录/消耗额度。已记录后续增强（context restore 自动重挂、跨标签实时同步、真实 503 浏览器 UI、交付引用存在性/跨进程锁、官方预设选择器逐卡验证、GPU 显存量化等）。

## 第 6 轮实际结果（2026-12-19，最新状态以此为准）

**本轮补上 06 真实投影驱动的交接动效、07 并发/活跃任务后端边界测试，并完成二次回归。** 目标仍 active；真实模型/订阅登录按用户授权待补验；剩余可补验项见末尾。未 commit/push/发布。

### 06 交接动效 `transfer` 真实事件接线（生产已落地）

- `transfer06` 修改 `plugins/workbench-brand/src/client/stage3/Stage3Home.tsx`、`Stage3Island.tsx`，新增 `tests/local/workbench-stage3/e2e-transfer06.mjs`、报告 `docs/probes/transfer-06.md`；未触碰 `island/stage.ts`、`island/Island.tsx`、`api.ts`、`CollaborationPanel`、providers/sidebar/SpaceSwitcher/server/shared/已有 e2e-spaces。重建 `plugins/workbench-brand/lib/client.js` **3,066,724B，mtime 2026-12-19 23:04:27.196 +08:00**（sourcemap 3,571,676B，同 mtime）。
- 事件源与判定：唯一来自 `refreshProjection` 成功返回的官方 `session/projections` 快照（沿用现有 4 秒轮询/刷新，无新计时器）。与上一次**成功应用**的基线按 `taskId` 比较；仅当同会话、同模板、双方 `enabled=true`、旧/新 `ownerId` 均非空且不同、二者均在本次成员目录中按 `agentPreset === role.presetId` 精确映射到不同岗位且工位 0..6 真实入座时，生成 `transfer = {from: oldOwnerMemberId, to: newOwnerMemberId, seq}`（`seq` 页面实例内单调递增），透传 `Stage3Island` → 首版 `Island` 的 `transfer` prop。不触发：初始基线、无变化刷新、仅 revision/subject/status 变化、任务重排、`none→owner`、`owner→none`、新 taskId、未映射成员、无 `agentPreset` 成员、旧 owner 未映射、刷新失败（保留上次成功基线，不伪造、不重置；恢复后真实变化才触发）、模板/会话切换后的首次刷新（新基线）、仅切视图/重选角色。
- 消费与展示：不在 3D 时保留最近一次 `pendingTransfer`（后续刷新不重复生成 seq）；进入 3D 后首版 `Island` 校验入座并调用 `onTransfer`，父级验证 seq/from/to 才清 pending、标 accepted 并写 `role="status" aria-live="polite"` 文本「已观测任务交接：角色A → 角色B」。根容器数据属性 `data-stage3-transfer-from/to/seq`、`data-stage3-transfer-accepted`（仅回调后 true）等；切平面重选再回 3D 不重播同一 seq（accepted 历史不重置）；模板/绑定会话切换清除 pending/accepted 并重置基线（模板切换已 E2E，绑定会话切换仅代码保证）；同快照多任务换负责人按 taskId 升序只取第一条（不排队/不补播）。
- **真实边界修复**：强制无 WebGL 时 `Stage3Island` 原来 `useState(true)` 首帧先挂载 `<Island>` 一帧，导致 fallback 前 `onTransfer` 被误触发、假称已展示；改为 `useState(probeWebgl)` 首帧即判定降级。E2E 实测 no-WebGL 页面 7 席位 fallback、pending seq1 保持未接受、无 accepted/status 文本（`07-fallback-pending-not-accepted.png`）。
- E2E `e2e-transfer06.mjs`：**39 断言 ALL_OK / 8 张截图 / pageErrors=[] / consoleErrors=[] / badResponses=[] / promptCalls=0**（`.verify/phase3/transfer06-run6.log`、`.verify/phase3/transfer06/summary.json`；截图 `00-plane-pending-seq1.png`、`01-transfer-envelope-island.png`、`02-transfer-accepted-island.png`、`03-return-island-no-replay.png`、`04-second-transfer-seq2-island.png`、`05-multitask-seq3-island.png`、`06-live-transfer-seq4-island.png`、`07-fallback-pending-not-accepted.png`）。覆盖：初始/无变化刷新不触发；平面 pending seq1 未 accepted；进 3D 接受 seq1（from/to/task/seq/角色、状态文本、真实 canvas）；测试侧采样确认原 `.home-island__letter` 信封实际位移；切平面重选再回 3D 无重播（`acceptedHistory=1`、`acceptedRemoved=0`、信封未再动）；同 owner rev/标题变化与任务重排不触发且 UI 真实更新；`none→owner`/`owner→none`/未映射/无 `agentPreset`/旧 owner 未映射不触发；注入刷新失败显示真实错误不伪造，恢复后 seq2 一次；同快照双任务变化稳定选 `task-1` 得 seq3；已在 3D 时实时变化直接接受 seq4；模板切换清理 pending/accepted 并切回无跨模板误报；强制无 WebGL 新页面 pending seq1 未接受、7 席位降级。E2E 的 `/api/session/projections` 为合成官方投影，真实的是官方 Host/模板采用路由/首版 Island/WebGL 渲染；`onTransfer` 表示首版已接受并 `stage.send`，不是动画完成回执；reduced-motion 或静帧降级不保证可见动效；同快照仅展示 taskId 最小一条。

### 07 并发策略/活跃任务停止保护后端边界测试（未改生产）

- `policy-boundaries06` 新增 `tests/local/workbench-stage3/policy-boundaries.test.ts`（5 tests）与报告 `docs/probes/policy-boundaries-07.md`；未改生产代码。用 fake runtime + 注入 activity map + 真实控制面 HTTP（端口 0 bootstrap Bearer）。
- 覆盖：
  1. 同一 `SpaceManager` 并发 20 个不同合法策略更新：全部 fulfilled、修订连续 `2..21`、manager.get/list 与磁盘一致、字段完整/canonical 有序/无重复 id、无 JSON/ENOENT/EPERM/临时文件/锁残留、无关空间未受影响。
  2. 真实控制面 HTTP 并发 20 合法 POST + 3 非法 POST：合法全 `200` 且 `restartRequired=true`、修订连续；非法全 `400` 明确错误码；无 `500`；最终 GET summary 与磁盘/最大修订响应一致、未热重启、无临时文件/锁残留。
  3. Manager 级 busy：运行中 `updatePluginPolicy` 成功 `restartRequired=true`、持久化但 runtime `closes=0`；`activeTasks=1` 与 `pendingApprovals=1` 分别令 `manager.stop` 返回 `SPACE_BUSY`，实例仍 running/ready、修订/策略不变；双清零后 stop 成功，再 start 捕获到新实例 `disabledPlugins` 为持久策略；busy 下非法策略被拒且不变更。
  4. HTTP busy：stop 两种 busy 均 `409 SPACE_BUSY`；非法策略 `400` 不改写；清零后 stop→start 生效并携带持久策略。
  5. `updatePluginPolicy` 与 `stop` 并发交错 8 轮：策略不丢、最终 stopped、磁盘/内存一致、无临时文件/锁残留。
- 结果：新测试单独 **5/5**（连续 9 次 5/5）；新测试+spaces/control/adapter 相关 **59/59**；全量 **310/310**；真实发现未复现并发保存或 busy 缺陷——`activityProbe` 确实在 `SpaceManager.stop` 内部生效，无需改生产。未验：真实浏览器双标签外部变更即时同步、真实官方 Host 任务/审批统计接入 activityProbe（本轮 fake runtime+注入，默认 0/0）、跨进程多 manager 高竞争/磁盘故障注入/启动中 `startPromise` 与策略更新交错压测。

### 第 6 轮最终验证（Lead 汇总）

- `tsc -p tsconfig.local.json --noEmit --pretty false`：通过（`.verify/phase3/typecheck-round6.log`）。
- `node scripts/generate-team-presets.mjs --check`：`OK no996-workbench-team-presets: 29 presets across 5 templates are up to date.`
- `node_modules/node/bin/node.exe scripts/test-local.mjs`：**310 tests / 310 pass / 0 fail**（`.verify/phase3/test-local-round6.log`；含新增 `policy-boundaries` 5、collaboration 9、business host 7、brand/sidebar 10、control 22 等）。
- 真实 Host+Chrome（最终 build 3,066,724B 23:04:27）：
  - 交接动效 `e2e-transfer06.mjs`：**39/39 ALL_OK / 8 截图**（`.verify/phase3/transfer06-run6.log`）。
  - 官方空间 `e2e-spaces.mjs`：子任务最终构建下只读回归 **50/50 ALL_OK**（`.verify/phase3/e2e-spaces-transfer06-final.log`）。
  - 协作 UI `e2e-collaboration09.mjs`：Lead 复跑 **66/66 ALL_OK**（`.verify/phase3/e2e-collaboration09-round6.log`）。
  - 08 视觉 `e2e-visual08.mjs`：Lead 复跑 **296/296 ALL_OK / 23 截图**（`.verify/phase3/visual08-round6.log`，最低暗色对比 4.9）。
  - 07 `e2e-plugin-policy07.mjs` 第 4 轮曾 65/65；本轮 brand 增协作/交接面板后**尚未复跑**（逻辑未触策略 UI，建议第 7 轮补一次）。
- 证据均未跟踪 `.verify/`，未 commit/push。

### 当前剩余（第 7 轮可收尾）

1. **07 浏览器边界**：复跑 `e2e-plugin-policy07.mjs`；真实双标签并发保存/外部变更刷新观察；B rail 空间切换器；knowledge/business/team-presets 逐个（或至少 knowledge）真实浏览器禁停/恢复；真实 Host activityProbe 接入评估（目前默认 0/0，fake runtime 才证明 busy 保护）。
2. **08 浏览器边界**：官方设置实际点选切换主题（当前靠 body 属性+计算色）、<560px/手动展开 rail、真实 WebGL context lost 恢复/显存回收量化。
3. **06/09 共同**：真实模型与真实团队浏览器运行按用户授权待补验（可用假模型/官方 Host 时另立授权边界；当前浏览器投影为合成，真实 Host/模板/Island/WebGL/业务路由/持久化是真实）；可补真实非空知识库项目卡片、按空间禁知识库真实 Host 回退、rework 交付引用存在性校验/跨进程锁/错误码枚举等加固。
4. 上述非授权边界补完后，读 goal 评估是否标 complete；当前保持 active，不虚报真实模型/订阅/额度/生图已完成。

## 第 5 轮实际结果（2026-12-19，最新状态以此为准）

**本轮把 09 协作审核返工 UI 接通已有真实业务后端，并完成真实 Host+浏览器 E2E。** 目标仍 active（真实模型/订阅登录待用户授权；06/07/08 若干边界未验，见下）。未 commit/push/发布。

### 09 工作群「协作与复核」生产 UI（生产已落地）

- `collab-ui09` 新增 `plugins/workbench-brand/src/client/stage3/CollaborationPanel.tsx`（约44KB）与 `collaboration.css`（约18.8KB），修改 `stage3/api.ts`（仅追加 collaboration API 封装/类型，保留既有导出）、`Stage3Home.tsx`（仅 `mode==='group'` 下挂载面板并传共享状态）、`src/client/index.tsx`（import collaboration.css 拼入样式文本）；重建 `plugins/workbench-brand/lib/client.js` **3,057,604B，mtime 2026-12-19 22:30:23 +08:00**（sourcemap 3,557,762B）。未改 providers/sidebar/SpaceSwitcher/Island/server/shared/business/package。报告 `docs/probes/collab-ui-09.md`；E2E `tests/local/workbench-stage3/e2e-collaboration09.mjs`。
- 位置与交互：工作群 `.no996-s3-group` 第二行全宽区块「协作与复核（业务记录）」（`.no996-collab*`），挂载 GET `/local/v1/collaboration/state`、卸载 abort、无轮询；无假聊天/假任务。面板根 `data-no996-collab-root`、`data-collab-status=loading|ready|error`、`data-collab-delivery-count/approved-count/returned-count/open-rework-count`、`data-collab-summary*`、反馈 `data-collab-feedback`+`data-collab-last-action`。
- 新建交付引用：需要共享选中的真实绑定成员（`selectedRole`+按 `agentPreset` 匹配的 `selectedMember`）、绑定原生主会话 `boundSessionId`、以及投影真实任务；缺失时禁用并显示 `data-collab-create-disabled-reason`。`data-collab-task-select`/`data-collab-task-option` 来自真实 `tasks`（显示 subject/revision，自动带 taskRevision）；作者由选中岗位/成员决定（`data-collab-author-role/member`）；输入 `data-collab-note`（≤2000）、`data-collab-evidence-refs`（按行/逗号拆数组，最多20×300）、可选 `data-collab-deliverable-id/version`（仅引用不复制正文）；提交 `data-collab-create-delivery`，pending 禁用；成功清空表单并用真实响应 `state` 更新，不修改官方 tasks；失败 `data-collab-create-error` 显示真实 code/message/HTTP status 并保留输入。若同 taskId 有退回交付显示 `data-collab-rework-hint`（`mode=rework|awaiting-return`）；`round`/`reworkOfDeliveryId` 不传、由后端状态机自动决定（只读展示响应）。
- 交付/审核列表：`data-collab-delivery` 按 state 展示 round/taskId/task 标题/作者岗位与成员/taskRevision/note/evidenceRefs/deliverable 引用/reworkOf（`data-collab-delivery-round/status/task`、`data-collab-rework-state=open|created`、`data-collab-rework-of`）。状态由 `state.reviews` 与后续 deliveries 推导（pending/approved/returned；不自己发明业务状态）。关联 `data-collab-review*` 展示决定、原因、审核岗位/成员、时间。所有按钮键盘可达、role status/alert、亮暗主题（暗色对比 ≥11.84）、820px 无横向溢出（root `scrollWidth=clientWidth=734`）。
- 独立审核：`data-collab-review-form`、`data-collab-reviewer-role`、`data-collab-reviewer-member`、`data-collab-review-reasons`、`data-collab-approve="<deliveryId>"`、`data-collab-return="<deliveryId>"`、`data-collab-review-disabled-reason`。审核岗位/成员仅列出当前真实已绑定、**非作者角色与非作者成员**、且未审过该交付的成员；无默认选择（需要用户显式选择）。若没有可用独立成员显示禁用原因。退回原因留空时前端 `role=alert` 拦截且不发请求（后端另有 400 `RETURN_REASONS_REQUIRED` 测试）；通过可带原因/证据。API 错误如 `ROUND_NOT_OPEN`/`SELF_REVIEW_FORBIDDEN`/`DELIVERY_RETURNED`/`DUPLICATE_REVIEW` 原样显示 `code：message（HTTP status）`，保留输入，不伪成功；成功用真实响应 `state` 更新且不改官方 tasks、不自动发布。
- 真实 Host+Chrome E2E（`e2e-collaboration09.mjs`）**66/66 断言 ALL_OK / 9 张截图**；Lead 第 5 轮终版复跑同 **66/66 ALL_OK**（`.verify/phase3/e2e-collaboration09-round5.log`）；截图 `.verify/phase3/collab-ui09/{00-empty-ready-1440,01-round1-created,02-round1-returned,03-round2-created,04-round2-approved,04b-round2-approved-card,05-dark-theme-1440,06-narrow-820,07-after-reload}.png`。
  - 真实部分：官方 Host、真实业务路由 `/local/v1/collaboration/*`、真实磁盘持久化（round1→round2→approved 刷新后仍在）、真实错误 409/400 状态码、暗色/820px 视觉。合成部分：`/api/session/projections` 为 `page.route` 合成官方投影（至少两个绑定成员：文案岗 child-copy、独立审核岗 child-reviewer；任务 task-1 rev3），**不是真实模型/真实团队运行**；`promptCalls=0`，无模型请求；`pageErrors=0`。
  - E2E 流程：初始空态 summary 0 → 选文案岗/任务 task-1 填 note/evidenceRefs 创建 round1（真实 POST 201、UI 卡片/接口持久化、mock tasks 仍 rev3/原状态）→ 直接 `page.evaluate` POST 自审用同角色/同成员得真实 409 `SELF_REVIEW_FORBIDDEN`×2、state 不变（UI 选项已排除作者）→ 独立审核岗清空原因点退回被前端拦截/无记录；真实直接 POST 得 400 `RETURN_REASONS_REQUIRED`→ 填原因退回真实 201，UI 显示退回记录/原因、summary returned=1/openRework=1，旧交付审核按钮锁定且直接 POST approve 旧交付得 409 `DELIVERY_RETURNED`、state 仅一条 return → 创建同 task-1 第二笔交付自动 round2 关联 round1（真实 POST 201）→ 选择独立审核岗通过真实 POST 201，summary 最终 `deliveryCount:2,approvedCount:1,returnedCount:1,openReworkCount:0`，无发布/tasks 改写 → 直接重复审核同 delivery 同 reviewer 得 409 `DUPLICATE_REVIEW`×2、非法组合/`ROUND_NOT_OPEN` 409、测试注入 500 一次 UI 显示真实错误并保留输入不伪成功 → 页面刷新后两条交付/两条 review/事件仍在。真实拒绝 409×5+400×1，预期注入 500×1；`expectedBad=8`，非预期网络错误 0。
- 当前 09 边界/未验：真实模型/真实订阅登录/额度/生图工具回执与附件按用户授权边界保持待补验（三订阅不重测、不要求登录）；E2E 的 Agent Teams 任务/成员仍为合成投影（真实的是 Host/业务路由/存储与后端状态机）；真实 503 `STORAGE_UNAVAILABLE` 浏览器 UI 未触发（读取错误重试实现 + 单测）；交付 `deliverableId` 引用存在性未校验、跨进程同空间文件锁未做、新业务错误码未加入共享枚举；其他浏览器/触屏/≤680px 规则未做真实断言。

### 06/07/08 第 5 轮回归

- 最终构建 3,057,604B（22:30:23）下 Lead 重跑 `e2e-spaces.mjs`：**50 断言 ALL_OK，pageErrors=[]，badResponses=[]**（`.verify/phase3/e2e-spaces-round5.log`，含 09 协作面板挂载后首页/空间/三视图全部既有断言）。
- 08 视觉 E2E 第 5 轮复跑（协作面板加入工作群后）：**296/296 ALL_OK / 23 截图 / 最低暗色对比 4.9**（`.verify/phase3/visual08-round5.log`）。
- 06/07 其他既有边界与第 4 轮一致：07 双窗口/多标签并发、B rail、活跃任务 `SPACE_BUSY`、knowledge/business/team-presets 逐个真实浏览器禁停恢复仍未补验；06 真实模型/真实团队浏览器三视图、`transfer` 真实事件交接动效、真实非空项目卡片浏览器路径、按空间禁用知识库真实 Host 回退仍未验；08 官方设置实际点选主题、<560px/手动展开 rail、真实 WebGL context lost 恢复/显存回收量化未验。

### 第 5 轮最终验证（Lead 汇总）

- `tsc -p tsconfig.local.json --noEmit --pretty false`：通过（`.verify/phase3/typecheck-round5.log`）。
- `node scripts/generate-team-presets.mjs --check`：`OK no996-workbench-team-presets: 29 presets across 5 templates are up to date.`
- `node_modules/node/bin/node.exe scripts/test-local.mjs`：**305 tests / 305 pass / 0 fail**（`.verify/phase3/test-local-round5.log`）；品牌测试 10/10（含 sidebar6+brand4）、协作后端 9/9、business-host 7/7、控制页/控制面 22/22 等。
- 真实 Host+Chrome：
  - `e2e-collaboration09.mjs` **66/66 ALL_OK**（`.verify/phase3/e2e-collaboration09-round5.log`）；子任务首次也 66/66。
  - `e2e-spaces.mjs` **50/50 ALL_OK**（`.verify/phase3/e2e-spaces-round5.log`）。
  - `e2e-visual08.mjs` **296/296 ALL_OK**（`.verify/phase3/visual08-round5.log`）。
  - 第 4 轮 07 `e2e-plugin-policy07.mjs` **65/65 ALL_OK**（`.verify/phase3/e2e-plugin-policy-round4.log`；本轮仅 brand 增协作面板/样式，未触碰策略 UI/API；第 5 轮未复跑该脚本，若继续收尾应补一次回归）。
- 证据均未跟踪 `.verify/`，未 commit/push。

### 第 6 轮建议（收尾补验，若继续）

1. 07 补验并复跑：双窗口/多标签并发保存、B rail 触发器、真实活跃任务/待审批 `SPACE_BUSY` 停止保护、knowledge/business/team-presets 逐个真实浏览器禁停恢复；补跑 `e2e-plugin-policy07.mjs` 确认 brand 新面板无回归。
2. 08 补验：官方设置实际点击切换主题、<560px/手动展开 rail、真实 WebGL context lost 恢复/显存回收量化；保留 296 回归。
3. 06 补验：`transfer` 真实事件接线（基于官方任务/交接状态，不伪造）；真实模型/假模型五套模板逐一审核返工 E2E（若可把合成投影替换为真实官方 Host team + 假模型，并覆盖三视图真实成员点击/打开原生成员会话）；真实非空知识库项目卡片与按空间禁用知识库真实 Host 回退。
4. 09 可在协作面板关联现有 `deliverables` 详情/交付引用校验或补 `<680px` 视觉，但真实模型/订阅授权/额度/生图仍只按用户授权补验，不主动登录或消耗额度。
5. 完成上述可授权边界后，再读 goal 评估是否将目标标 complete；当前保持 active，不虚报全部已完成。

## 第 4 轮实际结果（2026-12-19，最新状态以此为准）

**目标仍 active；07 接近完成、08 自动化验收通过，06/09 尚未全部完成。** 未 commit/push/发布。三个并行子任务均已收尾：控制页插件策略 UI、协作审核返工后端、原生侧栏三入口；并发完成后由 Lead 统一跑最终测试。

### 06 原生侧栏三入口与面板（生产已落地）

- `sidebar06` 新增 `plugins/workbench-brand/src/client/sidebar/{api,model,icons,AgentsPanel,ToolsPanel,ProjectsPanel}.tsx` + `sidebar.css`，修改 `src/client/index.tsx` 与 `tests/local/workbench-brand/brand.test.mjs`；未改 `Stage3Home/Island/SpaceSwitcher/providers`；报告 `docs/probes/sidebar-06.md`。
- 新增公开 `sidebar.panellist` + 同 key `main`：
  - 「智能体」`id no996.agents` order -5：只读 `/local/v1/stage3/templates|state` 与官方 `session/projections`，显示五套模板/29 岗位预设、当前已采用模板与团队空态；成员只按 `agentPreset` 精确匹配；按钮回首页/进入原生对话（`selectPanel(null)`）/打开成员会话（`uiWorkspace.openSession`，不可用回落原生对话），不假造成员/任务。
  - 「工具」`id no996.tools` order -3：只读 `/local/v1/capabilities/catalog` 与 `/local/v1/system/overview`，临时空间真实显示 23 项能力且全部 `preview_only` 标注、系统自述含 5 插件；明确“业务服务自述不等同官方插件管理实时状态”；可打开官方插件管理 `selectPanel('plugins')`；失败显示错误。
  - 「项目」`id no996.projects` order -1：只读 `/api/workbench-knowledge/projects`；临时空间真实 0 项目明确空态；按钮调用 `selectPanel('no996.workbench-knowledge')` 打开真实知识库主面板（知识库源码确认 key）。无法通过公开 API 定位具体项目/页签，因此不伪造深链或任务/复核状态。
- 保留官方「新会话/插件/自动化任务/记忆/知识库/更多/工作区」与底部空间切换器，未占用 `sidebar.workspaces/settings` 等 single 槽；实际顺序 首页/智能体/工具/项目/插件/自动化任务/记忆/知识库/更多。「对话」未新增 panellist 行：该槽点击固定 `selectPanel(id)` 且必须有同 key main，无法在公开槽内执行 `selectPanel(null)`；由官方「新会话」按钮+原生会话树覆盖，面板内回原生对话用 `selectPanel(null)`；这是公开槽位缺口，不伪造第二聊天。
- 注册总数 **16**（sidebar.panellist 4、main 4、其余原有）；品牌单测 `tests/local/workbench-brand/*.test.mjs` **10/10（4 brand + 6 sidebar）**；新增独立真实 Host+Chrome 探针 `.verify/sidebar06/e2e-sidebar.mjs` **27 断言 ALL_OK**（侧栏顺序/官方入口保留、三面板真实数据与空态、合成官方投影精确预设匹配、404 失败重试、合成项目卡片白名单、三面板 1440 暗/820/390 无横向溢出、`selectPanel(null)` 回原生对话、打开官方插件管理/真实知识库主面板；唯一 badResponse 为探针主动注入期望 404）；回归 e2e-spaces 副本 **50 断言 ALL_OK**。最终品牌构建 `plugins/workbench-brand/lib/client.js` **2,971,449B，2026-12-19 21:59:59.588 +0800**（sourcemap 3,449,157B）。截图/日志在 `.verify/sidebar06/`（13 张截图）。
- 未验：真实 Agent Teams 启用态浏览器联调（目前合成 projections）、真实非空项目卡片浏览器路径（仅归一化单测+合成 200 路由）、品牌停用/按空间停用知识库真实 Host 回退（fake-context/静态覆盖）。交接动效 `transfer` 真实事件驱动仍未接线。

### 07 控制页按空间插件策略 UI + 真实隔离 E2E（生产已落地）

- `space-policy-ui07` 修改 `server/control/page.ts`、`tests/local/control/control-page.test.ts`，新增 `tests/local/workbench-stage3/e2e-plugin-policy07.mjs` 与报告 `docs/probes/plugin-policy-ui-07.md`；未改控制面 API/其他 server。每张空间卡片新增可访问「插件策略」开关（`data-plugin-policy-toggle`、`aria-expanded`/`aria-controls`）与展开面板：5 个 canonical 插件复选框（`data-plugin-policy-checkbox`，中文名+id，启用=checked，初始来自 summary.disabledPlugins）、说明文字（停用仅本空间、运行中需停止重进、不影响其他空间、不删数据）、保存按钮（`data-plugin-policy-save`，pending 禁用复选框/按钮显示正在保存…）、状态消息（`data-plugin-policy-message`，role/status、data-kind）：启用/停用已保存；`restartRequired=true` 显示“已保存；当前空间正在运行，请停止后重新进入使其生效”，false 显示下次启动生效；失败在 `#notice` 显示服务端字面错误 + 内联 alert 并保留未保存勾选重试。用模块状态 `openPolicySpaces/policyDrafts/policyPending/policyMessages` 确保 `render()` 后展开/草稿/pending/消息不丢；保存成功以响应更新本地 summary 并保持面板。暗色沿用控制页既有主题变量，无外部资源。
- 验证：控制页/控制面测试 `control-page 6 + control-http 7 + control-plane 9 = 22/22`；类型检查通过。真实 Host+Chrome `e2e-plugin-policy07.mjs` 子任务连续两次 **65/65 PASS**，Lead 在第 4 轮最终构建下再跑 **65/65 ALL_OK**（`.verify/phase3/e2e-plugin-policy-round4.log`；截图 `.verify/phase3/plugin-policy-ui-07/e2e/` 9 张 + summary.json）。关键流程：
  1. A 默认 5 项全 checked；取消 brand+memory 保存（请求体严格 `{"disabledPlugins":["no996-workbench-brand","no996-workbench-memory"]}`、200、`restartRequired:true`、消息停用已保存需停止重进）；面板保持/勾选保持/开关显示“已停用 2 项”；接口与 `.spaces-registry.json` 精确两项。
  2. 停止 A 重进：document.title 官方 `DeepSeek Harness`；无 `data-no996-brand-root`/品牌 mark/`data-stage3-root`/`.no996-s3`；“首页”“记忆”精确文本计数 0、无自有记忆 DOM；`POST /api/workbench-memory/brain/snapshot` 返回 404（保存后唯一刻意 404）；`state/plugin-policy.json` `{"version":1,"policyDisabled":["no996-workbench-memory"]}`。
  3. 控制页表单创建并进入 B：B 默认 5 项全勾选；B 标题“不加班 AI 工作台”、`data-stage3-root`/brand mark 存在、空间切换器 `data-no996-space-label="空间B"`、记忆入口 1 个且“新建记忆”加载/snapshot 200；`/local/v1/stage3/state` adopted null（A=`brand-delivery`）→ 空间隔离保持。
  4. 回控制页（重载）A 勾选从持久 summary 恢复（brand/memory 未勾）；键盘 Enter 可展开；重新勾选 brand+memory 保存请求 `{"disabledPlugins":[]}`、`restartRequired:true`、消息启用已保存需停止重进；接口/注册表清空。
  5. 停止 A 重进：品牌标题/`data-stage3-root`/root/mark 恢复；记忆入口 1 个/snapshot 200/新建记忆可见；`adoptedTemplateId` 仍 `brand-delivery`（停用/恢复不丢业务数据）；`policyDisabled:[]`；关闭服务后 A/B Host 均释放。暗色仿真颜色随控制页变量变化；PAGE_ERRORS=0；`page.goto(controlUrl)` 本轮均 200。
- 未验/风险：双窗口/多标签并发保存与外部策略变更即时同步；B 侧栏收起的 rail 空间切换器（宽栏已验证）；真实活跃任务/待审批 `SPACE_BUSY` 停止保护（activityProbe 默认 0）；knowledge/business/team-presets 三个插件逐个在真实浏览器取消保存/恢复（只做 brand+memory 真实端到端，其余路径由静态/单测覆盖）；策略保存失败注入与 pending 由 control-page 假 fetch 测试覆盖，真实 E2E 只走成功路径；暗色仅为控制页 colorScheme 仿真。**07 剩余这些边界需补验后才可标全部完成。**

### 09 协作审核返工业务后端（生产已落地；UI 尚未接线）

- `collab09` 新增 `server/business/collaboration.ts`（约 26.7KB）、修改 `server/business/routes.ts`（`collaborationRoute` + 已知路径）、`plugins/workbench-business/src/host.js`（构造 `createCollaborationService({rootDir})`、路由 `/local/v1/collaboration`，总路由 7 个、services 增加 collaborationService）、`plugins/workbench-business/scripts/build.mjs`（marker/路由数 7），重建 `plugins/workbench-business/index.js` **1,057,922B**（marker/导出/路由数校验通过），更新 `tests/local/workbench-business/business-host.test.mjs`，新增 `tests/local/workbench-stage3/collaboration.test.ts` 与报告 `docs/probes/collaboration-09.md`。未改品牌插件/共享契约/其他 server；无真实模型。
- 契约：空间隔离 `<rootDir>/stage3/collaboration.json` 磁盘四键 `{version:1,deliveries:[],reviews:[],events:[]}`（summary 仅读取计算，不落盘；GET 空状态不创建目录）；原子写临时文件+rename + 同进程按 statePath 队列串行化；损坏 JSON/版本/结构/语义不变量 → 503 `STORAGE_UNAVAILABLE` `action:'retry'` 原字节不变；跨空间 rootDir 隔离。
- `GET /local/v1/collaboration/state` → `200 {version,deliveries,reviews,events,summary:{deliveryCount,approvedCount,returnedCount,openReworkCount}}`；`POST /deliveries` → `201 {delivery,state}`；`POST /reviews` → `201 {review,delivery,state}`（无自动返工交付，故无 reworkDeliveryId）；错误 `{error:{code,message,action}}`，非法方法 405 `INVALID_INPUT`，未知路径 404。owner 鉴权/无 query 沿用业务 Host。
- DeliveryLink 字段（见报告/源码）：id、templateId、roleId、memberId、rootSessionId、taskId、taskRevision（正整数）、round、reworkOfDeliveryId?、deliverableId?/deliverableVersion?、note≤2000、evidenceRefs 最多 20×300、createdAt；创建校验模板/岗位属于 `STAGE3_TEAM_TEMPLATES`、taskId/rootSessionId/memberId 非空、长度限制、严格拒绝未知字段；不复制交付正文、不读写官方任务/消息/审批。
- 审核状态机：自审（reviewerRoleId 同作者 role 或 reviewerMemberId 同作者 member）→ 409 `SELF_REVIEW_FORBIDDEN`；returned 原因为空/仅空白 → 400 `RETURN_REASONS_REQUIRED`；同一 delivery 同角色或同成员重复审核 → 409 `DUPLICATE_REVIEW`；可多位独立审核人批准；一旦有 returned，该 delivery 锁定任何新决定 → 409 `DELIVERY_RETURNED`（先批准后退回锁定，summary returnedCount 优先、approvedCount 仅无退回且有批准）；返工必须创建下一轮 DeliveryLink（`round` 自动或显式 = 上一轮最大 round+1；`reworkOfDeliveryId` 自动/显式关联上一轮被退回交付；仅上一轮被退回后可建返工；同 taskId 必须同模板/主会话）；events append-only：`delivery-created`、`review-approved`、`review-returned`、`rework-opened`（带 reworkOfDeliveryId）；审核不自动发布/不改 task status/不写 deliverables；`summary.openReworkCount` 为已退回且尚无下一轮的交付数，`returnedCount` 为有退回记录的交付，`approvedCount` 为无退回且有批准的交付。
- 验证：`collaboration.test.ts` **9/9**（空状态、合法引用、全非法输入、自审、退因、重复审核、退回锁定、多审核批准、先批准后退回、自动/显式返工、事件、持久化重开、并发 20 笔唯一、跨空间隔离、损坏保留原字节、路由方法/路径/状态映射）；`business-host.test.mjs` **7/7**（真实 loopback HTTP 协作全流程/匿名 401/guest 403/query 400/重启持久/另一空间空状态/路由清单 7）；类型检查通过；最终全量 **305/305**（collab 当轮记录，Lead 在第 4 轮再跑仍 305/305）。
- **仍未做/未验**：三视图/工作群 UI 尚未接协作 API（无交付引用/独立审核/退回/返工按钮或展示）；真实模型审核返工与 `subagents/prompt`/官方任务投影联调；`memberId` 仅调用方字符串引用，不回读 `subagentCatalog` 在线校验；未校验 `deliverableId` 引用存在性；新业务错误码未加入 `shared/workbench-contract.ts` 枚举；跨进程同空间根无文件锁（假定单空间单 Host）；Windows 极端杀进程可能遗留临时文件但不影响已提交文件。真实模型与订阅授权/额度/生图继续按用户授权边界待补验。

### 第 4 轮最终验证（Lead 汇总）

- `tsc -p tsconfig.local.json --noEmit --pretty false`：通过（`.verify/phase3/typecheck-round4.log`）。
- `node scripts/generate-team-presets.mjs --check`：`OK no996-workbench-team-presets: 29 presets across 5 templates are up to date.`
- `node_modules/node/bin/node.exe scripts/test-local.mjs`：**305 tests / 305 pass / 0 fail**（`.verify/phase3/test-local-round4.log`，含 brand 10、collab 9、business host 7、control 22、visual/visual08 数据/模板/3D/策略/探针等全部；此前 287 + 新增协作/控制页/侧栏测试）。
- 官方空间 E2E `tests/local/workbench-app/e2e-spaces.mjs`（最终构建 2,971,449B 21:59:59）：**50 断言 ALL_OK，pageErrors=[]，badResponses=[]**（`.verify/phase3/e2e-spaces-round4.log`）。
- 按空间插件策略真实 E2E `tests/local/workbench-stage3/e2e-plugin-policy07.mjs`：Lead 终版复跑 **65/65 ALL_OK**（`.verify/phase3/e2e-plugin-policy-round4.log`；无重试、无未预期失败）。
- 08 视觉 E2E 第 4 轮侧栏新增后复跑（Lead，`.verify/phase3/visual08-round4.log`）：**296 断言 / 0 fail / 23 截图 / ALL_OK**，最低暗色对比 4.9，确认新增侧栏入口未引入回归。
- 证据均为未跟踪 `.verify/`；未 commit/push。

### 第 5 轮最优先

1. **09 UI 接线与真实审核返工闭环**：把现有 `/local/v1/collaboration` 接入三视图/工作群（可先在右侧岗位详情或工作群新增独立「协作与复核」区块）：读取 state，选中真实任务/成员/角色后创建交付引用（taskId/taskRevision/round/evidenceRefs/note，明确 deliverable 引用可选且不假造正文），独立审核按钮（通过/退回需原因，展示 409 自审/重复/锁定/退因错误），退回后创建下一轮返工交付，展示 summary 与 events；禁止前端伪造成功或修改官方任务。用真实官方 Host+假模型/合成 `session/projections` 浏览器 E2E 覆盖创建→自审拒绝→独立退回→返工 round2→独立通过、持久化/刷新、A/B 空间隔离；网络/409 错误真实显示。可复用 `providers-09.md`/`collaboration-09.md` 契约；Task 写入仍只走模型工具。
2. **06 收尾**：`transfer` 真实事件接线（基于官方任务/交接状态，不伪造）；五套模板逐一套真实预设派发+审核返工 Node/浏览器测试；真实非空知识库项目卡片/成员会话打开验证；对话入口槽位缺口按公开约束记录；更新 README/阶段文档。
3. **07 边界补验**：双窗口/多标签并发策略保存、B rail 触发器、活跃任务/待审批 SPACE_BUSY 停止保护、knowledge/business/team-presets 逐个真实浏览器禁停恢复；全部通过后标 07 完成。
4. **08 余项**：官方设置实际点选主题切换、<560px/手动展开 rail、真实 WebGL context lost 恢复/显存回收量化；保持 visual08 296 回归。
5. 真实模型、真实订阅授权/额度/生图回执按用户授权边界继续待补验，不重测三订阅、不要求用户登录。

## 第 3 轮实际结果（2026-12-19，最新状态以此为准）

**目标仍 active，06/07/09 未全部完成；08 自动化验收通过。** 未 commit/push/发布。此前“07–09 未开始”是第 1 轮描述，已被下面第 2、3 轮结果覆盖。

### 09 只读模型与订阅面板（生产已落地）

- 新增 `plugins/workbench-brand/src/client/stage3/providers-api.ts`：并行只读 `llm/listProviders`、`llm/listConfigurableProviders`、`models/catalog`，逐 RPC 独立容错（`socket` 无；`Promise` 包装 `safeRpc`），仅保留展示白名单字段（`LiveRoute{id,name}`、`DirectoryEntry{provider,displayName,settingsNs?,declared?}`、`CatalogGroup/models`、`defaultSelection`、`routableProviders`、`failures`），丢弃 `baseURLEnv` 等非展示字段；导出 `PROVIDER_SUBSCRIPTIONS` 三订阅静态登记（`compatibility:'user-local-confirmed-static'`，豆包无核实 provider id）、`subscriptionsWithStatus`、`catalogReadiness`（默认名 vs 有可路由模型）、`overviewStatus`、`routableModelCount`。不调用 `credentials.*`/`settings.*`/`llm.discoverModels`/`pluginManager`，不读 DSH_HOME/凭据。
- 新增 `plugins/workbench-brand/src/client/providers/ProvidersSection.tsx` + `providers.css`：`ProvidersSection`（`data-no996-providers-root`、`data-providers-source="official"`、`status=loading/ready/partial/error`、默认 provider/model、routable/model/live count、`data-providers-refresh`）展示官方模型状态、live 路由、可路由模型分组、失败项、三订阅卡（`data-providers-subscription`、`compat`、`live-route`、`directory-entry`、`auth-state="not-exposed"`、静态兼容徽标、不登录/不查额度/不改配置说明、目录同名冲突提示）。`ProvidersHomeSummary`（`data-no996-providers-home`）在 `Stage3Home` 首页只读摘要（挂载加载一次、无轮询、刷新按钮、`role=status`）。`OverviewStatus` 全失败时显示 alert 不伪造空列表；`default` 在 routable=0 时明确“仅为默认配置名，当前官方目录没有该模型的可路由项”。
- `src/client/index.tsx` 追加 `settings.section` id `no996-providers` order 11 label「模型与订阅」与独立 `settings.section.icon`（`ProvidersIcon`），不修改官方 `models`、不占用 `settings.launcher/notice` single 槽；`inject` 等既有行为不变；样式随 `data-no996-brand` 注入/卸载。当前公开 slot 注册总数 10。
- 测试：`tests/local/workbench-stage3/providers-ui.test.ts` 3 tests（默认名不误判可用、三订阅按精确 id 且静态登记、独立 RPC 失败/部分失败/全失败、敏感目录字段剥离、requestId/rpcId 合成 fetch 验证）；`brand.test.mjs` 更新 10 注册、两设置分节、不遮蔽 single 槽。
- 真实浏览器证据（最新官方 `e2e-spaces.mjs`，50 断言，`.verify/phase3/e2e-spaces-round3.log`）：首页摘要 `data-providers-status=ready`，`deepseek-official/deepseek-flash`，`live=2`，`routable=0`，文案“仅为默认配置名，当前官方目录没有该模型的可路由项。”与三订阅静态勾；独立 tab 打开官方「更多→设置→模型与订阅」后 `data-no996-providers-root=ready`、source=official、live=2/routable=0、三卡 compat=`user-local-confirmed-static`/auth=`not-exposed`、Codex directory=`true`、OpenCode live=`false`、豆包 live=`false`，文本包含静态登记与不在这里登录/不暴露授权额度；点刷新仍 ready、1440 无横向溢出；截图 `.verify/lead-p1/e2e-spaces/02a-providers-settings-readonly.png`。设置验证在独立页签进行，主页面后续控制面/记忆回归不受影响。
- **未验/未做**：真实模型/真实订阅授权与额度/生图回执（待用户授权补验；三订阅不重测、不要求登录）；三订阅实际安装后新面板路由/授权状态未在生产面板动态读取；五套团队真实审核返工业务未落库。**没有假称已安装/已登录/有额度**。

### 08 三视图主题/窄屏/键盘/收起恢复/资源（自动化验收通过）

- 新增独立 E2E `tests/local/workbench-stage3/e2e-visual08.mjs` 与报告 `docs/probes/visual-08.md`：**296 assertions / 0 fail / ALL_OK**，`pageErrors=[]`、`badResponses=[]`、`consoleErrors=[]`，**23 张截图**在 `.verify/phase3/visual08/`（12 组合 `{plane,island,group}-{light,dark}-{1440,820}.png` 加 canvas/详情/侧栏/空间菜单等），日志 `.verify/phase3/visual08.log`，summary `.verify/phase3/visual08/summary.json`。临时 dataRoot + 真实官方 Host + Headless Chrome 158，3D 实际 WebGL2 渲染器 `ANGLE (Intel, Intel(R) UHD Graphics Direct3D11 vs_5_0 ps_5_0)`（非纯软件？以 Chromium 报告为准）。投影 `/api/session/projections` 为**合成 RPC**，明确不是真实团队运行。
- 覆盖：1440/820 × 浅/暗 × 三视图（12 组合）横向零溢出、平面 7 节点可达可命中、tabs 不换行/不重叠、3D canvas 与容器重合 ±2px 且名牌可命中、工作群 3 合成任务可达、详情无横向溢出、4 组合键盘 Arrow/Home/End 与 textarea 输入；官方侧栏真实收起/恢复宽 280↔56px，rail 空间触发 38×38 且可访问名称；`prefers-reduced-motion` 下根/按钮/tabs/输入/切换器计算时长 ≤0.00001s，首版小岛 reduce 稳态 rAF 增量 0（普通 101）；切视图 canvas 1→0→0→1 卸载重建并观察到 1 次 `webglcontextlost` dispose 事件；暗色探测文本对比度 ≥4.9，根 `rgb(21,21,23)`/卡片 `rgb(35,35,36)`/选中 chip `rgb(67,42,32)`，3D `--night` 浅 0/暗 1。
- 生产修复（qa 在允许的 CSS 内）：`stage3.css` 暗色可读性（选中 memberChip 浅底白字→高对比、头像/对话按钮、主按钮白字橙底、品牌橙/ok/warn/错误、fallback 小字）；820 平面行内 `minHeight` 覆盖导致大空带 → `min-height:0 !important; align-content:start`（qa 重建 `lib/client.js` 2,868,715B，2026-12-19 21:13:46）。`space-switcher.css` 暗色 error/hover。
- **Lead 关键修复**：此前 `Stage3Island.tsx` 只 `import islandCss` 从未使用，esbuild 将 side-effect CSS import 摇掉，导致首版 `island.css` 的天空/太阳/名牌绝对定位/画布尺寸全部未生效（canvas 自然尺寸溢出，标签被裁）。现 `Stage3Island` 用 `useEffect` 在挂载时创建 `<style data-no996-brand-island>` 写入 `islandCss`，卸载 `remove()`；不再依赖 side-effect import。重建后真实截图 `.verify/lead-p1/e2e-spaces/01c-stage3-island.png` 已显示首版太阳、云、蓝色天空、7 个像素名牌与正确容器尺寸（canvas box 762×522）。
- 边界未验：官方设置页实际点击切换主题（当前用 `body[data-ds-dark-theme]` 属性验证 CSS 层）；真实团队（非合成投影）浏览器状态；<560px 与手动展开 rail/拖宽；真实 WebGL context lost 恢复与显存回收量化；09 订阅面板由独立 e2e-spaces 验。**不能声称 3D 原景逐像素还原**；移植与原始差异另见 `island-port-06.md`。

### 07 按空间插件策略后端/控制面已落地（UI 开关仍缺）

- `space-policy07` 完成并交接，详见 `docs/probes/space-policy-07.md`。改动：`shared/space-contract.ts`、`server/spaces/index.ts`、`server/workbench-app/adapter.ts`、`bundle-registration.ts`、`index.ts`、`server/control/plane.ts`、`server/control/server.ts`；测试 adapter/bundle-registration/space-manager-extensions/control-plane/control-http。它保留 Lead 已有 `NO996_CONTROL_ORIGIN`/`NO996_SPACE_LABEL` 注入、控制页 `#space` 目标与空目标停留逻辑；未改品牌/business/plugins。
- canonical 5 插件 id `WORKBENCH_PLUGIN_POLICY_IDS = ['no996-workbench-brand','no996-workbench-memory','no996-workbench-knowledge','no996-workbench-business','no996-workbench-team-presets']`；`normalizeDisabledPlugins` 支持 row id/`@no996/workbench-*` 别名、去重固定顺序、未知 id 明确报错；`SPACE_INVALID_PLUGIN_POLICY` HTTP 400。
- `SpaceSummary` 增加必填 `disabledPlugins`（默认 `[]`）；注册表 `.spaces-registry.json` `spaces[].disabledPlugins` 持久（旧记录缺省=`[]`，损坏 fail-closed `SPACE_REGISTRY_FAILED`）；`SpaceStartRequest.disabledPlugins?` 启动时由记录填入。
- `SpaceManager.updatePluginPolicy(spaceId,{disabledPlugins}) → SpaceResult<{space,disabledPlugins,restartRequired}>` 在锁内原子持久化；幂等 no-op 不改 revision；仅实际改动且实例运行/启动中 `restartRequired=true`（不自动 stop/重启/热卸载）；非运行 false。`SpaceControlPlane.updatePluginPolicy` 与控制面 `POST /local/v1/spaces/:id/plugin-policy`（body 严格 `{disabledPlugins:string[]}` 16KiB，Bearer+同源 Origin+Sec-Fetch-Site same-origin+精确 Host；未知 id 400 SPACE_INVALID_PLUGIN_POLICY、额外字段/缺字段/类型错 400、404/405/413 沿用）已实现；`GET /local/v1/spaces` 投影最新策略。
- Adapter：每次 `start(request)` 计算 `effectiveDisabled = 全局 disabledPlugins ∪ 空间 disabledPlugins`；`disableAllPlugins` 最高优先。受管 bundle disabled 仍安装/修复保留依赖/链接，仅从该空间 profile 的 `dsh.profile.bundles` 移除；CLI 失败仅未禁用候选回退 overlay。`ensureManagedBundles` 新增 `restoreIds?`：只恢复“已安装/链接健康/当前未启用/在 restoreIds”的受管 bundle，发 `bundle-enabled`（detail `policy-restored`），adapter/WorkbenchService 透传。每空间 `state/plugin-policy.json` `{version:1,policyDisabled:string[]}` 仅记录由空间策略主动停用的受管 bundle，解除策略只恢复这些，不覆盖用户通过官方插件页自行停用或先停用后策略又禁用的选择。runtime overlay 移到 `<space>/workbench/.runtime/<spaceId>/plugins.patch.yml`，按请求重算避免并发串扰。`pluginSummary` 保持同步默认基线（全局选项），不随空间策略变化。
- 测试：space-policy07 相关 63/63、全量 **287/287**（仓库自带 Node v24.22.3；系统 Node 24.20 曾唯一失败在未改动的 knowledge bridge service Windows EPERM rename，bundled Node 复跑通过）；真实官方 CLI 验证 disabled 保留依赖/链接与 restore 不用二次 CLI。真实官方 Host 完整 e2e-spaces 在该子任务隔离副本下未全绿（控制面 keepalive 400 与暗色断言是并行旧版本现象，见下）。
- **控制面 keep-alive 竞态修复（Lead）**：qa 复现官方 Host→控制页 200→回 A→保存记忆（间隔 >5s）→再次 `page.goto(service.controlUrl)` 首次收到 Node `clientError` 原始 400（`connection: close, content-length:0`），重试即 200；根因是 `server.keepAliveTimeout=5_000` 与 Chrome 复用半关闭连接竞争。已改 `server/control/server.ts`：`keepAliveTimeout=65_000`；`clientError` 对 `ECONNRESET/EPIPE/ETIMEDOUT` 或不可写 socket 仅 `socket.destroy()` 不写 400，真正解析错误仍回 400。修复后 Lead 的官方 `e2e-spaces.mjs`（无重试）**50 断言通过，badResponses=[]**。
- **未完成**：控制页/侧栏没有插件策略开关 UI（仅 API/服务/装配）；真实官方 Host 下不同空间禁用 brand/business/memory 后检查官方插件列表/前端品牌回退端到端未验（目前 fake startHost 捕获 overlay/patch/受管 profile 落盘 + 真实官方 CLI）；B 空间切换器 label、rail、双窗口、失败回退、活跃任务离开提示完整 E2E；运行中策略 `restartRequired` 与活跃任务 `SPACE_BUSY` 保护联测；策略文件丢失/损坏后的恢复记录边界。**不要声称按空间插件切换 UI 已提供给用户。**

### 06 第 3 轮补强与当前边界

- 真实模型岗位绑定/定向修改（第 2 轮）继续保留：bind-probe 58 断言、`agentPreset===presetId` 精确匹配、显式收件人 `subagents/prompt` 回执。第 3 轮修复 `island.css` 注入 Bug 后，3D 已呈现首版样式而非仅裸 canvas；官方 `e2e-spaces.mjs` 扩为 **50 断言通过**：首页 09 概要 ready、官方设置 09 面板可读/刷新/静态兼容、空间切换取消/继续/选择页、三视图采用持久化/刷新、共享选择、3D 真实画布+拖动/缩放/复位、强制无 WebGL 七工位、暗色/820px/键盘、合成投影成员任务/空席/定向发送回执、原记忆 A/B/Cookie 隔离。
- **仍未完成**：五套模板逐一真实模型（假模型可自动化部分）审核返工全链路、浏览器内真实 Host 团队三视图（当前客户端合成投影 + Node 官方探针分开验证）、交接动效 `transfer` 真实事件驱动、完整原生侧栏信息架构（对话/智能体/工具/项目入口）。09 业务交付引用/独立审核复核身份/返工版本落库仍未实现。

### 第 3 轮最终验证

- 类型检查（仓库自带 TS）通过；`node_modules/node/bin/node.exe scripts/test-local.mjs` → **287 tests / 287 pass / 0 fail**（`.verify/phase3/test-local-round3.log`）。此命令含 subagent 新增的策略/控制面/视觉数据单测。
- `e2e-spaces.mjs`（真实官方 Host+Chrome）→ **50 assertions ALL_OK，pageErrors=[]，badResponses=[]**（`.verify/phase3/e2e-spaces-round3.log`；最终构建 `lib/client.js` 2,868,715B 2026-12-19 21:13:46）。注意这是官方脚本本次修复后最终跑出的结果，qa 探索期间在修控制面前的 400 已由 Lead 修复并复跑通过。
- `e2e-visual08.mjs` → **296 assertions ALL_OK / 23 截图**（`.verify/phase3/visual08.log`、`.verify/phase3/visual08/`）。
- `node scripts/generate-team-presets.mjs --check` 保持 29 presets up to date（之前验证；本轮未改合同/preset 生成器）。
- 真实 Host E2E 的一次偶发首屏竞态已在测试脚本改显式等待 `[data-stage3-root]`、默认标题「电商上新公司」、独立设置页 provider summary ready、强制降级页已采用模板标题；不是产品失败。Lead 端 2 次复跑 e2e-spaces 均 50/50。

### 第 4 轮最优先

1. **07 面向用户的按空间插件策略**：控制页/设置中为每空间提供五个自有插件启停开关（调用已有 `POST /local/v1/spaces/:id/plugin-policy`，显示重启生效与 running `SPACE_BUSY` 提示），并用真实 Host+浏览器验证 A 禁用 brand 后 A 前端回品牌回退/插件列表变化、B 仍启用品牌且各自状态/记忆隔离，重启与重新启用恢复；补 B label/rail/双窗口/失败回退/活跃任务确认。
2. **09 业务协作落库**：实现最小空间隔离交付引用/复核身份/返工版本记录（复用 `server/deliverables` 扩展或新 stage3 collaboration 服务，不假成功），在三视图/工作群提供真实任务 revision/交付引用/审核退回入口与审核人≠作者校验，先假模型官方 Host 集成测试再浏览器 E2E；真实模型/真实订阅/额度/生图继续待用户授权，不主动复测三订阅。
3. **06 收尾**：完整侧栏 IA（公开槽位可行的最小方案；对话回官方会话、智能体/工具/项目入口不制造第二执行链）、交接动效 `transfer` 接线、五套模板逐一真实预设派发+返工 Node/浏览器测试。
4. **08 余项**：官方设置实际点选主题、<560px/手动 rail、真实 WebGL context lost 恢复与显存回收量化；保持 296 断言回归。

> 第 2 轮补充（2026-12-19）：已修复强制无 WebGL 时只显示静帧而不出现工位列表的缺口；模式标签键盘方向键/Home/End 可用；E2E 扩到 42 条通过（暗色/820px 窄屏/3D 拖动/缩放/复位/强制降级/客户端合成投影真实成员任务绑定）。见 `docs/phases/03-home.md` 第 06 步第二轮补充。真实模板 lead 预设派发成员目录探针、07 空间切换设计与 09 模型订阅接口调研由并行子任务在做，结果另见对应文档与本文件后续更新。

## 第 2 轮实际结果（2026-12-19，最新状态以此为准）

**目标仍 active，06–09 未完成。** 本轮完成 06 真实岗位绑定/显式定向修改、08 第一轮响应式/暗色/键盘验证、07 第一轮空间切换 UI 与安全上下文链路、09 只读订阅调研；未 commit/push。

### 06 真实模板岗位绑定 + 定向修改

- **官方真实探针**：`tests/local/workbench-stage3/bind-probe.test.mjs`（新增 `bind-probe/` overrides、`docs/probes/binding-06.md`）**1 test / 58 assertions PASS**，证据 `.verify/phase3/binding06/2026-12-19T12-35-57-074Z-c420dfe0/`。真实临时 Host + 官方 CLI 登记 `plugins/workbench-team-presets` → `agentPresets/list` 34 项（含 29 个 no996 岗位）；`no996-brand-commander` 的 `subagent` schema 参数为 `agent_preset`，enum 6 个本模板非 lead；root 调用 `subagent {name:'xiaowang', agent_preset:'no996-brand-copywriter'}` 建 continuable 成员，root `subagentCatalog` 仅 `{id,name,label,mode,createdAt}` 无岗位字段，但**对 childSessionId 调官方只读 `session/projections` 得 `values.agentPreset = 'no996-brand-copywriter'`**（child 持久日志首条 `agent-preset/selected`）。任意运行名/标签不影响识别。
- `node_modules/@deepseek-ai/dsh-client-ui-conversation` 的官方定向 `subagents/prompt` 实测：返回 `{ok:true,value:{messageId}}`；child 收件 `messageSource:{kind:'user',rpcId}` 并开始新回合，能调用 `team_task_update edit` 把 task-1 revision 2→3 且 owner 不变；目标忙时排队回执，释放后同一 childSessionId 执行；不存在 child 返回 `subagent/not-resumable`；非法/越权 `agent_preset` 被官方参数校验拒绝；重启保留 preset/catalog/task revision/历史。
- **生产客户端改造**（`stage3/api.ts`、`Stage3Home.tsx`、`Stage3Island.tsx`）：
  - `getTeamProjection` 在读到 root `subagentCatalog` 后，对每个成员并行只读其官方 child `session/projections` 附加 `agentPreset`；单成员失败只留空，不伪造。
  - `matchMember`/`sameMember` **只按 `role.presetId === member.agentPreset` 精确匹配**，删除旧 name/label 文本猜测；任务 ownerId 仍按官方成员 id 关联。
  - 右侧详情在选中已绑定成员时出现「定向修改 / 审核返工」：textarea `data-stage3-targeted-input`、投递方式 `queue/steer`、按钮 `data-stage3-targeted-send`、回执 `data-stage3-targeted-receipt=<messageId>`、错误 `data-stage3-targeted-error`。调用官方 `subagents/prompt`（`requestId/childSessionId/delivery/content:[text]`）；只有真实 `messageId` 才显示“官方已受理”，失败保留错误原文；不解析文本 `@`、不自动转发 root、不改投他人、不发群聊。发送成功清空草稿并刷新投影（实际任务变化仍以投影/成员对话为准）。
- **浏览器证据**：真实 Host E2E 当前 **46 断言通过**（最新日志 `.verify/phase3/e2e-spaces-round2.log`）。其中合成投影页按子会话返回 `agentPreset`（`child-copy`→`no996-brand-copywriter`，`child-extra`→未知）验证角色只按该字段匹配；真实模式显示 2 条任务、成员“文案岗”、未映射「小王」；3D 1 个真实成员名牌+6 空席；工作群 2 条交接；定向输入+`steer` 发送仅捕获 1 次 `/api/subagents/prompt`，`childSessionId=child-copy`、content 与 requestId 正确、UI 出现 `synthetic-receipt-0001` 并清空输入；截图 `01i-stage3-targeted-receipt.png`。**注意该页是合成官方响应，仅证明客户端接线；真实官方链路由上述 58 断言 Node 探针证明，二者尚未合并为浏览器内真实团队 E2E。**

### 07 第一批实现（当前空间触发器）

- 报告/隔离 spike：`docs/probes/space-switch-07.md`、`tests/local/workbench-spaces07/spike-space-switch.mjs`，**27 断言 PASS**，证据 `.verify/phase3/spaces07/`。报告纠正：官方 Host `loginUrl` 的 launch token 是进程级可重复换票凭据，不是一次性；空间内 Host 原无控制面 URL，跨源 fetch/伪造 reenter 均被 403 拒。
- **后端链路**：`shared/space-contract.ts` `SpaceStartRequest` 增可选 `label`；`server/spaces/index.ts` 启动请求带当前记录 label；`server/workbench-app/adapter.ts` 注入 `NO996_SPACE_LABEL` 并把额外 env 放在内置变量之前；`server/workbench-app/index.ts` 在控制面监听建立后经环境闭包向各空间官方 Host 注入只读 `NO996_CONTROL_ORIGIN`（无 token；用户 env 不能覆盖）。
- **品牌 Host** `plugins/workbench-brand/src/index.js` 不再为空：`inject ['webServer','connection']`，`apply` 在 effect 内注册 owner 鉴权、`auth:'required'`、exact GET `/local/v1/space/context`，无 query、`no-store`，只返回 `{ok,spaceId,label,controlOrigin}`；缺 env/非 owner/错误方法分别 503/403/405；卸载清理路由。已用单测验证（品牌测试现 24? 全文件 pass）。
- **控制页** `server/control/page.ts`：引导解析 `#space=<id>`（并在读取后清 hash），在加载空间并 render 后若存在目标则仅进入匹配的已挂载空间，非法显示错误不自动回退；`#space=`（空目标）停留选择页并提示“请选择要进入的工作空间。”，不自动进默认空间。
- **客户端** `plugins/workbench-brand/src/client/stage3/SpaceSwitcher.tsx` + `space-switcher.css`，注册 `sidebar.footer.action` id `no996-space-switch` order -50（当前共 8 个 slot 注册）：只读同源 `/local/v1/space/context`，宽栏显示“当前空间+标签”，收起栏 36px 图标+可访问名称；对话框可 Escape/关闭/焦点返回、失败可重试、`去控制页选择其他空间…` 先显示确认（说明未发送输入不带走、任务审批留原空间后台），取消留原地，继续整页 `assign(`${controlOrigin}/#space=`)`，不共享控制 token、不代理跨源。
- **真实浏览器实测**：E2E 46 断言中，空间触发器 ready、id=`space-main`、label=`默认工作区`；打开对话框→切换→确认取消后仍在 A origin 且对话框保留；继续→控制面 chooser 可见、1 张卡、提示请选择，没有自动进默认空间；点默认工作区回 A 原 origin 后前三视图测试继续通过；截图 `01j-space-switcher-confirm.png`；原记忆 A→B→A/双 Cookie/隔离回归仍过。**未验**：窄栏 rail 触发器行为、B 空间 label、双窗口、失败回退、离开时活跃任务/草稿提示仅为静态确认说明（未读取真实运行态）。
- **按空间插件装配仍未实现**：`discoverPluginRows`/`pluginSpecs`/`disabledPlugins` 是 factory 进程级；3 个受管 bundle 写入各自 profile 并可按空间由官方开关持久，但全局 disabled/disableAll 每次启动会覆盖；brand/business overlay 由全局 runtimeRows 决定；注册表无插件字段。下轮按报告设计：`SpaceStartRequest.disabledPlugins`、SpaceManager 按空间保存/更新策略（可选控制 API）、adapter 移到 start 请求计算，运行中修改提示重启生效；勿与切换 UI 混做导致回归。

### 08 第一批验证

- 模式标签支持左右/上下/Home/End 并移动真实焦点（E2E keyboardMode selected/focused/mode 均 island）。
- `body[data-ds-dark-theme]` 下 `.no996-s3` 背景由浅色变 `rgb(21,21,23)`、详情背景 `rgb(35,35,36)`、文字 `rgb(249,250,251)`；截图 `01d-stage3-dark.png`。这是属性注入的 CSS/主题层验证，未在官方设置页逐一点击主题。
- 820px：`innerWidth=820、docScroll=820、bodyScroll=820、stageRight=806、3 模式可见`；截图 `01e-stage3-narrow-820.png`（官方侧栏自动收为图标栏，首页主体双列变单列）。仅平面指挥视图在窄屏测量；3D/工作群 820px 待补。
- 3D 拖动、放大、缩小、复位后 `.no996-s3-island__canvas canvas` 仍为 1，截图 `01f-stage3-island-controls.png`；未量化镜头矩阵或像素差、未测 WebGL 资源释放/减少动效。
- 强制无 WebGL：独立页 init 脚本令 `getContext('webgl*')=null`，修复后 `Stage3Island` 探测失败直接不挂载 3D，显示 7 个可键盘按钮工位列表并可同步选中「文案岗」；截图 `01g-stage3-island-webgl-fallback.png`。

### 09 调研结果（未实现 UI）

- `docs/probes/providers-09.md` + `tests/local/workbench-stage3/providers-probe.mjs`（**PASS 10 assertions**，临时 Host 无凭据/无外网）。官方空环境 `llm/listProviders` 仅 `deepseek-official/deepseek-account`；`models/catalog` default 是配置名但 `routableProviders=0`、`groups=0`；`llm/listConfigurableProviders` 44 项目录中 stock `openai-codex`/`opencode-go` 不等于项目订阅插件已装/已授权，`dsh-opencode-go` 与豆包不在该目录；设置值不读取；`codex_image_generate` 可用性无公开只读字段，只能以真实会话工具回执为准。
- 建议下一轮先做只读「模型与订阅」`settings.section`（order 11）与首页摘要：`nativeRpc llm/listProviders`、`models/catalog`、可选 `llm/listConfigurableProviders` 白名单归一化；三订阅仅静态登记“用户本机实测默认兼容”，真实授权/额度/生图不声称；不复制官方密钥/模型写表单、不读 DSH_HOME/凭据文件；官方 `settings.section` 普通组件仅收 `close`，不可遮蔽官方 `settings.launcher/notice` single 槽。审核返工缺口与建议（交付引用/复核身份约束）详见报告。

### 最终验证（第 2 轮）

- `npm run typecheck`：通过（最新 `.verify/phase3/typecheck.log`）。
- `npm run test:local`：**274/274 pass，0 fail**（含新增 bind-probe 与 provider 探针目录中的 test；最新 `.verify/phase3/test-local-round2.log`）。
- `node scripts/generate-team-presets.mjs --check`：`OK ... 29 presets across 5 templates are up to date.`
- 真实官方 Host + Chromium E2E：**46 断言通过，pageErrors=[]，badResponses=[]**（`.verify/phase3/e2e-spaces-round2.log`；证据 `.verify/lead-p1/e2e-spaces/` 新截图 01d/01e/01f/01g/01h/01i/01j）。
- 真实岗位绑定探针：**58 assertions PASS**（`bind-probe.test.mjs`）；07 隔离 spike **27 PASS**。

### 下一轮最优先（第 3 轮）

1. **07 第二批按空间插件策略**：实现 per-space `disabledPlugins` 持久化+adapter 按请求装配，补 A/B 空间启用不同插件、官方列表与技能可用隔离、重启保持、失败回退测试；同时在 e2e 中断言 B 的切换器 label=空间B、窄栏 rail 触发器、双窗口与离开确认取消/继续、活跃任务留在 A 后返回仍在。
2. **09 第一段生产 UI**：按 `providers-09.md` 实现只读模型与订阅设置分节 + 首页摘要（静态兼容登记不冒充授权、routable=0 诚实空态、错误/重试、暗色/窄屏/键盘/E2E，停用品牌插件后原生设置恢复）；不碰真实密钥/登录。
3. **06 收尾**：补齐完整原生侧栏导航（对话/智能体/工具/项目入口与 07 空间切换下方原生工作区保留）或明确按公开槽位可行的最小方案；交接动效真实接线；浏览器内真实 Host 团队（非合成投影）三视图 E2E 或至少模板五套逐一派发脚本；独立审核/返工业务引用最小服务设计落地（deliverable/复核身份、任务 revision 引用，不假成功）。
4. **08 收尾**：暗色/820px 覆盖 3D 与工作群、侧栏收起恢复焦点、减少动效、加载失败/重试与 WebGL 释放验证；全站统一检查。
5. 真实模型、真实订阅登录、额度、图片工具回执/附件按用户授权边界保持待补验；三订阅不重测、不要求登录。

## 本轮新增/改动

- `shared/stage3-contract.ts`（新，71169B）：五套模板 7/4/5/7/6=29 岗、职责/输入/交付/工具/验收、`layout.dependsOn` 无环 DAG、`handoffEdges`（deliver/review/report/return）、稳定 `workstation` 0..6、`presetId`（`no996-ecommerce-*` 等）、`STAGE3_PRESET_ENTRIES`、`validateStage3Template`。
- `scripts/generate-team-presets.mjs`（新）：生成/`--check` `plugins/workbench-team-presets/{package.json,index.js,cordis.patch.yml,README.md}`；29 行官方 `@deepseek-ai/dsh-agent-preset`，persona 含职责/交接/验收，5 个 lead 的 `allowedAgentPresets` 仅本模板非 lead（合计 24），reviewer 无派发权；测试 mock+真实临时 HOME 官方 CLI 登记过，完整 Host 读取 29 条与真实派发待下轮。
- 根 `package.json`/`package-lock.json`：devDependencies 新增 `three@0.185.1`、`@types/three@0.185.0`（MIT；`npm install --save-dev` 安装）。
- `server/business/stage3.ts`（新）：`createStage3Service({rootDir})`，状态文件 `<空间业务根>/stage3/state.json`，`version:1, adoptedTemplateId, updatedAt`；`adopt` 按模板幂等、临时文件+rename、损坏状态 503 fail-closed 不覆盖；路由 `GET /local/v1/stage3/templates|state`、`POST /local/v1/stage3/adopt {templateId}`。
- `server/business/routes.ts`：backend 接口与已知路径表增加 `stage3`；`plugins/workbench-business/src/host.js` 构造真实 stage3 service 并注册前缀；`scripts/build.mjs` marker/路由数更新为 6；`plugins/workbench-business/index.js` 已重建（约 1007.8KB）。
- `server/workbench-app/adapter.ts`：`DEFAULT_WORKBENCH_PLUGINS` 增加 `{id:'no996-workbench-team-presets', dir:'plugins/workbench-team-presets'}`（默认共 5 个）；`bundle-registration.ts` 的 `WORKBENCH_BUNDLE_PLUGIN_IDS` 加入该 id，使其走官方 CLI 按空间登记为受管 bundle，不写 runtime overlay。真实 E2E 启动日志确认三个受管 bundle 均 added。
- 品牌插件 `plugins/workbench-brand`：
  - `src/client/stage3/api.ts`（新）：同源 `/local/v1/stage3/*`、官方 `/api/<method>` RPC 信封（`session/projections`）、只读根会话列表选择。
  - `src/client/stage3/Stage3Home.tsx`（新）：五架构卡切换预览/采用；平面指挥、3D 工位、工作群；共享 `selectedRoleId` 和绑定的原生主会话；右侧岗位详情；真实任务只读 `agentTeam.tasks`，成员只读 `subagentCatalog`，无绑定/未开团队/无任务明确空态，采用架构但未启动时不虚构在线；`data-stage3-*` 选择器供 E2E。
  - `src/client/stage3/Stage3Island.tsx`（新）：真实 `Island` 接线，七席位稳定 `workstation` 映射、`preset-preview` 仅预设示位、空席不造假员工、放大/缩小/复位、主题属性观察、WebGL/异常 ErrorBoundary 降级工位列表、显式注入并卸载小岛 CSS。
  - `src/client/stage3/stage3.css`（新，含响应式与暗色规则）。`views.tsx` 的 `WorkbenchHome` 改为 `Stage3Home` 包装（旧 `LegacyWorkbenchHome` 未引用、esbuild 会摇树）；`index.tsx` `inject` 增加 `sessions`,`uiWorkspace` 并传入 main；原生 `sidebar.panellist` label 从「不加班 · 平面指挥」收敛为「首页」。`scripts/build-client.mjs` loader 增加 `.webp:'dataurl'`；`lib/client.js` 重建约 2.79MB（含 three + 4 张 WebP dataurl + CSS；source map 约 3.1MB）。
  - `src/client/stage3/island/**`：首版 18 文件 + 新增 `daylight.ts`/`seating.ts`（由 `stage3-3d` 完成，详见 `docs/probes/island-port-06.md`）。
- 测试新增/调整：
  - `tests/local/workbench-stage3/{templates,presets,island}.test.mjs`、`stage3-routes.test.ts`。
  - `tests/local/workbench-brand/brand.test.mjs`：inject 5 项、侧栏 label「首页」、产物允许同源 fetch/含 three（移除旧「无 XMLHttpRequest」限制）。
  - `tests/local/workbench-app/adapter.test.ts`、`bundle-registration.test.ts`、`business-host.test.mjs`：默认 5 插件、3 受管 bundle、6 路由前缀、disabled/disableAll 依赖期望均更新。
  - `tests/local/workbench-teams05/team05.test.mjs`：`setControl` 的 rename 在 Windows 并发读取时可能 EPERM，增加 10–105ms 最多 20 次重试（不影响断言），修复全量套件偶发失败。
  - `tests/local/workbench-app/e2e-spaces.mjs`：首屏断言改新首页；新增三视图交互/采用持久化/3D 断言，总计 32 条。

## 验证结果（本轮最终）

- `npm run typecheck`：通过（根 tsconfig + views tsconfig）。
- `npm run test:local`：**273/273 pass，0 fail**（最新日志 `.verify/phase3/test-local.log`；末尾曾在 272/273 遇到 team05 rename EPERM，重试修复后全绿）。
- `node scripts/generate-team-presets.mjs --check`：29 presets across 5 templates up to date（由 presets.test 覆盖；也可手动执行）。
- **真实官方 Host + Chromium E2E**：`node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-app/e2e-spaces.mjs` → **ALL_OK assertions=32，pageErrors=[]，badResponses=[]**；证据 `.verify/lead-p1/e2e-spaces/`，截图 `01-space-a-landing.png`、`01b-stage3-adopted-plane.png`、`01c-stage3-island.png`，日志 `.verify/phase3/e2e-spaces.log`。该次运行插件列表为 brand/memory/knowledge/business/team-presets，三个 bundle-registered events。
  - E2E 实际断言：五架构预览卡=5；切到品牌整案交付组后 badge=preview、7 节点、选中=commander，后端 adoptedTemplateId 仍 null；点采用后 badge=adopted、后端 adoptedTemplateId=brand-delivery、presetIds 7 个唯一；切工作群共享选中 copywriter；选 independent-reviewer 切 3D 后 3D 画布真实存在（canvas=1、fallback=false、7 个 preset-preview 名牌、选中岗位=独立审核岗）；点 3D copywriter 名牌回平面高亮 copywriter；刷新后仍品牌整案交付组且 adopted；真实模式空任务板显示 0 个真实任务；随后原记忆隔离/双空间/双 Cookie 回归仍过。
  - 3D 为无头 Chromium 软件 WebGL 的真实 canvas 渲染（非静态图）；未记录 GPU 型号。

## 尚未完成 / 下一轮优先

1. **第 06 步真实 Agent Teams 三视图与岗位稳定绑定**：
   - 当前 UI 把官方 `subagentCatalog` 成员按 `name/label` 与 role `id/name/presetId` 精确文本匹配；匹配不到只列“未映射岗位成员”并可在工作群/详情打开其原生会话。模型实际创建的任意名成员可能都不匹配，不能按数组位置猜。
   - 下轮先用模板 lead 预设（真实官方 Host + 假模型）实派创建成员，检查 `subagentCatalog` 实际字段是否带 agentPreset/角色标识；若无，需要设计显式、持久化的 role↔childSessionId 映射（由明确的创建/派发事件或用户显式绑定产生，随空间隔离），再接 3D 工位与平面节点打开**同一**成员子会话，并在浏览器 E2E 用真实投影验证（当前三视图真实成员/任务状态只经 team05 原生探针与单测，未在浏览器中跑）。
   - 群内 @定向：当前只做到显式选中收件人并在工作群/详情打开成员原生对话；尚未通过官方 `subagents/prompt` 发送“请此岗位修改/退回返工”请求，也没有回执/失败/成员忙时状态 UI。不可另造第二发送器；下轮决定用原生成员对话输入或窄化的官方定向修改入口，并补真实 Host 测试。
   - 交接动效 `transfer` 尚未由真实任务 handoff/return 事件驱动；当前仅 Island 支持 prop 且单测覆盖映射，生产页未传。
2. **第 06 步 UI 验收补强**：强制 WebGL 不可用浏览器降级、拖动旋转/放大缩小/复位按钮实际行为、昼夜（官方主题属性）、1440×900 与 820px 窄屏、键盘焦点、减少动效、来回切视图释放 WebGL/不泄漏；当前仅成功渲染截图与降级组件/映射单测。
3. **原生侧栏信息架构**：本轮只把原品牌入口改为「首页」，仍保留官方插件/自动化任务/记忆/知识库/更多等；未完成总纲要求的完整两级侧栏（首页、对话、智能体、工具、项目、空间下拉等）与收起恢复/空间切换。属 06+07。
4. **第 07 步**：左栏按空间下拉/受控整页切空间与授权隔离 UI、按空间插件装配可见性、A→B→A/双窗口/失败回退/真实活动任务探针；现有控制面/每空间官方 Host/双 Cookie 已由 e2e-spaces 回归，但生产侧栏尚未接空间切换。
5. **第 08 步**：全局主题/视觉/交互统一、浅深/窄屏/键盘/收起恢复、三视图逐一验与截图。
6. **第 09 步**：模型与订阅入口面板（用户三订阅兼容性已按本机实测默认通过，不复测/不要求登录；真实授权/额度/预装分发另验）、文案/图片链路、五套模板逐一真实预设派发/交接/独立审核/返工与审核记录。

## 快速复核命令

```powershell
# 重建产物（改了品牌或业务插件后）
node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs
node_modules/node/bin/node.exe plugins/workbench-business/scripts/build.mjs
node_modules/node/bin/node.exe scripts/generate-team-presets.mjs --check
# 类型、全量单测
npm run typecheck
npm run test:local
# 真实官方 Host + Chromium 三视图 E2E（约 20–30s）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-app/e2e-spaces.mjs
```

注意：`tests/local/workbench-stage3/island.test.mjs` 的 raw git blob 哈希依赖 `9b98529` 历史，不可把移植文件按 CRLF 重写后误报“不是首版”。`.verify/` 截图/日志是未跟踪证据，不提交。当前 active goal 仍为 06–09 完成，不应标 complete。
