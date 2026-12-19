# 不加班 AI 工作台 V3.0

基于官方 **DeepSeek Harness Web 0.3.0-rc.4** 原生底座装配的独立品牌工作台。每个空间独占一个官方 DSH Web Host，会话、模型、工具、流式消息、审批、Agent Teams 和插件管理均由官方提供；本项目只通过公开槽位、主题令牌和 Host 插件叠加自有能力。

**当前只保留 V3.0 新版本。旧版自研 SDK 执行链、旧入口、旧客户端、旧运行时插件和旧文档已全部删除，不再提供旧版回退。**

## 启动

要求：Node 24.22.3（`npm install` 会安装项目内锁定 Node），或满足 `engines.node` 的更新版本。

```text
npm install
npm start
```

- 默认入口：`http://127.0.0.1:40986/`。首次打开或在新浏览器/内嵌面板直接打开该控制页，会经同源回环重入自动进入默认空间的「平面指挥」；`open-url.txt` 的一次性入口仍保留给自动化和显式启动链接。
- 默认数据根：Windows `%LOCALAPPDATA%\No996Workbench`；其他平台 `~/.no996-workbench`。
- `npm start` 会先构建自有插件，再启动控制面与空间官方 Host。`npm run workbench:start` 是同义命令。
- 停止：终端按 `Ctrl+C`，只回收本应用拥有的官方 Host 进程。

```text
# 不自动开浏览器；一次性受控入口写入 <数据根>/open-url.txt（不打印凭据）
npm start -- --no-open --home <专用数据根> --port 0

# 升级/排障对照：只跑官方 Web + L0 首启配置，不加载自有插件
npm start -- --baseline --no-open --home <专用数据根>

# 停用指定自有插件（可重复）
npm start -- --disable-plugin no996-workbench-brand --no-open

npm run build          # 只构建四个自有插件
npm run typecheck      # 服务端/共享合同 + views 插件客户端类型检查
npm run test:local     # 新版本离线单元/集成测试（不调用模型）
```

`--port` 仅监听 `127.0.0.1`；显式端口被占用时明确失败，不静默换端口。`--port 0` 仅供自动测试由系统分配端口。

## 架构

```text
浏览器唯一入口 http://127.0.0.1:40986/
  └─ server/control         最小控制面：一次性 bootstrap + Bearer、空间/窗口/epoch、受控整页跳转
       │                    不代理 /api、WebSocket、模型或聊天；仅管理空间与窗口绑定
       ▼
每个空间一个官方 DSH Web Host（server/workbench-app → server/native）
  • 独占 DSH_HOME / workspace / workbench / 回环端口 / 进程 / 官方登录 Cookie
  • 官方原生：会话、流式消息、停止、工具、权限审批、模型与账号设置、插件管理、Agent Teams
  • L0 配置：config/workbench-web.patch.yml（仅两个官方首启字段，详见 docs/08）
  • 四个自有插件（官方 --patch 注入，L4 官方外壳补丁为 0）：
      @no996/workbench-brand     品牌/圆角主题令牌、平面指挥首屏、设置分节、输入区回首页
      @no996/workbench-views     43 个既有业务视图（离线 UI 预览）经官方客户端主面板挂载
      no996-workbench-memory     /api/workbench-memory/* → 当前空间 MyBrain / No996 Memory Engine
      no996-workbench-business   /local/v1/{team,panels,deliverables,capabilities,system} → 业务服务
```

- **多空间**：默认全部使用 `127.0.0.1` + 独立端口 authority（官方认证原生支持每 authority 独立 Cookie）；每个空间独立 `DSH_HOME`、工作区、业务与记忆数据根。A→B→A 复用同一空间的官方 Host 实例与登录，不串记忆、面板或交付物。
- **唯一执行链**：只走当前空间官方 Web Host；不再有 SDK 中转、第二发送器、独立聊天页或旧 `/local/v1` 执行服务。
- **记忆**：`plugins/workbench-memory` 直接复用现有 MyBrain 正式库与 No996 Memory Engine，按空间隔离，单一写入。当前面板可真实新建/搜索/编辑/改作用域/提案审核/查看 traces；官方对话每轮自动召回/上下文注入尚未接入。
- **业务**：`plugins/workbench-business` 复用现有 `server/team`、`server/panels`、`server/deliverables` 领域服务与存储契约。依赖旧执行器的团队发送/计划确认明确返回 503；原生团队观察由官方 Host 负责。
- **43 视图**：42 个业务预览 + 1 个开发索引，源码位于 `src/features/super-workbench` 与 `src/features/super-workbench-pages`，构建期限域 CSS 并由 views 插件打包。仍为离线 UI 预览，不声称已接通真实业务动作。

## 目录

