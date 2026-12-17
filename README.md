# 不加班 AI 工作台

本地运行、独立窗口、由 **原生 DSH Runtime** 驱动的 AI 工作台。它是一款独立应用，不是 DSH 桌面端插件，也不默认依赖原不加班 Go 后端。

> **当前状态：阶段 01–04 的本地实现已落地，包含原生逐字流式通道。** `npm start` 会构建并启动自有 Node.js 服务，经官方 SDK 连接独立 DSH Home，右侧 AI 对话走工作台自己的 HTTP/WebSocket 契约。真实 text-delta 经项目内只读 Cordis 转发器送达，最终提交仍以 SDK `RunResult` 对账；转发器不可用或断线时如实降级为整段最终答案。真实订阅登录与调用由使用者本人在自己的电脑完成；本仓库不保存账号、令牌或模型密钥。真实账号下的逐字呈现与恢复仍需使用者验收。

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

## 快速开始

需要 Node.js `^24.22.3 || >=26.13.1`。项目已带兼容的 `node@24.22.3` 开发依赖；启动器会在当前 Node 版本不够时自动用项目内版本重新执行。

```text
npm install
npm run setup:subscription -- --install
npm run setup:subscription -- --login
# 在打开的原生 DSH 设置页：设置 → Codex 订阅 → 由本人完成浏览器登录并选模型
# 登录完成后回到终端按 Ctrl+C 结束临时设置页
npm run setup:subscription -- --model <账号实际可用的模型 ID> --verify
npm start
```

- 只向工作台专属 `DSH_HOME` 安装 `dsh-codex-subscription@3.4.0`，不修改桌面 DSH profile，也不复制桌面账号。
- `npm start` 自动选回环端口并打开独立应用窗口；`npm start -- --no-open` 把一次性入口写到数据目录的 `open-url.txt`。`npm run dev:local` 提供 Vite 热更新和同一本地服务。
- `npm run build:local` 只构建本地入口；`npm run test:local` 运行离线契约、服务、Runtime、UI 与启动器测试。
- 当前真实账户验收由使用者完成；开发环境的自动化证据不代表已经替任何人登录或消耗额度。

## 现在能做什么、还不能做什么

- **本地底层已实现**：统一启动、自有 Node.js/TypeScript 服务、原生 DSH SDK 适配器、独立 Home/工作区、会话绑定、请求幂等、真实停止、原子状态恢复、安全 HTTP/WebSocket、右侧 AI 对话。
- **原版 UI 参考已迁入**：人设与写作记忆、产品中心、产品细节图、模板海报、海报复刻、电商详情页、产品定位、多平台标题、视频脚本、直播脚本、小红书、公众号、朋友圈、配音工坊、数字人、采集与素材、账号与资产、会员方案。它们使用虚构共享样例与页内状态，覆盖主要步骤、编辑、预览、历史与导出反馈；不会发网络请求、上传、写持久存储或生成真实文件。IP 口播视频、视频工厂两个视频制作平台不进入本地 UI 参考。
- **仍是旧实现**：`src/App.tsx`、`src/main.tsx`、旧登录/任务/API、浏览器 Agent 与既有业务页继续保留作资产；`npm run dev`、`npm run dev:team` 不经过新本地入口。
- **尚未完成**：这些 UI 参考的真实业务与导出接线、其他页面接入、跨系统实机验收。真实订阅账号下的逐字流式仍由使用者本人实测。
- **计划与分工**：[改造与并行施工手册](./docs/dsh-workbench-integration-plan.md)记录原始边界、任务和验收；当前实现以本 README 与 [近期开发计划](./docs/development.md) 为准。

## 开工先读

| 文档 | 用途 |
|---|---|
| [AGENTS.md](./AGENTS.md) | 面向所有 AI 的总约束：方向、边界、保护项与交付规则 |
| [架构目标](./docs/architecture.md) | DSH 为何是内核、Node.js 管什么、前后端职责与当前差距 |
| [近期开发计划](./docs/development.md) | 已完成阶段、下一步待命目标、验收门槛 |
| [UI 规范](./docs/ui-guidelines.md) | 现有界面与面板的维护规则、复用优先级 |
| [可复用资产清单](./docs/reusable-assets.md) | 现有组件、编辑器与旧 Web 实现索引；旧运行机制不是新规范 |
| [改造与并行施工手册](./docs/dsh-workbench-integration-plan.md) | 两批交付的调研依据、接口、分工、测试与已知限制 |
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
