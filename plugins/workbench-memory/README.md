# no996-workbench-memory · 记忆（官方 DSH Web Host + Client 插件）

不加班 AI 工作台 V3.0 · 记忆插件（M1 管理 + M2 原生自动记忆界面）。把**现有** MyBrain（`server/brain`）唯一正式库与 **No996 Memory Engine**（`server/memory-engine`、`server/memory-engine/auto.ts`）真实接到当前空间的官方 DSH Web Host，并在官方 Client 侧栏、主面板、原生输入栏和会话右栏提供「记忆」入口、原生自动记忆开关与真实阶段证据。

- 包名：`no996-workbench-memory`（版本 `0.2.1`）
- 适配：`@deepseek-ai/dsh` `0.3.0-rc.4`（`engines.dsh: >=0.3.0-rc.4 <0.4.0-0`）
- Host 入口：`lib/host.js`（ESM，由 `src/host.js` 编译打包，含现有 `server/brain` 与 `server/memory-engine` 的编译产物，仅 `node:*` 内置模块外置）
- Client 入口：`lib/client.js`（`window.__ModuleLoader__.load({ id, factory })` 包装；`react` / `react/jsx-runtime` 外置走官方共享模块表）
- 不建第二个记忆库、不复制用户真实数据、不改现有 `server/**` / `shared/**` / 根 `package.json`。

## 真实复用（Host 只做薄传输适配）

`src/host.js` 直接 import 并复用现有源码，不重写存储、权限、合同或校验：

| 现有实现 | 插件中的用法 |
|---|---|
| `server/brain/service.ts` · `createBrainService({ rootDir, principalId: 'local-owner', searchIndexPath: '<root>/workbench/brain/search-index.sqlite' })` | 唯一正式写入/读取服务；沿用既有 MyBrain 正式库身份 `local-owner`，才能打开同一个既有 vault（`state.json.ownerPrincipalId` 校验） |
| `server/brain/routes.ts` · `handleBrainRoute` | 原样承接 `/brain/*`：状态、快照、保存（新建/编辑/CAS）、搜索、历史、归档/恢复/删除、提案创建与审核、上下文预览、设置等 |
| `server/memory-engine/index.ts` · `createMemoryEngine({ rootDir, brain })` | 原样承接 `/memory/*`：状态、概览、设置、会话绑定查询/保存、召回 traces、review |
| `server/memory-engine/index.ts` · `handleMemoryRoute` | 原样承接 `/engine/*` 映射的既有路由 |
| `shared/brain-contract.ts`、`shared/memory-engine-contract.ts` | 由现有服务在编译产物内使用；校验/错误码/乐观并发不变 |

`lib/host.js` 是在线构建产物：重新构建命令 `node scripts/build.mjs`（或 `node scripts/build.mjs --host-only`）。现有 `server/brain/**`、`server/memory-engine/**`、`shared/**` 更新后需要重新构建一次本包，确保 Host 使用最新业务实现。Client 单独重建：`node scripts/build.mjs --client-only`。

## 数据归属与数据根解析

正式数据仍只属于当前空间的数据根 `<dataRoot>`：

- `<dataRoot>/MyBrain/.brain/state.json`、`<dataRoot>/MyBrain/memory/*.md`、墓碑与历史 —— MyBrain 唯一正式库；搜索索引 `<dataRoot>/workbench/brain/search-index.sqlite` 是可重建缓存（沿用既有业务数据布局）。
- `<dataRoot>/workbench/memory-engine/state.json` —— 仅引擎设置/绑定/trace/候选，不含正式记忆正文库。
- `workbench/memory-engine/plugin-status.json` —— 旧 SDK 适配器心跳文件，已不作为官方原生链路是否在线的依据；M2 的原生自动记忆状态来自 Host 实际注册的原生每轮 hook 与引擎自动记忆状态（`/auto/overview`），不依赖该心跳。
- 知识库可用同级 `<dataRoot>/超级AI助理/`（由知识库插件独占）；它与 `MyBrain/` 并列放在同一个空间数据根下是被允许的默认布局。

**数据根优先级（高 → 低）：**

1. Host 配置行 `config.dataRoot`（绝对路径；由启动器生成 overlay 时注入）；
2. 环境变量 `WORKBENCH_MEMORY_DATA_ROOT`（首选，空间 Host 启动器为子进程注入）；
3. 环境变量 `WORKBENCH_DATA_ROOT`（兼容变量，仅在前两者缺省时使用）；
4. 持久化插件设置 `no996-workbench-memory.json` 中的 `dataRoot`（由 `POST /config` 写入；`rootSource: "settings"`）。
   - 设置目录：`NO996_MEMORY_SETTINGS_DIR`（显式设置时优先）或 `<DSH_HOME>/plugin-data`；
   - **只接受显式提供的 `DSH_HOME`**，不猜真实用户 HOME，也不在真实 HOME 下建库；两者都未提供时不读写任何设置文件。
