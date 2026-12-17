# 记忆中枢、订阅接入与对话面板｜实施规格 v1 草案

[总计划](./development.md) · [页面与 Mnemon 装配](./brain-panels.md) · [按人派工](./brain-tasks.md) · [轻量验收](./brain-acceptance.md)。下列新目录、类型、接口、阈值是推荐实现，不是已发布能力。基线版本见总计划。未通过验证的集成点标为 A01、D01，不得写成已可用。

## 1. 谁负责什么

```text
工作台的记忆页、右侧对话、首次向导、人设/产品/知识/项目记忆组件
  → 同一 LocalWorkbenchClient → 同源 /local/v1 → 已授权路由
  → 会话服务 WorkbenchPort ──→ RuntimePort → 独立 DSH SDK → 订阅插件
           │ 冻结授权、提交后通知            ↕ Mnemon Host + 分层 Strategy
           └──────────────→ BrainPort ←──────┘ 自有 Sources 通过受控桥读/提议
                              │
              策略、查重、检索、版本、证据、调用记录
                              │
              用户文件和持久历史 → 可丢弃的 SQLite 查询索引
```

- **协议**：`shared/brain/` 只用 Zod 和可序列化类型，不引用 Node、React、DSH。存储层统一 snake_case，HTTP/TS 用 camelCase，在边界显式映射，时间统一 RFC 3339 UTC，界面本地化。分开协议版本、记忆版本、会话状态版本、索引版本。
- **引擎**：在线由 Mnemon Host 负责 View 组合、分层调取与空闲复盘。`server/brain/` 只负责文件、策略底线、授权和检索；`prepareView` 冻结可用来源、版本、预算与范围，**不预先把全部命中塞给模型**。按需读取也须重验，不另选主策略。写操作只走一个 Writer。`EmbeddingProvider` 以后可选。模型生成只经独立 DSH，不在 Node 另起 Agent。
- **展示与接入**：Markdown 是用户维护的当前内容。`src/features/brain/` 是真实管理页；`src/features/ai-assistant/` 负责对话。未来其他模块只能给出业务对象引用和用途，不能拼提示词、直查数据库或复制一份“用户画像”。DSH 插件只作适配器，不拥有主库。
- **服务端归属**：沿用 `Scope {workspaceId, principalId}`，由已鉴权服务端注入。库以 `vault_id` 区分，`project_id` 是真实记忆项目 ID，不取文件夹名、不信任浏览器传来的所有者，也不用团队演示 ID。首版一个本地所有者一个库，可建多个项目；授权、隐私和跨端分享不是一回事。换 Codex 登录不自动把记忆改归新账号；重新连接后重新确认模型共享许可。

## 2. 文件协议：目录可换，身份不换

默认根为 `<dataRoot>/MyBrain/`，与 `workspace/`、`dsh-home/`、`workbench/` 同级，不放源码树、不作为 Agent 的 cwd。工作台外的普通编辑器可打开 `memory/`。移动整库通过迁移流程，不接受 HTTP 任意路径。首版不用 Git 自动提交。

```text
MyBrain/
  AGENTS.md                         只写读写约定、命名和隐私说明，不含凭据
  brain.yaml                        schema_version、vault_id、模板、语言、策略版本
  templates/                        声明式表单、模板版本，非固定目录
  memory/**/*.md                    已接纳的当前文档；分组、文件名自定
  sources/{conversations,documents,events,imports}/<event_id>/
    event.json                      最小证据元数据及定位
    original.txt                    许可保留的原文片段；受支持原件另存只读副本
  inbox/<candidate_id>.json         待确认、重复、冲突、外改、缺失、整理建议
  policies/{capture,extraction,governance,recall,evolution}.yaml
  skills/                           用户采纳后的能力资产，不自动执行
  .brain/
    entities/                       本库真实项目、人设和产品登记，非第二份内容
    schemas/                        v1 JSON Schema 和格式说明
    ledger/<segment>.jsonl          只追加的已提交操作，不存正文、标题或原话
    revisions/<id>/<revision>.md    每次提交的完整快照，包括当前版
    traces/<run_id>.json            只存引用、理由码、时间、结果；不存对话全文
    tombstones/<id>.json            禁止复活的最小记录；含来源封禁引用
    pending/                        写前意图、暂存与恢复材料，恢复前不开放读写
    index.sqlite、cache/             仅这两项及其数据库伴随文件可重建
```

