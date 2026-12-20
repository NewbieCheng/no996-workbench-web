# 第 07 步补验｜按空间插件策略的后端并发与 busy 保护边界

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮只补验后端边界，**仅新增测试与报告**：

- `tests/local/workbench-stage3/policy-boundaries.test.ts`
- `docs/probes/policy-boundaries-07.md`（本报告）

**未改生产代码**（`server/spaces/index.ts`、`server/control/plane.ts`、`server/control/server.ts` 等均未由本轮修改），未改控制页 UI、adapter、brand、business、shared、package、既有测试、总纲/交接；未 commit/push，未运行 E2E。全部测试使用系统临时目录、合成数据、fake runtime、端口 0 与一次性 bootstrap code；不启动真实官方 Host，不读写真实 profile/凭据，不调用模型。

## 0. 结论摘要

- 新增 Node test **5 个**，覆盖：
  1. 同一 `SpaceManager` 上 20 个不同合法策略并发保存；
  2. 真实 HTTP 控制面（端口 0、bootstrap code 换 Bearer、Bearer + Origin + `Sec-Fetch-Site: same-origin`）上 20 个并发合法策略保存 + 3 个并发非法请求；
  3. busy 注入（`activeTasks=1` → `SPACE_BUSY`，`pendingApprovals=1` → `SPACE_BUSY`，双清零后 stop 成功并带持久策略重新 start）的 manager 全流程；
  4. 同一 busy 流程经由真实 HTTP 控制面（stop 返回 409 `SPACE_BUSY`、非法策略 400 且不改写、重启后新实例收到策略）；
  5. `updatePluginPolicy` 与 `stop` 并发交错 8 轮。
- **没有复现生产 bug**：同一 manager 的策略更新按注册表串行链顺序提交，20 次并发全部成功、修订号连续递增、最终磁盘值等于最后一个提交结果；真实 HTTP 下 20 个合法并发请求全部 200 且运行态均返回 `restartRequired=true`、无 500，未出现 JSON 损坏、ENOENT/EPERM、丢字段、重复 id、乱序或临时文件残留；非法请求均返回明确 400 且不改策略。
- `activityProbe` 生效点在 **`SpaceManager.stop` 内部**（`readActivity`/`isBusy`），不是只在 HTTP 层做样子：manager 直接调用 `stop` 即返回 `SPACE_BUSY`；控制面 HTTP `stop` 映射为 409。busy 不影响合法策略保存：保存返回成功且 `restartRequired=true`，策略落盘但运行实例不关闭/不热重启；只有 `activeTasks` 与 `pendingApprovals` 都为 0 后才 stop 成功，下一次 `start` 收到的 `SpaceStartRequest.disabledPlugins` 就是持久策略。
- 运行结果：新测试 **5/5 pass**，连续重复 9 次均 5/5；新测试 + `tests/local/spaces/*.test.ts` + `tests/local/control/*.test.ts` + `tests/local/workbench-app/adapter.test.ts` 合计 **59 tests / 59 pass / 0 fail**；仓库自带 Node 运行 `scripts/test-local.mjs` 全量 **310 tests / 310 pass / 0 fail**；`tsc -p tsconfig.local.json --noEmit` exit 0。

## 1. 新增测试与断言

测试文件：[`tests/local/workbench-stage3/policy-boundaries.test.ts`](../../tests/local/workbench-stage3/policy-boundaries.test.ts)。使用仓库自带 Node v24.22.3：`node_modules/node/bin/node.exe --experimental-strip-types --test`。

### 1.1 `concurrent updatePluginPolicy calls on one SpaceManager serialize atomically and persist the last committed policy`

构造 `space-a`、`space-b` 两个空间（初始修订均为 1、策略为 `[]`），对 `space-a` 用 `Promise.allSettled` 同时发起 20 个 `updatePluginPolicy`，输入为 20 个互不相同的合法非空 canonical 子集（按固定 5 个自有插件顺序枚举）。

断言：

