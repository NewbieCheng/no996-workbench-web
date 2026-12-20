# @no996/workbench-sidebar（PATCH-01）

官方 `@deepseek-ai/dsh-client-ui-sidebar@0.3.0-rc.4` 的 L4 可撤销替代包（详见 [docs/08-reuse-patches.md](../../docs/08-reuse-patches.md)）。

## 职责与边界

- 在 `config/workbench-web.patch.yml` 禁用内置 `ui-sidebar` 后，完整接管 `sidebar` 槽位及全部 8 个标准子槽与 `sidebar.panel.icon/trailing` 工厂槽，确保兄弟插件（品牌、记忆、知识库、原生工作区、设置）零改动正常运行。
- 提供全局 `38px` 顶栏、1/2/3 级可折叠与可拖拽排序业务导航、紧凑「工作台 / 工作区」切换下拉、以及跟随官方列宽的收起导轨。
- **不修改 `node_modules` 或 DSH 核心**；样式通过 `ctx.effect` 注入 `<style data-no996-l4-sidebar>`，停用或移除配置即完全恢复官方原版侧栏。

## 主题接入（官方单一写入者）

- 通过 `inject: ['theme']` 读取 `ctx.theme.getTheme().active.colorScheme` 并订阅 `ctx.on('theme/change', ...)`。
- 顶栏设置菜单的「浅色 / 深色」直接调用 `ctx.theme.setTheme('light' | 'dark')`，与官方设置页「外观」双向同步并持久化到 Host 设置。
- 禁止直接写 `document.body.setAttribute('data-ds-dark-theme', ...)` 或自建 `localStorage` 主题键。

## 版本受限的 DOM 锚点（DSH `0.3.0-rc.4`）

因官方 `ui-layout` 未开放外框圆角、去除 `.sidebarCol` `0.5px` 右边框与隐藏拖拽条的公开 props，[src/client/sidebar.css](src/client/sidebar.css) 使用稳定 `data-*` 属性锚点（均受 `tests/local/rework/shell.test.mjs` 守护）：

- `#root`：`padding-top: 38px; background: var(--dsw-specific-sidebar-fill)`
- `div:has(> [data-rightbar-col])`：外框底色
- `div:has(> [data-rightbar-col]) > div:has(.no996-l4-sidebar)`：去除 `.sidebarCol` `0.5px` 右边框（因 `renderSlot` 存在包裹层，必须用后代 `:has(.no996-l4-sidebar)`）
- `div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col])`：主内容区左上角 `16px` 圆角（`corner-shape: round`）
- `div:has(> [data-rightbar-col]) > [data-side="sidebar"]`：隐藏 8px 侧栏拖拽分割条

## 开发、构建与生效流程

> 当前工作台未开启 HMR，官方 Host 在启动时快照 `lib/client.js`。改完源码后**必须重启 Host**，仅强刷浏览器不会生效。

```powershell
# 1. 构建客户端产物
node plugins/workbench-sidebar/scripts/build-client.mjs

# 2. 跑回归测试与类型检查
node --test tests/local/rework/shell.test.mjs
npm run typecheck

# 3. 重启工作台并用新的受控入口刷新
```

## 撤销 / 回退

启动时加 `--baseline`，或移除 `config/workbench-web.patch.yml` 中的 `ui-sidebar: disabled: true`，重启即可恢复官方原版侧栏，无业务数据影响。
