# 第 05 步原生探针：官方 DSH Agent Teams 两成员一任务隔离实验

本目录是阶段三第 05 步（**仅 05，不含 06 首页/五套模板/3D**）的可重复离线探针。它只通过
`server/native` 启动**真实官方 `@deepseek-ai/dsh` 0.3.0-rc.4 Web Host**，使用：

- OS 临时目录下全新的 `DSH_HOME` 与合成 workspace（测试结束清理，不读写个人 profile/凭据）；
- `127.0.0.1` + `--port 0` 随机回环端口；
- 本地 overlay 注入的确定性假 `LlmAdapter`（`no996-probe / team05-probe-v1`，无网络、无真实模型费用）；
- 合成角色预设 bundle，仅安装进本次临时 profile，再重启同一临时 `DSH_HOME` 读取。

只写本目录、`docs/probes/team-05.md` 与 `.verify/phase3/team05/**`；不改生产源码、不 commit/push。

## 文件

| 文件 | 用途 |
|---|---|
| [team05.test.mjs](./team05.test.mjs) | `node:test` 主探针：启动两代官方 Host，跑完整场景并断言，证据写到 `.verify/phase3/team05/<run>/`。 |
| [probe-plugin.mjs](./probe-plugin.mjs) | overlay 插件：脚本化假模型 + 事件/请求快照记录器；脚本只调用**官方真实工具**（`subagent`、`send_message`、`team_task_*`），不直接写数据库或任务服务。 |
| [probe.patch.yml](./probe.patch.yml) | 将探针插件插入隔离 Host 的官方 loader overlay；绝不安装进正式 profile。 |
| [preset-bundle/](./preset-bundle/) | 测试专用本地 bundle：用官方 `@deepseek-ai/dsh-agent-preset` 行声明三个合成岗位预设（writer/reviewer/lead），仅供临时 profile 安装。 |
| [docs/probes/team-05.md](../../docs/probes/team-05.md) | 实验事实报告：接口分层、能力矩阵、阻塞项、对 06/09 建议。 |

## 运行

在仓库根目录：

```bash
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-teams05/team05.test.mjs
```

末次运行（2026-12-19）通过：`PASS`，`89 passed / 0 failed`，约 16 秒。证据保留在
`.verify/phase3/team05/2026-12-19T11-41-48-962Z-b8b330f2/`，`latest.txt` 指向最新一次运行目录。
`.verify/` 已被仓库忽略，不入库。

## 测试覆盖（全部走真实官方执行链）

1. 团队默认关闭：开启前 root 请求无 `team_task_*`、无 `team:policy`；官方 Remote
   `agentTeams/setEnabled` 开启后 root 请求新增四个任务工具与团队策略，root 日志追加 `team/mode`，
   `agentTeam` 投影更新。
2. 主会话通过真实 `subagent` 工具创建两名 `continuable` 成员 A/B；`subagentCatalog` 投影可读、
   session id 三者不同。
3. 重名 `member-a` 被真实工具拒绝（errored tool result，无第三个子会话）；`send_message` 给不存在成员
   失败；浏览器 `subagents/prompt` 给不存在子会话返回明确错误码。
4. 一个共享任务 `task-1` 从 rev1 pending 无主 → A in_progress/rev2 → A 写入初稿结果引用/rev3 →
   A completed/rev4 → lead reopen/rev5 → lead reassign B/rev6 → B 复核并写入结论/rev7 →
   B completed/rev8；投影与 root 日志 `team/task` 逐版核对。A 在职时 B 越权 `edit` 被拒绝。
5. 定向消息：模型 `send_message` 的 A→B 交接只进 B 收件箱（`agent-message`, `form:'relay'`,
   `senderSessionId:A`），B 历史含 `Agent member-a sent a message:`；B→lead 回传只进 lead 收件箱。
   浏览器 `subagents/prompt` 直达 A 或 B，各自返回 `{messageId}` 收件回执、目标收件箱 source 为
   `user`/`rpcId`；私聊标记不出现在其他成员历史。
6. 原生不解析 `@`：root 请求含字面量 `@member-a` 时仍只到 root；未 @ 的 root prompt 只到 root，
   A/B 无新输入、无新回合。
7. 并发隔离：A 处于未结束的 hold 回合（`session/state.running=true`）时，浏览器定向 `subagents/prompt`
   给 B，B 独立完成一轮；A 的回合数/结束数/adapter 请求数/激活计数不变，无 B 标记；释放后 A 在同一
   原始回合正常 `completed`。
8. 失败：假模型抛错使 A 产生真实 `turn/end{reason.kind:'error'}` 与 `agent/error`；同 session 随后可继续。
9. 历史读取：官方 `session/page` 用 subagent address
   `{kind:'subagent',parentSessionId,childSessionId,mode:'continuable'}` 读到 A/B 完整可见历史与工具结果。
10. 重启与冷恢复：同一临时 `DSH_HOME` 重启后 root 任务板/团队开关/任务 rev8 仍在；未恢复活根前
    `subagents/prompt` 给 A 返回明确 `subagent/delivery-unavailable`；先恢复 root，再直达 A，A 以同一
    childSessionId 冷恢复并保留旧历史（`agent/created` header `agentPreset:'standard'`）。
11. 预设：官方 CLI `dsh plugin --profile web add <preset-bundle>` 安装本地声明 bundle 到临时 profile；
    重启后 `agentPresets/list` 出现 `team05-writer/reviewer/lead`、`agentPresets/read` 返回持久化 YAML；
    `session/create{agentPreset}` 生成独立可调用岗位会话；父预设 `tool-subagent` 配置
    `allowedAgentPresets` 后，模型 `subagent` 工具 schema 出现 `agent_preset` 枚举，并按
    `agent_preset:'team05-writer'` 启动真实角色子代理（其 system prompt 含岗位 persona、工具面来自角色预设）。
    对照：stock `standard` 的 `subagent` schema **无** `agent_preset`。已启动历史会话上调用
    `agentPresets/select` 返回官方 `agent-preset/locked`。

## 不做/未验

- 不调用真实模型、不验证岗位回答质量/成本；不读真实 profile/凭据；不改生产代码。
- 未验：实际浏览器 UI 点击/E2E、WebSocket 流式 `session/follow`/`observeProjections` 驱动、团队开关关闭/
  再开启、预设版本更新与冲突回退、跨树/多团队/容量上限、撤权/重连不重发（留阶段 07）、任务失败时
  所有权是否自动释放（仅源码文档声明不自动释放）。
- 假模型脚本的触发词可能出现在重启后完成通知里（仅 gen2 一条 root 自动通知回合），不影响成员
  session 证据；详见报告。

## 证据

- `.verify/phase3/team05/2026-12-19T11-41-48-962Z-b8b330f2/summary.json`：89 项断言与失败=0。
- `facts.json`、`gen1/events.jsonl`、`gen1/requests/NNNN.json`、`gen2/events.jsonl`、
  `gen2/requests/NNNN.json`、`rpc/*.json`：真实收件箱事件、会话事件、每步最终请求快照、
  任务投影/成员历史/session page 原始回包。
- 临时 `DSH_HOME`、workspace 与旧失败运行目录已清理；仅保留末次通过证据目录。
