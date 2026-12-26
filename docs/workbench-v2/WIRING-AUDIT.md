# V2 接线审计报告（只读审查）

> 审计时间：2026-12-26 08:17–08:48（北京时间）
> 审计基线：分支工作树，`HEAD = b34c0c2`（`feat(workbench): 完善 V2 项目协作与交付链路`）
> 方法：从生产入口（`server/workbench-app/index.ts`、`server/workbench-app/adapter.ts`、`server/control/index.ts`、`server/spaces/index.ts`、`plugins/workbench-business/src/host.js`、`plugins/workbench-brand/src/index.js`、`plugins/workbench-brand/src/client/index.tsx`、`plugins/workbench-brand/src/client/chat/register.ts`）计算静态运行时导入可达性，再用 codegraph callers、直接读源码、`grep`（区分 `tests/`）核对；构建产物用 esbuild `write:false` 在内存中按各包 `absWorkingDir` 重建后与工作树文件比对；提交内产物用 `git show HEAD:<path>` 核对。
>
> 边界：未改任何现有文件，未提交，未运行浏览器/CUA、真实 Host/模型/服务/真实数据，也未运行会写临时目录的测试套件。本文件是唯一新增文件。审计期间工作树出现了其他协作者新增的未跟踪 `tests/local/workbench-v2/adversarial/*` 与 `live-codex-luna.mjs`；它们不在 README 的 272 项统计内，我未运行、未将其结论当成本次审计结论。
>
> 并发变更提示：审计开始时（08:17）`git status` 只有三份构建产物修改；约 08:44–08:47 再查时，`server/workbench-v2/catalog.ts`、`server/workbench-v2/grants-fs.ts`、`server/workbench-v2/projects.ts`、`server/workbench-v2/routes.ts`、`shared/workbench-contract.ts` 已被其他协作者并发修改（从 diff 看是 HTTP 错误码/action 与路径边界的修复，不含 V2 接线主链变化）。这些不是本审计的写入，也不在本报告的逐行审查范围内；本报告的导入/调用证据、行号与结论对应 `HEAD=b34c0c2` 的基线源码与审计前半段工作树。合并这些后到修复后应至少复跑本报告第五节的 P0/P1 验证项，并重新构建/比对业务 bundle。

## 一、摘要

1. **真正接通的生产能力集中在一个很窄的截面**：V2 根初始化、目录库、Studio v2 目录、项目登记/改名/重定位、授权目录登记/首末行摘要/撤销/条件确认、空间活动心跳与 `unknown` 保护。`server/workbench-v2/*` 的 47 个文件中，**24 个能从生产入口到达，23 个是孤立核心**；新增 `shared/*` 20 个文件中只有 `scope-identity.ts`、`space-activity.ts` 进入生产导入图，**18 个不可达**；客户端新增 5 个 `chat/dock-target*` 全部不可达。可达的 24 个中，`archive-run.ts` 只是被 `archive.ts` facade 再导出而进入 bundle，路由从不调用 `enable/run/reconcile`。
2. **24 个 V2 HTTP 端点中，只有 11 个有前端调用者**（6 个项目端点 + 5 个 grants 端点）。`sessions/*`、`activity/*`、`archive/*`、`grants/isolation`、`catalog/status` 无前端调用；`grants/index` 只有未使用的客户端 helper。见 `server/workbench-v2/routes.ts:64-323` 与前端 grep 结果。
3. **最严重的数据问题是“选了项目，但项目没有进入实际工作数据”。** 项目选择只更新 React state/`sessionStorage` 并用于 TopBar 标签；`ProjectDialog` 和资料面板有真实调用，但 `StudioPanel` 的 slot 注入根本没传 `projectId`（`plugins/workbench-brand/src/client/index.tsx:508-525`），`StudioPanel` 默认 `projectId = null`（`studio-main.tsx:78-90`）。因此所有 V2 项目下保存的草稿/版本仍落在 Studio 的“无项目”桶，按 `pageId:""` 分作用域（`server/panels/studio.ts:34,180-181`），项目之间不隔离。
4. **V2 路径切换只做了一半，且“目前仍按原路径存储”已经不成立。** `adapter.ts:492` 已强制 `NO996_WORKBENCH_LAYOUT=v2`，`server/workbench-app/index.ts:63-66` 在启动时强制初始化 V2 根；但 team/panel/deliverable/memory-engine 等旧 store 仍写 `B/workbench/*`（B = `S/spaces/<space>/workbench`），而 Studio、catalog、batch、delivery、stage3 写另一棵目录树。同时旧数据根（非空且无 V2 标记）会被整根拒绝，没有迁移入口；已有旧草稿/旧团队状态不会出现在新布局里（不会删除，但也读不到）。
5. **构建产物存在“工作树同步、HEAD 不同步”的交付风险。** 在审计中段（08:20–08:43，并发源码修改之前）用内存重建确认：工作树的 `plugins/workbench-business/index.js`（1,776,352 字符，SHA-256 前缀 `edf590a0302e10b5`）与当时 `src/host.js` 完全相同，`plugins/workbench-brand/lib/client.js`（7,941,315 字符，SHA-256 前缀 `b2267780bbc2aa4f`）与当时 `src/client/index.tsx` 完全相同；但 `git show HEAD:` 的两份 bundle 均不含 `handleV2Route`/`createHostActivityReporter`/`data-stage3-project-trigger`/V2 前端路径。三份构建产物在工作树中是未提交修改；08:44 后的并发 `server/workbench-v2/*` 修改尚未重建进业务 bundle（审计不写构建，交付前需由负责人重建并复验）。
6. **README 的细节大多诚实，但“最终交接清单”仍容易被读成端到端可用。** 准确的是“核心/契约已实现并轻测”；不准确或已过期的是：`HEAD`/“无提交”（README:63）、`目前仍按原路径存储`（README:31）、“V2 业务目录只有一层/workbench 不出现两层”（README:88 的终验口径）、把真实 Studio 存储整体说成未接（README:244）、以及把 23 的预览路由理解为可用预览（README:240 未说明实际恒被排除）。
7. **未接的核心保护并不构成“今天已被绕过”的证实，但说明这些节点当前只是测试通过。** `guardKnowledgeRoute`（`resource-sharing.ts:778`）在知识插件无任何引用；`resolveTurnScope/resolveProductSources` 无生产调用；`resolveWorkScope` 只在自身和测试出现；`resolvePersona`、`composePersonaSend`、`resolveBusinessDockTarget`、`createResultHistoryCore`、`captureSelection`、`createAttemptLedger` 均无生产调用。现有页面仍走旧链路，因此不能把新模块当作已存在的能力或已生效的隔离。
8. **安全默认值：** Windows 且未注入环境变量时，`assessGrantIsolation` 返回 `isolation-unverified`，UI 禁用“确认选中项”（`grants-model.ts:52-58`，`ProjectMaterialsPanel.tsx:139,165`）；但非 Windows、非 root 会仅凭 `uid > 0` 标为 `isolated`（`grants-model.ts:60-64`），并不是真正的 OS 沙箱。`NO996_ACTIVITY_CONNECTED_SOURCES`、`NO996_DEFAULT_LOCATION_APPROVED`、`NO996_WORKBENCH_ISOLATION_VERIFIED/ELEVATED` 在仓库启动器中均未显式注入；只有外部继承环境或 `envForSpace` 显式提供时才可能打开（本审计未检查实际运行中的桌面进程环境）。

