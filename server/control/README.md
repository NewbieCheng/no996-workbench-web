# P3 多空间最小控制面（server/control）

> 状态：**本目录源码 + 隔离测试完成（临时根、fake 官方 Host、Node vm 桩），32 项通过**。真实两官方 Host 联调由 lead 完成并反馈通过：A→B→A、same-host 不同端口、两个 `dsh-auth` Cookie 共存、A 记忆私有隔离、关闭回收两进程、E2E 21 项通过（该证据以 lead 的联调记录为准，不是本目录测试）。本目录仍不宣称已由自己的测试覆盖真实浏览器/Cookie 细节；本文区分「已由测试证实」与「待真实环境验证」。

## 1. 架构边界（用户最新决定）

官方 Web Client 每个 Client Context 只能绑定一个 Host，因此增加**最小必要启动管理层**，但只做三件事：

1. 一个用户可见的本地入口：`http://127.0.0.1:<port>/`（默认候选 `40986`，必须显式传入，不静默换端口），只监听 `127.0.0.1`；
2. 静态启动/选择页 + 同源 `/local/v1` 空间管理 API（list/create/start/activate/stop/unmount/remount/health、窗口注册/绑定）；
3. 浏览器选择空间后**整页跳转**到目标空间官方 Host 自己的带认证入口 URL（`location.href = entry.url`），由官方 Host 自己完成登录码→Cookie→`/api`/WebSocket。

**不做**：不反向代理 `/api`、WS、聊天、模型或任何官方 Host 请求；不建第二 WebSocket；不建第二套官方身份认证；不改官方 Host 的 Cookie/Origin/授权逻辑；不嵌套 iframe。控制面自己的本地认证只保护 `/local/v1` 管理 API 与静态页换票，与官方登录态完全独立。测试中有 `GET /api/... → 404`、WebSocket `Upgrade → 426` 断言。

## 2. 每空间隔离与回环地址决策

- 每空间独立私有目录：`<root>/spaces/<id>/{dsh-home,workspace,workbench,state}`，由 `SpaceManager` 持有磁盘路径；`SpaceSummary`/`SpaceView` 只返回脱敏状态（id、label、state、revision、时间、脱敏错误、mounted、loopbackHost、origin/port/pid/活动计数/绑定关联），不含绝对路径、令牌、登录 URL 或目录清单。
- 默认 `loopbackHostMode: 'same-host'`：**所有空间统一 `127.0.0.1`，由官方 Host 监听不同端口（`port: 0` 由系统分配）区分 authority/origin**。
  - 依据：真实联调发现控制面 `127.0.0.1:<control-port>` 整页导航到官方 Host `127.0.0.2:<host-port>` 被官方 Client/connection 的信任栅栏以 `403 forbidden` 拒绝（跨站 site），而 Node fetch / 直接打开 `127.0.0.2` 的登录 URL 是 `303→200`。官方 token auth README 明确支持同一 hostname、不同 port 的 authority：Cookie 不按端口隔离，但官方按 authority 命名/校验 Cookie（同 hostname 上限 17 个 authority）；`localStorage` 等浏览器存储按 origin（含 port）隔离。
  - 因此默认不再让控制面跨 loopback IP 跳转，只换端口。原 `127.0.0.2…` 注册表记录在默认模式下启动时迁移为 `127.0.0.1`。
- 显式实验开关 `loopbackHostMode: 'per-space-ip'` 保留：分配 `127.0.0.2、127.0.0.3…`（跳过 `127.0.0.1`），解除挂载仍保留地址、不把旧地址分给新空间，重启稳定；真实浏览器从控制面跳转是否被官方信任栅栏接受**未验证**，默认不用。
- 待真实环境验证（重要）：同 host 不同端口 authority 的官方 Cookie 命名/校验是否真正隔离两个空间；超过 17 个 authority 时官方行为；旧版 Cookie 残留；真实 Chrome 对同 host 不同 port 的 storage/Cookie 行为；官方 Host 是否严格绑定 `request.loopbackHost` 且端口唯一。