5. 以上都没有 → **未连接**，不访问任何数据目录；面板显示 SetupView 或“记忆未连接”，数据路由返回 `503 DATA_ROOT_UNCONFIGURED`。

**校验（`validateDataRoot`，保存时返回 400；自动解析时写入 `rootError`）：**

- 拒绝相对路径（`DATA_ROOT_NOT_ABSOLUTE`）。
- 拒绝盘符/文件系统根、真实用户主目录本身、与 `DSH_HOME` 相同的路径（`DATA_ROOT_UNSAFE`）；拒绝含 NUL 的路径。
- 拒绝位于 MyBrain 投影目录内（路径段 `MyBrain`，`DATA_ROOT_INSIDE_MYBRAIN`）。
- 拒绝位于 `workbench/memory-engine` 内（`DATA_ROOT_INSIDE_ENGINE`）。
- 拒绝位于知识库根内：路径含 `超级AI助理` 段，或自身/任一祖先目录含 `.no996/knowledge-state.json`（`DATA_ROOT_INSIDE_KNOWLEDGE`）。
- 允许正常空间数据根**包含** `MyBrain/` 与同级 `超级AI助理/`（不因该默认布局拒绝）。
- 当前校验按规范化路径段与知识库状态标记判断，未做符号链接/junction 的真实路径解析；生产数据根仍应由启动器在受信目录中选择。
- `rootSource` 仍为 `config` / `env:WORKBENCH_MEMORY_DATA_ROOT` / `env:WORKBENCH_DATA_ROOT` / `settings`；`rootError` 为上述错误码、`SETTINGS_READ_FAILED`、`SETTINGS_INVALID` 或 `DATA_ROOT_UNCONFIGURED`。

**单写边界**：同一 `<dataRoot>` 同一时刻只应由一个会写记忆的 Host 进程使用（官方 Web Host 加载本插件）。不要同时运行旧的 `/local/v1` 本地服务或另一个 Host 去写同一根，否则两个进程各自的内存状态可能互相覆盖。插件不创建代理服务、不另起监听器；共用同一份 `MyBrain` 与引擎状态文件。

**跨 HOME**：私有/局部记录默认不跨 HOME；本插件只读取当前 Host 配置的数据根，全局共享的跨 HOME 显式授权复用**尚未启用**（`crossHomeSharing: false`）。

## Host HTTP 路由、动态配置与认证

命名空间：`/api/workbench-memory`（官方同源 `/api`；不与旧 `/local/v1` 冲突）。除 `traces` 只读查询外的非 GET 请求在 `config.allowWrites: false` 时返回 `403 READ_ONLY`（含 `POST /config`）。

| 方法与路径 | 说明 |
|---|---|
| `GET /api/workbench-memory/meta` | 插件版本、是否已连接、数据根路径与来源、`rootError`、`principalId`、`rootPinned`、`rootLocked`、`settingsEditable`、`settingsStoreAvailable`、`settingsStoreSource`、`settingsStoreError`、能力开关（`nativeTurnInjection` 反映当前 Host 是否挂载原生每轮 hook、`crossHomeSharing:false`） |
| `POST /api/workbench-memory/config` | 请求体 `{ "dataRoot": "<绝对路径>" }`（JSON，≤64 KiB）；仅 owner 可调用。校验通过后原子写入设置文件并 `rebind`：先等旧的在途数据请求排空，再关闭旧 engine（清理其定时器）、创建新的 `createBrainService` + `createMemoryEngine`；旧回包只会落在旧服务，不会写入新服务。成功 `200` 返回 `{ ok: true, ...meta }`；`400` 校验失败（返回对应错误码）；`403 ROOT_LOCKED` 当数据根由 `config.dataRoot` 或环境变量指定（外部锁定不可改）；`503 SETTINGS_STORE_UNAVAILABLE` / `SETTINGS_DIR_*` 无可用设置目录；`500 SETTINGS_WRITE_FAILED` / `REBIND_FAILED` 失败时回滚设置并保留旧连接。 |
| `/api/workbench-memory/brain/status`（GET） | 映射到现有 `/brain/status` |
| `POST /api/workbench-memory/brain/<action>` | 映射到现有 `/brain/<action>`：`snapshot`、`document/save`、`search`、`history`、`proposal/create`、`proposal/review`、`archive`、`restore`、`delete-preview`、`delete-confirm`、`entity`、`settings`、`context-preview`、`activity` 等 |
| `GET /api/workbench-memory/engine/status|overview|settings` | 映射到现有 `/memory/*` |
| `POST /api/workbench-memory/engine/<action>` | 映射到现有 `/memory/<action>`：`settings`、`binding/get`、`binding/set`、`traces`、`review` |
| `GET /api/workbench-memory/auto/overview?sessionId=<id>` | 本会话原生自动记忆视图：`configured`、`native`、`nativeTurnInjection`、`settings`、`paused`、`aggregateEnabled`、`knowledgeAvailable`、最近轮次 `turns`（items 阶段、引用、聚合状态）、`notes`、`receipts`、`sources`、`degraded`、`lastErrorCode`。**不带 `sessionId`** 时返回当前空间全局最近轮次/摘记/回执/来源，供主面板「本轮原生自动记忆」与设置卡使用。 |
| `POST /api/workbench-memory/auto/pause` | `{ sessionId, paused: boolean }` → `{ sessionId, paused }`。「本次不用」只暂停该会话本轮/下一轮（同时不召回、不记短摘记、不归集），不改长期设置、不删除历史；引擎在整轮结束/下一轮认领时自动恢复。 |
| `POST /api/workbench-memory/auto/aggregate` | `{ sessionId, enabled: boolean }` → `{ sessionId, enabled }`。按会话显式开启/关闭归集；默认关闭；仅在全局 `autoAggregate` 允许且知识库可用且本轮成功完成时尝试写入 03 收集箱待确认引用。 |
| `POST /api/workbench-memory/auto/settings` | 请求体为 `MemoryAutoSettingsSaveSchema`（`autoRecall`、`shortNotes`、`autoAggregate`、`retentionDays`、可选 `expectedRevision` 等）；返回 `{ settings }`。`autoAggregate` 默认 `false`，全局允许后仍仅对显式开启归集的会话生效。 |
| `POST /api/workbench-memory/auto/restore` | `{ ref }`（来源 `sourceKey` / `id` / `rel`）→ Host 重新核验知识库原件；成功 `200 { restored: true, ... }`，来源仍不可用或版本未确认返回 `409` 并继续保持暂停召回。只有用户显式“重新确认”才恢复该来源，不自动撤销失效标记。 |

