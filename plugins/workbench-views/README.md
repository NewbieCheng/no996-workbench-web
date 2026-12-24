# @no996/workbench-views

DSH Web `0.3.0-rc.4` **开发预览专用**，不在生产默认插件列表。27 个离线预览（43 → 27）仅用虚构样例，必须标明未接线。页面内的对话、任务、审核和草稿只在内存中演示；刷新或停用即清空。不请求服务、启动模型、写库、支付或发布，不接管官方审批。

## 构建和加载

仓库根的默认构建跳过本包。可在插件目录执行 `node scripts/build-client.mjs`，或在仓库根执行：

```sh
node scripts/build-workbench.mjs workbench-views
npm run typecheck
node --test tests/local/workbench-views/plugin-static.test.mjs tests/local/workbench-app/adapter.test.ts
```

仅在临时 `DSH_HOME` 验收：在[装配器](../../server/workbench-app/adapter.ts)的 `createOfficialRuntimeFactory` 调用参数 `pluginSpecs` 中显式加入 `{ id: 'no996-workbench-views', dir: 'plugins/workbench-views' }`，不要修改 `DEFAULT_WORKBENCH_PLUGINS`。移除该项并重启即可回退。静态测试不证明独立 profile 安装、真实浏览器或业务执行已通过。

## 预览范围

[注册表](src/client/registry-shim.ts)只引入[原有页面](../../src/features/)按业务域划分的三组注册文件，各 9 项：

- **operations（经营协作）**：平面指挥、3D 空间、团队沟通、我的团队、岗位预设、编辑架构、我的项目、我的任务、待我审核。
- **content-studios（内容创作）**：人设账号卡、人设档案、产品中心、产品定位、爆款标题、视频脚本、直播脚本、小红书工坊、公众号工坊。
- **media-studios（媒体工坊）**：我的面板、产品细节图、模板海报、海报复刻、电商详情页、朋友圈运营、配音工坊、数字人、采集与素材。

## 运行边界

- [构建脚本](scripts/build-client.mjs)输出 `lib/client.js`，复用官方 React 与模块加载器。内存路由 `?swb=<id>` 不改浏览器历史，主题只走 `ctx.theme`。品牌图形内联；PostCSS 限定 `[data-no996-views]`，深色兼容 `body[data-ds-dark-theme]`，拒绝未限域选择器和全局样式导入。
- [Client](src/client/index.tsx)追加 `sidebar.panellist`、同 ID 的 `main`（`no996.workbench.views`）和 `conversation.input.right` 快捷入口，不切换默认首页。切回原生对话时 `main` 会卸载，因此用 `shell.overlay` 的 portal 保留页面状态，按主列位置显示，不另起 React 根或 iframe。卸载时通过 `ctx.effect` 释放插槽、样式、监听和挂载节点。
- 预览壳与离线页面的按钮、输入框、文本域、下拉和勾选统一复用 `shared/workbench-ui/client/ui.tsx` 公共控件；预览根带 `wb-ui` 类，挂载时通过 `acquireSharedStyle()` 引用计数注入共享 tokens，并在 `ctx.effect` 清理时释放。共享 tokens 不并入 PostCSS 限域的预览 CSS。
