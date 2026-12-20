# no996-workbench-knowledge · 知识库（官方 DSH Web Host + Client 插件）

不加班 AI 工作台 V3.0 · 阶段一（M1）知识库插件。可独立安装进官方 DSH Web（`0.3.0-rc.4`）的任一 profile，不依赖记忆插件、工作台启动器、品牌插件或 Mnemon；也可由工作台默认装配。它回答“原件在哪里、项目下一步是什么、最近更新了什么”。

- 包名：`no996-workbench-knowledge`（版本 `0.2.1`）
- 适配：`@deepseek-ai/dsh` `0.3.0-rc.4`（`engines.dsh: >=0.3.0-rc.4 <0.4.0-0`）
- Host 入口：`lib/host.js`（ESM，由 `src/host.js` 打包，只依赖 Node 内置模块）
- Client 入口：`lib/client.js`（`window.__ModuleLoader__.load({ id, factory })` 包装；React 由官方共享模块表提供）
- 元数据：`locale/zh.json`、`locale/en.json` 提供「知识库」标题与说明；`icon.svg` 为自绘图标

## 原生落座点

| 槽位 | 注册 | 说明 |
|---|---|---|
| `sidebar.panellist` | `id: no996.workbench-knowledge`，`order: 45`，label「知识库」 | 左侧常规功能入口，与 `main` 同 key；不替换、不自动选中面板 |
| `main` | `key: no996.workbench-knowledge` | 原生主面板：总控台 / 资料库 / 项目 / 技能库 / 最近更新 |
| `conversation.session.panel.section` | `id: no996.knowledge.summary`，`order: 60`，label「知识库」 | 官方会话右栏（`conversation.chat.aside` 的原生 Section）的一节；追加而非替换，不搬运 DOM、不嵌入 iframe |
| `sidebar.right.pane.tab` / `sidebar.right.pane.tab.title` | `key: no996.workbench-knowledge/reader`（仅当官方右侧栏服务可用时注册） | 文档分屏阅读标签页（kind `no996-knowledge-reader`，`keepMounted: true`）；标签条、分屏/浮动/全屏与折叠由官方右侧栏提供 |

- Client 声明 `inject = ['slots', 'layout']`，清单声明 `dsh.client.inject: ['@deepseek-ai/dsh-client-ui-conversation', '@deepseek-ai/dsh-client-ui-layout', '@deepseek-ai/dsh-client-ui-sidebar-right']`；右侧栏通过 `ctx.inject(['sidebarRight', 'sidebarRightTabs'], …)` 可选接入，服务缺失时知识库其余功能照常、分屏按钮不显示。
- 所有样式经 `ctx.effect` 注入的 `<style data-plugin="no996-workbench-knowledge">`（共享层 `shared/workbench-ui/client/tokens.css` 在前、`styles.css` 在后），颜色使用 `--dsw-alias-*` 等官方语义令牌并限域在 `.nkb-*` / `.wb-*` 自有类；停用/卸载时槽位、样式、定时器、长轮询、监听与**仅属于本插件 kind 的右侧栏阅读标签**全部释放（`openTabs` + `closeIn`，不触碰其他标签）。
- 不修改 DSH 核心、官方 bundle 或第三方产物；不建第二个页面入口。

## 11 大目录与模板

首次使用选择「创建新库」或「连接已有库」：先 `bootstrap/preview` 只读检查，再 `bootstrap/confirm` 只补缺，绝不覆盖已有文件或目录。

| 一级目录（精确顺序） | 用途 |
|---|---|
| `00-总控台` | 默认主页：目标、负责人、下一步、最新交付入口、项目索引；只存摘要与指针 |
| `01-关于我` | 已确认的长期事实、原则与偏好 |
| `02-用户与客户` | 客户档案、需求、承诺与获准沟通原件 |
| `03-收集箱` | 暂存入口；待确认/来源不明归 `03-收集箱/07-待确认与待分类` |
| `04-业务项目` | 进行中的项目、会议、执行与交付 |
| `05-学习与情报` | 外部原文，保留作者/来源/日期/原链接 |
| `06-知识与方法论` | 自己的提炼、适用条件与验证结果 |
| `07-内容资产` | 可传播作品、案例、图片等 |
| `08-AI工具与工作流` | 已验证的工具、模板、提示词与工作流；Skill 技能库在 `01-Skills技能库` |
| `09-复盘与成长` | 每日记录、复盘与认知变化 |
| `10-历史归档` | 归档资料；日常搜索默认排除，可显式包含 |

