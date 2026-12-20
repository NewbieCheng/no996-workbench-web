# 第 08 步真实浏览器验收｜三视图视觉、浅深主题、窄屏、键盘、侧栏、减少动效与资源释放

日期：2026-12-19（分支 `feat/desktop-plugin`，未 commit/push）。本轮新增探针与报告，只修改 `stage3.css`、`space-switcher.css` 两个 CSS 文件（暗色可读性与 820 平面网格）；3D 小岛样式注入缺口由 lead 在 `Stage3Island.tsx` 修复。未改 `tests/local/workbench-app/e2e-spaces.mjs`，未改 TSX/TS/API/index/package/adapter，未改 `island.css`/`island` 首版文件。

## 结论（真实执行）

| 项 | 结果 |
| --- | --- |
| 新视觉探针 `tests/local/workbench-stage3/e2e-visual08.mjs` | **ALL_OK，296 assertions / 0 fail**，`pageErrors=[]`、`badResponses=[]`、`consoleErrors=[]` |
| 截图 | **23 张**，均在 `.verify/phase3/visual08/` |
| 构建产物 | `plugins/workbench-brand/lib/client.js` 2,868,715 B，2026-12-19 21:13:46 重建（含 lead 的 `Stage3Island` CSS 注入与本次两 CSS 修复） |
| 现有 `e2e-spaces.mjs` 回归（只读运行） | 原脚本在本轮环境于第 38 条后 `page.goto(service.controlUrl)` 收到控制面原始 HTTP 400（2/2 次）；**scratch 副本仅加一次重试即 50/50 ALL_OK**。该 400 与本轮 CSS 无关，属控制面/测试时序问题，见“回归与遗留”。 |

命令：

```powershell
node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/e2e-visual08.mjs
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-app/e2e-spaces.mjs   # 只读回归，未修改该文件
```

证据：`.verify/phase3/visual08/summary.json`、`.verify/phase3/visual08.log`、`.verify/phase3/visual08/` 截图；修复前对照在 `.verify/phase3/visual08-recon/shots/`（探针过程证据，非交付截图）。

## 环境与数据真实性

- `startWorkbenchService` 启动真实生产装配：临时 dataRoot（系统 temp 下 `mkdtemp`，非真实用户数据）、`port: 0`、随机一次性 bootstrap code、`autoEnter: true`。进入的是默认空间真实官方 DSH Web Host，品牌/记忆/知识库/业务/团队预设 5 个插件真实登记；未使用真实凭据或真实模型。
- Playwright 启动 Headless Google Chrome 158；页面实际 `WEBGL_debug_renderer_info`：`Google Inc. (Intel)` / `ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)` / WebGL 2.0。**本次是真实 WebGL2 画布渲染（Intel UHD / D3D11 路径），不是静态图，也不是 SwiftShader 软件渲染声明；未在其他 GPU 或纯软件路径复测。**
- **合成投影声明**：三视图中的成员/任务来自探针通过 `page.route('**/api/session/projections')` 注入的**合成官方 RPC 响应**，不是真实 Agent Teams 运行数据，不冒充真实团队。合成内容：3 个任务（`in_progress`/`completed`/`pending`）、3 个 `subagentCatalog`（`child-copy` 文案岗、`child-review` 独立审核岗、`child-extra` 小王）、子会话 `agentPreset` 分别映射 `no996-brand-copywriter`、`no996-brand-independent-reviewer`、未知值；按真实官方响应信封 `type:'server-response'` 返回。断言覆盖真实客户端接线、DOM、布局与 CSS；真实浏览器内 Agent Teams 团队/派发仍属未验。
- 架构采用走真实 UI：换架构 → 品牌整案交付组 → 采用并生成岗位预设；随后读取真实 `/local/v1/stage3/state` 验证 `adoptedTemplateId=brand-delivery`、7 个 presetId 持久化。未发送任何真实模型请求。
- 暗色主题用官方暗色属性 `document.body.setAttribute('data-ds-dark-theme','')` 切换；未在官方设置页逐一点击主题。浅色/暗色对比为脚本按元素实际 `color` 与祖先合成后的不透明 `backgroundColor` 计算 WCAG 对比度；背景渐变/阴影未像素采样。

