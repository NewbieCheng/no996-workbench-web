# V3.0｜官方 Web 复用决策与 RC.4 历史取证

> 任务：task-2（R0）。日期：2026-12-19。分支：`feat/super-workbench-rc4`（取证时存在多人未提交改动）。
> 取证快照不随计划升级变成实测。按 [06](../06-upgrades.md) 核候选版本，按 [08](../08-reuse-patches.md) 登记扩展与补丁。
> **本轮没有做真实模型调用或授权，没有安装/升级依赖，没有启动或停止 DSH 进程，没有修改任何 profile，没有读取桌面 ASAR、凭据、Cookie、用户目录或私有 profile。**
>
> **2026-12-19 实现后补记**：本文是 R0 静态取证历史记录，文中提到的旧版代码、SDK 依赖、旧目录与旧证据文件均已在 P5 删除，不再存在或可用；当前实现与验证以 [README](../../README.md)、[架构](../architecture.md)、[P5 清理记录](../05-migration.md) 为准。

## 0. 结论摘要

**决定：在官方 Web Client 内装配定制 UI，由当前空间的官方 Web Host 独占执行。** 复用范围及阶段验收见[总计划 §2、§5](../super-workbench-plan.md)。下文为只读证据，并非原生集成已通过。

## 1. 取证范围、版本与来源校验

### 1.1 锁定版本与包边界

仓库 `package.json` 直接依赖只有 `@deepseek-ai/dsh-sdk-client: 0.3.0-rc.4`（devDependencies）；`server/runtime/config.ts:14–22` 锁定 `DSH_PROFILE='sdk'`、`SDK_VERSION='0.3.0-rc.4'`、`DSH_VERSION='0.3.0-rc.4'`。`node_modules/@deepseek-ai/` 中其余 DSH 包是随该版本安装树存在的传递/对等依赖，不等于仓库已直接依赖或已授权使用。

| 包（均在 `node_modules/@deepseek-ai/`） | 版本 / 许可 | 清单中的上游目录 | R0 角色 |
|---|---|---|---|
| `dsh-client-ui-layout` | 0.3.0-rc.4 / MIT | `packages/client/ui-layout` | 三栏 AppFrame、列宽求解、拖柄、`ctx.layout`、主题投影 |
| `dsh-client-ui-slots` | 0.3.0-rc.4 / MIT | `packages/client/ui-slots` | Slot 注册表、Factory、store 席位、props 推导（无 React） |
| `dsh-client-ui-renderer` | 0.3.0-rc.4 / MIT | `packages/client/ui-renderer` | 唯一把 Slot/Session observable 绑定到 React 的渲染器 |
| `dsh-client-ui-session` | 0.3.0-rc.4 / MIT | `packages/client/ui-session` | Session Controller 到 Slot hooks/作用域的 React 适配 |
| `dsh-client-ui-conversation` | 0.3.0-rc.4 / MIT | `packages/client/ui-conversation` | 与 target 无关的 Conversation 组装、输入状态、shell 与槽声明 |
| `dsh-client-ui-chat` | 0.3.0-rc.4 / MIT | `packages/client/ui-chat` | 实际对话 transcript target；`conversation.chat.aside` 的声明者 |
| `dsh-client-ui-workspace` | 0.3.0-rc.4 / MIT | `packages/client/ui-workspace` | Workspace 浏览器/选择器、导航、会话行管理 |
| `dsh-client-connection` | 0.3.0-rc.4 / MIT | `packages/client/connection` | 浏览器到 Host 的 RPC、流、generation、信任边界 |
| `dsh-client-ui-theme` | 0.3.0-rc.4 / MIT | `packages/client/ui-theme` | `--dsw-*` token、主题设置、引导色板、字体资源 |
| `dsh-sdk-client` | 0.3.0-rc.4 / MIT | `packages/sdk/client` | 子进程 + stdio JSON-RPC 的 TypeScript SDK |
| `dsh-sdk-protocol` | 0.3.0-rc.4 / MIT | `packages/sdk/protocol` | SDK 协议方法/通知类型与按行分帧 |
| `dsh-sdk-jsonrpc-server` | 0.3.0-rc.4 / MIT | `packages/sdk/jsonrpc-server` | 在 `sdk` profile 内服务 stdio JSON-RPC 的 Host 插件 |
| `dsh-sdk-app` | 0.3.0-rc.4 / MIT | `packages/bundle/sdk-app` | `sdk` profile 组合；明确“不服务浏览器” |
| `dsh-web-app` | 0.3.0-rc.4 / MIT | `packages/bundle/web-app` | `web` profile 组合与浏览器名录、Web 启动胶水 |
| `dsh-web-frontend` | 0.3.0-rc.4 / MIT | `apps/web` | 已构建的 Web 入口 dist；依赖内部包 `dsh-client-web`（本仓库未安装） |
| `dsh-api-session-controller` | 0.3.0-rc.4 / MIT | `packages/api/session-controller` | Host/Client 会话控制、历史 follow/page、实时状态 |
| `dsh-api-workspace-controller` | 0.3.0-rc.4 / MIT | `packages/api/workspace-controller` | Host/Client Workspace 模型与 follow 流 |
| `dsh-workspace` | 0.3.0-rc.4 / MIT | `packages/workspace/workspace` | Host 侧持久 Workspace 注册表与会话归属 |
| `dsh-session-query` / `dsh-session-persistence-jsonl` | 0.3.0-rc.4 / MIT | `packages/session/...` | 冷/热 Session 读取、单写者 JSONL 持久化 |

