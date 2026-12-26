# no996-workbench-knowledge · 知识库（官方 DSH Web Host + Client 插件）

本地知识库插件：可独立安装进官方 DSH Web（`0.3.0-rc.4`）任一 profile，也可由工作台默认装配；不依赖记忆插件或启动器。提供 11 大目录、项目模板、本地文档读写与搜索、自动更新、本地 Skill 识别、右侧栏分屏阅读与会话右栏摘要。

- 包名 `no996-workbench-knowledge` `0.4.0`（V2.0 系列；本轮新增用户/开发者模式与齿轮设置页）；`engines.dsh: >=0.3.0-rc.4 <0.4.0-0`
- Host `lib/host.js`（`src/host.js` 打包，仅 Node 内置模块）；Client `lib/client.js`（`window.__ModuleLoader__.load`，React 走官方共享模块表）；元数据 `locale/zh.json`、`locale/en.json`、`icon.svg`

## V2.0 最小可用升级（本轮）

- **导入与权限**：`POST /bootstrap/inspect` 只读扫描目标目录并用临时文件真实探测可写性（自动清理）；返回 `permission`（readwrite/readonly/locked/denied/missing）、文件统计、`kind`（native-complete/native-partial/markdown/mixed/other-kb/empty/unsupported）、`plan` 与建议 `copyTarget`。`POST /library/copy-import {source,target}` 安全复制（目标必须不存在，禁止相同/嵌套/覆盖，跳过 `.git`、`node_modules`、`.no996/host.lock`、`.no996/trash`，失败清理半成品）。只读使用：状态与锁放在 `<settingsDir>/library-state/<libraryId>/`，原目录零写入；文档修改被拒绝（403 `READ_ONLY`），检索/阅读/会话绑定仍可用。
- **已有目录初始化**：`POST /bootstrap/run {dataRoot,mode:'standard'|'index',readOnly?,includeTemplates?,subdirs?}` 启动后台任务，`GET /bootstrap/job?id=` 轮询真实阶段（permission→config→index→verify）、processed/total 与日志。`standard` 创建 11 大目录与规则；`index` 保留原有目录结构，只写 `.no996/knowledge-state.json` 并建立索引。初始化成功前不写设置/registry，失败保留旧库；瞬时 IO 错误自动重试一次。
- **多库登记与会话级选择**：`<settingsDir>/libraries.json` 记录已连接知识库（id = `kb_<sha256(root) 前 16 位>`）和各会话选择。`/libraries`、`/libraries/activate|rename|remove` 管理活动库（remove 只注销，不删除文件）；`/session/selection/get|set` 为每个会话独立保存启用状态与库。默认会话选择活动库并启用；禁用返回 `SESSION_DISABLED`，不会进入检索。工作台启动器建议的未初始化默认目录不展示为可用库。
- **对话入口与面板**：`conversation.input.right` 注册 `no996.knowledge.toggle`（order 81，紧邻记忆按钮 80）书本图标，显示启用/关闭/未初始化/异常并使用 Tooltip 展示当前库；点击优先打开原生右侧栏标签 `no996-knowledge-panel`；无已挂载原生右栏会话时回退到共享 `SideSheet` 抽屉。侧边面板可搜索、提示状态、切换当前库、启停当前会话、重命名/设为活动库；“添加知识库/连接已有知识库/管理知识库”入口齐全。`conversation.session.panel.section` 的旧摘要替换为紧凑摘要（当前库、开关、选择面板入口）。
- **回答来源**：`conversation.chat.turnTail` 注册 `no996.knowledge.sources`，`POST /session/sources {sessionId,turn}` 返回该轮检索命中的知识条目（标题、知识库名、摘要）。界面明确说明“检索命中不代表每条都被引用”。命中记录在 Host 内存中按 `${sessionId}:${turn}` 去重，重启后清空。
- **记忆联动**：`prepareClaim` 读取知识库会话选择（`enabled/libraryId/reason`），启用时把 `libraryId/sessionId/turn` 随 knowledge scope 传递；禁用时 `knowledgeSkipReason=SESSION_DISABLED`。`shared/knowledge-bridge-contract.ts` 的 scope/result schema 仅新增可选字段，旧调用兼容。**限制**：记忆自动召回暂停（paused）时本轮不会单独召回知识库；独立于大脑暂停的“知识库单独召回”留待后续。
- **欢迎→确认→进度→完成**：首次进入知识库为居中欢迎页（书本图标、标题说明、初始化/连接已有两个真实分流入口、库位置/权限底栏）；选择目录后只读扫描并展示权限提示（复制并导入/重新选择/只读使用）。确认页展示真实统计、识别类型、标准库/保留原结构、将创建项、排除规则（折叠）、不修改已有文件声明；进度页轮询真实任务阶段和计数（total>0 才显示百分比）可看日志、失败重试；完成页展示库名/已索引数/状态并提供“进入知识库/在对话中启用”。复用 `shared/workbench-ui` 控件与语义令牌，深浅色由工作台主题决定。
- **选文件夹与紧凑布局（体验优化）**：选位置页提供一个可编辑的文件夹字段、官方原生 `uiWorkspace.pickDirectory()` 系统文件夹选择按钮（选好后自动只读检查）和「检查并继续」按钮，也可直接输入或粘贴路径后按回车。确认页与受限页使用同一条紧凑位置栏：完整路径、复制、更换/重新选择都在同一行/块内；确认页宽容器下左右两栏（左：位置/权限/统计/文件类型，右：初始化方式/预计变更/安全说明/主按钮），窄容器自动单列；返回按钮固定在页头右上角；欢迎/完成页保持居中，普通工作流顶部与侧边间距收紧。普通 Markdown 或混合文件夹会在识别类型处明确提示“无需整理成标准目录，保留原有文件夹结构即可”，默认选「保留原有结构」建索引。
- **本轮明确不做（后续）**：全文倒排/向量索引、Office/PDF 解析、跨库联合检索、基于历史答案的“实际引用”判定、思考中的多确认步骤队列、测试/记忆 paused 下的独立知识库召回。`offerCollection` 仍走 active 库。

