# M2 原生探针：可观察测试模型（DSH 0.3.0-rc.4）

离线、隔离、零模型费用的原生时序夹具。它用**真实官方 Web Host**（经 `server/native` 启动）和**测试专用假 `LlmAdapter`**，捕获适配器边界收到的最终 `GenerateOptions` 全文与 `session/event` / agent 事件载荷。

> 只写本目录与测试证据目录；不修改生产源码、profile 或真实用户数据。测试插件只应通过 `probe.patch.yml` 注入隔离 Host，绝不能装进正式 profile。

## 文件

- [probe-host.mjs](./probe-host.mjs)：一键运行器。创建 OS 临时目录下的 `DSH_HOME` / workspace / evidence，启动真实 Host，登录换取内存 cookie，发 4 轮消息，断言并写 `summary.json`。
- [probe-plugin.mjs](./probe-plugin.mjs)：项目内测试插件。注册 `no996-probe / m2-probe-v1` 假适配器、无害 `probe_echo` 工具、动态上下文注入监听器与证据记录器。
- [probe.patch.yml](./probe.patch.yml)：相对路径引用同目录插件的 overlay，对齐 P1.1 `overlay-probe.patch.yml` 写法。

## 运行

在仓库根目录：

```bash
# 证据和临时 HOME 都在 OS 临时目录
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2-probe/probe-host.mjs

# 或把本次运行根目录放到仓库已忽略的 .verify 下
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2-probe/probe-host.mjs --out .verify/m2-native-probe
```

末次运行（`--out .verify/m2-native-probe`）通过，输出 `assertions: PASS`、`requests: total=6 conversation=5 auxiliary=1`，退出码 0。证据在
`.verify/m2-native-probe/no996-m2-probe-*/evidence/`（末次为 `...-878RWq`），含 `events.jsonl`、`summary.json`、`requests/0001.json`…`0006.json`、`control.json`。仓库规则忽略 `.verify/`，不入库。

不打印也不落盘登录 token/cookie/API key；Host 日志由启动器脱敏。运行结束只停止本次子进程，保留临时目录供查证；确认后可直接删除该临时根目录。

## 本轮实测结论（均来自末次运行的证据）

### 1. 外部驱动与自定义 provider

- **实测**：`startOfficialHost({ patches:[probe.patch.yml], env:{ NO996_PROBE_OUT: evidenceDir } })` 成功加载本地插件，Host 版本 `0.3.0-rc.4`，`session/create` 返回 `agentPreset:"standard"`。
- **实测**：`session/selectModel` 传 `{ sessionId, provider:'no996-probe', model:'m2-probe-v1' }` 成功；适配器必须实现 `listModels()` 并列出该 model（官方 `session/selectModel` 先查目录）。`request/header` 记录 `config:{provider:'no996-probe',model:'m2-probe-v1'}`。
- **实测**：官方 `/api` 认证 RPC 即可从外部发送，无需浏览器/WebSocket：

```js
const login = await fetch(host.loginUrl, { redirect: 'manual' })
const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] // 不打印

async function rpc(method, args) {
  const rpcId = crypto.randomUUID()
  const res = await fetch(host.origin + '/api/' + method, {
    method: 'POST',
    headers: { origin: host.origin, cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
  })
  const body = await res.json() // { type:'server-response', rpcId, result:{ ok:true, value } | { ok:false, error } }
  return body.result.value
}

const { sessionId } = await rpc('session/create', { request: { cwd: workspaceDir } })
await rpc('session/selectModel', { request: { sessionId, provider: 'no996-probe', model: 'm2-probe-v1' } })
await rpc('session/prompt', {
  request: { requestId: crypto.randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text: '...' }] },
})
```

未实测：浏览器 UI、WebSocket、`dsh plugin --profile web add` 安装路径、通过 profile patch 改 `agent-default-model` 默认值（源码已读：该行有 `provider/model` 配置，但本探针用 RPC 选型）。

### 2. 最终请求（适配器边界）

`LlmAdapter.stream(options)` 收到的真实会话请求（#1、#3、#4、#5、#6）：