认证与边界：

- 注册在官方 `ctx.webServer.register({ kind:'prefix', path:'/api/workbench-memory', auth:'required', handler })` 上；默认 `required` 由官方 `connection` 服务执行 Cookie/凭据验证与同源 Host/Origin 栅栏（`webserver/authorize`）。插件不自行解析 Cookie，也不设置 CORS。
- 当载体未传入已认证 Peer 时，插件回退调用 `ctx.connection.admit(request)` 并原样返回其 `rejection`。
- 无论哪种载体，处理器都再次校验 `peer.principal.kind === 'owner'` 且 `peer.signal` 未中止；匿名/无凭证 → `401`，非 owner / 跨源被官方栅栏拒绝 → `403`，换一个 Origin 携带有效 Cookie 仍为 `403`。`POST /config` 同样只允许 owner。
- 请求体仅接受 JSON，上限 64 KiB（超限 `413`）；响应统一 `application/json; charset=utf-8`、`cache-control: no-store`、`x-content-type-options: nosniff`；不向客户端回显请求体、凭据或堆栈。
- `config.allowWrites: false` 可把 Host 切成只读：除只读 traces 查询外的非 GET 请求返回 `403 READ_ONLY`，`meta.settingsEditable` 为 `false`。
- 卸载时释放路由、释放当前 engine 定时器并唤醒等待中的请求；已落盘数据不删除。

## Client 集成

`src/client/index.tsx` + `src/client/panel.css` 只注册增量席位，不替换官方任何区域、不自动 `selectPanel`：

- `sidebar.panellist`：`id: 'no996.workbench-memory'`，`label: '记忆'`，`order: 40`，图标为自有内联 SVG。
- `main`：`key: 'no996.workbench-memory'`（与侧栏入口同一个 key），挂载 `MemoryPanel`。
- `conversation.session.panel.section`：`id: 'no996.memory.summary'`，`order: 50`，`label: '记忆'`，挂载原生会话右栏摘要 `MemorySummary`。它直接接收宿主的 session 作用域 props：`sessionId`（标准会话 prop，由宿主注入）、`presentation`（`docked` / `overlay`）、`dismissOverlay`；不替换 `conversation.chat.aside`，不清空其他节。
- `conversation.input.right`：`id: 'no996.memory.toggle'`，`order: 80`，session 作用域小按钮「记忆：开启 / 已暂停」，点击暂停本次/下一轮（`POST /auto/pause`）；不替换输入框、不拦截原生发送、不加第二个发送器。
- 界面 v3（记忆与知识库共用 `shared/workbench-ui/client/`）：所有页面与加载/错误/未配置状态统一 `PageShell` + 64px `PageHeader`（标题 + 同排下划线页签「概览 / 条目 / 待确认 / 自动记忆 / 设置」+ 右侧操作；≤960px 自动折两行）+ `PageBody` 满版铺开，无居中窄框、无底部页脚/版本条。新建与编辑统一用右侧 `SideSheet` 抽屉；按钮、下拉、搜索、输入、多行输入、分段、菜单、弹窗、开关外壳均为共享自绘控件（`Select` 为 portal 自定义 listbox，支持键盘与外部点击，无原生 `<select>`；官方 `@deepseek-ai/dsh-client-ui-primitives` 仅用于图标、Tooltip、Checkbox、Switch）。视觉令牌全部来自 `--wb-*` / `--dsw-alias-*`（不写死颜色），列表/详情为细线扁平布局，选中项暖底 + 左强调条；概览为数字条 + 分类行；宽屏自动选中第一条、窄屏列表↔详情；请求与错误文案继续统一走共享 `createApiClient` / `describeWorkbenchError`。
- 样式在 `apply(ctx)` 中通过带 `data-plugin="no996-workbench-memory"` 的 `<style>` 注入，`ctx.effect` 释放时移除；四个槽注册同样经 `ctx.effect` + `ctx.slots.inject`，插件停用/卸载后入口、面板、摘要、输入区开关、定时器与监听与样式一并释放。
- 同一页面不加载 iframe、不依赖 Sweet/旧壳、不打包第二份 React。
- 全部用户可见名称统一为「记忆」。
- 保留原有搜索/筛选/新建/编辑/版本历史/提案审核/历史 traces 与只读绑定查询能力。

