# 第 06 步｜首版 3D 小岛源码移植适配（自包含模块）

日期：2026-12-19。范围：阶段三第 06 步的源码移植与隔离适配。把首版 `9b98529` 的 18 个独立小岛文件放进品牌插件，替换旧 `ThemeProvider`/`daylight` 边界并补七席位安全映射；**不接生产首页、不装依赖、不改 `package.json`/`node_modules`/构建脚本、不 commit/push**。

- 目标目录：`plugins/workbench-brand/src/client/stage3/island/`
- 新增测试：`tests/local/workbench-stage3/island.test.mjs`
- 本报告：`docs/probes/island-port-06.md`
- 来源提交：`9b985296230aa0612e97eaaad372128b56e18cb9`，路径 `src/features/home/island`，tree `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5`

## 1. 文件映射与改动原因

18 个首版文件全部按原名（含大小写）落位，另加 2 个本地纯适配模块，共 20 个文件：

| 首版文件 | 新位置 | 改动 | 原因 |
|---|---|---|---|
| `Island.tsx` | 同路径 | **重写为自包含适配包装**（保留原天空/太阳/月亮 SVG、降级双图、信封、`mountStage` 挂载与 `dispose` 清理） | 去掉旧 `../../../app/ThemeProvider` 的 `useDaylight`，改为新 props + 本地日光解析 + 七席位映射 + 空岗/溢出处理；传给 `mountStage` 的三段 DOM 与清理语义不变 |
| `stage.ts` | 同路径 | **仅 1 行 import 类型路径**：`../../../app/daylight` → `./daylight.ts` | 旧 app 树已退役；渲染/镜头/交互/资源释放逻辑零改动（由哈希归一化证明） |
| `environment.ts` | 同路径 | **仅 1 行 import 类型路径**：`../../../app/daylight` → `./daylight.ts` | 该文件同样引用了旧 daylight；非造型改动（由哈希归一化证明） |
| `LICENSE` | 同路径 | 无 | 保留完整 MIT 原文与 `Copyright (c) 2026 huxint` 署名 |
| `island.css` | 同路径 | 无（字节一致） | 保留原限域样式；`island-port` 不改样式 |
| `tall.webp`、`tall-night.webp`、`wide.webp`、`wide-night.webp` | 同路径 | 无（字节一致） | 保留首版日夜宽窄背景与来源哈希 |
| `appearance.ts`、`blueprint.ts`、`buildings.ts`、`characters.ts`、`model.ts`、`palette.ts`、`scenery.ts`、`terrain.ts`、`voxels.ts` | 同路径 | 无（字节一致） | 造型、材质、配色、体素、七 poses 原样移植 |
| —（新增） | `daylight.ts` | 新增本地纯模块 | 承接原 `src/app/daylight` 的 `Daylight` 接口形状与日照权重算法；供 `stage.ts`/`environment.ts`/`Island.tsx` 使用，无外部依赖 |
| —（新增） | `seating.ts` | 新增本地纯模块 | 七席位稳定标签与安全映射 helper（空岗、溢出、冲突、选中解析）；无 `three`/React 依赖，可独立单测 |

未改动的首版文件（`LICENSE`、`island.css`、4 个 WebP、`appearance.ts`、`blueprint.ts`、`buildings.ts`、`characters.ts`、`model.ts`、`palette.ts`、`scenery.ts`、`terrain.ts`、`voxels.ts`）均与 raw git blob 字节一致。`characters.ts` 未增删任何字段，七 poses 及其顺序完全保留。

## 2. 哈希对照（首版 → 移植）

首版 raw blob（`git show <commit>:src/features/home/island/<file>`，LF 结尾）的 SHA-256 与当前文件：

