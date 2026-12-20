# 第 09 步｜三视图 AI 协作与审核返工：最小业务记录后端与 Host 路由

> 日期：2026-12-19。分支：`feat/desktop-plugin`。性质：隔离测试 + 业务插件重建；未 commit/push，未调用真实模型、未使用任何真实凭据或用户数据。
> 本子任务只新增/修改：`server/business/collaboration.ts`（新）、`server/business/routes.ts`（已知路径 + `collaborationRoute`）、`plugins/workbench-business/src/host.js`（构造/注册 collaboration service/route）、`plugins/workbench-business/scripts/build.mjs`（marker 与路由数 7）、重建 `plugins/workbench-business/index.js`、`tests/local/workbench-stage3/collaboration.test.ts`（新）、`tests/local/workbench-business/business-host.test.mjs`（路由数/前缀清单 + 真实 HTTP 协作流断言）、本报告。
> 未改 `plugins/workbench-brand/**`、`plugins/workbench-team-presets/**`、`server/workbench-app/**`、`server/control/**`、`shared/**`、`package.json/node_modules`、总纲/交接；未改其他既有测试或 `e2e-spaces.mjs`。

## 0. 结论摘要

1. 官方 `agentTeam.tasks` 仍保持**只读投影**。新增服务不创建/修改/复制官方任务、不写任务状态、不建第二聊天/审批引擎、不调用模型、不伪造模型回执或成功。
2. 每个空间在自己的业务数据根 `<rootDir>` 下保存 `stage3/collaboration.json`（`rootDir` 即 workbench 数据根，由既有 `NO996_WORKBENCH_DATA_ROOT` / `dataRoot` 解析）；跨空间天然隔离。
3. 最小模型只补官方任务缺的三类业务记录：**交付引用 `deliveries`**、**独立审核 `reviews`**、**只追加事件 `events`**。交付物正文、修订与版本仍由既有 `server/deliverables` 管理；这里只允许保存可选的 `deliverableId` / `deliverableVersion` 字符串/整数引用，不复制正文、摘要或附件内容。
4. 已挂到官方 business Host 的 owner 鉴权链路：`/local/v1/collaboration/{state,deliveries,reviews}`（`auth: 'required'`，Host 自动 owner Peer 校验、Origin/Host fence、无 query 规则、64 KiB 请求体上限均沿用现有分发器）。
5. `approved` 只是独立审核人的**业务记录**：不代表老板验收、不发布、不改变官方任务状态、不自动调用 deliverables。`returned` 只写审核与事件记录，并打开下一轮返工引用。
6. 明确未做：三视图 UI 接线（Lead 后续）；真实模型/官方 Host 中由模型发起审核返工未验；成员与官方 `subagentCatalog` 的在线校验未做（`memberId` 为调用方提供的非空字符串引用）；角色显式绑定表未新增（本模型仅记录交付/审核上的 `roleId` + `memberId`）。

## 1. 新增/修改文件

| 文件 | 作用 |
|---|---|
| `server/business/collaboration.ts`（新） | 合同/校验、文件存储、状态机、聚合、`handleCollaborationRoute` |
| `server/business/routes.ts` | `BusinessRouteBackend.collaborationRoute?`；known 正则与 backend 分支加入 `collaboration`（保留 stage3） |
| `plugins/workbench-business/src/host.js` | import + 构造 `createCollaborationService({ rootDir })` + `collaborationRoute` 后端 + `services.collaborationService` + `ROUTE_REGISTRATIONS` 加入 `/local/v1/collaboration`（共 7 个前缀） |
| `plugins/workbench-business/scripts/build.mjs` | marker 加入 `createCollaborationService` / `handleCollaborationRoute`；路由数 7 |
| `plugins/workbench-business/index.js` | 用 `node_modules/node/bin/node.exe plugins/workbench-business/scripts/build.mjs` 重建，marker 检查通过 |
| `tests/local/workbench-stage3/collaboration.test.ts`（新） | 9 个测试：纯 service + `handleCollaborationRoute` + 真实 business 分发器 |
| `tests/local/workbench-business/business-host.test.mjs` | 路由数 6→7、允许前缀加入 `/local/v1/collaboration`；新增 owner 真实 HTTP 协作流/鉴权/持久化/空间隔离测试 |
| `docs/probes/collaboration-09.md` | 本报告 |

