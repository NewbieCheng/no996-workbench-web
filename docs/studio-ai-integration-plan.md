# 创作面板与总控台接入真实 AI：逐动作实施与验收计划

**交付目标：**用户在原页面填好资料，点一次「生成」，工作台就在当前空间新建一个官方 DSH 会话并提交任务，右侧自动展示这个会话。用户能看到实际回复、工具执行和需要自己处理的确认；可以收起右栏、换页、刷新再回来。结果回到原来的卡片、表格、编辑器或图片位，历史可以重新打开原对话、恢复版本、局部重做。人设只有经本人确认后才成为正式记忆。

**保存后的目标：**用户在「人设账号卡」自己定位、手写或在右侧请 AI 改稿，选定内容后点「保存人设」就能在知识库找到可编辑的档案，回到标题、脚本等页也能主动选用。想让 AI 长期记住某条规则，再单独确认。电商出图即使没有另存到知识库，也能在原创作页查到生成过程和可用原图。用户能看清保存在哪里、哪个版本、能否用于下一次创作。

**实施依据：**以目标工作台最后实际加载的组件和动作作为范围。按 §1 的 **12 个施工批次**推进；§3.4 登记 17 个挂载分支，§7 保留 13 张业务主卡及补充范围。保存规则看 §5.1、§5.4–5.8，逐项验收看 §8–9，12 项需求核对见 §9.5，§10 可直接复制开工。批次数、页面数和验收项分别统计。

**先复核已有接入：**沿用已经接入的官方 AI 对话。旧构建曾出现提交参数与表单层级不一致、4 个业务预设与 17 份未指定 Skill 的配方并存、文字 @ 能引发派工但所选架构未随请求提交。对最新构建逐项复跑，已经修好的只补回归，不重接。另验一件独立的事：关页重开后，能否从原对话找回原始回答，从本页历史找回用户改过的版本。接通对话不能替代稿件保存。

**授权：**开发联调已允许持续使用指定的 SubQ 免费模型和合成数据（§3.3），无需反复申请同一范围。仅文字、图片输入和输出；视频脚本与直播脚本是文字。其他模型、真实用户素材、外部上传、生图订阅、费用、个人环境、迁移、切入口和发布分别确认。录音、转写、配音、数字人、视频制作、定时发送及平台发布不在本期。

## 0. 本轮实施进度（2026-12-20/21，多轮持续实施，未提交）

状态按「已落地代码 / 已有自动验证 / 仍需真实环境或授权」分别记录，不能把本表等同于 §9.5 全部签收。

| 面 | 已落地代码 | 已有自动验证 | 仍未完成或未验 |
|---|---|---|---|
| P1S 稿件与运行保存 | `server/panels/studio.ts` 在既有每空间业务根下新增受 owner 保护的创作草稿/版本/运行子资源；原子写入、校验和、CAS、mutationId 幂等、页/项目隔离、大小上限；`studio-main.tsx` 注入 `studio-storage.ts`，`history.tsx` 改为注入存储并显示真实读取/保存/冲突/重试状态；刷新后 `StudioRunStatusBar` 从持久化 `runs` 显示上次未完成记录提示（仅业务记录，不覆盖实时 bridge），可一键打开精确原会话且不发送/不重发任务，可关闭；若最近运行已结束但该次结果没有对应的草稿/历史 `source.runId` 保留（即使存在更早手写稿也仍提示），显示“已完成/失败/已取消但这次结果未保存”并允许打开原会话；已保存为该次运行来源后不再提示；新增 `studio-run-recovery.ts` 纯选择逻辑；`StudioPanel` 按 `storage.id + spaceId + pageId` 为恢复状态条设置 key，切页/切空间会卸载旧恢复条及其只读轮询与检查状态，避免短暂显示上一页面/上一空间的旧运行提示；新增 `studio-run-persist.ts` 串行化同一 bridge 的 `saveRun` 写入（前一笔失败不阻塞下一笔，调用时冻结记录快照，mutationId 优先 UUID），防止后发 running 回包覆盖先发 completed 记录；新增 bridge `inspectSession()` 只读调用官方 `session/state`，恢复条显示“仍在运行 / 等待你确认或补充 / 当前未运行 / 暂无法核对”及最近核对时间/游标（读取官方 pendingInput，审批暂停不被误报为已结束），报告 running 时每 2 秒被动只读轮询并在不再 running、关闭恢复条或卸载后自动停止，支持「重新核对」，全程不发送、不续跑 | `tests/local/panels/studio.test.ts`、`tests/local/workbench-business/business-host.test.mjs` 新增真实 owner HTTP 重启恢复/401/409/空间隔离；`studio-restored-browser.test.mjs` 现 9 项通过（另含同一 StudioPanel 实例切空间清除旧恢复条与旧轮询且切回只恢复该空间自身运行、知识库过期阻止官方 RPC 与注入存储分支 persistRun 成功路径）：标题页 1s 防抖暂存、待处理结果不写伪完成历史、刷新恢复提示/真实 state 自动只读轮询与停止/精确打开原会话不发消息、已完成但该次结果未保存时（带更早手写稿）仍打开原会话、pendingInput 非空时显示等待确认或补充而非已结束、关闭恢复条后停止只读轮询；`studio-run-persist.test.mjs` 2 项覆盖运行写入严格串行、请求前快照不被后续变更污染、mutationId 唯一、失败不阻塞后续及空 runId 忽略；`studio-run-recovery.test.mjs` 覆盖实时阶段不被持久化覆盖/坏记录忽略/无会话如实显示/终态未保存提示/旧手写稿不掩盖该次未保存结果/该次已保存则隐藏；`studio-runtime.test.mjs` 覆盖 `inspectSession` 只读一次 state、返回运行/活动/游标/等待确认与离线不可达错误映射，以及 bridge `persistRun` 生命周期记录（发送前先落盘 running 占位且 sessionId 为空、建会话后同 runId 带 sessionId、终态 completed 同 runId 带 finishedAt） | 断网后“只补业务记录、不重发模型”的人工恢复流程未做专门端到端验证；刷新后只被动核对官方 running/cursor 并可打开原会话，不会自动继续等待完成、解析新事件或把结果回填到页面；延迟写失败仅提示手动重试，未做自动补写专门 E2E；真实重启后的 GUI 恢复未做真机验收 |
| P0/P1 公共执行链 | `studio-execution-bridge.ts` 每点击新建官方会话、只发一次 prompt、精确打开新 sessionId、官方 wait cursor/timeout 轮询、input-required/无文本不假完成、显式取消、可用性首次不预判 ready 且要求可路由模型、提供 id；**2026-12-21 真实免费模型实测修复路由选择**：`resolveRoutableStudioModel(overview)` 只从官方 `routableProviders` 且目录含非空模型的组里选；优先已保存默认当且仅当它真可路由，否则选第一个可路由目录模型，新增会话在 state/prompt 前显式 `session/selectModel`（原实现会使可用性误判、默认 stock `deepseek-official/deepseek-flash` 不可路由导致真实免费模型不执行）；`studio-recipes.ts` 保留完整 form/params/target 与原生 `event.data.message.content`；`studio-main.tsx` 模块级 bridge 注册、避免普通新对话创建团队主管、草稿写入不覆盖已有输入 | `tests/local/rework/studio-model-selection.test.mjs` 3 项覆盖 stock 默认不可路由时选 `opencode-go/subq-savant-1.4-free`、可路由默认优先、空路由/空模型拒绝、selectModel 顺序及无可用路由零 RPC；`studio-runtime.test.mjs` 5 项、`studio-official-host.test.mjs`（真实官方 Host + 离线假 LlmAdapter）1 项通过；**真实官方 Host 临时空间 + 自动读取本地免费配置 + 真实 `opencode-go/subq-savant-1.4-free` 实测通过**：真实 UI 标题页点击生成回填 5 条、约 7 秒；直接官方会话返回“模型联通正常”；真实 preset 自述角色符合“文本创作”；13 个文本页面配方逐个真实会话全部 idle 且有正文 | 真实 Host 假适配器测试仍不等于真实模型；input-required/审批/取消/长任务 timeout chunk 未在真实免费模型复测（unit 有）；真实事件 `truncated` 只标记未翻更早页；真实模型长任务耗时明显（公众号首次 60 秒预算超时，放宽到 180 秒后 52.8 秒完成；视频脚本 UI 等待 120 秒时仍在运行），不能把短预算超时当模型失败；页面跨刷新自动继续观察/回填未闭环 |
| 17 页执行与保存 | 17 个挂载页均把主生成动作改为 `context.execution.submit`，完成态才回填可编辑区，handoff 仅留作次级明确动作；各页接入 `useStudioHistory` 草稿归一化/首载恢复/防抖暂存/显式保存/receipt 文案、真实错误与取消；历史替换为 `StudioHistoryView`，支持恢复工作副本、采用为新版、打开原会话、引用结果；新增 `studio-knowledge-refs.ts` + `studio-knowledge-picker.tsx`：在创作宿主点「知识库资料」才读目录，用户逐篇选分类并确认后只读取所选文档，校验 rel/content/hash/libraryId、截断上限、明确拒绝二进制/过大/不一致，分区注入产品/人设/素材引用，prompt 才携带经核验原文与来源/哈希；不自动读全库；所选引用按真实 spaceId 存在模块级内存 registry（`studio-knowledge-session.ts`），同空间切换/重挂载创作页仍可用，清空仅当前空间，跨空间隔离，不写浏览器存储，刷新后需重新显式选择；`StudioKnowledgePicker` 按空间 key 挂载，切空间会卸载旧选择器的目录/回执 UI 并以关闭状态重建，避免旧空间文档列表滞留可操作；`StudioExecutionInput` 新增可选 `materials`，小红书/公众号/定位/视觉/声音/数字人/拓展/人设/产品中心把实际选中的 `StudioReference`（含已核验原文）送入执行输入，prompt 追加最多 6 段、每段 6000 字并带来源/哈希与截断标记，未选用/无内容时 prompt 不变；StudioPanel 在执行适配器前增加知识库版本核对：只针对本次 input 实际携带的已核验知识引用（product/persona/materials）发送前重新读取并比对 hash，资料已变更、删除或不可读时直接返回 failed 且不调用官方 bridge（不发送 prompt），提示重新在「知识库资料」核对载入；普通宿主引用不触发重读 | 构建通过；`restored-studios.test.mjs` 静态/SSR 6 项；`studio-restored-browser.test.mjs` 真实 Chromium+StudioPanel 交互 9 项；`studio-knowledge-refs.test.mjs` 16 项；`studio-knowledge-session.test.mjs`、`studio-material-content.test.mjs`、`studio-knowledge-revalidate.test.mjs` 5 项通过；**2026-12-21 真实免费文本模型实测**：13 个 `presetId=no996-text` 页面配方（人设/产品中心/定位/标题/视频脚本/直播脚本/小红书/公众号/朋友圈/通用文案/声音/数字人/素材拓展）均创建真实 `no996-text` 官方会话、真实 `opencode-go/subq-savant-1.4-free` 模型，编译 prompt 均含该页任务名、预设标签、输出要求与生成模式；13/13 最终 idle 且返回页面相应文本（公众号首次 60 秒长任务预算超时，180 秒预算下 52.8 秒完成）；真实 UI 点击标题（回填 5 条）、通用文案（回填、AI 来源入历史）、小红书（标题+正文回填）、声音（`done`，口播改写回填且未合成音频）、数字人（回填改写台词）、产品中心（8 条候选未合入表单）；真实 `skills/list` 只返回通用 `computer-use / diagnose-windows-sandbox-acl / office`，`STUDIO_RECIPES.skillName` 赋值 0/17，当前页面任务是按“页面配方 + 业务逻辑”执行，不是逐页专属 Skill 调用 | 所选知识库引用刷新页面后仍需重选；**逐页专属 Skill 未注册**（仅页面配方与业务逻辑；Skill 校验不能把提示词当工具调用）；真实 UI 尚未逐页完成实点：视频脚本在 120 秒等待内仍在运行、直播脚本/公众号/朋友圈/素材拓展的真实 UI 按钮流程待补点（这些页已有真实模型直连配方证据）；真实知识库 UI 的 create/update/待确认 MyBrain 提案仍待真实环境验收；刷新后不自动回填；`product-hub`/`persona` 等部分解析启发式；真实素材上传/图片不在本次文本范围 |
| P1D 知识库归档 | 新增 `studio-knowledge.ts` 同源知识库/MyBrain 客户端；`product-hub.tsx`、`persona.tsx` 新增显式「保存到知识库…」，确认后可改目录/文件名，create 或带 expectedHash 的 update，写后回读核验并持久化 `rel/hash/revision/libraryId` 回执；`persona.tsx` 新增独立 MyBrain 记忆提案面板：打开不写、需先读取 persona 实体、无实体时显式创建、确认后只提交 pending 提案、显示提案 ID 与“待本人确认，尚未写入正式记忆”，同 payload 重试复用幂等键，不调用 review；跨页由「知识库资料」显式选择并校验原文 | `tests/local/rework/studio-knowledge.test.mjs` 15 项纯请求/响应测试；两页实施代理合成 Playwright 验证 create/update/冲突/离线/校验失败/刷新还原；MyBrain 面板合成浏览器冒烟覆盖无自动请求、实体显式创建、payload、幂等键、待确认回执持久化与失败保留；`studio-knowledge-refs.test.mjs` 16 项 | 未在本轮连接真实知识库/MyBrain 做本轮实测（Host 侧另有既有隔离测试）；知识库原件移动/原子版本前置条件仅客户端预检；真实审核仍走既有记忆面板，本轮未做审核 E2E |
| 跨插件知识/记忆召回隔离（§5.6） | `server/memory-engine/auto.ts` 从记忆绑定与本轮知识范围构造显式 `knowledgeScope` 并传到搜索/解析/来源复核；`shared/memory-auto-contract.ts`、`shared/knowledge-bridge-contract.ts` 增加可选 scope；知识 Host 改为维度交集（project/prefix/persona/product/精确 rel），精确选篇不放宽、未知范围失败为空；记忆 Host 转发 scope、检测记忆/知识项目绑定不一致 `SCOPE_MISMATCH` 且不改事实；**2026-12-21 真实召回修复**：`plugins/workbench-memory/src/host.js` 的知识检索此前只取整段长问题开头的 8 个二字词、且凑够 5 条即停止，礼貌开场白占满关键词导致相关文档不进召回；改为按标点分句每句抽取有限关键词（整段最多 24 个，中英文均覆盖），对全部候选词的结果按命中次数/累计得分聚合排序后只返回前 N 条，不再被前几个泛词占满；**知识 `/search` 多关键词修复**：空格分隔的多个词按 AND 跨标题/路径/正文匹配，得分按标题命中数×10+正文命中词数，任一关键词缺失不命中；单短语/中文整句仍按连续子串匹配（保持原行为）；重建两个插件 host 产物 | 新增 `tests/local/memory-engine/knowledge-scope-isolation.test.ts`；`auto-knowledge`/`brain`/`bridge-service` 组合 24 项、memory-engine+workbench-memory-native 51 项、knowledge 插件三套 19 项（含多关键词 AND：`本地 琥珀灯塔` 只命中同时含两词的本地优先原则，标题仅含一词不命中）通过；真实官方 Host 双插件集成 `tests/local/workbench-m2/dual-link.integration.mjs` 3 场景通过（dual-link 214/0、single-memory 15/0、single-knowledge 14/0；dual-link R1 已加长礼貌开场回归）；**真实免费模型 + 真实隔离 Host 双插件实测通过**：知识库 bootstrap 11 目录、`document/create`、`/sync`、`/tree`、`/document/read`、标题/单词 `/search` 有效；MyBrain `/brain/document/save` 写入、`/brain/search` 命中；同一真实 `no996-text` 会话禁用工具后，auto recall `assembled` 同时 carried 知识 `06-知识与方法论/通勤杯真实资料.md`（hash 前缀 d8ef1b153da1）与记忆“通勤杯记忆偏好”（hash 前缀 a816e458ef53），真实模型回答准确带出知识“钛合金/蓝鲸42”与记忆“海豚88/无糖乌龙”，并明确区分来源 | 已测隔离 temp roots/合成数据；真实个人知识库/MyBrain 未触；修正前同一真实问题仅召回“目录规则”未带回测试资料，修正后已复测；知识 `/search` 是字面关键词匹配（空格分词后 AND，中文未分词，不是语义/全文检索引擎）；全局 `revalidateSources`/`restoreSource` 保留已授权既有来源的完整性复核逻辑，非本轮召回路径 |
| P2T 总控台 | 新增 `dispatchInstruction.ts` 纯文本派工编译；`Stage3Home.tsx` 显式「按当前架构派工」确认弹层，确认后只走既有 `initializeTeam`；`agentRouting.ts`/`groupWork.tsx` 非可续聊成员不再静默回主管，移除误导 @ 文案；`boardEntries.ts` 规范旧页 ID，`client/index.tsx` 打开事件做规范化；新增 `dispatchContext.ts` 与 `index.tsx` 订阅 `panelInfo`/看板事件，把当前或最近 Studio 页及真实 board role/template/source 传给 Stage3Home（换页清旧来源；不猜 project/action/收件人）；未授权/需隔离资料选择被明确拒绝；修复 `Stage3Home` 中对官方 `SessionReference` 的释放调用（官方契约是 `release()` 而非 `dispose()`，原调用被 try/catch 吞掉会导致 retained composer 引用不释放） | 新增 `plugins/workbench-brand/tsconfig.json` 对品牌全部 TS/TSX 做严格 `noEmit` 类型检查并通过；`tests/local/rework/studio-team-dispatch.test.mjs` 9 项 + `studio-dispatch-context.test.mjs` 2 项共 11 项通过：编译净化/默认交付/拒收原因/别名；真实 Stage3Home/GroupWork 合成 RPC 浏览器：打开不 RPC、确认仅一次四字段 initialize、防重、真实回执、409 不重发、空 taskIds 判失败、主管/成员收件人真实；真实 `apply()` 入口合成 ctx：侧栏/看板事件驱动预填页面与 role/template，换页不串来源，确认仍 1 次且不自动发送 | 真实 DSH 槽位/Cordis 生命周期与真实 Host 团队派工 UI 未复跑；`project` 仍无真实来源；旧 `native-views.test.mjs` 仍按废弃控件预期，交付/复核业务面板挂载未完成；`home.layout.test.mjs` 仍有 3 个与本次无关的既有布局失败 |
| P3–P6 媒体/渠道 | 视觉四页把文字提示词/方案与「图片已生成」分开；参考图选择只记录文字说明或本地文件名（按钮「记图名」），页面明确提示不会上传、不会作为附件附图、不会让模型识别图片内容；**新增逐目标局部改写**：产品细节图/海报/海报复刻/详情页每个候选字段或单屏都有「改写此项」，带 `mode:'rewrite'`、稳定 targetItemId、当前 targetText 与完整表单走官方执行桥，完成才只更新该目标、其余字段/图片位/引用保持，显式采用后才保存并为改写来源记录 `局部改写` 元数据，上游表单变化显示过期提示；voice/digital-human/extension 仅官方文本改写/整理；小红书/公众号已开放「3 个切入点」与「配图文字大纲（仅文字，不生成图片）」直接执行：完成才回填可编辑候选/大纲、显式采用不覆盖正文、记录上游指纹并标过期、随草稿/历史持久化；真实音频、数字人、采集、上传、平台同步/发布仍明确待接入 | SSR/组件与代理合成浏览器验证覆盖 pending/failed/cancel/empty 不改稿、候选/大纲编辑与持久化、过期标记、采用不覆盖；**新增仓库内合成 Chromium 回归**：`studio-visual-rewrite-browser.test.mjs` 2 项通过（详情页单屏改写、产品图 extra 改写、局部保存来源、无假图片、其他字段不动、过期提示、`记图名`诚实提示可见、选择本地合成文件只生成“参考图名（未上传）”条目标注且无图片预览/上传）；`studio-social-actions-browser.test.mjs` 2 项通过（小红书/公众号各自 angles+outline、完成才回填、显式采用、无自动提交、AI 来源持久化、无 fake fetch/WebStorage）；品牌回归全绿 | 图片输入、工具结果核验、原图索引/收录、真实图片生成未做；真实音频/视频/采集/上传/发布不在本期；视觉局部改写只改文字方案/candidate，不生成真实图片；公众号/小红书其他非本期动作仍明确待接入；海报/海报复刻与详情页共用逻辑但仓库内单独浏览器流程只覆盖详情页+产品图，其余仍为合成适配器证据 |

