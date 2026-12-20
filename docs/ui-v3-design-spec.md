# 记忆 × 知识库 UI v3 设计规范（已定调）

本规范是记忆（`plugins/workbench-memory`）与知识库（`plugins/workbench-knowledge`）主面板、右侧栏阅读器的唯一视觉与组件依据。定调图在 `.verify/ui-v3-mockups/`（`01`–`04` 已批准；`05`–`15` 为同风格补充图）。

## 1. 设计目标

- 记忆与知识库是同一套工作台产品：**同一页头、同一页面骨架、同一控件、同一字体尺度、同一间距**。
- 主面板**满版铺满**：页面根节点 100% 宽高，头部与 1px 分隔线全宽延伸；不再有居中窄帧、外层浮动大卡片、底部版本/数据根说明条。
- 所有下拉、输入、按钮、图标、菜单、弹窗、抽屉都使用共享控件（`shared/workbench-ui/client/ui.tsx`）；**页面 TSX 中不得出现原生 `select/option/input/textarea/button`**。
- 只使用语义令牌；不写死颜色；浅色/深色/6 主题 6 强调色跟随宿主与品牌覆盖。
- Host 接口、数据流、`data-nwm-*` / `data-nkb-*` 测试钩子与分屏阅读逻辑保持兼容。

## 2. 令牌（`shared/workbench-ui/client/tokens.css`）

| 令牌 | 值/来源 | 用途 |
|---|---|---|
| `--wb-bg` | `--dsw-alias-bg-base`（品牌浅色 `#FBFBFC`） | 页面底色、头部底色 |
| `--wb-surface` | `--dsw-alias-bg-layer-1`（`#FFFFFF`） | 面板、输入框、菜单、弹窗表面 |
| `--wb-surface-2` | `--dsw-alias-bg-layer-2` | 分段底、标签、弱提示底 |
| `--wb-fg` / `--wb-fg-2` / `--wb-muted` | `--dsw-alias-label-*` | 主文 / 次文 / 辅助 |
| `--wb-border` / `--wb-border-strong` / `--wb-border-stronger` | `--dsw-alias-border-l1/l2/l3` | 细分隔线 / 控件边 / hover 边 |
| `--wb-accent` / `--wb-accent-hover` / `--wb-accent-soft` | `--dsw-alias-brand-primary`（`#FF6400`）/ `--dsw-alias-button-primary-hover` | 主操作、激活页签下划线、选中文本 |
| `--wb-ok` / `--wb-warn` / `--wb-danger` | `--dsw-alias-state-*` | 状态 |
| `--wb-font` | `--dsw-font-family`（Alibaba PuHuiTi 栈） | 全部文字 |
| `--wb-radius-sm/md/lg` | 6 / 10 / 12px | 标签 / 控件 / 面板 |
| `--wb-control-h` | 36px（sm 30px） | 输入、下拉、按钮 |
| `--wb-gutter` | `clamp(16px, 1.7vw, 24px)` | 页面左右留白 |
| `--wb-topbar-h` | 64px | 顶栏总高（含 1px 底边） |
| 字号 | xs 11.5 / sm 12.5 / base 14 / md 15 / lg 18 / xl 20 | 正文 14、元信息 12.5 |
| 阴影 | `--wb-elevation` | 仅弹层/菜单/抽屉 |

圆角规则：按钮/输入/下拉 10px；面板 12px；菜单/弹窗 12px；标签 6px；分段控件 10px（内项 7px）。数字一律 `font-variant-numeric: tabular-nums`。

## 3. 共享组件（全部从 `shared/workbench-ui/client/ui.tsx` 导入）

相对路径：`../../../../shared/workbench-ui/client/ui`。样式由 `SHARED_CSS` 注入（在 `apply(ctx)` 中与插件自有 CSS 拼接为一个 `<style data-plugin="...">`）。

