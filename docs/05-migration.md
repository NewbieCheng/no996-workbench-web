# P5 迁移、旧版退役与清理记录

状态：**已完成（2026-12-19，用户明确授权旧版全部删除）**。V3.0 是唯一保留版本，不存在旧版回退、兼容入口、旧 SDK 执行链或旧文档归档。

## 1. 唯一新链

- 正式入口：根 `package.json` 的 `start` → `scripts/start-workbench.mjs`（`npm run workbench:start` 为同义别名）。`npm run build` 构建四个插件。
- 控制面：`server/control` 仅管理空间、窗口绑定与受控整页跳转，不代理 `/api`、WebSocket、模型或聊天。
- 每空间官方 Host：`server/workbench-app` + `server/native` 启动独立官方 DSH Web 0.3.0-rc.4，独占 `DSH_HOME`、workspace、workbench 数据根、回环端口与进程。
- 官方插件：`plugins/workbench-brand`、`workbench-views`、`workbench-memory`、`workbench-business`；L4 官方外壳补丁 0。
- 回退仅指 V3.0 内部的 `--baseline` / `--disable-plugin` / 恢复 `config/workbench-web.patch.yml`，或重新安装同一 rc.4 依赖；不再回退到旧版本。

## 2. 已删除的旧版实现（本轮实际删除）

| 类别 | 删除内容 |
|---|---|
| 旧服务端执行链 | `server/local/**`（HTTP 本地服务、launcher、main、access、events、static 及旧 domain dispatcher）、`server/runtime/**`（旧 SDK config/environment/harness/provider adapters 等）、`server/workbench/**` |
| 旧运行时插件 | `plugins/assistant-stream/`、`plugins/brain-mnemon/`、`plugins/provider-catalog/`、`plugins/team-mode/` |
| 旧脚本/入口 | `scripts/start-local.mjs`、`scripts/build-server.mjs`、`scripts/setup-subscription.mjs`、`scripts/install-opencode-go.mjs`、`scripts/sync-workbench-profiles.mjs`、`scripts/check-workbench-surface.mjs`；旧 `dev`/`dev:local`/`build:local`/`setup:subscription`/`build:server`/`test:docs`/`test:team`/`test:local:e2e` 脚本 |
| 旧前端与页面 | `local.html`、`vite.local.config.ts`、`tsconfig.app.json`、`src/index.css`、`src/app/**`、`src/components/**`、`src/fonts/**`、`src/i18n/**`、`src/lib/**`、`src/local/**`、`src/services/**`、`src/styles/**`，以及除 `src/features/super-workbench` 与 `src/features/super-workbench-pages` 外的全部 `src/features/*`（含旧 ai-assistant、home、mission、panels、memory-ui、system、ui-reference 等） |
| 旧组件/资源/构建产物 | `packages/**`（旧 `@no996/ui` 组件包）、`public/**` 中除 `public/brand/logo-symbol-color.svg` 外的全部旧素材/字体许可/桌面副本、`dist/**`（旧 local-server/local-workbench 产物）、`tmp/**` 旧 ui04 检查产物 |
| 旧运行时合同 | `shared/workbench-port.ts`、`shared/runtime-port.ts`、`shared/conversation-contract.ts`、`shared/provider-contract.ts` |
| 旧测试 | `tests/local/{assistant,assistant-memory-ui,brain-ui,business-memory-ui,e2e,integration,launcher,memory-ui,mission,page-bridge,panels-ui,runtime,shell,stream,super-workbench,system-ui,transport,ui-reference,workbench}/`、旧 `tests/local/contract.test.ts`、`real-provider-example.mjs`、旧 main-http/launcher/brain-routes/runtime-observer 测试 |
| 旧依赖 | 根 `package.json` 与锁文件移除 `@deepseek-ai/dsh-sdk-client`、`@base-ui/react`、`@pinhai/ali-fonts`、`@tailwindcss/vite`、`class-variance-authority`、`clsx`、`framer-motion`、`i18next`、`react-i18next`、`sonner`、`tailwind-merge`、`tailwindcss`、`three`、`yaml`、`ws`、`@types/three`、`@types/ws`、`@vitejs/plugin-react`、`vite`；`npm prune` 移除 92 个不再需要的包，`node_modules/@deepseek-ai/dsh-sdk-client` 已不存在 |
| 旧文档 | `docs/development.md`、`implementation-status.md`、`agent-delivery-ledger.md`、`next-steps-user-checklist.md`、`provider-runbook.md`、`no996-memory-engine.md`、`home-orchestration.md`、`01…`、`01b…`、`02…`、`03…`、`brain-{acceptance,panels,spec,tasks}.md`、`probes/mnemon.md`、`docs/design/**` 旧圆角设计归档 |

同时清理了旧代码中的遗留指向：`server/local` 中仅 3 个被新业务复用的能力已重写/迁入 `server/business/`（`routes.ts` 只保留 system/capabilities/panels/team/deliverables；`system-overview.ts` 改为报告官方 DSH Web 架构与新插件，不再读取旧 SDK/profile；`capability-catalog.ts` 不再推断旧 SDK 就绪状态）；`server/team/patch.ts`（定位旧 `team-mode` 补丁）已删除；`server/memory-engine` 心跳适配器标识改为 `no996-workbench-memory`；views 预览主题桥不再指向旧 `@/app/ThemeProvider`。

