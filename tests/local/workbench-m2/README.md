# M2 记忆增强 · 隔离集成与浏览器验收（QA）

本目录只包含 **测试代码**（不修改生产源码）。所有 Host 测试均在 OS 临时目录中创建独立的 `DSH_HOME`、workspace、data root，使用自动分配的 loopback 端口 `0`、真实官方 `@deepseek-ai/dsh` `0.3.0-rc.4` Web Host 与离线假模型探针（`no996-probe / m2-probe-v1`），**不调用真实模型、不访问网络、不读写真实用户 profile/数据**。登录 token/cookie 只保存在内存，不落盘、不打印。

测试必须通过仓库自带的 Node 运行：

```sh
node_modules/node/bin/node.exe --experimental-strip-types <file>
```

## 文件

| 文件 | 作用 |
|---|---|
| `harness.mjs` | 临时根 / `dsh plugin --profile web add` 安装 / 启动官方 Host / 登录换取内存 cookie / RPC / HTTP API / 探针证据解析 / `askTurn()` 轮次驱动与 `Checks` 证据汇总 |
| `probe-plugin.mjs`、`probe.patch.yml` | 离线 QA 探针（由 `tests/local/workbench-m2-probe/` 扩展）：假 `LlmAdapter`、`probe_echo`、`control.holdMs`（轮次进行中轮询 overview）、`control.toolName/toolArgs`（真实官方 `read` 工具多步）、请求全文快照与 `session/event` 记录 |
| `official-native.integration.mjs` | 真实 Host + 仅记忆包：原生自动召回、单块/不可插值、暂停撤回、恢复、跨会话、同 turn 多步（`read` 工具两步）、重启持久化 |
| `dual-link.integration.mjs` | 双包（先 memory 后 knowledge）：11 目录 bootstrap、知识召回、归集默认关/会话开关/03 收集箱 pending 文件、外部改源 → stale/needsReview、显式 `/auto/restore`、删除源 → 不复活、重启；以及记忆单装无 provider、知识库单装 |
| `browser-e2e.mjs` | 真实 headless Chrome（playwright-core）+ 真 Host + 双包 + 假模型：原生输入区开关、真实浏览器对话、右栏记忆真实证据、暂停/恢复双向同步、主面板 traces/原生轮/设置保存 |
| `client-static.test.mjs` | 构建产物 `lib/client.js` 与源码静态校验：`conversation.input.right` 注册（`no996.memory.toggle`）、右栏节、主面板 traces/设置钩子、文案、旧“未接入/未挂载”文案清除、样式作用域 |

## 运行

在仓库根目录：

```sh
# 1) 原生自动召回 / 暂停撤回 / 多步工具 / 重启（约 20s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/official-native.integration.mjs

# 2) 双包归集与来源守卫 + 单装降级（3 个 test，约 38s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/dual-link.integration.mjs

# 3) Client 静态校验（<1s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/client-static.test.mjs

# 4) 真实浏览器 E2E（headless Chrome；需本机 Chrome，可用 CHROME_PATH 覆盖，约 40s）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2/browser-e2e.mjs
```

测试默认把证据写到 `.verify/m2-qa/<suite>-<UTC 时间戳>/`：

- `summary.json`：逐项断言（passed/failed 计数）、产物 sha256 与 mtime、致命错误；
- `probe-genN/events.jsonl`、`probe-genN/requests/*.json`：适配器边界最终 `GenerateOptions` 快照与 session/agent 事件（脱敏，仅合成数据）；
- `auto-state.json`、`collected-inbox-file.md`（dual-link）：引擎私有状态与 03 收集箱真实归集文件副本；
- `browser.log`、`0x-*.png`（browser-e2e）：关键操作日志与截图。

## 末次全绿结果（产物哈希）

记忆 Host `lib/host.js` sha256 `36d181282d30…`（mtime 2026-12-19T10:07:28Z）、记忆 Client `lib/client.js` sha256 `8277e396bd7c…`（10:08:42Z）、知识库 Host `lib/host.js` sha256 `c1f0c6e6bb9d…`（09:43:20Z）。

