# 多空间最小控制面（server/control）

本目录是本地多空间启动层：只做**受控入口、静态加载页与 `/local/v1` 空间管理**。浏览器整页跳转到目标空间官方 Host 自己的认证入口，由官方 Host 完成登录、Cookie 与 `/api`/WebSocket；控制面不反向代理任何官方请求、不建第二 WebSocket、不嵌套 iframe、不改官方 Cookie/Origin/授权逻辑、不发 CORS 头。`/api/*` 返回 `404`，`Upgrade` 返回 `426`。控制面认证与官方登录态完全独立，全部令牌仅在内存。

> 双 Host 联调曾验证 A→B→A、同主机不同端口的认证 Cookie 共存、私有记忆隔离与进程回收。本目录的隔离测试不覆盖真实 Chrome 导航、Cookie 和界面行为。

## 边界与关键约束

- 只监听 `127.0.0.1` 的显式端口：候选 `40986`（调用方显式传入；端口占用时不静默换端口），`0` 仅测试用。只提供 `/`、`/index.html`、`/control/app.js`、`/control/app.css` 与 `/local/v1/*`。
- 每空间独立私有目录 `<root>/spaces/<id>/{dsh-home,workspace,workbench,state}`。`SpaceSummary`/`SpaceView` 只含脱敏字段（id、label、state、revision、时间、脱敏错误、`mounted`、`loopbackHost`、`disabledPlugins`、合并的运行实例状态、窗口关联），不含绝对路径、令牌、入口 URL、Cookie 或目录清单。
- 默认 `loopbackHostMode: 'same-host'`：所有空间统一 `127.0.0.1`，用不同端口区分 authority/origin（`port: 0` 由系统分配）。依据：控制面 `127.0.0.1:<control-port>` 整页导航到 `127.0.0.2:<host-port>` 会被官方信任栅栏以 `403` 拒绝；官方 token auth 支持同 hostname 不同 port 的 authority，Cookie 按 authority 命名（同 hostname 上限 17 个），浏览器存储按 origin（含 port）隔离。旧注册表里的 `127.0.0.2…` 在默认模式启动时迁移为 `127.0.0.1`。
- `loopbackHostMode: 'per-space-ip'` 仅作显式实验：分配 `127.0.0.2、127.0.0.3…`（跳过 `127.0.0.1`），解除挂载仍保留地址、不把旧地址分给新空间；真实浏览器从控制面跳转是否被官方信任栅栏接受**未验证**，默认不用。

## 目录与职责

| 文件 | 职责 |
|---|---|
| `server/spaces/index.ts` | SPACE-S1 内核：原子注册表/锁/租约/单飞启动/闲置回收；扩展挂载、解除挂载、显式 stop、活动探测 fail-closed、refresh、脱敏 inspect、loopback 分配与迁移、按空间插件策略持久化、启动请求携带 `disabledPlugins`。 |
| `server/spaces/loopback.ts` | 回环地址纯函数：默认 `same-host` 用 `127.0.0.1`；`per-space-ip` 候选 `127.0.0.2…`。 |
| `server/control/auth.ts` | 一次性 bootstrap code（默认 TTL 120s）→ 内存 Bearer access token（默认 8h）；SHA-256 摘要作 key，先消费再判过期。 |
| `server/control/entry.ts` | 端点与入口校验：endpoint 必须是合法 loopback HTTP origin；入口 URL 必须与目标实例 origin 完全一致、`http`、无 userinfo、≤4096 字符，允许 query/fragment 携带官方 token；错误不回显 URL。 |
| `server/control/bindings.ts` | 纯窗口绑定表：每窗口 `epoch/status/active/retained`；切走保留租约，回切换新 epoch，失败进 `safe-selection` 并保留旧 active。 |
| `server/control/plane.ts` | 注入 `SpaceManager` 与可选 `SpaceEntryLauncher` 的控制面纯逻辑：变更操作串行、start pin、窗口注册/激活/回切/绑定更新/停止/插件策略，`dispose()` 只释放控制面租约。 |
| `server/control/server.ts` | `createControlServer(options)`：显式端口、静态资源、`/local/v1` 路由、严格 Host/Origin/Bearer 校验、安全头、无 CORS、请求体限制、拒绝升级、幂等 close。 |
| `server/control/page.ts` | 自包含加载页（仅同源脚本/样式，无内联脚本、无外部资源）：换票/重入 → 选默认空间 → activate → 整页跳转。 |
| `server/control/index.ts` | 公共导出：`createControlServer`、`createSpaceControlPlane`、`createControlAuth`、入口/绑定/回环纯函数、页面常量。 |
| `shared/space-contract.ts` | 共享契约：空间视图、窗口绑定、入口 DTO、错误码、`WORKBENCH_PLUGIN_POLICY_IDS` 与插件策略校验。 |

