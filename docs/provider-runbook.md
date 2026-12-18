# 工作台双插件：开工前先看这份成功样例

2026-12-18｜下方成功记录仅代表原测试机。**已登录就直接复用，不要重装、重登、复制桌面 Home 或先跑一次生图。** 本文的优先级取代早期「只用 Codex 做文本测试」的假设。功能接线看[逐卡台账](./agent-delivery-ledger.md)。

## 新用户首次配置

仓库不分发插件包、账号、授权或额度。每位用户要在自己的工作台里安装并启用两个插件，分别完成本人授权，才能使用完整 AI 能力。离线界面不要求登录。以下为 Windows 首次设置，均在项目根目录执行。

1. 执行 `npm install`，再执行 `npm run setup:subscription -- --install`。后者只安装 Codex 订阅到工作台 `web` 与 `sdk`，不包含 OpenCode Go。
2. 从可信发布方取得与下文校验值相符的 `dsh-opencode-go-0.7.4.tgz`，放在下载目录，不放入仓库。若拿不到对应包，联系维护者确认来源，不要下载同名陌生包或复制别人已登录的目录。用以下 PowerShell 在子进程内指定工作台 Home，分别安装到两端：

```powershell
$bundle = Read-Host '请输入 OpenCode Go 发布包的完整路径（不带引号）'
if ((Get-FileHash -LiteralPath $bundle -Algorithm SHA256 -ErrorAction Stop).Hash -ne '30cac9b9dbd44110f073049443e736aba0d461b6f183704bb184103502300124') { throw '发布包校验失败' }
@'
import { spawnSync } from 'node:child_process'
import { inspectSetup } from './scripts/setup-subscription.mjs'
import { buildRuntimeEnv } from './server/runtime/environment.ts'
const { node, dsh, paths } = inspectSetup({ probe: false })
if (!dsh || !node.supported || paths.dshHome === process.env.DSH_HOME) throw Error('请检查独立工作台环境')
const env = { ...buildRuntimeEnv(process.env, { dshHome: paths.dshHome }), DSH_HOME: paths.dshHome }
for (const profile of ['web', 'sdk']) {
  const r = spawnSync(node.path, [dsh.binPath, 'plugin', '--profile', profile, 'add', process.argv[2]],
    { cwd: paths.workspaceDir, env, stdio: 'inherit' })
  if (r.status !== 0) process.exit(1)
}
'@ | ./node_modules/node/bin/node.exe --input-type=module - (Resolve-Path -LiteralPath $bundle).Path
if ($LASTEXITCODE) { throw '安装未完成，请先检查失败的 profile' }
```

3. 执行 `npm run setup:subscription -- --login`。在自动打开的原生页面确认两个插件均已启用，再到「设置 → Codex 订阅 → 开始」登录本人订阅，到「设置 → OpenCode Go → 概览 → 添加账号」输入本人 OpenCode Go API Key 并启用账号。仅在原生页面输入，确认两边账号可用。记下本人可用的 Codex 模型 ID，回终端按 Ctrl+C 停止临时设置服务。
4. 停止工作台，执行下文「私有环境的持久化、同步与修复」第 4 步的预览及应用命令。再次预览不应提示更新。同步的是本机账号引用与图片偏好，不能替代登录。
5. 当前应用右栏仍需 `npm run setup:subscription -- --model <本人可用的Codex模型ID> --verify`，再 `npm start`。握手不代表真实推理；要单独验证 Flash 可按下文运行 `--text`。同一数据根下后续启动无需重新安装，失效时只处理对应账号。

## 实测路线

| 用途 | 工作台独立 SDK 的选择 | 本次证据 |
|---|---|---|
| 文本、编排 | `dsh-opencode-go` / `deepseek-v4.1-flash`，显示名 DeepSeek V4.1 Flash 1214 | 新进程收到精确文本 `WORKBENCH_OK`。不是 `-fast`，不要把 `1214` 拼进 ID。 |
| 生成图片 | 同一 Flash 会话调用 `codex_image_generate`，不切 GPT 文本。插件图片偏好 `gpt-image-2.6-flare`、质量 `auto` | 观察到工具名和一个附件；按附件 ID 复算 SHA-256 一致，实际解码为 1254 × 1254 PNG、997039 字节，目视为白底蓝色圆角立方体。偏好不代表上游披露了具体引擎版本。 |
| 识图 | 全新 Flash 会话，仅给上一步 PNG 和英文问题，不提供答案或上轮会话 | 回复包含 `blue` 和 `cube`。说明这条输入路径可用，不代表 OCR、编辑或任意文件都验过。 |
| 备用文本 | Codex provider `openai-codex` 的目录包含 `gpt-6-luna` | 仅查目录，未调用 GPT 文本。Flash 无法满足任务时说明具体原因再切换，不做自动付费回退。 |

三条实测均在临时设置服务关闭后完成，未依赖桌面运行时。使用项目 Node 24.22.3、DSH SDK 0.3.0-rc.3 和独立 `sdk` profile。真实调用只用虚构测试内容；不要把私有附件或会话 ID 写入仓库。

## 如何复现（非日常必跑）

先读[手动 SDK 示例](../tests/local/real-provider-example.mjs)。不带参数不发请求；**仅必要联调选一条**，不要纳入 CI 或全量测试。Windows 项目根 PowerShell：

