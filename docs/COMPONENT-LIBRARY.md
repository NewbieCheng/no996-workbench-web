# 工作台 UI 组件库与复用手册

公共控件唯一入口：[`shared/workbench-ui/client/ui.tsx`](../shared/workbench-ui/client/ui.tsx)（实现拆在 `ui/*`），控件外观唯一来源：[`shared/workbench-ui/client/tokens.css`](../shared/workbench-ui/client/tokens.css)。页面与工坊只组合公共控件、业务外壳和领域组件，不再新增控件包装层或平行控件库。改界面前先读 [UI 设计规范](UI-DESIGN-SPEC.md)与[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)。

## 1. 选型与行为原则

先核对用户认可的现行版本与同一业务动作，再比较候选。不能按文件新旧、代码长短、调用量或是否率先交付选型。检查同数据下的默认、悬停、焦点、选中、禁用、加载、长标题、亮暗与窄窗口状态；没有实测证据不宣布视觉一致。手机端不做适配（待定）；`960px`、`700px` 只服务桌面窄窗口。

受保护目录 `plugins/workbench-sidebar/src/client/**` 只读：左栏的导航、搜索、折叠、拖拽、未读与跨栏交付行为保持原样。右栏复用只读内容，不复制导航状态、排序存储或全局快捷键；不重画左栏，不改官方聊天、唯一输入框或权限审批。

## 2. 新增页面/面板先做什么

1. **只选一次外壳。** 资料/设置类用 `PageShell → PageHeader → PageBody`；工坊沿用 `RestoredRoot → RestoredHeader → RestoredBody`；不叠加第二个页面框架。官方对话、唯一输入框与权限审批不可替换。
2. **控件只认一个入口。** 从 `shared/workbench-ui/client/ui.tsx` 导入公共控件，不从旧页面复制组件，不新设包、别名或私有按钮库。工坊共用层只保留业务组合与外壳。
3. **样式按归属接入。** 宿主入口已调用 `acquireSharedStyle()` 的沿用，不逐按钮重复调用；新宿主按现有入口方式挂载并释放。`RestoredRoot` 自带 `.wb-ui`，页面不得另补或移除；共享样式先于页面局部布局样式。领域 CSS 只写布局和领域可视化，边界见 §4。
4. **按意图选组件。** 按钮不请求模型、不读项目/存储、不写历史；公共层不反向导入插件、页面、Host 或领域状态。缺能力时先列现有 API 缺口和至少两处真实使用点，再决定补可选属性还是留在领域内。

## 3. 公共控件契约

| 能力 | 公共组件（`ui.tsx`）与契约 |
|---|---|
| 提交、仅图标、可点击行 | `Button`：`variant=primary|secondary`（默认 `secondary`）、`tone=neutral|danger`（默认 `neutral`）、`size=md|sm`（默认 `md`）；异步传 `loading` 并在控制器防重，保留 `type`。`IconButton`：必填 `label` + Tooltip，只留 `tone/size`。`Pressable`：无皮肤公共原语，用于可点击行/卡/图标芯片，可挂领域类自定外观。 |
| 输入、搜索、多行文本 | `Input`、`TextArea`、`SearchField`；支持 label/hint/error/aria/ref 与 `inputClassName`/`textareaClassName`。官方对话输入、隐藏文件选择器等专用原生交互除外并登记。 |
| 选择与开关 | `Select`：自绘 combobox，`variant="toolbar"|"field"`、`size="md"|"sm"`、支持 `title`。`Checkbox`、`Switch` 均为受控（`checked` + `onChange(checked: boolean)`）；多选组用 `CheckboxGroup`（`value/options/onChange/label/layout`，fieldset 语义），不要用 `Button aria-pressed` 拼多选。`Segmented`：默认 `tabs`，支持 `appearance="toolbar"`、`mode="toggle"`（`aria-pressed`，可 `allowClear`）与 `wrap`；动作菜单用 `MenuButton`。 |
| 确认、弹层、侧边详情 | `Dialog`、`ConfirmDialog`、`SideSheet`：单一确认状态，取消/Esc 不写入，关闭归还焦点。普通瞬态提示走现有宿主通知；工坊用 `StudioToastStack`。 |
| 空态、加载、错误与反馈 | `EmptyState`、`SkeletonRows`、`Banner`、`InfoHelp`、`Chip`、`StatsStrip`、`NavRow`：加载用内容区 `SkeletonRows`，错误用 `Banner` + 重试并保留输入，空态如实展示，不另写通用状态卡、不造假数据。 |
| 页面壳 | `PageShell`/`PageHeader`/`PageBody`；工坊外壳 `RestoredRoot`/`RestoredHeader`/`RestoredBody`/`RestoredColumnDivider` 只做容器、居中/可拖拽分栏与布局。 |
| 样式注入 | `acquireSharedStyle()` 只注入一份 `<style data-workbench-ui-shared>` 并按引用计数释放；`--wb-*` 只在 `.wb-ui` 作用域生效。 |

