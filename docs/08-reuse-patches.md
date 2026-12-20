# DSH 适配与补丁登记

基线 `0.3.0-rc.4`。先用官方原生能力，不足再逐级扩展。不改官方源码、Runtime、ASAR、`node_modules` 或生成物。

| 等级 | 当前用途 | 撤销方式 |
|---|---|---|
| L0 配置 | [首启配置](../config/workbench-web.patch.yml)：`credentialOnboarding: false`、`welcomeNoticeVersion: '2026-09-28.1'` | 移除对应覆盖，复验原版提示，不屏蔽权限或许可 |
| L1 主题 · L2 插槽 | [品牌插件](../plugins/workbench-brand/src/client/index.tsx)：主题令牌、品牌、业务导航、主面板、原生对话与设置入口 | `--disable-plugin no996-workbench-brand`，核对官方品牌恢复和样式释放 |
| L3 插件 | [装配器](../server/workbench-app/adapter.ts) 通过 overlay 加载侧栏、品牌、业务；[profile 登记](../server/workbench-app/bundle-registration.ts)管理记忆、知识库、团队预设。views 仅显式开发装载 | 按插件停用并重启，检查路由、槽位和订阅释放，不删业务数据 |
| L4 `PATCH-01` | [独立侧栏](../plugins/workbench-sidebar/src/client/) 替代 `@deepseek-ai/dsh-client-ui-sidebar`；原生平铺列表无法提供分层拖排。配置禁用 `ui-sidebar`，替代包独占 `sidebar` 及子槽 | 同时停用 `no996-workbench-sidebar` 并撤销 `ui-sidebar` 的禁用配置，重启核对官方侧栏。`--baseline` 只停自有插件，仍应用基础配置 |

## PATCH-01 升级检查

- 核对插件注入、子槽归属、工作区、拖拽和键盘排序、主题同步与恢复默认。检查[框架样式](../plugins/workbench-sidebar/src/client/sidebar.css)的顶栏留位、圆角、竖缝和拖柄：`[data-rightbar-col]`、`[data-side="sidebar"]`、`:has(.no996-l4-sidebar)`。
- 新补丁记录编号、版本与来源、低级方案不足、最小差异、复验、撤销和数据影响。上游支持等价能力就移除替代包与禁用项；冲突时保留[稳定组合](06-upgrades.md)。