## 2. 存储文件与原子写/fail-closed

- 路径：`<rootDir>/stage3/collaboration.json`（目录 `<rootDir>/stage3`）。
- 旧文件/不存在：视为空状态 `{ version: 1, deliveries: [], reviews: [], events: [] }`；**只读 `GET state` 不创建文件/目录**。
- 磁盘文件只包含四个键：`version`、`deliveries`、`reviews`、`events`。`summary` 是读取时计算的聚合，不落盘；磁盘不保存 `status` / `published` / 交付正文 / 对话消息 / 官方任务副本。
- 结构：`zod` 严格 schema（未知字段拒绝）+ 语义不变量校验（ID 唯一、模板/岗位仍存在、交付与审核引用一致、同一任务轮次从 1 连续递增、返工引用指向上一轮、审核者不自审、无重复审核身份、退回后无后续 approved、事件引用存在等）。
- 损坏处理：JSON 解析失败、版本不是 `1`、非对象/数组、结构或语义不变量无效 → 抛 `CollaborationServiceError`，`code: 'STORAGE_UNAVAILABLE'`、HTTP `503`、`action: 'retry'`；**不覆盖原文件**（所有读写路径先读/校验成功后才可能写）。
- 原子写：写同目录临时文件 `.collaboration-<pid>-<uuid>.tmp` 后 `rename` 覆盖目标；失败清理临时文件并报 503。
- 串行化：同进程内按 `statePath` 维护 Promise 队列（模块级 Map），同一 service 或同根多个 service 实例的读改写不会交错；单空间单 Host 期望下满足并发写入。**不提供跨进程文件锁**（本仓库生产为每空间一个官方 Host；未验多进程同根并发）。
- 上限（`COLLABORATION_LIMITS`）：`identifier` 128、`templateOrRole` 80、`note` 2000、`evidenceRefs` 20 条×每条 300、`reasons` 20 条×每条 500、`deliveries` 2000、`reviews` 5000、`events` 20000；超出返回 `INPUT_TOO_LARGE` 413（轮次溢出 413）。

## 3. 数据契约（磁盘/响应记录）

### 3.1 `DeliveryLink`

| 字段 | 类型/约束 | 说明 |
|---|---|---|
| `id` | `cdl_<32hex>`（自动生成，唯一） | 交付引用 ID |
| `templateId` | 非空字符串，≤80，trim | 必须存在于 `getStage3Template` |
| `roleId` | 非空字符串，≤80，trim | 必须属于该模板岗位 |
| `memberId` | 非空字符串，≤128，trim | 作者成员引用（childSessionId/合成 id 字符串，不做在线目录校验） |
| `rootSessionId` | 非空字符串，≤128，trim | 官方主会话引用 |
| `taskId` | 非空字符串，≤128，trim | 官方任务 ID 引用 |
| `taskRevision` | 正整数（安全整数，≥1） | 官方任务 revision 引用，不写回 |
| `round` | 正整数，默认 1 | 交付/返工轮次；规则见 §4 |
| `deliverableId?` | 非空字符串，≤128 | 可选，仅引用既有 deliverables；不复制内容 |
| `deliverableVersion?` | 正整数 | 可选；提供时必须同时提供 `deliverableId` |
| `note` | 字符串，≤2000，trim，默认 `''` | 引用说明 |
| `evidenceRefs` | `string[]`，≤20 条，每条非空 trim ≤300，默认 `[]` | 真实回执/附件/对话 ID 引用字符串；不存内容、不做真实性联网校验 |
| `createdAt` | ISO datetime | 服务端时间（可注入 `now`） |
| `reworkOfDeliveryId?` | 交付 ID 字符串 | 仅 `round > 1` 存在，自动/显式指向上一轮被退回的交付 |

创建请求只允许上述字段（除 `id`/`createdAt` 自动生成）；未知字段、缺少必填、类型/长度/范围错误 → `400 INVALID_INPUT`。

### 3.2 `ReviewRecord`

