# 工作台 UI 修改规范

**工作台决定对话放在哪里，DSH 负责对话本身。** 主区、右栏和工作群只调整容器位置与尺寸，不重画或覆盖消息、输入区、附件、工具卡和审批。无法挂载就回到对应官方会话并保留返回路径。

## 改之前

- 核实目标版本的插槽归属、主题令牌和状态来源。[侧栏插件](../plugins/workbench-sidebar/src/client/)拥有 `sidebar`；[品牌插件](../plugins/workbench-brand/src/client/index.tsx)只追加业务项。`list` 用独立 ID，`single` 明确优先级，不重复声明子槽。
- 主题切换只用 `ctx.theme.setTheme`，读 `getTheme().active.colorScheme` 或订阅 `theme/change`。`overrideTokens` 提供成对的 `{ light, dark }`；不手写 DOM 主题属性或另存主题键。
- CSS 限定在自有组件，优先 `--dsw-*` 语义令牌。不改 `:root`，不用层级路径、哈希类名或内联样式猜测节点。无公开接口时才用稳定 `data-*` 锚点，登记到[补丁表](08-reuse-patches.md)。样式、监听和定时器随 `ctx.effect` 释放。

## 改之后

- 当前 Client 为静态包。修改源码后构建对应插件并重启目标 Host，用新入口刷新；仅刷新浏览器不会更新旧快照。壳层检查：`node --test tests/local/rework/shell.test.mjs`。
- 核对浅深色、窄屏、键盘、焦点恢复、减少动画、停用恢复。无账号可进总控台；空态、未连接和失败如实显示，保留草稿和安全确认。离线参考页明确标注预览，不能伪造执行结果。