- 顶层字段：`provider, model, messages, tools, toolHistory, sessionId, signal`；`system` **不存在/undefined**（循环构造的请求把系统提示放在 `messages[0]`，`role:'system'`、`source.kind:'system-prompt'`）。
- `messages` 是官方派生后的完整可见历史，含其它原生插件合成的 `user` 消息（`agent-instructions`、`skill-catalog`、`time-context` 等）；不能假设最后一条一定是 runtime-context。
- `tools` 为完整 JSON Schema 数组（本次含 `probe_echo`，共 34 个）；`toolHistory` 同时存在；`signal` 不可序列化，快照只记录其键名。
- 完整 `messages/system/tools/toolHistory` 全文在各 `requests/NNNN.json`；`0002.json` 是标题生成的辅助调用（`purpose:'session-title'`、单条 user 消息、`system` 字符串存在、无 tools），与正式对话的未定义 `purpose` 可区分。写集成测试时应按 `purpose === undefined` 或请求内标记过滤，不要把标题调用算进对话轮次。
- 本轮 4 个文本/工具轮共 5 次对话模型调用（第 4 轮工具调用两步）+ 1 次标题辅助调用。标题调用也走同一个假适配器，但插件强制返回纯文本。

### 3. 事件顺序与载荷

**实测监听方式**：`ctx.on('session/event', (session, event) => ...)` 收到 `session.id` 与完整事件（`type,seq,time,data`，surface 事件另有 `surfaceOp`，`tool/result` 另有 `sourceEventSeqs`）。`agent/inbox/claimed` 是 agent 事件，签名 `({ agent, message, turn }) => ...`，不是 session 事件。

首轮实测顺序：

`session:turn/start` → `agent:agent/inbox/claimed` → `system-prompt/assemble` → `agent/pre-step` → `session:step/start` →（仅首轮）`session:system/message` → `session:user/message`（真用户）→ `session:user/message`（runtime-context）→ 其它合成 user 消息 → `session:request/header`、`session:request/context` → `probe:adapter-request#1`（文本回复）→ `session:assistant/message` → `session:step/end` → `agent:agent/turn-stopping` → `session:turn/end`。首轮还有官方 `session/title`、`session/title-llm-request` 与辅助请求 `#2` 夹在其中。

第 4 轮工具两步实测：

`assemble` → `pre-step` → `step/start` → `user/message`（人类 R4）→ `adapter-request#5` → `assistant/message`（含 tool-call 块）→ `tool/call` → `tool/result` → `step/end` → 第二次 `assemble` → 第二次 `pre-step` → `step/start` → `adapter-request#6`（历史末尾 role:`tool`）→ `assistant/message`（最终文本）→ `step/end` → `turn-stopping` → `turn/end`。

要点：

- `agent/inbox/claimed`：`{agent,message,turn}`；`agent.id === agent.session.id === sessionId`；`message.id` 等于最终请求里对应的 durable `user/message.id`；`message.content:[{type:'text',text}]`；`source:{kind:'user',rpcId:<session/prompt 的 requestId>}`。它在 `turn/start` 后、汇编前同步触发。
- `system-prompt/assemble` 监听：`ctx.on('system-prompt/assemble', async (assembly, context, next) => ...)`。`context` 实际键：`agent,modelSelection,scope,session,signal,toolStep`；`session.id === header.id === sessionId`；`header = {version:4,id,createdAt,cwd,isSeeded:false,agentPreset:'standard'}`，`header.parentSession` 不存在（本会话非 subagent/fork）；`context.scope === context.agent` 为真；`signal instanceof AbortSignal` 为真且未 abort。`assembly`（`PromptPresentation`）有 `sections/contexts/variables`，**没有 `tools`**；工具在 waterfall 之后由 `PromptAssembly` 带上。注入前已有 8 个内置 contexts（含两个空文本的 subagent depth）。
- `agent/pre-step` 载荷里 `messages` 只有已领取的人类消息；runtime-context 是随后的默认决策在 step 内合成并提交的。
- 所有四轮 `turn/end.data.reason` 都是 `{kind:'completed'}`。`turn/end` 在 `assistant/message`、`tool/result` 与 `step/end` 之后。
- 同一轮第二步即使上下文未变也会再次触发 `system-prompt/assemble` 与 `agent/pre-step`；但不会再次提交 runtime-context user 消息（见下）。

### 4. 动态上下文、特殊字符与撤回（关键）

探针在 `system-prompt/assemble` 里根据控制文件向 `assembly.contexts` 追加 `{name,text,interpolate:false}`：

