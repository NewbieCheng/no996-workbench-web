# no996-workbench-memory · 记忆（官方 DSH Web Host + Client 插件）

把现有 MyBrain（`server/brain`）唯一正式库与 No996 Memory Engine（`server/memory-engine`）接入当前空间的官方 DSH Web Host，并在官方侧栏、主面板、输入栏与会话右栏提供「记忆」入口、原生自动记忆开关与真实阶段证据。

- 包名 `no996-workbench-memory` `0.3.0`；适配 `@deepseek-ai/dsh` `0.3.0-rc.4`（`engines.dsh: >=0.3.0-rc.4 <0.4.0-0`）
- Host 入口 `lib/host.js`（由 `src/host.js` 打包，含 `server/brain`、`server/memory-engine` 产物，仅 Node 内置模块外置）；Client 入口 `lib/client.js`（`window.__ModuleLoader__.load`，React 走官方共享模块表）
- 不建第二个记忆库、不复制真实数据、不改 `shared/brain-contract.ts` 契约或根 `package.json`；`server/brain` 仅新增默认关闭的可选 `starterDocuments` 能力

## 复用现有实现

| 现有实现 | 用法 |
|---|---|
| `createBrainService({ rootDir, principalId: 'local-owner', searchIndexPath: '<root>/workbench/brain/search-index.sqlite' })` | 唯一正式写入/读取服务；沿用库身份 `local-owner`（校验 `state.json.ownerPrincipalId`） |
| `handleBrainRoute`（`server/brain/routes.ts`） | 原样承接 `/brain/*`：状态、快照、保存/编辑/CAS、搜索、历史、归档/恢复/删除、提案创建与审核、上下文预览、设置等 |
| `createMemoryEngine({ rootDir, brain })`、`handleMemoryRoute` | 原样承接 `/memory/*`：状态、概览、设置、会话绑定、traces、review，及 `/engine/*` 映射 |
| `shared/brain-contract.ts`、`shared/memory-engine-contract.ts` | 校验、错误码与乐观并发不变 |

`lib/host.js` 为构建产物：修改 `server/brain/**`、`server/memory-engine/**`、`shared/**` 后需重建本包（命令见文末）。

## 初始记忆（新库初始化）

- Host 仅在 `allowWrites !== false` 时向 `createBrainService` 传入 `starterDocuments: STARTER_MEMORIES`（`src/server/starter-memories.js`）；`allowWrites: false` 不传，只读模式不播种。`createBrainService` / `BrainLibrary` 的 `starterDocuments` 默认空列表，不传时新库仍为空。
- 仅在「空白初始库」播种：`documents`、`revisions`、`proposals`、`activities`、`tombstones`、`deleteTickets`、`consumedTickets` 全空。既覆盖全新 vault，也覆盖升级前已生成空 `state.json` 的库；已有任何记忆、提案、活动、墓碑或删除票据的库不会被写入或覆盖，因此用户的编辑、归档与永久删除在重新打开后保持有效，不会重复播种或复活。
- 默认 16 条通用、可编辑的正式 MyBrain 文档，覆盖概览四类：个人档案 3 条（`profile`）、个人偏好 7 条（`preference` / `writing_rule`）、业务知识 3 条（`product_fact` / `audience_insight` / `knowledge`）、能力经验 3 条（`experience` / `case`）。均为 `scope: personal`、`privacy: internal`、`authority: imported`、`attribution: other`、`confidence: medium`，标签「初始记忆 / 可编辑」，来源注明「不加班 AI 工作台 · 初始记忆，可直接修改或删除」；不含真实身份、联系方式、凭据或本机路径。
- 播种走与普通新建完全相同的 `freshDraft → applyEditablePatch → templateLookup → newDocumentFromDraft` 链路，写入 `documents` / `revisions`、推进 `snapshotRevision`、记录 `document.created` 活动，并经既有 `load` 持久化 `state.json` 与 `memory/*.md` 投影；之后可在记忆页面正常修改、归档/恢复与两步永久删除。

## 本轮更新：建议生成开关与用户版四页（2026-12-24）