- 二级目录是**可选模板**：`preview` 返回每个一级目录的 `children` 模板；`confirm` 的 `subdirs` 只接受一级名或 `一级/模板子目录`，可只选其中几项，默认不预建上百个空目录。`includeTemplates: true`（兼容 `fullSubdirs: true`）可一次建全。
- 初始化额外创建 `00-总控台/05-项目管理/` 与 `00-总控台/08-系统管理规则/目录规则.md`（仅当不存在时写入）。
- 项目模板：`04-业务项目/[可选业务分类]/项目名/` 下固定 8 个子目录：`00-项目说明`、`01-目标与计划`、`02-项目资料`、`03-执行与进度`、`04-会议与决策`、`05-成果与交付`、`06-数据与反馈`、`07-项目复盘`。创建项目时写入 `00-项目说明/README.md` 并原子更新 `00-总控台/05-项目管理/项目索引.md`。
- 缺字段的负责人/下一步显示「待补充」，不由插件从自由文本猜测；目标/负责人/下一步来自项目说明的约定字段。

## 真实能力

- **阅读与图片**：资料库选中文档默认进入阅读视图（阅读/编辑由共享 `Segmented` 切换，显式动作），正文由 DSH 官方 `MarkdownText` + `MarkdownDelegateProvider` 渲染（标题、列表、表格、代码、引用、KaTeX；图片灯箱复用 `ImageLightbox`）；编辑沿用原 textarea 与 CAS 保存逻辑。文档内相对图片按当前文档目录解析为库根内路径后走 `GET /api/workbench-knowledge/raw?rel=<库内相对路径>`（owner 鉴权；拒绝绝对路径/越界/符号链接逃逸/`.no996`；按扩展名 + 文件头校验 PNG/JPEG/GIF/WebP/AVIF/BMP/SVG；SVG 带沙箱 CSP；单图上限 8 MiB；`ETag` + 304 重验证，替换图片后立即生效）。库外路径、`file://`、`data:` 不渲染；远程 http(s) 图片沿用官方渲染器行为。文本内相对 `.md/.txt` 链接与行内文件提及在当前阅读器打开。
- **原生右侧栏分屏阅读**：文档阅读页右上角的「分屏阅读」按钮通过官方 `ctx.sidebarRight.openContent(kind, { rel }, { key: 'knowledge-reader' })` 在对话右侧打开/更新同一个阅读标签（复用主面板的 `MarkdownReader` 组件，不在右侧栏嵌套分屏按钮）。当前在知识库主面板时先 `layout.selectPanel(null)` 回到对话，等 `sidebarRight.mounted` 给出会话后再打开；没有可用会话时提示「请先新建或选择一个会话，再使用分屏阅读」并留在主面板。`openTabs`/`closeIn` 只清理本插件 kind 的标签。
- **统一界面基础层（界面 v3）**：记忆与知识库共用 `shared/workbench-ui/client/`（`tokens.css` 的 `--wb-*` 语义令牌与版式类；`ui.tsx` 的 `PageShell`/`PageHeader`/`PageBody`、`Button`/`IconButton`/`Pressable`、自绘 `Select`/`SearchField`/`Input`/`TextArea`/`Segmented`/`MenuButton`/`Dialog`/`ConfirmDialog`/`SideSheet`/`StatsStrip`/`NavRow`/`Chip`/`Banner`/`EmptyState`/`Skeleton`/`InfoHelp`；`api.ts` 的 `createApiClient`/`ApiError`/`describeWorkbenchError`）。页面统一 64px `PageHeader`（标题 + 同排下划线页签「总控台 / 资料库 / 项目 / 技能库 / 最近更新」+ 状态点/同步/添加资料/数据根设置；≤960px 折两行）与满版 `PageBody`，已移除底部版本/数据根页脚；下拉为 portal 自定义 listbox（无原生 `<select>`），官方 primitives 仅用于图标、Tooltip、Checkbox、Switch、MarkdownText、ImageLightbox；颜色只用 `--wb-*` / `--dsw-alias-*`，不写死颜色。
- **目录树与文档读写**：浏览、搜索（标题/正文，默认排除 `10-历史归档`，支持 `includeArchive` 显式包含）、新建、编辑/保存（`expectedHash` CAS，冲突 `409 HASH_CONFLICT`）、移动、软删除到 `.no996/trash/`（需 `confirm: true`）。文本类 `.md/.markdown/.txt/.json/.jsonl/.yaml/.yml/.csv` 可编辑；二进制只标识、不解析。
- **本地自动更新**：Host 独占 `fs.watch(root, { recursive: true })` 与 2.5 秒兜底轮询（`NO996_KNOWLEDGE_POLL_MS` 可调）。文件新增/修改/移动/删除后按内容哈希增量对账，递增 `libraryRevision` 并记录 `changes`；内容哈希不变（包括自己保存触发的监听回声）不增加修订。监听失败自动降级 `watcher: 'poll'` 并在面板显示。
- **跨面板一致**：Client 以 `GET /changes?since=<revision>&wait=20000` 长轮询 + 2.5 秒 `/meta` 兜底；修订变化或 `reset` 时重新拉取 `tree/projects/skills/meta`。总控台、项目卡片（含 `drafts` 只提示、不替换正式交付）、已展开搜索结果与会话右栏都无需手动刷新；写操作成功后立即刷新。
- **根离线与恢复**：库根目录失联时 `meta.missingRoot: true`，保留已索引的 docs/skills 状态，不把离线当作全库删除；根恢复或外部初始化后通过低频轮询自动重新对账并恢复监听。
- **人工确认交付**：`delivery/set` 只能由人指定项目目录内真实存在的文件；新增交付草稿只进入 `drafts` 提示，不顶替之前确认的正式版。项目内新增更新文件时 `drafts` 最多列出 10 个。
- **本地 Skill 识别**：仅识别 `08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md` 为一项技能资产。整包清单哈希决定注册修订；资源文件变化生成新 revision，重复扫描不新增。校验 frontmatter 的 `name` + `description`；缺字段/格式错误时保留上次有效记录并标 `valid:false,status:'invalid',error`，不递增本地有效修订。展示来源（`local`）、声明版本或本地修订 `rN`、整包 hash、最近变更、DSH 生效版本「未知（插件不安装、不启用）」。**脚本只存放，不执行、不联网、不安装、不启用、不注入指令、不扫描宿主技能目录。**
- **会话右栏**：使用当前真实 `sessionId`（非“最近会话”兜底）。`/session/binding/get|set` 持久化会话与项目的绑定及已选取资料（pinned）；右栏展示绑定项目、下一步、最新交付、更新提示（每会话记录已读修订，库有更新时提醒并可点「知道了」）、已选资料；支持项目下拉、选取/取消资料、「打开知识库」与快捷页签。未绑定、项目缺失、无会话、未初始化、离线、只读、绑定失败分别显示。打开主面板走模块级 intent → `layout.selectPanel('no996.workbench-knowledge')` → `dismissOverlay()`，主面板据此定位项目、文档、技能或最近更新。
- **只读与锁冲突**：`meta.readOnly/lockConflict` 时右栏和主面板显示只读原因并禁用写按钮。

