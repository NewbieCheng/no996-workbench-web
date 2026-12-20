# 第 08 步补验｜真实官方主题切换、窄屏侧栏与 WebGL context lost

> **Lead 修复后最终状态（2026-12-19 第 7 轮）**：探针首轮真实点击发现官方暗色品牌变量 `#FF8A4C` 下 `.no996-s3__btn--primary` 白字对比度仅 2.34（后置暗色规则覆盖了深色字）。Lead 已修 `plugins/workbench-brand/src/client/stage3/stage3.css`：暗色主按钮改为 `background:#ff8a4c; color:#23140c`（删除后置 `color:#fff` 覆盖），重建 `lib/client.js` **3,066,695B 2026-12-19 23:41:18**。随后真实复跑 `e2e-theme08.mjs`：**285/285 断言通过，0 失败，exit 0**（`.verify/phase3/theme08-round7.log`、更新后的 `.verify/phase3/theme08/summary.json`）；`e2e-visual08.mjs` **296/296 ALL_OK / 23 截图 / 最低暗色对比 5.58**（原 4.9 提升，`.verify/phase3/visual08-round7.log`）；`e2e-spaces.mjs` **50/50 ALL_OK**。下方报告记录了修复前的初始探针结果与定位，当前结果以本注为准。

日期：2026-12-19（分支 `feat/desktop-plugin`，本轮未 commit/push）。按 lead 派工只做只读探针与测试：未修改 `plugins/**`、`server/**`、`shared/**`、已有测试、`package.json`/`node_modules`，未重建品牌客户端 `plugins/workbench-brand/lib/client.js`（3,066,724 B，2026-12-19 23:04:27）。本轮仅新增：

- [tests/local/workbench-stage3/e2e-theme08.mjs](../../tests/local/workbench-stage3/e2e-theme08.mjs)
- [docs/probes/theme-08-browser.md](theme-08-browser.md)（本报告）
- 证据目录 `.verify/phase3/theme08/`（36 张截图 + `summary.json` + `e2e-theme08.log`）

复现命令（真实运行；本轮脚本调通共跑 3 次：run1 暴露探针自身 `collectStyles` 参数名 bug，run2 修正后暴露探针 recovery 断言误查 island 视图不存在的岗位节点，run3 为本报告最终结果）：

```powershell
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-theme08.mjs
```

## 结论摘要

| 项 | 结果 |
| --- | --- |
| 断言总数 | **285**：**282 通过 / 3 失败**；脚本退出码 **1**（3 条失败来自**同一个真实暗色对比度缺陷**，非夹具失败） |
| 截图 | **36 张**，全部在 `.verify/phase3/theme08/`；完整数据 `summary.json`、日志 `e2e-theme08.log` |
| 页面异常/失败响应/外部网络 | `pageErrors=[]`、`consoleErrors=[]`、`badResponses=[]`、`externalRequests=[]`；仅 1 条 fixture 相关 console warning（见末节） |
| 官方设置主题真实点击 | **通过**（除下述对比度）：`账号菜单（更多）→ 设置 → 通用设置 → 外观`，三个真实按钮 `浅色/深色/跟随系统`（171×84，`aria-pressed` 正确）；真实点击 `深色` / `浅色` / `跟随系统` 均改变官方属性和品牌计算样式；跨重载持久化通过 |
| **真实缺陷：暗色主按钮对比度** | **2.34:1 < 4.5**：官方暗色运行时令 `--dsw-alias-brand-primary: #FF8A4C`，品牌暗色 CSS 把 `.no996-s3__btn--primary` 文字设为 `#fff`（`stage3.css:239` 覆盖了同文件 `:228` 的 `#23140c`），白字配 `rgb(255,138,76)`。顶部主操作按钮（“已采用 · 当前架构”）在三视图中均被直接测得 2.34，是 3 条失败断言的唯一来源。未改生产代码 |
| 1440 侧栏 rail / 空间弹层 | **通过**：280px↔56px；rail 触发器 38×38；空间 dialog 310×258.8 在视口内、3 个按钮可命中；Escape 焦点返回触发器；再次真实点击恢复宽栏 |
| 820 rail 手动展开 | **通过**：自动 rail 56px；真实点击 `打开侧边栏` 展开 280px（`is-wide`，触发器 248px，root 540px，无横向溢出）；再次点击回到 56px rail |
| 560–820 / <560 窄屏 | **通过**：700px 进入 drawer 模式（隐藏 drawer，28×28 `打开侧边栏` opener 可命中）；480×800、390×844 三视图 `document/body/root scrollWidth == 视口宽`；tabs 全在首屏内、可点、aria/tabindex 正确；详情面板与协作面板 `scrollWidth <= clientWidth`、无后代右溢出 |
| 390 drawer / 空间弹层 | **通过**：opener 真实点击打开 280px 模态抽屉（`role=dialog aria-modal=true aria-label=导航`，焦点入抽屉）；空间弹层 310×258.8 在 390×844 内；关闭弹层焦点回触发器且抽屉保持打开；点击 `收起侧边栏` 关闭，焦点返回 28px opener |
| 真实 WebGL context lost | **通过（降级非空白）**：真实 `WEBGL_lose_context.loseContext()` 触发 `isTrusted=true` 的 `webglcontextlost`，canvas 从 DOM 移除（0），显示两张 1764×1134 data-URL 静态 still webp，`still.hidden=false`、762×490；标签仍可点、缩放仍可用；`pageErrors=0` |
| `restoreContext()` | **自动重挂未实现（现状记录）**：保留 extension 引用后调用 `restoreContext()` 成功，旧 canvas 上触发 trusted `webglcontextrestored` 且 `gl.isContextLost()` 变回 false，但 canvas 仍为 0、旧 canvas 仍 detached、静态图保持可见；无空白页/报错 |
| 切视图恢复 | **通过**：真实点击 `平面指挥` 卸载 fallback（canvas/home-island 均 0，选中岗位保持文案岗）；再点 `3D 工位` 重建全新 WebGL2 canvas（`sameCanvasAsLost=false`、drawingBuffer 953×653、`isLost=false`、2 个名牌 child-copy 选中） |
| 卸载回收量化 | **通过**：fresh canvas 1→切平面→canvas 0/home 0、旧 gl `isContextLost()=true`、observer 收到 1 次 dispose 期间 `webglcontextlost`；`performance.memory` 仅 JS 堆且波动大，未冒充 GPU 显存回收 |

