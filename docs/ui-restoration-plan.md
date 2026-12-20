# 创作页 UI 复原与 DSH 接线计划（交接文档）

> 状态：第一阶段已完成（11 个复原页 + 构建/SSR/无头浏览器验证）。最后更新：2026-12-20。
> 本文件是后续压缩上下文后的唯一入口：先读这里，再看代码与 `docs/super-workbench-plan.md`。
> 范围：仅针对 `plugins/workbench-brand` 的 `studios/` 创作页与相关样式；不修改 DSH 安装目录、Runtime、官方聊天组件、认证、支付或发布链路。

## 0. 已确认的决策（用户）

- 只复原主分支曾经有、当前分支仍保留的页面，要求观感一致；当前分支后来新增的页面、侧栏、分组、搜索、徽章、空间隔离、草稿保存、带到 AI 对话等能力保留。
- **不恢复**：IP 口播视频、视频工厂、账号与资产、会员方案（以及首页）；之前项目里的视频剪辑页面也不移植。
- 第一阶段只做 UI 复原与融合，**不接任何后端、模型或旧 `/api` 接口**；第二阶段再讨论并落地架构接线。
- 当前工作树已有未提交改动（含 `plugins/workbench-brand`、`workbench-sidebar` 等），所有新改动必须叠加在现状上，不执行 `checkout`、`reset`、`stash` 或整分支覆盖。
- 第一阶段允许：主分支页面里依赖旧后台任务/模型的控件保留外观，但改为不可执行或显示「待接入」，不得伪造提交或生成结果。

## 1. 调研结论：观感不一致的根因

1. `main` 是完整 React SPA：`src/features/<模块>/` 拥有独立页面、CSS、Agent flow、后台任务和 `/api` 调用，并依赖 `packages/ui` 的 `@no996/ui` 组件快照。
2. 当前分支是 DSH Web 静态插件：页面位于 `plugins/workbench-brand/src/client/studios/`，由 `StudioPanel → StudioHost → StudioFrame` 挂载，17 页整体重写为离线本地草稿版，使用 `.no996-studio` / `--st-*` 样式与 DSH `--dsw-alias-*` 令牌。
3. 主分支页面在布局结构、组件层级、尺寸间距、材质和交互状态上都没有进入当前实现，因此不是单一样式缺失或加载顺序问题。
4. 主分支 CSS 依赖 `--primary`、`--card`、`--foreground`、`--border` 等 SPA 变量，且选择器挂在 `.wb-shell` / `.wb-page-area` / `glass-panel` 等主分支壳层上；不能整文件直接搬入。
5. 当前仓库没有 `packages/` 目录，也没有 `@no996` 依赖；不能直接 import 主分支组件。主分支页面还依赖 react-router、i18next、sonner、后台任务 hooks、认证和旧接口，需要拆出纯展示层再适配。

## 2. 页面范围

| 分类 | 页面 | 第一阶段处理 |
|---|---|---|
| 主分支有、当前也有（11） | 人设账号卡、产品定位、爆款标题、视频脚本、直播脚本、小红书工坊、公众号工坊、朋友圈运营、配音工坊、数字人、采集与素材 | 按主分支观感复原页面主体 UI |
| 当前新增、主分支没有（6） | 产品中心、产品细节图、模板海报、海报复刻、电商详情页、爆款文案 | 保留当前设计，仅做公共令牌/容器/响应式/浅深色适配；第二阶段重新设计 |
| 主分支有、当前无 | IP 口播视频、视频工厂、账号与资产、会员方案、首页 | **不恢复** |

## 3. 第一阶段：UI 复原与融合

### 3.1 方法

- 只从主分支读取参考（`git show main:<path>` 或临时 worktree），不切换当前分支。
- 采用「视觉层移植 + 当前数据层适配」：提取主分支展示 JSX、子组件、CSS 和本地视觉状态，替换主分支依赖的 `Page`、`WorkbenchUI`、`@no996/ui`、i18n、toast、任务 hooks、路由 hooks，不引入新依赖。
- 每页独立目录（建议 `studios/pages/<page>/`）或独立模块，样式按页拆分并按页注入；根节点使用稳定 `data-studio-page` 属性。
- 保持当前 `StudioPanel` 挂载、按空间/项目/页面隔离草稿、`bringToConversation` 交接、侧栏与 6 个新增页面不受影响。
- 颜色/明暗跟随当前 DSH 语义令牌，保留品牌橙与固定色板；主分支 `:root` / `body` / 全局 Tailwind 样式不搬入。深色选择器改写到 `body[data-ds-dark-theme]` 作用域。直播脚本的固定深色导播台保留。
- 页面根节点建立主分支变量到 DSH 令牌的桥接（`--primary`、`--card`、`--border`、`--muted`、`--foreground`、`--popover`、`--radius` 等）。
- 未连接真实能力的操作只做本地草稿，或禁用/显示「待接入」；不出现假生成、假回执、假保存。
- 不新增 npm 依赖；不修改 `docs/super-workbench-plan.md` 之外的路线图，除非需要链接本文档。

