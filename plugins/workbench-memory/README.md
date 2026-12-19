# no996-workbench-memory · 我的记忆（官方 DSH Web Host + Client 插件）

不加班 AI 工作台 V3.0 · P4 记忆插件。把**现有** MyBrain（`server/brain`）唯一正式库与 **No996 Memory Engine**（`server/memory-engine`）真实接到当前空间的官方 DSH Web Host，并在官方 Client 侧栏增加「我的记忆」入口与同 key 主面板。

- 包名：`no996-workbench-memory`（版本 `0.1.0`）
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
- `workbench/memory-engine/plugin-status.json` —— 记忆插件心跳；官方 Host 当前不写它，心跳缺失时引擎诚实显示降级/未挂载（适配器标识已改为 `no996-workbench-memory`，旧 SDK 心跳不再有效）。

**数据根只接受显式注入，不猜用户目录：**

1. Host 配置行 `config.dataRoot`（绝对路径；由启动器生成 overlay 时注入）；
2. 环境变量 `WORKBENCH_MEMORY_DATA_ROOT`（首选，空间 Host 启动器为子进程注入）；
3. 环境变量 `WORKBENCH_DATA_ROOT`（兼容变量，仅在前两者缺省时使用）；
4. 以上都没有 → **未连接**，不访问任何文件系统路径；面板显示“记忆未连接 · 数据根未注入”，数据路由返回 `503 MEMORY_ROOT_UNCONFIGURED`。

拒绝非绝对路径、盘符根、用户主目录、与 `DSH_HOME` 相同的路径（`DATA_ROOT_NOT_ABSOLUTE` / `DATA_ROOT_UNSAFE`）。临时测试根通过环境变量注入即可。

**单写边界**：同一 `<dataRoot>` 同一时刻只应由一个会写记忆的 Host 进程使用（官方 Web Host 加载本插件）。不要同时运行旧的 `/local/v1` 本地服务或另一个 Host 去写同一根，否则两个进程各自的内存状态可能互相覆盖。插件不创建代理服务、不另起监听器；共用同一份 `MyBrain` 与引擎状态文件。

**跨 HOME**：私有/局部记录默认不跨 HOME；本插件只读取当前 Host 注入的数据根，全局共享的跨 HOME 显式授权复用**尚未启用**（`crossHomeSharing: false`）。

## Host HTTP 路由与认证

命名空间：`/api/workbench-memory`（官方同源 `/api`；不与旧 `/local/v1` 冲突，旧路由未被改动）。

| 方法与路径 | 说明 |
|---|---|
| `GET /api/workbench-memory/meta` | 插件版本、是否已连接数据根、数据根路径与来源、能力开关（`nativeTurnInjection:false`、`crossHomeSharing:false`） |
| `/api/workbench-memory/brain/status`（GET） | 映射到现有 `/brain/status` |
| `POST /api/workbench-memory/brain/<action>` | 映射到现有 `/brain/<action>`：`snapshot`、`document/save`、`search`、`history`、`proposal/create`、`proposal/review`、`archive`、`restore`、`delete-preview`、`delete-confirm`、`entity`、`settings`、`context-preview`、`activity` 等 |
| `GET /api/workbench-memory/engine/status|overview|settings` | 映射到现有 `/memory/*` |
| `POST /api/workbench-memory/engine/<action>` | 映射到现有 `/memory/<action>`：`settings`、`binding/get`、`binding/set`、`traces`、`review` |

认证与边界：

- 注册在官方 `ctx.webServer.register({ kind:'prefix', path:'/api/workbench-memory', auth:'required', handler })` 上；默认 `required` 由官方 `connection` 服务执行 Cookie/凭据验证与同源 Host/Origin 栅栏（`webserver/authorize`）。插件不自行解析 Cookie，也不设置 CORS。
- 当载体未传入已认证 Peer 时，插件回退调用 `ctx.connection.admit(request)` 并原样返回其 `rejection`。
- 无论哪种载体，处理器都再次校验 `peer.principal.kind === 'owner'` 且 `peer.signal` 未中止；匿名/无凭证 → `401`，非 owner / 跨源被官方栅栏拒绝 → `403`，换一个 Origin 携带有效 Cookie 仍为 `403`。
- 请求体仅接受 JSON，上限 64 KiB（超限 `413`）；响应统一 `application/json; charset=utf-8`、`cache-control: no-store`、`x-content-type-options: nosniff`；不向客户端回显请求体、凭据或堆栈。
- 可选 `config.allowWrites: false` 可把 Host 切成只读（除只读 traces 查询外的非 GET 请求返回 `403 READ_ONLY`）。

## Client 集成

`src/client/index.tsx` + `src/client/panel.css` 只注册两个增量席位，不替换官方任何区域、不自动 `selectPanel`：

- `sidebar.panellist`：`id: 'no996.workbench-memory'`，`label: '我的记忆'`，`order: 40`，图标为自有内联 SVG。
- `main`：`key: 'no996.workbench-memory'`（与侧栏入口同一个 key），挂载 `MemoryPanel`。
- 样式在 `apply(ctx)` 中通过带 `data-plugin="no996-workbench-memory"` 的 `<style>` 注入，`ctx.effect` 释放时移除；两个槽注册同样经 `ctx.effect` + `ctx.slots.inject`，插件停用/卸载后入口、面板与样式一并释放。
- 同一页面不加载 iframe、不依赖 Sweet/旧壳、不打包第二份 React。

