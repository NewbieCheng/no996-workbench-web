# 创作页 Skill 化与总控台批量编排：现状图、目标架构与实施计划

> 日期：2026-12-21
> 状态：设计交接稿（2026-12-21 修订：拆清单页直连与批量/协作两条分支），待用户确认后实施；本文件落盘时没有修改生产代码。
> 适用：接手实施的其他 AI、评审人、产品负责人。
> 背景：唯一总计划仍是 `docs/studio-ai-integration-plan.md`。本文件只细化其中尚未闭环、且影响后续所有页面和总控台开发的两项基础能力：**真实逐动作 Skill** 与 **统一批量编排**。两者未定之前，不要继续按页复制提示词或再写一条固定架构流水线。

---

## 0. 给实施 AI 的开工须知

1. 先读仓库根 `AGENTS.md`、`docs/studio-ai-integration-plan.md`、`docs/native-team.md`、`shared/panel-contract.ts`、`shared/studio-recipes.ts` 相关引用及本文件。
2. **不要改 DSH Runtime、不要新增依赖、不要手改生成物。** 团队预设由 `scripts/generate-team-presets.mjs` 从 `shared/team-presets.ts` 生成；任何预设或允许委派名单的变化改源文件后再生成并校验。
3. **不另造聊天、发送器、调度器、任务库、Skill 引擎或个人数据系统。** 会话、子成员、共享任务板、Skill 注册/加载使用官方 DSH 能力；草稿、版本、历史、知识库、MyBrain 复用已有实现。
4. 个人 profile、真实凭据和真实个人资料不碰。隔离测试使用临时 `DSH_HOME`、临时业务根、合成数据；开发联调可用仓库本地配置的免费文本模型，由启动器自动读取，不打印/复制密钥。
5. 按下方阶段顺序开闸：**Phase 0A（单页普通会话真实调用 Skill）未验证前，不先写十几个 Skill；Phase 0B（主管子成员调用）未验证前，不进入 Phase 4 批量实现或批量 UI。** 0A 与 0B 是独立闸门，0B 未通过不能阻挡单页 Skill 迁移。每个阶段有明确退出条件；未达标就把对应分支保持红灯，不向下游假装完成。
6. 纯本地动作（查看、复制、保存、历史、删除、采用等）不调用模型、不绑定 Skill、不计入 AI 完成。未授权或未接入的图片/音频/视频能力明确标「待授权／待接入」，不得用文本提示词假装生成图片、音频、视频或平台发布。

---

## 1. 一句话目标和反模式

**目标：** 每个页面只负责界面与交互；每个真正执行 AI 的动作在唯一动作目录中绑定一个可验证的真实 Skill 和所需执行能力。**单页一次动作直接使用一个官方会话完成，不创建 Team、任务或成员；只有批量/协作时才进入总控台分支**：同一批多行任务挂在一个主管根会话的一张共享任务板上，每行按 Skill 自动落到合适的官方预设成员，结果可追溯、可校验、可回填/采用。

**两条分支的边界（本次修订重点）：**

- **分支 A · 单页单动作**：一个明确动作 → 一个派生预设的官方会话 → 真实调用该动作绑定的 Skill → 校验证据/产出 → 候选或回填。没有主管根、子成员、共享任务板、任务依赖、批次预览确认或成员席位。
- **分支 B · 批量/协作**：只有同一批包含多行任务、多个角色交接、混合能力预设或独立审核需求时才创建一个主管根团队、一张共享任务板和一批计划；面板中的每一行仍只做各自动作，使用同一套动作/Skill/校验/证据规则。
- 同一个页面上的不同按钮，用户每点一次仍各自走分支 A；若一个页面提供“一键整套交付”生成多行/多角色工作流，那也是分支 B，而不是把 A 复杂化。

**禁止继续沿用的反模式：**

- 页面组件自己拼专业提示词，再直接 `adapter.submit()`；
- 为页面里的一次标题生成、改写或文案按钮创建 Agent Team、共享任务板或强制走批量接口；
- 把“一批混合任务共用一个面板/一张板”误解成“每个入口或每一行各建一个 Team/面板”；
- 把一段 `outputHint` 或“请按页面逻辑执行”称为 Skill；
- 把所有文本页都塞给 `no996-text`，把所有视觉页都塞给 `no996-image`，就声称预设或 Skill 已对接；
- Skill 目录里能看见、模型自称“我用了某某 Skill”、或正文看起来正确，却没有任何实际 Skill 加载/调用证据；
- 新增固定 `if architecture === ...` 大分支、再增加一种写死成员组合的架构；
- 用业务代码硬编码每页输出解析和提示词，作为长期架构。

---

## 2. 现状架构图

### 2.1 Mermaid 图

```mermaid
flowchart TB
  subgraph UI["页面与总控台（当前已挂载 UI）"]
    P["17 个创作页：13 文本页 + 4 视觉页<br/>各自表单、提交、解析、回填"]
    H["总控台 Stage3Home<br/>快速创作 / 图文协作 / 完整交付 + 按当前架构派工"]
    CG["工作群 / 平面指挥 / 3D 空间 / 我的团队<br/>读取官方投影，可续聊成员"]
  end

  subgraph BRAND["workbench-brand（当前客户端）"]
    R["STUDIO_RECIPES<br/>17 条页面配方：label + presetId + outputHint<br/>skillName 赋值 0/17"]
    EB["studio-execution-bridge<br/>session/create → selectModel → session/prompt → wait"]
    IT["dispatchInstruction + Stage3Home 确认弹层"]
  end

  subgraph BIZ["workbench-business（当前业务 Host 插件）"]
    INIT["POST /local/v1/stage3/initialize<br/>入参只有 architecture + instruction + quickKind"]
    FIX["initializeTeam<br/>3 个固定架构：quick 1 步 / parallel 2 步 / delivery 4 步"]
    OLD["旧合同 / 旧目录（未注册或未挂载）<br/>STAGE3_TEAM_TEMPLATES 5 模板 29 旧岗位<br/>STAGE3_PROFESSIONAL_PRESET_CATALOG 10 个专业定义<br/>CollaborationPanel 未挂载"]
  end

  subgraph DSH["官方 DSH Web Host（每空间独立）"]
    PR["已注册业务预设：仅 4 个<br/>no996-team-lead / no996-text / no996-image / no996-review"]
    SR["官方 Skill Registry / skills/list<br/>当前只看到 computer-use / diagnose-windows-sandbox-acl / office"]
    TEAM["官方 Team 共享任务板 + 子成员<br/>createTask / startActivation / updateTask / send_message"]
    SESS["官方会话、模型目录、工具、消息记录"]
  end

  subgraph MISSING["当前真实缺口"]
    M1["没有逐动作 Action 合同"]
    M2["没有页面 Skill 资产、注册、版本、真实调用证据"]
    M3["没有逐行可选 Skill/预设的批量计划与批量面板"]
    M4["不同目录重复且部分过期：PAGE_REGISTRY / STUDIO_RECIPES / stage3-contract / stage3-routing"]
  end

  P -->|"表单 + 各页自拼提示词 / 启发式解析"| R --> EB
  EB -->|"普通 prompt；未调用任何业务 Skill"| SESS
  EB --> PR
  H --> IT --> INIT --> FIX -->|"按写死步骤调用官方服务"| TEAM
  TEAM --> PR
  TEAM --> SESS
  PR --- SR
  R -. "预留字段实际为空" .-> M2
  UI --- M1
  H --- M3
  BIZ --- M4
  OLD -. "不是已运行能力；不要继续扩写" .-> BIZ

  classDef gap fill:#fff1f0,stroke:#cf1322,color:#820014;
  classDef notrun fill:#f6ffed,stroke:#389e0d,color:#135200;
  class M1,M2,M3,M4 gap;
  class OLD notrun;
```

### 2.2 当前事实核对表