最小用法示例（不另写 CSS 定义按钮）：

```tsx
<Button type="button" disabled={!canSave} loading={saving} onClick={onSave}>
  保存草稿
</Button>
```

## 4. 样式与皮肤所有权（零存量目标）

- **唯一外观来源**：`tokens.css` 拥有公共控件外观与尺寸；`--wb-*` 只定义在 `.wb-ui`。工坊页面根 `RestoredRoot` 已带 `wb-ui`，页面不得另补或移除，不按主题重写公共控件的颜色、圆角、字号、高度。
- **领域 CSS 只做布局与领域可视化**：允许 display/flex/grid/gap/width/margin/position 等布局属性与风险标注/状态色等领域可视化（使用 `--wb-*` token）。禁止以 `.wb-*` 选择器设置非布局属性；禁止把领域皮肤类挂到有皮肤的公共控件上；禁止裸 `button/input/textarea/select` 元素级重置。`Pressable` 无皮肤，可挂领域类实现领域行/卡/图标芯片；同一领域皮肤类不得再挂到有皮肤的公共控件上。
- **适配样式**：`*.shared-controls.css` 只保留布局适配，不承载控件皮肤。
- **门禁 `control-skin`**：`scripts/architecture/lib/control-skin.mjs` 扫描上述三类违规（纯布局放行，`Pressable` 豁免），覆盖逐面板与未归属生产 UI 的 CSS。当前逐面板与未归属生产 CSS 均 0 违规、全局基线为空；新增违规立即失败，不再保留历史豁免。规则与命令见 [架构门禁说明](../scripts/architecture/README.md)和[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)。

## 5. 复用分级

### A. 稳定公共层（直接复用）

这些组件已有多个生产消费者和源码/行为回归，默认视为稳定 API。新功能直接 import，不再复制样式、手写原生控件或再造同类组件。

| 组件 / 能力 | 归属路径 | 复用方式 |
|---|---|---|
| `Button`、`IconButton`、`Pressable`、`Segmented`、`Chip`、`Banner`、`EmptyState`、`StatsStrip`、`NavRow`、`Skeleton`、`SkeletonRows`、`InfoHelp` | `shared/workbench-ui/client/ui.tsx`（实现拆在 `ui/base.tsx`、`ui/model.ts`） | 通用操作、反馈与行展示优先使用；通过 `acquireSharedStyle()` 注入共享样式；行/卡式点击用 `Pressable` + 领域类 |
| `Input`、`TextArea`、`SearchField`、`Checkbox`、`CheckboxGroup`、`Switch` | `shared/workbench-ui/client/ui.tsx`、`ui/forms.tsx` | 统一表单输入；不直接写原生 `<input>`/`<textarea>`/`<select>`（官方对话输入框、隐藏文件选择器等专用原生交互除外并登记）。`Checkbox`/`Switch` 为受控组件；多选组用 `CheckboxGroup` |
| `PageShell`、`PageHeader`、`PageBody`、`HeaderTab`、`ConfirmDialog`、`Dialog`、`SideSheet`、`MenuButton`、`Select` | `shared/workbench-ui/client/ui.tsx`、`ui/layout.tsx`、`ui/overlays.tsx`、`ui/menu.tsx` | 通用设置/资料/分区页与弹层；保留 combobox、焦点陷阱、Esc、焦点恢复与单例样式契约 |
| `RestoredRoot`、`RestoredHeader`、`RestoredBody`、`RestoredColumnDivider` | `studios/restored/shared/restored.tsx`、`studios/restored/shared/shell/` | 所有 `restored/*` 创作页与部门页；只提供页面外壳、居中/可拖拽分栏与布局，控件统一从公共入口导入 |
| `StudioSection`、`StudioActionBar`、`StudioSteps`、`StudioDataTable` | `studios/restored/shared/studio-ui.tsx` | 工坊分区、操作条、步骤与表格业务组合；表格保留 `rowKey`、选中/点击回调与操作按钮隔离 |
| `StudioHistoryView`、`useStudioHistory`、`useStudioDeliveryHistoryFocus`、`StudioViewCompactSelect` | `studios/restored/shared/history.tsx` 及 `history/` | 既有 studio 草稿/版本/交付链路；顶栏分段用公共 `Segmented`，`StudioViewCompactSelect` 仅薄委托公共 `Select` |
| `copyTextToClipboard(text, deps?)` / `CopyResult { ok }` | `studios/clipboard.ts` | 复制按钮统一接入；调用方决定是否 `trim()`，按 `.ok` 提示，不把结果对象直接当真值 |
| `UiModeSwitch`、`useUiMode`、`readUiMode`/`writeUiMode`、`uiModeStorageKey` | `shared/workbench-ui/client/ui-mode.tsx` | 用户模式/开发者模式统一入口；默认 `user`，仅本机 UI 偏好、存储异常回退 `user`，不得用于权限判断或业务数据持久化 |

