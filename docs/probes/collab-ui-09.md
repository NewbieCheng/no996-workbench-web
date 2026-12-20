# 第 09 步 UI 接线｜协作与复核业务记录接入工作群视图 + 真实浏览器 E2E

> 日期：2026-12-19。分支：`feat/desktop-plugin`。性质：把已完成的最小业务 API（`/local/v1/collaboration/{state,deliveries,reviews}`）接到生产三视图的工作群视图，并用真实浏览器验证。
> 未 commit/push。未调用真实模型、未使用真实凭据、未使用真实团队/任务数据：E2E 的官方 `/api/session/projections` 为 `page.route` 注入的**合成投影**（仅用于客户端真实渲染与交互验证）；业务协作记录走的是真实官方 Host + 真实业务插件 `/local/v1/collaboration/*` + 真实磁盘持久化。

## 0. 结论摘要

1. 生产工作群视图（`mode === 'group'`）新增「协作与复核（业务记录）」区块，作为 `.no996-s3-group` 的第二行全宽卡片；不新建聊天/发送器，不改官方任务板。
2. 交付引用与独立审核全部使用同源 `/local/v1/collaboration/*`（自有业务 fetch 封装），**不使用 `nativeRpc`**；`api.ts` 仅追加新类型与函数，未改既有导出。
3. UI 的 `round` / `reworkOfDeliveryId` 完全由服务自动生成：表单不传这两个字段；上一轮已退回时提示“新交付将成为第 N+1 轮返工并自动关联上一轮退回记录”。成功/失败均以真实响应或 `{error:{code,message,action}}` 为准，不伪造成功或发布状态。
4. 独立审核只能显式选择“已绑定真实成员、且角色与成员都独立于作者、且未审核过本交付”的岗位；不默认选中作者。无可用审核人时审核控件禁用并说明。退回空原因先由前端 `role=alert` 拦截且不发请求；后端 `SELF_REVIEW_FORBIDDEN` / `RETURN_REASONS_REQUIRED` / `DUPLICATE_REVIEW` / `DELIVERY_RETURNED` 均有真实 HTTP 断言。
5. E2E `tests/local/workbench-stage3/e2e-collaboration09.mjs` 最终 **66/66 断言通过**，9 张截图；协作业务网络结果：`POST deliveries` 201×2 + 409×1（真实）+ 500×1（测试注入），`POST reviews` 201×2 + 409×5 + 400×1（均真实服务拒绝）。`promptCalls=0`、`pageErrors=0`、非预期 console error 0；临时 dataRoot/home 已清理（`removed:true`）。
6. 渲染层与视觉：暗色主题面板/输入/状态色切换且对比度通过（亮色根文本 18.9:1、暗色根文本 15.03:1、暗色输入框 11.84:1）；820px 视口 `document.scrollWidth=820`、面板 `scrollWidth=clientWidth=734`、无溢出元素；原生键盘控件与可见焦点描边已断言。

## 1. 文件范围

| 文件 | 变更 |
|---|---|
| `plugins/workbench-brand/src/client/stage3/CollaborationPanel.tsx`（新） | 协作与复核面板：挂载读 state、创建交付引用、逐条交付/审核记录、独立审核表单、汇总、错误/重试/空态/锁定态 |
| `plugins/workbench-brand/src/client/stage3/collaboration.css`（新） | 全部规则限定 `.no996-collab*`；亮/暗主题令牌与显式暗色规则；窄屏与 reduced-motion；不重写全局主题令牌 |
| `plugins/workbench-brand/src/client/stage3/api.ts` | 仅追加协作类型与同源 fetch 封装；既有 `nativeRpc` / `getTeamProjection` / `directMemberPrompt` 等导出签名不变 |
| `plugins/workbench-brand/src/client/stage3/Stage3Home.tsx` | 仅 `mode === 'group'` 的 `.no996-s3-group` 内挂载 `<CollaborationPanel>` 并传共享状态；原首页/三视图/09 模型概要/定向修改/空间切换全部保留 |
| `plugins/workbench-brand/src/client/index.tsx` | 仅追加 `import collaborationCss` 并拼入 `style.textContent` |
| `plugins/workbench-brand/lib/client.js`、`lib/client.js.map` | 用 `plugins/workbench-brand/scripts/build-client.mjs` 重建（生成产物） |
| `tests/local/workbench-stage3/e2e-collaboration09.mjs`（新） | 真实浏览器 E2E（官方 Host + 真实业务路由持久化 + 合成官方投影） |
| `docs/probes/collab-ui-09.md`（新） | 本报告 |