- 第 1 轮加入 `probe:memory`（标记 `M2_PROBE_MEM_RETIRED_ALPHA_7f3a`）和 `probe:stable`（文本含 `literal={{model}} {{not_a_variable}}`）。
- 第 2 轮只保留 `probe:stable`（移除 memory）。
- 第 3 轮探针 contexts 传 `[]`。
- 第 4 轮仍为 `[]`，并切换假模型走 `probe_echo` 工具两步。

实测 `user/message`（`source.kind === 'runtime-context'`）：

- `role:'user'`，`content:[{type:'text',text:'<system-reminder>…</system-reminder>'}]`，`source:{ kind:'runtime-context', form:'snapshot', sections:[{name,text},…] }`；`surfaceOp:'append'`。`sections` 只持久化 `name` 和 `text`，**不含 `interpolate`**；但 `interpolate:false` 已在渲染前生效：未知变量 `{{model}}`、`{{not_a_variable}}` 原样保留，最终请求中也是字面量。
- 实测 Host 自带必需 contexts 与探针 contexts 合并在**同一个** runtime-context 快照里，顺序为：内置 `working-directory:current, sandbox:policy, approval:policy, subagent:identity, harness:source, app:web-surface`，然后才到追加的 `probe:*`。
- 首次快照开头：`<system-reminder>\nThe following information describes your current session:\n\n`；变化后的快照开头：`<system-reminder>\nThe following information describes your current session. It replaces earlier versions of this context, including any retained in conversation summaries.\n\n`。正文为各 section 文本以空行连接，末尾 `\n</system-reminder>`。
- 因为内置 contexts 始终存在，第 3 轮“探针 contexts 为空”只会得到**只含内置 contexts** 的新快照，不会走到源码里的整段 `CLEARED` 文本（`Current runtime context: none. Earlier runtime-context snapshots no longer apply.`）。该纯空分支在真实 Host 上本次未触发；需另行隔离内置 contexts 才能实验。

**撤回证据（决定性）**：

| 轮次/最终请求 | runtime-context 消息数 | 最新快照 sections | 旧 memory 标记是否仍在整份最终请求 |
|---|---:|---|---|
| R1 `0001.json` | 1 | 6 内置 + `probe:memory` + `probe:stable` | 是（当前快照内） |
| R2 `0003.json` | 2 | 6 内置 + `probe:stable`（无 `probe:memory`） | **是**：R1 快照作为更早的 user 消息仍在历史中 |
| R3 `0004.json` | 3 | 仅 6 内置（无任何 `probe:*`） | **是**：R1/R2 两个旧快照仍在历史中 |
| R4 `0005.json` / `0006.json` | 3 / 3 | 同 R3；第二步未重复提交 | 是 |

- R2 的新快照 id 不同，文本明确“replaces earlier versions…”，且新快照本身不含旧 memory；但 R1 快照 id 保持不变，其 `content` 原样出现在 R2/R3/R4 最终请求中。R3 连 `probe:stable` 的当前快照也不再有，但 R1/R2 的旧文本仍随历史发送。
- 结论：**只从 `assembly.contexts` 省略条目，只是改变“当前快照”的文本；不会从最终 LLM 请求撤回已准入的旧资料。** 不能据此宣称“暂停/移除后旧记忆不再进入模型请求”。模型仍能看到旧标记。
- 同轮工具第二步（`0006.json`）与第一步（`0005.json`）的 runtime-context 消息 id 完全相同，说明相同 sections 不会在下一步重复准入。

### 5. 工具调用与回执结构

真实事件（`probe_echo` 是探针自带无害离线工具，不是 `codex_image_generate`）：

```json
// tool/call（log-only，无 surfaceOp）
{"turn":4,"step":1,"callId":"probe-call-5","name":"probe_echo","arguments":"{\"value\":\"M2_PROBE_ECHO_ARG_4a1b\"}"}

// tool/result（surfaceOp:"append"，sourceEventSeqs:[<tool/call seq>]）
{
  "turn": 4,
  "step": 1,
  "message": {
    "role": "tool",
    "source": {"kind": "tool", "callId": "probe-call-5"},
    "toolCallId": "probe-call-5",
    "content": [{"type": "text", "text": "{\"echoed\":\"M2_PROBE_ECHO_ARG_4a1b\",\"marker\":\"probe-tool-meta-ok\"}"}],
    "isError": false,
    "id": "<message-id>"
  },
  "meta": {"probeMeta": "probe-tool-meta-ok"}
}
```

