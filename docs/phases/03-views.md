# 43 个预览视图逐项处置表

[第三阶段执行方案](03-workbench.md) · [总纲](../super-workbench-plan.md#roadmap) · [原始定义](../../src/features/super-workbench/model.ts) · [注册入口](../../src/features/super-workbench/page-registry.ts)

这是对照原始 43 项的实施决定，不是上线记录。它们来自同一个视图插件，不是 43 个安装包。**40 项保留用途（含原生替代和合并），2 项移除，1 项仅用于开发核对。** 首页三种视图共用一个入口，详见[首页还原要求](03-home.md)。推荐模板可明确标注预览，但示例不得混入真实记录。

| 原 ID | 原名称 | 处置 | 正式去向与取舍 |
|---|---|---|---|
| `index` | 全部页面 | 开发 | 只用来核对覆盖；移除正式菜单、计数角标和输入区预览按钮 |
| `control` | 平面指挥 | 保留 | 首页默认模式，复用岗位节点、协作图、任务与复核；不另做聊天 |
| `space` | 3D 空间 | 保留 | 首页必做的 3D 工位模式，还原小岛场景；与平面图共用数据，不切后台空间 |
| `group` | 团队沟通 | 合并 | 首页工作群模式，展示授权可见的交接与成果，支持[指定修改](03-teams.md)；复用原生会话，删除模拟发送器 |
| `team` | 我的团队 | 合并 | 智能体内看真实成员与任务，不自建调度、假在线状态 |
| `roles` | 岗位预设 | 保留 | 智能体 → 五套组织模板，采用后生成真实岗位预设并绑定工位，按任务调用 |
| `architecture` | 编辑架构 | 合并 | 岗位关系编辑并入团队配置；去掉无执行含义的装饰连线 |
| `projects` | 我的项目 | 插件 | 项目入口指向知识库已有项目，补任务关联，不另建项目库 |
| `tasks` | 我的任务 | 合并 | 项目内汇总授权任务；原生任务看原生详情，业务交付单列 |
| `review` | 待我审核 | 保留 | 首页待办 → 项目成果复核，不替代工具权限审批 |
| `chat` | 新对话 | 原生 | 官方新会话与历史；删除模拟聊天页、输入框和悬浮助手 |
| `memory` | 我的记忆 | 插件 | 记忆主面板，复用搜索、版本和依据 |
| `scope` | 作用范围 | 插件 | 记忆内部范围设置；区分已有规则范围和会话绑定能力 |
| `proposals` | 待确认提案 | 插件 | 记忆待审列表，确认才写入 MyBrain |
| `graph` | 神经记忆图谱 | 移除 | 不做图谱；来源、历史保留在记忆列表和详情 |
| `knowledge` | 全部文档 | 插件 | 知识库管理与搜索，不复制文件树 |
| `corpus` | 产品与规则 | 插件 | 知识库分类筛选，关联产品资料原件 |
| `styles` | 人设与写作风格 | 插件 | 知识库风格资料筛选；编辑任务转人设工具 |
| `manuals` | 项目资料与手册 | 插件 | 项目内资料与交付筛选，不再另建手册库 |
| `shelf` | 3D 书架 | 移除 | 不做立体书架；复用目录和检索 |
| `persona` | 人设账号卡 | 保留 | 工具 → 人设；账号定位、表达边界，不存登录凭据 |
| `archive` | 人设档案 | 合并 | 人设的详情与编辑态，不重复存档 |
| `product-hub` | 产品中心 | 保留 | 工具 → 产品；结构化表单引用知识库母文档 |
| `position` | 产品定位 | 合并 | 产品详情下的定位步骤，人群、卖点和场景可复用 |
| `titles` | 爆款标题 | 保留 | 文案样板，参数 → 候选标题 → 编辑；不承诺传播效果 |
| `video-script` | 视频脚本 | 保留 | 脚本工具的分镜模式，输出文字而非视频 |
| `live-script` | 直播脚本 | 合并 | 同一脚本工具的直播模式，保留节奏与互动字段 |
| `xiaohongshu` | 小红书工坊 | 保留 | 内容工具的图文笔记模式，草稿与发布前检查 |
| `wechat-article` | 公众号工坊 | 保留 | 内容工具的长文模式，保留排版与审稿，不自动发布 |
| `panels` | 我的面板 | 合并 | 工具首页的常用模板与收藏，调用同一预设 |
| `product-images` | 产品细节图 | 保留 | 图片样板，商品引用、构图参数、真实附件回执 |
| `posters` | 模板海报 | 保留 | 海报工具模板模式，标题、尺寸、主视觉 |
| `poster-remake` | 海报复刻 | 合并 | 海报工具参考模式，只用有权使用的素材 |
| `detail-page` | 电商详情页 | 保留 | 分屏编辑与分屏结果，复用文案和图片任务，不做独立聊天 |
| `moments` | 朋友圈运营 | 保留 | 内容工具的排期与草稿，不模拟发布成功 |
| `voice` | 配音工坊 | 保留 | 稿纸与参数；音频能力待接，无回执不显示试听成功 |
| `digital-human` | 数字人 | 保留 | 形象与分段稿件；未授权不上传、不渲染，不扩成视频平台 |
| `extension` | 采集与素材 | 保留 | 素材选择与来源；复用已有管理入口，不伪造采集或安装 |
| `settings` | 偏好设置 | 原生 | 官方设置，仅补产品独有外观与更新项 |
| `models` | 模型与服务 | 原生 | [三种订阅与额度入口](03-providers.md)指向原生设置，删除模拟账号与模型表单 |
| `permissions` | 权限审批 | 原生 | 官方权限策略与审批，始终支持拒绝 |
| `plugins` | 插件管理 | 原生 | 官方已安装列表与启停，不维护第二份安装状态 |
| `automations` | 自动化任务 | 原生 | 官方计划任务与运行记录，不另起定时器 |

## 清理顺序

1. 对照 [UI02](../../src/features/super-workbench-pages/ui02/register.tsx)、[UI03](../../src/features/super-workbench-pages/ui03/register.tsx)、[UI04](../../src/features/super-workbench-pages/ui04/register.tsx)、[UI05](../../src/features/super-workbench-pages/ui05/register.tsx)、[UI06](../../src/features/super-workbench-pages/ui06/register.tsx)、[UI07](../../src/features/super-workbench-pages/ui07/register.tsx) 追踪入口、按钮、路由、样例和测试。正式菜单按目标去重，不以 43 个路由全部保留为目标。
2. 先让「交给总指挥」、表单引用、群组交接回到官方会话，验证未发送内容不丢失。再移除[预览壳](../../src/features/super-workbench/SuperWorkbenchPreview.tsx)中的假会话与浮窗、重复设置、神经记忆图谱与 3D 书架及其无引用资源。不得删平面协作图和 3D 工位。旧入口指向对应正式页或返回首页，不保留空白按钮。
3. 同步更新页面类型、注册、菜单、构建导入、数量断言和回归测试；分别检验开发清单覆盖、正式入口唯一和实际动作。删除仅限无用 UI 实现，不删用户资料、不误删共用组件或官方功能。表中 ID 保留作历史核对。

## 第 04 步实施结果（2026-12-19）

**处置：43 → 27 个保留的业务预览资产。** 生产默认插件列表不再包含 `plugins/workbench-views`，默认界面没有“全部视图/工作台视图”入口、43 角标、40 余个离线页面组成的预览套壳；该包只作为显式 `pluginSpecs` 的开发验收资产保留，待第 06–09 步把 27 个页面中的表单与交互迁到原生入口。

| 原分组 | 数量 | 实施去向 |
|---|---:|---|
| UI-02 指挥/团队/项目复核 | 9 | 保留为离线预览源码，后续第 06 步迁入首页三视图与团队配置：`control`、`space`、`group`、`team`、`roles`、`architecture`、`projects`、`tasks`、`review` |
| UI-05 内容/产品工具 | 9 | 保留为离线预览源码，后续第 09 步接真实任务面板：`persona`、`archive`、`product-hub`、`position`、`titles`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article` |
| UI-06 图片/媒体/素材工具 | 9 | 保留为离线预览源码，后续第 09 步接真实任务面板：`panels`、`product-images`、`posters`、`poster-remake`、`detail-page`、`moments`、`voice`、`digital-human`、`extension` |
| UI-03 模拟新对话 | 1 | 从预览运行时与源码删除：`chat` 由官方原生会话完整承接，不再保留模拟发送器 |
| UI-04 记忆/知识重复视图 | 7 | 从预览运行时与源码删除：`memory`、`scope`、`proposals`、`knowledge`、`corpus`、`styles`、`manuals` 由正式记忆/知识库插件承接，不复制第二套面板 |
| UI-04 明确移除项 | 2 | 从预览运行时与源码删除：`graph`（神经记忆图谱）、`shelf`（3D 书架）及未引用场景/CSS |
| UI-07 设置/模型/权限/插件/自动化 | 5 | 从预览运行时与源码删除：`settings`、`models`、`permissions`、`plugins`、`automations` 全部由官方原生设置、插件与计划任务承接，不保留模拟账号/安装状态 |
| 开发索引 `index` | 1 | 从预览运行时与源码删除；不再显示 43 计数或“全部页面”入口 |

**已落地的清理：**

- 删除 `src/features/super-workbench-pages/{ui03,ui04,ui07}` 整个目录；`model.ts`/`page-contract.ts`/`shell-model.ts` 收敛到 27 个 ID（UI02/UI05/UI06）。
- 预览壳移除开发索引渲染/按钮、模拟聊天/假会话浮窗、助手放大模式及相关死 CSS；保留离线草稿侧栏（ui05 保留工具仍用它）与显式退出到原生会话的入口。预览壳本身不再生产默认装载，仅开发验收时可用。
- 视图插件 `registry-shim` 只导入 `ui02`、`ui05`、`ui06` 的 `register.tsx`，构建只打包 4 份 CSS（super-workbench + ui02/05/06）；`lib/client.js` 从约 845KB 降到约 569KB。插件移除 43 计数角标与“全部视图”入口文案，开发入口明确标注预览资产数量。
- `server/workbench-app/adapter.ts` 的 `DEFAULT_WORKBENCH_PLUGINS` 只保留 brand/memory/knowledge/business；`scripts/build-workbench.mjs`/`start-workbench.mjs` 默认不再构建 views，需要开发验收时用 `node scripts/build-workbench.mjs workbench-views`。系统概览把 views 标成“27 个开发预览资产，默认未启用”，空间 E2E 断言生产侧栏没有预览入口。
- 更新 `tests/local/workbench-views/plugin-static.test.mjs` 与 `tests/local/workbench-app/adapter.test.ts`：检查 27 个保留项、3 个 owner、移除项源码不存在、默认插件列表不含 views、显式开发装载仍可工作、CSS 限域与无网络/新 React root 等边界。

**未做/留待后续：** 27 个保留资产尚未逐页接真实业务动作与原生入口，正式三视图、五套模板、工具任务面板与空间/主题整合分别属于第 06–09 步；本轮没有删除用户数据、官方功能或其他插件。
