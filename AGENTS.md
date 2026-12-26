# 不加班 AI 工作台｜AI 开工规则

**协作者与 AI 必读顺序：** 1) 本页 `AGENTS.md` → 2) [开发、API 索引与排错总指南](docs/DEVELOPER-GUIDE.md)（架构、DSH API 大表、二次开发步骤、排错与提 Issue 模板）→ 3) 改界面必读 [UI 设计规范](docs/UI-DESIGN-SPEC.md) → 4) 新增/改造创作页读 [创作页开发与复用指南](docs/STUDIO-PAGE-DEVELOPMENT.md) → 5) 记忆/知识库按需读各自插件 `README.md`。

| 改什么 | 从哪里开始（相对仓库根） |
|---|---|
| 导航、顶栏、主题、设置弹窗 | `plugins/workbench-sidebar/src/client/` 管容器；`plugins/workbench-brand/src/client/sidebar/` 管业务入口与偏好 |
| 总控台、分屏对话、创作页、商务/审核页 | `plugins/workbench-brand/src/client/` 下的 `stage3/`（含 `panorama/`）、`chat/`、`studios/`（含 `DepartmentSkillStudio.tsx`）；先看 [UI 设计规范](docs/UI-DESIGN-SPEC.md) |
| 创作页拆分模块、公共控件 | 入口在 `plugins/workbench-brand/src/client/studios/restored/`，职责拆到同名子目录（`persona/`、`product-hub/`、`titles/`、`moments/`、`xiaohongshu/`、`wechat/`、`script-lab/`、`visual/`、`extension/`）；先读 [创作页开发与复用指南](docs/STUDIO-PAGE-DEVELOPMENT.md)；通用控件唯一入口 `shared/workbench-ui/client/ui.tsx` |
| 离线预览与工程门禁 | 预览资产在 `src/features/super-workbench-pages/{operations,content-studios,media-studios}/`，只由 `plugins/workbench-views` 显式开发挂载；面板清单 `config/panel-registry.json`、依赖基线 `config/architecture-baseline.json`、门禁脚本 `scripts/architecture/`；用法见 [开发指南 4.9](docs/DEVELOPER-GUIDE.md#49-面板登记复用率与架构门禁) |
| 团队、交付、预设、部门 Skill | `shared/team-{presets,architectures}.ts`、`shared/department-skills.ts`、`shared/task-routing-rules.ts`、`plugins/workbench-business/`；改生成器 `scripts/generate-team-presets.mjs`，**禁止手改预设包** |
| 任务完成通知与跳转 | `shared/studio-delivery.ts`、`shared/workbench-delivery-store.ts`、`plugins/workbench-sidebar/src/client/StudioDeliveryOverlay.tsx`、`stage3/AgentDeliveries.tsx` |
| 记忆、知识库 | `plugins/workbench-{memory,knowledge}/` 各自的 README；正式写入只走 MyBrain，复用 `server/memory-engine/` |
| 启动、切区、预装插件登记 | `server/workbench-app/`、`shared/space-contract.ts`；接口与排查见 [DEVELOPER-GUIDE.md](docs/DEVELOPER-GUIDE.md) |

## 不可越过的边界

- **只定制外壳和业务**。主会话、右侧分屏、成员与工作群都挂载官方对话组件；**演示模式与正式模式共用唯一官方悬浮输入框**。禁止重画聊天、增加第二发送器或调度器、恢复旧 SDK 链、改 `node_modules`/Runtime/安装包。
- **空间与接口隔离**。每空间独占官方 Web Host 和可写 `DSH_HOME`。原生 `/api`、WebSocket 保留同源与权限校验；`/local/v1` 仅做业务与空间管理。私有数据默认隔离，跨空间记忆只限本人明确授权范围。
- **模型与插件职责**。工作台不代管模型接入与密钥；默认预装 `dsh-codex-subscription@3.4.0`（保留用户自装新版不降级）、记忆（`0.3.0`）、知识库（`0.4.0`）、`@newbiecheng/dsh-no996-editor@0.31.0`、团队预设（`2.2.0`，含商务/法务 2 个内置部门 Skill），`dsh-opencode-go` 为可选未预装。图片用 `codex_image_generate` 并按 `shared/codex-image-receipt.ts` 核验回执和附件。浏览器不持密钥、不直调模型。
- **预览边界**。`src/features/` 仅离线预览，不接真实服务、持久化或支付。预览不启动 AI，模拟结果不算交付。3D 沿用[首版小岛](MIGRATION_PROVENANCE.md)。

## 遇到 Bug / 异常时的硬性规定

- **严禁绕过边界强改底座或直接合并 `main`**。遇到 [DEVELOPER-GUIDE.md 第 5 章排查表](docs/DEVELOPER-GUIDE.md#52-高频故障排查大表) 无法解决的 Bug、DSH 兼容异常或接口契约冲突时，先用临时 `--home` 与 `--disable-plugin <id>` 缩小范围，再按 [第 6 章 Issue 模板](docs/DEVELOPER-GUIDE.md#6-发现-bug-或异常怎么处理提-issue禁止强改或直接合并) 提交 **GitHub Issue**（脱敏，绝不贴真实 Key/Cookie/本机绝对路径），交由维护者处理。

## 修改与交付

- 只改指定范围，查清上下游；改静态包后必须 `npm run build` 并重启 Host。用临时 HOME 和合成数据做针对性验证，区分模拟、实测与未测。
- 新增/迁移面板或改公共组件后必须运行 `npm run test:panel-reuse -- --panel <id>`、`npm run test:architecture`、`npm run typecheck`；涉及静态包再 `npm run build`（`workbench-views` 预览包单独执行 `node scripts/build-workbench.mjs workbench-views`）。历史面板只能降低 `config/panel-registry.json` / `config/architecture-baseline.json` 中登记的欠账，不能靠改统计口径、删断言或刷新基线过关。完整规则见开发指南 4.8/4.9。
- 不读取桌面凭据或个人 `%LOCALAPPDATA%\No996Workbench`，不记录密钥、账号、私人素材或本机绝对路径。未经要求不提交、推送或发布。
- **分支规范**：常用 `feat/desktop-plugin`、`collab/desktop-plugin`；本工程独立分支 `feat/no996-core` 仅在用户明确授权时重写并强推该分支。推送前先核对 `git branch -vv`、`git status`；禁止默认推送、`--all`、`--mirror`。未经另行明确授权，不向 `main` 或其他分支推送、强推、合并或提合并请求。
- 推送须包含全部自有插件（含 `workbench-views`）及对应已跟踪构建产物；不提交 `dist/`、`.verify/`、`.local`、数据目录或独立交付包。

## 本地开发模型共享配置（不入库）

启动器（`server/workbench-app/adapter.ts` → `dev-models-seed.ts`）每次启动空间时自动读取仓库根下已 gitignore 的 `.local/dev-models.json`：密钥幂等写入 `<DSH_HOME>/.env`（优先级低于官方设置页写入的 `.credentials.yaml`），非密钥模型定义生成 `<runtimeDir>/dev-models.patch.yml` 覆盖 `llm-pi-ai`。严禁提交真实 Key，配置模板如下：

```json
{
  "providers": {
    "opencode-go": {
      "apiKeyEnv": "OPENCODE_GO_API_KEY",
      "apiKey": "<YOUR_API_KEY>",
      "models": [
        {
          "id": "subq-savant-1.4-free",
          "name": "SubQ Savant 1.4 Free",
          "contextWindow": 1048576,
          "maxTokens": 65536,
          "input": ["text", "image"]
        }
      ]
    }
  }
}
```
