# 第 09 步只读调研｜模型与订阅入口面板 + 三视图 AI 协作/审核返工缺口

> 日期：2026-12-19。分支：`feat/desktop-plugin`。性质：**只读调研 + 隔离官方 Host 探针**，不是真实授权/额度/生图/模型调用验收。
> 本步只写 `docs/probes/providers-09.md` 与 `tests/local/workbench-stage3/providers-probe.mjs`；未改生产源码、`package.json`、`node_modules`，未 commit/push，未读取任何个人 profile、桌面凭据、Cookie、密钥或用户数据。
> 用户既定边界：Codex 订阅、豆包工作、OpenCode Go **三订阅插件兼容性按用户本机实测默认通过**（静态登记，不复测、不要求重新登录）；**真实授权/额度/真实模型调用/生图回执与三包预装分发另验**，本报告不声称任何一项已完成。

## 0. 结论摘要

1. **官方 Web 已有完整原生模型/供应商设置**：`settings.section`（list）里官方注册 id `models`（order `10`，中文标签「模型」），页面本身已展示供应商列表、连接/凭证配置、添加目录供应商或自定义 API、模型发现与测试入口。工作台**不得复制第二套模型/密钥表单**。
2. **足够支撑只读汇总的公开 RPC 已存在**：`llm/listProviders`、`llm/listConfigurableProviders`、`models/catalog`。三者均为只读、同源 cookie 鉴权的官方 `/api/<method>`；隔离探针实测 200 且无模型/供应商网络调用。**不需要新增 Host 后端、不需要读配置/凭据文件**。
3. **官方公开接口没有三订阅的“已登录/已授权/额度余额”状态**。`models/catalog` 只有模型目录与默认选择名，没有授权或额度字段；`LlmConfigurableProvider.nativeAuth` 只声明“该路由支持 oauth/env 机制”，**不表示用户已授权**。因此面板只展示可证实的目录/路由/可路由信息；三订阅的“兼容性：用户本机实测通过”必须标为**静态登记**，不得显示为实时登录或额度结果。
4. **两处必须防误判的事实**：
   - 官方 `models/catalog` 在空白临时 HOME 返回 `default = {provider:'deepseek-official', model:'deepseek-flash'}`，但 `routableProviders=[]`、`groups=[]`、`failures=[]`。`default` 只是配置默认名，**不证明凭证已配或当前可用**。
   - 官方 `llm/listConfigurableProviders` 在未装任何订阅插件的空白环境就包含 stock pi-ai 目录项 `openai-codex` 与 `opencode-go`（`settingsNs:'llm-pi-ai'`, `declared:false`），**不能据此判断 Codex 订阅/OpenCode Go 插件已安装或已授权**。项目指定的 `dsh-opencode-go@0.7.4` 路由为 `dsh-opencode-go`，与 stock `opencode-go` 不同；`openai-codex` 存在同名风险，只能结合已核实的安装状态与 live route 区分。
5. **第 09 步第一段推荐方案**：在官方 `settings.section` 追加一个品牌只读分节 `id: 'no996-providers'`「模型与订阅」（建议 `order: 11`，紧跟官方 `models`），内容为官方只读状态摘要 + 三项订阅静态登记卡 + 指向原生配置/插件页的明确说明；首页三视图右上/状态带复用同一只读摘要。**不遮蔽**官方 `settings.launcher`/`settings.notice` single 槽（已被官方账号 UI 占用），**不**用 DOM/键盘模拟跳转。当前公开契约下，普通 `settings.section` 组件收不到 `openSection`/`openSettings`，所以第一段不放假跳转按钮，只给原生导航路径；若后续官方提供公开的打开设置分节服务，再补一个真实跳转按钮。
6. **三视图协作现状**：`Stage3Home` 已真实只读 root 的 `agentTeam.tasks` 与 `subagentCatalog`，但角色↔成员仍靠 `name/label` 文本匹配；没有任务写、显式定向修改、独立审核/退回、交付物引用。任务 schema 无 result/artifacts/version；任务写只能经官方模型工具 `team_task_*`；成员定向发消息可经官方 `subagents/prompt`（需目标 `childSessionId`，返回 `{messageId}` 才显示已受理）。业务交付/复核应复用现有 `server/deliverables`（`/local/v1/deliverables/{list,create,revise,review}`），并补最小绑定/审核身份/交付引用记录；不得伪造已完成、已退回或已送达。

## 1. 隔离只读探针（本次新增）

- 代码：`tests/local/workbench-stage3/providers-probe.mjs`。
- 运行：

  ```sh
  node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/providers-probe.mjs
  ```

- 方式：经 `server/native` 的 `startOfficialHost`（`server/native/official-host.ts:1198`）启动真实官方 `@deepseek-ai/dsh` **0.3.0-rc.4** Web Host；`dshHome` 与 `workspaceDir` 都在 OS 临时目录新建（参数要求见 `official-host.ts:99-122`），`127.0.0.1` + `port 0`；登录只换本次临时 Cookie 且不打印 URL/Cookie；结束在 `finally` 停止 Host 并删除临时目录。全程不调用模型、不调用 `llm/discoverModels`/`credentials`、不访问供应商网络、不写仓库证据目录。
- 结果：**PASS，10 条断言**（2026-12-19 本机运行，退出码 0）。
- 本次实测事实：
  - `llm/listProviders`：HTTP 200，2 项，仅 `deepseek-official`、`deepseek-account`，字段 `id/name`。
  - `llm/listConfigurableProviders`：HTTP 200，44 项。前两项 `deepseek-official`/`deepseek-account`（无 `declared`/`nativeAuth`）；其余主要为 `settingsNs:'llm-pi-ai'` 的 stock 目录项，含 `openai-codex`（oauth true, env 0）、`opencode-go`（oauth false, env 1）、`openai`、`anthropic` 等；**不含** `dsh-opencode-go`，也没有豆包相关项。
  - `models/catalog`：HTTP 200，键 `default/failures/groups/routableProviders`；空白环境 `default={provider:'deepseek-official',model:'deepseek-flash'}`，`routableProviders=0`、`groups=0`、`failures=0`。
  - `agentPresets/list`：HTTP 200，仅 stock `standard/chat/ptc/minimal/cordis`。
  - `pluginManager/listBundles {}`：HTTP 200，30 个 stock/官方 bundle（无三订阅插件包）；`pluginManager/listPlugins`：239 个插件条目，字段 `enabled/entryId/fiberPhase/moduleName/readOnlyReason`。
  - `settings/describe`：HTTP 200，`writable:true`，33 个命名空间（含 `llm-deepseek`、`llm-deepseek-account`、`llm-pi-ai` 等）；探针只读字段名、不输出配置值/密钥。
  - 未带会话 Cookie 调 `llm/listProviders`：HTTP 401（鉴权在官方网关拒绝）。
