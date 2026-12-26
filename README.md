# 不加班 AI 工作台

基于官方 DSH Web `0.4.0-alpha.2` 的本地工作台：一个浏览器入口，多个隔离空间。当前从源码运行，不依赖桌面版。自有插件声明兼容 `0.3.0-rc.4` 至 `0.5.x`，不包含 `0.6` 系列；声明范围不代表每个版本均已实测。

**[AI 开工规则](AGENTS.md) · [开发、API 索引与排错总指南](docs/DEVELOPER-GUIDE.md) · [UI 设计规范](docs/UI-DESIGN-SPEC.md) · [创作页开发与复用指南](docs/STUDIO-PAGE-DEVELOPMENT.md) · [来源与许可](MIGRATION_PROVENANCE.md)**

## 快速启动

推荐 Node `24.22.3`，兼容范围见 [package.json](package.json)。在仓库根目录执行：

```sh
npm install
npm start
```

打开 `http://127.0.0.1:40986/`，默认进入总控台。启动会先构建自有插件，`Ctrl+C` 停止。数据根：Windows `%LOCALAPPDATA%\No996Workbench`，其他平台 `~/.no996-workbench`。

| 用途 | 命令 |
|---|---|
| 进入空间管理页 | `npm start -- --no-auto-enter` |
| 隔离运行（入口写入数据根 `open-url.txt`，勿分享） | `npm start -- --home <专用目录> --port 0 --no-open` |
| 排查单个插件 | `npm start -- --disable-plugin no996-workbench-brand` |
| 停机后备份记忆 | `npm run memory:backup -- --create --to <备份目录> --root <数据根>/spaces/<空间>/workbench` |

## 代码地图

[启动器](scripts/start-workbench.mjs) → [控制面](server/control/) 选择空间 → [装配器](server/workbench-app/adapter.ts) 启动或复用[官方 Host](server/native/)。控制面不代理聊天，模型、工具、审批和会话由当前空间的 DSH 执行。

| 模块 | 职责 |
|---|---|
| [侧栏](plugins/workbench-sidebar/) · [品牌](plugins/workbench-brand/) | L4 侧栏、顶栏、主题、总控台（平面/3D/工作群/团队）、右侧原生分屏对话与[创作页](plugins/workbench-brand/src/client/studios/README.md) |
| [业务](plugins/workbench-business/) · [岗位预设](plugins/workbench-team-presets/) | `/local/v1` 团队初始化、批量计划、交付与复核；共享契约在 [shared](shared/) |
| [记忆](plugins/workbench-memory/README.md) · [知识库](plugins/workbench-knowledge/README.md) | MyBrain 唯一正式库、自动召回、本地资料检索与授权归集 |
| [预览包](plugins/workbench-views/README.md) | 仅开发时显式加载 [离线参考页](src/features/)，不在默认预装插件中 |

## 协作与提交前

- 协作者与 AI 请先读 [AGENTS.md](AGENTS.md) 和 [DEVELOPER-GUIDE.md](docs/DEVELOPER-GUIDE.md)；遇到异常按指南第 6 章提交 Issue，勿强改底座或直接合并 `main`。
- 提交前用 `git status --short` 核对改动：保留锁文件、全部自有插件（含 `workbench-views`）及已跟踪构建产物，不提交 `.local/`、`dist/`、`.verify/`、数据目录或 `open-url.txt`。