- **三个开关分离**：自动设置新增 `autoPropose`，只控制自动生成待确认建议；`autoRecall` 只控制回答前查找已有记忆，`shortNotes` 只控制临时对话摘要。旧状态缺少 `autoPropose` 时按有效的 `shortNotes`（含旧 `autoCapture` 映射）继承，首次保存后固化；暂停、排除词、敏感拦截与子会话限制保持不变。
- **学习动态数据**：`GET /auto/overview` 新增同级 `candidates`（最近候选、倒序、按会话过滤），客户端优先用它映射待确认/已记住/未保存三态，缺失时回退到 MyBrain 提案，不把短期摘要冒充正式记忆。
- **演示提案**：仅当可写且环境变量 `NO996_WORKBENCH_DEMO_EXAMPLES=1` 时，首次访问前准备 2 条标注「演示示例」的 pending 建议；按标题与来源文本去重，处理后不复活。普通库不播种演示提案，仍只有 16 条正式初始记忆。
- **界面**：用户版普通首次进入默认落在自动记忆（开发者版默认概览，显式会话/trace 意图优先）；「新建记忆」只在概览页出现；确认页为简化建议卡；自动页主开关绑定 `autoPropose`；自动页高级设置与用户设置页共用同一表单和草稿。既有审核接口、冲突处理与 `data-nwm-*` 钩子保持。参见[工作台显示模式](../../docs/MEMORY-KNOWLEDGE-MODES.md)和[开发指南](../../docs/DEVELOPER-GUIDE.md)。

## 数据归属、根解析与校验

- `<dataRoot>/MyBrain/`（`.brain/state.json`、`memory/*.md`、墓碑与历史）为唯一正式库；`<dataRoot>/workbench/brain/search-index.sqlite` 是可重建搜索缓存。
- `<dataRoot>/workbench/memory-engine/state.json` 仅存引擎设置/绑定/trace/候选；同目录 `plugin-status.json` 为旧适配器心跳，已不作为原生在线依据（原生状态来自 Host 每轮 hook 与 `/auto/overview`）。
- 允许同一数据根下并存 `MyBrain/` 与知识库 `超级AI助理/`。

**根优先级（高 → 低）：**

1. Host `config.dataRoot`（绝对路径，启动器 overlay 注入）
2. `WORKBENCH_MEMORY_DATA_ROOT`
3. `WORKBENCH_DATA_ROOT`（兼容）
4. 设置文件 `no996-workbench-memory.json` 的 `dataRoot`（`POST /config` 写入；目录为 `NO996_MEMORY_SETTINGS_DIR` 或显式 `<DSH_HOME>/plugin-data`，不猜真实 HOME）
5. 均无 → 未连接：不访问数据目录，面板显示 SetupView 或未连接，数据路由 `503 DATA_ROOT_UNCONFIGURED`

**校验（`validateDataRoot`；保存 400，自动解析写入 `rootError`）：**

- 拒绝相对路径（`DATA_ROOT_NOT_ABSOLUTE`）、NUL、盘根/文件系统根、真实用户主目录本身、与 `DSH_HOME` 相同（`DATA_ROOT_UNSAFE`）。
- 拒绝路径段含 `MyBrain`（`DATA_ROOT_INSIDE_MYBRAIN`）、`workbench/memory-engine`（`DATA_ROOT_INSIDE_ENGINE`）、`超级AI助理` 或自身/祖先含 `.no996/knowledge-state.json`（`DATA_ROOT_INSIDE_KNOWLEDGE`）；允许数据根包含 `MyBrain/` 与同级 `超级AI助理/`。
- 仅按规范化路径段与知识库标记判断，不做真实路径的符号链接/junction 解析；生产数据根应由启动器在受信目录指定。
- `rootSource`：`config` / `env:WORKBENCH_MEMORY_DATA_ROOT` / `env:WORKBENCH_DATA_ROOT` / `settings`；`rootError` 另含 `SETTINGS_READ_FAILED`、`SETTINGS_INVALID`、`DATA_ROOT_UNCONFIGURED`。

**单写与跨 HOME**：同一 `<dataRoot>` 同一时刻只应由一个会写记忆的 Host 进程使用；不要并行运行旧 `/local/v1` 服务或另一 Host。插件不建代理服务或监听器，卸载不删已落盘数据。私有记录默认不跨 HOME，全局跨 HOME 显式授权未启用（`crossHomeSharing: false`）。

## HTTP 接口与认证