## 环境与数据真实性

- `startWorkbenchService` 启动真实官方 Host 装配：临时 `mkdtemp` dataRoot、port 0、一次性 bootstrap code、`autoEnter: true`；默认空间 `space-main`，真实加载品牌/记忆/知识库/业务/团队预设等插件；未用真实凭据、真实模型或外部网络。
- Chrome：HeadlessChrome/158.0.0.0，`HTMLCanvasElement` 实际为 **WebGL2RenderingContext / WebGL 2.0 (OpenGL ES 3.0 Chromium)**，`WEBGL_debug_renderer_info` 为 `ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)`，`WEBGL_lose_context` 可用。
- **合成投影声明**：`/api/session/projections` 由 `page.route` 返回合成官方响应（3 个任务、3 个子会话目录，分别映射 `no996-brand-copywriter`/`no996-brand-independent-reviewer`/未映射角色），仅用于验证真实客户端接线、DOM 与 CSS；**不是真实 Agent Teams 运行数据，也没有真实模型/凭据/网络**。该合成响应产生 1 条 console warning `initial Session restoration failed: Error: unreachable variant in session projections result...`（warning 非 error，pageErrors/consoleErrors 均空；真实官方 schema 的完整还原不在本轮范围）。
- 首次进入通过真实 UI 采用 `brand-delivery`（7 个 presetId 持久化）并点选 `文案岗`（映射 `child-copy`），使三视图与协作面板有完整内容；之后仅做真实点击与只读测量。

## 1. 官方设置真实点击主题切换与对比度

### 实际控件与操作路径

- 打开路径：官方侧栏底部账号菜单按钮 `[aria-label="账号菜单"]`（界面文字“更多”）→ `role=menuitem` 的“设置”（含快捷键 Ctrl+Alt+,）→ 设置浮层 `role=dialog` → 左侧导航“通用设置” → “常规”分组 → “外观”。
- 真实控件：三个 `type=button` 按钮（class `_8HJdBW_themeCube`，界面含图标+文字，`aria-pressed` 标记选中；实测宽 171、高 84，点击命中测试均为按钮自身）：
  - `浅色`
  - `深色`
  - `跟随系统`
- 初始（context `colorScheme: light`）`跟随系统` 为 `aria-pressed=true`。真实鼠标点击使用 `page.locator('[role="dialog"]').getByRole('button', { name: '深色', exact: true }).click()` 等；**没有** `page.evaluate` 直接改 `body[data-ds-dark-theme]` 或 localStorage。仅在补测“跟随系统”时用 Playwright `page.emulateMedia({ colorScheme })` 模拟 OS 配色偏好，随后仍真实点击 `跟随系统`。

### 实测官方属性与品牌计算样式

