# 第 05 步探针：官方 DSH Agent Teams 两成员一任务隔离实验

> 性质：**隔离环境 + 假模型 + 合成数据**的真实官方 Host 探针（不是真实供应商质量验收）。
> 分支/范围：`feat/desktop-plugin` 工作区；只写 `tests/local/workbench-teams05/**`、
> `docs/probes/team-05.md`、`.verify/phase3/team05/**`；不改生产源码、不 commit/push。

## 0. 结论摘要

- **环境**：真实官方 `@deepseek-ai/dsh` **0.3.0-rc.4** Web Host（经 `server/native` 启动），
  临时 `DSH_HOME` + 临时合成 workspace，`127.0.0.1` 随机端口（`port 0`），假 `LlmAdapter`
  `no996-probe / team05-probe-v1`，零真实模型调用、零网络模型调用、零个人 profile/凭据读取。
- **末次运行**：2026-12-19，`PASS`，**89 passed / 0 failed**，约 16 秒。证据目录
  `.verify/phase3/team05/2026-12-19T11-41-48-962Z-b8b330f2/`；`latest.txt` 指向它。
- **已实测走通**：默认关闭 → 官方 Remote 开启团队 → 真实 `subagent` 工具创建可续接 A/B →
  单个共享任务 `task-1` 经 8 个 revision 完成（A 起草 → B 复核）→ A→B 交接与 B→lead 回传只到目标
  收件箱 → 浏览器 `subagents/prompt` 按 childSessionId 直达 A/B（各自收件回执）→ A 忙时发 B 不重启 A →
  root 字面量 `@member-a` 与无 @ 输入只到 root → 重名/不存在目标/失败路径真实报错 → 官方 `session/page`
  读成员历史 → Host 重启后团队开关/任务板持久、成员以同一会话冷恢复 → 本地 bundle 声明岗位预设经官方
  CLI 安装、重启后可 list/read、独立岗位会话可调用、父预设显式开放 `allowedAgentPresets` 后子代理可按
  `agent_preset` 挂载岗位预设。
- **关键边界/缺口**（详见 §5/§7）：
  1. 任务板**读**走 root 的 `agentTeam` 投影（官方 Remote）；任务**写**只有模型工具
     `team_task_create/list/get/update`，服务 CRUD 未标 `@Remote`，浏览器没有直接写任务 RPC。
  2. 任务 schema **没有独立结果引用/产物版本字段**；本次把结果引用写入 `description` 并保留每版
     `task` 快照才可追溯。
  3. 预设声明**没有写 RPC**；Web 面板只读。只能生成 bundle 配置（`@deepseek-ai/dsh-agent-preset` 行）
     由官方 `dsh plugin --profile web add` 安装到该空间临时 profile，刷新/重启后读取；且 stock `standard`
     的 `subagent` 工具 schema **不暴露** `agent_preset`，需要父预设的 `tool-subagent` 配
     `allowedAgentPresets`（或默认 `agentPreset`）。
  4. 子会话上直接调 `agentPresets/composed {agentId: childId}` 被官方的子代理路由所有权拒绝：
     `session/agent-busy`（`session ... is owned by subagent routing`）。
  5. 冷成员（Host 重启后尚无活根）直接 `subagents/prompt` 返回 `subagent/delivery-unavailable`，
     不会自动恢复根或悄悄转发；必须先恢复活根（本次为对 root 发 `session/prompt`），再直达即可冷恢复。
  6. 原生**没有群聊/@ 路由器**；字面 `@member-a` 留在 root 输入，UI 必须按成员 id 显式选择
     `session/prompt`（root）或 `subagents/prompt`（成员）。
  7. 任务所有权无自动释放/无工作树隔离/无文件锁（写范围仅是 advisory，源码与文档声明，本探针未对
     “失败成员持任务”单独复验）；`dsh-client-ui-agent-team` 只增加只读 Shared tasks 面板，不提供消息
     时间线、不提供增删改成员/任务控件。

## 1. 官方包/版本与探针位置

| 包 | 版本 | 本探针观察到的作用 |
|---|---|---|
| `@deepseek-ai/dsh` / `dsh-base` / `dsh-web-app` | 0.3.0-rc.4 | 官方 Web Host 与默认 bundles |
| `@deepseek-ai/dsh-agent-team` | 0.3.0-rc.4 | `ctx.agentTeams` 域服务、`agentTeam` 投影、任务板 CAS |
| `@deepseek-ai/dsh-tool-agent-team` | 0.3.0-rc.4 | 四个模型任务工具 + `team:policy` prompt section |
| `@deepseek-ai/dsh-subagent` | 0.3.0-rc.4 | 可续接本地子代理、`subagentCatalog` 投影、`subagents/*` Remote |
| `@deepseek-ai/dsh-tool-subagent` / `dsh-tool-subagent-control` | 0.3.0-rc.4 | `subagent`/`subagent_fork` 与 `send_message`/`list_agents`/`wait_agent` 工具 |
| `@deepseek-ai/dsh-agent-preset` / `dsh-agent-preset-registry` | 0.3.0-rc.4 | 预设声明行与只读 registry Remote |
| `@deepseek-ai/dsh-client-ui-agent-team` | 0.3.0-rc.4 | Shared tasks 只读面板（本探针未做浏览器 UI 点击） |
| `@deepseek-ai/dsh-api-session-controller` | 0.3.0-rc.4 | `session/projections`、`session/page` 等官方 RPC |

探针与报告：