命名空间 `/api/workbench-memory`（官方同源 `/api`）。`config.allowWrites: false` 时除只读查询外的非 GET 请求返回 `403 READ_ONLY`（含 `POST /config`），`meta.settingsEditable: false`。

| 方法与路径 | 契约 |
|---|---|
| `GET /meta` | 版本、是否连接、数据根/来源、`rootError`、`principalId`、`rootPinned`/`rootLocked`、`settingsEditable`/`settingsStoreAvailable`/`settingsStoreSource`/`settingsStoreError`、`nativeTurnInjection`、`crossHomeSharing:false` |
| `POST /config` `{ dataRoot }` | 仅 owner、JSON ≤64 KiB；校验后原子写设置并 rebind（等旧数据请求排空、关旧 engine 定时器、重建 brain + engine）；成功 `200 {ok:true,...meta}`；`400` 校验失败；`403 ROOT_LOCKED`（由 `config.dataRoot` 或环境变量锁定）；`503 SETTINGS_STORE_UNAVAILABLE`/`SETTINGS_DIR_*`；`500 SETTINGS_WRITE_FAILED`/`REBIND_FAILED`（回滚设置、保留旧连接） |
| `GET /brain/status`、`POST /brain/<action>` | 映射 `/brain/*`：`snapshot`、`document/save`、`search`、`history`、`proposal/create`、`proposal/review`、`archive`、`restore`、`delete-preview`、`delete-confirm`、`entity`、`settings`、`context-preview`、`activity` 等 |
| `GET /engine/status\|overview\|settings`、`POST /engine/<action>` | 映射 `/memory/*`：`settings`、`binding/get`、`binding/set`、`traces`、`review` 等 |
| `GET /auto/overview?sessionId=<id>` | 本会话原生状态：`configured`、`native`、`nativeTurnInjection`、`settings`、`paused`、`aggregateEnabled`、`knowledgeAvailable`、`turns`（阶段、引用、聚合）、`notes`、`receipts`、`sources`、`degraded`、`lastErrorCode`；不传 `sessionId` 返回当前空间全局最近数据 |
| `POST /auto/pause` `{ sessionId, paused }` | 暂停该会话本轮/下一轮（不召回、不记短摘记、不归集），不改长期设置、不删历史；整轮结束/下一轮认领自动恢复 |
| `POST /auto/aggregate` `{ sessionId, enabled }` | 按会话显式开关归集，默认关闭；仅全局 `autoAggregate` 允许、知识库可用且本轮成功完成时写 03 收集箱待确认引用 |
| `POST /auto/settings` | 请求体 `MemoryAutoSettingsSaveSchema`（`autoRecall`、`shortNotes`、`autoAggregate`、`retentionDays`、可选 `expectedRevision` 等），返回 `{settings}` |
| `POST /auto/restore` `{ ref }` | `ref` 取 `sourceKey`/`id`/`rel`，由 Host 实时重核知识库原件；成功 `200 {restored:true,...}`；不可用或版本未确认返回 `409` 并保持暂停召回；仅用户显式恢复 |

- 路由以 `ctx.webServer.register({ kind:'prefix', path:'/api/workbench-memory', auth:'required' })` 注册，由官方 `connection` 做 Cookie/凭据与同源 Host/Origin 栅栏；插件不解析 Cookie、不设 CORS。缺已认证 Peer 时回退 `ctx.connection.admit(request)` 并原样返回 `rejection`。
- 处理器再校验 `peer.principal.kind === 'owner'` 且信号未中止：匿名/无凭证 `401`，非 owner/跨源 `403`（换 Origin 带有效 Cookie 仍 `403`），`POST /config` 仅 owner。
- 请求体仅 JSON、≤64 KiB（超限 `413`）；响应 `application/json; charset=utf-8`、`cache-control: no-store`、`x-content-type-options: nosniff`，不回显请求体、凭据或堆栈。卸载时释放路由、engine 定时器并唤醒等待请求。

## Client 集成

只注册增量席位，不替换官方区域、不自动 `selectPanel`；样式经 `ctx.effect` 注入 `<style data-plugin="no996-workbench-memory">`，卸载释放槽位、样式、定时器与监听；不加载 iframe、不打包第二份 React；可见名称统一为「记忆」。

