# 阶段二交接：自动记忆与知识联动（M2，2026-12-19）

分支：`feat/desktop-plugin`（本轮未 commit / push / 发布）。
基线：`6120d4f`。工作树含阶段一既有的未提交改动，本文件只记录本轮新增与验证。

## 交付物

| 包 | 版本 | 产物 |
|---|---|---|
| `no996-workbench-memory` | `0.2.0` | `dist/phase2/no996-workbench-memory-0.2.0.tgz` |
| `no996-workbench-knowledge` | `0.2.0` | `dist/phase2/no996-workbench-knowledge-0.2.0.tgz` |
| 校验清单 | — | `dist/phase2/SHA256SUMS.txt` |

打包命令：`node_modules/node/bin/node.exe scripts/package-plugins.mjs`（默认输出 `dist/phase2`；可用 `--phase=phase1` 重新生成旧目录，`--skip-build` 跳过重建）。`dist/` 不入库。

## 已实现

### 自动记忆引擎（新增，不替换 M1 旧引擎）

- `shared/memory-auto-contract.ts`、`server/memory-engine/auto.ts`：独立状态 `workbench/memory-engine/auto-state.json`，原子写；损坏时降级且不覆盖原文件。
- 固定轮键由空间、工作区、会话、轮次、用户消息 ID 生成；重复 claim/complete 幂等。
- 无副作用 `previewRecall` 与有副作用 `assemble` 分离；只追加一块 `<workbench_memory_context>`，标签内带本轮 marker 与 `interpolate:false`，不重复用户原文。
- 阶段证据：`retrieved → assembled → carried → referenced`；只有官方运行快照里实际出现本轮 marker 才升为 `carried`，只有回答末尾带对应引用才记 `referenced`。
- 规则短摘记：仅成功完成的用户轮生成，含目标、结果、未完成项、来源；私有短期、可过期；按 bindingKey 隔离；同目标旧摘记在召回时去重，单块最多 2 条，不能挤占正式记忆/知识。
- 自动生成的长期候选只进入 MyBrain `pending` 提案，不自动接受；回放、子代理、暂停/失败轮不生成。
- 绘图回执：仅 `codex_image_generate`；`delivered` 必须同时有成功工具结果与真实附件引用，否则 `failed` 并保留原因；不额外读图或生图。
- 来源守卫：知识源 hash/删除/归档/不可用会标记 `stale/missing/unavailable`，同时把相关条目、摘记置待复核并阻止召回；只有显式 `restoreSource` 重新确认当前版本后才恢复。

### 官方 Host 原生接线

- `plugins/workbench-memory/src/native.js` 与 `src/host.js`：监听官方 `agent/inbox/claimed`、`system-prompt/assemble`、`session/event`（`user/message`、`assistant/message`、`tool/call`、`tool/result`、`turn/end`），通过官方 RPC 对话链路工作，不另建聊天或模型调用。
- **撤回机制**：每轮 `turn/end` 后，用官方 `Session.append('user/message', …, { surfaceOp: { op:'replace', startSeq, endSeq }, sourceEventSeqs:[seq] })` 仅替换本插件写入的那一个 runtime-context 快照节点为中性撤回条。下一轮启用时重新生成新快照，因此最终请求中只出现一份当前记忆块；暂停、长期关闭或重启后旧记忆块与规则正文不再留在历史请求里。会话恢复时也会清理遗留插件快照。
- 会话绑定接受官方 `session-*` ID；同时读取知识库会话项目绑定补充内存 project scope。
- 只读配置（`allowWrites:false`）不启用自动写入引擎。
- 自动接口：`GET /auto/overview[?sessionId&limit]`、`GET /auto/status`、`POST /auto/settings`、`POST /auto/pause {sessionId,paused}`、`POST /auto/aggregate {sessionId,enabled}`、`POST /auto/revalidate`、`POST /auto/restore {ref}`。
- “本次不用”可在发送前设置下一轮，也可在活动轮中设置；整轮结束后自动恢复，长期设置不变，历史不删除。活动轮内恢复会重新接纳该轮。
- 多步/重试复用同一轮键；每个最终请求最多一份记忆块、轮次只产生一条短摘记。

### 知识库桥与归集

- `shared/knowledge-bridge-contract.ts`、`plugins/workbench-knowledge/src/host.js`：`ctx.provide('no996KnowledgeV1', bridge)`，仅进程内 Cordis service，不新增公开 HTTP 端点。
- `searchAuthorized` 仅检索正式文档（排除历史归档、收集箱、私有元数据、越界/软链/二进制/超限），返回实时 hash/revision；`resolveAuthorized` 实时核验来源；`onChange` 通知文档变化。
- `offerCollection` 仅在 `03-收集箱/03-聊天记录/<时间戳>-记忆摘记 · <主题>.md` 新建 `status: pending` 文件，wx 不覆盖，`dedupeKey=memory:<turnKey>`，来源白名单最多 20 条；未初始化/缺根/只读一律拒写。
- 归集默认关闭且仍需按会话开启；开启后只写入收集箱待确认，不直接改正式库。无知识库时诚实记录不可用且不影响记忆。
- `getSessionBinding(sessionId)` 只读当前知识会话绑定，供记忆作用域隔离使用。
- 记忆 Host 对原始检索词做 CJK bigram/英文词扩展后调用授权检索，避免整句查询无法命中知识正文。

