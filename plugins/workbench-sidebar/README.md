# @no996/workbench-sidebar · PATCH-01

替代官方 `@deepseek-ai/dsh-client-ui-sidebar@0.3.0-rc.4`，不改官方源码。与[品牌插件](../workbench-brand/README.md)分工：本包负责容器与排序，品牌插件提供业务项。

- [槽位注册](src/client/index.tsx)：接管 `sidebar` 与标准子槽，保留原生工作区、会话、设置和其他插件入口。主题通过 `ctx.theme` 读写。
- [侧栏组件](src/client/SidebarRoot.tsx)：顶栏、工作台与工作区切换、分组、折叠、拖排和恢复默认。
- [样式](src/client/sidebar.css)：框架适配使用稳定属性锚点。升级和回退见 [PATCH-01](../../docs/DEVELOPER-GUIDE.md#patch-registry)，不要只停替代包而仍禁用官方侧栏。

仓库根执行 `node plugins/workbench-sidebar/scripts/build-client.mjs`，用 `node --test tests/local/rework/shell.test.mjs` 检查。重启工作台 Host 后通过新入口验证，单独刷新不会更新静态包。