| 套件 | 通过/失败 | 证据目录（`.verify/m2-qa/`） |
|---|---:|---|
| `official-native.integration.mjs` | 180 / 0 | `official-native-2026-12-19T10-14-55-703Z/` |
| `dual-link.integration.mjs`（主流程） | 214 / 0 | `dual-link-2026-12-19T10-14-55-697Z/` |
| `dual-link` · 记忆单装 | 15 / 0 | `single-memory-2026-12-19T10-15-15-762Z/` |
| `dual-link` · 知识库单装 | 14 / 0 | `single-knowledge-2026-12-19T10-15-25-438Z/` |
| `browser-e2e.mjs` | 86 / 0 | `browser-e2e-2026-12-19T10-14-17-650Z/` |
| `client-static.test.mjs` | 4 / 0 | 控制台（无外部证据） |

旧测复跑（`.verify/m2-qa/logs/`）：`memory-engine/*.test.ts` 37/37、`workbench-knowledge/*.test.mjs` 37/37、`workbench-memory-native/host-config + host-adapter` 7/7；另外 `memory-native/client-static.test.mjs` 4/4、`memory-native/official-host.integration.mjs` 1/1 也通过。

## 验收证据要点

### official-native（最终请求 = 假适配器 `LlmAdapter.stream` 收到的 `messages` 全文）

- **单块注入**：R1 只在 `messages` 文本里出现一次 `<workbench_memory_context>` 与一次 `workbench-memory-turn:<turnKey>`（`source.sections` 元数据副本不重复计数；raw 中出现 2 份属于 content + source 的正常重复）；`no996.memory.recall` section 只 1 份；`{{model}}`、`{{not_a_variable}}` 原样保留，未插值；block 不含用户提问原文。
- **阶段**：在途轮询 overview 捕获 `claimed → assembled → carried → completed`；R1 最终 `status:"completed"`、`recallOutcome:"assembled"`、`carriedAt/markerObservedAt` 非空、item `kind:"memory", stage:"carried"`；`aggregate.state:"not_requested", reason:"auto_aggregate_off"`；M1 短摘记生成（goal=用户问题摘要、result=模型回答、sources 含正式记忆 id/title）。
- **暂停撤回**：`POST /auto/pause {paused:true}` 后 overview `paused:true`；下一轮 overview `status:"skipped", admitted:false, paused:true, items:[], noteId:null, aggregate:{state:"skipped",reason:"paused"}`，不发新短摘记；最终请求文本 0 个 `<workbench_memory_context>`、0 个 marker、0 个 recall section，raw 中无旧规则正文（`不添加大段促销文字/模板字面量/{{model}}` 等），历史保留“工作台已撤回上轮…”占位。
- **撤回机制**：官方 `session/event` 里可见对 R1 `runtime-context` 快照 seq 的 `user/message` `surfaceOp:{op:"replace",startSeq:seq,endSeq:seq}`，`source.form:"recall"`。
- **恢复/跨会话**：`paused:false` 后下一轮再次注入且只含本轮 marker；新会话 B 在同一 workspace 独立召回；A 的 pending pause 不被 B 轮消费（overview 与持久化 auto-state 均验证）。
- **多步工具**：同一 turn 用真实官方 `read` 工具读取临时 workspace 文件，假模型两步调用；overview `items` 中 `memory` 只 1 条 carried；session/event 中该 turn 只提交 1 个含记忆的 `runtime-context`、只发生 1 次 replace；两个请求各只含 1 块且 marker 属于同一轮；第二步最后一条消息为真实 `role:"tool"` 结果。
- **重启**：同一 `DSH_HOME`/data root 重启 Host 后，先前的 pending pause 仍生效（暂停轮最终请求无任何旧块/旧正文），`paused:false` 后续问再次正常召回并只含当前轮 block；旧轮次 marker 不再出现在历史中；A/B 两会话 turns/notes 持久化计数正确。
- **短摘记去重/保底（DEFECT-3 修复后回归）**：累计 4 条以上短摘记时，正式记忆仍与去重后的 note 一同 `carried`，不再被 note 挤掉。

### dual-link（真实双包 + 官方 Host，公开 HTTP）

