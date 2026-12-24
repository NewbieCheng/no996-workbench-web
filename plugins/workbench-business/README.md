# no996-workbench-business

[Host 入口](src/host.js)将[业务服务](../../server/business/routes.ts)挂到当前空间的官方 Web Host。只处理 `/local/v1` 下七个业务前缀，不代理聊天、WebSocket、记忆或模型 SDK。原生成员、任务与消息属于官方 Host；初始化团队可能触发真实模型，需另行授权。

## 认证和数据

- 官方 `webServer` 路由要求 `auth: 'required'`。校验 Host、Origin 和凭据，复核实时 `peer` 或调用 `connection.admit`，仅接受未中止的 owner。匿名 401，错误来源、非 owner 或中止 403，认证服务不可用 503。不得放宽 CORS。
- 每空间独占进程、`DSH_HOME` 和业务根。`config.dataRoot` 优先于 `NO996_WORKBENCH_DATA_ROOT`，无其他回退。必须为绝对目录；规范化现有祖先并解析链接后，拒绝文件、盘根、用户主目录及其祖先和 `DSH_HOME` 本身。未设置或无效时仍先认证，再返回 `503 STORAGE_UNAVAILABLE`（`action: setup`），不读写业务数据。
- 根下 `workbench/{panels,deliverables,team}/state.json` 存本地业务记录，`stage3/{state,bindings,collaboration}.json` 存架构、绑定和协作。兼容身份 `local-owner`、`local-workbench` 和默认绑定空间 `local-space` 不提供物理隔离，不能共用数据根。

## 路由

下表省略 `/local/v1/`。请求遵循[共享契约](../../shared/)，不接受查询参数；请求体须为 JSON，超 64 KiB 返回 413，输入错误 400。常规错误为 `{ error: { code, message, action } }`。

| 前缀 | 方法与用途 |
|---|---|
| `capabilities` | `GET catalog` 读取静态能力目录，兼容带 JSON 的 POST。`teamObservedReady=false` 不代表官方团队已停用。 |
| `system` | `GET overview` 只读产品、架构、版本和插件摘要，不读取订阅或个人 profile。独立复制安装时可能无法推断应用根，DSH 版本为 `null`。 |
| [panels](../../server/panels/) | POST 快照、保存、置顶、归档、复制、删除、文本提案、`work/*` 工作记录与交接、活动记录。 |
| [deliverables](../../server/deliverables/) | POST `list/create/revise/review`，作品修订、审核和幂等回执。 |
| [team](../../server/team/) | POST `note`、`messages`、`snapshot`、`plan/list`、`plan/create`。快照只读本地历史，`native.observed=false`，不是原生看板。草案创建先更新内存再写盘。 |
| [stage3](../../server/business/stage3.ts) | GET `templates`、`state`、`bindings`；POST `adopt` 及 `bindings/` 下的 `root`、`organization`、`bind`、`disable`、`resolve`。初始化见下文。 |
| [collaboration](../../server/business/collaboration.ts) | GET `state`；POST `deliveries`、`reviews`。自审返回 `409 SELF_REVIEW_FORBIDDEN`，退回只开一个返工轮次。 |

**旧派发不可用**：未注入 `submitTurn`，`POST team/send` 返回 `503 RUNTIME_FAILED`，不写消息；`POST team/plan/confirm` 返回 `503 STORAGE_UNAVAILABLE`，保留草案、不写回执。

**[原生团队初始化](src/initialize-team.js)**：`POST stage3/initialize` 传 `sessionId`、`architecture`（`quick`、`parallel`、`delivery` 或 `multimedia`）、`instruction`，可选 `quickKind`（`text` 或 `image`）。要求空白 `no996-team-lead` 根会话、已启用团队并选定模型，检查深度与容量。依赖 `sessionController`、`agentTeams` 和支持续聊的 `spawn`。非法参数 400，非主管或子会话 403，重复、并发或启动不明 409，缺服务 503。此接口自身返回 `{ ok: true, data }` 或 `{ ok: false, error: { message } }`。成员和任务 ID 只证明启动；状态不明先核对[开发总指南](../../docs/DEVELOPER-GUIDE.md)，不自动重试。

## 构建、验证与回退

在仓库根运行，构建输出 `index.js`。用临时数据根做本地测试：

```sh
node plugins/workbench-business/scripts/build.mjs
node --test tests/local/workbench-business/business-host.test.mjs
node --test tests/local/workbench-stage3/stage3-routes.test.ts tests/local/workbench-stage3/routing-service.test.ts tests/local/workbench-stage3/collaboration.test.ts
```

[绑定探针](../../tests/local/workbench-stage3/bind-probe.test.mjs)另用隔离 Host。手动启动时先设置两个空间私有根，使用 `dsh --patch <插件绝对目录>/cordis.patch.yml --profile web --no-open --host 127.0.0.1 --port 0`。补丁相对自身解析入口。停用时移除该补丁或设置 `disabled: true`，重启对应空间；清理器注销路由并释放服务，不迁移或删除数据。旧五前缀联调不覆盖新增路由，持久化 profile 安装与卸载、真实模型交付须另验。
