# 不加班 AI 工作台

本地运行、独立窗口的 AI 工作台。**原生 DSH Runtime 是唯一智能体内核**；本仓库是独立应用，不是 DSH 桌面插件。

## 当前状态

**接手入口（2026-12-18）**：[87 卡及 23 页台账](./docs/agent-delivery-ledger.md) · [双插件初始化及成功样例](./docs/provider-runbook.md)。本机独立 SDK 已实测 Flash 文本、识图和调用 Codex 生图；这是环境证据，不是业务页面已接通。下面的单 Codex 启动方式属于现有应用入口，不能用于验证双供应商。已初始化机器不要重复安装或登录。

**三阶段专项，所有开发者和 AI：开发优先，只做必要的阶段衔接检查，不等逐阶段人验。** 三阶段完成后由用户统一手测和反馈。下方启动及命令是参考，不是每张工单要跑的步骤。

**三阶段主线已落盘，状态为“已开发·待统测”，还没有经过真实账号/模型的人测。** 总进度、逐项交付范围、验证证据和未接项以[三阶段总规划与进度板](./docs/development.md)与[三阶段实现与待测清单](./docs/implementation-status.md)为准。规划分册：① [记忆、模板](./docs/01-memory-templates-and-plugins.md)与[右侧助手、插件](./docs/01b-assistant-and-connections.md) → ② [平面、工作群、3D 团队](./docs/02-agent-mission-control.md) → ③ [全页接入与个人协作面板](./docs/03-workbench-panels.md)。**“已开发”不等于 87 张定义卡全部通过，未接与部分接入项已单列。**

- 统一启动、本地 Node/TypeScript 服务、官方 SDK 接入、独立 `DSH_HOME`、会话/恢复/停止、右侧 AI 对话和原生逐字流式通道已实现。
- 原版 UI 已迁入为可操作的 **UI 参考**：人设与写作记忆、产品中心、产品细节图、模板海报、海报复刻、电商详情页、产品定位、多平台标题、视频脚本、直播脚本、小红书、公众号、朋友圈、配音工坊、数字人、采集与素材、账号与资产、会员方案。
- UI 参考只使用本地虚构样例和页内状态，**不接真实业务、旧 API、旧 Agent、网络、持久化、支付或真实导出**。
- **已替换为真实本机数据的入口**：总控台/我的团队（原生 Agent Teams 观察投影、工作群留言与发给总管）、我的记忆（MyBrain 本地库、提案审核、版本/恢复/两步删除、主体/模板、场景预览及可逐条勾选的“带入右栏草稿（不发送）”）、知识库与我的项目（复用记忆中枢的上下文过滤）、我的面板（三栏面板库/设计器/使用收稿/历史），以及侧栏“我的面板”。右栏“记住”支持先划选消息中的一段预填正文，也可在保存前删减/校对。业务页左下的“本页面板”是通用桥接，能把输入整理成右栏草稿并收稿到输出槽；我的面板输出版本与桥接输出历史都能把面板输出“存为记忆候选”交“我的记忆 → 待确认”审核；**不会自动改原页控件，回填为人工复制粘贴**。
- **尚未实现或仅部分接入**：模型自动记忆召回/注入、Mnemon 自动学习/空闲复盘、应用内订阅安装与登录、模型切换、真实 23 页逐动作适配与控件级回填、D 组媒体生成、E 组真实账号/会员服务、原生 Teams 在真实模型下的多成员群聊实跑。详见[实现与待测清单](./docs/implementation-status.md)；需要你本人操作、拍板或提供外部条件的步骤见[用户下一步操作清单](./docs/next-steps-user-checklist.md)。
- IP 口播视频、视频工厂两个视频制作平台已排除。
- 真实订阅账号登录与模型调用由使用者本人在自己的电脑完成；仓库不保存账号、令牌或模型密钥。

## 启动

**首次使用完整 AI 功能：每位用户都要在自己的工作台安装并启用 Codex 订阅和 OpenCode Go，分别用自己的账号登录授权。** GitHub 仓库不含插件包、登录态或额度，桌面 DSH 的登录不会自动继承。请按[新用户首次配置](./docs/provider-runbook.md#新用户首次配置)操作。下列命令仅用于现有 Codex 右栏，不能代替双插件初始化。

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
src/features/brain/           我的记忆/知识库/我的项目共用的真实记忆中枢
src/features/mission/         总控台、平面指挥、3D 空间、工作群、我的团队
src/features/panels/          我的面板工作台、23 页通用桥接、共享领域组件
src/features/system/          插件与订阅只读连接状态
src/features/*/               其余业务页仍为 UI 参考（含 ui-reference 子目录）
src/services/local-workbench/ 浏览器同源 API 客户端
server/local/                 HTTP/WS、授权、启动生命周期、系统总览、总装
server/brain/                 本地 MyBrain 记忆库、提案、上下文预览、删除记录
server/panels/                面板模板/工作/输出槽的持久化服务
server/team/                  原生团队通知观察投影、房间消息与发给总管
server/runtime/               DSH SDK 唯一适配器与流式投影
server/workbench/             会话、幂等、停止、恢复、持久化
shared/                       前后端共享契约
plugins/assistant-stream/     只读 Cordis 逐字流式转发器
plugins/team-mode/            agent-team 最大任务数与根启用配置补丁
tests/local/                  本地测试与浏览器验收脚本
```

## 约束

- 浏览器只访问同源 `/local/v1`，不直接调用模型或持有模型密钥。
- DSH 负责 Agent、Session、模型、上下文、工具和权限；不修改 DSH 源码，不复制桌面账号。
- UI 参考在真实业务接线前不得伪装成真实生成、保存、上传、支付或导出。
- 旧版业务页面、旧浏览器 Agent、旧后端适配和旧文档已清理，不再恢复。

更多约束见 [AGENTS.md](./AGENTS.md)，架构见 [架构](./docs/architecture.md)，协作方式见 [协作者接手提示词](./docs/collaborator-handoff-prompt.md)。
