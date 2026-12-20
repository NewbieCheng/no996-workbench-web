# 第 07 步调研｜空间切换、按空间插件装配与授权隔离

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮只做静态核对、隔离探针与可执行方案：**未改生产代码、`package.json`、`node_modules`、adapter/server/brand 或现有测试，未 commit/push**。新增仅：

- `docs/probes/space-switch-07.md`（本报告）
- `tests/local/workbench-spaces07/spike-space-switch.mjs`（隔离探针）
- `.verify/phase3/spaces07/{summary.json,run.log,data,env-probe}`（未跟踪证据，不提交）

## 0. 结论摘要

1. 控制面已经具备“受控整页跳转”的完整闭环：`POST /local/v1/spaces/:id/activate` 只在本次响应返回目标空间官方 Host 入口 URL，URL 必须落在目标 `endpoint.origin`。但**空间内官方 Host 页面目前拿不到控制面 origin**：adapter 只向 Host 注入 `NO996_SPACE_ID` 与数据根变量，不传控制面 URL；Host 上也不存在可读取它的同源路由。
2. 控制面**不能**被空间页面跨源 fetch：控制面无任何 CORS 头、非安全方法要求精确同源 `Origin`、`Sec-Fetch-Site` 只接受 `same-origin`。探测实测从 Host 页面 fetch 控制 API 被浏览器拦截；伪造跨源请求被 `403 CONTROL_ORIGIN_DENIED`，`/local/v1/control/reenter` 同样拒绝跨源/跨站请求。**推荐只让 Host 页面拿到“控制面 origin + 当前空间摘要”，然后整页导航到控制面；控制面会话仍由控制页自己的回环 `reenter` 取得，不共享任何控制面 Bearer，也不放宽 CORS。**
3. 侧栏公开 slot 里**没有**“工作区标题旁”的可加槽位：`sidebar.workspaces` 是 `single`，整体被 `ui-workspace` 的 WorkspaceBrowser 占用（标题、搜索、视图菜单、列表、对话框全在里面）；`sidebar.settings` 同样被 `ui-settings-general` 整体占用。可加且同时支持宽栏/收起轨道的公开 slot 是 **`sidebar.footer.action` list**（侧栏底部 Settings 上方），官方 `ui-cordis` 的 CordisPanel 就是现成先例。建议首批把“当前空间”触发器放在这里；若验收硬性要求“工作区旁”，需按 `docs/08-reuse-patches.md` 走窄 Fork/遮蔽整个 WorkspaceBrowser，成本与回归面明显更大。
4. **按空间启用插件只部分成立**：`discoverPluginRows` 与 `pluginSpecs/disabledPlugins` 是进程级、与空间无关，构造 factory 时只算一次；3 个受管 bundle（memory/knowledge/team-presets）确实写入各自 `<空间 DSH_HOME>/profiles/web/package.json`，用户在官方插件管理里按空间启停可持久，但全局 `disabledPlugins` 会每次把所有空间的受管 bundle 强制移出启用列表；brand/business 是基于 runtime overlay 注入的，无按空间开关，也没有持久化字段。
5. **隔离真实探针 27 项断言全过**：真实服务 + 真实官方 Host + headless Chrome，临时数据根。验证了 adapter 实际注入的 env 键无控制面 URL；Host→控制面整页导航可用；控制面跨源拒绝；现有控制页忽略 `#space=<B>` 目标（同标签页停在选择页；新标签页回退自动进 `space-main`）；经由控制页 A→B→A 回到原 A origin、B 看不到 A 的按空间业务状态（stage3 adopted=brand-delivery vs null）、两枚 `dsh-auth-*` Cookie 按 authority 共存、关闭后 A/B Host 均停止。

## 1. 控制面真实 HTTP 形状

来源：`server/control/server.ts`、`auth.ts`、`entry.ts`、`plane.ts`、`page.ts`，`shared/space-contract.ts`。仅监听 `127.0.0.1`，动态或指定端口；精确 Host 校验；无 CORS；只响应：

### 1.1 静态页面（GET/HEAD，精确 Host；带 Origin 时必须同源）

| 路径 | 内容 |
|---|---|
| `/`、`/index.html` | `CONTROL_PAGE_HTML`，CSP `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; …; frame-ancestors 'none'` |
| `/control/app.js` | `CONTROL_PAGE_JS`（无构建步骤，字符串写在 `page.ts`） |
| `/control/app.css` | `CONTROL_PAGE_CSS` |