## 3. 模块与共享契约

| 文件 | 职责 |
|---|---|
| `shared/space-contract.ts` | 向后兼容扩展：`SpaceSummary` 增加 `mounted`、`loopbackHost`；新增 `SpaceActivityProbe`、`SpaceInstanceInfo`、`SpaceEndpoint`、`SpaceEntryLauncher`、窗口绑定/视图/激活/会话 DTO 与错误码；`SpaceInstance` 增加可选 `endpoint/pid/startedAt/issueEntry`；`SpaceManager` 增加 `stop/mount/unmount/refresh/inspect/issueEntry`；`SpaceManagerOptions` 增加 `activityProbe/loopbackHostMode`。 |
| `server/spaces/index.ts` | SPACE-S1 内核：原有注册表原子写、锁、租约、单飞启动、闲置回收、启动/关闭失败恢复保持兼容；新增挂载/解除挂载、显式停止、活动状态注入（fail-closed）、刷新回收、脱敏 inspect、loopback 分配/迁移、实例 `issueEntry` 适配、启动请求携带 `loopbackHost`。 |
| `server/spaces/loopback.ts` | 回环地址纯函数：`same-host` 默认 `127.0.0.1`（`isLoopbackHost/isValidSpaceLoopbackHost`），`per-space-ip` 候选 `127.0.0.2…`（`nextLoopbackHost`）。 |
| `server/control/auth.ts` | 控制面本地认证：一次性 bootstrap（默认 TTL 120s）→ Bearer access token（默认 8h），全部仅内存，SHA-256 摘要作 key，一次性先消费再判过期。 |
| `server/control/entry.ts` | 端点与入口 URL 纯校验：endpoint 必须是合法 127/8 回环 origin；入口 URL 必须与目标实例 origin 完全一致、http、无 URL userinfo；允许官方 Host 的 `?token=` query 或 fragment（native-base 当前 `host.loginUrl` 为 `?token=`）；错误信息绝不回显 URL。 |
| `server/control/bindings.ts` | 纯窗口绑定表：每窗口独立 `epoch/status/active/retained`；切换成功把旧 active 移入 retained；失败/停止进安全选择页；回切 retained 保留引用但换新 epoch；旧 epoch 更新被拒。 |
| `server/control/plane.ts` | 注入 `SpaceManager`（可选 `SpaceEntryLauncher`）的控制面纯逻辑：所有变更操作串行；pin 租约；激活/切换/回切/停止/挂载视图；未注入 launcher 时默认走 `manager.issueEntry`（适配 native 实例 `issueEntry`）；`dispose()` 只释放控制面租约/pin。 |
| `server/control/server.ts` | `createControlServer(options)`：127.0.0.1 显式端口、静态资产、`/local/v1` 路由、安全头、无 CORS、请求体限制、无代理/WS 升级拒绝、幂等 close；不调用 `manager.shutdown()`。 |
| `server/control/page.ts` | 自包含 HTML/CSS/JS（CSP 只允许同源脚本/样式，无内联脚本、无外部资源、无第三方脚本）。支持普通选择页、`auto=1` 首启直达、error 安全选择、同标签页恢复。 |
| `server/control/index.ts` | 公共导出：`createControlServer`、`createSpaceControlPlane`、`createControlAuth`、入口校验、绑定纯函数、loopback 工具、页面常量。 |

### 3.1 SpaceManager 扩展语义（已有 11 项旧测试保持通过）

