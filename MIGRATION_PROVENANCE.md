# 来源与许可

- **官方底座**：`@deepseek-ai/dsh`、`@deepseek-ai/dsh-web-app`、`@deepseek-ai/dsh-web-frontend` 锁定 `0.3.0-rc.4`。运行和构建依赖见 [package.json](package.json) 与 [锁文件](package-lock.json)，保留各自许可。独立启动官方 Web Host，不改官方源码。
- **供应商**：[dsh-codex-subscription](https://github.com/WSL043/dsh-codex-subscription) `3.4.0`（`openai-codex`）、`dsh-opencode-go` `0.7.4`、豆包工作（包名、版本与来源待核）。本机兼容不等于已获分发权；按[补丁登记与升级必检项](docs/DEVELOPER-GUIDE.md#patch-registry)核准来源、许可与安装方式，不分发账号、凭据或 OAuth 令牌。
- **[3D 小岛](plugins/workbench-brand/src/client/stage3/island/)**：本项目 Git `9b985296230aa0612e97eaaad372128b56e18cb9:src/features/home/island`，tree `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5`，18 个原始文件。MIT License，Copyright (c) 2026 huxint。保留 LICENSE、4 张日夜 WebP 与首版模型，适配昼夜、工位和可见性；原始与批准差异哈希见[小岛测试](tests/local/workbench-stage3/island.test.mjs)。`three` 与 `@types/three` 使用 MIT 许可。
- **界面与素材**：[离线预览](src/features/)来自负责人提供的协作副本和 UI 补丁，仅复用界面、交互与虚构样例。预览包内联 [品牌图形](public/brand/logo-symbol-color.svg)；品牌插件使用自有标识，[设计令牌](plugins/workbench-brand/src/client/design-kit/tokens.css)标注来源为 `NewbieCheng/no996-design-kit@db44cac`。
- **项目自有实现**：MyBrain 与 No996 Memory Engine 由记忆插件复用，[引擎源码](server/memory-engine/index.ts)保留 Markdown 协议参考说明，不含旧 Mnemon 副本。业务插件复用本仓团队、面板、交付与共享合同。

引入外部代码或素材前补齐来源、署名与许可依据。
