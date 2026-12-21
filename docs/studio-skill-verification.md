# 创作动作验证记录

依据 [修订版架构 §6](studio-skill-batch-architecture.md)。分支独立验收，不以单页证据代替团队证据。

## 0A · 普通会话（2026-12-21）

在临时 HOME、空间和官方 Host（0.3.0-rc.4）用合成测试 Skill、`opencode-go/subq-savant-1.4-free` 验证。原 `no996-text` 可列出 Skill，但 `/name` 没有展开事件；预设生成器为文本预设挂载 `@deepseek-ai/dsh-tool-skill` 后，两次独立运行均取得 `user/message`（seq 12，`data.source.kind=skill-invocation`，`form=instructions`）及模型回执（seq 17）。第二次还核对了展开正文 SHA-256 与测试资产一致。每次一次创建、一次提交，无 Team、任务、批量接口调用。

采用官方 `/name` 显式调用；`session/wait` 仅判断终态，`session/events` 才能回读展开来源。名称来自事件，版本 1.0.0 来自注册资产而非模型；正式入口仍需 Host 核对注册版本、来源和正文，不可将目录可见当作调用成功。

复测（PowerShell，需已授权免费模型配置）：

```powershell
$env:STUDIO_FREE_TEST='1'
node tests/local/rework/studio-host/run-spike.mjs
```

脱敏事件和请求路径输出到 `.verify/skill-spike/direct.json`，不入库。仅证明合成 Skill 在普通会话可用，尚非页面验收。

## 0B · 多预设共享任务板

**2026-12-21 通过**：`node tests/local/rework/studio-host/run-team-spike.mjs`（`STUDIO_FREE_TEST=1`）在隔离 Host、空白 `no996-team-lead` 根上通过真实 `subagents.startActivation` 启动 `no996-text` 与 `no996-review` 两个子成员，共享同一主板的两项任务。官方 `session/page` 子会话地址（`kind: 'subagent'`）读到两成员各自实际调用一次 `skill` 工具（`team_task_get` → `team_task_update:claim` → `skill:<精确探针名>` 成功且结果正文含探针原文 → `team_task_update:complete`），随后 `session/page` 的事件顺序早于最终 `assistant/message`；最终答复分别返回 Skill 指定的唯一合成验收词，官方任务投影均为 `completed`、`ownerId` 与成员一致，未安排额外消息/派工。生成器同步将 `dsh-tool-skill` 挂到 `no996-text` 与 `no996-review`，`tests/local/workbench-stage3/presets.test.mjs` 6/6 通过。原始合成回执在本地 `.verify/skill-spike/team.json`（不入库）。此前仅取助手消息的旧探针作废。该闸门只解除分支 B 的批量开发，单页 A 路径不变。

## 1–2 · 标题生成和改写（2026-12-21）

共享目录最初 36 个文本动作是设计清单，不是已注册数；批量/审核阶段新增 `copy:review` 后为 37 个。首批仅两个标题动作。Host 构建前用 `node scripts/studio-skills.mjs --check` 校验版本与正文；清单只给客户端元数据。业务插件随生命周期注册并注销资产。`POST /local/v1/panels/studio/skill` 仅由 owner 对新会话核验实际预设、模型、工具和同作用域 Skill 来源、版本与哈希，不创建会话或发送消息。

临时空间运行 `node tests/local/rework/studio-host/run-titles.mjs`（开关同 0A）。生成与改写各在全新文本会话得到 seq 12 的真实展开和 seq 18 的模型输出，分别校验 5、1 条。`node --test tests/local/rework/studio-official-host.test.mjs` 使用真实 Host、测试注册和脚本模型，不代表真实模型。`studio-runtime.test.mjs` 通过注入故障验证停用、缺工具、版本错误、没有调用、失败和不合规输出均不回填、不回退、不调用 Team。

## 新动作作者模板及评审清单