| 层 | 现有资产 / 真实接口 | 当前真实行为 | 现状缺陷 |
|---|---|---|---|
| 官方能力预设 | `shared/team-presets.ts`、`plugins/workbench-team-presets/cordis.patch.yml`、生成器只输出 4 个预设 | `no996-team-lead` 主管可委派 `no996-text`、`no996-image`、`no996-review`；真实隔离 Host 的 `agentPresets/list` 只多出这 4 个业务预设 | 4 个是**岗位能力预设**，不是逐页/逐动作 Skill；不能把预设说明当专业能力 |
| 页面配方 | `plugins/workbench-brand/src/client/studios/studio-recipes.ts` | 17 条配方：13 个文本页全部 `no996-text`，4 个视觉页全部 `no996-image`；每条仅标签、输出提示、耗时预估；`skillName?` 是预留钩子 | `skillName` 0/17；没有动作级合同、Skill 名称/版本、工具约束、输出校验、证据 |
| 页面执行 | `plugins/workbench-brand/src/client/studios/restored/*.tsx`、`studio-execution-bridge.ts` | 13 个 restored 组件共有 **17 处 `adapter.submit()` 调用点**（生成、改写、切入点、大纲等模式混在页面中）；各页自己拼 `StudioExecutionInput`、拼 `outputHint`、解析模型文本、保存并回填 | 只统一了官方会话执行桥；没有统一 Action／Skill 层。13 页真实免费模型正文能跑通，不等于真实 Skill 被调用 |
| 总控台 | `Stage3Home.tsx`、`dispatchInstruction.ts`、`shared/team-architectures.ts` | 顶部只选 3 种固定架构；派工按钮把用户表单编译成一段文字给主管 Team 初始化；四种模式是同一团队投影的不同视图 | 没有多行、逐行动作／Skill／预设的批量面板；无法为一组自定义任务选择不同 Skill 并自动落到不同预设 |
| 团队初始化 | `plugins/workbench-business/src/initialize-team.js`、`POST /local/v1/stage3/initialize` | 校验根会话必须是 `no996-team-lead`、已开 Team、空白根、可用模型和官方容量；直接复用官方 `agentTeams.createTask`、`subagents.startActivation`、`agentTeams.updateTask`；返回任务/成员回执 | 入参只有 `sessionId`、`architecture`、`instruction`、`quickKind?`；步骤和预设写死。回执是受理，不是完成或 Skill 调用证据 |
| 官方团队能力 | 官方 `dsh-agent-team`、`dsh-tool-agent-team`、`dsh-tool-subagent`、`nativeTeam.ts`、`teamBridge.ts`、`agentRouting.ts` | 共享任务板属于主管根会话；同一根下**可以混合不同预设的子成员**（parallel=文本+图片；delivery=文本+视觉+审核），可续聊、委派、交接；非主管根不能走初始派工 | 原语已具备，但缺少把业务动作／Skill 映射到“任务行 → 预设 → 成员”的统一层 |
| Skill 体系 | 官方 `@deepseek-ai/dsh-skill`、`dsh-skill-filesystem`、`dsh-tool-skill`；`ctx.skills.register(...)` / `registerProvider(...)`；`skills/list` | 官方支持目录、按名加载、模型 `skill` 工具调用、用户显式调用及事件中的 `skill-invocation` 来源；当前文本会话目录只有通用开发 Skill，没有业务页面 Skill | 没有页面／动作 Skill 资产、注册、版本 pin、调用证据或版本不符阻断；不能拿通用开发 Skill 冒充业务能力 |
| 规划过但未激活的旧资产 | `shared/stage3-routing.ts`：10 个专业预设定义（9 `static-verified` + 1 `candidate-unverified`），包含 shared/dedicated 决策；`shared/stage3-contract.ts`：5 套组织模板、29 个旧岗位预设；`CollaborationPanel.tsx` 未挂载 | 没有出现在当前生成包／真实 Host 的已注册预设里；README 明示 2.0 不再注册旧 29 ID、不迁移历史 | 是设计参考和可复用来源，不是运行能力。不能整包复活，也不应再另起第六套目录 |
| 能力目录 | `shared/panel-contract.ts` 的 `PAGE_REGISTRY`、`server/business/capability-catalog.ts` | `PAGE_REGISTRY` 是页面元数据，提供 `primaryActionKey` 与字段；能力目录把页面标为 `preview_only`，不是 Skill 列表 | 页面标签／动作／输入／输出／预设／Skill 分散在多份合同；没有一个供页面、执行桥、总控台和批量服务共同读取的权威动作源 |

### 2.3 当前问题的根因

1. **页面 = 动作 = Skill = 预设** 被压成一层：实际上一条页面有多个动作，一个动作对应一个可验证 Skill，一个预设只是某类成员的执行能力和权限包。
2. **执行链统一到消息层，却停在专业能力层之外**：`session/create → selectModel → prompt → wait` 是发送基础设施，不是 Skill 执行。
3. **预设目录三代并存没有收口**：4 个现行预设、10 个规划专业预设、29 个退役旧岗位；除 4 个现行外都没注册，导致页面只能借通用预设加长提示词。
4. **总控台只做到固定流水线**：`initializeTeam` 已正确复用官方 Team，但对外只接受 `architecture`，不是可校验的任务清单；界面也只能一次派整条固定架构。
5. **无证据闭环**：没有逐动作记录 Skill 名称／版本、真实加载/调用回执、执行预设、任务/成员 ID、输出校验和采用结果，所以不能区分“模型刚好猜对”与“Skill 真正执行”。

---

## 3. 目标架构图

### 3.1 Mermaid 图

```mermaid
flowchart TB
  subgraph ENTRY["两个入口：按任务形态选择，不按页面数量强迫建队"]
    PAGE["单一功能页面 UI<br/>表单 / 预览 / 人工编辑 / 采用 / 历史"]
    BATCHUI["总控台 · 批量创作面板<br/>同一批多行：动作、要求、授权引用、依赖<br/>预览派生 Skill/预设/缺口 → 一次确认"]
  end

  subgraph CONTRACT["唯一权威产品合同（shared/，两条分支共用）"]
    AC["Studio Action Catalog<br/>actionId = pageId + action<br/>local / skill-ai / handoff / blocked<br/>输入白名单、引用范围、输出校验、回填/采用"]
    SK["Studio Skill Manifest<br/>稳定 name + version + contentHash<br/>适用动作、必需能力、工具、输出契约、验收"]
    CR["Capability Route（版本化）<br/>语义能力类 → 官方 agentPreset id<br/>provider / model / 工具要求"]
  end

  subgraph PA["分支 A · 单页单动作（默认，无 Team）"]
    EXEC["单动作执行入口（复用/演进 studio-execution-bridge）<br/>动作合同与输入校验 → 路由派生 presetId<br/>打开一个新官方会话 → 选可路由模型<br/>官方机制真实调用该动作 Skill → 验证据/产出<br/>候选或回填，记录 run"]
  end

  subgraph OFFICIAL["每空间官方 DSH Host"]
    REG["Studio Skill Host 插件<br/>ctx.skills.register / 官方 provider"]
    SR["官方 Skill Registry<br/>skills/list + skill 工具或显式 skill-invocation"]
    PR["官方 Preset Registry<br/>先 4 个能力预设，按需启用专业预设"]
    SESS["分支 A：一个官方会话<br/>使用派生的一个 presetId"]

    subgraph PB["分支 B · 批量/协作（仅多行、多成员、需交接或审核）"]
      PLAN["批量计划服务（workbench-business）<br/>preview 纯校验零模型零任务 → confirm 一次"]
      TEAM["一个主管根 + 一张官方共享任务板<br/>逐行 createTask；按能力派生不同预设成员"]
      CHILD["各行对应官方子会话/任务<br/>真实调用各自绑定的 Skill、交接、产出"]
      PLAN --> TEAM --> CHILD
    end
  end

  subgraph SHARED["两条分支共用的确定性业务与已有存储"]
    BIZ["业务逻辑：权限 / 引用新鲜度 / 输出 Schema / 数量去重<br/>候选规范化 / 显式采用 / 保存版本"]
    EVID["运行与证据记录（扩展现有 studio runs / panels 存储）<br/>分支 A：action→skill→preset→session→artifact<br/>分支 B：另加 taskId/memberId；不复制任务状态"]
    HIST["Studio 草稿 / 版本 / 历史、交付与复核记录<br/>人工编辑不被自动覆盖"]
  end

  REG --> SR
  AC --> SK --> CR
  PAGE --> AC
  BATCHUI --> AC
  PAGE -->|"一次明确的 AI 动作"| EXEC
  EXEC --> AC
  EXEC --> CR
  EXEC -->|"仅派生一个 presetId"| PR
  EXEC -->|"不启 Team、不建任务"| SESS
  SESS -->|"加载/调用精确 Skill，返回结果与证据"| SR
  SESS --> EVID
  EXEC --> BIZ --> HIST
  EXEC --> EVID

  PAGE -->|"local / handoff / blocked"| LOCAL["既有本地处理；只打开官方对话不发消息<br/>零模型、零 Skill；阻塞说明缺什么"]

  BATCHUI -->|"多行 / 多角色 / 需协作"| PLAN
  PLAN --> AC
  PLAN --> CR
  PLAN --> PR
  PLAN --> EVID
  CHILD --> PR
  CHILD -->|"每行独立验证精确 Skill 调用"| SR
  CHILD --> BIZ
  CHILD --> EVID

  classDef product fill:#e6f4ff,stroke:#1677ff,color:#003a8c;
  classDef official fill:#f6ffed,stroke:#389e0d,color:#135200;
  classDef business fill:#fff7e6,stroke:#d46b08,color:#612500;
  classDef branch fill:#f9f0ff,stroke:#722ed1,color:#391085;
  class AC,SK,CR product;
  class REG,SR,PR,SESS official;
  class EXEC,PLAN,TEAM,CHILD,BIZ,EVID,HIST business;
  class EXEC branch;
```

