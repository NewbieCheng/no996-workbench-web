#!/usr/bin/env node
/**
 * Explicit, authorized real-SDK probe for D02. It is NOT a test file and is
 * never picked up by the offline test command. Running `--run` consumes the
 * configured subscription account's quota; require both `--run` and `--yes`.
 *
 * Evidence printed here is deliberately sanitized: notification method/event
 * names, root match, relative times, text lengths, finishReason, and boolean
 * assertions only. Prompts/responses, account data, tokens, and home paths are
 * not printed.
 */
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRuntime } from '../../../server/runtime/index.ts'

const SCRIPT_PATH = fileURLToPath(import.meta.url)

const HELP = `用法: node --experimental-strip-types tests/local/runtime/real-probe.mjs [选项]

必须显式给出 --yes 才会启动真实原生 DSH 运行时。

选项:
  --root <目录>        工作台数据根（默认 WORKBENCH_DATA_ROOT 或系统应用数据目录）
  --dsh-home <目录>    直接指定已登录的工作台专用 DSH_HOME（默认 <root>/dsh-home）
  --workspace <目录>   指定工作区（默认 <root>/workspace）
  --model <模型 ID>    覆盖公开配置中的模型（默认读取 <root>/subscription.json）
  --handshake          只启动并握手、打印状态后退出；不发送模型请求
  --run                两新会话各一轮 + 续聊 + 重启恢复 + 活动时停止；会消耗订阅额度
  --yes                确认执行真实运行时探针（--run 表示确认消耗额度）
  --help, -h           显示本说明

前置条件（由唯一授权执行人完成）:
  1. npm run setup:subscription -- --install
  2. npm run setup:subscription -- --login
  3. npm run setup:subscription -- --model <账号目录中确认可用的模型 ID>
`

function parseArgs(argv) {
  const args = { root: undefined, dshHome: undefined, workspace: undefined, model: undefined, handshake: false, run: false, yes: false, help: false }
  const take = (index) => {
    const value = argv[index]
    if (!value) throw new Error('参数缺少值')
    return value
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--root') args.root = resolve(take(++index))
    else if (arg === '--dsh-home') args.dshHome = resolve(take(++index))
    else if (arg === '--workspace') args.workspace = resolve(take(++index))
    else if (arg === '--model') args.model = take(++index)
    else if (arg === '--handshake') args.handshake = true
    else if (arg === '--run') args.run = true
    else if (arg === '--yes') args.yes = true
    else if (arg === '--help' || arg === '-h') args.help = true
    else throw new Error(`未知参数: ${arg}`)
  }
  return args
}

function wait(ms) {
  return new Promise((resolveWait) => setTimeout(resolveWait, ms))
}

function summarizeDiagnostics(diagnostics) {
  const counts = {}
  let firstTextNotificationAtMs = null
  for (const entry of diagnostics) {
    if (entry.type !== 'notification') continue
    const key = `${entry.method}${entry.eventType ? `:${entry.eventType}` : entry.status ? `:${entry.status}` : ''}`
    counts[key] = (counts[key] ?? 0) + 1
    if (entry.textLength !== undefined && firstTextNotificationAtMs === null) {
      firstTextNotificationAtMs = entry.atMs
    }
  }
  return { counts, firstTextNotificationAtMs }
}

function printNotificationTimeline(diagnostics, label) {
  for (const entry of diagnostics) {
    if (entry.type !== 'notification') continue
    const parts = [`atMs=${entry.atMs}`, `method=${entry.method}`, `root=${entry.root}`]
    if (entry.eventType) parts.push(`eventType=${entry.eventType}`)
    if (entry.status) parts.push(`status=${entry.status}`)
    if (entry.finishKind) parts.push(`finishKind=${entry.finishKind}`)
    if (entry.textLength !== undefined) parts.push(`textLength=${entry.textLength}`)
    console.log(`[${label}] ${parts.join(' ')}`)
  }
}