- 代码/运行说明：[tests/local/workbench-teams05/README.md](../../tests/local/workbench-teams05/README.md)
- 主测试：[team05.test.mjs](../../tests/local/workbench-teams05/team05.test.mjs)
- 假模型与记录器：[probe-plugin.mjs](../../tests/local/workbench-teams05/probe-plugin.mjs)
- 预设夹具 bundle：[preset-bundle/cordis.patch.yml](../../tests/local/workbench-teams05/preset-bundle/cordis.patch.yml)

复现（仓库根目录）：

```bash
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-teams05/team05.test.mjs
```

## 2. 官方启用方式与实际接口（区分层级）

### 2.1 启用 Agent Teams

- `dsh-base` 默认组合已经插入 `id: agent-team`（`name: '@deepseek-ai/dsh-agent-team'`，config
  `maxTasks: 256`）和 `id: tool-agent-team`（`@deepseek-ai/dsh-tool-agent-team`）。**无需额外安装包**；
  新根会话的 Team 选择默认关闭（`defaultEnabled` 缺省 false）。
- **开启方式（实测）**：官方 Remote `agentTeams/setEnabled`，HTTP 即
  `POST /api/agentTeams/setEnabled`，信封 `{type:'client-request',rpcId,method,payload:{args}}`，
  `args = { agentId: rootSessionId, enabled: true }`。成功返回 `value: undefined`（`ok:true`）。
  对应进程内公开服务方法 `ctx.agentTeams.setEnabled(agent, enabled, signal)`：只接受**精确存活的根
  Agent**，子成员调用报 `TEAM_LEAD_REQUIRED`。
- 效果（实测）：root 会话日志追加一条 surface 外事件 `team/mode { enabled: true }`；root 的
  `agentTeam` 投影变为 `{enabled:true,tasks:[],...}`；下一次 root 模型请求的 `tools` 新增
  `team_task_create/get/list/update`，`team:policy` 出现在系统提示/装配 section；**无需重启 Host**。
- 官方文档/源码声明（本次未逐项驱动）：关闭 Team 不停止子代理、不删除任务；历史任务板在未保存选择时
  保持开启；Team 开关只对根会话可改，子成员沿用活根模式。

### 2.2 接口分层表

| 能力 | 层级/类别 | 实际入口与载荷 | 实测状态 |
|---|---|---|---|
| Team 开关 | **原生公开 Remote + 服务** | `agentTeams/setEnabled({agentId,enabled})`；`ctx.agentTeams.setEnabled(agent,enabled,signal)`；持久事件 `team/mode` | ✅ 开=true 实测；关/再开未测 |
| 读取 Team 状态/任务板 | **原生公开 Remote（只读投影）** | `session/projections {request:{sessionId:rootId}}` 返回 `{kind:'sequenced',asOfSeq,values:{agentTeam,subagentCatalog,...}}`；流式对应 `session/observeProjections` | ✅ `agentTeam.enabled`、`tasks[]`、`subagentCatalog[]` 实测 |
| 任务板写 | **原生公开模型工具（唯一浏览器可达写路径）** | `team_task_create/list/get/update`；`team_task_update` 参数 `task_id,expected_revision,action(claim/release/edit/set_dependencies/complete/reopen/reassign/delete),subject?,description?,blocked_by?,write_scopes?,owner?`。服务 `ctx.agentTeams.createTask/getTask/listTasks/updateTask` 是进程内公开服务，但**未标 `@Remote`** | ✅ 工具链 rev1→rev8 实测；无浏览器任务写 RPC；`ctx` 服务未从浏览器直调 |
| 任务状态/结果引用 | **原生公开投影/schema** | `TeamTaskView`: `id,revision,subject,description,status(pending/in_progress/completed/deleted),ownerId,ownerName?,blockedBy,writeScopes,ready,writeScopeWarnings`；**无独立 result/artifact/version 字段** | ✅ 结果引用写入 `description`；每版 `team/task` 快照可追溯 |
| 创建成员 | **原生公开模型工具 / 进程内服务** | root 模型调用 `subagent`（或 `subagent_fork`），schema `{description,name?,prompt,+stock 可选 provider/model/reasoning_effort}`；服务 `ctx.subagents.startActivation({provider,label,name?,prompt,parent,agentPreset?,...})`；**无浏览器 Remote 可新建成员** | ✅ `subagent` 创建 `member-a/member-b`；`startActivation` 未直接调用；`subagents/prompt` 只续接不能新建 |
| 成员目录/状态 | **原生公开投影 + 模型工具** | root 投影 `values.subagentCatalog[]`：`{id,createdAt,name?,label,mode:'continuable'\|'one-shot'\|'external'\|'unknown'}`；模型工具 `list_agents`；进程内 `ctx.subagents.listDescendants(rootId)`；无独立“列成员”Remote | ✅ `subagentCatalog` 读到 A/B；`list_agents` 在 stock 工具表 |
| 成员定向消息（模型/成员间） | **原生公开模型工具 + 服务** | `send_message({agent,message})`（agent 为 `lead`/全名如 `reviewer/checker`/Session id）；返回 inbox 受理 `messageId` 不是回复；目标消息 `source:{kind:'agent-message',form:'relay',senderSessionId}`，文本前缀 `Agent <sender> sent a message:` | ✅ A→B、B→lead、lead→A/B、失败/续接实测 |
| 成员定向消息（浏览器→子会话） | **原生公开 Remote** | `subagents/prompt {request:{requestId,childSessionId,delivery:'queue'\|'steer',content:[{type:'text',text}],clientTimeZone?}}` → `value:{messageId}`；目标收件箱 source `{kind:'user',rpcId}`；需要活的子代理树根 | ✅ 直达 A/B、忙碌并发、失败、冷恢复实测；活根缺失明确报错 |
| 成员中断 | **原生公开 Remote** | `subagents/interruptByUser({childSessionId})` → `{accepted:true}`（仅确认受理）；模型侧 `interrupt_agent` 在 stock standard 中 `interrupt:false` 默认未提供 | ⛔ 未驱动（源码/类型已读） |
| 成员历史读取/跳转 | **原生公开 Remote** | `session/page` 或 `session/follow`，`address:{kind:'subagent',parentSessionId,childSessionId,mode:'continuable'}`；`session/follow` 支持 `activate`、`assistantStream` 流 | ✅ `session/page` 读到 A/B 全部可见历史与工具结果；`session/follow` 流未驱动 |
| 成员结果回收 | **原生运行时通知 + 消息** | 子代理结算时运行时向父会话投递完成通知（resident/idle 父会起独立请求）；成员也可显式 `send_message{agent:'lead',...}`；`SubagentResult`/`subagent/end` 在进程内生命周期事件 | ✅ B→lead 消息进入 root 收件箱并触发 root 后续请求；完成通知进入 root 请求历史；`subagent/end` 记录 stopReason |
| 预设读取/选择 | **原生公开 Remote（只读声明）** | `agentPresets/list {}` → `{presets:[{id,name?,description?,order,isDefault}]}`；`agentPresets/read {agentPreset}` → `{agentPreset,content}`（YAML 字符串，只读导出）；`agentPresets/select {agentId,agentPreset}` → 字符串；`agentPresets/composed {agentId}` → 预设 id\|null | ✅ list/read 实测；select 在已启动会话报 `agent-preset/locked`；composed 对 root/独立会话成功，对**子代理会话**报 `session/agent-busy` |
| 预设创建/更新 | **不存在 RPC；仅官方组合配置/安装** | `@deepseek-ai/dsh-agent-preset` 行 `config:{id,name?,description?,order?,plugins:[...]}`；通过本地 bundle 的 `cordis.patch.yml` + `dsh.bundle.patch`，由官方 `dsh plugin --profile web add <dir>` 安装到该 profile（或 profile patch），重启/刷新后 registry 读取。Web 设置页只读，不写预设；无目录扫描、无路径预设、无编辑/删除 RPC | ✅ 安装→重启→list/read→独立岗位会话→子代理岗位挂载实测；**版本更新/冲突回退未测** |
| `@成员` / 群聊广播 | **不存在原生路由** | 原生只有普通会话模型输入与 `subagents/prompt` 定向投递；root 输入中的字面量 `@member-a` 不被解析，不触发成员；`session/prompt` 指向 root、`subagents/prompt` 指向 childSessionId | ✅ 字面 `@member-a` 与无 @ root 输入均未触达 A/B |
| UI 展示槽 | **官方 Client 插件只读槽位** | `dsh-client-ui-agent-team` 在会话面板注册 `sessionPanelActivities` id `shared-tasks` order 250；内容读 `useProjection('agentTeam')`；成员导航由原生子代理 UI 负责；无消息时间线控件、无任务/成员写控件 | ⛔ 未做真实浏览器点击；源码/README 已读，协议只读数据已实测 |