- 20 个 Promise 全部 fulfilled，无 rejection（无 ENOENT/EPERM/锁/JSON 错误）；每个返回 `ok:true`。
- 每个响应 `restartRequired=false`（空间未启动）；`disabledPlugins` 与 `space.disabledPlugins` 等于对应输入，均为 canonical 顺序、属于合法预设子集之一。
- 20 个结果的 `space.revision` 恰为 `2..21`（每次不同修改递增一次，无丢失更新）；最大修订号的结果就是第 20 个请求的策略（FIFO 串行）。
- `manager.get('space-a')`、`manager.list()` 与最大修订号响应一致：策略、修订、`createdAt`/`updatedAt` 一致；`space-b` 仍为修订 1、策略 `[]`，列表空间顺序仍为 `['space-a','space-b']`。
- `.spaces-registry.json` 可被严格 `JSON.parse`、`version=1`、空间无重复 id；`space-a` 记录字段完整保留（`id,label,state,revision,createdAt,updatedAt,lastError,mounted,loopbackHost,disabledPlugins` 10 个字段），`label=甲`、`state=stopped`、`mounted=true`、`loopbackHost=127.0.0.1`、`lastError=null`；`disabledPlugins` 等于最终提交值、canonical 有序、无重复、属于合法预设子集；`space-b` 记录未被破坏。
- 策略写入期间 fake runtime `starts=0`、`closes=0`；全部 settle 后根目录无 `*.tmp`、无 `.spaces-registry.lock` 残留。

### 1.2 `concurrent HTTP plugin-policy saves through real control server serialize without 500 and agree with disk and summary`

用真实 `createControlServer({ manager, port: 0, bootstrapTtlMs: 60_000 })` 启动控制面；从 `server.bootstrapUrl` 的 fragment 取一次性 bootstrap code，经同源 `POST /local/v1/control/session` 换 Bearer access token。

流程与断言：

- 经 HTTP `POST /local/v1/spaces` 创建 `space-a`/`space-b`（201），经 `POST /local/v1/spaces/space-a/start` 启动 A（200、`ready`、fake runtime 启动 1 次）；所有 API 请求均带 `Authorization: Bearer …`、`Origin: <control-origin>`、`Sec-Fetch-Site: same-origin`。
- 同时发出 20 个合法 `POST /local/v1/spaces/space-a/plugin-policy`（其中 1 个故意用 `@no996/workbench-*` 包名别名和重复/乱序输入）与 3 个非法请求（未知 id、额外字段、非字符串项）。
- 20 个合法响应全部 `200`、`ok:true`、无 500；`value.disabledPlugins` 与 `value.space.summary.disabledPlugins` 等于规范化后的输入（别名转 canonical、去重、固定顺序）；每个响应 `restartRequired=true`（空间运行中且每个请求都改变了策略）且 `space.instance.running=true`。
- 3 个非法响应全部 `400`：未知 id → `SPACE_INVALID_PLUGIN_POLICY`；额外字段 / 非字符串项 → `CONTROL_INVALID_INPUT`；均无 500。
- 20 个合法修改的 `revision` 互不相同，恰为启动后基线修订 +1 到 +20；取最大修订号响应为最终提交值。
- 结束后 `GET /local/v1/spaces`：A 的 `summary.disabledPlugins` 与最大修订号响应一致、`summary.revision` 相等、`state=ready`、`instance.running=true`；B 的策略仍为 `[]`、修订 1、未运行。
- `.spaces-registry.json` 中 A 的 `disabledPlugins`、`revision`、`state=ready` 与 GET summary 一致，无重复/乱序/非法子集；B 不受影响。
- fake runtime `startsBySpace['space-a']=1`、`closesBySpace['space-a']` 未增加（未热重启/未关闭）；无临时文件与注册表锁残留。

### 1.3 `manager policy update and stop honor activityProbe: busy preserves running instance and policy, clears only after tasks and approvals drain`

`createSpaceManager({ rootDir, runtimeFactory: fakeHost.factory, idleTtlMs: 60_000, activityProbe: (id) => activity.get(id) ?? {0,0} })`；先设 `space-a` 为 `{activeTasks:1,pendingApprovals:0}` 再 `acquire`，得到 `ready` 运行实例（第一次 start 请求 `disabledPlugins=[]`）。

