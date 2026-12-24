/**
 * Isolated REAL official DSH Web Host integration test for the studio
 * execution contract (P0/P1 evidence).
 *
 * Boots the real official @deepseek-ai/dsh Web Host from server/native with a
 * fresh OS-temp DSH_HOME, temp workspace and synthetic business data root, a
 * project-local overlay providing ONLY a deterministic fake LlmAdapter, and the
 * workspace's own preset bundle registered through the official plugin CLI.
 * Drives the actual exported createStudioExecutionBridge over official RPCs.
 * No real model, no network model call, no personal profile, no credential and
 * no production source change are involved.
 *
 * Run from repository root:
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/rework/studio-official-host.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { startOfficialHost } from '../../../server/native/index.ts'
import { checkSession } from './studio-host/title-fixture.mjs'

const { createStudioExecutionBridge } = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const patchFile = join(here, 'studio-host', 'studio-probe.patch.yml')
const presetBundleDir = resolve(repoRoot, 'plugins', 'workbench-team-presets')
const verifyRoot = join(repoRoot, '.verify', 'studio-official-host')
const PROVIDER = 'no996-studio-probe'
const MODEL = 'studio-probe-v1'
const TEXT_PRESET = 'no996-text'
const LEAD_PRESET = 'no996-team-lead'
const nodeExec = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')

const stamp = () => new Date().toISOString().replace(/[:.]/g, '-')
const short = (value, max = 500) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > max ? text.slice(0, max) + '…' : text
}

function textOfContent(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.filter((block) => block && block.type === 'text').map((block) => block.text).join('')
}

function loadJsonLines(file) {
  if (!existsSync(file)) return []
  const entries = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === '') continue
    try {
      entries.push(JSON.parse(line))
    } catch {
      // A trailing line still being appended can be ignored until next poll.
    }
  }
  return entries
}

async function waitFor(predicate, { timeout = 30_000, interval = 60, label = 'condition' } = {}) {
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
      throw new Error(`waitFor(${label}) timed out after ${Date.now() - started}ms${lastError ? ': ' + lastError.message : ''}`)
    }
    await delay(interval)
  }
}

function runPluginCli(args, dshHome, cwd) {
  const env = { ...process.env, DSH_HOME: dshHome, NO_COLOR: '1' }
  for (const key of Object.keys(env)) {
    if (key.startsWith('DSH_') && key !== 'DSH_HOME') delete env[key]
  }
  return spawnSync(nodeExec, [dshBin, 'plugin', '--profile', 'web', ...args], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
  })
}

function waitText(waited) {
  const records = Array.isArray(waited?.output?.records) ? waited.output.records : []
  const candidates = []
  for (const record of records) {
    const event = record && typeof record === 'object' && record.event && typeof record.event === 'object' ? record.event : record
    if (!event || event.type !== 'assistant/message') continue
    const message = event.data?.message
    if (!message || message.role !== 'assistant') continue
    candidates.push({ seq: typeof event.seq === 'number' ? event.seq : -1, text: textOfContent(message.content) })
  }
  candidates.sort((a, b) => a.seq - b.seq)
  return candidates.at(-1)?.text ?? ''
}

function studioInput(topic, count) {
  return {
    pageId: 'titles',
    actionId: 'titles:generate',
    presetId: TEXT_PRESET,
    methodId: 'titles',
    mode: 'generate',
    form: {
      topic,
      productRefId: 'product-1',
      productText: '轻量 350ml 合成保温杯',
      personaRefId: 'persona-1',
      personaText: '克制、具体的合成观察员',
      goal: '提升点击',
      platform: '小红书',
      params: { count: String(count), audience: '合成上班族', nested: { a: 1 }, enabled: false, zero: 0 },
    },
    product: { id: 'product-1', label: '合成通勤杯' },
    persona: { id: 'persona-1', label: '合成观察员' },
    goal: 'high-open',
    goalLabel: '高点击',
    platform: '小红书',
    params: { count: String(count), tone: '60', audience: '合成上班族' },
    projectId: null,
    spaceId: 'space-synthetic',
  }
}

test('Studio bridge on real official DSH Web Host: ordinary baseline, fresh text-preset sessions, wait/cursor and parsed results', { timeout: 240_000 }, async () => {
  const verifyName = `${stamp()}-${randomUUID().slice(0, 8)}`
  const verifyRun = join(verifyRoot, verifyName)
  await mkdir(verifyRun, { recursive: true })
  await writeFile(join(verifyRoot, 'latest.txt'), '.verify/studio-official-host/' + verifyName + '\n')
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-studio-host-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  const businessDataRoot = join(runRoot, 'business-data')
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(businessDataRoot, { recursive: true })
  await writeFile(join(workspaceDir, 'synthetic-fixture.txt'), 'Synthetic fixture for isolated studio host integration test; no real user data.\n')

  const checks = []
  const facts = {}
  const hostLog = []
  let failure = null
  let host = null

  const sanitize = (value) => {
    const raw = typeof value === 'string' ? value : JSON.stringify(value)
    return raw.split(runRoot).join('<tempRun>').split(repoRoot).join('<repoRoot>')
  }
  function check(name, condition, detail) {
    const ok = Boolean(condition)
    checks.push({ name, ok, ...(detail === undefined ? {} : { detail }) })
    if (!ok) {
      throw new Error(`CHECK FAILED: ${name}${detail === undefined ? '' : ' :: ' + short(sanitize(detail), 1200)}`)
    }
    return ok
  }
  function note(name, detail) {
    checks.push({ name, note: true, detail })
  }
  async function saveEvidence(label, value) {
    const path = join(verifyRun, label)
    await writeFile(path, (typeof value === 'string' ? value : JSON.stringify(value, null, 2)) + '\n')
    return label
  }

  try {
    // ---------------------------------------------------------------------
    // 1. Official CLI registers only the workspace preset bundle in temp HOME
    // ---------------------------------------------------------------------
    const add = runPluginCli(['add', presetBundleDir], dshHome, workspaceDir)
    facts.bundleInstall = {
      status: add.status,
      stdoutTail: sanitize(String(add.stdout ?? '')).slice(-600),
      stderrTail: sanitize(String(add.stderr ?? '')).slice(-400),
    }
    check('official dsh plugin --profile web add <preset bundle> exits 0', add.status === 0, facts.bundleInstall)
    const profilePkgPath = join(dshHome, 'profiles', 'web', 'package.json')
    check('official CLI initialized the temp web profile package.json', existsSync(profilePkgPath))
    const profilePkg = JSON.parse(await readFile(profilePkgPath, 'utf8'))
    const profileDeps = Object.keys(profilePkg.dependencies ?? {})
    const profileBundles = profilePkg.dsh?.profile?.bundles ?? []
    facts.bundleInstall.profileDependencies = profileDeps
    facts.bundleInstall.profileBundles = profileBundles
    check(
      'temp profile records no996-workbench-team-presets dependency and bundle',
      profileDeps.includes('no996-workbench-team-presets') && profileBundles.includes('no996-workbench-team-presets'),
      { profileDeps, profileBundles },
    )
    check('temp DSH_HOME is under the OS temp run root', dshHome === join(runRoot, 'dsh-home') && runRoot.startsWith(tmpdir()))

    // ---------------------------------------------------------------------
    // 2. Boot the real official Host on loopback port 0 with fake adapter
    // ---------------------------------------------------------------------
    host = await startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches: [patchFile],
      env: {
        NO996_STUDIO_PROBE_OUT: verifyRun,
        NO996_WORKBENCH_DATA_ROOT: businessDataRoot,
        NO996_TELEMETRY_DISABLED: '1',
      },
      startupTimeoutMs: 120_000,
      onLog: (entry) => {
        hostLog.push(entry.line)
        if (hostLog.length > 120) hostLog.shift()
      },
    })
    facts.host = { version: host.version }

    const login = await fetch(host.loginUrl, { redirect: 'manual' })
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
    check('official login exchange returns an auth cookie', cookie.startsWith('dsh-auth-'))
    const origin = host.origin

    async function rpcRaw(method, args = {}, signal) {
      const rpcId = randomUUID()
      const res = await fetch(origin + '/api/' + method, {
        method: 'POST',
        headers: { origin, cookie, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
        ...(signal === undefined ? {} : { signal }),
      })
      const text = await res.text()
      let body = null
      try { body = JSON.parse(text) } catch { /* handled below */ }
      if (!res.ok) return { ok: false, httpStatus: res.status, error: { httpStatus: res.status, text: text.slice(0, 500) } }
      if (body === null || body.type !== 'server-response' || body.rpcId !== rpcId) {
        return { ok: false, httpStatus: res.status, error: { envelope: text.slice(0, 500) } }
      }
      if (body.result?.ok !== true) return { ok: false, httpStatus: res.status, error: body.result?.error ?? body.result }
      return { ok: true, httpStatus: res.status, value: body.result.value }
    }
    async function rpc(method, args = {}, signal) {
      const result = await rpcRaw(method, args, signal)
      if (!result.ok) throw new Error(`RPC ${method} failed: ${short(sanitize(result.error), 1200)}`)
      return result.value
    }
    async function waitIdle(sessionId, afterSeq, label) {
      const started = Date.now()
      for (;;) {
        const waited = await rpc('session/wait', {
          request: { sessionId, timeoutMs: 10_000, maxMessages: 100, afterSeq },
        })
        if (waited?.reason === 'idle' || waited?.reason === 'input-required') return waited
        if (Date.now() - started > 30_000) throw new Error(`waitIdle(${label}) timed out; last reason=${String(waited?.reason)}`)
      }
    }

    const roster = await rpc('agentPresets/list', {})
    const rosterIds = Array.isArray(roster?.presets) ? roster.presets.map((entry) => entry.id) : []
    facts.roster = {
      totalCount: rosterIds.length,
      stockIds: rosterIds.filter((id) => typeof id === 'string' && !id.startsWith('no996-')),
      hasTextPreset: rosterIds.includes(TEXT_PRESET),
      hasLeadPreset: rosterIds.includes(LEAD_PRESET),
    }
    check('agentPresets/list exposes no996-text', facts.roster.hasTextPreset, roster)
    check('agentPresets/list exposes no996-team-lead', facts.roster.hasLeadPreset, roster)

    // ---------------------------------------------------------------------
    // 3. Ordinary session/create with no agentPreset stays ordinary
    // ---------------------------------------------------------------------
    const listBeforeOrdinary = await rpc('session/list', { _request: {} })
    const idsBeforeOrdinary = new Set((listBeforeOrdinary.items ?? []).map((item) => item.sessionId))
    const ordinaryCreated = await rpc('session/create', { request: { cwd: workspaceDir } })
    const ordinaryId = ordinaryCreated?.sessionId
    check(
      'ordinary session/create without agentPreset returns a usable sessionId under a stock preset, not a team lead',
      typeof ordinaryId === 'string' && ordinaryId.length > 0
        && ordinaryCreated.agentPreset !== LEAD_PRESET
        && !String(ordinaryCreated.agentPreset ?? '').startsWith('no996-'),
      ordinaryCreated,
    )

    const ordinaryProjection = await rpc('session/projections', { request: { sessionId: ordinaryId } })
    const ordinaryValues = ordinaryProjection?.values ?? ordinaryProjection
    const ordinaryTeam = ordinaryValues?.agentTeam
    const ordinaryCatalog = ordinaryValues?.subagentCatalog
    const ordinaryMembers = Array.isArray(ordinaryCatalog)
      ? ordinaryCatalog
      : Array.isArray(ordinaryCatalog?.members) ? ordinaryCatalog.members : []
    facts.ordinaryProjection = ordinaryProjection
    check(
      'ordinary session projection records the stock preset and no no996/team preset',
      (ordinaryValues?.agentPreset === null || ordinaryValues?.agentPreset === undefined
        || (typeof ordinaryValues.agentPreset === 'string' && !ordinaryValues.agentPreset.startsWith('no996-')))
        && ordinaryValues?.agentPreset === ordinaryCreated.agentPreset,
      ordinaryProjection,
    )
    check(
      'ordinary session does NOT auto-enable Team (agentTeam.enabled false, no tasks, no members)',
      ordinaryTeam?.enabled === false && Array.isArray(ordinaryTeam?.tasks) && ordinaryTeam.tasks.length === 0 && ordinaryMembers.length === 0,
      { agentTeam: ordinaryTeam, subagentCatalog: ordinaryCatalog },
    )
    const ordinaryComposed = await rpcRaw('agentPresets/composed', { agentId: ordinaryId })
    check(
      'ordinary session is not composed under a no996 / team-lead preset',
      ordinaryComposed.ok === true
        && ordinaryComposed.value !== LEAD_PRESET
        && !String(ordinaryComposed.value ?? '').startsWith('no996-'),
      ordinaryComposed,
    )

    const ordinaryStateBefore = await rpc('session/state', { request: { sessionId: ordinaryId } })
    const ordinaryCursor = typeof ordinaryStateBefore?.cursor === 'number' ? ordinaryStateBefore.cursor : 0
    check(
      'ordinary session is live, active and idle before prompting',
      ordinaryStateBefore.active === true && ordinaryStateBefore.running === false && Array.isArray(ordinaryStateBefore.pendingInput) && ordinaryStateBefore.pendingInput.length === 0,
      ordinaryStateBefore,
    )
    const ordinaryPrompt = await rpc('session/prompt', {
      request: {
        requestId: randomUUID(),
        sessionId: ordinaryId,
        mode: 'queue',
        content: [{ type: 'text', text: 'ORDINARY_CHECK: 请只回复一段普通会话离线合成回复。' }],
      },
    })
    check('ordinary session accepts a user prompt', ordinaryPrompt?.accepted === true, ordinaryPrompt)
    const ordinaryWaited = await waitIdle(ordinaryId, ordinaryCursor, 'ordinary session')
    const ordinaryText = waitText(ordinaryWaited)
    check(
      'ordinary session wait settles idle with no pending input',
      ordinaryWaited.reason === 'idle' && ordinaryWaited.state?.running === false && Array.isArray(ordinaryWaited.state?.pendingInput) && ordinaryWaited.state.pendingInput.length === 0,
      { reason: ordinaryWaited.reason, state: ordinaryWaited.state },
    )
    check('ordinary session returned deterministic fake assistant text', ordinaryText.includes('ORDINARY_SYNTHETIC_REPLY'), ordinaryWaited.output)
    const ordinaryStateAfter = await rpc('session/state', { request: { sessionId: ordinaryId } })
    facts.ordinaryState = {
      cursorBefore: ordinaryCursor,
      cursorAfter: ordinaryStateAfter.cursor,
      active: ordinaryStateAfter.active,
      running: ordinaryStateAfter.running,
      pendingInput: ordinaryStateAfter.pendingInput,
    }
    check(
      'ordinary session cursor advanced and remains active/idle',
      ordinaryStateAfter.cursor > ordinaryCursor && ordinaryStateAfter.active === true && ordinaryStateAfter.running === false,
      ordinaryStateAfter,
    )

    const ordinaryEvents = loadJsonLines(join(verifyRun, 'probe-events.jsonl'))
    const ordinaryRequests = ordinaryEvents.filter(
      (entry) => entry.kind === 'adapter-request' && entry.purpose === undefined && typeof entry.incomingText === 'string' && entry.incomingText.includes('ORDINARY_CHECK'),
    )
    check(
      'fake adapter received the real ordinary-session prompt in that session',
      ordinaryRequests.length === 1 && ordinaryRequests[0].sessionId === ordinaryId && ordinaryRequests[0].provider === PROVIDER && ordinaryRequests[0].model === MODEL,
      ordinaryRequests,
    )
    const ordinaryTools = Array.isArray(ordinaryRequests[0]?.toolNames) ? ordinaryRequests[0].toolNames : []
    facts.ordinaryAdapter = { toolNames: ordinaryTools, reply: ordinaryRequests[0]?.reply ?? null }
    check(
      'ordinary session request exposes no team_task_* tools (Team not auto-enabled)',
      !ordinaryTools.some((name) => typeof name === 'string' && name.startsWith('team_task_')),
      ordinaryTools,
    )
    const listAfterOrdinary = await rpc('session/list', { _request: {} })
    const ordinaryItems = (listAfterOrdinary.items ?? []).filter((item) => !idsBeforeOrdinary.has(item.sessionId))
    const listHasLead = (listAfterOrdinary.items ?? []).some(
      (item) => item.projections?.values?.agentPreset === LEAD_PRESET || item.projections?.agentPreset === LEAD_PRESET || item.agentPreset === LEAD_PRESET,
    )
    facts.ordinaryList = { addedIds: ordinaryItems.map((item) => item.sessionId), listHasLead }
    check(
      'ordinary create added exactly one new session and no session in the list is a team lead',
      ordinaryItems.length === 1 && ordinaryItems[0].sessionId === ordinaryId && listHasLead === false,
      facts.ordinaryList,
    )

    // ---------------------------------------------------------------------
    // 4. Drive the actual studio execution bridge against the real Host
    // ---------------------------------------------------------------------
    const opened = []
    const chatDock = {
      open(value) { opened.push(value) },
      getSnapshot() { return { target: { kind: 'session', sessionId: opened.at(-1)?.target ?? null } } },
    }
    const bridgeCalls = []
    const bridgeRpc = async (method, args, signal) => {
      const entry = { index: bridgeCalls.length, method, args }
      bridgeCalls.push(entry)
      try {
        const value = await rpc(method, args, signal)
        entry.ok = true
        entry.value = value
        return value
      } catch (error) {
        entry.ok = false
        entry.error = error instanceof Error ? error.message : String(error)
        throw error
      }
    }
    const bridge = createStudioExecutionBridge({
      pageId: 'titles',
      spaceId: 'space-synthetic',
      chatDock,
      rpc: bridgeRpc,
      checkSession: async () => ({...await checkSession(),model:{provider:PROVIDER,model:MODEL}}),
      checkAvailability: async () => true,
    })
    check(
      'bridge reports ready after injected synthetic availability check',
      (await bridge.refreshAvailability()) === true && bridge.adapter.status().state === 'ready',
      bridge.adapter.status(),
    )

    // ---- first submit ---------------------------------------------------
    const input1 = studioInput('通勤保温杯（合成）', 3)
    const idsBeforeFirst = new Set((await rpc('session/list', { _request: {} })).items.map((item) => item.sessionId))
    const callsBeforeFirst = bridgeCalls.length
    const outcome1 = await bridge.adapter.submit(input1, { signal: new AbortController().signal, timeoutMs: 30_000 })
    facts.outcome1 = outcome1
    check('first studio submit returns status completed', outcome1.status === 'completed', outcome1)
    check(
      'first result carries real source metadata fields (receiptId/sessionId/turn/seq)',
      typeof outcome1.receiptId === 'string' && outcome1.receiptId.length > 0
        && typeof outcome1.sessionId === 'string' && outcome1.sessionId.length > 0
        && Number.isFinite(outcome1.turn) && outcome1.turn >= 1
        && Number.isFinite(outcome1.seq) && outcome1.seq >= 0,
      { receiptId: outcome1.receiptId, sessionId: outcome1.sessionId, turn: outcome1.turn, seq: outcome1.seq },
    )
    const firstCalls = bridgeCalls.slice(callsBeforeFirst)
    const firstCreates = firstCalls.filter((call) => call.method === 'session/create')
    check(
      'first click created exactly one new official session with no996-text',
      firstCreates.length === 1
        && JSON.stringify(firstCreates[0].args) === JSON.stringify({ request: { agentPreset: TEXT_PRESET } })
        && firstCreates[0].ok === true
        && firstCreates[0].value?.sessionId === outcome1.sessionId
        && typeof firstCreates[0].value?.agentPreset === 'string' && firstCreates[0].value.agentPreset === TEXT_PRESET,
      firstCreates,
    )
    check(
      'first created session is distinct from the ordinary session and all prior sessions',
      outcome1.sessionId !== ordinaryId && !idsBeforeFirst.has(outcome1.sessionId),
      { outcomeSessionId: outcome1.sessionId, ordinaryId },
    )

    const firstPrompts = firstCalls.filter((call) => call.method === 'session/prompt')
    check(
      'first studio submit sent exactly one official session/prompt to that exact session',
      firstPrompts.length === 1 && firstPrompts[0].args?.request?.sessionId === outcome1.sessionId && firstPrompts[0].args?.request?.mode === 'queue',
      firstPrompts,
    )
    const firstPromptText = firstPrompts[0]?.args?.request?.content?.[0]?.text ?? ''
    facts.firstPrompt = firstPromptText
    check(
      'first prompt contains structured topic/product/persona/platform/params/count',
      firstPromptText.startsWith('/no996-studio-viral-titles\n')
        && firstPromptText.includes('"topic":"通勤保温杯（合成）"')
        && firstPromptText.includes('"productText":"轻量 350ml 合成保温杯"')
        && firstPromptText.includes('"personaText":"克制、具体的合成观察员"')
        && firstPromptText.includes('"platform":"小红书"')
        && firstPromptText.includes('"count":"3"'),
      firstPromptText,
    )
    const firstState = firstCalls.find((call) => call.method === 'session/state')
    const firstWaits = firstCalls.filter((call) => call.method === 'session/wait')
    check(
      'first wait used the official state cursor and stopped on idle',
      firstState?.args?.request?.sessionId === outcome1.sessionId
        && typeof firstState?.value?.cursor === 'number'
        && firstWaits.length >= 1
        && firstWaits.every((call) => call.args?.request?.sessionId === outcome1.sessionId
          && call.args?.request?.afterSeq === firstState.value.cursor
          && call.args?.request?.maxMessages === 100)
        && firstWaits.some((call) => call.value?.reason === 'idle'),
      { state: firstState, waits: firstWaits },
    )
    const expectedLines1 = [1, 2, 3].map((n) => `通勤保温杯（合成） · 离线合成标题${n}`)
    const expectedReply1 = JSON.stringify({titles:expectedLines1})
    check(
      'first deterministic fake assistant text parsed into exactly 3 items',
      typeof outcome1.text === 'string'
        && expectedLines1.every((line) => outcome1.text.includes(line))
        && Array.isArray(outcome1.items) && outcome1.items.length === 3
        && outcome1.items.map((item) => item.text).join('\n') === expectedLines1.join('\n'),
      { text: outcome1.text, items: outcome1.items },
    )
    check('first generation leaves the dock closed', opened.length === 0, opened)
    bridge.openProcess()
    const firstDock = opened.at(-1)
    check(
      'first click opened the right dock to the exact new sessionId',
      firstDock?.target === outcome1.sessionId && firstDock?.presentation === 'dock' && firstDock?.label === '爆款标题',
      firstDock,
    )
    const firstStateAfter = await rpc('session/state', { request: { sessionId: outcome1.sessionId } })
    facts.firstSessionState = firstStateAfter
    check(
      'first official session is active/idle with settled cursor after submit',
      firstStateAfter.active === true && firstStateAfter.running === false
        && Array.isArray(firstStateAfter.pendingInput) && firstStateAfter.pendingInput.length === 0
        && firstStateAfter.cursor >= outcome1.seq,
      firstStateAfter,
    )
    const firstSessionProjection = await rpc('session/projections', { request: { sessionId: outcome1.sessionId } })
    const firstValues = firstSessionProjection?.values ?? firstSessionProjection
    check(
      'first new session is recorded under no996-text and does not auto-enable Team',
      firstValues?.agentPreset === TEXT_PRESET && firstValues?.agentTeam?.enabled === false,
      firstSessionProjection,
    )
    const probeEvents1 = loadJsonLines(join(verifyRun, 'probe-events.jsonl'))
    const adapterReq1 = probeEvents1.filter(
      (entry) => entry.kind === 'adapter-request' && entry.purpose === undefined && entry.incomingText===firstPromptText,
    )
    check(
      'real full stack: Host invoked fake adapter with the structured prompt for session 1',
      adapterReq1.length === 1
        && adapterReq1[0].sessionId === outcome1.sessionId
        && adapterReq1[0].provider === PROVIDER && adapterReq1[0].model === MODEL
        && adapterReq1[0].incomingText.includes('"count":"3"')
        && adapterReq1[0].reply === expectedReply1,
      adapterReq1,
    )
    const listAfterFirst = await rpc('session/list', { _request: {} })
    check(
      'first submit created exactly one new session in official session/list',
      listAfterFirst.items.length === idsBeforeFirst.size + 1 && listAfterFirst.items.some((item) => item.sessionId === outcome1.sessionId),
      { before: idsBeforeFirst.size, after: listAfterFirst.items.length },
    )

    // ---- second submit --------------------------------------------------
    const input2 = studioInput('户外露营灯（合成）', 5)
    const idsBeforeSecond = new Set((await rpc('session/list', { _request: {} })).items.map((item) => item.sessionId))
    const callsBeforeSecond = bridgeCalls.length
    const openedBeforeSecond = opened.length
    const outcome2 = await bridge.adapter.submit(input2, { signal: new AbortController().signal, timeoutMs: 30_000 })
    facts.outcome2 = outcome2
    check('second studio submit returns status completed', outcome2.status === 'completed', outcome2)
    check(
      'second submit created a different fresh session and never reused the first session',
      typeof outcome2.sessionId === 'string' && outcome2.sessionId.length > 0
        && outcome2.sessionId !== outcome1.sessionId
        && outcome2.sessionId !== ordinaryId
        && !idsBeforeSecond.has(outcome2.sessionId)
        && outcome2.receiptId !== outcome1.receiptId
        && outcome2.seq !== undefined,
      { first: outcome1.sessionId, second: outcome2.sessionId, receipt1: outcome1.receiptId, receipt2: outcome2.receiptId },
    )
    const secondCalls = bridgeCalls.slice(callsBeforeSecond)
    const secondCreates = secondCalls.filter((call) => call.method === 'session/create')
    check(
      'second click created exactly one new official session with no996-text',
      secondCreates.length === 1
        && JSON.stringify(secondCreates[0].args) === JSON.stringify({ request: { agentPreset: TEXT_PRESET } })
        && secondCreates[0].value?.sessionId === outcome2.sessionId,
      secondCreates,
    )
    const secondPrompts = secondCalls.filter((call) => call.method === 'session/prompt')
    const secondPromptText = secondPrompts[0]?.args?.request?.content?.[0]?.text ?? ''
    facts.secondPrompt = secondPromptText
    check(
      'second prompt targets the new session with its own structured topic and count',
      secondPrompts.length === 1
        && secondPrompts[0].args?.request?.sessionId === outcome2.sessionId
        && secondPromptText.startsWith('/no996-studio-viral-titles\n')
        && secondPromptText.includes('"topic":"户外露营灯（合成）"')
        && secondPromptText.includes('"count":"5"'),
      secondPrompts,
    )
    const secondWaits = secondCalls.filter((call) => call.method === 'session/wait')
    check(
      'second wait used the new session and settled idle',
      secondWaits.length >= 1
        && secondWaits.every((call) => call.args?.request?.sessionId === outcome2.sessionId)
        && secondWaits.some((call) => call.value?.reason === 'idle'),
      secondWaits,
    )
    const expectedLines2 = [1, 2, 3, 4, 5].map((n) => `户外露营灯（合成） · 离线合成标题${n}`)
    const expectedReply2 = JSON.stringify({titles:expectedLines2})
    check(
      'second deterministic fake assistant text parsed into exactly 5 different items',
      typeof outcome2.text === 'string'
        && expectedLines2.every((line) => outcome2.text.includes(line))
        && Array.isArray(outcome2.items) && outcome2.items.length === 5
        && outcome2.items.map((item) => item.text).join('\n') === expectedLines2.join('\n')
        && outcome2.text !== outcome1.text,
      { text: outcome2.text, items: outcome2.items },
    )
    check('second generation does not switch the dock', opened.length === openedBeforeSecond, opened)
    bridge.openProcess()
    check(
      'second click opened the right dock to the second exact new sessionId',
      opened.length === openedBeforeSecond + 1 && opened.at(-1)?.target === outcome2.sessionId && opened.at(-1)?.presentation === 'dock',
      opened.slice(openedBeforeSecond),
    )
    const secondStateAfter = await rpc('session/state', { request: { sessionId: outcome2.sessionId } })
    facts.secondSessionState = secondStateAfter
    check(
      'second official session is active/idle with settled cursor after submit',
      secondStateAfter.active === true && secondStateAfter.running === false
        && Array.isArray(secondStateAfter.pendingInput) && secondStateAfter.pendingInput.length === 0
        && secondStateAfter.cursor >= outcome2.seq,
      secondStateAfter,
    )
    const probeEvents2 = loadJsonLines(join(verifyRun, 'probe-events.jsonl'))
    const adapterReq2 = probeEvents2.filter(
      (entry) => entry.kind === 'adapter-request' && entry.purpose === undefined && entry.incomingText===secondPromptText,
    )
    check(
      'real full stack: Host invoked fake adapter with the structured prompt for session 2',
      adapterReq2.length === 1
        && adapterReq2[0].sessionId === outcome2.sessionId
        && adapterReq2[0].reply === expectedReply2,
      adapterReq2,
    )
    const listAfterSecond = await rpc('session/list', { _request: {} })
    check(
      'second submit created exactly one more session and both remain distinct in official session/list',
      listAfterSecond.items.length === idsBeforeSecond.size + 1
        && listAfterSecond.items.some((item) => item.sessionId === outcome2.sessionId)
        && listAfterSecond.items.some((item) => item.sessionId === outcome1.sessionId),
      { before: idsBeforeSecond.size, after: listAfterSecond.items.length },
    )
    check(
      'bridge snapshot ends completed on the second fresh sessionId',
      bridge.getSnapshot().phase === 'completed' && bridge.getSnapshot().sessionId === outcome2.sessionId,
      bridge.getSnapshot(),
    )
    check(
      'dock recorder saw exactly two opens, one per submitted session',
      opened.length === 2 && opened[0].target === outcome1.sessionId && opened[1].target === outcome2.sessionId,
      opened,
    )

    facts.adapterEvidence = {
      ordinaryReply: ordinaryRequests[0]?.reply ?? null,
      firstReply: adapterReq1[0]?.reply ?? null,
      secondReply: adapterReq2[0]?.reply ?? null,
    }
    await saveEvidence('bridge-calls.json', sanitize(JSON.stringify(bridgeCalls, null, 2)))
    await saveEvidence('outcomes.json', sanitize(JSON.stringify({ outcome1, outcome2 }, null, 2)))
    note('first adapter reply', facts.adapterEvidence.firstReply)
    note('second adapter reply', facts.adapterEvidence.secondReply)
  } catch (error) {
    failure = error
    throw error
  } finally {
    if (host !== null) {
      try {
        await host.stop()
      } catch (error) {
        note('host stop error', error instanceof Error ? error.message : String(error))
      }
    }
    if (hostLog.length > 0) {
      try {
        await writeFile(join(verifyRun, 'host-log-tail.txt'), sanitize(hostLog.join('\n')) + '\n')
      } catch { /* evidence write must not hide the test result */ }
    }
    if (failure !== null) facts.failure = { message: failure.message, stack: failure.stack }
    try {
      await writeFile(join(verifyRun, 'summary.json'), sanitize(JSON.stringify({ checks, facts }, null, 2)) + '\n')
    } catch { /* evidence write must not hide the test result */ }
    try {
      await rm(runRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
    } catch (error) {
      note('temp cleanup warning', error instanceof Error ? error.message : String(error))
    }
  }
})
