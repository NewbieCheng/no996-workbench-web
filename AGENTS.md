# 不加班 AI 工作台 · AI 开发约束

开工先读 [README.md](./README.md)、[架构](./docs/architecture.md)、[开发计划](./docs/development.md) 和 [UI 规范](./docs/ui-guidelines.md)。接手看 [87 卡逐项台账](./docs/agent-delivery-ledger.md) 与 [已验证的 SDK 样例](./docs/provider-runbook.md)，不要求用户重复初始化。

## 方向

- 本项目是本地运行、独立窗口的 AI 工作台，不是 DSH/豆包/Codex 插件。
- `@deepseek-ai/dsh-sdk-client` + 独立 `DSH_HOME` 是唯一执行通道；DSH 负责 Agent、Session、模型、上下文、工具与权限。
- Codex 订阅只使用 `dsh-codex-subscription@3.4.0`（provider `openai-codex`），不恢复 Codex CLI、旧 API Key 设置或旧 Go 后端。
- 工作台私有 `web` 负责原生设置，`sdk` 独立执行。双插件还包括 `dsh-opencode-go@0.7.4`。文本、识图、编排首选 `dsh-opencode-go` / `deepseek-v4.1-flash`（DeepSeek V4.1 Flash 1214）；不默认消耗 Codex 文本额度。只有当前能力确实不足时才说明原因并明确选择替代，不静默换模型。
- 左侧产品图、海报、详情等图片任务统一经 SDK 调 Codex `codex_image_generate`；图片模型与文本模型独立。使用已配置的图片偏好，不用聊天文本代替图片；核对真实工具回执和附件。启动时复用工作台授权，不读取桌面密钥、Cookie、会话或启动桌面代理。
- 浏览器只访问同源 `/local/v1`；Node.js + TypeScript 负责本地业务边界、生命周期与数据。
- 不修改 DSH 源码，不复制桌面凭证，不把用户原有 profile 当工作区。

## UI 参考规则

- `src/features/` 下的页面目前是 **UI 参考**，使用虚构本地样例和页内状态。
- 不接真实模型、旧 Agent、旧 API、IndexedDB 队列、真实上传/下载/支付/持久化。
- 页面动作必须有明确的“UI 预览”反馈；不能把模拟进度或样张写成真实结果。
- 保留本仓主题令牌、响应式、深色模式与可访问性；样式限定在页面根作用域。
- IP 口播视频、视频工厂两个视频制作平台不进入本地 UI 参考。

## 开发规则

- **三阶段专项：开发优先。每位项目成员和子 AI 都只查必要衔接，不等阶段人验；S1、S2、S3 做完后由用户统一手测、反馈。** 派工时把这句话一起转交，哪怕只发一张卡。
- 先看改动处与下游调用；有疑点只选最小检查，不逐卡跑全仓类型检查、全量测试、构建或 E2E。只在模拟无法证明必要衔接时用工作台已授权环境最小实测，不批量消耗额度。总装只做一次[阶段衔接检查](./docs/brain-acceptance.md)。已实现未测就标待测，继续获批工作；接口断开、缺授权或有数据风险时仅暂停受影响项。
- 非专项任务按原基线执行：`npm run typecheck`、`npm run test:local`、`npm run build:local`。
- 只改当前任务范围；真实业务接线由负责人逐项指定，不能把全部 UI 参考一次性改成假成功。
- 不擅自恢复已删除的旧页面、旧运行时、旧文档或归档。
- 不在仓库、日志、文档或提交中写入账号、密钥、令牌、私人素材或本机绝对路径。
- 未经明确要求不 commit/push/发布；需要提交时只提交源码、测试与文档，不提交 `dist/`、`.verify/`、`.local` 或数据目录。
- **分支边界（用户明确要求，避免推错）**：本项目的工作分支是 `feat/desktop-plugin`（插件开发分支）和 `collab/desktop-plugin`（协作分支）。用户明确要求推送时，只推送这两个分支并保持两者同步，例如 `git push origin feat/desktop-plugin collab/desktop-plugin`。**绝对不要把本项目推送到 `main`**：这里的 `main` 属于另一个项目/主分支，不是本插件工作分支；不要向 `main` push、force push、merge 或发起以 `main` 为目标的合并请求，除非用户再次单独、明确授权。不要使用 `--all`、`--mirror` 或未指定分支的默认全量推送；推送前用 `git branch -vv` 和 `git status` 核对分支与工作区。
- 外部来源与许可登记见 [MIGRATION_PROVENANCE.md](./MIGRATION_PROVENANCE.md)。

## 当前保留文档

- [README.md](./README.md)
- [架构](./docs/architecture.md)
- [开发计划](./docs/development.md)
- [UI 规范](./docs/ui-guidelines.md)
- [协作者接手提示词](./docs/collaborator-handoff-prompt.md)
- [迁移来源与许可](./MIGRATION_PROVENANCE.md)
