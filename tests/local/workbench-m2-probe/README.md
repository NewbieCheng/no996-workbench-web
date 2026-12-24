# M2 原生探针：可观察测试模型（DSH 0.3.0-rc.4）

离线、隔离、零模型费用的原生时序夹具：经 `server/native` 启动**真实官方 Web Host**，注入测试专用假 `LlmAdapter`，捕获适配器边界收到的最终 `GenerateOptions` 全文与 `session/event` / agent 事件载荷。

> 安全边界：只写本目录与测试证据目录；不修改生产源码、安装进正式 profile 或读写真实用户数据。`probe.patch.yml` 仅能注入隔离 Host，探针插件绝不能装进正式 profile。登录 token/cookie 不打印、不落盘，只留内存；Host 日志由启动器脱敏；运行结束只停止本次子进程，临时根确认后可删。

## 文件与运行

- [probe-host.mjs](./probe-host.mjs)：一键运行器。创建 OS 临时目录下的 `DSH_HOME` / workspace / evidence，启动真实 Host，登录换取内存 cookie，发 4 轮消息，断言并写 `summary.json`。
- [probe-plugin.mjs](./probe-plugin.mjs)：测试插件。注册 `no996-probe / m2-probe-v1` 假适配器、无害 `probe_echo` 工具、`system-prompt/assemble` 上下文注入与证据记录器。
- [probe.patch.yml](./probe.patch.yml)：相对路径引用同目录插件的 overlay，仅供隔离 Host 加载。

在仓库根目录：

```bash
# 证据与临时 HOME 都在 OS 临时目录
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2-probe/probe-host.mjs
# 或把本次运行根放到仓库忽略的 .verify 下
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2-probe/probe-host.mjs --out .verify/m2-native-probe
```

通过标准：`assertions: PASS`、退出码 0。检查运行目录下 `evidence/` 中的 `summary.json`、`events.jsonl`、`requests/*.json` 与 `control.json`，区分会话和辅助请求。证据只留本机。

## 外部驱动与请求形状

官方 `/api` 认证 RPC 即可从外部驱动，无需浏览器或 WebSocket：

```js
const login = await fetch(host.loginUrl, { redirect: 'manual' })
const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0] // 不打印
async function rpc(method, args) {
  const res = await fetch(host.origin + '/api/' + method, {
    method: 'POST',
    headers: { origin: host.origin, cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId: crypto.randomUUID(), method, payload: { args } }),
  })
  return (await res.json()).result.value
}
const { sessionId } = await rpc('session/create', { request: { cwd: workspaceDir } })
await rpc('session/selectModel', { request: { sessionId, provider: 'no996-probe', model: 'm2-probe-v1' } })
await rpc('session/prompt', { request: { requestId: crypto.randomUUID(), sessionId, mode: 'queue', content: [{ type: 'text', text: '...' }] } })
```

- `startOfficialHost({ patches:[probe.patch.yml], env:{ NO996_PROBE_OUT: evidenceDir } })` 成功加载本地插件；Host `0.3.0-rc.4`，`session/create` 返回 `agentPreset:"standard"`。适配器必须实现 `listModels()` 并列出目标 model，否则 `session/selectModel` 失败；`session/request/header` 记录所选 provider/model。
- `LlmAdapter.stream(options)` 顶层：`provider, model, messages, tools, toolHistory, sessionId, signal`；**没有 `system`**（系统提示在 `messages[0]`，`role:'system'`、`source.kind:'system-prompt'`）。`messages` 是官方派生后的完整历史，含 `agent-instructions`、`skill-catalog`、`time-context` 等合成 user 消息，不能假设最后一条是 runtime-context。`tools` 为完整 JSON Schema 数组（本探针 34 个，含 `probe_echo`）；`signal` 不可序列化，仅记键名。
- 4 轮产生 5 次对话调用（第 4 轮工具两步）+ 1 次标题辅助调用。`requests/0002.json` 为 `purpose:'session-title'`：单条 user 消息、有 `system`、无 tools，统计对话轮次时应按 `purpose === undefined` 或请求内标记过滤。
- 未实测：浏览器 UI、WebSocket、`dsh plugin --profile web add` 安装路径、通过 profile patch 改 `agent-default-model` 默认值（本探针用 RPC 选型）。

## 事件与动态上下文

