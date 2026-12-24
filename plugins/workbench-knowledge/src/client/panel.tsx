/**
 * 知识库 V2 面板组件（仅新增，不改动官方对话）。
 *
 * 导出四个原生扩展位组件；实现按职责拆在 `./knowledge/` 子模块：
 *   - KnowledgePanelTab：原生右侧栏独立标签页（列表 / 启用开关 / 内联引导）
 *   - KnowledgeComposerButton：输入区紧凑书本按钮（仅打开面板，不自绘浮层）
 *   - KnowledgeSummary：会话摘要区紧凑替代面板
 *   - KnowledgeSourcesTail：轮次末尾的本轮检索来源（无命中不渲染）
 *
 * 所有数据来自同源 `/api/workbench-knowledge/*` 路由；无示例数据、无自动切换，
 * 会话信息始终基于传入的真实 sessionId。
 */
export { KnowledgeComposerButton } from './knowledge/composer-button'
export { KnowledgePanelTab } from './knowledge/panel-tab'
export { KnowledgeSourcesTail } from './knowledge/sources-tail'
export { KnowledgeSummary } from './knowledge/summary'
