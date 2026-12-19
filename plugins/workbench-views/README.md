# @no996/workbench-views

不加班 AI 工作台 V3.0 的官方 DSH Web 静态 Client 插件：把现有 **42 个业务预览视图 + 1 个开发索引（共 43 个）** 原样迁入官方主面板，通过官方 sidebar / main 插槽装配，不重建页面、不新建 React 根、不使用 iframe、不修改官方聊天或会话状态。

> 所有页面仍是 **离线 UI 预览（未接线）**：不连接模型或执行服务、不提交任务、不写库、不发布。壳层与各页保留「UI 预览 · 布局」「离线预览 · 未连接执行服务」「设计预览 · 纯离线 · 不创建会话、不发送任务、不写入真实数据」等可见标识；所有按钮只演示页内状态或保留本地草稿。

## 包结构

```
plugins/workbench-views/
├─ package.json                 # @no996/workbench-views, dsh.manifestVersion=1
├─ cordis.patch.yml             # 唯一 insert 行：id=no996-workbench-views, name=@no996/workbench-views
├─ src/index.js                 # Host 极简 ESM：无路由、无服务、无监听、无副作用
├─ src/client/
│  ├─ index.tsx                 # Client 入口：插槽注册、样式注入/释放、portal 保活
│  ├─ registry-shim.ts          # 同源注册：导入现有 6 个 register.tsx
│  ├─ router-shim.tsx           # 内存路由（替代 Vite/react-router 路由上下文）
│  ├─ theme-shim.ts             # 主题桥接：读写官方 ctx.theme，不存第二份偏好
│  ├─ bridge.css                # 已显式限域的令牌桥接与插件自有类
│  └─ virtual.d.ts              # 构建期虚拟模块类型
├─ scripts/build-client.mjs     # esbuild + PostCSS 构建脚本
├─ tsconfig.json                # 仅检查本插件 Client 源码
└─ lib/client.js                # 构建产物（提交/分发用）
```

## 构建

要求：Node 24.x（与仓库一致），构建期使用仓库根 `node_modules` 中的 `esbuild@0.25.12` 与 `postcss@8.5.29`。

```sh
cd plugins/workbench-views
node scripts/build-client.mjs
# 或 npm run build / npm run build:client
```

产物固定为 `lib/client.js`，可按以下方式自检：

```sh
node -e "const s=require('fs').readFileSync('lib/client.js','utf8'); if(!s.startsWith('window.__ModuleLoader__.load')) throw new Error('bad wrapper')"
node node_modules/typescript/bin/tsc -p plugins/workbench-views/tsconfig.json --noEmit
```

构建做了这些事：

- **CJS 包装**：输出 `window.__ModuleLoader__.load({ id: "@no996/workbench-views", factory: (require) => { ... return module.exports; } });`，`id` 与包名一致。
- **共享 React**：`react`、`react-dom`、`react/jsx-runtime` 全部 external，走官方共享模块表（React 19 运行时）；`lucide-react` 等其余依赖打进 bundle。源码未使用 React 18 特有 API；TypeScript 按本仓 `@types/react@18` 做静态检查，真机在官方 React 19 下运行通过。
- **同源复用**：`src/client/index.tsx` 直接导入 `src/features/super-workbench/SuperWorkbenchPreview.tsx`（现有圆角壳），`registry-shim.ts` 直接导入 `src/features/super-workbench-pages/ui02..ui07/register.tsx` 并用现有 `collectSuperPageRegistrations` 汇总；没有复制或重写任何页面组件，也未改动 `src/features/super-workbench*`。
- **构建期适配**：仅替换旧的运行环境绑定——
  - `./page-registry.ts`（原 Vite `import.meta.glob`）→ `registry-shim.ts`；
  - `react-router-dom` → 内存路由 `router-shim.tsx`（沿用 `?swb=<id>`，不改浏览器 URL、不写 History）；
  - `@/app/ThemeProvider` → `theme-shim.ts`（读写官方 `ctx.theme`）；
  - 品牌 logo 路径 → 内联 SVG data URL；
  - 顶栏可见徽标文案「布局预览」→「UI 预览 · 布局」。
- **CSS 限域**：7 份源 CSS（`super-workbench.css` 与 `ui02..ui07.css`，共 1908 条规则）由 PostCSS 统一加 `[data-no996-views]` 作用域前缀。`html.dark ...` 改写为 `:is(html.dark, body[data-ds-dark-theme]) [data-no996-views] ...`，以匹配官方主题投影（官方把深色标在 `body[data-ds-dark-theme]` 上）；`@keyframes ui03-panel-in` 等重命名为 `no996-` 前缀并同步动画声明；若发现未限域选择器或全局 `@import`/`@font-face`/`@property`，构建直接失败。`bridge.css` 仅含 `[data-no996-views]` 或 `.no996-views-*` 选择器，把旧 `--foreground/--primary/...` 令牌映射到官方 `--dsw-alias-*`，不覆盖官方任何组件样式。
- **内部样式**：最终 CSS 以字符串形式打进 `lib/client.js`，Client `apply` 时注入一个 `<style data-no996-views>`，插件释放时移除；不依赖宿主自动加载独立 CSS 文件。

