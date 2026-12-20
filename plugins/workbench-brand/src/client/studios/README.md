# 创作工具页面模块（studios）

`plugins/workbench-brand/src/client/studios/` 是可嵌入品牌工作台的创作业务页面模块，按
`docs/rework/15-studios.md`、`14-panels.md`、`10-routing.md` 建立。模块不直接调用模型、
网络、登录、浏览器存储或发布接口；所有结果与草稿只在本页内存中，刷新/关闭即丢失。

## 当前交付边界

- **已可用（2 页）**：`titles` 爆款标题、`moments` 朋友圈运营。共用 `StudioFrame`、
  `StudioPage` 表单、`StudioWorkspace` 草稿/版本编辑器和同一个 `content-creation` 内容创作预设概念。
- **占位（15 页）**：`persona`、`product-hub`、`product-images`、`posters`、`poster-remake`、
  `detail-page`、`position`、`video-script`、`live-script`、`xiaohongshu`、`wechat-article`、
  `copy`、`voice`、`digital-human`、`extension`。仅保留稳定入口清单和明确占位态，不渲染表单或伪动作。
- `STUDIO_PAGES` 顺序与 `15-studios.md` 表格一致，共 17 项；`STUDIO_PAGES[].status` 为
  `ready` 或 `planned`，供侧栏/导航与目录区分。

## 宿主接入 API

```ts
import {
  STUDIO_PAGES, STUDIO_GROUPS, STUDIOS_CSS, StudioHost,
  type StudioContext, type StudioActions, type StudioPageId,
} from './studios/index.ts'

<StudioHost
  pageId={selectedPageId /* StudioPageId | null；null 显示 17 页目录 */}
  context={studioContext}
  actions={studioActions}
/>
```

- `context`（`StudioContext`）：`spaceId`、`projectId`、`projectName`、`products`、`personas`
  （可取消的短引用 `{ id, label, version? }`）、`defaultProductId`、`defaultPersonaId`、
  可选 `prefill`（仅预填可编辑字段）、`execution`（已授权执行适配器）、`executionTimeoutMs`。
- `actions`（`StudioActions`）：
  - `bringToConversation(handoff)`：用户明确点击「带到 AI 对话」时调用。`handoff` 含
    `kind: 'no996-studio-handoff'`、`pageId`、`presetId`、`methodId`、`mode`、
    `draftId`、`version`、`projectId`、`spaceId`、`items`、`selectedItemIds`、`form`、
    `draftText`。宿主负责打开/挂载官方对话并把 `draftText` 交给用户确认；模块不自动发送。
    可返回 `Promise`，超时/失败会保留草稿并如实提示。
  - `onBack()`：返回工作台；模块在卸载时把当前草稿写回内存 store，同一
    space + project + page 再次进入会恢复。
  - `notify(message, tone)`、`onSelectPage(pageId)`（目录点击）。
- `StudioContext.execution`（`StudioExecutionAdapter`）：只有 `status()` 同步返回
  `{ state: 'ready' }` 才显示「已连接 AI 执行」，此时主操作是生成并调用
  `submit(input, { signal, timeoutMs })`；点击前会重新校验 `status()`。`input` 含
  `presetId: 'content-creation'`、`methodId`（`titles` / `moments`）、`mode`
  （`generate` / `rewrite`）、显式引用与参数。真实 Skill ID/版本由 R 与宿主适配器核验后记录，
  本模块不声明任何 Skill 已安装。
- 样式：`StudioHost`/`StudioFrame` 按挂载引用计数自动注入并卸载
  `<style data-no996-studios>`；如外壳把 `STUDIOS_CSS` 合并进主样式节点，可传
  `injectStyle={false}`。
- 其他导出：`TitlesStudio`、`MomentsStudio`、`StudioPage`、`StudioFrame`、`StudioWorkspace`、
  `StudioPlaceholder`、`StudioIcon`、`StudioDirectory`、`StudioMissing`、`STUDIO_METHODS`、
  `CONTENT_CREATION_PRESET`，以及 `model.ts` / `execution.ts` / `draftStore.ts` / `clipboard.ts`
  中的纯函数（便于宿主与测试复用）。

## 行为约束

- 未连接执行时明确显示「未连接 AI 执行」，主操作是「带到 AI 对话」，只调用宿主 fallback，
  不显示任何伪造成品、进度、成功或发布。
- 表单可编辑：主题/今天想说什么（唯一必填）、产品引用/手写、人设引用/手写、目标/平台；
  引用可查看和取消；次要参数（数量、语气、限制 / 风格、篇幅、计划节奏）默认折叠。
- 草稿区只来自用户手写或真实 `completed` 回执；标注「仅内存草稿」「未保存到正式数据」。
  支持逐条编辑、真实剪贴板复制、删除、最多 20 个本地版本；覆盖当前草稿前必须确认。
- 朋友圈「自然一点」只针对选中的那一条：未连接时准备不含其它草稿的交接；连接时先呈现
  原文/建议对照，确认后才替换，等待期间草稿变化会丢弃晚到建议。
- 请求有 45s 默认超时（可配）、取消按钮与 Esc 取消、单飞防重复、卸载中止与定时器清理；
  切换项目/空间 remount 并隔离草稿，晚到结果不会落入其它项目。
- 窄屏（390px 无横向溢出）、深浅主题对比度、减少动效、焦点样式与 ARIA 状态在样式与组件内处理。

## 本地验证

```sh
node --experimental-strip-types --test tests/local/rework/studios.test.mjs
node --experimental-strip-types --test tests/local/rework/studios-browser.test.mjs
```

`studios-browser.test.mjs` 使用本机 Chrome headless 加载内存 esbuild 包，无 DSH 启动、无模型
调用、无外网请求；Chrome 不可用时该文件会明确跳过。