未改：`providers/**`、`sidebar/**`、`SpaceSwitcher`、`Stage3Island`、`server/**`、`shared/**`、`plugins/workbench-business/**`、`package.json` / `node_modules`。未改既有 `tests/local/workbench-app/e2e-spaces.mjs`（该文件在本任务开始前工作树已有他人修改，本次仅只读运行）。

## 2. 真实数据契约落地（按 `server/business/collaboration.ts`）

### 2.1 新增的 `api.ts` 同源封装

均使用 `fetch(..., { credentials: 'same-origin', headers: { accept: 'application/json', ...(POST 加 content-type) }, signal })`；读取 `response.text()` 后 `JSON.parse`：

- `getCollaborationState(signal?)` → `GET /local/v1/collaboration/state`，返回 `{version:1, deliveries, reviews, events, summary}`。
- `createCollaborationDelivery(input, signal?)` → `POST /local/v1/collaboration/deliveries`，返回 `{delivery, state}`。
- `createCollaborationReview(input, signal?)` → `POST /local/v1/collaboration/reviews`，返回 `{review, delivery, state}`。

错误与校验：
- 非 2xx：优先读 `body.error.code` / `body.error.message`，缺省回退 `HTTP_<status>` / `协作服务请求失败（HTTP <status>）`；抛既有 `Stage3ApiError(message, code, status)`（带真实 `code`/`message`/`status`）。
- 2xx 但空体/非 JSON/不符合契约：抛 `Stage3ApiError(..., 'INVALID_RESPONSE', status)`，不猜测、不伪造结果。
- 形状校验：state `version === 1`、三数组、summary 四个非负安全整数；delivery 的 `id/templateId/roleId/memberId/rootSessionId/taskId` 非空、`taskRevision`/`round` 正整数、`note` 字符串、`evidenceRefs` 字符串数组、`createdAt` 字符串、可选 `deliverableId` 非空字符串、`deliverableVersion` 正整数、`reworkOfDeliveryId` 非空字符串；review 的字段/`decision` 枚举/`reasons` 字符串数组/`round`；event 的字段与 `type` 枚举。

输入字段（严格按后端 schema，未知字段不发送）：
- Delivery：`templateId, roleId, memberId, rootSessionId, taskId, taskRevision, note?, evidenceRefs?, deliverableId?, deliverableVersion?`；**不发送 `round`、`reworkOfDeliveryId`**（后端自动为 1 / `maxRound+1` 并自动关联上一轮退回交付；`reworkOfDeliveryId` 显式传错还会 400）。
- Review：`deliveryId, reviewerRoleId, reviewerMemberId, decision, reasons?`。

### 2.2 后端语义在 UI 的呈现

- `summary` 直接展示服务返回的 `state.summary`（交付引用数 / 已通过 / 已退回 / 待返工），前端不自行重算 summary。
- 单条交付状态由 `state.reviews` + 后续 `deliveries` 推导并只用于展示：
  - `returned`：该交付存在 `decision === 'returned'` 的审核；`rework-state`：同 `taskId` 已有 `round+1` 交付 → `created`，否则 `open`；
  - `approved`：无 `returned` 且存在 `approved` 审核；
  - `pending`：无审核记录。
  - 文案明确写“业务记录，非发布 / 不代表老板验收 / 不修改官方任务 / 不自动发布”。
- 退回后的旧交付：不再渲染审核表单与通过/退回按钮（E2E 断言按钮数量 0），改为锁定说明；下一轮只能由上方创建表单登记新的交付引用。
- 已通过但尚无 `returned` 的交付：如果还有另一位满足条件的独立审核人，审核表单继续可用（允许继续独立审核/退回，退回后旧交付按后端计入 `returned`）；若已无可用审核人（如唯一独立审核岗已审核过本交付），表单控件禁用并展示原因，对应后端 `DUPLICATE_REVIEW`。

## 3. UI 交互与数据属性

### 3.1 创建交付引用