## 二、逐项接线表

### 2.1 生产链路真正可达

| 节点/模块 | 生产调用路径（起点 → 终点） | 实际可用能力 | 断点影响（用户能否在界面完成动作） | 严重度 | 建议下一步 |
|---|---|---|---|---|---|
| 01 身份 `shared/scope-identity.ts`、`stage3/home/scopeIdentity.ts` | `views.tsx:96-99` → `Stage3Home.tsx:92` → `useWorkbenchScope.ts:23-32` → `useScopeIdentity` → `ScopeIdentityGate`；`TopBar.tsx:200-223` 渲染三段标签 | 三段标签：空间、原生工作区、业务项目；`verified=true` 仅由“回环 origin + 非空 spaceId”得出（`scope-identity.ts:82-84,110-111`） | 能看见“未选项目/项目名”，刷新后从 Host 重读项目；但这是**展示身份**，不是权限或工作位置核验；切空间/迟到门控在 `ScopeIdentityGate` 中 | 中 | 不要把 `verified` 当权限证明；若用于写入/发送，需与 Host 核验结果绑定并加集成测试 |
| 01/02 `paths.ts`、`catalog.ts`、`service.ts`、`workbench-app/index.ts`、`adapter.ts` | `startWorkbenchService` 启动前 `initializeV2Root(dataRoot)`（`workbench-app/index.ts:63-66`）；`adapter.ts:492-497` 注入 `NO996_WORKBENCH_LAYOUT=v2`、`NO996_SPACE_ID`、`NO996_WORKBENCH_DATA_ROOT=request.workbench`；`host.js:247,259-260` 构造 `WorkbenchV2Service`；`catalog.ts` 开 `B/projects/catalog.sqlite` 并写业务表 | V2 根初始化/拒绝旧非空根；SQLite 目录库（项目、授权、文件、会话、尝试、活动等表）；`/catalog/status` | 用户不会直接看到根校验失败，只会在启动失败；旧根会被拒绝、旧数据不迁移；没有启动/诊断 UI；`catalog.ts` 中 `attempts`/`sessions`/`activity_events` 表存在不代表有写入方 | 高（升级/数据兼容） | 先决定“V2 强制启用”是否要回退为迁移开关；做旧数据只读迁移/备份方案，再开放默认启动 |
| 02 Studio 直挂 | `host.js:279` `createStudioService({rootDir, layout})`；`server/panels/studio.ts:327-330` `layout==='v2'` 写 `B/studio/state.json`；客户端 `studio-storage.ts:16,50-82,92-133` 走 `/local/v1/panels/studio/*` | 真实的 Studio V1/V2 草稿、历史、运行保存到 `B/studio`，重启可读；并不使用 V2 的 work-scope/attempts/result-history | 页面能正常保存草稿和历史，但全部是 `projectId=null` 的桶；切到 V2 后旧 `B/workbench/studio` 草稿不再被读取（看起来像丢了）；新项目彼此也不隔离 | **最高** | 先打通项目→Studio 的 scope 传递（小改动）；再处理旧 `B/workbench/studio` 数据迁移或兼容读取 |
| 03 `activity-reporter.js`、`workbench-v2/activity.ts`、`shared/space-activity.ts`、`server/spaces/activity.ts` | `host.js:262-268` 创建 reporter；`startWorkbenchService` 默认 `createFileSpaceActivityProbe`（`workbench-app/index.ts:88-95`）；`spaces/index.ts:209` 建 reader，`813-823,833` 生成保留原因；`isBusy` 保护回收（`spaces/index.ts:908,933,983`） | Host 写 `B/activity/space-activity.json` 心跳（`activity-reporter.js:141-156`），控制面按 spaceId 读取后对未知/超时/畸形统一按 `unknown` fail-closed；`agents.list`、`jobs.events.subscribe({owners:'all'})`、`approval/request` 观察器 | 生产上能防止“未知状态被误回收”；若观察器拿不到源或心跳过期，会保守保留空间（用户会感觉空间不释放）。不提供用户可见的 V2 活动记录/历史 UI | 中（真实 Host 未验） | 用隔离的真实 DSH 0.4 Host 跑一次：真实运行、pending approval、插件 job、杀掉心跳四个场景，再验证 retain/retire 行为 |
| 04 项目服务 + 路由 + 客户端 | `service.ts:52-57` → `projects.ts`；`host.js:326-328` → `business/routes.ts:210-213` → `routes.ts:70-115`；前端 `useWorkbenchScope.ts` → `ProjectDialog.tsx`；`api.ts:95-165` 调 `/projects/list|read|preview|confirm|rename|relocate`；`useProjectScope.ts:45-95` 持久化项目指针 | 真实项目生命周期：预览、确认（创建/关联目录，写 `project_grants(kind='main')`，`projects.ts:249-291`）、列表/读取/改名/重定位；TopBar“关联项目/项目设置”打开对话框（`TopBar.tsx:213-223`，`Stage3Home.tsx:1066,1176`）；官方 `uiWorkspace.pickDirectory()` 的类型确实存在于已安装包（`node_modules/@deepseek-ai/dsh-client-ui-workspace/lib/types/client/navigation.d.ts:104,230`） | 界面可完成“关联已有文件夹/代建/预览/确认/改名/重新定位”。但确认后只改注册表/目录/授权，**不改变 Studio/Team/dispatch/发送链**；不调用 `/sessions/register|bind|location`；没有浏览器实测 | 高（能力边界/数据归属） | 将选中项目提升为整个工作台共享的 context（不止 Stage3Home），传入 `StudioPanel` 的 `projectId/documentId` 与派工上下文；为“选择项目 → Studio 保存 → 读取/重启”增加真实链路测试 |
| 04 项目目录选择 | `ProjectDialog.tsx:59-77` 调 `pickDirectory`；`useWorkbenchScope.ts:39` 从 `uiWorkspace` 透传；`host.js` 不提供目录选择器，选目录是浏览器侧官方 UI 能力 | 若官方 `uiWorkspace.pickDirectory()` 可用，能弹系统选目录；取消返回 null 不写；`previewProject` 支持 `create-new` 用 `parentPath`、`adopt-existing` 用 `directoryPath`（`api.ts:115-127`，`projects-model.ts:54-66`） | 需通过浏览器确认 picker 实际存在；无目录选择能力时按钮会提示未提供（`ProjectDialog.tsx:60-62`），不影响已有项目选择 | 中（未实测） | 先在真实 Host 页面上验一次选目录、取消、拒绝链接、冲突目录 |
| 05 grants 后端 + UI | `routes.ts:117-193` 挂 isolation/resolve/add/remove/files/confirm/index；`grants.ts` facade → `grants-store.ts`/`grants-index.ts`；`ProjectMaterialsPanel.tsx:37-137` 调 resolve/files/add/remove/confirm；`grantsApi.ts:77-118` | 目录授权登记、只读枚举、首末行摘要、分类建议、确认入库（条件）、撤权；`add` 在 UI 可用，确认/读取索引在隔离未证明时被后端拒绝（`grants-index.ts:207-209,275-277`） | 管理态中可添加目录、看摘要/进度、勾选分类、撤权；**Windows 默认 `isolation-unverified`，确认按钮禁用**（`ProjectMaterialsPanel.tsx:151-165`）；无隔离时仍可读首末行摘要；`grants/index` 无 UI 调用，确认后只能从 `/files` 看到 indexed 状态；确认后的索引没有被任何会话/产品来源读取 | 中（安全默认正确但功能被锁） | 明确“隔离证明”的产品化流程（现为环境变量/uID）；先在非 Windows 测试机验证确认后索引；把 index 结果接入实际资料读取前保持拒绝 |
| 04/05 项目选择与资料联动 | `useProjectScope.ts:89-100` 只 `sessionStorage.setItem` + setState；`useWorkbenchScope.ts:29-30` 把项目名传给 scopeIdentity；`ProjectDialog.tsx:216` 只在管理模式渲染资料面板 | 用户能看到“当前项目”并管理资料；但选择项目不会登记活动会话、不会改 Studio `projectId`、不会改 `dispatchContext`、不会改 `Team`/交付服务 | 用户以为已经“进入项目”，实际后续写作/派工仍是无项目作用域；这是“注册表已接、业务没接”的核心断点 | **最高** | 先把项目身份接入真实读写边界，再改 UI 文案/引导；在大改架构前加一条端到端验收：切项目→保存→重启读取→派工引用 |