- 未在探针验证：真实授权、额度、模型回答、生图、三订阅插件安装后的 UI/路由、浏览器真实点击、跨空间。

## 2. 事实清单：官方 Web 模型/供应商/订阅现状

### 2.1 原生设置 UI 结构、slot 与数据流

| 事实 | 依据（官方包源码/类型） |
|---|---|
| 设置外壳占 `sidebar.settings`（single，root），由 `ui-settings-general` 渲染；外壳声明 `settings.section`、`settings.section.icon`、`settings.section.view`、`settings.launcher`、`settings.notice`、`settings.onboarding` 等 | `node_modules/@deepseek-ai/dsh-client-ui-settings-general/src/client/index.ts:270-300, 313-318`；`dsh-client-ui-settings/src/client/contract/slots.ts:26-99` |
| `settings.section` 是 list（root），导航就是其投影并按 `order` 排序；`SettingsSectionView` 按 id 通过 `renderSlot('settings.section', {close}, {only:id})` 渲染当前分节 | `dsh-client-ui-settings-general/src/client/index.ts:210-224, 318-327`；`SettingsSectionView.tsx`；`SettingsRoot.tsx:58-116` |
| 官方「模型」页注册 `name:'settings.section', id:'models', order:10, label:()=>t('nav')`（中文「模型」），声明子槽：keyed `settings.models.provider-card`（键为 adapter 命名空间）、list `settings.models.footer` | `dsh-client-ui-settings-models/src/client/index.ts:143-153`；`locales.ts`（zh `nav:'模型'`）；`slot-contract.ts:25-43` |
| 模型页数据来自 `llm/listProviders` + `llm/listConfigurableProviders` + `settings/describe` + `credentials/describe` 的 store join；页内每行展示 directory/configured/adapterNs/apiKeyEnv/credential 等；有“添加供应商”（已有目录项或自定义模型 API 两种模式）与每行编辑卡片 | `dsh-client-ui-settings-models/src/client/store.ts:1-8, 57-149`；`ModelsSection.tsx:1-30, 504-777`；`CustomProviderCard.tsx`、`ProviderEditor.tsx` |
| 官方写操作全部走官方 Remote：`credentials.set/unset`、`settings.mutate`、`llm.discoverModels`（模型发现用草稿端点/凭证，不在本步调用） | `dsh-client-ui-settings-models/src/client/operations.ts:76-98`；`dsh-api-settings-controller/lib/typert.remote-client.d.ts:13-28`；`dsh-llm/lib/typert.remote-client.d.ts:14-21` |
| 其他官方/第三方设置页只通过各自 `settings.section` 条目出现在同一导航；账号页由 `ui-settings-account` 动态注册 id `account`（order `-10`） | `dsh-client-ui-settings-account/src/client/index.ts:341-343`；设置槽契约 (`dsh-client-ui-settings/src/client/contract/slots.ts:1-14, 42-47`) |
| 三订阅插件包（`dsh-codex-subscription@3.4.0`、`dsh-opencode-go@0.7.4`、豆包工作）**不在本仓库 `node_modules/@deepseek-ai`**，本机无隔离安装夹具；其自带设置入口按官方 `settings.section` 机制显示，但本步无法验证真实包名/入口/实现 | 目录清单与上述探针结果；`docs/phases/03-providers.md:9-15` |

**官方 Models 页当前能做什么（事实）**：

- 展示所有“可配置供应商目录项”与已注册路由；每行区分 `active`（live route 已注册）与 `configured`（有配置解析）、凭证状态（`credential.configured` 等），但**只在页面内部**；不向普通插件导出 store。
- 支持“添加”入口：从目录选一个 dormant 供应商，或声明自定义模型 API（由 `llm-pi-ai` schema 推导协议枚举，`CustomProviderCard`/`ProviderEditor`）；自定义项在 `LlmConfigurableProvider` 中会带 `declared:true`（类型见 `dsh-llm/lib/types/types.d.ts:231-264`）。
- 官方提供三个公开扩展槽给外部插件在 Models 页内追加 UI：`settings.models.provider-card`（按 adapterNs 命中卡片附加区）、`settings.models.footer`（列表尾部）、`settings.models.sign-in`（登录步骤）。**本工作台不需要也不应占用它们来另写表单。**

### 2.2 官方只读 RPC 与数据形状（已按类型与探针核实）

> 浏览器调用方式与现有 `stage3/api.ts` 的 `nativeRpc(method,args)` 相同：同源 `POST /api/<method>`，Envelope `{type:'client-request', rpcId, method, payload:{args}}`，使用官方会话 Cookie；成功为 `server-response` 的 `result.ok:true` + `value`（`plugins/workbench-brand/src/client/stage3/api.ts:127-156`）。探针证明无 Cookie 返回 401。

