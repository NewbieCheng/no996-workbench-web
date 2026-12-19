# P4 探针记录｜我的记忆官方 DSH Web Host + Client 插件（task-5）

- 日期：2026-12-19
- 范围：`plugins/workbench-memory/**`（包名 `no996-workbench-memory@0.1.0`）、`tests/local/workbench-memory-native/**`、本文件、`.verify/p4-memory/**`。
- 目标运行时：`@deepseek-ai/dsh@0.3.0-rc.4`（项目根 `node_modules`），Node `v24.22.3`（`node_modules/node/bin/node.exe`），Chrome headless + `playwright-core`。
- 未修改：根 `package.json` / `package-lock.json`、`server/**`、`shared/**`、其他插件、DSH 安装本体或用户真实 profile/MyBrain。未调用真实模型。
- 结论：**官方 Web Host 真实路由读写、权限拒绝、重启持久化、卸载不删数据、浏览器实机加载与交互均已验证**；每轮对话注入/召回执行链**未接入**，详见末节。

## 1. 真实复用了什么（没有建第二记忆库）

Host 半 `src/host.js` 是薄传输适配，直接导入现有源码并编译为 `lib/host.js`（构建时用 esbuild 打包，`node:*` 外置；只读/写入逻辑全部来自既有模块）：

- `server/brain/index.ts` → `createBrainService`：以 `rootDir = 注入数据根`、`principalId = 'local-owner'`（沿用既有 MyBrain 正式库身份，才能打开 `state.json`/`ownerPrincipalId`）、`searchIndexPath = <root>/workbench/brain/search-index.sqlite`（沿用既有业务数据布局）构造**同一个** MyBrain 服务。不新建库、不复制文档。
- `server/brain/routes.ts` → `handleBrainRoute`：`/api/workbench-memory/brain/<action>` 逐请求透传到现有 `/brain/<action>`，校验、乐观并发（`expectedRevision`+`expectedHash`）、提案审核、活动记录、错误码全部沿用。
- `server/memory-engine/index.ts` → `createMemoryEngine({ rootDir, brain })` + `handleMemoryRoute`：`/api/workbench-memory/engine/<action>` 透传到现有 `/memory/<action>`；设置/绑定/traces 仍写入 `<root>/workbench/memory-engine/state.json`，不另存一套。
- 现有 `shared/brain-contract.ts`、`shared/memory-engine-contract.ts` 随服务编译进 Host 产物，无新合同。

**数据归属**：`<dataRoot>/MyBrain/`（正式库，唯一写入者）与 `<dataRoot>/workbench/memory-engine/state.json`（引擎状态，不含正式正文库）。搜索索引是可重建缓存，私有文档不进入 FTS 索引。未读取/写入任何真实用户 MyBrain 或 HOME；所有运行均使用临时数据根。

**单写边界**：同一数据根同一时刻只允许一个写记忆的 Host 进程。官方 Web Host 加载本插件后，不应同时运行旧的 `/local/v1` 本地服务去写同一个根（两者各有内存状态，可能互相覆盖）。本轮未改旧服务，也未启动旧服务与官方 Host 并发写同一根。

## 2. 路由、认证与数据根

命名空间 `/api/workbench-memory`（官方受信同源 `/api`，不与旧 `/local/v1` 冲突）：

| 路由 | 透传/作用 |
|---|---|
| `GET /api/workbench-memory/meta` | 插件与连接状态：`configured`、`dataRoot`、`rootSource`、`rootError`、`principalId`、`nativeTurnInjection:false`、`crossHomeSharing:false` |
| `/api/workbench-memory/brain/*` | `handleBrainRoute` → `/brain/*`（`status`、`snapshot`、`document/save`、`search`、`history`、`proposal/create`、`proposal/review`、`archive`、`restore`、`delete-preview`、`delete-confirm`、`entity`、`settings`、`context-preview`、`activity` 等） |
| `/api/workbench-memory/engine/*` | `handleMemoryRoute` → `/memory/*`（`status`、`overview`、`settings`、`binding/get`、`binding/set`、`traces`、`review`） |

**认证与栅栏**（依据同版 `dsh-host-webserver`、`dsh-client-connection` 源码与实际运行）：

- 通过 `ctx.webServer.register({ kind:'prefix', path:'/api/workbench-memory', auth:'required', handler })` 注册（`inject = ['webServer','connection']`）。
- 官方 `webServer.authorize` 调用 `connection` 的 `webserver/authorize`：先做受信 Host/同源 Origin 栅栏（跨源 → 403），再对 `auth:'required'` 走官方凭据认证（无/错凭据 → 401）。
- 插件处理器在 `peer` 缺失时回退 `ctx.connection.admit(request)` 并返回其 `rejection`；随后再次检查 `peer.principal.kind === 'owner'` 且 `peer.signal` 未中止，否则 403。
- 请求体仅 JSON、上限 64 KiB（超限 413），响应 `cache-control: no-store`、`nosniff`；不回显请求体/凭据/堆栈。
- 路由与引擎定时器经 `ctx.effect` 注册/释放；卸载后路由 404/不返回插件 JSON。

