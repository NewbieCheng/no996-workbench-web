# no996-workbench-business

不加班 AI 工作台 V3.0 的业务域官方 DSH Web Host 插件（P4 / task-6）。它把既有真实业务域服务接入当前空间官方 Web Host 的自有 `/local/v1` 路由；不建第二数据库、不重写存储逻辑、不代理官方 `/api` 聊天/WS、不恢复旧 SDK 执行链。

- 包名：`no996-workbench-business`，版本 `0.1.0`，ESM，`main: ./index.js`
- Host 契约：`inject = ['webServer', 'connection']`，`apply(ctx, config)` 通过 `ctx.webServer.register` 注册路由，`ctx.effect` 统一释放
- 兼容声明：`engines.dsh: ">=0.3.0-rc.4 <0.4.0-0"`，peer `@deepseek-ai/cordis ~4.2.1` / `@deepseek-ai/dsh 0.3.0-rc.4`
- 运行时 npm 依赖：无（构建使用仓库已有 `esbuild`，未改根 `package.json`/`package-lock.json`，未新增依赖）
- 官方 bundle 声明：`dsh.bundle.patch: ./cordis.patch.yml`；patch 行 `id: workbench-business`，`name: ./index.js`（相对 patch 文件解析）

## 1. 实际复用的既有模块

`src/host.js` 是薄适配层；构建产物 `index.js` 由现有 TypeScript 业务模块编译打包而来，不含手写复制的业务逻辑：

| 既有模块 | 复用内容 |
|---|---|
| `server/team/service.ts`、`server/team/store.ts`、`server/team/observer.ts`、`server/team/errors.ts` | `createTeamService` / `handleTeamRoute`，同一 `state.json` 存储、严格 schema、幂等/冲突与错误结构；不注入旧 runtime 回调 |
| `server/panels/service.ts`、`server/panels/store.ts`、`server/panels/routes.ts`、`server/panels/errors.ts` | `createPanelService` / `handlePanelRoute`，同一面板/工作记录存储、校验、备份与损坏 fail-closed 契约 |
| `server/deliverables/service.ts`、`server/deliverables/store.ts`、`server/deliverables/routes.ts` | `createDeliverableService` / `handleDeliverableRoute`，同一作品版本/审核/幂等存储与错误结构 |
| `server/business/routes.ts` | `createBusinessRouteHandler`，仅分发 system/capabilities/panels/team/deliverables；沿用请求体 64 KiB 上限、`application/json` 要求、无查询参数约定与共享错误体 |
| `server/business/capability-catalog.ts`、`server/business/system-overview.ts` | `buildCapabilityCatalog` / `readSystemOverview`，返回页面能力目录（均诚实标为预览）与官方 DSH Web 架构只读概览，不读取凭据或旧 SDK profile |
| `shared/*-contract.ts` | 既有严格 Zod schema 与 `ErrorBody` 形状 |

未修改任何旧 `server/**`、`shared/**`、根包清单或其他插件。

## 2. 路由清单（均挂在官方 `webServer` 上）

认证策略全部为官方默认 `required`：由官方 `connection` 服务执行 Host/Origin 栅栏与凭据校验；handler 在拿到官方 `peer` 时复核 owner，否则调用 `ctx.connection.admit(request)`。仅 `principal.kind === 'owner'` 且未 aborted 的实时 Peer 可通过；匿名 401，错误 Origin/Host/非 owner/已中止 403。不添加 CORS 放开、不绕过官方栅栏。

### 已真实接通

| 方法与路径 | 行为 |
|---|---|
| `GET /local/v1/capabilities/catalog`（POST 亦沿旧入口但需 JSON 请求体） | 返回能力目录（基于当前空间显式根的只读 overview + 仓库页面注册表） |
| `GET /local/v1/system/overview` | 返回只读系统概览（产品、版本、订阅配置状态、插件清单摘要） |
| `POST /local/v1/panels/snapshot`、`/save`、`/pin`、`/archive`、`/duplicate`、`/delete`、`/proposal-from-text`、`/work/create`、`/work/update`、`/work/handoff`、`/work/receive`、`/work/list`、`/work/get`、`/work/archive`、`/activity` | 真实面板与工作记录读写/修订/归档，持久化到 `<root>/workbench/panels/state.json`（含旧存储的备份/损坏文件契约） |
| `POST /local/v1/deliverables/list`、`/create`、`/revise`、`/review` | 真实作品列表/创建/修订/审核与幂等回执，持久化到 `<root>/workbench/deliverables/state.json` |
| `POST /local/v1/team/note`、`/messages`、`/snapshot`、`/plan/list`、`/plan/create` | 真实工作群备注、消息读取、本地快照、方案列表/草案创建；持久化到 `<root>/workbench/team/state.json` |

### 已挂载但诚实返回未接通（依赖旧执行链，未恢复）

