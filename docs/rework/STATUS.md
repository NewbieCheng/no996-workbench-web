# 返工交付状态（2026-12-20，待用户验收）

本文件是本轮 `docs/rework` 的实施与验收状态，不是完工宣传。**未 commit、未 push、未发布、未做真实登录/模型调用/付费/迁移/上传/生图。** 全部自动化运行在临时数据根、隔离 Host、合成投影、假模型、本机 Chrome 下完成；旧版历史证据保留在原文档，不冒充本轮结果。

## 环境与构建

- 仓库/分支：本仓库 / `feat/desktop-plugin`，基线 `261c3ff`；工作树含本轮源码与原有并行改动（未提交）。
- Node `v24.22.3`；DSH 官方 Client `0.3.0-rc.4`；Chrome `159.0.8154.110`；官方 Host 每空间一实例，未改 `node_modules`、DSH 核心或个人 profile。
- 构建：`scripts/build-workbench.mjs` 已重建 brand / business / knowledge / memory 产物；`generate-team-presets.mjs --check` 通过。
- 类型检查：`tsc -p tsconfig.local.json --noEmit --pretty false` 通过（注意该配置不覆盖全部插件 TSX，各页面另做了严格类型检查）。

## 已交付内容

| 范围 | 实现 | 证据 |
|---|---|---|
| 01 启动 | 控制页 booting 不渲染旧大标题/读取层；直达总控台；身份错误/选择页才显示控制 chrome；`autoEnter` 保持 | `tests/local/rework/startup-control.test.ts`、`control-page.test.ts`、`control-http.test.ts`；真实 Host 直达脚本 `.verify/rework/e2e-*.log` |
| 02 外壳/品牌 | 复用原版公司横标/暗色横标/折叠 symbol；无「网页版」与大标题；设置增加「自定义侧栏」「模型接入」；共享外壳不替换官方根/侧栏 | `.verify/rework/workspace/01-landing.png`、`.verify/rework/panels/02-nav-after-save.png`、`tests/local/rework/shell.test.mjs` |
| 03 导航 | 21 个业务入口（4 核心 + 17 创作页）可显隐、排序、分组收起、恢复默认，按空间 ID 持久化；右键侧栏空白打开编辑器 | 真实 Chrome 保存+刷新保持：`.verify/rework/final-panels.log`、`02-nav-after-save.png`；隔离/失败保留：`tests/local/rework/shell.test.mjs` |
| 04 工作区 | 顶部原生「工作区」标题行内嵌本插件切换按钮（Portal + 可卸载的最小 DOM 适配，未替换原生目录/搜索）；底部重复卡片移除；折叠 rail 仍可达；确认后进入控制页选择器 | `.verify/rework/workspace/01-landing.png`、`03-collapsed.png`、`04-switch-confirm.png`、`05-workspace-chooser.png`、`tests/local/rework/shell.test.mjs` |
| 05 平面总控台 | 删除首页大标题/副标题/推荐横幅/模型摘要/常驻详情/示例板；架构选择器紧凑悬浮；响应式节点/曲线/缩放平移/适应；底部视图栏与右下「AI 对话」；按需详情抽屉 | `tests/local/rework/home.visual.mjs` **183/183、25 截图**；真实 Host 截图 `.verify/rework/workspace/01-landing.png` |
| 06 3D 小岛 | 仅 `bound` 或严格证据匹配且有真实在办工作的成员显示人物；无工作/预览/未绑定=0 人、0 热区；同成员去重；稀疏座保留；无 WebGL 用无人物静帧/真实列表，不加载假人图 | `tests/local/rework/island-visibility.test.mjs`、原 `workbench-stage3/island.test.mjs`；agent 浏览器证据 `.verify/rework/island/`、`.verify/island-stills/`；真实 Host 空场：`ISLAND {"state":"preview","visible":"0","figures":0}` |
| 07 原生对话 | 直接挂载官方 `conversation.content` Factory（embedded）在 `shell.overlay` 的自有 session 宿主中；右栏/浮窗/收起保持实例、关闭不打断、主会话恢复、窄屏全屏、会话隔离；创作页草稿通过官方 `conversation.input.shell(id).setDraft` 实际填入官方输入框 | `tests/local/rework/chat-e2e.mjs` **37/37 / 5 截图（假模型）**；`.verify/rework/final-inspect.log` `HANDOFF`（1 个 composer、官方输入框出现草稿）、`.verify/rework/chat/` |
| 08 工作群/协作 | 真实任务/交付/复核记录保留；成员详情不再自绘聊天输入框或代发消息，改为打开官方成员会话；任务/交接动态与官方对话入口分离 | `tests/local/rework/home.visual.mjs` 183 项；协作后端测试在全量 `test-local` 中通过 |
| 09 我的团队 | 岗位/成员/绑定状态只读展示；未绑定明确显示，不按姓名/预设顺序猜人 | `home.visual.mjs`、`tests/local/workbench-stage3/routing*.test.ts` |
| 10 预设/路由/绑定 | 纯绑定合同、29 岗→专业能力族映射、显式证据写入/禁用/解析、双成员同预设与晚包防护、旧模板只读兼容；`/local/v1/stage3/bindings/*` | `routing.test.ts`、`routing-service.test.ts`、`presets.test.mjs`；`bind-probe.test.mjs` 通过；`generate-team-presets --check` 通过 |
| 11/12 记忆/知识库 | 首屏概览/真实计数/分类入口/单一主操作；二级保留搜索、详情、提案、版本、导入；空/未初始化/错误各自可恢复；知识库未初始化不伪造目录。独立插件版本升至 `0.2.1`，对应 `workbench-plugins-v0.2.1` Release 的 `no996-workbench-memory-0.2.1.tgz`、`no996-workbench-knowledge-0.2.1.tgz` 与 `SHA256SUMS.txt` | `tests/local/rework/memory-ui.test.mjs`、`knowledge-ui.test.mjs`；真实 Host `.verify/rework/panels/03-memory.png`、`04-knowledge.png` |
| 13/14 项目/面板 | 「我的项目」「我的面板」保留独立入口与原有只读能力概览/项目摘要；首页不堆叠它们 | 全量 `test-local` 436 项通过 |
| 15 创作页 | 17/17 页均有真实可编辑表单/草稿/空态/未连接边界，统一从导航与主面板 key 进入；无假生成/假进度/假上传/假发布；草稿带入官方对话 | 四组页面测试 **62/62**（foundation 14、visual 13、content 23、media 12）；真实 Host 17 页逐页 **17/17 无错误/无占位/无横向溢出** `.verify/rework/e2e-studios.log`、`.verify/rework/studios/*.png`；`studios.test.mjs` 27/27 |
| 16/17 设置/模型 | 设置内新增「模型接入」统一只读面板与「自定义侧栏」；三家供应商分开显示已证实状态，三路官方只读 RPC 独立超时/容错，不登录不读密钥不调模型 | `tests/local/rework/models-ui.test.mjs`；真实设置截图 `.verify/rework/settings/01-settings-open.png`、`02-models-settings.png`、`03-nav-settings.png` |

