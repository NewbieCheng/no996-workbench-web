# 不加班 AI 工作台

本地运行、独立窗口的 AI 工作台。**原生 DSH Runtime 是唯一智能体内核**；本仓库是独立应用，不是 DSH 桌面插件。

## 当前状态

**三阶段专项，所有开发者和 AI：开发优先，只做必要的阶段衔接检查，不等逐阶段人验。** 三阶段完成后由用户统一手测和反馈。下方启动及命令是参考，不是每张工单要跑的步骤。

**下一步从[三阶段总规划与进度板](./docs/development.md)开始。** ① [记忆、模板](./docs/01-memory-templates-and-plugins.md)与[右侧助手、插件](./docs/01b-assistant-and-connections.md) → ② [平面、工作群、3D 团队](./docs/02-agent-mission-control.md) → ③ [全页接入与个人协作面板](./docs/03-workbench-panels.md)。以下是已有底座，不代表阶段已交付。

- 统一启动、本地 Node/TypeScript 服务、官方 SDK 接入、独立 `DSH_HOME`、会话/恢复/停止、右侧 AI 对话和原生逐字流式通道已实现。
- 原版 UI 已迁入为可操作的 **UI 参考**：人设与写作记忆、产品中心、产品细节图、模板海报、海报复刻、电商详情页、产品定位、多平台标题、视频脚本、直播脚本、小红书、公众号、朋友圈、配音工坊、数字人、采集与素材、账号与资产、会员方案。
- UI 参考只使用本地虚构样例和页内状态，**不接真实业务、旧 API、旧 Agent、网络、持久化、支付或真实导出**。
- IP 口播视频、视频工厂两个视频制作平台已排除。
- 真实订阅账号登录与模型调用由使用者本人在自己的电脑完成；仓库不保存账号、令牌或模型密钥。

## 启动

需要 Node.js `^24.22.3 || >=26.13.1`。项目内已带兼容的 `node@24.22.3`，启动器会自动使用。

```text
npm install
npm run setup:subscription -- --install
npm run setup:subscription -- --login
# 在原生 DSH 设置页由本人登录 Codex 订阅并选择可用模型，然后 Ctrl+C 结束设置页
npm run setup:subscription -- --model <账号实际可用的模型 ID> --verify
npm start
```

`npm start` 自动选择回环端口并打开独立应用窗口。`npm run dev:local` 使用 Vite 热更新；`npm run build:local` 只构建本地产物。只使用 `dsh-codex-subscription@3.4.0` 作为 Codex 订阅来源，不依赖 Codex CLI 或 OpenAI API Key。

## 命令

| 命令 | 作用 |
|---|---|
| `npm start` | 构建并启动本地工作台 |
| `npm run dev` / `npm run dev:local` | Vite 热更新 + 本地 Node 服务 |
| `npm run build` / `npm run build:local` | 构建前端与本地服务 |
| `npm run typecheck` | TypeScript 检查 |
| `npm run test:local` | 本地离线全量测试 |
| `npm run test:team` | 团队演示 UI 测试 |
| `npm run test:docs` | 导航与页面骨架检查 |

## 代码结构

```text
local.html / src/local/       本地工作台入口、壳层与路由
src/app/                     工作台展示骨架、主题、导航
src/features/ai-assistant/   真实 AI 对话抽屉
src/features/*/               各业务 UI 参考（含 ui-reference 子目录）
src/services/local-workbench/ 浏览器同源 API 客户端
server/local/                 HTTP/WS、授权、启动生命周期、总装
server/runtime/               DSH SDK 唯一适配器与流式投影
server/workbench/             会话、幂等、停止、恢复、持久化
shared/                       前后端共享契约
plugins/assistant-stream/     只读 Cordis 逐字流式转发器
tests/local/                  本地测试与浏览器验收脚本
```

## 约束

- 浏览器只访问同源 `/local/v1`，不直接调用模型或持有模型密钥。
- DSH 负责 Agent、Session、模型、上下文、工具和权限；不修改 DSH 源码，不复制桌面账号。
- UI 参考在真实业务接线前不得伪装成真实生成、保存、上传、支付或导出。
- 旧版业务页面、旧浏览器 Agent、旧后端适配和旧文档已清理，不再恢复。

更多约束见 [AGENTS.md](./AGENTS.md)，架构见 [架构](./docs/architecture.md)，协作方式见 [协作者接手提示词](./docs/collaborator-handoff-prompt.md)。