### 1.2 上游来源与许可：已验证与未验证

已验证：

- 公共上游 `git ls-remote https://github.com/deepseek-ai/deepseek-harness.git` 在取证时返回 `refs/tags/dsh-v0.3.0-rc.4 -> 22a53e17f6b4c38096bfa655da76c46f2f9887b3`。
- 该 tag 的原始 `package.json`（仓库根）为 `name=@deepseek-ai/dsh-root`、`version=0.3.0-rc.4`、`license=MIT`；`packages/client/ui-layout/package.json` 在 tag 上也是 `0.3.0-rc.4`；tag 根 `LICENSE` 为标准 MIT（Copyright (c) 2026 DeepSeek）。
- 本机已安装的关键包（`dsh-client-ui-layout`、`ui-slots`、`ui-conversation`、`ui-session`、`ui-workspace`、`dsh-client-connection`、`dsh-sdk-client`、`dsh-web-frontend`、`dsh-client-ui-theme` 等）`package.json` 都为 `0.3.0-rc.4`、`license=MIT`，并随包带 MIT `LICENSE` 全文；清单 `repository.directory` 与上表一致。
- `package-lock.json` 中关键包的解析地址为 registry tarball、版本 `0.3.0-rc.4`。抽样以 `npm view` 只读查询 registry 元数据，`dsh-client-ui-layout`、`dsh-sdk-client`、`dsh-web-frontend` 的 `dist.integrity` 与锁文件 `integrity` 一致，`license=MIT`。
- 上游根在 tag 上声明 `packageManager: pnpm@11.28.5`、`engines.node: ^24.22.3 || >=26.13.1`、`build:web` 为 `pnpm --filter @deepseek-ai/dsh-web-frontend run build`。

未验证/限制：

- `npm view` 返回的元数据没有 `gitHead` 字段，因此“npm tarball 与 tag `22a53e1` 构建自同一份源码”只在版本号、包目录、许可、抽样哈希上一致，**不是完整的密码学溯源**。F1 若实际 Fork，应从该 tag 的独立 checkout 构建或逐包记录 tarball 哈希；不要用当前 `node_modules` 做补丁基线。
- 本轮只核对了抽样包与关键清单，不是整个依赖树的完整许可证审计。MIT 许可的是代码；DeepSeek 名称、标识、产品图、截图、图标及字体仍有各自权利。`dsh-client-ui-theme` 的 README 说明品牌字体 Montserrat 以 SIL OFL 随包分发；官方 favicon/品牌素材/`--dsw-*` 视觉资产不能因为代码 MIT 就当作自有品牌素材分发。
- 仓库 `MIGRATION_PROVENANCE.md` 目前只登记了 DSH SDK 与订阅插件等既有来源；**本文件是决策文档，不等于已经引入这些包**。F1 获准并实际复制/修改上游源码时，A0 需要在该清单补充包名、版本、tag/commit、MIT 许可、修改说明与第三方字体/商标边界。

### 1.3 构建环境不一致（F1 的前置成本）

