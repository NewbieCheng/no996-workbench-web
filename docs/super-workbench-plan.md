# 00｜不加班超级工作台 V3.0 · 官方 Web 二次开发总纲

**唯一派工基线：§5。** P0 文档升级与 V3.0 首轮开发（P1.1–P5）已完成，P6 未开始。版本号指计划，不是应用发布版本。2026-12-19 按用户明确授权完成 P5：正式入口切到新 `scripts/start-workbench.mjs`，旧版实现、旧 SDK 执行链、旧运行时插件、旧依赖、旧测试与旧文档全部删除，只保留 V3.0。本轮只做隔离临时根与官方 Web 验证，未调用真实模型、未迁移真实用户数据、未发布。

- 实现说明：[README](../README.md) · [记忆原生探针](probes/memory-native.md) · [记忆插件](../plugins/workbench-memory/README.md) · [业务插件](../plugins/workbench-business/README.md) · [品牌插件](../plugins/workbench-brand/README.md) · [视图插件](../plugins/workbench-views/README.md)。
- 工程分册：[04 空间](04-spaces.md) · [05 替换及删除](05-migration.md) · [06 升级](06-upgrades.md) · [07 首启与分发](07-startup-distribution.md) · [08 复用与补丁](08-reuse-patches.md)。
- **现状**：2026-12-19 V3.0 首轮交付完成 P1.1–P5：官方 Web 独立底座、L0 首启覆盖、品牌原生插件、43 视图原生客户端插件、真实两空间切换、记忆/业务 Host 插件；P5 已完成正式入口切换、旧代码/旧依赖/旧文档清理。当前唯一入口 `npm start`（`scripts/start-workbench.mjs`），只保留 V3.0；旧版本已不存在。P6 独立分发与真实模型/账号实测未开始，功能缺口见 §8。

**交付目标：一个独立品牌、一个对用户可见的本地 Web 入口、多个互相隔离的工作空间。** 用户进入全新环境，首页即平面指挥；在任一工具里都能调同一条当前主会话，切换空间后不会看到上一个空间的会话、文件、记忆或审批。原生日常桌面端不受影响。

**唯一执行链：定制品牌与业务插件 → 官方 DSH Web Client → 官方 Web Host → DSH Runtime。** 从公开扩展点开始，再用 Client/Host 插件；只有确认扩展不足才对固定版本 Web 外壳做可重放的最小补丁。禁止重写通用客户端、增加第二发送器或修改 Runtime。

## 1. 新成员从这里开始

**从官方已经能用的 Web UI 开始做增量。** 先在原生界面保留可工作的会话、侧栏和设置，再换品牌、布局、交互，把缺少的业务能力加进去。43 个预览视图是设计资产，不是必须重建的 43 个模块。官方已有页面能满足需求就直接沿用；缺一个操作就补该操作，不为每项功能再包一层插件或本地接口。

**插件范围**：HOME 区分工作区域，不是插件分发单位。同一记忆插件全局提供，按工作区与会话决定是否启用。本人明确共享的条目可跨 HOME 召回，私有内容默认不跨区；切换时刷新授权与视图，不重装插件。当前实现见 [记忆原生探针](probes/memory-native.md)（每轮自动召回尚未接入）。

**多 HOME 热切换指体验，不要求进程原地换目录。** 选择空间后无需用户手动停服、改配置或重启应用；内部按需启动或复用独立 Host，切换并重新授权 Client 上下文。允许受控重载，不承诺零延迟。原空间任务留在原 Host，返回时按原绑定恢复。

1. 先读 [项目规则](../AGENTS.md)、[架构](architecture.md)和本文 §5。业务专项只提供需求与历史证据，不能重排新版工单。
2. 43 个视图的现有 React 实现位于 `src/features/super-workbench*`，已由 `plugins/workbench-views` 打包进官方客户端；UI 规范见 [ui-guidelines.md](ui-guidelines.md)。旧版设计归档已删除，不再作为派工依据。
3. 只领一个编号。阅读本卡指定入口、上下游与对应示例；先报拟写文件、依赖、已有未提交改动。按卡内边界工作，不全仓翻修。每个共享文件只有一个写入者。分支仅使用 `feat/desktop-plugin`、`collab/desktop-plugin`；`main` 仅供历史风格参考，不切换、不合并、不推送。未经要求不提交或发布。
4. 派工带上阶段、验证环境和授权范围。能力不明先核实；受阻只暂停受影响项，报告缺口，不自行切换执行架构。