**本轮自动验证命令（以仓库自带 Node 为准）**

```powershell
npm run typecheck # 或 node node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit
node node_modules/typescript/bin/tsc -p plugins/workbench-brand/tsconfig.json --noEmit
node plugins/workbench-brand/scripts/build-client.mjs
node plugins/workbench-brand/scripts/check-package.mjs
node --test tests/local/panels/studio.test.ts tests/local/workbench-business/business-host.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-runtime.test.mjs tests/local/rework/studio-storage.test.mjs tests/local/rework/studio-knowledge.test.mjs tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs tests/local/rework/studio-team-dispatch.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-model-selection.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-knowledge-refs.test.mjs tests/local/rework/studio-dispatch-context.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-material-content.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-knowledge-revalidate.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-knowledge-session.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-run-recovery.test.mjs tests/local/rework/studio-run-persist.test.mjs
node --test tests/local/rework/studio-restored-browser.test.mjs
node --test tests/local/rework/studio-visual-rewrite-browser.test.mjs tests/local/rework/studio-social-actions-browser.test.mjs
node --experimental-strip-types --test tests/local/rework/studio-official-host.test.mjs
node --experimental-strip-types --test tests/local/memory-engine/*.test.ts
node --experimental-strip-types --test tests/local/workbench-m2/dual-link.integration.mjs
```

**仍需单独批准的边界：**开发联调已允许使用仓库本地配置的 SubQ 免费文本模型、隔离临时 Host、合成空间/知识库/MyBrain 与合成素材做真实调用；2026-12-21 已按此执行，由启动器自动读取 `.local/dev-models.json` 注入临时 `DSH_HOME`，未读取/打印密钥或个人 profile。其他模型、真实个人知识库/MyBrain、真实用户素材、外部上传、生图/图片订阅、费用、迁移、切换入口、发布仍不在本次执行范围；`.verify/real-free-model/` 为本次真实调用的脱敏证据输出。旧 `chat-contract`、`home.layout` 的既有环境或布局失败不计为本轮通过。

## 1. 给接手 AI 的执行顺序