- 仓库 `package.json` 用 npm 脚本，`react@18.3.1`、`react-dom@18.3.1`、`vite@6.0.3`、`typescript@^5.6.3`；只直接依赖 `@deepseek-ai/dsh-sdk-client`。
- 官方客户端包发布的是动态客户端 bundle：打开 `dsh-client-ui-layout/lib/client.js`、`dsh-client-ui-renderer/lib/client.js`、`ui-slots/lib/client.js`、`ui-conversation/lib/client.js`、`ui-workspace/lib/client.js`、`ui-session/lib/client.js` 的首行均为 `window.__ModuleLoader__.load({ id: "...", factory: require => { ... } })`，内部用 `require("react/jsx-runtime")` 等模块表 key 取共享实例。
- `dsh-client-ui-react/package.json` 的 devDependencies 是 `react:^19.3.1`、`react-dom:^19.3.1`，它的 `/client` 入口本身只有空的 `apply()`，职能是向 module loader 注册 `react`/`react-dom` 等共享模块。`ui-slots` README 明确其包根在 Node 中没有实体值、浏览器 bundle 按包名或 `/client` 在模块表取同一行。
- `dsh-web-frontend` 清单的 `exports` 只暴露 `./dist/*`，没有可被 npm 消费者直接 import 的 React 组件入口；它的 `dist/index.html` 是 `#root` 加预构建脚本，等待宿主注入 `window.__DSH_BOOT__`（以及桌面壳的 `dshDesktopBoot`/`__DSH_TRANSPORT__`）。
- 所以官方 UI 与当前工作台是两套 React 运行时、两套构建工具和两套模块装配。若在同一页面里直接 `import` 再挂载，极可能形成两个 React 实例/两份 hooks，且动态 bundle 不会被 Vite 正常求值。**A 级复用只能在官方 Web Host + 官方 Client 启动链内成立。**

### 1.4 本轮只读的 Host 实时补充

通过 `cordis_inspect` 只读查询当前会话宿主（不是任何目标私有环境，也没有修改 profile）：

- 当前 Host `Runtime.getVersion` 返回 `0.3.0-rc.4`，与仓库锁定版本一致。
- 当前 Client `Slots.listSubTree(root)`：`root` 可用，为 `single`，已有占用者；其 catalog 明确警告再次注册 `root` 会遮蔽内置 AppFrame 并使其声明的 `sidebar`/`main`/`rightbar`/`shell.*` 子槽一并消失。`ui-layout` 源码 `index.ts:205–218` 也显示它用一次 `slots.register({ name: 'root', children: {...} })` 声明全部子槽。
- `factory:conversation.content` 可用，scope `session-maybe`，是 Component Factory（DOM 标记 `[data-slot-factory]`），不是普通 slot key；其子槽包含 `conversation.composer.dock`、`conversation.composer`、`conversation.session` 等。
- `conversation.composer.dock` 是 `session` 作用域的 `list`，当前已存在 3 个 active 占用者：`activity`(order 0)、`usage`(order 1)、`opencode-go-composer-usage`(order 1000)。它是可增量追加的 list，但不是空位。
- `conversation.chat.aside` 是 `session` 作用域的 `single`，当前已有 1 个 active 占用者（registrant 名为 `Nv`）。它由 `ui-chat` 的 `conversation.view` entry 声明，不是 `ui-conversation` 自己声明。
- 这些只证明“当前宿主装配中存在/被占用”，**不能代表目标私有环境的最终 profile、插件清单或持久状态**；目标环境占用仍需另行验证。

## 2. 职责与严格边界（按包）

### 2.1 官方 Web 端的装配与入口

- 上游 `docs/subsystems/web-client.zh.md`（tag `22a53e1`）定义分层：Host 业务/控制器拥有权威状态、持久化与 mutation 顺序；`client/connection` + `api/gateway` + `api/remotes` 负责传输与 generation；`api/session-controller/client` 与 `api/workspace-controller/client` 维护不带 React 的 Host 状态镜像；`ui-session`/`ui-workspace` 把 observable 转成 slot hooks；`ui-conversation`/`ui-chat` 做事件组装与展示；`ui-slots`/`ui-renderer`/`ui-layout` 负责组合与渲染。
- 浏览器启动：Host 把组合后的 `WebBootGraph` 写入 `window.__DSH_BOOT__`；`dsh-client-modules` README 说明 index 注入 `__ModuleLoader__` queue facade、bootstrap combo，客户端模块系统加载各 bundle，`ui-renderer.mount()` 最终只调用一次全局 `renderSlot('root')`。
- Web 载体的浏览器传输：`dsh-client-connection/src/client/rpc.ts` 默认 `POST` 文档相对的 `api/<endpoint>`（channel `/api`）；`socket.ts` 用文档 base 或 `streamBaseUrl` 建 WebSocket；`dsh-client-connection/README.zh.md` 说明认证 Cookie、Host/Origin 信任栅栏、`$events` 逻辑流是唯一 generation source，源结束会令 generation 失效并重试。