| 组件 | 说明 |
|---|---|
| `PageShell` | 根节点：`wb-page wb-ui`，`height:100%`、`overflow:hidden`；可带 `data-workbench-memory-panel` / `data-workbench-knowledge-panel` 等钩子 |
| `PageHeader` | 64px 顶栏：标题 20px/600 + 同行下划线页签（激活橙色 2px 下划线，可带 `count`/`hot`/`data`）+ 右侧 actions；可带 `back`（可选） |
| `PageBody` | 可滚动内容区，`padding: 20px gutter 32px`，列间距 16px；`fill` 形态用于满高列表/资料库（内部面板滚动） |
| `Button` | `variant: primary / outline / ghost / danger / danger-ghost`，`size: md(36) / sm(30) / lg(40)`，支持 `icon`、`loading`、`disabled`；forwardRef，可直接作为 `Tooltip` 锚点 |
| `IconButton` | 36px（sm 30px）图标按钮 + 官方 `Tooltip`（`label` 必填，portal） |
| `Pressable` | 供可点击列表行/树节点/卡片使用的语义按钮（带 `.wb-pressable` 重置）；页面里代替裸 `<button>` |
| `Select` | **自绘下拉**（无原生 select）：`value/options/onChange/ariaLabel`；`variant: toolbar(默认) / field`；toolbar 形态显示「灰标签 + 黑值 + 单一 chevron」；菜单 portal 到 body（`.wb-ui` 包裹，`position: fixed`，自动上下翻转、视口夹取、键盘 ↑↓/Home/End/Enter/Esc/Tab、首字母定位、外部点击关闭）；`triggerData/menuData/optionData` 传 `data-*` 钩子；选项带 `role="option"`、`data-wb-option={value}` 与选中勾选 |
| `SearchField` | 自绘搜索框（放大镜 + 输入 + 清除按钮）；`value/onChange/placeholder/ariaLabel/inputData/onSubmit/allowClear/size`；`inputData` 落到原生 input（例如 `data-nwm-field="search"`、`data-nkb-search-input`） |
| `Input` | 字段包装（label/hint/error/icon）；原生属性与 `data-*` 落到 `<input>`（例如 `data-nwm-field="title"`） |
| `TextArea` | 多行字段（label/hint/error、`textareaClassName`）；原生属性与 `data-*` 落到 `<textarea>` |
| `Segmented` | 自绘分段控件（替代官方/原生切换），`value/options/onChange/ariaLabel/size`；选项可带 `data` 钩子（例如 `data-nkb-edit-toggle`） |
| `MenuButton` | 图标/文字按钮 + 自绘操作菜单（portal、键盘导航、`role="menu"`）；`items: { key,label,icon?,danger?,disabled?,onSelect,data? }` |
| `Dialog` | 基于官方 `Modal` 的统一弹窗：`open/onClose/title/description/footer/size: sm/md/lg/xl` |
| `ConfirmDialog` | 确认弹窗：`title/message/confirmLabel/cancelLabel/tone/busy/confirmData/cancelData` |
| `SideSheet` | 右侧滑出抽屉（portal、遮罩、Esc、焦点圈定、关闭返回焦点）：`open/onClose/title/footer/width(默认 520)/data` |
| `StatsStrip` | 概览数字条：`items: { key,value,label,hint?,onClick?,data? }`；上下 1px 细线，列间 1px 竖线；数字 30px/600 等宽 |
| `NavRow` | 概览分类行：`icon/title/hint/count/onClick/data`；66px 行高、32–38px 细边图标框、行间细线；可点击时渲染 button |
| `Chip` | 小标签：`tone: neutral/accent/ok/warn/danger` |
| `Banner` | 状态条：`tone: info/ok/warn/error`，可带 `action` |
| `EmptyState` | 安静空状态：`icon/title/hint/action/compact` |
| `Skeleton` / `SkeletonRows` | 骨架块与文本行 |
| `InfoHelp` | 信息气泡（原生 `<details>` + Esc 关闭） |

官方 primitives 仍用于：图标（`Icon*OutlineRegular`）、`Tooltip`、`Checkbox`、`Switch`、`MarkdownText` / `MarkdownDelegateProvider`、`ImageLightbox`（通过 `MarkdownDelegateProvider`）。图标统一尺寸 14/16/18/20，禁止 emoji、字符箭头、混用其它图标库。不再在页面里直接 import 官方 `Button`、`Input`、`Modal`、`SegmentedControl`。

## 4. 页面结构规范

