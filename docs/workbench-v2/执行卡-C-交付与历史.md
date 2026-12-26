# 执行卡 C｜交付与历史（11–15）

[总任务书 · 阶段三](03-项目计划与逐节点验收.md) · [生命周期与会话治理](02-生命周期与会话治理.md) · [返回进度](README.md)

**这是待开发任务，不是已上线说明。** 前置：核对 10 的实际实现，项目、作品、权限、版本和原生会话绑定契约可用。下文「现有」链接指当前源码，「拟增」是建议接口或记录名，实施时先核对前序节点，已有能力直接复用。`B` 为本空间业务根；`B/projects/catalog.sqlite` 是拟增的空间结构化业务库，以下只登记关系、状态、索引和去重凭据，不复制会话、素材或作品库，不引入第二个调度器。跨库写入不得假设一次事务能覆盖全部服务。

**连续执行**：遵循 [总入口](README.md) 的测试与接力规则。按序实现、轻测、修复、记录并直接继续；不打开浏览器、不等人工。下文「终验」操作仅供用户最后复核；开发时核对对应数据和代码，不代替用户确认。

## 11｜项目贯穿：同名稿不串写

**现有断点。** [StudioPanel](../../plugins/workbench-brand/src/client/studio-main.tsx#L168-L193) 创建 `createStudioExecutionBridge` 时传了项目与文档，但生产缓存键只有空间和页面；[useStudioHistory](../../plugins/workbench-brand/src/client/studios/restored/shared/history/use-studio-history.ts#L35-L40) 和 [scopeKey](../../server/panels/studio.ts#L180-L204) 还缺作品维度。[自动交付](../../plugins/workbench-business/src/delivery/service.js#L43-L56) 固定 `projectId = null`，与 [批量采纳 adopt](../../plugins/workbench-business/src/batch/service.js#L371-L419) 取项目的方式不同。

1. **先定作用域。** 拟增 `resolveWorkScope`：Host 从当前空间和授权绑定解析 `projectId + pageId + documentId`，写入另带基准修订。沿用前序作品 ID，不用标题或路径作主键。明确无项目才归「未归类」；绑定缺失、项目已撤权、作品不属于该项目均阻断回写，不能降级到空项目。
2. **再接页面。** 缓存键、`studioHistoryKey`、读写范围、[运行快照](../../plugins/workbench-brand/src/client/studio-run-persist.ts#L8-L28) 同步纳入作品。发起时冻结目标和版本；切页后迟到的回复只能回原对象，不能刷新错页。[buildStudioHandoff](../../plugins/workbench-brand/src/client/studios/model.ts#L560) → [runStudioHandoff](../../plugins/workbench-brand/src/client/studios/execution.ts#L291-L334) 的交接带原件引用；打开对话不等于发出、保存或交付。
3. **接团队。** 扩展 [normalizeTarget 的允许字段及验证](../../shared/studio-batch.ts#L191-L226)，让模板、预览摘要和确认使用同一目标；在 [confirmLocked → createTask → startActivation](../../plugins/workbench-business/src/batch/service.js#L172-L256) 记录批次行与主管、任务、成员、作品的绑定，激活前先持久化已知目标，未绑定完整时暂挂交付。下游交接复核授权，不信任模型返回的项目名。
4. **统一落点。** [deliverVerified → snapshot](../../plugins/workbench-business/src/delivery/service.js#L91-L121) 与 [recordDelivery](../../plugins/workbench-business/src/delivery/service.js#L178-L201)、`adopt → applyBatchCandidate` 均查同一绑定，取消服务级空项目变量。候选保留输入版本，采纳遇旧修订先展示差异，禁止覆盖新稿。

**自动化。** 扩展 [页面上下文](../../tests/local/rework/studio-context-bridge.test.mjs)、[批次契约](../../tests/local/rework/studio-batch-contract.test.mjs)、[交付服务](../../tests/local/rework/studio-delivery-service.test.mjs)。正：跨项目同名、同项目两稿、未归类各自回读；反：切页晚到、预览后换目标、伪造跨空间 ID、撤权后回调均不得写另一稿。校验实际版本归属而非只看标题。

**终验 11。** 北岸两个项目分别建「首发稿」，输入「只写北岸甲稿」和「只写北岸乙稿」，交替打开历史，再查看无项目样例。三处独立才通过；串写立即停，保留两侧修订号。

## 12｜失败恢复：只补缺失的那一步

**现有调用。** [执行桥 submit](../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts#L378-L494) 调用官方会话并通过 `session/events → verifyStudioResult` 核验；[createSerializedRunPersister](../../plugins/workbench-brand/src/client/studio-run-persist.ts#L13-L30) 串行保存但吞掉失败。[StudioRunStatusBar](../../plugins/workbench-brand/src/client/studios/StudioRunStatusBar.tsx#L82) 调 [pickStudioRunRecovery](../../plugins/workbench-brand/src/client/studios/studio-run-recovery.ts#L29-L61) 只选线索，不能证明已存稿。

1. **登记尝试。** 拟增 `attempt` 记录，先写请求 ID、目标、输入摘要，后补原生会话、轮次、消息序号；分别记执行、证据核验、版本保存、交付回执，采纳和外发另记。同一请求同内容返回原结果，异内容报冲突；显式返工才建新尝试并关联前次。不同阶段不用同一个写入键。
2. **让失败可见。** 保留进度串行策略，关键状态必须等 [saveRun](../../server/panels/studio.ts#L536-L565) 回读；异常显示具体阶段。已核验输出留受权候选或原会话定位信息；若两者都丢失，明确不可补存。断线、取消请求已发但未证实、提交回执丢失时，先查官方状态与事件，未知就显示「待核对」，不再发 `session/prompt`。
3. **只修缺口。** 拟增 `resumeAttempt`：按当前授权、原目标、原修订、证据重新核对。未存才补存；[历史已提交但账本未写](../../plugins/workbench-business/src/delivery/service.js#L106-L129) 时按交付 ID 查回历史，只补回执；相同尝试和阶段以持久唯一约束防并发重复，不能只依赖前端禁用或有限请求窗口。回读版本、回执都匹配才报告成功。

**自动化。** 扩展 [恢复选择](../../tests/local/rework/studio-run-recovery.test.mjs) 和 [批量服务](../../tests/local/rework/studio-batch-service.test.mjs)。正：保存前失败、保存后响应丢失、回执前重启，刷新并双击补存，分别断言原生生成调用、版本、交付回执各 1。反：取消未确认、无权、证据缺页、基准版本变化、请求 ID 被换内容，都不能重发或覆盖。

**终验 12。** 在「生成成功但保存失败」样例刷新，点两次「补存」，核对同一运行仅一个版本和一份回执；再看未确认取消样例。出现第二次生成、假停止或假保存即停。

## 13｜成果与版本：会议演示也能看历史，但不假装真实交付

**现有调用。** [reconcileNow](../../plugins/workbench-business/src/delivery/service.js#L210-L278) 只扫描前 120 个会话，子历史按 [CHILD_PAGE_MAX = 400](../../plugins/workbench-business/src/delivery/contract.js#L10-L12) 读取，`hasMore` 时待核对；[extractVerifiedDelivery](../../plugins/workbench-business/src/delivery/evidence.js#L20) 核验成员证据。[TaskCenterPage → buildTaskCenterData](../../plugins/workbench-brand/src/client/stage3/taskCenter/TaskCenterPage.tsx#L152-L158) 聚合当前主管任务与交付；[历史工作区](../../plugins/workbench-brand/src/client/studios/restored/shared/history/workspace.tsx#L84-L98) 会通知已查看。

1. **补齐证据。** 以 11 的已绑定任务定向核对，按官方接口支持的游标补页并去重，记录覆盖范围；接口不支持、翻页中断、超过预算或历史缺段则保留待核对及原因。核对本次尝试的主管、任务、成员、轮次、实际 Skill 调用与结果、输出及要求的附件；不拿该成员最后一次无关回答充数。附件应能按权限打开且匹配回执，文字方案不算图片。返工按尝试和输出序号区分，不因同一成员曾交付就永久跳过。
2. **分开查看、退回和采纳。** [viewed / adopted](../../plugins/workbench-business/src/delivery/service.js#L349-L378) 是通知状态，不能替代版本写入。查看只改已读；拟增退回原因和关联尝试，旧候选留痕。采纳先校验修订、落正式版本并回读，再标采纳。任务中心、成员成果和历史指向同一版本；源会话不可用时仍可查看独立保存的稿件。核查 [历史/运行上限](../../server/panels/studio.ts#L21-L24) 与 [交付截断](../../plugins/workbench-business/src/delivery/service.js#L191-L201)，满时提示归档，不静默挤掉唯一证据；通知分页不能改变版本总数。
3. **建立只读会议历史视图。** 现有 [编排模式](../../plugins/workbench-brand/src/client/stage3/orchestration/types.ts#L12) 仅 `live / demo`。拟增独立历史来源 `origin`，由可信加载入口赋值，不改原生运行枚举，不从文本推断。`demo` 取 [projectDemoSnapshot](../../plugins/workbench-brand/src/client/stage3/orchestration/demoEngine.ts#L130) 对应的合成场景及配套例稿；`external` 只读获准的外部历史快照；`live` 取有真实来源的业务记录，未核验仍显示未核验。会议回放在快照中按阶段选择，不触发模型、工具、外发、记忆、写稿、已读或模拟任务回执。外部数据即使自称 `live` 也不能升级。
4. **让观众看清来龙去脉。** 在 [历史列表](../../plugins/workbench-brand/src/client/studios/restored/shared/history/rail.tsx#L47-L74) 与 [详情](../../plugins/workbench-brand/src/client/studios/restored/shared/history/reader.tsx#L209-L238) 同时标蓝并配文字：`demo` 为「示例」，`external` 为「历史回放」，不能只靠颜色。展示输入（用户提示词、授权资料名称/版本及可见摘录）、输出（正文、附件或缺失原因）、Skill（名称、版本、示例配置或实际调用证据）。例：「为青杯写一句短文案」＋「青杯手册 V1：杯盖可拆洗」→「青杯，杯盖拆洗更方便。」→「文案生成 · 示例配置，未执行」。无提示词、资料或 Skill 记录就标未提供，不补造。切回正式模式清空回放选中项；示例与外部回放不进正式候选、未读数、审核、采纳、工作流水和昨日统计。

**自动化。** 扩展 [交付服务](../../tests/local/rework/studio-delivery-service.test.mjs)、[任务中心](../../tests/local/rework/stage3-home-v3.test.mjs)、[演示编排](../../tests/local/workbench-stage3/orchestration.test.mjs)。正：第 121 个会话、第 401 条消息能定位或明确报覆盖不足；查看 V1、退回、采纳 V2 后可追溯两版。反：缺附件、错误 Skill、历史断页、超容量不记成功。用三种来源同名同 ID 验证隔离；断言两种回放蓝标和文字、三栏可读、真实写操作与模型调用均为 0，伪造回执不产生「已核验」。

**终验 13。** 打开未读候选，退回一次，采纳新版，确认旧稿仍在。进入会议示例和授权历史回放，逐项查看提示词、资料、输出、Skill，再切回正式历史。发现回放污染要隔离并修复，禁止把回放视为交付。

## 14｜工作流水：记录发生过的动作，不复制聊天

**现有边界。** [buildLiveOrchestrationSnapshot](../../plugins/workbench-brand/src/client/stage3/orchestration/liveAdapter.ts#L72) 和 [OrchestrationLogEntry](../../plugins/workbench-brand/src/client/stage3/orchestration/types.ts#L152-L166) 用于展示，不是跨日账本。不能从页面刷新次数、群消息或演示动画反推业务操作。

1. **先定义事件，再接写入。** 拟增 `activity_event`，包含空间、项目、作品、动作、操作者类型与标识、发生及入库时间、前后版本、任务/尝试、来源事件 ID、结果、脱敏原因、授权范围及原件引用。按可信来源与事件 ID 去重，允许同一任务有多次不同操作。只接受真实业务事件；`demo`、`external` 回放和未知来源不写入，不把普通人工编辑误判为 AI。
2. **在事实产生处记录。** 从 [saveDraft / saveVersion](../../server/panels/studio.ts#L458-L511)、[批量采纳与交付](../../server/panels/studio.ts#L567-L644)、12 的失败阶段及授权插件回执接入。一个动作多个通知按原事件关联，不重复计数。相同数据库内事务写入；跨服务按源回执补记和对账，无法确认时标明缺口，不再执行原业务。插件未接入用合成回执测契约，不声称生产已覆盖。
3. **再做查询。** 在 [业务 Host 装配处](../../plugins/workbench-business/src/host.js#L261-L267) 接入拟增 `listActivity`，按当前空间、权限、项目、时间和来源过滤后再分页计数；先按发生时间再按事件 ID 稳定排序。点原件复核权限与版本，已移除、无权、暂时离线分开提示，不跳同名文件。事件不存完整提示词、资料正文和密钥。

**自动化。** 拟增流水集成测试：人工改稿、AI 生成、插件失败各一次，重复推送、乱序补记、重启后仍为三个业务动作；检查修订链和失败原因。反：会议回放、伪造来源、跨空间、撤权后查询不泄露标题、数量或链接；模拟登记失败后只补流水，不重复生成。

**终验 14。** 手改「首发稿」，另一页生成一次，触发一次插件测试失败。能区分三者、打开对应版本或看到缺失原因，再回放示例确认数量不变。未覆盖的来源必须说明。

## 15｜昨日查询：换主管也能对账

**现有边界。** [任务中心聚合](../../plugins/workbench-brand/src/client/stage3/taskCenter/model.ts#L321) 是任务视图，不能代替 14 的授权流水。拟增只读查询，不改官方输入框、模型发送链和会话历史。

1. **确定查询范围。** 拟增 `yesterdayRange(now, timeZone)`：使用用户选定时区的日历日，求昨天零点至今天零点的左闭右开区间，再转 UTC。时区未知先询问；不能用当前时刻减 24 小时。Host 校验当前空间及项目权限，按发生时间而非写入时间查 `listActivity`；再次排除 `demo / external` 回放和来源不明记录。
2. **组合可核验答案。** 拟增 `queryYesterday` 供原生主管通过受控只读工具调用。先按原版本列昨日动作及当时结果，再回查可见的当前状态；跨午夜完成只能更新「现在」，不算昨日完成。返回项目、作品、动作、版本、未完成原因、原件入口和覆盖缺口。无记录与未接入分开说，分页截断显式告知。换主管不读取旧主管私聊，不把模型记忆当凭据，不从无权对象补答案。

**自动化。** 拟增固定时钟测试：`Asia/Shanghai` 的 2026-05-02 上午查询，UTC 区间为 `[2026-04-30T16:00Z, 2026-05-01T16:00Z)`；起点计入、终点排除。再测夏令时 23/25 小时日、延迟补记、昨日启动今日完成、南岸同名项目、撤权、回放与空覆盖。以结构化结果核对原件 ID 和数量，不只比对模型措辞。

**终验 15（模型）。** 新总控输入「昨天北岸做了哪些项目？改了什么，哪些没完成？给我原件。」核对昨日与现在两列，点开至少一个版本，确认没有南岸、回放及今天零点的新增动作。未授权真实模型时只演示合成查询并登记「模拟通过，真实待验」，不影响转入 16 的独立开发。
