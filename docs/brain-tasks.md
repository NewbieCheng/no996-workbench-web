# 子 AI 施工单｜一次只领一个编号

[总计划](./development.md) · [页面与插件](./brain-panels.md) · [技术规格](./brain-spec.md) · [轻量检查](./brain-acceptance.md)。这是 S1 记忆与会话施工单，右栏细节和补充卡见 [01B](./01b-assistant-and-connections.md)，MP02 见 [01 §8](./01-memory-templates-and-plugins.md)。进度只记总计划。每卡按“读 → 改 → 验”执行，前置卡未交付时不得开始生产接线。

## 给执行者复制这一段

```text
你是本仓执行者，本轮只做工单【填写一个编号】，基线【填写负责人给的版本】。
先读 AGENTS.md、README.md、docs/architecture.md、docs/development.md、docs/ui-guidelines.md、MIGRATION_PROVENANCE.md。
再读 docs/brain-panels.md、docs/brain-tasks.md 的公共规则和本卡、docs/brain-spec.md 对应章节、docs/brain-acceptance.md。
先输出：任务编号、前置产物是否存在、读到的实际函数、允许改动文件。缺前置就停并报告。
开发优先，只查必要衔接，不等逐阶段人验。三阶段完成后用户统一手测。不要跑全套、构建、E2E、压测、截图或开真实服务。
未授权不得安装依赖、修改账号/profile、用真实模型、访问私人数据、删库、改别人的文件、提交、推送或发布。
禁止自行选择其他架构，禁止为过测试删断言、造成功状态、绕过权限或接旧代码。每卡结束后停止，不继续下一卡。
交付一行：编号、改动、下游接口、待测或阻塞。总装接着派，不写长测试报告。
```

**首批可直接发送的附加指令**（与上段一起发）：

- **G00**：“只定模板和页面映射，不改页面、不做测试框架。按页面设计给 M01 交字段表。”
- **M01**：“只交 v1 Zod、端口与序列化样例。先看 G00.5 的三项建议及负责人决定；未定只列差异，不自行冻结，不读写真实库。”
- **A01**：“只查当前版本的登录、取消、模型目录和子进程退出。只在隔离替身上验证，标清仍需本人验证的步骤，不接生产按钮。”
- **D01**：“只核对 Mnemon Host、Source、分层策略、自动捕获、复盘和设置的公开入口。给出能接与需人工确认的清单，不改正式运行时。”

## 公共规则与合入顺序

1. 记录 `git status --short --branch`、`git rev-parse --short HEAD`，保留他人改动。下方所有“验”和 T 编号是**设计预期，非逐卡必跑项**。只查直接调用，确有衔接疑点时再按[轻量交接](./brain-acceptance.md)选一个小例。异常分支是代码要处理的情况，不要求逐个测试。
2. 每张卡的**写**是白名单，另允许新增该卡专属 `tests/local/<所属域>/<卡号小写>-*.test.ts`（前端可 `.test.mjs`）。不要改其他测试，除非卡内点名。只读引用不等于允许修改。所有新文件必须被编译或被测试导入，禁止未接线的空壳、占位成功、TODO 式交付。
3. **一个总装人串行写共享文件**。顺序以[总计划](./development.md)单人路线为准：服务端 `C01 → A03 → M09 → UX02 → D02 → D03 → E01`；界面 `C02 → A04 → M10 → C03 → UX03 → UX04 → P01 → PL01 → D04 → P02～P05`。先交 UX00 和 MP02；跨端卡按各自硬前置合入，独立模块可并行。A01 缺通道时可暂留原运行时，D01 缺能力时保留离线库。未完项登记缺口，不阻塞无关开发。
4. 包管理文件只归负责人。建议批准后首版仅按需新增直接依赖 `yaml`（维护原格式）和 `react-markdown`（关闭原始 HTML）；先核验锁文件、许可、React 兼容和构建大小。SQLite 先用内置模块，监听先用 `fs.watch` 加扫描；ZIP 未批用目录包。不依赖未声明的传递依赖，不改 DSH 源码。外部代码适配前总装人先补 `MIGRATION_PROVENANCE.md` 与许可。
5. **停止条件**：前置接口不同、需要越过白名单、涉及真实授权/费用、需新增依赖或改现有公共契约、发现数据不可逆风险、不能证明作用域隔离时，提交“实际证据 → 哪一步做不了 → 需要负责人做的一个决定”。不得偷偷降级成假功能。通过验证不等于可以自动打开功能开关。
6. **回退按卡号执行**：G00/M01/A01/D01 未接线时只退本卡文档或类型；M02～M09 停写和监听，保留资料、迁移备份与删除记录，不反向覆盖；M10、P、C02～C03、D04 关闭对应界面入口，真实数据保留，不能把演示数据当后备；C01 遇到新版数据不能直接用旧程序覆盖，先只读再由人恢复副本；A02～A04 取消自有任务、恢复旧公开配置；D02～D03、E、X 撤销来源授权并停止该组件。只回退本卡改动，禁止整仓重置。

