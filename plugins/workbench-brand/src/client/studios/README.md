# 创作页

[页面清单](pages.ts)定义 17 个业务入口，[StudioHost](StudioHost.tsx)按 `pageId` 渲染页面，`null` 显示目录。`ready` 表示页面可用，不表示已接通模型。

- 页面实现：[基础资料](pages/foundation.tsx)、[图片](pages/visual.tsx)、[文案](pages/content.tsx)、[音视频与素材](pages/media.tsx)。标题与朋友圈共用 [StudioPage](StudioPage.tsx) 和 [内容创作预设](presets.ts)。
- [宿主适配](../studio-main.tsx)只在用户选择「带到 AI 对话」后打开官方会话，尝试写入草稿，无法写入时尝试复制。不会自动发送、保存正式数据或发布。
- [执行契约](types.ts)与[执行逻辑](execution.ts)供授权适配器使用。当前宿主未注入执行器。草稿按空间、项目与页面隔离，失败保留输入，忽略迟到结果。

针对性验证：`node --test tests/local/rework/studios.test.mjs`；浏览器用例见 [studios-browser.test.mjs](../../../../../tests/local/rework/studios-browser.test.mjs)。
