# 第 06 步｜3D 小岛交接动效 `transfer` 的真实事件驱动接线

日期：2026-12-19。分支 `feat/desktop-plugin`，未 commit/push。范围只做「官方任务投影里的负责人变化 → 首页待发事件 → 进入 3D 工位后由首版 `Island` 接受并播放原信封动效」，不改首版 `island/stage.ts`、`island/Island.tsx` 与其它受保护文件。

## 1. 改动文件

- 修改 `plugins/workbench-brand/src/client/stage3/Stage3Home.tsx`
  - 投影刷新时比较同任务负责人快照；待发/已接受状态、`seq`、`aria-live` 文本与根容器数据属性；只在 `Island onTransfer` 回调后标记 accepted。
  - 绑定会话或预览模板切换时清理待发/已接受状态并重置基线；切换视图、重选岗位/角色不清待发。
- 修改 `plugins/workbench-brand/src/client/stage3/Stage3Island.tsx`
  - 新增 props `transfer?: { from: string; to: string; seq: number }`、`onTransfer?: (transfer) => void`，原样透传给 `Island`。
  - 修复降级边界：`webgl` 改为 `useState(probeWebgl)`，首帧即探测，无 WebGL 时从不挂载 `Island`，因此降级工位列表不会误接受交接事件（此前首帧乐观 `useState(true)` 会让 `Island` 挂载一帧并触发 `onTransfer`）。
- 新增 `tests/local/workbench-stage3/e2e-transfer06.mjs`（真实官方 Host + 临时 dataRoot/HOME + Headless Chrome；`/api/session/projections` 为合成官方投影）。
- 重建 `plugins/workbench-brand/lib/client.js` / `client.js.map`（esbuild，非手改）。
- 本报告 `docs/probes/transfer-06.md`。

未改 `island/stage.ts`、`island/Island.tsx`、`api.ts`、`CollaborationPanel.tsx`、`collaboration.css`、`providers/**`、`sidebar/**`、`SpaceSwitcher`、`server/**`、`shared/**`、`package/node_modules`、既有 `tests/local/workbench-app/e2e-spaces.mjs`、总纲/交接；无 commit/push。

## 2. 真实事件定义（可解释、可复核）

唯一事件源：`getTeamProjection(boundSessionId)` 成功返回的官方 `session/projections` 快照（根会话 `agentTeam.tasks` + 根 `subagentCatalog`，按子会话只读补 `agentPreset`），由页面既有的 4 秒轮询、初次刷新、定向发送后刷新或协作面板刷新触发；**没有**新的 `setInterval`、随机动画或假进度。

在 `refreshProjection` 成功且请求序号仍是最新时，用当前快照与「上一次成功应用的快照」比较，生成候选需同时满足：

1. 上一次与本次快照都 `enabled === true`，且属于同一个 `boundSessionId`、同一个 `selectedTemplateId`（不同会话/不同预览模板不比较，只重建基线）。
2. 同一 `taskId` 在上一次快照中存在；本次快照仍存在。
3. 旧 `ownerId` 与新 `ownerId` 都是非空字符串且不相等。
4. 旧、新 `ownerId` 都在**本次**快照成员目录中，且按与 `Stage3Island` 完全一致的绑定规则映射到真实岗位：
   - 成员 `agentPreset === role.presetId`（`matchMember` / `sameMember` 精确匹配，不按名称/数组位置猜）；
   - `role.workstation` 为整数 `0..6`；
   - 每个角色只取目录中第一个匹配成员（与 `sameMember` 的 `find` 一致），同一成员只映射一次、同一工位先到先得（复现 `mapMembersToSeats` 的 `seat-taken` 语义）。
5. 旧、新成员 id 不同且对应岗位 id 不同（`fromRole.id !== toRole.id`）。

通过筛选的候选生成待发事件：

```ts
{ from: 旧 ownerId, to: 新 ownerId, seq: 单调递增整数, taskId,
  fromRoleId, toRoleId, fromRoleName, toRoleName }
```