### 2.2 已挂 HTTP 路由，但无生产调用者 / 只可用手工 API

| 节点/模块 | 当前真实接线 | 实际能力 | 界面影响 | 严重度 | 建议下一步 |
|---|---|---|---|---|---|
| 06 `sessions.ts` + `/sessions/*` | `routes.ts:195-253` 注册；`sessions.ts:234-298` 的 `registerSessionUse` 固定写 `verification='pending'`；`resolveSessionUse` 仅当调用方传 `verifyNativeTarget` 才升级（`:301-331`），HTTP route 未传；`commitActiveBinding` 要求 `verified`（`:366`）；`resolveSessionLocation` 独立读 catalog 主授权（`:421-497`） | 手工 POST 可登记元数据；`resolve` 返回 allowed=false / `SESSION_VERIFICATION_PENDING`；新登记的行 `bind` 报 `SESSION_NOT_VERIFIED`；`location` 对已登记主授权的项目可返回 `workspaceId` 或剥离 `cwdReal` 的 `cwdRef`；不会创建/验证原生会话 | **没有任何按钮/页面调用这些路由**；正常用户无法完成“给项目登记主管会话/绑定”。不能因为 `routes.test.ts` 里造了 verified fixture 就认为用户可用 | 高（项目内对话/主管绑定整链断） | 在真实原生会话创建/读取处注入 verifier，登记真实 sessionId；把 `location` 结果交给实际执行目录选择；`resolve`/`bind` 无 verifier 时不要暴露为可操作入口 |
| 14 `activity-ledger.ts` + `/activity/record|list|yesterday` | `routes.ts:255-299` 直接调用 `recordActivity/listActivity/queryYesterday`；`hostConnectedActivitySources()` 只读 `NO996_ACTIVITY_CONNECTED_SOURCES`，默认 `[]`（`:56-61`）；`yesterday` 对空来源返回 coverage `unavailable`（`yesterday-query.ts:426-432`）；没有生产写入方调用 `recordActivity`（codegraph callers 只有 routes + 测试）；Studio 保存/交付/批量/插件回执全未调用 | `record` 需要外部手工推 live 事件；`list` 能读已有行；`yesterday` 即使有手工行，因来源默认空仍标“未接入”；Studio/交付/批量的真实动作不产生 V2 事件 | 无活动流水/无昨日页面，用户不能查看真实操作历史；即使通过 devtools POST 写入也是手工数据，不是生产审计 | 高（宣称的追溯能力不可用） | 在各事实产生处（`server/panels/studio.ts` 保存/版本/采纳、business delivery/batch、插件回执）调用 `recordActivities`（或统一写入器），逐项验证后再在启动器声明对应来源；加活动页/昨日页调用 |
| 15 `yesterday-query.ts` 的独立语义 | 只有 `activity/yesterday` 路由与测试；Host 侧时钟取 `service.now()`，时区、`connectedSources` 由请求+Host 声明 | 时区/DST/分页/当时结果与当前回查等纯逻辑有测试；真实数据依赖 rows + 可选 attempts/交付状态回查，当前 attempts/交付表无生产写入 | 无 UI；用户不能做“昨日对账”；空结果被标为 unavailable，不冒充“没有记录” | 中 | 与 14 的写入方一起接，不要先做只读 UI |
| 22/23 `archive.ts` + `/archive/policy|policy/disable|preview` | `routes.ts:301-322` 仅暴露读策略、停用、预览；`archive.ts:51-53` 虽导出 `enableArchivePolicy/runArchive/reconcileArchive`，路由不调用；预览调用未传 `readEvidence`（`:314-320`）；`archive-preview.ts:171-190` 缺证据标 `EVIDENCE_MISSING` 并保守排除；默认策略 `timeZone: null`（`archive-policy.ts:19-26`），不传时区时预览会报 `ARCHIVE_TIMEZONE_REQUIRED` | 可手工 GET 看到“默认关闭”的策略；POST 预览只列已登记会话且全部给出排除理由（且未传时区时直接报错）；没有 enable/run/reconcile 路由、没有原生适配/证据读取器、没有定时任务创建 | 无归档/恢复按钮；用户不能从界面查看预览或启用；即使调 API 也不会归档任何会话（安全默认正确） | 中（功能缺口，低安全风险） | 先实现真实 `readEvidence` + 官方归档能力注入，再开放 enable/run 与 UI；预览页必须显式处理默认无时区错误 |

### 2.3 只有孤立核心（不在任何生产导入图，只有测试导入）

