# 第 06 步探针：真实 Agent Teams 成员 → 岗位映射 / 群内定向修改

> 性质：**隔离环境 + 假模型 + 合成数据**的真实官方 Host 探针（不是真实供应商质量验收）。
> 分支/范围：`feat/desktop-plugin` 工作区；只新增/修改
> `tests/local/workbench-stage3/bind-probe.test.mjs`、`tests/local/workbench-stage3/bind-probe/**`、
> `docs/probes/binding-06.md`；证据写入被忽略的 `.verify/phase3/binding06/**`。
> 不改生产源码、`package.json`、`node_modules`，不 commit/push，不接触个人 profile/凭据。

## 0. 结论摘要

- **环境**：真实官方 `@deepseek-ai/dsh` **0.3.0-rc.4** Web Host（经 `server/native` 启动），
  临时 `DSH_HOME` + 临时合成 workspace，`127.0.0.1` 随机端口（`port 0`），假 `LlmAdapter`
  `no996-bind06-probe / bind06-probe-v1`，零真实模型调用、零网络模型调用、零个人 profile/凭据读取。
- **末次运行**：2026-12-19，`PASS`，**58 passed / 0 failed**，约 11.3 秒。证据目录
  `.verify/phase3/binding06/2026-12-19T12-35-57-074Z-c420dfe0/`；`latest.txt` 指向它。
- **复现命令**（仓库根目录）：

  ```bash
  node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/bind-probe.test.mjs
  ```

- **已实测走通**：
  1. 本仓 `plugins/workbench-team-presets` 经官方
     `dsh plugin --profile web add <绝对路径>` 安装到临时 profile；真实 Host
     `agentPresets/list` 返回 5 个 stock + **29 个 `no996-*` 岗位预设**（共 34）。
  2. 用官方 `session/create {agentPreset:'no996-brand-commander'}` 创建总指挥根会话；
     首条假模型请求捕获到的工具面含 `subagent`，参数字段 **`agent_preset`**（不是
     `agentPreset`/其他名称），其 `enum` 精确等于品牌模板 6 个非 lead 岗位预设。
  3. 假模型在真实 root 回合调用官方 `subagent` 工具，带
     `agent_preset:'no996-brand-copywriter'`、任意运行名 `name:'xiaowang'`，官方创建
     continuable 子成员；子会话模型请求携带文案岗 persona 与角色工具集。
  4. root 经官方 `team_task_create` 创建 `task-1`、`team_task_update reassign` 指派给
     `xiaowang`；读取 `session/projections` 原始 JSON：`subagentCatalog` 只有
     `mode,label,id,createdAt,name`，`agentTeam.tasks[]` 只有任务字段（无岗位/预设字段）。
     任务 `ownerId` = 成员 `id`（childSessionId），`ownerName` = 运行名 `xiaowang`。
  5. 对 child 调官方 `subagents/prompt`（`requestId`、`childSessionId`、`delivery:'queue'`、
     text “请把标题改短并引用任务 task-1。”）返回真实受理回执
     `{messageId}`；child 收件箱 claim 的 `messageId` 与回执一致、`messageSource`
     为 `{kind:'user', rpcId:requestId}`；child 产生**新回合**并调用真实
     `team_task_update edit`，任务板 `task-1` revision 2→3、owner 不变、description 更新。
  6. 目标忙时（held turn）第二条 `subagents/prompt` 仍获受理回执并排队，释放后在**同一
     childSessionId** 的后续回合（turn 4）执行，root 未收到该用户输入（root 被官方
     `subagent-settled` 完成通知唤醒是另一条独立官方行为）。不存在 child 返回
     `subagent/not-resumable`。
  7. 额外验证：`agent_preset` 不在 allowed 内的派发被官方工具参数校验拒绝（errored tool
     result，不产生新成员）；空会话 pre-start `agentPresets/select` 切到总指挥后首次请求
     真正采用其 persona/enum；Host 重启后 root/child 预设、catalog、任务与历史均保留。

