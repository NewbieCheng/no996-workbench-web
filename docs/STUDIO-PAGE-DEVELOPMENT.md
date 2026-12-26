# 创作页开发与复用指南

本文是新增或改造创作页时的接入清单。规则来源是 [UI 设计规范](UI-DESIGN-SPEC.md)、[组件库与复用手册](COMPONENT-LIBRARY.md) 和 [前端可维护性规范](STUDIO-MAINTAINABILITY-PLAN.md)；本页不替代这些规范。创作页代码位于 `plugins/workbench-brand/src/client/studios/`，页面清单位于 `studios/pages.ts`。

## 1. 范围与硬边界

- **12 个统一改造页**：`titles`、`moments`、`persona`、`product-hub`、`product-images`、`posters`、`poster-remake`、`detail-page`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article`。`copy`、`extension`、`voice`、`digital-human` 保留兼容；`position` 继续并入产品中心并保留旧链接。
- 只改自有插件、共享层与测试；不改 `node_modules`、官方宿主安装包或 `plugins/workbench-sidebar/src/client/**`。
- 不新建第二套聊天输入框/发送器、任务数据库、历史库、产品数据库或调度器。原生对话与草稿写入复用宿主注入的官方能力；独立 AI 执行只走现有执行桥并核验回执。
- AI 只产出候选；应用、保存版本、采用交付、归档、发布是不同授权。没有真实回执/回读时不得显示“已保存”“已交付”或“已完成”。

## 2. 页面分层与文件布局

一个业务页通常由以下部分组成，纯逻辑单独成文件以便 Node 测试：

```text
studios/restored/<page>/
  options.ts          静态选项、草稿类型、稳定 ID 字段（纯数据）
  model.ts            归一化、校验、增删改/排序、导出文本（无 React/DOM/宿主）
  candidate.ts        AI 候选与目标的绑定/校验/应用（纯逻辑）
  use<Page>Persistence.ts  草稿/版本读写与刷新恢复（复用 useStudioHistory）
  target-handoff.ts   页面定向交接的纯编排（仅调用注入的 StudioActions）
  components/         受控展示组件，不直接 fetch/写存储
  <page>.tsx          入口：组合外壳、状态与调用
```

- 页面入口先尝试 `useRestoredStyle` / `acquireSharedStyle`，根节点使用 `RestoredRoot`，顶栏使用 `RestoredHeader`，内容区使用 `RestoredBody`。
- 不写原生按钮/输入/下拉；统一使用 `shared/workbench-ui/client/ui.tsx` 的导出。领域 CSS 只写布局与领域可视化，不覆盖公共控件皮肤。
- 大型页拆到同名子目录；纯规则不要依赖 React/DOM，便于覆盖冲突与过期场景。

## 3. 统一外壳与视觉

- 页头只保留标题、紧凑视图切换、必要状态与操作；不出现宣传大字、英文副标、工坊序号或重复统计卡。历史切换用 `StudioViewSwitch`（窄屏回退 `StudioViewCompactSelect`）。
- 需要额外资料/状态入口时优先放进 `StudioTopbarExtras` 或已有菜单，不在正文上方堆常驻卡片。
- 错误、保存失败、冲突等使用就地提示或现有 Toast；危险操作使用共享 `Dialog`，不要新增 `window.confirm`。
- 产品库首屏先显示列表/搜索/新建/导入与历史；不默认展开助手列。其余页面按 PLAN §4 的 A/B/C/D 母版组织，右侧只放作品，不重复聊天。

## 4. 工作键与存储

- 作用域身份同时包含 `spaceId`、`projectId`、`pageId`、`documentId` 与草稿键；不要用返回时的“当前页面/当前项目”补齐旧请求。`studio-knowledge-session.ts` 与 `useStudioHistory` 已按工作键/作用域换代；`studio-main.tsx` 的读桥每次挂载新建并在离开时 `dispose()`，旧回包只回原作用域。
- 正式环境由宿主建立项目绑定；页面项目 ID 为空不等于可随意写入别的项目。需要项目验证的页面用 `useProjectScope` 的 `resolved/resolvedSpaceId`，未核对完不渲染业务表单。
- 持久化由 `server/panels/studio.ts` 持有，客户端只经 `useStudioHistory` 与注入的 `StudioStorage`：
  - scope 为 `pageId + projectId`（同 scope 只有一份 draft）；单份 `data` 上限 48 KiB UTF-8，history/runs 各上限 500；
  - 不写各自 `localStorage`，不默认建第二套存储；
  - 自动保存要串行、带草稿修订基线；切页/切项目/失焦先处理未保存内容和进行中的请求；旧响应不覆盖新输入；
  - 发生冲突时保留本地内容并提示保存为新版本/重载，不静默覆盖；恢复历史版本先确认脏稿。
- 同项目同页多文档（例如多产品独立草稿）是条件单 D01，必须另行批准存储升级方案后实施，不能用拼 `projectId`、改 `pageId` 或额外浏览器存储冒充。

## 5. 历史与已完成任务

- 历史与版本统一用 `StudioHistoryView` / `useStudioHistory`；页面传入稳定 `pageId` 和回调（保存当前、恢复、采用、继续会话、引用、删除、清空）。
- `pageId` 模式下默认展示“已完成任务”，单独保留“作品版本”；任务来自已验证的 Studio 交付台账，独立 AI 运行和手存只进入作品版本。
- 选择规则是精确 ID：`pickSelectedHistoryEntry` 找不到目标时返回 `null` 并显示不可用，不回落首条；`StudioHistoryView` 只在用户真正看到指定版本时才标记已读。
- 任务过滤/展开由 `shared/history/task-model.ts` 按 `rootSessionId + taskId` 分组；没有任务 ID 的交付不合并为假任务。`openTaskCenterView({ status:'completed', pageId })` 复用任务中心并带页面筛选，不复制任务读取逻辑。
- 历史恢复、采用、继续和引用是不同操作：恢复只改当前草稿副本，旧版本不变；继续/引用只打开已核验的原会话，不借用最近会话；导出只读当前版本，不改稿。

## 6. AI 候选、审阅与撤销

复用 `studios/restored/shared/candidate/`：

- `model.ts`：`studioWorkKey`、`createCandidateMeta`、`candidateIdFor`、`evaluateTargetCandidate`、`evaluateFreshCandidate`、`pushUndoSnapshot`/`popUndoSnapshot`。
- `use-undo.ts`：`useStudioUndo<T>` 提供本地单步/多步撤销栈。
- `review.tsx`：受控 `StudioCandidateReview`，只负责对比、采用、放弃、另存为新条，不校验或修改业务数据。

接入步骤：

1. AI 回包先校验作用域、动作、数量与内容，再生成候选；**不要**在回包时直接改草稿或写历史版本。
2. 候选元数据记录真实动作、`receiptId`/`sessionId`/`turn`/`seq`（存在才记录）。`id` 由回执/会话与动作、序号确定；重复回执不再次入队。
3. 定向改写绑定稳定目标 ID，并冻结请求发出时的 `baseText` 与目标修订号（`itemRevisionsRef`）。请求期间改其他条、调序不影响目标；目标被手改/删除后分别显示冲突/不可用；冲突可“另存为新条”，不得覆盖。
4. 采用、放弃、另存均只改本页草稿；采用前记录撤销快照（含物品与修订号），撤销恢复完整快照。AI 来源只在采用后作为版本 `source` 保留。
5. 新页面需要有自己的纯 `candidate.ts`（参考 `titles/candidate.ts`），不要复制 UI 控件。页面测试至少覆盖：稳定 ID、基线冲突、旧回包、其他条变动、撤销、重复回执、存版重开。

## 7. 执行与交接原生对话

- **自由对话/指哪改**：把待发送草稿或选区片段交给宿主，只打开官方对话并写入草稿（或仅复制），绝不自动发送。统一调用 `restored/shared/shell/handoff.ts` 的 `handoffDraft`。
- **定向改写（strict rewrite）**：必须传入本作品已核验的 `targetSessionId`（例如本页刚完成并核验的会话，或从本页历史打开成功的会话）。未绑定会话时页面应直接阻断并说明原因，不能借任意当前会话。宿主 `studio-main.tsx` 的 `handoffDraftToOfficialChat` 对 `mode:'rewrite'` 做硬性校验，失败不降级为复制。
- **三态结果**：`placed`（真正写入目标会话草稿，未发送）、`copied`（仅剪贴板，未写入会话）、`failed`（都未成功）。`studio-handoff-target.ts` 的 `placeDraftInOfficialChat` / `handoffDraftToOfficialChat` / `referenceResultInOfficialChat` 是唯一实现；`copied` 永远不能报成 `placed`。旧布尔 `StudioActions.bringToConversation` 目前仅 `placed` 返回 `true`，页面显示复制成功时可另行读取结果对象/文案，不能把复制说成已带入。
- **左停靠接线**：`registerNativeChat` 注册时调用 `controller.attach()` 让 `mainActive` 随官方 `layout.panelInfo` 同步；页面挂载时调用 `useNativeChatLeftDock(chatDock, pageId !== null, { width: 400 })`。同一个官方对话实例在左栏渲染并预留内容列，离开或关闭后恢复原布局；空间不足或宿主布局不支持时保留原右栏并显示原因。页面请求左停靠不创建会话、不切换目标。全新环境没有可用活动会话时，非严格交接只能打开对话壳并如实失败/复制，不能伪造已写入。
- **结构化 AI 执行**：用户明确点击后，页面用 `prepareStudioAction`/`submitStudioAction` 走现有执行桥与页面配方；先做 knowledge guard 与状态检查；无适配器、未就绪、校验失败时不发请求、不创建会话。桥按页面作用域销毁；切页/切项目后迟到回执只能用于核对，不得回填新页面。
- **过程与恢复**：只展示真实 run/事件步骤；没有明细就显示未知/等待，不编造阶段、百分比或结果。取消只发精确会话取消请求，远端状态未知时如实提示；不自动重发同一请求。

## 8. 知识引用

- 资料桶按工作键隔离（`studio-knowledge-session.ts`），目录加载与“本稿选用”分开显示；默认产品/人设只接受已授权的默认项，不取首个条目。
- `studio-knowledge-guard.ts` 是执行前最后门禁：已选用但缺失/失权/未核验的引用必须保留为不可用项，单条移除或重选；不得先静默过滤再让空列表放行。
- 原生草稿交接与独立执行是两条路径，均需要各自核对；恢复历史不自动拉取最新资料覆盖旧结论。

## 9. 导出与真实能力

- 导出只读已确认/已核验内容，默认不把未确认候选标成已归档/已发布。下载帮助函数放页面导出模块或现有共享 helper；无浏览器下载能力时返回失败并保留草稿。
- HTML/Markdown 导出要排除编辑器控件、选区描边和脚本；图片只在核验附件/裁切/授权后导出，不导出原始参考冒充成品。
- 无法真实执行的 `:generate` / `:edit-image` 等能力保持阻断并写明原因，不用文字稿、样例图或整图重绘冒充。

## 10. 新页面接入清单

| # | 检查项 | 完成标准 |
|---|---|---|
| 1 | `pageId` 与注册 | `pages.ts`、`StudioHost.tsx`、图标/分组和旧链接策略齐备 |
| 2 | 数据模型 | `options.ts` + 纯 `model.ts`；所有可编辑对象有稳定 ID，旧数据可归一化 |
| 3 | 外壳 | `RestoredRoot/Header/Body` + 公共控件；无宣传大字/重复状态卡 |
| 4 | 存储 | 接入 `useStudioHistory` 与草稿自动保存；作用域、修订、冲突路径验证 |
| 5 | 历史 | `StudioHistoryView pageId=...`；恢复/采用/继续/引用/导出分开 |
| 6 | 任务 | 本页已完成任务筛选与“全部已完成任务”跳转可用，版本视图保留 |
| 7 | AI 候选 | 回包只入候选；采用/放弃/另存/撤销和冲突提示完成 |
| 8 | 执行 | actionId/配方/输出校验/失败提示真实；不造假回执 |
| 9 | 交接 | 自由对话可带入或仅复制；定向改写有已核验目标会话，三态不混淆 |
| 10 | 资料 | 引用按工作键隔离，失效项可移除/重选，守卫失败阻断 |
| 11 | 导出 | 只导出已核验内容，失败有提示；缺图/缺屏如实说明 |
| 12 | 空/错/加载/只读态 | 无数据不显示假样例；未就绪/未连接/失败有下一步 |
| 13 | 测试 | 纯逻辑 + SSR/组件测试 + 针对性回归；改动共享 UI 时补门禁与真实浏览器验证 |

## 11. 验证层级与常用命令

```sh
npm run typecheck
npm run build
npm run test:architecture
npm run test:panel-reuse -- --panel <id>
node --experimental-strip-types --test tests/local/rework/<target>.test.mjs
```

- **静态**：类型、架构/面板复用门禁、生产构建通过。
- **纯逻辑/SSR**：证明规则与渲染，不证明真实浏览器网络、宿主或模型。
- **隔离真实浏览器**：用专用 `--home` 启动，真实 Chrome 打开页面检查控件、历史跳转、无横向滚动、控制台错误；不得使用个人正式数据根。
- **真实目标宿主/模型**：需要目标账号、已授权模型/工具与凭证；没有证据时在验收表标“阻塞/未验证”，不能把测试替身、隔离浏览器或合成回执写成真机通过。
- **确认弹窗迁移余项**：公众号与脚本页的历史确认已使用共享 `ConfirmDialog`；标题、朋友圈、人设、产品、视觉及兼容页的部分“恢复脏稿/清空历史/套用示例/新建草稿”仍沿用既有 `window.confirm`。接入新页一律使用共享 `Dialog`/`ConfirmDialog`，不要复制这些旧实现；后续可按页迁移并在真实浏览器复验焦点与取消语义。

## 12. 当前条件阻塞（实现时如实保留）

- **D01 多文档持久化**：当前服务端 scope 仍是一页一项目一份 draft；多产品独立草稿的完整持久化待存储升级方案获批。
- **视觉生成/局部重绘**：宿主未提供可核验的相应生成/局部编辑接口前，不开放假按钮；保留文字方案、参考授权、框选/裁切/附件与可用导出。
- **Q01 批量与计划**：只有既有真实批量/任务能力支持的动作才可开放；无独立作品/取消/重试能力时不新建调度器。
- **真实模型/目标宿主**：本仓库的当前离线/隔离验证不能替代目标环境凭证与真实回执。