## 数据、根路径与安全

- 知识库原件是普通 Markdown/资源文件；插件私有状态仅在 `<库根>/.no996/`（`knowledge-state.json`、`host.lock`、`trash/`），可重建，不是第 12 个可见业务目录。
- **根解析优先级**：`config.dataRoot`（Host 覆盖层） > 环境变量 `WORKBENCH_KNOWLEDGE_DATA_ROOT` > 面板 `POST /config` 持久化的设置 > 环境变量 `NO996_WORKBENCH_DATA_ROOT` 的默认建议 `<workbench>/超级AI助理`（仅建议，**确认初始化前不创建**）。
- 设置文件为 `<设置目录>/no996-workbench-knowledge.json`；设置目录优先 `NO996_KNOWLEDGE_SETTINGS_DIR`，否则 `<DSH_HOME>/plugin-data`（仅显式 `DSH_HOME`）。锁定来源（`config.dataRoot` / 显式 `WORKBENCH_KNOWLEDGE_DATA_ROOT`）下 `POST /config` 返回 `403 ROOT_LOCKED`。
- **根校验**：拒绝相对路径、盘根、HOME 本身、`DSH_HOME` 本身、`MyBrain` 投影目录、`workbench/memory-engine`、`.no996` 等私有目录、与 `MyBrain`/记忆引擎的交叉包含、路径穿越、越界符号链接/junction。工作台布局 `<dataRoot>/超级AI助理` 与同级 `<dataRoot>/MyBrain` 被允许。
- **单写锁**：每规范化库根一个 `.no996/host.lock`（`pid` + `instanceId` + 时间）。另一存活实例（含同进程不同实例）持锁时本实例为只读：`meta.readOnly: true`、`lockConflict`，全部写动作返回 `423 LIBRARY_LOCKED`，不覆盖持有者的状态文件；持锁实例关闭后下一请求/轮询自动接管；死进程或损坏的陈旧锁可接管。
- **鉴权**：同源前缀 `/api/workbench-knowledge` 注册在官方 `webServer`，`auth: 'required'` 由官方 `connection` 服务做 Cookie/凭据与同源 Host/Origin 栅栏；插件再次要求 `peer.principal.kind === 'owner'` 且会话未中止。匿名 401，非 owner/跨源 403。只允许本地 owner；没有团队 ACL 模拟。
- 请求体上限 2 MiB，文本文件上限 1 MiB；错误只返回 `{error:{code,message,action}}`，不回显请求体、凭据、绝对路径或堆栈；响应 `cache-control: no-store`、`x-content-type-options: nosniff`。
- 插件不发起任何模型调用或云同步；不联网；Skill 资源仅读写文本/清单，不执行。