| 文件 | 首版 raw SHA-256 | 当前 SHA-256 | 结论 |
|---|---|---|---|
| `LICENSE` | `88a2aa989fcc9c7d09bd213ca2e51cca8ea8da4b41a3fdf993be06aea3013705` | 同左 | 原样 |
| `appearance.ts` | `684b08bc08d7ea23d5c26651ecfd7459b77237fd6989d637986e007e62738d2f` | 同左 | 原样 |
| `blueprint.ts` | `2d023bda75f366c12b7464b2681eb229923134c332c03669ebe8e4d64704df43` | 同左 | 原样 |
| `buildings.ts` | `764f6d4ca25a3b7783f3a55b5de4c990fb57d6da3a59e3d8ad4d665fee412204` | 同左 | 原样 |
| `characters.ts` | `eef23e23461158307ad886acacc40f0f8d38c9725302c202f9e81680b841669f` | 同左 | 原样 |
| `island.css` | `9ba4ec7cc42fd4d7fc94ca77b6f38008f387983ac05dd777f7fd8a7e90805f96` | 同左 | 原样 |
| `model.ts` | `6e239afa0fc813c5c2ba401e77e2357bd368cacb798a1f8d14173316ee71c1cd` | 同左 | 原样 |
| `palette.ts` | `7b1c1910f21bf934ce33c4b003c430745576dea2a6b26351c57d5837f749bb8d` | 同左 | 原样 |
| `scenery.ts` | `c1e89b59d10feced4347da9df4d60d8fbec255c5f6f44bc9fb44f1b0ab2df346` | 同左 | 原样 |
| `terrain.ts` | `b9f3753be59aa45a474aea46ab153c906e2595cc01381794c1abaa035ec4d417` | 同左 | 原样 |
| `voxels.ts` | `2b7890cb743167b200c6ff68b6764227e9252e31ab0e516931ead8e439cc7dbb` | 同左 | 原样 |
| `wide.webp` | `4b28eae5f1a756746ef74079ee48bd9c1b317e7e935b4ee0e0c45491a33d46e6` | 同左 | 原样；与 `.verify` 值一致 |
| `wide-night.webp` | `9fd9b6af79a5ed00f4961fb17f49ce5666be5a698706ed2686b1dc253a61b737` | 同左 | 原样；与 `.verify` 值一致 |
| `tall.webp` | `221beefd77c4277ceb67fbd83a21041a3a4d2e127c26e8785e01e423bc542575` | 同左 | 原样；与 `.verify` 值一致 |
| `tall-night.webp` | `9d42d2797a2d73b9e06d9832c9a020883db80a36ee020f437363ff2de3a56719` | 同左 | 原样；与 `.verify` 值一致 |
| `stage.ts` | `2e9c70d5c8bfa7be68c26317a97f6765ae2c580ab059b8ef54dc1913ee643029` | `20c3d43faf5c95dcc1b8c08200873d87ea1b5afe5a0f90d0f61d31a0625d0ed2` | 把新 import 行还原为旧行后 SHA-256 等于首版；仅该 1 行改动 |
| `environment.ts` | `5a03a80908aeb43e3859ac0eb10e0c3606644c55b110913028f6f14ead2737b2` | `f4839d47d779a62662c1a50b458a4dba86746b4c41bf2907694402967250c6a7` | 同上；仅 1 行 import 改动 |
| `Island.tsx` | `bc44fd7277f775704cf9afc653dfd7142fef076d7d8b85fdf3a9fbb404be0425` | 适配重写（非原文件） | 按任务要求做最小边界适配；见 §3 |
| `daylight.ts` | 源为旧 `src/app/daylight.ts`（非本目录 18 文件） | 新建纯本地模块 | 接口形状与首版一致 |
| `seating.ts` | 新增 | 新建纯本地模块 | 七席位映射 helper |

> `.verify/phase3/3d-source/SHA256SUMS.txt` 的文字文件哈希是 CRLF 副本的哈希；raw git blob 是 LF，因此文字文件值不同，4 个 WebP 与 `LICENSE` 两边一致（`LICENSE` 因原文件无换行位置差异仍同）。本测试不读取 `.verify`，直接硬编码 raw 首版 SHA-256 对照，避免依赖本地证据目录。

## 3. `Island.tsx` 组件接口

默认导出与命名导出 `Island` 均可；同时 re-export 映射 helper 与类型（纯 helper 建议直接从 `seating.ts` 导入以免带入 `three`/CSS）。

