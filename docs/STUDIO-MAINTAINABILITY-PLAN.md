# 工作台功能页可维护性审计与重构任务书

2026-12-23 · 当前工作树静态审计 · 供后续 AI 分批实施。**范围已扩展至全部自有插件页面、设置页、记忆、知识库、总控台、侧栏、共享控件与自有业务宿主；第三方扩展插件、DSH 官方源码与生成预设包不在改造范围。** 本轮已完成第一批与扩展批次的主要拆分（执行记录见第 6–7 节）；剩余大文件与后续任务见第 7 节。

**建议先做两件事：把标题和朋友圈重复的复制逻辑接回现有工具；把建立人设的选项、示例和纯函数移出页面。** 前者验证跨页复用，后者验证巨石页面能否在不动保存链路的情况下逐步拆解。不要先造一套组件库，也不要同时重写全部页面。

> 当前开发规范已把本文的长期约束固化到 [开发指南 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 与 [UI 规范第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。后续新增页面、设置分区、插件与业务模块必须按该规范开发，不再把新逻辑继续堆进旧的巨石入口。

## 1. 审计范围与结论

下文 `S/` 指 `plugins/workbench-brand/src/client/studios/`，`R/` 指 `S/restored/`，`T/` 指 `tests/local/rework/`。统计和行号采用首次扫描快照。交付复核时 `persona.tsx` 已从 5,891 行变为 5,877 行，主组件起点从 2699 移至 2696，说明工作树仍在变化。执行前按符号重新定位，勿按行号直接剪切。

按 [pages.ts](../plugins/workbench-brand/src/client/studios/pages.ts#L192) 注册表和 [StudioHost.tsx](../plugins/workbench-brand/src/client/studios/StudioHost.tsx#L183) 实际分支核对：17 个注册 ID，16 个可见入口，由 12 个主要 TSX 文件承载，共 **31,872 行**。11 个文件超过 1,000 行，8 个超过 2,000 行。`position` 旧链接转产品中心，不算独立页面；四个视觉页、两个脚本页分别共用文件。未把 `S/pages/` 同名实现、离线 `src/features/`、公共模块、构建产物重复计入。

- **巨石问题成立，但性质不同。** 人设是单页兼管草稿、候选、存档和记忆；视觉是四页合册；图文两页则有相同交互各做一遍。三类应分别按业务流程、路由、重复交互来拆。
- **已有公共层，接入不一致。** 表格已有四个调用页文件；复制工具也已存在。最划算的工作是统一使用与测试，而不是另建 `BaseTable`、`BaseModal`。
- **配置、示例与真实数据要分开。** 查到了内联选项、列、教程和示例，不据此认定正式结果造假。多数样式已独立为 CSS；风险在于超长样式表、跨页引用和注入顺序。

### 逐页分工表

文件均相对 `R/`。行数为 `wc -l`，S/E 为 TypeScript AST 中直接调用 `useState` / `useEffect` 的次数，含文件内子组件，不含自定义 Hook 内部。它们仅用于定位，不能当成缺陷数量。优先级按改动影响和复用收益，不按长度硬排。

| 批次 | 可见页面 | 文件 | 行数 | S/E | 证据 → 第一刀 | 必守回归点 |
|---|---|---|---:|---:|---|---|
| A | 建立人设 | `persona.tsx` | 5891 | 65/6 | 179 起字段、877 种子卡、2699 主组件、3875 存档、4041 提案 → 见第 3 节 | 旧草稿、显式采用、失败重试 |
| B | 短视频创作、直播脚本 | `script-lab.tsx` | 4321 | 43/14 | 67–324 双套预设、1446 公用表单、2791 提词器、3016/3770 两入口 → 共享表单，分离两个会话 | 镜头排序、直播分页、退出提词器清理计时器 |
| B | 产品细节图、模板海报、海报复刻、电商详情页 | `visual-studios.tsx` | 3121 | 17/2 | 1317 引用编辑、1446 输出、1669 外壳；1752/2077/2443/2759 四入口 → 留一套外壳，每次迁一个入口 | 无图禁止复刻、逐屏状态、附件回执 |
| B | 产品中心 | `product-hub.tsx` | 2974 | 17/2 | 174–186 阶段、章节、提示词，2670 列，2874 弹窗 → 分开分析流程、表格与归档 | 旧 position 链接、三阶段顺序、选中产品不串 |
| B | 采集与素材 | `extension.tsx` | 2561 | 30/3 | 247–353 平台筛选、387 教程、586 BrowserMock、717 主组件 → 先拆平台配置与教程 | 切平台清理无效条件、取消引用、教程不进结果 |
| A | 公众号快捷创作 | `wechat-article.tsx` | 2512 | 9/4 | 227–265 风格/模板、824/893 候选与提纲 → 和小红书配对提取 | 保留长文分节、排版和改写对照 |
| A | 小红书快捷创作 | `xiaohongshu.tsx` | 2479 | 13/3 | 212–234 约束、785/854 候选与提纲、1754 列 → 共用候选交互，保留平台限制 | 标签数量、标题长度、候选过期提示 |
| A | 朋友圈快捷创作 | `moments.tsx` | 2351 | 28/4 | 212 复制、417 周历、501 表单、584 内容卡 → 先统一复制，再拆周历与计划 | 跨周编辑、删除、恢复、复制失败 |
| A | 爆款标题 | `titles.tsx` | 1677 | 23/4 | 50–143 平台/示例/语气、218 复制、1643 放大弹窗 → 复制试点与配置分离 | 单条改写、历史继续、焦点返回 |
| C | 数字人 | `digital-human.tsx` | 1664 | 13/2 | 79 图标、179 分段上限、259 页面 → 拆分段规则与编辑器 | 段数边界、无授权不渲染 |
| C | 配音工坊 | `voice.tsx` | 1347 | 17/2 | 42–57 参数/预设/示例、92 图标 → 分离音色配置与稿件 | 默认值与极值、无能力不假报试听 |
| C | 爆款文案 | `copy-studio.tsx` | 974 | 16/2 | 43–65 平台/风格/目标/别名、932 复制 → 先对照标题别名和复制语义 | 标题正文分离、保留换行、复制失败 |

**相邻热点，另开任务，不并入创作页改造。** 以下是规模和声明初筛，不代表已完成业务链路审计。路径前缀为 `plugins/workbench-`。

| 模块 | 文件与行数 | 建议单独核查 |
|---|---|---|
| 记忆 | `memory/src/client/index.tsx` 4772 | 3896 起多种详情、4282 起活动视图与 4449 输入开关；先拆只读详情，不改 MyBrain 写入 |
| 知识库 | `knowledge/src/client/index.tsx` 4066，`onboarding.tsx` 1918，`panel.tsx` 1582 | 前者有阅读器、树、编辑器、侧栏；先确认挂载与共享状态，再拆只读阅读器和引导步骤 |
| 总控台 | `brand/src/client/stage3/Stage3Home.tsx` 1951 | 253 起主组件；核查视图状态和订阅清理，不动官方输入框 |
| 侧栏 | `sidebar/src/client/SidebarRoot.tsx` 1146 | 155 起容器；按导航、折叠与宿主事件审查，不把业务流程塞进侧栏 |
| 其他业务 | `brand/src/client/studios/restored/DepartmentSkillStudio.tsx` 422 | 55 已有 PANEL_CONFIGS，183/223/229 有复制调用；检查缺少剪贴板时是否误报成功，不按巨石重写 |

## 2. 哪些要共用，哪些要分开

| 现有实现与证据 | 实施决定 | 不要做 |
|---|---|---|
| [clipboard.ts:36](../plugins/workbench-brand/src/client/studios/clipboard.ts#L36) 已支持降级及结构化结果；`titles:218` 和 `moments:212` 有相同 trim、写入、临时 textarea 逻辑 | 两页先调用 `copyTextToClipboard(text.trim())`，取 `.ok`，提示留本页。再评估 `script-lab:2994`、`visual-studios:1312`、人设 Markdown 等 | 不能直接用结果对象作布尔值；不能给所有稿件统一 trim，或无意新增降级行为 |
| [studio-ui.tsx:35](../plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx#L35) 已有泛型表格、字段、操作栏、关闭按钮、分区、步骤 | `moments:2014` 已传 `planColumns`；产品、脚本、小红书的 `columns={[...]}` 改为各业务 `buildColumns(handlers)`，静态列直接常量。保留 rowKey、行选中与操作按钮事件隔离 | 不为四种不同数据造统一行模型；人设只有表格导入，不计为渲染 |
| `R/shared/controls.tsx`、`StudioToast.tsx:110` 已有选择器和弹窗层；人设、产品已使用弹窗层 | 比对标题放大、公众号弹窗的 Esc、遮罩、焦点恢复和滚动锁；语义一致才接入 | 全屏提词器有计时和快捷键，不当成普通确认弹窗 |
| [公众号:824](../plugins/workbench-brand/src/client/studios/restored/wechat-article.tsx#L824) 和 [小红书:785](../plugins/workbench-brand/src/client/studios/restored/xiaohongshu.tsx#L785) 都处理 0 条隐藏、上限 3、过期、增删改与采用，但 DOM 不同 | 先共用候选判断与提示，再按需要抽受控 `AngleCandidates`，输入 candidates/stale/limit，输出 onEdit/onAdd/onRemove/onAdopt。平台负责写回。提纲单独比对 | 不合并两个页面的草稿、平台校验、模板或生成流程；如需大量平台分支，保留两套外观 |
| `R/shared/history.tsx:32/52/109/338` 已有交付定位、键、历史 Hook 和视图 | 业务 Hook 只适配草稿、采用、恢复与冲突；沿用存储和定位 | 不加 localStorage、第二历史库、通用自动保存定时器 |
| `R/shared/restored.css` 1536 行；人设 CSS 2673、素材 2734、脚本 2273；产品、文案、部门页引用 `visual-studios.css`，产品还引用 `position.css` | 先列选择器消费者，再按组件移出共用规则；保留 CSS 文本拼接顺序、作用域、`injectStyle` 和 `--slr-*` 令牌 | 不因定位下线删除其 CSS；不在拆组件时顺手换主题或布局 |

### 配置的归属规则

1. **业务选项**：行业、角色、平台、枚举别名、模板按业务放 `options.ts` / `templates.ts`，使用只读类型与稳定 ID，展示名与持久化值分离。新增选项只改一处定义及测试；旧值能读，未知值按原策略回退。跨端已有 `shared/studio-domains/` 校验时以其为准，不另建枚举副本。
2. **示例与真实数据**：`PERSONA_SEED_CARDS`、`EXAMPLE_DRAFT`、`DEMO_MANUSCRIPT`、教程插画独立放 `examples.ts` 或教程组件。保留原展示与主动选用行为；不能把示例当真实历史、采集结果或 AI 回执。测试 mock 留在测试目录。
3. **列和文案**：含 JSX 的列放业务 `columns.tsx`，不要序列化回调。跨页一致的提示放对应公共组件；业务术语、长教程和提示词单独管理。一次性按钮文字可以留在 JSX。`pages.ts:44` 的“仅内存保存”和人设文件头说明与实际能力需核对，区分默认草稿和手动归档/提案；另开文案任务，先查宿主注入再改承诺。
4. **运行环境**：抽成 TS 常量只能实现集中维护，不能免构建换环境。确有多业务差异才由已有宿主上下文提供经过校验的覆盖项，明确默认值、未知 ID 与缺失配置行为。能力、权限、执行、存储、空间来自现有宿主，不让配置开启权限或替换服务。首轮不加远程配置中心。

## 3. 人设试点：逐步缩小修改范围

入口 [persona.tsx](../plugins/workbench-brand/src/client/studios/restored/persona.tsx#L2699) 保留原路径、命名导出、props、`aiAssistant` 和挂载行为。新建同级 `persona/`，使用明确子路径导入。下面是建议落点，按次序独立验收，不要求一次建齐。

| 任务 | 从原文件迁出 | 落点与完成标准 |
|---|---|---|
| P1 只移静态定义 | 179–296 模块、步骤和选项；394 示例；851 起种子卡与工厂 | `persona/options.ts`、`examples.ts`、必要的 `types.ts`。默认草稿工厂不引用 React；验证字段顺序、ID、初值、示例内容相同，两个草稿互不共享可变对象 |
| P2 纯逻辑 | 665–850 归一化、1191 起进度与摘要、1266 候选解析、1340 存档 Markdown、1392 起提案构造 | `draft.ts`、`candidates.ts`、`archive.ts`、`proposal.ts`；按依赖拆小批。用同一组合成旧草稿、超长输入、缺字段、非法回执做迁移前后对照，不改变截断或校验 |
| P3 展示 | 1847 卡片、1906 预览、1999 目录、2144 选择页、2355 主档案；5336/5431 起弹窗 | `components/` 按视图拆。只传所需值与事件，选择、取消、输入焦点和滚动位置不变；不要把整个 context 和几十个 setter 打包转交 |
| P4 草稿与候选 | 2796 历史、2938/2967 保存、3689 采用及其关联回调 | `usePersonaDraft` 和 `usePersonaCandidates` 分批。保留唯一草稿快照与保存队列、恢复时序、卸载清理；候选未采用不覆盖编辑内容，采用一次只产生原有版本 |
| P5 最后拆写入 | 3875 知识库存档；4016–4045 提案签名、请求 ID、幂等键与回执校验 | `usePersonaArchive`、`usePersonaProposal` 分两个任务。保持显式触发，复用现有客户端。同一失败请求重试保留原键，内容变化重新生成；无有效回执不显示成功，提案不等于正式记忆 |

依赖方向：入口组合视图与业务 Hook；Hook 调用纯函数及既有客户端；纯函数不依赖 React、DOM 或宿主；公共层不反向导入人设。**不要把 3,000 行搬成一个 `usePersona.ts`。** 每步删除旧实现，保持唯一数据源；不通过双写做迁移。

## 4. 给多位 AI 的派工顺序

| 任务包 | 认领范围 | 依赖与交付 |
|---|---|---|
| 0 基线（集成人） | 工作树、测试、公共文件所有权 | 先记录当前未提交与未跟踪文件，尤其 `R/shared/studio-ui.tsx`。确认执行者拿到同一份快照；只从旧提交开工可能丢组件。记录已有失败，不重置他人改动 |
| A1 复制试点 | 标题、朋友圈与对应测试 | 0 后；优先只改调用方，验证空白、拒绝、降级、完全失败四种情况 |
| A2 人设 | `R/persona.tsx` 与新 `R/persona/` | 0 后；先交 P1，再逐项 P2–P5。同一时刻只让一位 AI 写入口 |
| A3 图文 | 公众号、小红书、建议新建 `R/shared/editorial/` | 0 后；两页同一人负责，先交切入点，不同时改提纲和全局样式 |
| B1–B4 独立业务 | 脚本、视觉、产品、素材各一包 | A 试点通过后，按第 1 节拆。共享 CSS 只由集成人改；视觉与产品不可同时迁同一批样式 |
| C 收尾 | 配音、数字人、文案、部门页复制核查 | 按真实复用需求接入；相邻插件另立基线、单独验收 |

A1/A2/A3 可并行，前提是写入路径不重叠。公共 UI、共享样式、入口注册、已有聚合测试、构建产物由集成人单写；各执行者可新增专属测试。发现需要改共享契约先列消费者与兼容方案，等集成人确认。每个小任务独立评审；失败只回退本任务变更，不覆盖工作树。未经授权不提交、推送或发布。

## 5. 验收与防回退

**先保护行为，再移动代码。** [restored-studios.test.mjs](../tests/local/rework/restored-studios.test.mjs#L62) 的 66、242、317、331、341 行会读取固定源文件、导出或控件字符串。只改成 re-export 也可能失败。保留入口函数；控件移入子模块时，先补真实渲染或交互断言，再将源码检查准确指向新归属。禁止删断言、用注释凑关键字或扫描全仓让无关页面代过。

在仓库根按任务选择测试，改前改后同命令对照：

```sh
npm run typecheck
node --test tests/local/rework/restored-studios.test.mjs tests/local/rework/studios.test.mjs
# 人设、产品
node --test tests/local/rework/studio-strategy-domain.test.mjs tests/local/rework/studio-storage.test.mjs tests/local/rework/studio-knowledge.test.mjs
# 图文、朋友圈、标题
node --test tests/local/rework/studio-editorial-domain.test.mjs tests/local/rework/studio-social-domain.test.mjs tests/local/rework/studio-restored-browser.test.mjs
# 脚本、视觉
node --test tests/local/rework/studio-scripts-domain.test.mjs tests/local/rework/studio-visual-domain.test.mjs
# 集成阶段
npm run test:local
npm run build
```

- 现有测试不是全覆盖。标题浏览器用例使用合成宿主，不证明人设写入或真实模型可用。为 P4/P5 增加延迟返回、重复点击、失败重试、切换空间/项目后旧响应不污染新页面的测试。记录通过、失败、跳过及未测。
- 改静态包后按项目规范构建、重启目标 Host 并刷新验证。使用临时 HOME 和合成数据，检查明暗主题、窄屏、键盘操作、关闭后焦点、空态和错误态。核对 16 个导航入口与旧定位链接、历史恢复、交付跳转。不得读取个人资料或真实凭据。
- 保持 `pageId + spaceId + projectId` 挂载隔离、原历史键、动作 ID、官方对话与唯一输入框。图片核验官方附件回执；不直连模型、不模拟成功、不修改 Runtime、预设包或离线预览。记忆/知识库任务先读各自 README。
- 评审时问三个问题：新增行业是否只改配置和测试？修复制降级是否只改一处工具？改提案重试是否不必碰卡片 JSX？若仍需跨多页同步修改，说明拆分未达到目的。建议新增单文件超过 500 行时说明职责，超过 1,000 行时评审拆分点；不机械卡行数，不追溯阻塞存量。

### 可直接复制给执行 AI

> 阅读 AGENTS.md、docs/DEVELOPER-GUIDE.md、docs/UI-DESIGN-SPEC.md 和 docs/STUDIO-MAINTAINABILITY-PLAN.md。只执行任务包【填写编号，例如 A2-P1】，不顺带改功能、样式、接口或其他页面。先核对当前工作树、实际入口、调用者、已有公共实现和源码断言，报告将写入的文件与基线失败；遇到并发改动先协调。先补行为保护，再做最小迁移，保留入口与数据兼容。按第 5 节运行相关检查。交付变更清单、删除了哪些重复实现、行为对照、测试结果与未测项、回退范围及下一步。不要自行提交、推送或发布。

## 6. 全量扩展治理：本轮执行记录

### 6.1 第一批（A/B/C）

| 任务 | 状态 | 结果 |
|---|---|---|
| A1 复制试点 | 已完成 | `titles.tsx`、`moments.tsx` 删除页内重复 `copyText`，改用 `clipboard.ts` 的 `copyTextToClipboard(trimmed).ok`；新增 Chromium 复制行为测试覆盖空白、成功、拒绝后降级与失败 |
| A2 人设 | 已完成第一批 | `persona/` 新增 `types/options/examples/draft/candidates/archive/proposal`；入口 5,877→4,588 行，后续展示组件再拆至 3,197 行；纯逻辑差分验证 590 项一致 |
| A3 图文 | 已完成第一批 | `shared/editorial/angle-candidates.*` 共用候选规则与受控组件，保留公众号/小红书两套 DOM、文案、校验与草稿写回 |
| B1 脚本 | 已完成第一批 | `script-lab/` 拆出 `types/config/model/icons/teleprompter`；入口 4,321→3,294 行 |
| B2 视觉四页 | 已完成第一批 | `visual/` 拆出 config/model/ReferenceListEditor/OutputPane/shell；入口 3,121→2,044 行，保留四个导出入口与无图禁止复刻、逐屏、回执语义 |
| B3 产品中心 | 已完成第一批 | `product-hub/` 拆出 options/types/model/columns；入口 2,974→2,352 行；列渲染与行选中隔离 |
| B4 采集与素材 | 已完成第一批 | `extension/` 拆出 options/materials/requests/icons/tutorial；入口 2,561→1,887 行；平台切换与教程隔离不变 |
| C 其他创作页 | 已完成第一批 | `voice/model.ts`、`digital-human/model.ts`、`copy/model.ts` 分离配置/草稿纯逻辑；`DepartmentSkillStudio` 复制改用公共工具并按 `.ok` 反馈，修复剪贴板缺失时误报成功 |

### 6.2 全量扩展批次（D–J）

| 任务 | 状态 | 结果与新增模块 |
|---|---|---|
| D1 记忆前端 | 已完成第一批 | `workbench-memory/src/client/index.tsx` 4,772→3,391 行；`memory/` 拆出 labels/types/auto-model/filters/activity-model/primitives/auto-views/setup-view/activity-detail-views；保留 MyBrain 唯一写入与既有路由 |
| D2 知识库前端 | 已完成第一批 | `workbench-knowledge/src/client/index.tsx` 4,066→3,687、`onboarding.tsx` 1,918→1,116、`panel.tsx` 1,583→16 行 facade；`knowledge/` 拆出模型、Markdown 链接、侧栏运行时、onboarding 步骤与会话面板；官方 Markdown 阅读器/右侧栏/权限边界不变 |
| D3 总控台 | 已完成 | `Stage3Home.tsx` 1,951→1,182 行；`stage3/home/` 拆出 config/model/navigation/styles/types 与 TopBar/ArchitecturePanel/ViewMenu/DemoBar/HomeFooter/DispatchDialog/Dialog 等受控视图及订阅清理 Hook；重画聊天未改，唯一官方输入框仍在 |
| D4 侧栏与设置编辑器 | 已完成 | `workbench-sidebar/SidebarRoot.tsx` 1,146→776 行，拆出 `sidebar/` 头部/顶栏/工作区/页脚与 layout/drag/search/config/hooks；`workbench-brand/sidebar/NavEditor.tsx` 799→37 行 facade，拆出 `nav-editor/` 受控区块、模型与图标；交付定位/收起行为保留 |
| E1 旧版创作页清理 | 已完成 | 确认 `StudioHost` 17 条路由全部渲染 restored 实现；删除 11 个无生产消费者的旧 `studios/pages/*` TSX 渲染器；保留共享 `*-model/*-store` 模块；旧测试迁移为对共享模型/restored 路由的等价覆盖 |
| E2 总控台子面板 | 已完成 | `studioBatchPanel` 904→390、`groupWork` 677→343、`boardCanvas` 666→372、`PanoramaCanvas` 615→247 行；新增 `stage3/batch/group/board/panorama/panels/` 纯模型与受控子组件 |
| E3 设置分区与侧栏业务面板 | 已完成 | `ProvidersSection` 476→358、`ExtensionsSettingsSection` 382→140、`AgentsPanel` 461→293、`ToolsPanel` 264→143、`ProjectsPanel` 195→129、`AboutFooterAction` 83→39 行；新增 `providers/panels/`、`sidebar/panels/` 只读模型/配置/视图 |
| F1 业务宿主源 | 已完成 | `workbench-business/src/studio-batch.js` 1,388→7 行 facade，拆 `batch/` contract/prompts/evidence/ledger/live/status/service；`studio-delivery.js` 614→6 行 facade，拆 `delivery/` contract/evidence/ledger/service；导出/路由/幂等/隔离契约保持 |
| F2 知识库宿主 | 已完成 | `workbench-knowledge/src/host.js` 4,911→191 行，拆 `server/` config/errors/util/root-policy/library/bridge/inspect/registry/routes/controller；47 个导出与所有 `/api/workbench-knowledge` 路由/鉴权/锁/raw 守卫保持 |
| F3 记忆宿主 | 已完成 | `workbench-memory/src/host.js` 1,281→300 行，拆 `server/` contract/http/http-adapter/settings-store/runtime/auto/native-bridge；MyBrain 唯一库、权限、自动召回与无假回执保持 |
| G1 创作页知识引用 | 已完成 | `studio-knowledge.ts`、`studio-knowledge-refs.ts`、`studio-knowledge-picker.tsx` 改为稳定 facade，拆 `studio-knowledge/` config/errors/transport/knowledge/memory 客户端、refs 模型与 picker Hook/受控视图；`studios.test.mjs` 仅新增新子目录到既有 bundle 输入白名单 |
| G2 图文提纲与配置 | 已完成 | `wechat-article.tsx` 2,456→1,857、`xiaohongshu.tsx` 2,423→1,866 行；`shared/editorial/outline.*` 共用提纲规则/受控面板，`wechat/` 与 `xiaohongshu/` 拆出 options/model/glyphs/render；平台限制与模板保持 |
| H1 共享控件库 | 已完成 | `shared/workbench-ui/client/ui.tsx` 1,292→406 行 facade，拆 `ui/` config/model/base/forms/layout/overlays/menu；`acquireSharedStyle` 单例、Select/Menu/Sheet 可访问性与全部导出保持 |
| H2 创作页共享层 | 已完成 | `restored/shared/restored.tsx` 642→421、`history.tsx` 794→36、`history-preview.ts` 198→10、`controls.tsx` 366→363 行；新增 `shared/shell/` 与 `shared/history/` 模型、Hook、受控视图；存储键/交付关联/窗口事件/导入导出保持 |
| J1 人设展示组件 | 已完成后续 | `persona.tsx` 4,588→3,197 行；新增 `persona/components/` 卡片/预览/目录/字段/引用/弹窗受控组件；主保存/存档/提案 Hook 与副作用顺序未改 |
| J2 脚本视图 | 已完成后续 | `script-lab.tsx` 3,294→1,823 行；新增 `script-lab/views/` 表单/结果/工作区/分页/提示等受控视图及本地状态 Hook；执行、保存、历史、提词器语义保持 |

本轮新增 24 个专项测试文件（共 290 个用例，全部通过），覆盖纯模型、SSR、受控回调与真实 Chromium 行为。开发规范已固化：见 [DEVELOPER-GUIDE.md 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 与 [UI-DESIGN-SPEC.md 第 7 节](UI-DESIGN-SPEC.md#7-可维护性结构规范)。

## 7. 本轮验证结果与剩余事项

### 7.1 已验证

```text
npm run typecheck                         PASS
npm run build                             PASS（brand/business/knowledge/memory/sidebar 产物均已重建）
24 个新增专项测试（290 用例）              290 pass / 0 fail / 0 skipped
npm run test:local（全量，932 用例）        901 pass / 26 fail / 5 skipped
host-auto-update.test.mjs（隔离复跑）       4 pass / 0 fail
```

- 构建产物：`plugins/workbench-brand/lib/client.js`、`plugins/workbench-sidebar/lib/client.js`、`plugins/workbench-knowledge/lib/{host,client}.js`、`plugins/workbench-memory/lib/{host,client}.js`、`plugins/workbench-business/index.js` 已由统一构建重新生成。
- 全量测试的 26 个失败在本轮开始前的同一命令基线上为 26 个；均在既有/并发工作树改动或本机官方依赖状态下存在。分类：控制面/插件策略浏览器用例 7 个、chat 契约与壳层契约 2 个、restored 浏览器旧断言 2 个（title 历史 `<article>` 数量、旧 xiaohongshu 文案正则）、workbench-app 插件清单/适配器 6 个、brand manifest/bundle marker/apply/cold-boot 4 个、business host 路由数 7 vs 8 1 个、stage3 bind-probe 预设枚举 1 个、island provenance hash 1 个、native-views 依赖导出不匹配 1 个；另有 `host-auto-update` 的 missing-root 用例在全量并发下偶发失败（隔离复跑 4/4 通过，属既有 watch/时序波动）。
- 未读取或写入个人数据根、凭据；未修改 `node_modules`、DSH Runtime、生成预设包或第三方扩展插件。本轮未重启当前运行中的 Host；刷新前需由集成/运行人按项目规范重启对应 Host。

### 7.2 仍可继续拆分的大文件（不阻塞本轮交付）

以下入口/模型虽然已从 4–5 千行降到较小体量，但仍超过 1,000 行，后续按同一规范继续：

| 文件 | 当前约行数 | 建议下一步 |
|---|---:|---|
| `plugins/workbench-knowledge/src/client/index.tsx` | 3,687 | 在迁移源码断言后拆阅读器/目录树/编辑器/侧栏视图；后端 `server/library.js` 1,552、`server/controller.js` 1,112 可拆 Skill 投影与 bootstrap job runner |
| `plugins/workbench-memory/src/client/index.tsx` | 3,391 | 拆 `MemoryPanel` 的工具栏/编辑器/提案/自动设置/旧 traces 与会话 store；同步迁移既有源码断言 |
| `plugins/workbench-brand/src/client/studios/restored/persona.tsx` | 3,197 | 继续拆首页/问卷/编辑区渲染块与 P4/P5 保存/采用/存档/提案 Hook；保留写入审批与幂等键语义 |
| `plugins/workbench-brand/src/client/studios/restored/product-hub.tsx` | 2,352 | 拆三阶段视图与归档/候选 Hook；`moments.tsx` 2,324 可拆周历/计划表单/内容卡；`visual-studios.tsx` 2,044 可继续拆四入口执行器（需先迁移固定源码 token 断言） |
| `plugins/workbench-brand/src/client/studios/restored/titles.tsx` | 1,650 | 配置/示例分离与视图拆分；按需接入共享剪贴板降级 |
| `plugins/workbench-brand/src/client/studios/restored/digital-human.tsx` / `voice.tsx` / `copy-studio.tsx` | 1,575 / 1,272 / 867 | 按现有纯模型边界继续拆编辑面板与执行 Hook |
| `plugins/workbench-knowledge/src/client/onboarding.tsx` | 1,116 | 继续迁出 `ChooseView`/`ConfirmView` 等步骤（先迁移对应源码断言） |
| `plugins/workbench-brand/src/client/stage3/Stage3Home.tsx` 及子模块 | 1,182 | 拆剩余首页/视图状态编排与执行回调，保持官方输入框唯一 |
| `shared/workbench-ui/client/ui.tsx` | 407（facade） | 已拆分；如要移除 facade 内 Select，先迁移 `ui-v3-design-contract` 的源码断言到真实归属 |

附：`shared/stage3-routing.ts`、`shared/stage3-contract.ts`、`shared/brain-contract.ts`、`shared/panel-contract.ts` 等大文件主要是共享契约/规则，不是页面组件；后续可单独按纯配置/校验拆分，不与 UI 改造混做。CSS 解耦与主题/窄屏真实浏览器视觉回归仍需在可重启 Host 的集成环境中完成。