async function handshakeOnly(args) {
  const runtime = createRuntime({
    rootDir: args.root,
    dshHome: args.dshHome,
    workspaceDir: args.workspace,
    model: args.model,
  })
  try {
    const status = await runtime.start()
    console.log(`handshake: state=${status.state} provider=${status.provider ?? 'null'} model=${status.model ?? 'null'} streamMode=${status.streamMode} error=${status.error?.code ?? 'null'}`)
    return status.state === 'ready' ? 0 : 1
  } finally {
    try {
      await runtime.close()
      console.log('close: ok')
    } catch {
      console.log('close: cleanup not confirmed')
    }
  }
}

async function runProbe(args) {
  const results = []
  let onTextCalls = 0
  const onText = () => {
    onTextCalls += 1
  }
  const record = (name, value) => {
    results.push({ name, ...value })
    console.log(`${name}: ${JSON.stringify(value)}`)
  }

  const diagnosticsA = []
  const runtimeA = createRuntime({
    rootDir: args.root,
    dshHome: args.dshHome,
    workspaceDir: args.workspace,
    model: args.model,
    onDiagnostic: (entry) => diagnosticsA.push(entry),
  })
  let session1
  let session2
  try {
    const status = await runtimeA.start()
    record('start', { state: status.state, provider: status.provider, model: status.model, streamMode: status.streamMode, error: status.error?.code ?? null })
    if (status.state !== 'ready') return 1

    session1 = (await runtimeA.open({})).nativeSessionId
    const first = await runtimeA.run(
      { nativeSessionId: session1, runId: 'probe-s1-turn1', text: '记住代号青竹，只回复收到' },
      onText,
    )
    record('session1.turn1', {
      kind: first.kind,
      finishReason: first.kind === 'ok' ? first.finishReason : null,
      textLength: first.kind === 'ok' ? first.text.length : 0,
      error: first.kind === 'ok' ? null : first.error.code,
    })
    if (first.kind !== 'ok') return 1

    const follow = await runtimeA.run(
      { nativeSessionId: session1, runId: 'probe-s1-turn2', text: '代号是什么？' },
      onText,
    )
    record('session1.turn2', {
      kind: follow.kind,
      finishReason: follow.kind === 'ok' ? follow.finishReason : null,
      textLength: follow.kind === 'ok' ? follow.text.length : 0,
      containsCodeName: follow.kind === 'ok' && follow.text.includes('青竹'),
      error: follow.kind === 'ok' ? null : follow.error.code,
    })

    session2 = (await runtimeA.open({})).nativeSessionId
    record('newSessionIsDistinct', { distinct: session2 !== session1 })
    const second = await runtimeA.run(
      { nativeSessionId: session2, runId: 'probe-s2-turn1', text: '只回复“新会话”三个字。' },
      onText,
    )
    record('session2.turn1', {
      kind: second.kind,
      finishReason: second.kind === 'ok' ? second.finishReason : null,
      textLength: second.kind === 'ok' ? second.text.length : 0,
      error: second.kind === 'ok' ? null : second.error.code,
    })
  } finally {
    try {
      await runtimeA.close()
      console.log('runtimeA.close: ok')
    } catch {
      console.log('runtimeA.close: cleanup not confirmed')
    }
  }
  record('runtimeA.notifications', summarizeDiagnostics(diagnosticsA))
  printNotificationTimeline(diagnosticsA, 'runtimeA')
  if (session1 === undefined || session2 === undefined) return 1

  // Restart against the same private Home/workspace and resume the exact session id.
  const diagnosticsB = []
  const runtimeB = createRuntime({
    rootDir: args.root,
    dshHome: args.dshHome,
    workspaceDir: args.workspace,
    model: args.model,
    onDiagnostic: (entry) => diagnosticsB.push(entry),
  })
  try {
    const status = await runtimeB.start()
    record('restart', { state: status.state, error: status.error?.code ?? null })
    if (status.state !== 'ready') return 1
    const resumed = await runtimeB.open({ nativeSessionId: session1 })
    record('resume.sameId', { same: resumed.nativeSessionId === session1 })
    const afterResume = await runtimeB.run(
      { nativeSessionId: session1, runId: 'probe-s1-resume', text: '再复述一次代号。' },
      onText,
    )
    record('resume.turn', {
      kind: afterResume.kind,
      finishReason: afterResume.kind === 'ok' ? afterResume.finishReason : null,
      containsCodeName: afterResume.kind === 'ok' && afterResume.text.includes('青竹'),
      error: afterResume.kind === 'ok' ? null : afterResume.error.code,
    })
  } finally {
    try {
      await runtimeB.close()
      console.log('runtimeB.close: ok')
    } catch {
      console.log('runtimeB.close: cleanup not confirmed')
    }
  }
  record('runtimeB.notifications', summarizeDiagnostics(diagnosticsB))
  printNotificationTimeline(diagnosticsB, 'runtimeB')

  // Active stop probe on a fresh instance (never two processes on the same Home):
  // request a long answer, then close the owned harness once a root running
  // notification is observed. It may consume some quota.
  let running = false
  let wake
  const runningSignal = new Promise((resolveSignal) => {
    wake = resolveSignal
  })
  const diagnosticsC = []
  const runtimeC = createRuntime({
    rootDir: args.root,
    dshHome: args.dshHome,
    workspaceDir: args.workspace,
    model: args.model,
    onDiagnostic: (entry) => {
      diagnosticsC.push(entry)
      if (entry.type === 'notification' && entry.root && (entry.status === 'running' || entry.eventType === 'turn/start')) {
        running = true
        wake()
      }
    },
  })
  try {
    const statusC = await runtimeC.start()
    if (statusC.state !== 'ready') {
      record('stop.start', { state: statusC.state, error: statusC.error?.code ?? null })
      return 1
    }
    const stopSession = (await runtimeC.open({})).nativeSessionId
    const stopRun = runtimeC.run(
      { nativeSessionId: stopSession, runId: 'probe-stop', text: '请用大约 800 字介绍二十四节气，不要使用任何工具。' },
      onText,
    )
    await Promise.race([runningSignal, wait(10_000)])
    const stopResult = await runtimeC.stop('probe-stop')
    const stopEnd = await stopRun
    record('stop', {
      observedRunningBeforeStop: running,
      stopResult,
      runKind: stopEnd.kind,
      runError: stopEnd.kind === 'ok' ? null : stopEnd.error.code,
    })
    record('stop.repeat', { result: await runtimeC.stop('probe-stop') })
  } finally {
    try {
      await runtimeC.close()
      console.log('runtimeC.close: ok')
    } catch {
      console.log('runtimeC.close: cleanup not confirmed')
    }
  }
  record('runtimeC.notifications', summarizeDiagnostics(diagnosticsC))
  printNotificationTimeline(diagnosticsC, 'runtimeC')
  record('streaming', { adapterStreamMode: 'final', onTextCalls })
  return 0
}

async function main() {
  let args
  try {
    args = parseArgs(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : '参数无效')
    return 2
  }
  if (args.help) {
    console.log(HELP)
    return 0
  }
  if (!args.handshake && !args.run) {
    console.log(HELP)
    return 2
  }
  if (!args.yes) {
    console.error('真实运行时探针需要显式 --yes；未执行任何运行时或模型调用。')
    return 2
  }
  if (args.handshake && args.run) {
    console.error('--handshake 与 --run 只能选择一个。')
    return 2
  }
  if (args.handshake) return await handshakeOnly(args)
  console.log('警告: --run 将使用工作台私有 Home 中已登录的订阅账号发起真实模型请求，可能消耗额度。')
  return await runProbe(args)
}

if (process.argv[1] && resolve(process.argv[1]) === SCRIPT_PATH) {
  main()
    .then((code) => {
      process.exitCode = code
    })
    .catch(() => {
      console.error('真实探针失败（原始错误未打印，避免泄露诊断内容）。')
      process.exitCode = 1
    })
}