```ts
interface IslandProps {
  members?: IslandMember[]          // { id, label?, name?, role?, task?, color?, stationIndex?, posesIndex?, status?, selected?, ... }
  selectedId?: string               // 选中成员 id；未传时回退找 selected:true 的成员
  onSelectMember?: (id: string) => void   // 点名牌/人物命中区域触发
  onSelect?: (id: string) => void   // 首版回调名兼容；onSelectMember 存在时优先它，只触发一次
  transfer?: { from: string; to: string; seq: number }  // 交接信封动效输入
  onTransfer?: (transfer: IslandTransfer) => void       // 有效交接事件被接受时通知；非动画完成回调
  controls?: MutableRefObject<{ zoom(direction: number): void; reset(): void } | null>
  daylight?: 'light' | 'dark' | 'auto'  // 默认 'light'（等同 isNight=false）
  isNight?: boolean                      // 提供时覆盖 daylight：true=夜，false=昼
  className?: string                     // 追加到根节点 .home-island
  sequential?: boolean                   // 默认 false；true 时无索引成员按数组顺序补最低空位（首版顺序行为）
}

interface IslandMember {
  id: string
  label?: string; name?: string; role?: string; task?: string; color?: string
  stationIndex?: number | null; posesIndex?: number | null
  status?: string; selected?: boolean
  [key: string]: unknown             // 其余业务字段原样保留在 seat.member 上
}
```

行为与首版保持：

- 根节点仍是 `.home-island`（`role="group"`，原 `aria-label`），保留原星空/日月 SVG、`home-island__still` 双图降级、`home-island__letter` 信封；`island.css` 原样导入。
- `mountStage(root.current!, fallback.current!, packet.current!)` 调用、`controls.current` 注入/清空、`world.dispose()`、`stage.current = null` 均保留。挂载 effect 依赖 `[controls]`；`controls` 引用变化会释放重挂。成员变化**不重挂**舞台。
- 成员标签/日光/选中/交接分别通过 `stage.setDaylight`、`stage.select`、`stage.send` 驱动；原 `members.length` 相关刷新由稳定的七按钮结构 + 选中等效 effect 覆盖。`onTransfer` 只为每个新 `seq` 通知一次且要求两端都在座；reduced-motion 下 `stage.send` 仍按首版内部逻辑不播放动画。
- `daylight`/`isNight` 变化通过 effect 重新 `setDaylight`；无宿主主题钩子依赖。`daylight='auto'` 仅按当前本地时钟取一次快照（没有内部定时器）。默认始终为白天，不读宿主时钟/主题。
- 名牌显示：`label` 优先，否则 `shortRoles[id]`（原 product/reviewer 映射保留）`·角色` / `name`；圆点颜色取 `member.color`，缺省用原示例暖橙 `#d5682c`。`status` 不伪造在线态：原样输出到 `data-status`（无状态为空串），不生成任何假成员或假在线。
- 点名牌调用 `onSelectMember ?? onSelect`；`aria-pressed` 由解析出的选中席位决定。原 CSS `::before` 命中扩展仍覆盖头顶/人物本体投影区域并随每次渲染更新。
- **空岗处理**：始终渲染 7 个按席位排序的 `<button>` 槽位，使 `stage.ts` 中按 `root.querySelectorAll('button')` 顺序对应七 poses 的投影逻辑完全不用改。空席位是 `hidden disabled tabIndex={-1} aria-hidden="true"` 的惰性占位按钮，无文本、无成员数据、不可点击、不可聚焦、无假员工；仅用于让 `labels[i]` 与 `poses[i]` 对齐。非空席位带 `className="home-island__tag"`、`data-seat-index`、`data-seat-id`、`data-member-id`、`data-status`，React key 按 `seat-${index}` 稳定，席位占/空切换时复用同一 DOM 按钮，避免 `mountStage` 捕获的 `labels` 失效。
- `island.css` 中 `.home-island__tag:focus-visible { outline: 2px solid var(--ring) }` 仍引用 `--ring`；宿主需在容器上定义该变量（或映射到官方 token），否则焦点描边可能不可见。样式仍全部限定在 `.home-island*` 下，无全局选择器。

## 4. 七席位稳定标签与安全映射 helper（`seating.ts`）