- `from` / `to` 是**成员 id**（`seating.seatIndexById` 的键就是成员 id），不是岗位 id、不是工位序号；`Island` 内部用 `seatIndexById` 换算到 0..6 席位。
- 同一快照多个任务同时换负责人：按 `taskId` 字符串升序取**第一条**，只发一个事件（本轮不做逐条队列）。测试中 `task-1` 与 `task-3` 同轮变化且任务数组顺序颠倒，仍稳定选中 `task-1`。
- `seq` 在页面组件生命周期内只增不减；被接受的 `seq` 不重复、不重播。页面整页刷新后从 1 重新开始（每个页面实例独立）。
- 检测到事件时写一条 `console.info('[no996-stage3] owner transfer observed {json}')` 诊断日志（仅包含 seq/taskId/成员 id/岗位 id）。

## 3. 待发、消费与降级语义

- 检测到事件：`pendingTransfer` 更新为**最近一次**未消费事件（旧未消费事件被替换，不堆积）；根容器出现 `data-stage3-transfer-pending="true"` 等 pending 属性与 pending 文本，**不设置** `data-stage3-transfer-accepted` / `data-stage3-transfer-from|to|seq` / accepted 文本。
- 不在 3D（平面指挥、工作群）时：待发事件一直保留；期间再次刷新不会重复发同一事件，也不会自动消费或声称已展示。用户可在平面/工作群看到“观测到任务交接：{旧岗位名} → {新岗位名}（seq N，尚未在 3D 工位确认展示…）”。
- 进入「3D 工位」：`Stage3Home` 仅在 `mode === 'island'` 时把 `pendingTransfer` 作为 `transfer`、把回调作为 `onTransfer` 传给 `Stage3Island`；`Stage3Island` 直传 `Island`。`Island` 仅在 `from`、`to` 都映射到当前已入座席位且 `seq` 为新值时调用 `onTransfer`。
- 父级回调校验 `seq/from/to` 与当前 pending 一致后：清 pending、记录 accepted，根容器才出现 `data-stage3-transfer-accepted="true"` 与 accepted 的 from/to/seq/task/role 属性，并以 `aria-live="polite"` 显示“已观测任务交接：{旧岗位 name} → {新岗位 name}”。岗位名取自模板角色 `role.name`，不是成员标签（测试成员标签为「小文」「小审」，文本仍是「文案岗 → 独立审核岗」）。
- 切回平面再回 3D：pending 已清、accepted 保留，`Island` 不再收到 transfer，同一 `seq` 不重播、不新增 `seq`；重选岗位/角色只改选中详情，不影响待发或 accepted。
- 视图切换/重选角色不生成事件；检测与当前 `selectedRoleId` 无关。
- 在 3D 中投影刷新发现新交接：事件立即透传并被 `Island` 接受一次，播放一次新信封。
- **降级/不可播放边界**：强制无 WebGL 时 `Stage3Island` 首帧即渲染 7 个工位按钮的降级列表，不挂载 `Island`，pending 保持未消费、无 accepted/status 文本。`onTransfer` 的语义是“首版 `Island` 已接受这条有效交接并调用 `stage.send(from, to)`”，**不是动画完成回执**；`prefers-reduced-motion` 下 `stage.send` 按首版逻辑不产生视觉位移，accepted 仍会被标记（属于“已接受”，不代表已看到动画）；WebGL 探测通过但 `mountStage` 内部场景构建失败而退回静帧时，`Island` 仍可能接受并调用 `send`，此时不保证有可见信封（未新增事件）。

### 不触发的情况（均由实现分支与 E2E 覆盖）

| 情况 | 行为 |
|---|---|
| 初次成功投影（基线与 `null` 比较） | 不触发，只建立基线 |
| 后续刷新快照完全不变 | 不触发 |
| 同一负责人只改 `revision`、`subject`、`description`、`status` 等 | 不触发 |
| 任务列表重排 | 不触发（按 `taskId` 关联） |
| `ownerId` 从 `null/空` 变为已映射成员 | 不触发（新建/认领不是交接） |
| `ownerId` 从已映射成员变为 `null/空` | 不触发（解除不是交接） |
| 新出现的 `taskId`（哪怕一出现就有 owner） | 不触发，仅进入新基线 |
| 旧或新 owner 在成员目录中不存在 | 不触发 |
| 旧或新 owner 的 `agentPreset` 不匹配任何模板角色（未映射） | 不触发 |
| 成员子会话投影未给出 `agentPreset`（读取失败/为空） | 不触发；下次成功刷新恢复后再比较 |
| 旧或新 owner 对应同一岗位 id，或角色 `workstation` 非 0..6 整数 | 不触发（不会在岛上入座） |
| 投影刷新失败（网络/RPC 错误） | 不更新基线与投影，不生成事件，界面显示真实错误；恢复后与最后一次成功基线比较，真实变化才各发一次 |
| 绑定主会话切换 / 预览模板切换 | 清 pending 与 accepted、重置基线；切回后的首次成功刷新只建基线，不跨模板/会话误报 |
| 切换视图、重选角色 | 不生成、不清 pending（accepted/pending 状态跨视图保留） |
| 强制无 WebGL 降级列表 | pending 保留但不消费，不标 accepted，不显示“已观测/已展示” |

