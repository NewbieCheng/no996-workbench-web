# 创作面板与总控台接入真实 AI：逐动作实施与验收计划

**交付目标：**用户在原页面填好资料，点一次「生成」，工作台就在当前空间新建一个官方 DSH 会话并提交任务，右侧自动展示这个会话。用户能看到实际回复、工具执行和需要自己处理的确认；可以收起右栏、换页、刷新再回来。结果回到原来的卡片、表格、编辑器或图片位，历史可以重新打开原对话、恢复版本、局部重做。人设只有经本人确认后才成为正式记忆。

**保存后的目标：**用户在「人设账号卡」自己定位、手写或在右侧请 AI 改稿，选定内容后点「保存人设」就能在知识库找到可编辑的档案，回到标题、脚本等页也能主动选用。想让 AI 长期记住某条规则，再单独确认。电商出图即使没有另存到知识库，也能在原创作页查到生成过程和可用原图。用户能看清保存在哪里、哪个版本、能否用于下一次创作。

**实施依据：**页面还在改。以交接时目标工作台最后实际加载的组件和动作作为范围，截图只用于识别业务。当前 13 张主卡另加一个可选文案页；全量登记 17 个挂载分支。先验证已有后端，再补缺口。本文是施工计划，§3.3、§3.5、§8.3 和 §9.1 区分已测范围与未完成项，不表示页面已交付。交接先看 §1，数据去向看 §5.4–5.8，按 §7 实现、§8–9 签收，§10 可直接复制开工。

**先处理三个断点：**① 页面把 `{signal, timeoutMs}` 交给当成 `AbortSignal` 使用的桥，且表单层级不一致；② 4 个业务预设可用，但 17 份页面配方都没有指定 Skill；③ 主对话的文字 @ 能引发主管自主派工，但所选架构没有随这次请求提交。先修执行契约、动作配方和团队入口，再逐页打通。不要重做 UI、聊天、模型设置或调度系统。

**授权：**开发联调已允许持续使用指定的 SubQ 免费模型和合成数据（§3.3），无需反复申请同一范围。仅文字、图片输入和输出；视频脚本与直播脚本是文字。其他模型、真实用户素材、外部上传、生图订阅、费用、个人环境、迁移、切入口和发布分别确认。录音、转写、配音、数字人、视频制作、定时发送及平台发布不在本期。

## 1. 给接手 AI 的执行顺序