> **读图重点：** `EXEC` 分支 A 只连接合同、一个官方会话、Skill 调用、校验与存储，**没有边连到 `PLAN`、`TEAM` 或任何任务/成员**。Team 只在分支 B 内；两条分支共用合同和业务校验/存储，不共用 Team 的复杂性。单页一次动作和一个面板里的同一批多行任务是两个调度尺度，不能把“有批量面板”理解成“每个页面都先组 Team”。

### 3.2 分层职责

| 层 | 适用分支 | 只负责 | 明确不负责 |
|---|---|---|---|
| 页面 UI | A（单页动作）；可作为简单模板发起 B（整套交付） | 表单、预览、编辑、明确采用、保存入口；展示当前动作绑定的 Skill/预设和状态 | 不拼专业提示词，不自行选 `agentPreset`，不凭文本猜 Skill 成功；单页普通按钮不启动 Team |
| Studio Action Catalog（唯一动作源） | A、B 共用 | 枚举每个页面的每个动作；区分 `skill-ai`、`local`、`handoff`、`blocked`；定义输入白名单、引用/权限、输出校验、回填/采用目标 | 不是提示词大全；不存运行状态、会话或结果；不决定是否开 Team |
| Studio Skill 包 | A、B 共用 | 带版本和校验和的专业作业说明（SKILL.md）、输入/输出契约、工具约束、验收和异常处理 | 不是业务状态机，不直接读写草稿/知识库，不存凭据，不负责派工 |
| 官方 Skill Registry + `dsh-tool-skill` | A、B 共用 | 发现、列出、按名加载 Skill；官方 `skill` 工具/显式调用的唯一来源 | 不替代业务权限校验 |
| 官方 Preset Registry / Capability Route | A、B 共用 | 声明每类执行成员可用的子插件、工具、委派名单；Route 把动作/Skill 的语义能力类解析到一个已注册 `agentPreset` | 不冒充具体页面 Skill；分支 A 只派生**一个**预设，不因此创建团队 |
| 单动作执行入口（薄层） | 仅 A，直接复用现有执行桥与官方会话 RPC | `skill-ai` 动作校验 → 派生一个预设 → 一个官方会话 → **真实调用绑定 Skill** → 验证据与产出 → 候选/回填；`local`/`handoff`/`blocked` 走页面既有处理 | 不创建主管根、Team、任务、子成员、任务板、批次预览或席位；不另建 Host 后台服务、队列、重发、不兜底普通提示词生成 |
| 批量计划服务（`workbench-business`） | 仅 B | 把用户确认的多行/多成员工作流解析为“任务行 × 动作 × Skill × 预设能力 × 依赖 × 目标”的可审计计划；一次确认创建官方任务/成员并写受理回执 | 不用于把单页一次动作包装成 Team；不建调度器、队列、任务库、聊天发送器；不自动重试；不自动把未验证结果回填草稿 |
| 官方 Team 根/任务板/子成员 | 仅 B | 承载一个主管根下的一批共享任务、混合预设子成员、官方依赖/交接/可续聊投影 | 不进入分支 A；不是每个页面或每个预设各建一个团队/任务板 |
| 业务逻辑与持久化 | A、B 共用 | 授权资料版本核对、输出 Schema 校验、数量/去重、候选规范化、草稿/版本/历史、交付/复核、证据记录 | 不用“有正文”代替 Skill 调用证据；不自动发布或覆盖人工稿；不复制官方任务状态 |

### 3.3 何时用 A，何时用 B

| 用户任务形态 | 走哪条分支 | 实际创建什么 | 不创建什么 |
|---|---|---|---|
| 单个页面点一次 AI 动作：生成标题、提炼卖点、改写口播、整理所选素材等 | **A** | 一个绑定该 Skill 能力预设的官方会话；一次官方 Skill 加载/调用；一条 run/证据 | 不创建主管根 Team、不 `agentTeams.setEnabled`、不建 task/子成员、不申报席位、不走 `batch/preview/confirm` |
| 同一页面连续点两个按钮，例如先生成主稿、再点改写 | 两次独立的 **A** | 每次各自一个官方会话与调用证据 | 不因为“同一页面多点几次”自动变成 Team/批量计划 |
| 页面提供一键“整套图文交付”等含多行、多角色或前置依赖的主动作 | **B**（该页面主动作进入批量计划） | 一个主管根 + 一张共享任务板 + 多行任务，按能力需要建子成员 | 不在单动作执行入口里偷偷起多个会话冒充一次动作 |
| 总控台一次提交多行任务（可同能力或混合文本/产品策划/视觉/审核） | **B** | 一批 = 一个主管根 + 一张共享任务板 + 各行动作对应任务/成员；不同预设可在同板共存 | 不每行/每预设各建一个 Team 或共享面板；不建调度器 |
| 总控台只提交一行单动作，或只从某入口点一个动作 | **A** | 一个官方会话（与页面按钮同一执行规则） | 不需要为了“总控台”三个字而强制 Team；第一版批量面板不提供单行 Team 入口 |
| `local` / `handoff` / `blocked` | 都不走 AI 执行分支 | 既有本地代码；handoff 只打开/预填不发送；blocked 展示缺料/工具 | 零模型调用、零 Skill、零官方 Team 任务 |

**判定原则：** 是否需要 Team 取决于任务本身是否为**多个任务/多个执行者/跨能力预设交接与协作**，不取决于它在哪个页面或以什么入口打开。单页功能默认 A；总控台批量的本行设计是 B。B 中每个子成员执行自己的动作时仍遵守与 A 相同的精确 Skill/版本/校验/证据要求，不另写一套技能执行逻辑。

### 3.4 单页单动作执行时序（分支 A · 无 Team）

```mermaid
sequenceDiagram
  autonumber
  actor U as 用户
  participant UI as 页面 UI
  participant C as Action Catalog + Route
  participant X as 单动作执行入口（复用现有桥）
  participant H as 官方 DSH Host
  participant S as 官方 Skill Registry
  participant B as 业务校验/存储
  U->>UI: 点击明确的 AI 动作并确认输入
  UI->>X: actionId + 输入/引用（不传最终提示词）
  X->>C: 解析动作是否可用、Skill name/version、能力类与预设
  C-->>X: 精确 Skill pin + presetId + 输出校验/要求
  X->>B: 校验权限、必填项、知识/产品/人设引用新鲜度
  X->>H: 一个官方会话：session/create(派生的单一 agentPreset) → session/selectModel(可路由模型)
  Note over X,H: 分支 A 到此只操作一个普通官方会话；不启用 Team、不建任务/子成员、不调用批量接口
  X->>H: 通过官方认可的机制强制加载/调用精确 Skill（不自行注入 Skill 正文）
  H->>S: skills/list + skill 调用或官方显式 skill-invocation
  S-->>H: 返回真实 Skill 指令；记录调用 ID/事件/source
  X->>H: session/prompt(任务输入 + 已授权资料；不含手写页面 Skill 说明)
  H-->>X: 轮询 events/wait 直到终态；返回完整产物及工具/调用记录
  X->>X: 验证精确 Skill 已成功调用 + 版本一致 + 输出合同
  alt 证据缺失/版本不符/加载失败/输出不合法
    X->>B: 记录失败证据，保留草稿与历史；不自动回填
    X-->>UI: 显示 Skill 缺口/失败，不退回普通生成
  else 通过
    X->>B: 生成规范化候选，记录 run/evidence（action、skill、preset、session、receipt）
    B-->>UI: 完成才回填候选；按动作合同显式采用/保存为新版
  end
```

### 3.5 批量/协作编排流程（分支 B · 一个主管根、一张共享任务板、一个面板）