## 本轮更新：项目自动发现、项目大厅与项目详情（2026-12-24）

- **项目发现**：扫描对账后会自动发现并登记标准项目（`04-业务项目/[分类]/<项目>/00-项目说明/README.md`，也兼容无分类层）；未登记项目须有合法 `project_id`，或有标题、非空「目标」章节及至少 4 个标准子目录佐证。普通分类目录或单独 README 不算项目。重复扫描幂等；同 ID 冲突不抢绑定；登记路径消失且新路径唯一可迁移。只读库只写外部状态，不改源目录。
- **项目字段**：`GET /projects` 在原字段外增补 `title/status/startedAt/updatedAt/background/currentProgress/completed/doing/history`，均取自项目说明 frontmatter 与约定章节，缺失不推测。技能公开结果增补 `displayName/category/input/output/example` 可选字段。
- **演示初始化**：新建标准库确认页可勾选「创建示例项目和资料」并随 `POST /bootstrap/run` 传 `includeExamples:true`；仅目标原本不存在或真实为空、可写、标准模式时播种 9 个项目、资料/交付、2 份业务文档与 6 个技能说明，逐项幂等且不覆盖已有内容。连接已有库、只读与仅索引模式不播种。
- **界面**：用户版普通首次进入默认落在项目大厅（开发者版仍为总控台，显式跳转优先）；总控台前 5 项目、项目大厅卡片、最近更新均可进入整页项目详情并返回原位置。星标为浏览器本地偏好，按库隔离；资料库、阅读器、会话绑定与右侧栏摘要保持不变。参见[工作台显示模式](../../docs/MEMORY-KNOWLEDGE-MODES.md)和[开发指南](../../docs/DEVELOPER-GUIDE.md)。

## 原生落座点

- `sidebar.panellist`：`id: no996.workbench-knowledge`，`order: 45`，label「知识库」；与 `main` 同 key，不自动选中。
- `main`：`key: no996.workbench-knowledge`；总控台 / 资料库 / 项目 / 技能库 / 最近更新。
- `conversation.session.panel.section`：`id: no996.knowledge.summary`，`order: 60`，label「知识库」；追加于 `conversation.chat.aside`，不替换、不搬运 DOM、不嵌 iframe。
- `sidebar.right.pane.tab` / `…tab.title`：`key: no996.workbench-knowledge/reader`（仅官方右侧栏服务可用时注册）；kind `no996-knowledge-reader`、`keepMounted: true`，分屏/浮动/全屏/折叠由官方提供。

