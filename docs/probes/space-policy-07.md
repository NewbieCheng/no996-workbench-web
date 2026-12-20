# 第 07 步落地｜按空间插件装配与授权隔离（per-space plugin policy）

日期：2026-12-19。分支 `feat/desktop-plugin`。本轮在 [space-switch-07.md](space-switch-07.md) 的静态结论之上落地后端与控制面策略：**未 commit/push，未改 `package.json`/`node_modules`，未改任何 `plugins/**`，未使用真实模型或凭据**。测试全部使用临时目录、合成插件夹具、fake Host 或真实官方 CLI 的临时 profile。

## 0. 结论摘要

- 五个自有插件（以 `DEFAULT_WORKBENCH_PLUGINS[].id` 为准）现在可以**按空间**持久化停用/启用：
  `no996-workbench-brand`、`no996-workbench-memory`、`no996-workbench-knowledge`、`no996-workbench-business`、`no996-workbench-team-presets`。
- `SpaceManager` 注册表新增可选 `disabledPlugins?: string[]`（旧注册表缺省可读，视为 `[]`），并新增 `updatePluginPolicy(spaceId, {disabledPlugins})` 原子更新；控制面新增受 Bearer + 同源 Origins + 严格 schema 保护的 HTTP API。
- adapter 现在**每次 `start(request)`** 按 `有效禁用 = 全局 disabledPlugins ∪ 空间 disabledPlugins` 计算本次空间的 runtime overlay 与受管 bundle 选择；`disableAllPlugins` 仍是最高优先级的全局基线。同步 `pluginSummary` 保留为全局基线摘要，不代表某一空间最终状态。
- 修改运行中空间策略**不会热卸载/不会自动重启**；`restartRequired: true` 明确提示需停止后重新启动该空间（或重启应用）才生效。
- 受管 bundle 仍只通过官方 `dsh plugin --profile web add` 登记；停用只移出 `<DSH_HOME>/profiles/web/package.json` 的 `dsh.profile.bundles`，保留 `dependencies`、`node_modules` 链接与空间数据。空间策略解除时仅恢复“此前由本适配器按空间策略停用”的 bundle；用户通过官方插件页自行停用的 bundle 不会被重新启用。
- **控制页 UI 尚未增加插件开关**（`server/control/page.ts` 未改动）；本轮验证的是 API/服务/装配层。因此**不能声称控制页或侧栏 UI 已按空间切换插件**。

## 1. 契约与数据形状

来源：[shared/space-contract.ts](../../shared/space-contract.ts)。

```ts
export const WORKBENCH_PLUGIN_POLICY_IDS = Object.freeze([
  'no996-workbench-brand',
  'no996-workbench-memory',
  'no996-workbench-knowledge',
  'no996-workbench-business',
  'no996-workbench-team-presets',
] as const)

// 接受 canonical row id 或包名别名；去重并按上面固定顺序返回；未知 id/非字符串/非数组返回明确错误。
export function normalizeDisabledPlugins(input: unknown):
  | { readonly ok: true; readonly value: readonly WorkbenchPluginPolicyId[] }
  | { readonly ok: false; readonly message: string }
```

- 包名别名：`@no996/workbench-brand|memory|knowledge|business|team-presets` → 对应 canonical `no996-workbench-*` row id。
- `SpaceErrorCode` 新增 `SPACE_INVALID_PLUGIN_POLICY`（控制面 HTTP 映射 400）。
- `SpaceSummary` 新增 `readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]`（始终存在，默认 `[]`；不含路径/凭据）。
- `SpaceStartRequest` 新增 `readonly disabledPlugins?: readonly string[]`；下一次启动时由 manager 从空间记录填入。
- `SpaceManager` 新增：

```ts
updatePluginPolicy(
  spaceId: SpaceId,
  input: { readonly disabledPlugins: readonly string[] },
): Promise<SpaceResult<{
  readonly space: SpaceSummary
  readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]
  readonly restartRequired: boolean
}>>
```

- `SpaceControlPlane` 新增：

```ts
updatePluginPolicy(
  spaceId: SpaceId,
  input: { readonly disabledPlugins: readonly string[] },
): Promise<ControlResult<{
  readonly space: SpaceView
  readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]
  readonly restartRequired: boolean
}>>
```