```mermaid
sequenceDiagram
  autonumber
  actor U as 用户
  participant BP as 总控台批量面板
  participant P as 批量计划服务（workbench-business）
  participant C as Action/Skill/Route 合同
  participant T as 一个官方主管根 Team + 按行派生的子成员
  participant E as 统一校验与证据/历史
  U->>BP: 添加多行任务：页面动作/Skill、需求、授权引用、依赖
  Note over U,BP: 仅一批多行/多角色/需协作的任务走本分支；单页单动作走 3.4，不经过这里
  BP->>P: preview(rows)（纯校验，不创建会话/任务/模型调用）
  P->>C: 逐行解析 actionId → Skill/version → 能力类 → 预设；检查引用/容量/完整性
  P-->>BP: 计划预览：每行 Task、Skill、派生预设、依赖、缺口；有阻断则不确认
  U->>BP: 一次明确确认
  BP->>P: confirm(planDigest, mutationId)
  P->>T: 确认一个空白主管根与 Team；按计划建官方任务并配依赖
  P->>T: 对每个可受理任务启动对应预设的官方子成员；写映射回执
  T-->>P: taskIds/memberIds 受理回执（不是完成）
  P-->>BP: 展示工作群/任务板；后续只读官方投影
  T->>E: 子成员实际调用其 Skill 并产出；每行记录 Skill 证据与校验
  E-->>BP: 汇总每行候选/失败/待采用；用户显式采用后回到对应页面版本/历史
```

---

## 4. 核心合同和建议模块

以下文件名/字段名是建议起点，实施者可在评审后调整，但**语义边界不能改**；不要新造另一套与现有目录并行的第六套目录。

### 4.1 唯一动作目录

建议从 `studio-recipes.ts`、`shared/panel-contract.ts` 的页面元数据以及现有页面真实控件清点出一份放在 `shared/` 的权威合同（例如 `shared/studio-actions.ts` + 类型合同）；客户端只从它派生标签/字段，`server/business` 批量服务和生成器也读取同一份。页面标签不重复硬编码。

每个动作最少声明如下字段：

| 字段 | 说明 |
|---|---|
| `actionId` / `pageId` / `label` | 稳定主键，建议 `pageId:action`；标签由唯一目录提供；涵盖现有支持页与已明示待接入入口 |
| `kind` | `skill-ai`（必须真实调用 Skill）、`local`（纯本地）、`handoff`（只打开/预填原生对话不发）、`blocked`（缺工具/授权） |
| `skillName` + `skillVersion`（仅 `skill-ai`） | 精确稳定 Skill 名称与版本 pin；不写“可选提示词”或空字符串兜底 |
| `requiredCapabilities` / `requiredTools` | 如文本创作、产品策略、视觉制作、独立审核；如 `skill` 工具、`codex_image_generate` 等；按实际权限能力核对，不能仅看目录名 |
| `inputs` | 白名单字段、类型、必填、长度/数量上限；一次只取该动作需要的内容 |
| `references` | 允许的产品/人设/知识库/素材范围；继续复用版本/哈希/授权范围核对，不把全库自动喂给模型 |
| `output` | 规范化输出类型、结构校验器 ID、数量/唯一性/事实/缺失规则；校验必须是确定性业务代码 |
| `adoption` | 手动采用或可自动回填的边界、目标槽位、版本/历史来源、可见的 AI 来源记录；不可覆盖无关草稿字段 |
| `executionOrder` | 单动作是否仅一次显式提交；批量行需要的前置依赖引用规则；严禁自动重发 |

`local`、`handoff`、`blocked` 不绑定 Skill，也不得进入批量 AI 计划。一个页面可以有多个 `skill-ai` 动作：主生成、改写、切入点、大纲等各自绑定；允许两个动作绑定同一 Skill，但必须有同一输入输出合同才可复用，不能把不同任务糊成一个泛化 Skill。

`skill-ai` 默认是分支 A 的**原子动作**：用户点一次，一个官方会话里加载/调用一次对应 Skill 并校验结果。只有该动作被加入分支 B 的批量/协作计划才成为一行任务；动作合同本身不要求创建 Team，也不得因“存在批量面板”而让单页动作先经过批量计划服务。

### 4.2 Skill 资产、官方注册与版本

**资产形态：** 每个 Skill 一个版本化源（例如 `studio-skills/<name>/SKILL.md` + 清单/可选引用），由构建进入独立业务插件产物；不要由页面组件运行时动态拼字符串生成“临时 Skill”。

**官方机制（已安装 `0.3.0-rc.4` 可核对）：**

- `@deepseek-ai/dsh-skill` 提供 `ctx.skills`，宿主/仓库插件可在 `apply()` 中通过 `ctx.skills.register(SkillRegistration)` 注册内存 Skill，或通过 `ctx.skills.registerProvider(...)` 注册提供者；注册返回 disposer，必须随插件卸载清理。
- Skill 的官方名字是 kebab-case；字段至少 `name`、`description`、内容（body）；可选 `whenToUse`、`metadata`、`invocation`（`modelInvocable` / `userInvocable`）。具体必填字段以已安装版本 `lib/types/index.d.ts` 为准，不照本文件猜类型。
- `@deepseek-ai/dsh-tool-skill` 为启用它的 Agent 提供目录与 `skill` 加载工具，并支持用户显式 `/name` 注入（Host 消息来源记为 `skill-invocation`，`form: 'instructions'`）。工具插件需要已验证挂载到实际执行预设，否则不能声称模型能加载 Skill。
- 本地文件系统 Skill 源在 `<projectRoot>/.dsh/skills`、`<projectRoot>/.agents/skills`、自定义目录、`<dshHome>/skills` 等；**不推荐**为了产品页面技能往用户工作区写文件。优先由业务 Host 插件注册产品自带版本化 Skill；如运行时注册无法被目标预设的策略/作用域正确看到，再以运行通过的官方 provider 方案实现，并记录原因。

**产品 Skill 清单字段：**

| 字段 | 要求 |
|---|---|
| 稳定 `name` | 带产品前缀的 kebab-case，如 `no996-studio-viral-titles`（示例；最终名称清点后冻结）；全局唯一，避免与通用 Skill 同名冲突 |
| `version` / `contentHash` | 清单里的版本号 + 注册内容的 SHA-256；目录显示与运行记录都由确定来源计算，不能由模型自称 |
| `description` / `whenToUse` | 准确描述何时用、输入是什么、输出是什么；不要假装能调用未授权工具 |
| `requiredCapabilities` / `requiredTools` | 让 Route 解析到实际预设，并能前置检查工具缺口 |
| `content` | 专业方法、步骤、边界、事实/建议区分、异常/缺料如何说明、各动作具体输出格式与验收；不得把业务存储/权限校验写进 Skill 指令代替真实代码校验 |
| `outputContract` / `failureModes` | 与动作合同对应；缺信息/工具不可用要明确失败或待补充，不得编造结果或假称图片/视频已生成 |

**必须做的 Phase 0 调用方式验证：** 先验证分支 A，再在进入批量开发前验证分支 B；两者是独立闸门。

1. **0A · 单页直连官方调用（页面 Skill 迁移的前提）**：在真实 `session/prompt` 的单个普通官方会话（派生的一个 `agentPreset`，不开启 Team）中用临时隔离 Host 注册一个合成测试 Skill，验证下列官方路径至少一条能给可复核证据：
   - **官方显式调用优先**：输入精确 Skill 触发后，持久事件中有官方 `skill-invocation` 来源或等效官方展开记录，且精确匹配 `name`、成功加载版本正确；不能靠我们的提示词把 `SKILL.md` 正文粘给模型冒充调用。
   - **官方模型 `skill` 工具**：实际预设的模型看到官方目录并按业务要求先以 `skill` 工具加载精确名称；在会话事件中验证同一轮 `name/skill` 参数与成功结果。模型未调用、另调别的 Skill、调用失败或仅正文像样都算失败，禁止退回普通生成。
2. **0B · 批量主管子成员调用（仅分支 B/Phase 4 的前提，不阻挡单页迁移）**：在真实隔离 Host 中验证主管根通过 `subagents.startActivation` 启动对应预设的子成员时，同一套官方 Skill 调用/证据机制仍成立；同时验证不同子成员可以使用不同已注册预设共享同一任务板，至少验证文本等现有预设组合。若 0B 未通过，只停止批量分支，已通过 0A 的页面 Skill 继续独立推进，不能拿 Team 子成员验证替代页面会话验证。
3. 记录真实事件证据、目录版本/哈希、预设实际可调工具和返回产物；若 0A 在现行官方接口上也无法保持真实调用与验真，**停止扩写页面 Skill，向用户报告具体阻塞原因**，不要用伪证据、普通提示词兜底或重构 Runtime 绕过。0B 同理只阻塞批量分支。