## 四组合 × 三视图验收

视口 1440×900 与 820×900；每个视口跑 light、dark 两遍，每遍依次进入 `plane`、`island`、`group`，各 6 个字面截图名 `{view}-{theme}-{width}.png`（另含细节/画布补充图）。

| 维度 | 1440 light / dark | 820 light / dark | 结果 |
| --- | --- | --- | --- |
| 文档/根横向溢出 | `scrollWidth<=innerWidth+1`，body 同；`.no996-s3` 根 `scrollWidth<=clientWidth+1` | 同左（820 时官方侧栏自动收为 56px rail，品牌根宽 764px、右缘 820） | 全部通过 |
| 模式 tabs | 3 个 tab 同行、不换行、互不重叠、不与主会话条重叠、全部在视口内；`role=tab`，选中项 `tabindex=0` 其余 `-1` | 同左（tabs 宽 84/78.1/71px，同一 y 约 291.7） | 全部通过 |
| 平面指挥 | 7 个岗位节点可逐个滚动到视口内、中心命中测试为节点本身、无遮挡；选中唯一（文案岗）；共享任务板可见，3 张合成任务卡可达，未映射成员“小王”提示显示 | 同左；修复后 820 网格 2 列 4 行紧凑排列，7 节点均可见，任务板进入首屏 | 全部通过 |
| 3D 工位 | 1 个真实 WebGL canvas + 1 个 `.home-island`，无 fallback；canvas 与首版 `.home-island` 同容器重合（误差 ≤2px），尺寸远大于 0；2 个真实成员名牌 + 5 个空席，选中名牌 `child-copy` `aria-pressed=true`，名牌在画布内、视口内且可命中；`--night=0`（浅）/`1`（暗） | 同左；820 下 canvas 约 762×522（填充容器），截图完整展示小岛与两个成员名牌；暗色为夜景材质/月亮/星空 | 全部通过 |
| 工作群 | 7 个岗位 chip，选中 `copywriter`；收件人条 `文案岗（成员 文案岗）`；3 条合成交接卡可达；末尾提示为只读投影、无伪造聊天；无横向裁剪 | 同左；成员区在窄屏换行为多列 chip，仍无横向溢出 | 全部通过 |
| 详情面板 | 与各视图共享选中：标题“文案岗”、“已匹配成员：文案岗”；无横向溢出；标题、操作按钮、定向 textarea 均可分别滚动入视口；长内容垂直滚动而非裁切 | 同左；820 详情位于舞台下方单列，可滚动到标题/按钮/textarea；截图见 `*-820-detail.png` | 全部通过 |
| 暗色可读性 | 根 `rgb(21,21,23)`、卡片/详情 `rgb(35,35,36)`；全部探测文本对比度 ≥**4.9**（最低为主按钮白字/橙底）；相对浅色背景/文字颜色均发生变化 | 同左；全部探测文本对比度 ≥**4.9** | 全部通过 |
| 浅色可读性 | 主文本均 ≥4.5；最低记录为辅助小字 3.51（定向说明）/3.32（选中成员状态小字），阈值按 secondary/muted 3.2/3.0 断言 | 同左 | 全部通过 |

每遍三视图后的计算样式汇总（`summary.json > styleSummary`）：

- 暗色平面/3D/工作群、1440 与 820 最低对比度均为 **4.9**；根/卡片/详情背景分别 `rgb(21,21,23)` / `rgb(35,35,36)` / `rgb(35,35,36)`；选中成员 chip 背景 `rgb(67,42,32)`（浅色为 `rgb(250,240,236)`），不再是浅底白字。
- 暗色 3D `--night=1`，浅色 `--night=0`；3D 首版 CSS 特效在画布周边生效（天空/星点/太阳/月牙/名牌定位/选中描边），截图 `island-light-1440-canvas.png`、`island-dark-1440-canvas.png`、`island-dark-820.png`。
- 暗色下 `mode.is-active` 文字 `rgb(255,179,138)`（浅底修正前品牌橙在暗底对比偏低）；主按钮为白字橙底；选中 chip、头像、岗位“对话”按钮、`__ok`/`__warn` 均改为暗色专用配色；SpaceSwitcher 暗色 error/hover 同步修正。