## HTTP API（同源 `/api/workbench-knowledge`）

| 方法与路径 | 说明 |
|---|---|
| `GET /meta` | 插件版本、根来源/错误、初始化、`libraryId`、`revision`、docs/skills/projects 数量、`missingRoot`、`watcher`、`lastScanAt/lastChangeAt`、`readOnly/lockConflict`、`settingsEditable`、模板 |
| `POST /config` `{dataRoot}` | 校验并持久化新库根并 rebind；锁定来源 403；未初始化时自动进入初始化向导 |
| `POST /bootstrap/preview` `{dataRoot?}` | 只读预览 11 目录 `status: missing/existing/conflict` 与可选 `children` 模板，不创建 |
| `POST /bootstrap/confirm` `{dataRoot?, subdirs?, includeTemplates?, fullSubdirs?}` | 只补缺创建；返回 `created/existing/conflicts` 与新 meta |
| `GET /tree` | 目录树（跳过 `.no996/.git/node_modules` 与符号链接/临时文件） |
| `GET /projects`、`POST /project/create`、`POST /delivery/set` | 项目列表（goal/owner/next/delivery/drafts）、创建（8 子目录 + 索引）、人工设为最新交付 |
| `POST /document/read|save|create|move|delete` | 文档读写/CAS 保存/新建/移动/软删除（删除需 `confirm:true`） |
| `POST /search` `{query, limit?, includeArchive?}` | 内容 + 文件名搜索，默认排除归档 |
| `GET /changes?since=N&wait=ms`、`GET /changes?all=1` | 增量变更（批次带 `revision`，`reset` 提示全量重拉）；`wait` 0–25000ms 长轮询；`all=1` 为最近更新历史模式 |
| `GET /skills` | 已识别本地 Skill 资产清单（name/description/version/revision/hash/valid/status/error/files/source/hostEffective/updatedAt） |
| `POST /session/binding/get` `{sessionId}`、`POST /session/binding/set` `{sessionId, projectId?, pinned?, expectedRevision?}` | 会话—项目绑定、已选资料（仅库内安全相对路径）与乐观并发校验 |
| `POST /sync` | 手动立即对账（只读实例也可调用，仅内存更新） |
| `POST /inbox/offer` `{dedupeKey,title,content,source}` | 按去重键向 `03-收集箱/03-聊天记录/` 写入待确认摘录（M2 会话归集扩展点） |

## M2 Host 内部授权桥（`no996KnowledgeV1`，不经 HTTP）

知识库 Host 的 `apply(ctx, config)` 通过官方 Cordis `ctx.provide('no996KnowledgeV1', service)` 暴露同进程内部服务，由与 HTTP 路由相同的 `KnowledgeController / KnowledgeLibrary` 实例提供；单装行为与全部旧接口不变，没有任何新 HTTP 路由或浏览器可见入口。卸载/停用时 `ctx.provide` 释出服务并清空监听，已持有的服务对象降级为 `LIBRARY_DISPOSED`。契约类型见 `shared/knowledge-bridge-contract.ts`。