**Action/Route 对版本 pin 的规则：** 动作声明精确 `skillName` + `skillVersion`；运行时读取已注册的目录/定义并核对 `metadata.version` 和正文哈希，缺失→`SKILL_NOT_REGISTERED`，版本或哈希不符→`SKILL_VERSION_MISMATCH`；不得静默使用同名新版本。若未来需并行多版本，再单独设计带版本的路由/来源，不私自把版本缀改名。

### 4.3 能力类与官方预设 Route

页面和 Skill 绑定**语义能力类与必需工具**，由版本化的 `CapabilityRoute` 解析到实际注册的官方 `agentPreset`。这样现在先用 4 个预设跑通真实 Skill，以后启用专业预设时只改 Route/预设注册，不改页面和 Skill 资产。分支 A 用派生出的**一个预设**打开普通会话；分支 B 按每行能力派生预设，才可能在同一团队中出现不同预设子成员。

| 语义能力类（建议） | 首期实际路由（已注册） | 目标专业预设（按需启用，不整包复活） | 说明 |
|---|---|---|---|
| 内容写作 / 脚本 / 文案改写 | `no996-text` | `no996-pro-content-creation`（shared，来自 `stage3-routing.ts`） | 可被多个 Skill 共用；同一预设仍必须逐动作调用不同精确 Skill |
| 产品策略 / 定位 / 卖点梳理 | `no996-text` | `no996-pro-product-planning`（shared） | 是否确需独立权限/配额才启用专用预设 |
| 视觉生图 / 改图 | `no996-image`（当前未验证真实生图） | `no996-pro-visual-design`（shared） | 必须具备真实图片 Skill、授权工具和附件回执；否则动作 `blocked` |
| 独立审核 | `no996-review` | 先保留 `no996-review`；确有品牌规则再按需引入专用审核者 | 审核只读，不修改原稿 |
| 分析 / 洞察 | 暂缓 | `no996-pro-analysis` 目前 `candidate-unverified`，禁止直接上线 | 只有工具、权限、真实 Skill、输出验收后才启用 |

补充规则：

- `no996-team-lead` 继续做批量根团队主管；旧模板专用总指挥/专业预设只有在真正接入组织模板时才逐个启用，不恢复全部 29 个旧 ID。
- 修改预设注册或主管的 `allowedAgentPresets`，必须修改 `shared/team-presets.ts` / 相关权威路由并运行 `scripts/generate-team-presets.mjs` 生成、`--check`、真实 Host 测试；不得手改生成包，也不要直接照搬整个 `STAGE3_PROFESSIONAL_PRESET_CATALOG`。
- 一个 Skill 只需所需的能力类与工具；单页/批量都由 Skill 自动推导实际预设（单页直接用于一个官方会话，批量用于每行成员派生并在预览中显示）。客户端不能自由注入 `agentPreset` 绕过合同，也不能因预览显示了某预设就提前建成员。

### 4.4 单动作执行入口与证据（分支 A；其 Skill/校验规则同时约束分支 B 的成员）

将现有 `studio-execution-bridge.ts` 收口为一个**薄的**单动作执行入口（可以是客户端辅助模块，不另建 Host 服务、守护进程或通用工作流引擎）；页面不得再直接 `adapter.submit` 自由提示词。它只完成一次原子动作：

1. 读取动作合同，拒绝未知/停用/`blocked`/非 AI 动作误入；
2. 校验 owner、空间权限、输入白名单、引用授权与版本/哈希；`StudioKnowledgePicker`/引用新鲜度逻辑继续复用；
3. 解析精确 Skill 注册与版本，解析 `CapabilityRoute` → 实际 `presetId` + 模型可用路由（复用已修好的 `session/selectModel` 规则）；
4. 新建一个普通官方会话（一次动作一个官方会话；**不创建主管 Team、不建官方任务、不启用 Team、不开子成员、不申报批量席位**），写入仅包含任务输入与授权资料的用户消息；**不把页面 `outputHint` 或 Skill 正文手拼进提示词**；
5. 用 4.2 已验证的官方方式加载/调用精确 Skill，保存调用证据后才允许把正文当成功；
6. 校验输出 Schema、数量、去重、必要字段和事实/建议边界；结果进候选，按动作合同确认后回填或等待显式采用；
7. 记录证据（建议复用并扩展现有 run 记录，草稿/版本/历史仍归现有存储）。分支 B 的子成员另在证据中带 `taskId/memberId`，分支 A 不需要这些字段：

| 证据字段 | 含义 |
|---|---|
| `actionId` / `actionContractVersion` | 哪个页面动作、哪份合同版本 |
| `skill.name` / `version` / `contentHash` / `provider` | 实际注册且被调用的精确 Skill；必须来自官方目录/事件与构建清单，不来自模型自述 |
| `invocation.mode` / `toolCallId` / `sourceKind` / `seq` / `turn` | `tool` 或官方 `skill-invocation` 的来源、调用 ID、结果序号；缺失即失败 |
| `presetId` / `model.provider` / `model.model` | 实际官方预设与真实模型；路由发生变化可审计 |
| `sessionId` / `requestId` / `runId`（分支 B 另加 `taskId` / `memberId`） | 分支 A 可定位到那一个官方会话；分支 B 可定位到任务板/子成员；不另存聊天正文库 |
| `inputDigest` / `outputDigest` / `validation` / `adoption` | 输入白名单摘要、产出校验、采用与版本来源；只存必要证据，不复制凭据或整库资料 |

**错误口径：** 未配置模型、预设缺失、Skill 未注册／版本不符、工具缺失、未实际调用 Skill、调用失败、输出不合规，都应在页面明确显示对应缺口；不得自动降级为“普通提示词生成但报完成”，也不得为了补齐失败而自动开 Team 重做。取消/超时/运行中沿用现有不伪造结果原则。一个页面若确实需要多角色协作，应把产品动作设计成显式的分支 B 工作流，而不是在分支 A 内偷偷创建多个会话/成员。

### 4.5 批量与协作合同、接口和展开规则（仅分支 B）

本节的 `preview/confirm`、主管根、Team 任务和子成员机制**只服务分支 B**。分支 A 的单页动作不调用这些接口，不要求先创建主管根或任务，也不因“未来可能批量”而预建成员。总控台批量面板提交同一批多行时共用一个主管根、一张共享任务板和这一个面板；不同行可以派生不同官方预设，由同一板上的对应子成员认领，这是官方 Team 原生支持的混合预设协作，不是每行各建一个 Team。

**批量行（客户端只提交业务输入，不提交最终预设或 Skill 正文）：**

```ts
interface StudioBatchRowInput {
  readonly rowId: string                 // 本次计划内稳定 id
  readonly actionId: string              // 来自唯一动作目录；必须是 skill-ai
  readonly instruction?: string          // 该行动作需要的补充要求（受长度/安全校验）
  readonly input?: Record<string, unknown> // 动作白名单字段
  readonly references?: readonly AuthorizedReference[] // 继续走现有授权/哈希/范围
  readonly dependsOn?: readonly string[] // 行级依赖 → 官方 task blockedBy
  readonly target?: { readonly pageId?: string; readonly projectId?: string | null; readonly deliverableRef?: string }
}
interface StudioBatchPlanRequest {
  readonly rows: readonly StudioBatchRowInput[]
  readonly leadSessionId?: string        // 留空则复用现有 startTeamRoot 新建；非空必须是本空间空白主管根
  readonly clientMutationId: string      // 幂等/去重依据之一，不生成内容
}
```

**建议接口（仍在现有 `workbench-business` 插件和同一个 `createTeamInitializer` 能力内）：**