- 作者取 Stage3Home 当前共享选中 `selectedRole` + `selectedMember`（`agentPreset === role.presetId`）；模板取当前 `template.id`；主会话取 `boundSessionId`；任务取真实 `tasks` 下拉选中项，`taskRevision` 自动取所选任务 `revision`。
- 必填条件缺失时提交按钮禁用并显示 `data-collab-create-disabled-reason`（无模板 / 岗位未绑定成员 / 未绑定主会话 / 投影未启用 / 没有可引用真实任务 / 任务缺少有效 revision）。空任务时任务下拉禁用并显示“当前没有可引用的真实任务”。
- `note`：textarea `maxLength=2000`；提交时 trim 后非空才发送。
- `evidenceRefs`：textarea 按换行或英文逗号（`\n` / `,`）拆分、trim、去空；最多 20 条、每条 ≤300 字符（本地校验超限时显示本地提示，不发送）。空允许，不发送。
- 可选 `deliverableId` / `deliverableVersion`：仅引用，不复制正文、不校验存在；填写版本时必须同时填写 ID 且为正整数；为空不发送；界面明确说明仅是引用。
- 返工提示 `data-collab-rework-hint`：
  - 所选任务最大轮次交付已被退回：`mode="rework"`，提示“该任务第 N 轮交付已退回：新交付将成为第 N+1 轮返工，并自动关联上一轮退回记录 `<id>`。服务会自动设置 round 与 reworkOfDeliveryId。”
  - 最大轮次交付尚未退回：`mode="awaiting-return"`，提示服务只允许上一轮退回后登记下一轮，当前提交会被 `ROUND_NOT_OPEN` 拒绝。按钮不禁用，让真实服务校验并在表单内显示真实错误（保留输入），不伪造成功。
- 提交中按钮禁用；成功使用响应 `state` 更新面板、清空 note/evidenceRefs/deliverable 字段、显示 `role=status` 成功提示；失败保留全部输入并在表单内 `role=alert` 显示 `code：message（HTTP status）`（本地校验标为“本地校验：…”）。成功后调用 `refreshProjection()` 做只读官方投影刷新，不修改 `tasks`。

### 3.2 独立审核

- 审核表单针对每条未退回交付单独挂载（`key=delivery.id`），选择与原因状态彼此隔离。
- **审核岗位候选**：交付所属模板中满足全部条件的岗位：
  1. `matchMember(role, members)` 找到当前真实已绑定成员（`agentPreset === role.presetId`）；
  2. `role.id !== delivery.roleId` 且 `member.id !== delivery.memberId`（同时满足独立角色与独立成员）；
  3. 该审核岗位或成员未对本交付提交过审核（同角色/同成员不重复）。
  下拉首项固定为占位“请选择独立审核岗位（不默认选中）”，`value=""`；作者角色/成员以及未绑定岗位不出现。审核成员自动取所选岗位绑定成员并展示；提交 `reviewerRoleId` + 对应真实 `memberId`。
- 无候选审核人：岗位下拉/原因框/两个按钮全部禁用，显示 `data-collab-review-disabled-reason`，说明需要另一位已启动成员且角色与成员均独立于作者、且未重复审核。
- 未选择审核岗位：两个按钮禁用，提示先显式选择；不存在默认作者。
- `reasons`：textarea 按换行或英文逗号（`\n` / `,`）拆分、trim、去空；最多 20 条、每条 ≤500 字符。中文逗号保留在单条原因内，避免把中文句子拆碎。
  - `returned` 且解析后为空：前端 `role=alert` 显示“退回审核必须至少填写一条原因…”，**不发送请求**；服务端空原因仍会返回 `RETURN_REASONS_REQUIRED`（已直接请求验证）。
  - `approved` 原因可空/可填；空时不发送 `reasons`。
- 提交中按钮禁用；成功使用响应 `state`，清空原因并重置审核选择；退回成功后旧交付进入锁定展示；通过/退回成功提示均在面板顶部 `role=status`。失败保留原因与选择，在表单内 `role=alert` 显示服务真实 `code/message/status`。
- 不发布、不调用模型、不改官方任务、不代表老板验收。

### 3.3 数据属性清单（供后续探针/回归选择器）

根与汇总：
- `data-no996-collab-root`、`data-collab-status="loading|ready|error"`、`aria-busy`、`aria-label="协作与复核（业务记录）"`
- 根属性（ready 后为数字字符串）：`data-collab-delivery-count`、`data-collab-approved-count`、`data-collab-returned-count`、`data-collab-open-rework-count`
- `data-collab-summary-group`；每项 `data-collab-summary="deliveryCount|approvedCount|returnedCount|openReworkCount"`，数值 `data-collab-summary-value="<n>"`
- 加载 `data-collab-loading`；空态 `data-collab-empty`；读取错误 `data-collab-state-error`（`data-collab-error-code`、`data-collab-error-status`）+ 重试按钮 `data-collab-retry`
- 操作反馈 `data-collab-feedback`（`role=status`，`aria-live=polite`），`data-collab-last-action="delivery-created|review-approved|review-returned"`、`data-collab-last-delivery="<deliveryId>"`、`data-collab-last-review="<reviewId>"`

