# 创作页

[页面清单](pages.ts)登记 17 个入口，[StudioHost](StudioHost.tsx)按 `pageId` 分发，`null` 显示目录。`ready` 只表示页面可打开。

- [复原页](restored/)（17）：全部 17 个创作页均已接入统一单行顶栏（[共享外框](restored/shared/restored.tsx)、[控件](restored/shared/controls.tsx)、[历史规范](restored/shared/history.tsx)）：全宽纯标题顶栏、32px 操作、居中/可拖拽分栏内容、浅深色自适应。`直播脚本` 浅色为薄荷绿清新配色，深色为海军蓝导播台。不恢复旧首页、账号资产、会员、IP 口播、视频工厂或剪辑页。

## 创作页历史记录存储规范

- **统一 UI**：顶栏使用 `[ 创作 | 历史 ]` 分段切换（`StudioViewSwitch`，窄屏回退 `StudioViewCompactSelect` 不截断文字）；历史视图统一渲染全页 `StudioHistoryView`（搜索、条数、保存当前、清空、恢复到创作、删除）。
- **存储位置与隔离键**：浏览器 `localStorage`（受限时自动降级为内存 Map），键格式固定为 `no996:studio:history:v1:<spaceId>:<pageId>`，严格按空间与页面隔离。
- **容量与数据结构**：每页最多保留 **30 条**（最新在前，FIFO 淘汰）。每条记录结构：
  `{ id: string, pageId: string, title: string, summary?: string, savedAt: number, data: T }`。

## 草稿与执行

[宿主](../studio-main.tsx)的「带到 AI 对话」只打开官方对话并尝试写入草稿，失败时尝试复制，不自动发送。草稿按空间、项目与页面隔离；当前宿主项目为 `null`。失败保留输入，忽略迟到结果。

宿主另行注入[执行适配器](studio-execution-bridge.ts)，按[页面配方](studio-recipes.ts)组织输入。逐页核实按钮是否接入、会话归属、取消与恢复、真实结果和附件；不能凭状态栏或 `presetId` 判定交付。预设、Skill、版本与权限由宿主核验，不恢复旧 API、任务库或第二套发送链路。

按[路线图](../../../../../docs/super-workbench-plan.md#roadmap)先验标题与产品图。人设与长期偏好经确认后写 MyBrain，保留来源、范围和版本；产品与素材按知识库 ID 和版本引用，不另存人设库。图片认官方工具回执与附件，音视频须先核实工具和授权。采集、历史、改写对照、导出和发布不能从页面外观推定可用。真实调用、上传、迁移和发布另批。

## 回归

仓库根运行 `node plugins/workbench-brand/scripts/build-client.mjs`、`npm run typecheck` 和 `node --test tests/local/rework/studios.test.mjs tests/local/rework/restored-studios.test.mjs`。用[浏览器用例](../../../../../tests/local/rework/studios-browser.test.mjs)检查浅深色、390/860/1440px、键盘、减少动画、侧栏与卸载样式。离线测试不代表真实模型验收。
