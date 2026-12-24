# M2 记忆增强 · 隔离集成与浏览器验收（QA）

本目录只包含测试代码（不修改生产源码）。所有 Host 测试在 OS 临时目录创建独立的 `DSH_HOME`、workspace 与 data root，使用自动分配的回环端口 `0`、真实官方 `@deepseek-ai/dsh` `0.3.0-rc.4` Web Host 与离线假模型探针（`no996-probe / m2-probe-v1`）；**不调用真实模型、不访问网络、不读写真实用户 profile/数据**，登录 token/cookie 只保留在内存，不落盘、不打印。测试依赖仓库自带 Node：

```sh
node_modules/node/bin/node.exe --experimental-strip-types <file>
```

## 文件与运行

| 文件 | 作用 |
|---|---|
| `harness.mjs` | 临时根 / `dsh plugin --profile web add` 安装 / 启动官方 Host / 登录换内存 cookie / RPC / HTTP API / 探针证据解析 / `turn` 驱动与 `Checks` 汇总。 |
| `probe-plugin.mjs`、`probe.patch.yml` | 离线 QA 探针（由 `tests/local/workbench-m2-probe/` 扩展）：假 `LlmAdapter`、`probe_echo`、`control.holdMs`（轮次中轮询 overview）、`control.toolName/toolArgs`（真实官方 `read` 多步）、请求全文与事件快照。 |
| `official-native.integration.mjs` | 真实 Host + 仅记忆包：原生自动召回、单块/不插值、暂停撤回、恢复、跨会话、同 turn 多步工具、重启持久化。 |
| `dual-link.integration.mjs` | 双包（先 memory 后 knowledge）：11 目录 bootstrap、知识召回、归集默认关/会话开关/03 收集箱 pending 文件、外部改源→stale/needsReview、显式 `/auto/restore`、删除源→不复活、重启，以及记忆单装/知识库单装降级。 |
| `browser-e2e.mjs` | 真实 headless Chrome（`playwright-core`，`CHROME_PATH` 可覆盖）+ 真 Host + 双包 + 假模型：原生输入区开关、真实浏览器对话、右栏记忆证据、暂停/恢复双向同步、主面板 traces/settings。 |
| `client-static.test.mjs` | 构建产物 `lib/client.js` 与源码静态校验：`conversation.input.right` 注册 `no996.memory.toggle`、右栏节、主面板 traces/设置钩子、文案、旧“未接入/未挂载”文案清除、样式作用域（无 iframe）。 |

在仓库根目录运行：

```sh
# 1) 原生自动召回 / 暂停撤回 / 多步工具 / 重启（约 20s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/official-native.integration.mjs
# 2) 双包归集与来源守卫 + 单装降级（3 个 test，约 38s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/dual-link.integration.mjs
# 3) Client 静态校验（<1s）
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/client-static.test.mjs
# 4) 真实浏览器 E2E（headless Chrome；需本机 Chrome 或用 CHROME_PATH 指定，约 40s）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-m2/browser-e2e.mjs
```

证据默认写到 `.verify/m2-qa/<suite>-<UTC 时间戳>/`（已被仓库忽略）：`summary.json`（逐项断言、产物 sha256/mtime、致命错误）、`probe-genN/events.jsonl` 与 `requests/*.json`（适配器边界最终 `GenerateOptions` 与脱敏事件）、`auto-state.json`、`collected-inbox-file.md`（dual-link）、`browser.log` 与 `0x-*.png`（browser-e2e）。

## 验收要点

