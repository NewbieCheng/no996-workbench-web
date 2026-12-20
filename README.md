# 不加班 AI 工作台

基于官方 DSH Web `0.3.0-rc.4` 的本地工作台。一个浏览器入口，多个隔离空间。当前从源码运行，不依赖桌面版。

[AI 开工规则](AGENTS.md) · [进度与下一步](docs/super-workbench-plan.md#roadmap) · [来源与许可](MIGRATION_PROVENANCE.md)

## 启动

推荐 Node 24.22.3，兼容范围见 [package.json](package.json)。在仓库根目录执行：

```sh
npm install
npm start
```

打开 `http://127.0.0.1:40986/`，默认进入总控台。启动会先构建插件，`Ctrl+C` 停止。数据根：Windows `%LOCALAPPDATA%\No996Workbench`，其他平台 `~/.no996-workbench`。

| 用途 | 命令 |
|---|---|
| 进入空间管理页 | `npm start -- --no-auto-enter` |
| 隔离运行，入口写入数据根的 `open-url.txt`（勿分享） | `npm start -- --home <专用目录> --port 0 --no-open` |
| 排查单个插件 | `npm start -- --disable-plugin no996-workbench-brand` |
| 停机后备份记忆 | `npm run memory:backup -- --create --to <备份目录> --root <数据根>/spaces/<空间>/workbench` |

## 代码地图

[启动器](scripts/start-workbench.mjs) → [控制面](server/control/) 选择空间 → [装配器](server/workbench-app/adapter.ts) 启动或复用[官方 Host](server/native/)。控制面不代理聊天，模型、工具、审批和会话由当前空间的 DSH 执行。

| 模块 | 职责 |
|---|---|
| [侧栏](plugins/workbench-sidebar/) · [品牌](plugins/workbench-brand/) | 导航、主题、总控台、原生对话容器和[创作页](plugins/workbench-brand/src/client/studios/README.md) |
| [业务](plugins/workbench-business/) · [岗位预设](plugins/workbench-team-presets/) | 团队、项目、面板、交付与复核；数据合同在 [shared](shared/) |
| [记忆](plugins/workbench-memory/README.md) · [知识库](plugins/workbench-knowledge/README.md) | MyBrain、自动召回、本地资料检索与授权归集 |
| [预览包](plugins/workbench-views/README.md) | 仅开发时显式加载 [离线参考页](src/features/)，不在以上六个默认插件中 |

## 提交前

用 `git status --short` 核对改动。保留锁文件、全部自有插件（含预览包）及已跟踪的构建产物。依赖缓存、核验截图、部署配置、数据和交付包留在本机，见[忽略规则](.gitignore)。自定义 `--home` 和备份目录请放在仓库外，勿分享一次性入口。

## 按需查阅

[界面修改](docs/ui-guidelines.md) · [空间隔离](docs/04-spaces.md) · [升级与分发](docs/06-upgrades.md) · [补丁与撤销](docs/08-reuse-patches.md) · [本地验证用例](tests/local/)