`characters.ts` 未改；`seating.ts` 按相同顺序声明稳定物理席位（不绑定岗位名/数组位置，岗位到席位由上层模板保存映射）：

| poses 索引 | 稳定席位 id | 标签 | 对应原 `motion` |
|---|---|---|---|
| 0 | `terrace` | 露台 | `talk` |
| 1 | `planning-hub` | 策划中枢 | `work` |
| 2 | `specialist-1` | 专家位一 | `write` |
| 3 | `specialist-2` | 专家位二 | `work` |
| 4 | `specialist-3` | 专家位三 | `talk` |
| 5 | `specialist-4` | 专家位四 | `read` |
| 6 | `court` | 球场 | `play` |

导出：

- 常量：`ISLAND_SEATS`（7 项 `{ index, id, label, motion }`）、`ISLAND_SEAT_COUNT`、`ISLAND_POSE_IDS`、`ISLAND_POSE_LABELS`。
- `mapMembersToSeats(members, { sequential?: boolean }) → { seats, placed, overflow, overflowIds, seatIndexById }`
  - `seats` 固定 7 项、按 poses 顺序；空岗 `member === null`（不造占位成员）。
  - 显式绑定：`posesIndex` 优先，其次 `stationIndex`；两者同时给出且不同 → `conflicting-index` 溢出；非整数/越界（<0、≥7、字符串等）→ `invalid-index` 溢出；同席位后来者 → `seat-taken` 溢出；重复成员 id → 后来者 `duplicate-id` 溢出。
  - 无索引成员：默认**不按数组位置猜岗**，进入 `overflowIds`，原因 `unbound`，对应空岗保持空；仅当 `sequential: true` 时按输入顺序补最低空席位（首版有序名单行为），满员后多出的进 `overflowIds`，原因 `overflow`。
  - `overflowIds` 按输入顺序包含**所有未入座成员**，不静默截断；`overflow` 同时保留成员对象与原因；`placed` 按席位顺序；`seatIndexById` 只含已入座成员。
  - 输入允许 `undefined`/`null`/`[]`；无 `id` 的非法项跳过。成员重排不会移动显式绑定的成员。
- `resolveSelectedSeat(seating, selectedId?) → number`：有 `selectedId` 时只按该 id 查（找不到/未入座返回 `-1`）；未传时取首个 `selected: true` 的已入座成员，否则 `-1`。
- `isValidSeatIndex(value)`。

`daylight.ts`：`Daylight` 接口字段 `{ morning, night, day, gold, sunArc, moonArc, dark }` 与原 `src/app/daylight` 形状一致；`daylight(now?, mode?)` 保留原 ramp/太阳月亮弧权重；`lightingForMode(daylight?, isNight?, now?)` 为组件解析 props（默认白天；`isNight` 优先；`auto` 按传入/当前本地时钟）。

## 5. Lead 后续接线与构建清单（本轮未改）

1. **依赖**（已查 npm registry，2026-12-19）：
   - `three@0.185.1` 可安装（MIT；`dist.unpackedSize = 23172772`；exports 含 `./addons/*` → `./examples/jsm/*`，所以 `three/addons/controls/OrbitControls.js` 可用）。
   - `@types/three@0.185.0` 可安装（MIT；`dist.unpackedSize = 1831739`）。
   - 当前 `package.json`/`node_modules` 没有 `three`/`@types/three`；请由 Lead 安装并在根依赖登记（三个运行时代码只被 esbuild 打进 `lib/client.js`，不需 external；`react` 继续 external）。若只跑本模块语法而不建全量品牌，类型检查需等 `@types/three` 安装后执行。
2. **WebP loader**：`plugins/workbench-brand/scripts/build-client.mjs` 当前 `loader: { '.css': 'text' }`，未配置 `.webp`，直接构建会报无 loader。请在 `build` 配置加：
   ```js
   loader: { '.css': 'text', '.webp': 'dataurl' },
   ```
   `dataurl` 可保持单文件 client 产物与 `stage.ts` 的 `img.src = view.image` 原逻辑。四张 WebP 原始共 `1,062,934` 字节，base64 约 `1,417,248` 字符（会使 `lib/client.js` 明显增大，构建后请记录实际产物大小；如改用 `file` loader 需确保资源发布路径并同步改 `stage.ts` 取址，尽量保持原样）。
