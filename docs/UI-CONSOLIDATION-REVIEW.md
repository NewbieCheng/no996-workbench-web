# 公共 UI 收敛：现行契约与验收边界

本文件是[组件库与复用手册](COMPONENT-LIBRARY.md)的配套约束，记录当前必须遵守的控件、样式和验证边界。具体命令见[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)，扫描口径以 [架构门禁说明](../scripts/architecture/README.md) 为准。

## 1. 范围与原则

- **来源统一与视觉统一分开验收。** 所有面板的标准控件都从 `shared/workbench-ui/client/ui.tsx`（实现拆在 `ui/*`）导入；JSX 来源门禁通过不等于外观不受覆盖，还必须通过 `control-skin` 门禁。
- **样式只有一个所有权。** `shared/workbench-ui/client/tokens.css` 是控件外观与尺寸的唯一来源；工坊 CSS 只负责布局和领域可视化。
- **不做手机端适配（待定）。** `960px`、`700px` 只服务桌面窄窗口，不代表手机端；不新建移动端组件库或 touch 密度。
- **受保护目录只读。** `plugins/workbench-sidebar/src/client/**` 不改；官方对话、唯一官方输入框、右侧分屏与权限审批不替换、不收编。

## 2. 公共控件契约

| 能力 | 现行契约 |
|---|---|
| 按钮 | `Button` 仅有 `variant=primary|secondary`（默认 `secondary`）、`tone=neutral|danger`（默认 `neutral`）、`size=md|sm`（默认 `md`）；异步用 `loading` 并在控制器防重。`IconButton` 只留 `tone/size` 与必填 `label`（含 Tooltip）。`Pressable` 是无皮肤公共原语，可用于领域行、卡片、链接式按钮、图标芯片。 |
| 表单 | `Input`、`TextArea`、`SearchField` 委托公共外观；`Checkbox`、`Switch` 均为受控（`checked` + `onChange(checked: boolean)`）；多选组用 `CheckboxGroup`（`value/options/onChange/label/layout`，fieldset 语义），不用 `Button aria-pressed` 拼多选。 |
| 选择与分段 | `Select` 是自绘 combobox，支持 `variant="toolbar"|"field"`、`size="md"|"sm"`、`title`；`Segmented` 默认 `tabs`，支持 `appearance="toolbar"`、`mode="toggle"`（`aria-pressed`，可 `allowClear`）、`wrap`；命令菜单用 `MenuButton`。 |
| 弹层与反馈 | `Dialog`、`ConfirmDialog`、`SideSheet` 保持单一确认状态、取消/Esc 不写入、关闭归还焦点；`Banner`、`EmptyState`、`SkeletonRows`、`Chip`、`StatsStrip`、`NavRow` 提供统一反馈与展示；工坊瞬态提示用 `StudioToastStack`。 |
| 页面外壳 | 资料/设置类用 `PageShell → PageHeader → PageBody`；工坊沿用 `RestoredRoot → RestoredHeader → RestoredBody` 与 `RestoredColumnDivider`。`RestoredRoot` 自带 `.wb-ui`，页面不得另补或移除。 |
| 工坊组合 | `studio-ui.tsx` 提供 `StudioDataTable`、`StudioActionBar`、`StudioSection`、`StudioSteps`，只做业务组合，不再包一层控件外壳。顶栏 `[ 创作 | 历史 ]` 用公共 `Segmented`；窄屏回退 `StudioViewCompactSelect` 薄委托公共 `Select`。历史链路沿用 `StudioHistoryView`/`useStudioHistory`/`useStudioDeliveryHistoryFocus`。 |

## 3. 样式作用域与皮肤所有权

- `--wb-*` 变量只定义在 `.wb-ui` 作用域；`RestoredRoot` 已带 `wb-ui`，页面不再重复定义控件 token 或按主题重写公共控件颜色、圆角、字号、高度。
- 领域/工坊 CSS 只写布局（display/flex/grid/gap/width/margin/position 等）与领域可视化（风险标注等使用 `--wb-*` token）。
- 禁止三类控件皮肤覆盖：以 `.wb-*` 选择器设置非布局属性；把领域皮肤类挂到有皮肤的公共控件上做外观；裸 `button/input/textarea/select` 元素级重置。
- `Pressable` 是无皮肤原语，可挂领域类实现自定义行/卡/图标芯片；不得把同一领域皮肤类再挂到公共 `Button` 等有皮肤控件上。
- `*.shared-controls.css` 只保留布局适配，不承载控件皮肤。公共按钮禁止挂领域 `*btn*` 类；`button-skin` 与 `control-skin` 当前均为 0 违规，新增违规立即失败，不再保留历史豁免。
- 合规审核页以 `RestoredRoot/RestoredHeader/RestoredBody` 为外壳，控件统一使用公共 `Button/Input/TextArea/Select/CheckboxGroup/Segmented/Dialog/ConfirmDialog/Banner/Chip/EmptyState` 及 `StudioSection/StudioActionBar/StudioSteps/StudioToastStack`；其 `layout.css` 只保留布局与风险标注可视化。

## 4. 加载、空态与空间上下文

- 控制面 L1 与官方 L2 保留；品牌层不叠加整页“正在连接工作空间”的第三层。
- 加载用内容区 `SkeletonRows`，失败用 `Banner` + 重试并保留输入，空态如实展示，不造假数据或假回执。
- 空间上下文请求单飞、失败可重试、成功后缓存；同一页面的跨 bundle 请求合并（品牌侧栏与受保护左栏共用一次网络请求）。

## 5. 验收命令与边界

```sh
npm run test:panel-reuse
npm run test:panel-reuse -- --panel <id>
npm run test:architecture
npm run typecheck
```

`control-skin` 的验收目标是所有登记面板及未归属生产 UI 的 CSS 零存量违规，规则位于 `scripts/architecture/lib/control-skin.mjs`，正反例见 `tests/local/architecture/control-skin.test.mjs`。静态门禁、纯 Node/SSR 测试、类型检查与构建只证明对应层；浏览器视觉、键盘焦点、深浅主题、窄屏与真实模型/Host 验收需另行授权并记录实际结果。
