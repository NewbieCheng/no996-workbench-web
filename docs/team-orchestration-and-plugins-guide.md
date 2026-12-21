# 预装插件、左侧栏动态插件区与总控台三视图联动指南

> 本文档说明本次改造后的三套核心机制：**默认预装插件登记**、**左侧栏「插件拓展」动态接入**，以及 **总控台「真实运行态 + 可替换演示模式」三视图全联动**。所有真实能力均直接复用现有 DSH Host 与 `/local/v1/*` 接口，不造假后端。

---

## 一、默认预装插件清单与扩展机制

### 1.1 应用启动默认预装清单

在根 `package.json` 安装并在 `server/workbench-app/adapter.ts` 的 `DEFAULT_WORKBENCH_PLUGINS` 中统一声明，每个空间首次启动时通过官方 CLI `dsh plugin --profile web add <目录>` 登记到空间独立 `<DSH_HOME>/profiles/web/`：

| 插件 ID | npm 包名 / 本地目录 | 作用 | 是否默认预装 |
|---|---|---|---|
| `no996-codex-subscription` | `dsh-codex-subscription@3.4.0` | ChatGPT / Codex 订阅连接与 `codex_image_generate` 出图能力 | 是 |
| `no996-workbench-memory` | `plugins/workbench-memory` | 我的记忆面板（直连 MyBrain 唯一正式库） | 是 |
| `no996-workbench-knowledge` | `plugins/workbench-knowledge` | 知识库面板（本地资料检索与授权归集） | 是 |
| `no996-video-editor` | `@newbiecheng/dsh-no996-editor@0.31.0` | 视频创作台（不加班剪辑），提供 `no996-openfilm` 面板与 `openfilm-video-editing` 预设 | 是 |
| `no996-workbench-team-presets` | `plugins/workbench-team-presets` | 总控台原生协作预设（团队主管、文本、图片、独立审核） | 是 |
| — | `dsh-opencode-go` | 可选文本/识图模型插件 | **否（可选）** |

> 空间级禁用与回退：`shared/space-contract.ts` 的 `WORKBENCH_PLUGIN_POLICY_IDS` 已包含上述全部预装插件 ID 及包名别名，支持 `--disable-plugin` 与 `--baseline` 独立回退。

### 1.2 如何新增第 N 个内置 npm DSH 插件（2 步）

1. 在根 `package.json` 的 `dependencies` 添加该 npm 包并执行 `npm install`。
2. 在以下三处各加一行：
   - `server/workbench-app/adapter.ts` → `DEFAULT_WORKBENCH_PLUGINS`（填 `{ id, packageName }`）
   - `server/workbench-app/bundle-registration.ts` → `WORKBENCH_BUNDLE_PLUGIN_IDS`
   - `shared/space-contract.ts` → `WORKBENCH_PLUGIN_POLICY_IDS` 与 `WORKBENCH_PLUGIN_POLICY_ALIASES`

`discoverPluginRows` 已支持通过 `packageName` 自动定位 `node_modules` 包目录，并兼容 `exports["."]` 入口声明。

### 1.3 后续用户自行安装插件的自动行为

- **带界面的插件**（注册了 `sidebar.panellist` + `main`）：启用后自动出现在默认展开的左侧 **「插件拓展」** 分组，保留插件自带图标与标题，自动打上短暂 `NEW` 徽标（点击一次即消），自动接入顶部 `Ctrl+K` 全局搜索、拖拽跨组排序及 64px 窄图标栏。
- **纯能力/仅配置插件**（未注册侧栏面板的外部插件，如 `dsh-codex-subscription`）：由 `workbench-sidebar` 通过官方 `remote.pluginManager.listBundles()` 感知，在「插件拓展」底部以紧凑配置行展示，点击打开官方「插件」管理页。
- **设置页说明**：原「模型接入」设置页已移除并重做为 **「预装与扩展插件」**（`ExtensionsSettingsSection.tsx`），明确工作台不代管模型接入与密钥，统一引导至官方「设置 → 模型」与「插件」页。

---

## 二、总控台「不加班剪辑」节点与三视图全联动

### 2.1 `openfilm-video-editing` 真实预设接入

- `shared/team-presets.ts` 声明 `TEAM_VIDEO_PRESET = 'openfilm-video-editing'`（引用自 `@newbiecheng/dsh-no996-editor`，不在本仓库重复定义）。
- `scripts/generate-team-presets.mjs` 将 `openfilm-video-editing` 加入 `no996-team-lead` 的 `allowedAgentPresets` 白名单。
- `shared/team-architectures.ts` 新增 `multimedia`（「全案影音交付」）协作架构，包含 `视频剪辑师` 节点。
- 在总控台任意视图点开该节点，右侧 `RoleDetail` 抽屉提供 **「打开视频创作台」** 按钮，直接切换到 `no996-openfilm` 原生面板。

### 2.2 统一编排契约与演示模式操作

三视图（**平面指挥 / 3D 空间 / 工作群**）共享同一份 `OrchestrationSnapshot` 状态源：