## 第一批：四项工作，核对可并行，协议冻结有前置

### G00 · 业务梳理｜现有页面与模板映射

**前置** 无。**读** 页面设计 §2、§6 所列原页面及 `src/features/home/library/samples.ts`。**写** 只补 `docs/brain-panels.md` 的字段对照附录。

1. 逐项列 `原组件.原字段 → 模板键 → 绑定主体 → 是原件/候选/正式事实 → 哪个入口能修改`。只补实际存在的字段，不创设页面。
2. 对照写作规则的 `text/basis/source/scope`、产品三种文档和旧记忆 `group/status/action`。缺稳定 ID 时标“需创建/绑定”，不沿用示例 ID。
3. 同 M01 并行时只使用已定协议名；若有缺项列在附录末尾交负责人决定，不自行改字段。

**验** T01。指出“林姐 × 朋友圈”如何对应一条规则即可。

### M01 · 协议负责人｜冻结记忆资产 v1

**前置** G00.5 的选择已由负责人确定；未定只可核对。**读** `shared/{workbench-contract,workbench-port,runtime-port}.ts`、规格 §1～4、页面设计 §6 和 G00 附录。**写** 新增 `shared/brain/{asset,source,ledger,trace,policy,template,entity,port,index}.ts` 与本卡测试。

1. 定义 `MemoryDocument/SourceEvent/RevisionMeta/LedgerEntry/Relation/Proposal/Tombstone/TurnMemoryView/RecallTrace` 的 Zod schema、TS 类型和解析错误；区分外部可编辑字段和服务端受控字段。导出可移植 JSON Schema，明确跨字段检查由校验器补做。
2. 固定 `BrainPort` 分组：`status/search/get/history/evidence/relations/trace`、`propose/review/archive/restore/purgePreview/purge`、`prepareView/recordDelivery/settleTurn`、`scan/reindex/exportBundle/previewImport/confirmImport/close`。首参统一 Scope；可等待操作带 AbortSignal；只返回 DTO，不暴露路径、句柄或 SQL。先输出类型，小模块按 `Pick` 实现，不做全成功假实现。
3. 同一 `BrainPort` 补主体、模板、候选分页、预览、策略与维护任务的分组，覆盖规格 §4 的 M09 动作；引擎设置留 E01。冻结 `Template/Entity/Bindings`、候选版本、材料用途、支撑事实修订、短期自动权限和时间。M03 写入受控字段，M07 排除仅材料和失效引用，M09 输出版本与缺项。空项目不匹配全部项目。规定 `v1 → v1` 无损往返、未知主版本只读、非法字段报错。共享层无 Node/DSH 引用。

**验** T01、T02。交付 `shared/brain/index.ts` 导出名表、合法与非法样例。字段冻结后改名须重新通知下游。

### A01 · 订阅集成负责人｜证明工作台能接管配置步骤

**前置** 无。**读** `scripts/setup-subscription.mjs` 的 `inspectSetup/installPlugin/runLogin/verifyHandshake`，`server/runtime/{config,environment,harness}.ts`，`tests/local/runtime/setup.test.ts`、规格 §5 的固定版本源码。**写** 新增 `docs/probes/subscription.md`、`tests/local/subscription/probe/` 与本卡测试。不得挂生产入口。

1. 画出 `web` 和 `sdk` 的注册表：同一独立 Home、插件版本、Host 注入依赖、可用 Connection 通道及调用方、catalog 来源、授权宿主生命周期。逐项写代码符号、参数、响应字段白名单和证据位置。检查无模型配置的冷启动是否能先取得目录，不能用“先填模型”解决循环依赖。
2. 核实 `status → login/start(browser,openExternal) → login/status → authenticated → listModels('openai-codex')` 的入口、取消方式、信任边界及临时窗口退出方式。不得猜 URL、模拟假 Origin、读取登录文件或直接调用插件私有类。
3. 交一张能力表 `源码存在 / 需本人验证 / 阻塞`。优先由受支持 Host 接口发起官方浏览器；否则受管原生设置窗口。没有安全通道取目录或无法关闭子进程则报告阻塞。不开真实服务，不碰现有桌面。

**验** T13。给 A02 明确有公开依据的通道和生命周期。可先按已确认接口开发，真实登录留给本人，不把替身当生产验证。

### D01 · DSH 集成负责人｜Mnemon 核心装配与能力核对

**前置** 无。**读** `server/runtime/{harness,assistant-stream}.ts`、`plugins/assistant-stream/`、页面设计 §3 的上游清单和公开导出。**写** 仅新增 `docs/probes/mnemon.md`。

1. 对选定发布版列 `包/导出名/参数/授权/是否需要 Web 服务/可否在 sdk profile 装配`。分别看 Host 与 Core、`extension-sdk`、分层策略、`capture`、`idle-review`。说明禁用默认同角色源的方法，不能全量引入个人记忆与技能目录。
2. 用源码定位本轮 scope、授权、查询与提案的回调，核对是否能绑定 `session/run/代次`、隔离子会话、拒绝越权工具访问、清理旧授权。列出持久快照与撤销限制，不能把 cwd 当权限边界。
3. 列出工作台能读的实际能力、能改的开关、需重启的设置；不能证明的标“待人工”。禁止修改 profile、安装或启动真实宿主、用另一套 `systemPrompt.context` 绕过插件。