关系以版本内的 `relations` 为准，索引导出正反向边，不再维护另一份可编辑关系真源。标签、路径、类型互不推导。空库不放样例；选择模板仅创建用户想要的目录。普通笔记无 frontmatter 时不改原件，用户选中才引导建卡。

### 2.1 最小真实例子（固定验收样本）

```yaml
---
schema_version: 1
id: mem_00821
revision: 3
previous_revision: 2
type: decision
title: 产品部署策略
status: active
scope: project
project_id: prj_alpha
owner_id: local-owner
attribution: self
authority: user_confirmed
confidence: high
privacy: internal
created_at: '2026-12-01T01:00:00Z'
updated_at: '2026-12-11T01:00:00Z'
valid_from: '2026-12-11T01:00:00Z'
valid_to: null
sources:
  - {event_id: evt_001, role: original}
  - {event_id: evt_026, role: supplement}
  - {event_id: evt_038, role: confirmation}
relations:
  - {type: supports, target: mem_00312}
  - {type: depends_on, target: mem_00418}
tags: [部署策略, 产品架构]
---
```

接在第二个 `---` 后的正文是普通 Markdown，例如“优先个人电脑本地化交付，预留 SaaS 扩展能力。”正文不要求固定章节或字数。

| 对象 | 必须实现的字段与规则 |
|---|---|
| 文档 | 新 ID 用 `mem_` + 随机 UUID；导入接受本例短 ID，限定安全字符和长度，禁止分隔符、点段、大小写碰撞。版本从 1 开始，首版前驱为空；后续只指向 n−1。类型可扩展。`scope=personal/workspace/project`，仅 project 必填 `project_id`。`status=active/archived/superseded`，候选和删除不是正式正文状态。时间区间左闭右开。 |
| 归属 | `attribution=self/quoted/derived/other/ai`，非本人记录来源作者或标注未知。`authority=user_confirmed/user_authored/imported/ai_proposed/policy_auto`，`confidence=high/medium/low`。自动权限只限预授权且带失效时间的短期项目状态。确认整理稿不等于转为本人原话。可扩展 `applicable_to/not_suitable`、`extensions`；保留未知非控制字段，未知主版本只读。 |
| 模板与绑定 | `template_key/template_version/bindings` 按[页面设计 §6](./brain-panels.md)定义；人设、产品、渠道、项目各自独立校验，显示名不作键。模板与登记表随库迁移。 |
| 证据 | `event_id,kind,actor,occurred_at,captured_at,locator,content_sha256,privacy,retention,quote_kind`。会话定位 `{conversation_id,run_id,role,start,end}`；文件定位 `{document_id,version_sha256,line_start,line_end}`。聊天范围为原文 Unicode 码点 `[start,end)`，行号从 1 起且含末行；哈希按原始 UTF-8 字节。引用先验证，原件变化显示“已变化”，原件不可用时显示留存片段与来源状态，不伪造链接。手写内容本身可作为手写证据，导入不推断作者。 |
| 账本 | `seq,op_id,request_id,kind,memory_id,revision,previous_revision,recorded_at,actor_kind,reason_code,event_ids,restored_from?,snapshot_sha256?`。同库单调序号；理由正文放可删除的版本元数据，账本不保留自由文本和敏感路径。`restore` 是追加，`move` 不改正文版本。 |
| 关系 | `type,target,target_revision?,reason_event_id?`，支持 `supports/depends_on/contradicts/derived_from/supersedes/related_to`，边属于发起版本。作为事实依据或派生来源时必须钉住目标修订；只有 ID 的旧边只能导航，不能证明用过哪一版。每跳鉴权，拒绝自依赖，循环去重，悬空边标缺失，不跨项目泄露标题。 |
| 仅材料 | 拟用受控 `recall_mode=manual_only/eligible`，原件和旧导入缺省 `manual_only`。只有明确获准的选段能随本次任务提供；选段提炼另建候选，不能把整篇改为常驻。`eligible` 仍须满足 §3 的每项条件，外部改文件不能升级权限。 |
| 候选 | `candidate_id,source_refs,proposed_fields,target_id?,base_revision?,diff,reason_code,policy_version,state`。同来源同范围同提案重放不重复建单；冲突必须保留双方。未确认不进入正式检索。驳回仅保留必要去重标志，清理无其他许可的片段。 |
| 调用 | `trace_id,run_id,conversation_id,mode,policy_version,view_id,created_at,items[],outcome`。item 为 `{id,revision,reasonCodes,stage,rank,sourceRefs}`。阶段见下文；拒绝项只记粗粒度计数，不返回隐藏 ID 或原文。按当时版本展示，另标当前是否已变化。 |