| 路径 | 实际行为 |
|---|---|
| `POST /local/v1/team/send` | 因未注入 `submitTurn`，Team service 返回 `503 RUNTIME_FAILED`“尚未接入向总管发送的通道，消息未发送。”；不写消息、不写假回执 |
| `POST /local/v1/team/plan/confirm` | 因未注入 `submitTurn`，返回 `503 STORAGE_UNAVAILABLE`“当前未连接可执行的主会话通道，方案保留为草案”；方案保持 `draft`、不推进修订、不写派发回执 |
| `POST /local/v1/team/snapshot` | 仍可读取已持久化的本地消息；`native.observed=false`、`members=[]`、`capabilities.sendToLead=false`、`observeTree/readBoard/readActivity=false`、`setMode=false`，不伪造原生团队观察数据 |

### 未挂载（有意不接入）

- `/local/v1/conversations*`、`/local/v1/conversation-list`、`/local/v1/conversation-transcript`、`/local/v1/models*`：依赖旧 `WorkbenchPort`/`runtime` 会话与模型执行器，官方 `/api` 才是会话/聊天权威入口。
- `/local/v1/memory*`、`/local/v1/brain*`：由独立 `no996-workbench-memory` 插件负责，本插件不重复实现，也不注册宽泛的 `/local/v1` 前缀以免抢占其他插件。
- 原生团队观察回调（旧 `onNativeNotification`）、WebSocket 转发、SDK 桥、任何模型调用：均未恢复、未新增。
- 只注册 5 个精确前缀：`/local/v1/team`、`/local/v1/panels`、`/local/v1/deliverables`、`/local/v1/capabilities`、`/local/v1/system`。其他 `/local/v1/*` 不归本插件所有。

错误结构统一为 `{ error: { code, message, action } }`，使用共享 `ERROR_CODES`/`ACTIONS` 枚举（例如 `INVALID_INPUT`、`NOT_FOUND`、`INPUT_TOO_LARGE`、`STORAGE_UNAVAILABLE`、`RUNTIME_FAILED`、`LOCAL_AUTH_REQUIRED`、`ORIGIN_DENIED`）。请求体超过 64 KiB 返回 `413 INPUT_TOO_LARGE`；非 JSON/缺 `content-type: application/json` 返回 `400 INVALID_INPUT`；带查询参数返回 `400 INVALID_INPUT`；严格 schema 校验沿用旧领域 handler。

## 3. 数据根与隔离边界

**必须显式注入专用数据根**，优先级：

1. 插件行配置 `config.dataRoot`（字符串，可选，测试或显式 overlay 用）
2. 进程环境变量 `NO996_WORKBENCH_DATA_ROOT`（空间 Host 启动器注入，推荐）

没有出现上述显式值时返回 `DATA_ROOT_UNCONFIGURED`，**不回落** `WORKBENCH_DATA_ROOT`、`APPDATA`、`~/.dsh`、用户主目录、桌面或任何扫描逻辑。校验规则（在创建任何业务服务之前完成）：

- 必须是绝对路径；经 `realpath`/最近存在祖先规范化，防止符号链接/联接点绕过
- 不能是盘根/文件系统根
- 不能等于用户主目录 `homedir()`，也不能是主目录的祖先（如 `C:\Users`）；允许显式给出的独立子目录（如应用数据目录下的空间私有根）
- 不能等于当前 `DSH_HOME`
- 已存在时必须是目录（不是文件）

校验失败或未配置时，插件仍以官方 `required` 认证挂载路由，但所有业务请求在 owner 认证通过后返回 `503 STORAGE_UNAVAILABLE`（`action: 'setup'`，提示注入 `NO996_WORKBENCH_DATA_ROOT`），不构造服务、不读不写磁盘。

隔离边界：

- 仅写当前注入根下 `<root>/workbench/panels/`、`<root>/workbench/deliverables/`、`<root>/workbench/team/`；不建全局第二数据库
- `system/overview` / `capabilities/catalog` 只读当前根下 `subscription.json` 与 `dsh-home/profiles/{sdk,web}`，`dshHome = <root>/dsh-home`
- 两个空间各自进程、各自 `DSH_HOME`、各自 `NO996_WORKBENCH_DATA_ROOT`；同一根内的业务身份沿用旧本地工作台的 `principalId=local-owner`、`workspaceId=local-workbench`，因此已有持久文件的 actor/scope 兼容
- 不读取桌面密钥/Cookie/会话，不调用模型；测试与实机验证全部使用临时 `DSH_HOME` 与临时工作根

## 4. 启动、停用与回退

### 构建

```text
node plugins/workbench-business/scripts/build.mjs
```

将 `src/host.js` 与现有 `server/**` TS 模块编译为自包含 ESM `index.js`（仅 Node 内置模块保持 external，`zod` 等一并打入，无运行时 npm 依赖）。修改 `src/host.js` 后需重新构建；构建脚本会检查关键既有 handler 标记与导出是否齐全。

### 启动（官方 CLI / 临时或空间 Host）

launcher 需为该空间进程注入：