## 3. 实测事件/载荷样例（来自末次运行）

> 以下为假模型合成会话；UUID 均为临时随机值，仅示意结构。

### 3.1 开启前后工具面与 Team 策略

- 开启前 root 对话请求（`gen1/requests/0001.json`）：33 个工具，含 `subagent`、`subagent_fork`、
  `send_message`、`list_agents`、`wait_agent`，**无** `team_task_*`；消息中无
  `Agent Teams is available in this session.`。
- `agentTeams/setEnabled` 后下一次 root 请求（`gen1/requests/0003.json`）：工具含
  `team_task_create/team_task_get/team_task_list/team_task_update`；系统/上下文文本出现完整团队策略
  `Agent Teams is available in this session. ... Use send_message when another agent needs to act on a task.`。
- stock `standard` 的 `subagent` 工具 schema（`gen1/requests/0003.json`）参数属性：
  `["description","name","prompt","provider","model","reasoning_effort"]` —— **没有** `agent_preset`。
- `team/mode` 事件：`{"type":"team/mode","data":{"enabled":true}, ...}`（root 会话日志）。

### 3.2 Team 与成员投影（`session/projections`）

`rpc/003-gen1-projection-enabled.json`、`rpc/006-gen1-projection-final.json`、`rpc/011-gen2-projection-after-restart.json`：

```json
{
  "kind": "sequenced",
  "asOfSeq": 0,
  "values": {
    "agentTeam": {
      "enabled": true,
      "tasks": [{
        "id": "task-1", "revision": 8, "status": "completed",
        "subject": "TEAM05 交接稿：A 起草 → B 复核",
        "description": "……A 交付记录（结果引用）：A_HANDOFF_TOKEN / deliverables/team05/draft.md。……复核结论：通过。……复核令牌 B_REVIEW_TOKEN；结果引用：deliverables/team05/review.md。",
        "ownerId": "<member-b-session-id>", "ownerName": "member-b",
        "blockedBy": [], "writeScopes": ["deliverables/team05"],
        "ready": false, "writeScopeWarnings": []
      }]
    },
    "subagentCatalog": [
      { "id": "<member-a-session-id>", "name": "member-a", "label": "Writer member A", "mode": "continuable", "createdAt": 0 },
      { "id": "<member-b-session-id>", "name": "member-b", "label": "Reviewer member B", "mode": "continuable", "createdAt": 0 }
    ]
  }
}
```