### 3.2 批次与状态

| 批次 | 页面 | 状态 |
|---|---|---|
| 第 1 批 | 爆款标题、视频脚本、直播脚本 | 已完成 |
| 第 2 批 | 人设账号卡、小红书工坊、公众号工坊、朋友圈运营 | 已完成 |
| 第 3 批 | 产品定位、配音工坊、数字人、采集与素材 | 已完成 |
| 第 4 批 | 产品中心、产品细节图、模板海报、海报复刻、电商详情页、爆款文案（仅公共适配） | 已核对：6 页保留当前实现与共享令牌，不复制主分支；无改版 |

### 3.4 第一阶段落地记录

- 新增 `plugins/workbench-brand/src/client/studios/restored/`：
  - `shared/restored.tsx` + `shared/restored.css`：`RestoredRoot`、`RestoredHeader`、`useRestoredStyle`、`handoffDraft`、`notify`，以及主分支语义变量到 DSH 令牌的桥接；所有页面样式按页注入并在卸载时移除。
  - `titles.tsx/.css`、`moments.tsx/.css`、`script-lab.tsx/.css`、`persona.tsx/.css`、`position.tsx/.css`、`xiaohongshu.tsx/.css`、`wechat-article.tsx/.css`、`voice.tsx/.css`、`digital-human.tsx/.css`、`extension.tsx/.css`。
  - 组件导出：`RestoredTitlesStudio`、`RestoredMomentsStudio`、`RestoredVideoScriptStudio`、`RestoredLiveScriptStudio`、`RestoredPersonaStudio`、`RestoredPositionStudio`、`RestoredXiaohongshuStudio`、`RestoredWechatStudio`、`RestoredVoiceStudio`、`RestoredDigitalHumanStudio`、`RestoredExtensionStudio`。