| 槽位 | 注册 |
|---|---|
| `sidebar.panellist` | `id: no996.workbench-memory`，label「记忆」，`order: 40` |
| `main` | `key: no996.workbench-memory`，挂载 `MemoryPanel` |
| `conversation.session.panel.section` | `id: no996.memory.summary`，label「记忆」，`order: 50`，挂载 `MemorySummary`；接收宿主 `sessionId`、`presentation`、`dismissOverlay`，不替换 `conversation.chat.aside` |
| `conversation.input.right` | `id: no996.memory.toggle`，`order: 80`，会话作用域按钮；不替换输入框、不拦截发送、不新增发送器 |

界面与知识库共用 `shared/workbench-ui/client/`：`PageShell` + 64px `PageHeader`（标题 + 下划线页签「概览 / 条目 / 待确认 / 自动记忆 / 设置」+ 右侧操作，≤960px 折两行）+ 满版 `PageBody`；自绘 `Select`（portal listbox，无原生 `<select>`）与输入/弹窗/`SideSheet` 等，官方 primitives 仅用于图标、Tooltip、Checkbox、Switch；颜色只用 `--wb-*` / `--dsw-alias-*`；请求与错误统一走 `createApiClient` / `describeWorkbenchError`。保留搜索/筛选/新建/编辑/版本历史/提案审核/traces 与只读绑定查询。

- **全工作台统一显示模式（用户版 / 开发版）**：记忆面板改用 `shared/workbench-ui/client/ui-mode.tsx` 的 `useGlobalUiMode()`，与知识库及后续插件共用同一个浏览器本地显示偏好，不再读写自己独立的模式键。默认 `user`（用户版），设置页「使用模式」切换写回全局键 `no996.workbench.ui-mode.global.v1`，只影响本机界面显示，不参与鉴权，不修改/上传 MyBrain、引擎、知识库或任何业务数据。旧键 `no996.workbench.ui-mode.memory.v1` / `knowledge.v1` 仅在全局键**缺失**时作为只读迁移来源（冲突时 `developer` 优先）；全局键合法时旧键被忽略，全局键损坏回退 `user` 而不回退旧键。存储不可用/写入失败不抛错，当前页面会话保留刚选模式；刷新/跨标签页通过 `custom event` 与 `storage` 事件同步。代码与 API 规则见该共享文件头部注释。

