# 不加班工作台｜组件复用分级与组件库沉淀计划

2026-12-23 · 基于本轮可维护性拆分后的源码盘点。后续新增页面、设置分区和自有插件时，先查本文，再查 [开发指南 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 与 [UI 规范](UI-DESIGN-SPEC.md)。

核心原则：**先认领现有层，再考虑新增组件；至少两个真实消费者才提升为公共组件；领域组件留在领域目录，不把业务差异包装成大而全的 props。**

## 1. 复用分级

### A. 高复用、直接复用（稳定公共层）

这些组件已经有多个生产消费者和源码/行为回归，默认视为稳定 API。新功能直接 import，不再复制样式、手写原生控件或再造同类组件。

| 组件 / 能力 | 归属路径 | 已知消费者 | 复用方式 |
|---|---|---|---|
| `Button`、`IconButton`、`Pressable`、`Segmented`、`Chip`、`Banner`、`EmptyState`、`StatsStrip`、`NavRow`、`Skeleton`、`SkeletonRows`、`InfoHelp` | `shared/workbench-ui/client/ui.tsx`（实现拆在 `ui/base.tsx`、`ui/model.ts`） | 记忆、知识库、侧栏交付 overlay、总控台全景面板 | 通用设置、记忆、知识库、侧栏状态区优先使用；通过 `acquireSharedStyle()` 注入共享样式 |
| `Input`、`TextArea`、`SearchField` | `shared/workbench-ui/client/ui/forms.tsx` | 记忆、知识库、设置面板 | 统一表单输入；不直接写原生 `<input>`/`<textarea>`（官方对话输入框除外） |
| `PageShell`、`PageHeader`、`PageBody`、`HeaderTab`、`ConfirmDialog`、`Dialog`、`SideSheet`、`MenuButton`、`Select` | `shared/workbench-ui/client/ui/layout.tsx`、`overlays.tsx`、`menu.tsx`、`ui.tsx` facade | 记忆、知识库、全景面板、侧栏交付 | 通用设置/资料/只读分区页；保留 `role=combobox`、焦点陷阱、Esc、焦点恢复与单例样式契约 |
| `RestoredRoot`、`RestoredHeader`、`RestoredBody`、`RestoredColumnDivider`、`RestoredSelect`、`RestoredTopbarButton`、`RestoredTopbarBind`、`RestoredTopbarStatus` | `studios/restored/shared/restored.tsx`、`shell/`、`controls.tsx` | 所有 `restored/*` 创作页、商务/审核页 | 新创作页统一使用创作页外壳与控件；不要再复制 `restored` 类样式或 resize 处理 |
| `StudioSection`、`StudioFormField`、`StudioActionBar`、`StudioCloseButton`、`StudioSteps`、`StudioDataTable` | `studios/restored/shared/studio-ui.tsx` | 人设、产品中心、脚本、图文、朋友圈、视觉、素材等 | 创作页表单区、步骤、表格、操作栏统一入口；表格保留 `rowKey`、选中/点击回调与操作按钮隔离 |
| `useStudioHistory`、`StudioHistoryView`、`useStudioDeliveryHistoryFocus`、`StudioViewSwitch` / `StudioViewCompactSelect` | `studios/restored/shared/history.tsx` 及 `history/` | 全部创作页与部门页 | 仅用于既有 studio 草稿/版本/交付链路；不要拿它替代任意 API 状态管理 |
| `copyTextToClipboard(text, deps?)` / `CopyResult { ok }` | `studios/clipboard.ts` | 标题、朋友圈、部门页；脚本/视觉/人设按后续任务接入 | 所有复制按钮统一接入；先决定业务是否 `trim()`，按 `.ok` 提示，不把结果对象直接当真值 |
| `UiModeSwitch`、`useUiMode`、`readUiMode`/`writeUiMode`、`uiModeStorageKey` | `shared/workbench-ui/client/ui-mode.tsx` | 记忆、知识库 | 用户模式/开发者模式统一入口；默认 `user`，仅本机 UI 偏好、存储异常回退 `user`，不得用于权限判断或业务数据持久化 |

> 两个公共 UI 层是**有意的分区**：`workbench-ui` 服务记忆/知识库/通用设置，`studios/restored/shared` 服务创作页。不要把两套 CSS 类名、主题变量和交互模型强行合并；可共享的纯逻辑（如菜单定位、焦点数学）才下沉到 model。

### B. 可复用，但限定在领域内（先做受控变体，不急着全局化）

| 组件 / 能力 | 归属路径 | 当前消费者 | 判断与后续 |
|---|---|---|---|
| `AngleCandidates`、候选纯规则 | `studios/restored/shared/editorial/angle-candidates.ts(x)` | 公众号、小红书 | **已适合复用**。两页共用隐藏/上限/过期/增删改/采用规则，但通过 `variant` 保留各自 DOM、class 与文案；若新增第三种图文形态，再评估抽 `AngleCandidateEditor` 的更小原子，而不是增加巨型变体 |
| `OutlineBlocks`、提纲纯规则 | `studios/restored/shared/editorial/outline.ts(x)` | 公众号、小红书 | **已适合领域复用**。上限 5、单块 1000 字、过期与写回在共享层；平台标题/标签限制仍归页面 |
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
shared/workbench-ui/client/ui.tsx                    # 记忆/知识库/通用设置控件 facade（23 个基础/表单/布局/浮层导出）
shared/workbench-ui/client/ui/model.ts               # 菜单/Select/aria/类名纯模型
plugins/workbench-brand/src/client/studios/restored/shared/restored.tsx       # 创作页外壳 facade
plugins/workbench-brand/src/client/studios/restored/shared/shell/             # Header/Body/Divider/handoff/geometry
plugins/workbench-brand/src/client/studios/restored/shared/studio-ui.tsx      # Studio 表单/表格/步骤/操作栏
plugins/workbench-brand/src/client/studios/restored/shared/history.tsx        # 历史 Hook/视图 facade
plugins/workbench-brand/src/client/studios/restored/shared/history/            # 历史模型/Hook/受控视图
plugins/workbench-brand/src/client/studios/restored/shared/editorial/          # 图文候选/提纲领域组件
plugins/workbench-brand/src/client/studios/clipboard.ts                        # 公共剪贴板工具
plugins/workbench-brand/src/client/providers/panels/                           # 通用设置领域组件
plugins/workbench-brand/src/client/stage3/home/                                # 总控台 Home 领域组件
```

> 说明：本文是复用决策与沉淀路线，不是要求把所有 `shared/` 下的文件暴露给外部插件。跨插件复用只通过已稳定的公开模块与类型，具体导出面以各目录现有 facade 和测试为准。