## 2. 已核实依据和仍需验证的地方

核对时工作分支 HEAD `f12f281`，存在大量未提交工作，不能用 HEAD 代表整个现场。本地 `main` 参考快照 `5628d0e`。以下路径均相对仓库，未安装或变更任何 DSH 环境。

| 已核事实 | 可复核位置 | 对方案的影响 |
|---|---|---|
| V3.0 已是官方 DSH Web 原生装配，不是旧独立 React 工作台 | `scripts/start-workbench.mjs`、`server/workbench-app/`、四个 `plugins/workbench-*`；旧 `local.html`/`src/local`/`src/app` 已删除 | 唯一入口与唯一执行链均为官方 Web + 自有插件；43 视图仅作为官方客户端内的离线预览源码保留 |
| `main` 创作页有独立工具栏、36px 横向留白和独立滚动；原工作群在当前分支有 190px 固定成员栏 | `git show main:src/styles/workbench-page-chrome.css`、`git show main:src/styles/workbench.css`；当前 `src/features/home/TeamViews.tsx`、`team-home.css`、`src/features/mission/MissionControlPage.tsx` | 复用交互语义和间距，不从 main 整页搬运旧账号、付费和执行链。目标成员栏增加拖动与折叠 |
| 空间/工作目录由官方 Host 隔离 | `server/spaces/`、`server/workbench-app/adapter.ts` | 每空间独占 `dsh-home`、`workspace`、`workbench` 与端口；旧 `server/runtime`/`server/local` 已删除 |
| 依赖锁定官方 DSH Web `0.3.0-rc.4`，无旧 SDK 依赖 | `package.json`、`package-lock.json` | 直接依赖 `@deepseek-ai/dsh`、`dsh-web-app`、`dsh-web-frontend`；旧 `@deepseek-ai/dsh-sdk-client` 已删除，不盲目升版 |
| 官方布局已有三栏求解、拖柄和面板选取 | `dsh-client-ui-layout` | 先验证扩展点，再按差异调整品牌、双层导航和几何；列宽只有一个写入者 |
| 官方连接有单一 generation source、重连和信任边界 | `dsh-client-connection`、`dsh-web-app` | 一个 Client Context 只绑定一个活动空间；切换重建绑定，不伪造启动对象 |
| 会话装配、Workspace 浏览器、会话状态与扩展注册都有独立包 | `dsh-client-ui-{conversation,workspace,session,slots}` 各包说明；`shared/{conversation,team,brain,memory-engine,panel,deliverable}-contract.ts` | 原生能力按包评估；业务只存引用和界面状态，不维护第二套 Agent 循环和会话历史 |

依赖清单不证明可复用或可分发。逐项核实版本、许可、源码、商标与素材；不改安装包或 node_modules。

### R0 结论与复用范围

[RC.4 静态取证](decisions/web-ui-reuse.md)已完成。以下为目标，不代表已集成；P1 逐项登记版本、装配位置、实测证据、缺口与撤销办法。

| 策略 | 范围 |
|---|---|
| 直接复用 | 对话框与流式消息、团队协作面板、子智能体任务、模型选择与配置、工具调用展示、会话历史、权限审批、Skill 管理 |
| 优先复用 | 浏览器、终端、插件管理；缺能力时明确不可用，不模拟成功 |
| 定制 | 文件与工作区视图、深浅色品牌主题、主布局与导航；保留原生状态和权限 |
| 自研 | 空间管理、指挥中心的业务编排、电商、图片创作、视频编辑、社媒与记忆插件；不另建团队调度器 |

## 3. 目标四层与唯一数据归属

```text
Application  不加班超级工作台：一个窗口、一个前台地址、品牌壳、路由、主题、插件入口
 └─ Space   自研实例管理器：SpaceId → 私有数据根、DSH_HOME、状态、进程与连接代次
     └─ Workspace  官方工作区选择与目录语义；业务项目仅保存关联和交付范围
         └─ Session  官方会话、Agent、预设、上下文、工具、权限与运行记录
```

