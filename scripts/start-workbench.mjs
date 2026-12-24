#!/usr/bin/env node
/**
 * 不加班 AI 工作台 V3.0 正式入口（P1.1 / P3）。
 *
 * 启动项目自己的官方 DSH Web Host（每个空间一个实例），由最小控制面提供唯一用户入口：
 * - 浏览器默认打开 `http://127.0.0.1:<port>/` 的一次性受控入口并直达平面指挥；
 * - 空间管理/切换只在控制面进行，聊天、流式消息、审批与模型都走各空间官方 Host 原生 /api 与 WebSocket；
 * - 本脚本不代理模型、不持有模型密钥、不读取桌面 DSH 或用户真实 profile。
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { localNodePath } from './local-node.mjs'
import { startWorkbenchWatch } from './watch-workbench.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_PORT = 40986
const HELP = `不加班 AI 工作台 V3.0

用法：
  npm run workbench:start -- [选项]
  node scripts/start-workbench.mjs [选项]

选项：
  --home <dir>             工作台数据根（默认：Windows %LOCALAPPDATA%\\No996Workbench）
  --port <n>               唯一用户入口端口（默认 ${DEFAULT_PORT}，仅监听 127.0.0.1；显式指定被占用时报错）
  --no-open                不自动打开浏览器；一次性入口写入 <数据根>/open-url.txt（凭据不写日志）
  --no-build               跳过自有插件构建（使用已有 lib 产物）
  --no-watch               关闭开发期 Client 热更新监听（默认开启：保存 src/client 即自动重建并由官方 HMR 替换）
  --disable-plugin <id>    停用指定自有插件（可重复；id 如 no996-workbench-brand / memory / knowledge / business）
  --baseline               不加载任何自有插件（仅官方 Web + L0 配置，用于升级/回退对照）
  --no-auto-enter          打开控制面空间选择页，不自动进入默认空间
  -h, --help               显示本帮助

环境变量：
  WORKBENCH_HOME / NO996_WORKBENCH_HOME   等价于 --home
  WORKBENCH_PORT                          等价于 --port
  WORKBENCH_DISABLE_PLUGINS               逗号分隔的停用插件 id
`

function fail(message, code = 1) {
  console.error(message)
  process.exit(code)
}

function parseArgs(argv) {
  const options = {
    home: undefined, port: undefined, noOpen: false, noBuild: false,
    noWatch: false, disabledPlugins: [], baseline: false, autoEnter: true, help: false,
  }
  const readValue = (arg, i, flag) => {
    const eq = arg.indexOf('=')
    if (eq > 0) return { value: arg.slice(eq + 1), consumed: 0 }
    const next = argv[i + 1]
    if (next === undefined || next.startsWith('--')) fail(`${flag} 需要一个参数值。`, 2)
    return { value: next, consumed: 1 }
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = String(argv[i])
    if (arg === '-h' || arg === '--help') options.help = true
    else if (arg === '--no-open') options.noOpen = true
    else if (arg === '--no-build') options.noBuild = true
    else if (arg === '--no-watch') options.noWatch = true
    else if (arg === '--baseline') options.baseline = true
    else if (arg === '--no-auto-enter') options.autoEnter = false
    else if (arg === '--home' || arg.startsWith('--home=')) {
      const read = readValue(arg, i, '--home'); options.home = resolve(read.value); i += read.consumed
    } else if (arg === '--port' || arg.startsWith('--port=')) {
      const read = readValue(arg, i, '--port')
      if (!/^\d{1,5}$/.test(read.value)) fail('--port 需要 0–65535 的整数（0 仅供自动测试由系统分配）。', 2)
      const port = Number(read.value)
      if (port < 0 || port > 65535) fail('--port 需要 0–65535 的整数。', 2)
      options.port = port; i += read.consumed
    } else if (arg === '--disable-plugin' || arg.startsWith('--disable-plugin=')) {
      const read = readValue(arg, i, '--disable-plugin')
      if (read.value.trim() === '') fail('--disable-plugin 需要非空插件 id。', 2)
      options.disabledPlugins.push(read.value.trim()); i += read.consumed
    } else {
      fail(`未知参数：${arg}\n\n${HELP}`, 2)
    }
  }
  return options
}

const options = parseArgs(process.argv.slice(2))
if (options.help) {
  console.log(HELP)
  process.exit(0)
}

// 固定使用项目内锁定的 Node（官方 DSH 要求 ^24.22.3 || >=26.13.1）。
try {
  const projectNode = localNodePath(repoRoot)
  const same = resolve(projectNode).toLowerCase() === resolve(process.execPath).toLowerCase()
  if (!same && process.env.WORKBENCH_NODE_REEXEC !== '1') {
    const child = spawnSync(projectNode, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
      cwd: process.cwd(), stdio: 'inherit', env: { ...process.env, WORKBENCH_NODE_REEXEC: '1' },
    })
    process.exit(child.status ?? 1)
  }
} catch (error) {
  // 继续用当前 Node；官方启动器会再次核对版本与依赖。
  if (!/^24\.(2[2-9]|[3-9]\d)\.|^2[6-9]\./.test(process.versions.node)) {
    fail(`找不到项目内 Node 且当前 Node ${process.versions.node} 不满足官方 DSH 要求。请先运行 npm install。`)
  }
}

if (!options.noBuild) {
  console.log('[workbench] 构建自有插件（品牌 / 记忆 / 知识库 / 业务；开发预览包 workbench-views 默认不构建）...')
  const built = spawnSync(localNodePath(repoRoot), [join(repoRoot, 'scripts', 'build-workbench.mjs')], {
    cwd: repoRoot, stdio: 'inherit', env: { ...process.env, WORKBENCH_INSPECTOR: process.env.WORKBENCH_INSPECTOR ?? '1' },
  })
  if (built.status !== 0) fail('[workbench] 插件构建失败，未启动。', built.status ?? 1)
}

let service
let stopWatch
let closing = false
async function shutdown(signal) {
  if (closing) return
  closing = true
  try { stopWatch?.() } catch { /* watcher already disposed */ }
  if (service) {
    try { await service.close() } catch (error) { console.error(`[workbench] 关闭时出现错误：${error?.message ?? error}`) }
  }
  process.exit(0)
}
process.on('SIGINT', () => { void shutdown('SIGINT') })
process.on('SIGTERM', () => { void shutdown('SIGTERM') })