### 3.3 共享任务拒权/重名/幽灵目标错误（真实工具结果）

- 重名：`subagent` 工具返回 `isError:true`，
  `Error: agent name "member-a" is already used by another subagent you created; choose another name`；
  之后 `subagentCatalog` 仍为 2 项。
- 非所有者改任务：A 完成任务后 B 直接 `team_task_update{action:'edit',expected_revision:4}` 返回
  `isError:true`，`Error: task mutation requires its owner or Team Lead`；任务 revision 未变化。
- `send_message` 给不存在成员：`isError:true`，`Error: subagent "ghost-member" is unavailable`。
- 浏览器 `subagents/prompt` 给不存在子会话：HTTP 200 信封内 `result.ok:false`，
  `code:"subagent/not-resumable"`，`message:"subagent cannot be resumed"`，`details.childSessionId`。
- 冷成员、尚无活根：`subagents/prompt` 返回
  `code:"subagent/delivery-unavailable"`，`message:"subagent follow-up is temporarily unavailable"`。
- 子代理会话上 `agentPresets/composed`：
  `code:"session/agent-busy"`，`message:"session \"<id>\" is owned by subagent routing"`，
  `details.reason:"use subagent delivery for this child session"`。
- 已启动会话 `agentPresets/select`：`code:"agent-preset/locked"`，`message:"This session has already started"`。
- 强制假模型抛错：A 产生真实 `turn/end`：
  `{"turn":5,"reason":{"kind":"error","error":{"message":"no996-team05-probe: forced failure for A_FAIL_TEST","code":"UNKNOWN"}}}`，
  同时 `agent/error` 事件记录 `LlmError: ...`；随后同 session 可继续并完成新回合（`A_AFTER_FAIL_ACK`）。

### 3.4 收件箱/定向与会话事件

- 开启后 root 会话日志逐版 `team/task`（`facts.json.taskHistory` / `summary.json.facts.taskHistory`）：

| revision | status | ownerName | 说明 |
|---:|---|---|---|
| 1 | pending | — | 创建，无主，`write_scopes:["deliverables/team05"]` |
| 2 | in_progress | member-a | lead `reassign` 给 A |
| 3 | in_progress | member-a | A `edit` 写入结果引用 `A_HANDOFF_TOKEN` |
| 4 | completed | member-a | A `complete` |
| 5 | pending | — | lead `reopen`（owner 清空） |
| 6 | in_progress | member-b | lead `reassign` 给 B |
| 7 | in_progress | member-b | B `edit` 写入复核令牌 `B_REVIEW_TOKEN` |
| 8 | completed | member-b | B `complete`；B `send_message` 回传 lead |

- `team/task` 是新版快照（`version:2, teamId, task:{id,revision,subject,description,status,ownerId?,ownerName?,blockedBy,writeScopes}`），
  每次 CAS 修改 revision+1；root 日志是唯一权威日志。
- A→B `send_message`：B 的 `agent/inbox/claimed` 记录
  `messageSource:{"kind":"agent-message","form":"relay","senderSessionId":"<A>"}`，
  `messageText` 以 `Agent member-a sent a message:` 开头并含交接正文；同一标记没有以 `agent-message`
  出现在 root 或 A 的收件箱。B 的模型请求历史（`gen1/requests/`）含发送者署名。
- B→lead：root 的 `agent/inbox/claimed` 记录
  `messageSource:{"kind":"agent-message","form":"relay","senderSessionId":"<B>"}`，含 `B→lead 回传`；
  root 随后产生 `ROOT_FINAL_ACK`。
- 浏览器直达 A：`subagents/prompt` 返回 `value:{"messageId":"<uuid>"}`；A 收件箱 `messageSource`
  `{"kind":"user","rpcId":"<session-request-id>"}`；A 请求历史含私有提示，root 请求历史与 B 收件箱均无该标记。
  直达 B 对称成立。
- 假模型每条消息的最终请求快照在 `gen1/requests/0001.json`…`0060.json`（含 60 次对话/辅助调用）与
  `gen2/requests/0001.json`…`0010.json`；事件流 `gen1/events.jsonl`（725 行）、`gen2/events.jsonl`（142 行）。
- 重启后冷恢复：gen2 中 `subagent/start` 仅出现在对 A 的显式冷恢复与角色子代理派发；A 的
  `session/page`（`rpc/012-gen2-session-page-member-a.json`）同时含旧 `A_DONE`/私有提示与新
  `A_AFTER_RESTART_ACK`；`agent/created` header `agentPreset:'standard'`。

### 3.5 预设夹具安装与角色派发

- `dsh plugin --profile web add <tests/local/workbench-teams05/preset-bundle>` 退出 0；临时 profile 的
  `package.json` 记录依赖 `no996-team05-preset-fixture`，`dsh.profile.bundles` 追加该 bundle。
- 重启后 `agentPresets/list`（`rpc/009-gen2-agentPresets-list.json`）在原有
  `standard/chat/ptc/minimal/cordis` 之外列出：
  `team05-writer`（order 91）、`team05-reviewer`（92）、`team05-lead`（93）。
- `agentPresets/read {agentPreset:'team05-writer'}`（`rpc/010-gen2-agentPresets-read-writer.json`）
  返回 `{agentPreset:"team05-writer", content:"- id: persona\n  name: '@deepseek-ai/dsh-persona'\n  config:\n    prefix: 'TEAM05_ROLE_PERSONA_WRITER_V1: ...'"}`（只读 YAML 文本）。