创建表单：
- `data-collab-create-form`、`data-collab-author`、`data-collab-author-role="<roleId>"`、`data-collab-author-member="<memberId>"`
- `data-collab-task-select`；选项 `data-collab-task-option="<taskId>"`、`data-collab-task-revision="<rev>"`；选中修订只读框 `data-collab-task-revision="<rev>"`
- `data-collab-rework-hint`（`data-collab-rework-mode="rework|awaiting-return"`、`data-collab-rework-round="<nextRound>"`、`data-collab-rework-of="<latestDeliveryId>"`）
- `data-collab-deliverable-id`、`data-collab-deliverable-version`、`data-collab-note`、`data-collab-evidence-refs`
- 缺失条件原因 `data-collab-create-disabled-reason`；表单错误 `data-collab-create-error`（`role=alert`，`data-collab-error-kind="local|server"`、`data-collab-error-code`、`data-collab-error-status`）
- 提交按钮 `data-collab-create-delivery`

交付卡片：
- 列表 `data-collab-deliveries`
- 卡片 `data-collab-delivery="<deliveryId>"`、`data-collab-delivery-round`、`data-collab-delivery-status="pending|approved|returned"`、`data-collab-delivery-task="<taskId>"`、`data-collab-rework-state="open|created|none"`、`data-collab-rework-of="<deliveryId>"`（非返工为空）
- `data-collab-delivery-status-badge`；`data-collab-delivery-deliverable="<deliverableId>"`（空为未关联）
- 返工来源行 `data-collab-rework-of-note="<priorDeliveryId>"`（仅返工轮）
- 交付说明 `data-collab-delivery-note`；证据引用 `data-collab-delivery-evidence`（多条以换行连接；空为 `""` 并用提示文本）
- 退回后的返工状态提示 `data-collab-rework-state-note="<deliveryId>"`
- 审核记录容器 `data-collab-delivery-reviews="<deliveryId>"`；无记录提示 `data-collab-reviews-empty="<deliveryId>"`
- 审核条目 `data-collab-review="<reviewId>"`、`data-collab-review-decision="approved|returned"`、`data-collab-review-round`、`data-collab-review-reviewer-role`、`data-collab-review-reviewer-member`；原因列表 `data-collab-review-reasons-list="<reviewId>"`
- 锁定提示 `data-collab-review-locked="<deliveryId>"`（已退回时渲染，审核表单不渲染）

审核表单（未退回交付）：
- 容器 `data-collab-review-form="<deliveryId>"`
- 岗位下拉 `data-collab-reviewer-role`；可选项 `data-collab-reviewer-option="<roleId>"`、`data-collab-reviewer-option-member="<memberId>"`
- 绑定成员展示 `data-collab-reviewer-member="<memberId>"`（未选择/无候选为空字符串）
- 无可用审核人说明 `data-collab-review-disabled-reason="<deliveryId>"`
- 原因 textarea `data-collab-review-reasons`
- 通过按钮 `data-collab-approve="<deliveryId>"`；退回按钮 `data-collab-return="<deliveryId>"`
- 表单错误 `data-collab-review-error="<deliveryId>"`（`role=alert`，`data-collab-error-kind="local|server"`、`data-collab-error-code`、`data-collab-error-status`）

## 4. 样式、主题与可访问性

- 所有选择器限定 `.no996-collab*`（含 `:is(html.dark, body[data-ds-dark-theme]) .no996-collab*` 暗色规则），不重写全局主题令牌；在 `index.tsx` 注入的插件自有 `<style data-no996-brand>` 内与 `stage3.css` 等同挂载/卸载。
- 版式：面板为 `.no996-s3-group` 的 `grid-column: 1 / -1` 全宽子项；在 1440 下位于成员列/feed 行之后，不改变原 `.no996-s3-group` 两列/单列布局和既有 `data-stage3-*` 断言。汇总固定一行四列（≤680px 两列），表单/事实网格 ≤680px 单列。
- 颜色使用主题令牌 `--dsw-alias-bg-layer-1/2`、`--dsw-alias-border-l1`、`--dsw-alias-label-primary/secondary/tertiary`、`--dsw-alias-brand-primary`、`--dsw-alias-button-primary-hover`、`--dsw-radius-m/s` 并提供亮/暗显式状态色；暗色规则覆盖面板、卡片、输入框/下拉、按钮、提示、错误/成功、徽标、标签、锁定/禁用态。
- 键盘与可访问性：全部为原生 `button/select/textarea/input`，无正 `tabindex`；每个字段有可见 label/说明；错误 `role=alert`、加载/空态/成功/锁定 `role=status`；`aria-busy` 标记面板/表单提交；`:focus`/`:focus-visible` 提供 2px 品牌色可见描边；`prefers-reduced-motion` 缩短过渡。
- 820px 实测：`document/body scrollWidth=820`，面板 `scrollWidth=734=clientWidth`，无任何子元素越出视口；卡片、表单均保持可操作。