- **Application**：官方 Web Client 装配品牌、导航、三栏和业务入口。一个用户入口，私有实例的启动参数和密钥留在服务端；不嵌套整站 iframe。
- **Space**：每个工作区域使用受管 Host 与私有可写 HOME。首次创建空环境，不导入桌面配置。共用插件不要求复制账号或共享可写目录，见 [04](04-spaces.md)。
- **Workspace**：按当前 Host 授权选择，项目只保存 `spaceId + workspaceRef + projectId`。不猜 ID，不把路径当身份。
- **Session**：官方运行记录为准，工作台维护选中引用、草稿、业务范围和回执关联。首页、右栏、放大、工作群「发给总管」复用原生 Composer 与同一会话控制器；切页面、切主题、放大不建会话、不重发。项目群本地留言与执行分开。岗位预设不是已启动成员；组织图不是执行 DAG；业务审稿不等于原生权限审批。
- **数据权限**：全局可见不等于全局可读。只在已授权范围内使用资料。沿用 MyBrain 正式写入边界；记忆提案不得自动改价格、规格、有效期或正式规则。

### 连接切换约定（拟议前后端契约，不是现成 API）

```text
SpaceSummary = { id, label, state: stopped|starting|ready|draining|error }
ActiveBinding = { windowId, spaceId, epoch, workspaceRef?, sessionId? }
RunRef = { spaceId, workspaceRef, sessionId, runId, requestId }
应用层管理空间与业务引用；工作区、会话及其操作直接使用官方 Client 服务
```

`windowId/epoch` 只用于关联。每次操作校验身份、空间、工作区、会话归属与权限。原生功能走官方受信同源 `/api` 和 WebSocket，业务数据走同源 `/local/v1`；多窗口不共享进程级当前空间。

切换 A→B：保存 A 草稿和滚动，提示未完成操作；冻结新提交、退订 A 的视图事件、清空敏感视图与临时资源；锁定 B 的规范化 HOME，按需启动或复用其受管实例；握手成功后发布新绑定，再拉 B 的工作区及会话；失败回到安全选择页，显式重连 A。事件至少校验 `spaceId + epoch + workspaceRef + sessionId`，迟到回复只归原任务；切换不等于终止后台任务，不迁移审批。丢连接只重取状态，不盲重放写请求。双击启动合并，锁冲突拒绝第二写者，退出仅回收本应用拥有的进程，有任务时不得自动回收。先做一个活动连接，再验证多实例并存、崩溃恢复、资源上限与闲置回收。

## 4. 圆角预览资产与迁移要求

已有 React 预览仅作设计与交互基准，不锁定新版框架版本。可复用组件迁入官方装配环境，冲突处保留设计并改用原生组件。不得把样例、截图或静态原型当作正式功能。

### 位置与行为（交给设计与实现共同遵守）

- 顶部 58px：品牌右侧将原型的「全部页面」在正式版换成**空间选择器**，展示当前空间及连接状态；右侧业务待审、外观、AI 助手、专注。开发设计索引只在预览可见。工作区选择放「对话/项目」二级栏顶部，会话列表紧随其下。空间、目录、项目、会话分别命名，不共用一个下拉。
- 左侧一级固定 74px：首页、对话、智能体、工具、项目、记忆、知识库、设置。首页首次二级默认收起，再点展开总控台、任务、待审和岗位快捷入口；原型展开图用作展开状态。二级默认 211px，可拖 174–315px；折叠后保留一级。操作不销毁正文状态。
- 主区 26px、内层 21–22px、按钮 12px、角标 10px；页头与正文左右对齐，20–36px 留白。同色明暗、轻渐变、橙色选中；避免硬分割和重复标题。语义 token，浅深同构，炫光独立开关；标题在左，切换紧邻，主操作与收缩在右。计数贴所属操作右上，不遮字；状态不用仅靠颜色。键盘可聚焦，拖柄可用方向键、双击复位；减少动效可用。
- 条件栏默认 348px、上限 37%，助手 312–520px；窄屏先收二级、再将条件/助手变为互斥抽屉，不堆四五列。工作群成员栏 176–340px，收起为 76px 头像列。正文与列表独立滚动，输入区固定在容器底部，浮层不被圆角裁切。无任务、无会话、离线、加载、拒绝、失败重试、只读、未保存都要有对应状态。
- 另补**空间管理状态稿**：新建空空间、切换中、运行中任务提示、启动失败、重试、解除挂载确认，以及 Workspace 选择/空会话。它们不在已交付的 86 张中，不得虚报覆盖。不要加入付费、会员、账号资产、独立资产导航、IP 口播视频、视频工厂。采集与素材仍属于工具。

