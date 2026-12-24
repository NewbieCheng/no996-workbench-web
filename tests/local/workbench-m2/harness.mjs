/**
 * Shared harness for the M2 real-Host QA suites.
 *
 * Everything runs in an isolated OS-temp root with a temp DSH_HOME, temp
 * workspace and temp data root; loopback port 0; the offline probe adapter
 * (never a real model, no network, no credentials). Evidence summaries and
 * raw probe captures are copied to the git-ignored `.verify/m2-qa/` folder.
 * Cookies/tokens are kept in memory only and never written to logs.
 */
import { spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startOfficialHost } from '../../../server/native/index.ts'

export const here = dirname(fileURLToPath(import.meta.url))
export const repoRoot = resolve(here, '..', '..', '..')
export const localNode = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
export const nodeExec = existsSync(localNode) ? localNode : process.execPath
export const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
export const memoryPluginDir = join(repoRoot, 'plugins', 'workbench-memory')
export const knowledgePluginDir = join(repoRoot, 'plugins', 'workbench-knowledge')
export const probePatch = join(here, 'probe.patch.yml')
export const verifyRoot = join(repoRoot, '.verify', 'm2-qa')

export const memoryPluginName = 'no996-workbench-memory'
export const knowledgePluginName = 'no996-workbench-knowledge'

export const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))

export function stamp() {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

export async function sha256File(path) {
  try {
    const buf = await readFile(path)
    return createHash('sha256').update(buf).digest('hex')
  } catch {
    return null
  }
}

export async function artifactInfo() {
  const files = {
    memoryHost: join(memoryPluginDir, 'lib', 'host.js'),
    memoryClient: join(memoryPluginDir, 'lib', 'client.js'),
    knowledgeHost: join(knowledgePluginDir, 'lib', 'host.js'),
    knowledgeClient: join(knowledgePluginDir, 'lib', 'client.js'),
  }
  const out = {}
  for (const [key, file] of Object.entries(files)) {
    try {
      const st = await stat(file)
      out[key] = { sha256: await sha256File(file), bytes: st.size, mtime: st.mtime.toISOString() }
    } catch {
      out[key] = null
    }
  }
  return out
}

/** Lightweight assertion/evidence collector; failures are counted and surfaced at the end. */
export class Checks {
  constructor(suite, outputDir) {
    this.suite = suite
    this.outputDir = outputDir
    this.items = []
    this.startedAt = new Date().toISOString()
  }

  check(name, condition, detail) {
    const ok = Boolean(condition)
    const item = { name, ok, ...(detail === undefined ? {} : { detail }) }
    this.items.push(item)
    if (!ok) {
      const suffix = detail === undefined ? '' : ` :: ${typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 1200)}`
      console.error(`[FAIL] ${name}${suffix}`)
    }
    return ok
  }

  equal(name, actual, expected) {
    return this.check(name, Object.is(actual, expected) || JSON.stringify(actual) === JSON.stringify(expected), { actual, expected })
  }

  note(name, detail) {
    this.items.push({ name, note: true, detail })
  }

  get failed() {
    return this.items.filter((item) => !item.note && item.ok === false)
  }

  get passed() {
    return this.items.filter((item) => !item.note && item.ok === true)
  }

  async write(extra = {}) {
    await mkdir(this.outputDir, { recursive: true })
    const summary = {
      suite: this.suite,
      startedAt: this.startedAt,
      finishedAt: new Date().toISOString(),
      passed: this.passed.length,
      failed: this.failed.length,
      items: this.items,
      artifacts: await artifactInfo(),
      ...extra,
    }
    await writeFile(join(this.outputDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
    return summary
  }
}

/** Run the official `dsh plugin --profile web ...` CLI against the isolated HOME. */
export function runPluginCli(args, dshHome, cwd) {
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if (key.startsWith('DSH_') && key !== 'DSH_HOME') delete env[key]
  }
  for (const key of ['WORKBENCH_MEMORY_DATA_ROOT', 'WORKBENCH_KNOWLEDGE_DATA_ROOT', 'NO996_WORKBENCH_DATA_ROOT', 'WORKBENCH_DATA_ROOT', 'NO996_PROBE_OUT']) {
    delete env[key]
  }
  const result = spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', ...args], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
  })
  if (result.status !== 0) {
    throw new Error(`dsh plugin ${args.join(' ')} failed: status=${String(result.status)} stderr=${String(result.stderr ?? '').slice(-400)}`)
  }
  return result
}