- 保留现有 `/local/v1/stage3/initialize` 旧行为兼容；新增同一服务内的 `POST /local/v1/stage3/batch/preview` 与 `POST /local/v1/stage3/batch/confirm`（或给 initialize 加显式版本化的 `plan` 分支，二选一，不另起业务服务/调度器）。
- `preview` 纯读取/计算：校验 owner、动作存在且启用、Skill pin 与 Route、引用权限、依赖无环/存在、目标引用有效、官方容量上限（`agents.capacityOf`、最大深度、Team 可用）；返回每行 `{rowId, actionId, skill:{name,version}, capabilityClasses, resolvedPresetId, requiredTools, missing, blockedReason}`、计划摘要/哈希与阻断原因。**零模型调用、零任务创建、零会话创建（只读已有会话投影允许）。**
- `confirm` 必须带 preview 的计划摘要/版本与幂等 id；只在用户明确确认后：
  1. 复用 `startTeamRoot` 准备/核对空白 `no996-team-lead` 根并开启 Team；若根不是主管、已有任务/成员或内容，明确拒绝或先在 UI 选「新一批」新建根，不复用正在运行/已有任务的根；
  2. 在官方 `agentTeams` 上逐行 `createTask`，维护 `blockedBy`；**official board 是任务状态唯一事实源**，本业务只保存 action/skill/preset/task/member 的映射回执，不复制/驱动任务状态；
  3. 使用官方 `subagents.startActivation` 为每行启动或按明确规则复用可续聊成员；初始建议一行一任务一成员，多行可以得到多个相同预设的不同成员，不把不同 Skill 行吞成一个无主任务；复用既有成员只允许用户明确选择且仍建独立任务、记录原会话；
  4. 依赖 DAG 继续沿用 `initializeTeam` 的可靠模式：先建依赖任务，再逆序注册成员；受阻任务不提前指派，上游实际 `send_message` 交接后下游核对并认领；子指令包含 Skill 调用要求、任务/依赖/完成条件与安全边界，不包含我们自己拼的 Skill 正文；
  5. 按最新 revision 更新并只记录受理回执；已经有成员/任务或回执不明时，**先回读官方工作群/任务板，不自动重试/重复启动**；
  6. 容量按现存官方能力预估；超限时 preview 报阻断/让用户显式拆批，不排后台队列、不自动扩容、不循环轮询重派；
  7. 每行输出在官方子会话与其真实任务中可查；结果通过业务校验后才成为候选/交付物，**不自动覆盖页面草稿**；采用仍走显式采用/版本历史。

**同一共享任务板与不同预设的结论：**

- 一批=一个主管根 + 一张共享任务板；成员可以来自不同预设（例如内容写作路由到内容专业预设、产品分析路由到产品策划预设、审核路由到独立审核预设）；
- 共享任务板属于根团队，不属于某个成员预设；不能让普通文本预设单独当批量根；
- 多批 = 多个主管根/多张板；不把不同批硬塞进同一根导致串任务/错交接；
- 固定三种架构保留为内置模板，**只是预置的批量行组合**，最终仍落到同一个 Action/Skill/Route 展开机制，不再在 `initializeTeam` 里维护特殊路径。

### 4.6 非 AI 动作和阻塞能力

- `local`：保存草稿/版本、复制、历史查看、删除、采用、人工编辑、仅打开已有会话等，走现有页面与存储，零模型 RPC；测试必须断言请求数 0。
- `handoff`：只打开/预填官方对话，不创建任务、不发送；用户自己发送后才进入普通会话。
- `blocked`：例如尚未授权的图片生成、音频合成、数字人视频、扩展安装/采集。UI 必须显示缺什么（工具／授权／接入），不能列入可确认批量计划，也不能拿文本执行冒充。
- 现有 4 个视觉页先做动作级清点：纯文字方案/大纲动作可以绑定文本 Skill；真正生图/改图动作必须绑定视觉 Skill 且需 `codex_image_generate` 的真实授权、回执和附件验证，未授权前保持 `blocked`。

---

## 5. 17 页动作迁移清点（Phase 1 必须逐项核对实页后冻结）

> 下表用于确定工作范围，不代表每页只有一个动作。实施时以实际按钮、事件和 `adapter.submit` 调用点为准；任何今天会调用 `adapter.submit` 的模式都必须归到唯一动作合同，不能留下“直接提示词”旁路。
>
> **分支归属：** 下表中的单次生成、改写、卖点、定位、大纲等默认是分支 A（一个官方会话直连，无 Team/Task）；同一页面重复点击是多个独立 A。只有另设的“整套、多行、多角色或需审核交付”主动作才进入分支 B，具体是否存在由逐页清点确认。

| 页面 `pageId` | 现状真实主路径 | 目标动作处理（示例 Skill 名仅用于命名约定，清点后冻结） | 备注 |
|---|---|---|---|
| `persona` 人设账号卡 | 页面 AI 分析定位候选，走文本预设 | 主定位动作绑定 `no996-studio-persona-positioning`；其他 AI 辅助动作逐个绑定 | 简易/高级/问卷等本地交互不造 Skill；实页按钮清点 |
| `product-hub` 产品中心 | AI 提炼卖点返回候选，未自动写入表单 | `no996-studio-product-selling-points` | 真实模型输出解析、事实/建议区分、采用后才更新已有逻辑保留 |
| `position` 产品定位 | 选择/填写产品后 AI 分析定位 | `no996-studio-product-positioning` | 依赖产品选择必填，走授权/权限校验 |
| `titles` 爆款标题 | 生成与改写，当前各页自有提示词/解析 | 生成 `no996-studio-viral-titles`；改写单独动作/合同；数量与去重确定性校验 | 作为首个纵向切片候选（已有 UI 真实模型证据可做基线） |
| `video-script` 视频脚本 | 生成脚本，另有结构拆解本地/辅助 | `no996-studio-video-script`；结构拆解若纯本地标 `local` | 实际 UI 真模型长任务耗时需预算，不当作模型失败 |
| `live-script` 直播脚本 | 生成直播口播/环节脚本 | `no996-studio-live-script` | 同上；不伪造音频/视频 |
| `xiaohongshu` 小红书工坊 | 生成、AI 策划切入点、文字大纲、智能改写，共 2 处 submit | 主稿、切入点、文字大纲、改写分别动作；可共享同一小红书写法 Skill 仅在合同相同且输出区分时复用 | 大纲仅文字、不生成图片；改写只改受影响部分 |
| `wechat-article` 公众号工坊 | 主稿/改写等 2 处 submit，另有 3 切入点、文字大纲 | 与页面实际按钮逐动作绑定；文章/角度/大纲/改写各自校验 | 明确文字产出，不伪装排版/发布 |
| `moments` 朋友圈运营 | 生成周计划；本地排期/日历/查看计划 | AI 周计划绑定 `no996-studio-moments-plan`；排期、选择日期等 `local` | 不自动定时发送 |
| `copy` 通用文案 | 立即生成、保存版本、带到对话 | `no996-studio-copywriting`；保存/复制/采用 `local` | 保留主题、卖点、受众、目标及事实/建议校验 |
| `voice` 配音工坊 | AI 改写口播文稿；初级/高级文本模式；音频未接入 | 改写/拆段各为文本 Skill 动作；试听、音频合成、克隆 `blocked`/`local` | 绝不声称生成音频 |
| `digital-human` 数字人 | AI 改写当前台词；形象/成片未接入 | 文本改写/逐段台词 Skill 动作；视频合成 `blocked` | 不伪造视频/音频 |
| `extension` 采集与素材 | 安装/连接/采集待接入；勾选素材可 AI 整理文本 | 素材整理文本绑定 `no996-studio-material-organize`；安装/采集/同步标 `blocked` 或 `local` | 未选择素材的按钮不能偷偷调用 AI |
| `product-images` 产品细节图 | 视觉页内文本方案/局部改写 + 图片预设 | 文本规划动作可绑文本 Skill；生图/改图需视觉 Skill + 工具授权，否则 `blocked` | 必须真实工具回执/附件，不用文字方案冒充图 |
| `posters` 模板海报 | 视觉页，当前文本/提示处理；无真实生图验收 | 同上，绑定海报 Skill 与视觉路线；授权前 `blocked` | 不虚构已完成海报 |
| `poster-remake` 海报复刻 | 视觉改写/参考说明；参考图未上传 | 仅授权参考图后调用视觉 Skill 与工具；否则明确补充/阻塞 | 不因记图名就当已上传 |
| `detail-page` 电商详情页 | 视觉改写/分屏策划；无真实出图 | 文本分屏规划可绑文本 Skill；实际生图按屏绑定视觉 Skill/工具，未接入阻塞 | 仅生成真实附件才能产出图片 |

验收要求：清点后每个提交调用点都能映射到 `actionId` 或删除死代码；不允许再有 `adapter.submit({pageId,mode:'rewrite',...自拼提示词})` 直接绕过动作合同的路径。

---

## 6. 分阶段实施计划与退出条件

### Phase 0A：单页官方 Skill 调用可行性闸门（先做，分支 A 与页面迁移的前提）

**任务：**