- **数据根 SetupView**：未配置且未锁定时填写绝对路径 → `POST /config` → 重拉 `/meta`、`/brain/status`、`/engine/overview`、`/brain/snapshot`；失败显示错误码与说明，`SETTINGS_STORE_UNAVAILABLE` 提示需显式 `DSH_HOME` 或 `NO996_MEMORY_SETTINGS_DIR`，不伪造成功。`rootLocked: true` 时只读展示来源与 `rootError`，卡片标注「只读 · Host 配置锁定」；设置来源连接成功后可展开「修改数据根…」，保存后 rebind 并重拉。切换配置时递增请求代次，丢弃旧配置在途回包。
- **输入区开关**：轮询 `/auto/overview?sessionId=` 与 `/meta`（可见 2s，隐藏每 5 tick 即 10s，恢复可见立即刷新；卸载/切会话清理并丢弃旧回包）。文案 `记忆：开启`/`已暂停`/`已关闭`（`autoRecall=false`，禁用并提示去自动记忆设置开启）/`未连接`（禁用并带原因）/`状态未知`（禁用并带原因）；`aria-pressed` 仅在 Host `paused=true` 时为 true。点击调 `POST /auto/pause` 并以返回 `paused` 更新、重读 Host；失败显示 `失败`（`role="alert"`）且不伪造状态；整轮结束/下一轮认领后自动恢复。
- **会话右栏**：按真实 `sessionId` 查询（不找“最近会话”），`/meta` 与 `/auto/overview` 同频轮询；待审提案数（`/brain/snapshot`）、只读绑定（`/engine/binding/get {conversationId}`）与旧 traces 每 15s（仅可见）刷新。可绑定 ID 以字母/数字开头，后续可含字母、数字、`.`、`_`、`:`、`-`，长度 1–128（官方 `session-*` 与 UUID 可绑定）。`/meta` 失败显示整块错误与重试；未配置显示未连接（「去设置数据根」打开 SetupView，锁定则只读展示来源）；`overview` 失败显示 `[data-nwm-side-error="auto"]`、可重试并降级保留上次数据且标注“状态未知/未生效”。
- **原生链路与最新轮**：仅 `overview.native === true && overview.nativeTurnInjection === true` 显示「原生每轮注入 · 在线」，否则「未生效/状态未知」；展示暂停、`autoRecall`、`knowledgeAvailable` 与长期关闭提示。最新轮（按 `claimedAt`/`createdAt`）显示状态、`recallOutcome`、时间、条目、结束原因与阶段链：`retrieved` 为唯一检索候选数（`items` 候选与 `overview.retrieved` 若存在取并集去重）；`assembled` 为 `items` 中 `stage` 为 `assembled` 或 `carried` 的条数；`carried` 只计 `stage === 'carried'`；`referenced` 取 `turn.referenced` 条数与 `item.referenced === true` 标记数的较大者，绝不把 `assembled` 标成 `carried`。每条显示阶段 Badge、类型（记忆/知识库/短摘记）、标题、`chars`、`stale`、`needsReview`、引用标记；无条目如实说明。跳过/暂停/关闭/无命中/降级原因、`completedReason`、`aggregate.reason` 显示中文映射并保留原始 code（未知原样）。
- **暂停、摘记、回执、归集与来源**：右栏「暂停本次」在 overview 加载后启用（忙/无会话禁用），调用 `POST /auto/pause` 并以返回 `paused` 更新、重读 Host，经模块级信号同步输入区；暂停态按钮变「恢复本轮记忆」、`aria-pressed=true` 并说明本轮/下一轮不召回、不记短摘记、不归集、整轮结束自动恢复、不删历史；失败不伪造状态。短摘记最多 5 条（按 `createdAt` 降序，超出注总数），含状态（生效中/来源失效/待复核/已过期）、生成/有效时间、`goal`/`result`/`unfinished`/`needsReview` 与来源摘要；仅成功完成的用户轮异步生成，私有短期不写正式库。绘图回执最多 5 条：仅 `status==='delivered'` 且 `attachments.length>0` 为 `delivered`，否则 `failed`（缺附件提示「成功回执缺少真实附件引用，不算交付」），保留 `data-nwm-receipt-raw-status`；只读 `codex_image_generate` 回执，不额外读图/生图。归集开关（`data-nwm-aggregate-enabled`，默认关）调用 `POST /auto/aggregate` 并同步输入区，显示最新 `aggregate.state`/原因/`rel`；全局 `autoAggregate=false` 时提示需在设置允许，知识库不可用时提示不偷传、不写正式资料。知识源待复核合并 `overview.sources`（对象 map 或数组）与 `turns[].items/retrieved` 的 `stale`/`needsReview` 条目按 id/rel 去重，显示名称/路径、状态 Badge 与原因；「重新确认」调 `POST /auto/restore {ref}`，期间禁用防重复，失败/409 在 `[data-nwm-side-error="restore"]` 显示原因，不伪造恢复。
- **保留与 intent**：保留只读绑定展示、待审提案数与「查看依据」「待审」「刷新」；旧引擎 traces 折叠在 `details[data-nwm-side="legacy-trace"]`，只作历史审计，不作本轮证据。模块级 intent：`{kind:'provenance', conversationId, traceId, turnKey}` → traces 页并高亮/滚动最新 `[data-auto-turn-key]`（无 turnKey 兼容旧 `[data-trace-id]`）；`{kind:'pending'}` → 待确认提案；`{kind:'setup'}` → 数据根设置。顺序为发布 intent → `layout.selectPanel('no996.workbench-memory')` → `dismissOverlay()`，主面板未挂载则挂载后消费。
- **主面板 traces 页**：「本轮原生自动记忆」（`[data-workbench-memory-auto]`）仅在 traces 页且已连接时轮询 `GET /auto/overview`（无 `sessionId`，最多 10 轮及最近摘记/回执/来源；可见 2s、隐藏 10s，离页/切根/卸载清理并丢弃旧回包），显示链路状态、暂停、设置、知识库可用性、设置 rev、错误码及逐轮证据（口径同右栏）与空/加载/失败/重试，有旧数据失败时保留并标注。「自动记忆设置」（`[data-workbench-memory-auto-settings]`）含 `autoRecall`、`shortNotes`、`autoAggregate`、`retentionDays`（1–365 整数）；保存前不被轮询覆盖，校验后带 `expectedRevision` 调用 `POST /auto/settings`，成功提示「自动记忆设置已保存。」并应用返回 `settings`、重拉 overview，失败保留输入；**允许归集默认关闭且仍需在右栏为本会话单独开启**，设置仅影响后续轮次。「召回 traces · 只读审计」保留旧引擎历史审计只读列表，为空时指向顶部原生证据区。