其他路径一律 404；HTTP Upgrade 返回 426，**不代理** `/api`、WebSocket、模型、聊天、文件。响应统一 `Cache-Control: no-store`、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`、`X-Content-Type-Options: nosniff`。

### 1.2 控制面 API（`/local/v1/**`，除两个入口外均需 `Authorization: Bearer <accessToken>`）

共同校验：`Origin` 出现时必须精确等于控制面 origin；非 GET/HEAD 必须带同源 `Origin`；`Sec-Fetch-Site` 出现时只接受 `same-origin`（缺失时 `curl`/Node 非浏览器可用，但浏览器跨站会被拒）；请求体 ≤16KiB JSON；`upgrade` 拒绝。

| 方法与路径 | 请求体 | 说明 |
|---|---|---|
| `POST /local/v1/control/session` | `{code}` | 唯一用 bootstrap code 换 accessToken 的入口；code 一次性（先删再判过期），TTL 默认 120s；需同源 `Origin`；返回 `{accessToken,expiresAt}` |
| `POST /local/v1/control/reenter` | 可空 JSON | 本机回环便捷重入：服务端现场 `issueBootstrapCode` 后立刻换取，返回自己的 accessToken；同样受精确 Origin/同源 `Sec-Fetch-Site` 校验；**不返回 Cookie**；用于直接打开控制页或在控制页刷新后重建会话 |
| `GET/HEAD /local/v1/health` | — | `{service:'no996-space-control',version:1,time}` |
| `GET/HEAD /local/v1/spaces` | — | 调用 `plane.listSpaces()`：`refresh` 后 `manager.list()`，每个空间返回 `SpaceView { summary, instance, windows }`；不含路径、token、入口 URL |
| `POST /local/v1/spaces` | `{label,id?}` | 新建空空间 |
| `POST /local/v1/spaces/:id/activate` | `{windowId,expectedEpoch,workspaceRef?,sessionId?}` | 绑定窗口并**唯一**返回 `entry: {url,expiresAt}`；校验窗口、epoch、mounted、目标 endpoint；`issueGrant` 调用注入 launcher 或 `manager.issueEntry`；`validateEntryGrant` 强制 `http:`、无 userinfo、host/port/origin 完全匹配目标实例；失败将窗口置 `safe-selection` 并保留/释放相应租约；同空间重复 activate 幂等重签、不递增 epoch；retained 回切复用实例/租约、新 epoch |
| `POST /local/v1/spaces/:id/start` | 可空 | control plane 持有 pin 租约显式启动，不自动回收（直到 stop） |
| `POST /local/v1/spaces/:id/stop` | 可空 | `manager.stop`；有活跃任务/审批会 `SPACE_BUSY`；成功后解绑该空间窗口、置 `safe-selection`、释放 pin |
| `POST /local/v1/spaces/:id/unmount` | 可空 | 解除挂载，数据保留；最后挂载/运行/租约/活跃任务拒绝 |
| `POST /local/v1/spaces/:id/remount` 或 `/mount` | 可空 | 重新挂载，核验目录归属；不自动启动 |
| `POST /local/v1/windows` | `{windowId?}` | 注册窗口；无 windowId 时生成；不存在的窗口用 3–80 位 `[A-Za-z0-9._-]` |
| `GET /local/v1/windows/:id` | — | 窗口绑定视图 `SpaceWindowView {windowId,epoch,status,active,retained,lastError,updatedAt}`；无 token/URL/路径 |
| `POST /local/v1/windows/:id/binding` | `{epoch,workspaceRef?,sessionId?}` | 更新当前窗口绑定的 workspace/session 引用；校验 epoch/active |

认证细节（`auth.ts`）：bootstrap code / accessToken 都是 32 字节随机 secret；内存只存 SHA-256（base64url）；accessToken TTL 默认 8h；`close()` 清空全部。bootstrap code 只在 launcher 的入口 URL fragment（`/#bootstrap=<code>&auto=1`）出现，控制页读取后立刻 `history.replaceState` 清除；页面不会把 code 写进 HTML/JS/请求路径。

### 1.3 `issueEntry` / grant 实际语义（重要修正）

- 契约 `SpaceInstance.issueEntry` 注释写“一次性/短时”，控制面 `validateEntryGrant` 也按 `{url, expiresAt}` 校验；但真实实现 `adapter.ts` 返回 `{ url: host.loginUrl, expiresAt: null }`，`host.loginUrl` 是官方 Host 启动时 stdout 公告的 `http://127.0.0.1:<port>/?token=<processLaunchToken>`（`server/native/official-host.ts`）。
- 官方 `node_modules/@deepseek-ai/dsh-host-authentication-token/src/browser-auth.ts`：`launchToken` 是**进程级常驻**随机 secret，不是一次性；任意次数 `GET /?token=<launchToken>` 在进程存活期间都会换取/刷新该 authority 的 `dsh-auth-<base64url(sha256(authority))>` Cookie（默认 maxAgeDays），303 到 `./` 清理 query。已有合法 Cookie 时带 token 也 303 到 `./`。
- 因此：**每次 activate 重签得到的其实是同一个可复用启动令牌 URL**。它仍必须视作凭据：只在 activate 响应出现，不能写日志/落盘/进列表；`server/native/official-host.ts` 已对 token 做 redactor，`entry.ts` 只允许目标 loopback origin。建议文档/契约把“一次性”表述改为“进程生命周期内的启动凭据，仅在激活响应中签发”，不必改行为。
- 授权边界结论：控制面 Bearer 只保护空间管理，不等同官方 Host 授权；官方 Host 仍靠自己的 `token`→`dsh-auth-*` Cookie 与 Origin/token 校验。**不要让 Host 拿到/转发控制面 Bearer 或 bootstrap code。**

### 1.4 控制页现有流程（`server/control/page.ts`）

- 启动：解析 hash `bootstrap`/`auto` 后清 hash；`sessionStorage['no996.control.session.v1']` 存 `{token,expiresAt,windowId}`（仅控制面 origin、每标签页、关闭即清）。
- 有 `bootstrap`：`POST /local/v1/control/session` 换票；失败为 `CONTROL_UNAUTHORIZED` 时退回 `localReenter()` 并把 `autoMode=true`。
- 无 code 且无 token：`localReenter()`，成功则 `autoMode=true`（因此**新标签页/直接打开控制页**会自动进入默认空间）。
- 同标签页已有 `sessionStorage` token：直接复用，`autoMode` 取 hash 的 `auto=1`；普通打开**停留在选择页**。`autoMode` 时 `autoEnter()` 先挑已挂载的 `space-main`，否则第一个 mounted 空间；没有 mounted 则停在空态。
- `ensureWindow` 从 sessionStorage 的 windowId 找回或 `POST /local/v1/windows` 新建；`loadSpaces` 拉列表；卡片渲染“进入空间/回到该空间/仅启动/停止/解除挂载/重新挂载”。点“进入空间”：`ensureWindow → refreshWindow → POST …/activate {windowId,expectedEpoch} → window.location.href = entry.url`。失败或 catch：留在选择页显示错误并刷新窗口状态（`safe-selection`），可重试/回原空间。**当前没有解析 `#space=<id>` 目标**；`#space=` 会被当普通 hash 清掉并忽略（探针实测）。

## 2. 空间内官方 Host 页面如何获得控制面 URL 与授权

### 2.1 现状核对

- `server/workbench-app/adapter.ts` 的 `runtimeFactory.start` 只向官方 Host 注入：`NO996_SPACE_ID`、`NO996_WORKBENCH_DATA_ROOT`、`WORKBENCH_MEMORY_DATA_ROOT`、`WORKBENCH_DATA_ROOT`，再合并 `options.envForSpace?.(request)`（`OfficialRuntimeFactoryOptions.envForSpace`）。`server/workbench-app/index.ts` 把 `StartWorkbenchOptions.envForSpace` 原样传入；**控制面 origin 只在 `startWorkbenchService` 返回的 `WorkbenchService.controlUrl` / `bootstrapUrl` 上，不进入 Host env，也不写进空间目录**。
- 探针直接注入 fake `startHost` 捕获真实传给 Host 的 env：`ENV_KEYS = ['NO996_SPACE_ID','NO996_WORKBENCH_DATA_ROOT','PROBE_SPACE_ID','WORKBENCH_DATA_ROOT','WORKBENCH_MEMORY_DATA_ROOT']`，无任何 `CONTROL` 键、无控制面 URL 值。
- 官方 Host 上的品牌 client 只会同源请求 `/local/v1/stage3/*`；业务 Host 插件注册了 `/local/v1/{team,panels,deliverables,capabilities,system,stage3}` 前缀。探针在 Host origin 请求 `/local/v1/space/context` 与 `/local/v1/control/spaces` 均 404；控制面没有代理路由。
- Host 上的官方 plugin client 注入（`inject`）是客户端插件/服务表，不能直接把 Node `process.env` 带到浏览器；需要 Host 侧插件用同源 HTTP 路由暴露只读配置，或使用官方 Remote 机制（更重、需注册 RPC，未采用）。

### 2.2 推荐最小方案（不回传任何凭据）

**配置链路**：
1. `server/workbench-app/index.ts`：在 `createOfficialRuntimeFactory` 处包装 `envForSpace`，惰性读取控制面 origin（闭包变量在 `createControlServer` 成功后赋值 `controlHandle.origin`），向 Host 注入 `NO996_CONTROL_ORIGIN`（纯 origin，如 `http://127.0.0.1:<port>`，无路径/query/userinfo）和 `NO996_SPACE_LABEL`（可选，见下）；合并顺序放在用户 `envForSpace` 之后，禁止被覆盖。官方 Host 仅在控制面已启动后被 activate 启动，此时 getter 必已就绪；若为空则 Host 插件返回不可用，不导航。
2. `server/workbench-app/adapter.ts`：`createOfficialRuntimeFactory` 增加内部选项（例如 `hostContext?: (request) => Record<string,string|undefined>` 或 `controlOrigin?: () => string | null`），在 `start` 里把 `NO996_CONTROL_ORIGIN` 与 `NO996_SPACE_LABEL` 并入 `env`；不传 token/入口 URL。现有 `envForSpace` 可复用，但注意不要依赖其做不可覆盖的安全值。
3. 标签/当前空间展示：`SpaceStartRequest` 现无 `label`，manager 启动 runtime 时只传路径/信号。若要显示中文空间名而非 id，最小改动为 `shared/space-contract.ts` 给 `SpaceStartRequest` 加可选 `label?: string`、`server/spaces/index.ts` 在 `ensureStarted` 构造请求时填 `record.label`，adapter 写入 `NO996_SPACE_LABEL`。不改则在 UI 用“当前空间/切换空间”通用文案或 id，不影响切换功能。
4. **Host 侧只读路由**（推荐放品牌 Host 插件，避免重建业务大 bundle）：`plugins/workbench-brand/src/index.js` 当前 `apply()` 为空。改为 `export const inject = ['webServer','connection']`，用与 `plugins/workbench-business/src/host.js` 相同的官方注册方式：
   `ctx.webServer.register({ kind:'exact', path:'/local/v1/space/context', auth:'required', handler })`。
   - 仅允许 `GET`/`HEAD`，拒绝 query（或忽略但不读）；`connection.admit(request)` 取/校验 peer，要求 `peer.principal.kind === 'owner'` 且未 aborted（与业务插件一致；webserver 已做官方 Origin/Host/凭据栅栏）。
   - 读取 `process.env.NO996_CONTROL_ORIGIN`、`NO996_SPACE_ID`、`NO996_SPACE_LABEL`；校验 origin 必须是 `http://127.0.0.1:<1..65535>`（或部署实际控制面回环 host）精确 origin，拒绝路径/query/凭据；校验失败或未配置返回 503 且只给通用错误。
   - 响应 `Cache-Control: no-store`、`Content-Type: application/json; charset=utf-8`，体仅 `{ spaceId, label, controlOrigin }`（或加 `available`）；**不返回任何 token/entry/bootstrap、不读控制面、不读写文件**。
   - 卸载时 disposer 自动移除路由（`ctx.effect` 管理）。
   - 若品牌插件被禁用，路由不存在、UI 也不存在，一致；业务插件继续不受影响。
5. **客户端**：品牌 client 新增 `SpaceSwitcher` 组件，在挂载/展开时 `fetch('/local/v1/space/context', {credentials:'same-origin', cache:'no-store'})`（同源，自动带官方 Cookie）；只得到当前空间摘要与控制面 origin。**不**从 Host 页面 fetch 控制面 API；点击切换只做 `window.location.assign(controlOrigin + '/')`（或将来受支持的目标深链，见 §4），授权由控制面页面自己 `reenter`/`activate` 完成。

**为什么不需要也不应该把控制面访问令牌传给 Host**：控制页面的 `reenter` 已经是仅回环、精确同源 Origin、要求同源 `Sec-Fetch-Site` 的本机重入；Host 页面只要整页导航过去，控制页自己就能换票。任何把控制面 accessToken 注入 Host DOM/env 的方案都会扩大凭据暴露面，且违背既有“控制面自己的最小本地认证与官方 Host 完全独立”。同理，不应给控制面加 CORS 白名单或跨源 `reenter`（探针验证跨源 reenter 被 403，必须保持）。

## 3. 官方侧栏公开 slot 与 UI 方案

已核对 `@deepseek-ai/dsh-client-ui-layout@0.3.0-rc.4`、`ui-sidebar`、`ui-workspace`、`ui-settings-general`、`ui-cordis` 的 `src/client` 与 `slot-catalog.ts`。

### 3.1 `SidebarRoot.tsx` 实际渲染结构（自上而下）

1. 可选 macOS `.topStrip`
2. `.logoRow`：`sidebar.brand.mark`（single）、`sidebar.brand.name`（single）、折叠/展开 toggle；`sidebar.toggle.badge`（single，位于 toggle 内）
3. `.newSessionRow`：`sidebar.session.action`（**hoc** 包裹新建会话按钮/Tooltip，仅 `canStartSession` 时渲染）
4. `.scrollRegion → .scrollArea → .panelList`（`nav`）：`sidebar.panellist`（list，每项渲染一行图标按钮，图标由 owner 的 `{size,active}` 决定；点击固定调用 `selectPanel(id)`，title 来自 slot 注册的 `label`/metadata）+ `PanelMoreMenu`（More 菜单内 `sidebar.panellist.actions` list）
5. `.regionArea`：`sidebar.workspaces`（**single**，被 `ui-workspace` 的 `WorkspaceBrowser` 整体占用）：
   - 内部 `div[data-sidebar-workspace-header]`：标题“工作区/会话”、搜索框、视图菜单、添加工作区按钮、WorkspacePickFlow
   - `div[data-sidebar-list-area]`：分组/会话树；`WorkspacePicker` 只在会话空态 `conversation.hero.workspace`（single，非侧栏）
6. `.footArea`（列）：
   - `.footerActions`：`sidebar.footer.action`（list，owner `{wide}`；宽栏横向容器，收起时居中；每个 occupant 自管按钮几何与 hover）
   - `.settingsArea`：`sidebar.settings`（**single**，被 `ui-settings-general` 的 SettingsRoot 整体占用：侧栏触发行 + 全屏设置弹层）

`ui-workspace` 还声明 `sidebar.workspaces.directoryFlow`（single）、`sidebar.workspaces.session.row.action` / `sidebar.session.row.*` 等列表，`ui-sidebar` 的 `sidebar.panellist.trailing`、`sidebar.panellist.actions` 等；均不提供“工作区标题旁”的加法槽位。

### 3.2 能否用公开 slot 插入“当前空间”下拉并保持原生收起？

- **能，用 `sidebar.footer.action`**：list 槽位天然多 occupant 共存，注册 `{ name:'sidebar.footer.action', id:'no996-space-switch', order:900, inject }`；官方 `ui-cordis` 的 `CordisPanel` 是现成示例（接收 `wide`，宽栏显示带标签按钮，rail 用 36px 图标按钮 + Tooltip）。组件按 `wide` 渲染宽/窄两态，随原生侧栏折叠切换，不修改 `ui-sidebar`/`ui-workspace`，卸载即移除。位置在左下角 Settings 上方，不在“工作区旁”。
- **`sidebar.panellist` 不适合做下拉**：它渲染的是“切 main panel”的行（每个 id 对应一个 `main` panel）；若要自定义菜单需附带一个 `main` panel 并把用户带离首页，且 owner 只拿到图标 props，无法做成通用下拉触发器。可做“空间”面板入口，但不等同需求。
- **`sidebar.brand.mark/name`**：已被品牌插件以 priority -10 遮蔽，占位在 logo 行；最多可在品牌名区域加当前空间小徽标，但不能做成原生下拉菜单（slot 是 single，替换会冲突品牌标示）。
- **`sidebar.panellist.actions`**：只能放进 More 菜单行，隐藏深。
- **`sidebar.session.action`**：HOC 包新建会话行，契约是包裹 children 的工具层，不适合放独立导航控件，容易破坏 New Session 语义/键盘顺序。
- **紧邻“工作区”标题**：只能遮蔽 `sidebar.workspaces`（single）整体替换为复制改造的 WorkspaceBrowser，或按 `docs/08-reuse-patches.md` 对 `ui-workspace` 做窄 Fork 加一个 header slot/按钮。两者回归面远大于 footer.action；**建议首批用 footer.action，验收若坚持标题旁再做窄补丁并登记来源/回退**。

### 3.3 下拉内容与跨源数据限制

- Host 页面**不能**直接读控制面的空间列表（无 CORS、跨源 fetch 失败、reenter 跨源被拒）。因此 Host 页内下拉只能显示当前空间（来自 `/local/v1/space/context`）+ 一个“切换空间…”动作；点击后整页到控制面，由控制页（已有卡片列表）选择目标。这保留了“侧栏当前空间触发器 → 控制面受控选择 → 目标 Host”的完整路径。
- 如果产品坚持在 Host 的侧栏下拉里直接列出其他空间并一键切换，需要额外设计安全的数据通道；不建议修改控制面 CORS，也不建议把空间列表经 Host 插件代理（引入第二授权面）。可选方向只有：(a) 接受“触发器只负责打开控制面选择器”；(b) 由控制面提供新的受控整页选择页/弹层（仍整页跳转，最安全）；(c) 若控制面未来提供经 CSRF 防护的只读跨源接口，则需专项安全评审（不在 07）。
- 控制页目标深链：建议扩展 `page.ts` 支持 fragment（如 `#space=<id>`，继续避免进 query/Referer/服务器日志）：
  - boot 解析 `bootstrap`/`auto`/`space` 后立刻清 hash；
  - 完成 `ensureWindow`/`loadSpaces` 后：若 `space` 匹配当前列表中 `mounted === true` 的空间，则直接 `await enterSpace(id)`（优先于 `autoEnter` 的默认空间）；不匹配/未挂载/格式非法则留在选择页并显示“目标空间不可用，请重新选择”，**不得**静默回退到别的空间（避免“授权到错误空间”）；
  - 文件改动只在 `server/control/page.ts` 的 `boot()`/目标解析 helper；无需新 HTTP API、无需服务端信任该 id（它只决定候选，真正授权仍走 `activate` 对 mounted/窗口/epoch 的校验）。
  - 对“当前空间”自身目标：控制面 `activate` 已做幂等重签，不递增 epoch；可允许，等价于重新进入原 origin。
  - 注意新标签页无 sessionStorage 时现状是 `reenter` 后 `autoMode=true` 自动进 `space-main`；带 `space` 时须让显式目标覆盖 `autoEnter`（探针已证明现状会错误地进默认 A，即使写的是 B）。

### 3.4 离开前对未保存草稿 / 活跃任务的提示

- 整页切走后：官方 Host A 进程不会停（控制面把 A 的窗口绑定移到 `retained`，保留租约/实例；探针与既有 e2e 证明回 A 同 origin、状态仍在）。A 上正在运行的任务与待审批交互**留在 A**，不会迁移/出现在 B；用户回 A 才能看到/处理。
- 草稿：官方会话有按会话的 draft 持久化机制（`ui-conversation` 的 `bindDraftPersistence` 等），但**跨空间整页跳转再回来是否能恢复未发送草稿、附件/滚动位置未实测**（`docs/04-spaces.md` 也列为待验）。不能承诺自动保留。
- 推荐在 Host 侧 `SpaceSwitcher` 跳转前加确认：
  - 第一版最小安全实现：点击“切换空间…”总是先弹出确认（可访问的确认对话框，说明“将离开当前空间；未发送的输入/未完成的任务不会带到目标空间；运行中任务会留在原空间，返回后继续”）；确认才 `location.assign(controlOrigin + '/')`。优点是不依赖未验证的草稿 hook，零误判。
  - 优化版：用品牌 client 已注入的 `sessions` 服务（`Stage3Home` 已用 `sessions.list` 快照 + `session/projections` 读取只读运行状态）判断是否存在运行中/待交互会话；有则显示强提示并默认聚焦“留在此空间”。草稿是否非空需核对官方 conversation/input 对外可注入的只读状态，未核对前不要用 DOM 文本猜测；若无法可靠读取，保留“总是确认”或仅做无条件提示。
- 控制面 `activate` 目前无“离开前确认”钩子，且 `activityProbe` 默认返回 `{activeTasks:0,pendingApprovals:0}`（生产未接入官方运行时统计）。不要用控制面 `owner`/activity 字段宣称已能检测 A 的活跃任务；提示应主要由 Host 页面本地客户端状态触发，控制面继续保留窗口/租约安全，不阻断切换（任务留在原空间是设计而非失败）。

## 4. 按空间插件装配现状与设计

### 4.1 现状（核对 `adapter.ts`、`bundle-registration.ts`、`server/spaces/index.ts`、`docs/07-startup-distribution.md`）

| 项 | 现状 | 是否按空间 |
|---|---|---|
| `DEFAULT_WORKBENCH_PLUGINS` | 固定 5 个：brand、business（runtime overlay）+ memory、knowledge、team-presets（受管 profile bundle） | 否，列表进程级 |
| `discoverPluginRows(repoRoot, specs, disabled)` | 纯函数，解析 `resolve(repoRoot, spec.dir)` 的 package.json/入口/补丁；`createOfficialRuntimeFactory` 构造时用 `options.pluginSpecs`、`options.disabledPlugins` 调一次，生成 `pluginSummary`、`resolvedAll`、`runtimeRows`、`bundleCandidates` | **否**：无 space 参数，结果与空间无关；空间只影响运行时写出的路径 |
| runtime overlay | 每次启动写到 `<request.workbench>/.runtime/plugins.patch.yml`（空间各自的 workbench 目录），内容来自同一个 `overlayRows` 列表（brand/business） | 文件按空间独立，但**内容/启用集合不是按空间配置** |
| 受管 bundle 登记 | `ensureManagedBundles({dshHome: request.dshHome, entries: bundleCandidates, disabledIds, disableAll})`，用官方 `dsh plugin --profile web add` 安装到 `<空间 DSH_HOME>/profiles/web`；`dsh.profile.bundles` 决定启用 | **是（落盘层面）**：每个空间自己的 profile；官方插件经理按空间开关可持久（已有单测 `user-disabled bundle stays disabled across restarts…`）；但全局 `disabledPlugins`/`disableAll` 每次启动会强制把命中 bundle 移出 `dsh.profile.bundles`（`disabled-by-option`/`baseline`），覆盖用户在单空间的启用 |
| `disabledPlugins`/`disableAllPlugins`/`pluginSpecs` | `StartWorkbenchOptions`/`OfficialRuntimeFactoryOptions` 的进程级选项，启动后不变；`WorkbenchService.pluginSummary` 是构造时一次性的兼容视图 | 否；无控制面/空间管理 API 可修改 |
| 注册表 | `StoredSpace = {id,label,state,revision,createdAt,updatedAt,lastError,mounted,loopbackHost}`；没有插件字段 | 否，无按空间插件策略持久化 |
| 文档 | `docs/07-startup-distribution.md` 只给全局 `--disable-plugin`/`--baseline` CLI 示例；`docs/04-spaces.md` 说“按官方支持方式装配”；未声称每空间启用不同 | — |

### 4.2 “每空间启用插件不同”的最小设计（不要凭空宣称已支持）

1. **契约与持久化**（`shared/space-contract.ts`、`server/spaces/index.ts`）：
   - `StoredSpace` 增加可选 `disabledPlugins?: string[]`（唯一、长度/字符白名单校验，例如与现有插件 id 格式一致，限制数量）；`normalizeStored` 兼容旧注册表默认 `[]`；`validSummary` 校验该字段（数组、元素字符串、上限、去重或拒绝重复），避免损坏注册表被静默接受。
   - 新增管理方法（如 `SpaceManager.setPluginPolicy(spaceId, {disabledPlugins})` 或扩展 create/update 输入），在注册表锁内原子写，返回更新后的摘要；通过 `SpaceSummary` 或新视图只投影已禁用 id（不含路径/凭据）。
   - `SpaceStartRequest` 加可选 `label?: string` 与 `disabledPlugins?: readonly string[]`；`ensureStarted` 从 `record` 填入。若不想改 StartRequest，可给 `SpaceRuntimeFactory.start` 传扩展上下文，但该字段最自然。
   - 控制面 API（可选但产品管理需要）：`POST /local/v1/spaces/:id/plugins`（Bearer + 精确同源校验，body `{disabledPlugins: string[]}`）调用上面方法。规则：修改只影响**下次启动**（或显式 stop→start/重开窗口），不要求官方 Host 热卸载；若该空间正在运行且策略变化，界面需明确“重启该空间后生效”，不要静默杀掉活跃任务。若不想本轮加控制 API，可先只实现 manager 方法 + 测试，UI 通过后续专项接。
2. **适配器按空间装配**（`server/workbench-app/adapter.ts`）：
   - 把 `disabledSet/runtimeRows/runtimeSkipped/overlayRows/bundleCandidates` 的计算从 factory 构造期移到 `runtimeFactory.start(request)` 内（或按 `request.spaceId` 缓存但需可失效）；有效禁用集合 = `globalDisabledIds ∪ (request.disabledPlugins ?? [])`。
   - `discoverPluginRows(repoRoot, specs, effectiveDisabled)` 对每个空间独立调用；`ensureManagedBundles` 传 `disabledIds: effectiveDisabled`；`overlayRows` 过滤使用有效集合；`options.onEvent` 带上 spaceId（已有）；`pluginSummary` 仍作为全局基线摘要，文档注明不代表每空间最终状态。
   - 注意：brand/business 属于 overlay 行，按空间启用只能通过“从有效集合中排除/纳入”控制；受管 bundle 的启用状态已可由官方 profile 按空间管理，避免适配器每次强制覆盖官方 UI 选择（全局 `disabledPlugins` 是显式强制项可保留，但建议文档区分“全局强制停用”与“空间策略”）。
   - 并发安全：各空间 `start` 使用局部变量，不共享可变的 runtimeRows；overlay 文件路径在各自 `request.workbench` 下，天然隔离。
3. **测试**：
   - `tests/local/spaces/space-manager-extensions.test.ts` 或新增：注册表旧记录默认空策略、非法字段拒绝、`setPluginPolicy` 原子写/持久化/多空间互不影响。
   - `tests/local/workbench-app/adapter.test.ts`：构造两个空间请求，A 带 `disabledPlugins:['no996-workbench-brand']`、B 不带；用 fake `startHost` + fake pluginAdd runner 捕获 overlay 内容与 profile 写入，断言 A 的 overlay 少了 brand、B 仍有；受管 bundle 的 remove-selection 只发生在指定空间 DSH_HOME；不传全局 disabled 时用户已停用的 bundle 不被重新启用。现有 5 个默认插件/3 个受管 bundle 断言不能回退。
   - 控制 API 若加：`tests/local/control/control-http.test.ts` 增加鉴权/跨源/输入校验；不涉及真实凭据。

## 5. 隔离 spike 结果（真实服务 + 真实官方 Host + headless Chrome）

脚本：`tests/local/workbench-spaces07/spike-space-switch.mjs`。运行命令：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-spaces07/spike-space-switch.mjs
```

结果：**ALL_OK assertions=27，exit 0**；证据 `.verify/phase3/spaces07/summary.json`、`.verify/phase3/spaces07/run.log`、临时数据 `.verify/phase3/spaces07/{data,env-probe}`（未跟踪）。脚本不输出 token/入口 URL，探针也只在 `summary.json` 记录脱敏后的日志/断言。

关键实测：

| 断言/观察 | 结果 |
|---|---|
| adapter 传给官方 Host 的 env 键（fake startHost 捕获，不启动官方进程） | 仅 `NO996_SPACE_ID`,`NO996_WORKBENCH_DATA_ROOT`,`WORKBENCH_MEMORY_DATA_ROOT`,`WORKBENCH_DATA_ROOT` + 传入的 `PROBE_SPACE_ID`；无 `CONTROL` 键、无控制面 URL 值 |
| 真实服务启动 | 新数据根自动建 `space-main`，5 个默认插件，3 个受管 bundle `added`；A/B 各得不同 loopback 端口 origin |
| Host origin 请求 `/local/v1/space/context`、`/local/v1/control/spaces` | 均 404（尚无同源上下文路由/控制路由） |
| Host 页面跨源 `fetch(controlOrigin + '/local/v1/spaces', {mode:'cors',credentials:'include'})` | 浏览器 `TypeError: Failed to fetch`（无 CORS） |
| 伪造 Host Origin 请求控制面 GET `/local/v1/spaces` | `403 CONTROL_ORIGIN_DENIED`，响应无 `access-control-allow-origin` |
| 伪造 Host Origin + `Sec-Fetch-Site: cross-site` POST `/local/v1/control/reenter` | `403 CONTROL_ORIGIN_DENIED`（无法从 Host 页面跨源换控制会话） |
| 从 A 页面用真实 `<a>` 点击整页跳 `controlOrigin/#space=<B>`（同标签页 sessionStorage 已有控制会话） | 到达控制面 origin，控制页恢复自己的会话（`hasSessionToken=true`），hash 被清空，列出 A/B 两张卡；**停在选择页，不自动进 B**（目标未实现） |
| 新开标签页打开同一 `#space=<B>`（无 sessionStorage） | `reenter` 后自动进入默认 `space-main`（A origin），不是 B —— 证明现状缺少目标解析 |
| 在控制页点 B 卡片“进入空间” | 约 6.7s 启动并进入 B 新 origin；B 的 `/local/v1/stage3/state` 为 `adoptedTemplateId:null`，而 A 此前写入 `brand-delivery` |
| 从 B 页面整页跳回控制面（无 bootstrap fragment） | 控制页恢复会话；点 A 卡片回到原 A origin；A 的 `adoptedTemplateId` 仍为 `brand-delivery` |
| Cookie | 两枚不同名 `dsh-auth-*` 共存（按 authority 命名） |
| `service.close()` 后 | A、B 两个 Host 监听端口均不可达；页面无 `pageerror`；仅业务探针路径 404 记录 |

未由本 spike 覆盖：真实侧栏 UI（尚无生产代码）、带草稿/活跃任务时的确认交互、真实浏览器多窗口/并发切换/失败注入（由既有 `tests/local/control/*` fake-host 单测覆盖，见 §7）。

## 6. 给 lead 的可执行实现顺序

### 阶段 1：最小可用“当前空间 → 控制面 → 目标空间”（建议先合这一批）

1. **`server/control/page.ts`：目标深链解析（无新 API）**
   - 新增纯 helper（可在 `CONTROL_PAGE_JS` 内）`readTargetSpace(params)`：读取 fragment `space`；格式限制（如 `/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/` 或直接与 `loadSpaces()` 结果匹配），清 hash 逻辑保持；`boot()` 中在 `loadSpaces()` 后、`autoEnter()` 前处理：有目标时只在 `spaces` 中找 `summary.id === target && summary.mounted`，找到 `await enterSpace(id)`；找不到显示错误并停留，不回退。`autoEnter()` 只在无目标时运行。
   - 测试（`tests/local/control/control-page.test.ts` 的 `runPage` 桩）：`#space=<B>` + stored token 或新环境 → 导航到 B 的 fake host entry；`#space=missing` / unmounted → 不导航、选择页提示；`#bootstrap=...&auto=1&space=<B>` → 进 B 而非默认；无目标旧行为全部不变；hash 仍被清；断言入口 URL/目标 id 不出现在服务端列表/日志。
2. **`shared/space-contract.ts` + `server/spaces/index.ts`：请求携带标签（可选但建议）**
   - `SpaceStartRequest` 加 `label?: string`；`ensureStarted` 填 `record.label`；补 `tests/local/spaces/*` 断言请求带 label、不影响旧 fake runtime。
3. **`server/workbench-app/adapter.ts` + `server/workbench-app/index.ts`：注入只读上下文 env**
   - `adapter.ts`：`createOfficialRuntimeFactory` 加内部 `hostContext`/`controlOrigin` 选项，在 `startHost` 的 `env` 合并 `NO996_CONTROL_ORIGIN`（校验为控制面回环 origin，空则省略）与 `NO996_SPACE_LABEL`；放在用户 `envForSpace` 之后不可覆盖。
   - `index.ts`：`createOfficialRuntimeFactory` 包一层 `envForSpace`，`let controlOrigin=''`；`createControlServer` 成功后赋 `controlHandle.origin`；传给 adapter；`WorkbenchService` 行为/公开字段不变。
   - 测试：扩展 fake `startHost` 捕获 opts.env，断言有 `NO996_CONTROL_ORIGIN`/`NO996_SPACE_LABEL` 且无 `token`/`bootstrap`；用户 `envForSpace` 不能覆盖；控制面未就绪时不注入。
4. **`plugins/workbench-brand/src/index.js`：只读同源上下文路由**
   - `export const inject = ['webServer','connection']`；注册 `GET/HEAD /local/v1/space/context`（`auth:'required'`）并复刻业务插件的 `connection.admit` + owner peer + 无 query 校验；校验 env origin、返回 `{spaceId,label,controlOrigin}`；失败 503 通用文案、`Cache-Control: no-store`；disposer 清理。
   - 测试：新增 `tests/local/workbench-brand/brand-host.test.mjs`（或扩展 `tests/local/workbench-business/business-host.test.mjs` 风格）覆盖 未认证/非 owner 403、跨 Origin Host 栅栏由官方模拟、GET 200 只含三字段、query 400、未配置/非法 origin 503、无 token 字符串；真实官方 Host 加载确认下一步。
   - 风险回退：若品牌 Host 注入 `webServer` 有兼容问题，把同一路由临时挂到已运行的业务 Host 插件（需重建 `plugins/workbench-business/index.js`，已有 build 脚本与测试先例），不要放宽认证。
5. **品牌客户端 `SpaceSwitcher`（新组件 + slot 注册）**
   - 新 `plugins/workbench-brand/src/client/space/SpaceSwitcher.tsx`、`space-api.ts`（或复用 stage3 风格 helper）与样式（可放 `stage3/stage3.css` 或新 css 由 build loader 处理）。
   - `src/client/index.tsx` 注册 `sidebar.footer.action`：`id:'no996-space-switch', order:900`，组件通过标准 owner props 拿 `wide`（以及可选已有注入的 `sessions` 做运行中提示）；不遮蔽任何 single slot。
   - 触发器数据属性：`data-no996-space-switch`、`data-no996-space-state="loading|ready|unavailable"`、`data-no996-space-label`、`data-no996-space-id`；宽栏显示“空间：<label>”或当前空间文案，窄栏只渲染图标按钮（36px 视觉对齐官方 footer action，Tooltip + `aria-label`），`aria-haspopup="menu"`/`aria-expanded`；菜单 `role="menu"`，项 `data-no996-space-action="open-control"`（“切换空间…”）；可选 `data-no996-space-action="stay"`。
   - 点击“切换空间…”：先确认对话框（`data-no996-space-confirm`、`data-no996-space-confirm-continue`、`data-no996-space-confirm-cancel`；文案说明未发送输入/运行中任务留在原空间、不迁移）；确认后 `window.location.assign(controlOrigin + '/')`；不 fetch 控制面。context 获取失败则禁用触发器/显示不可用，不猜测 origin。卸载/路由变化后 abort fetch。
   - 构建：`node plugins/workbench-brand/scripts/build-client.mjs` 重建 `lib/client.js`（仅 client 改动需要；Host `src/index.js` 不需 bundle）。
6. **真实浏览器 E2E（更新/新增脚本，建议先在新的 `tests/local/workbench-spaces07/e2e-sidebar-switch.mjs` 验证再考虑纳入 `e2e-spaces.mjs`）**
   - 临时数据根启动 `startWorkbenchService({port:0})`，A=`space-main`，经控制面或 manager 建 `空间B`；浏览器 `context` 进 A，断言 `[data-no996-space-switch]` 存在且 `data-no996-space-label` 为“默认工作区”；
   - 点触发器 → 菜单出现 → 点“切换空间…” → 确认对话框出现，点取消仍在 A origin；再点并确认 → 到达控制面 origin、卡片含 A/B（`hasSessionToken` 不落日志）；
   - 点 B 卡片“进入空间” → 到达 B origin 且 `data-no996-space-label` 为“空间B”；A 的 stage3 状态在 B 不出现；
   - 从 B 触发器回控制面 → 点 A → 回 A 原 origin，A 状态仍在；两枚 distinct `dsh-auth-*`；窄屏/折叠：`page.setViewportSize({width:820,height:900})` 触发侧栏 rail 后触发器仍可操作且无横向溢出（若原生折叠由宽度断点控制，断言 `sidebar.footer.action` 内按钮可见可点、`aria-label` 正确）；
   - 失败回退：在控制页通过 API stop/unmount 目标或注入 fake failure 后点进入，断言留在控制页 `safe-selection` 提示且可回 A；旧空间仍可用（若真实 Host 不方便注入，沿用 control-plane fake-host 单测并在报告注明）。
   - 同时跑现有 `tests/local/workbench-app/e2e-spaces.mjs`（首屏/三视图/记忆隔离回归）与 `npm run typecheck`、`npm run test:local`（若改了测试数量，说明新增项）。

### 阶段 2：按空间插件策略（独立一批，避免与切换 UI 混在一起）

7. `shared/space-contract.ts` + `server/spaces/index.ts`：注册表 `disabledPlugins` 字段/更新方法/`SpaceStartRequest` 传递/校验与迁移测试。
8. `server/workbench-app/adapter.ts`：在 `start(request)` 内按有效禁用集合计算 rows/overlay/bundle disable；保证全局选项与空间策略合并、互不覆盖；加 adapter 单测（fake startHost/runner，两空间不同禁用集合）。
9. 可选控制 API `POST /local/v1/spaces/:id/plugins` + `server/control/plane.ts` 方法 + `page.ts` 管理入口（需鉴权/同源测试）；不要求 Host 热装卸，提示“重启该空间后生效”。
10. 官方插件经理已能按空间开关的 3 个受管 bundle 不重复造 UI；文档明确区别：受管 bundle 用官方开关；overlay 插件（brand/business）用空间策略/全局启动选项。

## 7. 未验证假设与风险清单

1. **品牌 Host 路由未实际加载验证**：`plugins/workbench-brand/src/index.js` 目前为空 `apply`；`inject:['webServer','connection']` 在品牌 overlay 行下的真实 Host 行为未跑过。业务插件同模式已工作，但若官方 Host 对品牌插件的注入时机/顺序不同，可能需调整或回退挂到业务 Host。
2. **`NO996_CONTROL_ORIGIN` 经官方 CLI 到 Host 插件 `process.env`**：探针只证明 adapter 把 env 传给 `startOfficialHost` 的 opts（fake startHost）；真实 CLI 子进程继承 custom env 已有 `NO996_SPACE_ID`/`NO996_WORKBENCH_DATA_ROOT` 先例（业务 Host 测试/真实 E2E 使用），但新变量仍需真实 Host 路由 E2E 确认。
3. **控制页 `#space=` 行为尚未实现**：探针证明现状忽略目标；实现后需运行阶段 1 的页面单测与真实浏览器 E2E。若直接在新标签页打开控制页且无 sessionStorage，现有 `autoEnter` 与新目标优先级必须按“显式目标优先、非法不回退”重验。
4. **草稿/活跃任务**：官方 Host 侧草稿跨整页切换/返回是否恢复、有哪些稳定的客户端只读 hook 可判定“未保存草稿”，未核对；控制面 `activityProbe` 生产默认 0，未接入官方运行时统计，不能依赖它做离开提示。先做总是确认或仅基于已注入 `sessions` 的运行中判断。
5. **侧栏位置**：`sidebar.footer.action` 位于左下角 Settings 上方，不是总纲文字“「工作区」旁”。是否接受该公开槽位需 lead/产品确认；若必须“工作区旁”，需要按 `docs/08-reuse-patches.md` 登记窄 Fork 或遮蔽 `sidebar.workspaces`（会触碰官方 WorkspaceBrowser 的标题/搜索/列表逻辑），当前不建议在 07 首轮做。
6. **多窗口/并发/失败回退真实浏览器**：`plane.ts`/`bindings.ts` 的 epoch、retained、safe-selection 由 `tests/local/control/control-plane.test.ts` 与 `control-http.test.ts` 的 fake-host 覆盖（独立窗口、A→B→A、B 启动失败回安全选择页、stop/unmount、并发 activate）；本探针只跑了单标签页 + 一次新标签页 fallback，未做真实浏览器并发切换、迟到回包、断流、崩溃重启矩阵。
7. **登录入口“一次性”措辞**：官方 launch token 实际进程期可重复使用（`browser-auth.ts`），探针 A→B→A 也依赖重签同 `loginUrl` 成功。安全要求仍是“只在 activate 响应、 不落盘/日志”；升级官方版本（rc.4 之外）需按 `docs/06-upgrades.md` 复验 token/Cookie 行为。
8. **`sidebar.footer.action` 窄栏视觉/焦点**：契约与 CordisPanel 先例支持 `wide`，但品牌新组件的 rail 36px 几何、Tooltip、键盘菜单焦点与 RTL/暗色需实现后截图/键盘验证；探针未覆盖。
9. **env 注入时序**：`createOfficialRuntimeFactory` 在 `createControlServer` 之前创建，必须使用惰性回调/闭包而非在 factory 构造时读取 `controlUrl`；真实 Host 只在控制面监听后由 activate 启动，但测试应覆盖“控制面未就绪时不注入/返回不可用”。
10. **目标 id 深链的隐私**：`#space=<id>` 留在 hash 内不发送服务器，进控制页后 history.replaceState 清除；但目标 id 不是凭据，不得用其替代 `activate` 的 mounted/window/epoch 校验。`spaceId` 与标签可经 `/local/v1/space/context` 返回，只是空间管理摘要，不应含机密。