| 状态 | html `data-ds-theme-source` | html `style.color-scheme` | body `[data-ds-dark-theme]` | body `--dsw-alias-brand-primary` | `.no996-s3` 背景 / 亮度 | 详情面板背景 | 标题文字颜色 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 初始 light（system） | `system` | `light` | 无 | `#C44812`（hover `#A63A0D`） | `rgb(255,255,255)` / 1.0 | `rgb(255,255,255)` | `rgb(15,17,21)` |
| 点击 `深色` 后（设置打开时） | `dark` | `dark` | 存在（空值属性） | `#FF8A4C`（hover `#FFA66E`） | `rgb(21,21,23)` / 0.0076 | `rgb(35,35,36)` | `rgb(249,250,251)` |
| 关闭设置后首页 dark | `dark` | `dark` | 存在 | `#FF8A4C` | 同上 | `rgb(35,35,36)` | `rgb(249,250,251)` |
| 重载后 dark | `dark` | `dark` | 存在 | `#FF8A4C` | `rgb(21,21,23)` | `rgb(35,35,36)` | `rgb(249,250,251)` |
| 点击 `浅色` 后（设置打开时） | `light` | `light` | 无 | `#C44812` | `rgb(255,255,255)` | `rgb(255,255,255)` | `rgb(15,17,21)` |
| 关闭设置后恢复 light | `light` | `light` | 无 | `#C44812` | 同初始 | 同初始 | 同初始 |
| 点 `跟随系统` + emulated dark | `system` | `dark` | 存在 | `#FF8A4C` | `rgb(21,21,23)` | `rgb(35,35,36)` | `rgb(249,250,251)` |
| emulated 改回 light（仍 system） | `system` | `light` | 无 | `#C44812` | `rgb(255,255,255)` | `rgb(255,255,255)` | `rgb(15,17,21)` |

- 按钮 `aria-pressed` 随真实点击正确切换（深色：`深色=true`；浅色：`浅色=true`；跟随系统：`跟随系统=true`）。
- 重载持久化：`page.reload()` 后 `themeSource=dark`、`body[data-ds-dark-theme]` 仍在、root 仍为 `rgb(21,21,23)`、已采用模板 `adoptedTemplateId=brand-delivery`、标题仍为“品牌整案交付组”，设置里 `深色` 仍 `aria-pressed=true`。重载后共享选中的岗位回到默认 `commander`（探针随后真实点击重新选中文案岗；这是状态重置观察，不是主题问题）。
- 显式 `浅色` 时单改 emulated OS 配色不会覆盖偏好（页面保持 light）；再真实点击 `跟随系统` 才跟随 dark；随后把 emulated 配色改回 light，页面自动回到 light 且 `body` 去除暗色属性。
- 三视图在 dark 下：`.no996-s3` root `rgb(21,21,23)`、详情/卡片/协作面板均为 `rgb(35,35,36)`；3D `--night=1`；选中成员 chip 背景 `rgb(79,56,44)`（浅色为 `rgb(250,240,236)`）。浅色恢复后三视图 background/detail/card/title 与初始逐项字符串相等。

### 对比度结果（计算样式合成，非像素采样）

阈值：浅色 `primary >= 4.5`、`secondary >= 3.2`、`muted/decor >= 3.0`（沿用 visual08 对小字/辅助文字的门槛；主文本均 ≥4.5）；暗色全部探测项要求 `>= 4.5`。

| 视图 | 浅色基线探测数 / 最低对比 | 恢复浅色最低 | 暗色探测数 / 最低 | 暗色说明 |
| --- | --- | --- | --- | --- |
| 平面指挥（含任务板） | 31 / **3.51**（定向说明 muted；primary 最低 4.51 岗位对话按钮） | 3.51 | 31 / **2.34**（缺陷）；其余 30 项最低 **5.58**（进行中徽标） | 主操作按钮失败；详情/平面/任务板/状态/标签等其余全部 ≥4.5 |
| 3D 工位（含名牌） | 23 / **3.51**（定向说明 muted；primary 最低 4.9） | 3.51 | 23 / **2.34**（缺陷）；其余 22 项最低 **6.79**（头像字） | `--night=1` 夜景；成员名牌等均 ≥4.5 |
| 工作群（含协作面板） | 42 / **3.32**（选中成员状态 small，secondary 门槛 3.2；primary 最低 4.9） | 3.32 | 42 / **2.34**（缺陷）；其余 41 项最低 **5.58**（交接状态徽标） | 选中 chip 本体及小字 ≥6.67；协作面板 12 项（标题/说明/指标/表单/主按钮/空态等）全部 ≥4.5；面板表面 `rgb(35,35,36)` |

说明：浅色若干辅助小字最低 3.32/3.51 低于 4.5 但仍高于对应辅助门槛（3.0/3.2）；这是沿用 visual08 的分类阈值，主文本均 ≥4.5。暗色除下述单一规则外，其余全部探测项均 ≥4.5（实际最低 5.58）。

