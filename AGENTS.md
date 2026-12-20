# 不加班 AI 工作台 · AI 开发约束

开工先读[总计划](docs/super-workbench-plan.md)、[架构](docs/architecture.md)、[原生复用决策](docs/decisions/web-ui-reuse.md)、[UI 规范](docs/ui-guidelines.md)和 [README](README.md)。项目只保留 V3.0 官方 DSH Web 原生链，旧版实现、旧入口、旧运行时、旧依赖与旧文档已全部删除。

## V3.0 开发边界

**项目原则｜定制工作台外壳，直接复用 DSH 原生对话，保留官方执行链。** 所有 Agent 开工前先按[复用边界](docs/rework/README.md#reuse)划分职责。品牌、导航、业务面板和对话容器的位置可定制；主会话、成员对话和工作群里的聊天部分必须直接挂载官方对话组件，沿用原生样式和交互。不能只复用数据接口再重画聊天框、消息、输入区、工具卡或审批。无法嵌入时回到对应官方会话并报告缺口，不得仿制。官方 Web Host 继续使用，Runtime 保持原样。

- 唯一排期和验收规则见[00 总纲 §5](docs/super-workbench-plan.md#roadmap)。AI 按阶段隔离自测并留证，通过后直接继续，不等用户手测；未验项登记补验，专项授权不变。
- 从总纲 01–12 步首个未完成项接续，五阶段只是分组，旧 S/P/UI 工单不再排期。工作台按[阶段三](docs/phases/03-workbench.md)与[43 项去向](docs/phases/03-views.md)推进。[首页三视图](docs/phases/03-home.md)共用[团队与任务板](docs/phases/03-teams.md)，切视图不切后台；侧栏才切空间。推荐预览不启动 AI；复用原生对话，不另造聊天。最后集中交用户体验测试。
- 首屏无账号可达，不弹冗余欢迎与预览提示。独立分发，不借桌面安装。每次升级按 [06](docs/06-upgrades.md)、[07](docs/07-startup-distribution.md)、[08](docs/08-reuse-patches.md) 复验兼容、首启、补丁撤销与回退。

- 新版是独立品牌工作台，基于官方 DSH Web Client 装配。优先公开扩展点，其次 Client/Host 插件；确有缺口时仅轻 Fork 固定版本 Web 外壳，记录补丁、依据和回退。
- 每空间一个官方 Web Host，独占该空间的 AI 执行与可写 `DSH_HOME`。会话、流式消息、审批、模型、工具、团队、子任务和 Skill 复用官方能力。不经 SDK 中转，不建第二发送器；缺能力报专项决策，禁止自行换架构。
- Codex 订阅只使用 `dsh-codex-subscription@3.4.0`（provider `openai-codex`），不恢复 Codex CLI、旧 API Key 设置或旧 Go 后端。
- [三供应商预装](docs/phases/03-providers.md)目标为 Codex 订阅、豆包工作和 OpenCode Go。先核身份、官方 Web 兼容和分发许可，用户自行授权，不共享凭据，不把安装当作已有额度。
- [五套团队](docs/phases/03-teams.md)采用后生成可调用的岗位预设。3D 只复用 `9b98529` 首版小岛独立视觉模块，按[来源约束](docs/phases/03-home.md)接入真人物点击，不重画，不恢复旧应用链。
- 另一供应商为 `dsh-opencode-go@0.7.4`。文本、识图、编排首选 `dsh-opencode-go` / `deepseek-v4.1-flash`（DeepSeek V4.1 Flash 1214）；不默认消耗 Codex 文本额度。只有当前能力确实不足时才说明原因并明确选择替代，不静默换模型。
- 左侧产品图、海报、详情等图片任务通过当前空间官方 Host 调用 Codex `codex_image_generate`；图片模型与文本模型独立。使用已配置的图片偏好，不用聊天文本代替图片；核对真实工具回执和附件。启动时复用工作台授权，不读取桌面密钥、Cookie、会话或启动桌面代理。
- **记忆与插件**：同一插件可供多个 HOME 使用；按工作区、会话和用途控制生效。本人明确共享的全局记忆可在授权范围内跨 HOME 复用。MyBrain 唯一正式写入，复用 No996 Memory Engine，不重复注入、不擅自扩大共享或改写事实。见 [记忆原生探针](docs/probes/memory-native.md) 与 [记忆插件 README](plugins/workbench-memory/README.md)。
- 官方 Client 使用受信同源 `/api` 与 WebSocket，保留原生身份、来源和权限校验；`/local/v1` 用于自有业务与空间管理。浏览器不持有模型密钥、不直调模型。
- 不改安装包、依赖产物或 DSH 核心；不复制桌面凭证、使用个人 profile 或共享可写数据根。真实服务、模型费用、迁移、切入口和退役须分别授权。

## 离线预览规则（仅适用于未接线页面）

- `src/features/` 下的页面目前是 **UI 参考**，使用虚构本地样例和页内状态。
- 不接真实模型、旧 Agent、旧 API、IndexedDB 队列、真实上传/下载/支付/持久化。
- 页面动作必须有明确的“UI 预览”反馈；不能把模拟进度或样张写成真实结果。
- 保留本仓主题令牌、响应式、深色模式与可访问性；样式限定在页面根作用域。
- IP 口播视频、视频工厂两个视频制作平台不进入本地 UI 参考。

## 开发规则

- 派工注明阶段、授权和验收证据。静态研究、预览、隔离测试和真实接通分开记录。
- 先查上下游，按工单做最小检查，未测写明。接口、授权或数据风险只暂停受影响项。
- 旧版已按用户明确授权退役并删除，不再保留旧版回退、适配器或“兼容旧入口”。按 [05](docs/05-migration.md) 只保留新链与有效业务服务，不重新引入已删除的旧代码/旧文档/归档。
- 只改当前任务范围；真实业务接线由负责人逐项指定，不能把全部 UI 参考一次性改成假成功。
- 不恢复已删除的旧页面、旧运行时、旧 SDK 链、旧入口、旧文档或归档。
- 不在仓库、日志、文档或提交中写入账号、密钥、令牌、私人素材或本机绝对路径。
- 未经明确要求不 commit/push/发布；需要提交时只提交源码、测试与文档，不提交 `dist/`、`.verify/`、`.local` 或数据目录。
- **分支边界（用户明确要求，避免推错）**：本项目的工作分支是 `feat/desktop-plugin`（插件开发分支）和 `collab/desktop-plugin`（协作分支）。用户明确要求推送时，只推送这两个分支并保持两者同步，例如 `git push origin feat/desktop-plugin collab/desktop-plugin`。**绝对不要把本项目推送到 `main`**：这里的 `main` 属于另一个项目/主分支，不是本插件工作分支；不要向 `main` push、force push、merge 或发起以 `main` 为目标的合并请求，除非用户再次单独、明确授权。不要使用 `--all`、`--mirror` 或未指定分支的默认全量推送；推送前用 `git branch -vv` 和 `git status` 核对分支与工作区。
- **插件默认随主仓一起推送（用户明确要求）**：每次推送 `feat/desktop-plugin` / `collab/desktop-plugin` 时，仓库内全部自有插件（`plugins/workbench-sidebar`、`plugins/workbench-brand`、`plugins/workbench-business`、`plugins/workbench-team-presets`、`plugins/workbench-memory`、`plugins/workbench-knowledge` 及受控的 `plugins/workbench-views` 预览包）必须随主仓一起提交并推送，不得只推外壳而漏掉记忆、知识库等独立插件；各插件已被版本控制的构建产物（如 `lib/client.js`、`lib/host.js`、`lib/client.js.map`、`plugins/workbench-business/index.js`）随源码一起更新提交。`dist/` 下的独立 `.tgz` 交付包仍不默认入库，除非用户单独明确要求发布或作为 Release 附件。
- 外部来源与许可登记见 [MIGRATION_PROVENANCE.md](./MIGRATION_PROVENANCE.md)。

## 当前保留文档

- [文档总索引](./docs/README.md) · [README.md](./README.md)
- [UI 规范与 DSH 插件修改方法](./docs/ui-guidelines.md) · [复用与补丁登记](./docs/08-reuse-patches.md)
- [架构](./docs/architecture.md)
- [总计划](docs/super-workbench-plan.md) · [官方复用决策](docs/decisions/web-ui-reuse.md) · [P5 清理记录](docs/05-migration.md)
- [协作交接（总纲 §7）](./docs/super-workbench-plan.md#7-交接)
- [迁移来源与许可](./MIGRATION_PROVENANCE.md)
