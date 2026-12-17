# 架构

更新：2026-12-17

```text
npm start
   │
   ▼
独立工作台（local.html → src/local）
   │ HTTP / WebSocket，仅同源 /local/v1
   ▼
server/local（回环监听、一次性授权、静态页、生命周期）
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
   └─ dsh-codex-subscription@3.4.0 → openai-codex
```

## 分层

| 层 | 职责 |
|---|---|
| `src/local` + `src/app` | 本地入口、展示壳层、主题、导航 |
| `src/features/*` | UI 参考页面；真实对话在 `ai-assistant` |
| `src/services/local-workbench` | 浏览器同源 HTTP/WS 客户端、快照与事件归并 |
| `server/local` | 回环 HTTP/WS、访问控制、静态资源、启动器、总装 |
| `server/workbench` | 业务会话、请求幂等、并发、停止、恢复、持久化 |
| `server/runtime` | 唯一调用 `@deepseek-ai/dsh-sdk-client` 的适配层 |
| `plugins/assistant-stream` | 只读监听 `agent/assistant-stream`，仅转发真实 `text-delta` |
| `shared` | 前后端共享数据契约与端口类型 |

## 边界

- DSH 是唯一执行内核；Node 服务不实现第二套 Agent loop 或工具调度。
- 浏览器不持有模型密钥；凭证留在 DSH 私有 Home 的凭证域。
- 运行数据在工作台专属数据根（`dsh-home/`、`workspace/`、`workbench/`）；不使用源码目录或桌面配置。
- 逐字流式只转发 `text-delta`；思考、工具参数、回放与原始事件不发送到浏览器。最终提交以 SDK `RunResult` 为准，转发器断线时降级为整段最终答案。
- UI 参考页面只消费虚构样例与页内状态，不代表真实业务已接通。