Client `inject=['slots','layout']`，manifest `dsh.client.inject` 含 conversation、layout、sidebar-right；右侧栏经 `ctx.inject(['sidebarRight','sidebarRightTabs'], …)` 可选接入，缺失时其余功能照常；样式经 `ctx.effect` 注入 `<style data-plugin="no996-workbench-knowledge">`（`shared/workbench-ui/client/tokens.css` 在前、`styles.css` 在后），颜色只用 `--dsw-alias-*` 并限域 `.nkb-*`/`.wb-*`；停用/卸载释放槽位、样式、定时器、长轮询、监听及仅属本插件 kind 的右栏标签（`openTabs`+`closeIn`）；不改核心、官方 bundle 或第三方产物，不建第二页面入口。

## 目录、初始化与项目模板

首次使用选「创建新库」或「连接已有库」：先 `bootstrap/preview` 只读检查，再 `bootstrap/confirm` 只补缺，绝不覆盖已有文件或目录。

- 一级目录（顺序固定）：`00-总控台`（主页/目标/负责人/下一步/交付入口/项目索引，只存摘要与指针）、`01-关于我`（长期事实/原则/偏好）、`02-用户与客户`（档案/需求/承诺/沟通原件）、`03-收集箱`（暂存；待确认归 `03-收集箱/07-待确认与待分类`）、`04-业务项目`（项目/会议/执行/交付）、`05-学习与情报`（外部原文，留作者/来源/日期/链接）、`06-知识与方法论`（提炼/适用条件/验证）、`07-内容资产`（作品/案例/图片）、`08-AI工具与工作流`（工具/模板/提示词/工作流；Skill 在 `01-Skills技能库`）、`09-复盘与成长`（记录/复盘/认知变化）、`10-历史归档`（归档；搜索默认排除，可显式包含）。
- 二级目录为可选模板：`preview` 返回各一级目录的 `children`；`confirm.subdirs` 只接受一级名或 `一级/模板子目录`；`includeTemplates:true`（兼容 `fullSubdirs:true`）一次建全。初始化额外创建 `00-总控台/05-项目管理/` 与 `00-总控台/08-系统管理规则/目录规则.md`（仅不存在时写入）。
- 项目模板：`04-业务项目/[可选业务分类]/项目名/` 下固定 8 子目录 `00-项目说明`、`01-目标与计划`、`02-项目资料`、`03-执行与进度`、`04-会议与决策`、`05-成果与交付`、`06-数据与反馈`、`07-项目复盘`；创建时写 `00-项目说明/README.md` 并原子更新 `00-总控台/05-项目管理/项目索引.md`；目标/负责人/下一步取约定字段，缺失显示「待补充」，不猜自由文本。

## 核心能力与界面