try {
  const mod = await import(pathToFileURL(join(repoRoot, 'server', 'workbench-app', 'index.ts')).href)
  const port = options.port ?? (process.env.WORKBENCH_PORT ? Number(process.env.WORKBENCH_PORT) : DEFAULT_PORT)
  service = await mod.startWorkbenchService({
    repoRoot,
    dataRoot: options.home,
    port,
    disabledPlugins: [
      ...(process.env.WORKBENCH_DISABLE_PLUGINS ?? '').split(',').map((item) => item.trim()).filter(Boolean),
      ...options.disabledPlugins,
    ],
    disableAllPlugins: options.baseline,
    autoEnter: options.autoEnter,
    onEvent: (event) => {
      if (event.type === 'space-created') console.log(`[workbench] 已创建默认工作区域：${event.detail ?? ''}`)
      else if (event.type === 'plugin-skipped') console.log(`[workbench] 跳过自有插件 ${event.detail ?? ''}`)
      else if (event.type === 'error') console.error(`[workbench] ${event.detail ?? '未知错误'}`)
    },
  })
  const openUrl = service.bootstrapUrl
  // 私有数据根内的一次性入口文件，权限 0600；日志/文档不写凭据。
  const openFile = join(service.dataRoot, 'open-url.txt')
  try {
    mkdirSync(service.dataRoot, { recursive: true })
    writeFileSync(openFile, `${openUrl}\n`, { encoding: 'utf8', mode: 0o600 })
  } catch { /* 写文件失败不阻止已启动的服务 */ }

  console.log('')
  console.log('不加班 AI 工作台 已启动')
  console.log(`入口：${service.controlUrl}`)
  console.log(`默认空间：${service.defaultSpaceId ?? '（无）'} · 数据根：${service.dataRoot}`)
  console.log(`自有插件：${service.pluginSummary.rows.map((row) => row.id).join(', ') || '未加载（baseline）'}`)
  if (!options.noWatch && !options.baseline) {
    stopWatch = startWorkbenchWatch({ log: (message, isError) => isError ? console.error(message) : console.log(message) })
  }
  if (!options.autoEnter) console.log('首屏：空间选择页（--no-auto-enter）')
  if (options.noOpen) console.log(`已禁用自动打开浏览器；一次性受控入口在：${openFile}`)
  console.log('按 Ctrl+C 停止工作台（只回收本应用拥有的官方 Host 进程）。')

  if (!options.noOpen) {
    try {
      if (process.platform === 'win32') {
        spawn('cmd.exe', ['/c', 'start', '', openUrl], { stdio: 'ignore', detached: true, windowsHide: true }).unref()
      } else if (process.platform === 'darwin') {
        spawn('open', [openUrl], { stdio: 'ignore', detached: true }).unref()
      } else {
        spawn('xdg-open', [openUrl], { stdio: 'ignore', detached: true }).unref()
      }
    } catch {
      console.log(`无法自动打开浏览器；请使用一次性入口文件：${openFile}`)
    }
  }
  await new Promise(() => {})
} catch (error) {
  const message = String(error?.message ?? error).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]')
  if (service) await service.close().catch(() => {})
  console.error(`[workbench] 启动失败：${message}`)
  if (process.env.WORKBENCH_DEBUG === '1' && error?.stack) console.error(String(error.stack).replace(/([?&](?:token|code|bootstrap)=)[^&\s]+/gi, '$1[REDACTED]'))
  process.exit(1)
}