| 字段 | 类型/约束 | 说明 |
|---|---|---|
| `id` | `crv_<32hex>`（自动生成） | 审核记录 ID |
| `deliveryId` | 交付引用 ID | 必须存在 |
| `templateId` | 来自被审交付 | 不信任请求自填（请求无此字段） |
| `reviewerRoleId` | 非空 ≤80，trim | 必须属于交付模板；不得等于作者 `roleId` |
| `reviewerMemberId` | 非空 ≤128，trim | 不得等于作者 `memberId` |
| `decision` | `'approved' \| 'returned'` | 仅业务审核决定 |
| `reasons` | `string[]`，≤20 条，每条 trim ≤500 | `returned` 至少一条非空（去空白后）；`approved` 可为空 |
| `createdAt` | ISO datetime | 服务端时间 |
| `round` | 正整数 | 被审交付的 `round` 快照 |

审核请求严格只允许 `deliveryId`、`reviewerRoleId`、`reviewerMemberId`、`decision`、`reasons?`；未知字段拒绝。

### 3.3 `CollaborationEvent`

只追加，不更新/删除：

| `type` | 触发 | 额外字段 |
|---|---|---|
| `delivery-created` | 每次创建交付引用（含返工轮） | 基础字段：`id`,`type`,`at`,`taskId`,`deliveryId`,`round` |
| `review-approved` | 审核 `approved` | 另含 `reviewId` |
| `review-returned` | 审核 `returned` | 另含 `reviewId` |
| `rework-opened` | 创建 `round > 1` 的返工交付引用时（紧随该次 `delivery-created`） | 另含 `reworkOfDeliveryId` |

事件 `id` 为 `cev_<32hex>`；落盘与状态响应均按追加顺序返回，测试断言旧事件 ID 前缀保持不变。

### 3.4 状态响应与聚合

`GET /local/v1/collaboration/state` 及 POST 成功的 `state` 返回：

```json
{
  "version": 1,
  "deliveries": [],
  "reviews": [],
  "events": [],
  "summary": {
    "deliveryCount": 0,
    "approvedCount": 0,
    "returnedCount": 0,
    "openReworkCount": 0
  }
}
```

`summary` 语义（按**交付引用**计数）：

- `deliveryCount`：`deliveries.length`。
- `returnedCount`：至少有一条 `returned` 审核记录的交付数（被退回即计入；之后创建返工新交付不会把旧交付从 `returnedCount` 移除）。
- `approvedCount`：没有任何 `returned` 审核记录且至少有一条 `approved` 审核记录的交付数；与 `returnedCount` 互斥。若某交付先被批准、后被另一位独立审核人退回，则只计入 `returnedCount`（`approvedCount` 不加）；这正是“批准只是业务记录、退回可推翻先前批准、永不发布”的诚实表达。
- `openReworkCount`：已被退回、但同一 `taskId` 尚无 `round + 1` 交付引用的交付数（等待返工提交的轮次数量）。创建下一轮后该轮不再计入；若新轮也被退回且尚未创建更新轮，则新轮计入一次。

## 4. 状态机与规则

### 4.1 交付/返工轮次

1. 首次为该 `taskId` 创建交付：`round` 省略或显式 `1`；显式 `0`/负数/小数/非数字或其他轮次值拒绝（`INVALID_INPUT` 或 `ROUND_SEQUENCE_INVALID` 400）。首次不能指定 `reworkOfDeliveryId`（`INVALID_INPUT`）。
2. 同一 `taskId` 的交付必须保持同一 `templateId` 与 `rootSessionId`，否则 `409 TASK_LINK_CONFLICT`。
3. 同一 `taskId` 下一轮只有在该任务当前最大轮次交付**已被退回**时才可创建；否则 `409 ROUND_NOT_OPEN`（不论是否显式提供轮次）。一轮同时最多一个交付引用。
4. 下一轮轮次固定为 `maxRound + 1`：省略 `round` 自动取该值；显式提供必须等于它，否则 `400 ROUND_SEQUENCE_INVALID`。
5. 返工来源：`reworkOfDeliveryId` 省略则自动记录上一轮（最近被退回的 `maxRound` 交付 ID）；显式提供必须等于该 ID，否则 `400 REWORK_REFERENCE_INVALID`。已存储的 `round > 1` 交付必带 `reworkOfDeliveryId`，`round = 1` 不带。
6. 返工交付可来自同一或不同岗位/成员（模型不强制返工作者必须等于原作者；`roleId` 仍需属于模板、`memberId` 非空）。`taskRevision` 不要求单调递增（由调用方按官方任务实际 revision 提供引用值）。
7. 每个新交付追加 `delivery-created`；返工轮再加一条 `rework-opened`。