| 节点/模块 | 关键入口符号（可达性证据） | 实际可用的只是测试内能力 | 对用户现在的影响 | 严重度 | 建议下一步 |
|---|---|---|---|---|---|
| 07 干净上下文/产品来源 | `server/workbench-v2/turn-scope*.ts`（facade `turn-scope.ts`）的 `resolveTurnScope/resolveProductSources/selectHistoryRefs/recheckTurnSources`；无生产 import；codegraph callers 仅 `tests/local/workbench-v2/turn-scope-*` | 合成数据下可核对项目/岗位/人设/产品索引/来源哈希/历史引用；不改变真实发送前上下文 | 现有对话仍加载旧上下文；项目资料/旧人设/其他项目文档**没有被这套门控拦截**，不能说“干净上下文已生效” | 高（安全/隔离尚未在任何发送链生效） | 在官方发送前的真实组装点（含 Studio run/批次）接 `resolveTurnScope` 与 `recheckTurnSources`；在此之前不要对外宣称隔离已实施 |
| 08 右栏目标/固定跟随/代次/新建意图 | `plugins/workbench-brand/src/client/chat/dock-target.ts` 及 4 个子模块；`resolveBusinessDockTarget`、`followDockTarget`、`pinDockTarget`、`DockEpoch`、`DockIntentController` 均无生产 import；`register.ts`/`StudioPanel`/`NativeChatDock` 未引用 | 仅单元测试的绑定解析、pin/follow、重试合并、迟到 epoch；不创建/不订阅真实会话 | 右侧分屏、Studio 入口、知识选库、运行持久化仍走旧 `chat/controller.ts`/`register.ts`；没有“无绑定就选择/新建、固定原稿/跟随、打开两次不重复创建”的 UI 保障；用户可能仍通过旧逻辑落入普通对话/首条会话 | 中高 | 先按 `register.ts` 的真实 `openViaBestHost` 与 `NativeChatDock` 接入 follow/pin/epoch，再做 Studio 缓存键；与 06 一起测 |
| 09 选区改稿 | `server/workbench-v2/selection-patch.ts` 的 `captureSelection/proposeSelectionPatch/commitSelectionPatch`；无生产 import；callers 只有测试 | 纯逻辑选区捕获、差异提议、确认提交与指纹/幂等；没有编辑器和模型回执适配 | 现有编辑器的“选取段落改稿/采纳”仍走旧链，不会调用这套事务提交；也不会给出 V1→V2 的可信原子版本保证 | 中 | 接微信正文/通用编辑器与真实 rewrite 执行链；先保证只改选中段、取消零写、双击一版 |
| 10 面板能力矩阵 | `shared/studio-panel-capabilities.ts`；无生产 import；`assertPanelCapability/resolvePanelCapability` callers 仅测试 | 仅测试里覆盖 28 面板/192 动作的策略矩阵；无 `readTarget→proposeChange→确认→readBack` 适配器 | 各 Studio 页仍按既有权限/动作定义执行，新矩阵未参与点击门控；不能声称“未声明动作/跨面板/旧修订已被矩阵拒绝”已在真实 UI 生效 | 中 | 把解析器接到 StudioHost/批量/审核动作执行前；同时保持现有后端授权校验 |
| 11 作品作用域/迟到响应 | `server/workbench-v2/work-scope.ts` 的 `resolveWorkScope/freezeWorkTarget/routeLateWorkResponse/normalizeWorkTarget`；无生产 import；`resolveWorkScope` callers 只有自身+测试 | 目录库级 scope、冻结目标、迟到回读逻辑；无 Studio/交付调用方 | Studio 的 storage key 仍是 `pageId:projectId`（`studio.ts:180-181`），不是 V2 `workScopeKey`；切换页面/项目时旧作品与迟到响应不受这套保护；同名稿件/跨项目稿件的隔离没有实际生效 | 高 | 与项目→Studio `projectId/documentId` 传递一起接；把运行快照、批次、交付落点改用冻结的目标键 |
| 12 尝试账本 | `server/workbench-v2/attempts.ts` 的 `createAttemptLedger/attemptSaveMutationId/attemptDeliveryId` 等；无生产 import；callers 只有测试 | 测试注入原生执行/版本/交付/证据时的幂等与恢复；真实 `StudioService.saveVersion`、交付服务、官方事件均未注入 | 没有“保存失败刷新后补存/不重发未知执行/一个版本一份回执”的实际保障；用户仍在现有 Studio 保存/交付链 | 中高 | 先接真实 `StudioService` 的 mutationId/回读契约与交付回执，再接 attempt ledger；不要先做 UI |
| 13 成果来源/证据/版本历史 | `server/workbench-v2/result-history*.ts`（facade `result-history.ts`）的 `createResultHistoryCore/verifyAttemptEvidence/readHistoryPages/createHistoryViewport`；无生产 import；callers 仅测试 | 测试内内存状态的候选/未读/退回/采纳/证据核对/分页；无真实版本/附件 reader | 现有 Studio 历史只展示旧版本，不展示可信来源/证据/Skill 调用回读；没有“未读候选、退回重做、采纳写正式版本”的新流程，也没有 demo/external/live 隔离 UI | 中高 | 用真实 `FormalVersionStore`/`AttachmentReader` 接 Studio 版本与交付服务，再提供历史列表/详情 UI；先接来源标记与证据，再开放“采纳” |
| 16 跨空间单文档共享 | `server/workbench-v2/resource-sharing.ts` 的 `ShareGrantRegistry/SharedDocumentReader/guardKnowledgeRoute`；无生产 import；callers 仅测试 | 进程内授权登记/只读契约/拒绝逻辑；没有持久化、跨 Host 分发或真实知识路由调用 | 知识插件路由（`plugins/workbench-knowledge/src/server/config.js:12` 的 `/api/workbench-knowledge`）未调用守卫；**没有真实的跨空间共享读能力**；同时如果以后开放共享而忘记接守卫，旧活动库路由会绕过新契约（`guardKnowledgeRoute` 的防护尚未在任何生产入口执行） | 高（未来开放时） | 在 knowledge controller/routes 与经营出口统一接 guard/reader，授权登记落盘并跨 Host 分发；真实入口未全部经过守卫前不要启用共享 UI |
| 17 真实/演示档案隔离、四开关 | `shared/archive-profile-*.ts` 的 `ArchiveProfileRuntime` 等；无生产 import；callers 仅测试；现有 `seedStarterExamples`（`plugins/workbench-knowledge/src/server/starter-examples.js`）未输出显式 seed/provenance 标记 | 测试的快照/内存模拟与策略；未改 `auto.ts`、`native-bridge`、memory/knowledge 插件 | 真实/演示档案、记忆召回/知识检索/短摘要/建议四开关不参与当前会话/记忆/知识插件；演示建议仍不能从当前 UI 证明与正式库隔离；无生产写入口 | 高（若演示数据开始写入正式库） | 在 memory/knowledge 的真实运行时与 seed 入口接 provenance 和四开关；先用真实 MyBrain 回读验证，再开放演示/正式切换 |
| 18 人设优先级/版本锁/权限 | `shared/persona-resolution.ts` 的 `resolvePersona/lockPersona/verifyPersonaLock/composePersonaSend/routePersonaResult`；无生产 import；callers 仅测试；现有页面用的是旧 `loadWorkspacePersona`（`plugins/workbench-brand/src/client/studio-knowledge/persona.ts:376`） | 测试内层级/字段白名单/锁定/审核岗位只读；无 MyBrain/知识库/React/发送链接入 | 现有各页仍按旧人设加载/注入，不会获得新版本锁定、显式中性停止、撤权不回显、审核员不可覆盖原稿的保证；新模块的正确性尚未影响生产 | 中高 | 将真实知识目录/授权/绑定映射到 `PersonaCatalog/Grant/BindingSet`，接到实际提示词组装与版本元数据；审核岗位保留意见权限 |
| 19 图片插件准入/单张确认/回执 | `shared/image-generation-*.ts` 的 `ImageGenerationGate` 等；无生产 import；callers 仅测试；现有四页 generate/edit-image 动作仍 blocked | 测试内插件五态、单张确认、回执核验、详情页顺序与合成缝；真实 `codex_image_generate`/附件回读/合成器未接 | 专业页没有新 gate 的确认/预览/采纳/合成流程；不会自动调用真实生图；既有的模拟/blocked 状态仍在 | 中 | 以真实插件能力探测、官方会话事件/附件回读适配器接四页；真实调用需用户另行确认/费用提示 |
| 20 分镜确认/手动交接/工程核验 | `shared/video-*.ts` 的 `VideoHandoffRegistry`、`confirmStoryboard`、`buildManualHandoff`、`verifyReceipt` 等；无生产 import；callers 仅测试 | 测试内逐镜确认、手动交接零自动动作、工程绑定/回执/文件回读逻辑；未接视频脚本页/OpenFilm | 视频脚本页仍无逐镜确认→带入/工程登记的真实入口；不会把这些核心能力当作真实交付/渲染 | 中 | 接脚本页逐镜确认与手动交接入口；没有公开 OpenFilm 工程能力时保持不接并显示未核验 |
| 21 源会话失联对账 | `server/workbench-v2/session-reconcile.ts` 的 `createSessionReconciler/classifyNativeObservation`；无生产 import；callers 仅测试 | 测试内六态分类、仅原 ID 恢复、显式确认新建、迟到清理、独立原件权限；未接路由/UI/Studio | 用户看不到会话“归档/删除/离线/无权/未知”的对账状态，也没有“显式确认后新建关联会话/打开独立稿件”的入口；真实会话删除/恢复流程未受影响也未获得保护 | 中高 | 从官方 inspect/restore/create 与 Studio 版本存储注入，在顶栏/侧栏提供状态与确认入口；先接读、再接新建 |
| 24 项目一致备份/校验/恢复 | `server/workbench-v2/backup*.ts` 的 `createProjectBackup/verifyProjectBackup/previewProjectRestore/restoreProjectBackup`；无生产 import；callers 仅测试 | 测试内临时库/目录快照、校验、空白根恢复与回滚；没有 HTTP 路由、Host 事件、UI 或 CLI 调用 | 用户无法从工作台创建备份、校验、预览恢复或恢复；当前项目数据没有新的“可恢复”承诺；且旧 team/panels/deliverables/memory 等 store 不在 V2 项目备份路径内，需明确产品范围 | 中高（数据可恢复性） | 先定义备份范围（含旧 store 哪些类别）；接 Host 路由+授权界面+显式恢复流程；优先在空白合成根验证后再对真实数据开放 |