## 5. 真实浏览器 E2E

脚本：`tests/local/workbench-stage3/e2e-collaboration09.mjs`

### 5.1 真实性边界（重要）

| 层 | 真实 / 合成 |
|---|---|
| 工作台服务、官方 DSH Web Host、一次性 bootstrap、会话/UI、端口 0、独立临时 `dataRoot` 与 `HOME`/`USERPROFILE` | **真实**（`startWorkbenchService` + 本机 Chrome headless） |
| 业务 Host 路由 `/local/v1/collaboration/{state,deliveries,reviews}`、错误码、owner 鉴权、磁盘文件 `<dataRoot>/spaces/space-main/workbench/stage3/collaboration.json` | **真实**（经官方 Host 进程内真实业务插件） |
| `/api/session/projections` 的 `agentTeam.tasks`、`subagentCatalog`、子会话 `agentPreset` | **合成测试替身**（`page.route` 注入；标记为 “SYNTHETIC…”；*不是真实团队/真实运行*） |
| `/api/subagents/prompt` | 仅观察计数；断言全程 **0 次调用**（无真实模型/无消息发送） |
| `POST /local/v1/collaboration/deliveries` 的一次 500 | **测试注入**（`page.route` fulfill `TEST_STORAGE_UNAVAILABLE`），用于验证 UI 错误展示/输入保留/重试；其余 4xx/5xx 均来自真实业务服务 |
| 截图与 summary | `.verify/phase3/collab-ui09/`（gitignored，不提交） |

合成官方投影内容：`brand-delivery` 模板；成员 `child-copy`（`agentPreset=no996-brand-copywriter`，文案岗）与 `child-review`（`agentPreset=no996-brand-independent-reviewer`，独立审核岗）；任务 `task-1` rev 3 “重写新品标题 / 需引用品牌事实，不得夸大。” `in_progress` 与 `task-2` rev 1 等。初始先返回 `enabled:true, tasks:[]` 以验证“空任务不可创建”，随后经 Stage3Home 原有只读轮询变为两条任务（未加快捷通道、未改 Stage3Home 轮询逻辑）。

### 5.2 流程与 66 条断言分组（全部通过）