**验** T09。交一张“源码可确认 / 需人工 / 阻塞”表。D02 只按已确认契约开发；正式启用由人决定。

## 记忆主线：先离线完成，再进对话

### M02 · 文件层｜建库、Markdown 与来源定位

**前置** G00、M01、负责人确认 YAML 依赖。**读** `server/runtime/config.ts` 的数据根规则、`server/local/launcher.ts` 的 `acquireHomeLock`、规格 §2。**写** 新增 `server/brain/files/{paths,init,markdown,sources,hash,templates}.ts`、`server/brain/policies/`。

1. 只从总装传入的 `dataRoot` 解析路径；建缺项，不覆盖现有文档。初始化空库、页面设计 §2 的内置模板、默认策略、跨 Agent 说明和 schema；不注册 watcher、不读浏览器样本。模板读写加在 `server/brain/files/templates.ts`。
2. 用安全 YAML 文档 API 解析头部，保留正文与未知字段，分开文件字节哈希、内容摘要。路径与 ID 校验放在所有读写共同入口。
3. 实现 `saveEvidence/readEvidence/verifyQuote`，证据以事件 ID 定位，保留获准原文最小片段；原文件/消息摘要不匹配时显示不可核验。清理未提交的孤立暂存。

**验** T01～T03。能在完全没有 DSH 的临时目录中读写。交给 M03 真实 codec 和文件端口。

### M03 · 存储负责人｜唯一写入器、变更账本和时间线

**前置** M02。**读** `server/workbench/store.ts` 的刷盘与备份模式、规格 §2.2。**写** 新增 `server/brain/store/{writer,ledger,revisions,recover,proposals,projects}.ts`。

1. 先做单库写锁、请求去重、主体登记（项目/人设/产品统一由 `projects.ts` 管理）和候选审核。`propose` 不改正式文档；`accept` 在提交前复查权限、来源、基线，拒绝仅清候选。手写、编辑、归档、恢复共用单一提交函数。
2. 按规格落 `pending → snapshot → current → commit → projection`。同号并发只成功一次，异参 409。提交后投影失败返回“已保存，索引待修复”，不能提示再保存一次。
3. 写 `recover()`，按暂存和提交标志恢复；历史按序号和时间查。恢复以新版本追加，新增变更原因和来源，禁止修改旧快照。预留 M04 的封禁校验，未接入前不开放用户写入口。

**验** T04。用同一对象恢复一次即可。

### M04 · 数据治理｜永久删除与防复活

**前置** M03。**读** 规格 §2.3，M03 的写入、审核和恢复。**写** `server/brain/store/{purge,tombstones,writer,recover,proposals}.ts`、`server/brain/files/sources.ts`。

1. 定义 `isBlocked` 和全库删除代次，先于写入、恢复、重放执行。预览列出独占/共享证据、版本、候选与无法由本库擦除的范围。最终操作必须重验短时确认票据和影响摘要。
2. 先落 tombstone，取消候选、在途视图与缓存，删除受控副本。索引清理、追踪清理和会话失效经端口通知；下游组件未完成时不得宣称全部清除。共享证据只封禁相关片段，无法区分时阻止再提取。
3. 实现中断续清与删除幂等。给后续扫描、索引、导入、提取模块共用同一过滤函数，禁止用“仅隐藏列表项”替代。

**验** T06。用虚构 ID 检查封禁判断，不删真实数据。

### M05 · 文件同步｜识别外部移动、编辑、冲突

**前置** M04。**读** 规格 §2.2 第 5 点，M02～M04 端口。**写** 新增 `server/brain/sync/{scan,watch,reconcile,conflicts}.ts`。

1. 先实现无监听的整库比对：ID → 路径集合 → 内容哈希 → 与最近提交快照比较。输出 `unchanged/moved/edited/duplicate/missing/blocked/invalid`，有歧义不写。
2. 纯移动更新定位，外改交 Writer；同 ID 复制、过期版本、权限变更转冲突。提供“保留当前/接纳外改为新版/另存新条目”，另存必须重新审核且不能绕过封禁。
3. 再接监听、防抖、启动和故障重扫，排除临时文件及引擎目录；关闭时释放监听。不得用修改时间当唯一依据。

**验** T05。检查相同 ID 移动时的归类。

### M06 · 查询负责人｜SQLite 全文与关系投影

**前置** M05。**读** 规格 §3，项目 `tsconfig.local.json`。**写** 新增 `server/brain/indexer/{schema,sqlite,search,edges,rebuild,worker}.ts`，M04 清理端口的具体实现放这里。