> 说明：`archive-run.ts` 在 2.1 的模块导入表中“可达”只因为 `archive.ts:53` 再导出；`enableArchivePolicy/runArchive/reconcileArchive` 没有生产调用点，实际与 2.2 的未接部分同类。`yesterday-query.ts`、`archive-preview.ts` 可达是因为被路由调用，不代表 UI/真实数据链已接。

### 2.4 数据落盘地图：V2 与旧 store 的实际分裂

设 `S = dataRoot`，`B = S/spaces/<space>/workbench`（`server/spaces/index.ts:175`；`adapter.ts:493` 把 B 作为 Host 的 `NO996_WORKBENCH_DATA_ROOT`）。当前 `adapter.ts:492` 强制 v2，因此：

| 数据 | 生产写入位置（实际路径） | 代码证据 | 与 V2 目录/备份的关系 |
|---|---|---|---|
| Studio 草稿/版本/运行 | `B/studio/state.json`（v2） | `host.js:279`；`panels/studio.ts:327-330,353-372`；客户端 `studio-storage.ts:16,50-82` | 新位置；旧 `B/workbench/studio/state.json` 不读、不迁移；V2 `WorkScope`/attempts/result-history 不参与 |
| 团队状态 | `B/workbench/team/state.json` | `host.js:269-277`；`server/team/store.ts:88-90` | 旧 store 仍在 `B/workbench` 下；V2 `businessPaths.team = B/team` 不是这一实际位置 |
| 面板状态 | `B/workbench/panels/state.json` | `host.js:278`；`server/panels/store.ts:163-165` | 同上；与 `B/studio` 分裂 |
| 交付（旧 deliverable） | `B/workbench/deliverables/state.json` | `host.js:282`；`server/deliverables/store.ts:24-25` | 同上；V2 backup 的 `deliveries/` 与真实文件不是一回事 |
| 记忆引擎/检索索引 | `B/workbench/memory-engine/state.json`；`B/workbench/brain/search-index.sqlite` | `server/memory-engine/index.ts:71-74`；`plugins/workbench-memory/src/server/runtime.js:88-96`；`adapter.ts:494-497` | MyBrain 在 `B/MyBrain`，但 engine/index 仍在 `B/workbench`；V2 ORIGINAL_OWNERS 标 pending/by-reference，未实际搬移 |
| 活动心跳 | `B/activity/space-activity.json` | `host.js:263-266`；`activity-reporter.js:29-36,141-156`；探针 `workbench-v2/activity.ts:12-18` | 唯一持续写 `B/activity` 的生产方；属于空间健康，不是 14 的活动流水 |
| Stage3/协作 | `B/stage3/state.json`、`bindings.json`、`collaboration.json` | `host.js:283-284`；`server/business/stage3.ts:144-146,171-205`；`collaboration.ts:407-408,424` | 又是另一棵顶层目录；不在 `businessPaths`/`ORIGINAL_OWNERS` 清单中 |
| 批量/交付回执 | `B/studio-batch/receipts.json`；`B/studio-deliveries/state.json` | `host.js:280-281`；`batch/ledger.js:11-12`；`delivery/ledger.js:26-30` | 顶层但 V2 目录清单未列出；备份/恢复未覆盖 |
| V2 catalog（项目/授权/文件/会话/活动表） | `B/projects/catalog.sqlite` | `paths.ts:172-175`；`service.ts:47-57`；`catalog.ts:31-199` | V2 新表；没有活动/会话/尝试/归档的真实写入方（除手工路由/预览） |
| 活动/归档模块自有表 | 同上 catalog 的 `activity_events`、`archive_*`（仅启用归档时建） | `catalog.ts:169-195`；`archive.ts:4-6`；`archive-policy.ts:17-26` | 真实 Studio/交付动作不写这里；归档默认关闭 |