断言：

- 运行且 busy 时 `updatePluginPolicy('space-a', { disabledPlugins: ['no996-workbench-memory','@no996/workbench-brand'] })` 成功，`restartRequired=true`，规范化 `['no996-workbench-brand','no996-workbench-memory']`；策略已写入 `.spaces-registry.json` 且 manager 可读；fake runtime `starts=1`、`closes=0`，`inspect.running=true`（不热卸载、不自动停止/重启）。
- `manager.stop('space-a')` 返回失败码 `SPACE_BUSY`；`inspect` 仍 `running=true`、`activity={1,0}`、retainReasons 含 `active-tasks`、leaseCount 仍为 1；`get` 状态仍 `ready`、修订号不变、策略保留；磁盘状态仍 `ready`、策略保留；`closes=0`。
- 改为 `{activeTasks:0,pendingApprovals:1}`：`manager.stop` 仍 `SPACE_BUSY`；`inspect` 仍运行、`activity={0,1}`、retainReasons 含 `pending-approvals` 且不含 `active-tasks`；状态仍 `ready`、修订不变、策略保留、`closes=0`。
- busy 状态下提交未知 id / 未知别名非法策略：均返回错误码 `SPACE_INVALID_PLUGIN_POLICY`；manager 与磁盘的修订号、策略不变，运行实例不重启/不关闭。
- 清零为 `{0,0}` 后 `manager.stop` 成功：`state=stopped`、`closesBySpace['space-a']=1`、`inspect.running=false`、磁盘状态 `stopped` 且策略保留。
- 之后再次 `acquire`：`startsBySpace['space-a']=2`，新 `SpaceStartRequest.disabledPlugins` 精确等于已保存的 `['no996-workbench-brand','no996-workbench-memory']`，manager 读取策略一致。

### 1.4 `HTTP policy save and stop under busy activity: 409 SPACE_BUSY preserves running state and policy, invalid policy 400, restart applies saved policy`

同一 fake runtime/可变 `activityProbe`，经真实控制面 HTTP 走完整流程：

- 预置 `{activeTasks:1,pendingApprovals:0}`；HTTP 创建并 start A（200、`ready`、启动 1 次）。
- HTTP 保存 `['no996-workbench-brand','no996-workbench-memory']`：200、`ok:true`、`restartRequired=true`、`instance.running=true`、`activity={1,0}`；磁盘策略/修订一致；`starts=1`、`closes=0`。
- HTTP `POST /local/v1/spaces/space-a/stop`：**409**，`ok:false`，`error.code='SPACE_BUSY'`；随后 `GET /local/v1/spaces` A 仍 `state=ready`、修订不变、策略保留、`instance.running=true`、`activity={1,0}`、retainReasons 含 `active-tasks`；`closes=0`。
- 切到 `{activeTasks:0,pendingApprovals:1}` 后 HTTP stop 仍 **409 `SPACE_BUSY`**；列表投影仍运行、`activity={0,1}`、retainReasons 含 `pending-approvals`；状态/修订/策略保留；`closes=0`。
- pending busy 下提交非法策略：未知 id → 400 `SPACE_INVALID_PLUGIN_POLICY`；非字符串项、额外字段 → 400 `CONTROL_INVALID_INPUT`；列表投影与磁盘的修订、策略、`ready` 状态均未变，`starts=1`、`closes=0`。
- 清零为 `{0,0}` 后 HTTP stop：200、`state=stopped`、`instance.running=false`、`closesBySpace['space-a']=1`；磁盘状态 `stopped`、策略保留。
- 再 HTTP start：200、`ready`、`running=true`、`startsBySpace['space-a']=2`；fake runtime 最近一次该空间 start 请求的 `disabledPlugins` 等于已保存策略；重启后 summary 与磁盘策略一致；无临时文件/注册表锁残留。

### 1.5 `concurrent plugin-policy update and explicit stop interleave without losing policy or leaving temp artifacts`