### 主面板 SetupView（数据根设置）

- 未配置且未被 Host 锁定时显示真实 `SetupView`：填写数据根绝对路径 → `POST /config` → 重新拉取 `/meta`、`/brain/status`、`/engine/overview`、`/brain/snapshot`；失败原因（错误码与中文说明）在表单下方可见；`SETTINGS_STORE_UNAVAILABLE` 等会明确说明需要显式 `DSH_HOME` 或 `NO996_MEMORY_SETTINGS_DIR`，提交按钮禁用，不伪造保存成功。
- 已由 `config.dataRoot` 或环境变量锁定时（`rootLocked: true`）只读展示来源与 `rootError`，不显示可提交表单；数据根卡片显示「只读 · Host 配置锁定」与来源说明。
- 由插件设置连接成功时，数据根卡片可展开「修改数据根…」的同一 `SetupView`（可取消），保存后同样 rebind 并重拉状态。
- 配置切换时主面板递增请求代次：旧配置在途的 `meta`/snapshot/搜索/traces 回包会被丢弃，不覆盖新连接的视图。

### 输入区「记忆」开关（`no996.memory.toggle`）

- 注册在官方 `conversation.input.right`（list，session 作用域），`id: 'no996.memory.toggle'`、`order: 80`；只追加一个紧凑按钮，不替换输入框、模型选择器或发送按钮，不拦截原生发送。
- 文案：`记忆：开启`；已暂停时 `记忆：已暂停`；长期设置 `autoRecall=false` 时 `记忆：已关闭`（禁用并说明去自动记忆设置开启）；未配置数据根时禁用 `记忆：未连接` 并带 `title` 原因。读取失败时禁用 `记忆：状态未知`，`title` 与 `aria-label` 带原因。
- 轮询 `GET /auto/overview?sessionId=<当前会话>` 与 `/meta`（可见 2s；页面隐藏每 5 个 tick 即 10s 一次）；`visibilitychange` 恢复可见时立即刷新；卸载/切会话清除 interval、监听器与模块级订阅，请求代次丢弃旧回包。按钮带 `aria-pressed`（仅当 Host `paused=true` 时为 true）、`aria-label`、`title`，是原生 `button`，Enter/Space 可操作。
- 点击调用 `POST /auto/pause { sessionId, paused: !当前 }`；成功后以返回的 `paused` 更新并重新读取 Host 真值；失败在按钮旁显示 `失败`（`role="alert"`，`title` 含原因）且不伪造已暂停。整轮结束/下一轮认领后由引擎自动恢复开启，输入区下一次轮询即回到「记忆：开启」；不删除历史、不改长期设置。
- 样式只作用于自有 `.nwm-input*` 类，使用语义 token，紧凑圆角与省略号；窄至 420px 以下进一步缩小并省略状态圆点，不撑破输入工具栏。

### 原生会话右栏摘要（`no996.memory.summary`）

按真实 `sessionId` 查询，不寻找“最近会话”。`/meta` 与 `/auto/overview?sessionId=<真实会话>` 同轮询：可见 2s、隐藏每 5 tick（10s）一次；恢复可见立即刷新；卸载/切会话清理所有 interval、`visibilitychange` 监听、模块级订阅并递增请求代次丢弃旧回包。待审提案数（`POST /brain/snapshot`）、只读绑定（`POST /engine/binding/get { conversationId }`）与旧 traces 每 15s（仅可见）刷新，不阻塞原生证据。可绑定会话 ID 与后端 `MEMORY_CONVERSATION_ID` 一致：以字母或数字开头，后续可含字母、数字、`.`、`_`、`:`、`-`，总长 1–128；官方 `session-*` ID 与 UUID 均可直接绑定。