### 注册表持久化（`<dataRoot>/.spaces-registry.json`）

- `version: 1` 不变；`spaces[]` 记录新增可选 `disabledPlugins?: string[]`（canonical id、无重复）。
- 新建空间落盘 `disabledPlugins: []`。
- 旧记录缺少该字段：`normalizeStored` 补 `[]`，`SpaceSummary`/`SpaceStartRequest` 投影为 `[]`，默认仍全部启用。
- 损坏记录（非数组、非字符串、未知 id、重复 id）在 `validRegistry` 校验失败 → `SPACE_REGISTRY_FAILED` fail-closed，不静默改写。
- 更新在注册表锁内 `mutate`：只改目标空间；成功后 `revision += 1`、`updatedAt` 刷新并原子写盘；相同策略重复提交是幂等 no-op（revision 不变、`restartRequired=false`）。
- `restartRequired` 仅在该次修改确实发生且目标空间当前有运行/启动中实例（`slot.runtime !== null || slot.startPromise !== null`）时为 `true`。

## 2. 控制面 HTTP API

来源：[server/control/server.ts](../../server/control/server.ts)、[server/control/plane.ts](../../server/control/plane.ts)。

```
POST /local/v1/spaces/:id/plugin-policy
Content-Type: application/json
Origin: <control-origin>              （非只读请求必须同源）
Authorization: Bearer <accessToken>   （控制面会话 Bearer）
Sec-Fetch-Site: same-origin           （出现时只接受 same-origin）

{ "disabledPlugins": ["no996-workbench-brand", "@no996/workbench-memory"] }
```

- 成功返回 `200`：

```json
{
  "ok": true,
  "value": {
    "space": { "summary": { "id": "space-a", "disabledPlugins": ["no996-workbench-brand", "no996-workbench-memory"], "...": "..." }, "instance": {}, "windows": [] },
    "disabledPlugins": ["no996-workbench-brand", "no996-workbench-memory"],
    "restartRequired": false
  }
}
```

- 请求体沿用控制面 16 KiB 上限与严格 JSON 对象解析；与其他受保护 API 共用精确 `Host`、同源 `Origin`、Bearer、`Sec-Fetch-Site`、无 CORS、无 Cookie、`Cache-Control: no-store` 等栅栏。
- 严格 schema：请求体只允许 `disabledPlugins` 字段，值必须是字符串数组；额外字段、缺失/非数组、非字符串项返回 `400 CONTROL_INVALID_INPUT`；未知自有插件 id（含空字符串）返回 `400 SPACE_INVALID_PLUGIN_POLICY`（消息列出允许 id 集合）；超过 16 KiB 返回 `413 CONTROL_PAYLOAD_TOO_LARGE`；非 POST 返回 `405 CONTROL_METHOD_NOT_ALLOWED`（`Allow: POST`）；空间不存在返回 `404 SPACE_NOT_FOUND`。
- 运行中修改返回 `200` 且 `restartRequired: true`，**不关闭/不重启/不热卸载**官方 Host；需用户显式停止后重新启动（`POST /local/v1/spaces/:id/stop` → `POST /local/v1/spaces/:id/start` 或重新 activate）。相同策略再次提交 `restartRequired: false`。
- 策略同时投影在 `GET /local/v1/spaces` → `value.spaces[].summary.disabledPlugins`，供后续 UI 展示。
- 本轮没有新增 `GET .../plugin-policy`；读取走空间列表/摘要。

## 3. 装配规则（[server/workbench-app/adapter.ts](../../server/workbench-app/adapter.ts)）

### 3.1 有效禁用集合与全局优先级

- 每次 `runtimeFactory.start(request)` 独立计算：
  `effectiveDisabled = Set(全局 disabledPlugins) ∪ canonical(request.disabledPlugins) ∪ raw(request.disabledPlugins)`。