| 方法 | 返回与边界 |
|---|---|
| `searchAuthorized(query, {limit=5, scope?})`（别名 `search`） | `{available, items:[{id:'kb:<rel>',rel,title,excerpt,hash,revision}], libraryId?, revision?, reason?}`。只遍历已扫描 `state.docs` 中的文本文档；默认排除 `10-历史归档`、`03-收集箱`（待审）、`.no996`、二进制、超 1 MiB 与不可读/越界文件；`hash` 为实时内容 sha256，`revision` 为当前库 revision。`scope` 可为 rel 前缀字符串、前缀数组或 `{relPrefix\|prefix\|relPrefixes\|prefixes, projectId\|projectIds, includeInbox?}`；归档永不出现在结果中。异常/越界/不可用不抛错：`available:false, items:[], reason`（`DATA_ROOT_UNCONFIGURED`/`ROOT_MISSING`/`NOT_INITIALIZED`/`LIBRARY_LOCKED`/`LIBRARY_DISPOSED`…）。 |
| `resolveAuthorized(refOrRel)`（别名 `resolve`） | 接受 `kb:<rel>`、纯 rel 或 `{id\|rel\|ref, libraryId?}`；实时读取授权文件并按内容计算 sha256，返回 `{available:true,id,rel,title,hash,revision,libraryId}`；缺失/外部删除/软删/未索引/越界/符号链接/归档/超大/只读冲突/旧库 `libraryId` 不匹配时 `{available:false, reason}`（`NOT_FOUND`/`NOT_INDEXED`/`ARCHIVED`/`INVALID_PATH`/`LIBRARY_CHANGED`/`LIBRARY_LOCKED`…）。不依赖变更通知也能发现原件变化。 |
| `offerCollection({turnKey,sessionId,title?,content,sources,reason?})` | 仅向 `03-收集箱/03-聊天记录/` 写入待确认 Markdown 摘记（`status: pending`，`source: memory-collection`），不覆盖已有文件（`flag:'wx'`）、不自动确认、不接受任意路径；幂等键 `memory:<trimmed turnKey>`，去重同时反射既有 `state.offers`（包括旧 `POST /inbox/offer` 写入的键）。成功返回 `{ok:true,duplicate,rel,revision,status:'pending',libraryId}`；校验/只读/未初始化/缺失根/停用返回 `{ok:false,duplicate:false,status:'rejected',error:{code,message}}`，不抛异常。约束：`turnKey` 非空≤200、`sessionId` 非空≤200、`content` 为引擎生成短摘记≤4000 码点、`sources` 数组≤20 且每项至少有 `id` 或安全 `rel`，仅持久化 `{id,rel,hash,title}` 元数据（忽略 `kind/version/revision/excerpt` 等额外字段，兼容记忆来源与知识来源混传）。错误码：`INVALID_INPUT`/`INVALID_TURN_KEY`/`INVALID_SESSION_ID`/`INVALID_TITLE`/`INVALID_CONTENT`/`CONTENT_TOO_LONG`/`INVALID_SOURCES`/`TOO_MANY_SOURCES`/`INVALID_REASON`（校验失败 400）、`NOT_INITIALIZED`/`ROOT_MISSING`（409）、`LIBRARY_LOCKED`（423）、`LIBRARY_DISPOSED`/`LIBRARY_UNAVAILABLE`/`OFFER_FAILED`（503/500）。写入后立即 `persist` + `reconcile` 更新索引并递增 `revision`。 |
| `onChange(listener)` | 返回幂等 `unsubscribe`。`reconcile` 检测到本库 docs 新增/修改/删除/移入归档（含新归集文件、外部编辑经 watcher/poll 对账）时通知 `{type:'docs-changed', libraryId, revision, at, reason, changes:[{revision,type,rel,at}]}`；重配根后通知 `{type:'library-rebound',...}`，Host dispose 时通知 `{type:'library-disposed',...}` 并清空监听。监听器抛错/异步拒绝不影响对账与其他监听器。重配根后同一服务立即指向新 `KnowledgeLibrary`，旧根路径/旧 `libraryId` 的引用失效。 |