### 真实缺陷：暗色主操作按钮对比度 2.34（3 条失败断言）

- **复现**：临时官方 Host → 首页真实采用 `brand-delivery`（采用后顶部右侧主按钮显示“已采用 · 当前架构”，class 为 `no996-s3__btn no996-s3__btn--primary`）→ 打开官方设置点 `深色` → 关闭设置 → 在 1440×900 三视图分别读取 `.no996-s3__topActions .no996-s3__btn--primary` 的 `getComputedStyle`。
- **实测**：`color: rgb(255, 255, 255)`（`#fff`）、`background-color: rgb(255, 138, 76)`（`#FF8A4C`，即官方暗色运行时写入 body 的 `--dsw-alias-brand-primary`），13px/600，WCAG 对比度 **2.34:1**（阈值 4.5）。三视图共用同一个顶部主按钮，所以平面/3D/工作群各失败 1 条，共 3 条；其余 282 条全部通过。
- **证据截图**：`.verify/phase3/theme08/theme02-dark-plane-1440.png`、`theme02-dark-island-1440.png`、`theme02-dark-group-1440.png`；设置面板真实状态 `theme01-settings-dark-1440.png`；`summary.json > assertions` 中 3 条 `ok:false` 及 `styleSnapshots > theme-dark-1440-*`。
- **定位（只读，未改）**：
  - 品牌样式 [stage3.css](../../plugins/workbench-brand/src/client/stage3/stage3.css) 第 53 行基础 `.no996-s3__btn--primary { color:#fff; background: var(--dsw-alias-brand-primary,#c44812); ... }`；
  - 第 228 行暗色规则本已设为 `background: var(--dsw-alias-brand-primary,#ff8a4c); color:#23140c`；
  - 但第 239 行后续同优先级的暗色可读性规则又写 `:is(html.dark, body[data-ds-dark-theme]) .no996-s3__btn--primary { color: #fff; }`，后出现覆盖了 `#23140c`。
  - 官方真实点选 `深色` 时 body 上 `--dsw-alias-brand-primary` 从 `#C44812` 变为 `#FF8A4C`；白字对亮橙仅 2.34。
- **为什么之前的 visual08 没暴露**：`e2e-visual08.mjs` 用 `page.evaluate` 只给 `body` 加了 `data-ds-dark-theme`，没有走官方设置运行时，因此 `--dsw-alias-brand-primary` 仍是浅色的 `#C44812`；白字配 `#C44812` 恰好约 4.91，掩盖了真实官方暗色变量下的缺陷。本探针真实点击官方设置后复现。**说明：上述“白字配 #C44812 约 4.91 掩盖缺陷”为结合样式与实测变量的定位分析；visual08 当时记录的暗色最低 4.9 与该取值吻合。**
- **建议（下轮由 lead/负责人修，本轮未改生产）**：让暗色主按钮保留深色文字（如 `#23140c` 对 `#FF8A4C` 计算约 7.6:1），删除/收窄 stage3.css:239 对 `.no996-s3__btn--primary` 的颜色覆盖，或整体采用暗色专用底色并重新测算；修复后把 visual08 的暗色入口也改为真实官方设置点击或同步使用官方暗色变量，并复测顶部主操作按钮及同样式详情/表单主按钮（`Stage3Home.tsx` 第 578、973、982、1032 行附近均用该 class；同 CSS 规则风险一致，本轮直接测量的是顶部主操作按钮）。

## 2. 侧栏 rail、手动展开与窄屏（<768 / <560）

全部使用真实鼠标点击官方 `[data-sidebar-toggle]` / `[data-sidebar-opener]` / `[data-no996-space-switch]`，并实测 `getComputedStyle`、`getBoundingClientRect`、`elementFromPoint` 与 `document.activeElement`。

### 1440×900 浅色