- `unmount(id)`：保留目录与数据；`SPACE_LAST_MOUNT` 保护最后一个挂载；有活跃任务/待审批 → `SPACE_BUSY`；实例运行中/启动中/关闭中/有租约 → `SPACE_IN_USE`；成功后 `mounted=false, state=stopped`，旧注册表版本仍为 1（新增字段可选读入，旧注册表默认挂载并补 loopbackHost）。
- `mount(id)`（HTTP `remount`）：目录必须真实存在且位于 `<root>/spaces/<id>`（`realpath(root)` 基准，防链接/短名/穿越）；`dsh-home/workspace/workbench/state` 必须是真实目录且非符号链接；`.runtime.lock` 仍活跃 → `SPACE_LOCKED`；不自动启动实例。
- `stop(id)`：显式用户操作；活动任务/待审批 → `SPACE_BUSY`；启动中会 abort 并等待、关闭迟到实例；关闭失败 → `SPACE_STOP_FAILED` 且状态 `error`；幂等；使控制面已持有的旧租约失效，避免旧租约阻止关闭。
- `refresh(id?)`：活动状态清除后重新评估无租约实例，非忙时进入 `draining` 并按 `idleTtlMs` 回收；忙时取消回收计时并保持/恢复 `ready`。
- `inspect(id)`：返回 `running/starting/endpoint/pid/startedAt/leaseCount/activity/retainReasons`（`lease`、`starting`、`closing`、`active-tasks`、`pending-approvals`）。
- `issueEntry(id, {windowId, epoch})`：调用运行实例的可选 `issueEntry`；未提供或未运行返回脱敏失败。
- 自动回收规则：释放最后一个租约时若 `activityProbe` 显示 `activeTasks>0` 或 `pendingApprovals>0`，保持 `ready` 且不排回收；探测抛错按忙处理（fail-closed）。`activityProbe` 由上层注入（真实任务/审批状态），测试用可变 Map。

### 3.2 窗口绑定、epoch 与切换

- `POST /local/v1/windows` 注册窗口（可传 `windowId`，3–80 位字母数字/`._-`；不传生成 `win-<uuid>`），幂等；返回 `{windowId, epoch:0, status:'selecting', active:null, retained:[], lastError, updatedAt}`。窗口表只在内存，重启即清空（原租约随进程/控制面关闭释放）。
- `POST /local/v1/spaces/:id/activate` body `{windowId, expectedEpoch, workspaceRef?, sessionId?}`：绑定或切换目标。`expectedEpoch` 必须等于窗口当前 `epoch`，否则 `409 CONTROL_STALE_EPOCH`，不产生任何启动/绑定副作用。
  - 首次/新目标：取目标租约（manager 同空间单飞），校验运行实例端点，签发入口，提交新绑定 `epoch = old+1`；窗口原 active 移入 `retained`（保留租约与 `workspaceRef/sessionId/boundAt`）。
  - A→B→A：B 目标若在 `retained`，复用同一实例/租约/引用，**不重启**；active 获得新 epoch（旧 A/B epoch 全部失效）；旧 active（B）移入 `retained`。
  - 已绑定同一目标重复激活：幂等，不递增 epoch、不重复启动，只重签入口并可按需更新引用。
  - 目标启动/入口失败：窗口回 `safe-selection`（`active=null`、`epoch=old+1`、`status='safe-selection'`、`lastError` 脱敏），原 active 保留在 `retained` 且实例继续运行（A 运行并待审批时切 B 失败不会丢 A，也不会自动替用户回 A）；用户可显式用当前 epoch 重新激活 A 复用原实例。失败响应仍带 `window` 字段。
  - 同一窗口并发切换被串行化：后到者看到 epoch 已变被拒；不同窗口同空间并发激活合并为一次启动。