### data-* 测试钩子

- 主面板：`[data-workbench-memory-panel]`（`data-nwm-root-source`、`data-nwm-root-locked`）、`[data-nwm-tab="memories|proposals|traces"]`、`[data-nwm-field]`、`[data-doc-id]`、`[data-proposal-id]`、`[data-nwm-action]` 取 `save-document|accept|reject|keep-both|overwrite|lookup-binding`；SetupView：`[data-nwm-setup]`、`[data-nwm-field="data-root"]`、`[data-nwm-action="save-config|edit-config"]`、`[data-nwm-config-error]`、`[data-nwm-root-error]`、`[data-nwm-store-unavailable]`、`[data-nwm-root-locked-note]`。
- 自动记忆：`[data-workbench-memory-auto]`、`[data-nwm-auto-policy]`、`[data-nwm-native-status]`、`[data-nwm-paused-state]`、`[data-nwm-action="refresh-auto"]`、`[data-nwm-auto-loading]`、`[data-nwm-auto-error]`、`[data-nwm-auto-empty]`、`[data-nwm-auto-turns]`、`li[data-auto-turn-key]`（`data-nwm-auto-status`、`data-nwm-auto-outcome`、`data-intent-target`）、`[data-nwm-turn-status]`、`[data-nwm-turn-outcome]`、`[data-nwm-reason="completed"]`、`[data-nwm-turn-aggregate]`（含 `[data-nwm-aggregate-state]`、`[data-nwm-aggregate-reason]`、`[data-nwm-aggregate-rel]`）；阶段链 `[data-nwm-auto-chain]` 内 `[data-nwm-stage="retrieved|assembled|carried|referenced"]`、`[data-nwm-count]`，条目 `[data-nwm-auto-item="memory|knowledge|note"]`（`data-nwm-item-stage`、`data-nwm-item-id`）、`[data-nwm-item-stage-label]`、`[data-nwm-item-chars]`；设置卡 `[data-workbench-memory-auto-settings]`、`[data-nwm-auto-setting="autoRecall|shortNotes|autoAggregate|retentionDays"]`、`[data-nwm-action="save-auto-settings"]`、`[data-nwm-auto-settings-notice]`、`[data-nwm-auto-settings-error]`、`[data-nwm-auto-settings-unavailable]`；旧 traces `[data-trace-id]`（intent 命中加 `data-intent-target` 与 `.is-intent-target`）。
- 输入区：`[data-workbench-memory-toggle]`、`[data-nwm-action="toggle-pause"]`、`data-nwm-auto-state="enabled|paused|disabled|unconfigured|error"`、`aria-pressed`、`aria-label`、`title`、可选 `data-nwm-toggle-error`。
- 右栏：根 `[data-workbench-memory-summary]`（`data-nwm-side="root"`、`data-nwm-side-state="loading|unconfigured|error|ready"`、`data-nwm-side-presentation="docked|overlay"`）；`[data-nwm-side]` 取 `native-chain|auto-disabled|auto-error|auto-turn|auto-turn-empty|pause|paused|notes|receipts|aggregate|sources-review|scope|pending|legacy-trace|trace|trace-empty|unconfigured|unbindable`；`[data-nwm-native="online|offline|unknown"]`、`[data-nwm-paused]`、`[data-nwm-side-action]` 取 `provenance|pending|pause|refresh|refresh-auto|setup`、`[data-nwm-side-control="aggregate"]`、`[data-nwm-side-error]`（meta 整块）及 `[data-nwm-side-error="auto|pause|aggregate|restore|binding|trace|pending"]`、`[data-nwm-aggregate-enabled="true|false"]`、`[data-nwm-review-source]`（`data-nwm-review-state`）、`[data-nwm-action="restore-source"]`（`data-nwm-restore-ref`、`data-nwm-restore-busy`、`data-nwm-restore-error`）、`li[data-nwm-note-id]`（`data-nwm-note-state`、`data-nwm-note-needs-review`）、`[data-nwm-note-goal]`、`[data-nwm-note-result]`、`[data-nwm-note-unfinished]`、`li[data-nwm-receipt-id]`（`data-nwm-receipt-status="delivered|failed"`、`data-nwm-receipt-raw-status`、`data-nwm-receipt-tool`、`data-nwm-receipt-attachments`）、`[data-nwm-receipt-label]`、`[data-nwm-receipt-failure]`、`[data-nwm-binding-scope]`、`data-nwm-binding-rev`、`[data-nwm-pending-count]`、`[data-nwm-provided-count]`、`[data-nwm-trace-id]`。