## 空间与窗口语义

- `unmount(id)`：保留目录与数据；保护最后一个挂载（`SPACE_LAST_MOUNT`）；有活动任务/待审批 → `SPACE_BUSY`，实例运行/启动/关闭中或有租约 → `SPACE_IN_USE`；成功后 `mounted=false, state=stopped`，旧版注册表字段兼容。
- `mount/remount(id)`：目录必须真实存在且位于 `<root>/spaces/<id>`，`dsh-home/workspace/workbench/state` 须为真实目录且非符号链接，写锁活跃 → `SPACE_LOCKED`；只恢复挂载，不自动启动实例。
- `stop(id)`：显式操作；忙则拒绝且不触碰绑定/pin；启动中会 abort 并关闭迟到实例；关闭失败置 `error`（`SPACE_STOP_FAILED`）；幂等；使控制面旧租约失效。
- `refresh(id?)` 与 `activityProbe`：释放最后一个租约时若探测显示 `activeTasks>0` 或 `pendingApprovals>0` 则保持 `ready`；探测抛错按忙处理（fail-closed）。`inspect` 返回 `running/starting/endpoint/pid/startedAt/leaseCount/activity/retainReasons`。
- 插件策略：`updatePluginPolicy` 按空间原子持久化，接受 canonical id 或 `@no996/workbench-*` 别名并归一化去重；仅影响下次启动，不热卸载/不自动重启，运行或启动中返回 `restartRequired:true`。全局 `disabledPlugins/disableAllPlugins` 仍优先于空间策略。
- 窗口表只在控制面内存中（重启清空）：`POST /local/v1/windows` 注册（`windowId` 可省略，格式 `^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$`，自动生成 `win-<uuid>`），幂等。
- `activate` 必须带当前 `expectedEpoch`，否则 `409 CONTROL_STALE_EPOCH` 且无副作用：新目标或首次激活获取租约并签发入口，旧 active 移入 `retained`；已绑定同一目标且实例可用时幂等（不重启、不加 epoch，仅重签入口/更新引用）；回切 `retained` 复用同一实例、租约与引用但换新 epoch；失败时窗口回 `safe-selection`（`active=null, epoch+1`、脱敏 `lastError`），旧实例继续运行并保留，可显式重新激活。同窗口/跨窗口变更串行化，同空间并发启动合并。
- `binding` 更新只允许当前 active 且 epoch 匹配；`undefined` 保留旧值、`null` 清空、非空字符串 trim 后 ≤200 字符且无控制字符。
- `start` 显式启动并持有控制面 pin 租约直到 `stop`，不因闲置 TTL 自动回收；`stop` 成功解除该空间窗口的 active/retained（失去 active 的窗口 epoch+1 并回安全选择页，`lastError.code='SPACE_STOPPED'`）并释放 pin；`unmount` 不自动释放绑定/租约。没有进程级 `currentSpace`，不同窗口可绑定不同空间。

## 控制页、认证与传输安全