1. **启动/采用/空态（断言 1–10）**：临时根启动真实服务；合成投影生效（记录 `child-copy`、`child-review` 子会话查询）；通过真实 UI 采用 `brand-delivery`（`/local/v1/stage3/adopt` → 7 个 preset）；切入工作群，挂载面板读取 `GET state`；初始 summary 0/0/0/0、四格数值文本均为 0、显式空态、说明含“官方任务仍只读 / 模型写任务只走官方工具 / 不自动发布 / 不修改官方任务”；7 个岗位 chip 仍在；空任务时创建按钮与任务下拉禁用且原因包含“没有可引用的真实任务”；任务出现后下拉显示 subject + `rev 3`、自动带 `taskRevision=3`；选中文案岗后作者 `copywriter/child-copy` 接入表单。
2. **round1 创建与官方只读（断言 11–17）**：填写 note、两行 evidenceRefs、deliverableId `deliverable-ref-001` + version `2`，点击创建 → 网络记录 `POST /local/v1/collaboration/deliveries` **201**；GET state 断言真实字段（`templateId=brand-delivery`、`roleId=copywriter`、`memberId=child-copy`、`rootSessionId=<真实 boundSessionId>`、`taskId=task-1`、`taskRevision=3`、`round=1`、无 `reworkOfDeliveryId`、note/evidenceRefs、deliverableId/version 2、`createdAt`、event `delivery-created`）；无 `status/published/publication/accepted/body/content/taskStatus/officialTask` 字段；卡片 `round=1`、`status=pending`、`task-1`、显示说明/引用/交付物引用/作者/“待独立审核/尚无独立审核记录”、无审核条目；表单清空；返工提示 `awaiting-return` 且含第 1 轮与 `ROUND_NOT_OPEN`；磁盘文件恰为 `deliveries/events/reviews/version` 四键、无 `summary/published/status`；官方交接任务仍 `in_progress`、`修订 rev 3`，`promptCalls=0`。
3. **真实 409 表单错误（断言 18–19）**：round1 未退回时再次提交创建 → 真实服务 **409 `ROUND_NOT_OPEN`**；UI 内 `data-collab-create-error` 显示 `ROUND_NOT_OPEN：上一轮交付尚未被退回，不能创建新一轮交付（HTTP 409）`；note/evidence 输入保留；state/磁盘/summary 均未变，成功提示仍停留在上一动作。
4. **自审防护（断言 20–24）**：UI 审核下拉候选中不包含作者 `copywriter`/文案岗且无默认选择（首项 value 为空，成员展示为空，按钮禁用）。直接 `page.evaluate fetch` 用真实后端验证：同角色同成员 → **409 `SELF_REVIEW_FORBIDDEN`**；同成员不同角色（`independent-reviewer` + `child-copy`）→ **409 `SELF_REVIEW_FORBIDDEN`**；独立审核人但 `returned` 原因仅空白 → **400 `RETURN_REASONS_REQUIRED`**；三次拒绝后 state/磁盘 reviews 仍为 0。
5. **UI 退回流程（断言 25–34）**：显式选择 `independent-reviewer` → 成员自动解析 `child-review`、文本含“独立审核岗（child-review）”、两个按钮启用；原因留空点击「退回返工」→ `role=alert` 本地校验“退回审核必须至少填写一条原因…”，**未发 POST reviews**，state/磁盘无变化；填写两条原因（换行拆分）点击退回 → 真实 **201**；GET state 断言 review（`crv_` 前缀、deliveryId、templateId、`independent-reviewer/child-review`、`decision=returned`、round 1、reasons 两条、`createdAt`、无 `published/status`）、events `["delivery-created","review-returned"]`、summary `deliveryCount=1, approvedCount=0, returnedCount=1, openReworkCount=1`；磁盘 reviews=1/events=2；UI 显示审核条目/原因/审核岗位名与成员名、`status=returned`、`rework-state=open`、待返工提示“第 2 轮”、锁定块存在且通过/退回按钮数 **0**、表单不渲染、反馈含“未修改官方任务/未发布”；返工提示 `mode=rework, round=2, rework-of=id1`。真实后端验证：换用另一独立角色/成员（`commander` + `synthetic-other-reviewer-01`）批准旧交付 → **409 `DELIVERY_RETURNED`**；同一审核人（`independent-reviewer/child-review`）再次决定 → 因重复检查优先返回 **409 `DUPLICATE_REVIEW`**；两次拒绝后仍只有 1 条 returned。
6. **round2 返工与注入失败（断言 35–41）**：测试注入一次 500 → UI 显示 `TEST_STORAGE_UNAVAILABLE：测试注入：协作存储暂时不可用，本次未写入记录（HTTP 500）`，note/evidence 保留，成功提示仍为上一动作，summary 仍 1/0/1/1，GET state 与注入前逐字节 JSON 相同、磁盘未变；用保留输入重试点击创建 → 真实 **201**；GET state 断言第二交付 `round=2`、`reworkOfDeliveryId=id1`、同 task/template/rootSession、作者 copywriter/child-copy、note/evidenceRefs 两条、`deliverableId/Version` 未定义、无伪造字段；events 4 条（旧 3 条 ID 不变 + `rework-opened` 带 `reworkOfDeliveryId=id1`）；summary `2/0/1/0`；磁盘 2 deliveries/1 review/4 events；UI 卡片顺序 `[id1,id2]`，旧卡 `returned` + `rework-state=created` 且提示“已有第 2 轮返工交付 <id2>”，新卡 `round=2`、`status=pending`、`data-collab-rework-of=id1` 且显示“返工自上一轮退回交付 <id1>”，表单清空；返工提示变为 `awaiting-return, round=3`；官方任务/提示次数仍未变。
7. **round2 独立通过（断言 42–50）**：round2 审核候选同样排除作者且仅 `independent-reviewer`；选择并填一条通过原因 → 点击通过 → **201**；GET state 断言第二条 review（`crv_` 新 ID、deliveryId=id2、approved、round 2、`independent-reviewer/child-review`、reasons 单条含中文逗号、无伪造字段）；summary `2/1/1/0`；events 5 条且旧 4 条 ID 不变，新事件 `review-approved` 指向新 review/id2；磁盘 2 reviews/5 events、无 `published`；UI `approved-count=1`、`open-rework-count=0`，旧卡仍 returned+rework created，新卡 `status=approved`、审核条目文本含“独立审核通过（业务记录，非发布）/独立审核岗/child-review/通过原因”，此后无候选审核人 → 通过/退回按钮与岗位下拉**禁用**、候选选项 0、显示“没有其他已绑定且未审核该交付的独立岗位/成员…另一位已启动成员…”；反馈 `review-approved` 含“仅为业务记录/不代表老板验收”；官方任务与 `promptCalls`/磁盘 published 仍无变化。真实后端重复提交同交付同审核人 → **409 `DUPLICATE_REVIEW`**，state 仍 2 deliveries/2 reviews/5 events。
8. **键盘/暗色/820px（断言 51–54）**：面板内全部原生控件（10 个）`tabIndex >= 0`、按钮 type 为 button/submit；聚焦创建按钮时 `outlineStyle` 非 none、宽度 ≥2px、颜色不透明；暗色切换使面板/卡片/输入框/指标/徽标背景与文字颜色变化，亮根对比度 18.9、暗根 15.03、暗输入 11.84；820px 视口 `docScroll=bodyScroll=820`、面板与 group `scrollWidth=clientWidth=734/736`、越界元素 0、两张卡片与创建按钮仍可见可用。
9. **刷新持久化（断言 55–60）**：`page.reload` 后同源、官方投影 mock 仍在；切工作群后 GET state 与刷新前完全一致（同两交付、两审核、五事件 ID/字段、summary 2/1/1/0）；UI 显示两卡片顺序与状态 `returned, approved`、2 条审核（`returned, approved`）、说明/原因文本保留、无遗留一次性成功提示；刷新后默认角色为未绑定的总指挥 → 创建按钮禁用且原因含总指挥/已绑定成员；选文案岗后成员/任务自动恢复，返工提示为 `awaiting-return, round=3` 指向第 2 轮且含 `ROUND_NOT_OPEN`；官方交接任务仍 `in_progress` rev 3。
10. **最终卫生与网络计数（断言 61–66）**：`pageErrors=0`、非资源类 `consoleErrors=0`；8 条 Chrome 资源加载错误与 8 个预期非 2xx 响应一一对应；`promptCalls=0`；所有非 2xx 响应恰为预期集合（见下）；协作网络计数 `deliveries 201×2 / bad×2`、`reviews 201×2 / bad×6`、state GET 200 16 次（含页面挂载与脚本主动读取）。