- `ctx.on('session/event', (session, event) => ...)` 收到 `session.id` 与完整事件（`type,seq,time,data`，surface 事件带 `surfaceOp`，`tool/result` 带 `sourceEventSeqs`）；`agent/inbox/claimed` 是 **agent 事件**，签名 `({agent,message,turn})`，不是 session 事件。
- 首轮顺序：`session:turn/start` → `agent:agent/inbox/claimed` → `system-prompt/assemble` → `agent/pre-step` → `session:step/start` →（仅首轮）`session:system/message` → 真用户 `session:user/message` → runtime-context `session:user/message` → 其它合成 user 消息 → `session:request/header`、`session:request/context` → 适配器请求 → `session:assistant/message` → `session:step/end` → `agent:agent/turn-stopping` → `session:turn/end`（首轮夹有官方 title 事件与辅助请求）。第 4 轮工具两步：第二步再次触发 `assemble`/`pre-step`，请求历史末尾为 `role:'tool'`，最后 `assistant/message` 为最终文本。`turn/end.data.reason` 均为 `{kind:'completed'}`。
- `system-prompt/assemble` 监听签名 `(assembly, context, next)`：`context` 键为 `agent,modelSelection,scope,session,signal,toolStep`；`assembly` 有 `sections/contexts/variables`，**没有 `tools`**（工具在 waterfall 后由 `PromptAssembly` 附加）；注入前已有 8 个内置 contexts。`agent/inbox/claimed` 的 `message.id` 对应最终请求中的用户消息 id，`source:{kind:'user',rpcId}`。
- 探针在 `system-prompt/assemble` 向 `assembly.contexts` 追加 `{name,text,interpolate:false}`（R1 加 `probe:memory` 与 `probe:stable`，R2 仅 stable，R3/R4 为空）。生成的 `user/message`：`role:'user'`、`content:[{type:'text',text:'<system-reminder>…</system-reminder>'}]`、`source:{kind:'runtime-context', form:'snapshot', sections:[{name,text}]}`、`surfaceOp:'append'`。`sections` 不持久化 `interpolate`，但 `interpolate:false` 已生效：`{{model}}`、`{{not_a_variable}}` 原样保留。
- 内置 contexts（`working-directory:current, sandbox:policy, approval:policy, subagent:identity, harness:source, app:web-surface`）与探针 contexts 合并在同一份快照中，内置在前。快照开头首份为 “The following information describes your current session:”，变化后为 “It replaces earlier versions of this context…”。因为内置 contexts 始终存在，探针 contexts 为空时仍生成仅含内置 contexts 的新快照，**不会触发**源码中的 `CLEARED` 分支（需另行隔离内置 contexts 才能实验）。
- **关键结论（撤回）**：只从 `assembly.contexts` 省略条目只会改变“当前快照”文本，不会撤回历史中旧快照。最终请求中 runtime-context 消息数 R1=1、R2=2、R3=3、R4=3/3，R1 的旧 `probe:memory` 标记在 R2/R3/R4 完整历史中仍然存在；同轮工具第二步与第一步的 runtime-context 消息 id 相同，不会重复准入。因此不能声称“暂停/移除后旧记忆不再进入模型请求”，验收必须检查最终请求全文而非只看装配列表。

## 工具回执与未证实项

- `tool/call` 为 log-only（无 `surfaceOp`）；`tool/result` 带 `surfaceOp:'append'`、`sourceEventSeqs:[<tool/call seq>]`，`message.role:'tool'`、`source:{kind:'tool',callId}`、`toolCallId`、`content`/`isError`。成功回执无 `error` 字段；`meta` 来自工具 `output.presentationMeta`（仅提供时存在）。`assistant/message.data` 含 `{turn,step,message:{role:'assistant',content:[{type:'tool-call',id,name,arguments}],source:{kind:'model',provider,model}},usage,stream}`，`stream` 是紧凑记录而非原始 delta 数组。下一次请求末尾 `role:'tool'` 与 `tool/result.message` 一致，最终 assistant 回复不出现在产生它的请求里。
- **未证实**：仓库与已安装 `node_modules` 中未找到 `codex_image_generate` 的定义/实现（仅文档提到名称），其真实回执、附件引用与 `meta` 形状未实测；夹具中的 `meta:{probeMeta:…}` 不是 Codex 生图合同。未覆盖失败工具（`isError:true`/`error`）、重试 `assistant/attempt`、中止/错误 `turn/end`；假适配器预留 `control.fail:true` 但运行器尚未用它断言重试/中止。

## 集成建议

1. **真实撤回**不能靠“下次不传”：若要求暂停一轮或切换项目后旧条目不进入请求，必须让旧标记从最终 `messages` 消失。源码路径（本探针未执行）：官方 `dsh-compaction-basic` 用 `surfaceOp:{op:'replace',startSeq,endSeq}` + `sourceEventSeqs` 替换旧快照 seq，`RuntimeContextProjection` 在引用旧快照 seq 时清空 retained。可据此做真实撤销探针；方案落地前按阶段 2.1 规则先停该项或明确降级，不把“新快照无 section”当成已撤回。
2. **注入实现路径**：本探针验证 `assembly.contexts.push`；生产若用 `ctx.systemPrompt.context`/agent scope 注册，路径相关但未单独实测。无论哪种，都需核对最终请求中的 `source.sections`、字面量保留与旧快照仍在历史这一事实；统计注入次数应按实际准入的 runtime-context 消息 id，而不是 assemble 次数。
3. **事件订阅与统计**：全局 `session/event` 按 `session.id` 过滤；`tool/result.sourceEventSeqs` 配对 `tool/call`；`turn/end` 只在整轮结束出现；标题辅助调用用同一假 provider，需按 `purpose:'session-title'` 过滤。
4. **真实生图验收**需在授权环境或拿到 `dsh-codex-subscription` 包定义后补验 `codex_image_generate` 的回执、附件、失败与角标结构；本夹具可继续作为外层事件观察器。