- `global disabledPlugins` 对所有空间生效，即使空间策略未列出；空间策略只叠加、不能解除全局禁用。
- `disableAllPlugins: true`（baseline）仍是最高优先级全局总开关：不登记新 bundle、写入/取消既有受管 bundle 选择、不写 runtime overlay、忽略空间策略的恢复列表。
- brand / business 为 runtime overlay 行：只有未在 `effectiveDisabled` 中才出现在本次启动的 `plugins.patch.yml`。空间策略禁用它们时仅该空间不注册对应 overlay 行；不会热卸载已运行实例的插件。
- 受管 bundle（memory / knowledge / team-presets）：仍通过 `ensureManagedBundles` 落到各自空间 `<DSH_HOME>/profiles/web`。
  - `disabledIds` 现在传 `effectiveDisabled`；被禁用的 bundle 仍会安装/修复（保留 `dependencies`、`node_modules` 链接与数据），但被移出 `dsh.profile.bundles`，因此官方 Host 下次启动不加载它们；
  - CLI 失败/登记异常时：仅未禁用的候选 bundle 以 `overlayFallback=true` 回退到 runtime overlay；被有效禁用的 bundle 不回退、不加载；并上报脱敏的 `bundle-failed` 与 `plugin-skipped` 事件。
- `pluginSummary` 保持构造时同步计算，只反映全局 `disabledPlugins` / `disableAllPlugins` 的默认基线（现有调用与测试兼容），**不随空间策略/启动结果变化，不代表任何具体空间的最终集合**。每空间实际结果看 `SpaceStartRequest.disabledPlugins`、`plugin-overlay` / `bundle-*` 事件与空间 profile。

### 3.2 停用与重新启用恢复（`restoreIds`）

来源：[server/workbench-app/bundle-registration.ts](../../server/workbench-app/bundle-registration.ts)。

```ts
ensureManagedBundles(input: {
  // 原有字段…
  disabledIds: readonly string[]
  restoreIds?: readonly string[]   // 新增：只恢复此前由调用方空间策略停用、且现已解除禁用的受管 bundle
  ...
})
```

- `disabledIds` 命中：保留安装/依赖/链接，仅从 `dsh.profile.bundles` 移除；已处于停用状态时不重复改写，也不把“用户先停用、策略后禁用”的 bundle 视为策略停用。
- `restoreIds` 命中且未被禁用、未 baseline：仅当该 bundle 已安装、链接健康且当前未启用时，将其重新加入 `dsh.profile.bundles`，并发出 `bundle-enabled`（detail `policy-restored`）。不调用官方 CLI 重装。
- **不在 `restoreIds` 中的已停用 bundle（例如用户在官方插件页停用的）不会被自动重新启用**；现有 user-disabled 持久性测试保持通过。
- adapter 在每空间 `<space>/state/plugin-policy.json`（即 `request.state` 下）记录 `{ "version": 1, "policyDisabled": string[] }`：仅包含“本轮由空间策略主动从启用改为停用”或“上轮已记录且策略仍禁用”的受管 bundle id。
  - 空间策略解除后，`restoreIds = 上次 policyDisabled 中不在当前 effectiveDisabled 的 id`；
  - 成功恢复（或不再被空间策略禁用）后记录相应缩减/清空；
  - 状态文件缺失/损坏按空处理（策略仍会重新强制停用；不会误恢复用户选择）；
  - `disableAllPlugins` 运行时不改写该文件。
- 新增事件 `bundle-enabled`（managed 与 adapter 事件，`WorkbenchServiceEvent` 同步透传）。

### 3.3 并发与 overlay 路径

- runtime overlay 路径从 `<space>/workbench/.runtime/plugins.patch.yml` 改为
  `<space>/workbench/.runtime/<spaceId>/plugins.patch.yml`（每空间独立 workbench + 空间 id 子目录）。
- 每次 `start` 的 `effectiveDisabled`、`runtimeRows`、`bundleCandidates` 结果、`overlayRows`、outcomes 都是请求局部变量；没有跨请求共享可变运行期集合。
- 并发启动两个不同空间时，各自写自己的 overlay、自己的 `DSH_HOME` profile、自己的 state 策略记录；fake Host 并发测试与真实官方 CLI 单测均断言无串扰。

## 4. 真实行为落盘位置

