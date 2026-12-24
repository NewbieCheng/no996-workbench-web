# 工作台骨架统一：现状、契约与验收

> 分支 `feat/no996-core`，基线 `df114c0546e0b06396d8a25439531a79ffdef68a`，2026-12-24 独立验收通过。本文只保留现行架构、强制规则与实测结果；旧调研、旧任务卡和历史失败清单已删除。
> 范围：手机端不适配（待定）；不改 `node_modules`/官方包；`plugins/workbench-sidebar/src/client/**` 只读；不改官方对话、唯一输入框和右侧分屏；未提交、未推送。

## 1. 启动链路

`控制面 L1 → 官方 Web Host L2 → 品牌插件内容层`。L1 负责认证、空间激活与错误恢复；L2 是官方启动层；品牌层不再叠加整页“正在连接工作空间”的第三层。

### 1.1 受管 bundle：默认启用，失败有界恢复，仍失败才阻断

- `server/workbench-app/bundle-registration.ts`：受管包通过官方 `dsh plugin --profile web add` 登记进空间 profile。Windows junction 用 `realpathSync.native` 解析真实插件目录；登记后以 profile 的真实依赖、链接、包名和启用列表判定状态，不信任退出码。
- 5 个默认预装核心包 `memory / knowledge / team-presets / codex-subscription / video-editor` 默认启用。首次登记失败或未生效会逐包重试（`maxAttempts` 默认 2，`retryDelayMs` 100ms，有界）；`bundlePluginIds` 传入的扩展包属于可选。
- 用户通过官方插件页停用、空间策略停用、`disableAllPlugins` 基线模式保持原选择，不阻断启动。旧 junction bug 误移除的受管包由 `<profile>/.workbench-bundle-repair.json` 一次性恢复；标记存在后尊重后续用户停用。
- `server/workbench-app/adapter.ts` 在写 overlay、启动官方 Host **之前**检查必装结果。非主动停用的核心包 CLI 失败、登记后未生效、资源缺失/未构建/清单无效时抛脱敏 `createSpaceStartFailure`，错误只含固定插件 id、短码和中文说明。
- `server/spaces/index.ts` 只透传带标记的失败（`readSpaceStartFailure`）；普通异常仍收敛为通用错误。控制面 `activate/start` 返回可读错误，窗口停在安全选择、不签发入口、可重试；恢复后再次激活即可进入。

### 1.2 空间上下文：单飞、超时、缓存、重试、全页一次请求

- `plugins/workbench-brand/src/client/shell/space-context.ts`：`SPACE_CONTEXT_TIMEOUT_MS = 8000`；模块级单飞；成功后页面内缓存；失败/非 2xx 不缓存，下一次调用重新请求；每个调用方自己的 `AbortSignal` 只取消自己的等待。
- 同一页面右侧受保护左栏也会读取 `/local/v1/space/context`。品牌插件在模块求值时安装**仅针对同源 `GET /local/v1/space/context`** 的页面级 fetch 合并：品牌与左栏共享一个网络请求、各自拿独立的 `Response.clone()` 与 JSON 解析；成功响应复用，失败/非 2xx 清除，其他 URL/方法原样透传。
- 初始化只由 `index.tsx` 的 effect 触发；`views.tsx` 只订阅。`spaceId` 未就绪不渲染 `Stage3Home`（不写空间数据）；加载显示内容区 `SkeletonRows`，失败显示带真实原因的 `Banner` + 重试按钮。

## 2. 公共 UI 与样式所有权

- 唯一入口 `shared/workbench-ui/client/ui.tsx`（实现位于 `ui/*`），控件外观唯一来源 `shared/workbench-ui/client/tokens.css`。页面只组合公共控件、业务外壳和领域组件；不再新增控件包装层或平行控件库。
- 公共 API：`Button`（`variant=primary|secondary`、`tone=neutral|danger`、`size=md|sm`）、`IconButton`（必填 `label`，只留 `tone/size`）、无皮肤原语 `Pressable`；`Input/TextArea/SearchField/Select/Checkbox/CheckboxGroup/Switch/Segmented/MenuButton/Dialog/ConfirmDialog/SideSheet/Banner/Chip/EmptyState/SkeletonRows/InfoHelp/StatsStrip/NavRow`。`CheckboxGroup` 有 fieldset/legend 与稳定选项顺序；`Segmented` 支持 `appearance="toolbar"`、`mode="tabs"|"toggle"`、`wrap/allowClear`。
- 工坊根 `RestoredRoot` 自带 `.wb-ui`；`--wb-*` 只在 `.wb-ui` 内生效。领域 CSS 只允许布局和领域可视化；禁止以 `.wb-*` 选择器设置外观、把领域皮肤类挂到有皮肤的公共控件上（`Pressable` 可挂领域类）、或做裸 `button/input/textarea/select` 元素级重置。自定义可点行/卡/图标按钮用 `Pressable` + 语义属性（如 `aria-pressed/aria-expanded`）承接状态样式；标准动作仍用 `Button` 的合法变体。
- `*.shared-controls.css` 只保留仍有消费者的布局适配，历史控件皮肤块和失效布局已删除。合规审核/商务提案共用同一工坊外壳与公共控件；法务只有布局 CSS，不再有私有页面外壳或 `--review-*` 色板。
- `control-skin` 门禁扫描逐面板 CSS 与未归属生产 CSS；当前登记面板违规 **0**、`baseline.controlSkin` 全为 0、`GLOBAL_CONTROL_SKIN_BASELINE = {}`。任何新增违规直接失败，没有历史豁免。

## 3. 验证命令与门禁口径

```sh
npm run typecheck
npm run test:panel-reuse
npm run test:architecture
npm run build
node scripts/build-workbench.mjs workbench-views
```

