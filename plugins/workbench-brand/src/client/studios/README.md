# 创作页

[页面清单](pages.ts)登记 17 个入口，[StudioHost](StudioHost.tsx) 按 `pageId` 分发，`null` 显示目录。`ready` 只表示页面可打开。

- [复原页](restored/)：全部 17 个创作页均接入统一单行顶栏（[共享外框](restored/shared/restored.tsx)、[历史规范](restored/shared/history.tsx)）与唯一公共控件入口 [shared/workbench-ui/client/ui.tsx](../../../../../shared/workbench-ui/client/ui.tsx)：全宽纯标题顶栏、32px 操作、居中/可拖拽分栏内容、浅深色自适应。`直播脚本` 浅色为薄荷绿清新配色，深色为海军蓝导播台。不恢复旧首页、账号资产、会员、IP 口播、视频工厂或剪辑页。
- **样式边界**：页面根 `RestoredRoot` 自带 `.wb-ui`；`shared/workbench-ui/client/tokens.css` 是控件外观唯一来源。工坊 CSS 只写布局与领域可视化，不以 `.wb-*` 覆盖公共控件外观，不给有皮肤的公共控件挂领域皮肤类，不做裸元素级重置；领域行/卡/点击元素用 `Pressable` + 领域类。`shared-controls.css` 仅保留布局适配。

## 创作页历史记录存储规范

- **统一 UI**：顶栏 `[ 创作 | 历史 ]` 分段切换使用公共 `Segmented`（`appearance="toolbar"`）；窄屏回退 `StudioViewCompactSelect`，它仅薄委托公共 `Select`。历史视图统一渲染全页 `StudioHistoryView`（搜索、条数、保存当前、清空、恢复到创作、删除）。
- **存储位置与隔离键**：浏览器 `localStorage`（受限时自动降级为内存 Map），键格式固定为 `no996:studio:history:v1:<spaceId>:<pageId>`，严格按空间与页面隔离。
- **容量与数据结构**：每页最多保留 **30 条**（最新在前，FIFO 淘汰）。每条记录结构：
  `{ id: string, pageId: string, title: string, summary?: string, savedAt: number, data: T }`。

## 草稿与执行

[宿主](../studio-main.tsx)的「带到 AI 对话」只打开官方对话并尝试写入草稿，失败时尝试复制，不自动发送。草稿按空间、项目与页面隔离；当前宿主项目为 `null`。失败保留输入，忽略迟到结果。

宿主另行注入[执行适配器](studio-execution-bridge.ts)，按[页面配方](studio-recipes.ts)组织输入。逐页核实按钮是否接入、会话归属、取消与恢复、真实结果和附件；不能凭状态栏或 `presetId` 判定交付。预设、Skill、版本与权限由宿主核验，不恢复旧 API、任务库或第二套发送链路。

人设与长期偏好经确认后写 MyBrain，保留来源、范围和版本；产品与素材按知识库 ID 和版本引用，不另存人设库。图片认官方工具回执与附件，音视频须先核实工具和授权。采集、历史、改写对照、导出和发布不能从页面外观推定可用；真实调用、上传、迁移与发布另行授权。

## 回归

仓库根运行 `npm run build`、`npm run typecheck`、`npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`，以及纯 Node/SSR 回归 `node --experimental-strip-types --test tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs`。`StudioHost` 只按 `pageId` 渲染已接入的复原页，未知 id 显示诚实缺失页；目录/缺失页与执行状态栏使用 [host.css](host.css)，共享控件的布局适配统一位于 [shared/shared-controls.css](restored/shared/shared-controls.css)（不承载控件皮肤，不覆盖公共控件外观）。纯 Node/SSR 测试不代表浏览器视觉、真实模型或真实 Host 验收；需要时另行授权补充浏览器用例。