1. 用 Node 内置 SQLite 验 FTS5 和 trigram；表和索引版本独立，记录 ledger 高水位。区分头版本与历史，private 不入全文；投影可重放、可删库重建。
2. 授权过滤先于取前 N；短词 `instr`，较长短语 trigram，中文标点与问法归一；关系正向和反向单跳，循环与隐藏项不可泄露。处理数据库忙、不可写、缺失和损坏。
3. worker 构建临时库，检查快照/墓碑代次没变才交换；测试源 TS 与编译后 JS 的 worker 路径。清理旧 DB 与伴随文件，不能让事件循环阻塞停止操作。

**验** T08。只查一个中文短词，不做基准测试。

### M07 · 召回策略｜当前、历史和明确引用分开

**前置** M06。**读** 规格 §3，M01 视图契约。**写** 新增 `server/brain/recall/{policy,intent,strategy,view,trace}.ts`。

1. 把默认授权、时间和用途规则写成可单测纯函数；未知范围拒绝。明确问历史才查旧版；按实体归组、关系和给定预算裁剪，每项带 ID、版本、原因码和出处引用。
2. 生成本地不可变的授权范围和检索结果，交 Mnemon 组装 View，不自行再注入。临发前校验代次。追踪选中、可证明接纳和最终引用，无法证明就显示未确认。失败、降级、停止也有真实结果码。
3. 对接删除清理；记录版本变化后的追踪状态，杜绝旧引用被悄悄替换成最新版。按 T08 提供检索命中/漏召回清单。

**验** T07～T10 的纯引擎部分。无需联网、无需订阅。

### M08 · 可迁移性｜完整备份、导入和维护任务

**前置** M06，可同 M07 并行。**读** 规格 §2.3。**写** 新增 `server/brain/transfer/{manifest,export,inspect,import,maintenance}.ts`。

1. 实现目录备份，清单严格枚举，完整归档与脱敏分享类型分离。使用受控 `dataRoot` 下的导出/导入暂存区和包 ID，不接任意路径。无 ZIP 审批不得阻塞目录迁移。
2. 按文件、总量和条数限额验包，拒绝穿越、链接、重复路径、未知版本、篡改。先合并墓碑后对比，输出新增、更新、冲突、跳过和失效证据数；确认前零写入正式库。
3. 区分空库接收、同库恢复、异库导入。先在新库验证和重建，确认后停止写入与监听再切换；失败保留旧库。重新绑定本机所有者与授权，不导入历史账号授权。维护任务提供进度和取消。

**验** T11。仅核对清单，不做双机演示。

### M09 · 总装人｜本地记忆 API 和生命周期

**前置** M07、M08、C01，遵守共享文件顺序。**读** `server/local/{main,launcher,http,access}.ts`、`tests/local/transport/{http-api,http-auth}.test.ts`、规格 §4。**写** `shared/brain/http.ts`、`server/brain/index.ts`、`server/local/{brain-routes,http,main}.ts`、`tests/local/transport/brain-*.test.ts`。

1. 拒绝无凭据、异源、越权、超限请求；在通用检查通过后分发 `/brain/`。复用现有 body/错误封装，不新开 HTTP 端口。DTO 与文件对象分开；只返回必要字段。
2. 在 `launch` 取得 Home 锁后的 `createServer` 阶段初始化，完成恢复再开 watcher；故障时仅库降级。组装所有删除清理端口。关机先停接单、取消监听与任务，等会话结算，再刷账本关 DB，最后释放锁。启动失败同样清理。
3. 完成手写、主体、模板、场景预览、搜索、历史、审核、治理和维护 API；会话片段与按 run 追踪等 D03，未接通时不展示入口。禁止提前接模型。

**验** T12。只看一个未授权请求被拒绝。

### M10 · 记忆页｜用真实库替换现有演示入口

**前置** M09、C02；与 A04 错开共享文件。**读** `src/local/{LocalWorkbench.tsx,shell-model.ts}`、`src/features/home/library/LibraryPanel.tsx`、`src/app/{navigation,workbench-surface}.ts`、规格 §6。**写** 新增 `src/features/brain/`，改 `src/local/LocalWorkbench.tsx`、`src/services/local-workbench/client.ts`、`src/features/ai-assistant/LocalAssistantProvider.tsx`、`tests/local/shell/shell.test.ts` 与本卡测试。

1. 保留既有 `memory` 路径，在 `LOCAL_TEAM_PAGES.map` 的 memory 分支懒加载 `src/features/brain/BrainPage.tsx`，只对此页修正演示标识，其余仍走 TeamHome。复用 Provider 现有已授权 Client，不二次交换 bootstrap。
2. 依次实现空库新建、项目选择、搜索/筛选、编辑确认、时间线与差异、原文高亮、关系、冲突、归档恢复、两步删除、策略预览、重建与备份迁移。无数据时不显示假卡。旧样例只提供用户主动、逐条、可取消的认领预览，绝不清空原键。
3. 加模板选择、编辑预览和主体登记，按页面设计 §6 导出共享组件（插件面板由 P01 完成）。正文不得作为 HTML 执行。其他页面由 P02～P05 接线，本卡不改。