- bootstrap：`/bootstrap/preview` 返回精确 11 个目录且全 `missing`、未创建磁盘目录；`/bootstrap/confirm` 创建 11 目录且 `conflicts:[]`。
- 默认 `autoAggregate:false`：R1 成功召回正式知识文档（`kind:"knowledge", rel:"06-知识与方法论/主图规范.md"`，block 含 `[知识 <rel> r…]` 与原文档摘录），overview source 记录 `state:"valid"` 并保存内容 sha256，note.sources 含该知识来源与 hash；`aggregate.state:"not_requested", reason:"auto_aggregate_off"`；`03-收集箱` 无新文件。
- 全局开启 `autoAggregate:true`、会话未开：R2 完成轮 `aggregate.state:"not_requested", reason:"session_not_enabled"`，`03-收集箱` 仍无文件。
- `POST /auto/aggregate {enabled:true}` 后 overview `aggregateEnabled:true`；R3 完成轮 `aggregate.state:"aggregated"`，`rel` 指向 `03-收集箱/03-聊天记录/<时间>-记忆摘记….md`（`providerStatus:"pending"`）；磁盘只新增这一个文件，frontmatter 含 `status: pending`、`source: memory-collection`、`turn_key: "<本轮 turnKey>"`、`sources: [...]`（含文档 rel 与旧 hash），正文含 `目标/结果` 短摘记，不复制全聊。
- 外部改写磁盘源文档 + `/sync`：`POST /auto/revalidate` 返回 `checked>=1` 且 `stale` 含该来源；overview source 变为 `state:"stale", stale:true, needsReview:true, reason:"HASH_CHANGED"`，仍保留旧 hash、不泄漏新 hash；后续新轮 overview `recallOutcome:"empty"`，最终请求 0 块/0 marker/0 recall section，raw 中既无旧正文也无新正文、无新旧 hash，且不新增 03 文件。
- 显式恢复：`POST /auto/restore` 对未知 ref 返回 409 且来源仍 stale；`{ref:"06-知识与方法论/主图规范.md"}` 返回 200 `restored:true`、`previousHash` 为旧 hash、`hash` 为新 hash、`notesRestored>=1`；overview source 恢复 `valid`、`stale:false`、`needsReview:false` 且有 `restoredAt`；下一轮 block 含新正文 `深色背景`，不含旧正文/旧 hash/旧轮 marker。
- 删除源文档 + `/sync`：`/auto/revalidate` 报告 `missing`（或 `unavailable`）含该来源；overview source 变为 `missing/unavailable`、`stale/needsReview:true`；`/auto/restore` 对被删源返回 409 `{restored:false,error.code:"SOURCE_NOT_RESTORED"}` 且状态保持 invalid；后续轮、Host 重启后的首个 overview/后续轮的最终请求均不含已删除源正文/hash/rel 前缀，也不新增 03 文件；重启后 `/auto/restore` 仍 409。
- 单装：记忆单装 `knowledgeAvailable:false`，开启归集后完成轮 `aggregate.state:"not_available", reason:"no_knowledge_provider"`，无 500、正常生成摘记与召回；知识库单装 `/api/workbench-knowledge/*` 正常初始化/建文档/搜索/树，`/api/workbench-memory/meta` 不被提供，无崩溃、无锁冲突。

### browser-e2e（真实官方 Client + Host + 双包 + 假模型）