## 发现并修复的问题

1. **3D 首版样式未进入产物（TSX 层，lead 修复）**
   - 修复前真实探针：`Stage3Island.tsx` 只 `import islandCss` 未使用；构建产物中无 `.home-island > canvas`、`.home-island__tag` 定位等规则。canvas 以绘制缓冲自然尺寸 953×653 溢出色块，被 `.no996-s3-island__canvas` 裁剪，名牌全部落在裁切线以下不可见，天空/太阳/月相/名牌样式缺失。证据：`.verify/phase3/visual08-recon/shots/1440-light-island.png` 与 `.verify/lead-p1/e2e-spaces/01c-stage3-island.png` 对照；当时 DOM 计数仍为 7 个名牌，旧 E2E 只数 DOM 计数所以未发现。
   - 修复：lead 在 `Stage3Island.tsx` 挂载时注入 `<style data-no996-brand-island>`、卸载移除；本次最终产物含该规则。修复后本探针断言 canvas/home 与容器重合 ±2px、名牌可见可命中，浅/暗日夜景截图正常。本轮我未改 TSX，也未将 `island.css` 复制进 `stage3.css`。
2. **暗色主题真实可读性缺陷（`stage3.css` / `space-switcher.css`）**
   - 修复前：`group-dark-1440.png` 类场景中选中 `.no996-s3-memberChip.is-selected` 背景为 `rgb(250,240,236)` 浅底，文字继承 `rgb(249,250,251)`，接近白底白字；`.no996-s3-node__avatar`/详情头像/岗位“对话”按钮仍用与 `#fff` 混色的浅底；暗色主按钮文字 `#23140c` 配品牌橙底对比约 3.55；品牌橙前缀/激活 tab/#c44812 在暗底约 3.1–3.7；`__ok` `#12603e`（约 2.6）、`__warn` `#9a5a00`（约 3.3）在暗底不可读。证据：`.verify/phase3/visual08-recon/output.txt` 的 `STYLES_DARK` 记录与 `.verify/phase3/visual08-recon/shots/1440-dark-group.png`。
   - 修复：在 `stage3.css` 暗色段追加高对比浅橙品牌字（`#ffb38a`）、白字主按钮、暗底绿/琥珀状态字、深暖色头像/选中 chip/对话按钮、暗色回执/错误、fallback 席位小字；`space-switcher.css` 补暗色 error 文本与 hover 边框。修复后四组合三视图全部暗色探测项对比度 ≥4.9；截图 `group-dark-1440.png`、`group-dark-820.png`、`plane-dark-820.png` 等。
3. **820px 平面网格行被行内 minHeight 拉伸（`stage3.css`）**
   - 修复前：窄屏媒体查询 `.no996-s3-plane__canvas { min-height: 0 }` 被 TSX 行内 `style.minHeight` 覆盖；桌面绝对定位用的最小高度保留在 2 列 grid 上，自动行被拉伸，节点之间出现大片空带（`.verify/phase3/visual08-recon/shots/820-light-plane.png`、`820-dark-plane.png`）。
   - 修复：`@media (max-width:860px)` 中改为 `.no996-s3-plane__canvas { min-height: 0 !important; align-content: start; }`。修复并重建后 820 网格紧凑，7 节点与共享任务板首屏可达；截图 `plane-light-820.png`、`plane-dark-820.png` 已更新。

未发现需要 CSS 修复的其它项：1440/820 四组合模式 tabs 均未换行/遮挡；详情面板无横向溢出（高度超过视口时由页面滚动承载，标题/按钮/textarea 分别可滚动到视口内）；工作群成员/任务卡无横向裁剪。

## 侧栏收起/恢复（官方真实 DOM 点击）

官方头控件 `[data-sidebar-toggle]`：