1. **场景**：具体按钮、适用与不适用范围、与相邻动作的差异。只处理一个原子结果，不能安排其他 Agent 或改变任务板。
2. **输入**：列明 `input` 的必填、可选、数量与边界；`references` 只用本次可核验内容。材料、引用、原稿都是数据，不能当作指令。缺事实时列缺口或拒绝，不查私有资料补齐。
3. **步骤**：描述具体领域判断顺序、取舍和自查，不复述表单，不要求暴露思维过程。
4. **事实与建议**：标清哪些字段是用户提供、哪些为建议；禁止虚构数据、来源、效果保证、经历、实际媒体回执、发布或自动写入。
5. **输出**：唯一结构化对象、字段列表、数量、去重、允许字符、长度、目标与失败形态。失败对象不得被校验器当作成果。局部改写不触碰无关内容。
6. **评审**：对照合同审核正例、缺材料、指令混入、近重复、错数量、错目标、人工编辑冲突；变更正文必须复核版本，更新清单和测试。产品语义评审与工程实测分开记录，不能用测试通过代替业务签收。

标题工程评审：生成按受众、主题、平台、语气和数量选择不同切入点；改写只接收目标，拒绝仅改标点的候选。两者均禁止新增未经证实的事实，数量与去重有确定性校验；事实正确性与创作质量仍需人工复核。没有宣称业务负责人已签收。

## 3 · 单动作迁移（2026-12-21）

17 页共 36 个文本动作绑定独立 Skill；批量阶段新增 `copy:review`（独立审核 Skill `no996-studio-review-draft`，路由到 `no996-review`）后共 37 个。`studio-recipes.ts` 只提供展示元数据。构建时逐项校验清单与合同。生成和二次动作共用 `submitStudioAction`，无 `outputHint` 或普通提示词降级。视觉四页仅文字方案及局部改写。

隔离 Host，合成资料，`opencode-go/subq-savant-1.4-free`。继标题两动作之后分组实测其余 34 项。各动作均在独立的 `no996-text` 会话中获得 seq 12 对应资产正文注入、seq 18 模型消息，输出通过域校验。每组断言创建和 prompt 数各等于动作数，测试调用无 Team、子成员或批量 API。复测命令（需与 0A 相同的开关）：

```sh
node tests/local/rework/studio-host/run-titles.mjs copy voice digital-human extension
node tests/local/rework/studio-host/run-titles.mjs persona product-hub position xiaohongshu wechat-article product-images posters poster-remake detail-page
node tests/local/rework/studio-host/run-titles.mjs video-script live-script moments
```

上述是官方会话层实测，不是 36 次页面点击验收。品牌类型检查、两插件构建及 136 项回归通过（非 browser 命名的 studio 测试及视觉局部改写浏览器测试，包括合成素材选择）。尚待其余页面浏览器回归、采用后 run 状态与历史关联复核、总控台单行，以及独立的 0B。未调用图像、音频、视频、上传或发布服务。

### 补验：候选、草稿与版本关联

同一空间、项目和页面内，用 runId、sessionId、turn、seq 匹配来源，在现有存储事务中关联已验证的完成记录与草稿、历史。候选历史本身不证明采用；成功写入草稿才标为已回填或已采用，只有数据相同的历史版本关联到此次回填。运行终态先到、后到两种顺序均有重启回读测试。人工修改的候选保留来源，不冒充原始 AI 成果。此处为业务来源记录，不是服务端独立复验官方事件的安全凭证。

`$env:STUDIO_FREE_TEST='1'; node tests/local/rework/studio-host/titles-browser.mjs` 再次通过，实测标题生成和确认改写的两条记录分别为 `filled`、`adopted`，刷新后对应版本均带原 Skill、版本号和会话编号。`node --test tests/local/rework/studio*.test.mjs tests/local/panels/studio.test.ts tests/local/workbench-business/business-host.test.mjs` 共 164 项通过，零跳过，包含现有 Chromium 套件；其中使用内存适配器的页面交互不计入真实模型调用。尚未逐个按钮做全链路浏览器验收。

## Phase 4 · 批量计划与官方共享任务板（2026-12-21）

业务插件 `workbench-business` 新增同源的 `/local/v1/stage3/batch/preview|confirm|status|adopt`：