- 首页真实挂载输入区开关 `[data-workbench-memory-toggle]`（`conversation.input.right` 注册 `no996.memory.toggle`）：文案 `记忆：开启`、`data-nwm-auto-state="enabled"`、`aria-pressed="false"`。
- 从官方模型菜单选择 `M2 Probe Deterministic`（`no996-probe`），在原生 composer（`[data-composer-input]`）输入并发送真实一轮；页面出现假模型回复；Host overview 侧该轮 `completed/assembled`，`items` 同时有 `memory:"主图风格规则"` 与 `knowledge:"主图规范"` 且均 `carried`，生成 note。
- 原生会话右栏 `[data-workbench-memory-summary]` 挂载于 `data-session-panel-section="no996.memory.summary"`：`data-nwm-side-state="ready"`；`[data-nwm-side="auto-turn"]` 的 `data-nwm-turn-key` 与本轮 `turnKey` 一致、`completed/assembled`；阶段链 `retrieved/assembled/carried` 计数均 ≥2 且 carried 只按 `stage==="carried"` 计；列表同时显示记忆项（`主图风格规则`，`data-nwm-item-stage="carried"`）与知识项（`主图规范`、rel 可见）；`[data-nwm-side-action="pause"]` 可用、`aria-pressed="false"`、文案含 `暂停本次`。
- 点击右栏暂停：`aria-pressed="true"`、文案 `恢复本轮记忆`、摘要出现 `[data-nwm-side="paused"]`（含“已暂停”）；输入区开关同步 `aria-pressed="true"`、`data-nwm-auto-state="paused"`、文案 `记忆：已暂停`；Host overview `paused:true`、auto-state `pendingPauses` 有该会话；等待 2.6s 跨过 2s 轮询后双方状态不回弹。
- 点击输入区开关恢复：输入区回到 `记忆：开启`/`aria-pressed=false`/`enabled`；右栏按钮回到 `暂停本次`/`aria-pressed=false`；`[data-nwm-side="paused"]` 移除；Host overview `paused:false`、pendingPauses 清空；2.6s 后仍一致。
- 主面板 `[data-workbench-memory-panel]` → `[data-nwm-tab="traces"]`：`[data-workbench-memory-auto]` 状态含 `原生每轮注入 · 在线`/`原生链路运行中`/`自动召回设置：开启`/`短规则摘记：开启`，无 `召回执行器未挂载`、无 `自动召回未接入`；`li[data-auto-turn-key="<本轮 turnKey>"]` 显示 `completed/assembled`、阶段链 carried≥2、记忆条目 carried、归集 `not_requested` 及 `auto_aggregate_off`。
- 设置卡 `[data-workbench-memory-auto-settings]`：默认 `autoRecall=true`、`shortNotes=true`、`autoAggregate=false`、`retentionDays=7`；勾选 `autoAggregate`、保留 9 天并保存 → 提示 `自动记忆设置已保存。`；Host overview 持久化 `autoAggregate:true, retentionDays:9`，`aggregateEnabled` 仍为 `false`（会话级单独开关），设置控件刷新后保持新值。页面 `pageerror=0`、`console error=0`。
- 证据截图：`browser-e2e-2026-12-19T10-14-17-650Z/01-native-session-turn.png`、`02-right-rail-real-evidence.png`、`03-paused-synced.png`、`04-paused-stable.png`、`05-resumed-synced.png`、`06-main-panel-traces-settings.png`。

## 过程中发现并已由实现侧修复的缺陷（回归已覆盖）

1. **overview 用错状态形状**（`plugins/workbench-memory/src/host.js`）：`autoOverview` 曾用 `state.pendingPauses[sid]`/`state.sessions[sid]` 读取 `listState()` 返回的数组，导致 `overview.paused`、`overview.aggregateEnabled` 恒为 `false`。修复后以数组 `some/find` 判断；本目录断言 `overview paused true`、`aggregateEnabled true after enabling`、浏览器双向同步均通过。
2. **首次/重启 overview 竞态**（`server/memory-engine/auto.ts`）：`load()` 在 `readFile` 完成前置 `loaded=true`，`status()` 未串行化，`autoOverview` 的 `Promise.all` 让 `getSettings/listState` 提前读到 `state=null`，导致 Host 启动后首个 overview 返回空 turns/notes 与默认设置。修复后 `load()` 共享 in-flight promise；重启持久化断言通过。
3. **短摘记挤占正式记忆**（`server/memory-engine/auto.ts`）：同一绑定累计 4 条短摘记后填满 `maxRecallItems=4`，正式 MyBrain 规则不再被召回。修复后短摘记按 goal 归一化去重、单块最多 2 条 note，并提高正式记忆/知识基础分；本目录 `A5/B2 formal memory rule still recalled ... (not starved)` 断言通过。

## 未覆盖 / 诚实边界

- 仅验证 Windows + 仓库内置 Node 24 + 官方 DSH `0.3.0-rc.4` + 本机 Chrome headless（`CHROME_PATH` 覆盖），未验证其他浏览器、桌面安装器、真实模型/真实 Codex 额度、跨 HOME 共享。
- 测试使用离线假 `LlmAdapter`，只验证工程链路/原生事件/最终请求事实，不代表模型智能质量；标题生成等辅助请求同样由假模型返回固定文本。
- `source.sections` 元数据副本会随请求快照重复传输（`messages` 文本中只有 1 份标签），测试按文本计数并在 raw 检查中允许该元数据重复；`A5 raw marker occurrences=2` 即 content + section 元数据各 1。
- 浏览器 E2E 在官方首页草稿态（`/`）验证真实输入区组件与随后原生会话轮；未覆盖移动端/窄屏布局及生产桌面壳；多步工具/删除/恢复来源 UI 仅验证了单步真实对话与右栏/主面板渲染，多步/删除/重启由 Host 集成测试覆盖。