| RPC（namespace/方法） | 参数 | 返回形状（浏览器安全） | 性质/边界 | 来源 |
|---|---|---|---|---|
| `llm/listProviders` | `{}` | `LlmProviderInfo[] = [{id:string, name:string}]`，只含当前**已注册 live 路由** | 纯只读；只证明路由存在，不证明凭证/授权 | `dsh-llm/lib/typert.remote-client.d.ts:18-21`；`types.d.ts:212-217` |
| `llm/listConfigurableProviders` | `{}` | `LlmConfigurableProvider[] = [{provider, displayName, settingsNs, settingsPath:string[], declared?:boolean, defaultBaseURL?:string, baseURLEnv?:string[], nativeAuth?:{env:string[], oauth:boolean}, error?:string}]` | 纯只读目录（含 dormant/未配置项）；stock pi-ai 目录含 44 项，不等于已安装插件或已连接 | `dsh-llm/lib/types/types.d.ts:231-271`；`dsh-llm/lib/typert.remote-client.d.ts:17` |
| `models/catalog` | `{}` | `ModelCatalog = {default:{provider,model,reasoningEffort?}, routableProviders:string[], groups: ModelProviderGroup[], failures: ModelCatalogFailure[]}`；`ModelProviderGroup={id,name,models:ModelCatalogModel[]}`；`ModelCatalogModel={id,name,description?,reasoning?,badge?}` | 只读目录；`default` 可指向当前无 routable 模型的默认名（探针实证）；仅 `groups/routableProviders` 表示当前有可用目录模型；无工具能力/额度/授权字段 | `dsh-api-settings-controller/lib/types/types.d.ts:60-96`；`lib/typert.remote-client.d.ts:33` |
| `llm/discoverModels` | `{settingsNs, request:{provider?,baseURL?,api?,apiKey?}}` | `LlmDiscoveredModel[]` | **不要调用**：会用草稿端点/凭证探测供应商（可能外网/计费/泄漏输入） | `dsh-llm/lib/typert.remote-client.d.ts:16`；`types.d.ts:278-326` |
| `credentials/describe(refs)` | `string[]` | `Record<string, CredentialInfo>`（只含 configured/元数据，不返回值） | 需要自行推导 refs，可能暴露凭证配置面；本步不调用 | `dsh-api-settings-controller/lib/typert.remote-client.d.ts:14,31`；`credentials.d.ts` |
| `settings/describe` | `{}` | `{writable:boolean, hasDocument:boolean, namespaces: SettingsNamespaceView[]}`（值已脱敏但仍含配置面） | owner-only；本步面板**不需要**；禁止自行解析/保存配置或密钥 | `dsh-api-settings-controller/src/types.ts`；探针只读命名空间名 |
| `pluginManager/listBundles` / `listPlugins` | `{}` / `{}` | `BundleInfo[]` / `PluginInfo[]`（模块名、版本、启用状态等） | 官方只读、owner-only（探针带所有者 Cookie 成功）；可作为“是否已装某 bundle”的官方依据，但需**确切包名**，三包包名/版本尚未在本仓库验证，豆包不得猜 | `dsh-plugin-manager/lib/typert.remote-client.d.ts:20-21`；`lib/types/index.d.ts:132-141`；探针实测 |
| `agentPresets/list` | `{}` | `{presets:[{id,name?,description?,order,isDefault}]}` | 只读；探针空白环境仅 5 stock | `docs/probes/team-05.md:99` |

**与默认模型相关的其他官方接口（仅记录，不在本步调用）**：

- `models/catalog` 属于 `@deepseek-ai/dsh-api-settings-controller` 的 `remote.models` 命名空间，同命名空间只有 `catalog` 与 `initializeDefaultModel`（写默认，`lib/typert.remote-client.d.ts:18-21`）。
- 会话内模型选择走 `session/selectModel` 或子代理 `subagents/selectModelByUser`，目录解析服务为 `ctx.modelDirectories`（`dsh-client-ui-model-selection/src/client/service.ts`），面板不另建选择器。
- 官方账号页（DeepSeek 官方账号）状态来自 `account/watch`（`ui-settings-account`）；它只覆盖 DeepSeek 官方账号，**不等于**三订阅供应商的授权/额度查询。

### 2.3 “图像工具代码 `codex_image_generate` 是否在列表可见”

- **不在模型/供应商列表中可见**。`LlmProviderInfo` 仅 `id/name`；`LlmConfigurableProvider` 无工具列表；`LlmModelInfo`/`LlmModelCatalogModel` 字段只有 `id/name/description/inputModalities?/badge?/reasoning?`（`dsh-llm/lib/types/types.d.ts:340-356`；`dsh-api-settings-controller/lib/types/types.d.ts:60-73`），没有工具能力字段。
- 工具属于 **Agent 会话的工具声明**（`GenerateOptions.tools`/`toolHistory`，`dsh-llm/lib/types/types.d.ts:490-560`）与工具回执/附件，只在 Codex 订阅对应插件挂载、会话获授权并在运行时，才会在该会话的工具列表/回执中出现；模型页/订阅总览不能推断它“可用”。
- 仓库内多处出现 `codex_image_generate` 仅是本项目的业务约定/验收文案（例如 `shared/memory-auto-contract.ts:28`、`server/memory-engine/auto.ts:680-684`、`shared/stage3-contract.ts:287`），**不是工具当前可用的证据**。真实工具回执/附件另验（用户边界）。

### 2.4 公开扩展点 vs 需改核心/私有存储（禁区）

**可用公开扩展点（品牌插件）**

- `settings.section`（list）：追加只读分节；`settings.section.icon`（list）配同 id 图标（`dsh-client-ui-settings/src/client/contract/slots.ts:80-89`）。
- 官方 `ctx.slots`、`ctx.theme.overrideTokens`（既有品牌用法）；`ctx.remote`（若插件声明注入官方 namespaces）或同源 `/api` 官方 RPC（现有 `nativeRpc` 先例）。
- 既有 `settings.models.provider-card` / `settings.models.footer` / `settings.models.sign-in` 是官方给外部插件在模型页追加 UI 的合法槽；本工作台不复制表单，v1 不必使用。
- 官方 `settings.onboarding` 的 owner 有 `openSection(id)`，`settings.launcher`/`settings.notice` 的 owner 有 `openSettings(sectionId?)`（`dsh-client-ui-settings/src/client/contract/slots.ts:188-212`）。但普通 `settings.section` owner 只有 `{close}`（`slots.ts:172-177`；`SettingsSectionView.tsx` 只传 `close`）。

**不可用/禁止**

- 不得读取 `DSH_HOME`、设置文件、凭据文件、Cookie、桌面密钥；不调用非公开内部模块；`settings/describe` 即使可读也不应在模型总览展示或解析配置值。
- 不遮蔽 `settings.launcher`/`settings.notice`（single slot，官方 `ui-settings-account` 已占用：`dsh-client-ui-settings-account/src/client/index.ts:323-334`；用不同 priority 会替换官方账号入口，违反“原生账号/设置保留”）。不使用假键盘/DOM 点击去“打开设置分节”。
- `settings.section` 同 id 在相同 priority 注册会抛错（`dsh-client-ui-slots/src/client/index.ts:1276-1305`），不同 priority 会遮蔽；因此**不要用 `id:'models'` 混入官方模型页**，用独立 id。
- 模型表单/密钥输入/发送器/自建 provider 配置库一律不做；`llm/discoverModels`、`credentials/set|unset`、`settings/mutate|update|replace` 不调用。