- 入口 URL 为 `http://127.0.0.1:<port>/#bootstrap=<一次性码>`（`issueBootstrapUrl({ auto: true })` 仍会追加 `&auto=1`；`#space=<id>` 可指定已挂载目标）。页面读取 hash 后立即 `history.replaceState` 清除 fragment，再用同源 `POST /local/v1/control/session {code}` 换 Bearer token（默认 8h，仅内存），把 `{token, expiresAt, windowId}` 存入本标签页 `sessionStorage`（key `no996.control.session.v1`）。不设置/读取官方 Cookie；`credentials` 同源且不携带官方凭据。
- 当前加载页为 **loader-only 自动进入**：换票后（若无 token 或换票返回 `401 CONTROL_UNAUTHORIZED` 则调用 `POST /local/v1/control/reenter` 重新取得内存会话；重入亦受 Host/Origin/`Sec-Fetch-Site`/同源 JSON POST 约束，不发 Cookie）确保窗口存在，按 `#space=<id>`（须已挂载）→ 已挂载的 `space-main` → 首个已挂载空间选目标，调用 `activate` 后 `window.location.replace(entry.url)` 整页跳转。无可用空间或失败时停在控制页错误卡片并显示“重新进入”，不循环重试。`auto=1` 参数当前不改变页面分支（始终自动进入）；已无旧版选择面板/插件策略 UI。
- 服务端 `GET /` 且 `Accept` 含 `text/html` 时也会尝试直接选择默认已挂载空间（`space-main` 优先），服务端注册窗口并 `activate` 成功则 `302 Location: entry.url`；失败或无空间时回退发送加载页 HTML（CSP 同上）。
- 除 `POST /local/v1/control/session` 与 `POST /local/v1/control/reenter` 外，所有 `/local/v1/*`（含 `health`）必须带 `Authorization: Bearer`。bootstrap code 一次性且先消费再判过期；重放/过期/错误 → `401 CONTROL_UNAUTHORIZED`；换票与重入都不设 Cookie。
- 传输校验：请求 `Host` 必须精确等于 `127.0.0.1:<绑定端口>`；API 若带 `Origin` 必须精确同源，非 GET/HEAD 必须带精确同源 `Origin`；若带 `Sec-Fetch-Site` 必须为 `same-origin`；带 `Upgrade` → `426`；不返回任何 `Access-Control-Allow-*`，不提供 CORS 预检。静态响应带 `Content-Security-Policy`（`default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`）等安全头；API 响应使用严格 CSP；全部 `Cache-Control: no-store`、`Referrer-Policy: no-referrer`、`X-Frame-Options: DENY`、`X-Content-Type-Options: nosniff`。
- 请求体上限默认 16 KiB（`maxRequestBytes` 最低 256）；有请求体时必须 `application/json`；`session/activate/binding/plugin-policy` 必须 JSON 对象，`windows/start/stop/unmount/remount/reenter` 允许空 body。成功统一 `{ok:true,value}`，失败统一 `{ok:false,error:{code,message}}`（activate 失败额外带 `window`）。状态码：400 输入/ID/非法 JSON，401 未授权，403 Origin/Host/跨站，404 不存在，405 方法，409 冲突（stale epoch/未挂载/最后挂载/占用/忙/已存在/目录无效），413 过大，502 启动/入口/停止/注册表失败，500 脱敏内部错误。
- 入口由运行实例的 `issueEntry` 或注入的 `SpaceEntryLauncher.issueEntry({spaceId,windowId,epoch,endpoint,pid})` 签发；控制面校验 URL 必须落在该实例 origin，失败返回 `502 CONTROL_ENTRY_FAILED` 并让窗口进安全页，不回显 URL。入口 URL 只在 `activate` 响应出现，不写日志/磁盘/列表。native-base 当前 `host.loginUrl` 为 `?token=` 形式可直接适配。

## HTTP 接口（`/local/v1`，JSON）

| 方法与路径 | 请求体 | 成功 `value` |
|---|---|---|
| `GET /`、`/index.html`、`/control/app.js`、`/control/app.css` | — | 静态加载资源（仅 GET/HEAD；`GET /` HTML 导航可能 302 到默认空间入口） |
| `POST /control/session` | `{code}` | `{accessToken, expiresAt}`（唯一不需要 Bearer 的换票入口） |
| `POST /control/reenter` | 空或 `{}` | `{accessToken, expiresAt}`（同源 JSON POST，返回新内存令牌） |
| `GET /health` | — | `{service:'no996-space-control', version:1, time}` |
| `GET /spaces` | — | `{spaces: SpaceView[]}`（先 refresh） |
| `POST /spaces` | `{label, id?}` | 201 `{space: SpaceView}` |
| `POST /spaces/:id/start\|stop\|unmount\|remount\|mount` | 空或 `{}` | `{space: SpaceView}`（`mount` 为 `remount` 别名） |
| `POST /spaces/:id/activate` | `{windowId, expectedEpoch, workspaceRef?, sessionId?}` | `{window, binding, entry:{url, expiresAt}}` |
| `POST /spaces/:id/plugin-policy` | 仅 `{disabledPlugins: string[]}` | `{space, disabledPlugins, restartRequired}` |
| `POST /windows` | 空或 `{windowId?}` | `{window: SpaceWindowView}` |
| `GET /windows/:windowId` | — | `{window: SpaceWindowView}` |
| `POST /windows/:windowId/binding` | `{epoch, workspaceRef?, sessionId?}` | `{window, binding}` |

