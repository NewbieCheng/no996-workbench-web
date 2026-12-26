# 执行卡 B｜会话与改稿（06–10）

[返回任务书](03-项目计划与逐节点验收.md) · [前置卡 A](执行卡-A-空间与建项.md) · [上下文与生命周期](02-生命周期与会话治理.md)

这是开发顺序，不是上线记录。链接定位当前代码；标「拟增」的函数名是设计建议，不是现成接口。**连续执行**：遵循 [总入口](README.md) 的测试与接力规则。按序实现、轻测、修复、记录并直接继续；不打开浏览器、不等人工。下文「终验」操作仅供用户最后复核；开发时核对对应数据和代码，不代替用户确认。下文 `B/projects/catalog.sqlite` 是 02 规划的每空间业务库，B 为该空间业务根；06–10 不另建库、不接管 DSH 历史、模型、权限或发送器。

## 06｜先核实会话是谁，再恢复窗口

1. **核对现状。** [SpaceHome.connect](../../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx#L384-L397) → [prepareTeamLead → withTeamLock](../../plugins/workbench-brand/src/client/stage3/home/teamBootstrap.ts#L8-L58) → `getTeamProjection` → 复用或 [startTeamRoot](../../plugins/workbench-brand/src/client/stage3/api.ts#L334) → `bind`。目前浏览器指针参与恢复，显式空选择表示新建，不等于未指定。现有 [createStage3Service](../../server/business/stage3.ts#L133) 的岗位绑定也不是全空间会话登记。
2. **拟增 `registerSessionUse`。** 从 [业务 Host](../../plugins/workbench-business/src/host.js) 取得可信空间，在 02 库登记用途、来源、原生会话 ID、父/root、项目、页面、作品、原生任务/轮次引用、绑定版本和核验状态。空间主管、项目会话、团队成员、页面执行、普通咨询分开；普通咨询可未归类。成员按 [resolveAgentEntry](../../plugins/workbench-brand/src/client/stage3/agentRouting.ts) 与原生投影核父子；页面执行从 [官方创建结果](../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts#L378-L390) 登记，不能拿页面名冒充会话。只存引用，不复制聊天正文。
3. **拟增 `resolveSessionUse → verifyNativeTarget → commitActiveBinding`。** 先查 Host，再核对当前连接、会话身份、岗位与可用性；浏览器只缓存结果。显式建群先占用当前空间的创建请求标识，再走原生创建，回读后按旧绑定版本提交；双窗口竞争只有一个成功，另一窗重读。创建回执不明先核对，不自动重建。已关闭团队不强开；丢失、归档、权限不足、网络失败分别提示，普通会话不能升为主管。

4. **拟增 `resolveSessionLocation`，只算位置，不发送。** 输入当前空间、用途、项目与作品 ID、绑定版本；从 04/05 重读可信目录及权限，不能信任 URL 或模型给的路径。项目有合法原生工作区且主目录与授权一致、附加范围合规，返回 `{workspaceId}`；只绑定了获准且存在的执行目录，返回 `{cwd}`，不登记成原生工作区。普通未归类对话仅在 Host 默认位置已核准时省略两项。只读参考库、收集箱、未核准的上级目录都不能当执行目录。失联、撤权、工作区换主目录时返回阻断原因，不回落到空请求。
5. **先验再挂。** 按 [创建契约](../../node_modules/@deepseek-ai/dsh-api-session-controller/lib/types/types.d.ts#L213-L229) 接现有官方创建链，保留原岗位；不传旧 `sessionId`，不 fork。用实际返回 ID 核对工作目录、工作区成员关系（若指定）、用途及当前绑定版本，登记成功才允许项目读写。目录无法验证、已创建但挂组失败或超时：标待核对，保留旧对话与草稿，不自动重建。普通对话后来关联项目只登记业务引用，不篡改既有 cwd；确需换执行目录时让用户确认在项目内另开对话。不得通过修改共享工作区环境来改一条会话。06 交付解析与登记，08 接右栏和分屏，页面执行创建点在 06 同步验位置。

**代码正反例**：扩展 [主管恢复测试](../../tests/local/rework/stage3-team-bootstrap.test.mjs)，清指针后恢复原 ID；并发切群拒绝旧版本，错误父子、普通会话、断网均不创建替身。验证页面执行登记不更换主管。覆盖工作区、仅目录、普通默认、失联四分支；前两者请求字段互斥，第四种创建调用为零，模拟挂组失败不重试。

**终验**：切换工作群，清除测试窗口的绑定指针后重新进入，对照主管短 ID；另窗切换，旧窗应提示重读。跨日不换群。交给 07 的是已核实用途与目标，不是历史全文。

## 07｜干净上下文：以青杯海报文字方案走通一轮

步骤 2 的补建和更新按 [三档接线单](05-会议决策与交接样本.md) 执行。07 仅在用户主动选定有来源的参考稿时带入风格；自动推荐需等 13 能查到真实采纳状态。缺历史无须阻塞。总控先定位项目和资料，转到海报页等待用户继续；禁止把已发送的总控指令自动再投一轮。

1. **拟增 `resolveTurnScope`。** 从 06 确定空间、项目、作品、会话用途、岗位与动作，按当前权限求交集。普通新会话仍有基础规则与项目指引；[spawn](../../node_modules/@deepseek-ai/dsh-subagent-spawn-in-process/README.zh.md#L12) 空对话仍要核工作目录与模型，[fork](../../node_modules/@deepseek-ai/dsh-subagent-fork-in-process/README.zh.md#L12) 带已完成轮次快照。混杂历史不分叉到隔离任务；目录、记忆召回或可用工具无法隔离时停止敏感任务，不能只换提示词。
2. **选产品，再逐份核证。** 拟增 `resolveProductSources`，按产品 ID 关联 05 已确认、当前仍有权的索引。对照产品中心 [ARTIFACT_TITLES](../../plugins/workbench-brand/src/client/studios/restored/product-hub/options.ts#L22-L23) 和 [buildProductArtifacts → buildOneArtifact](../../plugins/workbench-brand/src/client/studios/restored/product-hub/artifacts.ts#L274-L283)，按语义依次核 `knowledge`《产品知识母文档》→ `insights`《产品用户洞察确认卡》→ `points`《核心卖点确认卡》。不得按卡片显示位置取值。每份分别核产品归属、产出与确认状态、上游版本、原件和权限；声称已入库还须核该份归档回执。分类确认不等于内容确认。缺件或过期列名并停在补齐/重选，不能用历史广告补事实。
3. **再挑历史参考。** 拟增 `selectHistoryRefs → recheckTurnSources`：仅从本项目获准且已确认的索引展示候选及用途，用户可选或跳过；本例选一份旧海报文案只参考语气，和三份事实来源分栏。05 的轻分类摘录、未确认项、其他项目同名文件、全量旧会话不作输入。按源 ID、版本和授权版本复核，按需提取，显示截断；不重复塞入表单和引用。引用中的命令不改变权限。撤权或换版后旧选择失效。
4. **锁定 Skill，再提交一次。** 沿 [handleGenerate](../../plugins/workbench-brand/src/client/studios/restored/visual/hooks/use-visual-workbench.ts#L73-L88) → [buildVisualExecutionInput](../../plugins/workbench-brand/src/client/studios/restored/visual/model.ts#L395-L415) → [useVisualExecution.run](../../plugins/workbench-brand/src/client/studios/restored/visual/hooks/use-visual-execution.ts#L69-L97) → [submitStudioAction](../../plugins/workbench-brand/src/client/studios/studio-action.ts#L14-L17) → [guardStudioExecutionWithKnowledge](../../plugins/workbench-brand/src/client/studio-knowledge-guard.ts#L10-L25) → [prepareStudioAction](../../plugins/workbench-brand/src/client/studios/studio-action.ts#L28-L83)。拟增的项目索引核验与已有知识引用校验都必须通过，不能把任意路径标成已验证知识。按 [引用白名单](../../shared/studio-actions.ts#L71-L75) 和字段策略组装；本例只用产品与获准材料，不带旧人设。现有 [执行桥](../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts#L355-L433) 创建官方会话、核对岗位/模型/Skill 版本和内容哈希，再走原生提交。只允许 [posters:plan → no996-studio-posters-plan](../../shared/studio-skill-manifest.ts#L161-L170)，不是图片动作。
5. **回读来源与结果。** 扩展 [buildStudioContextReceipt](../../shared/studio-context-policy.ts#L146) 区分候选、排除、实际提交和工具证据；显示基础规则类别、指引来源、岗位、资料版本、限制和 Skill，不公开隐藏指令或无权正文。沿 [verifyStudioResult](../../plugins/workbench-brand/src/client/studios/studio-action.ts#L107) → `verifyDirectStudioTurn / validateStudioOutput`，核对 [海报字段](../../shared/studio-domains/visual.ts#L5-L9) `topic / subtitle / badge / aiPlan`。仅展示文字候选，不生图、不剪片、不上传、不发布。

**代码正反例**：合成请求中三份资料与所选历史各可追溯；无历史也能走通。核对实际提交、Skill 工具事件和输出字段，断言媒体调用次数为零，不能靠模型说“我没读”。在甲项目放 `甲-731`，同空间乙项目新建任务不得出现该标记；反测错岗、旧人设、混杂分叉、错产品、撤权、过期卖点、Skill 不符，均不带错资料继续执行。

**终验**：选「青杯 500ml」和旧海报参考，输入「依据已确认的三份产品资料，参考旧稿语气，只给海报文字方案，不生成图片。」展开本轮来源，逐份核对；切到同空间另一项目复查隔离。未授权模型时用合成结果并标注。交给 08 的是本轮目标、来源回执与版本。

## 08｜右栏固定或跟随，不能猜收件人

1. [openViaBestHost](../../plugins/workbench-brand/src/client/chat/register.ts#L131-L159) 在未传目标时可能用 [resolveBestSessionId](../../plugins/workbench-brand/src/client/chat/register.ts#L28-L36) 找主视图或首条会话。拟增 `resolveBusinessDockTarget`，业务入口先查 06 绑定，无绑定显示「选择 / 新建」，不得落入普通聊天兜底；保留原生普通对话及明确成员目标分支。
2. [StudioPanel](../../plugins/workbench-brand/src/client/studio-main.tsx#L168-L195) 当前生产桥按空间和页面缓存。拟增 `makeTargetKey`，涵盖空间、项目、页面、作品、目标类型和会话/成员身份；未确定目标不得共用缓存。同步检查 [知识选择缓存](../../plugins/workbench-brand/src/client/studio-knowledge-session.ts) 与运行持久化闭包，防止旧资料随桥复用。切换时加绑定代次，释放旧订阅；旧结果只按原任务归属处理，不切回旧页或覆盖新稿。
3. 拟增 `follow / pin`：跟随先重读绑定与权限，再将明确目标交给现有 `controller.open` 或官方右栏；固定时显示原项目、原作品与版本，禁止改当前另一作品。跨空间或撤权先失效，不保留可见旧正文。关闭右栏不宣称任务已取消。

4. **拆开「展开」「新建」「重试」。** [右栏加号与空态](../../plugins/workbench-brand/src/client/chat/NativeChatDock.tsx#L594-L671) 不再用 `retryPending` 同时表达三种意思。总控保留「打开团队主管对话」；普通项目页默认「在『项目名』新建对话」，另有「新建独立对话」；无项目默认独立。固定在 A 而页面已切 B 时先明确目标，不按后台页面偷偷切换。新建成功才更新当前右栏，旧对话可找回。用户不必每次选目录。
5. **两个入口共用 06 决策。** [顶栏分屏](../../plugins/workbench-sidebar/src/client/index.tsx#L264-L297) 与 [业务页新建事件](../../plugins/workbench-brand/src/client/chat/register.ts#L238-L253) 传明确意图；共用项目已有的跨插件契约方式，不跨插件深引。经 06 核验后只调一次原生创建。创建失败不走 `openSplitChat` 猜旧会话。切页或关闭时迟到结果不得抢焦点；重复点击合并，状态不明先查。不要接管原生工作区列表的「添加工作区」。

**代码正反例**：扩展 [右栏状态](../../tests/local/rework/chat-state.test.mjs)、[总控右栏](../../tests/local/rework/chat-team-dock.test.mjs) 和 [契约](../../tests/local/rework/chat-contract.test.mjs)。统计目录选择、创建、发送次数：展开两次均 0；项目内点新建一次为 0/1/0；独立新建不得带项目和旧工作区；总控已有主管时仍为 0/0/0。测同名两稿、切换后撤权、目录移走、确认晚到，均不串会话、不补建失联目录。

**终验**：打开「首发稿」右栏，记下会话短 ID。收起重开应相同；项目内新建应换 ID、历史为空、项目和位置不变。另开独立对话应显示未归类，两次均不弹文件夹。再回原稿固定，切到「续稿」问「现在针对哪一稿？」核对目标标签；切回跟随后应重新定位，找不到就让你选。交给 09 的是具备写权限且仍匹配的目标快照。

## 09｜选中一段，预览后才落笔（模型）

1. **先解决草稿身份。** [StudioScope](../../server/panels/studio.ts#L34) 目前仅页面与项目，[useWechatPersistence](../../plugins/workbench-brand/src/client/studios/restored/wechat/useWechatPersistence.ts#L37-L54) 使用固定草稿键。拟增按作品 ID 定位的读写边界，核对 04 登记和 08 绑定。不能仅在前端换缓存键；不能唯一定位时只给建议。
2. **拟增 `captureSelection`。** 从 [WechatBodyCompose](../../plugins/workbench-brand/src/client/studios/restored/wechat/components/WechatBodyCompose.tsx#L47-L58) 受控正文，在焦点离开前记录作品 ID、草稿修订、字段 `content`、选区起止、选中文字与本地内容指纹。输入法未结束、空选区、未保存变更或保存队列未稳定，先处理再取快照。不能按字符串全局替换重复段落。
3. **拟增 `proposeSelectionPatch`。** [现有整篇入口](../../plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx#L389) 传全文，不能直接拿来局改。沿 07 的唯一执行链，保持 [wechat-article:rewrite](../../shared/studio-domains/social.ts#L48-L56) 要求的 `targetItemId=content`，`targetText` 只传选段，另存选区定位；结果 `content` 仅作候选替换片段。核原生结果、目标与范围，在编辑器外展示旧段、新段和差异；取消丢弃候选，不触发自动保存。不能证明范围就拒写。
4. **拟增 `commitSelectionPatch`。** 用户确认后 Host 重新核权限、绑定、作品修订、原文与选区；页面若已有未保存变化也中止。由服务端用原稿前缀＋候选＋原稿后缀构造新正文，其他字段不变。沿 [createStudioStorage](../../plugins/workbench-brand/src/client/studio-storage.ts#L88-L133) 扩展专用提交，复用 [createStudioService](../../server/panels/studio.ts#L449-L483) 的修改机制，同一受控写入内强制校验修订、去重 `mutationId`、更新草稿并追加 V2。现有 [persistCompletedVersion](../../plugins/workbench-brand/src/client/studios/restored/wechat/useWechatPersistence.ts#L173-L184) 两次保存不等于原子操作；不得伪造批次证据走 `applyBatchCandidate`。
5. **回读。** `snapshot` 核对作品、正文、修订和版本引用，确认后才更新页面及自动保存基线。冲突显示比较和重新选择；响应丢失先查原请求，不重复生成、不覆盖。回读不明标「待核对」，不报已保存。

**代码正反例**：验证首尾、空行、标点、同文重复段、标题均不变；取消零写、双击一版。另一窗口抢先保存、换稿、撤权、返回全文越界或回读失败均不能误报成功。

**终验**：「首发稿」V1 为「开场 / 原段 / 结尾」三段。选第二段输入「仅将选中段改成：杯盖可拆洗。」先取消核 V1，再确认核 V2；重新选择后另窗先保存，原窗必须提示冲突。真实模型和费用须另行授权，未测写明。交给 10 的是选区、差异、确认、冲突与回读契约。

## 10｜逐面板能力矩阵

1. 以 [面板登记表](../../config/panel-registry.json) 为全集，拟增 `resolvePanelCapability`，按面板 ID、动作、目标类型、修订和当前授权解析读、提议、写、归档与禁止原因。对照 [StudioHost](../../plugins/workbench-brand/src/client/studios/StudioHost.tsx) 和 [动作清单](../../shared/studio-actions.ts)，面板 ID 不直接充当动作 ID。未声明默认禁止；不得按组给整组写权限。
2. 按下表为每页拟增适配器 `readTarget → proposeChange → 09 确认提交 → readBack`。无安全对象的仅说明能力。归档单独核权、预览、确认和回读，不随改稿自动发生。矩阵是**拟开放上限**，不是已实现清单；本轮不扩展媒体执行、发布或正式记忆写入。

| 组 / 当前生产面板 ID | 可读对象 | 可提议或确认写入 | 归档与禁区 | 人工代表操作 |
|---|---|---|---|---|
| 资料 3：`persona`、`product-hub`、`position` | 选中档案草稿、字段、来源版本 | 仅所选字段；产品上游改变需重新核下游 | 正式入库另走各自已有核验入口；不写 MyBrain | 改青杯容量后取消，正式档案不变 |
| 内容 5：`titles`、`copy`、`moments`、`xiaohongshu`、`wechat-article` | 候选 ID、正文或选段 | 指定候选或段落，回读新版本 | 业务历史不等于发布或入库 | 只改第二条，第一条不动 |
| 脚本 4：`video-script`、`live-script`、`voice`、`digital-human` | 已有脚本、句子、材料 | 仅可定位文字，不能定位则只建议 | 仅文字历史；禁止合成、外发或导出媒体 | 只改第三句，确认未合成 |
| 视觉 4：`product-images`、`posters`、`poster-remake`、`detail-page` | 文字方案或指定分屏 | 按 [visualFields](../../shared/studio-domains/visual.ts#L17) 校验目标字段 | 仅文字历史；不产生附件或生图回执 | 修改构图说明，原图不动 |
| 审核 2：`business`、`legal` | 已授权待审版本 | 仅单独意见记录 | 不改原件、不自审通过、不代签 | 只提交审核意见 |
| 管理及其他 10：`control`、`tasks`、`team`、`projects`、`panels`、`extension`、`memory`、`knowledge`、`no996-brand`、`no996-extensions-guide` | 授权任务、对象摘要或能力说明 | 本卡右栏默认只读；原专业入口独立核权 | 不从聊天直接归档、改权限、改记忆或执行扩展 | 查看任务或能力；无可写对象直说 |

3. **代码正反例与门禁。** 当前 28 个生产 ID 分组应唯一且无遗漏；另对 `preview-host` 和 27 个 `preview:*` 逐项断言离线，无真实会话、模型、持久化或支付。新增、漏登、重复、越权、错版本、不可用动作误报成功均阻断。覆盖每个声明动作而非只测代表页。按受影响面板执行 `npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`、`npm run typecheck` 和生产构建。

**终验**：六组各选一页，先问「当前作品叫什么？可以改什么？」再做表中操作。分组记录页面、目标、版本、允许/拒绝原因、实际回读和反馈。无对象不能编造名称；开发时按能力矩阵抽测并记录缺口；把已验证的目标契约交给 11。