面板真实能力（全部调用上述官方 Host 认证路由，无样例数据）：

- 当前数据根状态与来源、MyBrain 状态（生效/归档/待确认/修订数、索引状态、搜索后端）、Memory Engine 状态（版本、设置 revision、心跳/召回是否真实生效、错误码）。
- 记忆列表（快照，可按作用域/状态筛选）、服务端搜索（标题/正文/标签/历史模式）、详情（元数据、正文、标签、来源、版本历史）。
- 新建记忆与编辑/改作用域：走现有 `POST /brain/document/save`（带 `expectedRevision` + `expectedHash` 的乐观并发）；可改 `personal/workspace/project`、隐私级别、项目 ID、标签与修订说明。
- 待确认提案：展示 diff、来源原话、理由；接受/拒绝走现有 `POST /brain/proposal/review`；遇目标版本冲突时可选择“保留双方（另存新记忆）”或“覆盖当前目标”，不伪造成功。
- 召回 traces 只读列表（outcome、范围、预算/字符数、实际提供条目及依据、明确引用、错误码）与会话作用域绑定的只读查询。
- 诚实提示：面板显著标明“官方对话的每轮自动召回 / 上下文注入尚未接入本插件”，以及“召回执行器未挂载/本轮召回未生效”的真实状态；`pluginConnected`/`recallActive` 仍由既有引擎心跳决定，不用静态开关冒充。

## 构建、安装与加载

```sh
# 1) 构建（使用仓库根 node_modules 的 esbuild 0.25.x；esbuild 只是插件 devDependency，不新增根依赖）
node plugins/workbench-memory/scripts/build.mjs
# 产物：plugins/workbench-memory/lib/host.js、lib/client.js

# 2) 安装到目标空间的官方 Web profile（只在目标 DSH_HOME 内操作；以下是临时 HOME 示例）
DSH_HOME=<temp-dsh-home> node node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-memory

# 3) 启动官方 Host：为子进程注入当前空间数据根（不要指向真实用户 MyBrain/HOME 做测试）
WORKBENCH_MEMORY_DATA_ROOT=<space-data-root> \
  node node_modules/@deepseek-ai/dsh/lib/bin.js --patch <lead-ui-l0-overlay.yml> --profile web --no-open --host 127.0.0.1 --port 0
```

- Host-only 试用：也可以 `--patch <repo>/plugins/workbench-memory/cordis.patch.yml`，此时只加载 Host 半（相对模块名 `./lib/host.js` 以 patch 文件为基准解析）；**Client 半（侧栏入口/面板）需按上面方式把包装入 profile 的 bundles 才会被官方 Client 提供**。
- 启动器集成动作：在每个空间官方 Web Host 的 `env` 中注入 `WORKBENCH_MEMORY_DATA_ROOT=<space dataRoot>`（或 `WORKBENCH_DATA_ROOT`）；数据根为现有工作台数据根（含 `MyBrain/` 与 `workbench/` 的目录）。无需修改 DSH 本体或安装目录。

## 验证入口

- 快速单元/路由测试（构建产物 + 真实 `node:http`）：`node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/host-adapter.test.mjs`
- 官方 Host 集成测试（临时 `DSH_HOME`、port 0、真实 `dsh plugin add/remove`、重启持久化、卸载不删数据）：`node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/official-host.integration.mjs`
- 浏览器实机 E2E（Chrome headless + playwright-core；需本机 Chrome，路径可用 `CHROME_PATH` 覆盖）：`node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-memory-native/browser-e2e.mjs`
- 测试证据与边界见 `docs/probes/memory-native.md`。

## 未接入 / 边界（诚实清单）

- **每轮对话上下文注入 / 自动召回**：未接入官方 Agent 执行链，不改模型/聊天/工具执行链；官方对话中的每轮 `prepareTurn` 注入和模型实际提供证据在本轮**未实现、未验证**。面板只查看既有引擎留下/种子生成的历史 traces。
- **对话输入区「记忆：开启 / 本次不用」入口与本轮依据条**：未接（本轮没有注册 `conversation.input.right` 槽位，也没有回复下依据挂载）。
- **自动捕获 / 复盘触发 / 设置开关保存 UI**：官方 Host 内没有触发入口（引擎保持原有设置状态可读；只有既有工作台/SDK 适配器在线时召回与捕获才生效）；面板不提供伪造的开关。
- **新增/编辑**：已接 `document/save`；归档、恢复、两步永久删除、提案创建、实体与模板管理目前仅通过 Host 既有路由可用，面板未做对应 UI（列表可看归档状态与历史）。
- **会话绑定写入**：面板只读查询；写入绑定仍走引擎既有 `/engine/binding/set`（未在面板暴露）。
- **跨 HOME 显式共享**：未启用；私有默认不跨 HOME，本插件不读取其他 HOME。
- 浏览器实机测试在本机 Chrome headless 1440×900 + 820×1000 完成；其他浏览器/移动端/真实桌面壳未验。真实模型调用未执行、未消耗额度。
