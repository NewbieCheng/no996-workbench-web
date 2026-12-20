# 迁移来源与许可

更新：2026-12-19（V3.0 旧版彻底退役后）

- **官方 DSH Web 底座**：通过 npm 锁定依赖 `@deepseek-ai/dsh@0.3.0-rc.4`、`@deepseek-ai/dsh-web-app@0.3.0-rc.4`、`@deepseek-ai/dsh-web-frontend@0.3.0-rc.4`。工作台独立启动官方 Web Host，不修改或打包其源码，不携带账号、密钥或 Cookie。
- **供应商/订阅插件**：已知目标 `dsh-codex-subscription@3.4.0`（provider `openai-codex`，来源 [WSL043/dsh-codex-subscription](https://github.com/WSL043/dsh-codex-subscription)）与 `dsh-opencode-go@0.7.4`（provider `dsh-opencode-go`，文本/识图/编排首选 `deepseek-v4.1-flash`）；新增豆包工作，包名、版本、来源和适配待核。三者均按[专项](docs/phases/03-providers.md)先核分发权及安装方式，预装是目标而非现状，不重分发账号、凭据或 OAuth 令牌。
- **首版 3D 小岛（已核验来源，第 06 步已移植接线）**：本项目 Git `9b985296230aa0612e97eaaad372128b56e18cb9:src/features/home/island`，tree `f6499d4e4896ffb2d57ad6ba7a5062b5e7c26de5`（18 文件），目录 MIT License，Copyright (c) 2026 huxint。第 06 步移植到 `plugins/workbench-brand/src/client/stage3/island/`，保留 LICENSE、4 张日夜 WebP 与首版造型/模型源码（15 个首版文件字节一致，`stage.ts`/`environment.ts` 仅改 daylight import 一行），新增 `daylight.ts`/`seating.ts` 适配；根依赖声明并安装 `three@0.185.1` / `@types/three@0.185.0`（MIT），esbuild 以 `.webp: dataurl` 打入品牌客户端并注入小岛 CSS。核验记录见[第 05 步来源核验](docs/probes/3d-source-05.md)、[移植探针](docs/probes/island-port-06.md)与[专项](docs/phases/03-home.md)；仅取独立视觉模块，不恢复旧应用链。
- **43 视图预览源码**：`src/features/super-workbench/` 与 `src/features/super-workbench-pages/` 依据项目负责人提供的协作副本和分页面 UI 补丁整理为本地 React/CSS 参考页；只取界面与交互，使用虚构样例与页内状态。未迁入旧后台、旧登录、真实账号/支付、个人素材或旧业务存储。`plugins/workbench-views` 仅打包这些现有源码并做官方主题/样式作用域适配。
- **品牌与素材**：`public/brand/logo-symbol-color.svg` 是预览构建时读取并由 views 插件内联的项目品牌素材；`plugins/workbench-brand` 内联自有品牌图形与令牌。其余旧版 `public/desktop/`、字体、许可素材与设计档案已随旧版删除。
- **No996 Memory Engine / MyBrain**：`server/brain/` 与 `server/memory-engine/` 为本项目业务代码，由 `plugins/workbench-memory` 复用并打包进 Host 插件；算法来源说明保留在 `server/memory-engine/index.ts`（Markdown 协议参考，未内置旧 Mnemon 上游副本）。不包含旧 Mnemon 插件、归档或第三方快照。
- **业务领域**：`server/team/`、`server/panels/`、`server/deliverables/`、`server/business/` 与 `shared/` 合同为本项目业务实现，由 `plugins/workbench-business` 复用；旧执行链及相关依赖已删除。
- **开源依赖**：直接运行/构建依赖见 `package.json` 与 `package-lock.json`（React 18、lucide-react、react-router-dom、zod、esbuild、postcss、TypeScript、playwright-core、项目锁定 Node 等）。未修改第三方源码；各依赖保留其原始许可。

除上述内容外，不保留旧 Web 业务、旧 SDK 执行链、旧运行时插件、旧视频工程、旧文档或历史归档。后续若引入外部素材或代码，须先补齐来源、署名与许可依据。