- **根节点**：`<PageShell className="nwm-root" data-workbench-memory-panel="">`；知识库 `<PageShell className="nkb-root" data-workbench-knowledge-panel="">`。根节点自身负责 100% 高度与滚动（`PageBody` 滚动），不要在外层再包 `max-width` 帧。
- **页头**：所有页面（含加载、错误、未配置/初始化引导、二级详情若使用整页）都用 `PageHeader`；标题固定为「记忆」/「知识库」；标题与页签同一行，右侧放操作按钮。窄屏（≤960px）自动折成两行：标题+操作一行、页签一行。
- **页签**：
  - 记忆：`overview` 概览 / `memories` 条目 / `proposals` 待确认 / `traces` 自动记忆 / `settings` 设置。`data-nwm-tab="<key>"` 放在页签上；面板 `id="nwm-panel-<key>"`。
  - 知识库：`home` 总控台 / `library` 资料库 / `projects` 项目 / `skills` 技能库 / `recent` 最近更新。`data-nkb-tab="home|library|projects|skills|recent"` 放在页签上；面板已有 `id="nkb-panel-<key>"` 与 `data-nkb-panel` 保留。右端额外放齿轮图标按钮（`data-nkb-reconfigure`，tooltip「数据根与设置」）打开数据根设置，不占页签。
- **加载/错误/引导**：也必须带同一个 `PageHeader`（页签可显示但禁用/或只显示标题；两插件保持一致）。内容区在 `PageBody` 内紧贴 16–20px 间距；不再有整页居中的空白状态块。加载骨架按真实布局形状：概览=数字条骨架+行骨架；条目=工具栏骨架+列表/详情骨架；资料库=树骨架+阅读骨架。
- **删除**：知识库 `nkb-footer`（JSX + CSS）彻底删除；任何页面底部不出现插件版本、数据根、说明条。
- **满版**：内容区不再用 `max-width` 居中窄列；列表、概览、资料库、项目页使用满宽。仅阅读正文列与设置表单可限制可读宽度（正文 72ch；表单 720px，位于满版页面内）。
- **响应式**：≤960px 页头折行；≤700px 页面边距 12px、统计条改纵向、表单单列；列表→详情/目录↔阅读在窄屏改为可切换（或保留现有窄屏逻辑，但用新控件）。所有交互目标 ≥30px；focus-visible 可见。
- **动效**：仅 120–180ms 交互反馈（菜单/抽屉/按钮），`prefers-reduced-motion` 下关闭。不要页面级入场动画。
- **文案**：动作用户能理解的动词；错误正文不出现原始 code；成功提示简短；不用感叹号；空状态给一个明确下一步。

## 5. 记忆插件页面要点

- **概览**（`data-nwm-overview`）：`PageHeader` 标题「记忆」，页签五项；右侧主按钮「新建记忆」(`data-nwm-action="new-memory"`)。正文：`StatsStrip`（记忆条目 `data-nwm-stat="entries"`、待确认 `data-nwm-stat="pending"`、优秀案例 `data-nwm-stat="cases"`，沿用原有可用性判断）；`NavRow` 分类行（个人档案/个人偏好/业务知识/能力经验/记忆更新记录，保留 `data-nwm-category`、`data-nwm-entry="updates"`）；点击统计/分类/更新行切换到对应页签并带筛选。无示例数字、无空状态时的双重卡片。
- **条目**（`data-nwm-panel="memories"`，页签 button 可用 `data-nwm-tab="memories"`）：`PageBody fill` + 满高左右布局。工具栏：`SearchField`（`data-nwm-field="search"`）+ 三个 `Select`（分类/范围/状态，`triggerData` 保留 `data-nwm-field="category|scope|status"`）+ `InfoHelp` + 文本按钮「重置」（`Pressable className="wb-link"`）。宽屏左列表（约 330–360px，行间细线，选中行暖底 + 左侧 3px 橙条）右详情（扁平细线分隔，不用嵌套卡片）；窄屏列表→详情带顶部返回图标按钮。保留 `[data-doc-id]`、`.nwm-row`、`data-nwm-action` 等钩子。详情顶部操作：`编辑 / 改范围`、`版本历史`（Button outline/sm），字段用细线两列网格。**不要把「数据根与设置」再放在页头按钮**（设置是页签）。
- **新建/编辑**：`SideSheet`（title 新建记忆/编辑记忆，width≈520，保留 `data-nwm-*` 字段钩子，`data-nwm-field="title|body|category|scope|projectId|tags|revisionNote"`、`data-nwm-action="save-document"`）。Select 用 `variant="field"`；底部固定取消/保存；保存成功用轻提示（`Banner` 或顶部 notice）并关闭抽屉；错误内联或 Banner。
- **待确认**：列表/空状态/接受拒绝按钮保留 `data-nwm-action="accept|reject"`、`.nwm-proposal`。
- **自动记忆**：状态条（`StateDot` 式圆点 + “原生每轮注入 · 在线/未生效”+ 暂停/恢复 `data-nwm-side` 等原钩子保留在摘要内）；设置区使用官方 `Switch`、`Input`（数字可用 `Input inputMode="numeric"` 或共享 Input）与 `Button`；保留 `data-nwm-action="save-auto-settings"`、`[data-nwm-auto-setting]`、`[data-workbench-memory-auto]`、`[data-nwm-auto-settings-notice]`；traces 只读列表与绑定查询保留 `data-nwm-action="lookup-binding"`、`.nwm-traces`、`.wb-link.nwm-mono` 或新 `data-nwm-trace-link`（并同步更新测试）。
- **设置**：`PageHeader` + 内容为扁平面板：当前数据根路径、来源/锁定状态、`Input` 修改路径 + 保存/取消（`data-nwm-action="edit-config"`、`data-nwm-action="setup-root"` 等原钩子保留）。未配置落地页同样套 `PageShell` + `PageHeader`（页签隐藏或禁用）+ 居中引导面板，主按钮「设置记忆位置」`data-nwm-action="setup-root"`；`MemoryLoadingView` / `MemoryErrorView` / `MemoryUnconfiguredView` 同步重排。
- **右侧栏摘要 + 输入区开关**：保留全部 `data-nwm-side-*` / `data-workbench-memory-summary` / `data-workbench-memory-toggle` 钩子；视觉用共享 `.wb-ui`、`Button`/`Pressable`/`Chip`/`Banner` 风格，与知识库摘要一致；`MemorySummary` 仍在 `conversation.session.panel.section`，`MemoryInputToggle` 仍在 `conversation.input.right`。