### 43 视图归属（86 张是两个主题，不是 86 套代码）

| 工单 / 唯一负责人 | 视图 | 重用及验收重点 |
|---|---|---|
| UI-01 / A2（1） | 全部页面 | 仅开发索引；校验所有路由可达，正式页无此入口 |
| UI-02 / A3（9） | 平面指挥、3D 空间、团队沟通、我的团队、岗位预设、编辑架构、我的项目、我的任务、待我审核 | `features/mission`、`home/TeamViews`、`home/island`。组织可新增/编辑模板，支持共享岗位、汇合、双审核、退回。项目群聊有成员筛选、像素头像、交接方向、消息、附件与底部 @ 输入。图上点击可定位项目或岗位；模拟态不声称已执行 |
| UI-03 / A4（1） | 新对话，另负责全局助手形态 | `features/ai-assistant`、`ComposerToolbar`。空会话可起草，历史按工作区展开。右栏/放大共用草稿，保留附件、模型、权限、取消入口，不用原生桌面会话做样例 |
| UI-04 / A5（9） | 我的记忆、作用范围、待确认提案、神经记忆图谱、全部文档、产品与规则、人设与写作风格、项目资料与手册、3D 书架 | `features/brain`、`memory-engine`。资料分层、引用来源、候选确认，复用图谱和书架；项目页由 A3 包装，A5 提供只读上下文，不争改 `BrainPage` |
| UI-05 / A6（9） | 人设账号卡、人设档案、产品中心、产品定位、爆款标题、视频脚本、直播脚本、小红书工坊、公众号工坊 | `persona/product-hub/product-position/titles/script-lab/xiaohongshu/wechat-article`。原表单、步骤、记录、编辑预览保留，统一条件栏与记忆引用 |
| UI-06 / A7（9） | 我的面板、产品细节图、模板海报、海报复刻、电商详情页、朋友圈运营、配音工坊、数字人、采集与素材 | `panels/product-images/template-posters/poster-remake/detail-page/moments/voice/digital-human/extension`。配音左稿纸右参数，采集左安装卡右分步；无真实上传、插件安装、生成或发布 |
| UI-07 / A8（5） | 偏好设置、模型与服务、权限审批、插件管理、自动化任务 | `features/system` 及独立设置视图。插件来源、兼容性、权限、确认、失败、停用；模型能力分离、工具授权区别于业务审核。业务 UI 插件不等于让用户安装的 DSH 插件 |

## 5. 补救与迁移工单