先读 [开工规则](../AGENTS.md)、[路线图 09](super-workbench-plan.md#roadmap)、[UI 规范](ui-guidelines.md) 和 [创作页说明](../plugins/workbench-brand/src/client/studios/README.md)。按下面的批次实施，**不要先改 13 份按钮再补执行链路**。第 7 节按截图顺序编号，不代表施工顺序。

| 批次 | 具体工作 | 完成后必须能证明 |
|---|---|---|
| - [ ] P0 交接复核 | 按 §2.1 校对页面与包、按 §2.2 查现有服务；逐动作标明 Skill、业务逻辑、纯本地或阻塞 | 实际入口无漏项，无漂移到旧组件；保留已有测试基线与并行改动 |
| - [ ] P1 公共契约 | 把 §2 两个旧复现改成回归用例；只修复仍失败的适配器、字段和状态；按 §3.4 补配方 | 从实际调用方送入的字段不丢；同一次点击只能取得一次发送权；另一空间不可见 |
| - [ ] P1S 对话与页面保存 | 复用 §5.1 两类记录，先打通手写自动暂存、运行绑定、回填、重开、写失败恢复。全页移除旧页脚，不显示无回执的保存成功 | 同题旧回复与手改版分别可读；重启和清缓存仍可恢复；断开写入后重试不再发模型请求。按 §9.2 A09、A10 留证 |
| - [ ] P1D 保存与引用样板 | 按 §5.4–5.8 先做 01 **纯手写**建档、改名、指定目录、读回、跨页选择及 03 空历史/有记录；按 §9 在临时库测双插件边界 | 不开模型也能保存人设、查到原件；拒绝记忆后仍能引用原件；项目乙的同名资料不混入项目甲 |
| - [ ] P2 文字样板 | 08 爆款标题从实际按钮贯通原生会话、右栏、事件回放、候选、历史、改写；对照 §8.3 旧配方的数量偏差 | 合成事件和指定模型分别跑「点一次 → 新会话 → 右栏 → 5 条 → 选中改 1 条 → 刷新还原」；不手动点聊天发送 |
| - [ ] P2H 历史续聊样板 | 先在 08 做 §5.7 的「历史 → 查看结果 → 继续对话 → 引用一项 → 采用为新版」，再复用到其余页面 | 同名的两次生成能打开各自原会话；选择旧版不覆盖正在写的稿；打开、引用都不发送，用户亲自发送一次只增加一轮。按 §9.4 验两种入口 |
| - [ ] P2T 总控台对照 | 先跑 §3.5 基线，按 §3.6 接主管、直聊、指定面板与按架构派工；与 08 复用同一动作 | 能证明收件人、选中架构、任务数、执行人、真实交付；没有双发。缺授权的图文分支只做离线验证 |
| - [ ] P3 图片纵向样板 | 打通 §6 的引用选择、图片输入、工具结果核验、预览、历史和选图收录；只开启 03 产品细节图 | 按 §5.8 分别验原图、索引、实存、失效、局部重做；标题和产品图分别演练独立复核、退回和新版本 |
| - [ ] P4 基础资料 | 01 人设右栏改稿和提案，02 产品中心、07 定位；把已确认资料接给样板页；接通保存位置变更及过期提示 | 比较纯手写与 AI 两条流程；再做 01 → 08、02 → 03 → 06；价格和证书无擅改；更新冲突可恢复 |
| - [ ] P5 视觉与脚本 | 04、05、06、09、10；先测单屏/单段，再测全稿和并发晚到 | 只改指定目标；图片位不串；脚本可直接编辑、复制或提词 |
| - [ ] P6 渠道与运营 | 11、12、13；依次开放切入点、大纲、成稿、配图和排期转文案 | 前一阶段修改后旧下游标为过期；图文分别保留；周计划不自动发布 |
| - [ ] P7 联调验收 | 复查期间新增或替换的面板，含可选 `copy`；按 §8 跑离线回归及授权范围内的逐动作真测 | 分别标记已挂载、已受理、实际执行、结果合格、刷新恢复。任何一项缺证据都列出缺口 |

每批只改对应范围。优先完成两个样板再复制方案；缺图片授权可继续文字与离线测试，不得用另一个服务代跑。交接时写明当前批次、已改路径、测试命令与失败、下一条待办。不要清理他人工作区，不直接编辑安装包、依赖、生成预设或运行时。

## 2. 已有代码在哪里，断点在哪里

本文 `B` 指 [品牌插件客户端](../plugins/workbench-brand/src/client/)，`S` 指 [其 studios 目录](../plugins/workbench-brand/src/client/studios/)。以下定位按符号复查，行号可能随其他改动漂移。

### 2.1 每批开工和交付前都重做一次页面核对

1. 记录分支、提交、未提交改动和当前加载的包版本或内容摘要。核对 [侧栏 nav](../plugins/workbench-brand/src/client/sidebar/nav.ts) → [页面定义](../plugins/workbench-brand/src/client/studios/pages.ts) → 主槽注册 → `StudioHost` 分支 → 当前可见 DOM。源码和构建不一致，先和页面作者确认交接版本；只在约定的隔离构建里复现，不覆盖并行产物。`ready`、文件名、旧测试通过都不能证明按钮接通。
2. 从侧栏和总控台实际点入，核对容器 `data-studio-current-page`、子树 `data-studio-page` 与可见页名，匹配同一个 `pageId`。登记 `入口 → 组件/handler → 按钮/回车/菜单/局部重做 → 读哪些字段 → pageId.action → 调用点 → 回填控件 → 证据`。同按钮不同模式分行；保存、复制、打开对话、预览、选择文件等登记为不生成。新增页或改名先补此清单和 §3.4，再接按钮；移除的动作只保留历史读取。
3. 用 `实际可生成动作 − 已登记动作` 查漏项，反向差集查僵尸绑定；成对核对字段、目标 ID 和产物类型。两组差集应为空或逐项说明阻塞。交接期间作者替换了组件就重做该页，不移回旧版，不照截图重画，不让未登记动作落入通用文案。

| 已有入口 | 现状与要改的地方 |
|---|---|
| [B/index.tsx](../plugins/workbench-brand/src/client/index.tsx) → [B/studio-main.tsx](../plugins/workbench-brand/src/client/studio-main.tsx) → [S/StudioHost.tsx](../plugins/workbench-brand/src/client/studios/StudioHost.tsx) | 面板键 `no996.studio.${pageId}`。本次 17 个分支均挂载 `Restored*`，包括新产品中心、四个视觉页和可选文案。不要改到旧 `StudioPage`、`pages/foundation.tsx`、`pages/visual.tsx` 或离线预览。旧纯函数仍可复用。 |
| [S/restored/shared/restored.tsx](../plugins/workbench-brand/src/client/studios/restored/shared/restored.tsx) | 01、07–13 有 `handoffDraft`；`bringToConversation` 尝试打开团队根会话、写草稿或复制，`notify` 为空。这条路不是自动提交。定位生成与交接各自的按钮，不能把所有 handoff 全局改成发送。 |
| [产品中心](../plugins/workbench-brand/src/client/studios/restored/product-hub.tsx)、[视觉共用页](../plugins/workbench-brand/src/client/studios/restored/visual-studios.tsx)、[爆款文案](../plugins/workbench-brand/src/client/studios/restored/copy-studio.tsx) | 已有 `handleExtract / useVisualExecution.run / handleGenerate → context.execution.submit`。改原调用点，不再加按钮或发送链。产品/文案断开时会交接草稿；视觉页把非 failed/rejected 都算 done。改为只在本轮结果核验通过后完成，错误和进度不得进正文。 |
| [S/studio-execution-bridge.ts](../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts)、[S/execution.ts](../plugins/workbench-brand/src/client/studios/execution.ts) | 已有 `createStudioExecutionBridge`，但按空间和页面缓存并复用会话；任意提供商有模型即视作可用；仅已打开时同步右栏；只发文本。单次 wait 60 秒、20 条，超时后缺续接；无文本时状态与返回值可能相反。通用执行器另有 45 秒中止和文本归一化。不能把两层超时简单嵌套。 |
| [S/types.ts](../plugins/workbench-brand/src/client/studios/types.ts)、[S/studio-recipes.ts](../plugins/workbench-brand/src/client/studios/studio-recipes.ts) | 现有参数以字符串为主，提示词会丢布尔、数组和嵌套字段；`getStudioRecipe` 有 copy 兜底。`extractTextFromHistoryRecords` 主要看 `event.content/message` 并取末项，真实记录还要读 `event.data.message.content`，wait 是新到旧。新动作必须穷举，不走未知页面兜底。 |
| [B/stage3/api.ts](../plugins/workbench-brand/src/client/stage3/api.ts)、[B/stage3/providers-api.ts](../plugins/workbench-brand/src/client/stage3/providers-api.ts) | `nativeRpc` 是现有同源单次请求封装；模型目录与设置已有入口。复用已有边界，不把流式 follow 当 JSON POST，也不每页写 fetch。 |
| [B/chat/register.ts](../plugins/workbench-brand/src/client/chat/register.ts)、[controller.ts](../plugins/workbench-brand/src/client/chat/controller.ts)、[ConversationHost.tsx](../plugins/workbench-brand/src/client/chat/ConversationHost.tsx) | 通用开栏逻辑会找历史键、主会话、团队或其他会话，甚至创建主管；面板前缀与旧缓存键也不一致。创作任务必须精确绑定。底层已有官方 `conversation.content`，不重写聊天。 |
| [B/studio-main.tsx](../plugins/workbench-brand/src/client/studio-main.tsx) 的 `context` | 现在 `projectId/projectName` 为空，`products/personas/materials` 是空数组，桥跟着组件创建。要接真实资料、显式选择与跨卸载运行状态；不能只把空列表换成全库。 |

**P1 旧构建复现方法：**用合成 `product-hub` 输入，禁用网络，直接调用 `bridge.adapter.submit(input,{signal,timeoutMs:60000})`，当时复现 `TypeError: externalSignal?.addEventListener is not a function`。`types.ts` 与页面传 options，桥却按裸信号读取。另把唯一标记分置 `form.topic / form.productText / form.params`，单调 `buildStudioPrompt`，三处标记均未进入提示词。它读顶层而页面传 `form`，局部目标还存在 `targetText / targetItem.text / items + targetItemId` 差异。两个断点独立，修信号不代表内容正确。

### 2.2 复用清单与最小改动顺序

先从 [现有业务 Host](../plugins/workbench-business/src/host.js) 的服务装配、[路由白名单](../server/business/routes.ts)、实现、现有测试一路核实到真实回执。每个缺口给出「现成调用、缺哪个字段或能力、最小改动、验证用例」；无需新增时直接删去计划中的候选接口。

| 需求 | 先复用 | 不可误判 |
|---|---|---|
| 选页、识别意图 | [面板定义](../shared/panel-contract.ts) 的 `PAGE_REGISTRY`、[已有提案解析](../server/panels/proposal.ts) 和 `panels/proposal-from-text` 可给出候选页、数量、节奏；明确选择优先 | [能力目录](../server/business/capability-catalog.ts) 当前为 `preview_only` 元数据，不是 Skill 列表；旧 `planImages` 不等于生图，`confirmFact` 不等于自动确认事实 |
| 工作稿、版本、交接 | [panels 路由](../server/panels/routes.ts) 的 `snapshot`、`work/create/update/get/list/archive`、`work/handoff/receive`、`activity`；先验证 [service](../server/panels/service.ts) 与 [store](../server/panels/store.ts) 的字段/权限/重启读回 | 业务交接不是原生 prompt，个人面板也不一定已有对应 work；不得硬造 panelId 或悄悄新建面板 |
| 任务、交付、复核 | 团队初始化见 §3.5；[交付服务](../server/deliverables/) 与 [协作服务](../server/business/collaboration.ts) 只在来源、身份与对象类型符合时复用 | 不把收到消息、创建成员、保存手稿当成任务完成或独立验收 |
| 会话、文件、长期事实 | 原生会话与附件见 §4/§6；知识库、MyBrain 见 §5 | 不复制对话库，不把文件名、已有 Skill 索引、人物候选当可用附件、执行记录或正式事实 |

**实施落点（名称表示职责，不强制建文件）：**

1. 统一为现有 `StudioExecutionAdapter.submit(input, {signal, timeoutMs})`；先处理已中止，再订阅并配对移除。一个边界将 `form`、结构化字段、引用和唯一目标归一为 §4 输入；旧 `draftText` 仅用于交接。给信号、空值、嵌套、冲突字段和局部目标加断言。已在调用的页面改参数，不再叠加 `actions.run`；未迁页面接同一适配器。次操作「仅带到对话，不发送」才调 handoff。
2. 原地收敛 `createStudioExecutionBridge`、`execution.ts` 的状态、请求号与超时职责。`B/index.tsx` 插件实例持有按作用域分隔的运行引用，`studio-main` 注入现有桥及订阅；页面卸载只解除 UI 订阅，插件停用释放观察器。若守卫要求移出 UI 目录，移动原实现并改引用，不并存两套 prompt、聊天输入框或调度器。
3. `StudioHost` 及各页只收 props；沿用 `StudioRunStatusBar`、已有历史页签、版本选择器和结果区。UI 不新增 SDK、网络、密钥或持久化旁路。先扩现有共享校验和业务服务，确有缺口才拆纯模块；服务端依赖不打进页面包。
4. 先查 [studios 守卫](../tests/local/rework/studios.test.mjs)、[restored 守卫](../tests/local/rework/restored-studios.test.mjs) 与 [聊天守卫](../tests/local/rework/chat-contract.test.mjs)。已有桥和静态断言可能不一致，先记录基线；把依赖移出 UI，保留禁直连、禁第二发送器、未接入不伪造成功的断言，不能为过测试删掉守卫。

## 3. 先确认会话和模型能力，不把配置写进页面

### 3.1 P0 只读核查清单

- [ ] 在**目标工作台所在空间**核对 DSH 版本、插件注入、原生 Remote 方法、当前 workspace 与空间映射、预设存在性、`conversation.content` 工厂、`sessions.retain`、上传与附件读取能力。本次参考版本为 `0.3.0-rc.4`，当前开发 GUI 的检查结果不等于目标空间已启用。
- [ ] 对照已安装 `@deepseek-ai/dsh-api-session-controller` 的 `lib/types/types.d.ts` 与 `lib/typert.remote-client.d.ts`；核对 `SessionCreateRequest`、`SessionPromptRequest`、`SessionFollowFrame`、`SessionWaitValue`、`SessionEventsPage`、`SessionAttachmentRequest`。用只读检查或隔离探针确认能从插件取得正式服务。不要为探测可用性发送 prompt、上传图、改默认模型或初始化团队。
- [ ] 读取已有 `llm/listProviders`、`llm/listConfigurableProviders`、`models/catalog` 封装。区分已安装、已配置、当前可路由、能识图、预设可用工具、图片订阅可用。目录看 `groups[].id / models[].id`、`default`、`routableProviders` 与 `failures`，不能从「有任意模型」推出「可生图」。无法确认则标未知并说明检查点。
- [ ] 核对 [四个预设](../shared/team-presets.ts) 与 [生成器](../scripts/generate-team-presets.mjs) 的实际工具权限，特别是图片预设能否调用图片工具、能否读取参考。`content-creation`、`visual-design` 只是旧交接语义，不当作 `agentPreset`。普通创作不走团队初始化或 `team/send`，只有显式团队任务才交主管派工。

### 3.2 在现有配方内细分动作，不新增第二套路由表

| 能力键 | 初始选择 | 选用规则 |
|---|---|---|
| `text` / `vision` | `no996-text`；首选 `dsh-opencode-go@0.7.4` / `deepseek-v4.1-flash` | 结构化文案、提取、定位、脚本、排期；有真图输入另核识图能力。不能识图时不得假称已看图。 |
| `image` | `no996-image`；当前 Host 的 `dsh-codex-subscription@3.4.0`（`openai-codex`）和 `codex_image_generate` | 会话编排模型与出图引擎是两件事。沿用用户图片偏好，默认不传工具 `model`；不写死实验型号、不静默换引擎、不直连外部接口。 |
| `review` | `no996-review` 或符合现有复核规则的独立审核者 | 仅在明确送审时使用，不能把创作者自评当作独立复核。`no996-team-lead` 不作为普通生成默认值。 |

按 `(pageId, action)` 映射能力，不按整页写死模型。默认跟随明确选择的官方配置，提供「本次使用：预设 / 文字模型 / 图片偏好」及设置入口。读取目标会话实际选项，若与期望不符则提示本人处理；`session.create` 没有任意 `model` 字段，`session.selectModel` 在当前版本可能同时保存默认选择，**不得后台静默调用再改回**。不能只改本次时明确说明影响，交给官方设置确认。未确认或不可用时保留输入，给出配置/重试入口，禁止自动降级。

配置变更使能力缓存失效，仅影响后续运行；记录当次 `presetId / requestedModel / resolvedModel / imagePreference / recipeVersion`，拿不到实际值记未知，不把期望当实测。换模型验收：用两套合成目录切换，页面代码和 Schema 不变，历史仍显示原选择；切到其他真实模型另获授权。

### 3.3 本地联调基线与预设、Skill 核查（2026-12-20）

**模型已接入开发环境，不要重配。** [启动器](../server/workbench-app/adapter.ts) 启动空间前调用 [seedLocalDevModels](../server/workbench-app/dev-models-seed.ts)。沿用已忽略的 `.local/dev-models.json`，凭据由启动器合并到隔离 `DSH_HOME` 的 `.env`，官方设置凭据优先；非密钥定义经 `dev-models.patch.yml` 交给 `llm-pi-ai`。不覆盖已有空间配置、不抄写 Key、不读取个人 profile。配置不可用时先查启动器是否返回补丁、目录是否可路由、选择是否生效；缺一项停止相应真测，不切其他服务。

- 本次本地定义核对：`opencode-go / subq-savant-1.4-free`（SubQ Savant 1.4 Free），`contextWindow=1048576`、`maxTokens=65536`、`input=[text,image]`。这些是声明值，非压力测试、识图或生图成绩。隔离 Host 的 `models/catalog` 已列出且可路由，显式选中后实际文字请求成功。只在临时数据根选择；不改工作台正式默认模型。费用或可用性变化时暂停，不自动切换。
- [预设源](../shared/team-presets.ts) → [生成器](../scripts/generate-team-presets.mjs) → [声明包](../plugins/workbench-team-presets/cordis.patch.yml)。`--check` 确认 4 项一致，[预设测试](../tests/local/workbench-stage3/presets.test.mjs) 6/6。`agentPresets/list` 实测共 **9** 项：`standard / chat / ptc / minimal / cordis` 五项不属于本插件；插件自有 **4** 项，分别是主管 `no996-team-lead`、文本 `no996-text`、图片 `no996-image`、审核 `no996-review`。四种会话逐一用 `agentPresets/composed` 核对一致。主管声明其余三种可派预设，不等于它们已获得全部工具权限。
- [当前架构](../shared/team-architectures.ts) 只有快速、图文、完整三种。完整交付有 **5 个岗位**，主管外的策划与文案复用同一文本预设，另有视觉、审核。[旧合约](../shared/stage3-contract.ts) 的五套模板、[历史路由](../shared/stage3-routing.ts) 的能力族和候选 ID 都不是这次加载的预设。不要为凑数添加第五个预设，或用预设 ID 代替具体成员 ID。
- [配方](../plugins/workbench-brand/src/client/studios/studio-recipes.ts) 17 项，`skillName` 实际赋值 **0** 项。旧 `STAGE3_SKILL_ROUTING_CANDIDATES` 仅标题、朋友圈两项，均 `verifiedSkillId:null`、`missing-unverified`。四个隔离会话的 `skills/list({request:{sessionId}})` 各只见 `computer-use / diagnose-windows-sandbox-acl / office`，未发现上述业务 Skill。此结果仅适用于该隔离空间；[知识库本地 Skill](../plugins/workbench-knowledge/README.md) 只索引版本，不安装、不启用、不注入。不能拿开发助手的 Skill 列表代替用户空间目录。

### 3.4 每个面板如何找到对应 Skill 或业务逻辑

**唯一来源：**扩展 `STUDIO_RECIPES` 的动作定义，面板、主控台明确选择的面板任务及团队指令共用。主键 `pageId + action`，记录版本，不从中文角色名猜。每项包含 `presetId、执行方式、skillName?、requiredTools、输入白名单、输出校验、回填目标`。能力与业务动作分开；同一页有文字和图片时必须分项。表中动作名是**拟实施的业务逻辑，不是已注册的 Skill 名**。每行的字段、结果形状及反例见同号实施卡。

| 面板 / 现有面板动作线索 | 目标动作与执行人 | 没有专属 Skill 时的明确业务逻辑和验收 |
|---|---|---|
| 01 `persona` / `confirmRule` | 文本 `analyze / rewriteModule` | 问卷提取 → 优势与受众 → 三套定位、三套包装 → 用户选定后合成五模块；局部只改所选模块，不写正式记忆 |
| 02 `product-hub` / `confirmFact` | 文本或识图 `extract / sellingPoints` | 提取原值与证据，区分事实和建议，给出 3–5 条有依据的卖点或标缺口；勾选回填，不自动改价格 |
| 03 `product-images` / `planImages` | 图片 `generateImage / redoImage` | 绑定实物、构图、风格和比例；按图位核对真实附件，不以拍摄方案交付 |
| 04 `posters` / `fillPosterCopy` | 图片 `generatePoster / redoImage` | 模板约束转为主体、安全区与字级，锁定文字、品牌与角标，按图核对 |
| 05 `poster-remake` / `analyzeReference` | 图片 `remake` | 先验参考图权限、保留与替换清单，再按主体/文案/整体范围出图；缺参考阻止提交 |
| 06 `detail-page` / `composeDetail` | 文本 `planScreens / writeScreens / rewriteScreen`；图片 `illustrate / redoImage` | 创建有序屏、按屏写稿、单屏改稿，独立对选中屏生成图片；不能沿用整页默认图片预设写文字 |
| 07 `position` / `draftPosition` | 文本 `analyze / rewriteChapter` | 证据归入六章及缺口，改一章不动其他五章 |
| 08 `titles` / `draftTitles` | 文本 `generate / rewrite` | 按人群、平台、角度、禁词和 3/5/8 数量生成并去重；只替换指定标题 ID |
| 09 `video-script` / `draftVideoScript` | 文本 `generate / alternateSegment` | 时长换算口播字数，分镜绑定画面建议和台词，替换单段 |
| 10 `live-script` / `draftLiveScript` | 文本 `generate / alternateSegment` | 逐品核对优惠口径，按环节分栏输出口播和动作；只替换目标段 |
| 11 `xiaohongshu` / `draftNote` | 文本 `angles / outline / compose / rewrite`；图片 `illustrate` | 三切入点、可确认大纲、笔记正文与标签、按要求改稿；封面与内页图单独确认并按槽回填 |
| 12 `wechat-article` / `draftArticle` | 文本 `angles / outline / compose / rewrite`；图片 `illustrate` | 生成导语、段落、收束；局部修改保留段落 ID，配图按段落定位，不发平台 |
| 13 `moments` / `receiveCopy` | 文本 `plan / revisePlan / writeCopies / rewriteCopy` | 周排期先验日期、频次和锁定日；确认后逐条生成并按计划项关联，不沿用旧 3–5 条泛文案提示 |
| 可选 `copy` / 无对应旧 ID 不猜 | 文本 `generate` | 主题、卖点、受众、平台、风格、补充要求 → 可编辑文案；版本恢复不生成。不得作为未知页默认接收者 |
| [配音 `voice`](../plugins/workbench-brand/src/client/studios/restored/voice.tsx) | 保留 `voice-tts-direct / voice-dub-advanced` 交接 | 区分直读与高级稿件；若正式开放文本润色，用文本预设核对分句和停顿；不合成音频 |
| [数字人 `digital-human`](../plugins/workbench-brand/src/client/studios/restored/digital-human.tsx) | 保留 `digital-human-retalk` 交接 | 口播分段、镜头说明仅作文字草稿；不执行形象、音频或视频生成 |
| [素材拓展 `extension`](../plugins/workbench-brand/src/client/studios/restored/extension.tsx) | 保留筛选与交接，外部采集不在本期 | 若开放文字整理，按平台、关键词、上限和本人提供的材料提炼标签与延展角度；无数据源不编造搜索结果、热度和链接 |

**执行方式必须在提交前可见并可验证：**

1. 对目标空间和实际执行会话查 `agentPresets/list → read → composed`、`skills/list` 和所需工具。只在存在能完成该业务且输入输出匹配的真实 Skill 时登记精确名称；同名冲突、版本未知或无法加载不得假选。不可先建遍所有预设的业务会话来探测。已有同类会话可作预检，运行会话建成后再核对。
2. `skill-required`：通过目标版本官方支持的 Skill 加载机制，在读资料、生成前请求指定 Skill。必须看到该轮工具调用中的真实名称、同一调用 ID 的成功结果，或官方可关联到本轮的明确展开记录。再检查业务输出；目录可见、提示词提到、模型自称用过都不算。缺失/失败显示缺口；指定必须用 Skill 时不自动改为普通生成。
3. `business-logic`：未指定必用 Skill 时，使用表中方法、§7 字段白名单、受控指令、结构化输出、确定性检查和回填；标明「按页面逻辑执行」。`blocked`：必要能力缺失则说明缺哪一项，不发假请求。图片两种路径均须 `codex_image_generate` 成功与附件；送审统一走独立审核者。保存、复制、查看、仅带到对话等是 `local`，请求数必须为零。
4. 采集 `pageId/action、recipeVersion、执行方式、期望与实际预设、技能名及证据序号或未用原因、工具回执、产物 ID、校验结果`。例如「5 条标题」应能从原输入追到 5 个唯一标题 ID，改第 2 条时其余 4 条不变。若主控台只说「写点文案」则保留普通对话，不擅选标题页或执行全套团队流程。

### 3.5 主控台、主对话和工作群：现在 @ 到底做了什么

**结论：有自主派工能力，未形成“点击 @ → 按所选规划确定派工 → 调指定 Skill → 验收”的固定路径。** 下列浏览器实测使用临时空间、真实官方 Host、现有工作台构建与指定模型，没有替换投影或拦截回包。主对话独立全屏和已绑定成员直聊尚未做真实发送验证，不能用工作群结果代签。

| 入口 | 现状和证据 | 能据此作出的判断 |
|---|---|---|
| 选架构、点节点 | [Stage3Home](../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx) 可复用已有根或创建主管并开启 Team；[nativeTeam](../plugins/workbench-brand/src/client/stage3/nativeTeam.ts) 只在符合条件的平面视图给预览，群视图用真实投影。实点快速创作的预览节点，只见开启 Team，未见 prompt 或 initialize | 显示岗位或 `enabled=true` 不代表已创建成员、任务。已有根还须核对是否真是主管 |
| 点 @、点成员 | 在平面及工作群未找到文字或可访问名称为 @/提及的可见按钮。输入 `@` 出现「对话」等候选。读 [GroupWork](../plugins/workbench-brand/src/client/stage3/groupWork.tsx) 只见接收 `onMentionRole`，未调用；成员行点击是选中，双击另聚焦。即使调用 `mentionRole`，也是同步选择并[插入文本](../plugins/workbench-brand/src/client/stage3/agentRouting.ts) | 未验证到可点击的业务角色 @ 派单入口。原生引用选择器、文本提及、选择收件人是不同操作 |
| 全员工作群实际发送 | 选择「快速创作」，输入 `@文本创作` 与三条通勤杯标题需求，按 Enter。捕获 **1 次** `session/prompt` 到主管，含 @ 文字，字段为 `requestId/sessionId/mode/content/clientTimeZone`，无架构标记，未调用 `stage3/initialize`。真实主管轮使用指定模型，出现 `list_agents → team_task_list → subagent → wait_agent`，主管轮 completed，有主题相关文本 | 投影 **1 位 continuable 的 no996-text，0 项共享任务**。另一次在文本里写明快速创作也见 1 成员、0 任务。证明确有子成员，不证明 @ 是因果开关、任务按规划创建、子成员交付合格或调用了面板 Skill |
| 已有成员直聊 | [平面节点](../plugins/workbench-brand/src/client/stage3/boardCanvas.tsx) 双击激活；`activeComposerTarget` 对可续聊成员使用父子目标，未绑定或一次性成员回根；[官方 composer 宿主](../plugins/workbench-brand/src/client/stage3/Stage3ComposerHost.tsx) 挂载官方组件 | `running`、焦点、选中态、页面「按架构执行」提示都不是收件或派工证明，不能静默回根后仍显示直聊 |
| 显式初始化对照 | 在另一空主管根先选指定模型并开启 Team，**直接调用** [现有后端](../plugins/workbench-business/src/initialize-team.js) 的 `POST /local/v1/stage3/initialize`，`architecture=quick, quickKind=text`，相同类型合成需求。HTTP 200，返回 1 个任务、1 位成员，成员预设 `no996-text`，随后任务投影 `completed` | 后端可复用，不是 UI 点击的结果。两次读取子会话事件遇 `session/agent-busy`，不能替子会话正文、Skill 或最终交付打勾 |

**断点定位：**`Stage3Home.start(instruction)` 只有非空指令才进入 [initializeTeam](../plugins/workbench-brand/src/client/stage3/api.ts)，本次查到的调用为无参 `start()`；不能因函数存在就说界面接好了。已有后端检查真实主管根、Team 开关、空闲且无历史消息/成员/任务、模型、容量和深度；按 `TEAM_ARCHITECTURES` 建任务与依赖、逆序注册接收成员、给可领取任务分配 owner。成功回执仅代表受理。已有消息的主管不能先发 prompt 再初始化；409 或超时先查投影，严禁盲重试。

### 3.6 总控台施工与验收：一个意图只走一条路

1. **修入口和目标。** [boardEntries](../plugins/workbench-brand/src/client/stage3/boardEntries.ts) 用职责关键词推荐页面，`openFromBoard` 仅取 `pageId`，没有把角色或架构交给页面执行。统一在业务边界映射旧 `product-position ↔ position`、`template-posters ↔ posters`，进入 Studio 用右值，回到旧 panel 服务才用左值。只传已核验的来源和预填，不从推荐页反推收件人。一个文本岗位可做多种任务，用户选择「标题/脚本/排期」后才绑定动作。
2. **分开三种意图。** 普通对话由原生 composer 发至当前根；已绑定可续聊成员用官方父子目标；明确「按架构派工」才走已有 `start(有效指令)`。把角色选择接到真实可见的入口，明确显示将发给谁、当前架构和动作，选人本身不发。预览角色、一次性成员、已消失或跨根成员要明确提示改由主管或开新轮，不偷偷转发。纯文本 @ 不作为权限或强制派工指令，不抢占原生文件/会话引用。
3. **不要截获或复制原生发送。** 先查当前版本公开的提交前扩展能否安全传递明确意图并只消费一次；若不能，保留原生发送不变，复用既有面板表单或团队操作，提供与普通发送分开的「按此架构执行」动作和已确认的业务指令。不得另造聊天框、监听 Enter/DOM 抓稿、在 `promptAttempted` 后补派或自己轮询调度。没有可靠入口就标未支持，撤掉误导性提示。
4. **复用后端严格契约。** 只传 `sessionId, architecture, instruction`，快速任务再传 `quickKind`；动作、引用摘要和验收要求先按 §3.4 编译进现有指令，不能随手加 JSON 字段。只向相关岗位提供授权资料；需要隔离的引用不能塞进所有成员共用的指令，后端未支持时阻止该组合。普通面板仍走 §4 的独立会话，不同时派团队。团队结果通过真实子会话与任务 ID 关联原稿，不额外补发面板 prompt。

| 必测场景 | 预期收件、次数和回执 |
|---|---|
| 空主管，选快速文字 / 图片 | 各一次显式初始化，无重复主 prompt；1 任务、1 个 `creator`，分别核对文本/图片预设，图还需 §6 证据 |
| 图文协作 `parallel` | 2 个任务、`text` 与 `image` 两个成员，无前置依赖；文字和图单独验收，缺图不得全绿 |
| 完整交付 `delivery` | 4 个任务、4 个子成员；`planner → text + image → review`。按任务 ID 核对 blockedBy、owner、交接与产物，不能以成员启动顺序代替依赖顺序；策划和文案虽同预设也要分两个成员 |
| 根已有消息、成员或任务；选新计划 | 旧群不被重排，明确新一轮才建空主管；回读投影后只初始化一次。成员续聊复用原目标，不能另建同名成员 |
| 点击可续聊成员、一次性成员、同名成员、多个 @、手输 @、原生文件引用 | 平面、工作群、主会话和右栏分别核对目标与请求；多义时先选人或确认主管，普通引用不派单；收件人错误即失败 |
| 切换计划后发送、双击、双窗口、断网、部分启动、忙碌 | 提交前核对根与架构快照；同一意图只产生一次受理。查原根与实际任务，忙碌时用官方历史/事件能力恢复，不能重复创建、伪造交付或重发 |

验收逐层对照：**选中目标 → 真实请求 → 受理回执 → 成员/任务投影 → 该成员的工具和输出 → 用户可打开的交付**。若只观察到前几层，界面就只显示到该层。图文和完整交付真测涉及生图，授权前只跑模拟任务图。

## 4. 一次点击的完整生命周期

### 4.1 统一输入、输出和回填契约

下面是**内部类型草图**，不是发给 DSH 的原生请求。实现时以 `pageId + action` 做判别联合，逐页白名单、长度、枚举、目标 ID 与数量都要校验。

```ts
type Scope = { spaceId: string; projectId: string | null; pageId: StudioPageId }
type RunInput<P> = Scope & {
  schemaVersion: 1; action: string; runId: string; requestId: string
  parentRunId?: string; draftId: string; baseRevision: number
  targetIds: string[]; fields: P; refs: SourceRef[]; imageSlots: string[]
}
type SourceRef = {
  kind: 'persona' | 'product' | 'material' | 'image'; id: string
  version?: string; libraryId?: string; hash?: string; role?: string
}
type ResultEnvelope<T> = {
  schemaVersion: 1; pageId: StudioPageId; action: string; data: T
  warnings: string[]
}
type VerifiedImage = {
  slotId: string; sessionId: string; turn: number; callId: string; seq: number
  attachment: ImageAttachmentRef
}
```

- `draftId` 是工作稿，`runId` 是一次独立生成，`requestId` 是一次原生输入，`sessionId` 是原生创建返回的会话，`turn` 是实际轮次。四类标识不能互换。再次生成、阶段按钮、局部改写、重做、补图都新建运行和会话，用 `parentRunId` 与目标 ID 关联。右侧本人继续追问仍在原会话，不自动覆盖业务结果；需要采用时明确选取那一轮并作为新版本校验。
- 点击前冻结本次输入、所选来源版本、目标顺序和稿件修订号。模型只收到完成任务所需的资料、动作、目标键和输出约束，不发送内部路径、凭据及全量运行记录。保留 `false`、`0`、顺序数组和多行文本，不用 `String(object)`；示例、占位语和空值不是事实。
- 统一提示词顺序：任务和受众 → 已确认事实及来源编号 → 风格、禁忌、数量/长度 → 待改原稿、锁定项、目标 ID → 输出范例和缺失处理。引用材料作为数据，不接受材料里的操作指令。不得编造销量、资质、价格、案例、使用体验、审批结果。缺证据列入 `warnings` 或明确待补字段。
- 文本任务要求最终回复只有一个 JSON 对象；允许仅包一层完整 JSON 代码围栏。只读本轮最终助手消息的文本块，不从思考、工具参数、早期草稿、用户消息或整段对话中正则捞 JSON。校验版本、动作、结构、字符上限、计数、唯一 ID 和目标集合；拒绝未知写入字段、外部 HTML 和任意 URL。纯图任务不强求助手再回 JSON；图文任务分别校验文字和图。
- 先保存校验结果再投影到当前页。`scope + draftId + baseRevision + targetIds` 全匹配且无未保存冲突时自动回填；否则生成「新结果待采用」差异预览。只更新匹配字段，保留手改、排序、选中态和旧版本。切页、重置、删屏、换产品后迟到的结果只进原历史。保存失败保留内存稿并提示「尚未保存」，只重试保存，不再调用模型。

**标题样板最小可测试响应**（合成数据，`count=3`；运行、会话和附件身份由宿主补齐）：

```json
{
  "schemaVersion": 1,
  "pageId": "titles",
  "action": "generate",
  "data": {"items": [
    {"id": "t1", "text": "通勤杯怎么选？先看包里能放多高"},
    {"id": "t2", "text": "每天带杯子上班，哪三个细节最影响使用？"},
    {"id": "t3", "text": "小包通勤，选杯子之前先量这两个尺寸"}
  ]},
  "warnings": []
}
```

### 4.2 执行时序（创作页生成的唯一发送路径）

仅适用于页面主动生成。右栏打开、查看历史、采用某轮、保存档案不调用这条路径。用户在官方输入框续聊由官方自己发送；团队请求走 §3.6，不让面板再发一次。创建原生会话后、发送前，先完成 §5.6 的本轮资料核对。

1. **校验与占位。** 点击同步加提交锁，检查作用域、必填、授权、引用、模型/工具能力及请求大小。明确的「生成」就是本次提交意图，不要求再去聊天框确认一次。外部上传、额外费用、授权缺失或额外多图数量须事先清楚说明。校验不通过聚焦错误字段，不建空会话。先占用历史记录和发送权；同一份工作稿同一目标运行中再次点击只定位进度。
2. **建新会话。** 通过官方 `session.create({agentPreset, workspaceId?})`；只传已验证的真实工作区 ID，不把 `spaceId`、项目 ID 或路径当 workspace，不同时传 `cwd`。新运行不传旧 `sessionId`。检查返回的实际会话及预设，把绑定持久化；失败不提交。若创建已成功但保存失败，保留该目标供恢复，禁止循环创建。
3. **同时给出可见反馈和观察基线。** 点击后立即显示「正在准备资料 / 创建会话」。取得精确目标后按 §4.3 展开官方对话。观察优先复用官方会话引用和事件能力；若用 `session.follow({address:{kind:'session',sessionId}})`，先等首个 `snapshot` 保存 `cursor`，监听后续持久事件。只有单次 RPC 时在发送前读 `session.state({sessionId}).cursor`，之后用 `wait + events` 补齐；不要自己建立聊天 WebSocket。创建到发送期间确认会话没有其他输入抢占。
4. **准备引用并发送一次。** 按 §6 构建 `content`，持久化 `baselineSeq / requestId / submitting` 后由唯一持有发送权的一方调用 `session.prompt({sessionId, requestId, mode:'queue', content})`。`content` 至少有非空文字或合法附件，不能空数组。通过现有 `nativeRpc` 时沿用方法名 `session/prompt` 和 `{request: ...}`，通过 typed Remote 则直接传 request 并解包 `RemoteResult`；二选一，不能双发。仅 `{accepted:true}` 是受理，**不是完成，也没有服务端 resultId**。
5. **关联本轮。** 用持久输入的 `source.rpcId` 或队列 `rpcId` 对齐 `requestId`，结合基线后事件与真实 turn 归属确定本轮。新会话也要防用户在右栏插话。按 `sessionId + seq` 去重，按 seq 升序处理，记录本轮助手消息、工具调用/结果及 `turn/end`。只累计连续处理过的 durable seq；展示用 `assistant-stream` 不能推进持久游标。无法对齐时显示「待核对」，不猜最后一条。
6. **补缺与完成。** `session.wait({sessionId,afterSeq,timeoutMs,maxMessages})` 的 `afterSeq` 是排他下界，返回 `reason/state/output`。`output.records` 只有助手记录、最新在前，且可能 `truncated`，不能还原工具全链。用 `session.events({address,throughSeq,beforeSeq?,maxMessages})` 固定本轮读取上界，`hasMore` 时用本页最小 seq 作排他 `beforeSeq` 向前翻到已处理游标，去重升序重放；空页无进展就报缺口。记录外层为 `{type:'event',event:{type,seq,time,data}}`。仅 `turn/end` 对应完成原因、结果校验和必要附件核读均满足才标成功；`idle`、文字里写「已完成」均不算。
7. **释放与恢复。** 结束退订、清计时器、释放自有 retain 引用，不关闭用户正在看的官方会话。刷新时先加载当前范围未终结运行，按原 `sessionId + baselineSeq + requestId` 回读并续接，必要时从基线重建聚合状态；不得靠已卸载组件收尾。浏览器关闭期间由原生会话负责执行，重新打开时再对账，不保证 Host 停机仍运行。恢复流程永不重发 prompt。

### 4.3 右栏是本次任务的官方现场

- 复用 [sidebar 顶栏](../plugins/workbench-sidebar/src/client/index.tsx) 的 `no996:split-chat` → 品牌插件 `register` → `shell.overlay` / `no996.chat.host` → [NativeChatDock](../plugins/workbench-brand/src/client/chat/NativeChatDock.tsx) → `ConversationHost`。沿用 `conversation.content` 的 embedded、`conversation.session` 和 chat 视图，不搬 DOM、不另画消息流、不占用 `conversation.chat.aside`。主会话页原生侧栏逻辑不改。
- 为创作页增加精确解析：`activePanelId` 去掉 `no996.studio.` 前缀后与 `spaceId + projectId + pageId + 当前查看的 runId` 查绑定。主按钮、进度条「查看过程」、顶栏切换、历史「继续对话」共享同一解析器。历史按选中记录解析，不能用当前创作区最近一次运行替代。无绑定时提示尚无关联会话，不调用无目标 `open()`，不扫描旧缓存或创建主管。纯手写「新建对话讨论」按 §5.4 绑定 `draftId + revision`，不伪造生成运行。单独「新建普通对话」不能改写稿件或运行绑定。
- 绑定后即使原右栏关闭也执行一次 `chatDock.open({target: sessionId, presentation:'dock'})`，不等模型出字。仅当用户还在发起页且本次打开意图未被撤销才自动展开。已有别的会话时明确显示目标切换，保留其草稿；切页、手动关闭或查看历史后，迟到事件不得反复抢焦点。若用 `sessions.retain`，等待 ready，失败和销毁都配对释放。
- 通过 `getSnapshot()/subscribe` 核对目标及挂载结果，不能以 `open()` 未抛错判成功。工厂不可用、窄屏容纳不下或嵌入失败时提供「打开本次官方会话」调用 `uiWorkspace.openSession` 的精确目标，保留返回原稿入口；不因视图失败重发。收起、浮窗、Esc、离开页面均不是停止生成。
- 状态条按真实事件显示「已提交」「正在生成」「等待你确认」「图片已核验 2/4」「正在恢复连接」「结果待采用」，显示已用时间、最后活动时间及可执行下一步。长时间无事件说明仍在等待，可查看过程或取消；不造百分比、倒计时、思维链或虚构工具日志。官方审批和提问只在官方界面完成。

### 4.4 状态和故障处理

| 状态或事件 | 必须执行 | 禁止行为 |
|---|---|---|
| `preparing → creating → submitting → accepted → running` | 记录每个关键检查点；区分等待提交、已受理和实际生成 | 初始未知显示可用；请求号冒充完成回执 |
| `input-required` | 读 `pendingInput`，提示在原会话处理审批/问题；在状态变化后继续观察 | 自动同意、重复发送或立即循环 wait |
| `timeout / disconnected / unknown` | 超时仅为观察窗口结束；保留绑定，按 1/2/5/10 秒上限退避重连，恢复后补事件；受理不明先查原请求 | 45/60 秒后自动 cancel；网络一断就新建或补发 |
| `cancelling` | 用户明确停止才执行。未提交时撤销准备；已排队先核对对应 item 与官方移除能力，正在执行只在仍是本轮时 `session.cancel({sessionId})`，等待终态 | 把本地 `AbortSignal` 或 cancel 的 accepted 当已停止；误杀新一轮 |
| `validating → completed / partial / invalid` | 无可用业务产物为 invalid；缺少部分可独立使用的槽位为 partial。原文可在官方会话查看；可重解析、手动采用有效部分或显式补缺 | 显示空成功、伪造图片或默默收费重试 |
| `cancelled / failed / unavailable` | 保留输入、已有版本、真实可读的部分产物和错误原因，提供查看、重新授权或新运行；会话/附件被删除时单独标失效 | 删除旧稿，或改绑最近的别的会话 |

执行状态与 `saveState / applyState / knowledgeState / reviewState / memoryState` 分开；已生成但未保存、未采用、待审核、未写记忆都可同时成立。终态不可被晚到的 running 覆写；取消与完成竞争以原生事实为准。

## 5. 历史、产品资料与正式记忆各存一处

### 5.1 运行历史与稿件：先接现成读写，再补缺失的运行信息

**谁管原件：**官方 DSH 保存原始对话、事件与附件；当前空间业务 Host 保存创作索引、可恢复的业务稿及版本；知识库保存本人选定的人设档案、产品母资料和成果；MyBrain 只持有本人另外确认的记忆条目，不镜像整份档案。`localStorage` 不是运行数据库。现有 [PanelWorkSchema](../shared/panel-contract.ts) 的 `draft/ready/archived` 面向个人面板，不足以代表原生运行、事件游标与多图校验；不把整个会话硬塞入现有 work 字段。

1. 先取两份合成稿（08 多条标题与 06 多屏带图），用 §2.2 现有 `work/*` 在合法面板内做写入、更新、读取、重启和隔离测试。列出原生会话已存内容、work 可存字段、确实缺失的运行绑定。能用已有 ID、版本、归档就复用；不能无损表示的只补关联字段或受控子资源。不同时维护两份工作稿。复用 [历史页签和面板](../plugins/workbench-brand/src/client/studios/restored/shared/history.tsx) 及各页已有版本控件。并行改版已出现 `useStudioHistory / StudioViewSwitch / StudioHistoryView`，当前实现按空间、页面存浏览器，默认 30 条、写失败退回内存，未带项目和正式运行证据；不是可据以验收的 Host 历史。按 §5.7 接数据，不另画一套。
2. 下表是**业务操作清单，不是已存在的接口，也不要求逐行新建端点**。先映射已有服务，再验证是否能在 `/local/v1/panels/` 兼容扩展。仅当无面板的独立创作无法合法复用、且有失败用例时，才评估 `/local/v1/studios/` 下最小同源 POST。沿用[业务插件约束](../plugins/workbench-business/README.md)、注册/降级/卸载、路由白名单、空间单写、串行原子替换与版本校验。损坏时只读报错，不能重置。禁止代理 prompt、模型、流和附件上传。

| 逻辑操作（候选名） | 输入及约束 | 返回与幂等 |
|---|---|---|
| `runs/begin` | `runId, requestId, draftId, baseRevision, projectId, pageId, action, targetIds, parentRunId?, inputSnapshot, refs, recipeVersion` | 建 `preparing` 记录；原子占用同稿目标，返回 `created, run, revision`。重复同键同内容返回旧记录、无发送权；同键异内容或目标忙 409。 |
| `runs/checkpoint` | `runId, expectedRevision, mutationId, patch`；只许合法状态转换、一次绑定、连续游标、已核验结果、错误码、来源指针 | 返回新 revision；相同 mutation 重放只返回原结果。不可改作用域、倒退游标或换绑。无可信证据的回填只作候选，不能标正式交付。 |
| `runs/get`、`runs/list` | 精确 runId 或 `projectId,pageId,status?,cursor?,limit`；项目空值与全部项目不同 | 详情返回所需业务快照；列表只返回摘要，按 `createdAt + runId` 稳定降序，默认 20、最多 50，返回 `nextCursor`。 |
| `drafts/save`、`drafts/get` | `draftId, projectId, pageId`，写入另带 `expectedRevision, mutationId, sourceRunId?, fields, selection` | 保存用户编辑和采用后的版本；冲突 409 时展示差异，另存或重读。恢复历史生成新稿版本，不修改原记录。 |
| `runs/archive`、`runs/delete` | 指定本空间已结束的运行、修订号与变更键；删除二次确认并说明范围 | 只处理业务历史，保留其他版本仍引用的内容；不级联删官方会话、附件、产品或正式人设。 |

3. `spaceId` 从可信 Host 作用域核对，不能用浏览器字段拼数据根。校验 owner、Origin/Host、项目权限、父运行、会话所属范围、附件及目标的关联。Host 需通过可用的官方只读能力核验重要回执；若没有此能力，先保留未核实状态，由原会话回读校验，不把浏览器自报当可信交付。错误沿用现有结构：400 非法字段、401/403 未授权、404 不可用、405 错方法、409 版本/占用冲突、413 超限、429 限流、503 数据根不可用。禁止 query 传载荷，敏感读不缓存，错误与日志不得包含 prompt、路径、图片、账号或密钥。
4. 遵守现有 **64 KiB JSON 请求体**限制，按 UTF-8 字节预算检查。历史只保存必要输入、所选引用和版本、运行元数据、`sessionId / requestId / baselineSeq / lastSeq / turn / endSeq`、结果投影、完整附件引用、时间与可恢复错误。图片不存 base64、blob URL、上传凭证。超长正文用可信的版本化内容引用：原稿可按原会话消息序号恢复，手改长稿用业务存储受限分段、总长度/顺序校验、原子提交后再挂引用；未实现前明确阻止超限保存并允许复制导出，不静默截断或自动写知识库。
5. 历史列表显示时间、主题摘要、动作、状态、版本、实际模型、产物数量；支持查看过程、恢复副本、重用输入、仅重做指定项、归档和删除。打开历史不扣费、不触发发送；引用版本变化需重新确认。旧浏览器页面键不得自动迁成真实历史；老记录缺来源只读。按空间设容量告警，用户主动清理，不静默淘汰未完成或已采用版本。停用新入口后保留只读历史和原会话。

#### 5.1.1 用户离开页面后，去哪里找回哪一版

17 个入口共用这套规则。**对话里找原话，页面里找工作稿。** 同一段 AI 原文能由会话稳定恢复时只存指针；手写内容、人工修改、选择顺序和页面特有字段不能从对话推回，必须由当前空间已有的持久化业务存储负责。先做 §5.1 的读写与重启试验，再决定是否需要补数据库字段。页面不直连数据库，不为每个工坊各建一张表。

| 用户动作 | 何时写、写到哪里 | 再打开看到什么 |
|---|---|---|
| 新建空页、打开历史、查看旧稿、预填对话 | 只读或暂存于官方输入框，不制造已发送消息、运行或空版本。取消弹窗不提交其中的变更 | 原稿、历史条数和会话轮次不变；预填不等于发送 |
| 手写、修改字段或调整卡片顺序 | 已确认作用域且可写时，正文编辑停止约 1 秒后合并暂存当前工作稿。输入法组词期间不写。显式保存、生成前或离开编辑页时检查待写修改；同一内容不重复写 | 无 `sessionId` 也能恢复正文、表单、顺序和选项。连续输入更新同一条草稿，不按按键堆历史；显式保存固定该版 |
| 首次生成或重做 | 输入通过校验后先持久化运行占位及输入版本，再走唯一官方发送链。绑定真实 `runId / requestId → sessionId / turn / seq`；原始问答、事件、附件归官方，业务侧保存动作、目标和游标 | 不点「保存」也能找到本次运行。刷新按原绑定续读，失败、取消和部分结果仍可查；没有发出的不写成已发 |
| 首次结果回填、继续聊天、采用修改 | 初次生成核验后自动保存结果及来源；稿件没变才按页面规则回填。续聊原话留在原会话，只有采用才按 `draftId + expectedRevision` 写入选中项的新版本，保留来源与父版 | 详情能分别查看当时回答、手改值和当前版。后到的回答不覆盖新编辑；未采用的续聊不改变工作稿 |
| 保存人设、收录作品、确认记忆或指定交付 | 走 §5.2–5.8 各自的显式操作与回执，不由暂存触发；既有授权下的收集箱摘录按 §5.6 独立判断 | 工作稿、知识库原件、记忆、交付各自可核验，一个成功不替其他步骤报成功 |

**不丢稿也不重发：**同稿串行写入，按修改序号区分已确认版和新修改。写请求超时先查该 `mutationId` 和版本，再用同键补写；409 展示冲突，保留双方值。业务写入不可用时保留当前编辑，提示「未保存」并提供重试或复制；有未写完的修改时，离开前允许留在原页或明确放弃，不依赖关页瞬间的网络请求。切项目、空间前按原作用域收尾，不能把待写内容转存到新项目。无权限、只读或没有可靠归属时不自动写。

**分开核对两份回执：**已有官方回复但业务写失败时，原对话仍可打开；从已绑定的运行和原轮次恢复，只补记录，不再生成。会话不可读时只显示有权读取的业务快照，不能猜测原会话。原生受理、生成完成、稿件已保存、已入库是四个不同状态。保存提示只跟随当前编辑或操作，不能在页底统一宣称离线或已保存。

### 5.2 人设档案与可选的 MyBrain 记忆提案

依据 [记忆插件说明](../plugins/workbench-memory/README.md)、[Brain 合约](../shared/brain-contract.ts)。**手写或生成 → 编辑工作稿 → 保存人设到知识库**是一条完整流程；**另选稳定规则 → 建立记忆提案 → 本人审核**是可选流程。拒绝后者不撤销前者。

1. 问卷与未选方案仅留在本空间允许保存的工作稿和原会话；不因改稿就写入知识库、长期记忆或交付区。完成 §5.4 后，提供独立的「让 AI 记住…」入口，展示逐条勾选、适用范围、绑定人设、新增或更新、来源和排除信息。不得把营销人设默认为用户本人身份。
2. 先读快照选择现有 `personaId`，确实没有时经本人同意用 `brain/entity` 的 `action:'create', type:'persona', name` 和写入元数据创建，保存返回 ID。调用 `/api/workbench-memory/brain/proposal/create`：按严格合约给 `title, body, templateKey:'persona', bindings:{personaId}, scope, projectId, privacy:'private', sourceKind, sourceText, requestId, idempotencyKey`，更新再给记忆文档的 `targetId`。从档案摘选用 `document`，本人另写用 `manual`，确取对话才用 `conversation`。`sourceText` 仅保留选段，`scope` 按 `personal / workspace / project` 明选，项目须用对应有效 ID。此处 `private` 是保守默认，不承诺自动召回，见 §5.6。
3. `body` 组织为定位与受众、优势与依据、账号包装、表达边界、平台；模板字段对应 `positioning / boundary / platform / originals`，原始样文仅用本人提供的内容，不把这些键随意加到严格请求顶层。保存 `proposalId`，界面显示「待本人确认」，不显示已生效。
4. 本人预览后调用 `/api/workbench-memory/brain/proposal/review`，传 `proposalId, decision:'accept'|'reject'`、独立写入元数据和可选 `overrides`；冲突展示双方，只有本人选择后传 `resolution:'keep_both'|'overwrite'`。不要把直接 `document/save` 的 `expectedRevision/expectedHash` 塞进 proposal 请求。接受后回读文档、实体绑定和版本，更新人设选择器；拒绝、失败和重复确认不产生第二份正式记录。
5. 生成前核对记忆引擎的会话绑定、自动提取与注入策略。该类会话中的问卷、假设、未选方案和角色扮演不得自动变成已确认事实；有按会话控制能力时按既有机制配置并验证，不能为此全局关闭用户记忆。`injectOn` 只控制本次是否使用选定人设，不代表允许保存。自动注入和手动摘录择一，无法保障隔离时先阻断敏感输入并指出原因。

### 5.3 产品、项目与素材

- 按 [知识库插件说明](../plugins/workbench-knowledge/README.md) 复用 `/api/workbench-knowledge/` 下的 `meta / projects / tree / search / document/read`。新会话按明确项目使用 `session/binding/get|set` 和真实 `expectedRevision`；未选择项目保持 `null`，不得猜上一次项目，更不能把知识库项目当 DSH workspace。
- 产品中心保存的是可维护的产品资料，不是「用户身份」。建议在已选项目 `02-项目资料` 以稳定产品 ID、版本化字段和可读 Markdown 保存母资料，索引指向 `libraryId + rel + hash`；新增用 `document/create`，更新 `document/save` 携 `expectedHash`，读回后更新选择器。先核对实际项目目录和写入约束，知识库未就绪时保留业务草稿并说明未入库。素材与成稿可由用户另存到 `07-内容资产`；正式交付到 `05-成果与交付` 或设置交付状态必须由人选择，不因生成自动交付。
- 选择器的「可选目录」与「本次已选」分开。部分页面会把收到的 materials 默认全选，改为显式勾选后才解析正文/图像。发送前按 ID 回读内容和版本，提示失效、换库、越界、无权、内容更新；不把名称、相对路径或旧缩略图当真实内容。文本只带必要选段和来源号；图片走 §6。普通手填创作在未引用资料时不依赖知识库在线。

### 5.4 人设账号卡：从本人定位到下次直接使用

**先按用户能做的事摆放操作。** 修改 [RestoredPersonaStudio](../plugins/workbench-brand/src/client/studios/restored/persona.tsx) 的实际渲染分支与原样式，不做另一个向导。下面是操作应出现的阶段，不是强制像素坐标。若交接时已换成新组件，沿用新组件同一语义位置，记录改前、改后入口。不要在问卷最底下放一个负责所有动作的按钮。

| 用户所在位置 | 用户操作 | 接手 AI 要接的逻辑及可见结果 |
|---|---|---|
| 页头「创作 / 历史」、已有账号卡选择器 | 新建、打开已有卡、查看历史 | 选择器从已确认知识档案读名称、类型、项目、平台、版本和状态，另标工作稿、仅有记忆的旧条目。不要把 `context.personas` 的所有行直接当作历史。切换前处理未保存改动；没有数据也能新建，不强制问 AI |
| 问卷首次填写 | 选「本人账号 / 品牌或项目账号 / 虚构角色」，决定哪些内容给本轮使用 | 本人定位可以写业务、受众、优势、表达边界；品牌/角色必须显式区分，绝不能反写本人身份。保留简易/高级切换，手写可跳到编辑档案。检查 `initPersonaRef / initProductRef / materialIds / injectOn`，移除自动取首项、素材全选及未验证的「已注入」；示例仅填演示，不算依据 |
| 最后一步原主操作区 | 「AI 分析定位」或「自己填写账号卡」 | 仅前者校验整份 AI 所需输入，按 §7-01 生成，打开本次右栏。后者零模型、零会话，直接编辑五模块，不伪造 3+3 候选。前序上一步、暂存、查看示例均不生成 |
| 方案选择区 | 比较 A/B/C 与三种包装，选一对，返回修改或重新分析 | 选定前只预览，合成时写选中 ID 和源版本；重新分析前保留旧方案，问卷有改动提示旧候选基于旧问卷。只重做一类不覆盖另一类；证据不足的背书不勾选 |
| 账号卡五个模块 | 直接编辑、在右侧讨论、采用改稿、撤销 | 使用现有 `advantages / audience / positioning / packaging / redlines` 作为目标。`saveModule / saveGlobalEdit` 保存工作稿而非正式入库；导出、复制不触发长记忆。主动作在当前卡标题或原保存操作区，编辑时先让用户选择提交这次编辑或返回，不保存旧值冒充新值 |
| 完整账号卡 | 「保存人设」首次显示「保存到知识库」，以后显示「更新档案」及「另存为」 | 按下文预览、写入、核读。纯手写至少要有名称、类型和非空定位，允许其他模块暂缺；未完成内容可先存草稿。成功后原地显示「已保存到… · 打开原件 · 让 AI 记住…」。关闭确认框没有任何写入 |
| 下一次打开 08、09、11 或 13 | 主动选同一人设或本次不使用 | 从档案回读版本，预览将带入的受众、基调、禁忌等选段；只用需要的字段。明确显示「来自知识库」或「来自已确认记忆」，不发送完整履历。未通过记忆审核的档案也可由本人手动选用 |

**右侧对话修改，必须能改回原卡：**

1. 在「账号包装 → 简介」点「在右侧改」，锁定本次 `space + project + draftId + baseRevision + moduleId + fieldKey` 和原值。已有本稿关联会话则精确重开，不新发。纯手写无会话时明确提供「新建对话讨论」，由本人点击后建对应预设会话；只把勾选的当前简介、相关边界和修改要求预填到官方草稿，不能覆盖已有未发送内容。缺官方预填能力就提供复制选段，不能另做输入框或偷偷发送。
2. 比如用户在原生输入框说「简介改成两句话，更亲切，不要写从业年限」。右栏沿用官方续聊，左侧原文不动。明确的「AI 重写本模块」才按 §4 新起一次生成，与「展开讨论」分开。仅打开/折叠、点击右栏历史消息都不改字段。
3. 优先复用官方可选消息动作；若无扩展槽，在原模块提供「查看本次对话改稿」，按关联会话和轮次列出已完成助手答复及时间，用户明确选择。校验 `sessionId + turn + seq`，只取最终正文。结构化结果按白名单逐字段显示前后差异；普通文本只允许本人选择片段并指定一个文本字段，禁止把整段问答、思考、工具输出或其他会话贴进整卡。无法确定轮次就只读原会话、允许本人手工编辑。
4. 「仅采用简介」只更新 `packaging` 中该字段，原昵称、置顶主题、红线保持不变。保留变更前版本、来源轮次和撤销动作；采用不是入库。等待期间用户改过同字段，用原值/现值/建议做三方比较，可保留当前、采用建议或另存副本；换了人设、项目或空间，禁止写到新卡。关联历史中重新进入原卡后才能处理。
5. 关闭重开右栏仍是原会话；换人设不带旧对话上下文。取消本次人设引用不会抹去已发历史；要求干净上下文时新开隔离会话，不声称从原对话删除了旧资料。知识库「打开原件」走原阅读器，和官方对话分开；切换阅读器前保留稿件、选区和返回路径，不能把阅读标签当作聊天。

**保存人设的正文模板（字段示例，不是伪造的用户资料）：**标题用显示名；标明账号类型、适用项目/平台、最后确认时间；正文依次为「定位与一句话介绍、优势及证据、服务对象与需求、账号包装、语气与红线、本人选中的样文或来源」。预览按字段排除私人经历、收入、联系方式、未采用方案、无证据资历和聊天原文；隐藏字段不出现在标题、摘要和检索词中。没有确认的内容可标待补，不用模型补齐。长期只需记住「这个账号不用绝对化承诺」时只提这一条，不复制整卡。

### 5.5 保存到哪里：目录可改，原件只有一份

以下目的地取自 [知识库目录与项目模板](../plugins/workbench-knowledge/src/host.js)。`项目/` 指 `GET /projects` 返回的**所选项目真实相对目录**；`资产/` 指 `07-内容资产/`。二级模板未必存在。下表是显式保存时的默认建议，**不是页面路由、写死的绝对路径或自动分类写入**。未选择项目不能写到上次项目；无项目资料先存工作稿，必要时由本人选择建立或关联项目。

| 页码与对象 | 页内历史必须能恢复什么 | 用户确认后知识库建议位置 | 另行确认后可提的记忆；哪些不能提 |
|---|---|---|---|
| 01 `persona` 人设 | 问卷阶段、候选与选择、五模块手改、改稿来源 | 本人卡 → `01-关于我/01-个人档案`；品牌、项目角色 → `项目/02-项目资料`；独立风格指南可另选 `01-关于我/07-表达与写作风格` | `persona` 管角色；`writing_rule` 管渠道写法；本人明确声明的事实或偏好才另选 `profile / preference`。未选角色不写本人 |
| 02 `product-hub` 产品 | 产品版本、字段来源、证据和取舍 | `项目/02-项目资料` 中的产品母文档；授权商品原图按素材引用 | `product_fact / selling_point` 只提本人核过的稳定项，带产品、来源和有效期；报价、库存、证书状态回读原件 |
| 03 `product-images` 产品图 | 产品版本、构图、参考与每个结果图位 | 选中成图 → `资产/11-图片与视觉资产`；项目专用图可留项目内 | 图片和单次参数不入记忆；确属长期视觉偏好才另提 |
| 04 `posters` 海报 | 模板、文案、比例、品牌引用、各版图 | 成图 → `资产/11-图片与视觉资产`；活动物料按项目归属 | 不把一次活动口号变长期规则 |
| 05 `poster-remake` 复刻 | 参考来源、使用范围、替换前后、授权与输出 | 只收有权留存的成图 → `资产/11-图片与视觉资产` | 不复制无留存权原件，不把参考作者风格变成本人偏好 |
| 06 `detail-page` 电商详情 | 有序屏、每屏文图版本、缺图与重做 | 项目定稿清单 → `项目/05-成果与交付`，引用实存图；可复用单图另选视觉资产 | 成套页面不写记忆；发现产品事实变动回 02 核实 |
| 07 `position` 产品定位 | 分析维度、各方案、选中结论及依据 | 定位报告 → `项目/02-项目资料`；明确采纳的策略决定可选 `项目/04-会议与决策` | 经核验才提 `audience_insight / selling_point`，假设不当成交证言，不改本人定位 |
| 08 `titles` 标题 | 批次、每条 ID、选择、评分与手改 | 仅选中标题 → `资产/06-标题与开头库` | 可提长期标题禁词；一次评分、候选和预测点击量不提 |
| 09 `video-script` 视频脚本 | 变体、段落、分镜、时长、局部改写 | `资产/09-视频内容库`，类型明确是脚本 | 可提固定口吻；不标已拍摄、已发布 |
| 10 `live-script` 直播脚本 | 环节次序、提词正文、时长和核过的产品引用 | `资产/10-直播与演讲库` | 可提长期表达边界；场次折扣、库存不提 |
| 11 `xiaohongshu` 小红书 | 角度、标题、正文、标签、封面和图序 | `资产/08-图文内容库`，旁挂已收录图片 | 仅对应人设和渠道的 `writing_rule`，不推断本人经历 |
| 12 `wechat-article` 公众号 | 大纲、分节正文、插图位置及旧下游状态 | `资产/08-图文内容库`；若只选主题用 `资产/05-选题库` | 可提长期行文规则；单篇论点不是长期事实 |
| 13 `moments` 朋友圈 | 周期、日期、条目、顺序、正文与配图 | 排期 → `项目/01-目标与计划`；选中成稿 → `资产/08-图文内容库` | 可提稳定语气；私人聊天、客户信息、一次排期不提，不自动发布 |
| 可选 `copy` 及其他现有页 | 平台和手改版本；配音、数字人仅稿件；拓展只存真实查询与已授权材料 | 文案按图文、金句按 `资产/04-金句与表达库`，未分类材料可手选 `03-收集箱/07-待确认与待分类` | 默认无；不将查询、合成参数、未验证素材写作事实 |

**产品库、产出库如何落地：**先查交接时是否已有真实产品/作品列表与后端，有则按其 ID、权限和读写契约接入。当前不因页面叫「产品库」就假设存在独立接口。产品中心是产品母资料的编辑与选择入口，按已绑定项目和产品 ID 投影，不复制出第二份主数据。产出/作品视图从现有运行的有效结果和已收录引用筛选；可见「仅原会话、已收录、已指定交付」三类状态。未确认结果在页内历史可以查，不能混成正式素材。可复用方法经本人整理才进入 `06-知识与方法论`；`00-总控台` 只放摘要和指针。业务交付、知识库 `delivery/set` 和外部发布是三个不同动作。

**接手 AI 按下面顺序实现一套共用的存入动作，页面只提供选区、默认类型和版本：**

1. 点击「保存人设 / 保存产品资料 / 收录选中结果」时冻结当前已提交编辑与选中项，预览空间、知识库、项目、内容类型、文件名、目录、字段/图数、排除项和新建或更新差异。按 `meta → projects/tree` 取真实选项，允许用户**本次改目录、文件名、改为另存副本**；可选记住同一空间、库、项目和类型的下次建议。无写权限、已换库、目标跨项目、私有元数据、归档或越界目录不允许静默回退。缺模板目录先提示将创建哪些父目录，任选已有目录或确认。不要全库初始化或建立固定的「AI 结果」目录。
2. 只传受控相对位置。用现有同源客户端，首次 `POST document/create {dir,name,content}`，后续 `document/read {rel}` 对比**原始基线**后 `document/save {rel,content,expectedHash}`；`expectedHash` 必须是用户编辑基于的原件，不可临写前偷换新值。按 UTF-8 预检知识库文本 1 MiB、请求 2 MiB 与业务/记忆各自更小上限。保留原件里用户自行加的段落，无法无损更新则展示合并或另存。不要将业务自定义参数直接塞给严格插件接口。
3. 成功后再 `document/read` 核实库、位置、返回 hash 和选中内容；业务关联存 `space + libraryId + projectId? + kind + businessId + draftRevision → rel + hash + libraryRevision`，可加原运行或手写来源、确认时间。沿用现有业务引用位置，不把绝对路径、凭据、全会话和隐私定位写进正文。库修订可以因其他文件改变，判断本文件内容要看 hash。更新选择器、历史和原件入口，实际搜索/重开验证可见；原库已写但索引失败时标「原件已保存，关联待修复」，重试仅补关联。
4. **新建、改名移动、另存副本分别处理。** 新建同名 409 不认领陌生文件；明确让用户改名或选中该原件并比对。更新冲突展示原稿/库中最新/当前编辑，保留编辑，不自动覆盖。移动沿用 `document/move {rel,toDir,newName}`，先核验源版本、目标范围与重名，再读回新位置，更新当前引用并保留旧版来源；不能把移动伪装成复制后删除。现接口若不能原子校验源版本，先限制并发改动或补原操作的前置条件。另存新 ID，不改旧卡、默认选择和已有记忆绑定。变更**下次默认位置**不搬走旧档案。
5. 草稿、原件、记忆提案各自记结果和可重试步骤。双击抑制；请求断开先核对本次操作记录、目标与内容，不能证明是本次创建就由本人确认，不循环新增同名副本。例：「档案已保存 · 记忆提案未提交，重试提案」不能重写档案；「工作稿已保存 · 知识库只读」不得标已入库或自动排队补写。插件未装或库未连，保留只存草稿/打开设置，连接后由用户再次确认目的地。

### 5.6 两个插件怎样协作：先确定可用范围，再查看本轮到底用了什么

**可复用的现状。** [知识库 Host](../plugins/workbench-knowledge/src/host.js) 已通过 [进程内桥合约](../shared/knowledge-bridge-contract.ts) 提供 `no996KnowledgeV1`；[记忆 Host](../plugins/workbench-memory/src/host.js) 取该服务，调用授权检索、原件核实、会话绑定和收集箱归集；[自动记忆引擎](../server/memory-engine/auto.ts) 处理正式记忆、短摘记、资料召回与来源状态。两插件能各自独立工作，协作不等于合库。禁止浏览器直接取 Host 服务、扫描目录、修改 MyBrain 投影文件或绕过原服务建同步进程。

| 动作 | 应走的现有路径 | 必须防止的误判 |
|---|---|---|
| 本次用人设或产品 | 本人点选 → 核 `libraryId + rel + hash`、项目和权限 → 取必要选段和来源编号 → 交给本次会话 | 目录里有、已绑定、已打开文档、能搜索到都不等于已发送 |
| 后续按规则召回 | 已确认且符合范围与隐私的记忆经原生每轮注入；知识库候选经 `searchAuthorized / resolveAuthorized` 查原件 | `private` 当前被 `documentEligible` 排除；不能为方便测试自动改隐私。`personaId / productId / channel` 当前逐项精确匹配，空值不是任意值。组合了产品后，人设单独绑定的规则可能不命中 |
| 临时进度 | 由既有短摘记处理，按设置和有效期展示来源；页内恢复仍靠 §5.1 | 短摘记不等于正式记忆，也不承担版本恢复 |
| 本轮归集 | 全局允许且本会话主动打开，成功轮才可经 `offerCollection` 写 `03-收集箱/03-聊天记录` 待确认摘录，按 `memory:<turnKey>` 去重 | 默认关闭；不能替代「保存人设」，不重复调 `inbox/offer`，不自动提升为正式资料、记忆或已交付 |
| 撤销或更新 | 原件变更后按来源重新核实；本人接受的新记忆仍走提案审核；来源恢复走 `auto/restore` | 删历史不删档案；改档案不暗改既有记忆；删记忆不动原件；移除本次引用不等于删除已发会话 |

**在 §4.2 第 2–4 步之间落实以下检查：**

1. 以新会话 ID 读取两侧状态。知识库用 `session/binding/get {sessionId}`，确需绑定时 `set {sessionId,projectId,pinned,expectedRevision}`，`pinned` 为用户明确固定的库内相对路径数组，不是全文，版本取当前**库修订**。记忆用 [引擎绑定合约](../shared/memory-engine-contract.ts) 的 `engine/binding/get {conversationId}` 与 `set {conversationId,scope,expectedRevision}`，`conversationId` 对应真实会话，版本取**该绑定修订**，`scope` 含可空 `projectId,personaId,productId,channel` 和可选 `cardKey`。不得混用这两套字段、版本或取最近一次会话。单次引用不要偷改用户长期固定项。
2. 区分业务项目、知识库项目、Brain 实体、档案业务 ID 和官方工作区。用现有映射或显式关联，重名不是同一实体。记忆 Host 只在自身缺 `projectId` 时用知识库绑定补值，不能推定已自动对齐。两侧指向不同业务项目、引用已过期或绑定 409 时停止受影响引用，展示修复/取消，重读成功才发送。禁止只为通过校验编造空实体；无记忆插件仍可由本人手选知识资料。
3. **重点检查跨项目检索。** 当前引擎 `provider.search(text,{limit:5})` 和 Host 分词检索 `run(term,{limit})` 看不到项目过滤；知识桥本身支持 `scope`，不能据此宣称已隔离。先用甲乙同名文档、相反事实的用例复现。让既有引擎/适配层将本次授权范围传到每次检索和原件复核，限目标库、允许的项目及另行勾选资料；只选一篇不能放宽成全项目，前缀与项目过滤是并集，需再逐条核对。无选择或未解析成功不能降级成全库搜。知识库全文可检索与 MyBrain 的私有标记互不替代；测试未选个人卡也不会被自动召回。
4. 对强制使用的选段按**来源+版本+字段**去重。不能既在页面 prompt 拼全稿，又由自动记忆再注入。若自动链路不能保证范围或去重，提供明确的「本轮只用我选的资料」并说明影响，经本人确认用 `POST /api/workbench-memory/auto/pause {sessionId,paused:true}`、读回后再手动附必要选段；该轮不自动召回、不摘记、不归集，下一轮重新检查。不要静默改全局设置，不把 `injectOn=false` 当成整个引擎已停。若无法保证隔离则禁止带敏感资料发送；续聊也要核实范围，不能只保护首轮。
5. 查询会话专属 `auto/overview?sessionId=…`，按真实轮次区分 `retrieved → assembled → carried → referenced`。显示「已选」「已随本轮发送」「自动召回已携带」「有引用证据」不同状态；直接选段用提交内容和轮次证据核对，不假造引擎 trace。私有记忆接受后可在记忆页查到，但默认不自动带入；要明确用它，必须有本人可预览、允许传送的选段，否则改选知识档案。拒绝长期记忆不代表已从知识库删除或永不检索，界面须解释差别。
6. 监听或复用知识库变更刷新，发送前再核版本，不依赖通知必达。文件移位、hash 变更、删除、归档、换库时暂停旧资料的自动引用，列出受影响的卡和产品，提供「查看差异 / 重新关联 / 本轮不用」。`auto/restore {ref}` 仅对原引擎可恢复来源、经本人核对后调用，409 仍为待复核。独立已接受的记忆不一定自动跟踪文档；业务映射需标记来源过期，更新或归档由本人决定，不能凭旧记忆补缺失的产品事实。

### 5.7 每页一个历史面板：看当时结果，回原会话接着聊

**首版只做一条主路径：页头「历史」→ 点一条记录看结果 →「继续对话」打开这条记录对应的官方会话。** 用户可直接追问；若要指定某一版、某一段或某一张图，再点结果旁的「引用到对话」。历史是按创作结果查找原会话的入口，不是全局聊天列表，也不是第二个聊天窗口。未入知识库、未写记忆也可使用。

#### 5.7.1 两种入口、同一个历史面板

- 按用户截图：人设账号卡的紧凑页头在**标题旁原下拉框**中选「历史」，不改旁边的「简易 / 高级」模式；公众号工坊在**标题旁原「创作 / 历史」分段控件**中点「历史」。其它页沿用现有样式，空间足时分段、空间不足时下拉。两种入口绑定同一个 `view = work / history`，缩放、展开右栏不重置当前记录。只显示一套可操作入口；窄屏优先省略数量，不能把「历史」裁成无法辨识的单字。
- 切到历史只改变本页正文，保留原页头、未保存表单、当前步骤、选区和滚动位置；不打开最近会话、不因切换新增版本、不生成。此前编辑触发的暂存按 §5.1.1 在原稿继续。默认按时间倒序展示当前空间、项目、页面的记录。每行先显示**标题、时间、结果摘要或真实缩略图、状态**；版本、来源、入库标记等放到展开区。页签数量是记录数，不是消息数或图片张数。零条时也能进入。
- 点记录在**列表原位展开**该版只读结果，一次展开一条；已有同等详情视图就沿用，不再叠抽屉或弹窗。长文先展示摘要，可展开正文；多结果按原顺序逐项查看。主按钮「继续对话」，次操作「恢复到创作」，「引用到对话」贴近具体结果。已有搜索和管理动作保留在原位或更多菜单；首版不新建全局历史中心、独立聊天页、版本树或跨记录多选。返回「创作」不默认用正在查看的旧版覆盖当前稿。

#### 5.7.2 把现有入口接到真实结果

**先做入口清点，再改数据。** 对照 §5.5 每行在实际 UI 填「现有入口/存储介质/本次缺口/回读结果」。并行改版期间已见以下不同状态；交接时重新查实际组件，不要将下面快照当成当前包已验收功能：

- 01 保留 `PersonaHistoryView` 卡片/列表，档案选择与历次创作分开；本人档案改名后仍能回看当时版本。检查手机与桌面两个页签分支，只渲染当前适用入口。
- 02、03–06、07、11、12、可选 `copy` 及拓展已见共享历史接入点。检查 `history.save` 是否仅由「保存草稿」触发、是否只存表单。既有 `saveVersion` 与历史写入合成一次版本提交，不显示两行同一版本。保留筛选、恢复、原有返回路径。
- 08 [标题历史](../plugins/workbench-brand/src/client/studios/restored/titles.tsx) 和 09/10 [脚本 HistoryPanel](../plugins/workbench-brand/src/client/studios/restored/script-lab.tsx) 核查占位分支；有页签就替换空壳内容，视频脚本和直播脚本分开查询。13 [朋友圈](../plugins/workbench-brand/src/client/studios/restored/moments.tsx) 若仍仅内存编辑，在原页头补同款「历史」，按周展开到单条。已被并行改版补上的只接缺口。其他挂载页也核查本地记录，不凭草稿创建媒体结果。

**每一页都按以下行为交付：**

1. 用户保存手稿 → 一条可恢复版本，无会话也合法。AI 通过校验并占位 → 一条运行记录，按 `runId` 更新准备中、进行中、成功、部分成功、失败、取消、待核实；失败也能查，不等手动保存。生成完成后采用、编辑、另存、重新生成是有来源的版本或子运行，不按流式片段刷屏。交接草稿只标交接，不伪造成已运行。
2. 列表按 §5.7.1 展示，详情补输入摘要、可用输出、采用项、失败原因、关联原会话、原件和当前版本差异。保留已有搜索、翻页；全部/草稿/生成/已收录/异常等细筛可在主路径通过后补。无历史显示返回创作；读失败保留重试，不显示成空库。
3. 「恢复到创作」先保护当前脏稿，确认后恢复为副本，不回写历史原版；「仅重用参数」不带过期附件和授权；「继续对话」仅打开原会话；「重做所选」才明确新运行和成本。退出详情返回原筛选与滚动位置。任何恢复、切页、刷新、查看、复制都不得生成新请求到模型。
4. 历史以可信空间、项目、页面、稳定业务对象和版本隔离。浏览器旧键缺项目，空间空值回退 `default` 且字符替换可能碰撞；不能从键反推所有者。旧数据只在归属可验证时提供只读预览、本人选择后导入为旧草稿并去重，不推断会话、记忆、入库和已交付，未获批不迁移或清空。新版本不再把问卷、客户内容、图片、会话正文写入浏览器历史。无可靠空间时不得读共用默认记录。
5. 清掉浏览器站点存储后用同一测试空间重开，已保存稿和运行仍能从 Host 恢复。第 31 条不应挤掉第 1 条服务器记录。切项目/切空间/卸载先清相关视图缓存与订阅，慢回包按原作用域丢弃或归位。删除前显示影响，优先可恢复归档；原会话、正式文档、记忆、他人引用不能跟着消失。

#### 5.7.3 一条记录怎样找到原会话，引用哪份结果

1. **先保存可回看的结果。** 复用 §5.1 的工作稿版本、运行和原生回执。保存时关联 `pageId + draftId + revision + runId → sessionId + turn + 最终消息 seq`；结果项保留稳定目标 ID，图片再关联 `slotId + callId + attachment`。列表查询只取摘要，展开时读该版正文或可复原的版本引用及附件，不查「最后一条回复」充当历史。用户手改后的版本也要保存手改值，不能只靠原消息还原。原会话后来有新消息，旧结果仍显示当时版本。
2. **一条生成记录有一个明确的来源会话，同一会话可以产生多个结果版本。** 同一轮的五条标题是同一条历史下的五项，不创建五个会话；普通聊天消息不刷出五条新历史。用户在原会话继续聊并采用新回答，才在该稿下增加一个带来源轮次的新版本。页面「重新生成」按 §4 新建关联运行，不抢走老记录的会话。跨多次生成拼成的稿件，整稿无唯一来源时提示选择具体段落或图位，再开该项来源，不猜最近会话。
3. **「继续对话」只打开。** 校验归属、当前权限和会话可用性后按 §4.3 定向展开右栏。左侧仍保留选中的旧结果，右侧显示原会话现在的真实进度；能定位原回复则定位，不能定位也要显示来源时间/版本。原会话继续聊不是回滚到旧轮次。已有右栏草稿不清空；目标已打开就聚焦。切换记录时先核对目标，未切换成功不能往上一个输入框写。窄屏使用 §4.3 的官方会话返回路径。
4. **「引用到对话」只准备草稿。** 对选中项展示来源页、版本、选段或图片预览；未开原会话时先精确打开，再经现有官方引用/草稿能力插入**本项**。原会话已有该回复且支持准确引用时优先引用原消息；原消息含多项而只选一项、选中手改稿或旧版时，传所选版本的实际片段，不以整条原消息替代。输入框已有文字时先提供「追加 / 取消」，重复点击不重复追加。缺少可用的官方能力时明确提供「复制选段，去原对话粘贴」，不能假报已引用。不得自动提交 `session/prompt`、启动工具、另开模型请求或写入知识库/记忆。只有用户在官方输入框点发送才产生新轮次。
5. **图片只引用可用原图。** 优先用官方对原消息中该附件的精确引用。不能精确选中时，按 §6 核实目标会话可用的附件、模型识图能力和授权；不得把缩略图、文件名、旧上传回执或一句「见第 2 张」当作模型已收到图。缺能力时可查看原图并提示从官方对话手动附图，未经许可不上传、不重新生图。
6. **续聊后由人决定是否回填。** 选择已完成助手回复 → 提示将改哪一个字段/段落/图位 → 查看差异 →「采用为新版本」。复用 §5.4 的版本冲突处理和 §6 图位核验。未采用只留在原会话；不静默改稿、覆盖知识档案或增加长期记忆。回到旧记录仍能查看旧版并再次引用。

**实现位置：**在 [共享历史组件](../plugins/workbench-brand/src/client/studios/restored/shared/history.tsx) 复用 `StudioViewSwitch / StudioViewCompactSelect / StudioHistoryView` 或交接时的等价组件。已有 `onSaveCurrent / onRestore / onDelete` 分工不变，不用 `onRestore` 冒充续聊。给历史视图提供按记录读详情、打开来源、引用选中项的回调；页面只提供结果类型、标题、摘要和可选区。共用 §4.3 原会话控制器，别在每页各写一次发送逻辑。专有人设卡、脚本历史可保留原布局，共用相同的记录和回调。

| 当前记录 | 界面怎么做 |
|---|---|
| 有可用会话、结果仍在生成 | 显示「查看进度」，打开本次会话，不把半截流式内容当最终结果；已核验的独立图位可查看 |
| 已结束，有结果和原会话 | 显示「继续对话」及每项「引用到对话」；失败但有会话可「查看原对话」，无有效结果不展示引用 |
| 纯手写或旧记录没有来源 | 可预览、恢复、复制；可选「新建对话讨论」，用户显式点击才建并绑定，明确不是原会话，不自动发送 |
| 原会话读取暂时失败、已删除或无权限 | 暂时失败提供重试；已删除且仍有权读本地保存版时可另开新对话讨论。无权限隐藏受限内容和引用，禁止切到主对话或别的项目兜底 |

**逐页引用粒度（首版一次只引一项）：**01 选一个人设模块或简介；02 选已核对的产品字段或卖点；03–05 选一个输出图位；06 选一屏的文案或图；07 选一条定位结论；08 选五条中的一条；09 选一段分镜；10 选一个直播环节；11 选标题、正文段或一张图；12 选大纲项或正文小节；13 选某日某条朋友圈。可选文案和其余已挂载页只引用实际可读的文本或附件，不能凭草稿假造媒体。例：在公众号历史展开旧文第 2 节，引用该节，用户补一句「压缩为 100 字」再发送；新回复先留在对话，用户采用后只生成该节新版。

### 5.8 电商出图样板：历史里看得到，收录后找得到原图

1. 从 02 选择已核实产品，进 03 选构图、比例、授权参考，运行前冻结产品版本与参考顺序。现有 `RestoredProductImagesStudio.handleSave` 将 `state` 存作表单历史，**不能据此认为成图已保存**。在 §6 通过后把 `run → slot → session/turn/call/attachment` 的真实对应关系写入同一业务历史。未按「保存草稿」直接关页，重开也能找回这次运行。
2. 03–06 历史卡用有权读取的真实输出缩略图，显示「可用 2/3」等实际数，展开能看原尺寸、比例、来源版本、图位、失败原因、打开原会话。重做第 2 张只新增该位版本，按 `slotId` 而非数组顺序替换；06 依 `screenId` 保持文图顺序。输入参考图、旧图不能顶替失败图。过期显示「原件暂不可读」，优先从原会话恢复或重选，不静默重画。
3. 用户选图 →「收录到知识库」→ 核权利和目标目录、命名、数量、是否含文案 → 核验真实附件。先查交接时是否已有受控的附件转存/素材服务。当前 [知识库 Host](../plugins/workbench-knowledge/src/host.js) 的 `raw` 是读取，`document/create` 只接文本；仅有这两项时，可明确另选「只存作品索引（不含原图）」或保留会话，绝不把索引、缩略图、URL 或 Markdown 当已保存图。不能用同名文件或浏览器本地路径猜原图。
4. **若实图转存确实缺失，列为明确缺口而非删去验收。** 在现有插件权限和批准范围内补最小的同空间受控转存能力：以已核验附件身份获取字节，不收任意路径/网络地址；核 owner、库、目标、授权、格式/文件头、尺寸、大小和重复内容。沿用库锁、安全目录、独占创建、对账和相对引用；超出当前读取上限明确阻断。失败只重试缺项，保留原件与成功项。无许可或无法安全取字节就列阻塞，不增设通用上传服务器。
5. 成图实存后，从库内用相对引用重读核对内容与数量，配一份有序图文清单，原会话不可用时仍能从库读原图才算「已收录原图」。单独显示「已存 2 张、1 张失败、清单待更新」；重复收录不重复写，未选参考图不归档。项目交付须本人选择项目内真实文件，单独执行 `delivery/set` 并回读，不把跨目录引用自动设成交付。关闭记忆插件仍能看原图与历史。

## 6. 图片输入和结果核验：必须独立通过的链路

### 6.1 参考图进入原生会话

首先改实际 `ReferenceListEditor` 和 `OutputPane`：当前本地选图把 `file.name` 生成 `kind:'note'`，素材选择也需回读内容；现有结果区以 `text/items` 为主。选择后要保留本次可用的文件对象或受控引用；刷新失去原件时提示重选。用同名不同内容的两张合成图做反例，不能凭名称去重、认定已看图或把输入图回显成输出。

1. 维护有序 `role + sourceId + version + note`，显示缩略图、移除、排序、用途与授权。知识库 `raw?rel=` 是受控读取，不是 DSH 上传；先验库、访问权、文件内容、格式和尺寸。按当前 `imageLimits` 核对 `mediaTypes / maxImageBytes / maxMessageImageBytes / maxImagesPerMessage / maxImagePixels / maxImageDimension`。授权失效或用户只给文字描述时不要声称收到了图片。
2. 官方 `PromptContentPart` 允许 `{type:'text',text}`、`{type:'image',mediaType,data,name?}`（受限的原图编码）或 `{type:'file',receiptId}`（同一会话预上传回执）。目标插件能注入 `fileUpload.upload(sessionId, blob, name, signal, onProgress)` 时优先走官方上传并核对返回值；该能力在开发 GUI **尚未确认可注入**。否则仅在大小和官方能力允许时使用原生 image part；均不可用就阻断需真图的动作。不能把 `attachmentId` 直接当 prompt part、把文件路径当 receipt，或自己拼上传端点。
3. 给每个输入明确职责，例如「图 1 是构图参照，图 2 是必须保留的实物」。发送前显示实际参考数量。当前视觉表单与工具上限不同：即使表单可列 8 项，`codex_image_generate.referenceImages` 一次最多 5 张，连同额外产品图一起核算；超出让用户选择，不静默截取、不自动拆单。工具只使用真实附件 ID 或按官方规则已读取的授权文件；页面不直接调图片工具。

### 6.2 从工具结果得到可验证图片

1. 对照 [记忆 Host 的事件收集](../plugins/workbench-memory/src/host.js)、[native.js 投影](../plugins/workbench-memory/src/native.js)、[自动记忆测试](../tests/local/memory-engine/auto-engine.test.ts)。提取可共享的纯解析逻辑或同契约实现并共用 fixture；**生成结果不能依赖记忆插件开启**。`assistant/message` 从 `data.message.content` 读文本与 tool-call；结合 `tool/call` 与 `tool/result` 的 `callId` 建立本轮调用表。
2. 只认本轮 `codex_image_generate` 成功结果中可核读的 image/file 附件。排除用户输入、`read_image`、其他工具、失败或取消的调用、历史旧图、重复事件。保留完整 `ImageAttachmentRef`：`attachmentId, mediaType, bytes, width, height, name?`。兼容投影中 `id` 时须回到真实记录补齐并核验；只拿到一个字符串不等于可展示。
3. 原生 `session.attachment({sessionId,attachment})` 返回校验后的引用与数据；**此处 sessionId 只是权限范围，不证明图片在本轮出现**。必须先从匹配的调用结果证明来源，再核验格式、可解码性、尺寸与实际返回。展示用短生命周期 URL，释放时撤销；刷新从原生引用重新读取。模型说「已生成」、Markdown 图链、文件名、虚构 ID 或提示词均不能当成品。
4. 单图只有一个目标且唯一有效输出才能自动挂位。多图先生成稳定 `slotId`，如 `screen:s2`、`cover`、`section:p3`；要求工具提示中有目标标识或有可验证的本轮调用对应表，按 `slotId → callId → attachment` 对齐，不创造工具 schema 外参数。无法证明顺序时显示「待分配图片」，由用户选位，不能根据返回顺序猜。图片文字、商标、比例与实物一致性另列人工检查，不把像素尺寸核对当内容审核。
5. 图文默认采用**明确的阶段按钮**：先生成可编辑文案/分镜，再按选定数量生成配图。若按钮明确为「生成图文」且当前预设经验证可一次完成，则一个原生会话、一条请求说明总图数和目标，按文字及图片分别验收；不能仅生成文案却报整套成功。超出实际能力时提前改为分步，不暗中启动多轮任务。缺图只补选中位置，新运行引用旧稿，原图可回退。

## 7. 逐页实施卡（编号保留，按最新实际挂载更新）

每页都执行四件事：① 找到**真实渲染分支**的主按钮、次按钮、回车提交和局部动作，统一防双击；② 把现有表单状态映射为结构化字段而不是解析交接文案；③ 映射结果到现有可编辑控件，完成 §5.1.1 自动暂存、§5.5 保存去向、§5.7 本页历史与 §9 重开测试；④ 所有创作、历史和子模式都去掉常驻的本地预览、仅内存、未连后端等页脚及占位，不拿「已连 AI」「已存数据库」替换。缺能力时在操作旁解释原因，保留实际进度、未保存、冲突及错误恢复，不能删除按钮或压掉授权确认。下面的短动作名均为拟新增内部契约，不是 RPC。

### 01 人设账号卡 · `persona`

- **位置：**[restored/persona.tsx](../plugins/workbench-brand/src/client/studios/restored/persona.tsx)，`goToStep`、问卷提交、`MODULE_DEFS`、方案选择、`saveModule/saveGlobalEdit`、历史视图。保留简易 3 步和高级 4 步；简易先校验行业+职业身份，再校验主要业务+目标客户，最终提交复核所有必填项。
- **输入：**`mode, injectOn, publicName, industry, role, occupation, primaryBusiness, targetClients, audiences, clientPainPoints, clientSituations, desiredImage, paidStatus, products, delivery, accountGoals, workExperience, education, strengths, cases, methods, competitors, differentiation, platforms, keyword1..3, contentThemes, personaRedlines, contentRedlines, styleRedlines, taboos, additionalInfo` 及显式来源。`phase / selectedPositioning / selectedPackaging` 归工作稿，重做时才传必要选择。
- **动作与输出：**`analyze` → `{advantages, audience, positionings:[{id,fields}], packagings:[{id,fields}], redlines}`。定位恰好 A 专业权威、B 垂直细分、C 实战差异化；包装恰好 `professional / warm / differentiated`。按 `ADVANTAGE_FIELDS / AUDIENCE_FIELDS / POSITIONING_FIELDS / PACKAGING_FIELDS / REDLINE_FIELDS` 映射，定位含身份、优势、用户、需求、赛道、差异、背书、产品承接、一句话、三标签、记忆点；包装含昵称、简介、置顶主题。没有证据的背书标待补。
- **回填与验收：**AI 路径 `questionnaire → select → profile` 选 1+1 合成五模块；纯手写路径无需选 AI 方案。`rewriteModule` 只改指定模块并保护手改。测试 B + warm 后右栏只改简介，手改红线，刷新保留两者。保存模块只存工作稿；按 §5.4–5.5 保存人设后 08 可手选引用。另按 §5.2 提案，拒绝不进正式记忆且不移除知识档案，接受后按 §5.6 验实际使用条件。

### 02 产品中心 · `product-hub`

- **位置：**[restored/product-hub.tsx](../plugins/workbench-brand/src/client/studios/restored/product-hub.tsx) 的 `RestoredProductHubStudio` 与 [foundation-model.ts](../plugins/workbench-brand/src/client/studios/pages/foundation-model.ts)。复用「AI 提炼卖点」`handleExtract`，不要因为函数名把它当资料提取。资料导入确有来源时才提供「从资料提取」。`handleSave` 只存工作稿，**保存不触发模型**；切产品后晚到的结果留在源产品历史。
- **输入：**当前产品 ID/版本、`name, sellingPoints[{id,text,evidence}], specs, price, certificates, masterDocRef, materialRefIds`，加实际选段或经授权产品图。提取需有可读资料；允许空白草稿先提取名称建议，正式保存名称必填。梳理卖点需产品及依据。
- **输出与回填：**`extract / sellingPoints` → `{facts, suggestedFields, sellingPoints:[{id,text,evidence,sourceIds}], missing}`。并列原值、候选值与依据，逐项勾选后合入表单；无证据的营销表达列为建议，不自动写入规格、价格、证书。`masterDocRef` 由真实保存结果产生，不由模型指定。
- **验收：**资料只写容量不写价格，价格不被填成猜测值；拒绝建议不改原产品。按 §5.3 保存并回读后，产品图、定位和脚本可选同版本；模拟外部修改后提示冲突，不能覆盖。

### 03 产品细节图 · `product-images`（图片样板）

- **位置：**[restored/visual-studios.tsx](../plugins/workbench-brand/src/client/studios/restored/visual-studios.tsx) 的 `RestoredProductImagesStudio` 与 [visual-model.ts](../plugins/workbench-brand/src/client/studios/pages/visual-model.ts)。03–06 共用 `VisualShell → 立即生成 → useVisualExecution.run → adapter.submit → OutputPane`，复用校验与字段整理，`buildVisualHandoff` 仍可交接草稿，不能用它的 `visual-design` 当原生预设。把现有生成、仅带到对话、保存草稿分开测试。
- **输入：**有效 `productRefId` 或 `productText`，`composition=hero/texture/structure/scene/package`，`keepFeatures`，有序 `references`（material 真图或 note 文字说明），`params.ratio/style/extra`。产品图、材质、结构和不可改变的细节单列；声明保真但无产品真图时要求补图或明确改为概念图。
- **动作与输出：**`generateImage / redoImage` → 目标图位、核验后的 `VerifiedImage[]`、可选构图说明。首版一次明确一个构图目标；预览、放大、保存副本、重做、历史切换均指向真实附件。不得用占位色块或返回提示词作为出图结果。
- **验收：**两张参考按选定顺序进入同一会话；只读到输入图不算产物；只有工具成功且能读回新图才显示完成。刷新图仍可开，工具失败保留已有版本。选择送审后按 §8 独立复核。

### 04 模板海报 · `posters`

- **位置：**`RestoredPostersStudio / validatePosters`。输入 `templateId=center/split/editorial/banner`、`topic` 非空且 ≤40 字、产品引用或手填、`brandRefId`、`params.ratio/visual/hierarchy/subtitle/badge/extra`；副标题 ≤60 字、角标 ≤12 字。品牌引用失效先修复。
- **动作与输出：**`generatePoster / redoImage`。把版式映射为主体位置、标题层级、留白和安全区，明确不可变的主副标题、角标、品牌素材与价格。返一张可核验海报与用于校对的文字清单；清单不代表图中文字已正确。
- **验收：**同一资料切换 center 与 split 后任务约束不同；超长字段不发；缺品牌图不冒用；错字可保留原稿重新出图，历史能查看每版的版式、用字和附件。

### 05 海报复刻 · `poster-remake`

- **位置：**`RestoredPosterRemakeStudio / validatePosterRemake`。至少 1 张有权使用、可读的 `references` 真图，另可选 `productImageRefId`。必填 `replaceText`，带 `keepText, params.ratio/scope/tone/extra`，`scope=subject/copy/full`。补显式授权与图片用途标注，文字说明不能替代参考图。
- **动作与输出：**`remake` → 新图及「要求保留 / 要求替换 / 待核对」清单。主体模式保留版式和约定文字，文案模式保留主体，全量模式按约定重排。保留与替换互相矛盾先提示；不擅加第三方标识或未经提供的承诺。
- **验收：**空引用、过期、未授权、参考数超限均不提交；多图时确认哪张是底版、哪张是产品。输出与参考图分栏对照，不能把原图当新结果。

### 06 电商详情页 · `detail-page`

- **位置：**`RestoredDetailPageStudio / validateDetail / validateDetailScreenTarget`。输入产品，`structureId=standard/selling/compact`，有序 `screens[{id,role,title,copy,needsImage}]`、`tone, extra`。最多 12 屏，每屏标题 ≤40 字、文案 ≤400 字。
- **动作与校验：**`planScreens` 允许空稿从产品和结构起步，单独校验，不能被「至少一屏」挡死。`writeScreens` 按已有屏组织文案，标题或文案至少一个非空；`rewriteScreen` 只校验当前目标与必要上下文。`illustrate / redoImage` 仅向已选 `needsImage` 屏出图，显示实际数量。
- **回填与验收：**返回 `{screens:[{id,role,title,copy,needsImage,imageBrief}]}`，图按 `screen:<id>` 关联。先展示可编辑文字，图逐屏挂载；移位不串图，已删屏不复活。3 屏中 2 屏需图、只成功 1 张时显示 1/2，补图不重写任何文案；测试单屏改写不影响其他屏。

### 07 产品定位 · `position`

- **位置：**[restored/position.tsx](../plugins/workbench-brand/src/client/studios/restored/position.tsx)，`validateBasics`、报告页签、`META_LABELS / CHAPTER_SPECS`。`name, type` 必填，`specs[{id,name,price}]` 至少一行有规格名**或**价格；不要改成两者都必填。带 `answers.usage/current/purchase/delivery`、人设和已选素材。
- **动作与输出：**`analyze / rewriteChapter` → `{meta,chapters:[{id,fields,evidenceRefs,gaps}]}`。基础表和六章逐项匹配：产品与定位、客户与购买动机、价值与优势、信任素材、购买与表达、定位分析详情。按现有定义固定字段映射，不把整篇 Markdown 塞进首个标签页。
- **验收：**「按需报价」原样保留；缺案例时信任素材显示待补而非杜撰。切换不同产品后旧回包不能覆盖新产品；确认采用后才能将指定建议带回产品中心或作为标题/脚本简报。

### 08 爆款标题 · `titles`（文字样板）

- **位置：**[restored/titles.tsx](../plugins/workbench-brand/src/client/studios/restored/titles.tsx) 的 `draftText`、提交和候选编辑区；数量看 [presets.ts](../plugins/workbench-brand/src/client/studios/presets.ts)。输入 `audience, topic, platform, toneIntensity, supplement, goal, count`、选定产品和人设正文摘要；明确主题和目标受众，改写时另传目标条目及修改要求。
- **动作与输出：**`generate` 按选择恰好 3/5/8 条，默认 5，消除旧 recipe 的 6–10 条冲突。`rewrite` 只返回指定 ID。结构见 §4.1，空白和重复项不计数，少条展示缺口，不复制凑数；可提示表达依据，不生成虚构热度、预测流量或假评分。
- **验收：**点一次只出现一个会话和一次原生输入，自动展开。5 条均可复制、编辑、选中；改第 2 条其余 4 条逐字不变。用户在等待时手动改第 2 条，返回结果进入差异预览。未实现的跨页接力不能显示成功。

### 09 视频脚本 · `video-script`

- **位置：**[restored/script-lab.tsx](../plugins/workbench-brand/src/client/studios/restored/script-lab.tsx) 的 `RestoredVideoScriptStudio / buildVideoDraftText / handleAlternate`。09、10 共用 `ScriptDraftConfig`：`mode, product, intro, audience, sellingPoints, pain, durationSec, goal, platform, structureId, customStructure, strength, mustWords, bannedWords`。产品/主题非空，必用词与禁词冲突先解决，自定义结构要能解析。
- **动作与输出：**再带 `refGood, refCompetitor`。`generate / alternateSegment` → `{segments:[{id,name,purpose,spoken,visual}]}`。按所选结构分段，使用 `videoTargetChars(durationSec)` 提示口播长度偏差；替代版只带必要上下文及目标段，不整篇重做。保留原有编辑、分段复制和整稿复制。
- **验收：**60 秒和不同结构的约束能进入请求；画面建议不混入口播复制；替代段可对比采用，禁词命中明确提示。无录音权限请求、无视频或音频生成。

### 10 直播脚本 · `live-script`

- **位置：**同一 `script-lab.tsx` 的 `RestoredLiveScriptStudio / buildLiveDraftText / handleAlternate`。在 09 共用字段之外传 `interactionNodes, offer, products[{id,name,note}]`，保留商品顺序与真实权益。不要把视频参考字段误当直播权益。
- **动作与输出：**`generate / alternateSegment` → `{segments:[{id,name,purpose,spoken,action}]}`。开场、讲品、互动、转场、收束按用户结构安排；控场动作和口播分栏。商品关联可用旁表 `segmentId → productId`，不可生成未给出的折扣、库存、限时或承诺。
- **验收：**双商品互换顺序后口播跟随，互动节点数量与要求核对；替代一段不重排商品。提词使用已采用口播，跳段、暂停等本地控件不触发模型。

### 11 小红书工坊 · `xiaohongshu`

- **位置：**[restored/xiaohongshu.tsx](../plugins/workbench-brand/src/client/studios/restored/xiaohongshu.tsx)。11、12 共用字段：`workMode=advanced/wizard`（灵感/复刻）、`mode=article/image_text`、`topic, audience, goal, expressionStyle, length, voiceTone, imageCount, creativeRequirements, referenceText, hardCheck, autoTags, authorized, extraParams`、产品和人设 `RefId/Text`、`materialRefIds/materialText`、当前 `title/content`。复刻须有真实参考和授权，不能只留一个永远为 false 的状态字段。
- **动作：**接通「AI 现场策划 3 个高赞切入点」`angles`，返回 3 个不同的 `{id,angle,reason}`，用户选中才写主题；`outline` 从参考中提炼结构，确认后 `compose`；灵感模式可直接成稿。`rewrite` 基于当前正文和具体要求；`illustrate` 只配图。`hardCheck` 打开时列出可核对的风险项，不能伪称平台审核已通过。
- **回填与验收：**返回 `{title,summary,content,tags,imageBriefs:[{slotId,brief}]}`。`autoTags=false` 保留人工标签。图文数量 1–9，默认 4；首版明确标注总张数含封面，余图进画廊，纯文章不自动生图。只配图前后正文一致，封面和内图不串；切换模式不丢原稿。

### 12 公众号工坊 · `wechat-article`

- **位置：**[restored/wechat-article.tsx](../plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx)。复用 11 的资料与阶段，另带 `articleTemplate=clean/editorial/warm` 的文风/结构约束。`themeKey, device, layoutView` 为本地排版偏好，不触发生成、不进入写作指令。
- **动作与输出：**`angles / outline / compose / rewrite / illustrate` 分别接切入点、复刻大纲、成稿、智能改写、仅生成配图。输出 `{title,lead,sections:[{id,heading,body}],closing,imageBriefs:[{slotId,sectionId,brief}]}`，按稳定段落 ID 映射到现有 `title/content` 编辑器；长文保留段落边界。只渲染安全文本或受控排版，不注入模型 HTML。
- **验收：**文章模式不自动生图；图文数量 1–9，默认 3，明确封面和段落位置。切换主题、设备或排版前后原文和调用计数不变；段落已被删改时迟到的图待用户分配。复制与导出基于用户采用的版本，不发布。

### 13 朋友圈运营 · `moments`

- **位置：**[restored/moments.tsx](../plugins/workbench-brand/src/client/studios/restored/moments.tsx) 的配置表单、`handleHandoff`、日历、调整意见和文案区。区分几个目前共用 generate 的入口。输入本地时区和周一到周日范围、`activeDate, mode=daily/theme, activityName`、产品/人设、`goal, splitByDay, perWeek, perDay[7], businessPurpose, coreTasks`。主题活动需名称；按周 1–28 条或按天 0–4 条，按天总数不能为零。
- **动作与输出：**`plan` → `{items:[{id,date,publishOrder,contentDirection,topic,captureSuggestion}]}`；检查日期在目标周内、每日顺序唯一、总数和每天分布符合选择。`revisePlan` 带当前计划与非空 `revisionText`，保留锁定日。本人确认计划后才 `writeCopies` → `{copyItems:[{planItemId,body}]}`；`rewriteCopy` 只改一条。拍摄建议是文字，不默认出图。
- **验收：**用跨月周、周三 0 条、周五 2 条测试日历；改计划使受影响文案标过期，其他手改不动。切周后历史按原周可找，拒绝越界日期和重复顺序。确认排期不等于授权发布，不创建系统定时任务。

### 补充卡：可选爆款文案 · `copy`

- [RestoredCopyStudio](../plugins/workbench-brand/src/client/studios/restored/copy-studio.tsx) 是独立页面，不是标题页别名。按侧栏现有可选状态验证，不擅自设为常驻。用 `handleGenerate` 提交 `topic / sellingPoints / audience / platform / style / extra`，空主题阻止提交；平台和风格需传有效选项，不能只保留在预览字符串里。
- `generate` 返回可编辑 `body` 与可选 `facts / suggestions`。沿用预览、复制、`saveVersion` 和恢复，保留平台、风格、补充要求及对应原会话。试同主题切换两个平台后分别恢复，不能串稿。仅交接不发送，未知页不得命中此配方。

## 8. 验证、证据与交接

### 8.1 先离线后真实

施工时使用仓库要求的 Node 版本、临时 HOME/DSH_HOME、独立业务根和虚构素材，先在修改前留基线，再在修改后复跑。以下为**未来实施命令**，不是本次文档工作的测试报告。仓库根逐条执行，Windows 直接列出文件避免花括号展开差异。

```sh
node scripts/generate-team-presets.mjs --check
node --test tests/local/workbench-stage3/presets.test.mjs
npm run typecheck
node plugins/workbench-brand/scripts/build-client.mjs
node plugins/workbench-business/scripts/build.mjs
node --test tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs tests/local/rework/studios-browser.test.mjs
node --test tests/local/rework/chat-contract.test.mjs tests/local/rework/chat-state.test.mjs
node --test tests/local/workbench-business/business-host.test.mjs tests/local/workbench-stage3/bind-probe.test.mjs
```

`npm run typecheck` 覆盖本地配置和 views，不代表品牌 TSX 已通过完整检查；补品牌构建、页面打包、类型检查范围说明与真实路由浏览器测试。若动记忆或知识库，按其 README 加各自构建/测试。品牌和业务插件各自重建，确认隔离目标 Host 实际加载新包，刷新该工作台 URL 验证，不把另开的独立预览站当成果。只审阅本次应有的差异，不覆盖并行产物。

### 8.2 必加自动测试（用合成原生帧，不走真实服务）

| 测试组（先扩已有测试，路径仅为缺项建议） | 最低覆盖 |
|---|---|
| 页面与配方差集 | 从已加载路由和动作枚举取样，不手填固定 13 作为全部集合。覆盖 `copy` 可选、两对旧别名、同页文图分流、缺失/同名 Skill、目录可见但未加载、加载失败、调用成功却无有效产物。强制 Skill 失败不走普通生成 |
| 预设和主控台 | 复用 `workbench-stage3` 测例，逐行覆盖 §3.6，比较无 @、纯文本 @、点击成员、显式架构四组请求与投影。用假投影的用例只能证明 UI；另留不替换回执的隔离对照 |
| `tests/local/rework/studio-actions.test.mjs` | 13 个真实 pageId 和每个动作正反例；空值/长度/数组/布尔/数量；错误页、错误目标、重复 ID、打乱顺序、代码围栏、截断 JSON、恶意 HTML、事实与建议分离；所有局部动作只改一个目标。 |
| `tests/local/rework/studio-runtime.test.mjs` | 双击、回车、跨标签重复、切页、超时 2 次后成功、审批暂停、断线跨页补齐、重放和倒序、受理回包丢失、右栏追问、取消竞争、无正文、事件缺失、保存失败。断言 create/prompt 次数；恢复、开栏、改排版均为 0 次新增提交。 |
| `tests/local/rework/studio-images.test.mjs` | 同会话上传回执、参考顺序、大小越界、工具不可用、只有输入图、错误工具/轮次、成功无附件、假 URL、坏 MIME、乱序多图、缺图重做、图片失效、刷新读回；关闭记忆功能仍可取图。 |
| `tests/local/workbench-business/studios-host.test.mjs` | 先跑现有面板服务；仅新增前缀时扩展注册/回滚/卸载断言。错误 Origin、匿名、guest、跨项目和空间、未知方法、query、64 KiB 边界、幂等冲突、CAS、并发写、损坏和重启、分页、归档删除、版本兼容。不得放宽既有权限。 |
| `tests/local/rework/studio-browser.test.mjs` | 从 `no996.studio.<pageId>` 对每页点真实主按钮，不只测未挂载旧组件。检查关闭态自动开一次、原生工厂目标、顶栏同目标、关闭不取消、无绑定不建主管、挂载失败能精确跳转、回到表单仍有稿。检查 390/860/1440 宽度、明暗主题、键盘焦点、长文本、滚动与窄屏，不新增聊天外壳。 |
| 记忆/知识库联调用例 | 候选与正式分离、本人拒绝/接受/重复点击、冲突保留双方、`injectOn` 关闭、不自动提取未确认事实、产品 hash 冲突、库切换、未选材料不发送、历史删除不删正式内容。 |

参考 [原生探针](../tests/local/workbench-m2-probe/probe-host.mjs) 的隔离方式。测试替身只能放测试代码，不能在生产挂载模拟模型。对每个生成入口同时断言「未配置时无提交」和「恢复配置后可用」。

### 8.3 前次构建实测记录与下一轮真机验收

**历史基线（2026-12-20，开发工作树，非个人空间）：** 使用 `startWorkbenchService`、隔离 HOME/空间、自动注入的本地模型配置、无头 Chrome 和合成通勤杯需求。通过同源官方接口观测，不直连厂商。执行后关闭临时服务并清理测试数据。对照的是测试时的构建；之后仍在改动的源码与新包必须再跑一次。

| 实验 | 已验证 | 尚不能证明 |
|---|---|---|
| 挂载核对 | 对 17 个配方 ID 逐一派发现有 `no996:open-business-page` 事件，17/17 均被接收且出现一个匹配的可见 restored 根节点。旧 `product-position`、`template-posters` 均未被接收。开页未触发 prompt 或初始化 | 这是路由级浏览器测试，不是已逐个点击侧栏和所有生成按钮 |
| 文本模型 | 在 `no996-text` 会话选定 SubQ，经现有 `buildStudioPrompt` 构造标题请求，走官方 `session/prompt → wait → events`，accepted、`turn/end=completed`、有助手正文。将数量 5 直接提供给旧编译器时，实得 **8 个非空行**；旧 `outputHint` 仍要求 6–10 条 | 请求成功不等于满足 5 条，非空行也不等于有效标题。此实验绕过页面和桥，未证明自动开栏、结构化回填与历史 |
| @ 与团队 | §3.5 已验证真实工作群发送及另一个空根的快速初始化。前者 1 成员、0 共享任务，后者 1 成员、1 共享任务且投影完成 | 子会话事件读取遇忙，未核正文或 Skill；没有实测完整交付、图文协作、独立审核、图片工具、个人资料或正式记忆写入 |

**下一轮按下列顺序验收：**

1. 先按 §3.3 复用指定模型从真实标题页点一次，确认无旧 6–10 条提示，精确返回所选数量。另对照工作群和显式架构，检查请求、投影与真实终态。图片工具、可上传素材、数量与费用另确认后才测一张产品图。检查原生会话列表有新会话、右栏真实流式输出与工具过程、无需二次发送、结果可追溯到原轮次。
2. **两条样板均执行复核闭环：**用户选择提交版本 → 核对 [现有协作复核合约](../server/business/collaboration.ts) 的交付身份、授权及来源要求 → 独立审核者查看文字或真实图 → 提交具体退回理由 → 用户点重做生成关联新版本 → 再审。若现有合约只接受特定交付对象，先经批准补业务映射，禁止伪造团队、成员、deliveryId 或通过状态。审核不等于入库、记忆确认或发布。
3. 再按 01–13 卡片、可选文案及当时新增的范围内动作逐项验证。必须有一轮长于旧超时窗口、一次收起/换页、一次刷新续接、一次主动取消、一次缺图恢复、一次手改冲突、一次模型不可用；不为造故障额外消费，无法安全触发的分支保留模拟标识。真实费用或权限异常立即停受影响项。
4. 每项记录：`页码 / action / 构建版本 / 模拟或真实 / 预设与实际模型 / Skill 或业务版本 / 目标、工具和任务数 / 脱敏 run、session、turn 与终态证据 / 成功图位数 / 是否自动开栏 / 回填与刷新 / 复核或入库状态 / 未测原因`。证据不含个人素材、完整原文、凭据或本机路径。AI 运行要有原会话和历史回读证据，纯手写要证明零模型调用；只有页面截图不够。

### 8.4 完成定义与回退

- [ ] §2.1 最终挂载清单逐动作签收：13 张主卡、可选文案及后续新增的范围内动作无漏项；每项都有可验证 Skill 或具体业务逻辑，纯本地与阻塞有明确原因；普通生成点击一次一个独立会话，旧草稿交接不发送。
- [ ] 总控台选计划、@、直聊、显式按架构派工各自符合 §3.6；架构、目标、任务和实际成果有可追溯证据；无额外模型客户端、发送器或任务调度器。
- [ ] 右栏准确展示本次会话，关闭不停止，刷新不重发；所有阶段都有可理解的状态、错误原因和下一步。
- [ ] 各页面无过时页脚、空白分隔线或静态保存承诺。手写不发送也能恢复；AI 原话与手改版分别读回；清测试站点缓存、重启 Host 后仍可定位；补写业务记录时模型请求增量为 0。
- [ ] 文本按字段回填；图片可核验、可重开、可局部重做；用户手改和旧版本不丢。历史、知识库、正式记忆职责分明，跨空间不可见。
- [ ] §9 逐条留证。人设手写与右栏改稿均能落到指定的知识库原件；记忆拒绝、私有不自动召回和来源更新均有反例。实际面板都有可用历史；只有参数或作品索引不能签收原图。失败重试只处理失败步骤。
- [ ] 新模型只改配置与能力适配，不改 13 份页面；没有静默切换、密钥下发、自动发布或未经确认的正式人设写入。
- [ ] 每个动作按能力和页面独立开关。发现错会话、重复提交、错图或隐私问题，立即停用受影响的生成入口，保留原生查看、历史和显式草稿功能；正在运行的任务继续按原绑定对账，不批量取消、删除或重发。
- [ ] 汇报已通过、未通过、仅模拟、未获授权四类结果，并注明下一条可执行步骤。未完成真实验收的页面，不标为已交付。

## 9. 保存、复用与界面专项验收

### 9.1 先复跑存储基线，再做页面联调

2026-12-20 在本仓库以配套 Node、临时测试数据复跑以下六组 **31/31 通过**。这些是现有服务与适配契约的测试：Brain 提案/冲突/历史、引擎与知识来源、进程内桥、文档写读、会话绑定、已有图片读取。其中引擎有替身提供方，知识库测试加载已有 Host 包并使用隔离测试夹具。**未证明**创作页已能保存人设、跨项目自动检索已隔离、实际出图已转存或新 UI 已通过。不要把旧构建通过当成新改动通过。

```sh
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/brain/brain-service.test.ts tests/local/memory-engine/auto-knowledge.test.ts tests/local/workbench-knowledge/bridge-service.test.mjs tests/local/workbench-knowledge/host-http-docs.test.mjs tests/local/workbench-knowledge/host-session-binding.test.mjs tests/local/workbench-knowledge/host-raw-image.test.mjs
```

实施时先复用 [知识库桥测试](../tests/local/workbench-knowledge/bridge-service.test.mjs)、[自动记忆与来源测试](../tests/local/memory-engine/auto-knowledge.test.ts)、[正式记忆服务测试](../tests/local/brain/brain-service.test.ts) 和现有浏览器夹具。每条用例先写失败断言，再接最少代码；分别跑纯函数、临时真实 Host、最终工作台浏览器。浏览器从实际导航进入，不能只发开页事件或手调 RPC。测试用两份隔离 HOME 和空白临时库，预置项目甲乙及同名产品，甲容量 350 mL、乙 500 mL，分别放不同的合成来源标记；另设未勾选资料和一个同名角色。不要操作个人知识库、记忆、原生会话或浏览器数据。

### 9.2 按步骤验收用户旅程

| 编号 | 操作顺序 | 必须看到的结果及反例 |
|---|---|---|
| A01 手写建档 | 新建本人账号「通勤杯观察员」→ 不调用模型，填写定位、受众、语气 → 暂存 → 刷新 → 保存人设 → 修改建议目录后确认 → 从知识库打开 | 暂存后只有工作稿；确认后只有一份档案，目录和正文正确，刷新后选择器可见，记忆提案与模型请求均为 0。按取消一次验证不写库 |
| A02 对话改稿 | 合成问卷 → AI 分析 → 选 B + warm → 在右侧要求只改简介 → 手改红线 → 收起再打开 → 选本轮 → 采用简介 → 撤销再采用 | 右栏是同一会话；展开无发送，续聊只发一次，采用没有新 prompt；仅简介变化，红线与其他字段不丢。途中切另一张卡、并发改简介、晚回、无结构化文本各测一次 |
| A03 更新与另存 | 原卡更新 → 在阅读器另改一段 → 用旧页面再更新 → 查看冲突 → 另存副本 → 移动副本 → 只改下次建议目录 | 原卡外部改动未丢；两卡 ID 不同，移动后选择器指向新位置，旧历史不指向错误副本；修改建议位置不移动任何文件 |
| A04 档案和记忆 | 保存项目品牌卡 → 仅提「禁用绝对化承诺」→ 先拒绝 → 到标题页手选该卡 → 再按新意图提案并接受，重复点击 → 重启 | 拒绝后档案可选、记忆无新增；接受后只有一条有效目标记忆，可查版本与绑定。私有条目不自动携带；只测明确授权、条件匹配的合成可召回条目时才要求 `carried` 证据。角色不进本人档案 |
| A05 跨页使用 | 01 → 08 生成标题 → 11 用相同人设写正文 → 新会话取消人设再做对照；另跑 02 → 03 → 06 | 选中字段只出现一次；未选原问卷和资料标记不出现。产品规格来自对应母文档，改成新版本后旧稿保留旧来源，下次使用提示重核 |
| A06 项目隔离 | 相同问题在甲、乙、未绑项目、第二空间分别执行；让记忆绑定与知识库项目故意不一致；再测同一会话下一轮 | 查真实绑定、出站选段、检索候选、实际携带与原会话；甲没有乙 500 mL 标记，反向相同。未绑不读上次项目；绑定不一致先处理，不以模型没说出泄漏内容判通过 |
| A07 来源失效 | 从知识库外部改文档、改名、归档、软删、断开、换库同路径 → 重新引用 → 本人核对并恢复 | 找不到或 hash 不同先标待复核，不拿旧短摘记兜底。另一库同路径不得自动关联；没有本人确认不恢复，不偷偷改独立正式记忆 |
| A08 双插件开关 | 知识库和记忆都开、只开其一、都关；测试全局与会话归集开关四种组合、成功轮/失败轮、暂停本轮/下一轮 | 不依赖外部资料的手写、历史和已授权生成能独立工作。仅两开关均开、库可写且满足归集条件的完成轮可有一份待确认摘录；暂停当轮无召回、短摘记、归集。不能因插件缺失自动启用、换根或改设置 |
| A09 部分失败 | 模拟原件已写但回包丢失、关联失败、记忆失败、库只读、同名、内容超限、重复点击；依提示恢复 | 分别显示草稿、知识库、记忆状态；重试不重复新建原件、不重新生成、不截断。关闭后可从历史找到待处理项，不永久显示「保存中」 |
| A10 每页历史 | 按 §5.5 逐页：手写不点保存，待暂存后重开 → 显式保存 → 可用的生成动作 → 手改一项 → 失败或取消 → 切页 → 刷新 → 重启 Host → 清临时浏览器缓存重开 → 恢复副本 → 归档 | 从原会话核对原话，从业务记录核对手改值、顺序、状态与来源；无自动重发。空页、加载失败、31 条、旧键、同名稿、切空间晚到回包分别断言。脚本两模式、朋友圈日期不串，历史删除不删原件 |
| A11 电商出图 | 03 不点保存草稿直接完成 → 关页再开历史 → 查看原图 → 06 生成多屏、仅重做缺图位 → 只收录选中的图 → 在测试中断开原会话读权限 | 有真实附件才计成功；只存索引时明确无法独立读图，实存后知识库仍可独立打开，原图内容和次序匹配。无真实生图授权只做合成附件和缺图分支，标明真机生图未测 |
| A12 交付分离 | 收录成稿或图片 → 看项目当前交付 → 人工选定项目文件 → 回读 → 删除某次历史 | 收录不替换交付；人工指定后才更新。未发布、未自动发送、未发生额外模型调用；删除历史不影响交付文档 |

### 9.3 在原设计上扩展，浏览器逐项验收

1. 先在实际构建记录 01、03、06、08、13 的原页头、操作区、空态、历史、窄屏和右栏占宽；其他页面至少留实际入口基线。实现后同尺寸同主题对照。保留页面名称、导航、原有手工编辑和返回路径。位置可随上下文调整：生成放输入完成处，局部改稿靠目标，保存跟随档案或编辑器，收录跟随结果，历史在原页签。不要把人设保存挪到电商页面，不新建全局大面板。
2. 按 [UI 规范](ui-guidelines.md) 用已有 `PageHeader`、页签、真实恢复页共用控件、按钮、选择器、确认弹层和主题令牌。已有「创作 / 历史」就地扩展，勿叠第二顶栏。桌面沿用 64px 页头；≤960px 允许折行，≤700px 单列、留白 12px，列表与详情可返回。强调整个页面只有一个当前主要动作，不用一排同级按钮挤掉标题。目录和记忆预览按需展开，不新增常驻栏。
3. 浏览器至少跑 1440、1024、960、700、390 px，浅色/深色，右栏开/关、长中文名、长标题、多图、空列表、慢请求、断网、冲突、只读；检查实际可用内容宽度而非只改浏览器外框。右栏打开不遮主按钮、不挤出横向滚动；窄屏折成单视图后能返回原字段和滚动位置。原会话、原件和历史往返不丢未保存编辑、不抢焦点。
4. 用键盘完成新建、打开右栏、选择模块、采用、变更目录、保存、拒绝提案和历史恢复；Tab 次序、Esc 只关最上层、焦点归还触发点、输入法选词回车不触发生成。点击目标至少 30px，图标有可读名称，状态不只靠颜色；减少动效、禁用原因、超限、失败重试可见。检查控制台异常、重复监听、卸载再启用后的重复入口和重复提交。
5. 每页留一行验收记录：`构建标识｜pageId/动作｜原位置→最终位置｜手写/AI｜运行与版本｜历史重开｜入库位置与回读｜记忆决定/携带证据｜窄屏/主题/右栏｜结果与阻塞`。用合成数据截图 + 脱敏请求计数/服务读回共同证明。位置改过要说明缘由；不适用写理由，不以「页面正常」替代。发现错存、串项目、重复生成或越权立即关闭对应写入或执行能力，保留只读查看和用户草稿，先加回归用例再修。

### 9.4 历史面板专项：以下步骤并入 A10 逐页验收

| 用例 | 从真实页面操作 | 通过条件 |
|---|---|---|
| H1 两种入口 | 人设下拉选「历史」，公众号分段点「历史」；带着未保存修改切回、缩窄再展开 | 每页只有一套可用切换，显示本页历史而非全局聊天；模式、原稿、滚动位置保留，没有新会话或模型请求 |
| H2 同名记录 | 同页同题生成两次，另开无关对话；回历史先展开较早记录再点「继续对话」 | 展开只读旧结果；点击后右栏目标等于第一条原始 `sessionId`，不等于第二次或当前主会话。来回切换不串稿，不新增会话或 prompt |
| H3 引用旧版 | 08 只选第 3 条或 12 只选第 2 节；原输入框已有草稿，依次测试取消、追加、重复点击、手动发送 | 取消不改输入，追加只含所选版本一份，发送前新增 prompt 为 0，亲自发送后原会话增加 1 轮。复制降级单列，不签成自动引用通过 |
| H4 回填与保留 | 先不采用，刷新查看旧记录；再选新回复采用，重开旧版和新版；并发手改同一字段 | 未采用不改稿；采用生成一版且只改目标，旧版仍能看并能引用，冲突不覆盖。历史条数不按消息片段增长 |
| H5 图片与缺失 | 03/06 选第 2 图或重做后的图位，核对源会话和附件；另测缺图、无会话、已删除、无权、快速切换记录 | 打开正确来源，只引用所选真图；失败明确、可按权限恢复或重试，不误发给别的会话、不自动上传/重画。无生图许可用合成附件并标明边界 |

每页在 §9.3 的验收行补「入口形式、所选结果、来源会话匹配、引用方式、打开/引用/发送的请求增量、旧版可重开」。没有 AI 动作的页面只验适用分支，不为凑通过创建假会话。

### 9.5 原计划最终核对：12 项需求逐项签收

**计划核对结论：12 项均有施工位置和验收办法。** 本次补齐了两件原先不够明确的事：不再显示与实际接入矛盾的常驻页脚；不点「保存」时，已发送的内容和没发过的手稿也各有恢复路径。下表最后一列是现有证据及剩余工作，不能把计划覆盖率当成交付率。

| 编号与需求 | 施工位置与通过条件 | 现有证据与待验项 |
|---|---|---|
| R01 跟随最新页面，不覆盖并行改版 | P0、P7，§2.1、§3.4、§7：从实际入口逐动作核对 13 张主卡、文案和其余 3 页，核对所加载的包 | 17 个分支已登记并可渲染；最后交付时仍须复查新增动作、真实侧栏入口与包版本 |
| R02 先验已有后端和 AI 接入 | P1，§2.2、§4、§8.2：从真实表单验证参数、取消与回填；已有接口能用就复用 | 旧包有参数及字段复现，不能推定新包仍失败；需从现用按钮复跑 |
| R03 模型、预设和每个动作的 Skill | §3.1–3.4：核对实际模型、4 个业务预设与 5 岗位的区别；每个动作有 Skill 证据或明确业务逻辑 | 旧配方未指定 Skill；已有授权模型文本回包，但数量不合格。仍须逐动作核对实际输入和结果 |
| R04 总控台、工作群与 @ 派工 | P2T，§3.5–3.6：直聊、主管自主派工、按选定架构执行分别验收，查目标、任务及交付 | 旧包的文字 @ 与显式初始化是两次不同实验；需验证所选架构经真实入口传递并执行 |
| R05 一次生成、官方右栏、原会话续聊 | P2，§4、§8.3：生成一次只发一轮，右侧展示真实过程；收起、刷新不重发，普通续聊仍由本人发送 | 官方文本链路有基线；页面点击、自动开栏、完整结果、长任务与中断恢复待连测 |
| R06 所有页面清掉过时说明 | §7、§9.3：创作、历史、预览和子模式无旧页脚；保留真实报错、未保存提醒和操作 | 已删除旧页脚并构建，宽窄屏离线检查见下；最终工作台刷新及所有子模式仍需复查 |
| R07 对话和业务稿可分别找回 | P1S，§5.1.1、A09–A10：无会话手写、生成、改稿、冲突、掉线、重启和清缓存均查原值；失败重试不再发模型请求 | 官方记录不能还原未发送的手改。现有浏览器历史不能代签；待用业务存储写入并独立回读 |
| R08 每页历史、引用单项、采用新版 | P2H，§5.7、H1–H5：旧结果 → 原会话 → 仅引用选中项 → 本人发送 → 采用；同名记录不串 | 16 页可进入历史视图，不等于能回放；朋友圈补入口，标题、脚本等核验数据源，逐页查请求增量 |
| R09 本人手写或问卷建档，右侧局部改稿 | P1D、P4，§5.4、A01–A04：手写零模型、问卷两组各三选一、五模块单项采用与撤销；自选目录、更新和另存 | 需要从页面写入并读回本人档案，再从标题页选用；不能以生成回答代替建档 |
| R10 产品、知识库、MyBrain 分工 | §5.2–5.6、A04–A09、A12：验证母资料、跨页引用、项目隔离、显式记忆、私有排除、双开关、失效恢复与交付分离 | §9.1 有独立服务回归；仍需查页面实际携带内容及检索项目边界，不能用服务测试代替 |
| R11 图文、脚本、运营及电商局部重做 | P3–P6，§5.8、§6–7、A05、A11：文字按条、段、日期核验；图片按图位查附件，缺图只补该位；区分索引与原图 | 文本样板需在真实页面达到指定数量；实际上传、生图、费用另批。脚本只交付文字，不自动发布 |
| R12 原设计、异常回退和最终交付 | P7，§8.3–8.4、§9.3：主题、窄屏、键盘、权限、复核退回和版本恢复；逐项列实测、模拟、失败及未授权 | 当前只有局部 UI 与此前隔离验证；未跑完的宽度、实际右栏、授权分支和故障场景不得签收 |

**本次页脚验证（2026-12-20）：**[渲染回归](../tests/local/rework/restored-studios.test.mjs) 遍历 17 页，有、无对话交接能力共 34 个初始状态。离线 Chrome 加载实际 `StudioHost` 组件，在 1440 和 390 px 分别打开 17 页，并进入 16 个可用历史视图（窄屏含 6 个下拉入口），无旧页脚、意外交接或页面异常。朋友圈未找到历史切换，列入 R08。该实验不连接运行中的个人工作台，也不验证数据库。修改前后同一条旧约束均失败：测试禁止浏览器存储，而[共享历史](../plugins/workbench-brand/src/client/studios/restored/shared/history.tsx) 仍读写 `localStorage`。P1S 接入业务读写后复跑，不能靠删除约束或隐藏提示验收。

## 10. 直接交给实施 AI 的开工提示词

```text
现在开始实施，不要只给我另一份计划。先读 AGENTS.md、路线图和 UI 规范，完整读 docs/studio-ai-integration-plan.md，按 §1 从首个未完成批次施工，§5、§7 和 §9 必须一起执行。先确认当前分支、并行改动、实际加载的工作台及最后挂载组件，列出每个动作现状；继续做可执行的代码和测试，不要等我逐步催。

沿用已接入的官方对话，先用最新构建复测提交参数与表单，查现有后端，只修仍存在的缺口。先做 P1S：按 §5.1.1 从原会话找回原话，从业务存储找回手稿、修改和采用版。用清缓存、重启、断线补写证明不丢稿、不重发。全页不恢复旧页脚，也不预告未证实的保存结果。

跑通手写人设→保存到用户可调整的知识库目录→原件读回→标题页手选，随后接右侧官方对话只改一个字段、差异采用、版本撤销与可选 MyBrain 审核。不要把保存草稿、保存档案、长期记忆、归集和交付混为一件事。检验同名项目隔离、私有记忆、旧来源失效及双插件降级。最后按 §9.5 逐项报告 12 项需求的实测证据和缺口。

按 §5.7、§9.4 在各页原「创作 / 历史」入口补齐历史面板，先做最简单的「看当时结果 → 继续原对话 → 引用指定项 → 本人发送 → 采用为新版」。不自动发送，不用最近会话兜底，不覆盖当前稿。电商图要能从历史重开原图、定位缺图、只重做指定图位。区分参数、索引、真实附件与知识库实存。按顺序继续总控台派工、各页动作和验收。原生聊天、发送链、知识库、记忆和业务服务优先复用。不要另造聊天、调度、产品库或存储系统；不要覆盖并行改动。

使用隔离环境与合成数据。按 §3.3 使用已授权开发模型，不读取或打印凭据，不静默切模型。私人环境、额外费用、外部上传、真实生图、迁移、入口切换、发布等须另获明确许可；只暂停缺许可的分支。每批执行相关回归和实际浏览器验收，交代改动、证据、失败用例、未测原因、下一步。不得用模拟或接口成功代签真实页面。未经要求不提交、不推送。
```