- **关键结论（是否有稳定岗位标识）**：
  - **root 的 `subagentCatalog` / `agentTeam` 投影本身没有岗位标识**：没有
    `presetId`/`roleId`/`role`/`agentPreset`/`agent_preset`/`parent` 字段；`name` 是模型
    可任取的运行名（本次故意用 `xiaowang`），`label` 是自由描述，均不能当岗位键。
  - **但官方链路中存在稳定岗位字段**：对每个 childSessionId 调官方只读
    `session/projections {request:{sessionId:childId}}`，其 `values.agentPreset` 返回
    精确岗位预设 id（本次 `no996-brand-copywriter`）；child 持久日志首条事件是
    `agent-preset/selected {agentPreset}`，`session/page` 可读到；Host `agent/created`
    事件 header 也含 `agentPreset` 与 `parentSession`；`session/list` 的 child summary
    还带 `parentSessionId`、`origin:'subagent'` 及 cached `projections.values.agentPreset`。
  - 因此**不需要靠 catalog 名字猜岗位，也不需要另造成员/消息系统**；生产映射可用
    “root catalog 枚举 childSessionId + 官方 child `session/projections`.values.agentPreset
    → 模板岗位”的只读组合。群内定向修改唯一官方入口是 `subagents/prompt`。

## 1. 探针与复现

| 文件 | 作用 |
|---|---|
| [bind-probe.test.mjs](../../tests/local/workbench-stage3/bind-probe.test.mjs) | 主测试：官方 CLI 安装、真实 Host、真工具派发/任务、投影/历史读取、定向消息、忙/失败/重启验证；58 条断言 |
| [probe-plugin.mjs](../../tests/local/workbench-stage3/bind-probe/probe-plugin.mjs) | 隔离 overlay 的假 `LlmAdapter` + 只读事件记录器（`session/event`、`agent/created`、`agent/inbox/claimed`、`subagent/start|end`） |
| [probe.patch.yml](../../tests/local/workbench-stage3/bind-probe/probe.patch.yml) | 项目本地 overlay，仅加载上述探针插件 |
| [binding-06.md](./binding-06.md) | 本报告 |

运行前置：仅需仓库已安装的 Node 与官方 DSH 依赖；测试自行创建并在 `finally` 清理临时
`runRoot`、`dshHome`、workspace，Host 退出；不读写个人 `.dsh`。

## 2. 实测过程与证据

> 以下 UUID、时间戳与 `<temp-workspace>` 均来自本次临时合成运行，已用占位符脱敏；不包含
> 个人数据或本机绝对路径。

### 2.1 官方 CLI 安装 29 个岗位预设

`spawnSync(node, [dsh Bin, 'plugin', '--profile', 'web', 'add', <plugins/workbench-team-presets 绝对路径>], { env:{ DSH_HOME: temp } })`：

- 退出码 0；临时 profile `package.json` 记录依赖 `no996-workbench-team-presets`，
  `dsh.profile.bundles` 追加 `no996-workbench-team-presets`。
- Host 启动后 `agentPresets/list {}`（`rpc/001-gen1-agentPresets-list.json`）：
  - stock：`standard, chat, ptc, minimal, cordis`；
  - `no996-*`：**29 条**，与 `shared/stage3-contract.ts` 的 `STAGE3_PRESET_ENTRIES`
    完全一致（`missingExpected: []`）；
  - `agentPresets/read {agentPreset:'no996-brand-commander'}`（`rpc/002`）可读到声明 YAML，
    含 `allowedAgentPresets`。

### 2.2 父会话总指挥预设与 `subagent` 参数 schema

- 官方 `session/create {request:{cwd:<temp-workspace>, agentPreset:'no996-brand-commander'}}`
  返回 `{sessionId:'session-<root>', agentPreset:'no996-brand-commander'}`；
  `agentPresets/composed {agentId:root}` 返回 `'no996-brand-commander'`（`rpc/003`）。