预期非 2xx（8 条）：

| 方法/路径 | 状态 | 来源/验证 |
|---|---|---|
| `POST /local/v1/collaboration/deliveries` | 409 | 真实服务 `ROUND_NOT_OPEN`（UI 表单内展示） |
| `POST /local/v1/collaboration/reviews` × 2 | 409 | 真实服务自审 `SELF_REVIEW_FORBIDDEN`（同角色/同成员；直接 fetch） |
| `POST /local/v1/collaboration/reviews` | 400 | 真实服务 `RETURN_REASONS_REQUIRED`（空白原因；直接 fetch） |
| `POST /local/v1/collaboration/reviews` × 2 | 409 | 真实服务旧交付锁定 `DELIVERY_RETURNED` + 重复审核 `DUPLICATE_REVIEW`（直接 fetch） |
| `POST /local/v1/collaboration/reviews` | 409 | 真实服务 round2 通过后重复审核 `DUPLICATE_REVIEW`（直接 fetch） |
| `POST /local/v1/collaboration/deliveries` | 500 | **测试注入**（`route.fulfill` 模拟存储暂不可用，验证 UI 失败保留输入+重试） |

### 5.3 截图与证据产物（均在 `.verify/phase3/collab-ui09/`，gitignored）

- `00-empty-ready-1440.png`：挂载后真实空态与全零 summary。
- `01-round1-created.png`：round1 待独立审核、表单清空、返工提示 awaiting-return。
- `02-round1-returned.png`：旧交付锁定 + 退回原因 + summary returned=1/openRework=1；表单中保留此前真实 409 的输入与错误。
- `03-round2-created.png`：round1 显示已有 round2 / round2 待审且 `reworkOfDeliveryId=id1`。
- `04-round2-approved.png`：最终 summary 2/1/1/0 与通过反馈。
- `04b-round2-approved-card.png`：round2 卡片详情、独立审核通过记录、无可用审核人时的禁用表单与原因说明。
- `05-dark-theme-1440.png`：暗色主题面板/表单/卡片。
- `06-narrow-820.png`：820px 窄屏工作群内面板无横向溢出。
- `07-after-reload.png`：刷新后持久化的两轮交付/审核与 summary。
- `summary.json`、`e2e-collaboration09.log`：66 条断言结果、日志、预期错误表、主题/窄屏实测数据。
- `brand-tests.log`、`tsc-local.log`、`collaboration-backend-tests.log`、`e2e-spaces-regression.log`：下方命令输出。

## 6. 执行命令与结果

