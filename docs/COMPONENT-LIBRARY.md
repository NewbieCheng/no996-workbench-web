2026-12-24 · 开发者入口。执行顺序与最终验收数据见[维护任务书](STUDIO-MAINTAINABILITY-PLAN.md)，样式与验收边界见 [UI 规范](UI-DESIGN-SPEC.md)。**全量迁移已完成**：56 个登记面板（生产 28 + 离线预览 28）全部使用公共工作台 UI，失败/旧包装器已全部删除；公共层提供受控 `Checkbox`、`Switch`、`Input/TextArea/SearchField/Select/Segmented/Button/IconButton/Pressable` 与弹层组合。界面更新先查本手册并跑 `npm run test:panel-reuse`、`npm run test:architecture`、`npm run typecheck`；左栏受保护源码 `plugins/workbench-sidebar/src/client/**` 保持不变。

2026-12-24 · 开发者入口。执行顺序和现状数据见[维护任务书](STUDIO-MAINTAINABILITY-PLAN.md)，样式与验收见 [UI 规范](UI-DESIGN-SPEC.md)。**阶段一已落地**：公共 UI 新增受控 `Checkbox`；合规审核试点完成公共控件与 `ConfirmDialog`/`StudioToastStack` 迁移；创作页与资料插件拆分代码分别落到同名业务子目录与 `studios/restored/shared/editorial/` 等既有归属；逐面板复用率与依赖门禁用 `npm run test:panel-reuse`、`npm run test:architecture` 执行（见开发指南 4.9）。左栏保护基线不变，`plugins/workbench-sidebar/src/client/**` 本轮只读未改。

## 两个 AI 各写了一版，采用哪一版？

**先找用户认可的现行版本 O，再比较候选 A、B。允许结论是两版都不采用。** 用户认可的左栏是同类导航的视觉和行为参照，不是所有按钮的外观模板。公共库身份、文件新旧、代码短、调用多、率先交付都不能单独决定胜负。

### 先按用户动作分类，不按组件名选