- `DSH_HOME=<该空间私有 dsh-home>`
- `NO996_WORKBENCH_DATA_ROOT=<该空间私有 workbench 数据根>`

全局 `--patch` 必须放在 `--profile web` 前并使用绝对路径；overlay 配置可用 `.verify/lead-p1/config.patch.yml` 抑制引导：

```text
dsh --patch <repo>/.verify/lead-p1/config.patch.yml \
    --patch <repo>/plugins/workbench-business/cordis.patch.yml \
    --profile web --no-open --host 127.0.0.1 --port 0
```

`cordis.patch.yml` 内 `name: ./index.js` 以该 patch 文件所在目录解析；因此既可直接作为 `--patch` overlay 就地加载，也可作为 bundle 层安装。登录请使用官方启动输出的一次性入口；启动 URL 含凭据，禁止打印/落盘/写入日志。

### 停用与回退

- 临时停用：去掉该 `--patch` 参数，或在更高层 overlay 将该行 `disabled: true`
- 已作为 bundle 安装：从对应 profile 移除 `no996-workbench-business`（仅操作该测试/空间 profile，不动日常 profile）
- 停用由单个 `ctx.effect` 清理器完成：逐个调用 `webServer.register` 返回的 disposer 移除本插件全部路由，再关闭 runtime（释放服务引用并标记 closed；旧服务无定时器/后台句柄，无需额外异步关闭）。卸载后即使捕获的旧 handler 被直接调用也返回 `503 RUNTIME_FAILED`；部分注册失败会回滚已注册路由并关闭 runtime
- 回退不改动、不迁移、不删除任何业务数据；重新加载或换回旧本地服务仍读取同一套 `<root>/workbench/...` 文件。若只需撤销本插件，移除 overlay/行即可，业务数据保留
- 不修改根 `package.json`/`package-lock.json`，不需要卸载依赖

## 5. 测试与实机证据

离线单元/HTTP 测试（临时根；不调用模型、不碰真实用户目录）：

```text
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-business/business-host.test.mjs
```

覆盖 6 组测试：数据根校验与 fail-closed、仅注册 5 个自有前缀/官方 `auth: 'required'`/部分注册回滚/卸载后 503、owner 真实 HTTP 读写面板/作品/团队持久化与重启回读、双空间根隔离、团队未接 send/confirm 的诚实 503 与不落假数据、匿名/跨源/非 owner/aborted 拒绝、错误结构与 64 KiB、面板/作品/团队损坏文件不覆盖且按旧契约失败。

官方 CLI 实机（临时 `DSH_HOME` + 临时 `NO996_WORKBENCH_DATA_ROOT`，`--patch` 绝对路径，不落启动 URL/凭据）：

```text
node_modules/node/bin/node.exe .verify/p4-business/verify-live.mjs
```

脚本输出与证据见 `.verify/p4-business/live-summary.json`（26 项检查全通过）、`live-stdout-redacted.log`、`live-stderr-redacted.log`。实机已验证：官方 CLI rc.4 实际加载插件；匿名 capabilities/团队写入 401；cookie owner 跨源、`sec-fetch-site: cross-site`、错误 Host 均 403；登录后 capabilities/system/panels/proposal/save/deliverables create/list/team note/messages/snapshot/plan create 真实 200 且落盘到注入根；team send 503 `RUNTIME_FAILED`、plan confirm 503 `STORAGE_UNAVAILABLE` 且方案保持 draft、无假消息/回执落盘。临时 DSH_HOME、cookie、启动 URL 与临时状态在脚本结束时清理，日志仅保留脱敏行。

## 6. 已知限制与待接线项

- 团队原生观察、发给总管、方案确认派发需要官方执行器/新会话适配层；本任务明确不恢复旧 `runtime.submitTurn`/`getNativeSession`，因此这些能力保持诚实未接通，待后续专项设计接入官方能力后再启用。
- `system/overview` 使用 `server/business/system-overview.ts`，其仓库根由模块 `import.meta.url` 上两级推导；构建产物放在 `plugins/workbench-business/index.js` 正是为了就地加载时保持仓库根正确。若未来把该包复制到其他目录作为独立安装包运行，`team/panels/deliverables` 业务路由不受影响，但概览中的 DSH 版本可能降级为 `null`；正式分发前应改为显式注入仓库/应用根。
- capabilities 的 `teamObservedReady=false` 仅表示本接口尚未验证真实原生团队运行；原生团队由官方 Host 负责，实际观察状态以 `team/snapshot` 的 `native.observed=false` 为准。
- `team/plan/create` 沿旧 Team service 先更新内存状态再写盘；写盘失败依赖旧模块的存储失败契约，本插件未改其事务语义。
- 未执行把本插件持久化 `dsh plugin add` 进 profile 的安装/卸载演练（避免网络与无关 profile 改动）；已通过 `--patch` 官方实机加载、单元卸载/disposer 与官方 bundle 清单校验覆盖。若 lead 采用 bundle 安装流程，建议先在临时 profile 复验。
