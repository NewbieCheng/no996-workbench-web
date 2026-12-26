# 不加班 AI 工作台｜统一 UI 与组件设计规范

> **核心原则：工作台决定对话放在哪里，DSH 负责对话本身。** 所有页面复用现有组件、令牌与容器，不自绘第二套聊天、不堆叠多余横幅、不写死只适配单色模式的背景色。

---

## 1. 对话与输入框硬性约束

- **零自绘聊天**：主对话、右侧分屏、工作群都挂载官方对话组件（`conversation.content` 或 `ctx.sidebarRight`）。不能挂载时打开对应官方会话并保留返回路径。
- **单一真实输入框**：总控台**正式模式与演示模式共用底部同一个官方悬浮输入框**（`no996.stage3.composer`），禁止在演示模式另写第二套假输入框。
- **右栏分屏布局**：停靠态位于 `38px` 全局顶栏下方（`top: 38px`），通过 `--no996-split-width` 让主内容列让宽，支持左缘拖拽与停靠/悬浮切换。

---

## 2. 主题、底面与颜色规范

- **纯净底面**：总控台与各页面使用纯净浅色（`#fbfbfc` / `#ffffff`）和纯净深色（`#08090a` / `#111318`），**禁止**花哨星空、波点或装饰性渐变背景。
- **双深色标记**：主题切换统一调用 `ctx.theme.setTheme()`，客户端同时维护 `html.dark` 和 `body[data-ds-dark-theme]`。写深色覆盖样式时**必须同时写双前缀**：
  ```css
  body[data-ds-dark-theme] .your-card,
  html.dark .your-card {
    /* dark overrides */
  }
  ```
- **令牌优先**：优先使用 `--dsw-*`（外壳）、`--s3-*`（总控台）、`--wb-*`（记忆/知识库）、`--slr-*`（创作页）语义令牌。严禁把深色海军蓝/亮字样式无条件写在默认选择器上（反例：浅色模式下出现黑卡片）。
- **样式作用域**：CSS 限定在自有根类下，不改 `:root`，不用脆弱哈希类名；样式、监听、定时器随 `ctx.effect` 释放。

---

## 3. 总控台（Stage3）组件规范

- **全景协作 (`panorama/PanoramaCanvas`)**：
  - **默认首页**：新空间或未保存默认视图的用户进入总控台默认落在全景协作；用户显式保存的默认视图仍尊重。顶栏只有**回总控台主页（左侧锚点）**、**单一视图下拉**和**三点「更多」**；后两者位于右侧。架构、派工、任务中心、主会话、刷新、插件、开发诊断等分组进「更多」菜单；不再常驻演示角标或运行日志。主页按钮只回到默认视图并关闭弹层，不清空 root、任务、角色或草稿。
   - **三层真实全景**：正文顶部四张紧凑状态卡（协作部门 / 知识与记忆 / 待审阅 / 执行中）→ **老板总控卡 → 总参谋 / 调度员真实双节点指挥链 → 六协作部门卡片**；右侧「等你审阅」与「最近任务」。老板—总参谋—调度员—部门连线由真实 DOM 几何驱动，真实活动才高亮；减少动画时不播放流光。结构基线始终把老板接总参谋、总参谋接调度员、调度员接六部门，端点落在卡片边界；水平相邻节点在间隙内直连。
   - **部门徽标用独立 SVG**：六部门卡只显示按部门映射的 Lucide 图标（Briefcase / PenLine / Palette / Clapperboard / Package / ShieldCheck），保留现有彩色 accent；不再把中文字形 `badgeChar` 当图标。
   - **右侧是可自定义的小组件面板**（`panorama/widgets`）：默认「等你审阅」「最近任务」，普通用户不提供运行日志；传入真实 `snapshot` 时可从组件库添加「团队概览」，开发版且确有真实日志时日志组件才可用。卡片可长按约 470ms 或点「编辑组件」进入编辑（Esc 完成），支持拖动手柄/Alt+方向键排序、右侧/底部/角手柄或方向键调整宽度高度、删除到组件库再加回；完全移除后显示诚实空态和添加入口。桌面可拖面板左侧分隔条调整右栏宽度（240–520px，主画布保留最小宽度），820 单列时组件面板置底全宽。布局、显隐、尺寸只写本地 UI 偏好（`no996.pano.widgets.v1:<scope>`，按稳定空间/根键隔离），损坏配置回退默认，不写业务数据；已有审阅拍板、任务跳转与真实日志筛选能力保留。
   - **侧栏折叠联动**：官方侧栏折叠后主面板自动左移并扩展画布宽度；桌面刷新时依据官方 `dsh.layout.widths` 恢复折叠，不维护第二套权威状态。窄屏不强制回放桌面折叠。
  - **六部门常驻、不造假状态**：部门定义只读 `shared/department-skills.ts` 的 `DEPARTMENT_SKILLS`（商务部、内容部、视觉设计部、视频制作部、产品运营部、法务审核部）。无真实成员/任务时六张卡仍展示并明确「待命中 / 暂无执行中任务」，不显示虚构进展、交付物或假负责人；真实任务、审阅与交付到达后按同一组织映射更新。部门卡 Skill 微标复用共享 `Dialog` 查看真实 Skill 列表。
  - **主面高度与空白**：`.no996-pano__main` 拉伸至可用高度，流程面板（`.no996-pano__centerCol > .no996-glass-panel`）占满剩余空间，`.no996-pano__board` 以弹性行距铺开三层面板并给底部官方输入框与悬浮区留安全距离；不要按内容固有高度缩在顶部。浅/深色、1440/1024/820 无横向溢出、无按钮重叠、无假进度条。
   - **反 AI 模板约束**：禁止堆叠冗余大标题/演示徽标/`暂停动效`按钮、禁止 KPI 卡片头顶炫光条与部门卡片左侧炫光条；页面外壳沿用现有容器，所有按钮、输入、选择、复选与弹层统一用 `shared/workbench-ui/client/ui.tsx` 的公共控件（`Button`/`IconButton`/`Pressable`、`Input`/`TextArea`/`Segmented`/`Select`/`CheckboxGroup`、`Dialog`/`ConfirmDialog`/`SideSheet`、`EmptyState`/`SkeletonRows`/`Banner` 与 `acquireSharedStyle`）；页面 CSS 只负责布局与领域可视化。布局使用 CSS Container Queries。