## 6. 知识库插件页面要点

- **页头**：`PageHeader` 标题「知识库」，页签 5 项（`data-nkb-tab`），右侧：状态点+「自动同步 · 文件监听」（≤960px 隐藏文字）、同步按钮（桌面显示「立即同步」，窄屏仅图标，保留 `data-nkb-sync`）、主按钮「+ 添加资料」（`data-nkb-action="add-material"`，可打开新建文档/菜单；保留现有新建流程钩子 `data-nkb-toggle-new-doc`）、齿轮图标按钮（`data-nkb-reconfigure`，打开设置页/弹窗）。UI 中删除底部 `nkb-footer` 与任何版本/数据根常驻文案；删除相关 CSS。
- **总控台**：保留 `data-nkb-overview`、`StatsStrip`（`data-nkb-stat="docs|projects|recent"`）、`NavRow`（`data-nkb-entry={entry.key}`，含 `data-nkb-more`/`data-nkb-more-skills`）、空/加载/错误状态；与记忆概览同一节奏。未配置/未初始化引导套 `PageShell` + `PageHeader`；`KnowledgeUnconfiguredView` 保留 `data-nkb-overview-unconfigured`、`data-nkb-action="setup-root"`、「选择知识库位置」，主按钮走 preview→confirm（`onDone/onCancel/onBack` 等现有属性保留）。
- **资料库**：`PageBody fill`；左侧目录树面板（约 240–260px，细边 12px 圆角白底，顶部 `SearchField`（`data-nkb-search-input`，输入即筛选/回车触发搜索；保留 `data-nkb-search-btn` 的语义按钮或触发器，确保 E2E 可点击）、可选「包含归档」用官方 Checkbox 或菜单项、`+` 新建文档图标按钮），右侧阅读/编辑面板（细边白底 12px 圆角，填满高度）。文档头部：面包屑（`<` 返回列表/目录）+ 标题 + 状态行（绿点 已保存·时间·大小）+ 右侧按钮：编辑/阅读切换（`Segmented`，`data-nkb-edit-toggle="edit|read"`，保留 `data-nkb-editor-mode`）、`分屏阅读`（Button outline/sm icon `IconCompareSplitOutlineRegular`，`data-nkb-split`）、`更多`（MenuButton：移动/删除等，保留 `data-nkb-more`）；正文 `MarkdownReader` 使用官方 `MarkdownText`，阅读列 max-width 约 760px 左对齐；编辑态用共享 `TextArea`（`data-nkb-textarea`）等宽字体、全高，底部/顶部保存栏（`data-nkb-save`、`data-nkb-dirty`）。目录树节点用 `Pressable` + `data-nkb-tree-dir` / `data-nkb-tree-file`；空状态/搜索无结果/分类筛选条保留 `data-nkb-category-bar`、`data-nkb-clear-category`、`data-nkb-category-empty`、`data-nkb-category-search-empty`、`data-nkb-search-results`、`data-nkb-search-result`。新建/移动/删除弹窗用共享 `Dialog` / `ConfirmDialog` / `Input` / `Select`，保留 `data-nkb-new-doc-*`、`data-nkb-confirm-btn`、`data-nkb-target` 等钩子。
- **项目**：页签 `projects`；项目卡片/列表用共享表面与 `Button`/`Select`/`Input`，保留 `data-nkb-project-id`、`data-nkb-project-card`、`data-nkb-project-create`、`data-nkb-set-delivery`、`data-nkb-open-delivery` 等钩子；新建项目弹窗用 `Dialog`。
- **技能库**：页签 `skills`；技能行用细线列表（名称、来源、版本、hash、状态 Chip），保留 `data-nkb-skill`、`data-nkb-skills-notice`；无效原因可见；不执行/不安装/不启用的说明保留。
- **最近更新**：页签 `recent`；日期/时间线/细线列表，保留现有 `data-nkb-*` 钩子（如 `data-nkb-revision`、`data-nkb-state` 等）。
- **右侧栏阅读器** `ReaderTab`：保留 `data-nkb-sidebar-reader={rel}`、`data-nkb-reader`（共享 `MarkdownReader`）、`data-nkb-reader-title`、`data-nkb-reader-refresh`、链接导航（同一 native 右侧栏 key 更新）、`data-nkb-split` 入口逻辑；工具栏按钮改共享 `IconButton`/`Button`+官方 Tooltip，版本/页脚不出现；页面底色用 `.wb-ui` 变量。`KnowledgeSidebar` 保留全部 `data-nkb-side-*` 钩子与状态机（`sideState` 等），视觉升级为同套令牌/共享组件。