### 4.2 独立审核

1. 校验 `deliveryId` 存在（`404 DELIVERY_NOT_FOUND`），`reviewerRoleId` 属于该交付模板（`404 ROLE_NOT_FOUND`）。
2. **自审禁止**：`reviewerRoleId === delivery.roleId` **或** `reviewerMemberId === delivery.memberId` → `409 SELF_REVIEW_FORBIDDEN`；必须同时满足独立角色与独立成员。
3. **重复审核禁止**：同一交付上，已存在相同 `reviewerRoleId` **或** 相同 `reviewerMemberId` 的审核记录 → `409 DUPLICATE_REVIEW`（即同一角色或同一成员对同一交付最多一次；重复检查优先于退回锁定检查）。
4. **退回原因必填**：`decision === 'returned'` 时 `reasons` 经 trim 过滤后必须至少一条非空，否则 `400 RETURN_REASONS_REQUIRED`（未提供、空数组、全空白均拒绝）。`approved` 可带原因，也可为 `[]`/省略。
5. **多位独立审核**：不同审核角色/成员可各自对同一交付审核一次；可多位批准（在无退回前）。同一审核人（同角色或同成员）不能重复提交，包括重复退回。
6. **退回锁定**：一旦该交付存在 `returned` 记录，任何新的审核决定（无论 `approved` 还是 `returned`）都返回 `409 DELIVERY_RETURNED`（重复同一审核者仍先返回 `DUPLICATE_REVIEW`）。旧轮交付永远不能被重新批准；返工必须创建下一轮新交付引用同一 `taskId`，再对新交付做全新独立审核。
7. **先批准后退回**：允许另一位独立审核人之后退回（该交付从此锁定并计入 `returnedCount`）；批准记录保留在 `reviews`/事件中作为历史，但 `summary` 不把已退回交付计入 `approvedCount`。**不会自动发布、不会改变官方任务状态、不会自动写 deliverables**。
8. 审核只追加一条 `review-approved` 或 `review-returned` 事件及对应审核记录；不改写既有记录。

## 5. HTTP 路由与错误契约

前缀：`/local/v1/collaboration`。全部由官方 business Host 路由 handler 以 `auth: 'required'` 注册；owner 鉴权、Origin/Host fence、无 query 规则（存在查询串 → `400 INVALID_INPUT`）与 64 KiB 请求体上限沿用现有 `createBusinessRouteHandler`/Host。POST body 必须 `application/json`。

| 方法 + 路径 | 成功状态 | 响应体 | 说明 |
|---|---|---|---|
| `GET /local/v1/collaboration/state` | `200` | `{version,deliveries,reviews,events,summary}` | 只读完整聚合；旧文件不存在返回空状态且不落盘 |
| `POST /local/v1/collaboration/deliveries` | `201` | `{delivery, state}` | 创建交付引用/返工轮；`state` 为更新后的完整聚合 |
| `POST /local/v1/collaboration/reviews` | `201` | `{review, delivery, state}` | 独立审核；不包含自动返工交付（`reworkDeliveryId` 字段未实现/省略，返工由下一次 POST deliveries 创建） |
| 其他已登记前缀路径 | `404` | `{error:{code:'NOT_FOUND',message,action:'none'}}` | `handleCollaborationRoute` 对未知路径返回 `null`，由分发器统一 404 |
| 非法方法（如 POST state、GET deliveries/reviews、DELETE state） | `405` | `{error:{code:'INVALID_INPUT',message:'不支持的请求方法',action:'none'}}` | 统一错误体 |

错误体与现有 routes 一致：`{ error: { code, message, action } }`。`routes.ts` 分发器的异常兜底为 `errorStatus` 默认 500，因此本域在 `handleCollaborationRoute` 内捕获 `CollaborationServiceError` 并直接返回自定义 `status`（未知异常映射 `500 INTERNAL_ERROR` / `action:'review'`）。

