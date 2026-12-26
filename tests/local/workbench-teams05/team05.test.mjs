/**
 * Phase 3 step 05 · official DSH Agent Teams two-member one-task isolation probe.
 *
 * Real official @deepseek-ai/dsh 0.3.0-rc.4 Web Host launched through
 * server/native with a fresh OS-temp DSH_HOME + workspace, loopback port 0,
 * a local overlay providing only a deterministic fake LlmAdapter and evidence
 * recorders, and synthetic data. No real model, no network model call, no
 * personal profile, no production source changes.
 *
 * Run from repository root:
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-teams05/team05.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile, rename } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { startOfficialHost } from '../../../server/native/index.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const patchFile = join(here, 'probe.patch.yml')
const presetBundleDir = join(here, 'preset-bundle')
const verifyRoot = join(repoRoot, '.verify', 'phase3', 'team05')
const PROVIDER = 'no996-probe'
const MODEL = 'team05-probe-v1'
const nodeExec = join(repoRoot, 'node_modules', 'node', 'bin', process.platform === 'win32' ? 'node.exe' : 'node')
const dshBin = join(repoRoot, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))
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
    await sleep(interval)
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

test('Phase3 step05: two native DSH Agent Teams members, one shared task, targeted chat, presets and cold continuation', { timeout: 420_000 }, async (t) => {
  const verifyRun = join(verifyRoot, `${stamp()}-${randomUUID().slice(0, 8)}`)
  await mkdir(join(verifyRun, 'rpc'), { recursive: true })
  await writeFile(join(verifyRoot, 'latest.txt'), verifyRun + '\n')
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-team05-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(join(workspaceDir, 'deliverables', 'team05'), { recursive: true })
  await writeFile(join(workspaceDir, 'deliverables', 'team05', 'fixture-readme.txt'), 'Team05 synthetic workspace fixture; no real user data.\n')

  const checks = []
  const facts = {}
  let failure = null
  let active = null
  let rpcSaveSeq = 0

  function check(name, condition, detail) {
    const ok = Boolean(condition)
    checks.push({ name, ok, ...(detail === undefined ? {} : { detail }) })
    if (!ok) {
      throw new Error(`CHECK FAILED: ${name}${detail === undefined ? '' : ' :: ' + short(detail, 900)}`)
    }
    return ok
  }
  function note(name, detail) {
    checks.push({ name, note: true, detail })
  }
  async function saveRpc(label, value) {
    rpcSaveSeq += 1
    const name = `rpc/${String(rpcSaveSeq).padStart(3, '0')}-${label}.json`
    await writeFile(join(verifyRun, name), JSON.stringify(value, null, 2))
    return name
  }

  async function launch(generation, patches) {
    const evidenceDir = join(verifyRun, `gen${generation}`)
    await mkdir(join(evidenceDir, 'requests'), { recursive: true })
    const controlFile = join(evidenceDir, 'control.json')
    await writeFile(controlFile, JSON.stringify({ releaseA: false }))
    const hostLog = []
    const host = await startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches,
      env: {
        NO996_TEAM05_OUT: evidenceDir,
        NO996_TEAM05_CONTROL: controlFile,
        NO996_TELEMETRY_DISABLED: '1',
      },
      startupTimeoutMs: 120_000,
      onLog: (entry) => {
        hostLog.push(entry.line)
        if (hostLog.length > 120) hostLog.shift()
      },
    })
    const login = await fetch(host.loginUrl, { redirect: 'manual' })
    const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
    if (!cookie.startsWith('dsh-auth-')) {
      await host.stop().catch(() => {})
      throw new Error('official login exchange did not return an auth cookie')
    }
    const origin = host.origin
    async function rpcRaw(method, args = {}) {
      const rpcId = randomUUID()
      const res = await fetch(origin + '/api/' + method, {
        method: 'POST',
        headers: { origin, cookie, 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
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
    async function rpc(method, args = {}) {
      const result = await rpcRaw(method, args)
      if (!result.ok) throw new Error(`RPC ${method} failed: ${short(result.error, 1200)}`)
      return result.value
    }
    const client = {
      generation,
      evidenceDir,
      controlFile,
      host,
      origin,
      cookie,
      rpcRaw,
      rpc,
      hostLog,
      async setControl(state) {
        const temp = controlFile + '.tmp-' + process.pid
        await writeFile(temp, JSON.stringify(state, null, 2))
        // The fake-model probe polls control.json while the test atomically replaces it.
        // On Windows a concurrent reader briefly holds the destination handle, so retry
        // transient sharing violations instead of failing the whole suite under load.
        for (let attempt = 0; ; attempt += 1) {
          try {
            await rename(temp, controlFile)
            break
          } catch (error) {
            const code = error?.code
            if (!['EPERM', 'EBUSY', 'EACCES'].includes(code) || attempt >= 20) throw error
            await delay(10 + attempt * 5)
          }
        }
      },
      async stop() {
        await host.stop()
      },
    }
    return client
  }

  function entries(client) {
    return loadJsonLines(join(client.evidenceDir, 'events.jsonl'))
  }
  function snapshot(client, requestRecord) {
    return JSON.parse(readFileSync(join(client.evidenceDir, requestRecord.snapshotFile), 'utf8'))
  }
  function sessionEvents(client, sessionId, type) {
    return entries(client)
      .filter((entry) => entry.kind === 'session-event' && entry.sessionId === sessionId && (type === undefined || entry.event?.type === type))
      .map((entry) => entry.event)
  }
  function assistantTexts(client, sessionId) {
    return sessionEvents(client, sessionId, 'assistant/message').map((event) => textOfContent(event.data?.message?.content))
  }
  function latestSeq(client, sessionId) {
    const events = sessionEvents(client, sessionId)
    return events.length === 0 ? 0 : Math.max(...events.map((event) => event.seq))
  }
  async function waitAssistant(client, sessionId, substring, { afterSeq = 0, timeout = 30_000, label } = {}) {
    return await waitFor(() => {
      if (client.host.exited) throw new Error('Host exited while waiting for assistant ' + substring)
      return sessionEvents(client, sessionId, 'assistant/message').find((event) => event.seq > afterSeq && textOfContent(event.data?.message?.content).includes(substring)) ?? null
    }, { timeout, label: label ?? `assistant(${substring})` })
  }
  function inboxClaims(client, sessionId) {
    return entries(client).filter((entry) => entry.kind === 'agent-event' && entry.eventType === 'agent/inbox/claimed'
      && (entry.sessionId === sessionId || entry.agentId === sessionId))
  }
  function adapterRequests(client, sessionId) {
    return entries(client).filter((entry) => entry.kind === 'adapter-request' && entry.purpose === null && (sessionId === undefined || entry.sessionId === sessionId))
  }
  function toolRecords(client, sessionId) {
    const events = entries(client).filter((entry) => entry.kind === 'session-event' && entry.sessionId === sessionId)
    const calls = new Map()
    const out = []
    for (const entry of events) {
      const event = entry.event
      if (event.type === 'tool/call') {
        let args = null
        try { args = JSON.parse(event.data.arguments) } catch { args = event.data.arguments }
        const record = { callSeq: event.seq, callId: event.data.callId, turn: event.data.turn, step: event.data.step, name: event.data.name, args }
        calls.set(record.callId, record)
        out.push(record)
      } else if (event.type === 'tool/result') {
        const message = event.data?.message
        const record = calls.get(message?.toolCallId)
        if (record) {
          record.resultSeq = event.seq
          record.isError = message?.isError === true
          record.resultText = textOfContent(message?.content)
        }
      }
    }
    return out
  }
  async function promptRoot(client, sessionId, text) {
    const requestId = randomUUID()
    const raw = await client.rpcRaw('session/prompt', {
      request: { requestId, sessionId, mode: 'queue', content: [{ type: 'text', text }] },
    })
    return { requestId, raw }
  }
  async function promptChild(client, childSessionId, text, delivery = 'queue') {
    const requestId = randomUUID()
    const raw = await client.rpcRaw('subagents/prompt', {
      request: { requestId, childSessionId, delivery, content: [{ type: 'text', text }] },
    })
    return { requestId, raw }
  }
  async function readProjection(client, sessionId) {
    const raw = await client.rpcRaw('session/projections', { request: { sessionId } })
    if (!raw.ok) throw new Error('session/projections failed: ' + short(raw.error))
    return raw.value
  }
  async function waitIdle(client, sessionId, timeout = 30_000) {
    return await waitFor(async () => {
      const raw = await client.rpcRaw('session/state', { request: { sessionId } })
      if (!raw.ok) return null
      return raw.value?.running === false ? raw.value : null
    }, { timeout, label: `idle(${sessionId.slice(0, 8)})` })
  }
  function turnStarts(client, sessionId) {
    return sessionEvents(client, sessionId, 'turn/start').map((event) => event.data?.turn ?? event.data)
  }
  function turnEnds(client, sessionId) {
    return sessionEvents(client, sessionId, 'turn/end').map((event) => ({ turn: event.data?.turn, reason: event.data?.reason }))
  }
  async function childPage(client, parentSessionId, childSessionId, maxMessages = 200) {
    return await client.rpc('session/page', {
      request: {
        address: { kind: 'subagent', parentSessionId, childSessionId, mode: 'continuable' },
        maxMessages,
      },
    })
  }

  try {
    // =====================================================================
    // Generation 1: stock standard preset + real Agent Teams defaults
    // =====================================================================
    active = await launch(1, [patchFile])
    const gen1 = active
    facts.host = { version: gen1.host.version, generation: 1 }
    const pkgVersions = {}
    for (const name of ['dsh', 'dsh-base', 'dsh-agent-team', 'dsh-tool-agent-team', 'dsh-subagent', 'dsh-tool-subagent', 'dsh-tool-subagent-control', 'dsh-client-ui-agent-team', 'dsh-agent-preset', 'dsh-agent-preset-registry', 'dsh-api-session-controller', 'dsh-web-app']) {
      pkgVersions[name] = JSON.parse(readFileSync(join(repoRoot, 'node_modules', '@deepseek-ai', name, 'package.json'), 'utf8')).version
    }
    facts.versions = pkgVersions
    check('official Host version is 0.4.0-alpha.2', gen1.host.version === '0.4.0-alpha.2', gen1.host.version)

    // Preset roster/read are available over official RPC in stock Host.
    const rosterBefore = await gen1.rpc('agentPresets/list', {})
    const rosterBeforeFile = await saveRpc('gen1-agentPresets-list-before', rosterBefore)
    const rosterIds = Array.isArray(rosterBefore?.presets) ? rosterBefore.presets.map((entry) => entry.id) : Array.isArray(rosterBefore) ? rosterBefore.map((entry) => entry.id ?? entry.name) : Object.keys(rosterBefore ?? {})
    facts.presetRosterBefore = { shape: Array.isArray(rosterBefore) ? 'array' : typeof rosterBefore, ids: rosterIds, file: rosterBeforeFile }
    check('agentPresets/list returns a roster containing standard', JSON.stringify(rosterBefore).includes('standard'), rosterIds)
    check('fixture role presets are not installed before bundle add', !JSON.stringify(rosterBefore).includes('team05-writer'), rosterIds)
    const readStandard = await gen1.rpc('agentPresets/read', { agentPreset: 'standard' })
    facts.presetReadStandard = { file: await saveRpc('gen1-agentPresets-read-standard', readStandard), keys: Object.keys(readStandard ?? {}) }
    check('agentPresets/read returns standard declaration document', JSON.stringify(readStandard).includes('standard'), Object.keys(readStandard ?? {}))

    const created = await gen1.rpc('session/create', { request: { cwd: workspaceDir } })
    const rootId = created.sessionId
    check('session/create returns standard preset session', typeof rootId === 'string' && created.agentPreset === 'standard', created)
    const selected = await gen1.rpc('session/selectModel', { request: { sessionId: rootId, provider: PROVIDER, model: MODEL } })
    check('fake model route selected via official RPC', selected?.selected?.provider === PROVIDER && selected?.selected?.model === MODEL, selected)
    facts.rootId = rootId

    // ---- R0: before team mode, default off; plain root prompt -------------
    let baselineSeq = latestSeq(gen1, rootId)
    const r0 = await promptRoot(gen1, rootId, 'ROOT_PRE_TEAM: 团队尚未开启，请只回复主会话。')
    check('session/prompt accepted before team mode', r0.raw.ok && r0.raw.value?.accepted === true, r0.raw)
    await waitAssistant(gen1, rootId, 'PROBE_PLAIN_REPLY', { afterSeq: baselineSeq, label: 'R0 plain reply' })
    const preRequest = await waitFor(() => adapterRequests(gen1, rootId).find((req) => (req.incomingText ?? '').includes('ROOT_PRE_TEAM')) ?? null, { label: 'R0 adapter request' })
    const preSnapshot = snapshot(gen1, preRequest)
    const preToolNames = preSnapshot.tools.map((tool) => tool.name)
    check('stock host before enabling Team has no team_task_* tools', !preToolNames.some((name) => name.startsWith('team_task_')), preToolNames.filter((name) => name.startsWith('team_task_')))
    check('stock host before enabling Team already has subagent/messaging tools', ['subagent', 'subagent_fork', 'send_message', 'list_agents'].every((name) => preToolNames.includes(name)), preToolNames.filter((name) => ['subagent', 'subagent_fork', 'send_message', 'list_agents'].includes(name)))
    const preTeamPolicy = preSnapshot.messages.some((message) => textOfContent(message.content).includes('Agent Teams is available in this session.'))
    facts.preTeam = { toolNames: preToolNames, teamPolicyInPrompt: preTeamPolicy, requestIndex: preRequest.index }
    check('team:policy guidance absent before Team mode enabled', preTeamPolicy === false, preTeamPolicy)

    // ---- Enable Team mode through the official Remote ---------------------
    const enableRaw = await gen1.rpcRaw('agentTeams/setEnabled', { agentId: rootId, enabled: true })
    check('agentTeams/setEnabled official Remote accepts root session id', enableRaw.ok === true, enableRaw.error)
    const projEnabled = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const values = projection.values ?? {}
      return values.agentTeam?.enabled === true ? projection : null
    }, { label: 'agentTeam projection enabled' })
    const enabledFile = await saveRpc('gen1-projection-enabled', projEnabled)
    check('agentTeam projection reports enabled=true and empty task board', projEnabled.values.agentTeam.enabled === true && Array.isArray(projEnabled.values.agentTeam.tasks) && projEnabled.values.agentTeam.tasks.length === 0, projEnabled.values.agentTeam)
    const modeEvents = sessionEvents(gen1, rootId, 'team/mode')
    check('team/mode durable session event appended to root log', modeEvents.length === 1 && modeEvents[0].data.enabled === true, modeEvents.map((event) => event.data))
    facts.teamProjectionEnabledFile = enabledFile

    // ---- R1: spawn member A through real subagent tool ---------------------
    const rootTurnA = turnStarts(gen1, rootId).length
    let seqBefore = latestSeq(gen1, rootId)
    const r1 = await promptRoot(gen1, rootId, 'ROOT_SPAWN_A: 请通过官方 subagent 工具启动成员 member-a。')
    check('root spawn A prompt accepted', r1.raw.ok && r1.raw.value?.accepted === true, r1.raw)
    const r1Request = await waitFor(() => adapterRequests(gen1, rootId).find((req) => req.trigger === 'ROOT_SPAWN_A') ?? null, { label: 'R1 root adapter request' })
    const r1Snapshot = snapshot(gen1, r1Request)
    const r1ToolNames = r1Request.toolNames
    await waitAssistant(gen1, rootId, 'ROOT_SPAWNED_A:', { afterSeq: seqBefore, label: 'ROOT_SPAWNED_A' })
    const catalogWithA = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const catalog = projection.values?.subagentCatalog ?? []
      return catalog.some((entry) => entry.name === 'member-a') ? catalog : null
    }, { label: 'subagentCatalog member-a' })
    const memberA = catalogWithA.find((entry) => entry.name === 'member-a')
    const aId = memberA.id
    facts.memberA = memberA
    await waitAssistant(gen1, aId, 'A_READY_ACK', { label: 'A_READY_ACK' })
    await waitIdle(gen1, aId)
    check('enabling Team added four team_task_* tools to next root request', ['team_task_create', 'team_task_get', 'team_task_list', 'team_task_update'].every((name) => r1ToolNames.includes(name)), r1ToolNames.filter((name) => name.startsWith('team_task_')))
    const r1SystemText = r1Snapshot.messages.map((message) => textOfContent(message.content)).join('\n')
    check('team:policy guidance present in root prompt after enable', r1SystemText.includes('Agent Teams is available in this session.'), { requestIndex: r1Request.index })
    const subagentTool = r1Snapshot.tools.find((tool) => tool.name === 'subagent')
    facts.stockSubagentToolSchema = { properties: Object.keys(subagentTool?.parameters?.properties ?? {}), snapshot: `gen1/${r1Request.snapshotFile}` }
    check('stock standard subagent tool schema has no agent_preset field', subagentTool !== undefined && !Object.hasOwn(subagentTool.parameters?.properties ?? {}, 'agent_preset'), Object.keys(subagentTool?.parameters?.properties ?? {}))
    check('member-a is a continuable catalog child with its own session id', memberA.mode === 'continuable' && memberA.label === 'Writer member A' && typeof aId === 'string' && aId !== rootId, memberA)

    // ---- R2: spawn member B -------------------------------------------------
    seqBefore = latestSeq(gen1, rootId)
    const r2 = await promptRoot(gen1, rootId, 'ROOT_SPAWN_B: 请通过官方 subagent 工具启动成员 member-b。')
    check('root spawn B prompt accepted', r2.raw.ok && r2.raw.value?.accepted === true, r2.raw)
    await waitAssistant(gen1, rootId, 'ROOT_SPAWNED_B:', { afterSeq: seqBefore, label: 'ROOT_SPAWNED_B' })
    const catalogWithB = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const catalog = projection.values?.subagentCatalog ?? []
      return catalog.some((entry) => entry.name === 'member-b') ? catalog : null
    }, { label: 'subagentCatalog member-b' })
    const memberB = catalogWithB.find((entry) => entry.name === 'member-b')
    const bId = memberB.id
    facts.memberB = memberB
    await waitAssistant(gen1, bId, 'B_READY_ACK', { label: 'B_READY_ACK' })
    await waitIdle(gen1, bId)
    check('main session and A/B are distinct addressable session ids', new Set([rootId, aId, bId]).size === 3, { rootId, aId, bId })
    const catalogFile = await saveRpc('gen1-subagentCatalog', (await readProjection(gen1, rootId)).values)
    facts.catalogFile = catalogFile

    // ---- Duplicate name is rejected, no third child ------------------------
    const catalogCountBeforeDup = (await readProjection(gen1, rootId)).values.subagentCatalog.length
    seqBefore = latestSeq(gen1, rootId)
    const dup = await promptRoot(gen1, rootId, 'ROOT_SPAWN_DUP: 请尝试再用同名 member-a 启动一个子代理。')
    check('duplicate-name attempt accepted for model step', dup.raw.ok && dup.raw.value?.accepted === true, dup.raw)
    await waitAssistant(gen1, rootId, 'ROOT_DUP_ATTEMPT_DONE:', { afterSeq: seqBefore, label: 'ROOT_DUP_ATTEMPT_DONE' })
    const dupCall = await waitFor(() => toolRecords(gen1, rootId).find((record) => record.name === 'subagent' && record.args?.name === 'member-a' && record.args?.description === 'Duplicate name attempt') ?? null, { label: 'duplicate subagent tool record' })
    check('duplicate child name is rejected as an errored tool result', dupCall.isError === true && /DUPLICATE_AGENT_NAME|already|unique|reserved|held/i.test(dupCall.resultText ?? ''), { isError: dupCall.isError, resultText: dupCall.resultText })
    const catalogCountAfterDup = (await readProjection(gen1, rootId)).values.subagentCatalog.length
    check('duplicate-name rejection created no third child session', catalogCountAfterDup === catalogCountBeforeDup && catalogCountAfterDup === 2, { catalogCountBeforeDup, catalogCountAfterDup })
    facts.duplicateName = { isError: dupCall.isError, resultText: dupCall.resultText, catalogCountBeforeDup, catalogCountAfterDup }

    // ---- Ghost target through real send_message tool ----------------------
    seqBefore = latestSeq(gen1, rootId)
    const ghostTool = await promptRoot(gen1, rootId, 'ROOT_SEND_GHOST: 请尝试用 send_message 给不存在的 ghost-member 发消息。')
    check('ghost send attempt accepted for model step', ghostTool.raw.ok && ghostTool.raw.value?.accepted === true, ghostTool.raw)
    await waitAssistant(gen1, rootId, 'ROOT_GHOST_ATTEMPT_DONE:', { afterSeq: seqBefore, label: 'ROOT_GHOST_ATTEMPT_DONE' })
    const ghostCall = await waitFor(() => toolRecords(gen1, rootId).find((record) => record.name === 'send_message' && record.args?.agent === 'ghost-member') ?? null, { label: 'ghost send_message tool record' })
    check('send_message to unknown member fails as errored tool result', ghostCall.isError === true, { isError: ghostCall.isError, resultText: ghostCall.resultText })
    facts.ghostTool = { isError: ghostCall.isError, resultText: ghostCall.resultText }

    // ---- R3: create one shared task ---------------------------------------
    seqBefore = latestSeq(gen1, rootId)
    const r3 = await promptRoot(gen1, rootId, 'ROOT_TASK_CREATE: 请创建一个共享任务并读取任务板。')
    check('root task-create prompt accepted', r3.raw.ok && r3.raw.value?.accepted === true, r3.raw)
    await waitAssistant(gen1, rootId, 'ROOT_TASK_CREATED:', { afterSeq: seqBefore, label: 'ROOT_TASK_CREATED' })
    const createdProjection = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const tasks = projection.values?.agentTeam?.tasks ?? []
      return tasks.length === 1 ? projection : null
    }, { label: 'agentTeam task-1 created' })
    const createdTask = createdProjection.values.agentTeam.tasks[0]
    check('shared task created as task-1 revision 1 pending unowned', createdTask.id === 'task-1' && createdTask.revision === 1 && createdTask.status === 'pending' && createdTask.ownerId === undefined && createdTask.ready === true, createdTask)
    check('shared task records advisory write scope and synthetic subject', createdTask.subject.includes('TEAM05') && JSON.stringify(createdTask.writeScopes) === JSON.stringify(['deliverables/team05']), { subject: createdTask.subject, writeScopes: createdTask.writeScopes })
    facts.taskCreated = createdTask

    // ---- R4: assign A, A claims/works/completes and hands off to B --------
    seqBefore = latestSeq(gen1, rootId)
    const r4 = await promptRoot(gen1, rootId, 'ROOT_ASSIGN_A: 请把 task-1 指派给 member-a 并定向通知。')
    check('root assign-A prompt accepted', r4.raw.ok && r4.raw.value?.accepted === true, r4.raw)
    await waitAssistant(gen1, rootId, 'ROOT_ASSIGNED_A:', { afterSeq: seqBefore, label: 'ROOT_ASSIGNED_A' })
    await waitAssistant(gen1, aId, 'A_DONE:', { label: 'A_DONE' })
    await waitAssistant(gen1, bId, 'B_HANDOFF_ACK:', { label: 'B_HANDOFF_ACK' })
    await waitIdle(gen1, aId)
    await waitIdle(gen1, bId)
    const afterA = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const task = projection.values?.agentTeam?.tasks?.[0]
      return task && task.revision === 4 ? projection : null
    }, { label: 'task-1 revision 4 after A' })
    await saveRpc('gen1-projection-after-A', afterA)
    const taskAfterA = afterA.values.agentTeam.tasks[0]
    check('A work committed task-1 revision 4 completed with owner member-a and result reference', taskAfterA.id === 'task-1' && taskAfterA.revision === 4 && taskAfterA.status === 'completed' && taskAfterA.ownerId === aId && taskAfterA.ownerName === 'member-a' && taskAfterA.description.includes('A_HANDOFF_TOKEN') && taskAfterA.description.includes('deliverables/team05/draft.md'), taskAfterA)
    const aTools = toolRecords(gen1, aId)
    const aEdit = aTools.find((record) => record.name === 'team_task_update' && record.args?.action === 'edit')
    const aComplete = aTools.find((record) => record.name === 'team_task_update' && record.args?.action === 'complete')
    const aHandoff = aTools.find((record) => record.name === 'send_message' && record.args?.agent === 'member-b')
    check('A tool chain get → edit rev3 → complete rev4 → send_message all succeeded', aTools.some((record) => record.name === 'team_task_get' && !record.isError) && aEdit && !aEdit.isError && aComplete && !aComplete.isError && aHandoff && !aHandoff.isError, { get: aTools.some((record) => record.name === 'team_task_get' && !record.isError), edit: aEdit && { isError: aEdit.isError, result: short(aEdit.resultText, 200) }, complete: aComplete && { isError: aComplete.isError, result: short(aComplete.resultText, 200) }, handoff: aHandoff && { isError: aHandoff.isError, result: short(aHandoff.resultText, 200) } })
    const bClaimsAfterHandoff = inboxClaims(gen1, bId)
    const bHandoffClaim = bClaimsAfterHandoff.find((claim) => (claim.messageText ?? '').includes('A→B 交接'))
    check('A→B handoff arrived in member-b inbox attributed to member-a', bHandoffClaim !== undefined && bHandoffClaim.messageSource?.kind === 'agent-message' && bHandoffClaim.messageSource?.senderSessionId === aId, bHandoffClaim?.messageSource)
    check('A→B handoff was not copied into member-a or root inbox as an agent-message', !inboxClaims(gen1, aId).some((claim) => (claim.messageText ?? '').includes('A→B 交接') && claim.messageSource?.kind === 'agent-message') && !inboxClaims(gen1, rootId).some((claim) => (claim.messageText ?? '').includes('A→B 交接') && claim.messageSource?.kind === 'agent-message'), { aCount: inboxClaims(gen1, aId).length, rootAgentMessages: inboxClaims(gen1, rootId).filter((claim) => claim.messageSource?.kind === 'agent-message').map((claim) => short(claim.messageText, 80)) })
    const bSnapshotRequest = adapterRequests(gen1, bId).find((req) => req.trigger === 'A→B 交接')
    const bSnapshot = bSnapshotRequest ? snapshot(gen1, bSnapshotRequest) : null
    const bIncomingJoined = bSnapshot ? bSnapshot.messages.filter((message) => message.role === 'user').map((message) => textOfContent(message.content)).join('\n') : ''
    check('member-b model history received sender attribution "Agent member-a sent a message:"', bIncomingJoined.includes('Agent member-a sent a message:') && bIncomingJoined.includes('A→B 交接') && bIncomingJoined.includes('A_HANDOFF_TOKEN'), bSnapshotRequest ? bSnapshotRequest.snapshotFile : null)
    const bUnauthorized = toolRecords(gen1, bId).find((record) => record.name === 'team_task_update' && record.args?.action === 'edit' && record.args?.expected_revision === 4)
    check('non-owner member-b task edit is rejected as unauthorized', bUnauthorized !== undefined && bUnauthorized.isError === true, { isError: bUnauthorized?.isError, resultText: bUnauthorized?.resultText })
    facts.handoff = { bHandoffClaimSource: bHandoffClaim?.messageSource, bUnauthorized: { isError: bUnauthorized?.isError, resultText: bUnauthorized?.resultText } }

    // ---- R5: lead reopens and reassigns same task to B; B reviews/completes/returns ----
    seqBefore = latestSeq(gen1, rootId)
    const r5 = await promptRoot(gen1, rootId, 'ROOT_REASSIGN_B: A 已交付初稿；请把 task-1 重开并转交 member-b 复核。')
    check('root reassign-B prompt accepted', r5.raw.ok && r5.raw.value?.accepted === true, r5.raw)
    await waitAssistant(gen1, rootId, 'ROOT_REASSIGNED_B:', { afterSeq: seqBefore, label: 'ROOT_REASSIGNED_B' })
    await waitAssistant(gen1, bId, 'B_REVIEW_DONE:', { label: 'B_REVIEW_DONE' })
    const finalAck = await waitAssistant(gen1, rootId, 'ROOT_FINAL_ACK:', { afterSeq: seqBefore, label: 'ROOT_FINAL_ACK' })
    check('root received B→lead return message as an agent-message and produced final ack', finalAck !== undefined, short(textOfContent(finalAck.data?.message?.content), 160))
    await waitIdle(gen1, aId)
    await waitIdle(gen1, bId)
    const finalProjection = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const task = projection.values?.agentTeam?.tasks?.[0]
      return task && task.revision === 8 ? projection : null
    }, { label: 'task-1 revision 8 final' })
    await saveRpc('gen1-projection-final', finalProjection)
    const finalTask = finalProjection.values.agentTeam.tasks[0]
    check('one shared task ends revision 8 completed with owner member-b and both result references', finalTask.id === 'task-1' && finalTask.revision === 8 && finalTask.status === 'completed' && finalTask.ownerId === bId && finalTask.ownerName === 'member-b' && finalTask.description.includes('A_HANDOFF_TOKEN') && finalTask.description.includes('B_REVIEW_TOKEN') && finalTask.description.includes('deliverables/team05/review.md'), finalTask)
    const taskHistory = sessionEvents(gen1, rootId, 'team/task').map((event) => ({ seq: event.seq, ...event.data.task }))
    facts.taskHistory = taskHistory.map((task) => ({ id: task.id, revision: task.revision, status: task.status, ownerId: task.ownerId ?? null, ownerName: task.ownerName ?? null, hasA: (task.description ?? '').includes('A_HANDOFF_TOKEN'), hasB: (task.description ?? '').includes('B_REVIEW_TOKEN') }))
    const revisionSummary = facts.taskHistory.map((task) => `${task.revision}:${task.status}:${task.ownerName ?? 'none'}`)
    check('durable team/task log transitions are 1 pending → 2,3 in_progress A → 4 completed A → 5 pending → 6,7 in_progress B → 8 completed B', JSON.stringify(revisionSummary) === JSON.stringify(['1:pending:none', '2:in_progress:member-a', '3:in_progress:member-a', '4:completed:member-a', '5:pending:none', '6:in_progress:member-b', '7:in_progress:member-b', '8:completed:member-b']), revisionSummary)
    const bReturnClaim = inboxClaims(gen1, rootId).find((claim) => (claim.messageText ?? '').includes('B→lead 回传'))
    check('B→lead return message reached root inbox attributed to member-b', bReturnClaim !== undefined && bReturnClaim.messageSource?.kind === 'agent-message' && bReturnClaim.messageSource?.senderSessionId === bId, bReturnClaim?.messageSource)
    const bReviewClaims = inboxClaims(gen1, bId).filter((claim) => (claim.messageText ?? '').includes('B_REVIEW_REQUEST'))
    check('B received the lead-directed review request in its own inbox', bReviewClaims.length === 1 && bReviewClaims[0].messageSource?.senderSessionId === rootId, bReviewClaims.map((claim) => claim.messageSource))
    const aInboxAfter = inboxClaims(gen1, aId).filter((claim) => (claim.messageText ?? '').includes('B_REVIEW_REQUEST'))
    check('B_REVIEW_REQUEST did not reach member-a inbox', aInboxAfter.length === 0, aInboxAfter.length)
    facts.reviewReturn = { bReturnSource: bReturnClaim?.messageSource }

    // ---- Lead send_message follow-up to B: same session continues ---------
    const bTurnsBeforeFollow = turnStarts(gen1, bId).length
    seqBefore = latestSeq(gen1, rootId)
    const r6 = await promptRoot(gen1, rootId, 'ROOT_FOLLOWUP_B: 请继续追问 member-b 一次。')
    check('root follow-up prompt accepted', r6.raw.ok && r6.raw.value?.accepted === true, r6.raw)
    await waitAssistant(gen1, rootId, 'ROOT_FOLLOWUP_SENT:', { afterSeq: seqBefore, label: 'ROOT_FOLLOWUP_SENT' })
    await waitAssistant(gen1, bId, 'B_FOLLOWUP_ACK:', { label: 'B_FOLLOWUP_ACK' })
    await waitIdle(gen1, bId)
    const bFollowRequest = adapterRequests(gen1, bId).find((req) => req.trigger === 'B_FOLLOWUP')
    const bFollowSnapshot = bFollowRequest ? snapshot(gen1, bFollowRequest) : null
    check('follow-up to member-b reused the same childSessionId and retained earlier B_REVIEW_TOKEN history', bFollowRequest?.sessionId === bId && turnStarts(gen1, bId).length === bTurnsBeforeFollow + 1 && JSON.stringify(bFollowSnapshot?.messages ?? []).includes('B_REVIEW_TOKEN'), { sessionId: bFollowRequest?.sessionId, turnsBefore: bTurnsBeforeFollow, turnsAfter: turnStarts(gen1, bId).length, snapshot: bFollowRequest ? `gen1/${bFollowRequest.snapshotFile}` : null })
    facts.followupB = { before: bTurnsBeforeFollow, after: turnStarts(gen1, bId).length, requestIndex: bFollowRequest?.index }

    // ---- Direct browser member prompt via subagents/prompt ----------------
    const aClaimsBeforeDirect = inboxClaims(gen1, aId).length
    const aSeqBefore = latestSeq(gen1, aId)
    const directA = await promptChild(gen1, aId, 'A_DIRECT_USER_MSG: 从成员入口直达 member-a 的私有消息 A_PRIVATE_TOKEN_9a3f，请只回复确认。')
    check('subagents/prompt to member-a accepted and returns inbox messageId receipt', directA.raw.ok === true && typeof directA.raw.value?.messageId === 'string', directA.raw)
    await waitAssistant(gen1, aId, 'A_DIRECT_REPLY_ACK', { afterSeq: aSeqBefore, label: 'A_DIRECT_REPLY_ACK' })
    await waitIdle(gen1, aId)
    const aDirectClaim = inboxClaims(gen1, aId).slice(aClaimsBeforeDirect).find((claim) => (claim.messageText ?? '').includes('A_PRIVATE_TOKEN_9a3f'))
    check('member-a inbox retained the direct human prompt with user source', aDirectClaim !== undefined && aDirectClaim.messageSource?.kind === 'user', aDirectClaim?.messageSource)
    check('member-a direct prompt marker never appears in root or member-b histories', !JSON.stringify(entries(gen1).filter((entry) => entry.kind === 'adapter-request' && entry.sessionId !== aId).map((entry) => entry.incomingText)).includes('A_PRIVATE_TOKEN_9a3f') && !inboxClaims(gen1, rootId).some((claim) => (claim.messageText ?? '').includes('A_PRIVATE_TOKEN_9a3f')) && !inboxClaims(gen1, bId).some((claim) => (claim.messageText ?? '').includes('A_PRIVATE_TOKEN_9a3f')), { directReceipt: directA.raw.value, claimSource: aDirectClaim?.messageSource })
    const aClaimsAfterDirect = inboxClaims(gen1, aId).length
    const bSeqBeforeDirect = latestSeq(gen1, bId)
    const directB = await promptChild(gen1, bId, 'B_DIRECT_USER_MSG: 从成员入口直达 member-b 的私有消息 B_PRIVATE_TOKEN_4c7e，请只回复确认。')
    check('subagents/prompt to member-b accepted and returns inbox messageId receipt', directB.raw.ok === true && typeof directB.raw.value?.messageId === 'string', directB.raw)
    await waitAssistant(gen1, bId, 'B_DIRECT_REPLY_ACK', { afterSeq: bSeqBeforeDirect, label: 'B_DIRECT_REPLY_ACK' })
    await waitIdle(gen1, bId)
    const bDirectClaim = inboxClaims(gen1, bId).find((claim) => (claim.messageText ?? '').includes('B_PRIVATE_TOKEN_4c7e'))
    check('member-b direct prompt marker never appears in root or member-a histories', bDirectClaim !== undefined && bDirectClaim.messageSource?.kind === 'user' && !JSON.stringify(entries(gen1).filter((entry) => entry.kind === 'adapter-request' && entry.sessionId !== bId).map((entry) => entry.incomingText)).includes('B_PRIVATE_TOKEN_4c7e') && !inboxClaims(gen1, rootId).some((claim) => (claim.messageText ?? '').includes('B_PRIVATE_TOKEN_4c7e')) && !inboxClaims(gen1, aId).some((claim) => (claim.messageText ?? '').includes('B_PRIVATE_TOKEN_4c7e')) && inboxClaims(gen1, aId).length === aClaimsAfterDirect, { claimSource: bDirectClaim?.messageSource })
    facts.directMemberPrompt = { aReceipt: directA.raw.value, bReceipt: directB.raw.value, aClaimSource: aDirectClaim?.messageSource, bClaimSource: bDirectClaim?.messageSource }

    // Member history is readable through the official subagent Session address.
    const aPage = await childPage(gen1, rootId, aId)
    const aPageFile = await saveRpc('gen1-session-page-member-a', aPage)
    const aPageText = JSON.stringify(aPage)
    check('official session/page with subagent address reads member-a history', Array.isArray(aPage.records) && aPageText.includes('A_DONE') && aPageText.includes('A_PRIVATE_TOKEN_9a3f'), { recordCount: aPage.records?.length, file: aPageFile })
    const bPage = await childPage(gen1, rootId, bId)
    const bPageFile = await saveRpc('gen1-session-page-member-b', bPage)
    check('official session/page with subagent address reads member-b review history', Array.isArray(bPage.records) && JSON.stringify(bPage).includes('B_REVIEW_DONE') && JSON.stringify(bPage).includes('B_REVIEW_TOKEN'), { recordCount: bPage.records?.length, file: bPageFile })
    facts.sessionPages = { a: aPageFile, b: bPageFile }

    // ---- Literal @ in root prompt is not native routing -------------------
    const beforeLiteral = { a: turnStarts(gen1, aId).length, b: turnStarts(gen1, bId).length, aClaims: inboxClaims(gen1, aId).length, bClaims: inboxClaims(gen1, bId).length }
    const literalSeq = latestSeq(gen1, rootId)
    const rootLiteralReqId = randomUUID()
    const literalRaw = await gen1.rpcRaw('session/prompt', { request: { requestId: rootLiteralReqId, sessionId: rootId, mode: 'queue', content: [{ type: 'text', text: 'ROOT_LITERAL_AT: @member-a 请处理（仅验证原生不解析字面量 @）。' }] } })
    check('literal-@ root prompt accepted', literalRaw.ok && literalRaw.value?.accepted === true, literalRaw)
    await waitAssistant(gen1, rootId, 'ROOT_LITERAL_AT_ACK:', { afterSeq: literalSeq, label: 'ROOT_LITERAL_AT_ACK' })
    await sleep(350)
    const literalRootClaim = inboxClaims(gen1, rootId).find((claim) => (claim.messageText ?? '').includes('ROOT_LITERAL_AT'))
    check('literal @member-a text stays in the root session and does not target member-a or member-b', literalRootClaim !== undefined && literalRootClaim.messageSource?.kind === 'user' && turnStarts(gen1, aId).length === beforeLiteral.a && turnStarts(gen1, bId).length === beforeLiteral.b && inboxClaims(gen1, aId).length === beforeLiteral.aClaims && inboxClaims(gen1, bId).length === beforeLiteral.bClaims, { rootSource: literalRootClaim?.messageSource, beforeLiteral })
    facts.literalAt = { rootSource: literalRootClaim?.messageSource, beforeLiteral }

    // ---- No-@ root prompt after members stay idle --------------------------
    const beforeNoAt = { a: turnStarts(gen1, aId).length, b: turnStarts(gen1, bId).length, aClaims: inboxClaims(gen1, aId).length, bClaims: inboxClaims(gen1, bId).length, rootSeq: latestSeq(gen1, rootId) }
    const noAt = await promptRoot(gen1, rootId, 'ROOT_NO_AT_AFTER_MEMBERS: 群内未 @ 时仅主会话回复 NO_AT_ROOT_REPLY。')
    check('no-@ root prompt accepted', noAt.raw.ok && noAt.raw.value?.accepted === true, noAt.raw)
    const noAtRequest = await waitFor(() => adapterRequests(gen1, rootId).find((req) => (req.incomingText ?? '').includes('ROOT_NO_AT_AFTER_MEMBERS')) ?? null, { label: 'no-at root adapter request' })
    await waitAssistant(gen1, rootId, 'PROBE_PLAIN_REPLY', { afterSeq: beforeNoAt.rootSeq, label: 'no-at root reply' })
    await sleep(350)
    const noAtRootClaim = inboxClaims(gen1, rootId).find((claim) => (claim.messageText ?? '').includes('ROOT_NO_AT_AFTER_MEMBERS'))
    check('no-@ root prompt claimed only by root; A and B received no input or turn', noAtRootClaim !== undefined && noAtRootClaim.messageSource?.kind === 'user' && noAtRootClaim.messageSource?.rpcId === noAt.requestId && turnStarts(gen1, aId).length === beforeNoAt.a && turnStarts(gen1, bId).length === beforeNoAt.b && inboxClaims(gen1, aId).length === beforeNoAt.aClaims && inboxClaims(gen1, bId).length === beforeNoAt.bClaims && noAtRequest.sessionId === rootId, { rootSource: noAtRootClaim?.messageSource, beforeNoAt, noAtRequest: { index: noAtRequest.index, sessionId: noAtRequest.sessionId } })
    facts.noAtRoot = { requestIndex: noAtRequest.index, rootSource: noAtRootClaim?.messageSource }

    // ---- A busy while B receives a directed message: A is not restarted ---
    const beforeBusy = {
      aStarts: turnStarts(gen1, aId).length,
      aEnds: turnEnds(gen1, aId).length,
      bStarts: turnStarts(gen1, bId).length,
      aActivationStarts: entries(gen1).filter((entry) => entry.kind === 'subagent-event' && entry.eventType === 'subagent/start' && entry.id === aId).length,
    }
    await gen1.setControl({ releaseA: false })
    const hold = await promptChild(gen1, aId, 'A_HOLD_GATE: 这是保持 member-a 处理中的定向消息，等待测试释放。')
    check('subagents/prompt hold message to A accepted', hold.raw.ok === true && typeof hold.raw.value?.messageId === 'string', hold.raw)
    await waitFor(() => adapterRequests(gen1, aId).find((req) => req.trigger === 'A_HOLD_GATE') ?? null, { label: 'A hold adapter request' })
    const aOpenTurn = await waitFor(() => {
      if (turnStarts(gen1, aId).length !== beforeBusy.aStarts + 1) return null
      return { turn: turnStarts(gen1, aId)[turnStarts(gen1, aId).length - 1] }
    }, { label: 'A hold turn start' })
    const aActivationStartsWhileHeld = entries(gen1).filter((entry) => entry.kind === 'subagent-event' && entry.eventType === 'subagent/start' && entry.id === aId).length
    const aStateBusy1 = await gen1.rpcRaw('session/state', { request: { sessionId: aId } })
    check('member-a is running while its hold turn is open', aStateBusy1.ok === true && aStateBusy1.value?.running === true, aStateBusy1)
    check('member-a hold turn has not ended before B is messaged', turnEnds(gen1, aId).length === beforeBusy.aEnds, turnEnds(gen1, aId).slice(-2))

    const bSeqBeforeBusy = latestSeq(gen1, bId)
    const duringBusy = await promptChild(gen1, bId, 'B_BUSY_TIME: member-a 忙碌时发给 member-b 的定向消息，请独立回复。')
    check('directed subagents/prompt to B while A is busy accepted', duringBusy.raw.ok === true && typeof duringBusy.raw.value?.messageId === 'string', duringBusy.raw)
    await waitAssistant(gen1, bId, 'B_BUSY_TIME_ACK', { afterSeq: bSeqBeforeBusy, label: 'B_BUSY_TIME_ACK' })
    await waitIdle(gen1, bId)
    const aStateBusy2 = await gen1.rpcRaw('session/state', { request: { sessionId: aId } })
    const aTriggersDuringBusy = adapterRequests(gen1, aId).filter((req) => req.trigger === 'A_HOLD_GATE')
    const busyEvidence = {
      aOpenTurn,
      aStateStillRunning: aStateBusy2.ok && aStateBusy2.value?.running === true,
      aStarts: turnStarts(gen1, aId).length,
      aEnds: turnEnds(gen1, aId).length,
      bStarts: turnStarts(gen1, bId).length,
      aHoldAdapterRequests: aTriggersDuringBusy.length,
      aActivationStarts: entries(gen1).filter((entry) => entry.kind === 'subagent-event' && entry.eventType === 'subagent/start' && entry.id === aId).length,
    }
    facts.aBusyWhileBHandled = busyEvidence
    check('while A stayed busy, B answered its directed message in a new turn', turnStarts(gen1, bId).length === beforeBusy.bStarts + 1 && adapterRequests(gen1, bId).some((req) => req.trigger === 'B_BUSY_TIME') && busyEvidence.aStateStillRunning, busyEvidence)
    check('A remained in the exact same single turn with no restart and no B message', turnStarts(gen1, aId).length === beforeBusy.aStarts + 1 && turnEnds(gen1, aId).length === beforeBusy.aEnds && busyEvidence.aStarts === beforeBusy.aStarts + 1 && aTriggersDuringBusy.length === 1 && busyEvidence.aActivationStarts === aActivationStartsWhileHeld && !adapterRequests(gen1, aId).some((req) => (req.incomingText ?? '').includes('B_BUSY_TIME')) && !sessionEvents(gen1, aId, 'user/message').some((event) => JSON.stringify(event.data).includes('B_BUSY_TIME')), { ...busyEvidence, aActivationStartsWhileHeld })
    check('B history did not receive A hold input', !adapterRequests(gen1, bId).some((req) => (req.incomingText ?? '').includes('A_HOLD_GATE')))

    // Release A: same turn completes normally, no duplicate/restarted turn.
    await gen1.setControl({ releaseA: true })
    await waitAssistant(gen1, aId, 'A_HOLD_RELEASED_ACK', { label: 'A_HOLD_RELEASED_ACK' })
    await waitIdle(gen1, aId)
    const busyEnds = turnEnds(gen1, aId)
    const lastAEnd = busyEnds[busyEnds.length - 1]
    check('released A completed its original turn without a restart', turnStarts(gen1, aId).length === beforeBusy.aStarts + 1 && busyEnds.length === beforeBusy.aEnds + 1 && lastAEnd?.reason?.kind === 'completed' && adapterRequests(gen1, aId).filter((req) => req.trigger === 'A_HOLD_GATE').length === 1, { aStarts: turnStarts(gen1, aId).length, aEnds: busyEnds.length, lastAEnd })

    // ---- Failure path: synthetic adapter throw on A -----------------------
    const aTurnsBeforeFail = turnStarts(gen1, aId).length
    const aEndsBeforeFail = turnEnds(gen1, aId).length
    const failPrompt = await promptChild(gen1, aId, 'A_FAIL_TEST: 请触发一次合成模型失败，用于观察官方失败事件与所有权行为。')
    check('failure-test subagents/prompt accepted into A inbox', failPrompt.raw.ok === true && typeof failPrompt.raw.value?.messageId === 'string', failPrompt.raw)
    const failEnd = await waitFor(() => {
      const ends = turnEnds(gen1, aId)
      return ends.length > aEndsBeforeFail ? ends[ends.length - 1] : null
    }, { timeout: 30_000, label: 'A failed turn end' })
    const failErrorEvent = entries(gen1).find((entry) => entry.kind === 'agent-event' && entry.eventType === 'agent/error' && entry.sessionId === aId)
    facts.failure = { turnStarts: turnStarts(gen1, aId).length - aTurnsBeforeFail, turnEnd: failEnd, errorEvent: failErrorEvent ? { turn: failErrorEvent.turn, error: short(failErrorEvent.error, 240) } : null }
    check('forced fake-model throw produces a real errored turn/end on A', failEnd?.reason?.kind === 'error' && turnStarts(gen1, aId).length === aTurnsBeforeFail + 1, { failEnd, failErrorEvent: failErrorEvent ? short(failErrorEvent.error, 160) : null })
    const recoverSeq = latestSeq(gen1, aId)
    const recover = await promptChild(gen1, aId, 'A_AFTER_FAIL: 失败后继续同一 member-a 会话。')
    check('post-failure prompt accepted on same A session', recover.raw.ok === true && typeof recover.raw.value?.messageId === 'string', recover.raw)
    await waitAssistant(gen1, aId, 'A_AFTER_FAIL_ACK', { afterSeq: recoverSeq, label: 'A_AFTER_FAIL_ACK' })
    await waitIdle(gen1, aId)
    check('A continued successfully in the same session after failure', adapterRequests(gen1, aId).some((req) => req.trigger === 'A_AFTER_FAIL' && req.sessionId === aId))
    facts.failureRecovery = { triggerRequests: adapterRequests(gen1, aId).filter((req) => req.trigger === 'A_AFTER_FAIL').length }

    // ---- Unknown child target via browser Remote --------------------------
    const ghostPrompt = await promptChild(gen1, randomUUID(), 'GHOST_REMOTE: 目标不存在。')
    facts.ghostRemotePrompt = ghostPrompt.raw
    check('subagents/prompt to unknown childSessionId fails explicitly, not accepted or rerouted', ghostPrompt.raw.ok === false, ghostPrompt.raw)

    const summaryGen1 = {
      modeEvents: modeEvents.map((event) => event.data),
      taskHistory: facts.taskHistory,
      rootId,
      aId,
      bId,
      catalog: catalogWithB,
    }
    await writeFile(join(verifyRun, 'gen1-summary.json'), JSON.stringify(summaryGen1, null, 2))

    // =====================================================================
    // Install synthetic preset-declaration bundle through official CLI
    // =====================================================================
    await gen1.stop()
    active = null
    await sleep(400)
    const add = runPluginCli(['add', presetBundleDir], dshHome, workspaceDir)
    facts.presetBundleInstall = { status: add.status, stdoutTail: String(add.stdout ?? '').slice(-400), stderrTail: String(add.stderr ?? '').slice(-400) }
    check('official dsh plugin add installs synthetic preset bundle into temp profile', add.status === 0, facts.presetBundleInstall)
    if (existsSync(join(dshHome, 'profiles', 'web', 'package.json'))) {
      const profilePkg = JSON.parse(await readFile(join(dshHome, 'profiles', 'web', 'package.json'), 'utf8'))
      await writeFile(join(verifyRun, 'temp-profile-package.json'), JSON.stringify(profilePkg, null, 2))
      facts.presetBundleInstall.profileBundles = profilePkg.dsh?.profile?.bundles ?? null
      facts.presetBundleInstall.dependencies = Object.keys(profilePkg.dependencies ?? {})
    }

    // =====================================================================
    // Generation 2: same temp DSH_HOME restarts; preset registry + cold resume
    // =====================================================================
    active = await launch(2, [patchFile])
    const gen2 = active
    const roster2 = await gen2.rpc('agentPresets/list', {})
    const roster2File = await saveRpc('gen2-agentPresets-list', roster2)
    const roster2Text = JSON.stringify(roster2)
    check('after restart the official roster lists fixture role presets from installed bundle', ['team05-writer', 'team05-reviewer', 'team05-lead'].every((id) => roster2Text.includes(id)), { file: roster2File, tail: short(roster2, 600) })
    const readWriter = await gen2.rpc('agentPresets/read', { agentPreset: 'team05-writer' })
    const readWriterFile = await saveRpc('gen2-agentPresets-read-writer', readWriter)
    check('agentPresets/read returns persisted synthetic role declaration', JSON.stringify(readWriter).includes('TEAM05_ROLE_PERSONA_WRITER_V1'), { file: readWriterFile, keys: Object.keys(readWriter ?? {}) })
    facts.presetsGen2 = { rosterFile: roster2File, writerReadFile: readWriterFile }

    // Cold direct prompt before any live root revives: record official behavior.
    const coldDirectBeforeRoot = await promptChild(gen2, aId, 'A_AFTER_RESTART: 重启后在没有活根时先尝试直达。')
    facts.coldPromptWithoutLiveRoot = coldDirectBeforeRoot.raw
    note('cold subagents/prompt before a live root is activated', coldDirectBeforeRoot.raw)
    check('subagents/prompt to a cold child before any live root fails explicitly with a coded error', coldDirectBeforeRoot.raw.ok === false && typeof coldDirectBeforeRoot.raw.error?.code === 'string', coldDirectBeforeRoot.raw)

    // Revive persisted root through its ordinary prompt RPC; task board persists.
    const rootSeq2 = latestSeq(gen2, rootId)
    const revive = await promptRoot(gen2, rootId, 'ROOT_AFTER_RESTART: 重启后恢复主会话，读取共享任务板。')
    check('persisted root session accepts a new prompt after Host restart', revive.raw.ok && revive.raw.value?.accepted === true, revive.raw)
    await waitAssistant(gen2, rootId, 'ROOT_AFTER_RESTART_ACK:', { afterSeq: rootSeq2, label: 'ROOT_AFTER_RESTART_ACK' })
    const proj2 = await waitFor(async () => {
      const projection = await readProjection(gen2, rootId)
      return projection.values?.agentTeam?.enabled === true ? projection : null
    }, { label: 'gen2 persisted agentTeam projection' })
    const proj2File = await saveRpc('gen2-projection-after-restart', proj2)
    const persistedTask = proj2.values.agentTeam.tasks[0]
    check('team mode and completed task-1 persist across Host restart', persistedTask?.id === 'task-1' && persistedTask.revision === 8 && persistedTask.status === 'completed' && persistedTask.ownerId === bId && persistedTask.description.includes('B_REVIEW_TOKEN'), { task: persistedTask, file: proj2File })
    facts.gen2ProjectionFile = proj2File

    // Cold-resume persisted member A through the official direct member RPC.
    const aSeq2 = latestSeq(gen2, aId)
    const coldA = await promptChild(gen2, aId, 'A_AFTER_RESTART: 重启后继续 member-a 同一会话。')
    check('after root revival, subagents/prompt cold-resumes member-a', coldA.raw.ok === true && typeof coldA.raw.value?.messageId === 'string', coldA.raw)
    await waitAssistant(gen2, aId, 'A_AFTER_RESTART_ACK:', { afterSeq: aSeq2, label: 'A_AFTER_RESTART_ACK' })
    await waitIdle(gen2, aId)
    const aColdRequest = adapterRequests(gen2, aId).find((req) => req.trigger === 'A_AFTER_RESTART')
    check('cold-resumed member-a kept same childSessionId', aColdRequest?.sessionId === aId, { request: aColdRequest?.index, sessionId: aColdRequest?.sessionId })
    const aPage2 = await childPage(gen2, rootId, aId)
    const aPage2File = await saveRpc('gen2-session-page-member-a', aPage2)
    const aPage2Text = JSON.stringify(aPage2)
    check('session/page on cold-resumed member-a shows persistent history plus new turn', aPage2Text.includes('A_AFTER_RESTART_ACK') && (aPage2Text.includes('A_DONE') || aPage2Text.includes('A_PRIVATE_TOKEN_9a3f')), { recordCount: aPage2.records?.length, file: aPage2File })
    const composedA = await gen2.rpcRaw('agentPresets/composed', { agentId: aId })
    facts.coldResumeA = { receipt: coldA.raw.value, requestIndex: aColdRequest?.index, pageFile: aPage2File, composed: composedA }
    const coldACreated = entries(gen2).find((entry) => entry.kind === 'agent-event' && entry.eventType === 'agent/created' && entry.sessionId === aId)
    check('cold-resumed member-a was restored under its saved standard preset', coldACreated?.header?.agentPreset === 'standard', coldACreated?.header ?? null)
    note('agentPresets/composed on a subagent session id', composedA)

    // ---- Role preset dispatch through a parent preset exposing allowedAgentPresets ----
    const createdLead = await gen2.rpc('session/create', { request: { cwd: workspaceDir, agentPreset: 'team05-lead' } })
    const lead2Id = createdLead.sessionId
    check('session/create accepts fixture lead role preset', typeof lead2Id === 'string' && createdLead.agentPreset === 'team05-lead', createdLead)
    const leadComposed = await gen2.rpcRaw('agentPresets/composed', { agentId: lead2Id })
    check('agentPresets/composed reports live lead session composed under team05-lead', leadComposed.ok === true && leadComposed.value === 'team05-lead', leadComposed)
    const sel2 = await gen2.rpc('session/selectModel', { request: { sessionId: lead2Id, provider: PROVIDER, model: MODEL } })
    check('fixture lead role uses fake model route', sel2?.selected?.model === MODEL, sel2)
    const leadSeq = latestSeq(gen2, lead2Id)
    const dispatch = await promptRoot(gen2, lead2Id, 'PRESET_DISPATCH: 请按 team05-writer 岗位预设派发子代理。')
    check('fixture lead dispatch prompt accepted', dispatch.raw.ok && dispatch.raw.value?.accepted === true, dispatch.raw)
    await waitAssistant(gen2, lead2Id, 'PRESET_DISPATCH_DONE:', { afterSeq: leadSeq, label: 'PRESET_DISPATCH_DONE' })
    const leadReq = await waitFor(() => adapterRequests(gen2, lead2Id).find((req) => req.trigger === 'PRESET_DISPATCH') ?? null, { label: 'lead preset adapter request' })
    const leadSnapshot = snapshot(gen2, leadReq)
    const leadSubagentTool = leadSnapshot.tools.find((tool) => tool.name === 'subagent')
    const leadSubagentProps = leadSubagentTool?.parameters?.properties ?? {}
    facts.rolePresetDispatch = { leadRequest: `gen2/${leadReq.snapshotFile}`, subagentSchema: Object.keys(leadSubagentProps) }
    check('lead preset exposes model-selectable agent_preset enum', Array.isArray(leadSubagentProps?.agent_preset?.enum) && leadSubagentProps.agent_preset.enum.includes('team05-writer') && leadSubagentProps.agent_preset.enum.includes('team05-reviewer'), leadSubagentProps?.agent_preset)
    const roleChild = await waitFor(async () => {
      const projection = await readProjection(gen2, lead2Id)
      return (projection.values?.subagentCatalog ?? []).find((entry) => entry.name === 'role-writer') ?? null
    }, { label: 'role-writer catalog entry' })
    const roleChildId = roleChild.id
    await waitAssistant(gen2, roleChildId, 'ROLE_WRITER_ACK', { label: 'ROLE_WRITER_ACK' })
    await waitIdle(gen2, roleChildId)
    const roleReq = adapterRequests(gen2, roleChildId).find((req) => req.trigger === 'ROLE_WRITER_INTRO')
    const roleSnap = roleReq ? snapshot(gen2, roleReq) : null
    const roleIncoming = roleSnap ? roleSnap.messages.filter((message) => message.role === 'user').map((message) => textOfContent(message.content)).join('\n') : ''
    const roleAllText = roleSnap ? roleSnap.messages.map((message) => textOfContent(message.content)).join('\n') : ''
    const composedRole = await gen2.rpcRaw('agentPresets/composed', { agentId: roleChildId })
    facts.rolePresetDispatch.child = { roleChildId, request: roleReq ? `gen2/${roleReq.snapshotFile}` : null, composed: composedRole, personaInPrompt: roleAllText.includes('TEAM05_ROLE_PERSONA_WRITER_V1'), tools: roleReq?.toolNames }
    check('spawned role child runs under team05-writer persona declaration passed through delegation', roleReq !== undefined && roleAllText.includes('TEAM05_ROLE_PERSONA_WRITER_V1') && roleIncoming.includes('ROLE_WRITER_INTRO'), { request: roleReq?.index, personaPresent: roleAllText.includes('TEAM05_ROLE_PERSONA_WRITER_V1'), composed: composedRole })
    check('role child tool set comes from its role preset (member messaging, no delegation tool)', Array.isArray(roleReq?.toolNames) && roleReq.toolNames.includes('send_message') && roleReq.toolNames.includes('list_agents') && !roleReq.toolNames.includes('subagent') && !roleReq.toolNames.includes('subagent_fork'), roleReq?.toolNames)

    // Independent callable top-level session on the writer role preset.
    const writerSession = await gen2.rpc('session/create', { request: { cwd: workspaceDir, agentPreset: 'team05-writer' } })
    check('session/create independently creates a team05-writer session', writerSession.agentPreset === 'team05-writer', writerSession)
    const writerComposed = await gen2.rpcRaw('agentPresets/composed', { agentId: writerSession.sessionId })
    check('independent writer session composed under team05-writer', writerComposed.ok === true && writerComposed.value === 'team05-writer', writerComposed)
    await gen2.rpc('session/selectModel', { request: { sessionId: writerSession.sessionId, provider: PROVIDER, model: MODEL } })
    const writerSeq = latestSeq(gen2, writerSession.sessionId)
    const writerPrompt = await promptRoot(gen2, writerSession.sessionId, 'ROLE_WRITER_INTRO: 请按岗位预设独立回复 ROLE_WRITER_ACK。')
    check('independent role session accepts prompt', writerPrompt.raw.ok && writerPrompt.raw.value?.accepted === true, writerPrompt.raw)
    await waitAssistant(gen2, writerSession.sessionId, 'ROLE_WRITER_ACK', { afterSeq: writerSeq, label: 'independent role writer reply' })
    const writerReq = adapterRequests(gen2, writerSession.sessionId).find((req) => req.trigger === 'ROLE_WRITER_INTRO')
    const writerSnap = writerReq ? snapshot(gen2, writerReq) : null
    const writerSystem = writerSnap?.messages?.filter((message) => message.role === 'system').map((message) => textOfContent(message.content)).join('\n') ?? ''
    const writerHistory = writerSnap?.messages?.map((message) => textOfContent(message.content)).join('\n') ?? ''
    check('independent writer session request carries team05-writer persona and no delegation tool', (writerSystem.includes('TEAM05_ROLE_PERSONA_WRITER_V1') || writerHistory.includes('TEAM05_ROLE_PERSONA_WRITER_V1')) && Array.isArray(writerReq?.toolNames) && !writerReq.toolNames.includes('subagent'), { request: writerReq?.index, tools: writerReq?.toolNames, systemHead: writerReq?.systemHead })
    facts.independentRoleSession = { writerSessionId: writerSession.sessionId, request: writerReq ? `gen2/${writerReq.snapshotFile}` : null }

    // Locked preset switch after turns is rejected (official lock, informative).
    const switchAttempt = await gen2.rpcRaw('agentPresets/select', { agentId: lead2Id, agentPreset: 'team05-reviewer' })
    facts.presetSwitchAfterTurns = switchAttempt
    note('agentPresets/select on a running history session', switchAttempt.ok ? switchAttempt.value : switchAttempt.error)

    await writeFile(join(verifyRun, 'facts.json'), JSON.stringify(facts, null, 2) + '\n')
  } catch (error) {
    failure = error
  } finally {
    if (active !== null) {
      try { await active.stop() } catch (error) { note('host stop error', String(error)) }
      active = null
    }
    const passed = checks.filter((item) => item.ok === true).length
    const failed = checks.filter((item) => item.ok === false)
    const summary = {
      suite: 'phase3-step05-native-agent-teams',
      startedAt: verifyRun,
      finishedAt: new Date().toISOString(),
      outcome: failure === null ? 'PASS' : 'FAIL',
      failure: failure === null ? null : String(failure?.stack ?? failure).slice(0, 4000),
      passed,
      failed: failed.length,
      checks,
      facts,
      evidence: {
        gen1Events: 'gen1/events.jsonl',
        gen1Requests: 'gen1/requests/',
        gen2Events: 'gen2/events.jsonl',
        gen2Requests: 'gen2/requests/',
        rpc: 'rpc/',
        facts: 'facts.json',
      },
    }
    await writeFile(join(verifyRun, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
    await rm(runRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 }).catch(() => {})
    t.diagnostic(`TEAM05 verifyRun=${verifyRun} outcome=${summary.outcome} passed=${passed} failed=${failed.length}`)
    if (failure !== null) t.diagnostic(String(failure?.stack ?? failure))
  }
  assert.equal(failure, null, failure === null ? undefined : String(failure?.message ?? failure))
})