- 成功回执没有 `error` 字段；`meta` 来自工具 `output.presentationMeta`，仅在提供时存在。
- 工具步骤的 `assistant/message.data`：`{turn,step,message:{role:'assistant',content:[{type:'tool-call',id,name,arguments}],source:{kind:'model',provider,model},id},usage:{inputTokens,outputTokens},stream:[…]}`，`surfaceOp:'append'`。`stream` 是紧凑记录（`chunk`、`tool-call-chunks`/`text-chunks` 聚合等），不是原始 delta 数组。
- 下一次模型请求 `0006.json` 的最后一条消息 `role:'tool'`，`toolCallId` 与 `tool/call.callId` 相同，`content`/`isError` 与 `tool/result.message` 一致；其最终 `assistant/message` 是新的 `M2_PROBE_REPLY_R4`，不会出现在产生它的那次请求里。
- **未证实**：仓库与已安装 `node_modules` 中未找到 `codex_image_generate` 的定义/实现（仅文档提到名称）。因此其真实回执、附件引用、`meta` 形状本次未实测；上面的 `meta:{probeMeta:…}` 只是通用结构的夹具样例，不能当作 Codex 生图回执合同。
- 未覆盖：失败工具（`isError:true` 与 `error`）、重试 `assistant/attempt`、中止/错误 `turn/end`（`aborted`/`error`/`max-tokens`）。假适配器的 `control.fail:true` 预留了强制抛错入口，但运行器尚未用它做重试/中止断言。

## 后续集成建议

1. **撤回不能靠“下次不传”**。若产品要求暂停一轮、切换项目后旧条目不进入请求，必须保证旧标记在适配器边界最终 `messages` 中消失。源码已读（未在本探针执行）：`dsh-session` 的派生历史由 surface 节点决定；官方 `dsh-compaction-basic` 用 `surfaceOp:{op:'replace',startSeq,endSeq}` + `sourceEventSeqs` 把被压缩区间替换为摘要节点，`RuntimeContextProjection` 在 replacement 引用旧快照 seq 时清空 retained。可评估走官方压缩/替换机制做真实撤销并新增“旧标记不在最终请求”的探针；这会有摘要模型调用/成本与时机问题，本次未验证，不应直接手改日志或假称撤回。
2. **在真实撤销方案落地前**，若无法确保旧资料不再被模型看到，按阶段 2.1 规则先停该项或明确降级，不把“新快照没有该 section”当成已撤回；暂停开关/切项目的验收应检查最终请求全文而不是只看装配列表。
3. **注入实现**：本探针验证的是 waterfall 里 `assembly.contexts.push({name,text,interpolate:false})`。生产若用 `ctx.systemPrompt.context`/agent scope 注册，行为路径相关但未在此探针单独实测；无论哪种，都要记录并核对最终请求中的 `source.sections`、字面量保留、以及旧快照仍在历史这一事实。装配监听每步都会触发，统计“注入次数”应按实际准入的 runtime-context 消息 id，而不是 assemble 次数。
4. **事件订阅**：用全局 `session/event` 时按 `session.id` 过滤；`tool/call` 无 `surfaceOp`，`tool/result` 的 `sourceEventSeqs` 指向配对 call。`turn/end` 只在整轮结束时出现（工具两步一轮只有一个 `turn/end`）。标题辅助调用会使用同一假 provider，但 `purpose:'session-title'` 且带 `system`、无 tools，过滤掉避免误记成功轮次。
5. **真实生图验收**需在获授权的真实 Codex 环境或拿到 `dsh-codex-subscription` 包定义后补验 `codex_image_generate` 的 `tool/result`、附件、失败与角标结构；本夹具可继续复用为外层事件观察器。

## 证据索引（末次运行）

- `evidence/summary.json`：断言通过标记、RPC 结果、请求索引、各轮 runtime-context 全文与 sections、`findings`、完整事件序列。
- `evidence/events.jsonl`：逐条带 `observedAt` 的证据行（`session-event` 含完整原始事件；`agent-event`、`agent-pre-step`、`system-prompt-assemble`、`adapter-request` 含探针字段）。
- `evidence/requests/0001.json` R1、`0003.json` R2、`0004.json` R3、`0005.json` R4 首步、`0006.json` R4 工具后；`0002.json` 为标题辅助调用。
- `evidence/control.json`：最后一次控制状态（仅测试合成标记）。