| 步骤 | 实测 |
| --- | --- |
| 初始宽栏 | 侧栏列宽 **280px**，`data-sidebar-collapsed` 不存在；toggle `aria-label=收起侧边栏`（28×28 图标按钮，可命中）；SpaceSwitcher `is-wide`，触发器宽 248px、`aria-label="默认工作区 · 切换工作空间"`、state `ready`、文本“当前空间/默认工作区” |
| 真实点击 toggle 收起 | 侧栏列宽 **56px**，frame 有 `data-sidebar-collapsed=true`；toggle 标签变 `打开侧边栏` 且焦点留在 toggle；SpaceSwitcher `is-rail`，触发器 **38×38**、`aria-label="默认工作区 · 切换工作空间"`、state `ready`、文本为空、可命中；截图 `sidebar-rail-1440.png` |
| 真实点击 38px rail 触发器 | 打开 `[data-no996-space-switch-dialog]`：`role=dialog`、`aria-label=切换工作空间`，矩形 x=62、y=577.2、**310×258.8**，完整在 1440×900 内；`scrollWidth<=clientWidth`；文本含“当前后台空间/默认工作区/只切换后台工作空间”；3 个按钮均完整在视口且逐个 `elementFromPoint` 命中；截图 `space-dialog-rail-1440.png` |
| Escape 关闭弹层 | 弹层移除，焦点回到 `[data-no996-space-switch]`（标注“默认工作区 · 切换工作空间”），侧栏仍在 rail |
| 真实点击 rail toggle 恢复 | 侧栏列宽 **280px**、`is-wide`、触发器宽 248px 且含“当前空间/默认工作区”，toggle 回到 `收起侧边栏`；截图 `sidebar-restored-1440.png` |

### 820×900（768–1024 自动 rail → 手动展开）

- 初始：frame `data-sidebar-drawer=false`、`data-sidebar-collapsed=true`，侧栏列宽 **56px**；toggle `打开侧边栏`（36×36，可命中）；SpaceSwitcher `is-rail`、触发器 38×38、label 含“默认工作区”、state `ready`；`document/body scrollWidth=820`。
- 真实点击 `[data-sidebar-toggle]`：列宽 **280px**，frame 不再 collapsed 且仍非 drawer；toggle 变 `收起侧边栏`；SpaceSwitcher `is-wide`、触发器 248px、文本含“当前空间/默认工作区”；`.no996-s3__root` 宽 **540px** 且右缘 ≤820；三 tabs 与详情/平面均无横向溢出；截图 `sidebar-expanded-820.png`。
- 再次真实点击：回到 **56px rail**，toggle `打开侧边栏`，SpaceSwitcher 触发器 38px。

### 700×900（<768 drawer 断点）

- frame `data-sidebar-drawer=true` 且 collapsed；侧栏列 `x=-280`、`visibility=hidden`、`transform=matrix(1,0,0,1,-280,0)`；隐藏的 `[data-sidebar-toggle]` 不命中；真正可见可命中的是 `[data-sidebar-opener]`：**28×28**，位于 `(12,11)`，`aria-label=打开侧边栏`，`elementFromPoint` 命中其 SVG；`document/body scrollWidth=700`；平面 tabs/detail 无横向溢出。

### 480×800 与 390×844（<560）三视图

两种宽度均真实点击三个模式 tab 逐一切换并测量；`document.documentElement.scrollWidth == body.scrollWidth == innerWidth`（480 或 390）；`[data-stage3-root]` scrollWidth==clientWidth==视口宽；`.no996-s3__stage` 宽 452px@480 / 362px@390，`right<=视口`，`scrollWidth<=clientWidth+1`。

| 检查项 | 480×800 | 390×844 |
| --- | --- | --- |
| 模式 tabs | 3 个 tab 同行 x=18–102 / 104–182.1 / 184.1–255.1，y=389.6–420.6，全在 `.no996-s3__modes` 与视口内；`role=tab`；当前选中 `tabindex=0`、其余 `-1`；真实点击三视图切换均成功 | 同行 x=18–102 / 104–182.1 / 184.1–255.1，y=436.6–467.6；同样全部可见、可点、aria/tabindex 正确 |
| 详情面板 | 宽 452px，scrollWidth 450 / client 450；h2=文案岗，已匹配成员：文案岗；定向输入框宽>100 且右缘 ≤466；无后代超右缘 | 宽 362px，scrollWidth 360 / client 360；h2/匹配文案/定向输入框同样通过；无后代超右缘 |
| 平面指挥 | 7 个岗位节点宽>0 且右缘 ≤466；平面画布 `scrollWidth<=clientWidth` | 7 节点宽>0 且右缘 ≤376；平面画布通过 |
| 3D 工位 | 画布容器/真实 canvas 宽 452 或 >200，height>180，右缘 ≤466，scrollWidth<=clientWidth；`--night=0`；截图 `narrow-480-island.png` | 画布宽 362、右缘 ≤376；截图 `narrow-390-island.png` |
| 工作群 | 成员与 feed 宽>150，右缘 ≤466，scrollWidth<=clientWidth；`.no996-collab` `data-collab-status=ready`，宽 452，scrollWidth 450，所有可见后代最大右缘 453 ≤ 466；截图 `narrow-480-group.png`、`narrow-480-group-collab.png` | `.no996-collab` ready，宽 362，scrollWidth 360，全部可见后代最大右缘 363 ≤ 390；截图 `narrow-390-group.png`、`narrow-390-group-collab.png` |