| 错误码 | HTTP | `action` | 触发场景 |
|---|---|---|---|
| `INVALID_INPUT` | 400 | `review`（方法错误 `none`） | 未知字段、缺少字段、类型/长度/范围错误、非法 JSON 内容、`deliverableVersion` 无 `deliverableId`、首次指定返工来源、非法方法 405 |
| `TEMPLATE_NOT_FOUND` | 404 | `review` | 创建交付引用时 `templateId` 不存在 |
| `ROLE_NOT_FOUND` | 404 | `review` | 作者或审核者 `roleId` 不属于该模板 |
| `TASK_LINK_CONFLICT` | 409 | `review` | 同一 `taskId` 混用其他 `templateId`/`rootSessionId` |
| `ROUND_SEQUENCE_INVALID` | 400 | `review` | 首次显式非 1 轮；返工显式轮次 ≠ 上一轮 + 1 |
| `REWORK_REFERENCE_INVALID` | 400 | `review` | 返工来源 `reworkOfDeliveryId` 不是最近被退回的上一轮交付 |
| `ROUND_NOT_OPEN` | 409 | `review` | 上一轮未被退回（或已批准）却尝试创建下一轮 |
| `SELF_REVIEW_FORBIDDEN` | 409 | `review` | 审核角色等于作者角色，或审核成员等于作者成员 |
| `RETURN_REASONS_REQUIRED` | 400 | `review` | `returned` 无任何非空原因 |
| `DUPLICATE_REVIEW` | 409 | `review` | 同一交付上同一审核角色或同一审核成员重复决策 |
| `DELIVERY_RETURNED` | 409 | `review` | 已退回交付上继续提交新的批准/退回决定 |
| `DELIVERY_NOT_FOUND` | 404 | `review` | 审核的 `deliveryId` 不存在 |
| `INPUT_TOO_LARGE` | 413 | `review` | 记录/轮次达到上限（以及既有分发器请求体 >64 KiB） |
| `STORAGE_UNAVAILABLE` | 503 | `retry` | 协作文件损坏/版本不支持/结构或语义无效/读取或写入失败；服务不覆盖原文件 |
| `INTERNAL_ERROR` | 500 | `review` | 未预期的协作服务异常 |

> 兼容性说明：新的业务错误码（如 `SELF_REVIEW_FORBIDDEN`、`RETURN_REASONS_REQUIRED`、`DUPLICATE_REVIEW` 等）与既有 `stage3` 的 `TEMPLATE_NOT_FOUND` 一样，保持 `{error:{code,message,action}}` 形状并由 handler 返回精确 HTTP 状态；本任务不允许改 `shared/**`，因此未把这些新码加入 `shared/workbench-contract.ts` 的 `ERROR_CODES`/`ErrorBodySchema` 枚举。鉴权/来源/方法/存储等传输与服务级错误继续使用共享枚举内代码。若后续要求所有业务错误都能通过 `ErrorBodySchema`，需由负责共享契约的工单统一扩展枚举。

## 6. 测试与证据

### 6.1 已运行命令

```sh
# 新协作合同测试：9/9 通过
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/collaboration.test.ts

# 业务 Host 测试（含重建 index.js 后真实 HTTP 协作流）：7/7 通过
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-business/business-host.test.mjs

# 服务端 TypeScript 类型检查：通过（无输出）
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false

# 重建业务插件并做 marker/路由数/导出检查：输出 "index.js ready"
node_modules/node/bin/node.exe plugins/workbench-business/scripts/build.mjs

# 全量本地测试（仓库自带 Node）
node_modules/node/bin/node.exe scripts/test-local.mjs
```

全量结果见 §6.4（首次运行有 1 个并发中的 `workbench-brand` slot 断言失败，随后单独复跑已通过；最终全量结果记录在 §6.4）。

### 6.2 `collaboration.test.ts` 覆盖点（9 测试）

