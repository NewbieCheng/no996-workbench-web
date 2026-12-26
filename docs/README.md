# 开发文档索引

仓库只保留现行规范、接口与仍在实施的计划。历史批次、旧方案、离线原型和过期审计已删除；需要查看旧内容时从 Git 历史检索，不再在仓库内保留“已弃用”占位文件。

| 文档 | 何时阅读 |
|---|---|
| [开工规则](../AGENTS.md) | 任何修改前；边界、禁止项、目录职责 |
| [开发、API 索引与排错总指南](DEVELOPER-GUIDE.md) | 架构、公开接口、二次开发、排查与提 Issue |
| [UI 设计规范](UI-DESIGN-SPEC.md) | 改界面前；布局、视觉、交互与无障碍 |
| [组件库与复用手册](COMPONENT-LIBRARY.md) | 选控件、样式所有权、复用分层 |
| [前端可维护性规范](STUDIO-MAINTAINABILITY-PLAN.md) | 页面/Hook/纯逻辑分层、文件规模与测试 |
| [创作页开发与复用指南](STUDIO-PAGE-DEVELOPMENT.md) | 新增/改造创作页：外壳、草稿存储、历史、AI 候选/撤销、执行交接、知识引用与验收清单 |
| [创作页样例与验收矩阵](STUDIO-PAGE-SAMPLES.md) | 逐页样例、真实能力边界与分层验证记录 |
| [工作台统一架构与验收](WORKBENCH-UNIFICATION-PLAN.md) | 启动链路、公共 UI、门禁口径与实测边界 |
| [记忆与知识显示模式](MEMORY-KNOWLEDGE-MODES.md) | 用户版/开发者版界面入口 |
| [桌面打包计划](DESKTOP-PACKAGING-PLAN.md) | 仅桌面发行路线；当前未实施 |

## 常用检查

```sh
npm run typecheck
npm run test:architecture
npm run test:panel-reuse -- --panel <id>
npm run build
```

静态门禁、类型检查、构建、SSR/纯逻辑测试与真实浏览器、真实宿主、真实模型验收是不同层级。结果必须分别记录；未实测不宣称通过。