**数据根解析**（见 `plugins/workbench-memory/README.md`）：`config.dataRoot` > `WORKBENCH_MEMORY_DATA_ROOT` > `WORKBENCH_DATA_ROOT`；全部缺省 → 不访问文件系统，`/meta` 返回 `configured:false`，数据路由 `503 DATA_ROOT_UNCONFIGURED`。拒绝相对路径、盘符根、`homedir()`、`DSH_HOME` 相同路径。测试均以环境变量注入临时根。

## 3. Client 原生集成（无 iframe / 无外部壳 / 不自动落座）

- 仅注册 `sidebar.panellist`（`id='no996.workbench-memory'`，标签「我的记忆」，自有 SVG 图标，`order=40`）与 `main`（同 key `no996.workbench-memory`）两个增量槽位；不替换官方区域、不调用 `selectPanel`。浏览器实测首屏落地时记忆面板**未**自动选中，点击侧栏入口后才出现。
- 样式以带 `data-plugin="no996-workbench-memory"` 的 `<style>` 挂载，`ctx.effect` disposer 卸载移除；槽位经 `ctx.effect` + `ctx.slots.inject` 注册，停用释放。
- 面板全部数据来自上述 Host 认证路由，无样例数据：
  - 当前数据根（绝对路径、注入来源、正式库身份）；MyBrain 状态/计数/索引；Memory Engine 状态（版本、设置 revision、心跳/召回是否生效、错误码）；显著“如实说明”条。
  - 记忆条目列表、范围/状态筛选、服务端搜索、详情、来源、版本历史；新建、编辑/改作用域（`document/save` + CAS）；提案接受/拒绝（`proposal/review`，含冲突时“保留双方/覆盖当前目标”）；召回 traces 只读列表与会话绑定只读查询。
  - 仅用 `react` / `react/jsx-runtime` 官方共享模块；`lib/client.js` 以 `window.__ModuleLoader__.load({ id:'no996-workbench-memory', factory })` 包装，产物 114 KiB。
- 未注册对话输入区入口（`conversation.input.right` 未用）；面板无模型上下文注入开关，不假装已接入。

## 4. 测试证据（全部临时根，不调用真实模型）

最终复跑命令与结果：

| 测试 | 命令（在仓库根） | 结果 |
|---|---|---|
| Host 适配/路由单元测试 | `node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/host-adapter.test.mjs` | **3/3 通过**（0.4s）：`resolveDataRoot` 优先级与 fail-closed（未配置/相对/主目录/盘符根/DSH_HOME）；构建产物 `lib/host.js` 真实 `node:http` 下匿名 401、guest/中止 Peer 403、`connection.admit` 回退、真实 save/search/history/作用域 CAS/冲突 409/提案接受拒绝/engine 只读；坏 JSON 400、超 64 KiB 413、未知路由 404；卸载后路由释放且 MyBrain 字节不变；重挂载读到同一持久化文档；未配置数据根 503 且不创建目录 |
| 官方 Web Host 集成测试 | `node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/official-host.integration.mjs` | **1/1 通过**（~16s）：`server/native` 启动真实 DSH `0.3.0-rc.4` Web Host，临时 `DSH_HOME`、临时工作区、临时数据根、port 0；`dsh plugin --profile web add/remove` 官方安装/卸载；匿名 GET/POST 均被拒；有效 Cookie + 外源 Origin → 403；owner 200。读取种子文档/搜索/真实新建/改作用域/历史/提案接受拒绝；引擎 traces 读到种子历史 trace（`outcome=provided`），`pluginConnected:false`、`recallActive:false`、`state:degraded` 如实；Host 重启后文档/修订/提案/traces 保留；卸载插件后路由不再提供 JSON，`MyBrain/**` 与引擎 `state.json` 哈希逐文件不变；无插件 Host 启动也不改数据 |
| 浏览器实机 E2E | `node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-memory-native/browser-e2e.mjs` | **通过**：Chrome headless（`playwright-core`）登录临时官方 Web Host；12 项检查全过，`pageErrors=0`、`consoleErrors=0`。检查：真实服务种子、官方 bundle 安装、侧栏入口唯一且不自动选中面板、真实状态/列表、搜索、版本历史、UI 新建记忆写入 `MyBrain/.brain/state.json` 与 markdown、UI 编辑作用域 personal/workspace → project（CAS、V2）、两条待确认提案分别接受/拒绝并核对正式库与提案状态、召回 traces 显示“已提供”与种子条目、会话绑定只读查询（rev 0 / 通用未绑定）、820px 窄屏渲染、无页面/控制台错误 |