1. 在隔离真实 DSH Host 中临时注册一个合成测试 Skill（不改 Runtime、不改生产页面），验证官方 `ctx.skills.register` / provider + `dsh-tool-skill` + 实际能力预设（先用 `no996-text` 等现行预设）的组合；
2. 通过普通单官方会话（**不开启 Team、不创建任务或子成员**）验证真实加载/调用该 Skill 并捕获证据（工具调用及结果或官方 `skill-invocation` 来源）；
3. 验证目录版本/哈希可见方式、预设可调工具、单动作调用边界；输出最小验证报告和选定官方调用方案。

**退出条件：** 至少一条官方路径在真实 Host、真实文本模型、单个官方会话下稳定通过，且有原始事件/回执可复核，且该动作不产生 Team/任务/成员；没有通过就把具体失败证据写清并停在上游，不开始批量造 Skill。

### Phase 0B：主管子成员官方 Skill 调用闸门（仅分支 B，进入 Phase 4 前完成）

**任务：**

1. 在隔离真实 DSH Host 中建立合规空白主管根，验证 `subagents.startActivation` 启动的不同已注册预设子成员能通过同一官方路径真实加载/调用精确 Skill，并捕获子会话事件证据；
2. 验证同根不同预设子成员能共用一张官方共享任务板、各自认领/完成；核定目录/版本/工具限制在子成员上的差异；输出最小报告。

**退出条件：** 分支 B 的真实 Host 子成员调用与混合预设共享板验证通过，有原始证据可复核；**此项只作为 Phase 4 的前置，不阻挡 Phase 1–3 的单页 Skill 闭环。** 若失败，只暂停批量分支并报告原因，不把单页功能改造成 Team 来绕过。

### Phase 1：收口合同和目录（不改页面体验也可先做）

**任务：**

1. 把页面元数据、动作模式、输入/输出/采用规则合并成唯一权威动作合同和 Skill 清单（`shared/`）；现有 `studio-recipes.ts` 只做展示适配或逐步退役；
2. 从 17 页逐动作清点：分类 `skill-ai`／`local`／`handoff`／`blocked`，冻结首批必要 Skill 名称与版本 pin；
3. 定义 `CapabilityRoute`（先映射到现有 4 个预设）和 `StudioSkillManifest` 类型/校验；制定生成或打包流程，禁止手写生成物；
4. 写合同单测与目录完整性检查：唯一性、未知/失效路由、空 Skill、引用/输出规则、现有草稿兼容读取。

**退出条件：** 页面、单动作执行入口以及后续批量服务都只读同一份合同；单页实现不依赖批量服务存在；17 页清点无漏项；不再新增散落的页面配方或 `outputHint` 旁路。

### Phase 2：Skill 包、注册和第一个纵向闭环

**任务：**

1. 实现 Studio Skill Host 插件/构建：将版本化 `SKILL.md` 经官方 `ctx.skills.register`（或验证后的官方 provider）注册；随 Host reload/dispose 清理；不写用户个人目录；
2. 做 1 个主生成 Skill + 1 个次级 Skill（优先从标题页生成/改写或产品中心卖点切），接入 4.4 的薄单动作入口（分支 A）；
3. 把真实 Skill 调用、证据记录、版本 pin、缺失/失败阻断、输出校验、回填与采用走通；**整个过程使用普通官方会话，不创建 Team、共享任务板、任务或子成员**；可保留现有草稿/历史记录结构和旧数据读取；
4. 用真实免费文本模型验收：成功时看到真实调用证据和正确回填，且网络/事件中无 Team/任务创建；注销该 Skill/停用插件/换版本/模型不调用时明确失败且不普通生成冒充；
5. 建立逐页 Skill 作者模板与评审门槛：写清场景、输入、过程、输出格式、事实/建议边界、禁止事项、验收清单；先评审后批量编写。

**退出条件：** 一个页面的两动作真实 Skill 闭环在单官方会话中通过，且自动测试覆盖“目录可见但没调用”“调用失败”“版本不符”“输出不合规”全部阻断与“未调用任何 Team/task API”；否则不扩到全部页面。

### Phase 3：全部文本页与明确次级动作迁移

**任务：**

1. 按第 5 节分批迁移 13 个文本页所有 `skill-ai` 动作；每页至少主生成真实 Skill；切入/大纲/改写等不同输出合同分开；
2. 移除页面对 `outputHint` 和自行拼专业提示词的依赖，仅保留表单到结构化输入的转换、展示层回填；
3. 视觉页仅先迁移已定义的文字规划 Skill；真正生图和音频/视频仍 `blocked`，直到得到授权和真实工具回执；
4. 更新页面 UI 显示：动作绑定的 Skill 名称/版本、当前路由预设或不可用原因、真实执行/候选/失败状态；不向用户展示内部提示词冒充 Skill；
5. 本阶段每个页面按钮都是分支 A；不为了迁移页面而新增 Team、任务板或批量调用。

**退出条件：** 全量 17 个 `adapter.submit` 调用点归零或只剩 4.4 的薄单动作入口；文本页真实模型逐页通过普通官方会话看到对应 Skill 调用证据与合格产物；单页动作没有 Team/task/member 请求；任何本地动作零模型 RPC。

### Phase 4：批量后端计划和复用官方 Team（仅分支 B；0B 通过后独立实施）

**任务：**

1. 实现在同一 `workbench-business` 插件内的 `preview`/`confirm`（计划合同、权限、引用、容量、依赖、幂等）；**分支 A 单页动作不调用这些接口、不依赖本阶段上线**；
2. `confirm` 只复用官方 `agentTeams.createTask`、`subagents.startActivation`、`agentTeams.updateTask`、现有 `initializeTeam` 流程；按行解析 Skill/能力类/预设，不同行可得到不同预设子成员，同一根共享任务板；
3. 将现有 `quick/parallel/delivery` 表达为同一批量计划系统的内置多行模板（先兼容），不保留专属硬编码旁路；它们是批量分支的模板，不是单页动作的前置；
4. 写完整隔离真实 Host 测试：一次批量的多行派生不同预设成员共用一个主管根/共享板、依赖、回执不明不重发、容量不足拒绝、非主管根拒绝、无 Skill 行不允许确认、无模型 preview 零调用；
5. 对代表行用真实免费文本模型跑小批量，验证实际子会话 Skill 调用与产物成交接；未验证的图片行在 preview 阻断。

**退出条件：** 任意合法文本 Skill 的批量行可从 preview→confirm→同一个官方任务板/对应成员→真实 Skill 证据→交付候选完整追溯；没有另建调度器/任务状态库；单页单动作仍可在没有任何 Team/任务创建的条件下独立通过其回归。

### Phase 5：总控台批量面板与结果采用

**任务：**

1. 在 `Stage3Home`/总控台加批量/协作面板：多行添加动作（或 Skill 对应页面动作）、补充要求、授权引用、依赖、目标；预览显示每行 Skill/版本、派生预设、缺口；一次确认；**一个面板/一批只对应一个主管根与一张共享板，多行可混合预设；单行入口仍走分支 A，不强迫组队**；
2. 复用 `GroupWork`、官方任务投影、`agentRouting`/可续聊成员导航；删除或继续隔离未挂载的旧 `CollaborationPanel`，不要形成第二入口；
3. 批量子会话输出经与单动作相同的校验和证据进入候选/交付，用户显式采用后只回填目标页面版本；失败行清楚显示，不覆盖人工稿；
4. 真实 Chromium 回归：多行动作/不同能力类/依赖/取消/回执不明/容量阻断/采用后草稿版本；真实免费模型至少覆盖一批文本行；
5. 逐步启用专业预设（先 shared 的 product-planning/content-creation/visual-design，需哪个启用哪个），更新生成器/Route/验收；退役或冻结不再使用的旧目录。

**退出条件：** 用户可在一个批量面板里把不同 Skill 任务分给同一主管团队的不同预设成员并看到真实结果；单页单动作仍直接在一个官方会话完成且无 Team/任务副作用；所有新增页面只实现 UI + 引用动作合同，不再新增重复执行代码。

---

## 7. 验收与测试矩阵（所有阶段累计）