**边界结论：** 官方 Web UI 的“UI”与“Host 执行/传输”不是可分离的两个 npm 包。想复用任一真实功能包，就必须同时面对它的 `ctx.remote.*`、slot scope 和 Host 控制器依赖。

### 2.2 `dsh-client-ui-layout`：壳、几何与主题投影

- 职责：`APPFrame`（`src/client/AppFrame.tsx`）占 `root` single，渲染 `sidebar`/`main`/`rightbar`/`shell.bottom`/`shell.overlay`/`shell.leading`；`columns.ts` 求解列宽：`SIDEBAR_MIN=264`、`SIDEBAR_MAX=420`、`SIDEBAR_DEFAULT=280`、`SIDEBAR_COLLAPSED=56`、`CENTER_MIN=400`、`RIGHTBAR_MIN=300`、`RIGHTBAR_MAX_RATIO=0.7`、`RIGHTBAR_DEFAULT_RATIO=0.45`；`SIDEBAR_AUTO_COLLAPSE=1024`、drawer 断点 768。宽度保存在 localStorage `dsh.layout.widths`，按整个 origin 共享，不是每会话/每空间。
- `service.ts` 的 `ctx.layout` 只暴露 `selectPanel`、`beginNavigation`、`toggleSidebar`、`openRightbar`、`closeRightbar` 与 `panelInfo`；不拥有当前 Session 选择（籍由 `mainView` retain 决定，见 `ui-workspace`）。
- 主题：`ui-layout/src/client/theme-presenter.ts` 从 `ctx.theme` 快照直接写 document：`html style.colorScheme`、`body[data-ds-dark-theme]`、body 内联 `--dsw-*` 别名/字号/字体变量和 `<meta name="theme-color">`；dispose 时清理。这不是可选的 CSS 变量表，而是全文档权威写入。
- 严格边界：`root` 是 single，声明即替换；替换者不会自动保留原 AppFrame 的子槽。想换 58px 顶栏、74px 一级栏、211px 二级栏、右栏 348px/助手 312–520、群成员 176–340 等目标几何，不能靠向 `root` 再注册一个“旁边”的组件或 CSS 覆盖而不产生双框架/断槽；必须改 `AppFrame`/`columns` 并用新的 root 占位（Fork）或继续用自有壳。`sidebar` 内已有 `ui-sidebar` 的整套两态布局，和本产品固定的两级导航不是同一个结构。

### 2.3 `dsh-client-ui-slots` 与 `dsh-client-ui-renderer`：组合而非业务状态

- 职责：`SlotMap` 编译期声明与运行时 `children` 声明共同决定合法性；kind 为 `single`/`list`/`keyed`/`chain`/`hoc`，scope 为 `root`/`session`/`session-maybe`。`single`/已有 keyed cell 是替换点，新增内容应使用新 `list` id、新 `hoc` id 或尚未占用的 key；注册到未声明 slot、重复声明、在两个 scope 共用同一 shared handle、缺少 `select` 的 chain，在加载期抛错。
- Component Factory 让调用方为 occurrence 选择局部组件；`factory:conversation.content` 是 Inspector 的 Factory 寻址名，DOM 标记 `[data-slot-factory]`，不是普通 `SlotMap` key。Factory occurrence 继承渲染位置的 Session，`conversation.content` 不接受独立寻址的 Session（`ui-conversation` README 明言这是限制）。
- 数据/React 边界：`ui-slots` 是纯 registry，不依赖 React；`ui-renderer` 才是 `useSyncExternalStore` 绑定、React context 和唯一 render tree 的所有者。业务插件的组件从 props 拿 `useSessions`/`useSession`/`useAccess`/`inputActions`/`renderSlot` 等推导出的 share；不能绕过 scope 直接把 `ctx`、transport 或另一功能包的 React component 偷渡进展示层。
- 对当前独立应用的影响：它的 slot 类型/Factory 约束可以借来设计“页面插件描述”和“禁止抢 single”的规则，但运行时包在 Node 根无实体值，无法作为普通 TS 库嵌入当前 Vite 应用；强行拿源码改到 React 18 会失去官方升级兼容性，不是薄适配。