| 路径 | 职责 |
|---|---|
| `scripts/start-workbench.mjs` | 唯一启动入口：构建插件、控制面、空间 Host、清理 |
| `scripts/build-workbench.mjs` | 构建四个插件产物 |
| `scripts/test-local.mjs` | 新版本离线测试入口 |
| `server/native/` | 官方 DSH Web Host 启动、认证 URL 捕获、脱敏、锁、进程回收 |
| `server/spaces/`、`server/control/` | 空间生命周期/租约/锁、最小本地控制面与窗口绑定 |
| `server/workbench-app/` | 装配控制面、SpaceManager、官方 Host 与自有插件 overlay |
| `server/brain/`、`server/memory-engine/` | 记忆业务服务（被 memory 插件复用） |
| `server/team/`、`server/panels/`、`server/deliverables/`、`server/business/` | 业务 domain、路由适配与只读概览（被 business 插件复用） |
| `plugins/workbench-{brand,views,memory,business}/` | 四个官方插件包与各自 README/构建脚本/产物 |
| `src/features/super-workbench*/` | 43 视图复用的 UI 源码 |
| `config/workbench-web.patch.yml` | L0 首启覆盖（2 个官方字段） |
| `shared/` | 业务/空间数据合同（zod schema 与公开类型） |
| `tests/local/` | 新版本单元、官方 Host 集成、浏览器 E2E 与插件静态测试 |
| `docs/` | V3.0 计划、架构、空间/迁移/升级/分发/补丁与探针文档 |

## 验证

```text
npm run typecheck
npm run test:local
node tests/local/workbench-app/e2e-spaces.mjs
node tests/local/workbench-memory-native/official-host.integration.mjs
node tests/local/workbench-memory-native/browser-e2e.mjs
```

- 离线测试覆盖：官方原生 Host 单测/集成、首启 L0、控制面与空间、品牌插件、views 43 视图静态边界、记忆 Host/浏览器、业务 domain/路由/鉴权、适配器与 memory-engine。
- 真实浏览器 E2E（Chrome headless）：控制面自动进入品牌平面指挥无弹窗；A 记忆面板真实写入；新建空间 B 并切换；B 记忆空库且不出现 A 标题；切回 A 原 Host/记录仍在；两个 `dsh-auth-*` Cookie 共存；关闭后两 Host 回收。
- 所有自动测试只使用系统临时目录与临时 `DSH_HOME`，不读写真实用户数据、不调用真实模型/付费服务。

## 当前边界（未完成项，不是旧版回退）

- P6 独立分发未开始：当前是源码工作区运行，未提供不含 Node 的安装包、未做签名/自动更新/干净机器安装验证。
- 真实模型流式、停止、工具调用、权限审批、额度消费与真实 Agent Teams 运行未在本轮实测。
- 多窗口并发、迟到事件/失败回切/崩溃恢复以假 Host 单测为主；真实活跃任务/待审批计数尚未接入控制面探针（默认 0）。
- 官方对话每轮记忆自动召回/注入、输入区记忆开关/依据未接；记忆不跨空间共享。
- 43 视图除记忆面板外仍是离线预览，未逐页接真实业务动作；团队发送/计划确认诚实 503，原生团队观察未接。
- 仅验证 Chrome + DSH 0.3.0-rc.4 + Node 24.22.3；未验证跨 DSH 版本、其他浏览器全矩阵和 1240px 以下窄屏。

## 文档

- [总计划与台账](docs/super-workbench-plan.md)
- [架构](docs/architecture.md)
- [多空间](docs/04-spaces.md)
- [P5 迁移、删除与清理记录](docs/05-migration.md)
- [升级与回退](docs/06-upgrades.md)
- [启动与分发](docs/07-startup-distribution.md)
- [复用与补丁登记](docs/08-reuse-patches.md)
- [UI 规范](docs/ui-guidelines.md)
- [协作交接](docs/collaborator-handoff-prompt.md)
- [官方复用决策](docs/decisions/web-ui-reuse.md)
- [记忆原生探针](docs/probes/memory-native.md)
- [迁移来源与许可](MIGRATION_PROVENANCE.md)

## 数据与安全

- 真实用户数据根不会被启动器猜测为官方桌面 `~/.dsh`；只使用显式 `--home` 或产品自有数据根。
- 官方登录 URL token 仅在内存传给发起窗口，日志脱敏，不写入源码/文档；`--no-open` 的一次性 `open-url.txt` 位于数据根内，权限 0600。
- 记忆备份（先停止工作台）：`npm run memory:backup -- --create --to <备份目录> [--root <数据根>/spaces/<空间>/workbench]`。

## 许可

依赖、品牌素材与复用源码的来源见 [MIGRATION_PROVENANCE.md](MIGRATION_PROVENANCE.md)。官方 DSH 及订阅/供应商插件由各自发布者提供，本仓库只声明直接依赖，不重分发账号或凭据。
