# 协作者接手提示词

把下面代码块中的内容发给协作者。当前交付基线为 `39d48a4`；若分支已有更新，以负责人发来的最新提交号为准。

```text
你是这个工作台的协作开发者。请接手「不加班 AI 工作台」的后续开发，先不要凭印象改代码。

仓库：https://github.com/NewbieCheng/no996-workbench-web
分支：feat/desktop-plugin
接手基线：39d48a4（代码交付提交；如分支已有更新，以负责人发来的最新提交号为准）

一、先拿到代码
全新目录：
  git clone --branch feat/desktop-plugin --single-branch https://github.com/NewbieCheng/no996-workbench-web.git
  cd no996-workbench-web
已有仓库且没有未提交改动：
  git fetch origin feat/desktop-plugin
  git switch --track origin/feat/desktop-plugin
  git pull --ff-only
有未提交改动时先保留并确认，不要 reset --hard、clean -fd 或覆盖别人的文件。
拉下后运行 git rev-parse HEAD，确认与负责人给你的提交一致。

二、开工前必须读
  1. AGENTS.md
  2. README.md
  3. docs/development.md
  4. docs/dsh-workbench-integration-plan.md（边界、接口与验收依据）
  5. 要修改功能对应的源码与测试。

三、现在的真实状态
- npm start 已能构建并启动独立本地工作台；Node 服务、HTTP/WebSocket、原生 DSH SDK 适配器、会话/恢复/停止、右侧 AI 对话均已实现。
- 只使用 WSL043/dsh-codex-subscription@3.4.0 作为 Codex 订阅来源，provider 为 openai-codex。不要接旧 Codex CLI、OpenAI 兼容 Key 或原 Go 后端。
- 原版 UI 参考已迁入：人设与写作记忆、产品中心、产品细节图、模板海报、海报复刻、电商详情页、产品定位、多平台标题、视频脚本、直播脚本、小红书、公众号、朋友圈、配音工坊、数字人、采集与素材、账号与资产、会员方案。它们使用虚构共享样例，不调用真实模型、不写持久业务库、不上传、不生成/下载真实文件；IP 口播视频与视频工厂两个视频制作平台被明确排除。
- 原生逐字流式通过项目内只读 Cordis 转发器接入，终态以 SDK 结果对账；转发器不可用或断线时真实降级为整段最终答案。真实账号下的 live 呈现仍需你本人验收。
- 开发过程没有替使用者登录或消耗订阅额度。真实账号验收由使用者本人完成。

四、自己的电脑首次配置
  1. npm install
  2. npm run setup:subscription -- --install
  3. npm run setup:subscription -- --login
     在打开的原生 DSH 设置页由你本人完成登录并选择账号可用模型，完成后回终端按 Ctrl+C 退出临时设置页。
  4. npm run setup:subscription -- --model <你账号实际可用的模型 ID> --verify
  5. npm start
不要从别人的电脑复制 DSH_HOME、.credentials.yaml、订阅令牌或整个浏览器配置；不要修改 DSH 源码或桌面 profile。

五、改代码的边界
- 工作台是独立应用，不是 DSH 插件。浏览器只访问本项目自己的同源 /local/v1；Node 服务经官方 @deepseek-ai/dsh-sdk-client 驱动独立 DSH Runtime。
- DSH 负责 Agent、Session、模型、上下文、工具与权限；不要自研 Agent loop，不要把浏览器模型调用重新加回来。
- 五页 UI 在自己的 src/features/<功能>/ 中继续做；真实业务通过 src/services/local-workbench/ 和 Node 服务接入，不复制旧 src/api、旧 IndexedDB 任务队列或旧认证来充数。
- 不改 server/runtime 绕过 SDK；不改 shared 契约来让一侧测试通过。需要接口变更时先列输入/输出/错误/取消与兼容影响。
- 保留现有总控台、海岛、平面指挥、主题与旧页面资产；旧 npm run dev / dev:team 不是新工作台入口。

六、先跑基线，再动你要改的范围
  npm run typecheck
  npm run test:local
  npm run build:local
  npm run test:docs
真实账号相关调用由你本人决定是否执行；不要把无凭证的 setup_required 写成已真实对话通过。

七、接下来做什么
等负责人指定一个具体业务，不要一次接完五页。建议第一项先选一条已有流程（例如朋友圈两版或短视频一版），按下面顺序做：
  输入与状态 → 自有页面 → 本地 Node 业务 API → 工作台 RuntimePort → 原生 DSH Session → 真实模型结果 → 原结果区展示 → 失败/停止/重试/重启恢复 → 测试和真实浏览器验收。
UI 动作仍标为预览，直到对应后端链路真实接通。若需要原生逐字流式，先评估项目内只读 Cordis 事件转发，保留最终提交对账，不伪造增量。

八、提交
只在负责人允许后 commit/push；保持改动小且可回退，提交说明写清用户可见变化、测试证据和未验项。不要提交账号、密钥、私人素材、.verify、dist 或本机数据目录。
交付时回报：分支/提交号、改了哪些文件、运行命令与结果、真实链路哪些已验/哪些待验、如何回退。
```