```powershell
./node_modules/node/bin/node.exe tests/local/real-provider-example.mjs --text
# 仅确需重新验证出图时运行下行，会消耗图片及编排额度
./node_modules/node/bin/node.exe tests/local/real-provider-example.mjs --image
```

这是把本次独立 SDK 探针整理成的手动样例，不是产品调用接口。图像用例提示只调一次、不重试；工具回执、附件哈希及 PNG 头缺一不可，尺寸和字节数允许变化。若返回其他格式，先核实原件，不盲目重发。样例按锁定版的本地附件布局查验，仅供诊断。产品走服务端受控附件读取和权限校验，不把路径传给前端。识图复现：用新会话传以下内容块，`pngBytes` 为获准测试图的 Buffer；不能把图片答案放进问题。

```js
await harness.run([
  { type: 'text', text: 'Do not use tools. What is the main object in the image and what color is it? Reply in English in under 12 words.' },
  { type: 'image', mimeType: 'image/png', data: pngBytes.toString('base64') },
])
```

## 私有环境的持久化、同步与修复

1. 使用 [resolveWorkbenchPaths](../server/runtime/config.ts)；Windows 默认数据根为 `%APPDATA%/no996-workbench`。`WORKBENCH_DATA_ROOT` 切换的是整套数据，不要指向桌面。工作台自己的 `dsh-home/profiles/web` 和 `sdk` 分别服务设置与执行，共用工作台原生凭证域。用户已在工作台原生设置中分别授权；没有迁移浏览器 Cookie、桌面账号库或会话。关闭设置页后可复用；授权到期只处理对应供应商。
2. 两端已安装 `dsh-codex-subscription@3.4.0`、`dsh-opencode-go@0.7.4`。Go 使用同版本本地发布包，独立副本在工作台数据根 `bundles/`，SHA-256 `30cac9b9dbd44110f073049443e736aba0d461b6f183704bb184103502300124`。本机安装不等于仓库内置分发。新机器先核对可信包、许可与版本；本次 npm 公共源没有这个 Go 版本，不能悄悄降级。用项目同版本 CLI 在工作台专用 Home 下分别执行 `plugin --profile web add <已核验发布包>` 与 `plugin --profile sdk add <已核验发布包>`；不能在继承桌面 Home 的终端裸跑。现有 `npm run setup:subscription -- --install` 仅负责 Codex。
3. 如遇 `undici` 找不到 `memory-cache-store`，是依赖损坏而非登录失败。停对应服务，保留原配置和锁，备份依赖目录，在各自最终 profile 路径以 `pnpm install --frozen-lockfile --ignore-scripts` 重建并验证加载。不要移动已安装的 pnpm 虚拟仓库或手补包文件。修复后还要区分出现于配置、实际加载、授权、列模、真实返回。
4. 只有首次授权或授权失效才运行 `npm run setup:subscription -- --login`，用自动打开的工作台原生页面自行操作「设置 → Codex 订阅 → 开始」「设置 → OpenCode Go → 概览」。不要把密钥、验证码、登录链接发给 AI。关闭临时服务，在项目根停止工作台后执行下列命令；第一次只预览，核对后再应用。同步脚本不做联网、安装或登录。

```powershell
./node_modules/node/bin/node.exe scripts/sync-workbench-profiles.mjs --init-images
./node_modules/node/bin/node.exe scripts/sync-workbench-profiles.mjs --init-images --apply
```

5. [同步脚本](../scripts/sync-workbench-profiles.mjs)只把工作台 Web 的 Go 账号 ID、启用状态与插件生成的凭证引用映射到同一 Home 的 SDK，使用本地通用昵称。不会读取密钥值。目标另有账号、引用冲突、显式禁用时停下核对。`--init-images` 仅补两端未配置的图片偏好，生成、编辑、快捷入口、查看器开启，草图及 Agent 绘图关闭；不覆盖后续显式选择。之后改 Go 账号可省略该参数。重跑预览应无更新；不是双向实时同步。Codex 授权由原生凭证服务复用。

## 交下一位 AI

- **先做 A01–A04**：当前 [应用适配器](../server/runtime/harness.ts) 与公开 `subscription.json` 仍固定 Codex。本次没有将 Flash 冒写成 Codex 模型，也没有把 GPT 文本设成产品默认值。`npm start` 的现有右栏不能据此宣称双供应商可用。下一步把真实目录、选择与持久化升级为 `(provider, model)` 对；初次首选 Flash，保留显式选择，兼容旧配置，空闲时重建并验证，失败可回滚。新机器双包初始化和失效重连属于产品开发任务。
- **MP02 / MP06**：左侧产品细节图首接，然后模板海报、海报复刻、详情页及图文图位。页面声明图位、原图权限、数量和费用 → 用户确认 → 同源业务服务 → 原生 SDK 工具 → 真实附件校验 → 作品版本与图位绑定。未知结果先对账；编辑、识别、排版、合成长图各自验收。不得用一段描述、预览图或 `IMAGE_OK` 充当作品。测试脚本不作为第二条产品执行路径。
- 其余卡按台账并行；缺外部条件只停受影响动作。最终用户统一回归。不要把这个环境样例算作 87 卡完成、Teams 实跑或 23 页接通。