### 2.5 三订阅插件当前状态与防误判登记

| 订阅 | 项目指定身份（文档） | 隔离空白 Host 观察 | 本地工作台可显示的事实 | 不得显示/不得假设 |
|---|---|---|---|---|
| Codex 订阅 | `dsh-codex-subscription@3.4.0`，provider `openai-codex`；不恢复 CLI/旧 API Key 页 | live routes 无 `openai-codex`；但 stock directory **已有同名 `openai-codex`**（`settingsNs:'llm-pi-ai'`, `declared:false`, oauth true）；fresh `pluginManager/listBundles` 无订阅 bundle | 只显示静态“兼容性：用户本机实测默认通过”；官方入口路径为 原生设置 → 模型 / 对应插件设置分节；外部状态仅当确切安装证据存在才标 | 不能因目录含 `openai-codex` 就说已安装/已登录/额度；不主动触发登录或 OAuth |
| OpenCode Go | `dsh-opencode-go@0.7.4`，provider `dsh-opencode-go`；文本/识图/编排首选 `dsh-opencode-go`/`deepseek-v4.1-flash` | live routes 与目录均无 `dsh-opencode-go`；stock 有 `opencode-go`（不同 id）；无订阅 bundle | 同上；`deepseek-v4.1-flash` 仅作为推荐文本模型说明，不显示为当前默认，除非 `models/catalog` 实际给出 | 不能把 stock `opencode-go` 当作本插件；不静默换模型/不默认消耗 Codex 文本额度 |
| 豆包工作 | 仅截图确认设置入口；**包名、版本、provider id 未核实，不得猜** | 空白 Host 未观察到豆包相关 provider/bundle | 只显示静态“兼容性：用户本机实测默认通过”，以及“身份/入口以本机官方安装的插件与设置页为准；本工作台不猜包名或路由” | 不编造包名/路由/已安装/授权/额度 |

公共说明（三卡共用）：

- 兼容性勾选是 2026-12-19 用户本机实测后的**静态登记**（来源 `docs/phases/03-providers.md:7`），不是本工作台的自动化测试结果，也不由本工作台复测。
- 授权/额度：官方公开 RPC 未提供三项订阅的实时登录、授权或余额；仅在有官方原生页面时由用户在官方页面查看。面板文案写「授权与额度以原生设置/供应商页面为准；工作台不读取凭据」；若无数据不写“已用完/已授权/未登录”等猜测（需求中的“已用完/未授权/过期/无权限/断网提示”在官方页面负责；工作台汇总页只在官方 RPC 返回错误时显示该错误原文/错误码，并保留“重试”）。

### 2.6 首页三视图与离线预览资产现状

- 入口：`plugins/workbench-brand/src/client/index.tsx:24, 141-186`（slots `sidebar.panellist`、`main`、`conversation.input.right`、`settings.section`/`icon`）；`views.tsx:258-279` 把首页包到 `Stage3Home`。
- `Stage3Home.tsx`：
  - 获取模板/采用状态走自有 `/local/v1/stage3/*`（`stage3/api.ts:96-125`）；
  - 主会话列表来自注入的 `sessions.list`（`api.ts:181-204`，`Stage3Home.tsx:255-278`）；未绑定/无会话时不读任务；
  - 任务板/成员只读官方 `POST /api/session/projections` 的 `agentTeam.tasks` 与 `subagentCatalog`（`api.ts:158-178`，`Stage3Home.tsx:280-307`，每 4s 轮询）；未开启/无任务有诚实空态（`Stage3Home.tsx:555-607`）；
  - 工作群只读同一任务列表与成员，无聊天/发送（`Stage3Home.tsx:623-688`）；`openMember` 只调 `uiWorkspace.openSession(memberId)` 打开原生会话（`Stage3Home.tsx:309-319`），不发消息；
  - 角色↔成员匹配 `matchMember` 仅把 `role.id/name/presetId/name去掉岗` 与 `member.name/label` 做小写文本匹配（`Stage3Home.tsx:68-84`），匹配不到列“未映射岗位成员”；这是近似，不是权威绑定；
  - 3D 岛使用 `preset-preview` 占位而不是伪造员工（`Stage3Island.tsx`、交接文档 `docs/phase3-06-handoff.md:16, 32`）；
  - 详情/工作群没有任务写、没有“请此人修改”定向发送、没有审核/退回/交付版本。
- 离线预览资产（UI02/UI06，仅开发名义装载，不在生产默认插件列表）：
  - `src/features/super-workbench-pages/ui02/GroupPage.tsx` 明确“仅本地 UI 预览”“示例消息”；`ControlPage.tsx`/`OrgBoard.tsx`/`ReviewPage.tsx` 的节点、审核状态、退回连线都是内存示例；`ui02/ArchitecturePage.tsx` 的“退回修改”仅示例连线。
  - `src/features/super-workbench-pages/ui06/ProductImagesPage.tsx`、`PostersPage.tsx`、`PanelsPage.tsx` 等是离线样例与本地交互；样例文案/图片不是工具回执。
  - 这些资产的布局/文案仅可作视觉参考；**不得把其中样例数据、消息、审核状态、发图结果接入生产逻辑**，也不能据其通过宣称真实协作已接通。

## 3. 第 09 步第一段合规实现建议：模型与订阅入口面板

### 3.1 方案选择

| 方案 | 结论 | 理由 |
|---|---|---|
| 复用官方模型设置页，不做任何 UI | 必须保留，但不足以记 09 入口面板 | 官方页已是唯一配置面；但“设置 → 模型与订阅”需要一个带三订阅兼容性登记/说明的汇总入口 |
| 在 `settings.section` 追加只读「模型与订阅」页 + 首页摘要 | **推荐第一段实现** | 纯公开槽位、纯官方只读 RPC；不复制表单、不改核心、不读私有存储；停用品牌插件即完全恢复 |
| 在 `settings.launcher`/`settings.notice` 抢占并自绘打开分节的按钮 | **不做** | 两个 single 槽与账号 UI 冲突；会破坏原生账号入口 |
| 在品牌页用 `window`/DOM 模拟点击原生设置导航以“跳转” | **不做** | 违反公开扩展点/不模拟按键；原生导航就在设置面板左侧，直接说明路径即可 |
| 新增 Host 路由读取 provider/模型状态 | **第一段不需要** | 官方 RPC 已够；新增路由反而容易复制或越权读取配置/凭据 |