## 验收步骤状态（对应 18-acceptance）

| 步骤 | 状态 | 说明 |
|---|---|---|
| E01 冷启动/刷新/失效授权 | 通过（隔离自动化） | 控制页隐藏启动旧界面与 `startup-control` 单测；真实 Host 冷启动直达；失效授权恢复仅单测覆盖，未单独做浏览器失效注入 |
| E02 1440 展开/收起/1920 | 通过（1440/收起 rail 真实截图 + 多宽度视觉套件） | 无「网页版」、无大标题/模型摘要/会话 ID 文本；1920 宽未单独重拍，home.visual 覆盖其多宽度检查 |
| E03 导航显隐/排序/分组/刷新/隔离/还原 | 部分通过 | 真实 Chrome 验证隐藏、分组收起、刷新保持；跨空间隔离/还原/损坏存储由 `shell.test.mjs` 单测覆盖，未在真实 Host 做 A/B 两空间浏览器往返；「添加入口」在无额外可选业务项时为空态 |
| E04 工作区 A→B→A/取消/失效/双窗口 | 部分通过 | 顶部按钮、折叠可达、Esc 焦点恢复、确认后进入选择页真实验证；A/B 双窗口与失效授权本轮未重跑浏览器往返，空间管理/锁测试在全量套件通过 |
| E05 三视图切换 | 通过（隔离+真实截图） | 同一根/成员/选择；切换不调用模型；真实 Host 逐视图截图 `.verify/rework/manual/04*`–`07*` |
| E06 0/2/4/7 人/稀疏/无 WebGL | 部分通过 | 真实 Host 预览空场 0 人；完整人物/稀疏座/失去 WebGL 由 island 单测与 agent 隔离浏览器夹具覆盖；真实 Host 依赖显式绑定（见下） |
| E07 原生对话 | 通过（假模型） | chat-e2e 37/37：官方组件渲染、单 composer、草稿保留、关闭不停止、主会话恢复、会话 A/B 隔离；真实模型按授权未验 |
| E08 同预设两成员定向/逆序/错误目标 | 部分通过 | 路由单测与真实 Host 绑定探针（58 项）覆盖；UI 工作群直接进入官方会话，但没有“群聊嵌入 + @ 定向”的完整真实浏览器双成员链路 |
| E09 交付/退回/独立通过 | 后端通过，浏览器旧套件未重跑 | 全量 `test-local` 覆盖协作状态机/权限/重复提交；旧 `e2e-collaboration09` 未在本轮最终构建重跑 |
| E10 记忆/知识库 | 部分通过 | 两插件真实 Host 首屏、空态与未初始化验证；提案确认/撤权/收藏面板的完整真实数据往返未在最终浏览器脚本覆盖（由插件既有与新增单测覆盖） |
| E11 模型总面板 | 部分通过 | 真实设置入口与只读三路 RPC 验证；部分失败/无目录/切空间仅单测覆盖；未真实登录/验额度 |
| E12 两 Skill 分流与图片任务无附件 | 未验（受授权限制） | 标题/朋友圈共用 `content-creation` 预设、方法区分已在合同与页面成立；真实 Skill ID/版本/调用证据未核验，因此不声称通过；图片四页无附件时只草稿、不伪造完成 |
| E13 停用/恢复插件 | 部分通过 | 品牌/业务插件卸载清理有单测与旧策略后端测试；本轮最终构建未重新执行真实设置逐项停用回退浏览器脚本 |

