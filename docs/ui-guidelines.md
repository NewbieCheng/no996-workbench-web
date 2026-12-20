# 工作台 UI 修改规范

**工作台决定对话放在哪里，DSH 负责对话本身。** 主区、右栏和工作群只调整容器位置与尺寸，不重画或覆盖消息、输入区、附件、工具卡和审批。无法挂载就回到对应官方会话并保留返回路径。

## 改之前

- 核实目标版本的插槽归属、主题令牌和状态来源。[侧栏插件](../plugins/workbench-sidebar/src/client/)拥有 `sidebar`；[品牌插件](../plugins/workbench-brand/src/client/index.tsx)只追加业务项。`list` 用独立 ID，`single` 明确优先级，不重复声明子槽。
- 主题切换只用 `ctx.theme.setTheme`，读 `getTheme().active.colorScheme` 或订阅 `theme/change`。`overrideTokens` 提供成对的 `{ light, dark }`；不手写 DOM 主题属性或另存主题键。
- CSS 限定在自有组件，优先 `--dsw-*` 语义令牌。不改 `:root`，不用层级路径、哈希类名或内联样式猜测节点。无公开接口时才用稳定 `data-*` 锚点，登记到[补丁表](08-reuse-patches.md)。样式、监听和定时器随 `ctx.effect` 释放。

## 记忆与知识库（UI v3）

两插件共用[控件](../shared/workbench-ui/client/ui.tsx)和[令牌](../shared/workbench-ui/client/tokens.css)。`SHARED_CSS` 随插件样式注入和清理。保留 Host 协议、分屏行为、`data-nwm-*`、`data-nkb-*` 与侧栏、输入区测试钩子。

- **布局**：`PageShell` 满版，`PageHeader` 全宽 64px，标题、下划线页签和操作同行，`PageBody` 内滚动。加载、出错、初次设置也用同一页头。概览用 `StatsStrip` 和 `NavRow`，统计取真实值。只限制正文和表单宽度，不加外层卡片、版本或数据根页脚。
- **交互**：页面不写原生按钮、输入框、文本域或选择框，不另做页头。用共享按钮、`Pressable`、`Select`、`SearchField`、`Input`、`TextArea`、`Segmented` 和弹层；图标按钮带可读标签。颜色用 `--wb-*`，数字等宽，阴影仅用于弹层。≤960px 页头折行，≤700px 留白 12px、表单单列、统计纵排，列表与详情可返回切换。点击目标至少 30px；仅做 120–180ms 交互反馈，支持关闭动效。
- **记忆**：概览、条目、待确认、自动记忆、设置。新建和编辑用右抽屉；列表按分类、范围、状态筛选，详情可改范围、查历史。保留接受/拒绝、暂停/恢复、绑定查询、只读轨迹、会话摘要和输入区开关。数据根来源与锁定状态放在设置中。
- **知识库**：总控台、资料库、项目、技能库、最近更新。页头保留同步、添加资料和设置；选根先预览再确认。左侧目录搜索，右侧阅读/编辑，显示未保存状态；移动、删除需确认。分屏共用 Markdown 阅读器，在同一侧栏刷新和导航。保留项目交付目录；技能只展示来源、版本、校验和异常，不安装或执行。
- **共享样式**：两插件入口用 `acquireSharedStyle()` 在文档中只注入一份共享 `<style data-workbench-ui-shared>`（引用计数、随插件卸载释放），插件自有 CSS 追加在其后。不要在插件入口重新拼接 `SHARED_CSS`：两个插件都挂载时，后注入的共享规则（如 `.wb-pressable { padding: 0 }`）会覆盖先注入插件的单类规则（如 `.nwm-row` 的 padding），导致列表行挤在一起；双插件 E2E 需断言关键插件类的 computed padding/gap 不为 0。

修改后分别运行 `node plugins/workbench-memory/scripts/build.mjs --client-only` 和 `node plugins/workbench-knowledge/scripts/build.mjs --client-only`，再跑[设计契约](../tests/local/rework/ui-v3-design-contract.test.mjs)与[分屏测试](../tests/local/rework/knowledge-reader-split.test.mjs)。浏览器验收见[记忆](../tests/local/workbench-memory-native/browser-e2e.mjs)和[知识库](../tests/local/workbench-knowledge/browser-e2e.mjs)。

## 改之后

- 当前 Client 为静态包。修改源码后构建对应插件并重启目标 Host，用新入口刷新；仅刷新浏览器不会更新旧快照。壳层检查：`node --test tests/local/rework/shell.test.mjs`。
- 核对浅深色、窄屏、键盘、焦点恢复、减少动画、停用恢复。无账号可进总控台；空态、未连接和失败如实显示，保留草稿和安全确认。离线参考页明确标注预览，不能伪造执行结果。