| 文件 | 内容 | 说明 |
|---|---|---|
| `<dataRoot>/.spaces-registry.json` | `spaces[].disabledPlugins` | 按空间插件策略唯一持久来源；控制面/管理器修改原子写盘 |
| `<dataRoot>/spaces/<id>/dsh-home/profiles/web/package.json` | `dependencies` + `dsh.profile.bundles` | 官方 profile；停用只改 `dsh.profile.bundles`，安装/链接/数据保留 |
| `<dataRoot>/spaces/<id>/state/plugin-policy.json` | `{version:1, policyDisabled:string[]}` | 仅记录“由空间策略停用”的受管 bundle，用于策略解除时精确恢复；不含凭据/路径 |
| `<dataRoot>/spaces/<id>/workbench/.runtime/<id>/plugins.patch.yml` | `- insert:` 列表（绝对入口路径） | 仅本次启动启用且需 overlay 的 brand/business 等行；每次启动重算并覆盖写入 |

## 5. 测试与证据

本轮修改/新增测试（均在允许范围内）：

- `tests/local/workbench-app/adapter.test.ts`
  - 每空间策略隔离 + 并发 overlay/profile 无串扰（brand/memory 对 A，business/knowledge 对 B，含包名别名规范化）；
  - 空间策略停用跨重启保持、解除后只恢复策略停用的 bundle、用户通过官方 UI 停用的知识库不被重新启用（经 `writeProfileBundleSelection` 模拟）；
  - 全局 `disabledPlugins` 优先并与空间策略取并集（含全局 `pluginSummary` 基线不变）；
  - 登记失败时只有未禁用受管 bundle 回退 overlay，被空间策略禁用的不回退且事件脱敏。
- `tests/local/workbench-app/bundle-registration.test.ts`
  - `restoreIds` 只恢复指定 bundle、尊重 user-disabled、baseline 下忽略恢复；
  - **真实官方 CLI**：临时夹具 + `runOfficialPluginAdd` 将受管 bundle 登记到临时 `DSH_HOME`；`disabledIds` 在首次登记后移出 `dsh.profile.bundles`、保留依赖/链接，`restoreIds` 无需再次调用 CLI 即重新启用。
- `tests/local/spaces/space-manager-extensions.test.ts`
  - 默认 `[]`、旧注册表迁移可读、规范化/去重/幂等、未知/非法 id 与损坏注册表 fail-closed、每空间持久化与后续 manager 读取；
  - 运行中更新返回 `restartRequired=true` 且不重启/不关闭，stop→acquire 后新请求携带新策略。
- `tests/local/control/control-plane.test.ts`
  - plane 层每空间策略、幂等、运行中 `restartRequired`、非法输入/未知 id/额外字段错误、B 不受 A 影响、策略进入下次 `SpaceStartRequest`、持久化到注册表。
- `tests/local/control/control-http.test.ts`
  - HTTP 路由端到端：无 Bearer/错误 Origin/缺 Origin/跨站 `Sec-Fetch-Site`/GET 方法/不存在空间/严格 schema/非字符串项/未知 id/超 16 KiB/坏 JSON/错 Content-Type 的拒绝；成功响应形状、别名规范化、注册表落盘、运行中 `restartRequired` 且无重启、列表投影、stop→start 生效。

已运行结果：

- `npm run typecheck`：通过（`tsc -p tsconfig.local.json` 与 `plugins/workbench-views/tsconfig.json` 均无输出）。
- 相关测试集（仓库自带 Node v24.22.3，`--experimental-strip-types --test`）：
  `tests/local/workbench-app/adapter.test.ts`、`tests/local/workbench-app/bundle-registration.test.ts`、`tests/local/spaces/space-manager.test.ts`、`tests/local/spaces/space-manager-extensions.test.ts`、`tests/local/control/control-http.test.ts`、`tests/local/control/control-plane.test.ts`、`tests/local/control/control-page.test.ts` 全部通过（**63 tests / 63 pass / 0 fail**；证据 `.verify/phase3/spaces07-policy/targeted-tests.log`）。