### 2.4 `dsh-client-ui-session`：Session 的 Slot/React 适配，不是会话存储

- 职责：`UiSession` 构造于 `sessions`（`dsh-api-session-controller/client` 的 `ISessions`）之上，`inject = ['sessions','slots','remoteAccess']`；`provideRoot` 发布 `useSessions`、`useSessionRetainInfo`、`useSessionAccess`，`provide` 发布 `useSession`、`useProjection`、`useAccess` 与作用域 `sessionId`；还维护浏览器本地的 pending-interaction 优先级表。
- 当前 Session 的选择并非 `ui-session` 自己管理：`publishMain()` 读取 `sessions.list` 并找出 `retainedBy.mainView > 0` 的行；`mainView` 这个 retain 来源由 `ui-workspace` 的 `openSession`/`openWorkspace`/启动恢复写入。单独挂 `ui-session` 不会让当前 Session 活起来，必须同时有 Controller、`mainView` 引用和官方导航。
- 边界：它拥有的是**投影与引用生命周期适配**，不拥有 transport、历史、Session ID、`SessionReference` 数据源或 Agent 执行；README 明言“不拥有 Controller transport、历史或 reference”。它只能读 `ctx.sessions` 所连的官方 Host Controller，不能接收 SDK 的 stdio 通知。

### 2.5 `dsh-client-ui-conversation` 与 `dsh-client-ui-chat`：对话组装与 target 展示

- 职责：`ui-conversation` 不是聊天页面本身，而是 **target-neutral** 的事件注册表、View builder、Conversation binding 与共享浏览器 shell/输入状态。它为每个 Session 绑定只消费一次 `SessionBinding.eventSource`；编辑/提交/草稿/队列/附件与 `pendingSubmissions` 都建立在 Controller 的 Session 对象、`session.prompt`/`session.cancel` 与持久事件回放上。`ui-chat` 才是实际 Chat transcript 的 Definition/View/renderer；`ui-trajectory` 等是并行 target。
- 关键槽与占用：
  - `main` keyed 中 `key='conversation'` 是它占据的主面板入口；`main.conversation` single 之下常驻 `conversation.header`，正文是 `conversation.content` Factory（scope `session-maybe`），Factory 的所有者为共享正文与 Composer，声明 `conversation.view`（session list）、`conversation.session`（session single）、`conversation.composer`（session chain）、`conversation.composer.bar`（session-maybe single）等。
  - `conversation.composer.dock` 是 session list，本轮当前宿主已见 `activity`、`usage`、`opencode-go-composer-usage` 三个占用者；`conversation.composer` chain 允许业务在“一个 pending Remote waterfall 请求期间”安装临时 takeover，并在 finally 释放；它不是常态替换 Host 发送器的通道。
  - `conversation.chat.aside` 是 `ui-chat` 的 `conversation.view` 注册项声明的 session single，语义是贴在 transcript 旁的一层零高度 aside 容器，当前宿主已有占用者；不是 `ui-conversation` 声明的通用空槽。
  - README 明示限制：只有已注册 target 能渲染；`conversation.content` 不能独立寻址另一 Session；刷新丢弃草稿附件；队列编辑仅允许非空文本；手動继续等操作复用原生 Session prompt 准入。
- `SessionSnapshot`、`session.prompt`、`session.cancel`、`session.events/follow` 由原生 Controller 管理。事件展示定义不是外部事件注入接口。

### 2.6 `dsh-client-ui-workspace`、`dsh-workspace`、`dsh-api-workspace-controller`：Workspace 不是 Space

