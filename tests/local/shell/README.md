# D06 本地工作台壳层 · 交接说明

范围（D06 + U0）：`src/local/`、`src/local/ui-reference/`、`src/app/WorkbenchFrame.tsx`、`src/app/WorkbenchLayout.tsx`、`src/app/navigation.ts`、
`src/features/home/TeamHome.tsx`、`src/features/home/TeamShortcuts.tsx`、
`src/i18n/locales/{zh-CN,en-US}/workbench.json`、`tests/local/shell/`。
U0 的五页底座接口、样例与 U1–U5 协作约定见 `src/local/ui-reference/README.md`；测试见 `ui-reference.test.ts`。

## 入口与装配

- D07 的 `local.html` → `src/local/main.tsx`（`createRoot(#root)`；加载 i18n、字体、`index.css`）。
- `src/local/LocalWorkbench.tsx`：
  - `BrowserRouter` **不设 basename**（现有导航与 `workbench-surface.ts` 都以完整的
    `/workbench/<page>` 路径编写；Vite `base: '/workbench/'` 只影响 `assetUrl` 的静态资源地址）。
  - `ZoomProvider` → `ThemeProvider timed` → `TooltipProvider` → `LocalAssistantProvider`
    → 路由 + 唯一 `<LocalAssistantPanel />` + `InkCapsuleToaster`。
  - **不挂**旧登录、账号、任务、公告 Provider；不伪造登录。
- 路由开放既有团队演示页：`/workbench/control|team|memory|knowledge|projects`，以及 U0 的第二批五页 UI 参考：
  `/workbench/product-hub|product-images|template-posters|poster-remake|detail-page`。
  `/`、`/workbench`、`/local.html`、`/workbench/local.html` 回到 `/workbench/control`；
  其他路径给出本地说明并返回总控台（不猜测业务页）。账号、会员与未迁入业务页仍不出现；五页已由 `LocalWorkbench` 懒加载各自的真实 UI 参考组件，`PageStubs.tsx` 仅保留作共同样例的静态参考页。

## 对外导出

`src/app/WorkbenchFrame.tsx`

- `default WorkbenchFrame`：props `{ sidebar, nav: { team, full, shortcuts?, notice? },
  topbarLeading?, topbarActions?, sidebarFooter?, overlays?, homePath?, children }`。
- `useWorkbenchSidebarState(): WorkbenchSidebarController`：侧栏宽度/图标轨/拖拽/移动端抽屉/Escape。
- `WorkbenchConfigurationMenu({ allowAutoTheme? })`：语言/主题/缩放（只依赖 Theme/ Zoom/ i18n）。
- `Brand`（新增可选 `homePath`）。

`src/local/shell-model.ts`（纯逻辑，Node 可直接测）

- `LOCAL_TEAM_PAGES`、`LOCAL_HOME_PATH`、`localTeamPath(page)`、`resolveLocalPath(pathname)`。
- `planCompose({ text, chatting, assistantEnabled, assistantOpen })`：
  `ignore | assistant-open | handoff{draft} | demo-chat{text} | demo-plan`。

`src/features/home/TeamHome.tsx`（只新增，不改旧调用）

- props 新增可选 `onOpenAssistant?: (draft?: string) => void`、`assistantOpen?: boolean`。
- 只有本地壳传入这两个 prop：普通工作安排的提交变成 `handoff` 草稿，不自动发送；
  面板打开时草稿区的“发送/带入对话”入口换成只读提示，不重复提交；
  关闭面板后焦点回到原草稿输入框；空白输入和无此 prop 的旧入口行为不变。
- “团队沟通”里的群聊/@成员仍只是页面内演示消息；占位与 @ 面板在本地模式明确写“演示/仅本地预览”。

`src/features/home/TeamShortcuts.tsx`

- 新增 `localDemo?: boolean`：本地壳传 `true`，只列出团队演示页；固定项/检查表仍用
  `team-demo:pins`、`team-demo:checklists`，并注明“只保存在当前浏览器，不会创建真实任务”。

## D05 契约（已与 assistant-ui 冻结）

- `import { LocalAssistantProvider, LocalAssistantPanel, openAssistant, useAssistantPanelOpen }
  from '@/features/ai-assistant'`
- `<LocalAssistantPanel />`（默认 `launcher`）只挂一次：关闭时由它自己提供右下角唯一入口；
  本地壳不再画第二个 AI 按钮。
- 草稿：`openAssistant({ draft })`，只写入输入框建议，不自动发送；空串不覆盖已有草稿，
  所以 TeamHome 只在非空时调用。
- 开合：`useAssistantPanelOpen()` 订阅 `state.panelOpen`，用于收起 TeamHome 的重复入口。
- 关面板（X/Escape/面板内关闭）只隐藏，不取消轮次、不丢草稿；壳层不调用停止。

## 保留的旧路径（D08 对照）