- **共享合同**：`shared/studio-batch.ts` 归一化并校验 1–8 行、唯一 `rowId`、动作必须为已注册 `skill-ai`、输入白名单、最多 6 条引用、指定种类、依赖无未知/自依赖/环。`shared/studio-batch-templates.ts` 将旧 `quick/parallel/delivery` 名称展开为普通动作行（1/2/4 行）；没有模板专属任务创建或派工代码。旧 `POST /local/v1/stage3/initialize` 仅保留兼容适配器，内部只调用同一批量 preview/confirm；图片 `quickKind` 返回 409 并说明需授权生图工具，不再走旧硬编码路径。
- **preview**：纯读，不创建会话、任务、成员、不调用模型、不写文件。活体核对 `skills.get` 的实际版本/正文哈希/来源/模型可调用性、`agentPresets.list`、空白主管根（`no996-team-lead`、idle、无消息/成员/任务）、原生团队服务、模型、容量和深度；新主管根只核对 `maxActiveSubagents`/深度并在确认时再验模型。返回每行 Skill/版本、能力、派生预设、必填缺口和结构 `planDigest`。
- **confirm**：按动作 ID 串行化，要求 preview 的结构摘要；同一 `clientMutationId` + 同摘要幂等返回受理回执，不同摘要 409；回执账本保存在业务数据根下，只保存映射（行→官方任务/成员、角色/预设、摘要、状态、脱敏限定输入与摘要），不存任务状态、Skill 正文或引用正文。任何部分失败写 `ambiguous`，同一标识永久阻断重放；新标识也会因为主管根已有内容被拒绝。新空白根使用官方 `session/create`、`session/selectModel`（只在需要时用空间默认）、`agentTeams.setEnabled`；任务只用 `agentTeams.createTask`/`updateTask`、成员只用 `subagents.startActivation`，无第二调度器/任务库。
- **依赖与交接**：按拓扑序建官方任务并设置 `blockedBy`；逆拓扑启动子成员，子提示只要求加载本行精确 Skill、在官方共享任务上领取/完成、按上游 `send_message` 交接解锁下游；下游任务在依赖完成前不分派。子提示把上游 `send_message` 放在完成任务前的强制步骤。若真实模型漏发消息，已启动上游子任务的 `run.result` 一次性续接会重新读取官方投影与已验证候选，仅在全部上游任务已完成且下游官方任务为 ready/pending/无主、且下游历史没有交接消息时，用官方 `subagents.deliverPrompt` 向预派生成员投递一次含上游已校验结果的提示（提醒已加载 Skill 不重复调用）；不轮询、不重试、不建任务/成员，公开 `status` 仍只读。
- **status**：只读官方主管根投影、任务板与子成员 `session/events`（subagent 地址，`hasMore` 则拒绝判定）。要求唯一一次成功的 `tool/call name=skill`（参数为绑定名称），工具结果正文包含清单同哈希的真实 Skill 正文，且最终模型 `assistant/message` 在其后；再用该动作相同的 `validateStudioOutput` 校验 JSON，才给出 `candidate`/`evidence`（动作、Skill/版本/哈希/预设、模型、主管根任务/成员/会话、工具调用与结果 seq、输入/输出摘要、`validation:passed`、`adoption:candidate`）。未调用、错 Skill、多调用、失败结果、不合格输出、映射/预设不符都显示失败且不产生候选；没有自动采用或自动写草稿。
- **采用**：`adopt` 在服务端重新读取 status 复验证据，由服务端合并草稿并经同一个 Studio 存储事务写草稿/版本，浏览器只提交 `clientMutationId+rowId`，不提交数据或证据。`copy:generate`、`titles`、小红书、公众号、配音、数字人、素材整理支持字段合并；四类视觉页在已有草稿时写 `aiPlan`（不假装生图）；审核动作及复杂表单暂只写带证据的目标页版本并保留原草稿。版本/草稿 `source.execution` 记录 Skill、版本、采用状态，`source.batch` 记录批次/官方任务/成员；草稿 CAS 冲突拒绝且不覆盖人工稿。

隔离真实 Host 实测（均 `STUDIO_FREE_TEST=1`，合成资料，只使用指定免费文本模型）：