**种子数据方式**（测试脚本内，不调用模型）：在临时数据根上用现有 `createBrainService` / `createMemoryEngine` 写入虚构偏好文档并执行既有 `prepareTurn`（临时放置合法心跳后立即移除）生成一条真实 `provided` trace 与两条 pending 提案；或通过官方认证路由 `document/save`、`proposal/create` 创建。全部为合成测试文案，不读取真实记忆。

**脱敏**：登录 URL 只在内存中用于登录换取 Cookie；测试脚本与 `server/native` 不打印 token、不把 token 写入磁盘；临时 `DSH_HOME` / 数据根位于系统临时目录，测试结束删除。未保存/上传任何真实账号或凭据。

**可复现证据**（均在 git 忽略的 `.verify/p4-memory/`，不是源码提交内容）：

- `host-adapter.log`、`official-host.log`、`browser-e2e.log` —— 最终测试输出（已脱敏，测试本身不打印 token）。
- `01-memories.png`（真实状态与列表/详情）、`02-search.png`、`03-created.png`、`04-proposals.png`、`05-proposals-reviewed.png`、`06-traces.png`、`07-narrow.png` —— 浏览器实机截图（使用临时根；路径显示临时目录属预期）。
- `build.log` —— 最终构建输出。

## 5. 未验证 / 未接入（不得当作已完成）

1. **官方对话每轮模型上下文注入**：未接。没有修改/重建官方 Agent、模型、聊天或工具执行链，没有在官方 Web Host 中调用 `prepareTurn` 或写每轮实际提供 trace。引擎 `pluginConnected`/`recallActive` 仅由旧 SDK 适配器心跳决定；官方 Host 未写心跳时显示降级/未挂载是正确的。`meta.nativeTurnInjection=false`，面板明确提示。
2. **对话输入区「记忆：开启 / 本次不用」与本轮依据**：未接 `conversation.input.right` 或回复下依据槽。
3. **跨 HOME 显式共享**：未启用/未验证；当前实现只读取注入的当前数据根，不跨 HOME，不复制数据。
4. **自动捕获 / 复盘 / 设置写入的真实生效**：官方 Host 内未触发捕获/复盘/设置保存 UI；既有引擎设置文件可读，但在官方对话内不产生自动召回或捕获。面板不提供假开关。
5. **其余管理 UI**：归档/恢复/删除/提案创建/会话绑定写入/实体与模板管理只存在于 Host 透传 API，本轮面板未做 UI；设置编辑、对话内引用标记也未做。
6. **真实模型调用与费用**：未执行（按约束不调用真实模型/不发额度）；真实 Flash 的召回/引用效果需在后续接入每轮注入后另批验证。
7. **多空间/多 HOME 切换、桌面壳、其他浏览器/主题**：未验证。本轮在临时 `DSH_HOME` 的官方 Web Host + Chrome headless 浅色主题下验证，含 820px 窄屏与无报错。
8. **构建产物时效**：`lib/host.js` 是现有 `server/brain/**`、`server/memory-engine/**`、`shared/**` 在 2026-12-19 的编译快照；这些源码变动后需重跑 `node plugins/workbench-memory/scripts/build.mjs` 并复验。build 使用根 `node_modules` 的 esbuild 0.25.12；根 `package.json` 未改，插件自身只声明 devDependency。

## 6. 交给 lead 的集成动作

1. 构建（或使用已生成的 `lib/host.js` + `lib/client.js`）：`node plugins/workbench-memory/scripts/build.mjs`；如 `server/brain/**`、`server/memory-engine/**`、`shared/**` 有后续改动，构建须在最终打包前重跑。
2. 在每个空间的官方 Web profile 中安装 bundle：`DSH_HOME=<space-dsh-home> node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-memory`（装好后 profile bundles 自动包含 `no996-workbench-memory`，Client 半由官方 Client 加载脚本提供）。
3. 官方 Web Host 子进程注入 `WORKBENCH_MEMORY_DATA_ROOT=<space-dataRoot>`（或兼容 `WORKBENCH_DATA_ROOT`），`<space-dataRoot>` 为包含现有 `MyBrain/` 与 `workbench/` 的当前空间数据根；不要指向真实用户 HOME 或桌面 DSH_HOME 做测试。也可由启动器生成的 overlay 行写入 `config.dataRoot`。
4. 启动参数保留 `--patch <lead 的 L0 UI overlay 绝对路径>`（全局 `--patch` 在 `--profile web` 之前）。插件不自动切换主面板；首屏落座由 brand-ui 负责。
5. 确保同一数据根同一时刻只有一个写记忆的 Host（不要与旧 `/local/v1` 服务或另一 Host 并发写同一根）。切换/迁移时按 [04-spaces](../04-spaces.md) 重新授权，不要把旧 HOME 的私有记录复制到新 HOME。
6. 未接入项（每轮上下文注入/工具触发、对话输入区记忆入口、跨 HOME 共享）如要进入本轮验收，需另派负责人并单验收；当前交付不宣称这些已生效。