- `src/main.tsx`、`src/App.tsx`：仍走 `AuthProvider` → `WorkbenchTaskProvider` → `WorkbenchLayout onExit={handleLogout}`；
  `dev:team` / `team-demo` 的 `localPreview` 分支未改。
- `src/app/WorkbenchLayout.tsx`：默认导出与 `onExit` 调用形式不变；登录、任务、公告、账号菜单、
  video-factory 自动收窄侧栏等状态/副作用仍在旧布局；只是把展示骨架委托给 `WorkbenchFrame`。
- `src/app/navigation.ts`：`showTeamPages = import.meta.env.DEV || import.meta.env.MODE === 'team-demo'` 原样；
  新增 `localWorkbenchNavigation = teamNavigation`，仅供本地壳显式使用。
- `src/features/home/*` 业务内容、`team-home.css`、演示数据与 3D 海岛/平面指挥/团队沟通均未重写。
- 旧版继续通过 `src/App.tsx` 的 `WorkbenchOutlet` 渲染；本地壳复用同一 `WorkbenchOutlet`，
  团队页共享 `team-workspace` 过渡键。

## 最小视觉回归清单（需 D08 在真实构建后走查）

1. `dev:team` 旧壳：登录/team-demo 进入 `/workbench/control`；顶栏公告、任务中心、账号菜单、workspace 菜单
   与侧栏折叠/拖拽/移动端抽屉和改动前一致；切换 `/workbench/video-factory` 自动收为图标轨，离开恢复。
2. 旧壳：侧栏团队导航、完整业务分组、桌面端专属组、TeamShortcuts（添加固定项/检查表/编辑）可用；
   公告弹窗自动打开/已读；退出登录仍回到 `/login`。
3. 本地壳 `/workbench/control`：无旧登录拦截；顶栏只有“本地工作台 · 演示”徽标 + 配置菜单（语言/自动/浅/深/缩放）；
   侧栏是团队五页 + “内容创作”分组的五个 UI 参考入口 + 演示快捷项 + “本地运行 · 仅展示演示数据”说明；不出现账号/会员/未迁入业务页入口。
4. 本地壳：底部输入文字并点“带入对话”→ 右侧 D05 面板打开、输入框有同一段草稿且**未发送**；
   面板打开时底部发送按钮消失、显示“AI 对话已打开，请在右侧继续”；关闭面板后焦点回到草稿输入框。
5. 本地壳：切到“团队沟通”标签，群聊/@成员仍只在页面内出现演示消息，placeholder 写明“仅本地预览”；
   检查表/@/演示方案弹窗仍注明演示，不发起真实请求。
6. 宽/窄屏（<=760px 顶栏徽标只剩圆点、<=560px 隐藏面板打开提示）、浅/深/自动主题、80–125% 缩放、
   键盘 Tab/Escape、侧栏图标轨/隐藏/移动端抽屉：无横向溢出，D05 右下角入口与居中 `.th-notice` 不遮挡。
7. 本地直接刷新 `/workbench/{control,team,memory,knowledge,projects}`、`/workbench/`、
   `/workbench/local.html` 与未知路径的表现；URL 中 `#bootstrap=` 由 D05 读取，壳层不处理、不重发。
8. 未配置订阅 / 服务离线时本地壳与五个演示页仍可看；只有 D05 面板显示状态，不出现假聊天/假 Key 输入。

## 已执行验证（本卡）

- 本地 Node 测试：`shell.test.ts` + `ui-reference.test.ts` 共 27 项（U0 增加五页路由顺序/图标/i18n、共享样例完整性、20 张本地 SVG
  的安全性、预览提示中英文与动作表、目录零网络/零旧服务边界）；命令
  `node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/shell/shell.test.ts tests/local/shell/ui-reference.test.ts`。
- 20 张生成的 SVG 已用 PowerShell `[xml]` 全部解析通过（不是仅字符串检查）。
- 类型检查：`node_modules/node/bin/node.exe node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --pretty false`
  退出码 0（不写 `tsc -b` 共享缓存）；D05 落盘后与 `@/features/ai-assistant` 的冻结契约已对齐并通过，U0 后复跑仍为 0。
- 旧 `test:team`（`demo.test.mjs`、`board/model.test.mjs`）经项目内 Node 跑 12/12 通过。
- U0 未执行：真实浏览器截图/走查（五页占位只验证静态类型、路由表与样例生成）；`build:team`/`build:local` 全量构建由 D08/负责人跑。
- 待主控/U6：`src/app/workbench-surface.ts` 的 `WORKBENCH_SURFACE_BY_SEGMENT` 尚未包含五个新分段（不在 U0 白名单）；本地壳因此把五页放在默认
  `.wb-page-area__scroll`（padding 32/36/48）内的 `.lw-reference-page` 包装器里，不依赖 tool-page 类。若 U6 之后补 surface 映射，请同步复测五页布局。