- 父会话 `session/create{agentPreset:'team05-lead'}` 的请求（`gen2/requests/0004.json`）中
  `subagent.parameters.properties` 为 `["description","name","prompt","agent_preset"]`，且
  `agent_preset.enum = ["team05-writer","team05-reviewer"]`。
- 模型以 `subagent{prompt:...,agent_preset:'team05-writer'}` 派发后，子会话
  `gen2/requests/0007.json` 的 system 内容第二块即 `TEAM05_ROLE_PERSONA_WRITER_V1: ...`，工具列表为
  `cua_run_code,list_agents,send_message,wait_agent`（来自角色预设 + Host 固定注入；**无** `subagent`/
  `subagent_fork` 委托工具），并完成 `ROLE_WRITER_ACK`。
- 独立 `session/create{agentPreset:'team05-writer'}` 可创建并成功回复；`agentPresets/composed` 对普通
  根会话/独立岗位会话返回对应预设 id。安装 bundle→重启到首次显式 root prompt 之前，gen2 adapter 请求数为 0
  （预设读取/采用本身不触发模型请求）。

## 4. 实验步骤与证据映射（末次运行）

| 步骤 | 操作 | 关键断言/事实 | 证据 |
|---|---|---|---|
| 启动 gen1 | 真实官方 Host + 临时 HOME/workspace + probe overlay + port 0 | 版本 0.3.0-rc.4；登录换 cookie 仅内存 | `gen1/events.jsonl`、`gen1/requests/` |
| 预设只读基线 | `agentPresets/list`、`read standard` | 5 个 stock 预设；无夹具岗位 | `rpc/001…002` |
| R0 团队未开 | root `session/prompt` | root 仅收到并回复；无 `team_task_*`、无 team policy | `gen1/requests/0001.json` |
| 开启 Team | `agentTeams/setEnabled{agentId:root,enabled:true}` | `team/mode{enabled:true}`；投影 enabled；下一 root 请求新增任务工具与策略 | `rpc/003`、`gen1/requests/0003.json` |
| 创建 A/B | root 模型依次 `subagent{name:'member-a'/'member-b'}` | 两个 continuable 目录项，session id 三者互异；A/B 各自完成 intro 回合 | `rpc/004`、`gen1/requests/` |
| 重名 | root 模型 `subagent{name:'member-a'}` | errored tool result；目录仍 2 项 | `facts.json.duplicateName` |
| 幽灵成员（工具） | root 模型 `send_message{agent:'ghost-member'}` | errored tool result | `facts.json.ghostTool` |
| R3 共享任务 | root 模型 `team_task_create` + list | `task-1` rev1 pending 无主，ready、writeScopes | `rpc/006` 历史、`facts.taskHistory` |
| R4 A 起草并交接 | lead reassign→A；A `get/edit(rev2→3)/complete(3→4)/send_message→B` | 任务 rev4 completed ownerA，描述含 `A_HANDOFF_TOKEN`；B 收件箱 agent-message；B 越权 edit 被拒；A→B 交接不被抄送 root/A | `rpc/005`、`facts.handoff`、`facts.taskHistory` |
| R5 B 复核并回传 | lead `get/reopen(4→5)/reassign(5→6)/send_message→B`；B `get/edit(6→7)/complete(7→8)/send_message→lead` | 最终 rev8 completed ownerB，描述同时含 A/B 令牌与 review 引用；root 收到 B 回传并 final ack | `rpc/006`、`facts.reviewReturn`、`facts.taskHistory` |
| 续接追问 | lead `send_message→B`（B_FOLLOWUP） | B 同 childSessionId 新回合且请求历史含旧 `B_REVIEW_TOKEN` | `facts.followupB`、`gen1/requests/` |
| 浏览器直达 A/B | `subagents/prompt{requestId,childSessionId,delivery:'queue',content}` | 各返回 `{messageId}`；收件箱 source user/rpcId；私聊标记仅在目标历史 | `facts.directMemberPrompt`、`gen1/events.jsonl` |
| 读取成员历史 | `session/page{address:{kind:'subagent',parentSessionId,childSessionId,mode:'continuable'}}` | A/B records 含可见对话/工具结果/私聊标记 | `rpc/007`、`rpc/008` |
| 字面 @ 与无 @ | root `session/prompt` 含 `@member-a`；再发无 @ 问题 | 均已 root 收件箱 source user/rpcId；A/B 回合数、收件数不变 | `facts.literalAt`、`facts.noAtRoot`、`gen1/requests/` |
| A 忙时发 B | A 收到 `subagents/prompt` 进入 hold（未结束）；B 收到定向 `subagents/prompt` 并完成；再释放 A | B 新回合独立完成；A `running:true`、turn 4 未结束、turn 数/结束数/adapter A_HOLD_GATE 请求数/激活 start 数均不变；A 历史无 B 标记；释放后 A 同回合 completed | `facts.aBusyWhileBHandled`、`summary.json` 对应 checks |
| 失败与恢复 | A 收到触发假模型抛错的 `subagents/prompt`；再发 `A_AFTER_FAIL` | A 真实 error turn/end + agent/error；同 session 后续回合成功 | `facts.failure`、`facts.failureRecovery`、`gen1/events.jsonl` |
| 幽灵子会话（RPC） | `subagents/prompt{childSessionId:randomUUID()}` | `subagent/not-resumable` 明确失败 | `facts.ghostRemotePrompt` |
| 停 gen1/装预设 | 官方 `dsh plugin --profile web add <preset-bundle>` | 退出 0；temp profile 记录依赖与 bundle | `facts.presetBundleInstall`、`temp-profile-package.json` |
| gen2 重启读预设 | 同 HOME 重启；`agentPresets/list/read` | 三个夹具角色列出且 YAML 可读；重启到显式 prompt 前 adapter 请求 0 | `rpc/009`、`rpc/010`、`gen2/events.jsonl` |
| 冷成员与活根 | 无活根直接 `subagents/prompt→A`；再 root `session/prompt` 恢复；再 `subagents/prompt→A` | 前置 `subagent/delivery-unavailable`；恢复 root 后 A 同 childSessionId 冷恢复成功、历史保留、saved preset standard | `facts.coldPromptWithoutLiveRoot`、`facts.coldResumeA`、`rpc/011`、`rpc/012` |
| 角色预设派发 | `session/create{agentPreset:'team05-lead'}` → `subagent{agent_preset:'team05-writer'}` | lead schema 暴露 `agent_preset` enum；角色子会话 system prompt 含 writer persona、工具面来自角色预设 | `facts.rolePresetDispatch`、`gen2/requests/0004,0007.json` |
| 独立岗位会话 | `session/create{agentPreset:'team05-writer'}` + prompt | 可独立调用并回复；composed 返回 `team05-writer` | `facts.independentRoleSession`、`gen2/requests/0009.json` |
| 锁定切换 | `agentPresets/select{agentId:lead2,agentPreset:'team05-reviewer'}` | `agent-preset/locked`（已启动会话不可切） | `facts.presetSwitchAfterTurns` |