1. 空状态、`GET state` 只读不建文件/目录、未知路径返回 `null`。
2. 合法交付引用：结果键 `{delivery,state}`、字段 trim、仅引用字段、无 `status/published/content` 等伪造字段、磁盘恰好四键且无 `summary`、可选字段默认值、事件 `delivery-created`。
3. 拒绝：未知模板/岗位、空/超长 ID、`taskRevision` 0/负数/小数/字符串/NaN、非法 `round`、首次指定返工来源、未知字段、超长 `note`、非法/超长/非数组/超量 `evidenceRefs`、`deliverableVersion` 与 `deliverableId` 组合错误、非对象 body；失败后状态仍空且未创建文件。
4. 审核校验：未知审核交付/岗位、自审（同角色不同成员、同成员不同角色）、退回空原因/全空白、重复审核（同角色不同成员、同成员不同角色、同对）、非法字段/原因；多位独立批准；后一位独立退回推翻先前批准并锁定旧交付，后续批准/退回均 `DELIVERY_RETURNED`；无 `published/accepted` 字段。
5. 返工轮次：退回后自动 `round:2` + 自动 `reworkOfDeliveryId` + `rework-opened` 事件；显式错误轮次/错误来源/跨模板/跨主会话拒绝；未退回归还不可建下一轮；旧轮不可再批；新轮独立批准后汇总正确；第二轮再次退回后可显式正确创建 `round:3` 并关联第二轮；事件只追加（旧 ID 前缀保持）。
6. 持久化重开读取、跨 `rootDir` 空间隔离、同根单/双 service 实例 `Promise.all` 20 笔并发写入全部保留且 ID/任务唯一。
7. 损坏/版本 2/结构错误/带 `summary` 字段/审核引用缺失交付/轮次断档 → `getState`、`createDelivery`、`createReview` 与路由 GET/POST 均 `503 STORAGE_UNAVAILABLE`，原文件字节不变，且无写入。
8. `handleCollaborationRoute` + 真实 `createBusinessRouteHandler` 分发器：方法 405、未知路径 404、状态 200、创建 201、非法 body 400、自审 409、退回空原因 400、未知交付 404、`SELF_REVIEW_FORBIDDEN`/`RETURN_REASONS_REQUIRED` 状态映射、POST JSON 请求体读取与返回形状；未知前缀 `handled:false`。
9. 五个 stage3 模板 id 均可被合法引用（模板绑定），不复制官方任务存储。

### 6.3 `business-host.test.mjs` 更新/新增

- 路由数 `6 → 7`，允许前缀清单加入 `/local/v1/collaboration`。
- 新增「owner real HTTP collaboration flow...」：经重建后的 `plugins/workbench-business/index.js` 启动真实 loopback HTTP harness（fake official connection，真实 `runtime.handler`）：
  - 匿名 `401 LOCAL_AUTH_REQUIRED`、guest `403 ORIGIN_DENIED`、带 query `400 INVALID_INPUT`、owner 空状态 200；
  - POST 创建交付 201、自审 409（同形状错误体）、退回 201、自动 round2 返工 201 关联原交付、独立批准 201；
  - 磁盘 `stage3/collaboration.json` 四键/无 `summary`/无 `status`/无 `published`；
  - 重启 harness 读回持久化状态；另一临时数据根空间为空。

注意：该测试是真实 HTTP server + 业务插件 handler 的 harness，使用 fake official connection（不启动官方 DSH Host）；协作功能的官方 Host 全链路 E2E 未单独执行（现有 `business-host` 测试及仓库既有真实 Host 测试整体通过，见 §6.4）。

### 6.4 全量测试结果

- 首次全量 `scripts/test-local.mjs`：`tests 299 / pass 298 / fail 1`；唯一失败为 `tests/local/workbench-brand/brand.test.mjs` 的并发期间 slot 数量断言（`16 !== 10`，非本任务改动文件，属于同时进行的品牌插件改动中测试尚未同步的瞬时状态）。
- 随后单独复跑 `brand.test.mjs`：4/4 通过；最终全量复跑结果见下（并发期间其他工单也有新增测试，故总数由 299 增至 305，全部通过）：

```text
（最终全量输出摘要）
ℹ tests 305
ℹ pass 305
ℹ fail 0
```

- 未运行：官方真实 Host 的协作路由 E2E、真实模型触发 `team_task_update`/审核/返工闭环、真实 `subagents/prompt` 回执、`e2e-spaces.mjs`（本次仅重建业务插件 `index.js`，未改其内容；`e2e-spaces.mjs` 未在本任务中执行）。
- 首次全量中的 `brand.test.mjs` 失败已由复跑确认与协作后端无关；若 Lead 集成时全量仍有品牌测试失败，请以其最新工作树为准。

## 7. 未做 / 未验 / 剩余风险