- 根会话首条假模型请求（`gen1/requests/0001.json`）捕获到的 `tools` 为
  `cua_run_code, list_agents, send_message, subagent, wait_agent`；`subagent` 参数属性：
  `["description","name","prompt","agent_preset"]`，**无** `agentPreset`。
- `subagent.parameters.properties.agent_preset` 原始片段（完整工具 schema 见
  `commander-first-request-tools.json`）：

  ```json
  {
    "type": "string",
    "description": "Agent preset for this child. Omit to inherit the parent agent's current preset.",
    "enum": [
      "no996-brand-content-supervisor",
      "no996-brand-design-supervisor",
      "no996-brand-copywriter",
      "no996-brand-detail-page",
      "no996-brand-key-visual",
      "no996-brand-independent-reviewer"
    ]
  }
  ```

- 该枚举与品牌模板 6 个非 lead 岗位预设（`STAGE3_PRESET_ENTRIES` 同 template 且
  `!lead`）完全一致；首条请求同时包含总指挥 persona（“你是品牌整案交付组的总指挥…”）。

### 2.3 角色派发、任务分派与原始投影 JSON

- 开启 Team：`agentTeams/setEnabled {agentId:root, enabled:true}` 成功，root 投影
  `agentTeam.enabled=true`（`rpc/004`）。
- root 假模型调用真实工具
  `subagent {description:'文案岗成员（任意运行名）', name:'xiaowang', prompt:'...', agent_preset:'no996-brand-copywriter'}`。
  官方创建独立 childSessionId（`<child-session-id>`），child 首个模型请求
  `gen1/requests/0005.json` 包含文案岗 persona（“你是品牌整案交付组的文案岗。职责：按内容
  主管统一口径撰写海报、详情页与社媒文案，交付带证据引用的定稿。…”）；角色工具集含
  `send_message, list_agents, wait_agent` 以及继承的 `team_task_*`，**无** `subagent`。
- root 投影 `session/projections {sessionId:root}` 原始 `subagentCatalog` 项（本次故意用
  任意运行名 `xiaowang`，字段只有以下 5 个）：

  ```json
  {
    "mode": "continuable",
    "label": "文案岗成员（任意运行名）",
    "id": "<child-session-id>",
    "createdAt": 1797683762288,
    "name": "xiaowang"
  }
  ```

  字段检查：存在 `id,name,label,mode,createdAt`；**不存在**
  `presetId,roleId,role,agentPreset,agent_preset,parentSessionId,parent`。
- root 投影同时含顶层 `agentPreset:"no996-brand-commander"`（这是 **root 自己**的预设，
  不是 catalog 成员的）；`subagentCatalog[].id` 即 childSessionId，与 root 关系需从
  `session/list`/child header 的 `parentSession` 或 `agent/created` 获取。
- `team_task_create` → `task-1` revision 1 pending 无主；`team_task_update reassign {owner:'xiaowang'}`
  → revision 2 in_progress。`session/projections` 中 `agentTeam` 原始片段
  （`agentTeam-raw-after-assign.json`）：

  ```json
  {
    "enabled": true,
    "tasks": [
      {
        "id": "task-1",
        "revision": 2,
        "subject": "BIND06 标题改写：文案岗定向修改",
        "description": "合成任务：请文案岗把标题改短并引用 task-1。当前为初始任务描述。",
        "status": "in_progress",
        "blockedBy": [],
        "writeScopes": ["deliverables/binding06"],
        "ownerId": "<child-session-id>",
        "ownerName": "xiaowang",
        "ready": false,
        "writeScopeWarnings": []
      }
    ]
  }
  ```

  任务字段无 `presetId/roleId/role/agentPreset/agent_preset/preset`；唯一可靠关联是
  `ownerId === catalog[].id`；`ownerName === catalog[].name`（运行名，不是岗位）。

### 2.4 child 只读历史/投影中的稳定字段

