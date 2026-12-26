# 不加班工作台 V2｜长期开发与统一终验入口

**当前断点：00 非付费范围已通过；首次开工从 P1-01 开始。01–25 未登记完成，接手先核实实际差异。** 2026-12-25 夜间修订：改为连续开发、轻量自测，最后由用户统一验收。以下提示词交给执行会话后生效；文档本身不会启动进程。

| 你现在想知道什么 | 阅读位置 |
|---|---|
| 空间切换后插件还在吗？目录里是什么？哪些资料可共享？ | [01 空间与数据地图](01-空间与数据地图.md) |
| 总控和侧聊为何不同？如何避免上下文混杂、处理归档和失联？ | [02 生命周期与会话治理](02-生命周期与会话治理.md) |
| 下一步改什么？最终用户怎么检查？ | [03 项目计划与逐节点验收](03-项目计划与逐节点验收.md) |
| 新用户从哪里开始？成果、历史和资料到哪里找？ | [04 用户使用手册](04-用户使用手册.md) |
| 如何把会议需求交给执行团队？演示要准备哪些样本？ | [05 会议决策、产品主线与交接样本](05-会议决策与交接样本.md) |

## 进度看板

P1–P5 是阶段，不是五次大派工。P1 = A（01–05），P2 = B（06–10），P3 = C（11–15），P4 = D（16–20），P5 = E（21–25）。以两位节点号为准。最终验收的第一个入口是工作台「总控台 → 顶栏」，不是让用户去开发环境手选项目数据目录。

| 节点 | 阶段 | 交付目标 | 状态 |
|---|---|---|---|
| [00](03-项目计划与逐节点验收.md) | 清理 | 旧派工下线；真实模型另验 | 非付费范围通过 |
| [01–05 执行卡 A](执行卡-A-空间与建项.md) | 空间 | 身份、新根、任务保护、首次建项、收集箱与分类 | 01–05 已实现·轻测通过（02 旧存储路径待迁移；04/05 界面未浏览器验收） |
| [06–10 执行卡 B](执行卡-B-会话与改稿.md) | 会话 | 主管绑定、产品资料与 Skill、侧栏跟随、受控改稿、面板接入 | 06–10 核心均已实现·轻测通过（真实原生/Studio/客户端 UI 未接线，见各条限制） |
| [11–15 执行卡 C](执行卡-C-交付与历史.md) | 交付 | 项目归属、失败恢复、成果与回放、工作记录、跨日查询 | 11–15 后端核心均已实现·轻测通过（真实 Host/Studio/交付/任务中心/UI 未接，见各条限制） |
| [16–20 执行卡 D](执行卡-D-共享与专业能力.md) | 联动 | 跨面板授权、记忆、人设、专业图片、视频分镜与工程 | 16–20 核心均已实现·轻测通过（真实知识/记忆/发送链/插件/UI 未接，见各条限制） |
| [21–25 执行卡 E](执行卡-E-整理与终验.md) | 长期运行 | 失联降级、整理预览、可选定时归档、恢复与终验 | 21/22/24 后端核心已实现·轻测通过（21 未接真实原生）；23 核心已实现但无原生适配/启用路由；25 收尾清单已整理，人工终验未执行 |

## 当前取舍