**后果：**

- 空间目录同时存在 `B/studio`（新）与 `B/workbench/{team,panels,deliverables,memory-engine,studio}`（旧），以及 `B/stage3`、`B/studio-batch`、`B/studio-deliveries`；不是 README:88 所希望的“只有一层分类”。`businessPaths`（`paths.ts:148-186`）和 `ORIGINAL_OWNERS`（`:201-212`）没有完整反映实际仍在使用的路径。
- `initializeV2Root`（`paths.ts:47-78,107-146`）仅接受空目录或已带有效 V2 标记的根；旧数据根（例如已有 `spaces/`、`.spaces-registry.json` 的 S）会 `ROOT_NOT_EMPTY`，`workbench-app/index.ts:64-66` 直接抛错，旧数据不会自动搬家或清空。对现有用户是“升级即拒绝启动/旧数据不可见”，不是静默兼容。
- Studio 在 V2 目录切换后只读 `B/studio`；旧 `B/workbench/studio` 中的草稿/版本不会出现在新 UI。即使忽略整根拒绝，也没有双读/迁移代码。
- 项目选择还没进入 Studio 的 `projectId`，所以新 `B/studio` 中不同 V2 项目的页面草稿共用“no-project”存储桶；V2 的 `projectId` 与旧 Team/Panel/Deliverable 记录也没有一个已定义的映射。

## 三、与 README 声称的差异

| README 位置/声称 | 实际代码/证据 | 判断 |
|---|---|---|
| `README.md:31` “新数据布局按节点 02 单独切换，**目前仍按原路径存储**” | `adapter.ts:492` 强制 `NO996_WORKBENCH_LAYOUT=v2`；`workbench-app/index.ts:63-66` 初始化/强制 V2 根；`host.js:247,259-261` 构造 V2 service；Studio v2 写 `B/studio` | **过期/矛盾**。V2 根和 Studio 已切换；只有部分旧 store 仍走旧路径；不能据此认为当前产物仍在 legacy 布局 |
| `README.md:63` “最新断点…23:48 … HEAD `c4ac643`；…无提交、无推送” | 当前 `HEAD=b34c0c2`；三份 bundle 为未提交修改；审计期还出现未跟踪的 adversarial/live 文件 | **断点行过期**，不代表当前工作树；交付前需刷新；测试数字也需按当前新增用例重算 |
| `README.md:88` 终验“业务目录只有一层 workbench 分类且无 workbench/workbench” | 仅 V2 catalog/Studio 的测试夹具验证 `B/studio`；生产仍由 `team/store.ts:89`、`panels/store.ts:164`、`deliverables/store.ts:25`、`memory-engine/index.ts:73` 写 `B/workbench/*`（即 `S/workbench/workbench/*`） | **仅对已接的两类成立，对整机不成立**；若按用户操作“保存草稿”验证，可能看不到旧 store，但正常使用团队/面板/记忆会重新生成两层目录 |
| `README.md:236,245` “01/04/05 客户端入口已接入并构建” | 审计中段内存重建 exact（当时工作树 bundle 与源码一致），且 `Stage3Home`/`ProjectDialog` 引用真实；但 `git show HEAD` 的 bundle 不含 `data-stage3-project-trigger`/`/local/v1/v2/projects/preview`，三份产物未提交；08:44 后的并发 `server/workbench-v2/*` 修改也未重建 | **仅审计时点的工作树成立**；“已构建”不能等同于“已进入 HEAD/可交付”；浏览器也未验收；交付前必须重建并复验 |
| `README.md:244` “真实 Studio 版本存储…均未接” | `host.js:279` 已构造 `createStudioService(..., layout='v2')`，客户端 `studio-storage.ts:92-133` 真实调用 `/local/v1/panels/studio/draft/save|history/save`；未接的是 `attempts/result-history/work-scope/selection-patch` 等 V2 层 | **措辞误导**：真实 Studio 存储是已接且在写 `B/studio`；未接的是新保证层及其与项目的关联。应区分，否则会误判“保存/历史不可用”或反过来误以为 V2 证据链已接 |
| `README.md:240` “22 整理只读预览与 V2 只读路由、23…默认关闭、无启用路由” | 路由确实只有 `policy/policy-disable/preview`（`routes.ts:301-322`）；但 `preview` 未传 `readEvidence`，每个会话都附 `EVIDENCE_MISSING` 并被排除；默认 `timeZone=null`，预览未带时区就报错（`archive-policy.ts:19-26`，`archive-preview.ts:263-285`） | **安全但基本不可用**；仅“路由存在”不能称为可用的整理预览；README:130 的细节已承认“只会保守排除”，最终清单没有继承这个限制 |
| `README.md:248` “仅 Studio 与 catalog 已直挂” | 还有生产活动 reporter 直接写 `B/activity`（`host.js:263-266`）；batch/delivery/stage3/collaboration 已走顶层 `B/studio-batch`、`B/studio-deliveries`、`B/stage3` | **不完整**；“等旧 store”方向正确，但实际落地类别比列出的多；`activity` 属于 V2 路径但 `ORIGINAL_OWNERS` 仍标 pending |
| `README.md:261` “272/272、25 个文件、36 项回归 48/48、test:architecture PASS” | 本审计不运行会写临时目录的测试，不能复核；当前工作树新增未跟踪 adversarial/live 文件（不在这 272 内）；且 real Host/UI 无对应测试 | **历史证据而非本次复核**；当前交付应以新的测试清单重跑并标明哪些是新增对抗用例 |
| `README.md:138,247` “16 真实知识 controller/routes 未接，登记进程内” | `resource-sharing.ts` 无生产 import；knowledge 路由无 `guardKnowledgeRoute` 引用；无持久化 registry | **准确**；但“未接”意味着当前不存在真正的跨空间只读共享，不能对外显示共享入口 |
| `README.md:172,214` “人设核心/档案四开关未接真实服务” | `shared/persona-resolution.ts` 与 `archive-profile-*.ts` 均无生产 import；现有页面用旧 `studio-knowledge/persona.ts:376` | **准确**；但对外不能把测试中的“锁定/只读/四开关”当作生产行为 |
| `README.md:234-240` 分类标题“已实现并轻测（核心/契约，不等于生产全链可用）” | 与静态接线基本一致；但清单所列 01–05 中，04 的“已接”仅到注册表/对话层，不代表业务写入链已用项目；05 的确认在默认 Windows 被锁 | **方向诚实，细节需按本报告第二、三节收窄**；不要将“模块已测”写成“用户可完成整链” |

> README 中准确且值得保留的声明：真实原生会话/创建/挂组/恢复未接（`sessions.ts` 无 verifier），真实 Studio 版本/交付/知识/记忆/MyBrain/图片/视频/OpenFilm 适配未接（对应模块无生产 import/注入），14 的生产写入方未接且 Host `connectedSources` 默认空，16/17 未接真实知识/记忆，23 无 enable/run，25 未人工代验收。以上与静态审计一致。