- 数据根未配置 / 离线 / 读取失败：`/meta` 失败显示整块错误与重试；未配置显示未连接（`去设置数据根` 打开主面板 SetupView；被 Host 锁定时只显示锁定来源与原因），不显示伪造数据。`/auto/overview` 失败时显示可见错误 `[data-nwm-side-error="auto"]` 与重试并降级：保留上次成功数据时会明确标注，链路状态显示“状态未知/未生效”，不影响原生对话继续运行。
- 原生链路状态（`[data-nwm-side="native-chain"]`）：`overview.native===true && overview.nativeTurnInjection===true` 时显示「原生每轮注入 · 在线」，否则「未生效/状态未知」；并显示是否已暂停、`settings.autoRecall` 长期开关、`knowledgeAvailable`。长期关闭自动召回时给出可见提示与前往自动记忆设置的说明。
- 最新一轮真实阶段证据（`[data-nwm-side="auto-turn"]`，按 `claimedAt`/`createdAt` 取最新）：状态（已认领/已组装/已实际携带/已完成/已中止/失败/已跳过/降级）、`recallOutcome`（已组装/无命中/已关闭/已暂停/已跳过/降级）、时间、条目、结束原因与阶段链：
  - `检索命中 n → 已组装 n → 已实际携带 n → 回答引用 n` 独立计数；`data-nwm-stage` 与 `data-nwm-count` 分别取 `retrieved` / `assembled` / `carried` / `referenced`。
  - 计算口径：`retrieved` 为唯一检索候选数（`items` 中候选；若 overview 同时带 `retrieved` 原始候选则取并集，避免重复计数）；`assembled` 为 `items` 中 `stage` 为 `assembled` 或 `carried` 的条数（已携带必然先组装）；`carried` **只计 `stage === 'carried'`**；`referenced` 为 `turn.referenced` 条数与 `item.referenced===true` 标记数取大者。绝不把 `assembled` 标成 `carried`。
  - 每条目显示阶段 Badge（检索命中/已组装/已实际携带）、类型（记忆/知识库/短摘记）、标题、`chars` 字符数、`stale`（来源已失效）、`needsReview`（待复核）与 `item.referenced`（回答已引用）标记；没有条目时如实说明。
  - 跳过/暂停/关闭/无命中/降级原因单独显示（暂停：未召回、未记短摘记、未归集；跳过：未纳入子代理/回放/未认领等；降级：未阻断正常对话、本轮不携带）；`completedReason` 显示中文映射并保留原始 code；`aggregate.reason` 同样显示映射＋原始 code，未知码原样展示。
- 「暂停本次」按钮：overview 加载后启用（仅 busy/无会话时禁用），调用 `POST /auto/pause { sessionId, paused: !paused }`，以返回 `paused` 更新并重读 Host，同时通过模块级信号让输入区开关即时同步；已暂停时按钮变「恢复本轮记忆」、`aria-pressed=true`，显示「已暂停（本次不用）：本轮/下一轮不召回、不记短摘记、不归集；整轮结束后自动恢复开启，不删除历史。」操作失败在块内显示错误，不伪造状态。
- 规则短摘记（`[data-nwm-side="notes"]`）：显示最近最多 5 条（按 `createdAt` 降序，超出注明总数），每条含状态（生效中/来源失效/待复核/已过期）、生成时间、有效至时间、`goal`（目标）、`result`（结果）、`unfinished`（未完成列表或“无”）、`needsReview` 与来源摘要；空时说明仅成功完成的用户轮生成、私有短期不写正式库。
- 绘图工具回执（`[data-nwm-side="receipts"]`）：最近最多 5 条；有效状态仅当 `status === 'delivered'` **且** `attachments.length > 0` 才是 `delivered`，否则记为 `failed`（包括“delivered 但缺附件”显示「成功回执缺少真实附件引用，不算交付」）。显示工具名、`delivered/failed` 标签、真实附件数量与名称摘要或失败原因；`data-nwm-receipt-raw-status` 保留原始回执状态便于核对。
- 知识库归集（`[data-nwm-side="aggregate"]`）：显示本会话开关状态（`data-nwm-aggregate-enabled`，默认关闭）、最新一轮 `aggregate.state`（未请求/不可归集/已归集到收集箱/幂等去重/失败/跳过）、原因与 `rel`；提供 `role="switch"` 开关 `[data-nwm-side-control="aggregate"]`，变更时显式 `POST /auto/aggregate { sessionId, enabled }`，以返回 `enabled` 更新并重读 Host，同步输入区。错误可见。全局 `settings.autoAggregate===false` 时提示默认关闭且仍需在设置中允许；知识库不可用时提示不偷偷补传/不写正式资料。
- 知识源待复核（`[data-nwm-side="sources-review"]`）：合并 `overview.sources`（真实 Host 为来源记录对象 map，也兼容数组）中 `stale/missing/unavailable/needsReview` 等异常来源与 `turns[].items/retrieved` 中被标记 `stale`/`needsReview` 的知识条目，按 id/rel 去重；显示来源名称/相对路径、状态 Badge（来源缺失/不可用/已失效/待复核）及原因映射。每个来源行提供小按钮「重新确认」（`[data-nwm-action="restore-source"]`）：显式调用 `POST /auto/restore { ref }`（优先 `sourceKey`，否则 `id`/`rel`），请求期间按钮显示「重新确认中…」并禁用防重复提交，成功后重新读取 overview；409/失败在 `[data-nwm-side-error="restore"]` 显示原因且不伪造恢复。无异常来源时如实显示 0 条。
- 保留会话绑定只读展示（`POST /engine/binding/get`；官方 `session-*` 等合法会话 ID 直接查询，不合法格式才标不可绑定，不影响原生自动记忆证据读取）、待审提案数（`POST /brain/snapshot`）与快捷动作「查看依据」「待审」「刷新」。旧引擎 traces 折叠在 `details[data-nwm-side="legacy-trace"]` 中，仅作历史审计，不再冒充本轮证据。
- **module-level intent**：`{ kind: 'provenance', conversationId, traceId, turnKey }` → 切到 traces 页，重新加载并高亮/滚动到最新原生轮 `[data-auto-turn-key]`（无 turnKey 时仍可定位旧 `[data-trace-id]`）；`{ kind: 'pending' }` → 切到待确认提案；`{ kind: 'setup' }` → 打开数据根设置。动作顺序仍为发布 intent → `layout.selectPanel('no996.workbench-memory')` → `dismissOverlay()`；主面板已挂载即时消费，未挂载在挂载后消费。

