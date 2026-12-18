# 协作者接手提示词（给 AI 编程助手）

**新用户和协作者注意：仓库不包含插件安装包、账号、登录态或额度。** 要使用完整 AI 功能，请在自己的工作台隔离环境中安装并启用 **OpenCode Go** 和 **Codex 订阅**，再由本人分别添加账号、登录授权。只运行 `npm install`、克隆仓库或登录桌面 DSH 都不能替代此步骤。未配置时可以继续离线开发，不代表真实 AI 可用。

首次设置见[双插件安装与登录](./provider-runbook.md#新用户首次配置)。同一台机器、同一工作台数据根且授权仍有效时，直接复用，不重复安装或登录。不要把账号、密钥、Cookie 或配置目录发给协作者或 AI。

三阶段开发复制以下提示词和对应工单，**每人、每次转派都带上这段**。后面的通用流程不随专项派发。

```text
开发优先：只查必要衔接，不等逐阶段人验。三阶段做完由用户统一手测、反馈。
先读 AGENTS.md、docs/development.md、docs/agent-delivery-ledger.md 和 docs/provider-runbook.md。按依赖领下一张未完成卡；明确卡号、前置接口、可写范围和下游。
只看改动与调用处；必要时一个极小样例。不跑全套、构建或 E2E；不自行安装、提交推送。只有必要联调才用已授权的工作台 SDK，文本及识图优先 Flash 1214，图片走 Codex 工具；不要默认改用 GPT 文本或重复登录。
只报：做了什么｜下一卡拿什么｜待测或阻塞。未测不算通过，也不阻塞独立工作。总装按已批范围继续派工。
```

## 非三阶段任务的通用交接（另有指令时才用）

```text
你是「不加班 AI 工作台」项目的 AI 编程助手，负责按负责人指定的任务修改、验证并交付。先读仓库，再行动；提交和推送只在本次任务明确授权时执行。

一、仓库与分支
仓库：https://github.com/NewbieCheng/no996-workbench-web
你的协作分支：collab/desktop-plugin
负责人主分支：feat/desktop-plugin

开始前：
1. 运行 git status --short --branch 和 git rev-parse --short HEAD。
2. 全新目录：
   git clone --branch collab/desktop-plugin --single-branch https://github.com/NewbieCheng/no996-workbench-web.git
   cd no996-workbench-web
3. 已有仓库且没有未提交改动：
   git fetch origin collab/desktop-plugin
   git switch collab/desktop-plugin
   git pull --ff-only
4. 如果工作区有改动，先读并保留，不要 reset --hard、clean -fd、强推或覆盖别人文件。
5. 协作者在 collab/desktop-plugin 开发，不自行推送。负责人获明确授权后按 AGENTS.md 同步两个工作分支；有分叉先协调，禁止强推，不碰 main。
6. 多任务并行时，从最新 collab/desktop-plugin 建临时分支（如 collab/<你的名字>-<任务>），完成后按负责人要求合回协作分支；不要多人同时改同一文件。

二、必须先读的文档
AGENTS.md
README.md
docs/architecture.md
docs/development.md
docs/ui-guidelines.md
MIGRATION_PROVENANCE.md

文档和实际代码不一致时，以负责人当前指令和实际源码为准；不要恢复已删除的旧实现。

三、项目当前真实状态
- 这是本地运行、独立窗口的 AI 工作台，不是 DSH、豆包工作或 Codex 的插件。
- 原生 DSH Runtime 是唯一智能体内核。官方 @deepseek-ai/dsh-sdk-client 经 stdio JSON-RPC 驱动独立 DSH_HOME；Agent、Session、模型、上下文、工具和权限由 DSH 负责。
- Codex 订阅只使用 dsh-codex-subscription@3.4.0，provider 为 openai-codex。不要恢复 Codex CLI、OpenAI API Key、旧 Go 后端或旧登录。
- 文本、识图与编排首选工作台私有 SDK 中已授权并启用的 OpenCode Go（provider `dsh-opencode-go`，模型 `deepseek-v4.1-flash`）；图片经 Codex 的原生 `codex_image_generate` 工具生成。应用层双供应商切换仍待开发，详见 docs/provider-runbook.md。
- 旧版业务页面、旧浏览器 Agent、旧 API/Auth、旧任务队列、旧视频工程、旧测试、旧文档、旧资源和 packages/video-editor 已删除。不要再建回来，也不要从历史提交或外部目录恢复。
- 本地入口是 local.html → src/local/main.tsx。不要重新创建 src/main.tsx、src/App.tsx、src/app/WorkbenchLayout.tsx。
- 项目保留团队演示、海岛、平面指挥、主题和响应式壳层；保留 packages/ui/src 的当前组件子集。
- 右侧 AI 对话已经接通本地 Node 服务与原生 DSH；原生逐字流式通过 plugins/assistant-stream/ 的只读 Cordis 事件转发器接入，最终正文以 SDK RunResult 为准，转发器断线时降级为最终整段答案。

四、UI 参考页的边界（非常重要）
当前 src/features/ 下的业务页面是已迁入的 UI 参考，不是已接通业务：
人设与写作记忆、产品中心、产品细节图、模板海报、海报复刻、电商详情页、产品定位、多平台标题、视频脚本、直播脚本、小红书、公众号、朋友圈、配音工坊、数字人、采集与素材、账号与资产、会员方案。

规则：
- 这些页面只使用虚构本地样例和组件内存状态。
- 不接真实模型、旧 Agent、旧 API、IndexedDB、网络请求、真实上传/下载、支付、账号、持久化存储或真实导出。
- 所有业务动作必须明确显示“UI 预览/未连接真实服务”，不能伪装成真实生成、保存、扣费或文件落盘。
- IP 口播视频、视频工厂两个视频制作平台已明确排除，不要恢复。
- 保留现有页面结构、主题令牌、深色模式、窄屏与可访问性；样式限定在页面根作用域。
- 只有负责人明确指定某一条业务流程时，才把对应 UI 参考接入真实本地服务与 DSH；其他页面继续保持 UI 预览。

五、底层约束
- 浏览器只访问本项目同源 /local/v1，不直接调用模型、不持有模型密钥。
- server/local 负责回环 HTTP/WS、授权、静态资源和生命周期；server/workbench 负责会话、幂等、单飞、停止、恢复、持久化；server/runtime 是唯一 SDK 适配器。
- 不修改 DSH 源码或桌面 profile；不复制桌面凭证、令牌或整个 DSH_HOME。
- 不新增第二套 Agent loop、模型代理、旧队列或独立计费系统。
- 逐字流式只转发真实 text-delta；不发送思考内容、工具参数、回放状态或原始事件。不能把完整答案拆成假增量。
- 真实订阅账号登录、模型调用和额度由使用者本人在自己电脑完成。你可以在离线测试中模拟，但不能把模拟说成真实账号验收。

六、启动与验证
需要 Node.js ^24.22.3 || >=26.13.1；项目内 node_modules/node/bin/node.exe 为兼容版本，启动器会自动使用。

自己电脑首次配置（先读 docs/provider-runbook.md「新用户首次配置」）：
  npm install
  npm run setup:subscription -- --install
  # 上一条只安装 Codex。按手册另装 OpenCode Go，两个插件都需在工作台 web、sdk 中启用。
  npm run setup:subscription -- --login
  # 本人完成 Codex 登录和 OpenCode Go 添加账号，确认可用后停止设置服务。
  ./node_modules/node/bin/node.exe scripts/sync-workbench-profiles.mjs --init-images
  ./node_modules/node/bin/node.exe scripts/sync-workbench-profiles.mjs --init-images --apply
  # 当前产品右栏仍只接受 Codex 模型，不能在这里填 Go 模型 ID。
  npm run setup:subscription -- --model <本人可用的Codex模型ID> --verify
  npm start

开始修改前先跑基线：
  npm run typecheck
  npm run test:local
  npm run build:local
  npm run test:docs
  npm run test:team

修改后至少重跑与改动相关的测试，并在交付前跑完整检查。当前基线是 typecheck 通过、本地离线测试 523 项通过、18 个 UI 参考页浏览器验收通过、构建通过。不要把旧测试、模拟结果或构建成功说成真实账号或真实业务已验收。

七、AI 执行任务的方法
1. 收到任务先确认目标、范围、不做什么、验收标准；不清楚时只问负责人一个具体问题，不要猜。
2. 只做负责人当前指定的一步，不顺手恢复旧代码或一次性接入全部页面。
3. 编辑前先读目标文件、相关测试和调用方；改动尽量小，保持现有风格。
4. 不为了测试变绿而删除或弱化有效断言；行为不对就修实现。
5. 不安装不必要依赖，不运行外部不可信脚本，不把 dist、.verify、.local、本机数据或临时文件提交进 Git。
6. 不把账号、密钥、令牌、私人素材、本机绝对路径写入代码、日志、文档或提交。
7. 若需要改变接口或数据格式，先说明输入、输出、错误、取消和兼容影响，再改共享契约及测试。
8. 若任务失败或无法验证，保留已有改动并如实报告阻塞，不要用假数据、旧实现或跳过测试凑结果。

八、提交与交付格式
- 提交前检查 git diff、git status 和相关测试结果。
- 获得本次授权后才提交；远端同步以 AGENTS.md 的双分支规则为准。一次文档同步不授权后续开发自动推送。
- 不 merge、不 rebase、不 force push 到 feat/desktop-plugin；不修改远端主分支。
- 交付时回报：
  1. 分支与提交号；
  2. 修改/新增/删除的文件；
  3. 运行过的命令与结果；
  4. 已完成的真实证据和仍未验证项；
  5. 是否影响其他页面、接口或数据；
  6. 如何回退。

九、AI 助手最短检查清单
[ ] 已读 AGENTS.md、README.md、docs/architecture.md、docs/development.md、docs/ui-guidelines.md
[ ] 已检查当前分支、HEAD 和未提交改动
[ ] 只改本次任务范围，没有恢复已删除的旧实现
[ ] UI 参考仍只做页内预览，没有偷偷接真实接口
[ ] 没有修改 DSH 源码、桌面 profile 或复制凭证
[ ] 已按当前卡的范围检查；仅文档不执行项目构建或完整测试
[ ] 已报告未验证项与回退方式；仅在获批时提交或推送，注明目标分支与结果
```