### 2.2 写入、外部改动、恢复

1. 服务取得数据目录锁后才打开库。首版单进程单库串行写，按 `requestId + scope + 操作 + 对象 + 请求摘要` 去重；相同请求重试返回原回执，异参 409。先查删除封禁，再查幂等记录。更新、归档、恢复、确认覆盖、删除均检查 `expectedRevision` 和磁盘原字节哈希，冲突返回当前版本号，不返回越权内容。
2. 写前验证来源、作用域、策略、相对路径。库内拒绝越界、符号链接、junction、设备路径和同名冲突；安全解析 YAML，禁自定义标签、重复键、无限别名。对异常文件只报告相对标识，保留正文、换行、代码围栏与自定义字段。库是本地明文，不能宣称抵御有整机读权的进程。
3. Writer 将意图、旧哈希、新快照及恢复材料写入同卷 `pending` 并刷盘；原子创建版本快照，再核验当前文件后替换；追加并刷盘 commit 行作为提交点；更新索引和回执后清理。多文件不是一次原子操作。读者在未提交期间看不到新版本。索引失败标 dirty，禁止旧索引参与召回，已提交操作不重复加版。
4. 重启先加载删除记录，再逐一对账 pending、快照、当前文件、账本。已提交仅补投影；未提交且文件等于目标、材料齐全可按同 `op_id` 补提交一次；文件仍等于旧值则撤销暂存；第三种哈希或损坏转只读冲突。只隔离尾部残行，账本中段损坏不得跳过。外部编辑器不遵守进程锁，替换前后发现竞态保留双方，不承诺文件系统支持跨进程原子 CAS。
5. 监听 `memory/`，合并约 500ms 的原子保存事件；启动、监听失败和用户主动刷新时全量核对。按 ID 和哈希识别移动，纯移动仅记位置；同 ID 新内容与当前基线相符且无需审批时生成 n+1；旧版覆盖、重复 ID、控制字段变更、敏感策略冲突进收件箱。外部改写不能自授确认、放宽隐私或改所有者。冲突、文件缺失或解析失败的 ID 暂停自动召回，不能悄悄回填旧版。删除文件不等于同意永久清除。自身写入按已提交哈希去重，不靠忽略全部短时间事件。
6. 当前查询只选已确认可用的唯一头版本，不因归档、过期或未来生效自动退回旧版。历史查询看当时账本时间和有效区间，后继生效截断前驱；显示决定时间与记录时间，不能用今天的确认伪装当时已知。恢复 V1 时生成 V4，前驱 V3、`restored_from=1`，重验来源、关系和**当前更严格的权限**，生效时间为恢复时刻。删除后无恢复入口。