**验** T03～T08、T11、T17。交给 D04 内页定位动作 `openMemory(id,revision,tab)`，不把正文放 URL。

## 订阅与会话两条并行线

### A02 · 订阅后端｜受管准备与授权任务

**前置** A01 的宿主路径获确认。**读** 规格 §5、`server/runtime/{config,environment}.ts`、A01 报告。**写** `shared/subscription-contract.ts`、新增 `server/runtime/subscription/{preflight,host,operations,catalog}.ts`，必要的项目自有 Host 适配仅限 `plugins/subscription-bridge/`。

1. 按合同实现状态机，检查固定版本和登记状态，不自动联网。准备动作需明确同意，异步固定参数、限定环境、超时、单飞、双 profile 部分失败可续。诊断脚本保持可用。
2. 按 A01 已证明路径接管原生授权、取消和脱敏状态读取；插件负责凭据与官方窗口。只允许白名单操作，不向网页暴露 DSH Connection。过滤 `openai-codex` 模型、去重并生成目录版本。
3. 确认成功、取消、关闭、超时都释放子进程，不杀桌面或无关进程；双击同一操作不能开两窗。日志与 DTO 用敏感哨兵测泄露。

**验** T13～T14。没有真实验证的阶段必须单独列出。

### A03 · 总装人｜空闲换模型与授权 API

**前置** A02、C01。**读** `server/runtime/harness.ts` 的 `start/open/stop/close`、`server/workbench/index.ts` 的 `status/submit/executeRun`、`server/local/main.ts`。**写** `server/runtime/runtime-manager.ts`、`server/local/{subscription-routes,http,main}.ts`、`server/workbench/index.ts`、`shared/workbench-port.ts`、`tests/local/{runtime,transport}/subscription-*.test.ts`。

1. 用稳定代理持有可更换的 Runtime 实例；与 `submit` 使用同一互斥准入，慢握手不占状态锁。重配期间拒绝新生成；不能用轮询刷新缓存的 `startTask` 冒充已应用。
2. 按规格 §5 第 5 点完成关闭、候选握手、原子配置、旧绑定失效、失败回退。旧会话模型与当前不同不允许无提示续发；切换身份清除分享授权。设置完成不重启工作台。
3. 接 `/subscription/*`，保留 `/status` 原结构；覆盖从未配置到 ready、目录过期、握手失败、真实首轮仍被拒绝的不同语义。

**验** T15。用忙状态判断能否切换，不启动真实 SDK。

### A04 · 向导前端｜把命令说明换成可完成的流程

**前置** A03、C02。**读** `LocalAssistantPanel.tsx` 的 `SettingsDialog`、`LocalAssistantProvider.tsx`、`src/services/local-workbench/{client,store}.ts`。**写** `src/features/ai-assistant/{setup/,LocalAssistantPanel.tsx,presentation.ts}`、`src/services/local-workbench/{client,store}.ts`、`tests/local/assistant/{static,render,presentation,store,client}.test.mjs`。

1. 提取 `SubscriptionDialog` 和独立状态组件。在 Provider 已完成本地鉴权后检测一次，抽屉关闭也可弹；已有配置正常不弹。主动作依次为准备、登录、选择、开始对话；关闭可稍后继续，避免重复轮询。
2. 不收密码、Key、URL、模型 ID 文本，模型只从真实目录选择。UI 展示操作中、拒绝、取消、过期、重试及官方窗口受阻；保留草稿，成功刷新状态并将焦点送回输入框。
3. 把旧“必须展示 npm 命令”测试改为“默认无终端步骤、无凭证输入、有明确授权和拒绝分支”，保留同源、XSS 和凭据断言。命令仅留开发文档。

**验** T13～T15、T17。真实登录由本人另验。

### C01 · 总装人｜真实历史列表、元数据和旧状态升级

**前置** G00；与 M02 并行。**读** `server/workbench/{state,store,index}.ts`、`shared/workbench-port.ts`、`tests/local/workbench/recovery-storage.test.ts`、`tests/local/transport/http-api.test.ts`。**写** 上述三个服务文件、`shared/{conversation-contract,workbench-port}.ts`、`server/local/{conversation-routes,http}.ts`、`tests/local/transport/fake-workbench.ts`、`tests/local/workbench/recovery-storage.test.ts`。

1. 用一份虚构 v1 状态说明兼容路径。原格式先按 v1 解码验 checksum 和完整性，之后才转 v2；不要先注入默认值再验旧 checksum。保留独立迁移备份，未知未来版本只读拒写，不用老备份静默覆盖。
2. v2 加 `title/createdAt/updatedAt/archived/metadataVersion/model/projectId/shareMode`，待处理引用字段留空；旧时间、模型未知用 null，默认分享关闭。更新 `adoptState/serializeState/create/submit/finalizeRun`，保留 native 绑定、请求幂等、全局单飞和裁剪。不调用 AI 起标题，首条用户文本截短或“新对话”。
3. 按规格 §4 做列表、选择、改名、归档。选择持久化 `currentConversationId`；先鉴权再分页，运行中不改当前项。旧 `GET /conversations` 仍 405，不放宽 query 检查。归档非删除，支持过滤找回。