- `POST /local/v1/windows/:windowId/binding` body `{epoch, workspaceRef?, sessionId?}`：只允许更新当前 active 绑定；epoch 不匹配或无 active → `409 CONTROL_STALE_EPOCH`；`undefined` 保留旧值、`null` 清空、字符串 trim 后 ≤200 字符且无控制字符。
- `POST /local/v1/spaces/:id/start`：显式启动并持有控制面 pin 租约直到 `stop`（不因闲置 TTL 自动回收）；已运行/已 pin 时幂等，不重复启动。
- `POST /local/v1/spaces/:id/stop`：先调 `manager.stop`（忙则拒绝且不触碰绑定/pin）；成功后解除该空间所有窗口的 active/retained（失去 active 的窗口 epoch+1 并回安全选择页，`lastError.code='SPACE_STOPPED'`），释放相关租约并删除 pin。
- `unmount` 不自动释放绑定/租约；有绑定或 pin 时会以 `SPACE_IN_USE` 拒绝。
- 全局没有 `currentSpace`：不同窗口可同时绑定不同空间；一个窗口的切换不改变另一窗口的 active/epoch。

## 4. 本地认证与请求校验

1. 控制面启动时（或 `issueBootstrapUrl()`）生成一次性 bootstrap code（CSPRNG，32 字节 base64url；TTL 默认 120s），只出现在受控入口 URL 的 fragment：`http://127.0.0.1:<port>/#bootstrap=<code>`；`auto=1` 时再加 `&auto=1`。
2. 静态页读取并立即 `history.replaceState` 清除 fragment，同源 `POST /local/v1/control/session {code}` 换 Bearer access token（默认 8h，仅内存）。code 一次性且先消费再判过期；重放/过期/错误 → `401 CONTROL_UNAUTHORIZED`。换票不设置任何 Cookie。
   若直接打开控制页（无 fragment/sessionStorage），同源 `POST /local/v1/control/reenter {}` 在控制面回环范围内重新签发一个短时 Bearer 会话并优先进入 `space-main`；供任意本机浏览器/内嵌面板直连。该端点仍受精确 Host/Origin、非安全请求 Origin、Sec-Fetch-Site 与 JSON 校验约束，不返回 Cookie，也不改变一次性 code 的消费语义。