### 2.3 删除、搬家和三种重建

- **归档**可恢复；**永久删除**先出影响清单（版本、候选、引用、共享来源、关联会话、备份边界），用户二次确认并绑定版本。先持久化最小封禁记录并停止新读取，撤销未派发的视图和排队提案，再删除当前文件、全部版本、正文型附属记录、受控缓存、索引及 WAL 残留、临时件和独占证据，清理追踪上的可识别内容。审计只留不含正文的操作事实。中断标 `purge_pending`，重启续清，完成前不显示已清除。
- 共享证据保留其他合法引用，封禁被删来源片段的再提取；不能安全分割的原件退出自动重编，提示人工处理。关系反查、恢复、监听、导入、同步和重编都先查墓碑及来源封禁，不允许把旧内容换 ID 自动写回。**禁止**历史会话自动回扫。受影响的原生 Session 不再自动续用，提示另开干净会话；在途发送无法追回。
- 删除承诺只覆盖工作台受控的记忆库，不等于擦除原聊天、DSH 历史、第三方留存、外部编辑器副本、离线旧备份或物理介质。弹窗分列这些边界；旧包并入当前库必须合并本机删除记录，新设备只拿到删除前的孤立备份无法知道未来删除，必须提示并隔离预览，不能静默启用。
- **重建索引**：离线扫描已接纳 Markdown、版本、关系、墓碑和账本，构建临时 DB，校验数量/哈希/抽样查询，关闭连接后替换；不调用模型，不写新版本。**修复历史**：以账本校验快照、查漏、预览差异，缺快照只能从合法备份修复，不能编造历史或覆盖外改。**依据证据重新编译**：只读仍获准的证据，固定策略和提取器版本，在独立暂存区生成候选和差异，确认后逐条追加；拒绝、过期、封禁和已删除内容不参与。不保证 AI 重算结果逐字相同。
- **迁移**：首版提供完整目录包，ZIP 作为同一清单的可选封装。`manifest.json` 含库 ID、导出时间、格式版本、每项相对路径/字节数/SHA-256、最后账本序号及排除清单。导出时冻结已提交视图；默认完整私有备份需明确提醒含原文，另设脱敏分享包，不能当全量恢复包。包含隐藏历史、证据、删除记录、策略、追踪与已确认资产；不含 SDK Home、订阅、会话状态、锁、临时件和 DB。导入到空暂存区，先验路径、大小、哈希、版本和墓碑，再 dry-run，显式确认后切换；失败保留原库。不能直接执行导入的 `AGENTS.md`、策略脚本或 Skill。

## 3. 召回和写回：一次请求只做一次

**默认策略**：手动记住可用，自动提取、历史回扫、联网向量、跨设备、Skill 发布均关闭。用户决定哪些范围可以发给订阅模型，首次清楚说明“文件在本地；勾选的内容会随请求发给模型”。`private` 仅本人本地查看，不写全文索引、不出机、不进自动整理；`internal` 仅在授权的内部任务使用；外部发布只允许 `public` 且可引用。没有授权或无法判断用途就不给。项目 A 不读取 B，个人偏好跨项目需显式允许。切换项目或收紧分享范围新开隔离会话，不能把已有上下文当成已清空。

| 策略文件 | 首版行为 |
|---|---|
| capture | 只接受手选片段或新建；用户开启后只处理开启时刻以后的已完成轮次；记录保存范围和留存期限，凭据类内容阻断。 |
| extraction | 用户、他人、AI 分开；原话需逐字匹配；先按来源键与哈希去重，相似仅建议，不自动合并。 |
| governance | 项目授权、归属、有效期、隐私和确认要求；外部 YAML 不能绕过程序的最低安全限制。 |
| recall | 默认当前版；最多 5 项、总计 2400 个 Unicode 码点含标记、关系 1 跳，先裁低优先级项，不切断出处；初始等待预算 300ms。 |
| evolution | 用户开启后由 Mnemon Host 空闲复盘，可暂停、可取消，最多一个后台任务。默认只提议；另行授权的临时项目进度最多 7 天，正式结论和发布能力必须人审。 |

