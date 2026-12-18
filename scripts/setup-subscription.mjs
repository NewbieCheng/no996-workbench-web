#!/usr/bin/env node
/**
 * Explicit Codex subscription setup wizard for the local workbench.
 *
 * Default: read-only inspection of the project-local Node, same-version DSH
 * CLI, workbench-private DSH_HOME, installed plugin, and public model config.
 * Installation and the native browser login only run with `--install` and
 * `--login` respectively. No desktop DSH files, credentials, or OAuth tokens
 * are read, copied, or written by this script.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline/promises'
import {
  DSH_PROFILE,
  LOGIN_PROFILE,
  PLUGIN_NAME,
  PLUGIN_SPEC,
  PLUGIN_VERSION,
  PROVIDER_ID,
  SDK_PACKAGE,
  SDK_VERSION,
  findLocalNodeExecutable,
  isSupportedNode,
  isSupportedProvider,
  isValidModelId,
  readInstalledPlugin,
  readLocalNodeVersion,
  readSdkVersion,
  readSubscriptionConfig,
  resolveDshCli,
  resolveWorkbenchPaths,
  writeSubscriptionConfig,
} from '../server/runtime/config.ts'
import { buildRuntimeEnv, describeEnvPresence } from '../server/runtime/environment.ts'

const SCRIPT_PATH = fileURLToPath(import.meta.url)
const PROJECT_ROOT = resolve(dirname(SCRIPT_PATH), '..')

export const HELP = `用法: node scripts/setup-subscription.mjs [选项]

默认只打印并校验当前配置，不安装插件、不打开登录、不写模型配置。

选项:
  --root <目录>       指定工作台数据根（默认使用系统应用数据目录或 WORKBENCH_DATA_ROOT）
  --dsh-home <目录>   覆盖工作台专用 DSH_HOME（默认 <root>/dsh-home）
  --workspace <目录>  覆盖工作区目录（默认 <root>/workspace）
  --model <模型 ID>   写入工作台自己的公开模型配置（不保存任何凭证）
  --provider <供应方> 指定模型路由：openai-codex（默认）或 doubao-cli（本机豆包 CLI）
  --install           明确授权向工作台专用 DSH_HOME 的 web 与 sdk profile 安装
                      ${PLUGIN_SPEC}（会联网；不触碰桌面 DSH）
  --login             明确授权在 ${PROVIDER_ID} 同 Home 下启动临时原生
                      \`dsh --profile web\` 设置页；由用户在浏览器中完成登录
  --verify            对已配置的工作台 Home 做一次 SDK 握手检查（不发送模型请求）
  --help, -h          显示本说明

典型流程:
  1. npm run setup:subscription
  2. npm run setup:subscription -- --install
  3. npm run setup:subscription -- --login
  4. 在原生设置页完成登录并选择一个账号可用模型；退出设置页后按提示写入模型 ID
  5. npm run setup:subscription -- --model <模型 ID> --verify
`

export function parseSetupArgs(argv) {
  const result = {
    rootDir: undefined,
    dshHome: undefined,
    workspaceDir: undefined,
    model: undefined,
    provider: undefined,
    install: false,
    login: false,
    verify: false,
    help: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--install') result.install = true
    else if (arg === '--login') result.login = true
    else if (arg === '--verify') result.verify = true
    else if (arg === '--help' || arg === '-h') result.help = true
    else if (arg === '--root') {
      const value = argv[++index]
      if (!value) throw new Error('--root 需要一个目录')
      result.rootDir = resolve(value)
    } else if (arg.startsWith('--root=')) {
      const value = arg.slice('--root='.length)
      if (!value) throw new Error('--root 需要一个目录')
      result.rootDir = resolve(value)
    } else if (arg === '--dsh-home') {
      const value = argv[++index]
      if (!value) throw new Error('--dsh-home 需要一个目录')
      result.dshHome = resolve(value)
    } else if (arg.startsWith('--dsh-home=')) {
      const value = arg.slice('--dsh-home='.length)
      if (!value) throw new Error('--dsh-home 需要一个目录')
      result.dshHome = resolve(value)
    } else if (arg === '--workspace') {
      const value = argv[++index]
      if (!value) throw new Error('--workspace 需要一个目录')
      result.workspaceDir = resolve(value)
    } else if (arg.startsWith('--workspace=')) {
      const value = arg.slice('--workspace='.length)
      if (!value) throw new Error('--workspace 需要一个目录')
      result.workspaceDir = resolve(value)
    } else if (arg === '--model') {
      const value = argv[++index]
      if (!value) throw new Error('--model 需要一个模型 ID')
      result.model = value
    } else if (arg.startsWith('--model=')) {
      const value = arg.slice('--model='.length)
      if (!value) throw new Error('--model 需要一个模型 ID')
      result.model = value
    } else if (arg === '--provider') {
      const value = argv[++index]
      if (!value) throw new Error('--provider 需要一个供应方 ID')
      result.provider = value
    } else if (arg.startsWith('--provider=')) {
      const value = arg.slice('--provider='.length)
      if (!value) throw new Error('--provider 需要一个供应方 ID')
      result.provider = value
    } else {
      throw new Error(`未知参数: ${arg}`)
    }
  }
  if (result.model !== undefined && !isValidModelId(result.model)) {
    throw new Error('模型 ID 格式无效（仅允许字母、数字与 . _ : / -，最长 200 字符）')
  }
  if (result.provider !== undefined && !isSupportedProvider(result.provider)) {
    throw new Error('供应方 ID 无效（仅支持 openai-codex 或 doubao-cli）')
  }
  return result
}

function versionOfCommand(command, args, env) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    env,
    timeout: 15_000,
    windowsHide: true,
  })
  if (result.error || result.status !== 0) return null
  const first = String(result.stdout ?? '')
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .find((line) => line.length > 0)
  return first && first.length <= 80 ? first : null
}

export function resolveNodeTarget(projectRoot = PROJECT_ROOT, env = process.env) {
  const local = findLocalNodeExecutable(projectRoot)
  if (local) {
    const declared = readLocalNodeVersion(projectRoot)
    const version =
      declared ?? versionOfCommand(local, ['--version'], { ...env, PATH: env.PATH ?? env.Path ?? '' })
    const cleaned = version?.replace(/^v/u, '') ?? null
    return {
      path: local,
      version: cleaned,
      source: 'project',
      supported: cleaned !== null && isSupportedNode(cleaned),
    }
  }
  return {
    path: process.execPath,
    version: process.versions.node,
    source: 'process',
    supported: isSupportedNode(process.versions.node),
  }
}

function dshChildEnv(env, dshHome) {
  const childEnv = buildRuntimeEnv(env, { dshHome })
  childEnv.DSH_HOME = dshHome
  return childEnv
}

export function inspectSetup(input = {}) {
  const env = input.env ?? process.env
  const projectRoot = input.projectRoot ?? PROJECT_ROOT
  const paths = resolveWorkbenchPaths({
    rootDir: input.rootDir,
    dshHome: input.dshHome,
    workspaceDir: input.workspaceDir,
    env,
  })
  const node = resolveNodeTarget(projectRoot, env)
  const dsh = resolveDshCli(projectRoot)
  const sdkVersion = readSdkVersion(projectRoot)
  const config = readSubscriptionConfig(paths.configPath)
  const webPlugin = readInstalledPlugin(paths.dshHome, LOGIN_PROFILE)
  const sdkPlugin = readInstalledPlugin(paths.dshHome, DSH_PROFILE)
  let dshVersion = null
  if (dsh && input.probe !== false) {
    dshVersion = versionOfCommand(
      node.path,
      [dsh.binPath, '--version'],
      dshChildEnv(env, paths.dshHome),
    )
  }
  let dump = null
  if (dsh && sdkPlugin.installed && input.probe !== false) {
    const result = spawnSync(
      node.path,
      [dsh.binPath, '--profile', DSH_PROFILE, '--dump-config'],
      {
        encoding: 'utf8',
        env: dshChildEnv(env, paths.dshHome),
        timeout: 30_000,
        maxBuffer: 16 * 1024 * 1024,
        windowsHide: true,
      },
    )
    if (!result.error && result.status === 0) {
      const text = String(result.stdout ?? '')
      dump = {
        ok: true,
        pluginVisible: text.includes(PLUGIN_NAME) || text.includes('codex-subscription'),
        providerVisible: text.includes(PROVIDER_ID),
      }
    } else {
      dump = { ok: false, pluginVisible: false, providerVisible: false }
    }
  }
  return {
    paths,
    node,
    dsh,
    dshVersion,
    sdkVersion,
    config,
    webPlugin,
    sdkPlugin,
    dump,
    envPresence: describeEnvPresence(env),
  }
}

function describePlugin(plugin) {
  if (!plugin.installed) return '未安装'
  const declared = plugin.declared ? '已登记' : '未登记到 profile'
  return `${plugin.version ?? '版本未知'}（${declared}）`
}

function nextSteps(info) {
  const steps = []
  if (!info.node.supported) {
    steps.push('当前 Node 不满足 DSH 要求：请使用项目内兼容的 Node（node_modules/node/bin/node）。')
  }
  if (info.dsh === null) {
    steps.push('未找到同版本 DSH CLI：请先在项目根目录安装依赖。')
  } else if (info.dshVersion && info.dshVersion !== info.dsh.packageVersion) {
    steps.push('DSH CLI 报告的版本与安装清单不一致，请重新安装锁定依赖。')
  }
  if (info.sdkVersion !== SDK_VERSION) {
    steps.push(`SDK 版本应为 ${SDK_VERSION}，当前为 ${info.sdkVersion ?? '未安装'}。`)
  }
  if (!info.webPlugin.installed || !info.sdkPlugin.installed) {
    steps.push(`尚未在工作台 Home 的 web/sdk profile 安装 ${PLUGIN_SPEC}：运行 npm run setup:subscription -- --install。`)
  } else if (info.dump && info.dump.ok && !info.dump.pluginVisible) {
    steps.push('sdk profile 的 --dump-config 中未见订阅插件，请核对安装。')
  }
  if (!info.config.ok) {
    steps.push('尚未写入模型 ID：完成登录后运行 npm run setup:subscription -- --model <模型 ID>。')
  }
  if (steps.length === 0) steps.push('配置检查通过：可运行 npm start。')
  return steps
}

export function printInspection(io, info) {
  const write = (line = '') => io.stdout.write(`${line}\n`)
  write('不加班 AI 工作台 · Codex 订阅配置检查')
  write(`目标 Node: ${info.node.path} (${info.node.version ?? '版本未知'}，${info.node.supported ? '满足 DSH 要求' : '不满足 DSH 要求'})`)
  write(
    `同版本 DSH CLI: ${info.dsh ? info.dsh.binPath : '未找到'}（清单 ${info.dsh?.packageVersion ?? 'unknown'}，运行版本 ${info.dshVersion ?? '未检测'}）`,
  )
  write(`SDK: ${SDK_PACKAGE}@${info.sdkVersion ?? '未安装'}（锁定 ${SDK_VERSION}）`)
  write(`工作台数据根: ${info.paths.rootDir}`)
  write(`DSH_HOME: ${info.paths.dshHome}（工作台专用；不读取或修改桌面 DSH）`)
  write(`工作区: ${info.paths.workspaceDir}`)
  write(`运行 profile: ${DSH_PROFILE}；登录 profile: ${LOGIN_PROFILE}`)
  write(`Provider: ${PROVIDER_ID}`)
  write(`模型: ${info.config.ok ? info.config.config.model : '未配置'}`)
  write(`订阅插件 ${PLUGIN_NAME}@${PLUGIN_VERSION}: web=${describePlugin(info.webPlugin)}，sdk=${describePlugin(info.sdkPlugin)}`)
  if (info.dump) {
    write(
      `sdk --dump-config 检查: ${info.dump.ok ? `完成（插件可见=${info.dump.pluginVisible ? '是' : '否'}，${PROVIDER_ID}=${info.dump.providerVisible ? '是' : '否'}）` : '失败'}`,
    )
  }
  write(
    `环境透传（仅记存在性）: 代理=${info.envPresence.proxy ? '有' : '无'}，额外 CA=${info.envPresence.caCertificate ? '有' : '无'}，系统 CA=${info.envPresence.tls ? '有' : '无'}`,
  )
  write('')
  write('下一步:')
  for (const step of nextSteps(info)) write(`  - ${step}`)
}

function runDshInteractive(io, info, args, options = {}) {
  const env = io.env ?? process.env
  const childEnv = dshChildEnv(env, info.paths.dshHome)
  io.stdout.write(`执行: "${info.node.path}" "${info.dsh.binPath}" ${args.join(' ')}\n`)
  const result = spawnSync(info.node.path, [info.dsh.binPath, ...args], {
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    env: childEnv,
    cwd: info.paths.workspaceDir,
    windowsHide: true,
  })
  return result
}

export function installPlugin(io, info) {
  if (!info.node.supported) {
    io.stderr.write('目标 Node 不满足 DSH 要求，已停止安装。\n')
    return 1
  }
  if (!info.dsh) {
    io.stderr.write('未找到同版本 DSH CLI，已停止安装。\n')
    return 1
  }
  mkdirSync(info.paths.dshHome, { recursive: true })
  mkdirSync(info.paths.workspaceDir, { recursive: true })
  for (const profile of [LOGIN_PROFILE, DSH_PROFILE]) {
    io.stdout.write(`\n安装 ${PLUGIN_SPEC} 到工作台专用 profile ${profile}（DSH_HOME=${info.paths.dshHome}）...\n`)
    const result = runDshInteractive(io, info, ['plugin', '--profile', profile, 'add', PLUGIN_SPEC])
    if (result.error || result.status !== 0) {
      io.stderr.write(`安装失败（退出码 ${result.status ?? 'unknown'}）。请查看上面的 pnpm/DSH 输出。\n`)
      return 1
    }
    const installed = readInstalledPlugin(info.paths.dshHome, profile)
    if (!installed.installed) {
      io.stderr.write(`安装命令已结束，但 ${profile} profile 中未发现 ${PLUGIN_NAME}。\n`)
      return 1
    }
  }
  io.stdout.write(`\n${PLUGIN_SPEC} 已安装到 web 与 sdk profile。\n`)
  return 0
}

async function askForModel(io) {
  if (!io.isTTY) return null
  const rl = createInterface({ input: io.stdin ?? process.stdin, output: io.stdout })
  try {
    const answer = await rl.question(
      '请输入在 设置 → Codex 订阅 → 模型 中确认可用的模型 ID（留空跳过写入）: ',
    )
    const model = answer.trim()
    return model.length > 0 ? model : null
  } finally {
    rl.close()
  }
}

export async function runLogin(io, info, providedModel, providedProvider) {
  if (!info.node.supported) {
    io.stderr.write('目标 Node 不满足 DSH 要求，已停止打开登录设置页。\n')
    return 1
  }
  if (!info.dsh) {
    io.stderr.write('未找到同版本 DSH CLI，已停止打开登录设置页。\n')
    return 1
  }
  const web = readInstalledPlugin(info.paths.dshHome, LOGIN_PROFILE)
  const sdk = readInstalledPlugin(info.paths.dshHome, DSH_PROFILE)
  if (!web.installed || !sdk.installed) {
    io.stderr.write(`web 与 sdk profile 都需要先安装 ${PLUGIN_SPEC}；请先运行 --install。\n`)
    return 1
  }
  mkdirSync(info.paths.workspaceDir, { recursive: true })
  io.stdout.write(
    '\n即将启动临时原生设置页（同一个工作台 DSH_HOME）。请在浏览器打开：设置 → Codex 订阅 → 登录，\n' +
      '完成浏览器登录并选择一个账号实际可用的模型。账号凭证只由插件写入工作台私有 Home。\n' +
      '完成后回到此终端按 Ctrl+C 结束临时设置页；它不会在后台常驻。\n\n',
  )
  const result = runDshInteractive(io, info, ['--profile', LOGIN_PROFILE])
  if (result.error) {
    io.stderr.write('无法启动临时原生设置页。请核对 DSH CLI 与 Node 路径后重试。\n')
    return 1
  }
  io.stdout.write(`\n临时设置页已退出（退出码 ${result.status ?? 'signal/none'}）。\n`)
  let model = providedModel ?? null
  if (model === null) {
    model = await askForModel(io)
  }
  if (model === null) {
    io.stdout.write('未写入模型 ID。请在确认账号模型目录后运行: npm run setup:subscription -- --model <模型 ID>\n')
    return 0
  }
  if (!isValidModelId(model)) {
    io.stderr.write('模型 ID 格式无效，未写入配置。\n')
    return 1
  }
  writeSubscriptionConfig(info.paths.configPath, model, providedProvider ?? PROVIDER_ID)
  io.stdout.write(`已写入公开模型配置: ${info.paths.configPath}\n`)
  return 0
}

export async function verifyHandshake(io, args = {}) {
  const { createRuntime } = await import('../server/runtime/index.ts')
  const runtime = createRuntime({
    rootDir: args.rootDir,
    dshHome: args.dshHome,
    workspaceDir: args.workspaceDir,
    model: args.model,
    provider: args.provider,
    env: io.env ?? process.env,
  })
  try {
    const status = await runtime.start()
    io.stdout.write(
      `SDK 握手检查: state=${status.state}，provider=${status.provider ?? 'null'}，model=${status.model ?? 'null'}，streamMode=${status.streamMode}`,
    )
    if (status.error) io.stdout.write(`，error=${status.error.code}`)
    io.stdout.write('\n')
    return status.state === 'ready' ? 0 : 1
  } finally {
    try {
      await runtime.close()
    } catch {
      io.stderr.write('关闭运行时实例时无法确认进程已退出，请检查本机进程。\n')
    }
  }
}

export async function runSetup(argv = process.argv.slice(2), io = {}) {
  const output = {
    stdout: io.stdout ?? process.stdout,
    stderr: io.stderr ?? process.stderr,
    env: io.env ?? process.env,
    projectRoot: io.projectRoot ?? PROJECT_ROOT,
    isTTY: io.isTTY ?? Boolean(process.stdin.isTTY),
    stdin: io.stdin ?? process.stdin,
  }
  let args
  try {
    args = parseSetupArgs(argv)
  } catch (error) {
    output.stderr.write(`${error instanceof Error ? error.message : '参数无效'}\n`)
    return 1
  }
  if (args.help) {
    output.stdout.write(HELP)
    return 0
  }

  const inspect = () =>
    inspectSetup({
      rootDir: args.rootDir,
      dshHome: args.dshHome,
      workspaceDir: args.workspaceDir,
      env: output.env,
      projectRoot: output.projectRoot,
    })
  let info = inspect()
  printInspection(output, info)

  if (args.install) {
    const code = installPlugin(output, info)
    if (code !== 0) return code
    info = inspect()
  }

  if (args.login) {
    const code = await runLogin(output, info, args.model, args.provider)
    if (code !== 0) return code
    info = inspect()
  } else if (args.model !== undefined) {
    writeSubscriptionConfig(info.paths.configPath, args.model, args.provider ?? PROVIDER_ID)
    output.stdout.write(`已写入公开模型配置: ${info.paths.configPath}\n`)
    info = inspect()
  }

  if (args.verify) {
    return await verifyHandshake(output, args)
  }
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === SCRIPT_PATH) {
  runSetup(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code
    })
    .catch((error) => {
      const name = error instanceof Error ? error.name : 'Error'
      process.stderr.write(`配置向导失败: ${name}\n`)
      process.exitCode = 1
    })
}