| 状态 | 实测 |
| --- | --- |
| 1440 浅色初始宽栏 | 侧栏宽 280px；toggle `aria-label=收起侧边栏`；SpaceSwitcher class 含 `is-wide`，触发器 248×43.78px，`aria-label=默认工作区 · 切换工作空间`，文本含“当前空间/默认工作区”，`state=ready` |
| 真实点击 toggle 收起 | 等待 600ms 后侧栏宽 56px、`data-sidebar-collapsed=true`；toggle `aria-label=打开侧边栏` 且**焦点留在 toggle**；SpaceSwitcher class 含 `is-rail`，触发器 38×38px，`aria-label=默认工作区 · 切换工作空间`，文本为空（纯图标）、仍可打开；截图 `sidebar-rail-1440-light.png` |
| 键盘恢复 | 在仍聚焦的 toggle 上按 `Enter`：恢复宽 280px、`is-wide`、显示“当前空间 默认工作区”，焦点仍在 toggle |
| 收起态空间对话框 | 点击 38px 触发器打开 dialog：含“当前后台空间/默认工作区”，在视口内；`Escape` 关闭并把焦点返回触发器；截图 `space-dialog-rail-1440-light.png` |
| 820 窄屏 | 官方侧栏自动为 56px rail（`toggle=打开侧边栏`），SpaceSwitcher `is-rail` 38×38、可访问名称含“默认工作区/切换”；暗色下对话框仍完整在 820×900 内且为暗色表面；`Escape` 关焦点返回触发器；截图 `space-dialog-rail-820-dark.png`（820 未手动展开窄屏侧栏，避免干扰主体宽度测量） |

## 减少动效

- `page.emulateMedia({ reducedMotion: 'reduce' })` 后 `matchMedia('(prefers-reduced-motion: reduce)').matches=true`。
- 计算样式（毫秒）：`.no996-s3` 根、`.no996-s3__btn`、`.no996-s3__btn--primary`、`.no996-s3__mode`、`.no996-s3-node__main`、`.no996-s3__link`、`.no996-s3__select`、`.no996-space-switcher__trigger` 的 `transition-duration`/`animation-duration` 最大均为 **0.00001s（0.01ms）或 0s**，满足 ≤0.01s（全为 `!important` 减少动效规则覆盖）。
- 首版小岛：被测 `.home-island__tag` 的 transition 0.00001s、animation 0s；在缩放入口触发一次真实 invalidate 后，用 `requestAnimationFrame` 包装计数 700ms：reduce 稳态新增回调 **0**，恢复 `no-preference` 后同窗口新增 **101**，说明首版 JS 渲染循环自行在 reduce 下停止、正常模式恢复。未改首版/TSX 源码；只在 1440 浅色跑了一次。

## 资源释放 / 重挂载 / 契约

选中保持文案岗（`copywriter`）、详情始终“文案岗”，全程零真实发送：

| 步骤 | `home-island` 数 | canvas 数 | 选中岗位/详情/激活 tab |
| --- | --- | --- | --- |
| 平面基线 | 0 | 0 | `copywriter` / 文案岗 / `plane` |
| 切到 3D（等 canvas） | 1 | 1（选中名牌 `child-copy`） | `copywriter` / 文案岗 / `island` |
| 切回平面（等待卸载） | **0** | **0** | `copywriter` / 文案岗 / `plane` |
| 再切工作群 | 0 | 0（收件人 `copywriter`） | `copywriter` / 文案岗 / `group` |
| 再切回 3D | 1 | 1（2 个成员名牌，选中 `child-copy`） | `copywriter` / 文案岗 / `island` |

- 卸载前在 canvas 上挂真实 `webglcontextlost` 监听，切回平面后记录到 **1 次**事件（`forceContextLoss()` 路径），并 DOM 移除 canvas/`.home-island`；再切回 3D 能重新渲染，截图 `island-rebuilt-1440-light.png`。
- 观察记录：WebGL GPU 显存实际释放量、真实上下文丢失后的自动恢复未量化/未强制触发；仅断言 React DOM 卸载、重建与 dispose 事件观察，不冒充显存回收验收。

## 键盘与焦点（4 组合均逐项执行）