### 3.2 明确文件/函数/数据属性（建议，供下一轮实现；本步未改生产代码）

1. **新增客户端只读数据模块** `plugins/workbench-brand/src/client/stage3/providers-api.ts`（或 `providers/api.ts`）：
   - 复用 `nativeRpc`（从 `./api.ts` 导入，当前已导出 `nativeRpc`）或抽出同源封装；类型声明 `ProviderOverview`（只放安全字段）。
   - `getProviderOverview(signal): Promise<ProviderOverview>`：并行调用
     - `llm/listProviders {}` → `liveRoutes: {id,name}[]`；
     - `llm/listConfigurableProviders {}` → `directory: {provider,displayName,settingsNs,declared?}[]`（只保留展示必需字段，忽略 env/baseURL 等细节或只显示“需要配置”）；
     - `models/catalog {}` → `defaultSelection`, `routableProviders`, `groups`（只保留 `{id,name,models:[{id,name,description?,badge?}]}`), `failures`（保留 message 摘要）。
   - 对每个 RPC 用独立容错：成功/失败区分（例如 `Promise.allSettled` + `sourceStatus`），错误显示官方 `error.code`/`message` 与重试；*不能*因为一项失败就伪造成功/空为“没有订阅”；全部失败时只显示“无法读取官方模型状态”。
   - 不做任何写调用：不调用 `llm.discoverModels`、`credentials.*`、`settings.*`、`pluginManager.*`（第一段）。不传密钥/端点到任何地方。
   - 派生函数（纯函数，便于单测）：
     - `isLiveRoute(overview, id)`、`findDirectoryEntry(overview, id)`；
     - `catalogReadiness(overview)`：`default` 仅作为名称展示；仅当 `routableProviders` 含其 provider 且 `groups` 有对应模型时标“官方目录有可用模型”，否则标“默认名（当前无可路由模型）”。失败项单列。
   - 订阅静态登记常量（**只含名称/文档身份/说明，不含凭据/额度**）：

     ```ts
     const PROVIDER_SUBSCRIPTIONS = [
       { id: 'codex-subscription', label: 'Codex 订阅', package: 'dsh-codex-subscription@3.4.0', providerIds: ['openai-codex'], routeNote: '注意：stock pi-ai 目录也存在同名 openai-codex，目录项不代表本订阅已安装/已登录' },
       { id: 'opencode-go', label: 'OpenCode Go', package: 'dsh-opencode-go@0.7.4', providerIds: ['dsh-opencode-go'], routeNote: 'stock opencode-go 与项目指定的 dsh-opencode-go 不是同一路由' },
       { id: 'doubao-work', label: '豆包工作', package: null, providerIds: [], routeNote: '包名/版本/路由未核实；以本机官方插件页与设置页为准' },
     ]
     // compatibility 字段固定为用户本机实测静态登记，不从 RPC 推导：
     // compatibility: 'user-local-confirmed-static'
     ```

   - 状态判定只可写：`liveRoutes` 是否包含精确 provider id；目录是否包含精确 provider；`catalog.routableProviders/groups` 是否列模型；否则一律“以原生页面为准”。对 `openai-codex` 额外提示同名冲突，不把 live route/directory 命中当作订阅插件身份。

2. **新增只读设置分节组件** `plugins/workbench-brand/src/client/providers/ProvidersSection.tsx`（或 `stage3/ProvidersSection.tsx`）：
   - 导出 `ProvidersSection({ close? })`（`settings.section` 实际传 `close`；组件可只用加载/重试，不需要 `close` 也可）；挂载时 `useEffect` 调 `getProviderOverview()`，支持手动「刷新」；卸载置 alive/abort 防迟到响应（沿用 `Stage3Home` 的 seq/alive 模式）。
   - 结构：
     - 标题「模型与订阅」+ 说明“只读汇总，配置与登录均在官方设置完成；不保存账号、密钥、余额”。
     - 官方状态块：默认模型名（注明“默认配置名，不代表已连接/可用”）、`routableProviders`/`groups` 的可路由模型计数与列表（如无则「官方目录当前没有可路由模型」）、live 路由数量与官方名、目录项是否声明、加载中/失败/重试（`role=status`/`alert`）。
     - 三订阅卡（固定顺序：Codex 订阅 / OpenCode Go / 豆包工作）：名称、指定包/路由（豆包写“身份待核，以官方安装为准”）、静态徽标「兼容性：用户本机实测默认通过（登记）」、真实观测状态（仅官方 RPC 可得部分）、引导文字「在左侧原生设置分节『模型』/对应插件分节或插件页查看、配置与授权」「授权、额度与用量由原生供应商页面提供；工作台不读取密钥、不查询或猜测额度」。
     - 底部：明确“不在这里登录、不改配置、不发模型/生图请求；兼容性勾选为静态登记，不代表已安装或已授权”。不要放“去登录/充值/查额度”假按钮；不要放指向不存在的 section id 的按钮。
   - 数据属性（供单测/E2E）：`data-no996-providers-root`、`data-providers-source="official"`、`data-providers-status="loading|ready|partial|error"`、`data-providers-refresh`、`data-providers-default-provider`/`data-providers-default-model`、`data-providers-routable-count`、`data-providers-live-count`、`data-providers-subscription="codex-subscription|opencode-go|doubao-work"`、`data-providers-compat="user-local-confirmed-static"`、`data-providers-live-route="true|false"`、`data-providers-directory-entry="true|false"`、`data-providers-auth-state="not-exposed"`。

3. **新增/复用首页摘要组件** `ProvidersHomeSummary`（放在同一 `ProvidersSection.tsx` 或 `ProvidersHomeCard.tsx`）：
   - 在 `Stage3Home.tsx` 顶部操作区下方/状态带上方放一个紧凑只读条/卡（`data-no996-providers-home`），展示：默认模型名（配置名）+ 可路由模型数 + 三订阅兼容性静态登记勾（每项带 tooltip/说明“静态登记，不代表安装/授权/额度”）+ 原生入口提示「左下角 设置 → 模型与订阅 / 模型」。
   - 加载/失败只显示官方 RPC 结果/错误与「重试」，不假成功。首页和设置页共用 `getProviderOverview()`，可选传入已加载快照避免重复请求。
   - 首页不自动登录、不请求模型、不探测额度；可在 `Stage3Home` 挂载时加载一次，或按需点击刷新，无 4s 轮询（官方设置页 store 会监听推送，我们的只读摘要仅按需刷新即可）。