**验** 检查一个旧状态迁移后保留原会话 ID 即可。

### C02 · 前端状态负责人｜切换会话不丢草稿

**前置** C01。**读** `src/services/local-workbench/{store,state,events,client}.ts`、`tests/local/assistant/{store,events,client}.test.mjs`。**写** 同目录 `client.ts`、`store.ts`、新增 `conversation-list.ts`、上述三个测试文件。

1. 用现有 `request()` 做强类型方法，增加列表、选中、重命名、归档、每会话内存草稿。选中顺序为服务端确认 → 关闭旧订阅 → snapshot → 以 lastSeq 换票重订阅，复用 `loadConversationInternal`。
2. 旧 status 回包、旧 snapshot、旧 socket 和旧提交回执都按 epoch 丢弃。服务端当前 ID 变 null 时清理旧视图。未确认结果不得静默重发，失败保留上一可恢复状态。
3. 给 C03 提供稳定 `actions` 和选择器；所有网络留在同一 Client，不新建 Token、localStorage 或第二 socket。

**验** T15、T16。关注 A→B→A 乱序与关闭抽屉不断流。

### C03 · 对话 UI｜按 DSH 结构移植到本仓右栏

**前置** C02、UX00，A04 已合或明确跳过；与 M10 错开公共文件。**读** 规格 §6、`src/features/ai-assistant/`、`node_modules/@deepseek-ai/dsh-client-ui-chat/src/client/chat/{ChatView.tsx,ChatView.module.css,use-chat-scroll.ts}`、`tests/local/assistant/static.test.mjs`。**写** `src/features/ai-assistant/{LocalAssistantPanel.tsx,assistant-panel.css,presentation.ts,chat/}`、`tests/local/assistant/{render,static,presentation}.test.mjs`。

1. 先接 UX00 的组件对照。按 01B 拆 `ConversationList/Transcript/MessageRow/Composer/ModelPicker`，保留壳层唯一入口、`role=log`、草稿与停止。预留轨迹、任务卡、输入引用和连接管理的组合位置，UX03/04、PL01 各接一处，不重复实现。
2. 默认窄栏切换历史，展开并列；按规格实现分组、标题搜索、选中、归档、模型、回到底部。助手 Markdown 安全渲染、代码复制、长文本和输入法测试；没有可靠数据的原生细节不显示。给 D04 留 `runId` 级页脚插槽，不先画假数字。
3. 禁止导入整套 DSH Client、读取原生事件、放宽 CSP 或绕开 `static.test.mjs`。实际视觉和流式体验留给人工，不要求截图。

**验** T15～T17。未通过向导时模型选择器只能指向真实设置，不能给虚构选项。

## 对话与大脑合流

### D02 · 总装人｜Mnemon 接入与单轮授权

**前置** D01 已确认公开契约、负责人批准依赖、M09、C01；与 UX02 错峰。**读** 页面设计 §3、规格 §3～4、`server/workbench/index.ts:726–855` 两条派发路径、`server/runtime/harness.ts` 的 `parseRunInput/run`。**写** `shared/{runtime-port,conversation-contract,workbench-port}.ts`、`server/workbench/{index,state}.ts`、`server/runtime/{harness,brain-bridge}.ts`、`plugins/brain-mnemon/`、`server/local/{main,http,conversation-routes,brain-routes}.ts`、`shared/brain/http.ts`、本卡桥接及会话测试。

1. 只按 D01 通过的接口实现。接会话范围读取、空会话绑定和独立撤销；锁外准备，锁内复核，传给内部 `RuntimeRunInput`，保持公开文本、请求哈希和 `started` 原样。会话关闭、切项目和撤销通过代次阻断旧视图。对话有历史时可以关分享，不可原地换主体；取消未发预备操作，原生历史含敏感上下文时只读旧会话，另开干净会话。
2. 在私有 SDK 的插件装配点注册三个工作台 Source，先只读，明确选定 Mnemon 分层策略。工作台桥只传短时授权和有界数据，按 session/run/代次核实。按需读前再验权限。相同 run 不重复注入，旧会话含已撤销内容时禁止继续使用原绑定。不改逐字插件，不加载全部默认源。
3. 集成投影确认信号、超时、取消和清空。验证关闭、重启、恢复和故障时无泄露；检索超时不取消普通对话。自动接入默认关闭，验收后用户主动授权。

**验** T07～T10、T15。重点是 stop 在召回期间到来时 `runtime.run` 调用数为零。

### D03 · 总装人｜对话选段写入、依据与纠正

**前置** D02、M10。**读** `server/workbench/state.ts` 的 `RunRecord` 与快照裁剪，规格 §2～4。**写** `shared/{workbench-port,brain/http}.ts`、`server/workbench/index.ts`、`server/local/{brain-routes,main}.ts`、`server/brain/recall/trace.ts`、新增 `server/brain/conversation.ts`。