## 未完成与明确缺口（不隐藏）

1. **显式成员绑定尚无真实 UI 写入闭环**：路由 API 只在可信 `dispatch-receipt`/`authorization-binding` 证据下写入；当前真实 Host 没有生成该证据的已授权链路，所以正常页面没有绑定记录时总控台/3D 诚实显示 0 成员、未绑定，不会用预设/姓名/顺序猜人。需要后续接入官方派单回执后，3D 人物/定向会话才会在真实团队中点亮。
2. **29 旧预设仍由生成器输出**：生成器尚未切换到共享专业预设（按工单顺序应在真实 Skill 核验后执行）；共享能力族/兼容映射与契约已实现，29 模板岗位保留。未删除旧 ID，避免破坏既有官方 Agent 预设。
3. **真实执行未接通**：模型登录、模型/生图调用、音频/数字人合成、知识库写入、项目正式版本、发布/上传均未授权，页面明确「未连接 / 仅内存草稿」，不会伪造成功、进度、图片、音频或回执。
4. **工作群不是自绘聊天**：群视图保留真实任务/交付/复核记录，成员入口打开官方会话；没有嵌入群聊会话列表或自绘 @ 输入框。原自绘「定向发送」表单已移除，避免违反直接复用官方对话原则。
5. **导航管理的边界**：官方侧栏是平面列表，分组收起通过偏好隐藏整组入口实现，不是可展开的树形原生组头；只管理 21 个本插件业务入口，官方/相邻插件入口（插件、自动化任务、记忆、知识库、更多等）保持原生可达但不在本插件目录内重排。
6. **无 WebGL 静帧为无人物底图**，真实有工作成员在无 WebGL 时通过真实列表与状态说明呈现；未对真实 GPU 全量矩阵重新验证。
7. **旧 E2E 脚本**：`e2e-visual08`、`e2e-theme08`、`e2e-transfer06`、`e2e-collaboration09`、`e2e-spaces` 仍按旧 DOM 断言，本轮没有将其全部改写或充当通过证据；`scripts/test-local.mjs` 436 项、本轮新增专用 E2E 与 `home.visual` 才是本轮结果。

## 证据目录（本地、未入库）

- `scripts/test-local.mjs` 全量：`.verify/final-test-local2.log` **436/436**
- 页面四组：`.verify/final-pages-tests.log` **62/62**
- home 视觉交互：`.verify/final-home-visual3.log` **183/183、25 截图**
- chat 官方原生假模型：`.verify/final-chat-e2e.log` **37/37**
- 17 创作页真实 Host：`.verify/rework/e2e-studios.log`、`.verify/rework/studios/*.png` **17/17**
- 真实整页首屏/对话/草稿带入/三视图：`.verify/rework/manual/01-landing.png`、`02-chat-dock.png`、`03-chat-float.png`、`04b-studio-handoff-chat.png`、`05-island.png`、`06-group.png`、`07-team.png`
- 工作区顶部按钮/折叠/选择页：`.verify/rework/workspace/01-landing.png`、`03-collapsed.png`、`04-switch-confirm.png`、`05-workspace-chooser.png`、`.verify/rework/final-workspace3.log`
- 导航编辑/记忆/知识库：`.verify/rework/panels/01-nav-editor.png`、`02-nav-after-save.png`、`03-memory.png`、`04-knowledge.png`、`.verify/rework/final-panels.log`
- 设置/模型：`.verify/rework/settings/01-settings-open.png`、`02-models-settings.png`、`03-nav-settings.png`
- 其他隔离探针：`.verify/rework/island/`、`.verify/rework/chat/`、`.verify/rework/home/`

所有临时服务/Chrome 均在脚本 `finally` 中关闭；未运行真实模型、未联系外部网络服务、未读取个人凭据。