4. **注册**：在 `plugins/workbench-brand/src/client/index.tsx` 的 `apply` 中追加（保留既有 `no996-brand`）：

   ```ts
   ctx.slots.inject('settings.section', () => ctx.slots.register({
     name: 'settings.section',
     id: 'no996-providers',
     order: 11,
     label: () => '模型与订阅',
   }, ProvidersSection))
   ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
     name: 'settings.section.icon', id: 'no996-providers',
   }, ProvidersIcon))
   ```

   不注册/不遮蔽 `settings.launcher`、`settings.notice`；不改官方 `models` 条目；`ProvidersIcon` 用现有品牌图标或简单 SVG（可选，缺省会回退官方齿轮图标）。

5. **样式**：新增 `plugins/workbench-brand/src/client/providers/providers.css` 或并入既有自有样式，选择器限定 `no996-providers`/`no996-providers-*` 与 `data-no996-providers-*`；只用官方主题令牌 `--dsw-alias-*`/`--dsw-radius-*`（含亮/暗），不写死浅色背景；`@media (prefers-reduced-motion: reduce)`；状态文本使用可读文本 + `role=status`，失败 `role=alert`；1440/820 窄屏与键盘焦点需在下一轮真实验收。

6. **构建/验证（下一轮执行时）**：
   - 构建品牌客户端：`node_modules/node/bin/node.exe plugins/workbench-brand/scripts/build-client.mjs`（产物 `plugins/workbench-brand/lib/client.js` 属自动生成，需按项目流程重建；本步未改）。
   - 静态/单测：对 `getProviderOverview` 的归一化/错误分支/`catalogReadiness` 用合成响应测试（无网络）；真实官方 Host 只读断言可复用本次 `providers-probe.mjs` 思路；官方 slot 名、类型与包版本静态断言（`settings.section` 由官方 list 声明、id 不冲突、未注册 single 槽、客户端 bundle 不含 credentials/settings/discoverModels 调用字符串）。
   - E2E（后续）：官方设置 → 模型与订阅可见、三卡文案正确；断网/401/500 显示错误与重试；停用品牌插件后该分节消失且官方设置正常；`docs/probes/providers-09.md` 的诚实断言保留。

### 3.3 只读状态展示规则（汇总）

| 数据 | 可以显示 | 不能显示/不能推断 |
|---|---|---|
| `models/catalog.default` | “默认配置：provider / model（名称）” | 不能写成“当前可用/已授权/已连接”；即使 `routableProviders=[]` 也如实显示“当前官方目录无可用模型” |
| `models/catalog.routableProviders/groups` | 当前官方目录可路由的 provider/模型计数与名称 | 不把失败/空目录写成成功；不推断工具（`codex_image_generate`）可用 |
| `llm/listProviders` | 官方 live route 的 id/name 及数量 | 不当作凭证已配置、订阅插件已安装或已授权 |
| `llm/listConfigurableProviders` | 可配置目录项/displayName/declared 状态（如需要） | 不把 `nativeAuth.oauth=true` 写成“已登录”；不把 stock `openai-codex`/`opencode-go` 当作三订阅身份 |
| 三订阅静态登记 | “兼容性：用户本机实测默认通过（静态登记）” + 原生入口指引 | 不显示“已安装/已登录/已授权/额度/余额/已用完/GPT 可用/生图可用”等无证据状态；不调用登录/充值/OAuth |
| `pluginManager/listBundles`（若后续采用） | 仅在确切包名已登记且官方返回匹配时显示“官方插件列表可见：name@version” | 不猜豆包包名；不把官方 stock bundle 当作订阅插件；第一段可不接 |

### 3.4 后端结论

- **第一段无需新增 Host 路由或服务**。官方只读 RPC 已覆盖 provider 目录、live 路由和模型目录；新增 `/local/v1` 路由只会增加复制/权限/凭据面。
- 如果后续确需“安装/启用状态”的汇总且官方 `pluginManager/listBundles` 在目标部署不可用，只能在**第 11 步确认三包确切包名/版本与分发之后**，按最小只读原则由官方 `pluginManager/listBundles` 结果派生或做白名单只读接口；绝不扫描 `DSH_HOME`/profile 文件、不读凭据、不保存订阅状态。

## 4. 三视图 AI 协作 / 审核返工：现状、官方能力与缺口

### 4.1 现状（生产代码）

- 仅当在首页绑定一个原生主会话后，`getTeamProjection(boundSessionId)` 才调官方 `session/projections` 读取 root 的 `agentTeam`（`enabled/tasks`）与 `subagentCatalog`（成员 id/name/label/mode/createdAt），4 秒轮询且带丢弃迟到响应的 `seq`（`Stage3Home.tsx:280-307`；`api.ts:158-178`）。
- 团队未开启/无任务/无成员时明确空态；任务板只读显示 `subject/description/status/ownerName/revision/writeScopes`（`Stage3Home.tsx:560-606`）；没有任何任务写或成员写按钮。
- 工作群只是同一任务列表的另一个只读视图 + 成员选择；打开成员对话只跳转 `uiWorkspace.openSession(memberId)`，不发送（`Stage3Home.tsx:309-319, 623-688`）。
- 角色↔成员只靠文本匹配（`Stage3Home.tsx:68-84`）；模板岗位 `reviewer:true` 仅来自 `shared/stage3-contract.ts`，无实际审核关系记录。
- 已采用模板状态仅存 `adoptedTemplateId` + `presetIds`（`server/business/stage3.ts`，见 `docs/phase3-06-handoff.md:10`）；采用不等于启动成员/模型。

### 4.2 官方可复用 RPC / 函数（来自 team05 实测与官方 d.ts）