| 阶段 | 工作与依赖 | 通过标准及失败处理 |
|---|---|---|
| P0 已完成 | 统一总纲、分册、交接和退役条件 | 文档决策与运行进度分开记录 |
| P1.1 / F1 下一项 | 核对官方版本、来源、许可及生产依赖，获准后用空 HOME 装配官方 Web | 不依赖桌面；核实启动注入、原生连接、会话、设置和退出。无模型授权只记可证实部分 |
| P1.2 首启排查 | 按 [07](07-startup-distribution.md) 分辨官方 Web、桌面、插件和自有弹窗 | 记录重现条件、归属和必选性，未复现不加补丁 |
| P1.3 首页 | 无账号直达平面指挥，配置按需触发 | 无多余弹窗闪现；取消保留草稿，安全审批仍可用 |
| P1.4 扩展 | 一个品牌入口、一个原生对话视图和可卸载的侧栏样板；登记 [08](08-reuse-patches.md) | 发送一次，核对历史、工具、审批、停止和重连；未验证的动作不可冒充成功。卸载恢复原生界面 |
| P1.5 升级预演 | 按 [06](06-upgrades.md) 复装、撤销定制、重放与回退 | 留存版本组合、差异及恢复证据。无候选版本标注同版演练，不能声称跨版兼容 |
| P2 迁移 43 视图 | F1 样板通过后按 §4 登记每个 ID 的原组件、目标位置、复用或替换、证据与回退。先迁壳、UI-03 原生 Composer、UI-07 原生设置，再迁指挥、记忆、内容与媒体 | 42 个业务视图和索引逐项对账；草稿、键盘、窄屏与双主题通过；无第二聊天状态源。失败项留在预览 |
| P3 / SPACE-S2、S3 多空间 | 复用 SPACE-S1 的锁、租约和回收，接入受管官方 Web Host；先单空间，再验证两个临时根和独立认证 | 满足 §6，切换不串审批、会话或文件；后台继续、重启可恢复。失败禁用切换 |
| P4 业务插件 | 按授权接入指挥、作品、记忆、电商、图片、社媒、音视频和自动化；已有插件优先沿用 | 每项核验生效范围、单次提交、回执、撤权和卸载；业务审核不替代工具审批 |
| P5 替换与退役 | 按 [05](05-migration.md) 清点、替换、验证、申请切换及清理。先在候选环境证明可安装和可回退 | 已替代且无引用的旧实现全部删除并复验；仍有依赖者列阻塞，不以隐藏入口代替删除 |
| P6 分发 | 对清理后的最终安装包执行 [07](07-startup-distribution.md) 干净机器、升级、卸载与恢复验收 | 无需全局工具链，单一入口、无个人数据、可回退。失败不发布 |

### 阶段交接

P1 样板可用且撤销演练通过再批量迁页。未获真实调用许可时可继续无关离线工作，但对应功能保留待验。新发现的差异记入 05 或 08，不另立执行路线。

### 页面插件交接约定

页面登记稳定 ID、入口、所需能力、预览状态与释放方式。使用官方装配和授权，不另建 React 根、执行器、聊天状态或监听端口。切页释放过期订阅，保留授权范围内的草稿。安装、更新、停用前明确实际影响范围，不能把全局操作误标为仅当前 HOME。

## 6. 验收、风险及回退

- **UI**：用 1240×845、1720×1000 检查浅/深色、炫光开关、文本缩放和键盘。对照核心四图检查贴边、标题重复、角标遮挡、截断、输入区域与滚动；小窗口不横向挤掉发送按钮。实际操作：拖宽→折叠→恢复，写草稿→切工具→放大助手→返回，群聊筛选→查看附件→退回指定岗位。设计索引计数 43，空间状态另外记。不能仅截图通过。
- **隔离**：用两个空的临时空间 A/B，构造相同显示名和重复局部 ID。覆盖 A 发送后切 B、A 晚包、A 审批悬挂、B 启动失败、双窗口并发、同 HOME 重复启动、重启恢复、插件停用、同名项目与文件路径。预期：零跨空间泄露、零重复提交、零未授权写入、零误杀外部实例。出现任一项停止切换上线，退回单空间。
- **证据**：区分源码判断、隔离模拟、真实接线和用户验收；只做关联检查。未经单独授权不安装、不用真实模型或个人数据。
- **质量与升级**：先记录旧版和候选版同机同样例的冷启动、切页、拖动响应、内存、后台进程数和切换后订阅数，报告差异，不假定 Fork 更快。每次升级先在隔离环境重放最小补丁，复核连接、插槽、审批、主题和会话恢复；失败固定旧版。目录和版本只由 A0 更新一次。
- **回退**：预览失败关新壳开关；装配失败回已验证发布物；空间切换失败断开新绑定并显示安全选择页，不能回落到日常桌面 HOME；数据迁移失败停写并从已验备份恢复。不得重置仓库、清空用户目录或覆盖队友未提交内容。
- **清洁**：仓库根不放导出图、原型、zip、截图或临时脚本。当前设计基线集中在 `docs/design/rounded/`；日常证据放 `.verify/<任务号>/`。只清理自己有来源记录的产物。二进制参考不默认提交，版本化源码、测试与文档按仓库规则执行。