3. 除换票外所有 `/local/v1/*`（含 `health`）要求 `Authorization: Bearer <accessToken>`；令牌以 SHA-256 摘要存入内存 Map，`revokeAll()`/服务关闭即全部失效。
4. 每个请求校验精确 `Host: 127.0.0.1:<绑定端口>`（DNS rebinding 防护）。API 请求若带 `Origin` 必须精确等于控制面 origin；**非 GET/HEAD（POST）必须带精确同源 Origin**；`Sec-Fetch-Site` 若存在必须为 `same-origin`；带 `Upgrade` 一律 `426`。静态页允许无 Origin 的顶层导航（以便从官方 Host 手动返回），若带 Origin 也须同源。
5. 不返回任何 `Access-Control-Allow-*` 头；`OPTIONS` 不提供 CORS 预检（带 Bearer 时 `405`）。静态响应带 `Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; …; frame-ancestors 'none'`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`、`X-Content-Type-Options: nosniff`、`Cache-Control: no-store`。API 响应同样 `no-store` + 严格 CSP。
6. 请求体上限默认 16 KiB（`maxRequestBytes`）。`Content-Type` 必须 `application/json`（有请求体时）；仅 `windows` 注册与无参数 POST（start/stop/unmount/remount）允许空 body；非法/过大 → `400`/`413`。
7. 浏览器侧仅在控制面 origin 的 `sessionStorage` 保存 `{token, expiresAt, windowId}`（每标签页、关闭即清）；入口 URL 用 `credentials: 'omit'` 发请求，不携带/设置官方 Cookie。**同标签页刷新或从官方 Host 后退**可恢复管理界面并复用同一 windowId/epoch；**新标签页/新窗口**没有 bootstrap 时显示「需要从本机启动器重新进入」，由启动器 `issueBootstrapUrl()` 重新打开。`sessionStorage` 中持有管理令牌是本地 XSS/同源信任边界的一部分（CSP 限制同源脚本）；是否改为纯内存以牺牲刷新体验为代价由 lead/用户决定，当前按 lead 要求实现为 sessionStorage。
8. 真实官方 Host 登录由 `entry.url` 自身完成（如 native-base 的 `?token=` → 303 + `Set-Cookie`）；控制面不读取、不记录、不持久化任何官方 token/Cookie。

## 5. HTTP 端点（全部同源 `/local/v1`，JSON）

统一成功 `{ "ok": true, "value": ... }`；失败 `{ "ok": false, "error": { "code": "...", "message": "..." } }`，activate 失败额外带 `window`。响应状态：400 输入/ID、401 未授权、403 Origin/Host/跨站、404 不存在、405 方法、409 冲突（stale epoch/未挂载/最后挂载/占用/忙/已存在）、413 过大、502 启动/入口/停止/注册表失败、500 内部脱敏错误。

| 方法与路径 | 请求体 | 成功 `value` |
|---|---|---|
| `GET /`、`/control/app.js`、`/control/app.css` | — | 静态入口（仅 GET/HEAD） |
| `POST /local/v1/control/session` | `{code}` | `{accessToken, expiresAt}`（唯一不需要 Bearer 的 API） |
| `GET /local/v1/health` | — | `{service:'no996-space-control', version:1, time}` |
| `GET /local/v1/spaces` | — | `{spaces: SpaceView[]}` |
| `POST /local/v1/spaces` | `{label, id?}` | 201 `{space: SpaceView}` |
| `POST /local/v1/spaces/:id/start` | 空或 `{}` | `{space: SpaceView}` |
| `POST /local/v1/spaces/:id/stop` | 空或 `{}` | `{space: SpaceView}` |
| `POST /local/v1/spaces/:id/unmount` | 空或 `{}` | `{space: SpaceView}` |
| `POST /local/v1/spaces/:id/remount`（别名 `mount`） | 空或 `{}` | `{space: SpaceView}` |
| `POST /local/v1/spaces/:id/activate` | `{windowId, expectedEpoch, workspaceRef?, sessionId?}` | `{window, binding, entry:{url, expiresAt}}`；`entry.url` 只在此响应出现 |
| `POST /local/v1/windows` | `{windowId?}` 可空 | `{window: SpaceWindowView}` |
| `GET /local/v1/windows/:windowId` | — | `{window: SpaceWindowView}` |
| `POST /local/v1/windows/:windowId/binding` | `{epoch, workspaceRef?, sessionId?}` | `{window, binding}` |

`SpaceView = { summary: SpaceSummary, instance: SpaceInstanceInfo, windows: [{windowId, epoch, status:'active'|'retained', workspaceRef, sessionId}] }`。任何列表/详情/持久化/错误中都不含入口 URL、token、Cookie、绝对路径；注册表只存脱敏元数据（label/state/revision/时间/脱敏错误/mounted/loopbackHost）。

## 6. 静态页与 `auto=1` 首启直达

- 普通入口 `/#bootstrap=<code>`：换票后显示空间列表、状态、origin、活动任务/待审批计数与绑定窗口数；提供「进入空间/回到该空间」「仅启动」「停止」「解除挂载」「重新挂载」「新建空空间」。不自动跳转。
- 首启直达：launcher 打开 `control.bootstrapUrl + '&auto=1'`（或 `issueBootstrapUrl({auto:true}).url`）。换票后若存在已挂载空间：优先 `id === 'space-main'`，否则第一个 `mounted`；复用/注册窗口 → `POST /spaces/:id/activate`（`expectedEpoch = window.epoch`）→ 成功 `window.location.href = entry.url` 整页跳转；无挂载空间或失败则停在选择/安全选择页并显示脱敏错误，不循环重试。
- 选择空间成功后也是 `window.location.href = entry.url` 整页跳转（不 `window.open`、不 iframe、不 fetch 代理）。同标签页后退/刷新靠 sessionStorage 恢复管理界面；新标签页需 launcher 重签 bootstrap URL。
- 测试：`tests/local/control/control-page.test.ts` 在 Node `vm` + 最小 DOM/fetch/sessionStorage 桩中运行真实 `CONTROL_PAGE_JS`，对真实控制面 HTTP 服务器与 fake Host 验证 auto=1 优先 `space-main`、普通打开不跳转、刷新恢复、失败停安全选择页；**不是真实浏览器**。