- **任务中心（`no996.tasks`，一级入口）**：
  - 核心入口顺序「总控台 > 任务中心 > …」，侧栏布局模型 `DEFAULT_CORE_RANK` 必须显式收录任务中心。页面只读聚合官方团队任务/成员投影与现有真实 Studio 交付台账，不建任务库、第二调度器或假审批；支持搜索、状态/部门/负责人筛选、详情、阻塞原因、成果/来源会话跳转；空态不预填示例。高级派工经一次性内存交接回总控台原 `DispatchDialog`/`submitDispatch`，新任务只走底部唯一官方输入。
- **平面指挥 (`BoardCanvas`)**：
  - 严格保持三层并行扇出结构：**Tier 0 团队主管 → Tier 1 共享任务板 → Tier 2 下方并行成员行**（成员换行时第 2 行起走左右外侧正交母线，严禁把多节点串成一列直线）。
  - `metricsForWidth` 宽屏 `wrap` 为 `6`/`4`/`3`/`2`，底部保留 `128–148px` 安全区，避免被官方悬浮输入框遮挡。
- **3D 空间 (`Stage3Island`)**：沿用首版小岛，支持环绕表演与拖拽暂停；与平面共用 `runtimeStatus.ts` **7 态真实口径**，明确区分「模型正在运行」与「有待办任务」。
- **交互控件**：
  - 顶栏与弹层内**禁止使用原生 `<select>`**，一律用自定义 Popover 菜单。
  - 「将发给：…」状态胶囊收敛在底部官方输入框上方，完整说明放 `title`，不当成顶栏常驻按钮。
  - 演示开关、原始运行日志与开发诊断收进用户版默认不显示的「更多」分组，仅开发版/显式调试时开启；用户版不出现左下常驻演示按钮。底部仍然只有 `no996.stage3.composer` 一个官方输入框。

---

## 4. 创作页统一容器规范（17 个已注册入口，其中 12 个本轮统一改造）

`pages.ts` 登记 17 个入口，覆盖 12 个统一改造页（标题、朋友圈、人设、产品中心与四个视觉页、脚本两页、小红书、公众号）及 `copy`、`extension`、`voice`、`digital-human` 等兼容页；`position` 仍并入产品中心。下列容器规范适用于全部仍展示的创作页；`ready` 只表示可打开，不表示 AI 或持久化能力已接通。