### 界面

- `conversation.input.right` 注册 `no996.memory.toggle`（order 80）：开启/已暂停/已关闭/未连接/未知；点击调用 `/auto/pause`，与右栏通过模块信号同步。
- 右栏 `MemorySummary`：原生链路状态、最新一轮真实四阶段计数与逐条证据、暂停/恢复、短摘记、绘图回执、归集本会话开关、来源待复核与“重新确认”、只读旧作用域/待审提案/历史审计。
- 主面板 traces 页：全局原生自动记忆轮次、自动记忆设置（召回、短摘记、允许归集、保留天数，带 revision CAS）；旧引擎审计保留并标注为只读历史；旧引擎状态卡改由原生 auto 状态驱动。
- 样式自限定在 `.nwm-input*` / `.nwm-auto-*` 等自有根；窄屏/暗色复用已有令牌；页面卸载清理定时器与订阅。

## 实测证据（2026-12-19）

| 验证 | 结果 |
|---|---|
| `tsc -p tsconfig.local.json --noEmit --pretty false` | 通过，0 错误 |
| `npm run test:local` | **224 / 224** 通过（含旧 M1 回归、自动引擎 16 项、知识桥、契约、Host 适配） |
| `tests/local/workbench-m2/official-native.integration.mjs` | **180 / 180** 断言通过：真实官方 Host + 临时 HOME + 假模型；R1 最终请求唯一记忆块、阶段 `claimed→assembled→carried→completed`、短摘记；暂停后最终请求全文无旧块/规则正文；恢复、跨会话摘记、多步工具轮不重复、重启不复活旧块、完整 overview/状态持久化。证据 `.verify/m2-qa/official-native-*` |
| `tests/local/workbench-m2/dual-link.integration.mjs` | **214 / 214** 断言通过：记忆+知识双装真实 Host；知识召回、默认关归集、显式开启只写一条 pending、重启幂等、源修改后 stale/待复核且不召回旧内容、显式 restore 恢复、删除后重启不复活。证据 `.verify/m2-qa/dual-link-*` |
| 同测试文件的单装矩阵 | 仅记忆 **15 / 15**、仅知识 **14 / 14** 通过 |
| `tests/local/workbench-m2/browser-e2e.mjs` | **86 / 86** 检查通过：真实官方 Host + 双包 + 假模型 + Chromium；输入区开关注入/暂停/恢复、右栏真实轮次证据、主面板原生 traces 与设置、窄屏/暗色、0 page/console error。证据 `.verify/m2-qa/browser-e2e-*` |
| `tests/local/workbench-memory-native/browser-e2e.mjs` | 12 项检查通过，0 page/console error（旧断言已同步 M2） |
| `tests/local/workbench-first-phase/browser-e2e.mjs` | 11 项检查通过，0 page/console error；右栏原生状态与已接线暂停按钮、双主题/窄屏回归 |
| 交付包隔离安装（`.verify/m2-own/verify-package.mjs`） | 两份 `0.2.0` tgz 在空临时 DSH_HOME 用官方 `dsh plugin add <tgz>` 安装；真实 Host + 探针启动后 `meta` 版本/原生状态正确；合成记忆与知识文档均在首轮 `carried`，生成短摘记 |
| 打包哈希 | 见 `dist/phase2/SHA256SUMS.txt` |

`.verify/` 与 `dist/` 为本地证据/产物，不入库。

## 未验项与边界

- **未调用真实付费模型，也未验证真实模型回答质量/真实额度**；所有对话由探针/假适配器驱动，仅验证工程链路与最终模型请求内容。
- **真实 `codex_image_generate` 工具回执未端到端实测**：官方工具定义/附件格式不在当前测试模型权限内；回执判定、成功+真实附件、失败原因由引擎单测和 UI harness 合成数据覆盖，接真实模型前仍需补验工具实包结构。
- 真实桌面壳、其他浏览器、移动端、真实用户 profile、真实数据迁移与发布均未做；默认只使用临时 HOME/合成数据。
- 跨 HOME 全局共享记忆未启用（架构约束为不读其他 HOME 的 MyBrain）；快捷摘记只在本 bindingKey 私有有效。
- 项目作用域跟随知识库会话项目绑定；知识检索本身按授权正式库范围，未按业务项目文件目录硬隔离。
- `docs/desktop-memory-knowledge-plan.md` 中原 M1 旧引擎保持兼容；M2 自动状态是独立文件，老用户已有旧 `autoRecall=false` 时新自动召回继承为关闭，可在主面板“自动记忆设置”开启。
- 下一步按总纲进入阶段三工作台整合（04–09）；用户回来集中补验真实对话、真实图片工具与安装。