- **阅读与图片**：默认阅读视图（阅读/编辑由共享 `Segmented` 切换），正文由官方 `MarkdownText` + `MarkdownDelegateProvider`（含 KaTeX）渲染，灯箱复用 `ImageLightbox`，编辑沿用 textarea + CAS。文档内相对图片按文档目录解析为库根内路径，经 `GET /api/workbench-knowledge/raw?rel=<库内路径>`：仅 owner，拒绝绝对路径/越界/符号链接逃逸/`.no996`，按扩展名+文件头校验 PNG/JPEG/GIF/WebP/AVIF/BMP/SVG（SVG 带沙箱 CSP），单图 ≤8 MiB，`ETag`+304 重验证；库外、`file://`、`data:` 不渲染，远程 http(s) 沿用官方行为；相对 `.md`/`.txt` 链接与行内文件提及在当前阅读器打开。
- **分屏阅读**：文档页按钮经 `ctx.sidebarRight.openContent(kind, {rel}, {key:'knowledge-reader'})` 打开/更新同一标签并复用 `MarkdownReader`；在主面板时先 `layout.selectPanel(null)` 回对话，待 `sidebarRight.mounted` 有会话再开，无会话提示「请先新建或选择一个会话，再使用分屏阅读」并留在主面板；只清本插件 kind。
- **界面基础层**：与记忆共用 `shared/workbench-ui/client/`（`--wb-*` 令牌、页面壳与自绘控件、`createApiClient`/`describeWorkbenchError`）。统一 64px `PageHeader`（标题 + 页签 + 状态/同步/添加资料/数据根设置，≤960px 折两行）+ 满版 `PageBody`；下拉为 portal listbox（无原生 `<select>`）；官方 primitives 仅用于图标、Tooltip、Checkbox、Switch、`MarkdownText`、`ImageLightbox`；颜色只用 `--wb-*`/`--dsw-alias-*`。
- **文档与自动更新**：目录树、搜索（默认排除归档）、新建、CAS 保存（`expectedHash`，冲突 `409 HASH_CONFLICT`）、移动、软删除到 `.no996/trash/`（需 `confirm:true`）；可编辑 `.md/.markdown/.txt/.json/.jsonl/.yaml/.yml/.csv`，二进制只标识不解析。Host 独占 `fs.watch(root, {recursive:true})` + 2.5s 轮询（`NO996_KNOWLEDGE_POLL_MS` 可调），按内容哈希对账、递增 `libraryRevision` 并记 `changes`（哈希不变不增修订），监听失败降级 `watcher:'poll'`。Client 以 `GET /changes?since=<revision>&wait=20000` 长轮询 + 2.5s `/meta` 兜底，修订变化或 `reset` 时重拉 `tree/projects/skills/meta`；各面板与右栏自动更新，写后立即刷新。
- **离线、交付与只读**：库根失联时 `meta.missingRoot:true`，保留已索引 docs/skills，不视为全库删除；根恢复或外部初始化后低频轮询重新对账并恢复监听。`delivery/set` 只能由人指定项目目录内真实存在的文件；新增交付只进 `drafts` 提示（最多 10 个），不顶替已确认正式版。`meta.readOnly/lockConflict` 时显示原因并禁用写按钮。
- **本地 Skill**：仅认 `08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md`；整包清单哈希决定修订，资源变化生成新 revision，重复扫描不新增。校验 frontmatter `name`+`description`，缺失/格式错误保留上次有效记录并标 `valid:false,status:'invalid',error`，不递增修订。展示来源 `local`、声明版本或本地修订 `rN`、整包 hash、最近变更与 DSH 生效版本「未知（插件不安装、不启用）」。**脚本只存放，不执行、不联网、不安装、不启用、不注入指令、不扫描宿主技能目录。**
- **会话右栏**：使用真实 `sessionId`（不以“最近会话”兜底）；`/session/binding/get|set` 持久化绑定项目与已选资料（pinned）；显示绑定项目、下一步、最新交付、更新提示（按会话记录已读修订，可「知道了」）与已选资料；支持项目下拉、选取/取消资料、「打开知识库」与快捷页签；未绑定/项目缺失/无会话/未初始化/离线/只读/绑定失败分别显示。打开主面板：模块级 intent → `layout.selectPanel('no996.workbench-knowledge')` → `dismissOverlay()`。

## 数据、根解析与安全

- 原件为普通 Markdown/资源文件；私有状态仅在 `<库根>/.no996/`（`knowledge-state.json`、`host.lock`、`trash/`），可重建。
- **根优先级**：`config.dataRoot` > 显式 `WORKBENCH_KNOWLEDGE_DATA_ROOT` > 持久化设置 > `NO996_WORKBENCH_DATA_ROOT`（兼容 `WORKBENCH_DATA_ROOT`）的建议 `<workbench>/超级AI助理`（仅建议，确认初始化前不创建）。设置文件 `<设置目录>/no996-workbench-knowledge.json`（目录优先 `NO996_KNOWLEDGE_SETTINGS_DIR`，否则显式 `<DSH_HOME>/plugin-data`）；锁定来源下 `POST /config` 返回 `403 ROOT_LOCKED`。
- **根校验**：拒绝相对路径、盘根、HOME/`DSH_HOME` 本身、`MyBrain` 投影、`workbench/memory-engine`、`.no996` 等私有目录、与 MyBrain/记忆引擎交叉包含、路径穿越、越界符号链接/junction；允许 `<dataRoot>/超级AI助理` 与同级 `<dataRoot>/MyBrain`。
- **单写锁**：每规范化库根 `.no996/host.lock`（`pid`+`instanceId`+时间）。另一存活实例（含同进程双实例）持锁时本实例只读（`meta.readOnly:true`、`lockConflict`），写动作 `423 LIBRARY_LOCKED`，不覆盖持有者状态文件；持锁者关闭后下一请求/轮询自动接管，死进程或损坏陈旧锁可接管。
- **鉴权与边界**：`/api/workbench-knowledge` 注册于官方 `webServer`，`auth:'required'` 由官方 `connection` 做 Cookie/凭据与同源 Host/Origin 栅栏；插件再要求 `peer.principal.kind === 'owner'` 且会话未中止（匿名 401，非 owner/跨源 403，仅本地 owner，无团队 ACL）。请求体 ≤2 MiB，文本文件 ≤1 MiB；错误仅返回 `{error:{code,message,action}}`，不回显请求体/凭据/绝对路径/堆栈；响应 `cache-control: no-store`、`x-content-type-options: nosniff`。不调模型、不云同步、不联网；Skill 资源只读写文本/清单、不执行。

