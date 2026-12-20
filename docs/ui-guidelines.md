# UI 规范（V3.0）

**对话样式不重做。** [项目复用原则](rework/README.md#reuse)优先于旧原型和截图。右栏、浮窗、主区只是容器变化，不是三套聊天 UI。容器负责位置、尺寸、拖动与收放；内容由 DSH 原生组件渲染，跟随官方主题。禁止复制旧聊天 CSS、覆盖原生消息或输入框内部样式，或用相似外观替代真正复用。

- **官方原生优先**：会话、输入框、模型/账号设置、权限审批、工具、插件管理、Agent Teams 使用官方 DSH Web 0.3.0-rc.4 原生界面；工作台只通过公开槽位/主题令牌叠加品牌与业务入口，不新建第二聊天、第二发送器或自研执行 UI。
- **首屏**：无账号可达，不弹预览说明或强制模型引导；打开默认空间即进入品牌「平面指挥」空态。需要 AI 能力时再在官方原生设置中配置模型与账号。不得屏蔽安全告知、权限审批或数据删除确认。
- **品牌与主题**：`plugins/workbench-brand` 使用官方 `ctx.theme` 与令牌覆盖实现不加班品牌、圆角与深浅色；停用品牌插件应恢复官方外观，不残留自有样式。不得硬编码浅色背景、不可读的文字或覆盖官方浮层层级。
- **当前入口**：「记忆」「知识库」各有原生侧栏入口、主面板与会话右栏，在「插件 → 已安装」分别启停。首次使用按需配置记忆数据根；知识库选择库路径 → 检查目录 → 确认初始化。选取资料不代表已注入模型。
- **目标界面**：按[总纲 §4–5](super-workbench-plan.md)改造同一条原生侧栏，不在主区嵌套应用。对话返回原生会话；工作区域切后台，工作区换目录。收起后图标保留可访问名称，键盘可展开并恢复焦点。
- **改造前调查**：逐项记录主题令牌、公开插槽、原生状态与事件、缺口、升级影响和撤销方式。先用主题，再用 Client 插件；仍有缺口才另批固定版本 Web 外壳最小补丁，登记到 [08](08-reuse-patches.md)。不改安装包、依赖产物或 Runtime。
- **43 视图预览**：`src/features/super-workbench*` 下页面仍是离线 UI 参考，必须明示「UI 预览 · 布局」「离线预览 · 未连接执行服务」；不把模拟进度或样例写成真实结果。样式由构建期限定在 `[data-no996-views]`，不污染官方页面。
- **我的记忆**：展示当前空间真实数据根/MyBrain 状态、条目、搜索、作用域、版本、提案与 traces；空库/降级/未接线必须明示「官方对话每轮自动召回/上下文注入尚未接入」。归档、恢复、删除等未做 UI 的能力不放假按钮。
- **真实业务状态**：团队发送、计划确认等未接执行链的动作必须明确返回未连接（503），不伪造成功、回执或在线人数。业务页面未接真实动作前保持离线预览标注。
- **可访问性与响应式**：状态使用可读文本与 `aria-live`，按钮可键盘操作，弹层可关闭；保留 `prefers-reduced-motion` 处理；已在 1240×845/1720×1000/浅深色/820px 记忆窄屏验证的范围外，新增页面需另测。
- **安全**：页面不得显示模型密钥、Cookie、token 或本机私人路径；控制面 token 只在同一标签页 sessionStorage/内存中使用，不写入 URL 持久记录。任何真实模型/账号/数据迁移操作必须先获相应授权。

## DSH 官方插件 UI 修改规范（后续开发必读）

> 对齐官方 `dsh-ui-extension`（`theming.md`、`dom-anchors.md`）与本仓 [08 复用与补丁登记](08-reuse-patches.md)。改 UI 前先按下面 6 条核对，避免出现改了不生效、主题打架或脆弱 CSS。

1. **四条底线**：
   - 不改 `node_modules`、DSH 核心、已生成的 bundle 或第三方发布产物；所有定制通过 L0 配置、L1 令牌、L2 公开槽/服务、L3 插件或已登记的 L4 替代包实现。
   - **能加就不换**：新 `list` id 是追加；`single` 要明确 `priority`；不要在其他插件里重复声明官方槽位已拥有的子槽名（会触发 `SlotOwnershipError` 导致整个插件崩溃）。确实需要整列替换时，先在 `config/workbench-web.patch.yml` 禁用原插件，再在 [08](08-reuse-patches.md) 登记 `PATCH-序号`。
   - **卸载必恢复**：`<style>` 必须在 `ctx.effect` 内注入并返回 `remove()` disposer；事件监听、定时器同理。
   - **以目标 GUI 实测为准**：不在未验证的情况下凭截图猜测层级或声称已完成。

2. **主题单一写入者（禁止直接改 DOM）**：
   - 切换浅色/深色**只能**调用官方 `ctx.theme.setTheme('light' | 'dark')`，状态读取订阅 `ctx.on('theme/change', ...)` 或 `ctx.theme.getTheme().active.colorScheme`；禁止手动 `document.body.setAttribute('data-ds-dark-theme', ...)` 或自建 `localStorage` 主题键。
   - 全局品牌色与框架底色统一通过 `ctx.theme.overrideTokens(source, tokens)` 注册，且每个 token **必须同时给出 `{ light, dark }` 成对值**。目前只有浅色与深色两套模式；不要在组件 CSS 里写死 `#f4f2ee` 等脱离主题的底色。

3. **样式作用域与 DOM 锚点（最后选择）**：
   - 优先使用官方 CSS 语义 token（如 `--dsw-specific-sidebar-fill`、`--dsw-alias-bg-base`、`--dsw-alias-border-l1/l2`、`--dsw-alias-label-primary/secondary`），不要修改 `:root`。
   - 仅当官方无对应 slot / props 且确有必要时（如 `AppFrame` 圆角、去掉 `.sidebarCol` 的 `0.5px` 右边框、隐藏拖拽条），才使用 **稳定 `data-*` 属性锚点**（例如 `div:has(> [data-rightbar-col])`、`[data-side="sidebar"]`）。
   - **禁止**使用 `#root > div > div` 等脆弱结构路径，**禁止**匹配写在 CSS Module 里的非 inline 样式（如 `[style*="col-resize"]`）。注意 `renderSlot(...)` 会在插件组件外再包一层容器，关联外层框架元素时用后代 `:has(.class)`，不要误用直接子元素 `:has(> .class)`。
   - 凡属版本受限的 DOM 锚点适配，均须登记在 [08](08-reuse-patches.md)，升级 DSH 版本时按 [06](06-upgrades.md) 逐条复验。

4. **构建与生效流程（静态 Client 无 HMR）**：
   - 当前工作台配置未开启 HMR，官方 Host 在启动时**快照**每个插件的 `lib/client.js`。
   - 修改插件客户端源码后，**强刷浏览器不会加载新代码**，必须按顺序执行：
     1. 重新构建对应插件（如 `node plugins/workbench-sidebar/scripts/build-client.mjs`、`node plugins/workbench-brand/scripts/build-client.mjs`）；
     2. 跑回归测试与类型检查（`node --test tests/local/rework/shell.test.mjs`、`npm run typecheck`）；
     3. **重启工作台 Host**，并使用新生成的受控入口刷新页面。

5. **回归守护**：
   - `tests/local/rework/shell.test.mjs` 已固化关键边界断言（禁直接写 `data-ds-dark-theme`、必走 `ctx.theme.setTheme`、禁 `#root > div`、禁 `style*="col-resize"`、禁 `#f4f2ee`、禁改动 `:root`）。后续新增 UI 适配规则时同步补入断言。

6. **当前已登记的版本受限适配清单**（DSH `0.3.0-rc.4`）：
   - `plugins/workbench-brand/src/client/tokens.ts`：`--dsw-specific-sidebar-fill`（`#F4F5F7` / `#0E0F11`）
   - `plugins/workbench-sidebar/src/client/sidebar.css`：`#root` 顶栏让位 `38px`、`div:has(> [data-rightbar-col])` 外框底色、`div:has(> [data-rightbar-col]) > div:has(.no996-l4-sidebar)` 去 `0.5px` 右边框、`div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col])` 左上角 `16px` 圆角、`div:has(> [data-rightbar-col]) > [data-side="sidebar"]` 隐藏拖拽条。