- **顶栏收敛**：知识库资料、知识库归档、MyBrain 记忆提案等辅助动作一律通过 `StudioTopbarExtras` + `StudioAssetMenu`（二级下拉菜单 + 弹层）收进 `RestoredHeader` 顶栏；**严禁**在正文表单上方堆叠常驻卡片。
- **报错与状态**：草稿保存失败、同步冲突、瞬态提示一律走右下角 `StudioToastStack` 浮层，**严禁**在正文顶部挂载常驻红框/警告条挤压表单。
- **历史溯源**：版本历史展示 `source` 证据（`sessionId`、`actionId`、`skillName`、`presetId`、`model`），手写稿明确标注人工版本、不伪造会话链接。

---

## 5. 记忆与知识库（UI v3）规范

两插件共用 `shared/workbench-ui/client/ui.tsx` 与 `tokens.css`：

- **样式单例注入**：入口必须用 `acquireSharedStyle()` 在文档中只注入一份 `<style data-workbench-ui-shared>`（引用计数、卸载释放），插件自有 CSS 追加在其后。**禁止**在各自入口重新拼接 `SHARED_CSS`，否则后注入规则会覆盖先注入插件的 padding。
- **全工作台显示模式**：用户版（默认）/开发版是统一的浏览器本地显示偏好，键 `no996.workbench.ui-mode.global.v1`，由 `shared/workbench-ui/client/ui-mode.tsx` 提供 `useGlobalUiMode` / `UiModeSwitch` 等；记忆、知识库与品牌侧栏底部的 `UiModeControl` 共用它，旧 memory/knowledge 键仅在全局键缺失时只读迁移，新写入只写全局键。该偏好不鉴权、不写业务数据；用户版仍保留爆款标题、直播脚本等占位入口。
- **布局与控件**：`PageShell` 满版 + 64px 全宽 `PageHeader`（标题/页签/操作同行）+ `PageBody` 内滚动；不写原生 `<button>/<input>/<select>/<textarea>`，统一用共享组件。
- **响应式**：`≤960px` 页头折行；`≤700px` 留白 12px、表单单列、统计纵排；点击目标 ≥30px；动效控制在 120–180ms 并尊重减少动画。
- **验收**：保留 `data-nwm-*` / `data-nkb-*` 测试钩子；修改后运行 `node --test tests/local/rework/ui-v3-design-contract.test.mjs tests/local/rework/knowledge-reader-split.test.mjs`。

---

## 6. 改动 UI 后的必检清单

1. `npm run build && npm run typecheck` 通过（提醒：刷新浏览器不会加载未重构建的静态包）。
2. 在**浅色**与**深色**两种主题下分别确认无黑底白字错位、无浅色灰底黑卡。
3. 在 `1440×900` 与 `≤960px` 窄屏下确认顶栏不换行挤爆、底部输入框不遮挡关键内容。
4. 控制台 `PAGE_ERRORS === 0`、`CONSOLE_ERRORS === 0`（无 React #310 / 插槽冲突）。
5. 键盘 `Esc` 可关闭弹层；聚焦清晰；空态、未连接、失败如实展示且保留草稿。

---

## 7. 可维护性结构规范