- 面板登记来源只有 `config/panel-registry.json`。`test:panel-reuse` 按面板核验标准控件复用率、业务组合、`button-skin` 与 `control-skin`；`test:architecture` 还检查登记双向一致、依赖/循环/文件规模、未归属生产 UI 全局守卫与未归属 CSS 皮肤守卫。基线只能经人工评审用 `update-baseline.mjs` 刷新，不能用于掩盖违规。
- 2026-12-24 最终实测：`typecheck` exit 0；`test:panel-reuse` **56/56 PASS**；标准控件 **3617/3618 = 99.97%**（生产 1455/1456，唯一例外为合规审核已审批到期的隐藏文件选择器；离线预览 2162/2162 = 100%），业务组合 **61/61 = 100%**，控件皮肤覆盖 **0**；`test:architecture` **PASS**（生产 UI 守卫扫描 115 文件、0 违规；生产 CSS 候选 45 个，未归属扫描 23 个、皮肤违规 0、全局基线 0 文件；无新增超长/依赖/循环违规）。
- 架构正反例 54/54；启动/登记/适配器/控制面链路 48/48（包含真实官方 CLI 用例）；定向 UI/工坊回归 43 个文件共 319 项：315 通过 / 2 失败（均为下方既有环境或受保护源码漂移）/ 2 跳过（Esbuild 图标导出环境），其余全部通过；检查器与相关测试的过期 CSS 类断言已同步。
- 生产与 views 构建均 exit 0，产物时间戳已刷新。

## 4. 浏览器与端到端实测

隔离数据目录 `.local/acceptance-home`，本机 Chrome 无头，端口 `40986`；`.local` 证据不入库。

- 启动与布局：7/7 PASS；正常进入无预设/团队错误；两页品牌橙主按钮 36px/10px、商务 4 个 Checkbox、合规无私有外壳。
- 空间上下文：正常全页网络请求 **1 次**（响应 1）；延迟 1.5s 时先显示内容区骨架、未就绪不渲染 Stage3；挂起约 8.0s 显示 `读取空间信息超时（8000ms），请重试`；401 显示服务端认证原因；离线显示可读网络错误；三种失败态均不渲染 Stage3，点击重试后恢复。21/21 检查 PASS。
- 独立交互 18/18 PASS：商务渠道多选受控切换、顶栏 Segmented 页签；合规平台多选、示例填充、本地审核走到“检查与修改”并显示风险结果；无页面错误、控制台错误或失败本地请求。
- 亮/暗主题：用官方 `colorScheme` 偏好分别启动 light/dark 浏览器上下文，Home、商务提案、合规审核均实际切换正文/标题颜色与深色底；主按钮 36px/10px 不变，Checkbox 数量不变，1440px 无横向溢出，截图 `.local/theme-{home,business,legal}-{light,dark}.png` 已人工查看。深浅主题检查 20/20 PASS。
- 团队端到端：`node --experimental-strip-types tests/local/workbench-stage3/e2e-home-team.mjs` 通过——真实官方 Host + 确定性离线模型，验证团队主管启用/空团队、8 个部门成员预设、任务 completed、部门 Skill 回执、六部门卡片与任务组件、重载不重复启用/派发、旧普通会话指针替换、手动停用跨重载保持。
- 全新空隔离目录冷启动：5 个受管 bundle 全部进入启用列表且链接真实目标健康，启动日志无跳过/失败，浏览器 7/7 PASS。

### 本机真实模型限制

本机 `.local/dev-models.json` 配置的 `opencode-go / subq-savant-1.4-free` 已被上游返回 HTTP 410 `ModelDeprecated`（建议 `subq-savant-1.5`），仓库自带官方 provider 目录仍只有 1.4，不能选择 1.5；未改 `node_modules`。因此真实外部模型回复尚未打通，需更新官方 provider 包或配置其他可用 provider/model。应用其余链路可使用；确定性真实 Host 团队链路已验证。

### 仓库自带 Node 的 Temp EPERM 结论

不是 NTFS 权限缺陷，也不是 `node_modules/node/bin/node.exe` 本身不能写 Temp：同一系统 Node v24.20.0 与仓库 Node v24.22.3 在受控矩阵中都能在 Temp 创建目录；在会话完整文件访问权限下、未改任何代码，真实官方 CLI 用例通过。根因是此前受限执行沙箱拦截子进程在 Temp 创建目录。处理方式是让测试在完整权限/允许子进程写 Temp 的执行环境运行，无需修 ACL、无需改 `node_modules`。

## 5. 当前边界与遗留

- `plugins/workbench-sidebar/src/client/**` 只读；它自有的一次空间上下文读取已通过页面级请求合并共享，不修改源码。
- 手机端不适配（待定）；本文件所有浏览器实测均为 1440×900 桌面视口。
- 既有环境性测试失败（与本次无关，未修改官方依赖或受保护源码）：`restored-shared-refactor.test.mjs` 的 esbuild 找不到当前 primitives 包部分 `Icon*OutlineRegular` 导出；`sidebar-settings-refactor.test.mjs` 的受保护左栏 mounted 用例等待 `.no996-l4-resetIconBtn` 超时（受保护 `SidebarFooter.tsx` 现为普通按钮）；部分浏览器用例同因 primitives 导出缺失而 setup unavailable。
- 浅色主题主按钮白字/品牌橙底对比度约 2.97:1，低于 WCAG AA 正文 4.5:1；为既有品牌配色，未在本轮改变，若需无障碍达标需单独评估品牌色或文字色。
- 所有改动仍在 `feat/no996-core` 工作树未提交、未推送；`.local` 验收脚本、截图与日志不入库。