- `StudioHost.tsx` 已把上述 11 个 `pageId` 路由到复原组件；其余 6 个当前新增页面仍走原有 `StudioHost` 分支。`StudioHost` 仍保留旧导出（`TitlesStudio`、`MomentsStudio` 等）供既有接口测试使用。
- 统一外框（2026-12-20 二次修改）：11 页采用主分支「全宽顶栏 + 居中内容列」结构。共享变量为 `--restored-gutter: clamp(16px, 2.5vw, 36px)`、`--restored-content-width`、`--restored-gap: 16px`、`--restored-body-pad-top/bottom`；各页 `RestoredBody` 传入主分支内容宽度（titles 1120、moments 1000、persona 1040、position 1120、video/live 1240、voice 1360、digital-human 1260、social/extension 1120）。`RestoredHeader` 仅渲染纯文字标题 + 同行控件（无图标/徽章/副标题），统一用 `.no996-topbarSeg` 分段控件、`.no996-restored__topbarBtn` 按钮、`__topbarBind` 人设绑定胶囊、`__topbarStatus` 状态胶囊和统一「返回总控台」；窄容器用 `@container no996-topbar` 切换为 `.no996-restored__topbarCompact` 内的 `<select>` 下拉。页面内二级分段页签（标题结果、配音方式、数字人预览、素材库视图）统一走 `.no996-seg`。`StudioHost` 按 `pageId + spaceId + projectId` 为页面加 key，切换空间/项目会重置本地草稿。
- 拖拽栏（2026-12-20 三次修正）：`RestoredBody` 内渲染左右两个内容宽度拖拽栏（`.no996-restored__widthHandle`，32px 行高外的主色渐变竖线仅悬停/聚焦/拖拽显示，默认 `opacity: 0`，支持双向拉伸、方向键、Home/End、双击复位；≤767px 隐藏）；`RestoredColumnDivider` 还原详情/多栏页的 12px 分栏拖拽线（指针、键盘、双击复位，父级 CSS 变量驱动宽度；线默认同样隐藏，仅悬停/聚焦/拖拽时显示，已验证默认/悬停透明度 0→1）：人设预览/主栏、小红书/公众号创作准备栏、视频脚本手机预览/分镜、配音文稿/设置坞、数字人监视器/编辑区。所有拖拽均为局部状态，不写存储、不触网。
- 共享交互组件（2026-12-20 三次修正）：新增 `shared/controls.tsx`，所有顶栏动作按钮统一使用 `RestoredTopbarButton`（含主按钮 variant）、人设绑定胶囊使用 `RestoredTopbarBind`、状态胶囊使用 `RestoredTopbarStatus`、全部下拉（顶栏紧凑下拉、表单/引用字段、定位页内联人设选择）统一使用 `RestoredSelect` 自定义无障碍下拉（按钮触发 + listbox、方向键/Home/End/Enter/Escape/外部点击、不用原生 `<select>`/`<datalist>`；正文 field 下拉菜单用 `position: fixed` 按视口定位与翻转，避免被滚动容器/圆角裁切）；11 页已清除全部原生 `<select>`、`<option>`、`<datalist>`。
- 当前行为：所有主操作只做本地草稿/本地状态；`actions.bringToConversation` 存在时通过 `handoffDraft` 把草稿交给宿主（不自动发送），否则禁用并显示「待接入 AI 对话」；未调用任何 `/api`、模型、IndexedDB、localStorage、扩展通信或发布接口。
- 未移植的主分支次要能力（诚实缺口）：主分支的附件上传/解析、后台任务与历史、活跃流程画布、图片/音频/视频真实媒体、改写双栏对照、发布/导出对话框、账号/支付/会员相关入口；这些属于第二阶段或不在本次范围。
- 测试与验证：
  - `node plugins/workbench-brand/scripts/build-client.mjs`：通过（`lib/client.js` / `.map` 已更新）。
  - `npm run typecheck`：通过。
  - 复原文件独立 `tsc --strict --noEmit --jsx react-jsx ...`：通过。
  - `node --test tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs tests/local/rework/studios-browser.test.mjs`：35 项测试全过（旧 Titles/Moments 执行契约测试改为直接挂载旧导出组件；`StudioHost` 新页面由 `restored-studios.test.mjs` 覆盖）。
  - 无头 Chrome 本地合成夹具：11 页全部挂载无 page error；`titles`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article`、`position`、`voice`、`digital-human` 的输入与交接、标签/分镜/环节/模式切换、`extension` 素材库/教程切换均通过；390px 无横向溢出；浅/深色截图已人工检查。截图/脚本在 `.verify/restored-ui/` 与 `.verify/restored-ui.mjs`（不属于交付物）。
  - 备注：`tests/local/workbench-brand/brand.test.mjs` 的 3 项失败是既有架构遗留断言（期望已移除的旧侧栏/旧 token 覆盖值），与本次创作页改动无关，未修改。

### 3.3 第一阶段验收

- 每页有主分支/当前实现并排截图或可复现的验证记录；差异仅限当前宿主外壳、DSH 令牌、明确记录的未移植能力。
- 页面不发起模型请求，不调用旧 `/api`，不写旧 IndexedDB 任务库。
- 当前 6 个新增页面正常渲染、可编辑、可交接；侧栏分组/排序/折叠/徽章/搜索无回归。
- 覆盖浅色/深色、390/860/1440px、键盘焦点、减少动画；插件构建、类型检查、已有 studios/shell 测试通过；卸载后无残留样式节点。

## 4. 第二阶段：DSH 架构接线与缺失页面重做（后续）

1. 调研主分支真实调用：页面组件 → 后台任务/执行器或 `/api/chat/completions` → `src/features/<模块>/agent` 的 flow/stages/prompts；逐页产出输入、引用、流程、工具、校验、输出结构表。
2. 目标链路：
   `页面输入与引用 → 业务适配器校验/拼装 → 官方 DSH 会话 + 指定 Agent 预设 → 加载对应 Skill/工具 → 官方执行与会话事件 → 页面读取会话投影/附件/执行记录 → 页面结果编辑/版本；原始过程在官方 DSH 对话可查。`
   - 不新建聊天框、发送器、调度器、任务队列；不恢复旧 SDK 链。
   - 页面现有 `presetId` 只是路由提示，真实预设/Skill ID、版本、权限必须由宿主验证。
   - 无法合法嵌入官方视图时，打开对应官方会话并保留返回路径。
3. 页面组映射方向：
   - 人设账号卡、产品定位 → 档案/定位类预设 + 记忆/知识引用。
   - 标题、视频脚本、直播脚本、小红书、公众号、朋友圈、爆款文案 → 内容创作类预设，按业务方法区分 Skill（标题与朋友圈可共用预设、不同 Skill）。
   - 产品细节图、模板海报、海报复刻、电商详情页 → 视觉类 Skill + 官方 `codex_image_generate`；只认真实附件回执。
   - 配音工坊、数字人 → 等官方音视频工具与授权能力验证后再接。
   - 采集与素材 → 读取知识库/素材域引用，不伪造采集或下载。
4. 人设账号卡、人设资料与记忆/知识库边界：
   - `workbench-memory` / MyBrain 保存经用户确认的人设档案、身份事实、表达偏好和长期偏好；生成结果先为待确认候选，确认后写入，保留来源、空间范围和版本。
   - `workbench-knowledge` 保存产品资料、品牌素材、参考文档；产品中心/素材引用按 ID/版本读取。
   - 页面层不维护第二份人设档案，不读旧 `no996-workbench-persona` IndexedDB；旧数据迁移需单独授权。
   - 需先验证当前记忆插件的记录类型、作用域、确认/撤销流程与注入边界。
5. 缺失页面重做：产品中心、产品细节图、模板海报、海报复刻、电商详情页、爆款文案按当前设计语言重做，紧凑、合并可合并步骤；先定输入契约与 Skill 能力，不做假按钮。
6. 实施顺序：能力探针（官方会话投影、预设注册、Skill 解析、附件、取消/恢复）→ 样板（爆款标题 + 人设账号卡/记忆）→ 按页面组铺开 → 记忆/知识库接线 → 缺失页面 → 分层验收（真实、假模型、离线预览分别记录证据）。
7. 边界：真实模型/费用/上传/发布/迁移仍需单独授权；假模型测试不冒充真实验收。

## 5. 关键文件索引

- 当前页面清单：`plugins/workbench-brand/src/client/studios/pages.ts`
- 当前页面分发：`plugins/workbench-brand/src/client/studios/StudioHost.tsx`
- 面板桥接/带到对话：`plugins/workbench-brand/src/client/studio-main.tsx`
- 当前公共样式：`plugins/workbench-brand/src/client/studios/studios.css`
- 按需样式注入：`plugins/workbench-brand/src/client/studios/useStudioStyle.ts`
- 插件样式装配：`plugins/workbench-brand/src/client/index.tsx`
- 侧栏分组：`plugins/workbench-sidebar/src/client/model.ts`
- 当前预设提示：`plugins/workbench-brand/src/client/studios/presets.ts`
- 主分支参考：`git show main:src/features/...`（只读，不切换分支）
- 构建：`node plugins/workbench-brand/scripts/build-client.mjs`
- 测试：`node --test tests/local/rework/studios.test.mjs` 等；类型检查见根 `package.json`

## 6. 完成记录（追加日志）

- 2026-12-20：完成调研、范围确认并建立本交接文档；尚未修改页面实现。
- 2026-12-20：完成第一阶段。`restored/` 下 11 个主分支观感页面已落地并接入 `StudioHost`；旧页面与 6 个当前新增页面保持兼容；构建、类型检查、SSR/静态契约测试、无头 Chrome 冒烟全部通过。第二阶段尚未开始。
- 2026-12-20（间距反馈修正）：按用户反馈统一 11 页外框留白、页头分隔线与图标位置（视频/直播脚本页头也改用共享 `RestoredHeader`）、底部/中部间距；标题/社交页去掉 `UI 复原 ·` 调试前缀；`restored-studios.test.mjs` 新增「统一外框」断言；重新构建并通过 36 项契约测试、类型检查、无头 Chrome 交互回归及 1440/390px 无横向溢出检查。
- 2026-12-20（顶栏/拖拽栏二次复原）：按用户第二轮反馈删除全部 11 页顶栏副标题与前置图标，顶栏改为纯标题同一行控件；统一按钮/人设绑定胶囊/状态胶囊/返回按钮为 32px 共享类，窄容器改下拉选择；保留创作/历史/问卷/选方案/档案分段页签并统一二级分段 `.no996-seg`；补齐左右内容宽度拖拽栏和 6 类可拖拽分栏线（人设、小红书、公众号、视频脚本、配音、数字人），均支持拖拽/键盘/双击复位且不写存储。复验：构建、类型检查、36 项测试、11 页无头 Chrome 交互、1440/1280/1124/1024/900/820/700/390 宽度无横向溢出、拖拽与复位、窄屏下拉切换与截图。
- 2026-12-20（组件统一与悬停线修正）：按用户第三轮反馈，拖拽竖线改为默认不可见、仅悬停/聚焦/拖拽时出现（分栏线 0→1、内容宽度手柄 0→1 均实测）；新增 `shared/controls.tsx` 共享交互组件（`RestoredTopbarButton`/`RestoredTopbarBind`/`RestoredTopbarStatus`/`RestoredSelect`），替换 11 页全部原生 select、option、datalist、顶栏按钮/胶囊、人设/定位内联选择与小红书/公众号/标题/朋友圈/配音/数字人/采集表单下拉；`RestoredSelect` 支持完整键盘与外部点击、正文菜单固定定位不被侧栏裁切；补充契约断言（无原生 select/option、控件组件存在、分栏线默认 opacity 0）；重新构建、类型检查、36 项测试、无头 Chrome 交互与 11 页截图验证通过。
- 下一步（压缩上下文后从这里继续）：先读本文档第 4 节的第二阶段计划；从能力探针与「爆款标题」样板开始，不要在未授权情况下接真实模型、上传、发布或迁移数据。