先读 [开工规则](../AGENTS.md)、[路线图 09](super-workbench-plan.md#roadmap)、[UI 规范](ui-guidelines.md) 和 [创作页说明](../plugins/workbench-brand/src/client/studios/README.md)。按下面的批次实施，**不要先改 13 份按钮再补执行链路**。第 7 节按截图顺序编号，不代表施工顺序。

| 批次 | 具体工作 | 完成后必须能证明 |
|---|---|---|
| - [ ] P0 交接复核 | 按 §2.1 校对页面与包、按 §2.2 查现有服务；逐动作标明 Skill、业务逻辑、纯本地或阻塞 | 实际入口无漏项，无漂移到旧组件；保留已有测试基线与并行改动 |
| - [ ] P1 公共契约 | 先给 §2 两个复现写失败测试；修唯一适配器、字段和状态；按 §3.4 扩现有配方，按 §5 验证稿件与运行恢复 | 从实际调用方送入的字段不丢；同一次点击只能取得一次发送权；另一空间不可见 |
| - [ ] P1D 保存与引用样板 | 按 §5.4–5.8 先做 01 **纯手写**建档、改名、指定目录、读回、跨页选择及 03 空历史/有记录；按 §9 在临时库测双插件边界 | 不开模型也能保存人设、查到原件；拒绝记忆后仍能引用原件；项目乙的同名资料不混入项目甲 |
| - [ ] P2 文字样板 | 08 爆款标题从实际按钮贯通原生会话、右栏、事件回放、候选、历史、改写；对照 §8.3 旧配方的数量偏差 | 合成事件和指定模型分别跑「点一次 → 新会话 → 右栏 → 5 条 → 选中改 1 条 → 刷新还原」；不手动点聊天发送 |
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

**P1 先复现再改：**用合成 `product-hub` 输入，禁用网络，直接调用当前 `bridge.adapter.submit(input,{signal,timeoutMs:60000})`，已复现 `TypeError: externalSignal?.addEventListener is not a function`。`types.ts` 与页面传 options，桥却按裸信号读取。另把唯一标记分置 `form.topic / form.productText / form.params`，单调 `buildStudioPrompt`，三处标记均未进入提示词。它读顶层而页面传 `form`，局部目标还存在 `targetText / targetItem.text / items + targetItemId` 差异。两个断点独立，修信号不代表内容正确。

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
- 为创作页增加精确解析：`activePanelId` 去掉 `no996.studio.` 前缀后与 `spaceId + projectId + pageId + 当前查看的 runId` 查绑定。主按钮、进度条「查看过程」、顶栏切换、历史「打开原对话」共享同一解析器。**无绑定时只提示尚未生成**，不调用无目标 `open()`，不扫描旧缓存或创建主管。单独「新建普通对话」是另一意图，不能改写运行绑定。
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

每页都执行四件事：① 找到**真实渲染分支**的主按钮、次按钮、回车提交和局部动作，统一防双击；② 把现有表单状态映射为结构化字段而不是解析交接文案；③ 映射结果到现有可编辑控件和历史；④ 清理仅已接通动作的「未接入、仅占位、不会生成」提示，断开时显示真实原因。下面的短动作名均为拟新增内部契约，不是 RPC。

### 01 人设账号卡 · `persona`

- **位置：**[restored/persona.tsx](../plugins/workbench-brand/src/client/studios/restored/persona.tsx)，`goToStep`、问卷提交、`MODULE_DEFS`、方案选择、`saveModule/saveGlobalEdit`、历史视图。保留简易 3 步和高级 4 步；简易先校验行业+职业身份，再校验主要业务+目标客户，最终提交复核所有必填项。
- **输入：**`mode, injectOn, publicName, industry, role, occupation, primaryBusiness, targetClients, audiences, clientPainPoints, clientSituations, desiredImage, paidStatus, products, delivery, accountGoals, workExperience, education, strengths, cases, methods, competitors, differentiation, platforms, keyword1..3, contentThemes, personaRedlines, contentRedlines, styleRedlines, taboos, additionalInfo` 及显式来源。`phase / selectedPositioning / selectedPackaging` 归工作稿，重做时才传必要选择。
- **动作与输出：**`analyze` → `{advantages, audience, positionings:[{id,fields}], packagings:[{id,fields}], redlines}`。定位恰好 A 专业权威、B 垂直细分、C 实战差异化；包装恰好 `professional / warm / differentiated`。按 `ADVANTAGE_FIELDS / AUDIENCE_FIELDS / POSITIONING_FIELDS / PACKAGING_FIELDS / REDLINE_FIELDS` 映射，定位含身份、优势、用户、需求、赛道、差异、背书、产品承接、一句话、三标签、记忆点；包装含昵称、简介、置顶主题。没有证据的背书标待补。
- **回填与验收：**`questionnaire → select → profile`。选 1+1 才合成五模块；`rewriteModule` 只改指定模块并保护手改。保存模块只存工作稿；另按 §5.2 写 MyBrain。测试选 B + warm 后改红线，刷新仍为原选择；拒绝提案不出现在正式人设列表，接受后标题页能引用且不重复注入。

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

### 8.3 本轮实测记录与下一轮真机验收

**本轮基线（2026-12-20，开发工作树，非个人空间）：** 使用 `startWorkbenchService`、隔离 HOME/空间、自动注入的本地模型配置、无头 Chrome 和合成通勤杯需求。通过同源官方接口观测，不直连厂商。执行后关闭临时服务并清理测试数据。对照的是测试时的构建；之后仍在改动的源码与新包必须再跑一次。

| 实验 | 已验证 | 尚不能证明 |
|---|---|---|
| 挂载核对 | 对 17 个配方 ID 逐一派发现有 `no996:open-business-page` 事件，17/17 均被接收且出现一个匹配的可见 restored 根节点。旧 `product-position`、`template-posters` 均未被接收。开页未触发 prompt 或初始化 | 这是路由级浏览器测试，不是已逐个点击侧栏和所有生成按钮 |
| 文本模型 | 在 `no996-text` 会话选定 SubQ，经现有 `buildStudioPrompt` 构造标题请求，走官方 `session/prompt → wait → events`，accepted、`turn/end=completed`、有助手正文。将数量 5 直接提供给旧编译器时，实得 **8 个非空行**；旧 `outputHint` 仍要求 6–10 条 | 请求成功不等于满足 5 条，非空行也不等于有效标题。此实验绕过页面和桥，未证明自动开栏、结构化回填与历史 |
| @ 与团队 | §3.5 已验证真实工作群发送及另一个空根的快速初始化。前者 1 成员、0 共享任务，后者 1 成员、1 共享任务且投影完成 | 子会话事件读取遇忙，未核正文或 Skill；没有实测完整交付、图文协作、独立审核、图片工具、个人资料或正式记忆写入 |

**下一轮按下列顺序验收：**

1. 先按 §3.3 复用指定模型从真实标题页点一次，确认无旧 6–10 条提示，精确返回所选数量。另对照工作群和显式架构，检查请求、投影与真实终态。图片工具、可上传素材、数量与费用另确认后才测一张产品图。检查原生会话列表有新会话、右栏真实流式输出与工具过程、无需二次发送、结果可追溯到原轮次。
2. **两条样板均执行复核闭环：**用户选择提交版本 → 核对 [现有协作复核合约](../server/business/collaboration.ts) 的交付身份、授权及来源要求 → 独立审核者查看文字或真实图 → 提交具体退回理由 → 用户点重做生成关联新版本 → 再审。若现有合约只接受特定交付对象，先经批准补业务映射，禁止伪造团队、成员、deliveryId 或通过状态。审核不等于入库、记忆确认或发布。
3. 再按 01–13 卡片逐项验证。必须有一轮长于旧超时窗口、一次收起/换页、一次刷新续接、一次主动取消、一次缺图恢复、一次手改冲突、一次模型不可用；不为造故障额外消费，无法安全触发的分支保留模拟标识。真实费用或权限异常立即停受影响项。
4. 每项记录：`页码 / action / 构建版本 / 模拟或真实 / 预设与实际模型 / 脱敏 run、session、turn 与终态证据 / 成功图位数 / 是否自动开栏 / 回填与刷新 / 复核或入库状态 / 未测原因`。证据不含个人素材、完整原文、凭据或本机路径。每页均要有原会话和历史回读证据，只有页面截图不够。

### 8.4 完成定义与回退

- [ ] §2.1 最终挂载清单逐动作签收：13 张主卡、可选文案及后续新增的范围内动作无漏项；每项都有可验证 Skill 或具体业务逻辑，纯本地与阻塞有明确原因；普通生成点击一次一个独立会话，旧草稿交接不发送。
- [ ] 总控台选计划、@、直聊、显式按架构派工各自符合 §3.6；架构、目标、任务和实际成果有可追溯证据；无额外模型客户端、发送器或任务调度器。
- [ ] 右栏准确展示本次会话，关闭不停止，刷新不重发；所有阶段都有可理解的状态、错误原因和下一步。
- [ ] 文本按字段回填；图片可核验、可重开、可局部重做；用户手改和旧版本不丢。历史、知识库、正式记忆职责分明，跨空间不可见。
- [ ] 新模型只改配置与能力适配，不改 13 份页面；没有静默切换、密钥下发、自动发布或未经确认的正式人设写入。
- [ ] 每个动作按能力和页面独立开关。发现错会话、重复提交、错图或隐私问题，立即停用受影响的生成入口，保留原生查看、历史和显式草稿功能；正在运行的任务继续按原绑定对账，不批量取消、删除或重发。
- [ ] 汇报已通过、未通过、仅模拟、未获授权四类结果，并注明下一条可执行步骤。未完成真实验收的页面，不标为已交付。
