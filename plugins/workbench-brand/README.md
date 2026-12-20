# @no996/workbench-brand

官方 DSH Web `0.3.0-rc.4` 的品牌与业务界面插件。启动器通过 overlay 加载；不提供独立 Host 服务，不接管聊天或侧栏根槽。

| 入口 | 职责 |
|---|---|
| [Client 注册](src/client/index.tsx) · [令牌](src/client/tokens.ts) | 品牌、主题、总控台初始落点、主面板、设置与输入区快捷入口 |
| [业务导航](src/client/sidebar/) | 面板和空间级偏好；侧栏容器与拖排由[独立侧栏](../workbench-sidebar/README.md)负责 |
| [总控台](src/client/stage3/) · [对话](src/client/chat/) | 平面指挥、3D 工位和工作群共享官方会话与团队状态 |
| [创作页](src/client/studios/README.md) · [供应商](src/client/providers/) | 草稿交接与模型接入面板；不另建登录或发送链路 |

在仓库根执行 `node plugins/workbench-brand/scripts/build-client.mjs`，产物为 `lib/client.js` 和 source map。静态自检用 `node plugins/workbench-brand/scripts/check-package.mjs`。重启 Host 后验证；`npm start -- --disable-plugin no996-workbench-brand` 可对照停用效果，检查主题、样式和入口恢复。
