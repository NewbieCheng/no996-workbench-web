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
  - 可选视图之一（顶栏「展示形式」可随时在「全景协作 / 平面指挥 / 3D 空间 / 工作群」间切换并星标设默认）；严格自上而下三层：**老板（真实 `Crown` SVG + 唯一环绕边框流光 + 纯图标数字微标）→ 单一真实「共享任务板」→ 6 部门卡片**。
  - **反 AI 模板约束**：禁止堆叠冗余大标题/演示徽标/`暂停动效`按钮、禁止 KPI 卡片头顶炫光条与部门卡片左侧炫光条；直接复用 `design-kit` 的 `GlassPanel` / `KitButton` 与 `shared/workbench-ui`（`acquireSharedStyle`、`Chip`、`Segmented`、`Dialog`、`SideSheet`、`EmptyState`、`SkeletonRows`）。
  - **可收缩极简布局**：KPI 与 `MyBrain / 知识库` 条带均支持「展开 ↔ 圆点 ↔ 隐藏」（按空间持久化）；布局使用 CSS Container Queries，部门卡 Skill 微标点击复用共享 `Dialog` 查看真实 Skill 列表（不再弹挤压画布的右侧 `RoleDetail` 抽屉）。
- **平面指挥 (`BoardCanvas`)**：
  - 严格保持三层并行扇出结构：**Tier 0 团队主管 → Tier 1 共享任务板 → Tier 2 下方并行成员行**（成员换行时第 2 行起走左右外侧正交母线，严禁把多节点串成一列直线）。
  - `metricsForWidth` 宽屏 `wrap` 为 `6`/`4`/`3`/`2`，底部保留 `128–148px` 安全区，避免被官方悬浮输入框遮挡。
- **3D 空间 (`Stage3Island`)**：沿用首版小岛，支持环绕表演与拖拽暂停；与平面共用 `runtimeStatus.ts` **7 态真实口径**，明确区分「模型正在运行」与「有待办任务」。
- **交互控件**：
  - 顶栏与弹层内**禁止使用原生 `<select>`**，一律用自定义 Popover 菜单。
  - 「将发给：…」状态胶囊精简收敛到 `.no996-s3__topBar` 右侧，完整说明放 `title`，不悬空压在底部输入框上方。
  - 「演示模式 / 退出演示」按钮固定在左下角（`.no996-s3__demoCorner`），演示控制条保持单行紧凑。

---

## 4. 创作页（17 个工坊）统一容器规范

- **顶栏收敛**：知识库资料、知识库归档、MyBrain 记忆提案等辅助动作一律通过 `StudioTopbarExtras` + `StudioAssetMenu`（二级下拉菜单 + 弹层）收进 `RestoredHeader` 顶栏；**严禁**在正文表单上方堆叠常驻卡片。
- **报错与状态**：草稿保存失败、同步冲突、瞬态提示一律走右下角 `StudioToastStack` 浮层，**严禁**在正文顶部挂载常驻红框/警告条挤压表单。
- **历史溯源**：版本历史展示 `source` 证据（`sessionId`、`actionId`、`skillName`、`presetId`、`model`），手写稿明确标注人工版本、不伪造会话链接。

---

## 5. 记忆与知识库（UI v3）规范

两插件共用 `shared/workbench-ui/client/ui.tsx` 与 `tokens.css`：

- **样式单例注入**：入口必须用 `acquireSharedStyle()` 在文档中只注入一份 `<style data-workbench-ui-shared>`（引用计数、卸载释放），插件自有 CSS 追加在其后。**禁止**在各自入口重新拼接 `SHARED_CSS`，否则后注入规则会覆盖先注入插件的 padding。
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
- **先复用再抽象**：记忆/知识库优先用 `shared/workbench-ui/client/`；创作页优先用 `studios/restored/shared/studio-ui.tsx`、`history.tsx`、`studios/clipboard.ts`。新增公共组件必须有至少两个真实消费者，不能用大而全的组件吞掉平台差异。
- **配置不混入数据**：选项/默认值/列定义/示例/教程从页面抽到所属模块的 `options.ts`、`examples.ts`、`columns.tsx`；示例与真实回执、历史、附件分离，配置不承载权限或密钥。
- **样式有归属**：禁止跨业务页依赖 CSS；保留作用域、令牌与双深色标记，不改官方样式或第三方源码。
- **规模与验收**：新增页面入口目标 ≤300 行，模块原则上 ≤500 行；超过 500 行评审说明职责，超过 1,000 行先拆再合。每个功能同时提交纯逻辑测试与必要的行为/SSR 回归，完成后运行 typecheck、相关测试和构建；不同时保留两套可写实现。