- **先聊再建项，建一次、后续复用。** 首进不强制选文件夹。展开右栏不是新建；项目内新对话换历史、不换已核准的工作位置；「独立对话」不挂项目。只有明确建项或具体文件动作缺位置才问。见 [现状与决策表](02-生命周期与会话治理.md#目录决策)；并入 04、06、08 验收，不另加节点。

- 不再兼容已下线派工协议。文字模板不调用真实生图或剪辑；原生主管普通对话、正式图片工具和独立视频工程仍是合法能力。
- 新数据布局按节点 02 单独切换，**目前仍按原路径存储**。不做双读双写、自动搬家或旧数据清空。取消业务兼容不等于修改 DSH 原生格式。
- 空间分开的是运行和私有状态，不要求每个空间复制所有软件或所有资料。公共原件按授权引用。工作区目录不是安全沙箱。
- 会话不是作品。新会话不等于没有基础规则；跨客户不分叉混杂历史。没有建立自动任务、没有删除真实会话、工程或知识资料。

## 既往记录（不作为后续门槛）

| 日期 | 节点 | 开发者证据 | 用户意见 | 下一步 |
|---|---|---|---|---|
| 2026-12-25 | 00 | 类型检查、生产构建、总控复用、架构门禁通过。42 项批量/交付/编排及 31 项总控检查通过；一次确认弹窗超时后定向复测通过。隔离官方 Host + 合成模型探针 100 项通过。构建仍提示小岛样式裸导入被忽略。未验证真实付费模型 | 待填写 | 当时待复核，见下行 |
| 2026-12-25 | 00 回签 | 未增加实测项；真实模型、实际扣费仍未测 | 用户回复「OK的」，随后要求细化计划 | 转入连续开发计划 |

## 执行口令（首次与换 AI 均可复制）

```text
请把这项工作作为当前会话的长期目标，直接动手开发，不要只输出计划。若支持持久目标，先核对当前目标，没有时创建，已有同一目标则继续，不创建定时任务。目标是按 docs/workbench-v2/README.md 连续推进 P1–P5，完成所有可安全实施的工作，或在本轮截止时交接。今晚截止北京时间 2026-12-26 07:00；若接手时已经过期，以我新给的时间为准，没有新时间则先报告断点。提前做完就收工，不空等。

先读 AGENTS.md 及其要求的指南、docs/workbench-v2/README.md 最新接力记录、03 任务书、05 会议约定和当前执行卡。核对实际工作树，从第一个未完成且可开工的步骤继续；无后续记录则从 P1-01 开始。按 A→B→C→D→E 往下做，不需要我逐项批准。每节点实现、轻量自测、必要修复、写断点后直接进入下一项，不因阶段结束停下。测试只用无浏览器的代码、模拟数据或隔离本地 API，遵守仓库必要检查。不打开或操控浏览器，不用无头浏览器，不点击、不截图。最后我自己统一验收。

不得操作个人数据、凭据、真实模型、付费服务、外发、生产日程或破坏性操作；不得改底座、绕过权限、覆盖他人修改或自行提交推送。卡住先做最小修复，仍不能安全继续就记录阻塞并转独立项，不假装完成。临近截止、资源不足或没有可安全推进的工作时，收齐任务并留下实际改动、自测证据、未测项、风险、下次起点和一份最终人工检查路线。不要为了凑进度牺牲可恢复性。
```

## 执行规则

1. **先确认现场。** 读 [仓库规则](../../AGENTS.md)、[开发指南](../DEVELOPER-GUIDE.md)，界面改动读 [UI 规范](../UI-DESIGN-SPEC.md)。记录分支、HEAD、已修改和未跟踪文件。已有实现先核对再补缺口，不重做 00。先检查当前节点的函数和调用者，按卡内顺序交付可独立检查的一小段。若分工，只有一个负责人写进度，同一文件不并写。
2. **连续推进。** 01→05→06→10→11→15→16→20→21→25 表示阶段边界，各区间内逐号做。每项核对实际 diff，至少留一条针对性检查结果；通过的是代码自测，不是用户验收。每完成一个节点、遇阻或准备切换上下文就更新下方断点和阶段状态。禁止只写文档、空函数、永久模拟返回或放宽断言来报完成。
3. **少测但测关键处。** 优先纯函数、类型、契约、内存 mock、临时目录读写或本地 handler；例如 01 只验同空间换工作区、切空间丢弃旧响应。需要 HTTP 时仅用隔离临时根、合成资料和本机回环，先核实不会读取私有配置或触发外部请求；无法隔离就用进程内替身。静态包构建与必要 Host 重启按仓库要求，仅用自有测试实例，带 `--no-open --no-watch`。不得启停用户实例。
4. **防止误开浏览器。** 跑测试前查入口、导入和初始化钩子；含 Playwright、Chrome、桌面控制或自动打开页面的混合套件整份跳过，不能只靠测试名过滤。必要时单列纯逻辑测试。不要跑大而全的套件。按改动范围执行 `npm run typecheck`、`npm run build` 和要求的 `npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`；同一批不重复跑无关检查。未跑、失败、模拟、真实本地接口结果分开记。
5. **受阻不死循环。** 同一故障初查后最多两轮有依据的修复复测，无进展则记录最小复现、影响和解除条件。依赖它的功能暂缓，先做其他有真实前置的模块；例如 02 目录边界失效不能启用 04 写入，可先做独立的分类解析。安全隔离、授权、数据完整性失效时禁止危险路径，不降级放行。所有可做项耗尽时交接，不反复重试、不等用户点击。
6. **收工。** 用主机时间检查截止点，最后约 15 分钟不再开大改动，留出复测与交接时间。完整记录中断处，收齐子任务、关闭自己启动的临时服务，不动他人服务。节点 25 只整合可用路径、未测和风险，不代替人操作。下一次使用相同工作树和新的时间窗口继续。长期目标不等于系统常驻服务，休眠、断线、会话或额度限制可能中断。

## 接力记录

**最新断点（执行 AI 每次覆盖本行）**：2026-12-26 完成深度对抗测试与一轮修复：原 25 个 V2 文件仍 **272/272**；7 个新增对抗文件共 **148 用例 / 128 通过 / 20 失败**（失败全部是保留的真实缺陷复现，非环境/flaky）。已修复并复测：授权路径别名/空间内部越界、重复项目目录、缺表库静默重建、重定位遗留索引、长文件名扩展名、405/领域错误契约、人设版本授权放大与 Unicode 注入、右栏状态/作用域引用、工作作用域 fail-open、成果历史跨空间/回读/覆盖、选区回读/伪造拒绝/全文回传、会话陈旧核验、非法日历日期、归档确认重放与畸形回调、备份额外目录与 `..` 空间 ID 等。`gpt-6-luna` 通过官方 headless DSH 与订阅插件在隔离临时 `DSH_HOME` 中 **8/8**（显式 opt-in；换网络节点后 403 消失，不是 V2 UI/Studio 已接线）。真实 HTTP V2 对抗 10/10、业务 Host 回归 18/18、typecheck 与 architecture 门禁通过，产物已重建。仍存 17 个策略核心 B 缺陷与 3 个跨模块真实断点；真实 UI/原生核验/Studio 流水/旧域双轨存储仍未完成。无提交、无推送、无发布；分支 `feat/no996-core`，HEAD `b34c0c2`。

下面只追加事实。状态选「开发中 / 已实现·轻测通过 / 已实现·未测 / 需返修 / 阻塞 / 依赖暂缓」。有部分未做写开发中，不用「完成」概括。只在用户实际反馈后另记人工结果。

```text
时间（北京时间）｜节点与卡内步骤｜状态｜分支与 HEAD
改动：相对文件、函数、产物、未跟踪文件；与原有改动界线
证据：检查命令 / API 与结果、模拟范围、失败和未测项
接力：阻塞与影响、下一步具体文件和函数、回退办法、遗留服务或任务
终验：用户以后在哪个页面、输入什么、应该看到什么（可引用 03 的行号或节点号）
```

```text
2026-12-25 22:40（北京时间）｜P1-01｜已实现·轻测通过｜feat/no996-core @ c4ac643
改动：新增 shared/scope-identity.ts（parseLoopbackOrigin / resolveScopeIdentity / ScopeIdentityGate）；新增 stage3/home/scopeIdentity.ts（readNativeWorkspace / useScopeIdentity）；TopBar 接入“空间 / 工作区 / 项目”三段身份，views/index 透传核验后的空间标签、当前回环 Host 与官方 workspaces 列表；types.ts 增可选 props。未改节点 00 旧修改。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/scope-identity.test.ts`（4/4）；`npm run typecheck` 通过。覆盖同 Host 换工作区、非回环/畸形 Host、旧代次迟到响应、同名不同 Host、按 root session 成员关系取工作区。未做浏览器视觉与真实 Host 切换。
接力：下一项 P1-02；空间标签只来自已验证 context，项目选择在 04 接入，因此当前明确显示“未选项目”。回退删除上述新增模块及 TopBar/views/index 引用。
终验：北岸切两个原生工作区，顶栏“空间”不变、“工作区”按当前主管会话成员关系更新；切南岸后 Host/空间/内容一起变，不沿用旧主管。
```

```text
2026-12-25 22:48（北京时间）｜P1-02｜已实现·轻测通过（核心）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/paths.ts（inspectV2Root / initializeV2Root / businessPaths / ORIGINAL_OWNERS）；新增 catalog.ts（openCatalog / WorkbenchCatalog，node:sqlite WAL + 空间归属 + V2 业务表）；新增 service.ts、routes.ts 与 GET /local/v1/v2/catalog/status；startWorkbenchService 在建目录/注册表前单次初始化 V2 根，旧根/未知非空根/坏标记拒绝；adapter 注入 NO996_WORKBENCH_LAYOUT=v2；business Host 装配 V2 库与路由；createStudioService 支持 layout='v2' 写 B/studio；业务构建产物 plugins/workbench-business/index.js 已重建。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/v2-root-catalog.test.ts`（6/6，连同 01 共 10/10）；`npm run typecheck`；`node scripts/build-workbench.mjs workbench-business`；`business-host.test.mjs` 8/8；无浏览器 `business-host-refactor.test.mjs` 10/10。测试使用临时目录，覆盖空根幂等、旧根/未知根/坏标记/忙锁不改文件、空间库错空间拒绝、V2 草稿重启读回且无 B/workbench。未做真实启动/浏览器与旧根人工迁移。
接力：下一项 P1-03；团队/面板/交付/任务/记忆索引的原件归属已列入 ORIGINAL_OWNERS，除 Studio 与 catalog 外尚为 pending，不得声称全部迁移。V2 根强制启用后，已有旧数据根会在启动时被拒绝而不会修改。回退移除根校验、V2 路由/服务并恢复 studio 默认 legacy；保留原数据目录不动。
终验：用预置旧根启动应明确拒绝且校验值不变；选空根启动后保存草稿，重启只读回新稿，业务目录只有一层 workbench 分类且无 workbench/workbench。
```

```text
2026-12-25 22:40（北京时间）｜P1-03｜已实现·轻测通过｜feat/no996-core @ c4ac643
改动：新增 shared/space-activity.ts（assessSpaceActivity / unknownSpaceActivity）；扩展 shared/space-contract.ts 的可选活动字段与 activityProbeTimeoutMs；新增 server/workbench-v2/activity.ts（probeSpaceActivity / createFileSpaceActivityProbe）；新增 plugins/workbench-business/src/activity-reporter.js 观察官方 agents.list、jobs.events、approval/request（只观察、不答复审批），写 B/activity/space-activity.json 心跳；Host 关闭时释放观察器；startWorkbenchService 默认改用文件探针；SpaceManager 归一化未知/超时/畸形为 unknown，isBusy 对 unknown、原生、审批、插件任务均保护，retainReasons 增 activity-unknown/plugin-tasks；release/retire 在异步探测后重查租约与启动态，重入取消 draining/关闭。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/activity.test.ts` 7/7；`tests/local/spaces/space-manager.test.ts` + `space-manager-extensions.test.ts` + `tests/local/control/control-plane.test.ts` 共 27/27；`npm run typecheck`；`node scripts/build-workbench.mjs workbench-business`。覆盖真实/空/畸形/过期/超时活动、审批在途、插件 job、租约探测中重入与只回收一次。未做真实 Host 启动、真实审批交互或浏览器验收。
接力：P1-04/05 待整合。生产默认文件探针在 Host 尚未写出首个心跳时为 unknown（保守保留）；直调 createSpaceManager 且完全未注入探针的低层调用仍保持旧测试兼容的零值。回退移除活动观察器/文件探针并将 isBusy 恢复旧两字段判断，保留租约重查修复。
终验：启动预置待确认任务后切南岸再回北岸，任务 ID 不变；停止观察器或删除测试心跳后界面应显示未知并保留 Host，恢复心跳且任务完成后才回收；真实审批、插件长任务另需人工确认。
```

```text
2026-12-25 23:08（北京时间）｜P1-04｜已实现·轻测通过（界面未浏览器验收）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/project-paths.ts（checkProjectPath / isStrictlyInside）、projects-model.ts、projects-fs.ts、projects.ts（createProjectService / ProjectService，预览/确认/读取/列表/改名/重定位/绑定核验）；允许显式选择的外部普通目录，拒绝盘根/home/内部数据根/其他空间/穿越/链接；取消零写、确认幂等、失联不猜替身、重定位保留 ID。新增客户端 stage3/project/api.ts、useProjectScope.ts、ProjectDialog.tsx；TopBar 增“关联项目”，ProjectDialog 经原生目录选择器预览确认、改名、重定位；项目身份传入 scopeIdentity。V2 路由接入 /projects/list|read|preview|confirm|rename|relocate；service.ts 暴露 projects。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/projects.test.ts` 9/9；routes.test.ts 1/1；`npm run typecheck`；`node scripts/build-workbench.mjs workbench-brand workbench-business` 通过（既有 island.css 裸导入 warning）。覆盖取消零写、幂等/冲突、同名跨空间不同 ID、仅确认后建目录、确认前换联接/同名目录拒绝、失联与重定位、危险路径拒绝、外部普通目录允许、注入创建失败返回 partial needs-review。未做浏览器视觉、真实原生目录选择器与真实 Host 重启。
接力：客户端对话框已接入但未浏览器验收；已通过把 scope/project 接线抽到 home/scopeIdentity.ts 的 useWorkbenchScope，避免 Stage3Home 超基线。回退移除 project-* 模块、路由与客户端 project 目录及 TopBar 引用；保留旧数据。终验：顶栏点“关联项目”，选已有目录先预览后确认；取消不建目录；改名/重定位后项目 ID 不变，失联时显示缺失且不自动认领同名目录。
```

```text
2026-12-25 23:08（北京时间）｜P1-05｜已实现·轻测通过（界面未浏览器验收）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/grants-model.ts、grants-fs.ts、grants-store.ts、grants-index.ts 与 facade grants.ts（resolve/add/remove/execution root/recheck/listGrantedFiles/confirmCategories/indexConfirmedFiles/queryConfirmedIndex）；仅授权目录轻分类，只返回首尾边缘摘要，不把正文/绝对路径给浏览器；确认后索引、原样重扫不重复、替换失效、只读/跨空间/联接拒绝、每批≤100。V2 路由 /grants/isolation|resolve|add|remove|files|confirm|index；隔离只信 Host 环境 NO996_WORKBENCH_ISOLATION_VERIFIED / NO996_WORKBENCH_ELEVATED，浏览器字段被忽略，Windows 默认 isolation-unverified。新增客户端 grantsApi.ts、ProjectMaterialsPanel.tsx 嵌入项目对话框管理态，支持添加资料目录、进度、勾选改分类、确认、撤权、隔离警告。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/grants.test.ts` 5/5；routes.test.ts 1/1；`npm run typecheck`。覆盖 15 份夹具 12 pending/3 skipped、中段标记不进入摘要、确认 2 后原样重扫仍 2 indexed/10 pending/3 skipped、替换失效、只读/跨空间/敏感路径/联接拒绝、105 份分 100+5。未做浏览器视觉与真实隔离环境。
接力：默认 Windows 未证明隔离时只可查看建议，确认入库必须由可信 Host 证明；原生目录选择未验。回退移除 grants-* 模块、V2 grants 路由和 ProjectMaterialsPanel 引用。终验：管理项目添加资料目录，看到待确认列表与首尾摘要，勾选分类确认后仅所选入库；替换文件或撤权后旧索引不可再用。
```

```text
2026-12-25 23:08（北京时间）｜P2-06（后端）｜已实现·轻测通过（原生 verifier 未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/sessions.ts（registerSessionUse / resolveSessionUse / commitActiveBinding / resolveSessionLocation）；区分 space-lead/project-lead/member/page-run/ordinary，普通对话不可升主管，登记仅存引用且幂等、变更版本化；resolve 归一化原生状态且绝不创建会话；bind 乐观并发且不覆盖其他用途；location 仅由可信 main grant 返回 workspaceId 或 cwdRef，普通对话默认位置仅当 Host 设 NO996_DEFAULT_LOCATION_APPROVED=true。V2 路由 /sessions/register|resolve|bind|location；HTTP resolve 无原生 verifier 不自行升级 verified，location 响应剥离 cwdReal。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/sessions.test.ts` 9/9；routes.test.ts 1/1（项目→资料→确认→登记→人工模拟已核验→绑定→位置整链）；`npm run typecheck`。覆盖用途隔离、普通不可升主管、乐观并发、双连接竞争仅一成功、workspaceId/cwdRef 互斥、缺项目/撤权/只读/失联阻断、默认位置未批准拒绝、响应不泄露绝对路径。未接真实原生会话核验/创建/挂组，未做浏览器。
接力：P2-08 需把官方原生会话与侧栏/顶栏目标接到本模块；在此之前 HTTP resolve 只能如实显示未核验。回退移除 sessions.ts 与 V2 sessions 路由；不改官方会话。终验：给项目登记主管会话并绑定后，新对话才解析到授权主目录；撤权或目录失联时阻断并显示原因，不自行建会话或猜目录。
```

```text
2026-12-25 23:14（北京时间）｜P3-14/15（后端核心）｜已实现·轻测通过（生产写入方未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/activity-ledger.ts（recordActivity / recordActivities / listActivity / authorizedProjectIds）与 yesterday-query.ts（yesterdayRange / queryYesterday）。复用既有 activity_events，不改 schema；记录操作者类型/发生及入库时间/项目作品页面/动作/前后版本/任务尝试/来源事件 ID/结果/原因/可见范围/原件引用，同来源事件幂等、异内容冲突、同任务多动作保留、批量事务回滚；写侧只收 origin=live，拒写 demo/external/replay/unknown，读侧也排除无 live 标记或非受信来源行；提示词/正文/密钥类字段拒收，仅存短原因与扁平白名单元数据。listActivity 先按空间/当前项目授权/可见范围过滤再分页，稳定按发生时间+eventId，游标翻页，撤权后标题数量链接均隐藏。yesterdayRange 按用户时区日历日左闭右开并处理 DST 23/25h、缺失/未知时区报错；queryYesterday 按 occurred_at 而非 recorded_at 过滤，返回当时结果与当前回查（跨午夜完成只计现在）、覆盖缺口、分页截断、未完成原因、原件入口状态；connectedSources 由 Host 声明，未接入不冒充无记录。V2 路由新增 POST /local/v1/v2/activity/record|list|yesterday；yesterday 用服务时钟与 Host 环境 NO996_ACTIVITY_CONNECTED_SOURCES（默认空，未知来源拒绝），list 不接受浏览器自报查看者。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/activity-ledger.test.ts` 14/14；新增 activity-routes.test.ts 1/1（记录→幂等→私有行隐藏→无接入 unavailable→声明全部来源后 complete→未知来源拒绝）；routes.test.ts 1/1；`npm run typecheck` 通过（流水整合当时）。覆盖固定时钟、上海月边界、纽约/柏林 DST、跨午夜、同名跨空间、撤权、回放排除、重复/乱序补记、重启、分页缺口、原件失联状态。未接 studio saveDraft/saveVersion、批量采纳/交付/插件回执等真实生产写入方；HTTP record 仅提供受认证的 Host 业务入口，不能据此声称已有真实动作流水。
接力：下一步把 recordActivity/recordActivities 在事实产生处接入（server/panels/studio.ts 的保存/版本/采纳/交付及 plugins/workbench-business 的回执），按实际接入来源更新 Host 的 connectedSources；当前 attempts 当前状态回查仅在阶段数据存在时生效，其他对象 current=null，原件 access 未传钩子时 unverified。回退移除两个模块、V2 activity 路由与测试；不修改官方聊天/调度。终验：人工改稿/AI 生成/插件失败各一次后重复推送并重启，应仍只三条动作；换南岸或撤权后看不到标题/数量/链接；跨零点核对昨日与当前状态。
```

```text
2026-12-25 23:20（北京时间）｜P5-22/23（后端核心与只读路由）｜已实现·轻测通过（原生适配与执行入口未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/archive.ts 公共 facade，以及 archive-model.ts、archive-time.ts、archive-store.ts、archive-policy.ts、archive-preview.ts、archive-run.ts。策略默认关闭，开启必须带匹配的明确确认与五项官方能力；自有表仅在明确开启时创建，预览/读策略零写入。previewArchive 按空间时区日历日回退（含 DST）列满 30 天、已结案、证据齐且非保护项的候选，逐条给保护/未知理由；保护含当前主管、活动绑定、置顶、法律保留、运行/待审批/未结束子项、待交付、未核验附件、唯一成果仅在聊天、状态未知等，缺失证据保守排除。runArchive 仅经注入 archiveNative 回调提交，提交前重查活跃与绑定版本，同日同对象唯一，策略停用/并发/重复/重启不重发，结果不明保持 unknown 待对账；reconcileArchive 只核对不自动重发；不创建日程、不改原生日志、不永久删除。V2 路由新增 GET /local/v1/v2/archive/policy、POST /archive/policy/disable、POST /archive/preview；没有原生归档适配器时不暴露 enable/run，preview 未注入 readEvidence 因而只会保守排除。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/archive.test.ts` 7/7；新增 archive-routes.test.ts 1/1（默认关闭、预览零表零写入、禁用幂等、enable 路由不存在）；归档作者单文件严格 tsc 无错误；最终架构门禁待备份模块拆分后复跑。覆盖上海 30 天边界、纽约 DST 23h、全部保护理由、连续预览字节/行数不变、缺确认/范围不符/能力缺失拒绝、并发一次、重新活跃跳过、未知不重发、停用停止、绑定版本变化跳过、原生 sessions 行不变。未接真实交付/置顶/法律保留证据存储，未接官方归档/恢复/回读能力，未创建任何真实日程或执行原生归档。
接力：需要宿主实现 readEvidence 与官方 archiveNative/readNativeArchiveState 注入后，才能开放 enable/run 并做真实归档与恢复；当前只有策略读取/禁用与保守预览路由。回退移除 archive-* 模块、V2 archive 路由及测试；不动原生日志。终验：先在界面/接口看到策略关闭与候选逐条理由；具备官方能力后由用户明确确认启用，满 30 天结案且无保护项才归档一次，未知状态只对账不重发。
```

```text
2026-12-25 23:20（北京时间）｜P4-16（后端核心）｜已实现·轻测通过（未接真实知识路由）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/resource-sharing.ts（ShareGrantRegistry / SharedDocumentReader / toSharedReference / guardKnowledgeRoute）。来源侧登记 grantId、源空间/库/文档/版本、接收空间/项目/使用者/用途、生效/到期、字段、敏感级别与隔离证据、撤销修订与日志；接收方只存引用。统一只读契约 read/open/cite 供经营与对话面板共用，服务端可信上下文校验空间/身份/项目/用途，仅返回获准摘录/来源/版本/有效期/状态，逐字段重建剥离路径、凭据、私稿、其他标题与总数；每次 probe 复核，撤权/过期/改版/失联/库漂移立即拒绝并清缓存；对话面板仅能把本次选中引用送入已绑定对话且送达前复核，重复/跨面板拒绝；活动库路由守卫拒绝外空间共享源、改 libraryId 或经活动库读取 shared/。敏感共享缺六类直接访问限制证据拒绝登记。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/resource-sharing.test.ts` 14/14（作者报告 14/14，主负责人独立复跑合并命令 15/15 含归档路由）；新增模块单文件严格 tsc 退出 0。覆盖同一事实两面板只读、先限范围再排序、跨空间/错使用者/错项目/错用途/未核验、写入字段拒绝、旧版本引用、撤权后新查询与旧引用及待发摘录清零、未生效/到期、v3→v4 不自动扩大、来源失联/漂移、发送途中失权、活动库与会话选库绕行。未接真实知识 controller/routes，未落盘授权登记，未真实探测文件工具/联接/附加目录/插件/索引。
接力：现有知识 controller/routes 尚未调用 guardKnowledgeRoute，登记表为进程内内存实现，重启持久化与跨 Host 分发待接；当前不能声称真实跨空间共享已阻断。下一步把来源侧登记与只读契约接到知识服务/经营出口和会话选库入口，并用真实宿主探测隔离证据。回退移除模块与测试，不改现有知识库。终验：北岸仅授权青杯手册某版本给南岸项目/使用者/用途，两面板只见获准事实与来源，撤销后新会话与旧引用均拒绝；任一真实入口仍可绕过则不得启用。
```

```text
2026-12-25 23:22（北京时间）｜P2-07（后端核心）｜已实现·轻测通过（原生执行链未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/turn-scope.ts 公共 facade，以及 turn-scope-model.ts、turn-scope-session.ts、turn-scope-sources.ts、turn-scope-history.ts、turn-scope-recheck.ts。resolveTurnScope 校验空间/会话登记/用途/核验/绑定版本/项目状态/岗位 allowedActions/人设/动作与 Skill 清单/有效授权，拒绝图片与媒体工具动作、错岗、旧人设、错页面作品；spawn 必须核验模型与工作位置，fork 必须有父/根会话与已完成轮次快照，敏感任务要求目录/记忆召回/工具均可隔离，混杂历史禁止分叉到隔离任务；只返回规则类别、项目指引来源、权限、限制和零副作用计数，不返回隐藏指令/正文。resolveProductSources 用显式 ProductIndexSnapshot 的稳定 productId 关联产品，按 knowledge→insights→points 语义键遍历而非卡片位置，逐份核对确认/过期/上游版本/05 已确认索引成员/实时哈希/授权版本/归档回执，缺失或无效列名并停在补齐或重选。selectHistoryRefs 只列同项目当前获准已确认索引元数据，不返回正文；adoptedOnly 需要匹配的采纳记录，否则提示未使用历史。recheckTurnSources 复核来源 ID/版本/哈希/授权版本/permissionVersion，事实与历史分栏、去重/冲突拒绝、摘录上限与再次哈希，嵌入命令仅作不可信数据。全部入口零模型/媒体/发送/写入。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/turn-scope.test.ts` 10/10（测试入口拆成 cases 文件，全部≤315行）；与面板测试合并独立复跑 23/23。覆盖三份资料语义顺序与来源追溯、缺件/未确认/过期/上游不符/归档回执无效、错岗/旧人设/错项目/重复/跨空间/未核验、spawn/fork/敏感隔离、撤权/换版/文件替换/权限版本变化、摘录截断、命令不改变权限、甲-731 不出现在乙项目、零副作用。未验证真实模型/产品中心/原生执行桥。
接力：产品中心档案尚未进 V2 catalog，resolveProductSources 需调用方传入 ProductIndexSnapshot；岗位/模型/工作位置/隔离声明需可信 Host 提供；历史自动推荐依赖 P3-13 真实采纳记录。下一步把 resolveTurnScope 接到实际发送前检查（在原生执行桥/会话入口），并将产品索引适配器接到产品中心；当前只有纯后端契约，未改发送链。回退移除 turn-scope-* 模块与测试。终验：青杯海报一轮只带本任务/本项目已确认来源，甲-731 与旧人设不可见；撤权或换版后下一轮复核拒绝，真实模型调用仍另行授权。
```

```text
2026-12-25 23:22（北京时间）｜P2-10（策略核心）｜已实现·轻测通过（适配器未接）｜feat/no996-core @ c4ac643
改动：新增 shared/studio-panel-capabilities.ts（parsePanelRegistry / assertPanelRegistryCoverage / buildPanelCapabilityMatrix / resolvePanelCapability / panelCapabilityResolver / assertPanelCapability / panelGroupOf）。从 config/panel-registry.json 全集构建：28 个生产面板按六组唯一归组 3/5/4/4/2/10，preview-host + 27 个 preview:* 逐项离线拒绝；声明动作与面板绑定覆盖全部 192 个 STUDIO_ACTIONS，面板 ID 不能充当动作 ID；未声明/未知/跨面板/阻断/本地/交接动作不误报可提议或可写；管理组 10 页只读；校验授权未核验/只读/能力/面板/目标范围、缺失或错版本修订、visualFields 与 detail-page screenCount、脚本定位、product-hub 下游复核、审核仅意见不改待审版本；归档独立流程永不随改稿发生，写成功要求回读。allowed 仅表示策略上限，不代表执行或写入成功。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/panel-capabilities.test.ts` 13/13；与 turn-scope 合并复跑 23/23；作者单文件 strict tsc 通过，主负责人全量 typecheck 当时仅剩 backup 并行错误、本模块无错误。覆盖登记表重复/漏登/越组/错 schemaVersion 变异阻断、新增预览自动离线、全部声明动作、授权/修订/目标/归档。未运行 test:panel-reuse/架构门禁（未改面板源码/公共组件），未做浏览器。
接力：本模块只做策略解析，不实现 readTarget→proposeChange→09 确认→readBack 适配器，不读写存储；授权与修订由调用方从真实存储读取。business/legal 当前无已登记动作，review-opinion 以目标类型表达。下一步把解析器接到 StudioHost/各页适配器与动作清单，按受影响面板跑复用/架构门禁。回退移除模块与测试，不改面板登记表。终验：六组各选一页询问当前作品与可改范围，未声明动作/错版本/越权/离线预览均应拒绝且不报成功。
```

```text
2026-12-25 23:27（北京时间）｜P3-11（后端核心）｜已实现·轻测通过（生产调用点未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/work-scope.ts（workScopeKey / resolveWorkScope / createCatalogWorkScopeStore / freezeWorkTarget / routeLateWorkResponse / normalizeWorkTarget / workTargetKey / verifyWorkTarget）。作用域由空间+项目+页面+作品 ID 解析，不使用标题/路径作主键；明确无项目才归未归类，缺失或畸形绑定不降级；核对项目 active、主授权 active/只读/引用一致、作品属于项目页面且未归档；冻结目标、基准修订与项目绑定版本，迟到响应只按冻结目标回读，伪造回显目标或版本拒绝，原作品变化/失权也阻断；团队目标归一化只许 pageId/projectId/documentId/revision/deliverableRef，拒绝 projectName/title/path 等未知字段，projectId 缺失不默认空项目。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/work-scope.test.ts` 16/16（主负责人独立复跑）；作者严格 tsc 新测试退出 0、全量当时仅剩并行 backup 错误。覆盖跨项目同名/同项目两稿/未归类独立、改名与升修订保持 ID、冻结不可变、切页迟到只回原对象、撤销/停用/只读/过期/跨空间/伪造目标、团队目标合法与伪造、同名不串写。使用临时目录真实 openCatalog 合成行与注入作品存储，不读真实数据。
接力：未接生产调用点（routes.ts/studio.ts/studio-batch.ts/客户端缓存/运行快照/批次/交付服务均未改）；catalog 无作品登记表，接入方需提供 WorkDocumentStore 并在新建草稿登记作品 ID 与 revision 0；只做目录库级授权，写回前仍应结合 ProjectService.verifyProjectBinding 核目录活性；项目改名/重定位递增绑定版本会使旧冻结目标需重新确认。下一步接 StudioPanel 缓存键、历史键、运行快照、团队目标与交付落点。回退移除模块与测试。终验：北岸两个项目各建同名首发稿交替打开历史互不串写，切页迟到只回原稿；伪造跨空间 ID 或撤权后不得回写。
```

```text
2026-12-25 23:27（北京时间）｜P3-12（后端核心）｜已实现·轻测通过（生产适配器未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/attempts.ts（createAttemptLedger / attemptSaveMutationId / attemptDeliveryId / canonicalJson / digestValue）。使用既有 attempts/attempt_steps，模块自有 attempt_extras 与 attempt_claims，不改 catalog.ts、schemaVersion 仍 1。登记请求/目标/输入摘要/原生会话轮次消息序号，分阶段执行/证据核验/版本保存/交付回执；同空间同请求同目标同内容幂等、异内容或目标冲突，显式 reworkOf 才新建；调用原生前持久 execute claim，任何恢复不重发未知执行/未证实或已确认取消/过期或活跃 claim；resumeAttempt 重核授权、目标、基准修订、证据摘要，按确定性 mutationId/deliveryId 回读，缺哪阶段只补哪阶段；版本与交付回读的空间/尝试/目标/输出摘要/ID 任一不匹配不报成功；并发同账本等待回读、不同账本靠持久 claim 返回 STAGE_BUSY。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/attempts.test.ts` 12/12（主负责人独立复跑）；文件 553 行、测试 770 行，未触规模门禁。覆盖幂等/冲突/返工、完整成功与二次点击、双实例并发原生仅一次、保存前失败只补保存交付、保存后响应丢失回读不重存、保存后回执前重启只补回执、未知/取消/过期 claim 不重发、撤权/目标/修订/证据变化拒绝、假成功回读不符不报成功、bindNative 冲突、跨空间隔离、默认授权。未调真实模型。
接力：生产原生执行/版本/交付/证据均由调用方注入，尚未接 StudioService.saveVersion/交付服务/官方会话事件；现有 StudioService 作用域缺 documentId，需结合 P3-11 或扩展作品映射。返工仅允许 failed/unknown/delivered 前次，进行中先恢复；保存/交付幂等依赖生产存储实现固定键去重与回读。回退移除 attempts.ts 与测试（模块自有表随临时库删除）。终验：生成成功保存失败后刷新双击补存，只一个版本一份回执；未确认取消不重发、不假停止、不假保存。
```

```text
2026-12-25 23:30（北京时间）｜P4-18（后端核心）｜已实现·轻测通过（未接真实发送链）｜feat/no996-core @ c4ac643
改动：新增 shared/persona-resolution.ts（resolvePersona / lockPersona / verifyPersonaLock / composePersonaSend / routePersonaResult / personaSourceLine / personaLockVersionTag）。按任务指定→作品→页面→项目→空间→中性逐级取第一个明确设置，显式中性立即停止；指定层失效/换库/换档案/换空间/撤权/到期/未授权/无字段/版本缺失/非正式或未发布/目录不可用均返回需重选，不静默降级也不回显原文。同名跨库按空间+档案+库+人设ID+版本识别；仅把授权口吻字段（tone/perspective/addressStyle/sentenceStyle/vocabulary/avoidPhrases/examplePhrases）∩有效授权注入，值单行化限长限量，岗位/工具/写入规则/原文不进入提示词；锁定到任务+作品+作品修订，发送前复核版本存在发布/授权未撤未到期/字段仍授权且内容未变，任何拒绝 injection=null、redacted=true；更新仅影响新选择，旧稿保留旧版本；岗位权限信封逐字段原样返回、permissionDelta 恒空，审核岗位请求覆盖原稿仍不可写；迟到结果按当前/原目标路由不覆盖。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/persona-resolution.test.ts` 13/13（主负责人独立复跑）；作者严格 tsc 模块与测试通过。覆盖五层优先级与回退、显式中性、指定层失效不降级、13 类失效、同名跨库、字段级授权、单行限长、V1→V2 旧稿保留、撤权到期不回显、任务作品修订锁定、两页并发、审核权限不变。纯逻辑内存合成数据，未接知识库/MyBrain/catalog/React/发送链，未调用模型。
接力：目录、授权、绑定由调用方每次提供并负责可信性，锁未持久化，到期状态由调用方传入；本模块不判断口吻语义质量。下一步把 loadWorkspacePersona/知识目录/授权记录映射为 PersonaCatalog/PersonaGrant/PersonaBindingSet，接到实际发送前与版本元数据。回退移除模块与测试，不改 persona 插件。终验：公众号创始人 V1 与另一页测评员各自锁定，升 V2 后旧稿仍标 V1；要求审核员用创始人语气覆盖原稿只能提意见，切库/撤权后不注入。
```

```text
2026-12-25 23:36（北京时间）｜P2-09（后端核心）｜已实现·轻测通过（生产存储/模型未接）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/selection-patch.ts（captureSelection / proposeSelectionPatch / commitSelectionPatch / fingerprintSelectionText）。capture 记录作品/草稿 ID、content 字段、修订、选区起止、选中文字、SHA-256 全文指纹与绑定版本，拒绝 IME 未结束/未保存变化/队列不稳/空或越界选区/文字不符/修订过期/权限拒绝；propose 核对 wechat-article:rewrite 与 targetItemId=content、targetText 仅选中段，返回旧段/新段/差异与候选，拒绝整篇/包裹前后缀/空/无变化/超长候选，零写入；commit 要求明确 confirmed 与稳定编辑器状态，写前重核权限/绑定，事务内复核草稿身份、修订、指纹、选区与候选范围，以原稿前缀+候选+原稿后缀构造新正文，仅改 content，修订+1 并追加 V2，V1 与其他字段不变；同 mutationId 返回原结果，异内容冲突，双击只写一版，同选区并发仅一成功；抢先保存/换稿/撤权/绑定变化/文档消失均不报成功，回读失败/不匹配 pendingVerification 且 saved=false。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/selection-patch.test.ts` 20/20（主负责人独立复跑）；模块与测试各 897 行（<1000）；作者严格 tsc 单文件通过。覆盖首尾/空行/标点/重复段/标题保持、取消零写、双击一版、并发一成功、整篇候选拒绝、权限/版本冲突、回读失败、历史上限不写、回放证据缺失不报已存。未调用真实模型或原生 rewrite，未做浏览器 IME/编辑器接入。
接力：生产接线需把 Host 存储与权限/绑定适配为 SelectionDocumentStore/SelectionAccessVerifier，按目标串行 mutate 并原子持久化 mutationId→fingerprint+原结果；极端撤权竞态需适配器在事务入口复用 Host 授权快照；调用方需传入已核验原生候选，本模块不验证模型回执来源。下一步接微信正文编辑器、Studio 版本提交与原生 rewrite 执行链。回退移除模块与测试，不改 studio.ts/UI/官方会话。终验：首发稿 V1 三段，仅把第二段改杯盖可拆洗，取消仍 V1、确认成 V2；另窗先保存后旧窗冲突，重复段只替换选中位置。
```

```text
2026-12-25 23:38（北京时间）｜P5-24（后端核心）｜已实现·轻测通过（未接真实 Host/UI）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/backup.ts 公共 facade，以及 backup-model.ts、backup-io.ts、backup-export.ts、backup-verify.ts、backup-restore-data.ts、backup-restore.ts。createProjectBackup 只导出目标项目与活动授权原件/版本/回执/Studio V1/V2，SQLite 一致快照包含未合并 WAL 行，排除其他项目空间同名对象、敏感文件与凭据，不泄漏绝对源路径；manifest 含格式版本、快照 ID、版本映射、相对路径、大小、摘要、缺失项与外部工程脱敏引用，失联外部视频只列 missing/missingExternal 不复制不猜。verifyProjectBackup 校验篡改、路径穿越、额外文件、联接、摘要与包外 expectedManifestSha256；previewProjectRestore 要求空白目标 V2 根并拒绝非空/已有数据；restoreProjectBackup 隔离暂存后发布，映射新项目/授权/source/会话/尝试/事件/Studio 草稿版本 ID，写旧来源 provenance，旧授权 revoked/stale、主管绑定为空、会话 offline、Studio runs/requests 清空，不激活旧权限；失败不发布半成品，发布后回读失败回滚且空根保持为空；并发改稿/源文件损坏/结构库变化整批失败不重试不覆盖，输出在源业务根或授权目录内或已存在拒绝。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/backup.test.ts` 7/7（主负责人独立复跑约 5.6s）；拆分后模块≤608行、测试607行，作者本地 tsc 备份模块/测试零错误。覆盖只导目标、WAL 一致、空白根新 ID 恢复且 Studio 可读 V1/V2、原项目不变、篡改/穿越/额外文件/联接/非空根拒绝、暂存/发布失败回滚、并发改稿/损坏/结构变化中止、撤权共享手册不入包且恢复后无活动权限、输出位置/已存在拒绝。未接真实 Host/UI、未读真实数据。
接力：恢复后项目状态 restored、授权不激活、需用户后续显式重新授权/激活；外部知识库/视频工程仅脱敏引用与缺失原因，不复制，需重新定位；默认单文件 64MiB/总量512MiB，必需 indexed 原件超限整批失败；未传 withWriteBarrier 时乐观一致性，发现并发变化直接失败；同时重写 manifest 与全部文件需包外摘要核对。下一步在 V2 Host/界面提供备份/校验/预览恢复入口与显式重新授权流程。回退移除 backup-* 模块与测试，不动原项目或真实数据。终验：给目标项目做一致备份，空根恢复后项目/版本可读但旧主管授权日程不生效，篡改/非空根/半成品全部拒绝；失败可退回上一已验构建与匹配数据根，不覆盖现用根。
```

```text
2026-12-25 23:40（北京时间）｜P5-21（后端核心）｜已实现·轻测通过（未接真实原生会话/UI）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/session-reconcile.ts（createSessionReconciler / classifyNativeObservation / createReconcileContext）。从会话绑定与独立作品版本引用出发，按权威证据分级 available/archived/deleted/denied/offline/unknown；只有身份匹配 tombstone 或 delete-receipt 才判 deleted，空列表/单次或多次404/超时/网络错误/畸形观测/身份空间不符/证据缺失均不判删除不新建。归档仅经注入 native.restore，恢复后同空间同 ID 再 inspect 回读 available 才成功，缺能力或身份不符不报成功。确证删除保留 sourceMarker 与旧绑定，只有明确 userConfirmed+confirmationId 才可新建关联会话，同确认标识并发/重试只调用原生一次，回调返回旧 ID 拒绝，旧绑定与版本快照前后不变；旧 ID 不改写。无权仅 canRequestAccess，不泄露摘要/稿件；独立原件按稳定 versionId 实时读取并每次核作品权限，撤权即拒，防串版本/项目/页面；仅聊天显示无独立原件，不造版本；空间切换推进代次，迟到响应 STALE_RESPONSE 且清空摘要/绑定/稿件/按钮，新建回调期间切空间作废迟到结果但保留确认幂等；重查与打开不改绑定/版本，不级联删稿。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/session-reconcile.test.ts` 16/16（主负责人独立复跑）；模块851行、测试844行；作者严格 tsc 通过。覆盖六态、空列表/404/超时不删除、归档回读同 ID、缺能力不假恢复、确证删除显式确认与并发一次、切空间迟到与确认幂等、无权不泄露、独立原件撤权/串稿拒绝、仅聊天、跨空间/畸形观测。未调真实会话 API、未删除数据、未接路由/UI/Studio 存储。
接力：需后续适配层把原生会话 inspect/restore/create 与 Studio 独立版本存储注入；sourceMarker 与删除证据未持久化，调用方落库并保持旧 ID；新建关联会话超时/响应丢失防重复依赖 confirmationId 与原生幂等，本模块不重发已超时新建。下一步在顶栏/侧栏提供状态、重查、申请权限、显式确认新建关联与打开独立稿件入口。回退移除模块与测试，不触碰真实会话或稿件。终验：北岸首发稿 V2 归档再恢复仍同 ID 且 V1/V2 可读；已删/离线/无权夹具只给对应操作，误换主管、恢复同名对象或失联删稿均不通过。
```

```text
2026-12-25 23:42（北京时间）｜P4-20（后端核心）｜已实现·轻测通过（未接真实视频插件/UI）｜feat/no996-core @ c4ac643
改动：新增 shared/video-storyboard-handoff.ts 公共 facade，以及 video-storyboard-model.ts、video-storyboard-confirm.ts、video-handoff-manual.ts、video-handoff-adapter.ts、video-handoff-receipt.ts。校验镜号唯一/时长/画面/口播/字幕/授权素材/缺项/总时长；逐镜配对已采纳真实图与确认台词，缺图或台词未确认仅留草稿，改任一镜或素材撤权/换版后确认过期并指明镜号；文字脚本确认不等于导出授权。默认手动交接生成三镜清单/复制文本，标未核验，仅复制带入，不自动新建/渲染/发送/导出；有适配时按插件身份/版本/启用/作用域/权限/能力核验，区分未安装/停用/仅原生/需复核/可联动，升级或恢复重验。工程绑定按稳定工程/子作品/业务项目 ID 查重不按标题，一工程两作品、重复绑定、错作品/错版本/错任务回执拒绝；草稿回读、导出授权、排队/执行/失败/未知分别记录，未知复用原任务不重导；成片仅真实文件回读（存在/可读/非空/目标容器魔数/获准路径）通过才登记，模拟/空文件/WebM冒充MP4/文本/越权/穿越/缺失均拒绝；工程移走只待重定位，不认领同名新工程，核实原身份后保留任务与成片引用；插件停用禁新调用但保留引用，恢复重验后可继续，升级需显式重绑。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/video-storyboard-handoff.test.ts` 10/10（主负责人独立复跑）；拆分为 facade+5子模块，模块最大440行、测试896行；作者严格 tsc 通过、全量当时本任务0诊断。覆盖分镜边界、确认过期、手动交接零自动动作、插件五态/升级恢复、工程绑定、错回执、真实临时 MP4 文件头回读、一工程两作品 A 成功 B 失败、移走/同名不认领、停用保留引用与恢复、未知不重导。未接真实插件/模型/渲染/导出/网络/业务库/UI；文件识别只按容器魔数不解析编码，成片登记后文件被移动不自动撤销。
接力：需宿主提供真实插件能力探测、文件回读探针与工程位置/原任务查询，并把 VideoHandoffRegistry 接到视频脚本页/视频创作台；未确认分镜、错轮/错作品/模拟回执不可登记。下一步接现有脚本页逐镜确认、手动交接入口与 OpenFilm 工程身份核验（找不到公开能力时停止，不猜接口）。回退移除 video-* 模块与测试，不改现有视频/脚本 UI。终验：青杯15秒三镜改一句重新确认后手动带入，一工程 A/B 两稿 A 成功 B 失败分列；仅打开面板/排队/错版本/失联文件不算交付，移走工程只提示重定位。
```

```text
2026-12-25 23:44（北京时间）｜P4-19（共享核心）｜已实现·轻测通过（未接真实图片服务/UI）｜feat/no996-core @ c4ac643
改动：新增 shared/image-generation-gate.ts 公共 facade，以及 image-generation-contract.ts、image-generation-plugin.ts、image-generation-plan.ts、image-generation-verification.ts、image-generation-session.ts。按空间核插件包名/版本范围/启用/作用域/实际工具权限/适配合同/回执能力，区分 not-installed/disabled/native-only/linked/needs-review；升级、切空间、停用后重启用带旧准入重验，停用只禁新调用并保留既有引用。仅产品图/海报/海报复刻/详情页四专业页有单张入口；产品图校验产品特征+视角+必需参考，海报主副标题+版式+比例匹配输出尺寸，海报复刻须授权原图+非空且不冲突的保留/替换项，详情页1–12屏编号连续且各屏标题/文案/尺寸独立；缺参考/错编号/无关图替代拒绝。先审文字方案、再预览、再单张确认，一次令牌仅当前一张，重复点击不增请求，取消零调用，改参数/素材递增修订并作废旧令牌；错轮/错调用/错结果/模拟/纯文字/缺失不可读附件/ID媒体字节尺寸作品修订请求不符均拒绝。失败只重试当前张且重新预览确认，超时/回执不明不自动重发；详情页严格按1→N，失败/取消阻断后续，逐张采纳后按序预览并另行确认合成，可退回单屏重做且其他屏附件版本不变，缺屏/尺寸冲突/合成失败保留单张与旧版本，新合成只追加版本；既有四页 generate/edit-image 动作仍为 blocked。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/image-generation-gate.test.ts` 19/19（主负责人独立复跑）；拆成 facade+5子模块，最大567行、测试684行；作者全量 tsc 新增6文件0错误。覆盖插件五态/复核、四页参考与字段、回执核验正反例、单张确认/取消/改参/失败重试、详情页顺序/取消/失败/重做/合成追加、旧版保留。纯逻辑与合成回执，不持久化、不调用真实工具/模型、不读写真实附件；未接专业页执行链。
接力：Host 需把真实会话事件/附件回读映射为 ImageRoundRecords/ImageAttachmentReadback 并落库；合同常量固定 dsh-codex-subscription >=3.4.0 <4.0.0 与适配/回执合同 '1'，升级后需更新并重验；真实合成器需在 Host 层注入，当前 composeDetailPage fail 仅测试缝。下一步接四个独立专业页的确认/预览/采纳/合成入口与官方 codex_image_generate 执行链，真实调用仍需用户另行授权与费用提示。回退移除 image-generation-* 模块与测试，不改现有 UI/动作。终验：四页各单张先审文字再确认，取消/改参/错回执不采纳；详情五屏逐张确认，退回第2屏只重做该屏，其余附件版本不变，齐全后另行确认合成。
```

```text
2026-12-25 23:46（北京时间）｜P4-17（共享核心）｜已实现·轻测通过（未接真实记忆/知识服务）｜feat/no996-core @ c4ac643
改动：新增 shared/archive-profile-policy.ts 公共 facade，以及 archive-profile-model.ts、archive-profile-session.ts、archive-profile-memory.ts。真实/演示档案在 root/profileId/libraryId/myBrainId/indexId/bindings/sessionId 全部独立，共用/嵌套根/共用绑定拒绝启动；ArchiveProfileHost 核实当前档案与代次、切换递增 generation 并停用旧上下文，跨档案或旧代次迟到结果回原档案不写当前页；示例来源只按显式 provenance（正式初始记忆/知识 starter seed/演示建议/用户内容）分类，不按标题正文猜。四开关知识检索/记忆召回/短摘要/记忆建议独立：知识先经 P4-16 SharedDocumentReader 授权与范围校验，撤权后无命中；记忆关仅跳过记忆分支，短摘要独立且从不落库，建议未批准不入正式库；子成员只获授权摘录与本人 audience 短摘要，不触发主管记忆召回/建议；候选显示档案/来源/用途，接受前复核当前档案/代次/MyBrain 版本/写权限，正式写入仅经注入 writer，失权或失败不回显建议原文，重复接受只写一次；演示建议只写演示根，真实档案不可见；快照重启后隔离仍成立。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/archive-profile-policy.test.ts` 19/19（主负责人独立复跑）；facade+3子模块最大431行、测试805行；作者全量 tsc 本任务0错误。覆盖独立根/档案/库/绑定、切换代次与迟到、provenance 分类、四开关6种组合逐项核对 reader/注入块/建议/写入、关记忆开知识正例、P4-16 撤权、演示不可用真实库、子成员范围、短摘要≠建议、接受前复核/写失败/旧票据、跨档案迟到、重启隔离。纯逻辑合成夹具，未改 auto.ts/native-bridge/memory/knowledge 插件，未接真实服务/模型。
接力：现有 seedStarterExamples 尚未输出显式 seed 标记，接入时需初始化入口补齐 provenance；重启为状态快照+合成存储模拟，非真实持久化；并发仅同建议 DECISION_IN_PROGRESS 防重与写前复核，非跨进程锁。下一步在记忆/知识插件与 native 组装链接入 ArchiveProfileRuntime 四开关与候选审批，用真实 MyBrain 回读验证。回退移除 archive-profile-* 模块与测试，不改现有记忆/知识库。终验：关记忆开知识新会话可引手册，拒绝偏好建议正式记忆无新增；演示档案接受的建议/人设/项目不出现在正式档案；切档案重启后仍隔离。
```

```text
2026-12-25 23:50（北京时间）｜P3-13（后端核心）｜已实现·轻测通过（未接真实 Host/UI）｜feat/no996-core @ c4ac643
改动：新增 server/workbench-v2/result-history.ts 公共 facade，以及 result-history-model.ts、result-history-evidence.ts、result-history-view.ts、result-history-core.ts。来源只由可信入口显式赋值，忽略记录自报 origin/mode/sourceMode/verified；demo/external/live 同名同 ID 隔离，回放不进候选/未读/审核/采纳/流水/昨日。verifyAttemptEvidence 按本次尝试、answerSeq、任务/成员/轮次、实际加载 Skill 名称版本内容哈希、回答前最后一次 Skill 调用及成功结果匹配，不取最后一次无关回答；返工必须新尝试并关联退回旧候选；图片要求非模拟 codex_image_generate 回执+可访问附件且字节类型匹配，文字方案不算。readHistoryPages 处理游标分页、去重、缺段、读取失败、异常游标、预算超限与显式 gaps，返回 incomplete+reasons，不完整覆盖不能通过证据核对。markViewed 只改通知；returnCandidate 留原因/旧候选；adoptCandidate 校验基准修订、写正式版本并回读匹配后才标采纳，支持回读失败补读与写前失败重试不重复版本；只读详情列输入提示词/授权资料名称版本可见摘录（过滤未授权）/输出正文或缺失原因/Skill 名称版本示例配置或真实调用证据，缺失标未提供不补造；示例/回放有蓝色徽标+文字；容量满返回错误不挤掉唯一证据，分页不改版本总数；切回正式清空回放选中。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/result-history.test.ts` 10/10（主负责人独立复跑）；拆分为 facade+4子模块，最大259行、测试619行；`npm run typecheck` 通过；作者运行架构门禁 PASS 56/56。覆盖三来源隔离、证据按尝试/序号/轮次/Skill 匹配、错轮/无关/回答后调用拒绝、图片非模拟回执、401 条分页与缺段/失败、通知与版本分离、退回留痕/返工新版、只读详情缺失标未提供、容量不挤旧证据、回放清选。未接真实 Host 路由/studio 版本存储/交付服务/任务中心/UI，候选与历史状态在实例内存，未做跨进程持久化/重启；未读真实会话素材、未调用模型。
接力：正式版本、附件访问与回执由注入 FormalVersionStore/AttachmentReader 提供，demo 场景与外部授权快照由可信加载入口传入；昨日统计时间范围由调用方提供。下一步接 studio.ts 版本存储、交付服务、任务中心与历史列表/详情 UI，在真实宿主验证事件流与重启。回退移除 result-history-* 模块与测试，不改交付/历史现有代码。终验：打开未读候选退回一次再采纳新版，旧稿仍在；会议示例/授权历史回放逐项显示提示词/资料/输出/Skill，标示例/历史回放且零写零模型；切回正式清空回放且不污染统计。
```

```text
2026-12-25 23:48（北京时间）｜P2-08（客户端核心）｜已实现·轻测通过（未接现有 UI）｜feat/no996-core @ c4ac643
改动：新增 plugins/workbench-brand/src/client/chat/dock-target.ts 公共 facade，以及 dock-target-types.ts、dock-target-resolve.ts、dock-target-session.ts、dock-target-intent.ts。业务入口先查核验过的 06 绑定→明确目标；无绑定返回 choose-or-create，绝不落入普通聊天/主管/首条会话兜底；保留明确成员目标与原生普通对话分支。makeTargetKey 涵盖空间/项目/页面/作品/目标类型/会话或成员身份，未确定目标每次唯一键不共用缓存，并派生 bridge/knowledge/persist 键隔离同页两稿。follow 每次重读绑定+权限，撤权阻断、绑定消失选择/新建；pin 冻结原空间/项目/页面/作品/版本/会话，页面切 B 仍指 A 且需明确确认，跨空间/撤权/归档/失联/改绑他稿/reader 失败即失效且不保留旧正文。DockEpoch 切 scope 递增代次、幂等释放旧订阅，迟到结果只回原任务、不切回旧页/覆盖新稿；关闭右栏不取消任务、不抢焦点。DockIntentController 拆开展开/新建/重试：展开两次不创建，项目内新建携带项目（无页用 project-lead，不虚构页/作品），独立新建不带项目/旧工作区，重复点击/重试合并一次创建，失败不猜旧会话，结果缺有效 sessionId 即失败，迟到成功/失败不覆盖新页，关闭期间成功重开可见，焦点移动后不抢焦点。
证据：`node --experimental-strip-types --test tests/local/workbench-v2/dock-target.test.ts` 27/27（主负责人独立复跑）；拆成 facade+4子模块，最大307行、测试815行；`plugins/workbench-brand/tsconfig.json` tsc exit 0。纯核心合成数据，未接 register.ts/StudioPanel/NativeChatDock/studio-knowledge-session，未做真实 UI 焦点/订阅/06 Host 集成/E2E。
接力：现有 UI 仍需把 resolveBusinessDockTarget/followDockTarget/pinDockTarget/makeScopedCacheKeys/DockIntentController 接到 openViaBestHost、StudioPanel、知识缓存、运行持久化闭包与 NativeChatDock；绑定/权限须每次传新鲜 reader 数据，目录活性仍走 06 resolveSessionLocation。回退移除 dock-target-* 与测试，不改现有聊天/右栏。终验：打开首发稿右栏收起重开同一短 ID；项目内新建换 ID 且项目位置不变；独立对话未归类；固定原稿切到续稿仍指原稿且需明确确认，切回跟随重读绑定；展开/新建/重试各自正确且不猜旧会话。
```

## 本轮最终交接清单（2026-12-25 23:48）

**已实现并轻测（核心/契约，不等于生产全链可用）**

- 空间与建项：01 身份与代次、02 V2 根/目录库/Studio 直挂、03 活动观察与 unknown/插件任务保护、04 项目生命周期+客户端对话框、05 授权目录轻分类+资料面板。
- 会话与改稿：06 会话用途/绑定/位置解析后端、07 干净上下文/产品来源/历史参考、08 右栏目标/固定跟随/代次/新建意图核心、09 选区捕获/差异提议/原子确认提交、10 面板能力矩阵。
- 交付与历史：11 作品作用域与迟到隔离、12 尝试账本/只补缺失阶段、13 成果来源/证据/版本历史、14 工作流水、15 昨日查询（含 V2 只读/登记路由）。
- 共享与专业能力：16 单文档跨空间只读共享、17 真实/演示档案隔离与四开关、18 人设优先级/锁定/权限、19 图片插件准入/单张确认/回执、20 分镜确认/手动交接/工程核验。
- 长期运行：21 源会话失联对账、22 整理只读预览与 V2 只读路由、23 授权归档核心（原生回调注入、默认关闭、无启用路由）、24 项目一致备份与空根恢复、25 本轮收尾与人工终验路线。

**已写未测 / 未接线**

- 真实原生会话核验/创建/挂组/恢复、真实 Studio 版本存储、真实交付/任务中心/知识/记忆/MyBrain/图片工具/视频插件/OpenFilm 工程适配均未接；这些节点的正确性目前只有纯模块或注入替身测试。
- 01/04/05 客户端入口已接入并构建，但未做浏览器视觉、真实目录选择器、真实隔离环境验收；08/09 等客户端核心未接现有 UI。
- 14 的真实生产写入方（saveDraft/saveVersion、批量采纳/交付、插件回执）未接，Host connectedSources 默认空，不能把已有模块当作真实全量流水。
- 16 的知识 controller/routes 未调用 guardKnowledgeRoute，授权登记为进程内内存；17 的 seedStarterExamples 尚未输出显式 provenance；19/20 未接四页/视频页执行链。
- 02 的团队/面板/交付等旧 store 仍可能写 `B/workbench/*`，仅 Studio 与 catalog 已直挂，旧存储路径迁移为待办。

**阻塞及未做**

- 真实模型/付费图片/视频服务、外发、真实日程、真实用户数据、浏览器/Playwright/CUA 均按用户限制未使用；真实原生/插件能力未确认前不得开放自动归档、自动图片/视频生成、自动共享或正式记忆写入。
- P5-25 只整理证据与人工路线，未代用户执行终验；真实环境中的全链路（建项→写作审核→图片→视频→归档→昨日追溯→恢复）尚未验证。

**下次第一步**

1. 用真实宿主先接 06 原生会话核验与 08 右栏目标，再接 09/11 Studio 版本与选区提交，最后把 12/13/14/15 的版本、交付、流水、昨日查询串起来；每接一段跑对应模块测试与 Host 回归。
2. 另起集成线接 16/17 的真实知识/记忆入口，以及 19/20 的插件能力探测与文件回读；无公开能力或隔离证据时保持拒绝，不猜接口。
3. 接 21 的原生 inspect/restore/create 与独立版本存储、22/23 的 readEvidence/archiveNative，再按 P5-25 的路线做人工终验。先解决旧 store 的 V2 直挂欠账，避免新根下仍写 `B/workbench`。

**本轮验证汇总**：`node --experimental-strip-types --test tests/local/workbench-v2/*.test.ts` 合并运行 **272 tests / 272 pass / 0 fail**（25 个文件）；业务 Host + 空间管理/扩展 + 控制面 + 启动保护回归 **48/48**；`npm run typecheck` 通过；`npm run test:architecture` **PASS（56/56，无新增超长/依赖违规）**；`node scripts/build-workbench.mjs workbench-brand workbench-business` 完成（仅既有 island.css 裸导入 warning）；未提交 git。

## 深度测试与修复记录（2026-12-26，区分模拟 / 本地回环 / 真实订阅）

### 1. 真实模型受控探针（显式 opt-in）

- 入口：`tests/local/workbench-v2/live-codex-luna.mjs`，只有 `NO996_LIVE_CODEX=1` 才调用真实模型，普通测试不会触发。
- 方式：临时空 `DSH_HOME`/profile、临时复制现成凭据文件但不读取或输出内容、junction 订阅插件、`openai-codex / gpt-6-luna`、官方 headless DSH。合成提示在空临时工作目录运行，结束后删除整棵树；无浏览器/CUA、无真实用户业务数据。
- 结果：**8 tests / 8 pass**。连接文本、严格 JSON、多轮 session resume 记忆、不可信嵌入指令不执行工具、3550 字符合成长上下文检索、官方 file 工具读取合成附件、`workspace-write` 只写临时工作目录。最初 HTTP 403（Cloudflare/网络保护）在同提供方 `gpt-6-sol` 对照也出现；用户更换网络节点后重测成功。结论仅证明官方 DSH 的订阅模型通道可用，**不表示 V2 Host/Studio/原生会话/客户端已接真实模型**。

### 2. 对抗测试结果与已修复缺陷

命令均为 `node --experimental-strip-types --test <文件>`，全部使用临时目录与合成数据：

| 文件 | 结果 | 本轮修复 |
|---|---|---|
| `adversarial/path-grants.test.ts` | 22/22 | 授权根/真实路径统一按最近存在祖先 realpath 后比较，拒绝当前空间 `dsh-home`/`state`、别名/设备路径跨空间、重复 active 项目目录；V2 已标记库缺必需表改为只读拒绝且字节不变；重定位把旧主授权文件标 stale/`grant-revoked`；扩展名取原始 basename 而非 160 字显示名 |
| `adversarial/policy-panel-persona-dock.test.ts` | 25/25 | 面板注册表不再信任形似已解析对象，重复项拒绝并重新冻结；人设 `versions` 仅缺省/显式空数组表示全版本，非数组拒绝；promptBlock 去除 Unicode 行分隔符/双向/零宽控制；畸形锁 `grantIds` 脱敏拒绝；右栏 verification 仅 own-property 查表、scope 复制冻结、创建回调 `null` 转失败、非法 kind/use fail-closed（并修正该测试第 84 行把应抛重复错的伪造对象用于冻结断言的笔误） |
| `adversarial/policy-workscope-history-selection.test.ts` | 29/29 | 工作 ID 拒绝零宽/双向控制，修订/绑定版本限制 safe integer；损坏只读项目元数据按只读；成果历史拒绝跨空间 attempt、正式版本回读核验真实正文摘要且重放复验、图片输出缺附件数组返回失败对象、历史配置深拷贝、零宽退回原因拒绝、分页按实际 seq 检测缺口；选区提交用构造时的期望正文核对实际 receipt、拒绝畸形 rejected、全文回传含前后缀拒绝、零宽 mutationId 拒绝 |
| `adversarial/state-time-archive.test.ts` | 26/26 | 原生核验回写按 binding_version CAS；超长 timer 钳制；拒绝不存在的 ISO 日历日期/24 点；严格 base64url 游标；昨日补充钩子异常降级；归档确认对象重放拒绝并支持可选 `policyVersion`；`archiveNative` 返回 undefined 记 unknown；备份拒绝额外目录；恢复拒绝 `.`/`..` 空间 ID；成果历史图片与分页问题同步修复 |
| `adversarial/host-v2-http.test.mjs` | 10/10 | 新增 `V2_ERROR_CODES` 展开到共享 `FailureSchema`，不污染团队服务原有 `ErrorCode` 映射；405 envelope 补齐 `action` 并加入 `METHOD_NOT_ALLOWED`；重建业务插件产物 |

### 3. 仍保留失败的真实缺陷（未宣称修复）

- `adversarial/policy-core-b.test.ts`：**30 tests / 13 pass / 17 fail**。高危：确认取消后迟到原生成功仍交付；资源分享检索/送入模型途中撤权后迟到结果仍成功（缓存/待发摘录残留）。其余含伪造导出授权绕过审批、字符串真值冒充确认、等价档案根绕过隔离、跨空间同 libraryId 路由顺序依赖、分镜 `__proto__`、截断视频短回读、授权 ID 冲突复用他任务、零宽内容、可变读回引用、稀疏数组 canonicalJson、非可迭代绑定 ID、附件 ID 非字符串等。这些模块多数尚未进入真实生产调用链；失败用例已保留供下一轮修复，不删断言、不降级通过。
- `adversarial/cross-module-journey.test.ts`：**6 tests / 3 pass / 3 fail**。① 恢复到空白 V2 根只发布 `spaces/<id>`，不登记 `.spaces-registry.json`，正常启动看不到恢复空间或抛 `SPACE_ALREADY_EXISTS`（高）；② V2 只切了 Studio，team/panels/deliverables/memory-engine 仍写 `B/workbench` 旧二层目录，备份漏真实数据（中高）；③ Studio 真实保存/版本未写 live 流水，昨日查询漏真实改稿（中）。通过的 3 条证明模块级全链、两空间隔离、备份不含其他项目敏感数据及恢复后权限不激活可用。

### 4. 接线事实与风险（详见 [WIRING-AUDIT.md](WIRING-AUDIT.md)）

- 审计快照：`server/workbench-v2` 47 个文件中 24 个可从生产入口到达、23 个孤立；20 个新增 shared 模块 18 个无生产导入；5 个 dock-target 核心均未接客户端。V2 的 24 个 HTTP 端点中 11 个已有前端调用（项目 6、grants 5），sessions/activity/archive 无 UI；`activity` 唯一生产写入是 `/activity/record`；`/activity/yesterday` 默认 `connectedSources=[]`，返回 unavailable；`resolveSessionUse` 生产调用未传原生 verifier，HTTP 登记后会一直 pending，绑定会被拒绝。
- 最严重 UI 数据断点：项目选择只更新标签/sessionStorage，`StudioPanel` 注入 slot 时未传 `projectId`，真实 V2 项目的 Studio 草稿落在同一“无项目”桶。`ProjectDialog` 已接但未驱动 Studio/派工/会话绑定。
- 启动器未注入隔离证明、流水来源与默认位置批准等 Host 事实；Windows 下 grants 确认/索引会被隔离门禁拒绝，普通对话默认位置也被拒绝。旧非空根没有迁移入口，旧草稿在新 Studio 不可见；team/panels/deliverables 旧 store 硬编码 `<rootDir>/workbench/...` 与 V2 直落 B 的声明冲突，构成双轨与备份缺口。
- 上述是接线/集成层缺口，不能用新增纯函数测试覆盖；在真实 UI/原生/Studio 全链通过前不得对外声称 V2 深度交付闭环已完成。

### 5. 最终复跑与未测边界

- 原 25 个 V2 文件 **272/272**；相关归档/备份/活动/会话既有回归 **39/39**；业务 Host 回归 **18/18**；`npm run typecheck` 通过；`npm run test:architecture` PASS；`node scripts/build-workbench.mjs workbench-brand workbench-business` 完成（仅既有 island.css 裸导入 warning）。所有对抗脚本使用 Node 自带测试与本地回环，无浏览器/CUA；未读真实用户业务数据，未发布/推送/提交。
- 未测/未修：真实 V2 UI 全链与浏览器视觉、真机原生归档/会话核验、多进程并发与 OS 级崩溃、证书/凭据存储、跨平台沙箱强度、备份恢复后的空间注册与重新激活、旧根迁移、上述 20 个失败断言。真实模型探针只验证官方通道，不代表业务功能端到端通过。

**最终只交一份清单**：已实现并轻测 / 已写未测 / 阻塞及未做 / 下次第一步。另列用户可走的最短路线：空间与建项 → 项目内新对话与侧栏 → 产品资料与改稿 → 交付历史 → 专业工具 → 归档与恢复。尚不可用的段落明确跳过；详细步骤查 [03](03-项目计划与逐节点验收.md)，无需逐节点回复。