> 公共层是唯一控件来源；领域行/卡/链接式按钮改用 `Pressable` + 领域类，不把领域皮肤挂回公共按钮，也不重写整页 CSS。新增/变更公共控件时在本手册维护入口、适用场景、不可替代的专用行为、两个真实调用点及测试；不新增一个组件一份计划。公共层不依赖业务差异，不把整个页面或上下文包装成大而全的 props。

### B. 可复用，但限定在领域内

| 组件 / 能力 | 归属路径 | 判断与边界 |
|---|---|---|
| `AngleCandidates`、`OutlineBlocks` 及候选/提纲纯规则 | `studios/restored/shared/editorial/` | 共用候选与提纲规则，平台限制、文案校验、草稿写回仍归公众号/小红书各自页面；纯规则复用与组件复用分开统计 |
| `StudioAssetMenu`、`StudioTopbarExtras` | `studios/restored/shared/StudioAssetMenu.tsx`、`StudioTopbarExtras.tsx` | 顶栏“知识库/归档/记忆提案”入口组合；有真实第三消费者再扩展，不铺到所有页面 |
| `StudioToastStack` | `studios/restored/shared/StudioToast.tsx` | 工坊右下角瞬态提示/错误通知；全屏提词器、3D 监视器、画布浮层有独立键盘/计时/滚动锁，不复用此层 |
| `ReferenceListEditor`、`OutputPane`、`VisualShell`、`VisualHistoryView` | `studios/restored/visual/` | 视觉四页领域组件；保留参考条目上限、只记录文件名不上传、逐屏与附件回执语义，不提升到全局 UI 库 |
| `Stage3Home` 的 `TopBar`、`ArchitecturePanel`、`ViewMenu`、`ComposerRecipient`、`DemoBar`、`HomeToasts`、`ScenarioEditorDialog`、`DispatchDialog`、`HomeFooter` | `stage3/home/` | 仅总控台 Home 组合；保持受控组件边界，不得改动唯一官方输入框槽 |
| `ProviderGlyph`、`ExtensionsChrome`、`ExtensionsRows` 与 `useProviderOverview` | `providers/panels/` | 模型接入/扩展设置页领域内复用；保留只读、无密钥、真实状态提示 |
| `AgentsCards`、`ToolsCards`、`ProjectsCards`、`AboutDialog` | `brand/sidebar/panels/` | 侧栏业务面板展示组件，数据由入口传入；不改变权限/导航语义 |
| `NavEditor` 子区块与 `editor-model` | `brand/sidebar/nav-editor/` | 官方设置分区与侧栏右键菜单共用编辑器；保持草稿、保存失败保留、取消丢弃、iframe/弹窗模式契约 |
| `SidebarHeader`、`SidebarTopbar`、`SidebarWorkspacesTab`、`SidebarFooter` 与 `sidebar/search`、`layout-model`、`drag` | `workbench-sidebar/src/client/sidebar/` | 受保护只读侧栏容器内部实现；不得跨插件复用 L4 私有 CSS/控制器 |
| 记忆只读详情视图、知识库面板/引导步骤 | `workbench-memory/src/client/memory/`、`workbench-knowledge/src/client/knowledge/` | 各自插件内部复用；可复用的是公共控件与既有宿主 API，不是记忆/知识库业务组件本身 |
| 纯模型与列构造器：`persona/draft.ts`、`product-hub/model.ts`、`script-lab/model.ts`、`visual/model.ts`、`copy/model.ts`、`knowledge/model.ts`、`memory/filters.ts`、`columns.tsx` 等 | 各业务目录 | 纯函数不依赖 React/DOM/宿主；表格列保留行类型、`rowKey`、展示列与操作回调分离，不造跨业务通用列 DSL |