### 390×844 抽屉（<768）真实展开/弹层/收起

- 关闭态：`data-sidebar-drawer=true`、`data-sidebar-collapsed=true`；侧栏列 x=-280、visibility `hidden`；`[data-sidebar-opener]` 28×28 位于 (12,11)，label `打开侧边栏`、可命中；隐藏的 toggle/trigger 不可命中；无横向溢出；截图 `narrow-390-drawer-closed.png`。
- 真实点击 opener：frame 不再 collapsed；抽屉内容 `role=dialog aria-modal=true aria-label=导航`，矩形 `(0,0,280,844)` 完整在视口；`[data-sidebar-toggle]` 变为 `收起侧边栏`（28×28 可命中）；mask opacity=1、pointer-events=auto；焦点在抽屉内 toggle 上（`active.inDrawer=true`）；SpaceSwitcher 为 `is-wide`，触发器 248px（右缘 ≤390），文本“当前空间/默认工作区”可见可命中；截图 `narrow-390-drawer-open.png`。
- 抽屉内真实点击 SpaceSwitcher：弹层 310×258.8，位于 x=12、y=521.2，完整在 390×844；3 个按钮均完整可命中；无横向滚动；截图 `narrow-390-drawer-space-dialog.png`。
- 真实点击弹层关闭按钮：弹层消失，焦点回到 SpaceSwitcher 触发器（`aria-expanded=false`），抽屉仍保持打开。
- 真实点击抽屉内 `收起侧边栏`：frame 回到 collapsed；侧栏列回到 x=-280、hidden；mask opacity=0、pointer-events=none；焦点回到 28×28 opener（`active.isOpener=true`、label `打开侧边栏`）；截图 `narrow-390-drawer-closed-after.png`。

窄屏无失败断言；没有发现 <560 横向溢出、tabs 不可达或抽屉不可用。未伪造项：触屏真实手势、其他浏览器未验（见末节）。

## 3. 真实 WebGL context lost、restoreContext 与回收量化

环境：1440×900 浅色，浏览器真实 WebGL2（ANGLE Intel UHD D3D11，非 SwiftShader）；合成投影使 7 岗位中 2 个映射真实成员标签。全程只读探针，在页面上对现有 canvas 的真实 context 调 extension；未直接改 DOM 伪造事件。

### 真实 `loseContext()` 观察

| 项 | 实测 |
| --- | --- |
| 3D 挂载基线 | document canvas **1**；`.no996-s3-island__canvas canvas` **1**；`.home-island` **1**；标签 2（选中 `child-copy`）；canvas 属性 953×653，CSS 762×522；`gl.constructor.name=WebGL2RenderingContext`；`gl.isContextLost()=false`；`gl.getExtension('WEBGL_lose_context')` 可用；`drawingBufferWidth/Height=953/653` |
| 触发方式 | `gl.getExtension('WEBGL_lose_context').loseContext()` 真实调用返回成功 |
| 事件 | canvas 上捕获到 `webglcontextlost`：`isTrusted=true`、`bubbles=false`、`cancelable=true`、`defaultPrevented=true`（应用/Three 链路取消并要求降级），1 次 |
| DOM/画布 | document canvas **0**；island canvas **0**；`.home-island` 仍 **1**；`[data-stage3-island-fallback]` 错误降级横幅未出现（`false`）；旧 canvas `isConnected=false`；旧 `gl.isContextLost()=true` |
| 页面显示 | 静态 still 容器 `.home-island__still` 可见（hidden=false、display=block、visibility=visible、rect 762×490）；2 张 `<img>` 均为 data-URL webp（`naturalWidth=1764, naturalHeight=1134, complete=true`）；页面仍显示“品牌整案交付组”、模式 island、详情“文案岗”、标签 2 个可选；`bodyText` 无“3D 渲染不可用”错误横幅文案 |
| 页面错误 | `pageErrors=0`、`consoleErrors=0`；截图 `ctx02-island-mounted-1440.png`（丢失前）、`ctx03-context-lost-fallback-1440.png`（丢失后静态小岛） |
| 降级后交互 | 真实点击官方 `放大`：`.home-island__still` 的 transform 由 `translate(-50%, -50%) scale(1)` 变为 `scale(1.16)`；真实点击 `.home-island__tag[data-member-id="child-review"]` 详情切为“独立审核岗”，再点 `child-copy` 回“文案岗” |

**结论**：真实 `loseContext()` 被应用处理为**静态 still 降级**，不是空白 canvas；音频/动画停止但页面可用、无异常。

### `restoreContext()` 观察