- **official-native**：最终请求由假 `LlmAdapter.stream` 收到的 `messages` 全文验证。R1 仅含 1 份 `<workbench_memory_context>` 与 1 个 turn marker，`{{model}}` 等原样不插值；overview 捕获 `claimed → assembled → carried → completed`；暂停后下一轮最终请求无上下文块、无 marker、无旧规则正文、不生成短摘记，并在 `session/event` 看到对旧快照 seq 的 `user/message surfaceOp replace`（`source.form:"recall"`）；恢复/跨会话/重启后仍正确；同 turn 多步 `read` 工具只提交 1 份 runtime-context 且只 replace 一次，第二步最后消息为真实 `role:"tool"`；短摘记达到 4 条后正式记忆仍被召回。
- **dual-link**：`/bootstrap/preview` 列出 11 目录且全 `missing` 不落盘，confirm 创建且无冲突。默认 `autoAggregate:false` 时归一化知识召回成功且归集 `not_requested/auto_aggregate_off`、03 无新文件；全局开启但会话未开时 `session_not_enabled`；`POST /auto/aggregate {enabled:true}` 后生成唯一 `03-收集箱/03-聊天记录/<时间>-记忆摘记….md`（frontmatter `status: pending`、来源和 turn key 正确，不复制全聊）。改源后 `/sync` + `/auto/revalidate` 标 `stale/needsReview/HASH_CHANGED` 且旧/新 hash 都不泄漏、后续请求不含内容；对未知或已删源 `/auto/restore` 返回 409，有效源恢复后下一轮只含新正文；删除源在重启后仍不复活；单装时记忆侧归集降级为 `not_available/no_knowledge_provider` 不 500，知识库侧正常初始化/搜索且无锁冲突。
- **browser-e2e**：真实官方 Client 挂载输入区开关 `[data-workbench-memory-toggle]`（图标型大脑 SVG：已连接绿色、暂停/关闭换色、未连接红色，`title`/`aria-label` 说明连接状态；无可见状态文字）、右栏 `[data-workbench-memory-summary]` 与主面板 `[data-workbench-memory-panel]`；选择 `M2 Probe Deterministic` 在原生 composer 发送一轮后页面出现回复，右栏显示 `completed/assembled`、阶段链 carried 计数、记忆/知识条目并生成短摘记。点击右栏暂停后右栏与输入区同步为已暂停，等待 >2s 轮询不回弹；输入区恢复后双向同步、Host overview `paused:false`。主面板 traces 显示原生每轮注入/自动召回状态且无旧“未接入”文案；设置卡默认 `autoRecall=true, shortNotes=true, autoAggregate=false, retentionDays=7`，保存后 Host 持久化新值（`aggregateEnabled` 仍按会话级开关为 false），页面无 `pageerror`/console error。
- **client-static**：4 项静态断言覆盖 manifest/bundle 封装、输入区注册、右栏/主面板/设置钩子、样式作用域与无 iframe。

## 已修复缺陷回归

- overview 状态形状错误（`pendingPauses`/`sessions` 误当对象处理）已修复并由 paused/aggregateEnabled/双向同步断言覆盖。
- `auto.ts` `load()` 竞态（首个 overview 读到空状态）已修复（共享 in-flight promise）并有重启持久化断言。
- 短摘记挤占正式记忆（4 条 note 填满召回上限）已修复：短摘记按 goal 去重、单块最多 2 条 note，并提高正式记忆/知识基础分。

## 未覆盖 / 诚实边界

- 仅验证 Windows + 仓库内置 Node 24 + 官方 DSH `0.3.0-rc.4` + 本机 Chrome headless；未验证其他浏览器、桌面安装器、真实模型/真实 Codex 额度、跨 HOME 共享。
- 测试使用离线假 `LlmAdapter`，只证明工程链路/原生事件/最终请求事实，不代表模型智能质量；标题等辅助请求同样由假模型返回固定文本。
- `source.sections` 元数据副本会随请求快照出现（`messages` 文本只应有 1 份标签），测试按文本计数并允许 raw 中 content + 元数据各 1 份。
- 浏览器 E2E 在官方首页草稿态验证输入区与随后原生会话轮，未覆盖移动端/窄屏及生产桌面壳；多步工具/删除/恢复等 UI 仅验证到单步真实对话与右栏/主面板渲染，多步、删除、重启由 Host 集成测试覆盖。