| 官方只读入口 | 实测字段/值 | 说明 |
|---|---|---|
| `session/projections {request:{sessionId:root}}` | `values.subagentCatalog[]`：`mode,label,id,createdAt,name` | 枚举成员及 childSessionId；**无岗位信息** |
| `session/projections {request:{sessionId:<child>}}` | `values.agentPreset:"no996-brand-copywriter"`；`values.agentPresetSelectable:false`；`values.subagent:{mode:"continuable",label:"文案岗成员（任意运行名）",seq:1}` | **稳定岗位标识**；与 root 同款 RPC 可读，未被 subagent ownership 拒绝；`values.subagent` 不含预设 |
| `session/page`，address `{kind:'subagent', parentSessionId:<root>, childSessionId:<child>, mode:'continuable'}` | 首条记录（seq 0）事件 `agent-preset/selected`，payload `{"agentPreset":"no996-brand-copywriter"}`；第二条（seq 1）`subagent/descriptor` | 持久日志可回溯；还含 `system/message`（完整文案岗 persona）、`user/message`、`assistant/message` 等共 17 条记录 |
| `session/list {_request:{}}` | child summary：`parentSessionId:<root>`、`origin:"subagent"`、`projections.kind:"cached"`、`projections.values.agentPreset:"no996-brand-copywriter"`、`agentPresetSelectable:false` | 一次返回全部行；本运行缓存投影含岗位预设，可用于列表批量展示；权威实时读取仍以 `session/projections` 为准 |
| Host 生命周期事件 `agent/created`（探针插件监听） | payload keys `[agent,source,signal]`；`agent.session.header` 含 `parentSession:<root>`、`origin:"subagent"`、`delegationDepth:1`、`agentPreset:"no996-brand-copywriter"`（header version 4） | 可在 Host 插件侧做事件采集/缓存，不是浏览器 RPC |

- `session/page` 首条原始记录：

  ```json
  {
    "type": "event",
    "event": {
      "type": "agent-preset/selected",
      "seq": 0,
      "time": 1797683762293,
      "data": { "agentPreset": "no996-brand-copywriter" }
    }
  }
  ```

- `session/page` 第二条 / child 日志事件：

  ```json
  {
    "type": "event",
    "event": {
      "type": "subagent/descriptor",
      "seq": 1,
      "time": 1797683762294,
      "data": {
        "version": 3,
        "mode": "continuable",
        "provider": "spawn",
        "label": "文案岗成员（任意运行名）"
      }
    }
  }
  ```

- child `agent/created` header 摘要（来自 `gen1/events.jsonl`）：

  ```json
  {
    "version": 4,
    "id": "<child-session-id>",
    "createdAt": 1797683762288,
    "cwd": "<temp-workspace>",
    "parentSession": "<root-session-id>",
    "isSeeded": false,
    "origin": "subagent",
    "delegationDepth": 1,
    "agentPreset": "no996-brand-copywriter"
  }
  ```

- **没有观察到** `agent/preset`、`session/created` 这类事件（child 日志中
  `hasSessionCreated:false`）；精确事件名是 **`agent-preset/selected`**（连字符/斜杠）
  与 `subagent/descriptor`；`agent/created` 是 Host 生命周期钩子事件而非子会话日志中的
  session event。`agentPresets/composed` 对子代理返回 `session/agent-busy` 是 team05
  已实测边界；本探针不依赖它，改用 `session/projections`。

### 2.5 群内定向修改：`subagents/prompt`

对 childSessionId 调用官方 RPC：

```json
{
  "method": "subagents/prompt",
  "args": {
    "request": {
      "requestId": "<request-uuid>",
      "childSessionId": "<child-session-id>",
      "delivery": "queue",
      "content": [{ "type": "text", "text": "MEMBER_DIRECT_EDIT: 请把标题改短并引用任务 task-1。" }]
    }
  }
}
```

- 真实返回（`rpc/011-gen1-subagents-prompt-child-raw.json`）：
  `{ "ok": true, "httpStatus": 200, "value": { "messageId": "<receipt-uuid>" } }`。