策略修改先校验、展示影响、显式应用、保存版本。坏配置回到保守模式并提示，不退到全库开放。以上数值为拟定起点，不是已测性能。

**查询算法**：先按库、主体、项目、用途、隐私、时间、状态、墓碑筛选，取授权集合后才检索和统计。默认 `current`；明确问“为什么改变/之前/当时/放弃/演变”或选择历史模式才展开历史，同一 ID 打成一组，追问无锚点则请用户选，不为泛泛“为什么”倾倒旧史。先选明确指定项，再按标题/标签精确、正文命中、已确认、有效时间排序，稳定 ID 打破平局；命中项的显式边最多一跳且再次过滤，反证标为反证。失效证据标注，不能显示为逐字已核实。

**索引**：用 `node:sqlite`，`heads`、`revisions`、`edges`、`source_refs`、`meta`、`fts`，生产重建在 worker 做；SQL 参数绑定，FTS 输入按字面转义。实测向一条“产品部署策略优先本地化”查询“部署 / 部署策略 / 本地化”，`unicode61` 命中 `0/0/0`，`trigram` 为 `0/1/1`。因此 3 字及以上用 trigram，1～2 字在授权范围做规范化 `instr`，设时间预算；长问题先按标点、预设问法和标签提取检索词，不能把完整问句当唯一精确短语。返回前复核文件哈希、策略 epoch 和墓碑。无 FTS5 可降级有界扫描并显示降级。不得把 SQLite 当唯一历史库。

**接线顺序**（[会话实现](../server/workbench/index.ts)、[运行时](../server/runtime/harness.ts)）：

1. `submit` 沿用校验、幂等、单飞、accepted 先持久化，旧 `TurnRequest {requestId,text}` 不变，不把检索材料拼入用户 `text/textHash`。普通消息按服务端会话绑定检索；有精确引用、命令或执行权限的请求须走 [01B §3](./01b-assistant-and-connections.md) 的服务端预备操作，二者不能互相冒用。群计划和面板执行只从各自受控入口进入同一内部提交流程。
2. `executeRun` 的已打开和需 open/resume 两条分支共享一次 `prepareView`。慢检索在 `withLock` 外；派发前回锁重查 `accepted/closed/storageFaulted`、授权代次和取消信号，保持 running 先持久化，统一走 `invokeRuntimeRun`。检索错误普通聊天无记忆继续，显式依赖记忆的操作返回可重试错误；若旧原生会话含已撤销信息必须换干净会话，不能只传空视图。
3. `RuntimeRunInput` 内部可以增加可选冻结授权，不改公开 Turn。由 D01 确认的 Mnemon Host 组合本轮 View，工作台 Source 校验根会话、轮次和代次，准备好绑定后才 `handle.run(parsed.text,…)`；按需查询不绕过授权。禁止额外注册第二套 `systemPrompt.context`，更不能把资料变成系统指令。DSH 动态上下文可能形成持久快照（`@deepseek-ai/dsh-agent-loop/src/runtime-context.ts`），必须核实实际留存。用户未同意、无法证明隔离/撤销或桥断开时不自动注入。不得把记忆拼进原始聊天、全局变量、工作目录指令或流式插件。
4. 追踪分 `selected`（被选中）、`delivered`（有对应轮次的上下文接纳证据）、`cited`（最终答复中有可校验的本轮引用标记）；只有准备 ACK 时不能报 delivered。可重复上下文未重发且无法证明沿用时标“未确认”。引用格式如 `[M:mem_00821@3]`，仅匹配已授权本轮清单，不能据模型文字任意打开文件。不能证明模型内部究竟依赖哪条。审计写不进去则不自动提供，错误不影响普通聊天。
5. 逐字流保持原样；`finalizeRun` 以最终 `completed` 且 `persistCurrent()` 成功为写回门槛，停止竞争中已确认的完成按完成算。禁止从预览、WS、`unknown/failed/stopped` 抽取。后台开启时在同一次会话提交中持久化最小待处理引用，消费后幂等确认；重启仅续本地任务，不重发原模型请求。待处理轮次防裁剪、有限额，满时暂停并提示，用户关闭/删除优先。模型提取未确认结果不得自动重试扣费。