| 用户要做什么 | 首查实现 | 不能混为一谈 |
|---|---|---|
| 进入页面，离开鼠标后仍标出当前页 | [左栏 renderRow](../plugins/workbench-sidebar/src/client/SidebarRoot.tsx#L388-L453) 与[行样式](../plugins/workbench-sidebar/src/client/sidebar.css#L814-L892) | 当前页来自 activePanelId，标记 aria-current=page；不是 hover、按下瞬间或键盘焦点。 |
| 在搜索结果中移动候选 | [左栏搜索项](../plugins/workbench-sidebar/src/client/SidebarRoot.tsx#L640-L656) | searchIndex 与 aria-selected 表示候选，移到下一条不能切换当前页面。 |
| 打开摘要或详情，显示提示、计数和箭头 | [公共 NavRow](../shared/workbench-ui/client/ui/base.tsx#L177-L210) | 支持可点击与只读展示，但当前没有等价的左栏选中、折叠、排序接口；不能直接替换 renderRow。 |
| 保存、生成、删除、仅图标操作 | [Button / IconButton](../shared/workbench-ui/client/ui/base.tsx#L30-L85) | 动作不持久高亮；切换开关、页签、导航另按语义选。仅图标要有可访问名称，异步需防重。 |

### 左栏具体保护什么（源码基准，非本轮视觉实测）

同一 renderRow 已用于[分组子项](../plugins/workbench-sidebar/src/client/SidebarRoot.tsx#L576)、[核心和扩展入口](../plugins/workbench-sidebar/src/client/SidebarRoot.tsx#L718-L727)。这是**插件内真实复用**，不是三份重复按钮，也不意味着已经能跨插件导入。

| 对照场景 | 必须保留的结果 |
|---|---|
| 宽栏、子项、折叠栏 | 普通行高 34px、间距 10px、圆角 10px；子项高 32px、间距 8px；折叠 38×38px 居中并有提示。不用普通按钮 36px 规则覆盖它。 |
| 当前页 A，悬停或聚焦 B，再移开 | A 持续高亮且图标使用主题主色；B 悬停离开恢复。亮色选中背景主色混合 10%，深色 14%，文字和图标联动；[键盘焦点环](../plugins/workbench-sidebar/src/client/sidebar.css#L1084-L1087)独立可见。检查 A 自身同时悬停、聚焦时也能辨认状态。 |
| 未读 0 → 非零 → 0，展开再折叠 | 宽栏未读数优先于 NEW/BETA，清零后恢复适用徽标；折叠显示点，读屏仍有未读数。保留图标插槽、缺省图标、定位属性与[现有测试](../tests/local/rework/sidebar-delivery-ui.test.mjs#L139-L155)。 |
| 点击、键盘、拖动 | 一次激活只打开一次；保留 Alt+上下键排序、宽栏拖放及插入位置提示。右栏只复用相同内容，不继承左栏排序、导航存储或全局快捷键。 |

**判断 UI 好坏的证据**：先核对用户明确指定的基准和同一业务动作，再检查同数据下的默认、悬停、焦点、选中、禁用、加载、长标题、亮暗与窄宽状态（不适用写原因）。能否知道当前在哪、下一步能点什么、动作有没有生效、失败能否恢复，比“更现代”优先。不得凭源码宣布视觉一致。当前不跑浏览器；未获授权时用现有样例、源码、纯逻辑和渲染测试，视觉未证实则保留原样。若以后获授权，对同一主题、宽度、数据和状态提供 O/A/B 同位对照；有明显取舍请用户选，不由 AI 自行改版。

## 新增一个面板，先做什么

1. **先选外壳，且只选一次。** 资料/设置类选 `PageShell → PageHeader → PageBody`；工坊沿用 `RestoredRoot → RestoredHeader → RestoredBody`，视觉四页已有 `VisualShell`；总控台和侧栏在原插槽内组合，不叠加第二个页面框架。官方对话、唯一输入、权限审批不可替换。
2. **通用控件认一个入口：** [shared/workbench-ui/client/ui.tsx](../shared/workbench-ui/client/ui.tsx)。从页面用仓库已有相对路径导入，不新设包、别名、全局变量或自己的按钮库。工坊共用层负责业务组合，逐步改用同一批基础控件。旧页面只改本次触达的范围，不整页机械替换。
3. **先确认样式生命周期。** 宿主入口已调用 `acquireSharedStyle()` 就沿用，不要每个按钮再调用。新宿主按[现有记忆入口](../plugins/workbench-memory/src/client/index.tsx)挂载、释放；确认 `.wb-ui` 变量作用域覆盖目标和浮层，先注入共享样式，再装局部布局。独立打开、同时打开、卸载一页后另一页都必须可用。禁止依靠先打开记忆页来带入 CSS。
4. **按意图挑组件。** 只提交一个用户意图；回调和数据由页面控制器注入。按钮不请求模型、读项目、写历史。公共包不得反向导入插件、页面、Host 或领域状态。查不到能力时，先列出现有 API 缺口和两处真实使用点，再决定补可选属性还是领域内保留。

| 需求 | 现成实现及调用示例入口 | 边界 |
|---|---|---|
| 提交、仅图标、可点击列表行 | [Button / IconButton / Pressable](../shared/workbench-ui/client/ui/base.tsx) | 普通操作用 Button；仅图标有可访问名；整行里还有操作时不能嵌套按钮。提交表单显式保留 type，异步操作传 loading 并在控制器防重。 |
| 搜索、短文本、长文 | [SearchField / Input / TextArea](../shared/workbench-ui/client/ui/forms.tsx) | 保留原受控值、输入法合成、ref、label 与 aria、选区及提交快捷键。文件选择、拖动、富文本等不能套普通输入假装等价。 |
| 单选、分段、多动作 | [Select](../shared/workbench-ui/client/ui.tsx)、Segmented、[MenuButton](../shared/workbench-ui/client/ui/menu.tsx) | 筛选值与命令菜单不是一回事。已全部使用公共 `Select` / `Segmented`；不再新增或恢复旧工坊选择包装器；多选不要硬套单选。 |
| 确认、弹层、侧边详情 | [ConfirmDialog / Dialog / SideSheet](../shared/workbench-ui/client/ui/overlays.tsx) | 每次只有一个确认状态，取消/Esc 不写入，关闭归还焦点。普通结果提示走既有宿主通知；工坊用 StudioToastStack。 |
| 工坊表单、步骤、表格和动作条 | [studio-ui.tsx](../plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx)、[公共 UI](../shared/workbench-ui/client/ui.tsx) | 优先直接组合现有 StudioFormField / StudioSteps / StudioDataTable / StudioActionBar；顶栏/表单操作直接使用公共 Button/IconButton/Pressable/Input/TextArea/Select/Checkbox/Switch。产品列、风险标注和逐屏操作不进入基础包。 |
| 空、加载、失败和重试 | EmptyState / SkeletonRows / Banner / Button | 加载不报空；失败保留输入；重试只重做失败步骤；不另写通用状态卡。 |

最小组合示例：在**已有样式的工坊操作栏内**传入以下按钮，不另写 CSS 定义按钮；`saving`、`canSave`、`onSave` 是业务侧传入值，不是新库接口。

```tsx
<Button type="button" disabled={!canSave} loading={saving} onClick={onSave}>
  保存草稿
</Button>
```

新增或变更公共控件时，在本手册已有表中维护入口、适用场景、不可替代的专用行为、两个真实调用点及测试。不新增一个组件一份计划。后续若需可视化展示，复用开发预览环境渲染真实组件的默认/禁用/加载/报错/长中文示例；不新建生产菜单，不复制 HTML 当组件，不接业务接口。

核心原则：**先认领现有层，再考虑新增组件；至少两个真实消费者才提升为公共组件；领域组件留在领域目录，不把业务差异包装成大而全的 props。**

## 1. 复用分级

### A. 高复用、直接复用（稳定公共层）

这些组件已经有多个生产消费者和源码/行为回归，默认视为稳定 API。新功能直接 import，不再复制样式、手写原生控件或再造同类组件。

| 组件 / 能力 | 归属路径 | 已知消费者 | 复用方式 |
|---|---|---|---|
| `Button`、`IconButton`、`Pressable`、`Segmented`、`Chip`、`Banner`、`EmptyState`、`StatsStrip`、`NavRow`、`Skeleton`、`SkeletonRows`、`InfoHelp` | `shared/workbench-ui/client/ui.tsx`（实现拆在 `ui/base.tsx`、`ui/model.ts`） | 记忆、知识库、侧栏交付 overlay、总控台全景面板、合规审核、部门共享表单 | 通用设置、记忆、知识库、侧栏状态区优先使用；通过 `acquireSharedStyle()` 注入共享样式 |
| `Input`、`TextArea`、`SearchField`、`Checkbox`、`Switch` | `shared/workbench-ui/client/ui/forms.tsx` | 记忆、知识库、设置面板、合规审核、部门共享表单与全部创作/预览面板 | 统一表单输入；不直接写原生 `<input>`/`<textarea>`/`<select>`（官方对话输入框、隐藏文件选择器及专用原生交互除外并登记例外）。`Checkbox`/`Switch` 均为受控组件：`checked` + `onChange(checked: boolean)`；`Checkbox` 支持 `label/hint/error/id/name/disabled`，`Switch` 支持 `label/disabled`。`Input` 支持 `inputClassName`，`TextArea` 支持 `textareaClassName`。 |
| `PageShell`、`PageHeader`、`PageBody`、`HeaderTab`、`ConfirmDialog`、`Dialog`、`SideSheet`、`MenuButton`、`Select` | `shared/workbench-ui/client/ui/layout.tsx`、`overlays.tsx`、`menu.tsx`、`ui.tsx` facade | 记忆、知识库、全景面板、侧栏交付 | 通用设置/资料/只读分区页；保留 `role=combobox`、焦点陷阱、Esc、焦点恢复与单例样式契约 |
| `RestoredRoot`、`RestoredHeader`、`RestoredBody`、`RestoredColumnDivider` | `studios/restored/shared/restored.tsx`、`shell/` | 所有 `restored/*` 创作页、商务/审核页 | 只提供页面外壳、居中/可拖拽分栏与历史布局；按钮、输入、选择、复选、开关统一从 `shared/workbench-ui/client/ui.tsx` 导入，旧 Restored 控件包装器已删除 |
| `StudioSection`、`StudioFormField`、`StudioActionBar`、`StudioCloseButton`、`StudioSteps`、`StudioDataTable` | `studios/restored/shared/studio-ui.tsx` | 人设、产品中心、脚本、图文、朋友圈、视觉、素材等 | 创作页表单区、步骤、表格、操作栏统一入口；表格保留 `rowKey`、选中/点击回调与操作按钮隔离 |
| `useStudioHistory`、`StudioHistoryView`、`useStudioDeliveryHistoryFocus`、`StudioViewSwitch` / `StudioViewCompactSelect` | `studios/restored/shared/history.tsx` 及 `history/` | 全部创作页与部门页 | 仅用于既有 studio 草稿/版本/交付链路；不要拿它替代任意 API 状态管理 |
| `copyTextToClipboard(text, deps?)` / `CopyResult { ok }` | `studios/clipboard.ts` | 标题、朋友圈、部门页；脚本/视觉/人设按后续任务接入 | 所有复制按钮统一接入；先决定业务是否 `trim()`，按 `.ok` 提示，不把结果对象直接当真值 |
| `UiModeSwitch`、`useUiMode`、`readUiMode`/`writeUiMode`、`uiModeStorageKey` | `shared/workbench-ui/client/ui-mode.tsx` | 记忆、知识库 | 用户模式/开发者模式统一入口；默认 `user`，仅本机 UI 偏好、存储异常回退 `user`，不得用于权限判断或业务数据持久化 |

> 分区保留在**页面布局与领域组合**，不再各造基础控件。目标为公共层实现通用行为，创作层保留紧凑版编排，旧品牌 `KitButton` 与工坊控件包装器均已删除，公共层是唯一控件来源；不要重写整页 CSS 或把业务塞进公共包。

### B. 可复用，但限定在领域内（先做受控变体，不急着全局化）

| 组件 / 能力 | 归属路径 | 当前消费者 | 判断与后续 |
|---|---|---|---|
| `AngleCandidates`、候选纯规则 | `studios/restored/shared/editorial/angle-candidates.ts(x)` | 公众号 `wechat/model.ts`、小红书 `xiaohongshu/model.ts`（当前只复用纯规则；`tsx` 组件保留但两页拆分后不再渲染） | 纯规则（隐藏/上限/过期/增删改/采用）可继续复用；若后续重新接入受控 `tsx` 组件，先完成双页行为与视觉回归再恢复组件级复用，不强行把纯规则计作组件复用 |
| `OutlineBlocks`、提纲纯规则 | `studios/restored/shared/editorial/outline.ts(x)` | 公众号、小红书（当前复用纯规则，`tsx` 视图片段待后续接入） | 上限 5、单块 1000 字、过期与写回纯规则保留；平台标题/标签限制仍归页面；不得把纯规则复用冒充 DOM 组合复用 |
| `StudioAssetMenu`、`StudioTopbarExtras` | `studios/restored/shared/StudioAssetMenu.tsx`、`StudioTopbarExtras.tsx` | 人设、产品等顶栏资料入口 | 有第三个人设外创作页需要“知识库/归档/记忆提案”菜单时直接复用；否则保持候选，不强行铺到所有页面 |
| `StudioToastStack`、`StudioModalOverlay` | `studios/restored/shared/StudioToast.tsx` | 人设、产品、脚本等 | 普通浮层提示/确认弹窗可复用；**全屏提词器、3D 监视器、画布浮层有独立键盘/计时/滚动锁，不复用此层** |
| `ReferenceListEditor`、`OutputPane`、`VisualShell`、`VisualHistoryView` | `studios/restored/visual/` | 产品细节图、模板海报、海报复刻、电商详情页（4 个视觉入口） | 适合作为视觉领域组件复用；保留 `MAX_REF_ENTRIES`、只记录文件名不上传、逐屏与附件回执语义。不要提升到全局 UI 库 |
| `Stage3Home` 的 `TopBar`、`ArchitecturePanel`、`ViewMenu`、`ComposerRecipient`、`DemoBar`、`HomeToasts`、`ScenarioEditorDialog`、`DispatchDialog`、`HomeFooter` | `stage3/home/` | 仅总控台 Home 组合入口 | 目前只有一个真实宿主；保持受控组件边界，若出现第二个总控台视图宿主再评估提升；不得改动唯一官方输入框槽 |
| `ProviderGlyph`、`ExtensionsChrome`、`ExtensionsRows` 与 `useProviderOverview` | `providers/panels/` | 模型接入/扩展设置页 | 设置领域内可复用；保留只读、无密钥、真实状态提示，不把面板专属逻辑塞进通用 `Button`/`Card` |
| `AgentsCards`、`ToolsCards`、`ProjectsCards`、`AboutDialog` | `brand/sidebar/panels/` | 侧栏对应业务面板 | 领域展示组件，数据都由入口传入；新增侧栏业务面板可复用卡片形式，但不能跨到工作台其他区域改变权限/导航语义 |
| `NavEditor` 子区块与 `editor-model` | `brand/sidebar/nav-editor/` | 官方设置分区与侧栏右键菜单共用同一编辑器 | 已适合复用；保持 draft/保存失败保留/取消丢弃契约，新增侧栏管理入口只传 `nav` 与嵌入/弹窗模式 |
| `SidebarHeader`、`SidebarTopbar`、`SidebarWorkspacesTab`、`SidebarFooter` 与 `sidebar/search`、`layout-model`、`drag` | `workbench-sidebar/src/client/sidebar/` | 唯一侧栏容器 | 容器内部受控拆分；不要跨插件复用 L4 侧栏私有 CSS/控制器 |
| 记忆只读详情视图、知识库面板/引导步骤 | `workbench-memory/src/client/memory/`、`workbench-knowledge/src/client/knowledge/` | 各自插件会话面板/引导 | 插件内部复用优先；可复用的是 `workbench-ui` 控件与 `workbench-ui/client/api.ts`，不是记忆/知识库业务组件本身 |
| 纯模型：`persona/draft.ts`、`product-hub/model.ts`、`script-lab/model.ts`、`visual/model.ts`、`copy/model.ts`、`knowledge/model.ts`、`memory/filters.ts` 等 | 各业务目录 `model.ts` / `draft.ts` | 同领域页面与测试 | 纯函数无 React/DOM/宿主依赖，适合同领域多视图与 Hook 复用；**不是通用组件**，不要为复用把不同领域强行统一成一份模型 |
| 列构造器：`product-hub/columns.tsx`、`buildProductColumns` 等 | 各业务目录 `columns.tsx` | 对应业务表格 | 保留行类型、`rowKey`、展示列和操作回调分离；不要造跨业务通用列 DSL，新增业务表直接写自己的 `columns.tsx` |

### C. 不建议复用（应保留业务内聚或专用生命周期）

| 内容 | 原因 | 正确处理 |
|---|---|---|
| 人设 `usePersonaDraft` / 保存队列 / 采用候选 / 存档 Markdown / 记忆提案幂等键 | 强业务状态机、失败关闭、回执核验与用户确认边界 | 保留人设专属 Hook/model；其他页面不要为了“复用”共享同一保存队列 |
| 脚本提词器、计时清理、滚动锁、快捷键 | 独立全屏生命周期，与普通 Dialog 不同 | 留在 `script-lab/teleprompter.tsx`；不要塞进 `StudioModalOverlay` |
| 三阶段分析、逐屏改写、批量编排、工作群、看板连线、全景几何 | 领域规则、执行适配器、持久化与证据核验深度耦合 | 留在对应业务目录；只复用小粒度纯函数/受控展示 |
| `StudioPage`、`StudioWorkspace`、`TitlesStudio`、`MomentsStudio`、`StudioFrame` | 旧版兼容入口，只由既有测试/外部稳定导出使用；生产 `StudioHost` 已全部走 restored 实现 | 新页面禁止调用；待对应既有测试迁移后再决定降级/删除，不作为组件库资产 |
| 旧 `studios/pages/*` 页面渲染器 | 已确认无生产消费者并删除 | 不再恢复；保留的 `foundation-model`、`visual-model`、`content-model`、`foundation-store` 等共享模型可继续使用 |
| 各页独立 CSS 与主题 token | 样式与布局/平台外观强绑定，跨页复用会覆盖 token、破坏明暗 | 公开组件只提供 `className`/语义插槽；页面样式留在页面/领域目录，确需共享先列消费者并迁入对应 shared CSS |
| 外部第三方插件、DSH 官方控件 | 权限/生命周期/版本由上游管理 | 只通过公开插槽与 API 适配，不复制内部实现或私自改 `node_modules` |
| 演示/示例数据、测试 mock、临时教程插画 | 解决展示与验收，不代表真实状态 | 与真实 API/回执物理隔离；示例可复用其结构，不把 mock 导入正式业务 |

## 2. 什么时候可以提升为公共组件

提交新公共抽象前逐项回答，缺一不提升：

1. **真实消费者 ≥ 2**：不同页面/插件已经实际出现同一交互或同一纯规则，而不是“以后可能用”。
2. **语义一致**：无障碍角色、焦点管理、键盘行为、失败/空态、生命周期（订阅/定时器/滚动锁）相同；DOM 文案和平台限制可以不同，但差异必须由 variant、slots 或受控 props 表达。
3. **状态归页面**：组件不直接读宿主存储或写请求；需要跨页状态时，先抽纯 model，再由各页面自己的 Hook 适配，不能把大 context 传给“万能组件”。
4. **契约可测试**：有纯函数单测 + SSR/受控回调 + 关键浏览器行为测试；稳定 `data-*`/ARIA/导出名有回归。
5. **单一来源**：迁移后删除旧实现或保留明确兼容 facade，不能长期双写两套逻辑。
6. **可回退**：先在 1 个消费者迁移并对比，再迁移第二个；公共层由集成人单写，避免多个 AI 同时改接口。

### 命名与目录约定

- 通用控件：`shared/workbench-ui/client/ui/`，通过 `ui.tsx` facade 导出，名称沿用 `Button/Input/Dialog/Select/PageHeader` 等。
- 创作页外壳/控件/历史：`plugins/workbench-brand/src/client/studios/restored/shared/`，领域名使用 `Restored*` 或 `Studio*`，实现拆分到 `shell/`、`history/`、`editorial/`。
- 领域组件：放回所属目录（`visual/`、`stage3/home/`、`providers/panels/`、`sidebar/panels/`、`knowledge/`、`memory/`），不要全部塞到 `shared/`。
- 纯模型：同目录 `model.ts`、`options.ts`、`examples.ts`、`columns.tsx`；不导出 React 组件或 DOM 访问。
- 组件样式随组件/领域 CSS 与语义令牌；不以“复用”为名全局覆盖类名或 CSS 变量。

## 3. 优先沉淀路线（按收益排序）

| 阶段 | 做什么 | 验收 |
|---|---|---|
| P0 先稳定现状 | 把本清单作为“组件目录”，确认 `ui.tsx`、`restored/shared`、`studio-ui`、`history`、`clipboard` 的稳定导出与既有测试 | `npm run typecheck`、`workbench-ui-refactor`、`restored-shared-refactor`、`restored-studios`、`studios` 通过；禁止再复制基础按钮/弹窗/表格 |
| P1 新功能默认复用 | 新记忆/知识库/设置功能使用 `workbench-ui`；新创作页使用 `restored/shared` + `studio-ui`；所有复制走 `clipboard.ts`；表格优先 `StudioDataTable` | 新页面无原生表单控件、无第二套弹窗/剪贴板/历史 Hook；PR 说明复用路径 |
| P2 优化高频领域组件 | 图文继续使用 `AngleCandidates`/`OutlineBlocks`；多视觉页继续用 `visual/ReferenceListEditor`/`OutputPane`；有第三消费者时再迁 `StudioAssetMenu`/Toast/Modal | 每个公共组件至少 2 个真实调用方，变体不增加新的源文件重复；行为测试覆盖空态/失败/键盘 |
| P3 抽纯能力，不抽业务壳 | 可跨插件复用的只有纯函数/配置（菜单定位、键盘数学、格式校验、剪贴板、API 错误映射）；业务队列、执行器、持久化留在各自领域 | 纯模块无 React/DOM/宿主依赖；不形成“万能 `usePageState`”或“大一统 table schema” |
| P4 清理兼容层 | 迁移完相关测试后处理 `StudioPage/StudioWorkspace/TitlesStudio/MomentsStudio` 等旧入口；继续观察剩余大文件，按开发规范 4.8 拆视图/Hook | 旧入口无生产引用；不在新功能中继续引入；每次只迁移一个职责并补行为回归 |

## 4. 新功能 PR 的复用检查表

- [ ] 先查本文与 `shared/workbench-ui/client/ui/model.ts`，确认不是重复实现已有按钮/输入/弹窗/表格/历史/剪贴板。
- [ ] 需要新增公共组件时写明至少两个真实消费者、输入 props/回调、受控边界与失败/空态；只有一个消费者就留在业务目录。
- [ ] 配置放 `options.ts`/`examples.ts`，纯逻辑放 `model.ts`，不要继续堆进页面入口。
- [ ] 没有把宿主 context、数十个 setter、存储或执行适配器传进“公共展示组件”；没有为了让组件复用而合并不同业务的权限/回执语义。
- [ ] 新增/修改接口保持旧导出兼容，新增行为有纯逻辑与必要的行为/SSR 测试，`npm run typecheck` 和相关测试通过。
- [ ] 修改静态客户端后运行 `npm run build`，在隔离 Host 刷新验证；不修改第三方插件、DSH 官方源码或 `node_modules`。

## 5. 当前资产入口速查

```text
shared/workbench-ui/client/ui.tsx                    # 通用控件唯一 facade（Button/IconButton/Pressable/Segmented/SearchField/Input/TextArea/Checkbox/Select/MenuButton/StatsStrip/NavRow/Dialog/ConfirmDialog/SideSheet/Chip/Banner/EmptyState/Skeleton/SkeletonRows/InfoHelp/PageShell/PageHeader/PageBody/acquireSharedStyle）
shared/workbench-ui/client/ui/model.ts               # 菜单/Select/aria/类名纯模型
plugins/workbench-brand/src/client/studios/restored/shared/restored.tsx       # 创作页外壳 facade
plugins/workbench-brand/src/client/studios/restored/shared/shell/             # Header/Body/Divider/handoff/geometry
plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx      # Studio 表单/表格/步骤/操作栏
plugins/workbench-brand/src/client/studios/restored/shared/history.tsx        # 历史 Hook/视图 facade
plugins/workbench-brand/src/client/studios/restored/shared/history/            # 历史模型/Hook/受控视图
plugins/workbench-brand/src/client/studios/restored/shared/StudioToast.tsx     # 右下角瞬态通知与通用弹层；合规审核已接入 StudioToastStack
plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/  # 合规审核样板：rules/lexicon/review-engine/revision-model/report/confirmation; 入口只组合
plugins/workbench-brand/src/client/studios/restored/department-studios/shared/        # 部门共享 StudioForm/CheckSelector 已接入公共 Input/TextArea/Checkbox
plugins/workbench-brand/src/client/studios/restored/shared/editorial/          # 图文候选/提纲领域组件
plugins/workbench-brand/src/client/studios/clipboard.ts                        # 公共剪贴板工具
plugins/workbench-brand/src/client/providers/panels/                           # 通用设置领域组件
plugins/workbench-brand/src/client/stage3/home/                                # 总控台 Home 领域组件
scripts/architecture/panel-reuse.mjs + architecture-check.mjs                  # 逐面板两项复用率与架构门禁（见开发指南 4.9）
```

> 说明：本文是复用决策与沉淀路线，不是要求把所有 `shared/` 下的文件暴露给外部插件。跨插件复用只通过已稳定的公开模块与类型，具体导出面以各目录现有 facade 和测试为准。

## 6. 全量迁移交付记录（2026-12-24）

| 范围 | 交付结果 | 验证与边界 |
|---|---|---|
| 公共库 | 唯一入口 `shared/workbench-ui/client/ui.tsx`；受控 `Checkbox` / `Switch` 与已有 Button/Select/Input/TextArea/Dialog 等共同供生产与预览使用；样式集中 `tokens.css` | `workbench-ui-checkbox.test.mjs` 通过；`APPROVED_STANDARD_SYMBOLS` 已含 `Switch` |
| 生产 28 面板 | 17 创作页 + 9 业务/资料/部门面板 + 2 设置分区全部迁移；删除 `design-kit/Button.tsx` / `button.css`、`restored/shared/controls.tsx`、`controls-model.ts` 及品牌旧 demo 模块 | 面板门禁 56/56 strict；生产标准控件 1447/1448（唯一例外 legal 隐藏文件 input，到期 2027-06-30），违规 0；业务组合 61/61 |
| 离线预览 28 面板 | `operations` / `content-studios` / `media-studios` 与预览宿主/壳全部改用公共 UI；预览壳嵌入共享 tokens 并复用共享样式生命周期 | 预览标准控件 2162/2162，违规 0；`workbench-views/plugin-static.test.mjs` 11/11；预览仅属离线合成数据 |
| 样式清理 | 旧 `studios.css` 删除，活跃宿主规则拆到 `studios/host.css`；迁移适配规则提取到各页 `*.shared-controls.css` 并保持作用域前缀；`studios/restored/shared/restored.css`、`history.css` 等移除旧控件规则 | 超长文件门禁基线 41 → 当前 39（无新增/无增长）；CSS 仍保留作用域与主题边界 |
| 防回归 | `test:architecture` 新增未归属生产 UI 全局复用守卫：覆盖 `plugins/*/src/client` 与 `src/features/super-workbench*` 中不属任何登记面板的文件；仅受保护左栏作为 16 文件基线豁免 | 564 候选 = 433 面板 + 16 豁免 + 115 守卫扫描，违规 0；`tests/local/architecture` 41/41 |
| 未实测/环境限制 | 未运行浏览器/Playwright、真实模型、真实 Host 验收 | 纯 Node rework 91 文件 614 项：612 通过，2 项 Windows 环境失败（libuv 崩溃 / 临时目录 EPERM）；其余 31 个浏览器或宿主相关文件未运行 |