## 7. 与官方 Host 启动器接线最小步骤（lead / adapter）

```ts
// 1) native 运行时工厂（server/workbench-app/adapter.ts 由 lead 编写）
const runtimeFactory: SpaceRuntimeFactory = {
  async start(request) {
    const host = await startOfficialHost({
      host: request.loopbackHost ?? '127.0.0.1', // 默认 same-host；port: 0 由系统分配独立 authority
      port: 0,
      // dshHome: request.dshHome, workspace: request.workspace, ... 按 native 实际参数名传入
    })
    return {
      endpoint: { host: host.host, port: host.port, origin: host.origin },
      pid: host.pid,
      startedAt: new Date().toISOString(),
      close: () => host.stop(), // 幂等；可传 graceMs
      issueEntry: () => ({ url: host.loginUrl, expiresAt: null }), // 含一次性 token；只留内存
    }
  },
}

// 2) 空间内核 + 活动状态注入（真实任务/审批来源）
const manager = createSpaceManager({ rootDir, runtimeFactory, activityProbe })
// 3) 控制面：显式端口；launcher 可省略（默认 manager.issueEntry），也可注入自己的 SpaceEntryLauncher
const control = await createControlServer({ manager, port: 40986 /* 或配置值 */ })
openInBrowser(control.issueBootstrapUrl({ auto: true }).url) // 首启直达；普通入口用 control.bootstrapUrl / issueBootstrapUrl()
// 4) 退出顺序
await control.close()   // 撤销令牌、释放控制面全部 active/retained/pin 租约、关闭监听与连接；不调用 manager.shutdown
await manager.shutdown() // 上层负责真正停止官方 Host 进程
```

`SpaceEntryLauncher.issueEntry(request: {spaceId, windowId, epoch, endpoint, pid})` 返回 `{url, expiresAt?}|Promise`；`url` 必须落在 `endpoint.origin`（官方 Host 自己的 origin），控制面会校验 origin 一致，不一致时 `502 CONTROL_ENTRY_FAILED` 并让窗口回安全选择页，不泄露 URL。native-base 的实例 `issueEntry` 如返回 `host.loginUrl`（query 带 token）可直接工作；控制面不限制 query/fragment，只要 origin 匹配且无 URL userinfo。

## 8. 测试证据（隔离模拟）

命令（项目内 Node）：

```bash
node_modules/node/bin/node.exe --experimental-strip-types --test \
  tests/local/spaces/space-manager.test.ts \
  tests/local/spaces/space-manager-extensions.test.ts \
  tests/local/control/control-plane.test.ts \
  tests/local/control/control-http.test.ts \
  tests/local/control/control-page.test.ts
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --pretty false
```

最近结果见 `.verify/p3-spaces/`：32 项全部通过（旧 11 项 + 扩展/平面/HTTP/页面 21 项），两份 tsc 无报错；明细见该目录 `summary.md` 与日志。

覆盖要点：临时根与 fake Host（无真实 DSH/模型）；旧 11 项兼容；loopback 默认同 host 不同端口 + per-space-ip 实验；挂载/解除挂载/重挂载、数据保留、最后挂载保护、目录与写锁校验；活动任务/待审批注入阻止自动回收、停止与卸挂，清除后 refresh 回收；显式 stop 幂等/启动中 abort/旧租约安全；双窗口独立绑定、同空间单飞启动、A→B→A 复用实例与保留引用、旧 epoch 拒绝、并发串行；B 启动失败回安全选择页且 A 继续运行可重连；stop 失效绑定、start pin；入口 origin 校验；HTTP Host/Origin/Bearer/Sec-Fetch-Site/CORS/请求体限制/无代理/WS 426/令牌一次性/静态 CSP/脱敏；server.close 释放租约由 manager 闲置回收且不关 manager；控制页 JS 的 auto=1/普通/刷新恢复/失败安全选择。