1. **未做三视图 UI 接线**：`Stage3Home`/工作群/详情仍只读官方 `agentTeam.tasks` + `subagentCatalog`，不调用协作路由，不显示业务审批/返工状态；Lead 后续接入时须继续遵守「未审核不显示审核通过」「批准非老板验收/非发布」。
2. **未验证真实模型审核/返工**：本任务无真实模型调用、无真实凭据；官方模型是否按指令调用 `team_task_update`、真实审核人/作者成员是否满足独立身份、返工消息是否被官方受理，均未验。业务记录只接收调用方声称的 `memberId/rootSessionId/taskRevision/evidenceRefs`，**不在服务内回读官方投影或校验附件回执真实存在**。
3. **成员与角色绑定**：未新增 `roleBindings`；`memberId` 可以是真实 `childSessionId` 或合成字符串，服务不查 `subagentCatalog`，成员离线/删除后旧记录仍保留（需 UI 读取时结合官方目录标注失效）。`reviewerRoleId`/`roleId` 只按静态模板岗位校验。
4. **交付物正文**：仍由既有 `server/deliverables` + `/local/v1/deliverables/*` 管理（内容、版本、修订、业务复核）；协作记录只存可选 `deliverableId`/`deliverableVersion` 引用。本任务未联动 deliverables 的 accept/request_revision，也不验证所引用 deliverable 存在（避免两个存储强耦合/事务问题；后续 UI/服务可读取校验）。
5. **不复制官方任务或消息**：未访问/写入官方任务存储、未新建聊天/消息队列/第二发送器；审核 `approved` 不改变官方任务 `status`，不自动发布，不代表老板验收成功；`returned` 不自动把官方任务改回 pending，也不自动唤醒成员。
6. **并发边界**：单进程同 `statePath` 串行 + 原子 rename；跨进程同时写同一空间根无文件锁（生产假定每个空间一个官方 Host）。Windows 上 rename 替换行为按现有 stage3 模式验证通过，但极端杀进程在写好临时文件后、rename 前可能遗留 `.tmp`（不影响已提交文件）。
7. **共享错误枚举**：新业务错误码未加入 `shared/workbench-contract.ts` 的 `ERROR_CODES`（禁改 shared）；`ErrorBodySchema` 不覆盖这些业务码。transport/鉴权/存储错误仍在枚举内。
8. **官方 Host 成本**：本次未启动官方 Host E2E；以业务插件重建（marker + 路由数 7）、`business-host.test.mjs` 真实 HTTP harness 和全量 `test-local` 作为证据。`e2e-spaces.mjs` 未执行，重建插件后如 Lead 需要请另行复跑官方 Host 探针/E2E。

## 8. 给三视图/后续接线的诚实展示建议

- 官方任务状态只显示官方投影的 `status/ownerName/revision`；业务交付/审核状态另列（例如“未登记交付引用”“待独立复核”“已退回，待返工”“本轮独立复核记录：approved（业务记录，非发布）”），不覆盖官方任务 `status`。
- 使用 GET state 的 `deliveries/reviews/events/summary` 说明来源与空间；写入前由 UI 明确提示这是**业务记录**，不写官方任务板、不发模型消息、不自动发布。
- 审核表单必须显式选择独立审核人与角色；作者角色或成员相同由后端 409 拒绝，UI 不应替用户猜测/自动伪造审核人。退回必须填写原因；返工提交由用户明确创建下一轮引用。
- 如果 UI 要展示真实图片/附件交付，应按 `deliverableId` 读取既有 deliverables 并核对真实工具回执/附件；无真实回执时不把 `evidenceRefs` 字符串或样例当已交付证据。

## 9. 复核命令速查

```sh
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/collaboration.test.ts
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-business/business-host.test.mjs
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false
node_modules/node/bin/node.exe plugins/workbench-business/scripts/build.mjs
node_modules/node/bin/node.exe scripts/test-local.mjs
```

- 相关上游依据：`docs/probes/providers-09.md` §4（缺口与最小自有服务建议）、`server/business/routes.ts`、`server/business/stage3.ts`、`shared/stage3-contract.ts`、`shared/deliverable-contract.ts`、`server/deliverables/**`、`plugins/workbench-business/src/host.js`、`plugins/workbench-business/scripts/build.mjs`。