## 7. 交接

使用[协作者提示词](collaborator-handoff-prompt.md)，只分配 §5 中已授权的一项。

## 8. 团队目标与首轮执行台账（2026-12-19）

以下是历史交付记录，预览入口 `/workbench/control?swb=control`。不等于正式服务已接通或用户验收通过。

| 任务 | 所有者 | 当前状态 | 写入范围 / 依赖 | 证据与待办 |
|---|---|---|---|---|
| UI-00 | A0 / lead | 已完成（待用户手测） | `src/local/`、`src/features/super-workbench/` 契约、`tests/local/super-workbench/model.test.ts` | 固定 43 个唯一视图（索引 + 42 去向）、示例空间/工作区且无历史、端口类型仅供后续实现；查询入口绕过旧壳，一次只显示一个助手；旧地址回退保留。32 项模型/旧入口测试通过，类型检查、本地构建和真实浏览器交互冒烟通过 |
| R0 | A1 | 静态取证完成 | `docs/decisions/web-ui-reuse.md` | 连接、会话、布局与空间边界已记录；原生装配待 F1 |
| UI-01 | A2 / a2-shell-ui | A0 总装复验通过 | `src/features/super-workbench/` 壳与页面注册契约、壳局部测试 | 圆角双层级壳、鼠标/键盘拖拽 174–315px、空间状态与隔离草稿、助手放大/还原、浅深色与炫光；`page-contract.ts` 和 `page-registry.ts` 自动发现 `uiXX/register.tsx`。总装后壳回归 293 项检查通过，见 `.verify/a0-smoke.log` |
| UI-02 | A3 / a3-command-ui | 已实现并由 A0 总装复验 | `src/features/super-workbench-pages/ui02/`、局部测试 | 平面指挥/编辑架构十节点多对多图与审核退回边；团队沟通像素头像、消息/附件/输入与可拖拽成员栏；3D 示例场景和项目/任务/团队/审核列表。23 项局部测试通过；不写真实架构或发消息 |
| UI-03 | A4 / a4-chat-ui | 已实现并由 A0 总装复验 | `src/features/super-workbench-pages/ui03/`、局部测试 | 新对话共享 props.draft/setDraft，@岗位与示例插入、模型/引用说明、发送仅预览提示；11 项局部测试通过 |
| UI-04 | A5 / a5-memory-ui | 已实现并由 A0 总装复验 | `src/features/super-workbench-pages/ui04/`、局部测试 | 全局记忆/范围/提案/图谱与知识库九页，离线引用草稿、搜索、视图切换、CSS 3D 书架；10 项局部测试通过，未接 MyBrain |
| UI-05 | A6 / a6-content-ui | 已实现并由 A0 总装复验 | `src/features/super-workbench-pages/ui05/`、局部测试 | 人设/产品/标题/视频与直播脚本/小红书/公众号九页，字段、片段、筛选与预览可操作；10 项局部测试通过；草稿引用只改共享预览 |
| UI-06 | A7 失联后由 A0 接管 | 已集成并通过补充验证 | `src/features/super-workbench-pages/ui06/`、`tests/local/super-workbench/ui06.test.ts` | 面板、自绘商品/海报、详情分屏、排期、稿纸配音、数字人、采集步骤九页；A0 修类型错误、补缺失 CSS 与 4 项模型/边界测试。离线无音频/生成/安装 |
| UI-07 | A8 / a8-system-ui | 已实现并由 A0 总装复验 | `src/features/super-workbench-pages/ui07/`、局部测试 | 设置、模型、权限、插件安装预览、自动化计划五页；18 项逻辑/渲染测试通过，不读真实配置或执行安装 |
| UI-08（本轮 UI 总装） | A0 / lead | 工程验收通过（待用户手测） | 集成验证，不改 owner 业务目录以外的公共契约 | `42` 业务页注册 + `index`；96 项 super-workbench 局部测试全部通过；全仓 typecheck 通过；本地构建通过；A0 隔离浏览器遍历 **43 视图 × (1440 浅 / 1440 深 / 820 浅) = 129 次渲染**，主区/页内横向溢出异常 0、pageErrors 0、失败请求 0。证据 `.verify/a0-integrated-smoke.log`、`.verify/a0-ui/metrics.json`、`.verify/a0-ui/` 截图。无真实服务、空间实例、Fork 装配或默认入口替换 |
| SPACE-S1（独立内核） | A0 / lead（B1 任务已交回） | 独立实现与空环境验证通过；未接 runtime/local | `shared/space-contract.ts`、`server/spaces/`、`tests/local/spaces/` | 显式数据根下按空间创建私有 `dsh-home/workspace/workbench/state`；注册表原子持久化、仅返回脱敏摘要；注入式启动器、同空间并发合并、租约引用、闲置回收、启动/关闭失败恢复、active 上限、两 manager 锁冲突与重启恢复。11 项隔离测试通过，全部使用临时根与假 runtime；没有真实 DSH、数据迁移、HTTP API 或前端空间切换接线 |
| 空间管理界面预览（UI-SPACE） | A0 / lead | 已实现并完成浏览器冒烟；仅内存演示 | `src/features/super-workbench/space-preview.ts`、`SuperWorkbenchPreview.tsx`、`super-workbench.css`、`tests/local/super-workbench/space-preview.test.ts` | 空间选择器支持校验后新建空空间、启动中→就绪/失败、失败重试、运行中任务切换确认、解除挂载确认、至少保留一个挂载空间、限定重挂载。只改此页内存状态，不调用 SPACE-S1 内核或 HTTP；8 项纯状态测试通过，真实浏览器交互冒烟见 `.verify/ui-space-smoke.log`、`.verify/ui-space/` 截图（切换/卸载确认、创建校验、失败重试、暗色 820 窄屏），适配后的壳回归见 `.verify/ui01-after-space.log` |

