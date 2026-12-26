# 创作页

[页面清单](pages.ts)登记 **17** 个创作入口：本轮统一改造的 12 页是 `titles`、`moments`、`persona`、`product-hub`、`product-images`、`posters`、`poster-remake`、`detail-page`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article`；`copy`、`extension`、`voice`、`digital-human`、`position` 保留兼容。`position` 继续并入产品中心，旧链接与历史仍可读。[StudioHost](StudioHost.tsx) 按 `pageId` 分发，`null` 显示目录；`ready` 只表示页面可打开，不代表 AI 执行已就绪。

- [复原页](restored/)统一复用 [共享外框](restored/shared/restored.tsx)、[共享历史](restored/shared/history.tsx)、[公共控件入口](../../../../../shared/workbench-ui/client/ui.tsx)：单行顶栏、紧凑正文、按需视图切换。`StudioHistoryView` 有 `pageId` 时默认展示该页已完成任务，并单独保留“作品版本”；`position` 等旧入口不伪造新 scope 写入。
- **样式边界**：页面根 `RestoredRoot` 自带 `.wb-ui`；`shared/workbench-ui/client/tokens.css` 是控件外观唯一来源。工坊 CSS 只写布局与领域可视化，不以 `.wb-*` 覆盖公共控件外观，不给有皮肤的公共控件挂领域皮肤类。领域行/卡/点击元素用 `Pressable` + 领域类。

## 页面职责与公共能力

| 能力 | 复用入口 | 约束 |
|---|---|---|
| 外壳 / 工具栏 | `restored/shared/restored.tsx`、`shell/`、`StudioTopbarExtras*` | 标题与紧凑操作放公共顶栏；不再堆宣传大字、英文副标、工坊序号或重复状态卡 |
| 历史与版本 | `restored/shared/history.tsx`、`shared/history/*` | 页面把稳定 `pageId` 交给 `StudioHistoryView`；选中精确按 ID，目标缺失不回落首项 |
| 已完成任务 | `stage3/taskCenter/bridge.ts` `openTaskCenterView`、`shared/history/task-model.ts` | 复用官方任务投影与真实 Studio 交付台账；不新建任务库或调度器 |
| AI 候选审阅 | `restored/shared/candidate/{model,review,use-undo}`、各页 `candidate.ts` | AI 回包先当候选；按稳定目标 ID 与基线校验，采用/放弃/另存后才改稿，可撤销 |
| 执行 | `studio-action.ts`、`studio-execution-bridge.ts`、`studio-recipes.ts` | 真实执行只走注入适配器和核验回执；无适配器、无权限、无工具时不得伪造结果 |
| 交接原生对话 | `studio-handoff-target.ts`、`restored/shared/shell/handoff.ts` | 三态 `placed/copied/failed` 分开报；只写未发送草稿/附件；定向改写必须绑定已授权目标会话 |
| 知识引用 | `studio-knowledge*.ts`、`StudioKnowledgePicker` | 已加载目录与本稿选用分开；失效/缺权限引用单条移除或重选，校验失败不启动执行 |
| 资料与导出 | 各页纯模型与本地下载适配 | 只导出已确认/已核验内容；缺图、缺屏、未确认项必须标明，不把草稿标成已归档/已发布 |

## 草稿与存储

- 草稿、历史、运行与请求都由宿主存储权威保存：`server/panels/studio.ts` 的 `/local/v1/panels/studio` 按空间与 `pageId + projectId` 分 scope（同一 scope 当前一份 draft、最多 500 条 history/runs、单份 data 48 KiB）。浏览器侧只经 `useStudioHistory` 和注入的 `StudioStorage` 读写，不各自写 `localStorage`、不另建产品库/历史库。
- 行级稳定 ID 必须随草稿往返（如标题 `items[].id`、脚本 `segments[].id`、正文块 ID），排序/改写/交接按 ID 找目标；不能依赖数组下标或标题文本。
- 多文档并行持久化（例如同项目同页多产品独立草稿）受现有单 draft scope 限制；在存储升级获批并完成前，不得用拼 `projectId`、额外 `localStorage` 或内存壳冒充已持久化多产品。

## 新页面接入顺序

完整可复制步骤见 [创作页开发与复用指南](../../../../../docs/STUDIO-PAGE-DEVELOPMENT.md)。核心顺序：注册 `pageId` 与能力 → 接 `RestoredRoot/RestoredHeader` 与 `StudioViewSwitch` → 定义纯模型/归一化与稳定 ID → 接 `useStudioHistory` 与 `StudioHistoryView` 并独立保存版本 → 接候选审阅/撤销 → 接执行桥、交接与知识守卫 → 导出与异常状态 → 纯逻辑/SSR/隔离浏览器/真实宿主分层验证。

## 回归

仓库根运行 `npm run build`、`npm run typecheck`、`npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`，以及纯 Node/SSR 回归（例如 `node --experimental-strip-types --test tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs tests/local/rework/studio-candidate.test.mjs`）。`StudioHost` 未知 id 显示诚实缺失页；目录/缺失页与执行状态栏使用 [host.css](host.css)。纯 Node/SSR 测试不等于浏览器视觉、真实模型、真实目标宿主验收，证据必须分层记录。
