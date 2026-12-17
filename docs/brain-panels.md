# 一套记忆，多个入口｜工作台产品设计

[开发顺序](./development.md) · [执行卡](./brain-tasks.md) · [协议](./brain-spec.md)。本页先定用户看见什么、谁决定更新、每个页面读写什么。现在还是设计，不是功能上线公告。

## 1. 用户不需要理解插件架构

保留侧栏“我的记忆”，打开就是管理中枢。保留“人设与写作记忆”“产品中心”“知识库”“我的项目”这些熟悉的名字。用户在最顺手的地方改，另一处显示同一条记录的最新版本。**不要求把内容手工复制到“我的记忆”，也不新增一套平行的 Mnemon 记忆库。**

```text
我的记忆                         搜索记忆、原话或来源    当前项目 ▾   + 添加
全部记忆     │  林姐 · 朋友圈              │  当前写法                     V3
待确认  1    │  开头不使用“家人们”   生效中 │  先写具体场景，用朋友聊天的语气。
最近更新     │  少用感叹号           待确认 │  适用：林姐 / 朋友圈；公众号不适用
个人与偏好   │                            │  为什么更新 · 查看原话 · 修改
人设与写法   │  产品 A                     │  当前 | 版本 | 证据 | 关联 | 调用
产品与业务   │  售卖价格             待复核 │  V3 本人确认  ← 12 月 11 日纠正
项目与决策   │                            │  V2 样文提炼  ← 12 月 8 日原文
经验与案例   │                            │  V1 手动创建  ← 12 月 1 日输入
自定义目录   │                            │  对比版本      恢复为新版
─────────── │                            │
自动学习     模板管理     插件与连接     数据与备份
```

左列是筛选视图，不是物理目录；中间每个 ID 只显示一次，右侧处理详情。点“待确认”右侧改为**旧内容 → 建议内容 → 依据 → 适用范围 → 接受 / 修改后接受 / 拒绝**。空库给“手写一条、从对话记住、导入已有资料”三个入口，不展示虚构统计。小屏按列表、详情、返回顺序走。

右侧 AI 面板常驻两个轻入口：输入框旁“记忆：林姐 · 朋友圈 · 产品 A”可以查看本轮允许读取什么；回复下“已提供 3 条 · 建议更新 1 条”可直接确认或点开原文。没有读写就不显示数值。切到“本次不使用记忆”时若原会话已有相关上下文，提示新开无记忆会话，保留原草稿；不能假称历史已清空。

## 2. 每个现有页面怎么改