### V3.0 正式开发首轮交付（2026-12-19，P1.1–P4；P5 待授权）

| 工单 | 状态 | 实际交付与证据 | 未验 / 交接 |
|---|---|---|---|
| P1.1 官方原生底座 | 已实现并实测 | `server/native/` 直接启动项目内官方 DSH Web 0.3.0-rc.4（空 HOME、port 0、独立 DSH_HOME/workspace、锁、脱敏日志、幂等停止）；`server/workbench-app/` 装配 SpaceManager + 控制面 + 官方 Host；根生产直接依赖 `@deepseek-ai/dsh`、`dsh-web-app`、`dsh-web-frontend` 锁定 rc.4。A1 单测 8/8 + 官方集成 6/6 + 首启 1/1；`.verify/p1-native/`；lead 全链路 E2E `.verify/lead-p1/e2e-spaces/summary.json` 21 项 | 未跨版本；未在无 Node 安装包环境；模型/工具/审批真实执行未测 |
| P1.2–P1.3 首启与平面指挥 | 已实现并实测 | 官方 Web 全新浏览器复现「预览版说明→开始使用」；`config/workbench-web.patch.yml` 仅 L0 覆盖 `ui-settings-models.credentialOnboarding=false`、`ui-settings-general.welcomeNoticeVersion='2026-09-28.1'`，无 L4 补丁。品牌插件首屏无点击进入平面指挥，无阻塞弹窗、无模型账号；原生模型/设置仍可达 | 新 DSH 版本须按 06/07 复验字段与欢迎版本；安全/权限/许可提示未屏蔽 |
| P1.4 原生 UI 样板 | 已实现并实测 | `plugins/workbench-brand` 在官方侧栏/主面板/设置/输入区/主题层增量注册，停用恢复官方品牌；原生对话、设置、插件管理仍在。品牌自检 32/32，`.verify/p1-brand/`；lead 用 launcher 真机验证自带/停用品牌与基线模式；原生对话草稿保留见品牌证据 | 真实模型流式/停止/工具调用/权限审批未消费额度实测；仅 Chrome/rc.4 |
| P1.5 升级预演 | 同版演练通过 | 以锁定 rc.4 复装/空 HOME/无插件基线运行；`--disable-plugin no996-workbench-brand` 恢复官方品牌；`--baseline` 只跑官方 Web+L0 并正常 200；证据 `.verify/lead-p1/rollback-*`、A1 重装/卸载集成 | 无可用候选新版本，跨版本兼容未验；未做机器级备份恢复/发布 |
| P2 43 视图迁移 | 已迁入原生客户端，仍为离线预览 | `plugins/workbench-views` 打包现有 42 业务视图+索引共 43，经 `sidebar.panellist`/`main` 挂载；CSS 全量限域；切原生对话保活草稿；停用恢复。43/43 实机渲染、31 项回归、`.verify/p2-views/`；lead 联合品牌/记忆加载确认 43 入口与原生对话不互相遮挡 | 页面仍为离线 UI 预览，未逐页接真实业务动作；未做 1240 以下与全部深浅色手测验收 |
| P3 多空间热切换 | 真实双空间联调通过 | `server/spaces` 升级租约/挂载/停止/活跃探针/锁；`server/control` 最小本地控制面（一次性 bootstrap、Bearer、窗口 epoch、A→B→A 保留）；每空间独立官方 Host/DSH_HOME/workspace/内存；同一 `127.0.0.1` 不同端口 authority，官方 Cookie 按 authority 共存。lead E2E A→B→A：2 Cookie、A 记忆不现于 B、切回 A 仍在、关闭两 Host 进程/端口回收；`.verify/lead-p1/e2e-spaces/` | 活动任务/待审批计数未接官方运行时（当前默认 0，停止前必须另行处理）；多窗口并发/断线迟到/重启恢复以假 Host 单测为主；未做真实模型运行中切换；浏览器的每空间草稿跨 Host 整页重载未单独手测 |
| P4 记忆原生插件 | 真实读写通过，每轮注入未接 | `plugins/workbench-memory` Host 透传现有 MyBrain/No996 Memory Engine 路由（`/api/workbench-memory/*`），Client 侧栏「我的记忆」真实新建/搜索/改作用域/提案审核/traces；同一 `WORKBENCH_MEMORY_DATA_ROOT` 下的正式库，单一写入；A 中真实 UI 新建记录、B 空库、回 A 仍在。插件证据 3/3+官方集成+浏览器 12 项与 `.verify/p4-memory/`、`docs/probes/memory-native.md` | 每轮模型上下文自动召回/注入、输入区记忆开关/依据、跨 HOME 显式共享、自动捕获/复盘未接；默认不共享 |
| P4 业务域插件 | Host 真实路由通过，UI 未迁完 | `plugins/workbench-business` 复用既有 team/panels/deliverables/brain 等服务，仅挂 5 个 `/local/v1` 精确前缀并走官方 owner 认证；lead E2E 实测 `/local/v1/system/overview`、`/capabilities/catalog` 200；插件单测 6/6 + 官方实机 26 项、`.verify/p4-business/` | 依赖旧执行链的 `team/send`、`plan/confirm` 诚实 503 未接；原生团队观察未接；团队/面板/作品 UI 仍在离线视图或旧入口，未逐页切真 |
| P5 退役与清理 | **已完成（用户明确授权，2026-12-19）** | 根 `npm start` 已切到 `scripts/start-workbench.mjs`；删除旧 `server/local|runtime|workbench`、旧运行时插件、旧前端、旧脚本/测试/文档/设计归档；移除 `@deepseek-ai/dsh-sdk-client` 及旧依赖并 prune 92 包；迁移/重写被复用的 `server/business` 与系统概览；新测试 143/143、官方 Host 7/7、真实双空间 E2E 通过。完整记录见 [05-migration.md](05-migration.md) | 旧真实用户数据未删除/未迁移（需另行授权）；P4 功能缺口保留为后续工单：每轮记忆自动注入、团队发送/确认、逐页真实业务动作 |

**本轮运行事实**：V3.0 默认数据根在 Windows 为 `%LOCALAPPDATA%\No996Workbench`；默认控制面 `http://127.0.0.1:40986/`（可 `--port`/`--home` 配置，`--no-open` 将一次性入口写入数据根 `open-url.txt`，不写日志）。`npm start` / `npm run workbench:start` 每次启动前构建自有插件；`--baseline`/`--disable-plugin` 仅用于 V3 内部回退与定位，不存在旧版回退。未改动桌面 DSH、真实 HOME/个人数据。