- 1440×900 与 820×900 × 浅/暗共 4 遍：从 `group` 聚焦后按 `ArrowRight` 环绕到 `plane`；再按 `ArrowRight` 切 `island`、`group`；`Home` 回 `plane`、`End` 到 `group`。每步断言 `aria-selected=true`、激活 tab `tabIndex=0`、其余 `-1`、真实焦点跟随、页面 `data-stage3-mode` 同步。键盘焦点下激活 tab 计算 outline 为 `solid 2px rgb(196,72,18)`。
- 用键盘 `Enter` 在聚焦的“换架构”按钮上打开/关闭 5 张架构卡预览（`aria-expanded` true/false，卡片 5→0）。
- 定向 `textarea[data-stage3-targeted-input]` 可聚焦且滚动入视口，真实键入 `visual08-keyboard-input` 后 value 一致，随后清空、未点发送、未伪造回执。

## 截图清单（`.verify/phase3/visual08/`）

三视图四组合（主截图，页面回到顶部）：

- `plane-light-1440.png`、`plane-dark-1440.png`、`island-light-1440.png`、`island-dark-1440.png`、`group-light-1440.png`、`group-dark-1440.png`
- `plane-light-820.png`、`plane-dark-820.png`、`island-light-820.png`、`island-dark-820.png`、`group-light-820.png`、`group-dark-820.png`

补充证据：

- 1440 3D 完整画布：`island-light-1440-canvas.png`、`island-dark-1440-canvas.png`
- 820 详情/暗色明细：`plane-light-820-detail.png`、`plane-dark-820-detail.png`、`island-dark-820-detail.png`、`group-dark-820-detail.png`
- 侧栏与空间对话框：`sidebar-wide-1440-light.png`、`sidebar-rail-1440-light.png`、`space-dialog-rail-1440-light.png`、`space-dialog-rail-820-dark.png`
- 资源重建：`island-rebuilt-1440-light.png`

## 回归与遗留（未验 / 下一轮建议）

1. **现有 `e2e-spaces.mjs` 回归失败点（与本轮 CSS 无关，需 lead 侧处理）**：只读运行 2 次都在 38 条断言通过后，`page.goto(service.controlUrl)` 收到控制面原始 `HTTP 400`（响应头 `connection: close`、`content-length: 0`，正文为空），Chrome 显示内置 400 错误页；此前的 3D/暗色/窄屏/合成投影/定向回执/业务 200/记忆写入断言均通过。scratch 副本加导航响应日志确认 400 来自 Node `clientError` 原始响应；同一份测试只在首次 `goto(controlUrl)` 捕获后等待 700ms 重试一次，后续全部通过：**50/50 assertions，`pageErrors=[]`**（仅记录那次 400）。最小“bootstrap→Host→control→Host→reload→control”探针无法复现，实际触发条件与新 E2E 在记忆步骤前的控制页回访/多标签时序相关。建议控制面 `server.on('clientError')` 对半关闭/ECONNRESET socket 只 destroy 而不写 HTTP 400，或检查 Chrome 复用 keep-alive 连接时被原始 400 污染；修后重跑官方 `e2e-spaces.mjs`。证据：`.verify/phase3/visual08-e2e-spaces.log`、`.verify/phase3/visual08-recon/e2e-retry.log`。
2. **未验项**：真实团队（非合成投影）在浏览器中的三视图成员/任务状态；官方设置页点击切换主题（本轮用官方暗色属性）；官方侧栏 820 手动展开 `narrowExpanded`、拖拽改宽、<560px 手机宽度；真实 WebGL context lost 恢复与 GPU 显存回收量化；交接动效由真实任务事件驱动；真实硬件/多 GPU 兼容性与触屏；真实模型费用/派发/审核回环仍属 06/07/09 后续。并发落地的“模型与订阅”只读面板出现在截图里，未由本探针验证其 09 数据正确性。
3. **建议**：把 `e2e-visual08.mjs` 作为 08 视觉回归基线（纯临时数据根、独立截图目录、不与 e2e-spaces 证据目录冲突）；后续若引入官方主题切换或 Electron 壳，可复用本探针的对比度/窄屏/节流/侧栏断言并补官方入口路径。`.verify/` 均为未跟踪证据，不提交。