## 5. 能力矩阵（诚实判定）

图例：✅ 已在真实官方 Host 实测走通；⚠️ 有条件成立/有限制；❌ 原生不存在；⛔ 本步未验或超出范围。

| 能力 | 判定 | 依据/边界 |
|---|---|---|
| 团队默认关闭，官方入口开启 | ✅ | 开=true 实测；关/重开 ⛔ |
| Team 开关/任务板持久跨重启 | ✅ | gen2 投影 `enabled:true` + task rev8 持久 |
| 共享任务板可读（官方投影） | ✅ | `session/projections` → `values.agentTeam.tasks[]`；只读 |
| 共享任务可写（官方执行链） | ✅（仅模型工具） | `team_task_create/update` 经真实模型工具回合完成 rev1→8；无浏览器任务写 RPC |
| 任务负责人/状态/revision/结果引用 | ⚠️ | ownerId/ownerName/status/revision/CAS 完整；**无专用结果引用字段**，写入 `description` 才能追溯 |
| 任务并发/过期/依赖/写范围告警 | ⛔/源码声明 | 未在探针制造 stale/blocked 并发；源码有 CAS/依赖/警告 |
| 任务失败自动释放所有权 | ⛔ | 文档声明不自动释放；探针失败测在 A 已完成任务之后，未制造失败持任务 |
| 创建两名可续接成员 A/B | ✅ | 真实 `subagent` 工具；`subagentCatalog` mode continuable |
| 主会话与 A/B 独立可寻址会话 | ✅ | 三个不同 session id；各自历史/请求/收件箱分离 |
| 读取成员列表/状态 | ✅ | root `subagentCatalog` 投影 + 模型 `list_agents` 工具；无独立 list Remote |
| 成员消息可读（会话历史/可见事件） | ✅ | `session/page` subagent address 读 A/B 历史；事件流齐全 |
| 可跳转到成员会话（协议层） | ✅（协议） | 官方 `session/page`/`follow` subagent address 可定位；真实浏览器 UI 点击 ⛔ 未验 |
| 定向发送：lead→A/B（模型工具） | ✅ | `send_message` 交付到指定名字解析的 childSessionId；返回受理 messageId |
| 定向发送：A→B 交接、B→lead 回传 | ✅ | 收件箱 source `agent-message` relay + 实际 senderSessionId；正文前缀署名；目标历史可见 |
| 定向发送：浏览器→成员（不打 @） | ✅ | `subagents/prompt` 按 childSessionId；回执 `{messageId}`；目标收件 source user/rpcId；其他成员/root 无该私聊标记 |
| 未 @ / 字面 @ 不误投成员 | ✅ | root prompt 仅 root 收件；A/B 回合与收件数不变；无原生 @ 解析 |
| 群聊/多收件人广播 | ❌ | 原生无群聊消息总线；需 UI 分别对 root 或单个 childSessionId 发送 |
| A 忙时给 B 定向不重启 A | ✅ | A hold 回合未结束且 `running:true`；B 完成独立回合；A 的回合/adapter/激活计数不变，无 B 标记；释放后原回合 completed |
| 成员可续接（同会话多轮） | ✅ | B 由 lead `send_message` 续问，同一 childSessionId 保留历史；A/B 在直聊中亦多轮 |
| Host 重启后成员冷恢复 | ⚠️ | 先恢复活根后 `subagents/prompt` 成功，同 childSessionId 保留历史；无活根时明确 err `subagent/delivery-unavailable`，不会自动冷恢复 |
| 重名成员 | ✅ 拒绝 | errored tool result，具体错误文本，无新成员 |
| 不存在成员/子会话 | ✅ 明确失败 | `send_message` errored tool result；`subagents/prompt` `subagent/not-resumable` |
| 模型失败/错误回合 | ✅ 事件真实 | `turn/end{reason.kind:'error'}` + `agent/error`；同会话之后可继续；任务所有权自动释放 ⛔ 未测 |
| 成员中断 | ⛔ | `subagents/interruptByUser`/`interrupt_agent` 存在；stock standard 默认无 `interrupt_agent`；探针未调用 |
| 预设只读列表/导出声明 YAML | ✅ | `agentPresets/list`、`read`（stock 与夹具） |
| 预设创建（真实写入当前空间） | ⚠️ 仅组合安装 | 无 RPC；本地 bundle 经官方 `dsh plugin --profile web add` 进临时 profile，重启后生效；生成/冲突/回退业务规则 ⛔ 未在 05 实现 |
| 岗位预设独立可调用 | ✅ | `session/create{agentPreset}` + prompt 成功；`agentPresets/composed` 返回角色 id |
| 子代理按岗位预设派发 | ⚠️ 需父预设配置 | 父预设 `tool-subagent` 配 `allowedAgentPresets` 后 schema 暴露 `agent_preset` enum；角色子会话挂载对应 persona/工具面；stock `standard` 不含该字段 |
| 读取子代理当前 preset（`composed`） | ❌（按 childId 直调） | rc.4 返回 `session/agent-busy: owned by subagent routing`；只能从创建 header/事件或对话展示来源取（本次用 `agent/created` header） |
| 预设版本更新/冲突回退 | ⛔ | 源码/文档：声明更新影响之后创建的 Agent，存活 Agent 保留旧 revision；本探针未热更新/重启新版验证 |
| `agentPresets/select` 切预设 | ⚠️ 限制 | 已启动会话返回 `agent-preset/locked`；空会话切换 ⛔ 未测 |
| 结果回收（完成通知/成员回传） | ✅ | B→lead `send_message` 进 root 收件箱并驱动后续；完成通知进入 root 请求历史；任务描述含结果引用；独立结构化 result 字段 ❌ |
| 真实模型质量/成本 | ⛔ | 全程 deterministic fake adapter；不作为供应商质量结论 |
| 撤权/多主体权限/重连不重发 | ⛔ | 阶段 07 专项；本探针仅确认官方路由所有权错误与重启后无重复自动回合 |