- 职责：`ui-workspace` 组合 Workspace 浏览器（`sidebar.workspaces`）、Hero 选择器（`workspace.picker` Factory）、Session 列表与行操作（置顶/重命名/分叉/归档/复制 ID/目录 Flow），以及导航 command `openSession`/`openWorkspace`/`forkSession`；它读取 `useWorkspaces`、`useSessions`、`useWorkspaceAccess`/`useSessionAccess`，依赖 `dsh-client-connection`、`remoteAccess`、官方 Controller。
- 数据归属：`dsh-workspace` 是 Host 服务 `ctx.workspaceRegistry`，持久化于 `workspace` domain v2（`workspaces` 表 + 全局顺序/归档/置顶/默认身份/`pendingMutation`），一条记录一条 `realpath` 规范路径，归属 `sessionIds` 由 Host 持久化。`attachSession` 由 `dsh-api-session-controller/src/commands.ts:145–148` 在原生 `session.create` 后调用，fork 路径也会 attach；`dsh-workspace/src/index.ts:804–867` 的 `bootstrap` 只在注册表**首次初始化**时按历史 header 目录自动归组（`initialized` 标记之后不再跑）。`dsh-sdk-jsonrpc-server` 的 `createSession` 用 `ctx.agents.create/resume`，没有调用 `attachSession`。
- 管理语义：移除 Workspace 只移除登记，不删文件夹/文件/会话历史；未挂接会话落 Ungrouped。归档/置顶是 Host 状态；UI 的排序（最近更新/手动）和折叠等一部分保存在浏览器本地。`openWorkspace` 返回的是 Host 创建的空白 Session，需要 Host `session.create` 与 `workspace` 成员关系。
- 严格边界：Workspace 只表示一个 Host 内可持久化的目录项目，不是多空间/多账户/多 `DSH_HOME` 的容器；没有 `Space` 字段、跨空间列表或路由。`ui-workspace` 的 `mainView` 引用、当前选择、侧栏顺序都属于这一个 Client/Host。若每个 Space 一个 Host，则每个 Space 有自己的 `workspaceRegistry` 与侧栏，应用级 Space 选择器必须在它们之上，不能把不同 Host 的 Workspace 塞进同一个官方 `WorkspaceSnapshot`。

### 2.7 `dsh-client-connection` 与 `dsh-api-gateway`：单代次连接和 `/api` 边界

- `installConnection(ctx, options)`（`src/client/index.ts:229–341`）为每个 Client `Context` 创建并 `ctx.provide('connection', handle)`：内部 `ConnectionController` 持有独立 `generation`/`attempt`、`AbortController` 与重试定时；默认使用页面 `fetch` + 浏览器 `WebSocket` + 文档 base。`ConnectionInstallOptions.transport` 可传 `rpc`/`fetch`/`openStream`/`createWebSocket`/`streamBaseUrl` 给自有壳（worker 预览、桌面）使用，但传入的都是同一个 Remote 协议载体，不是 SDK stdio。
- `registerGenerationSource(source)`：`generationSource` 已存在就抛 `connection: a generation source is already registered`；只能注册一个 source；返回 disposer 仅在是同一个 source 时清除。`start(sinks)`：`owner` 已存在则抛 `connection: the stream loop is already owned by another consumer`；`onConnected` 之前必须先收到 source 的 `ready`，然后发布 `generation={id: ++generationId, host}`；source 结束/失败/abort 时 generation 被清空并重试。`reconnect()` 让当前 controller 立即重试、递增代次。`ctx.connection.generation` 是该 Context 内到**单个 Host**的连接代次。
- 唯一 source 的实际注册者：`dsh-api-gateway/src/client/remote-events.ts:79` 构造时调用 `connection.registerGenerationSource(this.runGeneration)`；`runGeneration` 打开 `$events` 逻辑流，首帧必须是 `ready` 并带 `host.home`，然后投递转发事件/waterfall。`api-gateway` 的 unary 通过 `connection.rpc.call('/api', ...)`，流通过 `openStream('/api', ...)`；默认 `rpc.ts` 调用 `fetch('api/<endpoint>')`，`socket.ts` 走 `openWebSocket('/api/remote.mux')`。
- 信任边界：`dsh-client-connection/README.zh.md` 规定每个 Host RPC/WS 都要求认证 Peer，Token 插件负责 Cookie 交换与撤销，Connection 的 `src/api-request-trust.ts` 拒绝跨站 Origin、非 trustedHosts Host、`sec-fetch-site: cross-site` 等；`dsh-web-app` 说明只有 loopback/可信 authority、`--tls-cert/key` 与 `--trusted-host` 等配置，不支持 `--host 0.0.0.0`。浏览器 token 入口 URL 带进程凭据，不能当普通静态页面地址或写进日志/文档。
- 对“换端口/共享 HOME/伪造启动对象”的否决：端口只是 authority 的一部分，不改变 Cookie/信任/认证；共享 HOME 不等于共享 Host 状态（见 §3）；`__DSH_TRANSPORT__` 的 `ownsHost`/`streamBaseUrl` 是受信壳（桌面/worker）声明，可由自己的 preload/载体提供，但普通浏览器页面伪造它不会产生对应 Host 权限，官方注释明确“仅设置 origin 不会授予访问权限”。`installConnection` 的 `transport.rpc` 是给已有 Host 的进程内/worker 载体，不是给 SDK 客户端准备的协议桥。