## HTTP API（同源 `/api/workbench-knowledge`）

| 方法与路径 | 说明 |
|---|---|
| `GET /meta` | 版本、根来源/错误、初始化、`libraryId`、`revision`、数量、`missingRoot`、`watcher`、`lastScanAt/lastChangeAt`、`readOnly/lockConflict`、`settingsEditable`、模板 |
| `POST /config` `{dataRoot}` | 校验/持久化并 rebind；锁定来源 403；未初始化则进入向导 |
| `POST /bootstrap/preview` `{dataRoot?}` / `POST /bootstrap/confirm` `{dataRoot?, subdirs?, includeTemplates?, fullSubdirs?}` | `preview` 只读返回 11 目录 `missing/existing/conflict` 与 `children`；`confirm` 只补缺，返回 `created/existing/conflicts` 与新 meta |
| `GET /tree` | 目录树（跳过 `.no996/.git/node_modules`、符号链接、临时文件） |
| `GET /projects`、`POST /project/create`、`POST /delivery/set` | 项目列表（goal/owner/next/delivery/drafts）、创建（8 子目录+索引）、人工设交付 |
| `POST /document/read\|save\|create\|move\|delete` | 读写、CAS、新建、移动、软删除（需 `confirm:true`） |
| `POST /folder/create` `{parent, name}` | 在已有父目录下新建一个真实空文件夹；仅接受库根相对路径，父目录须已存在且不是符号链接，目标不存在时不覆盖；拒绝 `.no996`/路径穿越/分隔符名称；成功后递增 `revision` 并记 `folder-added` 变更，`GET /tree` 立即返回空目录；只读/锁定/未初始化按错误码 fail closed |
| `GET /persona/catalog` | 实时列出当前绑定知识库中的正式角色与模板；未初始化/离线/未绑定返回 `available:false` 与原因及空清单，不合成内置卡片 |
| `POST /persona/templates/init` | 在当前知识库根相对目录 `01-关于我/人设模板/` 一次性写入随插件包发布的默认模板种子；仅 `readwrite` 且已初始化的库可写，只读/锁定/未初始化返回错误且不写文件 |
| `POST /search` `{query, limit?, includeArchive?}` | 正文+文件名搜索，默认排除归档 |
| `GET /changes?since=N&wait=ms`、`GET /changes?all=1` | 增量变更（带 `revision`/`reset`）；`wait` 0–25000ms 长轮询；`all=1` 为最近更新历史 |
| `GET /skills` | Skill 清单（name/description/version/revision/hash/valid/status/error/files/source/hostEffective/updatedAt） |
| `POST /session/binding/get` `{sessionId}`、`POST /session/binding/set` `{sessionId, projectId?, pinned?, expectedRevision?}` | 会话—项目绑定、已选资料（仅库内安全相对路径）与乐观并发 |
| `POST /sync` | 立即对账（只读实例可调用，仅内存） |
| `POST /inbox/offer` `{dedupeKey,title,content,source}` | 按去重键向 `03-收集箱/03-聊天记录/` 写待确认摘录 |

## 进程内授权桥 `no996KnowledgeV1`（不经 HTTP）

`apply` 经 Cordis `ctx.provide('no996KnowledgeV1', service)` 暴露同进程服务（与 HTTP 共用 `KnowledgeController`/`KnowledgeLibrary`），无新增 HTTP 路由或浏览器入口；停用/卸载释出服务并清空监听，已持有对象降级 `LIBRARY_DISPOSED`。契约见 `shared/knowledge-bridge-contract.ts`。