### 主面板 traces 页 · 本轮原生自动记忆与设置

`traces` 页签顶部新增两块，既有记忆/提案/历史 traces/绑定查询交互保持不变：

- **「本轮原生自动记忆」**（`[data-workbench-memory-auto]`）：在 traces 页且已连接时轮询 `GET /auto/overview`（无 `sessionId`，Host 返回当前空间全局最近最多 10 轮/最近摘记与回执/来源；可见 2s、隐藏每 5 tick=10s，恢复可见立即刷新，离开页签/切数据根/卸载递增代次并清理 interval 与监听）。显示原生链路状态（每轮注入在线/未生效、当前暂停、自动召回/短摘记/全局允许归集设置、知识库可用性、设置 rev、错误码），逐轮展示状态、召回结果、阶段链（同右栏计数口径）、暂停/跳过/降级/无命中提示、结束原因、条目阶段/类型/标题/`chars`/`stale`/`needsReview`/引用、短摘记 id 与聚合状态（含原因与相对路径）。空列表、加载、读取失败与重试均可见；有旧数据时读取失败保留并标注。
- **「自动记忆设置」**（`[data-workbench-memory-auto-settings]`）：自动召回 `autoRecall`、短规则摘记 `shortNotes`、允许归集到知识库 `autoAggregate`、短摘记保留天数 `retentionDays`（1–365 整数）。表单保存前不被轮询覆盖；点击保存校验天数后调用 `POST /auto/settings`（携带 `expectedRevision`，若已知），成功后显示「自动记忆设置已保存。」、应用返回的 `settings` 并重新拉取 overview；失败显示错误且保留用户输入。**允许归集默认关闭且仍需会话右栏为本会话单独开启**；卡片与右侧标签均明确标注。设置变更只影响后续轮次，已发送请求不能追溯撤销。
- **「召回 traces · 只读审计」**保留为旧引擎历史审计只读列表；标题与数据结构不变，说明改为历史参考，不再声称官方 Host 未接入每轮注入；为空时指向顶部原生证据区。

### data-* 测试钩子

主面板：

- `[data-workbench-memory-panel]`（根，含 `data-nwm-root-source`、`data-nwm-root-locked`）
- SetupView：`[data-nwm-setup]`、`[data-nwm-field="data-root"]`、`[data-nwm-action="save-config"]`、`[data-nwm-config-error]`、`[data-nwm-root-error]`、`[data-nwm-store-unavailable]`、`[data-nwm-action="edit-config"]`、`[data-nwm-root-locked-note]`
- 既有：`[data-nwm-tab="memories|proposals|traces"]`、`[data-nwm-field="…"]`、`[data-doc-id]`、`[data-proposal-id]`、`[data-nwm-action="save-document|accept|reject|keep-both|overwrite|lookup-binding"]`
- 原生自动记忆区：`[data-workbench-memory-auto]`、`[data-nwm-auto-policy]`、`[data-nwm-native-status]`、`[data-nwm-paused-state]`、`[data-nwm-action="refresh-auto"]`、`[data-nwm-auto-loading]`、`[data-nwm-auto-error]`、`[data-nwm-auto-empty]`、`[data-nwm-auto-turns]`、`li[data-auto-turn-key]`（带 `data-nwm-auto-status`、`data-nwm-auto-outcome`、`data-intent-target`）、`[data-nwm-turn-status]`、`[data-nwm-turn-outcome]`、`[data-nwm-reason="completed"]`、`[data-nwm-turn-aggregate]`（内有 `[data-nwm-aggregate-state]`、`[data-nwm-aggregate-reason]`、`[data-nwm-aggregate-rel]`）
- 阶段链（右栏与主面板共用）：`[data-nwm-auto-chain]` 内 `[data-nwm-stage="retrieved|assembled|carried|referenced"]`，每项 `[data-nwm-count="retrieved|assembled|carried|referenced"]`；条目 `[data-nwm-auto-item="memory|knowledge|note"]`（带 `data-nwm-item-stage`、`data-nwm-item-id`）、`[data-nwm-item-stage-label]`、`[data-nwm-item-chars]`
- 设置卡：`[data-workbench-memory-auto-settings]`、`[data-nwm-auto-setting="autoRecall|shortNotes|autoAggregate|retentionDays"]`、`[data-nwm-action="save-auto-settings"]`、`[data-nwm-auto-settings-notice]`、`[data-nwm-auto-settings-error]`、`[data-nwm-auto-settings-unavailable]`
- 旧 traces 行：`[data-trace-id]`；由旧的 `traceId` intent 命中时带 `data-intent-target` 与 `.is-intent-target`（原生轮 `[data-auto-turn-key]` 同理）