## 4. 接口合同（拟新增，不替换现有端点）

所有路径相对 `/local/v1`。复用 `server/local/http.ts` 的 Host、Origin、Bearer、请求体大小（64 KiB）、超时和错误封装。**不加 query string**；列表和搜索 POST JSON，以免关键词进 URL。严格 Zod 入出参，禁止客户端提交 `principalId`、路径、授权等级、任意命令或插件包名。既有 `Status/Snapshot/EventFrame` 为 strict，扩展另开返回类型。`id` 路径须完整匹配，不占用 `/conversations/:id`。

| 方法与路径 | 请求关键字段 → 返回；执行方 |
|---|---|
| `POST /conversation-list` | `{cursor?,limit?,query?,archived?}` → `{items:[{conversationId,title,updatedAt,model,projectId,archived,metadataVersion}],nextCursor}`，仅查标题。新建或冲突后可用精确会话 ID 回读本人元数据，不能要求用户猜版本。C01 |
| `POST /conversations/:id/select`、`/rename`、`/archive` | 同一前缀。`{requestId,expectedVersion,title?,archived?}`，按动作严格校验；版本取自该项 `metadataVersion`。返回当前选择及更新后元数据，支持取消归档。归档当前项后无选中。C01 |
| `POST /conversation-bindings` | `read` 读当前范围与元数据版本；`bind` 接 `{requestId,conversationId,expectedVersion,projectId?,personaId?,productId?,channel?,shareMode}`，仅空会话，缺项目不得查项目资料；`revoke` 允许有历史时收紧或关闭，立即使旧授权失效。写后返回新版本、当前有效范围及是否须换干净会话。D02 |
| `GET /subscription/status`、`GET /subscription/models` | 分别返回 `{operationId?,phase,authenticated,selectedModel,canRetry,reason?}`、`{catalogVersion,items:[{id,name}]}`；轮询只接受本次操作 ID，认证未知用 null，目录不代表有额度。A02 |
| `POST /subscription/prepare`、`/subscription/login`、`/subscription/cancel`、`/subscription/model` | `{requestId}` 加相应 `consent`、`operationId` 或 `{modelId,catalogVersion}` → `{operationId,phase}`；用同一个操作 ID 跟踪、取消和对账，过期 ID 不能取消新任务；进行中 202，未授权准备不能安装。A02/A03 |
| `GET /brain/status`、`POST /brain/search` | 库健康、策略版本、索引状态；`{query,projectId?,mode?,cursor?,limit?}` → 摘要和下一页，无隐藏计数。M09 |
| `GET /brain/memories/:id`、`POST /brain/history`、`POST /brain/relations` | 详情含版本与文件指纹；`{id,revision?,cursor?}` → 版本详情/有向邻接列表。M09 |
| `POST /brain/evidence`、`POST /brain/traces` | `{id,revision,eventId}` → 许可原文片段、说话人、定位、核验状态；`{conversationId,runId}` → 当轮追踪，校验会话归属。M09/D03 |
| `POST /brain/entities`、`POST /brain/templates`、`POST /brain/context-preview`、`POST /brain/inbox` | 主体登记（含项目）、模板、场景预览、候选分页；见[页面设计 §6](./brain-panels.md)。M09 |
| `GET /brain/engine`、`POST /brain/engine-settings`、`POST /brain/review-jobs`、`POST /brain/activity` | 插件实际能力、运行策略、复盘和更新动态；见[页面设计 §4](./brain-panels.md)。E01 提供，P01 展示。 |
| `POST /brain/proposals`、`POST /brain/review` | 手写、编辑或 `{conversationId,runId,role,start,end}` → 预览含候选版本、已有目标的修订及哈希；审核带候选 ID、候选版本、决定，修改已有目标另带 `expectedRevision/expectedHash`。新建无目标时不伪填 0。原文由服务端定位，审核前复核来源和范围。M09/D03 |
| `POST /brain/restore`、`/brain/archive`、`/brain/purge-preview`、`/brain/purge` | `{id,expectedRevision,expectedHash}` 加目标版本或短时一次性确认票据，绑定范围、对象和预览影响摘要；过期重新预览。M09 |
| `POST /brain/maintenance`、`GET /brain/jobs/:id` | 仅枚举 `scan/reindex/check/export/importPreview/importConfirm`，后续加 `recompile`；只操作工作台预置暂存区及受控包 ID。长任务 202，返回阶段、进度和错误计数，取消只在提交前。M08/M09/E02 |
| `POST /brain/policy` | `preview/apply` + 版本与白名单字段；授权放宽另需本人确认。M09 |

