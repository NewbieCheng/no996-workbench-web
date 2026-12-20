# 原生工作群（DSH 0.3.0-rc.4）

**首次进入默认显示 3D 小岛。** 左上选择架构，底部切换工作群、平面指挥、3D 空间或我的团队。选架构、预览平面、切视图、重载都不启动模型。输入工作指令后按 Enter 执行，Shift+Enter 换行。需要改稿时点「+」选择可续聊的成员。附件预览不会自动上传，请在原生对话中添加并发送。

## 架构和执行

[三套架构](../shared/team-architectures.ts)复用[四种能力预设](../shared/team-presets.ts)，不是三种聊天。快速创作只启动一名文本或图片专员；图文协作（默认）启动文案和视觉；完整交付先策划，再并行制作，最后独立审核。初始模型及工具权限由所在空间决定，图片需要可用的 `codex_image_generate`。待命成员首次启动也会使用模型。

1. [面板](../plugins/workbench-brand/src/client/stage3/Stage3Home.tsx)通过同源官方 RPC 创建或选用空白 `no996-team-lead` 根会话，开启 `agentTeams/setEnabled` 并回读投影。浏览器按空间记根 ID、架构偏好，不保存任务正文。已有成员或任务时，明确选「新一轮」再执行；旧会话不会被删除或中断。
2. 创建成员和任务不是浏览器 Remote。[现有业务插件](../plugins/workbench-business/src/initialize-team.js)在认证的 `POST /local/v1/stage3/initialize` 中接收 `sessionId, architecture, instruction, quickKind?`，从本空间解析真实主管，检查 owner、预设、空白根、模型与容量。直接调用 `agentTeams.createTask`、`subagents.startActivation`、`agentTeams.updateTask`。不向主管提交搭建指令，不另建调度器或任务库。
3. 先创建依赖，再按逆序注册协作成员。受阻任务不能提前指派，上游完成后用 `send_message` 通知下游认领。启动回执不是完成凭据；子成员后续被唤醒时，官方完成通知仍可能触发主管汇总。回执不明先核对工作群和成员对话，不自动重发。已有工作用原生 `subagents/prompt` 定向续聊。
4. [四视图](../plugins/workbench-brand/src/client/stage3/nativeTeam.ts)按子会话 ID 对齐 `agentTeam.tasks[].ownerId`、`subagentCatalog` 和原生活动状态。运行中或有进行中任务才显示人物及节点流光。首个执行者使用球场走动工位，最多七席；交接双端均在岗才播放飞信。单击成员查看任务，正文与真实附件在对应原生会话核对。

## 插件与验证

[启动器](../server/workbench-app/adapter.ts)仅通过每个空间的官方 profile 登记记忆、知识库、团队预设，首装启用，保留主动停用。旧启动参数不可重复注入；登记失败不再回退到第二个 Host 入口。2.0 不再注册旧 29 个 ID，仍依赖旧岗位的空间先保留 1.x，不自动迁移。

本地使用项目 Node，先运行 `node scripts/generate-team-presets.mjs --check`，再构建 `node plugins/workbench-business/scripts/build.mjs` 和 `node plugins/workbench-brand/scripts/build-client.mjs`。专项测试（Bash）：`node --test tests/local/workbench-stage3/{presets,bind-probe,native-team-view,native-views}.test.mjs tests/local/workbench-app/builtin-host.test.mjs`。Host 使用临时 HOME 和脚本模型，浏览器使用合成请求，均不代表个人空间、真实模型或生图已验收。