- `searchAuthorized(query, {limit=5, scope?})`（别名 `search`）：返回 `{available, items:[{id:'kb:<rel>',rel,title,excerpt,hash,revision}], libraryId?, revision?, reason?}`。只遍历已扫描 `state.docs` 文本；排除 `10-历史归档`、`03-收集箱`、`.no996`、二进制、>1 MiB 与不可读/越界文件；`hash` 为实时 sha256。`scope` 支持 rel 前缀/数组或 `{relPrefix\|relPrefixes, projectId\|projectIds, includeInbox?}`（归档永不出现）；异常不抛错，返回 `available:false, items:[], reason`（`DATA_ROOT_UNCONFIGURED`/`ROOT_MISSING`/`NOT_INITIALIZED`/`LIBRARY_LOCKED`/`LIBRARY_DISPOSED`…）。
- `resolveAuthorized(refOrRel)`（别名 `resolve`）：接受 `kb:<rel>`、纯 rel 或 `{id\|rel\|ref, libraryId?}`，实时读取并计算 sha256，返回 `{available:true,id,rel,title,hash,revision,libraryId}`；缺失/删除/软删/未索引/越界/符号链接/归档/超大/只读冲突/旧 `libraryId` 不匹配返回 `{available:false, reason}`（`NOT_FOUND`/`NOT_INDEXED`/`ARCHIVED`/`INVALID_PATH`/`LIBRARY_CHANGED`/`LIBRARY_LOCKED`…）；不依赖变更通知即可发现原件变化。
- `offerCollection({turnKey,sessionId,title?,content,sources,reason?})`：仅写 `03-收集箱/03-聊天记录/` 待确认 Markdown（`status:pending`、`source:memory-collection`），不覆盖（`flag:'wx'`）、不自动确认、不接受任意路径；幂等键 `memory:<trimmed turnKey>`，去重反射既有 `state.offers`（含 `/inbox/offer`）。成功 `{ok:true,duplicate,rel,revision,status:'pending',libraryId}`；失败 `{ok:false,duplicate:false,status:'rejected',error:{code,message}}`，不抛异常。约束：`turnKey` 非空 ≤200、`sessionId` 非空 ≤200、`content` ≤4000 码点、`sources` ≤20 且每项至少有 `id` 或安全 `rel`，仅持久化 `{id,rel,hash,title}`。错误码：`INVALID_INPUT`/`INVALID_TURN_KEY`/`INVALID_SESSION_ID`/`INVALID_TITLE`/`INVALID_CONTENT`/`CONTENT_TOO_LONG`/`INVALID_SOURCES`/`TOO_MANY_SOURCES`/`INVALID_REASON`（400）、`NOT_INITIALIZED`/`ROOT_MISSING`（409）、`LIBRARY_LOCKED`（423）、`LIBRARY_DISPOSED`/`LIBRARY_UNAVAILABLE`/`OFFER_FAILED`（503/500）；写入后立即 `persist` + `reconcile` 并递增 `revision`。
- `onChange(listener)`：返回幂等 `unsubscribe`。对账发现本库 docs 增删改/移入归档（含归集、外部编辑、watcher/poll）通知 `{type:'docs-changed', libraryId, revision, at, reason, changes:[{revision,type,rel,at}]}`；重配根通知 `library-rebound`、dispose 通知 `library-disposed` 并清空监听。监听器失败不影响对账与其他监听；重配根后旧根路径/旧 `libraryId` 引用失效。

- **可选当前人设范围**：`scope` 额外接受 `currentPersonaRel`（别名 `personaRel`）与可选 `currentPersonaHash`（64 位小写 sha256）。提供后人设模板永不参与召回，未选中的其它 `kind: persona` 文档被排除，普通业务资料仍按原规则召回；被选中的角色文档作为必需已验证引用排在结果首位并带 `persona:{required,available,id,rel,title,hash,revision,reason?}`（哈希变化返回 `PERSONA_CHANGED` 并停止注入，模板/非角色/缺失分别给出原因）。`resolveAuthorized` 在相同 scope 下拒绝未选人设与模板（`OUT_OF_SCOPE`/`PERSONA_CHANGED`）。不提供该字段时保持原行为（`personaId/personaIds` 仍按 frontmatter 范围 ID 语义）。

## 人设文档、模板种子与一次性初始化