`SpaceView = { summary: SpaceSummary, instance: SpaceInstanceInfo, windows: [{windowId, epoch, status:'active'|'retained', workspaceRef, sessionId}] }`。

## 最小接线

```ts
const runtimeFactory: SpaceRuntimeFactory = {
  async start(request) {
    const host = await startOfficialHost({
      host: request.loopbackHost ?? '127.0.0.1', // 默认 same-host；port: 0 分配独立 authority
      port: 0,
      // dshHome / workspace 等按 native 实际参数传入
    })
    return {
      endpoint: { host: host.host, port: host.port, origin: host.origin },
      pid: host.pid,
      startedAt: new Date().toISOString(),
      close: () => host.stop(), // 幂等
      issueEntry: () => ({ url: host.loginUrl, expiresAt: null }), // 仅内存
    }
  },
}
const manager = createSpaceManager({ rootDir, runtimeFactory, activityProbe })
const control = await createControlServer({ manager, port: 40986 })
openInBrowser(control.issueBootstrapUrl().url) // 或 issueBootstrapUrl({ auto: true }).url
// 退出顺序：先撤销控制面令牌/租约，再关闭空间实例
await control.close()   // 不调用 manager.shutdown()
await manager.shutdown()
```

## 测试与未验

测试使用临时根、fake Host 与 Node `vm` 桩（**不是真实浏览器**），命令：

```bash
node_modules/node/bin/node.exe --experimental-strip-types --test \
  tests/local/spaces/space-manager.test.ts \
  tests/local/spaces/space-manager-extensions.test.ts \
  tests/local/spaces/process-lock-identity.test.ts \
  tests/local/control/control-plane.test.ts \
  tests/local/control/control-http.test.ts \
  tests/local/control/control-page.test.ts
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --pretty false
```

- 插件策略、重新进入、直连 302 和加载页均需重新验证，不沿用旧选择页的验收结果。
- `tests/local/control/control-page.test.ts` 仍断言旧版选择页/插件策略面板 DOM，与当前 `page.ts` 的 loader-only 实现不一致；测试同步前不得用该文件宣称当前控制页 UI 通过。
- 隔离测试已覆盖（按现有测试文件）：租约/单飞/回收/目录与写锁校验、显式 stop 与启动中 abort、插件策略持久化与重启生效、窗口 epoch/保留绑定/失败安全页、入口 origin 校验、HTTP 认证/CORS/Host/Origin/Sec-Fetch-Site/请求体/CSP/无代理、模板页/策略面板（旧 UI 断言）、进程锁身份复用防护。
- **未验/风险**：真实 Chrome 同 host 不同端口的 Cookie/authority 隔离（含 17 authority 上限、旧 Cookie 残留、localStorage/sessionStorage 按端口隔离、后退缓存与 `Sec-Fetch-Site`）；`per-space-ip` 的真实浏览器导航；官方 `host.loginUrl` 在重复激活时的 token 一次性/重签语义；`activityProbe` 接入真实任务与待审批；完整迟到回包/断流/重连；真实 UI/窄屏/可访问性；端口占用、休眠、崩溃重启与强杀后的 stale lock 恢复；`sessionStorage` 持有控制面 Bearer 的本地同源 XSS 风险（关闭标签页清除；若不可接受可改纯内存，代价是刷新/后退需重新获取会话）；共享磁盘上空间目录不是系统沙箱。