- 全量 `test:local`：**287 tests / 287 pass / 0 fail**（仓库自带 Node v24.22.3，`node_modules/node/bin/node.exe scripts/test-local.mjs`；证据 `.verify/phase3/spaces07-policy/test-local-full.log`，含 BIND06=58、TEAM05=89 的 verifyRun 汇总）。说明：首轮用系统 Node v24.20.0 运行 `npm run test:local` 曾出现 286 pass / 1 fail——唯一失败是未改动的 `tests/local/workbench-knowledge/bridge-service.test.mjs` 中 Windows `EPERM: rename` / Node fs-event assertion（Node 版本/环境相关，非本轮文件）；用仓库自带 Node v24.22.3 单独运行该文件 9/9 通过，随后全量 287/287 通过。
- 真实浏览器/真实 Host 的既有 `tests/local/workbench-app/e2e-spaces.mjs`（默认全启用行为回归；原脚本输出目录 `.verify/lead-p1/e2e-spaces` 当时正被并行任务占用，故用只改了 `outDir` 的临时副本 `.verify/phase3/spaces07-policy/e2e-spaces-isolated.mjs` 隔离运行，仓库内脚本未由本轮改动）：**部分通过，未全绿**。真实官方 Host 冷启动成功；启动日志列出默认 5 个插件，3 个受管 bundle 均 `bundle-registered ... added`（记忆/知识库/团队预设）；品牌标题、首页三视图/3D 岛、空间切换上下文、记忆面板写入与落盘等 25 项断言通过。随后两次隔离运行分别失败在与本轮策略无关的位置：第一次在从空间 Host 回跳控制面时遇到一次 400（第二次运行该步骤已通过），第二次在 stage3 暗色主题样式断言（`lightBg=rgb(255, 255, 255)`、期望暗色属性样式）。证据：`.verify/phase3/spaces07-policy/e2e-spaces-run.log`、`e2e-spaces-run-first.log`、`e2e-spaces-summary.json`。因此本轮**不能声称 `e2e-spaces.mjs` 全绿**；它只用于确认默认装配/启动未被本轮改动破坏。并行任务同期在同名目录产出的 `ok:true` 结果不是本轮直接证据。

证据路径（未跟踪）：

- `.verify/phase3/spaces07-policy/test-local-full.log`（仓库自带 Node 全量结果）
- `.verify/phase3/spaces07-policy/targeted-tests.log`（相关测试集）
- `.verify/phase3/spaces07-policy/e2e-spaces-summary.json`（既有真实 Host + Chrome 默认行为回归）
- `.verify/phase3/spaces07-policy/test-local-system-node-first.log`（首轮系统 Node 全量日志，含唯一无关失败）

## 6. 未验证 / 已知边界

1. **未做真实官方 Host 的“停用后官方插件列表/前端品牌恢复原版”联调**：本轮用 fake `startHost` 捕获 overlay/patch/受管 profile 落盘 + 真实官方 CLI 登记测试验证装配决策；未启动真实 Host 检查某空间禁用 brand/business/memory 后浏览器实际 UI 与插件管理页状态（成本较高，列为待补验）。既有 `e2e-spaces.mjs` 默认启动只跑到真实 Host 冷启动/首页/部分写入便因无关 UI/瞬时错误中止，见 §5。
2. **控制页与侧栏没有新增按空间插件开关 UI**；控制页 `page.ts` 未改。只有控制面 HTTP API、SpaceManager 与 adapter 策略落地。用户当前需通过受控 API/后续接线操作；不在本轮声称 UI 已自动按空间切换。
3. 运行中更新策略仅返回 `restartRequired=true`，不自动 `stop`（避免杀活跃任务/审批）；需要用户显式重启该空间。`stop` 仍受 `SPACE_BUSY`（活跃任务/待审批）保护，若空间忙则无法立即重启，策略在后续可重启时生效。
4. 启动进行中（`startPromise` 尚未完成）更新策略时 manager 会返回 `restartRequired=true`，但本轮未单独写 gate 并发时序测试（运行中场景已测）。
5. baseline（`disableAllPlugins`）与全局 `disabledPlugins` 的总开关语义保持优先：策略解除不会覆盖全局禁用/基线；只有空间策略自身停用的 bundle 才在空间策略解除时恢复。若用户先通过官方 UI 停用某受管 bundle、之后空间策略也禁用同一 bundle，适配器不会把它记为可恢复，策略解除后仍保持停用（尊重用户选择）。
6. `.runtime/<spaceId>/plugins.patch.yml` 路径变更只在本仓内部使用；本轮检索未见其他生产消费者依赖旧的无 spaceId 子路径（测试 helper 通过文件名后缀查找 overlay）。
7. 真实官方 CLI 测试只使用临时 `DSH_HOME` 与合成夹具 bundle；未触碰真实用户 profile/凭据/模型。