- child 收件箱 `agent/inbox/claimed`：`messageId` 等于回执，`messageSource`
  `{ "kind": "user", "rpcId": "<request-uuid>" }`（`rpcId` 与请求 `requestId` 一致），
  `turn:2`；child `turn/start` 数 1→2，新请求 `gen1/requests/0012.json` 的 user 消息
  含上述定向文案。
- child 以真实官方工具调用
  `team_task_update {task_id:'task-1', expected_revision:2, action:'edit', description:'...BIND06_EDIT_TOKEN。'}`，
  工具结果 `isError:false`；`session/projections` 读回 `task-1` revision 2→3，
  `status:"in_progress"`，`ownerId`/`ownerName` 仍为同一 child/`xiaowang`，
  `description` 更新为“合成任务：文案岗已按群内定向要求把标题改短并引用 task-1；
  BIND06_EDIT_TOKEN。”。root 日志 `team/task` 历史：
  rev1 pending（无主）→ rev2 in_progress（xiaowang）→ rev3 in_progress（xiaowang，已改）。
- **目标忙时**：先发 hold 消息使 child 的 turn 3 保持运行（`session/state.running:true`，
  `active:true`），再发第二条 `subagents/prompt`（`MEMBER_BUSY_SECOND...`）仍返回
  `{ok:true,value:{messageId}}`；释放后 child 在**同一 childSessionId** 的 turn 4 执行
  并 claim（请求快照 `gen1/requests/0019.json`；`messageId` 与回执一致、source
  `user/rpcId=requestId`）。root 期间出现
  turn 增加，是因为官方投递了 `messageSource.kind:'subagent-settled'` 完成通知
  （`summary:"Background subagent xiaowang finished..."`），**不是** busy 用户输入被路由
  到 root（root 的 user claim 数 0）。
- **不存在 child**：随机 UUID 调 `subagents/prompt` 返回 HTTP 200 信封内
  `{ok:false,error:{code:"subagent/not-resumable",message:"subagent cannot be resumed",
  details:{childSessionId}}}`，无回执。冷 child 且无活根时 team05 仍为
  `subagent/delivery-unavailable`（本探针沿用该结论，未重复冷态失败）。

### 2.6 失败边界、pre-start 选择与重启持久

- **不在 allowed 的岗位预设**：root 工具调用
  `subagent {name:'bad-preset-member', agent_preset:'no996-selfmedia-topic-title'}`（该
  id 是 roster 中另一模板的真实预设，但不在总指挥 allowed 枚举内）。官方返回 errored
  tool result：
  `Error: invalid arguments: "agent_preset" must be one of ["no996-brand-content-supervisor",
  "no996-brand-design-supervisor", "no996-brand-copywriter", "no996-brand-detail-page",
  "no996-brand-key-visual", "no996-brand-independent-reviewer"]`。
  catalog 仍只有 `xiaowang` 一项，未创建成员。（未单独测试完全虚构字符串；同一 enum 校验
  路径。）
- **pre-start 选择**：`session/create {cwd}` 创建的空会话初始为
  `agentPreset:"standard"`；`agentPresets/select {agentId:<blank>, agentPreset:'no996-brand-commander'}`
  返回 `{ok:true,value:'no996-brand-commander'}`，`agentPresets/composed` 返回总指挥；
  之后首次 prompt 的模型请求（`gen1/requests/0023.json`）实际采用总指挥 persona 与
  6 项 allowed enum（不是仅改显示名）。
- **重启**：同一临时 `DSH_HOME` 停 Host 后重启，无需重新安装 bundle：
  - root `session/projections` 仍 `values.agentPreset:"no996-brand-commander"`，catalog
    仍保留 `xiaowang` 及同一 childSessionId，`agentTeam.tasks[0]` 仍 revision 3、
    owner 同一 child、description 含 `BIND06_EDIT_TOKEN`；
  - child `session/projections` 仍返回 `values.agentPreset:"no996-brand-copywriter"`；
  - child `session/page` 仍以 `agent-preset/selected` 为首条并保留编辑后历史；
  - pre-start 选择会话重启后 `composed` 与 `session/projections.values.agentPreset`
    仍为总指挥；重启后 root 新 prompt 请求仍含总指挥 persona 与同一 allowed enum。