- 任务/成员只读：`session/projections`（root）→ `agentTeam.tasks[]`、`subagentCatalog[]`；`session/page` / `session/follow`（subagent address `{kind:'subagent',parentSessionId,childSessionId,mode:'continuable'}`）读成员可见历史；`session/state` 看会话运行/忙碌。
- 团队开关：`agentTeams/setEnabled {agentId, enabled}`（官方 Remote，仅精确存活 root；可由用户显式操作，但不能伪装开启或自动启动成员）。team05 仍标为仅 `enabled:true` 实测，关闭/重开未测。
- 模型/团队工具命令：官方模型回合内可调用 `team_task_create/list/get/update`（`action` 支持 claim/release/edit/set_dependencies/complete/reopen/reassign/delete；无浏览器写 RPC，服务方法未 `@Remote`）；模型 `send_message`（lead→成员、成员→成员/lead，进目标收件箱，回执是受理非回复）；模型 `subagent` 创建/派发成员（stock `standard` schema 无 `agent_preset`，需父预设配置 `allowedAgentPresets`）。
- 浏览器→成员定向：官方 `subagents/prompt {request:{requestId, childSessionId, delivery:'queue'|'steer', content:[{type:'text',text}], clientTimeZone?}}` → `value:{messageId}`；这是**官方定向投递**，目标离线/无活根报 `subagent/delivery-unavailable`；先恢复活根再发，不自动转主会话、不重建同名成员；私有内容只属于该成员历史。
- 浏览器→root：`session/prompt`；无原生群聊广播，也不解析字面量 `@`。
- 预设：`agentPresets/list|read` 只读；`agentPresets/select` 已启动会话报 `agent-preset/locked`；`agentPresets/composed` 对子代理 child id 被路由所有权拒绝 `session/agent-busy`；模板预设经生成 bundle 由官方 CLI 安装（06 已完成 29 岗位生成，真实派发留待 09 验证）。
- 独立审核/退回：**没有官方审核 RPC**；只能由独立审核成员/总指挥在模型回合中通过 `team_task_update` 等工具执行并回读投影；业务层复核决定需自有交付服务记录，且不能写成改了官方任务状态，除非重读投影确认。
- 证据入口：`docs/probes/team-05.md:84-102, 249-320`；`docs/phases/03-teams.md:101-110`。

### 4.3 缺口矩阵与最小自有服务建议

| 能力 | 当前三视图 | 可复用官方能力 | 缺什么 / 最小新增（不复制任务库） | 诚实 UI 规则 |
|---|---|---|---|---|
| 任务板真实状态 | 只读 `agentTeam.tasks`/`subagentCatalog`（4s 轮询）；有未开/空态 | `session/projections`（只读）；`agentTeams/setEnabled`（显式开启） | 若要准实时改走官方事件/`session/observeProjections`（未验）或缩短按需刷新；等待/失败/中途中止状态来自会话事件；不要自建任务状态机 | 只标官方 status（pending/in_progress/completed/deleted）；业务“待复核/已交付”另列业务字段，不覆盖官方 status |
| 任务创建/认领/改派 | 无按钮 | 仅官方模型工具 `team_task_*`；无浏览器写 RPC | 第一段只读指引：让总指挥/成员在官方会话中调用工具，或由用户显式发消息触发；若做 UI 写，必须走官方模型输入/工具链并回读 `session/projections` 确认 revision | 不提供假“写任务板”直写；工具失败/拒绝显示原因，不显示已更新 |
| 团队开启 | 只提示未开启；不能在页面开启 | `agentTeams/setEnabled`（官方 Remote，仅活 root） | 可选“在官方对话启用”指引；如加显式按钮须确认 root 存活并按投影回读 | 不自动开启、不伪造成员在线 |
| 角色↔成员绑定 | 文本匹配 `name/label`↔role（不可靠；team05：catalog 无 agentPreset 字段） | `subagentCatalog` 是唯一成员目录；子代理会话不能 `agentPresets/composed` 查 childId；实际 `agent/created` header 有 preset（但不在投影字段） | 需新增空间隔离的显式绑定记录（可由用户绑定角色到已存在的 childSessionId，或由创建事件证据绑定），并在读取时校验 childSessionId 仍在 `subagentCatalog`；不按数组顺序/姓名猜；无绑定时明确“未绑定成员” | 未绑定时显示“预设岗位·未启动”；成员改名/删除后绑定失效；不虚构在线 |
| 显式定向修改（“请此人修改”） | 无；工作群仅选中/打开对话 | `subagents/prompt`（指定 childSessionId + requestId 幂等，返回 `{messageId}`）；root 走 `session/prompt`；模型 `send_message` 是模型间；无群发 | UI 需：显式选择目标成员（不是文本 @）、每目标草稿隔离、带上业务引用（任务 id/revision、交付 id/version、用户要求）、发送前确认；收到 `messageId` 才能显示“官方已受理/已发往该成员”，错误码原样显示；忙时可按官方队列处理；无活根要先提示恢复主会话 | 绝不默认广播/转总指挥；无回执不显示已送达；不把“私聊”自动全文公开到群 |
| 成员历史/跳转 | 仅 `uiWorkspace.openSession(memberId)`，没有历史预览 | `session/page`/`session/follow` subagent address；`uiWorkspace.openSession` 打开原生成员会话 | 第一段可继续只跳原生；如需内嵌只读历史需按地址读官方 `session/page` 并标注只读来源（不要另建消息库） | 不伪造对话/记录；查看不等于发送 |
| 独立审核 / 退回 | 仅模板 `reviewer` 标记与工作群只读任务列表；无审核动作 | 官方无审核 RPC；审核成员在模型回合用 `team_task_update` 等；任务投影可确认 revision/status/owner | 业务复核记录：**复用现有 `server/deliverables`** 的版本 + `review`（accept/request_revision）；但现有 `authorRef` 恒为 `principalId`，`DeliverableReviewRequest` 无 reviewerRef，无法证明审核人≠作者；需在 09 后续增加 reviewer/role/member 身份校验字段（或新的业务复核服务），并校验审核成员不是作者；退回重核只由独立审核/负责人操作；不把 accept 写成自动发布 | 未验证独立审核身份不显示“审核通过”；未回读官方任务不改官方状态；无审核记录显示“待复核（未审核）”；样例/预览不冒充 |
| 交付物引用/版本 | 无；任务只有 `description` 文本，无 result/artifact | 任务描述可写引用；官方 deliverables 卡片属于会话 `present` 文件的展示，不等同业务交付库；`server/deliverables` 已有 create/revise/review/list、状态 `pending_review/accepted/revision_requested/superseded`、版本历史、幂等 requestId/CAS | 复用 `server/deliverables`（现已在 business host 挂载：`plugins/workbench-business/src/host.js:249,270`；路由 `shared/deliverable-contract.ts:6-11`；`server/deliverables/service.ts:58`）；但它缺“真实工具回执/附件/图像回执”字段（`DeliverableVersion` 仅 content/summary/authorRef/sourceKind/sourceConversationId/sourceRunId/sourceTaskRef/createdAt/status/reviewNote），也缺与官方 task revision/member 的强校验。故 09 面板展示业务交付前需补最小引用记录（或扩展合同）：把 `deliverableId + version + rootSessionId + taskId + taskRevision + roleId/memberId + 来源回执/附件引用` 保存；内容仍以正文/摘要为主，图片仅登记真实 `codex_image_generate` 成功回执与附件 | 无真实回执/附件不显示“图片已交付”；`description` 引用仅标“任务描述内引用”；样例不写库 |
| 返工重跑范围 | 未实现 | 模板 `layout.dependsOn`/`handoffEdges`（`shared/stage3-contract.ts:16-27`）；`team_task_update` 的 reopen/reassign/set_dependencies | 需业务层计算受影响岗位/任务，由用户显式发定向消息或总指挥模型回合发起；任务修改不会自动唤醒成员（`wait_agent` 不被任务事件结束）；不自动循环重试/不自动另起成员 | 只显示已获回执的派发；未验证重跑范围时不显示“已只重跑受影响项” |
| 工具权限审批 | 交由官方 | 官方审批流/`session` 事件；team05 未验撤权/重连不重发 | 09 只读展示不绕过权限审批；不新增权限管理系统 | 不显示“已批准”；审批以官方浮层为准 |