1. 按归属只读已提交的 `conversationId/runId/role` 原文，服务端校验选区和摘要。被裁剪且从未留存的内容返回不可用；禁止用前端提供的“原话”补造。AI 说的话只能作为 AI 来源候选。
2. 预览原句、拟保存内容、归属、目标版本、隐私和冲突；确认才入库。更正以同 ID 新版本写入，记录为什么变以及触发证据。接追踪详情、旧版标记、删除清理和受影响会话失效。
3. `finalizeRun` 持久成功后只结算轨迹，未开启自动提取时不复制整轮。异常写入不逆转已成功的聊天，也不重发 SDK 请求。

**验** T03、T06、T09、T10、T12。

### D04 · 前端合流｜记住、为何召回、这条不对

**前置** C03、D03、P01。**读** M10 定位动作、C02 的 Store 与 C03 页脚。**写** `src/features/ai-assistant/chat/`、`src/features/brain/`、`src/services/local-workbench/{client,store}.ts` 和本卡测试。

1. 已完成消息支持选段或整条“记住”，校对用户原文和渲染选区，不能可靠映射 Markdown 时回退原文选择器。预览里允许修订总结但原话只读；确认后回执链接指定版本。
2. 页脚按 run 显示“已提供/明确引用/未确认”，展开显示理由、来源和当前失效状态；纠正、关闭分享和打开原文均走已有端口。刷新后按 run 重新读取，删除立即失效。
3. 新会话可选项目、人设、产品、渠道和分享范围，首次外发明确确认，变更上下文提示新开；取消保留草稿，不发送任何消息。记忆菜单打开 P01 的同一面板，回复下直接处理 E01 的新提案。

**验** T09。只核对一条回复的引用编号。

### E01 · 总装人｜首版自我更新，不另起第二个提取器

**前置** D03。**读** 页面设计 §3～5、`pruneRuns/finalizeRun`。**写** `plugins/brain-mnemon/`、`server/brain/extraction/`、`server/runtime/brain-bridge.ts`、`server/workbench/{index,state}.ts`、`shared/brain/http.ts`、`server/local/brain-routes.ts`。

1. 实现本项目内部 `readEngineStatus()` 和页面设计 §4 四个同源接口。确认主策略、Source 读写资格与 `capture/idle-review` 能力。不能用本地布尔值伪造插件已启用；没有可支持的管理入口就只读并说明原因。
2. 仅授权后向 Mnemon 提供 `remember` 提案动作。轮内只暂存，最终成功持久化才按范围消费，其他终态清理。空闲复盘只由已确认的 Host 工作流发起，复用同一去重键，检查暂停、费用、授权撤回和旧任务。宿主无法限制来源时禁止开启。
3. 生成 `new/update/conflict/duplicate` 判断与差异；默认进待确认。仅符合页面设计 §5 的短期项目进度可自动追加，记录策略版本、证据、失效时间和撤销入口。撤销也是一次新版本，禁止悄悄改历史。

**验** T20。给 P01 两个状态样例：可提议、仅本地只读。未核实的 Host 路径不上线。

## 把插件能力放回工作台

### P01 · 插件控制面板｜我的记忆和右侧共用

**前置** E01、M10。**读** 页面设计 §1、§4。**写** `src/features/brain/{engine/,BrainPage.tsx}`、`src/services/local-workbench/{store,client}.ts`、`src/features/ai-assistant/LocalAssistantProvider.tsx`。

1. 做唯一 `EnginePanel`、`openEnginePanel()` 和状态选择器。把“插件与连接”放进“我的记忆”，Mnemon 卡展示实际状态，Codex 卡打开已有向导。不是外部跳转或 iframe。
2. 依次做来源选择、手动/建议/有限自动三档、本轮捕获、空闲复盘、暂停和动态。首次开启确认数据范围和可能消耗；无权限时显示原因，不能点假开关。
3. 设置提交带版本，回读成功才显示生效；宿主待重启时同时显示目标和实际值。活动项点开 M10 的差异组件；关闭后取消刷新，不关闭插件本身。

**验** T17。给 D04 入口函数，D04 不得再复制一套设置状态。

### P02 · 人设页｜先让一条纠正跨页生效

**前置** D04、负责人批准该页。**读** `src/features/persona/ui-reference/{model.ts,WritingMemoryCard.tsx,PersonaProfilePanel.tsx}`。**写** 该目录的 `PersonaReferencePage.tsx`、`PersonaProfilePanel.tsx`、`WritingMemoryCard.tsx`，新增 `src/features/brain/persona/`。

1. 增加真实人设选择与建立，未绑定时保留“仅本页示例”，不能把示例记录直接转正式人设。真实区读取 `personaId` 过滤后的规则、候选和版本。
2. 将 `handleSaveProfile/handleExtract/handleConfirm/handleRollback` 的真实分支分别接共用提案、授权选段、逐条确认和追加恢复。示例 `previewWritingMemory` 只留在预览分支。禁止将样文全文当常驻偏好，禁止默认全选同意。
3. 使用 `CandidateDiff` 展示渠道、原句、写法和旧版；中枢或聊天处理后按同一 ID 回读，发生冲突保留草稿。给负责人“林姐 × 朋友圈”人工试用入口。