分页默认 30、上限 100，游标绑定范围、筛选和排序键，列表变化不能跨权限复用。所有变更附 `requestId` UUID；资源更新再附基线版本/哈希。沿用 `Failure {code,message,action}`：非法 400、无本地授权 401、来源拒绝 403、对象不存在或不归属 404、冲突与忙 409、超限 413、额度 429、存储或订阅不可用 503。不要把未声明的新码塞进旧枚举。错误仅含固定提示，不含正文、凭据、绝对路径或子进程输出。

## 5. 首次登录、选模型与会话切换

**验证线索**：[订阅插件 3.4.0 清单](https://github.com/WSL043/dsh-codex-subscription/blob/v3.4.0/package.json)、[Host 注册](https://github.com/WSL043/dsh-codex-subscription/blob/v3.4.0/src/index.js)、[登录协调器](https://github.com/WSL043/dsh-codex-subscription/blob/v3.4.0/src/login-coordinator.js)有 `status`、`login/start`、`login/status`、`login/cancel`，支持 `method:browser` 和 `openExternal:true`。它们是 DSH Connection 逻辑端点，**不是**工作台 URL 或 SDK 方法。Host 的 `llm.listModels(provider)`（`@deepseek-ai/dsh-llm/src/index.ts`）返回目录，不证明登录成功。必须在工作台专属 profile 验证，不用当前桌面 profile 替代。

1. 完成本地 bootstrap 后主动检查一次；`checking → needs_install → installing → needs_login → authorizing → needs_model → applying → ready`。可跳转已满足步骤；失败分 `cancelled/expired/unavailable`，本地票据失效走本地重开，不诱导重新登录订阅。取消/稍后使用保留工作台与输入草稿，本次不反复弹。后续有入口重开。
2. 只读预检精确 Node、CLI、SDK、两个 profile 已安装且声明的插件版本。缺失时解释下载内容，用户同意后固定参数异步安装，非交互失败可重试；不能在 HTTP 线程运行原同步 CLI 或允许浏览器传 shell。发布版优先合规预置，用户无需自装工具链；分发许可和离线包单独验收。
3. 优先 A01 验证的隔离 DSH 授权宿主 + 官方连接：工作台按钮发起，Host 开官方浏览器；工作台仅见阶段、尝试 ID 和脱敏模型列表。禁止读取凭据库、返回 OAuth URL/验证码、重写 OAuth、嵌登录 iframe、转发任意 RPC 或注册第二模型执行通道。原生要求输入时交给官方界面。若只能托管临时原生设置窗口，由工作台负责启动、导航、等待和回收，仍须自动拿模型列表。用户不得手动启动 web。无受支持路径就停在 A01，不能用模拟账号或手填 ID 验收。
4. 只允许一个授权任务，轮询约 2 秒、最长 5 分钟或官方更短期限；取消、超时、关闭、异常退出均释放本实例子进程和端口。迟到回调不能覆盖新尝试；未确认退出不得并起。`authenticated=true` 和模型目录、SDK ready、实际发言成功分开显示。绝不自动发送试探消息。
5. 校验当前目录及版本，空闲期独占重配置：暂停接受新轮次 → 确认旧实例关闭 → 用候选模型创建新 `RuntimePort` 并握手 → 原子写公开 `subscription.json` → 切换代次、使旧 `restoredInRuntime` 失效 → 重新读状态。失败以旧公开配置重建旧实例或明确不可用；绝不复用已 close 的实例。忙时 409，不能杀当前生成。模型变化默认用于新会话；历史会话仍能查看，原模型不同则提示切回或新开，不冒充无损热切换。旧记录不明则显示“原模型未知”，保留已有恢复路径并提示核实。

## 6. 界面装配图（交互约束，不是效果图）

下图仅表示基础尺寸和正文结构。正式右栏以 [01B §2](./01b-assistant-and-connections.md) 为准，补活动摘要、轨迹、折叠任务、`@`、`/`、模式、插件与额度。工作群是总控台主视图，不是右栏上的第二个模型会话。

```text
常规右侧 440px（可调 380～720）      展开后 ≥760px：历史栏约 220px + 对话
┌ 历史   产品交付方案         新建  展开  关闭 ┐
│             用户消息，右对齐，受限宽度      │
│ AI 正文通栏，段落 / 列表 / 代码块 / 复制   │
│ 已提供 1 条 · 明确引用 1 条   查看依据  记住 │
│                         ↓ 回到最新         │
├────────────────────────────────────────────┤
│ 输入消息…                                  │
│ 当前模型 ▾   项目 ▾   记忆范围 ▾   发送/停止 │
└────────────────────────────────────────────┘
记忆页：搜索 / 项目 / 收件箱 / 管理 → 结果列表 → 正文 | 时间线 | 证据 | 关联 | 调用
```

- 保留 `LocalAssistantProvider` 单例和 `openAssistant({draft})` 只传草稿；不因换页重复 bootstrap 或重建连接。`openSettingsGuide()` 兼容打开新向导。窄栏历史用替换视图，返回恢复草稿；窄屏全屏。列表按今天、近七天、更早、时间未知分组，搜索标题，支持重命名、归档。运行中允许只读浏览，限制会影响单飞的切换与改模型。
- 参照 DSH `ChatView.tsx`、`ChatView.module.css`、`use-chat-scroll.ts` 的单滚动区和按轮组织。正文建议 14–15px、行高 1.65，消息间距 12–16px。用户轻底色，助手不套大卡片；异常单独提示。长代码横滚，关闭原始 HTML 和自动远图；外链显式确认。无数据的工具过程、思考、token 用量不显示。流式时仅贴底才跟随；切换保存滚动锚点，迟到事件不得串会话。
- 记忆页当前结论在前、版本差异与证据在后。候选栏显示“来自谁、为什么建议、将替换什么、发给谁”，提供编辑后确认、拒绝、保留并列。关系先做可点击有向列表和一跳图，无需图数据库。证据定位不到聊天时展示获准快照；调用明细标版本、阶段、原因和现在是否失效。旧演示认领只在原同源可见，端口变化时不能承诺找回浏览器存储。
- 用本仓主题令牌、`@no996/ui`、页面根作用域和懒加载；键盘 Tab、Esc、焦点返回、中文输入法、`aria-live` 摘要、减少动效、深浅色、缩放一并验收。首次弹窗只有一个主动作，默认不展示命令、运行时 ID 或技术诊断。