## 6. 未验/阻塞项与对 06/09 的落地建议

### 6.1 阻塞/缺口（已有最小事实或源码依据）

1. **任务写没有浏览器直连 RPC**（`dsh-agent-team/src/index.ts` 中 `createTask/getTask/listTasks/updateTask` 无 `@Remote`，唯一 Remote 是 `setEnabled`）。
   - 影响：06/09 面板不能像读写自有表那样直接 `POST` 创建/改任务；必须让官方模型在某成员/总指挥回合里调用 `team_task_*` 工具（即“发起任务=对对应 agent 的官方提示”），或未来增加一个仅做明确授权、传精确活 Agent 的 Host 桥接动作（不要在 UI 复制可写任务库）。
   - 本探针选择前者：lead 在真实回合里走工具；读则全部来自 root 投影，证明该链路可行。
2. **任务缺结构化结果引用/版本字段**。`TeamTaskView` 只有 subject/description/writeScopes 等；本次把 `A_HANDOFF_TOKEN`、`draft.md`、`B_REVIEW_TOKEN`、`review.md` 写进 `description`，靠 `team/task` 版本史核对。
   - 建议：若 09 要严格展示“交付版本/来源”，需上游补字段或明确采用“任务描述内约定标记 + 业务自身交付物存储（仅存引用，不复制可写任务库）”；不要假设任务对象带 artifacts。
3. **预设写路径是 bundle/配置安装，不是 RPC**（registry 只有 list/read/select/composed；`dsh-client-ui-agent-preset` README：“Web creates and edits no preset”）。
   - 06 采用模板应生成该空间自己的本地 bundle（`@deepseek-ai/dsh-agent-preset` 行）并通过官方 `dsh plugin --profile web add` 或 profile patch 安装到空间临时/专属 `DSH_HOME`，之后刷新/重启并用 `agentPresets/list|read` 回读；采用动作本身不发模型请求（本探针安装+重启后到首次显式 prompt 前 adapter 请求为 0）。冲突/幂等/回退需 06 在生成规则上自证（05 未做）。
4. **stock `standard` 不暴露岗位预设选择**。`subagent` schema 无 `agent_preset`（`gen1/requests/0003.json`）。
   - 06/09 若要“一岗一预设、按岗位派发子代理”，父预设必须配置 `tool-subagent` 的 `allowedAgentPresets`（本探针夹具 `team05-lead` 验证，`gen2/requests/0004.json`）或 `agentPreset` 默认；否则只能让所有成员继承父预设，岗位差异退化为提示词/任务描述。建议工作台种子预设或生成空间预设时明确装配该能力。
5. **子代理 session 不能直调 `agentPresets/composed`**（`session/agent-busy`, owned by subagent routing）。成员面板显示“当前预设”不要依赖该 RPC 对 childId 查询；可用创建 header/`agent/created` 事件或会话投影快照中的 preset 字段，或上游增强。
6. **离线成员直达不会自动救活**：活根不在时 `subagents/prompt→A` 明确 `delivery-unavailable`。UI 必须显示离线/需先恢复主会话，不得自动改名重建或默默转投 root；恢复活根（打开/发 root 会话）后再用原 childSessionId 直达才冷恢复（同历史）。
7. **无原生 @/群聊路由**：`@member-a` 只是 root 文本。群内 `@A` 由工作台 UI 解析为选中的成员 id 并调 `subagents/prompt`；未 @/总指挥则 `session/prompt` root。注意原生不会广播；要有测试证明“未 @ 只 root”。
8. **成员私聊不自动全文公开**：直接对成员 `subagents/prompt` 的输入与回复留在该子会话；父会话可收到运行时“完成通知”（本次观察 root 后续请求含子成员最终文本通知，但不是私聊人类提示本身）。工作群只展示明确可见记录，不能把父会话通知当成群聊全文或伪造发言。
9. **UI 只读槽位**：`dsh-client-ui-agent-team` 仅在会话面板提供 Shared tasks 只读分组（读 root `agentTeam` 投影）；不提供消息时间线、成员增删/重命名、任务写按钮；成员导航由原生子代理 UI 负责。三视图的写操作需经官方模型输入/工具链或后续获授权 Host 桥接，不能用面板假成功。
10. **任务所有权不自动释放**、**写范围仅 advisory**、**单进程/无 worktree**：源码库 README 明示；取消、失败、超时不能让任务自动变无主。09 返工/失败策略需明示责任归属或由 lead 显式 `release/reassign`。