输入区开关：

- `[data-workbench-memory-toggle]`、`[data-nwm-action="toggle-pause"]`、`data-nwm-auto-state="enabled|paused|disabled|unconfigured|error"`、`aria-pressed`、`aria-label`、`title`、可选 `data-nwm-toggle-error`

会话右栏摘要：

- `[data-workbench-memory-summary]`（根，带 `data-nwm-side="root"`、`data-nwm-side-state="loading|unconfigured|error|ready"`、`data-nwm-side-presentation="docked|overlay"`）
- 链路：`[data-nwm-side="native-chain"]`（`data-nwm-native="online|offline|unknown"`、`data-nwm-paused`）、`[data-nwm-native-status]`、`[data-nwm-paused-state]`、`[data-nwm-side="auto-disabled"]`、`[data-nwm-side="auto-error"]`、`[data-nwm-side-action="refresh-auto"]`
- 最新轮：`[data-nwm-side="auto-turn"]`（`data-nwm-turn-key`、`data-nwm-auto-status`、`data-nwm-auto-outcome`）、`[data-nwm-turn-status]`、`[data-nwm-turn-outcome]`、`[data-nwm-turn-time]`、`[data-nwm-reason="outcome"]`（`data-nwm-outcome-reason`）、`[data-nwm-reason="completed"]`、空状态 `[data-nwm-side="auto-turn-empty"]`
- 暂停：`[data-nwm-side="pause"]`、`[data-nwm-side-action="pause"]`（`aria-pressed`）、`[data-nwm-side="paused"]`、`[data-nwm-side-error="pause"]`
- 摘记：`[data-nwm-side="notes"]`、`li[data-nwm-note-id]`（`data-nwm-note-state`、`data-nwm-note-needs-review`）、`[data-nwm-note-goal]`、`[data-nwm-note-result]`、`[data-nwm-note-unfinished]`
- 回执：`[data-nwm-side="receipts"]`、`li[data-nwm-receipt-id]`（`data-nwm-receipt-status="delivered|failed"`、`data-nwm-receipt-raw-status`、`data-nwm-receipt-tool`、`data-nwm-receipt-attachments`）、`[data-nwm-receipt-label]`、`[data-nwm-receipt-failure]`
- 归集：`[data-nwm-side="aggregate"]`、`[data-nwm-aggregate-enabled="true|false"]`、`[data-nwm-aggregate-state]`、`[data-nwm-aggregate-reason]`、`[data-nwm-aggregate-rel]`、`[data-nwm-side-control="aggregate"]`、`[data-nwm-side-error="aggregate"]`
- 来源：`[data-nwm-side="sources-review"]`、`[data-nwm-review-source]`（`data-nwm-review-state`）、`[data-nwm-action="restore-source"]`（`data-nwm-restore-ref`、`data-nwm-restore-busy`）、`[data-nwm-restore-error]`
- 既有：`[data-nwm-side="scope"]`（`[data-nwm-binding-scope]`、`data-nwm-binding-rev`）、`[data-nwm-side="pending"]`（`[data-nwm-pending-count]`）、旧审计 `details[data-nwm-side="legacy-trace"]` 内 `[data-nwm-side="trace"]`（`[data-nwm-trace-id]`、`[data-nwm-provided-count]`、`[data-nwm-side="trace-empty"]`）
- 错误：`[data-nwm-side-error]`（meta 整块）及 `[data-nwm-side-error="auto|pause|aggregate|restore|binding|trace|pending"]`；`[data-nwm-side="unconfigured"]`、`[data-nwm-side="unbindable"]`
- 动作：`[data-nwm-side-action="provenance|pending|pause|refresh|refresh-auto|setup"]`

### 诚实边界与未验项