**验** T07。换公众号不适用朋友圈专属规则。做到这里先给人看。

### P03 · 产品中心｜事实、卖点、洞察分开

**前置** P02、该页获批。**读** `src/features/product-hub/model.ts` 的 `DOC_META` 与确认动作。**写** `src/features/product-hub/ProductHubPage.tsx`、新增 `src/features/brain/product/`。

1. 在产品标题旁加“关联真实产品”与选定产品的记忆区；必须有服务端 `productId`，与示例 reducer 状态隔离。
2. 用三个视图展示已确认产品事实、证据支持的卖点和用户洞察。资料更新先预览具体属性差异，确认后只更新该属性，依赖旧版的卖点标待复核。不得从样图或 `draft` 自动提取。
3. 旧价过期不可作为当前价格，推断不作为事实。解绑只解除关联，不删整库产品或其他页面证据。

**验** T07。核对一条过期价格不会进入场景预览。

### P04 · 知识库与项目｜从材料提炼，不复制整库

**前置** P03、这两个记忆区域获批。**读** `src/features/home/library/{LibraryPanel,Projects}.tsx`。**写** 这两个文件及 `src/features/brain/{knowledge,project}/`。

1. 在知识库提供“选择真实笔记/手动录入 → 选段 → 提炼为记忆”。用 M09 受控 `knowledge` 记录保存材料，默认为仅材料、不可自动召回；单独提案指回原文版本和范围。旧笔记只可手选认领。
2. 在项目区添加独立真实项目选择器、决策时间线、短期状态和案例。只读本项目绑定，选项目不等于授权发送给模型。现有演示成果仍保留演示标识。
3. 两处复用 `EvidenceDrawer`，找不到原文显示失效，不凭相同标题自动挂接。归档后排除后续自动召回。

**验** T03。能从结论定位原文选段。

### P05 · 朋友圈｜首个真实消费入口

**前置** P04、该区域获批。**读** `src/features/moments/ui-reference/{MomentsReferencePage.tsx,views/QuickCreateView.tsx}`。**写** 同两文件及 `src/features/brain/compose/`、`src/features/ai-assistant/LocalAssistantProvider.tsx`。

1. 单独增加“使用我的记忆”区，选人设、产品、项目，固定渠道 `moments`；请求 `context-preview`，列出可用规则、事实和版本。取消即丢弃本次选择。
2. “带到右侧”传草稿和作用域引用，不自动发送、不把记忆正文拼进草稿。若已有对话范围不匹配，提示新会话后再绑定；发送前重新校验。
3. 示例生成和真实右侧入口分开，不写回虚构作品。其他内容页本卡禁止修改。

**验** T16。打开右栏时发送次数仍为零。

### Q01 · 总装人｜交给 S2，不等人工测试

**前置** 汇总 P02～P05、A04、UX03、UX04、PL01 的当前进度。**写** 无。按[交接表](./brain-acceptance.md)只核 S2 使用的项目、会话、权限和草稿接口。未测项归到用户最后统测；有真实阻塞就指出影响哪些动作，其余获批卡继续。

## 后续卡：必须单独派发，不并入首版

### E02 · 重新编译、过期检查与分类建议

**前置** Q01、E01。**写** `server/brain/{evolution,transfer}/`、`src/features/brain/` 维护区和对应契约、路由由总装人合入。**读** M04 墓碑和 M08 迁移。先固定证据许可、策略和提取器版本，再分批 dry-run，输出保留/新增/冲突/过期/不可重建及依据；支持中止与续查。用户采纳才提交，动态分类只建议，不擅移文件。**验** T06、T11、T20。

### E03 · 经验沉淀与 Skill 草稿

**前置** E02。**写** `server/brain/skills/`、`src/features/brain/skills/`。**读** 已获准的纠正与采纳示例。聚合重复成功步骤 → 附来源和边界 → 草稿差异 → 离线回测 → 人工批准存入 `skills/`。回测退化或含私密原文禁止发布，旧版可回退。安装到运行时另行审批。**验** T20。

### X01 · 与 DSH 解耦的只读客户端

**前置** Q01、P4 获批。**写** `server/brain/adapters/` 和独立协议说明。**读** M01、M08、D01。先做无 DSH 离线读取，再用本地 stdio MCP 暴露受限 `search/get/history/evidence`，不开放任意路径与写入；按客户端独立授权、可撤销。复用已有数据层，不另建记忆库。**验** T11、T21。

### X02 · 两设备冲突协调

**前置** X01。**写** `server/brain/sync/replica/`、`src/features/brain/conflicts/`。**读** M03、M04、M05。先用两份离线目录做共同祖先、设备 ID 和操作 ID 对账；同祖先分叉保留两版供选择，删除优先，先同步墓碑再交换内容。不同设备同名版本不得覆盖；同步传输与私有 Git 另批。**验** T06、T21。