## 9. 未验项 / 风险（必须在真实环境完成，不得据本目录宣称通过）

1. **真实官方 Host 两空间联调（lead 已反馈通过，证据记在 lead 联调记录）**：lead 报告真实两官方 Host 的 A→B→A、same-host 不同端口、2 个 `dsh-auth` Cookie 共存、A 记忆私有隔离、关闭回收两进程与 E2E 21 项通过。此前 lead 实测 127.0.0.1→127.0.0.2 整页导航被官方 Host 403，是改用同一 `127.0.0.1` + 不同端口 authority 的依据。本目录的 32 项测试仍只用 fake Host/VM 桩，不替代该真实联调。
2. **真实浏览器 Cookie 隔离的剩余面**：lead 已确认真实 A/B 两空间各有 `dsh-auth` Cookie 共存且 A 记忆私有隔离；仍待按需核验同 hostname 17 个 authority 上限、同时退出/刷新/旧 Cookie 残留、localStorage/sessionStorage 按端口 origin 隔离、第三方/默认浏览器策略，以及更多空间的完整浏览器 UI 交互。
3. **控制面自身认证的真实浏览器行为**：CSP 下 `sessionStorage` 恢复、从官方 Host 返回控制页的后退缓存、跨站 Sec-Fetch-Site、Chrome 对 127.0.0.1 不同端口的 Private Network/CORS 策略（控制面不发 CORS 头，只允许同源 fetch）。
4. **官方 `host.loginUrl` 一次性 token 语义**：重复激活/同目标重签时能否复用同一 `loginUrl`，或需要原生层每次重签/重新登录；控制面目前每次 activate 都调用实例 `issueEntry`，若 token 已消费需 native adapter 负责重签。
5. **真实活动状态**：`activityProbe` 需接到官方 Host 的活跃任务/待审批真实状态；未接时默认为 0，只能防控制面层租约误回收，不能替代官方任务感知。
6. **迟到回包/断流**：测试只验证窗口/绑定 epoch 拒绝旧激活与旧 binding 更新；完整官方 Client 的晚包、订阅代次、重连抓取快照、断线重取状态、崩溃恢复需真实联调与 E2E。窗口绑定表仅在控制面内存，控制面重启后需重新从入口获取新窗口/新 epoch。
7. **真实浏览器 UI**：控制页未用真实 Chrome/键盘/窄屏/深浅色做交互与可访问性验收；`control-page.test.ts` 是 Node vm 桩，不是浏览器。
8. **进程/端口边界**：`port: 40986` 被占用时不静默换端口；固定入口复用身份与协议版本握手、已有官方 Host 进程崩溃/重启恢复、Windows 系统 sleep/多用户会话等未在本轮真实联调；`per-space-ip` 在 Windows 127/8 的真实可用性仅 native-base 初步证实 127.0.0.2 可监听/登录，未作为默认。
9. **控制面关闭顺序**：`server.close()` 只释放租约并不 `manager.shutdown()`；上层必须调用 `manager.shutdown()` 才会真正停 Host（测试验证了这一点）。若进程被强杀，依赖现有 SPACE-S1 stale lock 恢复，不保证官方 Host 立即退出。
10. **数据安全**：所有测试都是临时根与 fake；未用真实模型、账号、Cookie、迁移或个人数据；共享磁盘上用户/其他程序仍可读取空间目录，HOME 不是系统沙箱。
11. **`sessionStorage` 令牌**：按 lead 要求实现同标签页恢复；它把控制面 Bearer 放在标签页存储中（关闭标签清、限于控制面 origin）。若安全评审不接受，可去掉 sessionStorage 改为纯内存，代价是刷新/后退需 launcher 重签 bootstrap。