```sh
# 1) 重建品牌客户端产物
node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs
# → lib/client.js ready (@no996/workbench-brand)

# 2) 第 09 步协作 UI 真实浏览器 E2E（真实 Host + 真实业务持久化 + 合成官方投影）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-collaboration09.mjs
# → ALL_OK assertions=66 screenshots=9 expectedBad=8 promptCalls=0
#   summary={deliveryCount:2, approvedCount:1, returnedCount:1, openReworkCount:0}
#   contrast={lightRoot:18.9, darkRoot:15.03, darkNote:11.84}
#   narrow={docScroll:820, rootScroll:734, rootClient:734}
#   TEMP_CLEANED {removed:true}

# 3) 品牌测试
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-brand/*.test.mjs
# → tests 10 / pass 10 / fail 0

# 4) 服务端/共享 TypeScript 类型检查
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false
# → exit 0（无输出）

# 5) 协作后端与业务 Host 相关测试（确认既有后端/构建未受影响）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/collaboration.test.ts tests/local/workbench-business/business-host.test.mjs
# → tests 16 / pass 16 / fail 0

# 6) 既有 e2e-spaces 只读回归（未修改该脚本）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-app/e2e-spaces.mjs
# → ALL_OK {landingMs:7513, assertions:50}；ERRORS pageErrors/badResponses 均为空
```

最终产物（重建后未再改源码）：
- `plugins/workbench-brand/lib/client.js`：**3,057,604 bytes**，mtime **2026-12-19 22:30:23 +08:00**。
- `plugins/workbench-brand/lib/client.js.map`：**3,557,762 bytes**，同 mtime。

## 7. 未验 / 剩余风险

1. **未做真实模型/真实团队运行**：官方任务与成员来自合成投影；未验证模型按指令调用工具发起交付/审核/返工，未验证真实 `subagents/prompt` 回执，未消耗任何真实模型额度；E2E 仅证明真实浏览器 + 真实官方 Host 外壳 + 真实业务服务/磁盘接线。
2. **成员在线状态与目录真实性**：面板以当前投影 `agentPreset === role.presetId` 判断“已绑定成员”，不校验官方在线/运行状态；成员未在当前投影列出时显示 `memberId（当前投影未列出）`，旧记录仍保留。后端也不校验成员目录（依 `collaboration-09.md` 既有边界）。
3. **引用不校验内容**：`deliverableId/deliverableVersion` 与 `evidenceRefs` 仅是调用方填写的引用字符串，不读取 deliverables 正文/附件、不校验存在性或真实性；报告与 UI 均未宣称其为已验证交付物或回执。
4. **浏览器覆盖**：仅 Windows 本机 Chrome headless（1440×900 与 820×900）。未跑 Firefox/Safari/触屏/移动端真实视口；≤680px 的单列/两列媒体规则写入但未做真实浏览器断言（820px 要求的窄屏已验）。
5. **刷新/并发**：E2E 验证了页面 reload 后真实磁盘持久化；未做多标签页并发提交或双窗口冲突 UI 测试（后端有单进程队列与既有并发测试，跨进程文件锁仍属后端既有未验边界）。面板只在挂载与失败重试时 GET state，无轮询/手动刷新；其他标签页写入后本面板不会自动同步。
6. **失败注入**：真实服务错误已覆盖 `ROUND_NOT_OPEN`、`SELF_REVIEW_FORBIDDEN`、`RETURN_REASONS_REQUIRED`、`DELIVERY_RETURNED`、`DUPLICATE_REVIEW`；500 失败反馈为测试注入（故意不真实制造存储故障），未覆盖真实 503 `STORAGE_UNAVAILABLE` 的浏览器 UI 展示（读取错误态/重试按钮已在组件实现，但未被 E2E 触发）。
7. **未运行全量 `scripts/test-local.mjs`**：本子任务运行了品牌测试、类型检查、协作/业务 Host 相关测试与既有 `e2e-spaces.mjs`；全量测试交 Lead 集成时统一复跑（并行工单可能同时改动工作树）。

## 8. 给 Lead 的复核入口

- 生产面板：`plugins/workbench-brand/src/client/stage3/CollaborationPanel.tsx`；样式：`.../stage3/collaboration.css`；只读接线：`Stage3Home.tsx` 的 `mode === 'group'` 分支。
- E2E：`tests/local/workbench-stage3/e2e-collaboration09.mjs`，结果与截图在 `.verify/phase3/collab-ui09/`。
- 关键验证点：真实业务路由持久化（磁盘四键）、官方投影只读（`promptCalls=0` 且任务 DOM 不变）、无假发布字段、独立审核不可自审、不可重复、退回锁定旧轮后自动 round2/reworkOf、刷新后保留。