- 该服务只通过 Cordis 内部 `ctx.provide` 可见；没有对应 HTTP 路由，也不向任意浏览器暴露。读取方法在服务停用、根缺失、未初始化或只读锁冲突时返回 `available:false` 让记忆侧降级；归集写入额外拒绝只读实例并保持持锁者状态文件逐字节不变。
- `createKnowledgeServer()` 返回对象附带 `.service`（同一 bridge 实例）供隔离测试；`createKnowledgeBridge(getLibrary, options)` 亦可单独导入测试。`src/host.js` 构建为 `lib/host.js`。

## 安装与独立运行

```sh
# 1) 构建 Host + Client（仓库根，Node 24）
node_modules/node/bin/node.exe plugins/workbench-knowledge/scripts/build.mjs
# 产物：lib/host.js、lib/client.js

# 2) 官方 bundle 安装进目标 profile（示例用隔离 DSH_HOME）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-knowledge

# 3) 启动官方 Host（不注入任何工作台环境变量也能单装使用；首次在面板里填库路径）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js --profile web --no-open --host 127.0.0.1 --port 0
```

- 作为官方 bundle 安装后出现在「插件 → 已安装」列表，可用官方开关停用/启用；停用或卸载不会删除库文件。
- 工作台默认装配时由 `server/workbench-app/adapter.ts` 在启动每个空间的官方 Host 前调用官方 `dsh plugin --profile web add` 登记到该空间独占的 `DSH_HOME`，不再写入 runtime overlay（避免重复加载）；`--disable-plugin no996-workbench-knowledge` / `--baseline` 会把它移出 profile 的 `dsh.profile.bundles`（保留依赖与数据）。
- Host-only 试用可在隔离测试里用 `--patch plugins/workbench-knowledge/cordis.patch.yml`，但 Client 面板只有按 bundle 安装后才由官方 Client 提供。
- 隔离测试可设置：`NO996_KNOWLEDGE_SETTINGS_DIR`（设置目录）、`NO996_KNOWLEDGE_POLL_MS`（轮询周期，默认 2500ms）、`NO996_WORKBENCH_DATA_ROOT`（默认建议库根），以及宿主 `DSH_HOME`。

## 验证入口

```sh
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/*.test.mjs
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/official-host.integration.mjs
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-knowledge/browser-e2e.mjs
```

- Host 单测覆盖 11 目录/8 子目录、零覆盖初始化与可选模板、项目/交付/草稿、CAS/移动/软删除、搜索归档、越权/路径穿越/符号链接、鉴权/错误码、长轮询与外部写入、重复扫描稳定、离线恢复、单写锁/陈旧锁接管、本地 Skill 整包修订/无效保留/不执行、会话绑定；`bridge-service.test.mjs` 另覆盖 `no996KnowledgeV1` 的 `ctx.provide`/释放、授权检索与归档/待审/私有/超大过滤、scope 前缀/项目、默认与钳制 limit、实时内容哈希与外部修改/删除/归档/越界不可用、归集幂等/仅写 03 待确认/不覆盖/元数据白名单/`state.offers` 反射、校验错误码、未初始化/缺失根/只读第二实例拒写、watcher 变更通知/退订/监听器隔离/dispose、重配根后旧根引用失效。
- 浏览器 E2E 使用临时 `DSH_HOME`、临时数据根、官方 Host 与 headless Chrome，不调用真实模型、不读真实用户数据。

## 未验 / 边界（诚实清单）

- **远程 Skill 订阅/暂存/换版**：未实现（T10 属下一版）。当前只做本地 Skill 识别与版本记录，不联网、不安装、不启用、不写宿主技能目录。
- **M2 自动链路**：本包 Host 侧已提供内部 `no996KnowledgeV1`（授权检索/实时来源核验/受限归集/变更通知）与 `session/binding`、`inbox/offer`；每轮对话自动召回/注入、调用 `onChange` 清理缓存与 `offerCollection` 的接线在记忆插件/工作台侧，本包不声称自动链路已在本包内接通。
- 仅验证 Chrome + DSH `0.3.0-rc.4` + Node 24.22.3；未验证其他浏览器/桌面安装器实机/多进程同时首次初始化同一 HOME 的压力场景（同进程双实例与陈旧锁已测）。
- 大型二进制资源（>8 MiB）的 Skill 整包清单使用大小+mtime 摘要而非全内容哈希；普通文本资源为内容哈希。
- 未做真实团队权限/多用户 ACL（首版仅本地 owner），未做 FTS/Embedding 索引。