共 8 轮：每轮先 `acquire` 启动 A（第 1 轮请求 `[]`，之后每轮都请求上一轮持久策略），随后对 `space-a` 同时发起 `Promise.allSettled([manager.updatePluginPolicy(space-a, 本轮策略), manager.stop(space-a)])`。

每轮断言：

- 两个 Promise 均 fulfilled 且返回 `ok:true`；更新结果 `disabledPlugins` 等于本轮策略，`restartRequired` 为 boolean（取决于该轮实际交错时序：更新若看到运行/启动中为 `true`，若 stop 已收尾则为 `false`，均合法，不固定断言）。
- stop 结果 `state=stopped`；随后 `manager.get`、`manager.list` 与 `.spaces-registry.json` 中 A 的状态均为 `stopped`、策略等于本轮策略、修订一致（等于 `max(更新响应修订, stop 响应修订)`），策略 canonical 且属于合法预设子集。
- 每轮 fake runtime 启动/关闭计数各递增 1（总计 8）；`inspect.running=false`。
- 8 轮全部 settle 后根目录无 `*.tmp`、无 `.spaces-registry.lock` 残留。

## 2. 实现定位（为何当前行为符合预期，无需改生产）

- [`server/spaces/index.ts`](../../server/spaces/index.ts) 的 `SpaceManager.updatePluginPolicy`：先同步校验输入并规范化，再进入 `mutate()`。`mutate()` 用模块内 `registryTail` Promise 链保证同 manager FIFO 串行，再在 `withRegistryLock()` 的跨进程文件锁内 `loadDisk()` 重读、修改、`writeRegistry()` 原子写盘；`writeRegistry` 使用唯一临时文件名 `.spaces-registry.<pid>.<随机>.tmp` 写入、`fsync`、`rename`，失败时清理临时文件并回滚内存字段。因此同 manager 并发调用不共享可变写缓冲，不会互相覆盖临时文件，也不会丢更新。
- 同一文件的 `stop` / `readActivity` / `isBusy`：`activityProbe` 返回的 `activeTasks` 或 `pendingApprovals` 任一大于 0，`isBusy` 为真，`stop` 在任何状态修改/关闭前直接返回 `SPACE_BUSY`；探测抛错按 `{activeTasks:1,pendingApprovals:0}` fail-closed。`updatePluginPolicy` 不调用 stop/close，仅按 `slot.runtime !== null || slot.startPromise !== null` 计算 `restartRequired`。
- [`server/control/plane.ts`](../../server/control/plane.ts) 的 `updatePluginPolicy`、`stopSpace` 都在 `exclusive()` 内串行；[`server/control/server.ts`](../../server/control/server.ts) 将 `SPACE_BUSY` 映射 409、`SPACE_INVALID_PLUGIN_POLICY`/`CONTROL_INVALID_INPUT` 映射 400，并对 plugin-policy 路由做严格 `{disabledPlugins: string[]}` schema 校验。真实 HTTP 并发保存同时受 plane 串行与 manager 注册表串行保护。
- [`server/workbench-app/index.ts`](../../server/workbench-app/index.ts) 的 `startWorkbenchService` 接受可选 `activityProbe` 并注入 `createSpaceManager`；未注入时默认返回 `{activeTasks:0,pendingApprovals:0}`。本测试按同一注入点用 `createSpaceManager` + `createControlServer` 验证；未启动完整真实官方 Host。

未发现需要修改 `server/spaces/index.ts` 或 `server/control/plane.ts` 的真实缺陷。

## 3. 执行命令与结果

仓库自带 Node：v24.22.3（`node_modules/node/bin/node.exe --version`）。

1. 新测试单独运行与重复稳定性：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/policy-boundaries.test.ts
```

- 首次 **tests 5 / pass 5 / fail 0**（约 1.5s）。
- 随后连续重复运行 8 次，每次均 **5/5 pass / 0 fail**（连同首次共 9 次连续通过，45/45 次测试执行）。

2. 新测试 + 相关既有测试：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/policy-boundaries.test.ts tests/local/spaces/*.test.ts tests/local/control/*.test.ts tests/local/workbench-app/adapter.test.ts
```