## 实际加载方式

1. 临时或正式 `DSH_HOME` 的 `web` profile 安装本包（本地路径或打包后的包名均可）：

   ```sh
   DSH_HOME=<临时目录> dsh plugin --profile web add <插件目录或 tgz>
   ```

   `cordis.patch.yml` 的 insert 行 id 为 `no996-workbench-views`，模块名为 `@no996/workbench-views`，由官方 Loader 读取包清单 `dsh.client`。
2. 启动官方 Web（首启引导可用 L0 配置 overlay 关闭；本插件不负责首屏自动落座，首屏由品牌插件独占）：

   ```sh
   DSH_HOME=<临时目录> dsh --patch <config.patch.yml> --profile web --no-open --host 127.0.0.1 --port 0
   ```

3. 官方 Client 依据 `dsh.client` 加载 `exports["./client"]`，`dsh.client.inject` 声明所需先就绪的官方 Client 包：
   `dsh-client-ui-renderer`、`dsh-client-ui-theme`、`dsh-client-ui-layout`、`dsh-client-ui-sidebar`、`dsh-client-ui-conversation`（均按 `0.3.0-rc.4` 对齐，`engines.dsh` 为 `>=0.3.0-rc.4 <0.4.0-0`）。

## 官方插槽落座（全部为追加，不替换）

| 插槽 | 注册 id / key | 说明 |
|---|---|---|
| `main`（keyed） | `no996.workbench.views` | 与侧栏入口同 ID 的主面板锚点，占满官方主列并发布自身矩形给保活层 |
| `sidebar.panellist`（list） | `no996.workbench.views` | 侧栏入口「不加班 · 全部视图」，由官方侧栏负责图标、选中、折叠与键盘行为 |
| `sidebar.panellist.trailing`（inline list） | `no996.workbench.views` | 侧栏行尾角标 `43` |
| `conversation.input.right`（list，可选轻入口） | `no996.workbench.views.open` | 「工作台视图」按钮，**仅在用户点击时**调用 `ctx.layout.selectPanel('no996.workbench.views')`；不创建/修改会话，不自动落座 |
| `shell.overlay`（list，保活器） | `no996.workbench.views.keeper` | 承载 `createPortal` 的壳实例，详见下节 |

### 为什么用 `shell.overlay` 保活

官方 keyed `main` 插槽只渲染当前 `activePanelId` 对应项：用户切到原生对话时主面板组件会被卸载。为同时满足「在 `main` 注册同 key 主面板」和「切到原生对话再返回状态保留」，`main` 项渲染占位锚点（`data-no996-views-anchor`），`shell.overlay` 中的 keeper 通过 `usePanelInfo` 订阅当前面板，用 `ReactDOM.createPortal`（**不是新 React root、不是 iframe**）把现有 `SuperWorkbenchPreview` 渲染到挂在 `document.body` 的插件自有 fixed 容器（`[data-no996-views-portal]`，`z-index: 12`，位于官方浮层 20 / 侧栏抽屉 30+ 之下）。选中工作台时容器按锚点矩形定位并显示；切到原生对话或其他官方面板时仅 `display:none` 隐藏，壳实例不卸载，因此当前视图（`?swb=` 内存路由）、折叠/助手放大状态、共享草稿都保留；返回时恢复显示。容器随后台窗口 `resize` 与锚点 `ResizeObserver` 同步尺寸，不监听页面其他事件。

插件卸载时：所有 `ctx.slots.inject(...)` 注册由 `ctx.effect` 释放（main、侧栏、角标、输入区轻入口、keeper）；portal 宿主从 body 移除；`<style data-no996-views>` 移除；主题桥接断开 `theme/change` 订阅；内存路由、退出回调和锚点 store 清空；窗口 resize 监听器、ResizeObserver、rAF 在 keeper 的 layout effect cleanup 中释放。不留下全局监听、样式或 DOM。

### 边界与未接线说明