/** Create a fresh isolated run root (temp dirs + evidence output dir). */
export async function createRunRoot(label) {
  const runRoot = await mkdtemp(join(tmpdir(), `no996-m2-${label}-`))
  const dirs = {
    runRoot,
    dshHome: join(runRoot, 'dsh-home'),
    workspaceDir: join(runRoot, 'workspace'),
    dataRoot: join(runRoot, 'data'),
    knowledgeRoot: join(runRoot, 'data', '超级AI助理'),
    outputDir: join(verifyRoot, `${label}-${stamp()}`),
  }
  await mkdir(dirs.workspaceDir, { recursive: true })
  await mkdir(dirs.knowledgeRoot, { recursive: true })
  await mkdir(dirs.outputDir, { recursive: true })
  return dirs
}

/**
 * Warm the isolated web profile, then install the requested plugin packages
 * with the real official CLI (`dsh plugin --profile web add`).
 */
export async function installPlugins(dirs, pluginDirs) {
  const warm = await startOfficialHost({
    repoRoot,
    dshHome: dirs.dshHome,
    workspaceDir: dirs.workspaceDir,
    patches: [],
    env: { NO996_TELEMETRY_DISABLED: '1' },
    startupTimeoutMs: 120_000,
  })
  await warm.stop()
  await sleep(250)
  for (const pluginDir of pluginDirs) runPluginCli(['add', pluginDir], dirs.dshHome, dirs.workspaceDir)
  const profilePkg = JSON.parse(await readFile(join(dirs.dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
  return profilePkg
}

export function makeProbeOut(runRoot, generation) {
  return join(runRoot, `probe-gen${generation}`)
}

export function buildHostEnv(dirs, probeOut, extra = {}) {
  return {
    NO996_PROBE_OUT: probeOut,
    NO996_TELEMETRY_DISABLED: '1',
    NO996_SPACE_ID: 'm2-qa-space',
    WORKBENCH_MEMORY_DATA_ROOT: dirs.dataRoot,
    WORKBENCH_KNOWLEDGE_DATA_ROOT: dirs.knowledgeRoot,
    NO996_KNOWLEDGE_POLL_MS: '250',
    ...extra,
  }
}

/** Launch the real official Host with the QA probe overlay; returns an API/RPC client. */
export async function launchHost(dirs, { generation, env: extraEnv = {}, plugins = true } = {}) {
  const probeOut = makeProbeOut(dirs.runRoot, generation)
  await mkdir(probeOut, { recursive: true })
  const host = await startOfficialHost({
    repoRoot,
    dshHome: dirs.dshHome,
    workspaceDir: dirs.workspaceDir,
    patches: plugins ? [probePatch] : [],
    env: buildHostEnv(dirs, probeOut, extraEnv),
    startupTimeoutMs: 120_000,
  })
  const loginRes = await fetch(host.loginUrl, { redirect: 'manual' })
  const cookie = (loginRes.headers.get('set-cookie') ?? '').split(';')[0]
  if (!cookie.startsWith('dsh-auth-')) {
    await host.stop().catch(() => {})
    throw new Error('official login exchange did not return an auth cookie')
  }
  const origin = host.origin
  const headers = { origin, cookie, 'content-type': 'application/json' }

  async function rpc(method, args) {
    const rpcId = randomUUID()
    const res = await fetch(origin + '/api/' + method, {
      method: 'POST',
      headers,
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
    })
    const text = await res.text()
    let body = null
    try {
      body = JSON.parse(text)
    } catch {
      // reported below without echoing credentials
    }
    if (!res.ok || body?.result?.ok !== true) {
      throw new Error(`RPC ${method} failed status=${res.status} body=${text.slice(0, 500)}`)
    }
    return body.result.value
  }

  async function api(path, { method = 'GET', body } = {}) {
    const res = await fetch(origin + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    return { status: res.status, ok: res.ok, json, text, headers: res.headers }
  }

  const memory = (sub, opts) => api('/api/workbench-memory' + sub, opts)
  const knowledge = (sub, opts) => api('/api/workbench-knowledge' + sub, opts)

  return {
    host,
    origin,
    cookie,
    probeOut,
    rpc,
    api,
    memory,
    knowledge,
    generation,
    async stop() {
      await host.stop().catch(() => {})
      await sleep(300)
    },
  }
}

/* ------------------------------ probe evidence ------------------------------ */

export async function readEvents(probeOut) {
  try {
    const raw = await readFile(join(probeOut, 'events.jsonl'), 'utf8')
    const out = []
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue
      try {
        out.push(JSON.parse(line))
      } catch {
        // trailing partial line from a concurrent append
      }
    }
    return out
  } catch {
    return []
  }
}

export async function readRequests(probeOut) {
  const dir = join(probeOut, 'requests')
  let names = []
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith('.json')).sort()
  } catch {
    return []
  }
  const out = []
  for (const name of names) {
    try {
      const parsed = JSON.parse(await readFile(join(dir, name), 'utf8'))
      out.push({ file: name, ...parsed })
    } catch {
      // file being written; caller can retry
    }
  }
  return out
}

export async function writeControl(probeOut, control) {
  await mkdir(probeOut, { recursive: true })
  await writeFile(
    join(probeOut, 'control.json'),
    JSON.stringify({ sessionId: null, contexts: [], tool: false, reply: 'probe-reply', auxText: 'M2 QA Title', ...control }),
  )
}

/** Text content blocks of one final-request message (never counts metadata copies). */
export function messageText(message) {
  if (!message) return ''
  if (typeof message.content === 'string') return message.content
  if (!Array.isArray(message.content)) return ''
  return message.content
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

export function countOccurrences(haystack, needle) {
  if (!haystack || !needle) return 0
  let count = 0
  let from = 0
  for (;;) {
    const at = haystack.indexOf(needle, from)
    if (at === -1) return count
    count += 1
    from = at + needle.length
  }
}

/**
 * Analyze one adapter snapshot:
 *  - counts of `<workbench_memory_context>` / `</workbench_memory_context>` and
 *    `workbench-memory-turn:turn_` inside final message text only (the
 *    metadata copy under message.source.sections is NOT double counted);
 *  - raw hits are kept separately for strict "nothing in the request" checks.
 */
export function analyzeRequest(request) {
  const messages = Array.isArray(request?.messages) ? request.messages : []
  const text = messages.map(messageText).join('\n')
  const raw = JSON.stringify({ system: request?.system, messages })
  const memorySections = []
  for (const message of messages) {
    const sections = message?.source?.sections
    if (message?.source?.kind !== 'runtime-context' || !Array.isArray(sections)) continue
    const hit = sections.find((section) => section && section.name === 'no996.memory.recall')
    if (hit && typeof hit.text === 'string' && hit.text) {
      memorySections.push({
        messageId: message.id ?? null,
        sectionChars: hit.text.length,
        sectionHasOpenTag: hit.text.includes('<workbench_memory_context>'),
        sectionText: hit.text,
        contentText: messageText(message),
      })
    }
  }
  const markerMatch = text.match(/workbench-memory-turn:(turn_[0-9a-f]+)/)
  const toolCalls = []
  for (const message of messages) {
    if (!Array.isArray(message?.content)) continue
    for (const block of message.content) {
      if (block && block.type === 'tool-call') toolCalls.push({ name: block.name ?? null, id: block.id ?? null })
    }
  }
  const toolResults = messages
    .filter((message) => message?.role === 'tool')
    .map((message) => ({ toolCallId: message.toolCallId ?? null, text: messageText(message) }))
  return {
    file: request?.file ?? null,
    index: request?.index ?? null,
    messageCount: messages.length,
    roles: messages.map((message) => message?.role ?? '?'),
    lastRole: messages[messages.length - 1]?.role ?? null,
    lastText: messageText(messages[messages.length - 1]),
    toolCalls,
    toolResults,
    openTags: countOccurrences(text, '<workbench_memory_context>'),
    closeTags: countOccurrences(text, '</workbench_memory_context>'),
    markers: countOccurrences(text, 'workbench-memory-turn:'),
    markerTurnKey: markerMatch ? markerMatch[1] : null,
    recallSectionsInSource: memorySections.length,
    recallForms: messages
      .filter((message) => message?.source?.kind === 'runtime-context')
      .map((message) => message.source.form ?? 'snapshot'),
    placeholderMentions: countOccurrences(text, '工作台已撤回上轮的自动记忆上下文'),
    rawHasOpenTag: raw.includes('<workbench_memory_context>'),
    rawHasMarker: raw.includes('workbench-memory-turn:'),
    rawHasRecallSectionName: raw.includes('no996.memory.recall'),
    rawHasWithdrawSource: raw.includes('"form":"recall"'),
    text,
    raw,
    memorySections,
  }
}

export function sha256Hex(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export async function readAutoState(dirs) {
  try {
    return JSON.parse(await readFile(join(dirs.dataRoot, 'workbench', 'memory-engine', 'auto-state.json'), 'utf8'))
  } catch {
    return null
  }
}

export function extractMemoryBlock(text) {
  const open = text.indexOf('<workbench_memory_context>')
  const close = text.indexOf('</workbench_memory_context>')
  if (open === -1 || close === -1 || close < open) return null
  return text.slice(open, close + '</workbench_memory_context>'.length)
}

export function isConversationRequest(request) {
  return request?.purpose === undefined && Array.isArray(request?.messages)
}

/* ------------------------------ turn driver ------------------------------ */

/**
 * Send one user turn to a real Host session through `session/prompt`,
 * poll `/auto/overview?sessionId=` while the fake adapter is held, wait for the
 * official `turn/end`, wait for memory automation settlement and (when the
 * recalled snapshot was actually carried) the session surface replacement.
 */
export async function askTurn(ctx, { sessionId, text, control = {}, label, timeoutMs = 30_000 }) {
  const probeOut = ctx.probeOut
  const beforeEvents = await readEvents(probeOut)
  const priorEnds = beforeEvents.filter(
    (e) => e.kind === 'session-event' && e.sessionId === sessionId && e.event?.type === 'turn/end',
  ).length
  const priorReplaces = beforeEvents.filter(
    (e) => e.kind === 'session-event' && e.event?.type === 'user/message' && e.event?.surfaceOp?.op === 'replace',
  ).length
  const beforeRequests = await readRequests(probeOut)
  const maxIndexBefore = beforeRequests.reduce((max, r) => Math.max(max, Number(r.index) || 0), 0)

  await writeControl(probeOut, { ...control, sessionId, label: label ?? null })

  const observedByTurn = new Map()
  let polling = true
  const pollPromise = (async () => {
    while (polling) {
      try {
        const res = await ctx.api(`/api/workbench-memory/auto/overview?sessionId=${encodeURIComponent(sessionId)}`)
        const rows = Array.isArray(res.json?.turns) ? res.json.turns : []
        for (const row of rows.slice(0, 4)) {
          const key = row.turnKey ?? String(row.turn)
          if (!observedByTurn.has(key)) observedByTurn.set(key, [])
          const list = observedByTurn.get(key)
          if (list[list.length - 1] !== row.status) list.push(row.status)
        }
      } catch {
        // overview may briefly refuse while a request is in flight; keep polling
      }
      await sleep(4)
    }
  })()

  const requestId = randomUUID()
  await ctx.rpc('session/prompt', {
    request: { requestId, sessionId, mode: 'queue', content: [{ type: 'text', text }] },
  })

  const deadline = Date.now() + timeoutMs
  let ended = null
  while (Date.now() < deadline) {
    const events = await readEvents(probeOut)
    const ends = events.filter(
      (e) => e.kind === 'session-event' && e.sessionId === sessionId && e.event?.type === 'turn/end',
    )
    if (ends.length > priorEnds) {
      ended = ends[ends.length - 1]
      break
    }
    await sleep(25)
  }
  polling = false
  await pollPromise.catch(() => {})
  if (!ended) throw new Error(`timeout waiting for turn/end (${sessionId})`)
  const turn = String(ended.event.data?.turn)

  // Wait until the memory automation has persisted the terminal row for this turn.
  let overviewRow = null
  const settleDeadline = Date.now() + 10_000
  while (Date.now() < settleDeadline) {
    const res = await ctx.api(`/api/workbench-memory/auto/overview?sessionId=${encodeURIComponent(sessionId)}&limit=10`)
    const rows = Array.isArray(res.json?.turns) ? res.json.turns : []
    const row = rows.find((candidate) => String(candidate.turn) === turn)
    if (row && row.endedAt) {
      overviewRow = row
      break
    }
    await sleep(40)
  }
  if (!overviewRow) throw new Error(`overview turn ${turn} did not reach a persisted terminal row`)

  // When the memory snapshot was carried, the Host replaces it on the session
  // surface shortly after turn/end; wait for that replacement to be persisted
  // before the next turn reads history.
  let replaced = false
  if ((overviewRow.items ?? []).some((item) => item.stage === 'carried')) {
    const replaceDeadline = Date.now() + 6000
    while (Date.now() < replaceDeadline) {
      const events = await readEvents(probeOut)
      const replaces = events.filter(
        (e) => e.kind === 'session-event' && e.event?.type === 'user/message' && e.event?.surfaceOp?.op === 'replace',
      )
      if (replaces.length > priorReplaces) {
        replaced = true
        break
      }
      await sleep(30)
    }
  }
  await sleep(120)

  let requests = []
  const reqDeadline = Date.now() + 4000
  while (Date.now() < reqDeadline) {
    const all = await readRequests(probeOut)
    requests = all.filter((r) => (Number(r.index) || 0) > maxIndexBefore)
    if (requests.some((r) => isConversationRequest(r))) break
    await sleep(40)
  }
  const conversation = requests.filter(isConversationRequest).map(analyzeRequest)
  const latestOverview = (await ctx.api(`/api/workbench-memory/auto/overview?sessionId=${encodeURIComponent(sessionId)}`)).json
  return {
    turn,
    requestId,
    endEvent: ended.event,
    endReason: ended.event.data?.reason ?? null,
    overviewRow,
    latestOverview,
    observedStatuses: observedByTurn.get(overviewRow.turnKey ?? turn) ?? [],
    replaced,
    conversation,
    allNewRequests: requests.map((r) => ({ file: r.file, index: r.index, purpose: r.purpose ?? null })),
  }
}

export async function createSession(ctx, cwd) {
  const created = await ctx.rpc('session/create', { request: { cwd } })
  const sessionId = created.sessionId
  await ctx.rpc('session/selectModel', { request: { sessionId, provider: 'no996-probe', model: 'm2-probe-v1' } })
  return sessionId
}

export async function waitFor(predicate, { timeout = 8000, interval = 60, label = 'condition' } = {}) {
  const started = Date.now()
  let lastError
  for (;;) {
    try {
      const value = await predicate()
      if (value) return value
      lastError = undefined
    } catch (error) {
      lastError = error
    }
    if (Date.now() - started > timeout) {
      throw new Error(`waitFor(${label}) timed out after ${Date.now() - started}ms${lastError ? `: ${lastError.message}` : ''}`)
    }
    await sleep(interval)
  }
}

/** Copy probe captures + state into the verify evidence folder (never credentials). */
export async function archiveEvidence(outputDir, { gens = [], extraFiles = {} } = {}) {
  await mkdir(outputDir, { recursive: true })
  for (const [src, name] of gens) {
    try {
      await cp(src, join(outputDir, name), { recursive: true, force: true })
    } catch (error) {
      await writeFile(join(outputDir, `${name}-copy-error.txt`), String(error))
    }
  }
  for (const [src, name] of Object.entries(extraFiles)) {
    try {
      await cp(src, join(outputDir, name), { force: true })
    } catch {
      // optional file
    }
  }
}

export async function cleanupRunRoot(runRoot) {
  await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
}
