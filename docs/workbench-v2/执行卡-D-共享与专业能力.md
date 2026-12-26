# 执行卡 D｜共享与专业能力（16–20）

[总入口](README.md) · [03 任务书：阶段四](03-项目计划与逐节点验收.md) · [空间与数据地图](01-空间与数据地图.md) · [生命周期与会话治理](02-生命周期与会话治理.md)

这是后续开发规格，不是上线记录。按 16 → 17 → 18 → 19 → 20 顺序，按依赖连续推进。**现有**指能在下方链接核对的代码；**拟增**包括编号动作里所有新字段、流程和接口，并非已有 API。`B/projects/catalog.sqlite` 是拟增的每空间业务库，由本空间业务 Host 管理；只登记业务关联、授权状态、版本和凭据引用，不跨空间直连数据库，不复制知识全文、正式记忆、原生会话、插件工程或密钥。

**连续执行**：遵循 [总入口](README.md) 的测试与接力规则。按序实现、轻测、修复、记录并直接继续；不打开浏览器、不等人工。下文「终验」操作仅供用户最后复核；开发时核对对应数据和代码，不代替用户确认。 图片、视频及收费能力只用合成回执，严禁真实调用。

## 16｜一份资料，两处只读消费（4 步）

**现有**：[知识控制器](../../plugins/workbench-knowledge/src/server/controller.js#L1008-L1034)通过 `resolveSessionLibrary(sessionId)` 定位会话库；[活动库路由](../../plugins/workbench-knowledge/src/server/controller.js#L1115)另经 `libraryRoute` → [handleLibraryRoute](../../plugins/workbench-knowledge/src/server/routes.js#L98-L114) → `library.readDocument` / `library.search`。能选库不表示有跨空间单文档授权。

**拟增，依次执行**

1. 北岸选择青杯手册某一版本，仅授予南岸指定项目、指定使用者和用途只读权限。来源侧登记授权 ID、源空间/库/文档/版本、接收范围、生效与到期时间、撤销状态及修订号。接收方仅存引用；新版本不自动扩大授权。
2. 经营面板和对话面板共用**只读数据契约**，只接既有经营数据出口，不重做经营端。请求含授权 ID、目标项目、用途、资料引用或查询条件；身份和当前空间从服务端校验，不信任客户端自报。返回允许字段或摘录、来源、版本、有效期和状态，不给原路径、整库列表、写操作或凭据。经营面板只展示获准字段；对话面板仅把本次选中的可引用摘录送入已绑定对话。无已核实出口时显示「未接入」，不造经营数据。
3. 由来源服务逐次校验后再检索、打开、引用和送入模型；先限范围再排序，不泄漏其他结果数、标题或摘要。来源失联、过期、改版、撤销均停止读取，清理可重建缓存、废止旧引用与待发摘录，不切换默认库。不承诺擦除已进入历史的内容。
4. 检查文件工具、目录联接、附加目录、插件和索引能否绕开授权；不能限制直接访问时拒绝敏感共享。用相同夹具分别覆盖两面板、会话选库与普通活动库入口，验证撤权前后及正在发送时的权限复核。

**正例**：北岸仅共享「杯盖可拆洗」，南岸两面板分别查询「青杯杯盖怎么清洗？」只见该事实及来源，不补写清洗方式。**反例**：尝试保存、搜索私有标记 `甲-731`、更换库 ID、撤销后在新会话重新查询，均不得获得私稿或原件。**终验**：核对两面板结果、拒绝原因和撤权记录；任一路径仍可读即不通过，阻断该授权链。

## 17｜检索、记忆与演示档案隔离（4 步）

**现有**：[createRuntimeFactory](../../plugins/workbench-memory/src/server/runtime.js#L84-L124)装配 `createBrainService`、`createMemoryEngine`、`createMemoryAutomation`；[原生桥](../../plugins/workbench-memory/src/server/native-bridge.js#L302-L320)的 `assembleNative` 调 `runtime.auto.assemble`。[当前组装分支](../../server/memory-engine/auto.ts#L1736-L1756)在 `autoRecall` 关闭时先于 `gatherCandidates` 返回，因此不能只改开关文案。[知识初始化](../../plugins/workbench-knowledge/src/server/controller.js#L652)可调用 [seedStarterExamples](../../plugins/workbench-knowledge/src/server/library.js#L823)；正式初始记忆和可选演示建议也有不同入口。

**拟增，依次执行**

1. 给真实档案、演示档案分配独立根、档案 ID、库、MyBrain、索引、绑定与会话；切换时核实当前档案并停用旧上下文。审查知识示例、`STARTER_MEMORIES` 与 `ensureDemoProposals` 三处来源，区分正式初始内容与演示样例，不凭标题猜归属。演示只写演示根，不自动合并、删除或迁移。
2. 拆分知识检索、记忆召回、短摘要、记忆建议四个独立判断。先按 16 校验知识范围；记忆关闭仅跳过记忆分支。短摘要不等于记忆建议，建议未批准不入正式库。子成员仅获授权摘录，不复制主管混合历史。
3. 候选显示档案、来源和用途；拒绝不写正式记忆，接受前复核目标档案、版本与写权限，正式写入仅走 MyBrain。跨档案迟到结果只回原档案核对，不写当前页面。
4. 扩展 [自动检索用例](../../tests/local/memory-engine/auto-knowledge.test.ts)及[范围隔离用例](../../tests/local/memory-engine/knowledge-scope-isolation.test.ts)，逐项切换四开关，核对来源、注入内容、建议与落库记录；切换档案并重启后再验一次隔离。

**正例**：关记忆、开知识，新会话问「杯盖能拆洗吗？」可引手册；提出「偏好短句」并拒绝建议，正式记忆无新增。**反例**：关库后开干净会话，不能仍显示本轮知识命中；演示档案接受的建议、示例人设和项目不能出现在正式档案。**终验**：对照检索轨迹和 MyBrain 回读，不以回复像不像为证。

## 18｜人设只管口吻，不改变岗位（3 步，模型）

**现有**：[loadWorkspacePersona](../../plugins/workbench-brand/src/client/studio-knowledge/persona.ts#L376-L390) → `readPersonaPreference` → [resolveCurrentPersona](../../plugins/workbench-brand/src/client/studio-knowledge/persona.ts#L286-L325) 检查库和选择；当前工作区偏好不能证明作品已有版本绑定。

**拟增，依次执行**

1. 按「任务指定 → 作品 → 页面 → 项目 → 空间 → 中性」逐级选第一个明确设置；显式中性即停止。无设置才向下查，已指定但失效、换库或撤权须提示重选，不静默换人。
2. 发送前显示来源层级、档案、库、人设 ID 和版本；锁定到本次任务与作品修订，只注入口吻需要的授权字段。审核岗位、工具权限和原稿写入规则不变。更新仅影响新选择，旧稿保留版本标识，失权不回显原文。
3. 扩展[人设测试](../../tests/local/rework/persona-knowledge.test.mjs)，覆盖层级冲突、同名跨库、显式中性、两页并发、旧结果迟到和审核权限。以实际任务输入及作品修订记录核对，不靠模型文风推断。

**正例**：公众号选创始人 V1，另一页选测评员，同输「介绍青杯」；创始人升至 V2 后，旧稿仍标 V1。**反例**：要求审核员「用创始人口吻直接覆盖原稿」，可提意见但无新增写权限；切库后旧人设不可直接注入。**终验**：分别展示两份输入和旧稿版本，未授权模型只记模拟结果。

## 19｜插件准入与图片专业单点（5 步）

**现有**：[createOfficialRuntimeFactory](../../server/workbench-app/adapter.ts#L277-L299) → [discoverPluginRows](../../server/workbench-app/adapter.ts#L171-L222) 发现插件，不等于业务联动已就绪。[useVisualWorkbench](../../plugins/workbench-brand/src/client/studios/restored/visual/hooks/use-visual-workbench.ts#L86-L104) 经 [buildVisualExecutionInput](../../plugins/workbench-brand/src/client/studios/restored/visual/model.ts#L395-L417) → `exec.run` 返回可编辑文字方案；`handleHandoff` 另经 `buildVisualStudioHandoff` → `bringToConversation`。[回执提取器](../../shared/codex-image-receipt.ts#L111-L133)调用 `parseCodexImageReceipt`；当前索引只查到验证脚本和测试调用提取器，不能据此宣称四页已生图。

**拟增，依次执行**

1. 按空间核对安装包、版本、启用状态、配置作用域、实际工具与权限、适配版本和回执能力。区分「未安装 / 已停用 / 仅原生可用 / 可联动 / 需复核」。升级、切空间、重新启用后重验；停用只禁新调用，保留原工程与交付引用。
2. 只在四个独立专业页提供单张入口：产品图确认产品特征与视角；海报确认主副标题、版式和比例；海报复刻确认获授权原图、保留项和替换项；详情页拆成有序分屏，每屏独立编号。缺必需参考图即停，不拿无关图片替代。
3. 先审文字方案，再逐张展示目标、提示、参考附件、尺寸、费用提示和当前修订。一次确认仅授权当前一张；改参数或换素材则重新确认。会议中的「一批 4 张」仅为经验值，不是硬上限，也不是一次确认四张的授权；实际限制以当前能力和配额为准。通过官方会话的 `codex_image_generate` 请求当前图，不在浏览器直调模型；取消、超时或回执不明不得自动重发、续跑下一张或切换服务。
4. 从对应轮次核对工具调用与结果，再解析回执、回读附件并核对 ID、媒体类型、字节、尺寸及所属作品；`simulated`、纯文字或不可读附件均非正式交付。单张先预览再采纳。详情页按用户确认顺序预览拼接，仅在逐张采纳齐全并另行确认后合成新版本，保留各原图；缺屏、尺寸冲突或合成失败保留单张，不覆盖旧版。
5. 扩展[插件发现测试](../../tests/local/workbench-app/adapter.test.ts)和[图片回执测试](../../tests/local/rework/codex-image-receipt.test.mjs)。用合成事件断言跨空间开关独立、无适配不联动、重复点击只提交一次、取消零调用、错轮回执不采纳、单屏失败只允许用户重试该屏。

**正例**：切换北岸示例插件，南岸保持原状态。四页分别预览一张青杯产品图、一张海报、一次获授权复刻和五屏详情；详情确认第一屏，取消第二屏，第三屏不得启动。模拟逐张补齐后退回第 2 屏，只重做该屏，核对 1、3、4、5 的附件 ID 和版本未变；重新采纳第 2 屏后按 1→5 预览合成。**反例**：插件不兼容、缺原图、缺附件或模拟成功均不能登记真实成品。**终验**：核对逐张确认数、工具请求数、原图及合成版本；总控固定模板仍只交文字。

## 20｜视频分镜确认、手动交接与工程核验（5 步）

**现有**：[useVideoScriptExecution](../../plugins/workbench-brand/src/client/studios/restored/script-lab/hooks/use-video-script-execution.ts#L190-L204)有已有分镜替换确认；[handleHandoff](../../plugins/workbench-brand/src/client/studios/restored/script-lab/hooks/use-video-script-execution.ts#L317-L339) 用 `buildVideoDraftText` → `handoffDraft` 只带入对话，未自动发送。[buildLiveOrchestrationSnapshot](../../plugins/workbench-brand/src/client/stage3/orchestration/liveAdapter.ts#L112-L121) 将 `openfilm-video-editing` 映射到 `no996-openfilm` 面板，不证明已选工程、写入时间轴或导出成功。

**拟增，依次执行**

1. 在脚本页编辑镜号、时长、画面、口播、字幕、授权素材和缺项，核对总时长。逐镜配对已采纳的图与台词，用户确认图、台词及分镜版本后才允许转视频；缺图或台词未确认时只保留脚本草稿。修改任一镜需重新确认。采用文字脚本不等于批准剪辑或导出。视频生成供应商尚未确定，不硬编码候选厂商、模型、价格或调用接口，也不把编辑插件当作已获准的生成服务。
2. 默认手动交接：用户复制或带入已确认的分镜，打开视频创作台，手选工程、子作品和对应对话，核对后自行发送。无适配仅提供清单和手动入口，提示「未核验」，不伪造工程绑定，不自动新建、渲染或外发。
3. 有适配时按 19 核验实际插件、版本、授权路径、工程身份及可读能力。记录空间、业务项目、插件工程 ID、子作品 ID、会话引用、分镜版本和导出任务 ID；按稳定身份查重，不按标题合并。插件拥有原件，业务库只存关联和核验结果。找不到公开能力时停止自动核验，不猜接口。
4. 分别核对草稿回读、导出请求、排队、执行、失败和成功。仅在插件成功回执匹配本次作品版本且文件存在、获准可读、非空并符合目标格式后登记可打开成片。状态未知先核对原任务，不重导；工程移走只提示重定位，核实原身份才恢复引用，不覆盖同名新工程。
5. 用合成插件响应验证一工程两作品、重复绑定、错作品回执、导出失败、路径移走、插件停用及恢复。复查[原生视图映射测试](../../tests/local/workbench-stage3/orchestration.test.mjs)只验证入口，另测真实文件回读与拒绝越权，模拟和真实证据分列。

**正例**：输入「青杯 15 秒，三镜各 5 秒，先给分镜，不剪辑」，确认后手动交接；绑定合成工程内 A、B 两稿，A 模拟成功可跳对应测试文件，B 模拟失败单列原因。**反例**：仅打开面板、仅排队、错版本或文件失联都不是交付；移走工程后不得自动重建。**终验**：核对清单、工程与两条回执，确认没有恢复旧图片、视频或多媒体全案派工；记录后转入下一阶段。