### C. 不建议复用（保留业务内聚或专用生命周期）

| 内容 | 原因 | 正确处理 |
|---|---|---|
| 人设 `usePersonaDraft` / 保存队列 / 采用候选 / 存档 Markdown / 记忆提案幂等键 | 强业务状态机、失败关闭、回执核验与用户确认边界 | 保留人设专属 Hook/model；其他页面不共享同一保存队列 |
| 脚本提词器、计时清理、滚动锁、快捷键 | 独立全屏生命周期，与普通 Dialog 不同 | 留在 `script-lab/teleprompter.tsx`；不复用普通弹层/Toast 层 |
| 三阶段分析、逐屏改写、批量编排、工作群、看板连线、全景几何 | 领域规则、执行适配器、持久化与证据核验深度耦合 | 留在对应业务目录；只复用小粒度纯函数或受控展示 |
| 各页独立 CSS 与主题 token | 样式与布局/平台外观强绑定，跨页复用会覆盖 token、破坏明暗 | 公开组件只提供 `className`/语义插槽；页面样式留在页面/领域目录，确需共享先列消费者并迁入对应 shared CSS |
| 外部第三方插件、DSH 官方控件 | 权限/生命周期/版本由上游管理 | 只通过公开插槽与 API 适配，不改 `node_modules`、官方源码或打包后的第三方产物 |
| 演示/示例数据、测试 mock、教程插画 | 解决展示与验收，不代表真实状态 | 与真实 API/回执物理隔离；示例可复用结构，不把 mock 导入正式业务 |

## 6. 什么时候可以提升为公共组件

提交新公共抽象前逐项回答，缺一不提升：

1. **真实消费者 ≥ 2**：不同页面/插件已经实际出现同一交互或同一纯规则，而不是“以后可能用”。
2. **语义一致**：无障碍角色、焦点管理、键盘行为、失败/空态、生命周期（订阅/定时器/滚动锁）相同；DOM 文案与平台限制可不同，差异由 variant、slot 或受控 props 表达。
3. **状态归页面**：组件不直接读宿主存储、不发请求、不写业务数据；需要跨页状态时先抽纯 model，再由各页面自己的 Hook 适配。
4. **契约可测试**：有纯函数单测 + SSR/受控回调 + 关键行为测试；稳定 `data-*`/ARIA/导出名有回归。
5. **单一来源**：迁移后删除旧实现或保留明确的薄 facade，不长期双写两套逻辑。
6. **可回退**：先在 1 个消费者迁移并对比，再迁移第二个；公共层由单负责人写入，避免多人同时改接口。

### 命名与目录约定

- 通用控件：`shared/workbench-ui/client/ui/`，通过 `ui.tsx` facade 导出，沿用 `Button/Input/Dialog/Select/PageHeader` 等名称。
- 创作页外壳/领域组合：`plugins/workbench-brand/src/client/studios/restored/shared/`，名称使用 `Restored*`、`Studio*`，实现拆到 `shell/`、`history/`、`editorial/`、业务子目录。
- 自绘领域可视化/行卡：使用 `Pressable` + 领域类，样式归领域 CSS；不把领域类挂到有皮肤的公共控件上。
- 纯模型：同目录 `model.ts`、`options.ts`、`examples.ts`、`columns.tsx`；不导出 React 组件或访问 DOM。