## 4. 数据属性与可访问文本

根节点 `section[data-stage3-root]`：

| 属性 | 出现时机 | 值 |
|---|---|---|
| `data-stage3-transfer-pending` | 有未消费待发事件 | `"true"`；无 pending 时省略 |
| `data-stage3-transfer-pending-seq` / `-from` / `-to` / `-task` | 有 pending | pending 事件字段（`from/to` 为成员 id） |
| `data-stage3-transfer-accepted` | 仅在 `Island onTransfer` 回调被父级验证后 | `"true"`；未接受或模板/会话切换清除后省略 |
| `data-stage3-transfer-from` / `-to` | 已接受 | 成员 id（旧 owner → 新 owner） |
| `data-stage3-transfer-seq` / `-task` | 已接受 | 已接受事件的 seq / taskId |
| `data-stage3-transfer-from-role` / `-to-role` | 已接受 | 模板岗位 id（例：`copywriter` → `independent-reviewer`） |

可访问文本（均为 `role="status" aria-live="polite"`）：

- 待发：`div[data-stage3-transfer-pending-note]`，文本 `观测到任务交接：{旧岗位名} → {新岗位名}（seq N，尚未在 3D 工位确认展示；进入「3D 工位」后由小岛消费一次）`。
- 已接受：`div[data-stage3-transfer-status][data-stage3-transfer-status-seq="N"]`，文本 **`已观测任务交接：{旧岗位名} → {新岗位名}`**。

已有 `data-stage3-mode`、`data-stage3-task-id`、`data-stage3-handoff-task`、工位/降级列表等属性与交互未改。

## 5. 验证与证据

### 5.1 新 E2E：`tests/local/workbench-stage3/e2e-transfer06.mjs`

运行：`node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-transfer06.mjs`
最终构建结果：**39 断言全部 ALL_OK / 8 张截图 / `pageErrors=[]` / `consoleErrors=[]` / `badResponses=[]` / `promptCalls=0`**（日志 `.verify/phase3/transfer06-run6.log`；汇总 `.verify/phase3/transfer06/summary.json`、`.verify/phase3/transfer06/e2e-transfer06.log`）。共 24 次根投影请求，5 条检测日志 seq 1..5；根页面实际 accepted 历史为 seq 1、2、3、4（seq 5 在平面待发后被模板切换清除，未被接受），`acceptedRemoved=1`。

真实部分：临时 `dataRoot`/HOME、真实官方 Host（`startWorkbenchService`，port 0）、真实品牌 bundle 与真实 `/local/v1/stage3/{templates,state,adopt}` 采用、真实首版 `Island`/`mountStage`（Headless Chrome WebGL2 画布存在，非降级）、真实 4 秒轮询周期。

合成部分（明确不是真实模型/团队运行）：`/api/session/projections` 由 `page.route` 返回合成官方 Agent Teams 投影（品牌整案交付组：`child-copy`→`copywriter` 文案岗/工位3、`child-reviewer`→`independent-reviewer` 独立审核岗/工位6、`child-extra`→未映射预设、`child-broken`→子会话投影无 `agentPreset`；成员标签故意设为「小文」「小审」以区分岗位名）；测试在轮询之间修改该合成快照。一次 `world.failRoot` 用官方 RPC 错误信封注入刷新失败（HTTP 仍 200，无真实模型/网络/凭据）。

覆盖流程（对应断言 1–39）：

