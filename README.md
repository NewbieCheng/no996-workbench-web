# 不加班 AI 工作台

本地运行、独立窗口、由 **原生 DSH Runtime** 驱动的 AI 工作台。它是一款独立应用，不是 DSH 桌面端插件，也不默认依赖原不加班 Go 后端。

> **当前状态：阶段 00 · 文档与开发主线重整。** 这份 README 描述的是已确认的目标。[架构目标](./docs/architecture.md) 还没有完整落地：本轮没有新增 Node.js 业务服务、没有接入 DSH SDK、没有新增 `npm start`，也没有改变或验收现有 UI。

## 目标架构

```text
DSH / 豆包工作 / Codex ──启动──▶ npm start（目标入口）
                                      │
                       独立网页工作台（独立浏览器窗口）
                       AI 对话 · 内容创作 · 素材管理
                       视频剪辑 · 项目管理 · 任务面板
                                      │ HTTP / WebSocket
                      Node.js + TypeScript 业务服务
                       工作区 · 业务 API · 生命周期管理
                                      │
                     @deepseek-ai/dsh-sdk-client
                          stdio JSON-RPC
                                      │
                      原生 DSH Runtime（独立 Profile / DSH_HOME）
                       Agent · Session · 模型 · 上下文
                       工具调用 · 权限管理 · 零源码修改
                                      │
                        Cordis 插件拓展层
                 记忆系统 · 多智能体 · 视频制作工具 · 自定义 Skill
                                      │
                   独立记忆库 · 自定义工作区 · 素材与工程
```

完整职责、数据边界与尚未确认的实现项见 [架构目标](./docs/architecture.md)。

## 现在能做什么、还不能做什么

- **已经完成**：现役文档统一到新定位；旧 V0.3、旧网页接口与历史交付归档；现有 UI 与业务代码未因本轮整理删除。
- **仓库里仍有**：保留的 React 18 + TypeScript + Vite 前端、`packages/ui` 的本地组件快照、`packages/video-editor` 与各业务页。其中不少页面仍按旧浏览器 Agent／原后端契约编写，只能作为界面、组件与领域实现资产，不能视为新架构已接通。
- **尚未接通**：独立本地 Node.js 服务、真实 SDK 到原生 Runtime 的连接、真实会话与流式回复、新工作台业务接口。当前 [package.json](./package.json) 没有 `start` 脚本；`npm run dev` 仍是旧前端的开发命令，本次未验证其运行、登录或模型能力。
- **后续怎么走**：按 [近期开发计划](./docs/development.md) 逐阶段推进，每个阶段由负责人指定何时开始。先跑通最小真实核心链路，再接入面板。

目标统一启动为 `npm start`。在计划中的启动阶段完成之前，请不要把它当成当前可用命令。

## 开工先读

| 文档 | 用途 |
|---|---|
| [AGENTS.md](./AGENTS.md) | 面向所有 AI 的总约束：方向、边界、保护项与交付规则 |
| [架构目标](./docs/architecture.md) | DSH 为何是内核、Node.js 管什么、前后端职责与当前差距 |
| [近期开发计划](./docs/development.md) | 已完成阶段、下一步待命目标、验收门槛 |
| [UI 规范](./docs/ui-guidelines.md) | 现有界面与面板的维护规则、复用优先级 |
| [可复用资产清单](./docs/reusable-assets.md) | 现有组件、编辑器与旧 Web 实现索引；旧运行机制不是新规范 |
| [外部来源与许可登记](./MIGRATION_PROVENANCE.md) | 第三方素材、字体、组件来源与许可证据；不表示本项目运行依赖外部目录 |

## 现有技术与参考入口

- [视频编辑器与预制组件组装](./docs/video-assembly.md)：现有公共编辑器、受限组装与已保留资产的能力边界。
- [IP 口播架构旧志](./docs/ip-talk-architecture.md)：旧 Web 宿主调用链的维护参考，不代表新架构会话模型。
- [口播镜头兼容清单](./docs/ip-talk-shot-compatibility.md)、[字体分发说明](./docs/ip-talk-font-license-notes.md)：保留资产的静态能力与许可限制。
- [视频导出兼容与人工验收](./docs/video-export-troubleshooting.md)：旧浏览器导出的验收与排障记录，未来导出实现另行接入时再核对。
- [Agent 动效设计](./docs/agent-motion-design.md)：现有生成面板的动效与可访问性参考。
- [packages/video-editor/README.md](./packages/video-editor/README.md)：公共编辑器的本地接口与面板清单。

这些材料中的代理目标、登录、请求封装、队列与测试结论均属于既有旧 Web 实现，不构成新服务的契约或已验收结果。保留的技术知识在复用前仍需对照实际源码。

## 目录与历史资料

```text
src/                   当前前端页面、样式与旧业务实现（保留）
packages/ui/           现有公共组件快照（保留）
packages/video-editor/ 现有视频编辑器（保留）
scripts/               旧构建、校验与历史运维脚本
docs/                  现役开发文档、技术与 UI 参考
docs/archive/          历史资料，不参与默认开发
package.json           现有前端依赖、构建与旧测试脚本
```

- [归档索引](./docs/archive/README.md)：旧 V0.3 方案、桌面插件设想、旧 Web 业务与跨仓计划、历史交付物与参考压缩包。
- 旧网页的认证、账号、计费、部署资料可能仍有本地副本用于保留历史；它们移出主线，不是启动新工作台的先决条件。本机被忽略的部署资料未入库，也不要求 AI 阅读。

## 开发约定

任何模型都先遵守 [AGENTS.md](./AGENTS.md)。不要把归档需求稿当成待办，不要依据旧资产清单继续扩展浏览器 Agent 或原后端接入。新增可复用件登记到资产清单；只改文档时可运行 `npm run test:docs` 检查清单里的路径和标识，这项检查不证明新架构已经工作。