| 视图 | 真实运行模式 (`source: 'live'`) | 演示模式 (`source: 'demo'`) |
|---|---|---|
| **平面指挥 (`plane`)** | `PanoramaCanvas` 显示真实 KPI、双核流光连线与部门/岗位状态；右上角可随时切回 `BoardCanvas` 自由画布 | 完整演练 6 部门协同（拍板定方向 → 总参谋/调度员双核 → 可展开部门与 Agent 进度条 → 等你审阅互动拍板 → 最终成果汇报） |
| **3D 空间 (`island`)** | 保持 `visibleSeats` fail-closed 规则，仅展示真实在岗成员与交接飞行 | 7 个工位同步映射当前活跃 Agent，每次阶段派发/交接触发 3D 飞行动画，支持「环绕表演」自动旋转（拖拽时自动暂停） |
| **工作群 (`group`)** | **100% 保留官方原生 `conversation.content` 对话组件，不重画聊天** | 显式标注「演示剧本 · 可替换数据」，实时滚动群协作流、工具调用卡片、交接通知与汇报；点击左侧任意 Agent 可筛选其执行明细 |

**演示控制条操作**（点击总控台顶栏 **「演示模式」** 开启）：
- **播放 / 暂停 / 上一步 / 下一步 / 重置 / 循环**：任意阶段切换视图（平面 ↔ 3D ↔ 工作群）均无缝保持进度、选中节点与拍板结果。
- **切换剧本**：内置 `新品全渠道发布全案`（含商务部、内容部、视觉设计部 Codex 生图、视频制作部不加班剪辑、产品运营部、法务审核部）与 `企业日常经营协同`（总裁办、内容部、产品部、产品教研部、学习部、法务部）。
- **替换剧本 JSON**：点击 **「替换剧本 JSON」** 可直接修改或粘贴自定义 JSON（仅保存在浏览器 `localStorage`，随时一键「恢复默认剧本」）。

### 2.3 `OrchestrationScenario` JSON 核心字段速查

```json
{
  "id": "custom-demo",
  "version": 1,
  "title": "AI 团队协作全景 · 自定义场景",
  "subtitle": "一句话副标题",
  "ownerTitle": "老板 · 拍板定方向",
  "ownerSubtitle": "调度员查证后交成品，总参谋终审后汇报给你",
  "advisorName": "总参谋",
  "dispatcherName": "调度员",
  "knowledgeAssets": 24,
  "connectedSources": 4,
  "totalSources": 5,
  "departments": [
    { "id": "dept-biz", "name": "商务部", "badgeChar": "商", "summary": "合作与渠道策略", "accent": "#6366f1", "memberRoleIds": ["biz-lead"] }
  ],
  "roles": [
    {
      "roleId": "biz-lead",
      "departmentId": "dept-biz",
      "name": "商务策略官",
      "roleTitle": "商务策略",
      "presetId": "no996-text",
      "workstation": 0,
      "initialAction": "待命中",
      "defaultSteps": [{ "label": "检索历史数据", "tool": "knowledge_search" }]
    }
  ],
  "stages": [
    {
      "id": "s1",
      "title": "阶段标题",
      "durationMs": 3500,
      "activeEdges": [{ "fromId": "boss", "toId": "dispatcher", "direction": "dispatch" }],
      "agentUpdates": [{ "roleId": "biz-lead", "status": "running", "currentAction": "执行中…", "progress": 60 }],
      "transfer": { "from": "biz-lead", "to": "legal-reviewer", "label": "提审" },
      "events": [{ "kind": "dispatch", "label": "派发任务", "actorName": "老板" }],
      "messages": [{ "channelRoleId": "all", "senderRoleId": "dispatcher", "senderName": "调度员", "senderDept": "指挥中枢", "kind": "dispatch", "text": "已开始执行" }]
    }
  ],
  "finalReport": {
    "headline": "全案交付完成",
    "highlights": ["要点 1", "要点 2"],
    "metrics": [{ "label": "协作部门", "value": "6 个" }]
  }
}
```

---

## 三、真实后端接口映射对照表（零造假轮子）

演示模式仅替换前端数据源，正式运行模式直接对接仓库已有真实接口：

| 视图元素 / 能力 | 真实后端接口（已有，未新建假接口） |
|---|---|
| 团队成员与共享任务投影 | 官方 `/api/agentTeams/*`（由 `stage3/api.ts` 的 `getTeamProjection` 读取） |
| 会话运行状态与脉冲灯 | 官方 `uiSession.sessionStatus` & `/api/session/*` |
| 组织模板与角色绑定 | `GET /local/v1/stage3/templates`、`GET /local/v1/stage3/state`、`POST /local/v1/stage3/bindings/resolve` |
| 交付物与待审阅汇总 | `/local/v1/deliverables/*`、`GET /local/v1/system/overview` |
| 预装与扩展插件状态 | 官方 `remote.pluginManager.listBundles()` |
| 视频剪辑节点能力 | `@newbiecheng/dsh-no996-editor` 提供的 `openfilm-video-editing` 预设与 `no996-openfilm` 面板 |
| Codex 出图节点能力 | `dsh-codex-subscription` 提供的 `codex_image_generate` 工具 |

---

## 四、未来下线演示模式的步骤（保留 100% 正式联动）

演示壳与正式联动完全解耦。后续不需要演示模式时，只需：
1. 删除以下两个纯演示文件：
   - `plugins/workbench-brand/src/client/stage3/orchestration/demoScenarios.ts`
   - `plugins/workbench-brand/src/client/stage3/orchestration/demoEngine.ts`
2. 移除 `Stage3Home.tsx` 中的 `demoEnabled` 状态、顶栏「演示模式」按钮、播放控制条与 JSON 编辑弹窗，保留 `liveSnapshot` 直接传入三视图。
3. `types.ts`、`liveAdapter.ts`、`PanoramaCanvas.tsx`、`Stage3Island.tsx`（含环绕旋转）、`groupWork.tsx`（真实官方对话）、`boardDetail.tsx`（运行透视抽屉）全部原样留作正式生产能力。