### 2.8 旧版运行记录（仅用于退役风险核对）

- 启动：`HarnessClient`/`DeepSeekHarness` 通过 `resolveDshLaunch`（`src/launch.ts:128–157`）解析同版本 `@deepseek-ai/dsh` bin，`spawn` 子进程 `node dsh --profile <profile> [--patch ...]`，通过 `env.DSH_HOME` 设置隔离 home；`DeepSeekHarness` 的 `initialize` 记忆化握手会固定 `cwd`（默认进程 cwd）、`provider`、`model`、`reasoningEffort`、`maxTokens`。子进程 stdout 专用于换行分隔 JSON-RPC，无法与 Web 页面/Web Host 共享。
- 方法面（`dsh-sdk-protocol/README.zh.md` 的表格与源码）：client→server 只有 `initialize`、`session/prompt`、`session/query`、`session/resume`、`session/wait`、`session/working-directory/get|set`、`shutdown`；server→client 有 `approval/request`、`user-question/ask`、`user-question.cancelled`、`session.event`、`session.status`、`session.query.completed`、`subagent.started|finished`。**没有** `session/list`、`session/create`、`session/cancel`、`session/rename`、`session/fork`、workspace/WorkspaceRegistry 列表/创建/重命名/排序/删除/归档、模型目录列表、审批 UI 订阅等 Web Host Remote 方法。
- 会话与持久化：`dsh-sdk-jsonrpc-server/src/server.ts` 用 `ctx.agents.create`/`resume` 创建/恢复 Agent，并保存 `this.sessions`；`resume` 要求已持久化且未被子代理占用的 sessionId，不创建替代；prompt 由 server 写入该 Agent 的 Session/inbox，经 stdio 通知父进程。`close()` 走协议 shutdown/EOF/SIGTERM/SIGKILL 阶梯（`dsh-sdk-client/src/dispose.ts`），**没有运行时取消 RPC**；取消/停止 SDK 工作的唯一正式手段是关闭 runtime 进程（或等目标自然结束）。超时/观察回调失败只结束本地等待，不停止运行时工作。
- 审批与提问：`InitializeParams.approvalRequests: true` 时，SDK server 将需审批请求作为 `approval/request` 发回父进程，由 `client.onRequest` 返回 `allowed-once`/`rejected`/`cancelled`；未启用或没有 handler 时审批链保留原行为/拒绝。原生问答经 `user-question/ask` 由 `onUserQuestion` 返回或 `{cancelled:true}`。本轮仓库 `server/runtime/harness.ts:406,496–501` 明确开启 `approvalRequests` 但 handler 对所有 `approval/request` 返回 `rejected`，`onUserQuestion` 返回 `{cancelled:true}`；因此当前产品本身并未把 SDK 审批/问答接到 UI，更不可能由官方审批组件代为回答。
- profile 与设置：`dsh-sdk-app/cordis.patch.yml` 末尾注释明确 SDK “serves no browser”；其 `sdk` profile 禁用了 HMR/模型生成标题等，并挂载 `connection`/`file-upload`/`workspace`/`schedule` 等 Host 侧条目，但没有 Web 前端。`web` profile（`dsh-web-app`）是另一套组合，加载 `dsh-web-frontend`、Web 服务器、Token 认证、Web 专用 API 与 UI 插件；仓库 `server/runtime/config.ts:14–15` 只有 `DSH_PROFILE='sdk'`、`LOGIN_PROFILE='web'`，`harness.ts` 的 runtime 启动只用 `DSH_PROFILE`。两者即使指向同一 `DSH_HOME`，`profiles/sdk` 与 `profiles/web` 的插件配置、补丁、认证与预设不是同一份。

### 2.9 主题：两套权威写入冲突

- 官方：`dsh-client-ui-theme` 在 Host `ui-theme` settings namespace 持久化 `light|dark|system`、字体与字号；浏览器侧先由 Host 在 index 注入 CSS/body 引导脚本，再由 `ThemeRuntime` 发布快照，`ui-layout` 的 `ThemePresenter` 写 document（见 §2.2）。样式 token 是 `--dsw-*`，其 README 说明可注册别名 token 覆盖与图标替换，但第三方 theme id 是进程内扩展、不能跨越内置 settings schema。
- 仓库：`src/app/ThemeProvider.tsx` 自管 `no996-web-theme` localStorage、`:root[data-theme]`/`class="dark"`、`document.documentElement.style.colorScheme` 与自有主题 token；`src/styles/theme.css` 用 `:root[data-theme='dark']` 等。当前仓库没有官方 `--dsw-*` token 体系。
- 新版只由官方 ThemeRuntime 写全局主题；品牌色、字体和字号映射为主题令牌。迁入组件不得再对 html/body 写入第二套主题。