## 3. 最小可行生产映射设计与官方入口建议

### 3.1 岗位↔成员映射（基于实测字段）

1. **读取 root 投影** `session/projections {request:{sessionId:root}}`，取
   `values.subagentCatalog[]` 作为成员清单：`id` 即 childSessionId，`name` 仅运行名，
   `label` 仅描述，`mode` 区分 `continuable|one-shot|external|unknown`。
2. **对每个 childSessionId 读取官方只读投影**
   `session/projections {request:{sessionId:childId}}` → `values.agentPreset`。
   用 `shared/stage3-contract.ts` 的 `STAGE3_PRESET_ENTRIES` 按 `presetId` 精确映射到
   `templateId / roleId / roleName / workstation`（本次 `no996-brand-copywriter` ↔
   品牌整案交付组/文案岗/工位 3）。`agentPreset` 为 null、非本空间预设、或成员 mode 非
   continuable 时显示“未绑定岗位成员”，不得按数组下标或名字猜。
   - 可选的批量/回退来源：`session/list {_request:{}}` 的 child 行带 `parentSessionId`、
     `origin` 与缓存 `projections.values.agentPreset`（本次实测有值）；或 `session/page`
     subagent address 首条 `agent-preset/selected`；Host 插件可在 `agent/created` header
     采集 `agentPreset`。推荐以 child `session/projections` 为权威只读源。
3. **任务→岗位**：`agentTeam.tasks[].ownerId` 与 catalog `id` 连接，再用该 child 的
   `agentPreset` 得岗位；`ownerName` 只用于展示运行名。ownerId 指向 root 时映射为总指挥；
   无主/找不到成员时显示未分配/未知成员，不伪造绑定。
4. **是否需要持久化 role↔childSessionId**：不需要另造权威表——`agentPreset` 已由官方
   session header/持久日志保存并在重启后保留。若 UI 需要缓存，只做派生缓存，键至少包含
   `rootSessionId + childSessionId + presetId`，再次读取投影时校正；不要把
   `name/label` 当作稳定岗位键。模型命名约定（如要求 lead 用 roleId 作为 `name`）只能作为
   人工可读性辅助；实测任意运行名 `xiaowang` 仍通过 `agentPreset` 稳定绑定，故**不应**
   把命名约定当唯一绑定机制。
5. **同岗多成员**：官方只约束 child `name` 在父下唯一，不约束一个 presetId 只能有一个
   子会话；两个 `no996-brand-copywriter` 成员都会映射到同一岗位，此时靠 `id/name` 与任务
   `ownerId` 区分具体成员，不要假设一岗一成员。

### 3.2 群内定向修改的官方入口

- **唯一可用发送入口**：`POST /api/subagents/prompt`，客户端请求信封
  `{type:'client-request', rpcId, method:'subagents/prompt',
  payload:{args:{request:{requestId, childSessionId, delivery:'queue'|'steer',
  content:[{type:'text', text}]}}}}`。
  - `childSessionId` 取 catalog/child 投影的 `id`；不要用运行名拼 `@`，不要把字面量
    `@成员` 发给 root（team05 已证原生不解析）。root 总指挥/未 @ 输入才走
    `session/prompt` 发 root。
  - 返回 `result.ok:true` 且 `value.messageId` 字符串才算受理；UI 用该 `messageId` 与目标
    inbox claim、`messageSource {kind:'user', rpcId:requestId}` 关联，不把受理回执显示为
    “已完成/已修改”。成员实际修改任务后，读回 `session/projections` 的 `agentTeam.tasks`
    看 revision/description/status，再显示结果。
  - 目标忙时 `delivery:'queue'` 实测返回受理回执并在后续回合执行；root 可能因官方
    `subagent-settled` 完成通知被唤醒，这是官方通知，不是重复派发用户消息。
  - 目标不存在：`subagent/not-resumable`；冷 child 无活根：`subagent/delivery-unavailable`
    （先通过官方 `session/prompt` 恢复活根，再 `subagents/prompt` 冷恢复；不可静默改投
    root 或另造发送器/重建成员）。