- 在丢失前保留 extension 引用；丢失后直接重新 `gl.getExtension('WEBGL_lose_context')` 仍返回对象，但为准确测试保留引用调用 `window.__ctx08.ext.restoreContext()` 返回成功。
- 观察到 `webglcontextrestored`：`isTrusted=true`、1 次；旧 `gl.isContextLost()` 从 true 变回 false。
- 但：canvas 仍 **0**、旧 canvas 仍 `isConnected=false`，`.home-island__still` 仍可见（hidden=false/display block），模式仍 island、详情仍文案岗、选中标签 `child-copy`；`consoleErrors=0`、`pageErrors=0`。截图 `ctx04-after-restore-request-1440.png`（与静态降级态一致）。
- **结论**：**应用内自动重挂 WebGL / 自动恢复渲染未实现**；静态降级保持可用，没有把 recovered 事件接回渲染器。这不是“丢失后空白”缺陷，但自动恢复是明确未实现项；用户恢复路径经真实 UI 验证如下。

### 用户恢复路径（真实 UI 切视图重建）

- 真实点击 `平面指挥` 后：canvas 0、`.home-island` 0、旧 canvas 仍 detached；详情“文案岗”、选中岗位 `copywriter`、选中 tab `plane` 保持；旧 context 丢失状态仍保留在引用中。
- 真实点击 `3D 工位`：等待新 canvas 挂载后：document canvas **1**、`.home-island` **1**、标签 2（选中 `child-copy`）、**`sameCanvasAsLost=false`**（新 canvas 元素）、`glType=WebGL2RenderingContext`、`isLost=false`、drawingBuffer 953×653、CSS 尺寸 762×522、详情“文案岗”；无错误；截图 `ctx05-island-remounted-after-loss-1440.png`。**切视图重建可恢复。**

### 卸载回收量化（新 canvas 基线）

| 阶段 | canvas 数 | home-island 数 | 旧 canvas / context | 事件 / JS 堆（仅记录） |
| --- | --- | --- | --- | --- |
| 恢复后的 3D 挂载 | **1** | **1** | 新 canvas，`isLost=false`，WebGL2，drawingBuffer 953×653 | `heapSamples.beforeDispose.used=57,037,108`（卸载前紧邻采样，仅 JS 堆） |
| 真实点击 `平面指挥` 卸载 | **0** | **0** | 旧 canvas `isConnected=false`，`gl.isContextLost()=true`；记录到 **1 次** `webglcontextlost`（dispose 期间，`isTrusted=true`、`defaultPrevented=false`，因 Three 自身监听已随 dispose 移除/仅余探针 observer），`webglcontextrestored=0` | `beforeDispose.used=57,037,108` → `afterDispose.used=54,997,297`（JS 堆噪声大，非 GPU 显存量化） |
| 再真实点击 `3D 工位` 重挂 | **1** | **1** | 全新 canvas（`sameCanvasAsOld=false`、`isLost=false`、WebGL2、drawingBuffer 953×653）；标签 2、选中 `child-copy`、详情文案岗 | `afterRemount.used=56,698,435`（again 仅 JS 堆） |

- `performance.memory`（Chrome `--enable-precise-memory-info`）全部采样：plane 基线 53,693,266；挂载 56,535,805；丢失后 58,318,636；restore 后 58,396,168；丢失后重挂 56,639,115；卸载前 57,037,108；卸载后 54,997,297；再挂载 56,698,435（bytes，`usedJSHeapSize`）。**JS 堆值波动明显，且非 GPU/显存统计；不能用它宣称显存已回收**，只能作为观察记录。
- 真实可量化结论：canvas 数 0→1→0→1→0→1；旧 canvas 被移除；dispose 触发 context lost 事件 1 次；重建后新 context `isLost=false`；shape/detail/selection 保持；GPU 显存实际释放量与多浏览器 GPU 兼容性未验。
- 证据截图：`ctx01-plane-baseline-1440.png`、`ctx02-island-mounted-1440.png`、`ctx03-context-lost-fallback-1440.png`、`ctx04-after-restore-request-1440.png`、`ctx05-island-remounted-after-loss-1440.png`、`ctx06-island-remounted-after-dispose-1440.png`、`ctx07-plane-after-island-unmount-1440.png`。

## 4. 证据清单（`.verify/phase3/theme08/`）