- **自动召回的真实性**：本轮是否真正携带以引擎阶段记录为准——`assembled` 只代表已进入组装块，只有 Host 在实际请求中观察到本轮标记才升为 `carried`；`referenced` 只计显式引用，模型是否“确实使用了记忆内容”不能由引用数推断。客户端不补写、不猜测阶段。
- **暂停语义**：只暂停该会话本轮/下一轮，不追溯撤销已发送请求；整轮结束由引擎自动恢复；不删除历史、不改长期设置。暂停后输入区/右栏显示以 Host `paused` 回包与后续轮询为准，二者通过模块级信号即时同步。
- **规则短摘记**：仅成功完成的用户轮异步生成，目标是私有短期、可过期，不进入 MyBrain 正式库；不作为正式事实注入，不替代正式记忆。右栏最多展示最近 5 条，完整状态以引擎状态文件为准。
- **绘图回执**：仅从工具回执读取 `codex_image_generate`，不额外读图或生图；`delivered` 必须有真实附件引用，缺附件按失败显示；失败原因为空时明确说明未提供。
- **知识源恢复**：撤权/失效后不会自动恢复；必须由用户在「知识源待复核」显式点击「重新确认」，由 Host 向知识库实时核验当前版本，仍不可用或版本未确认时返回 409 并保持暂停召回。
- **归集到知识库**：全局 `autoAggregate` 默认关闭，仍要在右栏为本会话显式开启；只在允许且知识库可用且本轮成功完成时由 Host 经授权桥写入 03 收集箱待确认引用，不写正式资料、不自动确认、不复制全聊、不偷偷补传；重复/失败/跳过/不可归集均可见。
- **会话绑定写入**：右栏仍只读查询；写入绑定仍走引擎既有 `/engine/binding/set`（未在面板暴露）。
- **归档/恢复/两步永久删除/实体与模板管理 UI**：仍仅通过 Host 既有路由可用；面板保留列表、历史与提案审核。
- **旧 traces**：仍来自旧引擎历史审计记录，只读保留，不作为当前原生轮次证据。
- **跨 HOME 显式共享**：未启用；私有默认不跨 HOME，本插件只读取当前 Host 配置的数据根。
- **路径校验真实符号链接/junction 解析**：未实现；只按规范化路径段与知识库状态标记校验。
- **未验项**：真实模型调用、真实额度和桌面壳/其他浏览器/移动端未验；M2 浏览器 E2E 由 QA 在临时 HOME + 官方 Host + 假模型上执行，证据以其报告为准。客户端静态/类型检查的结论不替代真实浏览器交互验收。
## 构建、安装与加载

```sh
# 1) 构建（使用仓库根 node_modules 的 esbuild 0.25.x；esbuild 只是插件 devDependency，不新增根依赖）
node plugins/workbench-memory/scripts/build.mjs
# 产物：plugins/workbench-memory/lib/host.js、lib/client.js

# 2) 安装到目标空间的官方 Web profile（只在目标 DSH_HOME 内操作；以下是临时 HOME 示例）
DSH_HOME=<temp-dsh-home> node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-memory

# 3) 启动官方 Host（临时根示例；显式 DSH_HOME 时设置文件位于 <DSH_HOME>/plugin-data/no996-workbench-memory.json，也可用 NO996_MEMORY_SETTINGS_DIR 指定）
DSH_HOME=<temp-dsh-home> WORKBENCH_MEMORY_DATA_ROOT=<space-data-root> \
  node node_modules/@deepseek-ai/dsh/lib/bin.js --patch <lead-ui-l0-overlay.yml> --profile web --no-open --host 127.0.0.1 --port 0
```

- 不注入数据根且设置文件不存在时：从界面 SetupView 填写绝对路径并 `POST /config`，Host 持久化到 `<DSH_HOME>/plugin-data/no996-workbench-memory.json` 后立即 rebind；重启后自动读取该设置。
- Host-only 试用：也可以 `--patch <repo>/plugins/workbench-memory/cordis.patch.yml`，此时只加载 Host 半（相对模块名 `./lib/host.js` 以 patch 文件为基准解析）；**Client 半需按上面方式把包装入 profile 的 bundles 才会被官方 Client 提供**。
- 启动器集成动作：在每个空间官方 Web Host 的 `env` 中注入 `WORKBENCH_MEMORY_DATA_ROOT=<space dataRoot>`（或 `WORKBENCH_DATA_ROOT`）；数据根为现有工作台数据根（含 `MyBrain/` 与 `workbench/` 的目录）。此时 `rootLocked: true`，界面只读展示来源。无需修改 DSH 本体或安装目录。

## 验证入口

- 快速单元/路由测试（构建产物 + 真实 `node:http`）：`node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/host-adapter.test.mjs`
- 官方 Host 集成测试（临时 `DSH_HOME`、port 0、真实 `dsh plugin add/remove`、重启持久化、卸载不删数据）：`node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/official-host.integration.mjs`
- 浏览器实机 E2E（Chrome headless + playwright-core；需本机 Chrome，路径可用 `CHROME_PATH` 覆盖）：`node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-memory-native/browser-e2e.mjs`
- 自动召回、暂停和撤权的隔离验收见 [M2 测试说明](../../tests/local/workbench-m2/README.md)。