- **文档即角色**：知识库中的普通 Markdown 文档就是角色或模板，不另建角色库。`kind: persona` 为正式角色（可放任意库内文件夹）；`kind: persona-template` 为模板；旧数据兼容：不在 `01-关于我/人设模板/` 内、且无显式 `kind` 的 `01-关于我/` 下文档仍识别为角色。不要用 frontmatter `persona` 键做标记（桥把它当范围 ID）。
- **默认模板种子**：随插件包发布的 `templates/persona/*.md`（纯通用角色结构与占位说明，不含虚构人物/公司/业绩，也不含任何本机绝对路径），由服务端读取，不进入客户端 bundle。
- **一次性初始化**：仅当当前工作区已绑定且可写的已初始化知识库缺少标记时，`POST /persona/templates/init` 在**该库根内相对目录** `01-关于我/人设模板/` 创建文件夹并以 `wx` 写入带 `kind: persona-template` 的模板。标记 `personaTemplateInit:{version,libraryId,dir,at,files}` 存在该库既有私有状态 `.no996/knowledge-state.json`，按 `libraryId` + `PERSONA_TEMPLATE_VERSION` 判定；已有同名文件/文件夹逐一跳过且绝不覆盖，部分失败不写标记可重试，成功后重启/重绑/再次调用以及用户删除模板后都不会重复播种或复活。只读库（外部只读/锁冲突/未初始化/未绑定）不写入、不写标记、返回真实错误，页面不显示任何内置兜底卡片。

该服务仅 `ctx.provide` 内部可见；停用、根缺失、未初始化或只读锁冲突时读取返回 `available:false` 供记忆侧降级，归集写入额外拒绝只读实例且不改持锁者状态文件。`createKnowledgeServer()` 返回对象附带 `.service` 供隔离测试；`createKnowledgeBridge(getLibrary, options)` 可单独导入。

## 构建、安装与验证

```sh
# 构建 Host + Client（仓库根，Node 24；产物 lib/host.js、lib/client.js；可 --host-only/--client-only）
node_modules/node/bin/node.exe plugins/workbench-knowledge/scripts/build.mjs

# 官方 bundle 安装（临时 DSH_HOME 示例）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add <repo>/plugins/workbench-knowledge

# 启动官方 Host（不注入工作台变量即可单装；首次在面板填库路径）
DSH_HOME=<temp-dsh-home> node_modules/node/bin/node.exe node_modules/@deepseek-ai/dsh/lib/bin.js --profile web --no-open --host 127.0.0.1 --port 0
```

- 安装后可在「插件 → 已安装」停用/启用，不删库文件。工作台默认装配由 `server/workbench-app/adapter.ts` 在每空间官方 Host 启动前经 `dsh plugin --profile web add` 登记到该空间独占 `DSH_HOME`（不写 runtime overlay）；`--disable-plugin no996-workbench-knowledge` 或 `--baseline` 会将其移出 `dsh.profile.bundles`（保留依赖与数据）。Host-only 试用用 `--patch plugins/workbench-knowledge/cordis.patch.yml`，Client 仍需 bundle 安装。测试环境变量：`NO996_KNOWLEDGE_SETTINGS_DIR`、`NO996_KNOWLEDGE_POLL_MS`（默认 2500ms）、`NO996_WORKBENCH_DATA_ROOT`、`DSH_HOME`。

```sh
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/*.test.mjs
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/official-host.integration.mjs
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-knowledge/browser-e2e.mjs
```

- 测试覆盖目录/模板、项目/交付、CAS/软删除、搜索归档、越权/符号链接、鉴权/错误码、长轮询、离线恢复、单写锁/陈旧锁、Skill 修订/不执行、会话绑定、图片 raw；`bridge-service.test.mjs` 覆盖 `ctx.provide`/释放、授权读取/哈希/范围、归集幂等/白名单/只读拒写、通知/dispose、重配根旧引用失效。浏览器 E2E 用临时 `DSH_HOME`、临时数据根、官方 Host 与 headless Chrome，不调真实模型、不读真实用户数据。

## 未验与边界

- 远程 Skill 订阅/暂存/换版未实现；当前仅本地 Skill 识别与版本记录，不联网、不安装、不启用、不写宿主技能目录。
- 本包只提供内部 `no996KnowledgeV1` 与 `session/binding`、`inbox/offer`；每轮自动召回/注入、`onChange` 清缓存与 `offerCollection` 接线在记忆插件/工作台侧，本包不声称已接通。
- 仅验证 Chrome + DSH `0.3.0-rc.4` + Node 24.22.3；未验证其他浏览器、桌面安装器实机、多进程同时首次初始化同一 HOME 的压力场景（同进程双实例与陈旧锁已测）。
- >8 MiB 二进制 Skill 资源清单用大小+mtime 摘要而非全内容哈希；普通文本资源为内容哈希。
- 无真实团队权限/多用户 ACL（仅本地 owner），无 FTS/Embedding 索引。