## 四、高风险缺口排序

1. **P0：项目身份没有进入数据写入链。** 项目对话框可建立真实 catalog 记录，但选中项目仅影响标签和 `sessionStorage`；Studio slot 注入没有 `projectId/documentId`（`index.tsx:508-525` vs `studio-main.tsx:85-86`），所以所有 V2 项目的页面草稿/历史/运行共享 no-project 桶。`/{sessions/bind|location}` 也未接，`dispatchContext` 不从 V2 项目取值。风险：用户把 A 项目的内容误当成 B 项目/审稿的上下文，且项目授权目录对实际写作/发送不起作用。
2. **P0：旧数据/新数据的双布局与无迁移。** 强制 v2 只切换 Studio/catalog 等部分路径；team/panels/deliverables/memory-engine 仍写 `B/workbench/*`，同时旧非空根被拒绝；现有草稿不会出现在新 Studio。风险：升级后“数据消失”观感、备份/恢复范围不清、`businessPaths`/ORIGINAL_OWNERS 与实际不一致。优先于任何新功能。
3. **P0（交付）：HEAD 的构建产物不含 V2 接线。** 工作树构建同步，但 HEAD 版本缺关键 marker；如果交付/部署从已提交状态重建时只拿 HEAD，或其他人 reset 工作树，V2 UI 和 `/local/v1/v2` 路由就全部消失。风险：本地验收通过、发布版本没有功能。建议把三份改动与源码同提交并在 CI 校验“无未提交构建产物”。
4. **P1：安全默认/守卫只存在于测试。** `guardKnowledgeRoute`、`resolveTurnScope`、`resolveWorkScope`、`resolvePersona`、`ArchiveProfileRuntime` 都不在生产路径；当前知识/发送/Studio 版本/记忆/演示开关走旧逻辑。风险不是“已被绕过”，而是以后接 UI 时误以为已有隔离；尤其资源分享/档案隔离在真实 controller/routes/memory 接入前必须保持关闭。`assessGrantIsolation` 在非 Windows 非 root 仅凭 uid 判 `isolated`，不是沙箱证明；Windows 默认又完全锁住确认，形成“平台默认不一致”。
5. **P1：会话绑定与活动流水是无源之水。** 06 的 HTTP 登记写 pending，route 无 verifier，`bind` 永远拒绝；没有 UI 调用。14 的 `recordActivity` 只有 HTTP route 和测试，Studio/批量/交付不写；`yesterday` 的 `connectedSources` 默认空。用户无法从界面完成“项目内主管会话/改稿流水/昨日对账”，即使手工调 API 也几乎只能看到 pending/unavailable。
6. **P1：备份/归档/恢复没有可用入口，且范围与现有数据不一致。** 24 的 `backup-*` 无生产 import/路由/UI；22/23 只有关闭/空预览，无 enable/run/reconcile，预览缺 `readEvidence` 全部排除。对用户来说“可恢复/可归档”目前是不可操作的承诺。先定义项目备份是否含旧 team/panel/deliverables/memory，再做入口。
7. **P2：其余客户端/专业能力只完成核心。** dock-target（导航/固定/重试/缓存键）、selection-patch（选区改稿）、panel-capabilities（动作门控）、attempts/result-history（幂等/证据/版本）、persona/image/video/session-reconcile 均为孤立模块；对当前用户没有任何新增能力，也未替换旧路径。优先级应低于 1–3 的“让已接线能力真的带着项目工作”。
8. **P2：真实集成测试缺口。** 现有 V2 272 项以纯函数/内存 fixture/直接 `handleV2Route` 为主（`routes.test.ts:34-39` 跳过 `install`、认证、HTTP body 限制与真实 webServer）；没有测试验证 `Stage3Home`/`ProjectDialog`/`ProjectMaterialsPanel` 在真实浏览器中可选目录、确认、撤权，也没有测试 `StudioPanel` 收到 `projectId`、旧 store 在新布局下的写入路径、构建产物是否在 HEAD。审计期间新增的未跟踪 `adversarial/` 有真实 Node HTTP + `install` harness（模拟 connection.admit），并包含若干标为 DEFECT 的探针；它们不是 README 272 的一部分，也未由我运行，不能代替最终集成验收。

## 五、建议的真实集成优先级

### P0：先解决“选个项目却不能工作”与数据归属（不改大架构）

1. **项目 context 提升与 Studio 注入**
   - 把 `useProjectScope` 的 `project` 提到 `NavController`/独立共享 store（可订阅），由 `Stage3Home` 的主工作台和 `ctx.slots.inject('main')` 的 Studio 共用；在 `plugins/workbench-brand/src/client/index.tsx:511-523` 的 Studio `inject()` 中传 `projectId: current.projectId`、`documentId`（当前没有作品登记时先 null），`StudioPanel` 已有 props 无需重设计。
   - 让 `dispatchContext` 也读取当前项目/所选资料，或明确只在项目 context 下启用派工；不要再让用户以为顶部“项目：X”已经约束了旧 dispatch。
   - 验收命令（建议）：用真实 `StudioHost` + 合成目录/项目保存两个项目同名页面草稿→重启→在 `B/studio/state.json` 中应分别落在两个 project key，且互不覆盖；在浏览器确认切项目后的顶栏/Studio 顶部名一致。
2. **旧 store 的布局决定与迁移**
   - 二选一：回退 `NO996_WORKBENCH_LAYOUT` 强制 v2，先完成迁移；或让 team/panels/deliverables/memory-engine/stage3/batch/delivery 统一走 `businessPaths`/layout 参数，并在 `initializeV2Root` 前提供明确的旧数据迁移/备份引导（不得静默搬迁或清空）。
   - 先处理最伤的 `B/workbench/studio` → `B/studio` 迁移（或只读兼容），并在 UI 提示旧草稿位置；把 `ORIGINAL_OWNERS`/`businessPaths` 与实际写入点对齐。
3. **交付一致性**
   - 将当前工作树中的 `plugins/workbench-business/index.js`、`plugins/workbench-brand/lib/client.js`、`.map` 与源码一起提交；加一个只读/无写入的 CI 校验：用 `esbuild write:false` 对比源码重建结果与已提交 bundle；禁止“源码已提交、产物未提交”。

### P1：把 P0 已接的入口接到真实边界

4. **项目内会话与定位（06）**
   - 在真实原生会话的创建/恢复事件上调用 `registerSessionUse`，由官方 session inspect 提供 `verifyNativeTarget`；`bind` 只对 verified 行开放；将 `resolveSessionLocation` 的 `workspaceId/cwdRef` 真正用于发起该会话的执行目录/工作区；撤权/目录失联时阻断并显示原因。