| 本仓实际起点 | 用户保留的操作 | 新职责和明确禁区 |
|---|---|---|
| [我的记忆](../src/features/home/library/LibraryPanel.tsx#L93-L171)、[分组](../src/features/home/library/samples.ts#L9-L14) | 添加、分组、启停、确认/拒绝、更新记录、优秀案例 | M10 接管路由。保留原五组为可选视图，补项目决策、来源、调用和恢复。“停用”即归档，不是删除。P01 加插件控制。 |
| [人设主档](../src/features/persona/ui-reference/PersonaProfilePanel.tsx)、[写作记忆卡](../src/features/persona/ui-reference/WritingMemoryCard.tsx)、[规则类型](../src/features/persona/ui-reference/model.ts#L87-L143) | 人设摘要、手动写法、样文、纠正、原句、差异、逐条确认、历史 | P02。真实人设需创建或绑定 `personaId`；主档、规则、原始样文三者分开。每条规则独立修订，样文只作为获准证据。默认人设只影响后续明确采用它的任务。原页的模拟提取、默认勾选和浏览器内回退不能用作真实结果。 |
| [产品中心](../src/features/product-hub/ProductHubPage.tsx)、[三份母文档](../src/features/product-hub/model.ts#L185-L204) | 基础资料、产品母文档、核心卖点卡、用户洞察卡、修改与确认 | P03。用真实 `productId` 绑定。规格/价格是有有效期的事实，卖点需支撑，用户洞察是推断。三份文档分别引用版本，资料变更标记下游待复核；无证据的功效、旧价或样例图不注入。删除产品关联不级联删证据。 |
| [知识库](../src/features/home/library/LibraryPanel.tsx#L174-L218) | 目录、搜索、新建笔记 | P04。知识库保存“材料原文”，记忆保存“当前采纳的判断”。笔记可被选段提炼，原文始终保留自身版本，未采纳内容不能变成本人观点。演示键 `no996.home.demo.notes.v1` 单独认领。 |
| [我的项目](../src/features/home/library/Projects.tsx) | 项目成果、卖点清单、文案、审核意见 | P04。展示当前项目的决策、里程碑、风险、案例和关联证据。真实项目由中枢创建并选择；示例项目、虚构成员和任务状态不迁入。归档项目后排除默认召回。 |
| [朋友圈](../src/features/moments/ui-reference/views/QuickCreateView.tsx)、[小红书](../src/features/xiaohongshu/ui-reference/XiaohongshuReferencePage.tsx)、[公众号](../src/features/wechat-article/ui-reference/WechatArticleReferencePage.tsx)、[视频/直播脚本](../src/features/script-lab/ui-reference/ScriptLabReferencePage.tsx)、[模板海报](../src/features/template-posters/TemplatePostersPage.tsx) | 已有产品、人设和内容选择体验 | P05 只在朋友圈先接真实“选记忆 → 看依据 → 带到右侧作为草稿”。其余复用同一选择器的设计，逐页另批。预览生成仍是预览，不能拿样张反向喂记忆。 |

### 模板不是目录，更不是权限

用户点“+ 添加”先选空白或模板。推荐内置以下字段预设，允许改名字、隐藏、组合、自定义；切模板只换表单，不改原 ID，不强迫迁目录。底层还保留自由 Markdown。**模板决定怎么填，绑定决定哪里能用，策略决定能否写入或发给模型。**

| 模板键 | 附加字段 | 默认更新方式 |
|---|---|---|
| `profile` / `preference` | 本人事实、偏好、例外、适用任务 | 要确认，禁止由 AI 推断身份 |
| `persona` / `writing_rule` | 人设、平台、写法、反例、参考原句、禁用表达 | 按人设和平台收窄，纠正生成同规则的新候选 |
| `product_fact` | 产品、属性、值、单位、根据、有效期 | 价格/规格需确认，过期提示查证 |
| `selling_point` / `audience_insight` | 产品、证据、适用人群、表达边界、假设 | 引用 `product_fact`；洞察不能替代事实 |
| `knowledge` / `case` / `experience` | 资料或案例、适用条件、做法、结果和反例 | 原文与结论分开；采纳作品后可提建议，不整篇常驻 |
| `decision` / `project_state` | 项目、结论、备选项、变更原因、关联成果 | 决策需确认；可授权短期进度自动更新 |
| `blank` / 自定义 | 标题、正文、可选扩展字段 | 手工保存，保留底层安全规则 |

**身份举例**：`mem_123` 是“某人设在某平台的开头用语规则”；`personaId=p1`、`channel=moments`、`ruleKey=opening` 用于同主题查重，不作为记忆 ID。换名称、换目录不换 ID。新规则只对命中绑定的任务有效，未选人设时不能随意抽一个“默认老板”。模板版本变更只影响新表单，已有条目经差异预览再迁移。

## 3. Mnemon 放在哪里，为什么能更新

**Mnemon 是 DSH 插件，BrainOS 是文件和治理参考，本项目是独立工作台。** 本次核对的桌面 DSH 为 `0.3.0-rc.3`，其运行中 `dsh-mnemon` 同名配置查询返回 0 条；这不代表工作台私有 SDK profile 的安装状态。工作台已有 `assistant-stream` 只转发正文，不能让它承担记忆写入。DSH 的 `conversation.chat.aside` 是宿主内已占用的单槽，不是可直接嵌入外部页面的组件。

```text
工作台页面（我的记忆 / 写作卡 / 产品卡 / 对话记忆条）
  → 同源 Client → Node 的 BrainPort → 唯一 Writer → 本地文件与历史
                           ↑↓ 按工作区、项目、会话和本轮签发的窄权限桥
独立 DSH sdk profile：Mnemon Host → 分层策略 → 工作台自有 Source 实例
                                    ↘ 当前视图、按需查询、更新提案、空闲复盘
```

**建议装配**（D01 必须核对打包后的公开接口，不能把下列自定义名当上游 API）：

1. 以 [Mnemon Host 与扩展协议](https://github.com/omdsh-dev/dsh-mnemon/blob/main/docs/en/development/extensions.md) 为首选。`dsh-mnemon/core` 只装贡献服务，不能单独提供后台复盘；使用 Host 能力时核实 SDK profile 的依赖、生命周期与可选组件。`ctx.mnemonMemory` 不是可任意查询数据库的服务。扩展通过 `installMemory` 和 `defineMemorySource` 注册，不导入其私有控制器。
2. 以 [default-three-tier](https://github.com/omdsh-dev/dsh-mnemon/blob/main/plugins/dsh-mnemon-strategy-default-three-tier/README.md) 为首选主策略。工作台提供三个自有 Source 实例，分别映射 `working-context`（本人允许常驻的简短偏好和临时进度）、`narrative`（项目、产品和知识文档，按需）、`durable-evidence`（可追溯事实、案例与历史证据，按需）。同一个 `BrainPort` 提供数据；按真实实例键显式选择，不能同时装两个默认同角色源。若默认策略不接受自有 route/action，D01 记录原因，负责人决定是否用 Mnemon 的 `defineMemoryStrategy` 定制，不能再加一条注入链。
3. Source `facts` 只报可用性和修订；`project` 返回限定长度的投影与本轮 ReadGrant；`query` 复查授权和版本再返回证据；`mutate` 仅接受白名单的 `remember` **提案**，不能借读授权写正式记忆。`manage` 与人工操作走同一 Writer，`dispose` 清本轮资源。运行时使用的路径衍生 ID 不能取代 `vault_id/project_id`。不强制做 Memory Spaces Provider，不默认加载远程 Provider。既有 `USER.md/MEMORY.md` 等[独立存储](https://github.com/omdsh-dev/dsh-mnemon/blob/main/plugins/dsh-mnemon-source-runtime/README.md)不可与主库双写。
4. [自动捕获扩展](https://github.com/omdsh-dev/dsh-mnemon/blob/main/plugins/dsh-mnemon-strategy-auto-capture/README.md)在[默认装配](https://github.com/omdsh-dev/dsh-mnemon/blob/main/cordis.patch.yml)中关闭；它只提示当前模型考虑一条有价值事实，**不负责后台运行，不保证落盘**。优先验证 Host 的 `idle-review` 是否能把本项目 Source 作为目标；一轮结束后按用户授权空闲复盘。若公开接口不支持就报告“复盘不可用”，不要让两个定时器同时提取。实验性的 [Skills 自进化](https://github.com/omdsh-dev/dsh-mnemon/blob/main/plugins/dsh-mnemon-source-skills/README.md) 是另一种能力，放 E03，不把改 Skill 当成已学会用户偏好。
5. Host 未连接、未装、版本不符、缺写权限、正在切模型时，显示具体状态。**手工浏览、编辑、查版本、恢复、迁移不依赖 Mnemon 在线**。自动能力停止，旧提案仍可人工处理。禁止偷偷启动另一个引擎或借桌面登录运行。

## 4. 工作台内的插件控制面板

入口一：“我的记忆 → 插件与连接 → Mnemon”；入口二：右侧输入区“记忆 → 管理自动学习”；入口三：顶部配置里的“插件与连接”。三个入口打开**同一组件、同一份状态**。Codex 卡打开同一个登录向导。其他插件的识别、打开、调整与额度见 [01B §4](./01b-assistant-and-connections.md)，首期不做通用市场。

| 区域 | 看见什么 | 操作和反馈 |
|---|---|---|
| 运行情况 | 当前工作台的插件版本、未安装/未连接/可用/只读/异常、最近成功时间 | 检查连接、重试；未批准安装只提示缺失，不自动安装。SDK 暂未启动不等于未安装 |
| 我的记忆来源 | 短期偏好、项目资料、长期证据、人设、产品，可读/可提议状态 | 勾选来源、选项目和允许用途；禁止比服务端授权更宽。关闭不删除资产 |
| 自动学习 | 仅手动 / 自动建议（推荐）/ 有限自动更新；本轮捕获与空闲复盘分别显示 | 首次开启展示发送范围、可能使用模型额度；暂停、继续、仅本项目、立即复盘（能力存在才出现） |
| 更新动态 | 最近学到了什么、旧值/新值、来自哪句话、待确认/已生效/已拒绝/失败 | 一键看依据、逐条确认、拒绝、撤销为新版本。拒绝后同一证据不反复出现 |
| 高级设置 | 当前主策略、启用的源、读取上限、隐私、索引状态 | 默认折叠；保存前展示影响，保存后回读实际生效值。不能写的开关禁用并说明原因 |

建议接口：`GET /local/v1/brain/engine` 返回 `engine,version,connection,capabilities,sources,strategy,desiredPolicy,effectivePolicy,policyRevision,lastReview,lastErrorCode`；`POST /local/v1/brain/engine-settings` 接 `requestId,expectedRevision,changes`（枚举白名单）；`POST /local/v1/brain/review-jobs` 仅 `start/cancel`，查进度复用 jobs；`POST /local/v1/brain/activity` 以游标查已脱敏的变更。**区分已保存和已生效**：需要重启宿主则提示待应用，失败保持旧有效值。浏览器不能发任意插件名、脚本或 RPC。面板打开、回到前台和操作后回读；关闭即停刷新。

## 5. 一次自我更新的判定顺序

1. 用户按“记住”、修改已有规则或 Mnemon 给出候选，都先定位**已授权的真实原文**。对话中途的 `mutate` 只能暂存，回执写“已接收提案，尚未生效”；会话 `completed` 且持久化成功后才入收件箱。失败/停止丢弃未提交提案。人工编辑独立于对话，不必等下一轮。
2. 按 `来源事件 + 主体绑定 + 规则键 + 内容摘要` 合并同轮捕获、空闲复盘和人工重复操作；同一句话来自不同人不合并归属。已有同一规则时提议 `update mem_123@3`，不是新增第三种互斥事实。重复证据只补来源；同值不刷无意义版本。
3. **默认自动建议**：用户先开启学习，再由插件主动整理；未开启只响应显式操作。确认前仍使用老版。**可选有限自动更新**：只允许预授权项目内的 `project_state` 临时进度，明确来源、无冲突、无敏感信息，默认 7 天到期；自动版本标“自动更新”，可撤销。超出范围一律转候选。价格、正式决策、长期偏好、身份、外发权限、删除及 Skill 启用永不自动执行。
4. 人工确认时检查原版本没变。若手动已经改过，展示双方差异，不自动覆盖。成功后发出本地失效通知，让所有打开的视图按 `memoryId + revision` 回读；已结束回答保留当时版本，下一次召回才用新版本。
5. **冲突优先级**：权限与产品事实边界最高；本轮明确要求优先于写作偏好，但不会自动变成永久规则。同一人设下平台专属优先于通用；同级矛盾请用户选，无法判断则不给。手动停用、项目归档、规则过期、永久删除立即从后续召回中排除。

## 6. 共用数据约定（G00、M01 先冻结）

- `template_key/template_version` 可空；`bindings` 支持 `persona_id/product_id/channel/module/rule_key`，项目沿用 `project_id`。空绑定仅对明确允许的通用条目生效，不把漏填的产品或人设视为全局。自动短期状态增加 `authority=policy_auto` 和强制 `valid_to`。浏览器不能自行授予该等级。
- `brain.yaml` 引用 `templates/` 的安全声明式模板和 `.brain/entities/` 的主体登记表；实体记录只含稳定 ID、显示名、类型、状态、归属、版本和关联记忆 ID，不另存一份写作规则或产品价格。二者是迁移必带资产，删除清理也要覆盖。允许移动 Markdown，禁止模板执行任意脚本。
- M09 新增 `POST /brain/entities`（`list/create/rename/archive`）、`POST /brain/templates`（`list/preview/save`）、`POST /brain/context-preview`（已授权主体、场景、使用目的 → 可提供条目和版本；**只预览，不发模型**）。写操作带请求 ID 和版本，沿用规格 §4 的错误与鉴权。D02 扩展空会话绑定为 `projectId/personaId/productId/channel/shareMode`。本轮使用当前绑定，不凭输入里的名字猜授权。
- 统一组件 `MemoryPicker`、`MemoryScopeBar`、`CandidateDiff`、`EvidenceDrawer`、`RevisionTimeline`、`EnginePanel`。业务页只传已绑定实体与用途，不能传前端编造的来源、原生会话或可写权限。点“带到对话”只放草稿和引用 ID，发送时服务端重新校验；不把私密正文塞进可见输入框。

## 附录 G00：从原页面字段到记忆模板

**交给 M01 的结论**：可以复用页面的填写方式，不能复用演示身份、授权、审核结果或版本号。下面左列是 `d6b0705` 的源码字段，后三列是建议映射及未来入口，**没有执行导入或写入**。范围为 §2 所列页面；其他页面仍按 [01 §3](./01-memory-templates-and-plugins.md) 和 [03 §5](./03-workbench-panels.md) 逐个派卡。

读表约定：**原件**是获准保存的原文或选段；**候选**是等待确认的整理结果；**正式**是本人明确写入或审核后的指定版本。正式保存的假设仍是推断，不会变成事实。**仅本次**是创作输入或输出；**不迁**是演示、权限提示或界面状态。下表凡写“人设/产品/项目”，一律**需创建或绑定**真实主体；旧名字、数组位置、样例 ID 和当前用户的登录状态都不能替代。

### G00.1 我的记忆、知识库和项目

出处：[旧字段与五组名称](../src/features/home/library/samples.ts#L3-L26)、[记忆编辑与历史](../src/features/home/library/LibraryPanel.tsx#L93-L170)、[笔记](../src/features/home/library/LibraryPanel.tsx#L174-L211)、[项目成果](../src/features/home/library/Projects.tsx#L12-L37)。

| 原组件 / 字段 | 模板键与绑定 | 类型和转换 | 谁从哪里改 |
|---|---|---|---|
| `Memories` 的 `Memory.title / body` | 按下列分组建议选模板；无法判断用 `blank` | 本人逐条认领后存原件，标题和正文保留；混合多个事实时拆候选，不能批量启用 | M10 新建或认领预览，本人确认 |
| `Memory.group`：个人档案、个人偏好 | `profile`、`preference`，本人的明确范围 | 候选；档案不是创作人设，平台专属写法需另选人设和渠道 | M10；改作具体规则时转 P02 |
| `Memory.group`：业务知识、能力经验、优秀案例 | `knowledge`、`experience`、`case`，绑定实际项目或本人明确的通用范围 | 只建议分类；案例不是效果承诺，知识中的具体产品参数另交 `product_fact` | M10/P04 选段提案，产品事实到 P03 核对 |
| `Memory.scope / source` | 原“本区所有模块”、项目名、“朋友圈文案”只作提示；需要本人重选 `scope`、`project_id` 和 `bindings` | 不迁授权。“朋友圈文案”可提示 `channel=moments`；`source` 是来源说明，不是可核验的 `event_id` | M10 确定范围，证据由服务端按实际原件生成 |
| `Memory.status / action` | 不作模板键 | 原“已启用”不自动转 `active`；“待确认”只进候选预览；“已停用”不召回；“已拒绝”不恢复为候选。添加、编辑、确认、拒绝、停用、恢复、提出建议是旧动作标签，不能重放 | M10 本人重新选择，确认写正式版本、停用走归档；编修候选不等于确认 |
| `Memory.id / version / time` | 无 | 不迁控制字段。旧列表按 `id` 显示最新快照；手选历史只作来源线索，不复制旧版本链或本地时间到正式账本 | M10 预览后由唯一写入器发新 ID 和修订 |
| `Knowledge` 的 `Note.title / body / group / id / time` | `knowledge`；绑定获准项目或本人资料 | 标题、正文为原件；`group` 只是目录，不能从“04-业务项目”推断具体项目。旧 ID、时间不作权威定位 | P04 新建或手选认领；原件修订和选段提炼分两次操作 |
| `Projects` 的 `project / copy / sellingPoints / commerceDraft / salesDraft / review?.text` | 需先建项目；真实成果可另提 `case / experience / decision` | 当前是演示常量或页内文案，不迁；项目页没有真实决定或审批人字段。`revised` 仅比较样例文字，不是验收 | P04 记项目决定，MC12 在真实作品上另提经验 |

两个浏览器键 `no996.home.demo.memories.v1`、`no996.home.demo.notes.v1` 分开处理。即使文字经过编辑，也不能仅凭 ID、分组、`source=手动添加` 或“已启用”认定为本人原创。旧数据不可见时不假装已恢复。

### G00.2 人设主档与写作规则

出处：[问卷、规则及记录类型](../src/features/persona/ui-reference/model.ts#L42-L143)、[主档编辑入口](../src/features/persona/ui-reference/PersonaProfilePanel.tsx#L19-L55)、[写作卡](../src/features/persona/ui-reference/WritingMemoryCard.tsx#L18-L73)、[候选构造](../src/features/persona/ui-reference/model.ts#L1015-L1066)。表中 `formData` 指 `PersonaRecord.formData`。

| 原组件 / 字段 | 模板键与绑定 | 类型和转换 | 谁从哪里改 |
|---|---|---|---|
| `PersonaRecord.id / name / isActive` | 人设登记 → `bindings.persona_id` | `name` 只作显示名建议；不迁旧 ID 和默认选择。默认人设不代表当前需求已选它 | P02 先绑定，M09 管登记与改名 |
| `formData.industry / role / primaryBusiness / publicName / occupation / education / workExperience / strengths / reputation / additionalInfo` | `persona`，绑定人设 | 问卷为原件；人设描述不等于本人身份，不自动写 `profile`，履历和声誉须核实 | P02 问卷及主档，用户选择可保留项 |
| `formData.targetClients / clientPainPoints / audiences / clientSituations / products / delivery / methods / competitors / differentiation` | `persona`，绑定人设 | 受众与经营描述是人设材料；不能从产品名称建 `product_id`，也不直接写用户洞察 | P02 修改定位；若要沉淀产品结论，另转 P03 核对 |
| `formData.cases / results / proofNotes / signatureStory / paidStatus / paidNotes / revenueNotes / citePermission / shareWillingness` | 选段后可提 `case`，明确主体与用途 | 原件默认不外发。客户、业绩与收益先核来源并脱敏；意愿和引用选项只能收窄用途，不能授予系统访问权 | P02 本人选段；M10 另审案例与范围 |
| `formData.desiredImage / accountGoals / platforms / keyword1 / keyword2 / keyword3 / keywordNotes / contentThemes` | `persona`，绑定人设 | 目标和主题为主档候选，平台自由文本不能直接当渠道枚举或发布账号 | P02 主档和问卷 |
| `formData.personaRedlines / contentRedlines / styleRedlines` | `persona` 或独立 `writing_rule` | 分开身份边界和内容写法；按本人选择的人设、渠道提规则，不自动扩大到所有任务 | P02 红线模块与写作卡逐条确认 |
| `PersonaRecord.content / legacyContent / candidatesMarkdown / selectedPositioning / selectedPackaging / summary` | `persona`，绑定人设 | 自有原文可作原件，候选稿与摘要不是原件。五个主档模块从 `content` 解析，不另存五套主档。方案编号只属本次选择 | P02 `onSaveModule` 或 `onSaveRaw` 后走同一个版本入口 |
| `PersonaRecord.writingStyle / writingSamples`；卡内 `correction` | `writing_rule`，绑定人设、适用渠道和规则主题 | 样文、明确纠正和手填风格分开留证；样文不直接变规则，纠正优先匹配同一主题的旧规则 | P02 写作卡；来自对话的纠正走 D03/D04 |
| `WritingMemoryRule.text / basis` | `writing_rule`，同上 | `text` 是候选正文；`basis` 是解释，不是原话。现有候选用 `inline(basis, 140)` 缩短依据，必须另定位原始选段才可作为引用 | P02 或 M10 改候选，原话只读 |
| `WritingMemoryRule.source / scope / id / createdAt` | `bindings.persona_id / channel / rule_key` | `sample / correction / questionnaire / manual / legacy` 只是来源类别；“全部内容”“朋友圈 / 短内容”是文字范围，不能当存储 `scope`。旧 ID、时间不迁 | P02 让用户选择适用范围；服务端分配身份、证据和时间 |
| `PersonaRecord.writingMemory` 下的 `WritingMemoryState.rules / pendingCandidates / rejected / versions` | 每条规则独立 `writing_rule`，不以整张卡为一条 | 对应正式列表、待审、拒绝和历史的**展示位置**，不复制样例审核状态；未填 `writingMemory` 不代表授权使用样文补齐 | P02/M10 共用差异、拒绝和历史入口 |
| `WritingMemoryVersion.id / label / createdAt / summary / writingStyle / rules`；`PersonaRecord.updatedAt` | 不新建模板 | 旧快照是整卡展示，不用标签或页面更新时间推断单条规则的修订。恢复某条只追加该条修订 | P02/M10 看历史，按选中的规则恢复 |
| `summary / todoItems / lastAnalysis / lastSentences / updatedAt`（`WritingMemoryState`）；`PersonaRecord.mode / questionnaireStep` | 无独立模板 | 仅展示或录入进度。不能从分析摘要或重建的句子反推原文定位，缺口列表也不是原生任务 | 写作卡只展示，问卷页只改界面进度 |

### G00.3 产品中心：三份文档引用同一份事实

出处：[编辑态与文档键](../src/features/product-hub/model.ts#L47-L129)、[三种文档](../src/features/product-hub/model.ts#L179-L203)、[共享只读类型](../src/local/ui-reference/types.ts#L15-L68)、[规格和价格输入](../src/features/product-hub/ProductHubPage.tsx#L349-L384)。

| 原组件 / 字段 | 模板键与绑定 | 类型和转换 | 谁从哪里改 |
|---|---|---|---|
| `HubProduct.id / name / brand / category / status` | 产品登记；`product_fact` 绑定 `product_id` | 名称作显示建议，品牌、类别逐属性确认。不能凭同名合并产品，不把演示 `selectedId` 作为登记；`status` 只反映样例资料情况 | P03 关联产品，M09 管稳定身份 |
| `HubProduct.spec / price` | 各自一条 `product_fact`，同一产品、不同属性 | 两者都是编辑态字符串，不在公共 `ReferenceProduct` 中。原样保留输入；值、单位、包装倍数、计价口径与时效待核，不能从占位文案取值 | P03 差异确认；旧价过期后只看历史 |
| `description / notes`、`materials[].kind / label / content`、`materialLabel / materialText` | 产品关联的原件 → 按选段提 `product_fact` 等 | 描述和口述为材料，混合主张逐项审。`materials[].status`、`imageIds` 不证明成功解析、存在文件或有权使用 | P03 本人补证；附件能力未开时不生成证据链接 |
| `HubProduct.tagline / sellingPoints / tone` | `selling_point`；语气只作表达偏好建议 | 一句话卖点和逐行卖点是候选，需挂证据；语气不改变事实，不自动覆盖人设 | P03 卖点卡，长期写法另交 P02 |
| `HubProduct.targetUsers / scenarios` | `audience_insight`，绑定产品 | 每行可成一项假设。公共样例是数组，编辑态为多行文本；空行不生条目，不把场景写成适用保证 | P03 用户洞察卡逐项核对 |
| `HubRecord.cognition.summary / targetAudience / positioning / tone / keywords`，`CognitionDraft.keywordsText` | 按含义分往 `audience_insight` 或 `selling_point` | 分析候选，关键词只作检索建议；`confidence / status` 不可直接写入正式置信度或确认权限 | P03 认知编辑，查看依据后逐项采纳 |
| `docs['product-master-doc']` | `product_fact`，按属性引用同一产品记录 | 母文档是聚合视图，不新建第二份价格。修改段落先拆出涉及的属性和差异 | P03 产品基础资料与母文档共用事实入口 |
| `docs['selling-point-card']` | `selling_point`，关联支持它的事实 | 主张和表达边界为候选；支撑事实换版时标待复核，不能反向修改事实 | P03 核心卖点卡 |
| `docs['user-insight-card']` | `audience_insight`，关联材料与产品 | 即使本人确认保留，仍标为推断，不能充当真实用户证言 | P03 用户洞察卡 |
| 三者的 `title / summary / sections[].heading / paragraphs`、`docDraft / history / versionLabel / updatedLabel / saveState` | 前三行各自的模板，不增加独立类型 | 标题、分节和正文是视图或待审稿；旧快照、保存动画和版本标签不迁为账本。`confirm-doc` 不等于认可每项事实 | P03 预览差异；按真实记录修订回读 |

### G00.4 创作页只消费已获准的版本

以下字段是选材入口，不是长期记忆的写入许可。P05 仅接朋友圈选材与草稿，其他入口留给后续单页卡。

| 原组件 / 字段 | 消费模板与绑定 | 类型和转换 | 谁从哪里改 |
|---|---|---|---|
| [朋友圈快捷创作](../src/features/moments/ui-reference/views/QuickCreateView.tsx#L37-L77) 的 [状态](../src/features/moments/ui-reference/types.ts#L215-L273) `personaId / quick.productId / quick.categoryId / quick.input / quick.materials` | `persona / writing_rule / product_fact / selling_point`；渠道 `moments` | 需另选真实人设、产品与项目；类别、要求和材料仅本次。明确不关联产品就不读产品事实；模板必需产品时先补选 | P05 本次选择；正式规则回 P02，规格回 P03 |
| `quick.result / quick.works` 中的 `variants / contextText / personaUsed / generator` | 不写记忆 | `generator='preview-sample'`，不能作作品、引用证据或授权；`contextText / personaUsed` 属于 `QuickDraft`，不是实际送达回执 | 真实版由 MP03/04 另存作品，本人另提记忆 |
| [小红书快捷页](../src/features/xiaohongshu/ui-reference/XiaohongshuReferencePage.tsx#L195-L202) `productId / input / materials / frameworkId / pageCount` | 按选中产品取事实和卖点，写法须另绑人设与渠道 | 仅本次。框架和页数不变成偏好；示例人设不代表已授权 | S3 原页改创作参数，来源回 P02/P03 |
| [公众号快捷页](../src/features/wechat-article/ui-reference/WechatArticleReferencePage.tsx#L309-L319) `productId / input / materials / frameworkId / themeId / skill` | 同上，公众号渠道单独核对 | 仅本次。内置排版 `skill` 不是已安装 DSH Skill，也不是调用证据 | S3 原页改排版，禁止套用朋友圈专属禁语 |
| [脚本共用页](../src/features/script-lab/ui-reference/ScriptLabReferencePage.tsx#L190-L232) `mode / personaId / quickProductId / quickInput / quickMaterials`；[配置](../src/features/script-lab/ui-reference/data.ts#L20-L39) `product / platform / goal / durationSec / structure / mustWords / bannedWords / offer` | 按视频或直播模块和具体平台选择规则、产品事实 | `personaId` 只有 `none / sample`，不能当人设实体。禁用词、优惠和必说词仅本次，不能借脚本更新定价 | S3 两个模式各自接单，长期规则另提案 |
| [模板海报](../src/features/template-posters/TemplatePostersPage.tsx#L62-L68) 的 [草稿和编辑态](../src/features/template-posters/model.ts#L123-L175) `productId / kind / title / subtitle / bulletsText / footnote / tone / imageId / size / theme` | 只消费产品事实和已核卖点 | 文案和样式仅本次；脚注不证明引用有效，样图 ID 不作真实素材 | S3 海报页改稿；事实变更交 P03，不从图片倒推 |

### G00.5 T01 手推与 M01 交接

**一个小例**：本人在人设页选定已登记的“林姐”，限定朋友圈，输入“不要用‘家人们’开头”。`correction` 保留为本人原句；`writing_rule` 的正文是可编辑的规则，`basis` 只解释原因。绑定为 `bindings.persona_id=p1`、`bindings.channel=moments`、`bindings.rule_key=opening`（示意值）。同范围已有规则就展示旧版本与修改建议，不按字面不同新建另一条。确认后，P02 和 M10 指向同一个记忆 ID；P05 只预览对应版本。换人设、换公众号或撤权时不提供这一条。此例是字段推演，不是运行验收。

**待负责人决定，M01 不擅自扩字段：**

1. 旧页面没有稳定的规则主题键；建议由用户从受控主题中选择，无法归类就保留独立候选，不用文本相似度自动覆盖。展示名相同的实体一律让人选。
2. 规格和价格目前是自由文本；建议首版保留原文，明确包装、价格单位和有效期后再确认。结构化属性放在已约定的模板扩展范围内，具体键名留给 M01 评审，不新增平行价格表。
3. 规则 `basis` 会截短，原 `source` 没有定位信息；缺原件时只允许作为待核说明。`scope` 的“朋友圈 / 短内容”同时含渠道和体裁，建议渠道用 `bindings.channel`，体裁作为适用条件；不确定就要求补选，不能放宽到所有渠道。