界面实现同时受 [开发指南 4.8](DEVELOPER-GUIDE.md#48-前端页面与自有插件的可维护性规范强制) 约束：

- **先查组件复用清单**：[组件库与复用分级](COMPONENT-LIBRARY.md) 标明哪些控件/外壳/历史/剪贴板/领域组件可直接复用，哪些只属于单一业务或应保持独立生命周期。
- **页面入口只做组合**：视图、交互 Hook、纯逻辑、配置与示例分离；纯函数不依赖 React/DOM/宿主，视图通过 props 接收数据与回调。
- **统一基础控件，保留领域组合**：所有插件标准按钮、输入、选择、复选、分段与弹层统一从 `shared/workbench-ui/client/ui.tsx` 导入；工坊页面外壳、历史与剪贴板辅助仍复用 `restored/shared/restored.tsx`、`history.tsx`、`studio-ui.tsx`、`studios/clipboard.ts`，但不得再包一层控件壳或恢复平行控件库。新增公共组件必须有至少两个真实消费者。专用原生控件需登记使用原因、替代限制、负责人和测试；无障碍和原生输入语义优先于统计数字。
- **公共控件与受控表单**：`shared/workbench-ui/client/ui.tsx`（实现位于 `ui/*`）提供 `Button/IconButton/Pressable/Segmented/SearchField/Input/TextArea/Checkbox/CheckboxGroup/Switch/Select/MenuButton/Dialog/ConfirmDialog/SideSheet` 等统一入口。`Checkbox` 与 `Switch` 均为受控组件（`checked` + `onChange(checked: boolean)`，支持 `label`，以及 `hint/error/id/name/disabled`）；多选组用 `CheckboxGroup`（`value/options/onChange/label/layout`，fieldset 语义，禁止用 `Button aria-pressed` 拼多选）；`Segmented` 支持 `appearance="toolbar"`（工坊顶栏变体）、`mode="toggle"`（筛选，`aria-pressed`，可 `allowClear`）与 `wrap`，默认 `tabs` 行为不变。`Button` 只提供 `variant=primary|secondary`、`tone=neutral|danger`、`size=md|sm`（默认 `secondary/neutral/md`），`IconButton` 只保留 `tone/size` 与必填 `label`（含 Tooltip）；禁止给公共按钮挂领域 `*btn*` 皮肤类或在页面 CSS 中覆盖 `.wb-btn` 外观/尺寸（门禁 `button-skin` 零容忍）。`Input` 支持 `inputClassName`、`TextArea` 支持 `textareaClassName`、`Select` 支持 `title` 与 `variant="toolbar"|"field"`。专用原生交互（如隐藏文件选择器）在 `config/panel-registry.json` 登记原因、负责人与到期日。公共组件不得直接访问 Host/业务存储或发起模型请求。
- **样式作用域与皮肤所有权（强制）**：`--wb-*` 变量只定义在 `.wb-ui` 作用域；工坊页面根（`RestoredRoot`）已带 `wb-ui`，页面不得重复定义或自行补回。`tokens.css` 是控件外观唯一来源；领域 CSS 只允许布局（display/flex/grid/gap/width/margin/position 等）与领域可视化（风险标注等用 `--wb-*` token），禁止以 `.wb-*` 选择器设置外观、在有皮肤的公共控件上挂领域皮肤类或做裸 `button/input/textarea/select` 元素级重置。`Pressable` 是无皮肤公共原语，可挂领域类实现自定义行/卡/图标芯片；同一领域皮肤类不得再挂到有皮肤的公共控件上。`*.shared-controls.css` 只保留布局适配。架构门禁 `control-skin` 覆盖逐面板与未归属生产 CSS，当前**零存量、全局基线为空**：新增违规立即失败，不保留历史豁免。
- **加载、空态与空间上下文**：控制面 L1 与官方 L2 保留，品牌层不叠加整页“正在连接工作空间”的第三层；内容区加载用 `SkeletonRows`，错误用 `Banner` + 重试并保留输入，空态如实展示。空间上下文请求单飞、失败可重试、成功后缓存；同一页面的跨 bundle 请求合并为一次（品牌侧栏与受保护左栏共用同一份结果）。
- **同级操作同一外观**：基础色、边框、圆角、焦点与禁用态由共享控件提供，局部 CSS 仅管排布和业务可视化。普通控件 36px、紧凑控件最小 30px，独立按钮间 8px、组间 16px、字段间 12px，容器负责 gap 和折行。分段、正文风险标注、宿主控件不硬套独立按钮尺寸。记录变更前后复用数据和例外，禁止只换组件名仍在页面覆写整套皮肤。
- **配置不混入数据**：选项/默认值/列定义/示例/教程从页面抽到所属模块的 `options.ts`、`examples.ts`、`columns.tsx`；示例与真实回执、历史、附件分离，配置不承载权限或密钥。
- **样式有归属**：禁止跨业务页依赖 CSS；保留作用域、令牌与双深色标记，不改官方样式或第三方源码。
- **规模与验收**：新增页面入口目标 ≤300 行，模块原则上 ≤500 行；超过 500 行评审说明职责，超过 1,000 行先拆再合。每个功能同时提交纯逻辑测试与必要的行为/SSR 回归，完成后运行 typecheck、相关测试和构建；不同时保留两套可写实现。
- **强制工程门禁**：新增/迁移面板与改公共 UI 后运行 `npm run test:panel-reuse -- --panel <id>`、`npm run test:panel-reuse`、`npm run test:architecture`、`npm run typecheck`；口径、结构化基线与例外审批见[开发指南 4.9](DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁)。静态门禁、纯 Node/SSR 通过不等于浏览器视觉或真实 Host 实测；视觉、键盘焦点、深浅主题、窄屏与真实模型验收需另行授权并记录实际结果。