- **tests 59 / pass 59 / fail 0 / cancelled 0 / skipped 0**（含新测试 5、`tests/local/spaces/*`、`tests/local/control/*`、`tests/local/workbench-app/adapter.test.ts`；约 2.3s）。

3. 全量本地测试（仓库脚本，使用同一 Node）：

```powershell
node_modules/node/bin/node.exe scripts/test-local.mjs
```

- **tests 310 / suites 5 / pass 310 / fail 0 / cancelled 0 / skipped 0**，exit 0。

4. 类型检查（未改生产，仅确认仓库类型基线）：

```powershell
node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.local.json --noEmit --pretty false
```

- exit 0，无输出。

## 4. 真实发现与未验 / 剩余风险

### 4.1 本轮真实发现

- 同一 `SpaceManager` 的 20 个并发策略更新全部成功且严格串行（修订 2..21，最后调用最后落盘）；真实 HTTP 控制面的 20 个并发合法请求全部 200、全部 `restartRequired=true`、修订连续、无 500，最终 GET summary、最大修订号响应与磁盘一致。未复现并发竞态 bug。
- `activityProbe` 确实在 `SpaceManager.stop` 内部生效（直接 `manager.stop` 返回 `SPACE_BUSY`），而非只在 HTTP 层；`activeTasks` 与 `pendingApprovals` 各自独立阻断停止；busy 不阻止合法策略保存也不触发热重启；双清零后重启请求带持久策略。
- busy 状态下非法策略在 manager 返回 `SPACE_INVALID_PLUGIN_POLICY`、在 HTTP 返回 400（未知 id 为 `SPACE_INVALID_PLUGIN_POLICY`，schema 问题为 `CONTROL_INVALID_INPUT`），均不改策略/修订/磁盘/运行实例。
- `updatePluginPolicy` 与 `stop` 并发交错 8 轮：策略从未因 `stop` 的 `draining`/`stopped` 注册表写入而丢失，最终状态与磁盘一致，无临时文件/锁残留。

### 4.2 未验 / 剩余风险（不声称已验证）

1. **真实浏览器双标签/多窗口 UI 同步未验**：本轮只验后端并发保存与 GET 摘要投影；控制页没有轮询/推送同步，另一个已打开标签页不会自动刷新显示最新策略，需刷新或重新打开读取 `GET /local/v1/spaces`。由 Lead 负责真实浏览器/E2E 验证。
2. **真实官方 Host 活跃任务/待审批统计未接入/未验**：`activityProbe` 可注入且 manager/HTTP 边界已验，但 `startWorkbenchService` 默认 `{activeTasks:0,pendingApprovals:0}`；本轮用 fake runtime + 合成 activity map，未启动真实官方 Host、未从真实会话/审批流取得计数。因此不能声称生产默认路径已能感知真实任务/审批；需上层接入真实 `activityProbe` 后另验。
3. **跨进程 / 多 `SpaceManager` 同时写策略未压测**：本轮同一 manager 与同一真实 control server。实现用 `.spaces-registry.lock` + `lockTimeoutMs`（默认 1500ms）互斥；高竞争或慢盘下超时可能返回 `SPACE_LOCKED`/`SPACE_REGISTRY_FAILED`（合法失败，不是静默丢写），但本轮未做跨进程并发压测或超时注入。
4. **磁盘故障注入未做**：未模拟磁盘满、权限拒绝、`rename` EPERM 等系统级失败；仅验证正常并发下未出现 ENOENT/EPERM/JSON 损坏/临时文件残留，以及实现中存在写失败回滚代码路径。
5. **启动进行中（`startPromise` 非空）更新策略与 stop 的时序未单独压测**：既有测试覆盖运行中更新与 stop-during-startup；本轮第 5 个测试只覆盖已运行实例下 `updatePluginPolicy` 与 `stop` 交错（8 轮），更新响应 `restartRequired` 依实际交错可为 true/false，未固定断言。
6. 本任务不跑 E2E、不验证真实模型/真实官方插件 UI 生效；控制页 UI、adapter/brand/business 等按分工保持未改。
