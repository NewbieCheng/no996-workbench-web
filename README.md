# 不加班 AI 工作台 V3.0

**[项目排期、当前进度与验收清单](docs/super-workbench-plan.md#roadmap)** 统一在总纲 §5 维护。AI 隔离自测通过后继续开发，人工体验可后补，不替代专项授权。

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

npm run build          # 只构建五个自有插件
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
  • 六个默认自有插件（0 个 `node_modules`/核心修改，1 个 L4 可撤销侧栏替代包 `PATCH-01`；记忆/知识库/团队岗位预设包以官方 profile bundle 登记，侧栏/品牌/业务经官方 --patch 注入；views 仅保留为显式开发预览资产）：
      @no996/workbench-sidebar   L4 侧栏替代包（PATCH-01）：38px 顶栏、1/2/3 级分组拖拽排序、官方 `ctx.theme` 浅深色切换、工作台/工作区切换
      @no996/workbench-brand     品牌/圆角主题令牌（含 `--dsw-specific-sidebar-fill`）、首页三视图（平面指挥/3D 工位/工作群）、五套架构预览与采用、设置分节、创作页
      @no996/workbench-team-presets 五套公司架构 29 个官方 Agent 岗位预设声明（由 scripts/generate-team-presets.mjs 生成）
      no996-workbench-memory     「记忆」原生面板 + 会话右栏 → /api/workbench-memory/* → 当前空间 MyBrain / No996 Memory Engine
      no996-workbench-knowledge  「知识库」原生面板 + 会话右栏 → /api/workbench-knowledge/* → 11 目录本地库、自动更新、本地 Skill 识别
      no996-workbench-business   /local/v1/{team,panels,deliverables,capabilities,system} → 业务服务
```

- **多空间**：默认全部使用 `127.0.0.1` + 独立端口 authority（官方认证原生支持每 authority 独立 Cookie）；每个空间独立 `DSH_HOME`、工作区、业务与记忆数据根。A→B→A 复用同一空间的官方 Host 实例与登录，不串记忆、面板或交付物。
- **唯一执行链**：只走当前空间官方 Web Host；不再有 SDK 中转、第二发送器、独立聊天页或旧 `/local/v1` 执行服务。
- **记忆**：`plugins/workbench-memory@0.2.1`（独立可安装，工作台默认装配）直接复用现有 MyBrain 正式库与 No996 Memory Engine，按空间隔离，单一写入。原生主面板支持真实新建/搜索/编辑/改作用域/版本历史/提案审核；M2 已接入官方对话原生每轮自动召回、输入区/右栏“本次不用”开关、四阶段证据、规则短摘记、绘图回执与默认关闭的知识归集；旧历史快照通过官方 surface replacement 撤回，暂停/重启不复活。内核实测以假模型与合成数据完成，真实模型/真实绘图工具待用户补验。
- **知识库**：`plugins/workbench-knowledge@0.2.1`（独立可安装，工作台默认装配）提供 11 目录与可选二级模板、8 子目录项目模板、人工确认交付、Markdown 读写/搜索、本地自动更新（fs.watch + 轮询 + 长轮询推送，外部保存约 1 秒内同步到右栏/总控台/搜索）、会话右栏项目绑定与资料选取、本地 Skill 整包识别（不执行脚本、不安装启用）。M2 已通过进程内 `no996KnowledgeV1` 提供授权检索、实时来源核验与默认关闭的收集箱归集；修改/删除来源立即阻止旧引用，需显式重新确认才恢复。
- **业务**：`plugins/workbench-business` 复用现有 `server/team`、`server/panels`、`server/deliverables` 领域服务与存储契约。依赖旧执行器的团队发送/计划确认明确返回 503；原生团队观察由官方 Host 负责。
- **业务预览资产（第 04 步已清理）**：43 项处置后只保留 27 个可复用业务预览资产（UI02/UI05/UI06 各 9），源码位于 `src/features/super-workbench` 与 `src/features/super-workbench-pages/{ui02,ui05,ui06}`。开发索引、神经记忆图谱、3D 书架及 13 个已被原生/正式插件承接的重复预览（模拟聊天、记忆/知识副本、设置/模型/权限/插件/自动化）已从运行时和源码移除；`plugins/workbench-views` 不再进入生产默认插件列表、不显示43角标/入口，需要开发验收时显式 `pluginSpecs` 装载。保留资产仍为离线 UI 预览，真实业务接线留给第 06–09 步。

## 目录

| 路径 | 职责 |
|---|---|
| `scripts/start-workbench.mjs` | 唯一启动入口：构建插件、控制面、空间 Host、清理 |
| `scripts/build-workbench.mjs` | 构建五个默认自有插件产物（含独立生成的团队预设包） |
| `scripts/test-local.mjs` | 新版本离线测试入口 |
| `server/native/` | 官方 DSH Web Host 启动、认证 URL 捕获、脱敏、锁、进程回收 |
| `server/spaces/`、`server/control/` | 空间生命周期/租约/锁、最小本地控制面与窗口绑定 |
| `server/workbench-app/` | 装配控制面、SpaceManager、官方 Host 与自有插件 overlay |
| `server/brain/`、`server/memory-engine/` | 记忆业务服务（被 memory 插件复用） |
| `server/team/`、`server/panels/`、`server/deliverables/`、`server/business/` | 业务 domain、路由适配与只读概览（被 business 插件复用） |
| `plugins/workbench-{sidebar,brand,memory,knowledge,business,team-presets}/` | 六个生产默认官方插件包与各自 README/构建脚本/产物；记忆/知识库/团队预设可独立安装 |
| `plugins/workbench-views/` | 仅开发验收显式装载的离线预览包：27 个保留业务预览资产 |
| `src/features/super-workbench*/` | 27 个业务预览资产 UI 源码（非生产导航） |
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

- 离线测试覆盖：官方原生 Host 单测/集成、首启 L0、控制面与空间、品牌插件、views 27 资产静态边界与默认下线、记忆/知识库 Host 与 M2 自动引擎、业务 domain/路由/鉴权、适配器与 memory-engine。
- 阶段一记忆/知识库：隔离 Host 单测、官方 Host 集成、双包真实浏览器探针与打包校验；工作台默认把两包登记进各空间 profile 的官方 bundle 列表（可在「插件 → 已安装」查看/停用/启用，且不从 runtime overlay 重复加载）。
- 真实浏览器 E2E（Chrome headless）：控制面自动进入品牌平面指挥无弹窗；A 记忆面板真实写入；新建空间 B 并切换；B 记忆空库且不出现 A 标题；切回 A 原 Host/记录仍在；两个 `dsh-auth-*` Cookie 共存；关闭后两 Host 回收。
- 所有自动测试只使用系统临时目录与临时 `DSH_HOME`，不读写真实用户数据、不调用真实模型/付费服务。

## 当前边界（未完成项，不是旧版回退）

- P6 独立分发未开始：当前是源码工作区运行，未提供不含 Node 的安装包、未做签名/自动更新/干净机器安装验证。
- 真实付费模型、真实 `codex_image_generate` 工具回执/额度与真实个人登录消费未在本轮实测；三种订阅插件兼容性按用户本机实测默认通过，不重复兼容测试。
- 多窗口并发、迟到事件/失败回切/崩溃恢复以假 Host 单测为主；真实活跃任务/待审批计数尚未接入控制面探针（默认 0）。
- 记忆 M2 已隔离验收集成；记忆不跨空间共享。知识库 Skill 远程订阅换版未做。
- 27 个业务预览资产仍是离线预览，未逐页接真实业务动作；生产默认菜单已不再装载预览壳。团队发送/计划确认（旧执行器）仍诚实 503，原生 Agent Teams 接线属于后续第 06/09 步。
- 仅验证 Chrome + DSH 0.3.0-rc.4 + Node 24.22.3；未验证跨 DSH 版本、其他浏览器全矩阵和 1240px 以下窄屏。

## 文档

- **[文档总索引](docs/README.md)**（推荐入口）
- [UI 规范与 DSH 官方插件修改方法](docs/ui-guidelines.md)
- [复用与补丁登记](docs/08-reuse-patches.md)
- [架构](docs/architecture.md)
- [总计划与台账](docs/super-workbench-plan.md)
- [多空间](docs/04-spaces.md) · [迁移清理](docs/05-migration.md) · [升级回退](docs/06-upgrades.md) · [启动分发](docs/07-startup-distribution.md)
- [官方复用决策](docs/decisions/web-ui-reuse.md) · [记忆原生探针](docs/probes/memory-native.md)
- [迁移来源与许可](MIGRATION_PROVENANCE.md)

## 数据与安全

- 真实用户数据根不会被启动器猜测为官方桌面 `~/.dsh`；只使用显式 `--home` 或产品自有数据根。
- 官方登录 URL token 仅在内存传给发起窗口，日志脱敏，不写入源码/文档；`--no-open` 的一次性 `open-url.txt` 位于数据根内，权限 0600。
- 记忆备份（先停止工作台）：`npm run memory:backup -- --create --to <备份目录> [--root <数据根>/spaces/<空间>/workbench]`。

## 许可

依赖、品牌素材与复用源码的来源见 [MIGRATION_PROVENANCE.md](MIGRATION_PROVENANCE.md)。官方 DSH 及订阅/供应商插件由各自发布者提供，本仓库只声明直接依赖，不重分发账号或凭据。