### 6.2 给 06/09 的接线建议

- **统一读模型**：三视图（平面/3D/工作群/成员面板）共享 root `agentTeam` 投影（任务/负责人/状态/版本/写范围）+ `subagentCatalog`（成员 id/name/label/mode）+ 子会话可见历史（`session/page`/`follow` subagent address）+ 真实收件箱事件过滤（`agent-message`/`user-rpc`）作为唯一事实源；不要另造任务库或消息队列。
- **发送路由**：
  - 选中成员私聊/补充要求/“请此人修改” → 以该成员 `childSessionId` 调 `subagents/prompt`（`requestId` 幂等/回执），回执成功才显示“已发给该成员”；无回执不渲染送达。若目标无活根/已结束/不可续接 → 明确按官方错误展示离线/不可用，提供恢复主会话入口；禁止静默改投 root。
  - 群内未 @ 或总指挥 → `session/prompt` root，不带任何默认广播；清除上次私聊对象。
  - 群里 @成员 = UI 选人 + 成员 id 路由；不是把 `@` 文本塞给 root 模型。
- **任务展示与写**：展示 `description`/ownerName/status/revision；业务“待复核/已交付”等映射为本工作台独立展示/业务元数据（不要改写官方任务 status 语义），结果引用可写入任务 description（带版本化标记）或只读引用业务交付存储；任务写（创建/claim/complete/返工 reopen/reassign）经官方模型工具回合，读回投影确认 revision 后再渲染。
- **预设采用**：生成岗位 bundle（一岗一 `@deepseek-ai/dsh-agent-preset` 行）安装到该空间专属 HOME，刷新/重启后 `agentPresets/list/read` 验证；采用期间零模型调用；冲突/重复采用在生成前本地校验。若本轮不做原生写预设，按 03-teams 规则“只能将工作台岗位模板经已验证的官方团队入口实际调用”并清晰标为模板映射而非原生预设；本探针已证明两条原生路径可行：独立岗位预设会话 + 父预设 `allowedAgentPresets` 子代理派发。
- **并发与忙碌反馈**：成员当前处理中可按 `session/state`/会话事件 `turn/start`/`turn/end` 展示；A 忙时给 B 发消息已被证明不打断 A；不要以“已入队”冒充完成；任务变更不唤醒成员（`wait_agent` 不被任务事件结束），需要动作时由明确消息驱动。
- **03-teams 要求的分项登记**：可读 ✅（投影 + session/page）；可跳转 ✅协议层（subagent address；真实浏览器点击留 UI 验收）；可定向 ✅（send_message + subagents/prompt；群内 @ 是 UI 路由）；共享任务写 ✅仅模型工具（无浏览器写 RPC）；预设创建 ⚠️仅 bundle 安装重启读取（无 RPC 写）；成员续接 ✅（暖续接 + 活根后冷恢复）；结果回收 ⚠️（消息/通知 + 任务描述引用；无独立 result 字段）。

## 7. 证据索引（末次通过运行）

所有路径相对仓库根，目录 `.verify/phase3/team05/2026-12-19T11-41-48-962Z-b8b330f2/`（`latest.txt` 指向）：

- `summary.json`：`outcome:"PASS"`、`passed:89`、`failed:0`、全部 checks 明细与 facts。
- `facts.json`：上述各断言事实的机器可读汇总（版本、任务 revision 表、成员 id/收件 source、错误码、预设 roster 等）。
- `gen1/events.jsonl`（725 行）：`session-event`（`team/mode`、`team/task`、`turn/start`/`turn/end`、`assistant/message`、`tool/call`、`tool/result` 等）、`agent-event`（`agent/created`、`agent/inbox/claimed`、`agent/error`）、`system-prompt-assemble`、`subagent/start|end`、`adapter-request`。
- `gen1/requests/0001.json`…`0060.json`：假适配器边界收到的最终 `GenerateOptions` 全文（含 tools 完整 JSON Schema、消息历史、toolHistory）；`0001` 开启前 stock、`0003` 开启后 stock、A/B 交接/复核请求、私聊/失败/忙碌请求均可在对应 `adapter-request` 索引定位。
- `gen1-summary.json`：成员 id、任务历史、最终目录快照。
- `rpc/001…008`：stock 预设 list/read、开启后投影、成员目录、A 完成后投影、最终投影、A/B `session/page` 历史。
- `gen2/events.jsonl`（142 行）、`gen2/requests/0001.json`…`0010.json`：重启后冷恢复、角色预设派发、独立岗位会话请求。
- `rpc/009…012`：重启后预设 roster、writer 预设 YAML、重启后 Team 投影（任务 rev8/开关持久）、冷恢复 A 的 `session/page` 历史。
- `temp-profile-package.json`：临时 profile 的合成 bundle 依赖记录（不含凭据/个人数据）。

清理说明：临时 `DSH_HOME`、workspace 与历次失败运行证据目录已删除，仅保留末次通过证据；`.verify/` 被 git 忽略，不入库。