## 3. 保留内容与理由（均为新链或有效业务）

- **新官方底座与装配**：`server/native/**`、`server/control/**`、`server/spaces/**`、`server/workbench-app/**`、`shared/space-contract.ts`、`config/workbench-web.patch.yml`、`scripts/{start-workbench,build-workbench,local-node,test-local}.mjs`。
- **四个新插件**：`plugins/workbench-{brand,views,memory,business}/**`，包含源码、构建脚本、已构建产物与 README。
- **被新插件实际复用的业务服务**：`server/brain/**`、`server/memory-engine/**`（含备份能力）、`server/team/**`、`server/panels/**`、`server/deliverables/**`、`server/business/**`。这些不是旧执行链；新 memory/business 插件直接打包/调用它们，并以现有业务测试保护。
- **被 business 插件引用的共享数据合同**：`shared/{brain,capability,deliverable,memory-engine,panel,system,team,workbench}-contract.ts` 与 `space-contract.ts`。
- **被 views 插件实际打包的预览资源**：`src/features/super-workbench/**`（7 文件）、`src/features/super-workbench-pages/**`（65 文件）、`plugins/workbench-views/src/client/**`、`public/brand/logo-symbol-color.svg`。
- **新版本测试**：`tests/local/{native,control,spaces,workbench-app,workbench-brand,workbench-views,workbench-memory-native,workbench-business}` 以及 `brain`、`memory-engine`、`team`、`panels`、`deliverables` 有效业务回归测试。
- **当前文档**：`README.md`、`AGENTS.md`、`MIGRATION_PROVENANCE.md`、`docs/{super-workbench-plan,architecture,ui-guidelines,collaborator-handoff-prompt,04-spaces,05-migration,06-upgrades,07-startup-distribution,08-reuse-patches}.md`、`docs/decisions/web-ui-reuse.md`、`docs/probes/memory-native.md`。

## 4. 替代验证与验证证据

- **新入口**：`npm start` / `npm run workbench:start` 现在都指向 `scripts/start-workbench.mjs`；先 `npm install`（或已有 `node_modules`）后启动。自动构建四插件成功。
- **新入口真机烟雾**：`npm start -- --no-open --no-build --port 0 --home <临时根>` 启动控制面，读取一次性 `open-url.txt` 在全新 Chrome 打开，得到品牌「不加班 AI 工作台」、平面指挥入口、无弹窗；终止测试进程后无残留 `node` 进程。
- **类型检查**：`npm run typecheck` 通过（`tsconfig.local.json` 覆盖 `shared/**`、`server/**`；views 插件 tsconfig 覆盖客户端并通过本地 `ImportMeta` 声明，不再依赖 Vite 类型）。
- **离线测试**：`npm run test:local` → **143 / 143 通过**（日志 `.verify/lead-p1/full-test-local-after-cleanup.log`）。
- **官方 Host / 首启**：`tests/local/native` 7/7 通过（原生启动/认证/锁/停止/坏 overlay/首启 L0）。
- **真实双空间浏览器 E2E**：P5 清理后重新执行 `node tests/local/workbench-app/e2e-spaces.mjs`，覆盖品牌平面指挥无弹窗、四插件加载、真实记忆写入、A→B→A、B 空库隔离、回 A 保留、两官方 Cookie、业务 `/local/v1` 200、关闭后两 Host 回收；日志见 `.verify/lead-p1/e2e-spaces/summary.json`。
- **插件自测**：品牌 32/32、43 视图 43/43 + 31 项回归、记忆 Host/官方集成/浏览器、业务单测与实机（见各插件 README 与 `.verify/`）。
- **清理后复验**：native 官方 Host/首启 7/7、记忆插件 host-adapter 3/3、记忆官方集成 1/1、记忆浏览器 E2E 12/12；临时 `.verify` 旧归档与测试 HOME 凭据已清除，保留的 V3 证据不含 `.credentials.yaml`/`open-url.txt`。
- **旧引用审计**：保留源码内不再有 `server/local`、`server/runtime`、旧 `server/workbench`、`dsh-sdk-client`、`assistant-stream`、`provider-contract`、`brain-mnemon` 等旧链引用；构建产物无旧插件/旧路径字符串。

## 5. 未迁移与待授权边界

- 旧版真实用户数据 **未删除、未修改、未迁移**：旧数据目录、MyBrain 正式库、作品、账号/凭据保持原样，需另行授权与备份后迁移；本轮只删除仓库内旧实现文件。
- P4 未接能力仍按实情保留缺口：官方对话每轮记忆自动召回/注入、输入区记忆依据、跨空间共享开关、旧执行链相关团队发送/计划确认（诚实 503）、原生团队观察、43 视图逐页真实业务动作。这些是后续功能工单，不是恢复旧版的理由。
- P6 独立分发、真实模型/账号验证未在本轮执行。