## 3. 会话归属与禁止双写

原生 Composer、事件订阅、审批、问答和停止必须属于同一 Host。`dsh-api-session-controller` 的事件监听是进程内的；落盘历史不等于实时控制。`lease.ts` 的会话写锁不能保护所有存储，`dsh-storage-json` 没有跨进程写锁。禁止共用可写 HOME、复制历史、轮询冒充实时或重复提交。

## 4. 单连接 generation 与多空间隔离

### 4.1 官方连接模型的事实

- 每个 `Context` 一个 `connection` 服务：`installConnection` 可被多个 Context 各自调用，但那是不同的 Client 树/不同 realm；同一个 Context 只能有一个 generation source 与一个 stream loop owner（`registerGenerationSource`/`start` 的重复错误见 `src/client/index.ts:294–310`）。
- `ConnectionGeneration.id` 是“within this Client runtime”单调递增的物理代次，`host` 只带 `home` 给路径省略展示用；`onStateChange` 非 `connected` 时 `publishGeneration(undefined)`，重连成功生成新 id 并触发 `connection/reset`，各 Client model 自己重拉 baseline / replace。它没有 `spaceId`、`epoch`、`sessionId` 字段，不能作为跨空间鉴权或归属标记。
- `ClientTransportHooks` 的 `streamBaseUrl`、`createWebSocket` 等在 `installConnection` 时由 `apply` 从 `globalThis.__DSH_TRANSPORT__` 读取一次；没有公开的运行时 `setBaseUrl` 或切换 Host 方法。`dsh-client-connection/src/client/index.ts:348–357` 的 `apply` 只调一次 `installConnection`；`openWebSocket` 的 `baseUrl` 是安装期配置。API Gateway 的 Remote events/所有 `ctx.remote.*` 都绑定这个 connection 实例。
- 所有官方 Client model（sessions、workspaces、uiSession、uiConversation、slot stores）都生存在这个 Client 树里；Host 侧 Service/Peer 也按认证请求绑定单个 Host 进程。`dsh-api-remotes`/`api-gateway` README 没有跨 Host 路由或按请求切换 authority 的接口。

### 4.2 对超级工作台多空间的直接约束

1. **Space 不是 Workspace。** 每个空间独占受管 Web Host、私有 HOME、数据根、认证和工作区注册表。
2. 一个窗口只绑定一个活动 Space。切换时释放原 Client Context 并重新授权、装配；验证草稿与滚动按空间恢复。
3. **不能用同源 localStorage 区分 Space。** `ui-layout` README 明确 `dsh.layout.widths` 是 origin 级共享，所有会话/标签页共用；若多个 Space 共用同一 `host:port`（甚至同 hostname 不同端口，localStorage 也按 origin 含端口，而 Cookie 不带端口），宽度、部分 UI 偏好、可能的 token Cookie 命名需要逐一验证隔离。计划中“应用偏好与授权数据分开管理”的口径要求这些偏好按应用/空间正确归属；在官方原生前端的布局偏好目前是 origin 级，需要 Fork 改造命名空间或给每 Space 独立 origin。
4. 切换按总计划 §3 核验空间与代次；物理连接重建不能替代业务归属校验。
5. Workspace 导航、历史和最近会话由当前 Host 管理。应用层只保存空间选择和授权引用。

## 5. F1 验证记录要求

- **来源**：记录源码 tag/commit、包版本、许可、构建环境和目标 profile；分别核验启动注入、资源、主题、槽位 owner、占用与卸载。禁止修改已安装产物。
- **链路**：使用隔离环境验证官方同源 `/api`、WebSocket 与认证。拒绝非受信来源和跨空间操作，不把凭据交给业务页。
- **功能**：逐项核对总计划复用表。先验原生工作区创建/恢复会话、一次发送、历史、审批、停止和重连，再验证团队与子任务、模型、工具、Skill 和插件管理。
- **结果**：每项记录预期、实测、版本、权限、缺口与回退。仅有依赖、静态注册或模拟事件不得判为接通。失败时撤销局部扩展并提交专项决策，不改执行宿主。