- 所有页面只含虚构本地样例与页内状态；不请求 `/api`、不建 WebSocket/XMLHttpRequest、不读 `fetch`、不写 localStorage/sessionStorage/cookie、不改官方 status 或会话存储。构建产物静态测试与真机网络/错误监听均验证了这一点（页面加载仅官方自身静态资源）。
- 草稿、空间/工作区示例选择、审核与任务示例操作都只保存在组件内存；**刷新页面或停用插件即清空**，不发送、不写库、不产生真实回执。
- 右侧「AI 对话」仅为壳内离线草稿演示，与官方原生聊天完全隔离；底部「退出预览，回到现有工作台」与壳内主题按钮经适配调用官方 `ctx.layout.selectPanel(null)` / `ctx.theme.setTheme(...)`，属于用户显式操作，不自动触发。
- 未接入真实模型、工具、审批、执行器或业务后端；P3/P4 的真实接线不在本包范围内。

## 43 个视图清单

全部来自现有注册表（`SUPER_PAGES` + 6 个 `register.tsx`），`索引 1 + 业务 42`：

- **开发索引（1）**：`index` 全部页面（仅索引可见，显示 43 计数与 42 个已挂载状态）
- **UI-02（9）**：`control` 平面指挥、`space` 3D 空间、`group` 团队沟通、`team` 我的团队、`roles` 岗位预设、`architecture` 编辑架构、`projects` 我的项目、`tasks` 我的任务、`review` 待我审核
- **UI-03（1）**：`chat` 新对话
- **UI-04（9）**：`memory` 我的记忆、`scope` 作用范围、`proposals` 待确认提案、`graph` 神经记忆图谱、`knowledge` 全部文档、`corpus` 产品与规则、`styles` 人设与写作风格、`manuals` 项目资料与手册、`shelf` 3D 书架
- **UI-05（9）**：`persona` 人设账号卡、`archive` 人设档案、`product-hub` 产品中心、`position` 产品定位、`titles` 爆款标题、`video-script` 视频脚本、`live-script` 直播脚本、`xiaohongshu` 小红书工坊、`wechat-article` 公众号工坊
- **UI-06（9）**：`panels` 我的面板、`product-images` 产品细节图、`posters` 模板海报、`poster-remake` 海报复刻、`detail-page` 电商详情页、`moments` 朋友圈运营、`voice` 配音工坊、`digital-human` 数字人、`extension` 采集与素材
- **UI-07（5）**：`settings` 偏好设置、`models` 模型与服务、`permissions` 权限审批、`plugins` 插件管理、`automations` 自动化任务

## 测试与验证证据

静态测试（打包产物、清单、43 视图计数与同源注册一致性、CSS 限域、无 iframe/新根/网络/存储/status 篡改、卸载清理）：

```sh
node --experimental-strip-types --test tests/local/workbench-views/plugin-static.test.mjs
```

类型检查：

```sh
node node_modules/typescript/bin/tsc -p plugins/workbench-views/tsconfig.json --noEmit
```

隔离实机验证（不碰真实 `~/.dsh`、不调用模型、启动 URL 带 token 仅在内存中使用并全程脱敏；临时 `DSH_HOME` 与截图位于 `.verify/p2-views/`）：

- `node .verify/p2-views/scan-views.mjs`：官方 CLI 0.3.0-rc.4 + Chrome headless 1600/1720 视口，逐个点击 43 个索引磁贴，检查标题、可见文本、无错误边界、无 console/page error。结果见 `.verify/p2-views/scan-views.json`。
- `node .verify/p2-views/verify-full.mjs`：检查首屏**不自动落座**、侧栏入口/43 角标、`main` 锚点与 portal 矩形一致、43 索引与 42 已挂载 0 告警、关键页面浅/深色与 1240×845 视口、官方主题切换、切到原生对话再返回的视图/草稿/助手放大状态保留、底部退出与输入区轻入口往返、官方插件管理页隐藏工作台且正常渲染，以及官方 CLI 移除插件后重启的停用恢复（入口、样式、portal、锚点、输入区入口全部消失，原生 UI 正常）。结果见 `.verify/p2-views/verify-full-report.json`，关键截图在 `.verify/p2-views/screenshots/`。

验证边界：只证明插件在锁定的 DSH `0.3.0-rc.4` 官方 Web 上可加载、可交互与可卸载，以及离线 UI 的版式/主题表现；不证明真实业务接线、真实模型/工具调用、跨版本兼容或生产分发验收。

## 接入/回退

- 接入：把 `plugins/workbench-views`（含已构建 `lib/client.js`）加入目标 `web` profile 的 bundle，或 `dsh plugin --profile web add <目录或 tgz>`；不修改官方聊天、会话或品牌插件。
- 回退：`dsh plugin --profile web remove @no996/workbench-views` 后重启；插件自带的所有注册、样式和 portal 全部释放，回到原生界面。现有 Vite 预览（`src/features/super-workbench*`）未被改动，可继续作为回退参考。
- 本包不自动选择面板；首屏落座、空间选择器替换与正式品牌入口由 lead / 品牌插件统一接入。