| 类别 | 必须验证 | 通过标准 |
|---|---|---|
| 合同唯一性 | 页面/动作/Skill/预设映射 | 每个 UI 可触发 AI 动作都有唯一 `actionId` 和精确 Skill/version；未知、空、停用、阻塞动作不能执行/进批量 |
| 单页直连不组队 | 单页一次 AI 动作的官方 RPC/事件 | 只创建一个普通官方会话、派生的一个预设并真实调用其 Skill；不启用 Team、不建主管根任务板、不呼叫 `agentTeams.createTask` / `subagents.startActivation` / `batch/preview` / `batch/confirm`；同页重复点击是两个独立单动作，不因为页面或总控台位置被强制 Team |
| 真实 Skill 调用 | 官方目录 + 分支 A 普通会话 + 分支 B 子成员 | 两条分支都验证精确 Skill 真实加载/调用：有 `skill` 工具调用与成功结果或官方 `skill-invocation` 来源记录；仅正文正确、目录可见、模型自称不算；0B 未过只停 B |
| 负向阻断 | 缺 Skill、错版本、工具缺失、未调用、调用失败 | 明确错误、无成功回填、不降级普通生成、不新建后续任务/重复派工；分支 A 不自动开 Team 重做 |
| 输出校验 | 各动作确定性 Schema/数量/去重/事实边界 | 不足数量不补造；不合法不进候选；合法候选按合同采用，草稿版本可追溯 |
| 本地与交接口 | copy/save/history/delete/adopt/open chat | 零模型调用、零任务创建、零假 Skill；handoff 绝不自动发送 |
| 批量计划（仅 B） | preview/confirm、同批多行、不同能力类、依赖 | 一批只对应一个批量面板、一个主管根与一张共享任务板；preview 零模型/零任务；confirm 一次；每行实际预设与 Route 一致；不同预设子成员共用一个主管共享板；DAG 用官方任务依赖；不按行/预创建多个 Team 或面板 |
| 幂等与失败 | 重复确认、并发/其他窗口改根、回执超时/不明、容量/深度不足 | 不重复建任务/成员；先回读官方板；未知不自动重试；无新调度器/重试队列 |
| 真实隔离集成 | 真实 DSH Host，临时 `DSH_HOME`/数据根/合成资料 | 先假适配器测协议；真实免费文本模型先验分支 A 代表页面 Skill（无 Team/任务），0B 通过后另验分支 B 一批多行；图片/音频未授权不算通过 |
| 浏览器实际交互 | 真实 Chromium 单页直连、批量面板混合预设、刷新/host 投影、采用 | 单页操作无 Team/task/member 侧作用且能回填；批量批内 task/member/session 可定位；回填只发生校验后；历史/版本不丢人工编辑 |
| 兼容与清理 | 旧草稿/历史/runs 读取、旧预设账号、旧测试 | 不自动迁移旧 ID；旧数据不丢；不再保留绕过 Action 的直接 submit；测试基线如实报告 |

---

## 8. 迁移、开关与回滚

1. **按动作灰度**：每个动作有启用开关/可用性判定，只有合同存在、Skill 版本已注册、所需工具可用且 Route 验证通过才开放新路径；不满足则显示明确原因或保留旧路径为临时兼容并标待退役。不要把“开关关闭”伪装成新架构通过。
2. **兼容旧草稿和会话**：不删除用户旧会话、版本、历史；旧 `studio` 记录只读兼容。旧 `no996-*` 预设不自动改名或切换正在运行的成员。
3. **预设 Route 版本化**：先使用 4 个现行预设在测试/灰度验证；再按能力类切换少量专业预设。切换记录版本；迁移不覆盖运行中任务，不自动重发历史任务。
4. **回滚边界**：新动作入口可按开关停用，保留人工查看/复制/保存/历史和已有官方会话；已受理任务继续按官方绑定对账，不批量取消/删除；回滚不删证据。
5. **清理旧资产**：`STAGE3_TEAM_TEMPLATES`、旧 `STAGE3_PROFESSIONAL_PRESET_CATALOG`、未挂载的 `CollaborationPanel`、旧 routing 候选，在对应替代测试通过后明确标冻结/删除；不要继续在其上扩写。

---

## 9. 未决点、风险和明确不做的事

### 必须由实施 spike／产品评审确认

1. 官方显式 Skill 调用的准确可用形式：**0A** 在普通 `session/prompt` 单会话中两种官方路径（显式 `skill-invocation` / 模型 `skill` 工具）的取舍；**0B** 在 `subagents.startActivation` 子成员中同样验真。0B 失败只阻断批量分支，不应把单页改造成 Team 绕过。
2. 首批逐页 Skill 的领域内容与验收标准需要产品/业务负责人评审；不能由实施 AI 写一句通用提示词就宣布完成。
3. 各页次级动作清单和输出 Schema（尤其生成、改写、切入点、文字大纲、周计划、素材整理）；判断哪些是 `local`、哪些要独立 Skill。
4. 目标专业预设逐个启用范围及权限/工具差异；先根据实际需求启用，不预先全开。
5. 批量规模与官方并发/深度容量、UI 席位显示与超量处理（显式拆批，不做自动排队）；如未来要更大并发，先另立设计。
6. 过度编排风险：不要把“总控台可混合预设”扩散为每个页面/每次点击都开 Team、建任务、走预览确认；代码评审以第 3.3 节判定表和“单页直连零 Team/task 调用”测试为硬边界。

### 不在本次范围

- 不改 DSH Runtime、不新增 npm 依赖、不替换官方 Skill/Agent/Team 引擎；
- 不新建聊天 UI、消息发送器、模型代理、任务调度器、持久任务库、后台重试队列；
- 不做真实生图／图片上传与参考图识别／音频合成／数字人渲染／视频剪辑去冒充文本 Skill；
- 不读取个人 profile/凭据，不用真实个人知识库/MyBrain/素材做验收；
- 不自动平台发布、不自动覆写人工稿、不自动重试失败任务；
- 不做脱离本架构的旧 SDK 链、29 旧岗位全量迁移或发布/切入口。

---

## 10. 建议的首批交付拆分（供开 PR/任务用）

| 编号 | 交付物 | 依赖 | 关键验证 |
|---|---|---|---|
| T0A | 分支 A Skill 调用 spike 报告 + 最小隔离单会话测试/证据 | 无 | 真实 Host、单个普通官方会话、无 Team/任务、官方注册/加载证据；选定单页调用方式 |
| T0B | 分支 B 主管子成员 Skill 调用与共享板 spike 报告/证据 | 无；可在 T0A 后独立进行，不阻塞 T1–T3 | 真实隔离 Host 中主管子成员能调用 Skill、不同预设可共板；若失败只阻断 T4 |
| T1 | `StudioActionCatalog` + `StudioSkillManifest` + `CapabilityRoute` 类型/目录校验 + 17 页动作清点表（标 A/B 动作归属） | T0A 可并行起草，单页路由策略由 T0A 校准 | 唯一权威合同；所有现有 submit 调用点归位或标退役；单页原子动作不被强制批量 |
| T2 | Studio Skills 构建/注册插件 + 首个页面 Skill 包（含版本/哈希） | T0A、T1（首 Skill 清点） | `skills/list` 可见；真实调用/版本不符/缺失负向测试 |
| T3 | 薄单动作执行入口 + 证据字段 + 首个页面全动作迁移（分支 A） | T2 + 现有 `studio-execution-bridge`/存储 | 真实免费模型在**一个普通官方会话**成功、无 Team/task 创建 + 无 Skill 不生成；已有标题/产品卖点回归 |
| T4 | 批量计划合同 + `preview`/`confirm` 服务（分支 B，普通文本混合路由、依赖、容量、幂等） | T0B、T1–T3 | 真实 Host 隔离中一批多行/不同预设共用一个主管根与共享板；preview 零调用、回执不明不重发 |
| T5 | 余下文本页迁移（A）+ 总控台批量/协作面板（B）+ 真实 Chromium/模型验收 | T3、T4 | 单页仍直连无 Team；批内多行不同动作/不同预设共享任务板；结果显式采用；旧数据兼容 |
| T6 | 选定的专业预设 Route 启用与旧目录/旧入口清理 | T5 | 分批灰度；真实 Host 预设/白名单验证；无旁路残留 |

**交付完成的最终判据不是“13 页都能返回像样文案”，也不是“所有页面都建成 Agent Teams”，而是：**

1. **单页功能直连**：每次 AI 动作从页面定位到唯一 Skill 与版本，在一个普通官方会话中留下真实调用证据并完成校验/候选/回填；**不创建 Team、主管根、任务板、任务或子成员**。本地动作零模型调用。
2. **总控台批量/协作**：同一批多行任务共用一个主管根、一张官方共享任务板和一张面板，不同 Skill 按能力路由到对应官方预设子成员真实受理、执行、校验和交付，且缺 Skill/缺工具/失败时明确阻断，不靠提示词或写死架构冒充完成。
3. **边界独立**：单页闭环不依赖批量服务上线；批量闸门失败也不能反向让页面退化为自由提示词、强制组队或伪造完成。