3. **CSS 注意**：`Island.tsx` 保持首版 `import './island.css'`。但当前 esbuild 的 `.css: 'text'` 只产出文本模块，副作用 import 不会自动把 CSS 注入页面。Lead 需选其一：
   - 在 client 入口 `import islandCss from './stage3/island/island.css'`，随插件生命周期注入 `<style data-no996-brand-island>`（卸载移除）；或
   - 改为 esbuild 正式 CSS 打包并随 `lib`/页面加载。
   另需给 `.home-island` 容器补 `--ring` 变量与定位父容器（`position: absolute; inset: 0` 依赖父级高度/定位）；保留限域，不写全局选择器。
4. **Host/首页接入**：海报/人物/工位详情等由 Lead 在 UI 层接；本模块只提供渲染与选中/交接事件，不自行调用模型、不创建会话、不伪造状态/交接。
   - 真实成员接入时传稳定的 `posesIndex` 或 `stationIndex`（0..6，来自团队模板保存的岗位映射），并用 `mapMembersToSeats` 的 `overflowIds` 在画布外列出未入座岗位；空岗不要传假成员。
   - 官方主题亮暗由宿主映射到 `daylight="light"|"dark"` 或 `isNight`。
   - 离开视图务必卸载组件以触发 `dispose`（停 RAF、断 ResizeObserver/IntersectionObserver、释放几何/材质/纹理/shadow/renderer、`forceContextLoss`），把卸载按钮/视图切换接好；WebGL 不可用时 `mountStage` 自动回退双 WebP（`stage.fallback`）。
5. **来源登记**：`MIGRATION_PROVENANCE.md` 目前仍写“尚未移植”，不在本次写范围，请 Lead 汇总时更新登记为已移植并保留 MIT 署名。

## 6. 验证与未验

已执行：

```sh
node --experimental-strip-types --test tests/local/workbench-stage3/island.test.mjs
# 5 suites / 23 tests / 23 pass / 0 fail（~161ms）
```

覆盖：18 文件存在性及精确文件名、完整 MIT 原文/署名、4 WebP 哈希、15 个未改文件字节一致、`stage.ts`/`environment.ts` 归一化哈希证明只改 1 行 import、核心文件关键函数/标识、七 poses 顺序与 `motion` 对齐、`mountStage`/`OrbitControls`/`WebGLRenderer`/`dispose`/`select`/`send`/降级/观察者/WebP import 静态存在、无旧 `ThemeProvider`/`../../../app/`/`useDaylight`/`@/` 残留、模块 import 白名单、`Island.tsx` 新 props/数据属性/清理/空岗占位断言、映射 helper（空输入空岗、显式索引、乱序稳定、冲突/越界/重复溢出、>7 不截断、默认严格不猜岗与 `sequential` 行为、选中解析）、本地 daylight 默认/模式覆盖/auto。另用 esbuild `transform` 对 `Island.tsx`/`daylight.ts`/`seating.ts` 做语法转换通过（仅语法，不解析 import/不渲染）。

未验（原因）：

- **未安装 `three`/`@types/three`、未构建品牌 client、未打包 WebP/CSS**：按分工由 Lead 安装并改 loader 后构建验证。因此 `lib/client.js` 体积、esbuild 全量解析、`OrbitControls`/`three` 版本实际运行未验。
- **未做运行时渲染/视觉对照**：没有在浏览器渲染海岛，未核白天/夜晚、宽/窄屏、拖动/双指缩放/复位、选中、交接信封动效、WebGL 上下文丢失降级、reduced-motion、资源释放的实测截图或内存验证。
- **未接真实团队/官方主题**：本模块不读取 Host；新 props 的实际父级接线、`--ring`/样式注入、真实 27 角色到 0..6 工位映射与“未入座”UI 列表由 Lead/UI 后续完成。
- 未做 `tsc` 全量类型检查（根 `tsconfig.local.json` 不含品牌插件文件，需装 `@types/three` 后按 Lead 的检查方式执行）；本轮只有静态断言 + esbuild 语法转换。