## 7. 新功能 PR 复用检查表

- [ ] 先查本文与 `shared/workbench-ui/client/ui/model.ts`，确认不是重复实现已有按钮/输入/弹层/表格/历史/剪贴板。
- [ ] 需要新增公共组件时写明至少两个真实消费者、输入 props/回调、受控边界与失败/空态；只有一个消费者就留在业务目录。
- [ ] 配置放 `options.ts`/`examples.ts`，纯逻辑放 `model.ts`，不继续堆进页面入口。
- [ ] 没有把宿主 context、数十个 setter、存储或执行适配器传进公共展示组件，也没有为复用合并不同业务的权限/回执语义。
- [ ] 新页面使用公共控件与领域组合，不新增控件包装层；`*.shared-controls.css` 只含布局适配。
- [ ] 修改静态客户端后运行 `npm run build`（预览包另跑 `node scripts/build-workbench.mjs workbench-views`），在隔离 Host 刷新验证；不改第三方插件、DSH 官方源码或 `node_modules`。

## 8. 当前资产入口速查

```text
shared/workbench-ui/client/ui.tsx                    # 公共控件唯一 facade（Button/IconButton/Pressable/Segmented/SearchField/Input/TextArea/Checkbox/CheckboxGroup/Switch/Select/MenuButton/StatsStrip/NavRow/Dialog/ConfirmDialog/SideSheet/Chip/Banner/EmptyState/Skeleton/SkeletonRows/InfoHelp/PageShell/PageHeader/PageBody/acquireSharedStyle）
shared/workbench-ui/client/ui/                       # base/forms/layout/overlays/menu 实现 + model/config 纯逻辑
shared/workbench-ui/client/tokens.css                # 控件外观与 --wb-* token 的唯一来源
shared/workbench-ui/client/ui-mode.tsx               # 全工作台用户/开发者显示偏好
plugins/workbench-brand/src/client/studios/restored/shared/restored.tsx       # 工坊外壳/交接 facade
plugins/workbench-brand/src/client/studios/restored/shared/shell/             # Root/Header/Body/geometry/handoff/surface
plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx      # StudioSection/StudioActionBar/StudioSteps/StudioDataTable
plugins/workbench-brand/src/client/studios/restored/shared/history.tsx        # 历史 Hook/视图 facade
plugins/workbench-brand/src/client/studios/restored/shared/history/           # 历史模型/Hook/受控视图（含薄委托 Select 的窄屏切换器）
plugins/workbench-brand/src/client/studios/restored/shared/StudioToast.tsx    # StudioToastStack 右下角瞬态通知
plugins/workbench-brand/src/client/studios/restored/shared/shared-controls.css # 共享控件布局适配（不承载控件皮肤）
plugins/workbench-brand/src/client/studios/restored/department-studios/legal-review/ # 合规审核：纯规则/引擎/修订模型/控制器 + layout.css（仅布局与风险标注），入口只组合公共控件
plugins/workbench-brand/src/client/studios/restored/department-studios/shared/       # 部门共享 StudioForm/布局；控件用公共层
plugins/workbench-brand/src/client/studios/restored/shared/editorial/          # 图文候选/提纲领域规则与组件
plugins/workbench-brand/src/client/studios/clipboard.ts                        # 公共剪贴板工具
plugins/workbench-brand/src/client/providers/panels/                           # 通用设置领域组件
plugins/workbench-brand/src/client/stage3/home/                                # 总控台 Home 领域组件
scripts/architecture/panel-reuse.mjs + architecture-check.mjs                  # 逐面板复用率与架构门禁（见开发指南 4.9）
```

> 说明：本文是复用决策与现行组件地图，不是把所有 `shared/` 文件暴露给外部插件的清单。跨插件复用只通过已稳定公开模块与类型，具体导出面以各目录现有 facade 和测试为准。

## 9. 验证与边界

```sh
npm run test:panel-reuse
npm run test:panel-reuse -- --panel <id>
npm run test:architecture
npm run typecheck
```

静态门禁、纯 Node/SSR、类型检查与构建只证明对应层，不替代浏览器视觉、键盘焦点、深浅主题、窄屏、真实模型或真实 Host 验收；需要时另行授权并在隔离临时 `--home` + 合成数据下记录实际结果。
