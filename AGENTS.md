# 不加班 AI 工作台｜AI 开工规则

先看本页。有明确任务就按下表定位；接续开发只再读[路线图](docs/super-workbench-plan.md#roadmap)。启动与目录见 [README](README.md)，其余文档按需读。

| 改什么 | 从哪里开始（相对仓库根） |
|---|---|
| 导航、顶栏、排序 | `plugins/workbench-sidebar/src/client/` 管侧栏容器；`plugins/workbench-brand/src/client/sidebar/` 管业务入口与偏好 |
| 总控台、对话、创作 | `plugins/workbench-brand/src/client/` 下的 `stage3/`、`chat/`、`studios/`；先看 [UI 规范](docs/ui-guidelines.md) |
| 团队、交付、预设 | `shared/stage3-{contract,routing}.ts`、`server/business/`；改生成器 `scripts/generate-team-presets.mjs`，不手改预设包 |
| 记忆、知识库 | `plugins/workbench-{memory,knowledge}/` 各自的 README；正式写入只走 MyBrain，复用 `server/memory-engine/` |
| 启动、切区、升级 | `server/workbench-app/`；按需读[空间](docs/04-spaces.md)、[升级](docs/06-upgrades.md)、[补丁](docs/08-reuse-patches.md) |

## 不可越过的边界

- 只定制外壳和业务。主会话、成员与工作群都挂载官方对话组件，不能嵌入就打开对应官方会话。禁止重画聊天、增加发送器或调度器、恢复旧 SDK 链、改 Runtime、安装包或依赖产物。
- 每空间独占官方 Web Host 和可写 `DSH_HOME`。原生 `/api`、WebSocket 保留同源与权限校验；`/local/v1` 仅做业务与空间管理。私有数据默认隔离，跨空间记忆只限本人明确授权范围，不重复注入或自动改事实。
- 文本、识图、编排首选 `dsh-opencode-go@0.7.4` / `deepseek-v4.1-flash`，不静默换模型。图片用当前 Host 的 `dsh-codex-subscription@3.4.0`（`openai-codex`）与 `codex_image_generate`，按图片偏好核验回执和附件。浏览器不持密钥、不直调模型，不恢复 CLI 或旧 Key 设置。
- `src/features/` 仅离线预览，用虚构样例并明示预览，不接真实服务、持久化或支付，不引入 IP 口播视频或视频工厂。预览不启动 AI，模拟结果不算交付。3D 沿用[首版小岛](MIGRATION_PROVENANCE.md)，不恢复旧应用。

## 修改与交付

- 只改指定范围，查清上下游。用临时 HOME 和合成数据做针对性验证，区分模拟、实测与未测；自测通过可继续已授权任务，阻塞只暂停受影响项。真实服务、费用、个人环境、外壳补丁、迁移、切换入口、退役和发布分别授权。
- 不读取桌面凭据或个人 profile，不记录密钥、账号、私人素材或本机绝对路径。未经要求不提交、推送或发布。
- 只用 `feat/desktop-plugin` 和 `collab/desktop-plugin`。明确要求推送时先核对 `git branch -vv`、`git status`，显式同步这两个分支；禁止默认推送、`--all`、`--mirror`。未经另行明确授权，不向 `main` 推送、强推、合并或提合并请求。
- 推送须包含全部自有插件（含 views）及对应已跟踪构建产物，勿漏独立插件。不提交 `dist/`、`.verify/`、`.local`、数据目录或独立交付包，发布附件另批。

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