**最小自有服务边界建议（第 09 后续，不在本步实现）**

- **复用现有** `server/deliverables`（`shared/deliverable-contract.ts` + `server/deliverables/service.ts`）保存业务交付版本与复核动作：`create`（requestId/title/content/…/sourceKind/sourceTaskRef/sourceConversationId）、`revise`（expectedRevision 乐观锁 + supersede 旧版本）、`review`（version + accept/request_revision + reviewNote）。它不写官方任务库，不替代官方任务状态。
- **需补的最小自有记录**（可选：在 `server/deliverables` 合同上做向后兼容扩展，或新增空间业务根下的 `stage3/collaboration.json` 白名单服务，由 business 插件挂 `/local/v1/...` 并复用 owner 鉴权/CAS）：
  - `roleBindings[]`：`{rootSessionId, templateId, roleId, childSessionId, boundAt, source:'explicit'|'verified-creation'}`；读取前必须用官方 `subagentCatalog` 校验；删除/换绑显式。
  - `deliveryLinks[]`：`{deliverableId, version, rootSessionId, taskId, taskRevision, roleId, memberId, evidenceRefs[]}`；仅接受真实工具回执/附件引用，不复制模型正文当证据。
  - 扩展复核身份：`reviewerMemberId/roleId`，校验 `reviewer ≠ author`；在 `deliverable.review` 时为 accepted/revision_requested 绑定该版本与复核人；无官方任务状态回写，只写业务复核结果。
  - 不新增：任务数据库、聊天消息队列、第二发送器、模型凭据/额度存储、自动调度器。
- 建议后续小组件顺序：① 显式绑定/未绑定状态；② 只读交付列表 + 复核记录（deliverables）；③ 显式选择目标成员的定向请求（`subagents/prompt`，回执后才显示已受理）；④ 官方对话引导下的任务创建/退回；⑤ 真实工具回执后的图片交付登记。所有动作必须可按空间/根会话/任务/成员/版本追溯，且以官方投影/回执回读为准。

## 5. 风险、未验与授权边界

- **未验（不得宣称）**：三订阅插件实际安装后的设置页/入口与登录/授权/额度/用量查询；`codex_image_generate` 真实工具调用与附件；真实模型质量/费用/限流；浏览器点击新「模型与订阅」面板（尚未实现）；离线/断网/权限拒绝/过期/已用完在原生页面的实际表现；`pluginManager/listBundles` 在正式工作台浏览器会话下的权限表现（探针仅临时 Host owner 成功）；`session/follow` 流式、`subagents/prompt` 在 09 UI 的接入、独立审核身份、真实重连/撤权。
- **版本与身份风险**：`openai-codex` 是 stock pi-ai 目录已有同名项；`opencode-go`≠`dsh-opencode-go`；豆包包名/路由未核实；升级 DSH 后必须复核 `llm/listProviders`、`models/catalog`、`settings.section` 注册与 `settings.models.*` 槽，官方包版本按 `0.3.0-rc.4` 固定。
- **安全风险**：不要把 `/api/llm/*` 或 `/api/settings/describe` 的原始返回整包渲染；只取白名单字段（id/name/message 等），避免显示环境变量名列表/本地路径/配置内容；`settings/describe` 与凭据相关接口第一段不调用；所有错误只显示脱敏 code/message。
- **预装分发边界**：`docs/phases/03-providers.md` 的“兼容性默认通过”仅勾选记录；三订阅包真实预装、许可核对、身份与分发属于第 11 步，本步 `fresh Host` 无这三包不构成对用户机器的判断，也没有触碰用户机器环境。
- **提交与变更边界**：本子任务只新增/更新 `docs/probes/providers-09.md`、`tests/local/workbench-stage3/providers-probe.mjs`；未 commit/push，未改生产代码/依赖/产物。

## 6. 复核命令与证据索引

```sh
# 仅隔离官方 Host 只读探针（临时 HOME，不写仓库证据，结束自动清理）
node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/providers-probe.mjs
```

- 本次输出：`outcome: PASS`，`assertions: 10`（上文 §1 摘要）；结果直接来自该命令 stdout，无额外仓库证据文件。
- 文档依据：`docs/phases/03-providers.md:5-23`；`docs/phases/03-workbench.md:48-60`；`docs/phases/03-views.md:53-82`；`docs/phases/03-teams.md:101-110`；`docs/probes/team-05.md`；`docs/phase3-06-handoff.md:35-46`；`docs/ui-guidelines.md:1-13`。