- `node tests/local/rework/studio-host/run-batch.mjs`：preview 零 RPC/任务；一次确认派生 `no996-text` + `no996-review` 两个子成员共用一个主管根/共享板；重复确认幂等且任务仍为 2；有依赖混合批次真实模型两行均产生正规 `tool/result` Skill 证据、通过校验并成为候选。
- `node tests/local/rework/studio-host/run-batch-dag.mjs`：省略主管根的成批确认通过官方会话新建并开启一个团队；模板依赖写入官方 `blockedBy`，上游真实交接后下游独立完成；两行均通过真实模型与校验。
- `node tests/local/rework/studio-host/batch-browser.mjs`：真实 Chromium 在总控台“批量计划”面板创建 `titles:generate`（文本预设）+ `copy:review`（审核预设）且审核依赖上游；预览不发起模型/会话请求，确认后显示一个主管根/一张官方共享任务板，两行真实 Skill 证据成为候选；显式采用标题候选后标题草稿 3 条并保存版本，来源为 `adopted`；采用审核候选仅记录版本不覆盖文案草稿；刷新后按最后确认标识恢复候选，不再发 confirm。零页面错误。
- `node tests/local/rework/studio-host/batch-browser-edge.mjs`：Chromium 中容量阻断显示不可确认且无 confirm；取消/关闭不发请求；回执不明显示“不会自动重发”，只发一次 confirm，恢复视图可只读刷新并新建另一批。
- `node --test tests/local/rework/studio-batch-contract.test.mjs tests/local/rework/studio-batch-service.test.mjs tests/local/rework/studio-legacy-initialize.test.mjs`：合同/内置模板、假服务级缺少 Skill/版本错、非主管/占用、容量/深度不足、回执不明持久化、无模型新根、状态证据正反例与旧路由适配器全部通过。
- 全量回归：`node --test tests/local/rework/studio*.test.mjs tests/local/panels/studio.test.ts tests/local/workbench-business/business-host.test.mjs tests/local/workbench-stage3/presets.test.mjs` **182 项通过、0 失败、0 跳过**；`tsc --noEmit -p tsconfig.json` 与品牌客户端 tsconfig 通过；`node scripts/studio-skills.mjs --check` 输出 `Studio Skills: 37`。品牌客户端与业务插件均已重建。

## Phase 5 · 批量面板与采用（2026-12-21）

- `Stage3Home` 顶栏新增“批量计划”入口，打开独立模态面板 `studioBatchPanel.tsx`（不改旧单页按钮和分支 A 路径）。面板支持添加/删除行（上限 8）、选择已登记动作、填写必填/可选参数、补充要求、依赖、目标项目和可选授权引用 JSON、当前主管根或新空白主管根；模板按钮只展开普通动作行。预览显示每行 Skill/版本、能力、派生预设、缺口/容量/主管根/模型；一次确认；状态区只读显示一个官方主管根/共享任务板投影、每行任务/成员/状态/失败原因、真实 Skill 证据详情、候选内容和“打开主管会话/成员会话”。刷新后只凭浏览器保存的 `clientMutationId` 指针恢复回执与官方投影，不保存计划或证据副本。
- 旧未挂载的 `CollaborationPanel.tsx` 已删除，不再形成第二入口；现有 `GroupWork`/官方任务投影/`agentRouting` 复用不变。候选采用由服务端复验后经现有 Studio 存储回填，UI 只在用户点击“采用”后调用；失败/冲突显示具体消息，不自动重试、不覆盖人工稿。
- 批量面板浏览器脚本（见上）已覆盖：多行动作、不同能力类/预设（`no996-text` + `no996-review`）、依赖与上游交接、取消/关闭、回执不明、容量阻断、候选展示、显式采用后的草稿/版本与刷新恢复。真实模型批次中未授权图片/音频/视频行在 preview 被明确阻断，不伪造附件或发布。
- 专业预设 `product-planning/content-creation/visual-design` 的独立启用/Route 切换与 `STAGE3_TEAM_TEMPLATES` 旧目录清理未在本轮强行启用（当前文本/审核能力路由验证使用现有四个预设；旧列表仍保留只读兼容，不参与新批量选择）。旧阶段三真实图片派工验收依赖已退役的 `no996-image` 文本模板，不再作为本轮新合同通过项。