1. 启动、采用 `brand-delivery`、建立初始基线；初始与不变刷新均无事件；根与子会话投影均被读取。
2. `task-1` owner `child-copy → child-reviewer`（rev 3→4）：平面下出现 pending seq1、from/to 成员 id、taskId；无 accepted/from/to/seq、无 status 文本；pending 文本含「文案岗」「独立审核岗」「尚未」且为 polite status；多等一轮轮询仍 pending seq1、不递增、不自动消费；截图 `00-plane-pending-seq1.png`。
3. 点「3D 工位」：accepted=true、from/to/task/seq、岗位 id `copywriter → independent-reviewer`、pending 清除、状态文本精确 `已观测任务交接：文案岗 → 独立审核岗`；真实 canvas 存在、非 fallback；检测日志/页面接受历史各一条 seq1；测试侧采样 `.home-island__letter` 确认原信封元素实际显示并产生 ≥2 个不同位移变换（截图 `01-transfer-envelope-island.png` 中可见信封在两成员之间飞行；`02-transfer-accepted-island.png`）。
4. 切回平面：accepted seq1 保留、pending 无；点击「文案岗」「内容主管」节点改变选中岗位详情，不产生事件；重置探针后再进 3D 等 2.1 秒：无信封再动（`packetVisibleSince=false`）、`acceptedHistory` 仍 1 条、`acceptedRemoved=0`、日志仍 1（截图 `03-return-island-no-replay.png`）。
5. 同一 owner 下 `task-1` rev 4→5 + 标题追加「（修订）」：工作群行实际显示 `负责人：reviewer · 修订 rev 5` 与新标题，仍无事件；`world.tasks.reverse()` 后工作群交接列表顺序随投影变为 `task-3,task-2,task-1`，仍无事件。
6. `task-2` owner `null → child-reviewer`：工作群实际显示 `负责人：reviewer`、`rev 2`，无事件；`child-reviewer → null`：实际显示 `负责人：未认领`、`rev 3`，无事件。
7. `task-1` owner 改为 `child-extra`（未映射）：工作群显示 `负责人：intern`，无事件；改为 `child-broken`（无 `agentPreset`）：显示 `负责人：detached`，无事件；再改为 `child-copy`（旧 owner 未映射）：显示 `负责人：copywriter`、`rev 8`，无事件。
8. 注入刷新失败（同时 `world` 中 `task-1` 真实改回 `child-reviewer`，rev 9）：界面进入 `data-stage3-team-state="error"` 并显示「读取原生团队投影失败：合成故障：本次投影刷新失败…」；pending 仍无、accepted seq1、历史仍 1、日志仍 1（不伪造、不重置基线）。恢复下一轮成功刷新：出现 pending seq2（`child-copy → child-reviewer`、task-1），accepted 仍 seq1；进 3D 后 accepted seq2、状态文本更新、原信封再次位移（截图 `04-second-transfer-seq2-island.png`）。
9. 切到工作群后同快照同时改 `task-1`（rev 10）与 `task-3`（rev 3）为 `child-reviewer → child-copy` 并反转任务数组：只出现 pending seq3、`pendingTask=task-1`（按 taskId 升序第一条），accepted 仍 seq2、日志仅 +1 且 `taskId=task-1`；进 3D 接受 seq3，状态 `已观测任务交接：独立审核岗 → 文案岗`，信封再次位移（截图 `05-multitask-seq3-island.png`）。
10. 留在 3D 时把 `task-3` 改为 `child-copy → child-reviewer`（rev 4）：下一轮轮询直接在 3D 内 accepted seq4（task-3），信封再次位移；再等一轮不变刷新仍 seq4、无新事件（截图 `06-live-transfer-seq4-island.png`）。
11. 回平面后把 `task-1` 改为 `child-reviewer`（rev 11）得到 pending seq5；点击「换架构」选 `ecommerce-launch`：待发与 accepted 被清理且不伪造；再选回 `brand-delivery` 后等一次成功刷新只建立新基线，无 pending/accepted、日志仍 5 条。
12. 另开一页强制 `HTMLCanvasElement.getContext('webgl*')=null`（同上下文 Cookie、真实 Host）：新页面请求下采用 `brand-delivery` 正常加载，建立基线后把 `task-1` 从 `child-reviewer` 改回 `child-copy`（rev 12）→ pending seq1（每页面新实例序号从 1 起）；进入 3D 显示降级列表、7 个工位按钮、`hasCanvas=false`、`hasFallback=true`；等 1.9 秒后 pending 仍为 true、seq1、accepted/from/to/seq/status 均为空、pending 文本仍含「尚未」（截图 `07-fallback-pending-not-accepted.png`）。
13. 全程 `pageErrors=[]`、`consoleErrors=[]`、HTTP 非 2xx 响应 0、`/api/subagents/prompt` 调用 0、检测日志 seq 严格 `1,2,3,4,5`。