## 边界与未验项

- **真实阶段**：`assembled` 只表示进入组装块，只有 Host 在实际请求中观察到本轮标记才升为 `carried`；`referenced` 只计显式引用，不能推断模型实际使用记忆内容；客户端不补写、不猜阶段。
- **暂停/恢复**：仅影响该会话本轮/下一轮，不追溯撤销已发送请求，不删历史、不改长期设置；以 Host 回包与后续轮询为准，输入区与右栏即时同步。
- **规则短摘记**：仅成功完成的用户轮异步生成，私有短期、可过期，不进 MyBrain 正式库或作为正式事实注入；完整状态以引擎状态文件为准。
- **绘图回执**：`delivered` 必须有真实附件引用，缺附件按失败显示，失败原因为空时说明未提供。
- **知识源恢复**：撤权/失效不会自动恢复，必须由用户显式「重新确认」并实时核验版本，仍不可用/版本未确认返回 409 并保持暂停召回。
- **归集到知识库**：全局默认关闭且仍需会话显式开启；仅本轮成功完成且知识库可用时经授权桥写入 03 收集箱待确认引用，不写正式资料、不自动确认、不复制全聊、不偷传、不偷偷补传；重复/失败/跳过/不可归集均可见。
- **面板范围**：绑定写入仍走 `/engine/binding/set`（面板未暴露）；归档/恢复/两步永久删除/实体与模板管理仅通过既有路由；旧 traces 只读作历史审计；跨 HOME 未启用；路径校验未实现真实符号链接/junction 解析。
- **未验项**：真实模型调用、真实额度、桌面壳/其他浏览器未验；**手机端明确不做适配（待定）**。浏览器 E2E 使用隔离临时 HOME + 官方 Host + 离线探针，客户端静态/类型检查不替代真实浏览器交互验收。

## 构建、安装与验证

```sh
# 构建（仓库根；产物 lib/host.js、lib/client.js；可加 --host-only / --client-only）
node plugins/workbench-memory/scripts/build.mjs

# 安装到目标空间官方 Web profile（临时 DSH_HOME 示例）
DSH_HOME=<temp-dsh-home> node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-memory

# 启动官方 Host（设置文件为 <DSH_HOME>/plugin-data/no996-workbench-memory.json）
DSH_HOME=<temp-dsh-home> WORKBENCH_MEMORY_DATA_ROOT=<space-data-root> \
  node node_modules/@deepseek-ai/dsh/lib/bin.js --patch <lead-ui-l0-overlay.yml> --profile web --no-open --host 127.0.0.1 --port 0
```

- 未注入数据根且无设置文件时，首次由界面 SetupView 填绝对路径并 `POST /config`，Host 持久化后立即 rebind，重启自动读取。
- Host-only 试用可用 `--patch <repo>/plugins/workbench-memory/cordis.patch.yml`；Client 半仍需经官方 bundle 装入 profile。
- 启动器集成：为每个空间官方 Host 的 `env` 注入 `WORKBENCH_MEMORY_DATA_ROOT=<space dataRoot>`（或 `WORKBENCH_DATA_ROOT`），此时 `rootLocked: true`，界面只读展示来源。

```sh
# 单元/路由测试（构建产物 + 真实 node:http）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/*.test.mjs
# 官方 Host 集成（临时 DSH_HOME、port 0、真实 dsh plugin add/remove、重启持久化、卸载不删数据）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/official-host.integration.mjs
# 浏览器 E2E（Chrome headless + playwright-core，可用 CHROME_PATH 覆盖 Chrome 路径）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-memory-native/browser-e2e.mjs
```

自动召回、暂停与撤权的隔离验收入口见 [隔离验收测试说明](../../tests/local/workbench-m2/README.md)。