## 7. 硬性禁止项（静态测试会检查）

1. `plugins/workbench-*/src/client/*.tsx` 中不得出现原生 `<select`, `<option`, `<input`, `<textarea`, `<button`（全部通过共享组件或 `Pressable`）。官方 `Checkbox`/`Switch` 由官方组件内部渲染原生控件，源码中不直接写标签。
2. 不得出现 `nkb-footer` / 底部插件版本或数据根说明条。
3. 不得在插件 TSX 中写死颜色（hex/rgb/hsl），不得在插件 CSS 中新增写死颜色；颜色只用 `var(--wb-*)` / 现有映射到 `--wb-*` 的局部变量。
4. 不得再出现 `.nkb-header*` / `.wb-header*` / `.nwm-page-head` 等自定义页头实现（统一 `PageHeader`）；插件页头需通过 `PageHeader` 渲染。
5. 不得引入新的 npm 依赖；不得修改 Host 协议/路由、DSH 核心或其他插件；不得用 iframe。
6. 不得删除或改名已有 E2E 关键钩子（如果确实因结构变化调整，必须同步更新对应测试，并在给 lead 的报告中列出变化）。`data-nwm-*` / `data-nkb-*` 钩子优先原样保留；对交互形态变化的（例如原生 select → 自绘 `Select`），更新测试使用 `triggerData` / `data-wb-option` 操作。

## 8. 验证

- `node_modules/node/bin/node.exe plugins/workbench-<name>/scripts/build.mjs --client-only`
- 静态：`tests/local/rework/memory-ui.test.mjs`、`knowledge-ui.test.mjs`、`knowledge-reader-split.test.mjs`、`tests/local/workbench-memory-native/client-static.test.mjs`、`tests/local/workbench-m2/client-static.test.mjs`
- 浏览器 E2E：`tests/local/workbench-knowledge/browser-e2e.mjs`、`tests/local/workbench-memory-native/browser-e2e.mjs`、`tests/local/workbench-m2/browser-e2e.mjs`、`tests/local/workbench-first-phase/browser-e2e.mjs`、`tests/local/rework/ui-v2-browser-e2e.mjs`、新增 `tests/local/rework/ui-v3-design-parity.mjs`（页头高度一致、无 footer、无原生 select、下拉浮层/键盘/主题截图）。
- E2E 截图保存到 `.verify/`（不提交）。

## 9. 交付分工（本轮）

- lead：`shared/workbench-ui/client/*`、`docs/ui-v3-design-spec.md`、跨插件 E2E/静态守卫、最终集成。
- memory-ui：`plugins/workbench-memory/src/client/*` 与记忆专属测试更新。
- knowledge-ui：`plugins/workbench-knowledge/src/client/*` 与知识库专属测试更新。
- mockup-artist：`.verify/ui-v3-mockups/05–15` 与 `NOTES.md`（不改源码）。