- 数据：`summary.json`（`ok:false`、285 断言、3 失败、36 截图、全部 themeStates/styleSnapshots/sidebarAndNarrow/contextLost/resourceRelease/heapSamples/pageErrors/consoleErrors/badResponses/externalRequests/logs）
- 日志：`e2e-theme08.log`（最终运行完整输出）
- 主题（13 张）：`theme00-light-{plane,island,group}-1440.png`、`theme01-settings-dark-1440.png`、`theme02-dark-{plane,island,group}-1440.png`、`theme03-dark-reloaded-1440.png`、`theme04-settings-light-1440.png`、`theme05-light-{plane,island,group}-1440.png`、`theme06-follow-system-dark-1440.png`
- 侧栏（4 张）：`sidebar-rail-1440.png`、`space-dialog-rail-1440.png`、`sidebar-restored-1440.png`、`sidebar-expanded-820.png`
- 窄屏（12 张）：`narrow-480-{plane,island,group,group-collab}.png`、`narrow-390-{plane,island,group,group-collab}.png`、`narrow-390-drawer-{closed,open,space-dialog,closed-after}.png`
- WebGL（7 张）：`ctx01-plane-baseline-1440.png`、`ctx02-island-mounted-1440.png`、`ctx03-context-lost-fallback-1440.png`、`ctx04-after-restore-request-1440.png`、`ctx05-island-remounted-after-loss-1440.png`、`ctx06-island-remounted-after-dispose-1440.png`、`ctx07-plane-after-island-unmount-1440.png`

`.verify/` 为未跟踪证据，按规则不提交；未 commit/push。

## 5. 未验项与局限

1. **仅 Chrome HeadlessChrome 158 + Windows Intel ANGLE/UHD D3D11 WebGL2**；未验 Firefox/Safari/Edge、其他 GPU/驱动、SwiftShader 纯软件路径、真实硬件加速开关差异。
2. **真实触屏/手机**未验；480/390 仅为 Chromium 视口模拟；未验触屏手势、软键盘、`dvh`/地址栏收缩等。
3. **真实 Agent Teams / 真实模型 / 真实凭据 / 外网**均未使用；三视图成员/任务来自 `page.route` 合成官方投影，仅证明真实客户端接线、DOM、CSS 与交互；9 步真实数据链路由原专项负责。合成投影触发 1 条 `initial Session restoration failed: unreachable variant...` console warning（非 error；`pageErrors/consoleErrors` 为空），不影响本轮主题/布局/WebGL 断言，但真实官方 schema 完备性未验。
4. **主题**：未测与 `跟随系统` 同步的真实 OS 设置变更（仅 Playwright `emulateMedia` 模拟系统深浅切换，真实点击在官方按钮）；未测主题切换瞬间动画、跨标签页同步（本轮跨 reload 持久化已测）；未测高对比度/强制颜色/缩放级字号；对比度为计算样式合成，未像素采样渐变/阴影/禁用态 opacity/悬停态（例如暗色主按钮 hover `#FFA66E` 白字对比更低，未列为断言；修复时应一并考虑）。
5. **暗色主按钮缺陷**：直接测量的是顶部主操作按钮（三视图各 1 条失败）；同 CSS 规则的其他 `.no996-s3__btn--primary`（详情“打开与文案岗的原生对话”、定向发送、协作面板主按钮等）未逐一列入对比度断言，建议下轮一并复测；本轮未改生产代码。
6. **WebGL**：`restoreContext()` 后自动重挂未实现（静态降级而非空白）；`performance.memory` 仅 JS 堆，不能代表 GPU/显存释放；未测长时间运行显存增长、上下文反复丢失、驱动崩溃/真实 GPU reset、多标签 GPU 资源、WebGL1-only 环境（本机官方路径固定 WebGL2）；未验 Safari/Firefox 的 `WEBGL_lose_context` 差异。
7. **键盘**：146 行侧栏 rail 弹层 Escape 焦点返回、390 drawer 内关闭弹层焦点返回与关闭抽屉焦点返回已测；未系统性遍历全部 tab 键顺序、屏幕阅读器读屏播报、设置弹层内键盘主题切换（官方控件为原生 button，语义已记录但未做完整 a11y 审计）。

## 6. 给 lead 的下轮建议

1. **修复真实暗色对比度缺陷**：调整 `plugins/workbench-brand/src/client/stage3/stage3.css` 暗色主按钮规则（去掉 239 行对 `.no996-s3__btn--primary` 的 `color:#fff` 覆盖，保留 228 行 `#23140c`，或改深底），重建品牌客户端后复跑本探针，预期 285/285；同时把 visual08 的暗色入口改为真实官方设置点击或使用官方暗色变量，避免再次被“手动加属性但品牌变量仍是浅色”掩盖。
2. 可选增强：若希望 WebGL context 在 `restoreContext()` 后自动恢复，需在首版小岛监听 `webglcontextrestored` 并重建 renderer/canvas（当前静态降级可用、切视图可恢复）；不修也可作为已知限制记录。
3. 将 `e2e-theme08.mjs` 纳入 08 视觉/主题回归基线；修复后把 `.verify/phase3/theme08/` 失败基线替换为绿灯运行证据并同步报告。