截图目录 `.verify/phase3/transfer06/`（未跟踪）：
`00-plane-pending-seq1.png`、`01-transfer-envelope-island.png`、`02-transfer-accepted-island.png`、`03-return-island-no-replay.png`、`04-second-transfer-seq2-island.png`、`05-multitask-seq3-island.png`、`06-live-transfer-seq4-island.png`、`07-fallback-pending-not-accepted.png`。

### 5.2 其它验证（最终构建 23:04:27 下）

- `node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-brand/*.test.mjs`：**10 tests / 10 pass / 0 fail**。
- `node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false`：通过（exit 0；注意 `tsconfig.local.json` 的 include 仅 `shared/**/*.ts`、`server/**/*.ts`，不覆盖品牌 TSX，品牌侧由 esbuild 构建与浏览器 E2E 验证）。
- 现有 `tests/local/workbench-app/e2e-spaces.mjs` 只读回归（最终构建 23:04:27）：**50 断言 ALL_OK / pageErrors=[] / badResponses=[]**（`.verify/phase3/e2e-spaces-transfer06-final.log`）；上一构建（22:53:27）同脚本也 **50 断言 ALL_OK**（`.verify/phase3/e2e-spaces-transfer06-regression.log`）。最终构建因仅追加 `Stage3Island` 首帧 WebGL 探测修复，已重跑通过。
- 最终产物：`plugins/workbench-brand/lib/client.js` **3,066,724 字节，mtime 2026-12-19 23:04:27.196 +08:00**；`client.js.map` **3,571,676 字节**，同 mtime。构建命令 `node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs`（exit 0；仅 esbuild 对 `island.css` bare side-effect import 的既有 ignored warning，样式由 `Stage3Island` 的 `<style data-no996-brand-island>` 注入，未改）。

## 6. 未验项与已知边界

- **未做真实模型/真实 Agent Teams 派发联调**：本次浏览器 E2E 的 `/api/session/projections` 是合成官方投影；真实官方 Host/模板路由/首版 Island 渲染是真实的。真实模型把任务 `ownerId` 从 A 改为 B 的浏览器全链路未验（真实岗位绑定/任务 revision 由既有 Node 探针 `bind-probe.test.mjs` 和 `docs/probes/binding-06.md` 另行覆盖，未在本轮重跑或消耗额度）。
- 事件仅基于两次相邻成功投影的 `ownerId` 差异，**不是**模型工具消息/任务交接类型（deliver/return）/工作群聊天/协作面板交付或退回审计；没有 owner 变化的“交接”不会触发，也不会从任务文本 `@` 或成员标签推断。
- 检测依赖页面 4 秒轮询与成员子会话 `agentPreset` 补读成功；检测延迟最长约一个轮询周期加投影 RPC 耗时；页面隐藏/关闭/不轮询期间的变化会在下次成功刷新时相对最后一次成功快照一次性比较（只保留最近一次 pending，只对该次快照选中的 taskId 发一个事件）。
- 同一快照多个任务同时换负责人时只展示 `taskId` 升序第一条，其余同轮变化**不排队、不补播**（它们已进入基线）。
- `onTransfer` 是“已接受”而非“动画完成”；`prefers-reduced-motion` 或 `mountStage` 内部场景降级时 `accepted=true` 仍可能出现但无可见信封动效（首版 `send` 自身逻辑未改，本轮未在浏览器自动化中测 reduced-motion 下的 transfer）。
- 模板预览切换或绑定主会话切换会清除 accepted 与 pending 并重置基线（本轮 E2E 覆盖模板切换；会话切换分支只有代码/结构保证，未单独用浏览器切换会话验证）。
- 整页刷新/重开页面后 `seq` 与 accepted 状态从零开始（纯内存，不持久化）；跨空间切换会整页重载，新页面不会继承旧空间事件。
- 仅测桌面 1440×900 亮色 Headless Chrome（含软件/当前环境 WebGL2 画布）；未做窄屏/暗色下新增 pending/accepted 提示条的专门视觉对比度与溢出断言（沿用既有 `.no996-s3__notice` 样式，只在有真实交接事件时出现）。
- 未重跑 `e2e-visual08`、`e2e-collaboration09` 或 07 脚本；它们不受影响的前提是新增 UI 仅在真实 owner 变化时出现，默认无事件 DOM 与之前一致。