- 任务板写入仍只走成员/总指挥回合里的官方 `team_task_*` 工具（本次 child 在自己的回合内
  用 `team_task_update edit` 成功改 `task-1`），不存在浏览器直写任务 RPC；业务 UI 只能
  提示/发起合法回合并读回投影确认。

## 4. 未验 / 边界

- 全程 deterministic 假模型；不构成真实供应商模型质量、配额或成本结论。
- 29 条预设已全部加载并核对 roster；真实派发只逐一走通 **brand-delivery 总指挥→文案岗**
  路径，其余四套模板只核对了 roster/合同枚举，未逐模板真实派发。
- 只测了允许清单外但 roster 内存在的 presetId 被拒；未单独测任意虚构字符串、重复名字、
  父会话 `agentPreset` 缺省继承（team05 已有 stock standard/夹具结论可复用）。
- 未测 `subagents/interruptByUser`、`delivery:'steer'`、浏览器真实 UI 点击或 `session/follow`
  流；未重测 child `agentPresets/composed`（沿用 team05 的 `session/agent-busy` 结论）。
- `session/list` 的 cached projection 是官方列表展示字段，不同缓存时机可能不含最新值；
  生产绑定不要只依赖缓存，逐 child `session/projections` 才是权威只读源。

## 5. 证据索引（末次通过运行）

目录：`.verify/phase3/binding06/2026-12-19T12-35-57-074Z-c420dfe0/`（`latest.txt` 指向）：

- `summary.json`：`outcome:"PASS"`、`passed:58`、`failed:0`、全部 checks 与 facts。
- `facts.json`：机器可读汇总（roster/安装、commander schema、catalog 成员字段、任务历史、
  child page/projection/list、定向回执与 busy/ghost、非法预设、prestart、重启持久）。
- `commander-first-request-tools.json`：root 首条假模型请求的完整工具清单与 `subagent`
  完整参数 schema（含 `agent_preset.enum`）。
- `subagentCatalog-raw.json`、`agentTeam-raw-after-assign.json`、
  `agentTeam-raw-after-directed-edit.json`：原始投影值快照。
- `temp-profile-package.json`：临时 profile 的合成 bundle 依赖记录（路径已脱敏为
  `<repoRoot>`/`<tempRun>`）。
- `gen1/events.jsonl`（243 行）、`gen1/requests/0001…0024.json`（含 root/child 模型请求
  原文、`agent/created`/`agent/inbox/claimed`/`session/event` 证据）；
  `gen2/events.jsonl`（16 行）、`gen2/requests/0001.json`（重启后总指挥请求）。
- `rpc/001…019`：
  - `001` 预设 roster（34 项，含 29 个 `no996-*`）；`002` 总指挥 YAML；`003` composed root；
  - `004` 启 Team 后投影；`005` spawn 后投影；`006` task 创建后投影；`007` assign 后投影；
  - `008` child `session/page`；`009` child `session/projections` 原始结果；`010` `session/list`；
  - `011` `subagents/prompt` 原始回执；`012` child 定向编辑后投影；
  - `013` 空会话创建；`014` pre-start `agentPresets/select`；
  - `015` 重启后 root 投影；`016` 重启后 child 投影；`017` 重启后 child page；
    `018` 重启后 pre-start composed；`019` 重启后 pre-start 投影。

清理说明：临时 `DSH_HOME`、workspace 与本次其余临时 runRoot 已删除；`finally` 停止 Host；
检查无残留 `no996-bind06-*` 临时目录或对应 DSH Host 进程；只保留末次通过证据目录（git
忽略，不入库）。
