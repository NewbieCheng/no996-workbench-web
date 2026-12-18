# 架构

更新：2026-12-18

```text
npm start
   │
   ▼
独立工作台（local.html → src/local）
   │ HTTP / WebSocket，仅同源 /local/v1
   ▼
server/local（回环监听、一次性授权、静态页、生命周期）
   │
   ├─ server/local/domain-routes（同源 /local/v1 领域分发与结构化错误）
   │    ├─ server/brain     MyBrain 记忆库 / 提案 / 上下文预览 / 删除墓碑
   │    ├─ server/panels    面板模板 / 本次工作 / 输出槽版本 / 历史
   │    └─ server/team      原生团队只读观察投影 / 房间消息 / 发给总管
   │
   ▼
server/workbench（会话绑定、单飞、幂等、停止、快照/恢复）
   │ RuntimePort
   ▼
server/runtime（唯一 SDK 适配器）
   │ stdio JSON-RPC
   ▼
原生 DSH Runtime（独立 profile / DSH_HOME）
   ├─ Agent / Session / 模型 / 上下文 / 工具 / 权限
   ├─ dsh-opencode-go@0.7.4 → dsh-opencode-go（文本、识图、编排首选）
   └─ dsh-codex-subscription@3.4.0 → openai-codex / codex_image_generate（图片）
```

## 分层

上图的双插件已在工作台隔离 SDK 验证，非桌面代理。现有产品 Runtime 仍固定 `openai-codex`；A01–A04 继续接入供应商与模型对、能力目录、空闲切换和持久化，不能把 Go 模型 ID 写到 Codex 配置里。见[实测与边界](./provider-runbook.md)。

| 层 | 职责 |
|---|---|
| `src/local` + `src/app` | 本地入口、壳层、主题、导航、真实页与 UI 参考的路由边界 |
| `src/features/ai-assistant` | 真实右栏对话：历史会话覆盖层、停止/重连、手动“记住/存为面板” |
| `src/features/brain` | 我的记忆/知识库/我的项目共用真实记忆中枢（提案、版本、主体、模板、场景预览、插件只读状态） |
| `src/features/mission` | 总控台四入口：平面指挥、3D 空间（Three.js 动态工位 + WebGL 回退）、工作群、我的团队 |
| `src/features/panels` | 我的面板三栏工作台；`page-bridge` 为 23 业务页通用桥接 |
| `src/features/domain`、`src/features/system` | 共享领域 UI 基元、真实插件/订阅只读连接卡 |
| `src/features/*` | 其余业务页仍为 UI 参考；可挂通用“本页面板”，不代表原有页内动作变为真实 |
| `src/services/local-workbench` | 浏览器同源 HTTP/WS 客户端、快照与事件归并 |
| `server/local` | 回环 HTTP/WS、访问控制、静态资源、启动器、系统只读总览、领域路由分发与总装 |
| `server/brain` | 本地 MyBrain 单写持久化、严格合同、版本/哈希 CAS、幂等、提案审核、搜索/预览、两步删除与墓碑、投影 Markdown；损坏 fail-closed |
| `server/panels` | 面板模板/工作/输出的单写持久化、23 页注册表与本地规则草案、revision 冲突、输出槽版本、requestId 幂等 |
| `server/team` | 仅内存观察桶（根树白名单）、本地短引用 hash、房间/任务/活动投影与消息持久化；发送只经注入的会话 `submitTurn` |
| `server/workbench` | 业务会话、请求幂等、并发、停止、恢复、持久化 |
| `server/runtime` | 唯一调用 `@deepseek-ai/dsh-sdk-client` 的适配层 |
| `plugins/assistant-stream` | 只读监听 `agent/assistant-stream`，仅转发真实 `text-delta` |
| `plugins/team-mode` | `dsh-base` 之上的 `agent-team` 覆盖补丁（`maxTasks`/根启用）；不复制或修改 DSH 源码 |
| `shared` | 前后端共享数据契约与端口类型（含 brain/panel/team/conversation/system 严格 schema） |

## 同源 API 扩展（S1–S3）

- `GET /local/v1/system/overview`：真实读取工作台私有 profile、订阅、插件和补丁安装状态；只读，不提供自动登录/安装。
- `POST /local/v1/conversation-list|conversation-transcript|conversations/:id/select|rename|archive`：会话目录与已提交记录；选择/重命名/归档均带期望版本并做 CAS，旧快照/恢复/单飞协议不变。
- `/local/v1/brain/*`：16 条严格路由（状态、快照、保存、归档、恢复、历史、删除预览/确认、提案创建/审核、主体、模板保存、搜索、场景预览、设置、活动）。
- `/local/v1/panels/*`：15 条 POST，覆盖快照、提案草案、保存/固定/归档/复制/删除、本次工作创建/更新/交接/归档/读取/列表/收稿、活动；写操作带 `requestId`，更新带 `expectedRevision`。
- `/local/v1/team/*`：`snapshot|send|note|messages`；snapshot/activity 用 hash 短引用，`send` 注入 `submitTurn` 后才落消息，未注入返回 503。
- 所有领域路由共用现有访问校验与 64K 体限，错误统一为 `{error:{code,message,action}}`；浏览器只通过 `LocalWorkbenchClient.postDomain/getDomain` 访问。

## 数据位置（工作台数据根内）

| 数据 | 位置 | 说明 |
|---|---|---|
| 会话、幂等、历史 | 现有 `workbench/` 状态 | S1 起补充标题/时间/归档字段，旧状态兼容 |
| 记忆库 | `MyBrain/.brain/state.json`、`MyBrain/.brain/tombstones/`、`MyBrain/memory/*.md` | 状态是唯一真相；Markdown 为头版本投影；墓碑阻止删除记录复活；不整目录删除 `.brain` |
| 面板 | `workbench/panels/state.json` | 模板修订、本次工作固定模板版本、输出槽版本；单写原子发布 |
| 团队 | `workbench/team/state.json` | 房间消息/幂等回执；真实成员/任务桶只在内存，重启需由原生会话重新观察 |
| DSH 配置/凭证 | 独立 profile / 私有 `DSH_HOME` | 工作台不复制桌面凭证，不写用户原有 profile |

## 边界

- DSH 是唯一执行内核；Node 服务不实现第二套 Agent loop 或工具调度。
- 浏览器不持有模型密钥；凭证留在 DSH 私有 Home 的凭证域。
- 运行数据在工作台专属数据根（`dsh-home/`、`workspace/`、`workbench/`）；不使用源码目录或桌面配置。
- 逐字流式只转发 `text-delta`；思考、工具参数、回放与原始事件不发送到浏览器。最终提交以 SDK `RunResult` 为准，转发器断线时降级为整段最终答案。
- UI 参考页面只消费虚构样例与页内状态，不代表真实业务已接通。
- 原生团队观察只读：`runtime.harness` 只转发通知，投影由工作台自己做，原始 session ref 不出服务端；浏览器拿不到原生 ID、工具参数或推理正文。
- 记忆自动召回注入、Mnemon 自动学习、模型工具直接写面板/团队、原页控件级自动回填仍是明确缺口；通用桥接只提供右栏草稿与人工复制回填，不冒充模型自动执行。详见[实现与待测清单](./implementation-status.md)。