5. **活动流水与昨日（14/15）**
   - 在 `server/panels/studio.ts` 的真实 `saveDraft/saveVersion/delete/clear`、`server/deliverables` 和 `plugins/workbench-business/src/delivery/*`、`batch/*` 的成功事务后调用 `recordActivities`（与业务写入同源、同事务或可补偿 outbox）；只有对应写入器全部接入后，才把该类加入 Host 的 `connectedSources`。
   - 为活动列表/昨日时间段加最小只读页面，并明确“未接入来源=不可用”；先验证重启幂等、跨项目撤权隐藏链接、时区/DST。
6. **项目资料到真实上下文（07/11/16 的最小切片）**
   - 先在真实发送前/Studio run 组装备注调用 `resolveProductSources` + `recheckTurnSources`（只接真实已确认索引和授权目录摘要，不接共享/演示）；让 `workScopeKey` 与 Studio 的 `pageId/projectId/documentId` 对齐。不要在共享/记忆/人设未接前启用相关 UI。
   - 若短期无法接真实发送链，至少把 `resolveProductSources` 的“仅项目已确认资料”过滤做成实际资料入口的唯一读取器，避免未隔离的旧读取路径继续暴露。
7. **备份/恢复的最小可信入口（24）**
   - 明确备份范围（V2 项目+Studio 新目录+哪些旧 store），提供 Host 路由（创建/校验/预览/恢复）和仅 owner 可用的管理页；先在空白合成根验证、要求显式输入/确认、输出位置受控；未接旧 store 时在 UI 标注“不含旧团队/面板/记忆”，不要暗示全量备份。
8. **隔离证明的产品化**
   - 将 `assessGrantIsolation` 的依据从“环境变量/uid 推断”改成可核验的 Host 启动能力（或至少把 POSIX `uid>0` 的 `isolated` 改名为“非 root、非沙箱证明”并在 UI 明示）；在 Windows 桌面正式提供可信的启动证明或明确告知该能力仅开发环境可用。

### P2：按用户价值逐个接核心，不要先造 UI

9. **08/09/10**：先接 `register.ts`/`NativeChatDock` 的 follow/pin/epoch 与 Studio 缓存键，再接选区补丁到真实编辑器与 rewrite 执行链，最后接 `studio-panel-capabilities` 到 StudioHost 的 readTarget/propose/confirm/readBack 适配器。
10. **12/13/21**：把 `StudioService`/交付/附件/官方会话作为真实适配器注入 attempts、result-history、session-reconcile；先在真实保存/交付失败/重启场景验证幂等/回读，再开放 UI。
11. **16/17/18**：在真实知识 controller/routes 接 `guardKnowledgeRoute`/`SharedDocumentReader` 并把授权登记落盘、跨 Host 分发；在真实 memory/knowledge 运行时接档案隔离四开关与显式 provenance；把 `persona-resolution` 接实际提示词组装与版本元数据。在此之前所有涉及共享、演示、正式记忆写入、人设锁定的按钮保持关闭。
12. **19/20**：用真实插件能力探测/会话事件/附件回读接四页图片和视频链路，未知/未安装/未确认一律保持拒绝；真实模型/付费图片/视频需另行用户授权。
13. **22/23**：最后才实现 `readEvidence` 与官方 `archiveNative/readNativeArchiveState` 适配，开放用户显式确认的 enable/run/reconcile；预览必须先能给出真实证据而不是全量 `EVIDENCE_MISSING`。

### 测试补齐优先级（真实集成层）

- 在隔离的真实 Host（官方插件/connection/webServer，非 mock ctx）上跑 HTTP：验证 `/local/v1/v2` 路由确实由业务插件注册、owner/guest/Origin/64KiB 限制生效、重启持久化；然后用合成工作区和 V2 根验证“建项→保存 Studio 草稿→读取→重启→活动写入→昨日→备份→恢复→旧 store 路径”。
- 单列 UI 层测试：真实渲染 `Stage3Home`/`ProjectDialog`/`ProjectMaterialsPanel`，断言选目录、取消不写、禁用确认、撤权、切项目后 Studio scope 变化；本轮因为禁止浏览器/CUA，不由本报告代跑。
- 对每个新策略模块，加“被真实入口调用”的适配测试（至少 spy 真实调用点），不要只加模块内纯函数测试；否则 272/272 会持续掩盖 23 个孤立 server 文件/模块。

## 六、当前环境无法验证的项

- **真实官方 Host / 插件运行**：未启动真实 DSH 0.4.0-alpha.1 Host 或 workbench 服务；无法验证 `install()` 后 `ctx.webServer.register` 的真实路由、官方 `connection.admit`、owner Principal、真实 Origin/Host fence、Host 重启/升级、business v2 目录在真实权限/Windows 路径下的表现。只确认 `@deepseek-ai/dsh-agent` 的 `agents` 服务、`dsh-jobs` 的 `jobs.events.subscribe({owners:'all'})`、`approval/request` 类型存在；`activity-reporter.js` 的真实事件内容/时序/`agents.list()` 状态与真实心跳是否被 SpaceManager 读到未实测。
- **浏览器/CUA/真实目录选择器**：未打开 UI；无法确认 `uiWorkspace.pickDirectory()` 在实际 DSH 页面可调用（类型存在但未实测）、对话框/资料面板的视觉、焦点、取消、错误展示和中文输入；未做 Playwright。
- **真实数据/凭据**：未读取任何真实 `%LOCALAPPDATA%`、MyBrain、知识库、项目目录、团队/草稿/交付数据；无法确认某个真实 V2 根是否含旧标记、旧 store 文件实际有多少、真实升级是否被 `ROOT_NOT_EMPTY` 拒；`initializeV2Root` 的迁移影响只能按代码推导。
- **真实模型/付费/外发/插件**：未调用模型、图片/视频插件、OpenFilm、真实 archiveNative、真实 MyBrain/knowledge/交付服务；19/20 的插件能力枚举、真实回执、附件字节、OpenFilm 工程 ID 能力未验证。
- **真实 OS 隔离**：未在 Windows 高完整性进程、Linux/macOS 普通用户或沙箱中运行；`assessGrantIsolation` 的 `uid>0 => isolated`、`NO996_WORKBENCH_ISOLATION_VERIFIED` 的外部来源和 `NO996_WORKBENCH_ELEVATED` 实际取值未在真实桌面核对；本机只做静态阅读。
- **测试/构建门禁未复跑**：按只读边界未运行会写临时目录的 `tests/local/workbench-v2/*.test.ts`、Host/空间回归、`npm run typecheck`、`test:architecture`；因此 README 的 272/272、48/48、PASS 数字不是本报告复测结果。仅复跑了**无写入**的内存 esbuild 对比（写 `write:false`，未调用真实服务/模型），确认 08:20–08:43 时点工作树 bundle 与当时源码一致；08:44 后源码发生并发修改，此后是否同步未验证。未验证 HEAD 部署与真实运行时加载完整插件链。
- **审计期间新增的未跟踪 adversarial 测试**：只读到了文件名和部分源码标题；未运行、未将它们标为“通过”或“缺陷已复现”。它们说明主负责人正在补真实 HTTP/缺陷探测，但不属于本报告对既有 272 项的结论。
