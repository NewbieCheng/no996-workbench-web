/**
 * Phase 3 step 06 · role-binding probe for real official Agent Teams presets.
 *
 * Runs the real official @deepseek-ai/dsh 0.3.0-rc.4 Web Host from a fresh
 * OS-temp DSH_HOME + synthetic workspace with a local overlay providing only a
 * deterministic fake LlmAdapter and evidence recorders. The workspace's own
 * `plugins/workbench-team-presets` bundle (four shared presets) is registered via
 * the official `dsh plugin --profile web add <absolute path>` before launch.
 * No real model, network model call, personal profile or credential is used.
 * No production source is changed.
 *
 * Run from repository root:
 *   node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-stage3/bind-probe.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { startOfficialHost } from '../../../server/native/index.ts'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'
import { TEAM_PRESETS, TEAM_VIDEO_PRESET } from '../../../shared/team-presets.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')
const patchFile = join(here, 'bind-probe', 'probe.patch.yml')
const presetBundleDir = resolve(repoRoot, 'plugins', 'workbench-team-presets')
const verifyRoot = join(repoRoot, '.verify', 'phase3', 'binding06')
const PROVIDER = 'no996-bind06-probe'
const MODEL = 'bind06-probe-v1'
const COMMANDER_PRESET = 'no996-team-lead'
const COPYWRITER_PRESET = 'no996-text'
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

test('Phase3 step06: real workspace role presets bind to subagent members through official projections and subagents/prompt', { timeout: 360_000 }, async (t) => {
  const verifyRun = join(verifyRoot, `${stamp()}-${randomUUID().slice(0, 8)}`)
  await mkdir(join(verifyRun, 'rpc'), { recursive: true })
  await writeFile(join(verifyRoot, 'latest.txt'), verifyRun + '\n')
  const runRoot = await mkdtemp(join(tmpdir(), 'no996-bind06-'))
  const dshHome = join(runRoot, 'dsh-home')
  const workspaceDir = join(runRoot, 'workspace')
  await mkdir(workspaceDir, { recursive: true })
  await mkdir(join(workspaceDir, 'deliverables', 'binding06'), { recursive: true })
  await writeFile(join(workspaceDir, 'deliverables', 'binding06', 'note.txt'), 'Synthetic bind06 workspace fixture; no real user data.\n')

  const checks = []
  const facts = {}
  let failure = null
  let active = null
  let rpcSaveSeq = 0

  const sanitize = (value) => {
    const raw = typeof value === 'string' ? value : JSON.stringify(value)
    return raw.split(runRoot).join('<tempRun>').split(repoRoot).join('<repoRoot>')
  }

  function check(name, condition, detail) {
    const ok = Boolean(condition)
    checks.push({ name, ok, ...(detail === undefined ? {} : { detail }) })
    if (!ok) {
      throw new Error(`CHECK FAILED: ${name}${detail === undefined ? '' : ' :: ' + short(sanitize(detail), 900)}`)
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
  async function saveEvidence(label, value) {
    const path = join(verifyRun, label)
    await writeFile(path, JSON.stringify(value, null, 2) + '\n')
    return label
  }

  async function launch(generation) {
    const evidenceDir = join(verifyRun, `gen${generation}`)
    await mkdir(join(evidenceDir, 'requests'), { recursive: true })
    const controlFile = join(evidenceDir, 'control.json')
    await writeFile(controlFile, JSON.stringify({ releaseMember: false }))
    const hostLog = []
    const host = await startOfficialHost({
      repoRoot,
      dshHome,
      workspaceDir,
      patches: [patchFile],
      env: {
        NO996_BIND06_OUT: evidenceDir,
        NO996_BIND06_CONTROL: controlFile,
        NO996_WORKBENCH_DATA_ROOT: join(runRoot, 'business-data'),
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
      if (!result.ok) throw new Error(`RPC ${method} failed: ${short(sanitize(result.error), 1200)}`)
      return result.value
    }
    return {
      generation,
      evidenceDir,
      host,
      origin,
      cookie,
      rpcRaw,
      rpc,
      hostLog,
      async setControl(state) {
        const temp = controlFile + '.tmp-' + process.pid
        await writeFile(temp, JSON.stringify(state, null, 2))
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
    }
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
    if (!raw.ok) throw new Error('session/projections failed: ' + short(sanitize(raw.error)))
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
  async function childPage(client, parentSessionId, childSessionId, maxMessages = 250) {
    return await client.rpc('session/events', {
      request: {
        address: { kind: 'subagent', parentSessionId, childSessionId, mode: 'continuable' },
        maxMessages,
      },
    })
  }

  function extractRequestSummary(client, requestRecord) {
    const snap = snapshot(client, requestRecord)
    const subagentTool = snap.tools?.find((tool) => tool.name === 'subagent')
    const props = subagentTool?.parameters?.properties ?? {}
    const allText = snap.messages?.map((message) => textOfContent(message.content)).join('\n') ?? ''
    return {
      file: `gen${client.generation}/${requestRecord.snapshotFile}`,
      index: requestRecord.index,
      toolNames: requestRecord.toolNames,
      subagentPropertyNames: Object.keys(props),
      agentPresetProperty: props.agent_preset ?? null,
      commanderPersonaPresent: allText.includes('你是不加班工作台的团队主管'),
      copywriterPersonaPresent: allText.includes('你是不加班工作台的文本创作'),
    }
  }

  try {
    // =====================================================================
    // 1. Official CLI registers the workspace's shared presets in temp HOME
    // =====================================================================
    facts.bundlePath = 'plugins/workbench-team-presets'
    const expectedIds = TEAM_PRESETS.map(preset => preset.id)
    const expectedAllowed = [...expectedIds.filter(id => id !== COMMANDER_PRESET), TEAM_VIDEO_PRESET]

    const add = runPluginCli(['add', presetBundleDir], dshHome, workspaceDir)
    facts.bundleInstall = {
      status: add.status,
      stdoutTail: sanitize(String(add.stdout ?? '')).slice(-600),
      stderrTail: sanitize(String(add.stderr ?? '')).slice(-400),
    }
    check('official dsh plugin --profile web add <abs bundle path> exits 0', add.status === 0, facts.bundleInstall)
    const profilePkgPath = join(dshHome, 'profiles', 'web', 'package.json')
    check('official CLI initialized the temp web profile package.json', existsSync(profilePkgPath))
    const profilePkg = JSON.parse(await readFile(profilePkgPath, 'utf8'))
    const profileDeps = Object.keys(profilePkg.dependencies ?? {})
    const profileBundles = profilePkg.dsh?.profile?.bundles ?? []
    facts.bundleInstall.profileDependencies = profileDeps
    facts.bundleInstall.profileBundles = profileBundles
    check('temp profile records no996-workbench-team-presets dependency and bundle', profileDeps.includes('no996-workbench-team-presets') && profileBundles.includes('no996-workbench-team-presets'), { profileDeps, profileBundles })
    await writeFile(join(verifyRun, 'temp-profile-package.json'), sanitize(JSON.stringify(profilePkg, null, 2)) + '\n')

    // =====================================================================
    // 2. Launch real official Host with temp HOME; load the four presets
    // =====================================================================
    active = await launch(1)
    const gen1 = active
    facts.host = { version: gen1.host.version, generation: 1 }
    const pkgVersions = {}
    for (const name of ['dsh', 'dsh-agent-preset', 'dsh-agent-preset-registry', 'dsh-tool-subagent', 'dsh-subagent', 'dsh-agent-team', 'dsh-tool-agent-team', 'dsh-api-session-controller']) {
      pkgVersions[name] = JSON.parse(readFileSync(join(repoRoot, 'node_modules', '@deepseek-ai', name, 'package.json'), 'utf8')).version
    }
    facts.versions = pkgVersions
    check('official Host version is 0.4.0-alpha.1', gen1.host.version === '0.4.0-alpha.1', gen1.host.version)
    check('all relevant official preset/subagent packages are 0.4.0-alpha.1', Object.values(pkgVersions).every((version) => version === '0.4.0-alpha.1'), pkgVersions)

    const roster = await gen1.rpc('agentPresets/list', {})
    const rosterFile = await saveRpc('gen1-agentPresets-list', roster)
    const rosterItems = Array.isArray(roster?.presets) ? roster.presets : []
    const rosterIds = rosterItems.map((entry) => entry.id)
    const no996Ids = rosterIds.filter((id) => typeof id === 'string' && id.startsWith('no996-'))
    facts.roster = {
      file: rosterFile,
      totalCount: rosterIds.length,
      stockIds: rosterIds.filter((id) => !String(id).startsWith('no996-')),
      no996Count: no996Ids.length,
      hasCommander: rosterIds.includes(COMMANDER_PRESET),
      missingExpected: expectedIds.filter((id) => !rosterIds.includes(id)),
    }
    check('agentPresets/list exposes exactly the shared presets', no996Ids.length === expectedIds.length && expectedIds.every((id) => rosterIds.includes(id)), facts.roster)
    const readCommander = await gen1.rpc('agentPresets/read', { agentPreset: COMMANDER_PRESET })
    const readCommanderFile = await saveRpc('gen1-agentPresets-read-commander', readCommander)
    facts.roster.commanderReadFile = readCommanderFile
    check('agentPresets/read returns the commander preset YAML declaration', JSON.stringify(readCommander).includes(COMMANDER_PRESET) && JSON.stringify(readCommander).includes('allowedAgentPresets'), short(readCommander, 400))

    // ---- Parent session under the real commander preset ------------------
    const createdRoot = await gen1.rpc('session/create', { request: { cwd: workspaceDir, agentPreset: COMMANDER_PRESET } })
    const rootId = createdRoot.sessionId
    facts.root = { sessionId: rootId, create: createdRoot }
    check('session/create accepts the official commander role preset', typeof rootId === 'string' && createdRoot.agentPreset === COMMANDER_PRESET, createdRoot)
    const composedRoot = await gen1.rpcRaw('agentPresets/composed', { agentId: rootId })
    await saveRpc('gen1-agentPresets-composed-root', composedRoot)
    facts.root.composed = composedRoot
    check('agentPresets/composed reports the live root session composed under no996-team-lead', composedRoot.ok === true && composedRoot.value === COMMANDER_PRESET, composedRoot)
    const selRoot = await gen1.rpc('session/selectModel', { request: { sessionId: rootId, provider: PROVIDER, model: MODEL } })
    check('root session selected the isolated fake model route', selRoot?.selected?.provider === PROVIDER && selRoot?.selected?.model === MODEL, selRoot)

    // ---- First fake model request: read commander tool schema -----------
    const rootSeq0 = latestSeq(gen1, rootId)
    const schemaPrompt = await promptRoot(gen1, rootId, 'ROOT_SCHEMA_CHECK: 请只回复 ROOT_SCHEMA_ACK，用于读取总指挥工具模式。')
    check('root schema-check prompt accepted', schemaPrompt.raw.ok === true && schemaPrompt.raw.value?.accepted === true, schemaPrompt.raw)
    await waitAssistant(gen1, rootId, 'ROOT_SCHEMA_ACK:', { afterSeq: rootSeq0, label: 'ROOT_SCHEMA_ACK' })
    const rootReq0 = await waitFor(() => adapterRequests(gen1, rootId).find((req) => req.trigger === 'ROOT_SCHEMA_CHECK') ?? null, { label: 'ROOT_SCHEMA_CHECK adapter request' })
    const schemaSummary = extractRequestSummary(gen1, rootReq0)
    const schemaSnap = snapshot(gen1, rootReq0)
    const subagentTool = schemaSnap.tools.find((tool) => tool.name === 'subagent')
    const props = subagentTool?.parameters?.properties ?? {}
    const schemaFile = await saveEvidence('commander-first-request-tools.json', {
      request: schemaSummary.file,
      toolNames: schemaSnap.tools.map((tool) => tool.name),
      subagentTool,
    })
    facts.commanderSchema = {
      ...schemaSummary,
      toolSchemaFile: schemaFile,
      propertyNames: Object.keys(props),
      parameterKeys: Object.keys(subagentTool?.parameters ?? {}),
      agentPresetEnum: props.agent_preset?.enum ?? null,
      hasAgentPreset: Object.hasOwn(props, 'agent_preset'),
    }
    check('commander request exposes real subagent tool with agent_preset field', subagentTool !== undefined && Object.hasOwn(props, 'agent_preset'), facts.commanderSchema)
    check('subagent parameter field name is agent_preset (no camelCase agentPreset)', !Object.hasOwn(props, 'agentPreset') && !Object.hasOwn(props, 'agentPresetId'), Object.keys(props))
    check('allowedAgentPresets enum equals non-lead presets and external editor', JSON.stringify(props.agent_preset?.enum) === JSON.stringify(expectedAllowed), { actual: props.agent_preset?.enum, expected: expectedAllowed })
    check('commander persona is present in the first root model request', schemaSummary.commanderPersonaPresent === true, schemaSummary)

    // ---- Enable Team mode, then spawn child with agent_preset ------------
    const enableRaw = await gen1.rpcRaw('agentTeams/setEnabled', { agentId: rootId, enabled: true })
    check('agentTeams/setEnabled enables Team mode on the live root', enableRaw.ok === true, enableRaw.error)
    const enabledProjection = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      return projection.values?.agentTeam?.enabled === true ? projection : null
    }, { label: 'agentTeam enabled' })
    const enabledFile = await saveRpc('gen1-projection-team-enabled', enabledProjection)
    facts.teamEnabled = { file: enabledFile, agentPreset: enabledProjection.values.agentPreset }

    const spawnSeq = latestSeq(gen1, rootId)
    const spawnPrompt = await promptRoot(gen1, rootId, 'ROOT_SPAWN_COPYWRITER: 请通过官方 subagent 工具，以 no996-text 岗位预设启动运行名为 xiaowang 的成员。')
    check('root role-preset spawn prompt accepted', spawnPrompt.raw.ok === true && spawnPrompt.raw.value?.accepted === true, spawnPrompt.raw)
    await waitAssistant(gen1, rootId, 'ROOT_SPAWNED_COPYWRITER:', { afterSeq: spawnSeq, label: 'ROOT_SPAWNED_COPYWRITER' })
    const catalogEntry = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const catalog = projection.values?.subagentCatalog ?? []
      return catalog.find((entry) => entry.name === 'xiaowang') ?? null
    }, { label: 'subagentCatalog xiaowang' })
    const childId = catalogEntry.id
    await waitAssistant(gen1, childId, 'MEMBER_INTRO_ACK', { label: 'MEMBER_INTRO_ACK' })
    await waitIdle(gen1, childId)
    const childReq = await waitFor(() => adapterRequests(gen1, childId).find((req) => req.trigger === 'MEMBER_INTRO') ?? null, { label: 'MEMBER_INTRO adapter request' })
    const childSummary = extractRequestSummary(gen1, childReq)
    const childSnap = snapshot(gen1, childReq)
    facts.member = {
      catalogEntry,
      catalogEntryKeys: Object.keys(catalogEntry).sort(),
      sessionId: childId,
      requestFile: childSummary.file,
      tools: childSummary.toolNames,
      personaPresent: childSummary.copywriterPersonaPresent,
      incomingTextIncludesPrompt: (childReq.incomingText ?? '').includes('MEMBER_INTRO'),
    }
    facts.member.catalogFields = {
      hasPresetId: Object.hasOwn(catalogEntry, 'presetId'),
      hasAgentPreset: Object.hasOwn(catalogEntry, 'agentPreset'),
      hasAgent_preset: Object.hasOwn(catalogEntry, 'agent_preset'),
      hasRoleId: Object.hasOwn(catalogEntry, 'roleId'),
      hasRole: Object.hasOwn(catalogEntry, 'role'),
      hasParentSessionId: Object.hasOwn(catalogEntry, 'parentSessionId'),
      hasParent: Object.hasOwn(catalogEntry, 'parent'),
      hasMode: Object.hasOwn(catalogEntry, 'mode'),
      hasId: Object.hasOwn(catalogEntry, 'id'),
      hasName: Object.hasOwn(catalogEntry, 'name'),
      hasLabel: Object.hasOwn(catalogEntry, 'label'),
      hasCreatedAt: Object.hasOwn(catalogEntry, 'createdAt'),
    }
    check('subagent spawn created a distinct continuable child session with arbitrary runtime name xiaowang', typeof childId === 'string' && childId !== rootId && catalogEntry.mode === 'continuable' && catalogEntry.name === 'xiaowang' && typeof catalogEntry.createdAt === 'number', catalogEntry)
    check('subagentCatalog entry contains id/name/label/mode/createdAt and no preset/role/parent field', ['id', 'name', 'label', 'mode', 'createdAt'].every((key) => Object.hasOwn(catalogEntry, key)) && Object.values(facts.member.catalogFields).filter((present, index) => index < 7).every((present) => present === false), facts.member.catalogFields)
    check('child runs the no996-text persona and role tool set through real delegation', childSummary.copywriterPersonaPresent === true && Array.isArray(childSummary.toolNames) && childSummary.toolNames.includes('send_message') && childSummary.toolNames.includes('list_agents') && !childSummary.toolNames.includes('subagent'), { tools: childSummary.toolNames, personaPresent: childSummary.copywriterPersonaPresent })

    // ---- Read the raw root projection after spawn -------------------------
    const projectionAfterSpawn = await readProjection(gen1, rootId)
    const projectionAfterSpawnFile = await saveRpc('gen1-projection-after-spawn', projectionAfterSpawn)
    const rawCatalogFile = await saveEvidence('subagentCatalog-raw.json', projectionAfterSpawn.values.subagentCatalog)
    facts.rootProjectionAfterSpawn = {
      kind: projectionAfterSpawn.kind,
      asOfSeq: projectionAfterSpawn.asOfSeq,
      file: projectionAfterSpawnFile,
      subagentCatalogFile: rawCatalogFile,
      agentPreset: projectionAfterSpawn.values.agentPreset,
      catalog: projectionAfterSpawn.values.subagentCatalog,
    }
    check('root session projection records agentPreset=no996-team-lead', projectionAfterSpawn.values.agentPreset === COMMANDER_PRESET, projectionAfterSpawn.values.agentPreset)
    check('root subagentCatalog raw JSON is exactly the five-field catalog entry', Array.isArray(projectionAfterSpawn.values.subagentCatalog) && projectionAfterSpawn.values.subagentCatalog.length === 1 && Object.keys(projectionAfterSpawn.values.subagentCatalog[0]).sort().join(',') === 'createdAt,id,label,mode,name', projectionAfterSpawn.values.subagentCatalog)

    // ---- Create task-1 and assign it to runtime name xiaowang ------------
    const taskCreateSeq = latestSeq(gen1, rootId)
    const taskCreatePrompt = await promptRoot(gen1, rootId, 'ROOT_CREATE_TASK: 请通过 team_task_create 创建 task-1 并读取任务板。')
    check('root task-create prompt accepted', taskCreatePrompt.raw.ok === true && taskCreatePrompt.raw.value?.accepted === true, taskCreatePrompt.raw)
    await waitAssistant(gen1, rootId, 'ROOT_TASK_CREATED:', { afterSeq: taskCreateSeq, label: 'ROOT_TASK_CREATED' })
    const projectionTaskCreated = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const tasks = projection.values?.agentTeam?.tasks ?? []
      return tasks.length === 1 && tasks[0].revision === 1 ? projection : null
    }, { label: 'task-1 created' })
    const taskCreated = projectionTaskCreated.values.agentTeam.tasks[0]
    check('team_task_create created task-1 revision 1 pending unowned', taskCreated.id === 'task-1' && taskCreated.revision === 1 && taskCreated.status === 'pending' && taskCreated.ownerId === undefined, taskCreated)
    await saveRpc('gen1-projection-task-created', projectionTaskCreated)

    const assignSeq = latestSeq(gen1, rootId)
    const assignPrompt = await promptRoot(gen1, rootId, 'ROOT_ASSIGN_TASK: 请把 task-1 分派给成员 xiaowang。')
    check('root assign prompt accepted', assignPrompt.raw.ok === true && assignPrompt.raw.value?.accepted === true, assignPrompt.raw)
    await waitAssistant(gen1, rootId, 'ROOT_TASK_ASSIGNED:', { afterSeq: assignSeq, label: 'ROOT_TASK_ASSIGNED' })
    const projectionAssigned = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const task = projection.values?.agentTeam?.tasks?.[0]
      return task && task.revision === 2 && task.ownerId === childId ? projection : null
    }, { label: 'task-1 assigned to xiaowang' })
    const projectionAssignedFile = await saveRpc('gen1-projection-after-assign', projectionAssigned)
    const rawTeamFile = await saveEvidence('agentTeam-raw-after-assign.json', projectionAssigned.values.agentTeam)
    const taskAssigned = projectionAssigned.values.agentTeam.tasks[0]
    facts.task = {
      rawAgentTeamFile: rawTeamFile,
      assignedFile: projectionAssignedFile,
      keys: Object.keys(taskAssigned).sort(),
      created: taskCreated,
      assigned: taskAssigned,
      ownerIdEqualsChildSessionId: taskAssigned.ownerId === childId,
      ownerNameEqualsRuntimeName: taskAssigned.ownerName === 'xiaowang',
      hasPresetOrRoleField: ['presetId', 'roleId', 'agentPreset', 'agent_preset', 'role', 'preset'].some((key) => Object.hasOwn(taskAssigned, key)),
    }
    check('task ownerId equals childSessionId and ownerName equals runtime name xiaowang (no role/preset field)', taskAssigned.ownerId === childId && taskAssigned.ownerName === 'xiaowang' && taskAssigned.status === 'in_progress' && facts.task.hasPresetOrRoleField === false, taskAssigned)
    const catalogAfterAssign = projectionAssigned.values.subagentCatalog
    check('catalog and task link only via childSessionId + runtime name, not role preset', catalogAfterAssign.length === 1 && catalogAfterAssign[0].id === taskAssigned.ownerId && catalogAfterAssign[0].name === taskAssigned.ownerName && !JSON.stringify(catalogAfterAssign).includes(COPYWRITER_PRESET), catalogAfterAssign)

    // ---- Child read-only history/page + child projections + session/list --
    const pageGen1 = await childPage(gen1, rootId, childId)
    const pageGen1File = await saveRpc('gen1-child-session-page', pageGen1)
    const pageEvents = Array.isArray(pageGen1.records) ? pageGen1.records.filter((record) => record.type === 'event').map((record) => record.event) : []
    const presetEventsInPage = pageEvents.filter((event) => event?.type === 'agent-preset/selected')
    const descriptorEventsInPage = pageEvents.filter((event) => event?.type === 'subagent/descriptor')
    const pageJson = JSON.stringify(pageGen1)
    facts.childPage = {
      file: pageGen1File,
      recordCount: Array.isArray(pageGen1.records) ? pageGen1.records.length : null,
      eventTypes: [...new Set(pageEvents.map((event) => event?.type))],
      firstRecord: pageGen1.records?.[0] ?? null,
      presetSelectedEvents: presetEventsInPage,
      descriptorEvents: descriptorEventsInPage,
      mentionsCopywriterPresetInJson: pageJson.includes(COPYWRITER_PRESET),
      mentionsCopywriterPersonaInJson: pageJson.includes('你是不加班工作台的文本创作'),
    }
    check('child session/events (subagent address) exposes durable agent-preset/selected event with no996-text', presetEventsInPage.length >= 1 && presetEventsInPage[0]?.data?.agentPreset === COPYWRITER_PRESET, { events: presetEventsInPage, firstRecord: pageGen1.records?.[0] })
    check('child session/events also includes the subagent/descriptor event and child history', descriptorEventsInPage.length >= 1 && pageJson.includes('MEMBER_INTRO_ACK'), { descriptor: descriptorEventsInPage, recordCount: facts.childPage.recordCount })

    const childProjRaw = await gen1.rpcRaw('session/projections', { request: { sessionId: childId } })
    const childProjRawFile = await saveRpc('gen1-child-projections-raw', childProjRaw)
    const childProjValues = childProjRaw.ok ? childProjRaw.value?.values ?? {} : {}
    facts.childProjection = {
      rawFile: childProjRawFile,
      ok: childProjRaw.ok,
      error: childProjRaw.ok ? null : childProjRaw.error,
      agentPreset: childProjValues.agentPreset ?? null,
      agentPresetSelectable: childProjValues.agentPresetSelectable ?? null,
      keys: Object.keys(childProjValues),
      subagentProjection: childProjValues.subagent ?? null,
    }
    check('official read-only session/projections on childSessionId returns values.agentPreset=no996-text', childProjRaw.ok === true && childProjValues.agentPreset === COPYWRITER_PRESET, facts.childProjection)
    check('child projection reports agentPresetSelectable=false after its turn started', childProjValues.agentPresetSelectable === false, { agentPresetSelectable: childProjValues.agentPresetSelectable ?? null })

    const listRaw = await gen1.rpcRaw('session/list', { _request: {} })
    const listFile = await saveRpc('gen1-session-list', listRaw)
    const listItems = listRaw.ok && Array.isArray(listRaw.value?.items) ? listRaw.value.items : []
    const childListItem = listItems.find((item) => item.sessionId === childId) ?? null
    const rootListItem = listItems.find((item) => item.sessionId === rootId) ?? null
    facts.sessionList = {
      file: listFile,
      ok: listRaw.ok,
      itemCount: listItems.length,
      childItem: childListItem,
      rootItem: rootListItem,
      childItemKeys: childListItem ? Object.keys(childListItem).sort() : [],
    }
    check('official session/list identifies child parentSessionId=rootId and origin=subagent', childListItem !== null && childListItem.parentSessionId === rootId && childListItem.origin === 'subagent', childListItem)

    const childCreatedEvents = entries(gen1).filter((entry) => entry.kind === 'agent-event' && entry.eventType === 'agent/created' && entry.sessionId === childId)
    const rootCreatedEvents = entries(gen1).filter((entry) => entry.kind === 'agent-event' && entry.eventType === 'agent/created' && entry.sessionId === rootId)
    const firstChildCreated = childCreatedEvents[0] ?? null
    const firstRootCreated = rootCreatedEvents[0] ?? null
    facts.agentCreated = {
      listenerEventName: 'agent/created',
      root: firstRootCreated ? { source: firstRootCreated.source, headerAgentPreset: firstRootCreated.header?.agentPreset ?? null, headerParentSession: firstRootCreated.header?.parentSession ?? null, headerOrigin: firstRootCreated.header?.origin ?? null, headerKeys: Object.keys(firstRootCreated.header ?? {}), payloadKeys: firstRootCreated.payloadKeys, agentKeys: firstRootCreated.agentKeys } : null,
      childCount: childCreatedEvents.length,
      child: firstChildCreated ? { source: firstChildCreated.source, headerAgentPreset: firstChildCreated.header?.agentPreset ?? null, headerParentSession: firstChildCreated.header?.parentSession ?? null, headerOrigin: firstChildCreated.header?.origin ?? null, headerDelegationDepth: firstChildCreated.header?.delegationDepth ?? null, headerKeys: Object.keys(firstChildCreated.header ?? {}), payloadKeys: firstChildCreated.payloadKeys, agentKeys: firstChildCreated.agentKeys } : null,
    }
    check('Host agent/created event header records child agentPreset=no996-text and parentSession=rootId', firstChildCreated?.header?.agentPreset === COPYWRITER_PRESET && firstChildCreated?.header?.parentSession === rootId && firstChildCreated?.header?.origin === 'subagent', facts.agentCreated.child)
    check('Host agent/created event header records root agentPreset=no996-team-lead', firstRootCreated?.header?.agentPreset === COMMANDER_PRESET, facts.agentCreated.root)

    const childSessionEventTypes = [...new Set(sessionEvents(gen1, childId).map((event) => event.type))]
    const childPresetSelectedEvent = sessionEvents(gen1, childId, 'agent-preset/selected')[0] ?? null
    const childDescriptorEvent = sessionEvents(gen1, childId, 'subagent/descriptor')[0] ?? null
    facts.childDurableEvents = {
      eventTypes: childSessionEventTypes,
      agentPresetSelected: childPresetSelectedEvent,
      subagentDescriptor: childDescriptorEvent,
      hasSessionCreated: sessionEvents(gen1, childId, 'session/created').length > 0,
    }
    check('child durable session event log starts with exact agent-preset/selected payload {agentPreset:no996-text}', childPresetSelectedEvent?.data?.agentPreset === COPYWRITER_PRESET, childPresetSelectedEvent)
    check('child durable log contains exact subagent/descriptor payload with mode continuable', childDescriptorEvent?.data?.mode === 'continuable' && childDescriptorEvent?.data?.version !== undefined, childDescriptorEvent)

    // =====================================================================
    // 3. Official targeted subagents/prompt to the role member
    // =====================================================================
    const childTurnsBefore = turnStarts(gen1, childId).length
    const childSeqBefore = latestSeq(gen1, childId)
    const taskRevBeforeDirect = projectionAssigned.values.agentTeam.tasks[0].revision
    const directPrompt = await promptChild(gen1, childId, 'MEMBER_DIRECT_EDIT: 请把标题改短并引用任务 task-1。', 'queue')
    const directPromptFile = await saveRpc('gen1-subagents-prompt-child-raw', directPrompt.raw)
    facts.targetedPrompt = {
      rawFile: directPromptFile,
      requestId: directPrompt.requestId,
      response: directPrompt.raw,
      receiptMessageId: directPrompt.raw.ok ? directPrompt.raw.value?.messageId ?? null : null,
      childTurnsBefore,
      taskRevisionBefore: taskRevBeforeDirect,
    }
    check('official subagents/prompt to child returns real inbox receipt {messageId}', directPrompt.raw.ok === true && typeof directPrompt.raw.value?.messageId === 'string', directPrompt.raw)
    await waitAssistant(gen1, childId, 'MEMBER_DIRECT_EDIT_ACK:', { afterSeq: childSeqBefore, label: 'MEMBER_DIRECT_EDIT_ACK' })
    await waitIdle(gen1, childId)
    const directReq = await waitFor(() => adapterRequests(gen1, childId).find((req) => req.trigger === 'MEMBER_DIRECT_EDIT') ?? null, { label: 'MEMBER_DIRECT_EDIT adapter request' })
    const directSnap = snapshot(gen1, directReq)
    const directUserTexts = directSnap.messages
      .filter((message) => message.role === 'user')
      .map((message) => textOfContent(message.content))
      .join('\n')
    const directedUserText = directSnap.messages
      .filter((message) => message.role === 'user')
      .map((message) => textOfContent(message.content))
      .find((text) => text.includes('请把标题改短并引用任务 task-1')) ?? ''
    const directClaim = inboxClaims(gen1, childId).find((claim) => (claim.messageText ?? '').includes('请把标题改短并引用任务 task-1')) ?? null
    const projectionEdited = await waitFor(async () => {
      const projection = await readProjection(gen1, rootId)
      const task = projection.values?.agentTeam?.tasks?.[0]
      return task && task.revision === 3 && (task.description ?? '').includes('BIND06_EDIT_TOKEN') ? projection : null
    }, { label: 'task-1 edited by child via subagents/prompt' })
    const projectionEditedFile = await saveRpc('gen1-projection-after-directed-edit', projectionEdited)
    const rawTeamEditedFile = await saveEvidence('agentTeam-raw-after-directed-edit.json', projectionEdited.values.agentTeam)
    const taskEdited = projectionEdited.values.agentTeam.tasks[0]
    const childTurnsAfter = turnStarts(gen1, childId).length
    const childEditToolCall = toolRecords(gen1, childId).find((record) => record.name === 'team_task_update' && record.args?.action === 'edit') ?? null
    facts.targetedPrompt.outcome = {
      childTurnsAfter,
      newTurnOnTarget: childTurnsAfter === childTurnsBefore + 1,
      targetRequestFile: `gen1/${directReq.snapshotFile}`,
      targetDirectedMessageText: short(directedUserText, 400),
      targetRequestIncludesDirectedText: directUserTexts.includes('请把标题改短并引用任务 task-1'),
      inboxClaim: directClaim ? { messageId: directClaim.messageId, messageSource: directClaim.messageSource, turn: directClaim.turn } : null,
      claimMatchesReceiptId: directClaim?.messageId === directPrompt.raw.value?.messageId,
      claimSourceRpcIdMatchesRequestId: directClaim?.messageSource?.rpcId === directPrompt.requestId,
      taskEditedFile: projectionEditedFile,
      rawTeamEditedFile,
      taskRevisionAfter: taskEdited.revision,
      taskStatusAfter: taskEdited.status,
      taskOwnerIdAfter: taskEdited.ownerId,
      taskOwnerNameAfter: taskEdited.ownerName,
      taskDescriptionAfter: taskEdited.description,
      editToolCall: childEditToolCall ? { name: childEditToolCall.name, isError: childEditToolCall.isError, resultText: short(childEditToolCall.resultText, 300) } : null,
    }
    check('directed prompt produced a new turn on the target child only and claimed inbox message with user source tied to requestId', childTurnsAfter === childTurnsBefore + 1 && directReq.sessionId === childId && directUserTexts.includes('请把标题改短并引用任务 task-1') && directClaim?.messageSource?.kind === 'user' && directClaim?.messageSource?.rpcId === directPrompt.requestId, facts.targetedPrompt.outcome)
    check('directed prompt receipt messageId matches the target inbox claim messageId', directClaim !== null && directClaim.messageId === directPrompt.raw.value.messageId, { receipt: directPrompt.raw.value, claimMessageId: directClaim?.messageId })
    check('target member edit changed task-1 to revision 3 in_progress with same owner and edited description', taskEdited.revision === 3 && taskEdited.status === 'in_progress' && taskEdited.ownerId === childId && taskEdited.ownerName === 'xiaowang' && taskEdited.description.includes('BIND06_EDIT_TOKEN') && childEditToolCall?.isError === false, taskEdited)

    const taskHistory = sessionEvents(gen1, rootId, 'team/task').map((event) => ({ seq: event.seq, ...event.data.task }))
    facts.taskHistory = taskHistory.map((task) => ({ revision: task.revision, status: task.status, ownerId: task.ownerId ?? null, ownerName: task.ownerName ?? null, description: short(task.description, 160) }))
    check('durable team/task history records revision 1 pending → 2 assigned xiaowang → 3 edited', taskHistory.length === 3 && taskHistory[0].revision === 1 && taskHistory[0].status === 'pending' && taskHistory[1].revision === 2 && taskHistory[1].ownerName === 'xiaowang' && taskHistory[2].revision === 3 && taskHistory[2].ownerName === 'xiaowang' && taskHistory[2].description.includes('BIND06_EDIT_TOKEN'), facts.taskHistory)

    // ---- Target busy: hold one turn, send a second directed prompt -------
    await gen1.setControl({ releaseMember: false })
    const turnsBeforeBusy = turnStarts(gen1, childId).length
    const rootTurnsBeforeBusy = turnStarts(gen1, rootId).length
    const holdPrompt = await promptChild(gen1, childId, 'MEMBER_HOLD: 请保持处理中，用于验证成员忙碌时另一条定向消息。', 'queue')
    check('hold prompt accepted with inbox receipt on target', holdPrompt.raw.ok === true && typeof holdPrompt.raw.value?.messageId === 'string', holdPrompt.raw)
    await waitFor(() => adapterRequests(gen1, childId).find((req) => req.trigger === 'MEMBER_HOLD') ?? null, { label: 'MEMBER_HOLD adapter request' })
    await waitFor(() => turnStarts(gen1, childId).length === turnsBeforeBusy + 1, { label: 'target hold turn start' })
    const busyState = await gen1.rpcRaw('session/state', { request: { sessionId: childId } })
    check('target reports running=true while its held turn is open', busyState.ok === true && busyState.value?.running === true, busyState)
    const busyPrompt = await promptChild(gen1, childId, 'MEMBER_BUSY_SECOND: 忙碌期间发送的定向消息，请排队并在后续回合回复。', 'queue')
    const turnsDuringHold = turnStarts(gen1, childId).length
    facts.busyTarget = {
      holdReceipt: holdPrompt.raw,
      stateWhileBusy: busyState,
      busyReceipt: busyPrompt.raw,
      turnsBeforeBusy,
      turnsDuringHold,
    }
    check('directed prompt to a busy target is accepted with a queue receipt, not lost or rerouted to root', busyPrompt.raw.ok === true && typeof busyPrompt.raw.value?.messageId === 'string' && turnsDuringHold === turnsBeforeBusy + 1, facts.busyTarget)
    const childTurnsBeforeRelease = turnStarts(gen1, childId).length
    await gen1.setControl({ releaseMember: true })
    await waitAssistant(gen1, childId, 'MEMBER_HOLD_RELEASED_ACK:', { label: 'MEMBER_HOLD_RELEASED_ACK' })
    await waitAssistant(gen1, childId, 'MEMBER_BUSY_SECOND_ACK:', { label: 'MEMBER_BUSY_SECOND_ACK' })
    await waitIdle(gen1, childId)
    const busyReq = adapterRequests(gen1, childId).find((req) => req.trigger === 'MEMBER_BUSY_SECOND') ?? null
    const turnsAfterBusy = turnStarts(gen1, childId).length
    const rootTurnsAfterBusy = turnStarts(gen1, rootId).length
    const busyClaim = inboxClaims(gen1, childId).find((claim) => claim.messageId === busyPrompt.raw.value?.messageId) ?? null
    const rootClaimsAfterBusy = inboxClaims(gen1, rootId)
    const rootBusyUserClaims = rootClaimsAfterBusy.filter((claim) => claim.messageSource?.kind === 'user' && (claim.messageText ?? '').includes('MEMBER_BUSY_SECOND'))
    const rootSettledNotices = rootClaimsAfterBusy.filter((claim) => claim.messageSource?.kind === 'subagent-settled')
    facts.busyTarget.outcome = {
      turnsAfterBusy,
      childTurnsBeforeRelease,
      busyRequestFile: busyReq ? `gen1/${busyReq.snapshotFile}` : null,
      busyRequestSessionId: busyReq?.sessionId ?? null,
      busyClaim: busyClaim ? { messageId: busyClaim.messageId, turn: busyClaim.turn, messageSource: busyClaim.messageSource } : null,
      busyClaimMatchesReceiptId: busyClaim?.messageId === busyPrompt.raw.value?.messageId,
      busyClaimSourceRpcIdMatchesRequestId: busyClaim?.messageSource?.rpcId === busyPrompt.requestId,
      rootBusyUserClaimCount: rootBusyUserClaims.length,
      rootSettledNoticeCount: rootSettledNotices.length,
      rootTurnsBeforeBusy,
      rootTurnsAfterBusy,
    }
    check('queued directed prompt to busy target ran a later turn on the same childSessionId after release and was not routed to root as user input', busyReq !== null && busyReq.sessionId === childId && turnsAfterBusy === turnsBeforeBusy + 2 && busyClaim?.messageId === busyPrompt.raw.value.messageId && busyClaim?.turn === turnsBeforeBusy + 2 && busyClaim?.messageSource?.kind === 'user' && busyClaim?.messageSource?.rpcId === busyPrompt.requestId && rootBusyUserClaims.length === 0, facts.busyTarget.outcome)

    // ---- Nonexistent child failure shape ---------------------------------
    const ghostPrompt = await promptChild(gen1, randomUUID(), 'GHOST_TARGET: 不存在子会话，预期明确失败。')
    facts.ghostRemotePrompt = ghostPrompt.raw
    check('subagents/prompt to unknown childSessionId fails explicitly with coded error and no receipt', ghostPrompt.raw.ok === false && typeof ghostPrompt.raw.error?.code === 'string' && ghostPrompt.raw.value?.messageId === undefined, ghostPrompt.raw)

    // ---- Invalid/not-allowed agent_preset via real subagent tool ---------
    const catalogBeforeBad = (await readProjection(gen1, rootId)).values.subagentCatalog
    const badSeq = latestSeq(gen1, rootId)
    const badPrompt = await promptRoot(gen1, rootId, 'ROOT_BAD_PRESET: 请尝试用不在 allowedAgentPresets 内的 no996-team-lead 预设派发成员。')
    check('root invalid-preset attempt accepted for model step', badPrompt.raw.ok === true && badPrompt.raw.value?.accepted === true, badPrompt.raw)
    await waitAssistant(gen1, rootId, 'ROOT_BAD_PRESET_DONE:', { afterSeq: badSeq, label: 'ROOT_BAD_PRESET_DONE' })
    const badCall = await waitFor(() => toolRecords(gen1, rootId).find((record) => record.name === 'subagent' && record.args?.name === 'bad-preset-member') ?? null, { label: 'bad preset subagent tool record' })
    const catalogAfterBad = (await readProjection(gen1, rootId)).values.subagentCatalog
    facts.badPreset = {
      isError: badCall.isError,
      resultText: short(badCall.resultText, 600),
      args: badCall.args,
      catalogCountBefore: catalogBeforeBad.length,
      catalogCountAfter: catalogAfterBad.length,
      catalogNamesAfter: catalogAfterBad.map((entry) => entry.name),
    }
    check('subagent with out-of-allowed agent_preset fails as errored tool result and creates no child', badCall.isError === true && catalogAfterBad.length === catalogBeforeBad.length && catalogAfterBad.every((entry) => entry.name !== 'bad-preset-member'), facts.badPreset)

    // =====================================================================
    // 4. Pre-start agentPresets/select flow on a blank session
    // =====================================================================
    const blankCreated = await gen1.rpc('session/create', { request: { cwd: workspaceDir } })
    const prestartId = blankCreated.sessionId
    await saveRpc('gen1-blank-session-create', blankCreated)
    const selectRaw = await gen1.rpcRaw('agentPresets/select', { agentId: prestartId, agentPreset: COMMANDER_PRESET })
    await saveRpc('gen1-prestart-agentPresets-select', selectRaw)
    const composedPre = await gen1.rpcRaw('agentPresets/composed', { agentId: prestartId })
    check('agentPresets/select before start switches a blank session to no996-team-lead', selectRaw.ok === true && composedPre.ok === true && composedPre.value === COMMANDER_PRESET, { selectRaw, composedPre })
    await gen1.rpc('session/selectModel', { request: { sessionId: prestartId, provider: PROVIDER, model: MODEL } })
    const preSeq = latestSeq(gen1, prestartId)
    const prePrompt = await promptRoot(gen1, prestartId, 'PRESET_SELECT_CHECK: 请确认该会话已实际采用总指挥预设。')
    check('pre-start selected session accepts prompt', prePrompt.raw.ok === true && prePrompt.raw.value?.accepted === true, prePrompt.raw)
    await waitAssistant(gen1, prestartId, 'PRESET_SELECT_ACK:', { afterSeq: preSeq, label: 'PRESET_SELECT_ACK' })
    const preReq = await waitFor(() => adapterRequests(gen1, prestartId).find((req) => req.trigger === 'PRESET_SELECT_CHECK') ?? null, { label: 'PRESET_SELECT_CHECK adapter request' })
    const preSummary = extractRequestSummary(gen1, preReq)
    facts.prestartSelect = {
      sessionId: prestartId,
      create: blankCreated,
      select: selectRaw,
      composedBefore: composedPre,
      requestFile: preSummary.file,
      subagentPropertyNames: preSummary.subagentPropertyNames,
      agentPresetEnum: preSummary.agentPresetProperty?.enum ?? null,
      commanderPersonaPresent: preSummary.commanderPersonaPresent,
    }
    check('pre-start selected session actually adopts commander persona and allowedAgentPresets enum on first model request', preSummary.commanderPersonaPresent === true && JSON.stringify(preSummary.agentPresetProperty?.enum) === JSON.stringify(expectedAllowed), facts.prestartSelect)

    // Same bootstrap sequence as the workgroup. No model input before enabling Team.
    const createdTeam = await gen1.rpc('session/create', { request: { agentPreset: COMMANDER_PRESET } })
    const teamId = createdTeam.sessionId
    await gen1.rpc('agentTeams/setEnabled', { agentId: teamId, enabled: true })
    const initial = (await readProjection(gen1, teamId)).values
    check('new team starts with the right lead and empty native board', initial.agentPreset === COMMANDER_PRESET && initial.agentTeam.enabled && initial.agentTeam.tasks.length === 0, initial.agentTeam)
    await gen1.rpc('session/selectModel', { request: { sessionId: teamId, provider: PROVIDER, model: MODEL } })
    const collab = await promptRoot(gen1, teamId, 'ROOT_COLLABORATE: 请创作并审核一条标题。')
    check('one prompt starts the collaboration', collab.raw.value?.accepted === true, collab.raw)
    await waitAssistant(gen1, teamId, 'ROOT_DELIVERY: 春风入杯', { afterSeq: 0, label: 'review delivered to lead' })
    const result = (await readProjection(gen1, teamId)).values
    const author = result.subagentCatalog.find((entry) => entry.name === 'author')
    const reviewer = result.subagentCatalog.find((entry) => entry.name === 'reviewer')
    check('one prompt created two different native children', result.subagentCatalog.length === 2 && author?.id && reviewer?.id && author.id !== reviewer.id, result.subagentCatalog)
    check('author completed the assigned task', result.agentTeam.tasks.length === 1 && result.agentTeam.tasks[0].status === 'completed' && result.agentTeam.tasks[0].ownerId === author.id, result.agentTeam)
    for (const [id, preset, target] of [[author.id, COPYWRITER_PRESET, 'reviewer'], [reviewer.id, 'no996-review', 'lead']]) {
      const child = (await readProjection(gen1, id)).values
      check(`child uses ${preset}`, child.agentPreset === preset, child.agentPreset)
      const records = toolRecords(gen1, id)
      check(`${preset} handed off to ${target}`, records.some((call) => call.name === 'send_message' && !call.isError && call.args.agent === target), records)
    }
    check('reviewer reads the same board', toolRecords(gen1, reviewer.id).some((call) => call.name === 'team_task_get' && !call.isError && call.resultText.includes('completed')))
    check('other lead still owns independent board', (await readProjection(gen1, rootId)).values.agentTeam.tasks[0].ownerId === childId)

    // A signed-in owner explicitly applies a fixed plan. No root prompt,
    // sidebar retention, invented caller or real model is involved.
    const batch = async (action, body, cookie = gen1.cookie) => {
      const res = await fetch(gen1.origin + '/local/v1/stage3/batch/' + action, {
        method: 'POST', headers: { origin: gen1.origin, cookie, 'content-type':'application/json' },
        body: JSON.stringify(body),
      })
      return { status: res.status, body: await res.json().catch(() => null) }
    }
    const brief = { topic: '合成样例，不调用外部资源', draftText: '合成待审稿：春风入杯。' }
    const childPlan = { leadSessionId: author.id, rows: buildStudioBatchTemplate('quick', brief) }
    check('anonymous preview refused', [401,403].includes((await batch('preview', childPlan, '')).status))
    const childPreview = await batch('preview', childPlan)
    assert.equal(childPreview.status, 200)
    assert.equal(childPreview.body.data.valid, false)
    assert.ok(childPreview.body.data.issues.some(issue => issue.code === 'LEAD_INVALID'))
    const childConfirm = await batch('confirm', { ...childPlan, clientMutationId: randomUUID(), planDigest: childPreview.body.data.planDigest })
    check('child cannot start a separate tree', childConfirm.status === 409 && childConfirm.body.error.code === 'BATCH_PLAN_BLOCKED', childConfirm)
    for (const [architecture, names] of [['quick',['creator']], ['parallel',['text','image']], ['delivery',['planner','text','image','review']]]) {
      const {sessionId} = await gen1.rpc('session/create', {request:{agentPreset:COMMANDER_PRESET}})
      await gen1.rpc('session/selectModel', {request:{sessionId,provider:PROVIDER,model:MODEL}})
      const plan = { leadSessionId: sessionId, rows: buildStudioBatchTemplate(architecture, brief) }
      const disabled = await batch('preview', plan)
      await gen1.rpc('agentTeams/setEnabled', {agentId:sessionId, enabled:true})
      check(`${architecture}: cannot provide own caller`, (await batch('preview', { ...plan, caller: teamId })).status === 400)
      const preview = await batch('preview', plan)
      check(`${architecture}: preview is valid`, preview.status === 200 && preview.body?.data?.valid === true, preview)
      check(`${architecture}: disabled lead rejected`, disabled.body?.data?.valid === false && disabled.body.data.issues.some(issue => issue.code === 'TEAM_DISABLED'), disabled)
      const { planDigest } = preview.body.data
      assert.match(planDigest, /^[a-f0-9]{64}$/)
      const before = (await readProjection(gen1, sessionId)).values
      assert.equal(before.agentTeam.tasks.length, 0)
      assert.equal(before.subagentCatalog?.length ?? 0, 0)
      const requests = [1,2].map(() => ({ ...plan, planDigest, clientMutationId: randomUUID() }))
      check(`${architecture}: anonymous confirm refused`, [401,403].includes((await batch('confirm', requests[0], '')).status))
      check(`${architecture}: cannot provide own preset`, (await batch('confirm', { ...requests[0], preset: COMMANDER_PRESET })).status === 400)
      const attempts = await Promise.all(requests.map(body => batch('confirm', body)))
      check(`${architecture}: one admission on double click`, attempts.some(r => r.status === 200) && attempts.some(r => r.status === 409), attempts)
      const accepted = attempts.findIndex(r => r.status === 200)
      const data = attempts[accepted].body.data
      assert.equal(data.status, 'accepted')
      assert.equal(data.rootSessionId, sessionId)
      assert.equal(data.clientMutationId, requests[accepted].clientMutationId)
      assert.equal(data.planDigest, planDigest)
      assert.deepEqual(data.rows.map(row => row.rowId), names)
      assert.deepEqual(data.rows.map(row => row.actionId), plan.rows.map(row => row.actionId))
      const board = (await readProjection(gen1, sessionId)).values
      const tasks = board.agentTeam.tasks
      check(`${architecture}: real native catalog and board`, names.length === board.subagentCatalog.length && names.length === tasks.length && data.rows.every((row,i) => board.subagentCatalog.some(c => c.id === row.memberId && c.name === row.memberName) && row.taskId === tasks[i].id), board.agentTeam)
      check(`${architecture}: active tasks owned by real child IDs`, tasks.every((task,i) => task.blockedBy.length || task.ownerId === data.rows[i].memberId), tasks)
      if (architecture === 'delivery') assert.deepEqual(tasks.map(task => task.blockedBy), [[],[tasks[0].id],[tasks[0].id],[tasks[1].id,tasks[2].id]])
      for (const row of data.rows) {
        const preset = (await readProjection(gen1, row.memberId)).values.agentPreset
        assert.equal(preset, row.actionId === 'copy:review' ? 'no996-review' : COPYWRITER_PRESET)
        assert.equal(preset, row.presetId)
        if (architecture !== 'delivery') await waitAssistant(gen1, row.memberId, 'BIND06_PLAIN_REPLY')
      }
      if (architecture === 'delivery') {
        await waitAssistant(gen1, data.rows[3].memberId, 'NATIVE_REVIEW_DONE')
        const updated = (await readProjection(gen1, sessionId)).values.agentTeam.tasks
        check('native handoff unblocks real workers and independent review', updated.every((task,i) => task.status === 'completed' && task.ownerId === data.rows[i].memberId), updated)
        for (const row of data.rows) assert.ok(toolRecords(gen1, row.memberId).some(call => call.name === 'skill' && call.args.name === row.skill.name && !call.isError))
      }
      const leadCalls = entries(gen1).filter(e => e.kind === 'adapter-request' && e.sessionId === sessionId && !e.purpose)
      // A send_message may reactivate an idle worker. DSH can issue a native
      // settlement notice to the lead for that subsequent activation; only
      // those notices may wake it, never a synthetic root initialization turn.
      check(`${architecture}: no lead prompt or lead tool dispatch`, toolRecords(gen1, sessionId).length === 0 &&
        (architecture === 'delivery' || leadCalls.length === 0) && leadCalls.every(call => {
          const first = snapshot(gen1, call).messages.find(m => m.role === 'user')
          return first?.source?.kind === 'subagent-settled' && data.rows.some(row => row.memberId === first.source.senderSessionId)
        }))
      assert.deepEqual(await batch('confirm', requests[accepted]), attempts[accepted])
      const retry = await batch('confirm', { ...requests[accepted], clientMutationId: randomUUID() })
      check(`${architecture}: new confirmation on occupied lead refused`, retry.status === 409 && retry.body.error.issues.some(issue => issue.code === 'LEAD_OCCUPIED'), retry)
    }

    const gen1Summary = {
      rootId,
      childId,
      prestartId,
      catalog: projectionAfterSpawn.values.subagentCatalog,
      taskRevision: taskEdited.revision,
      taskDescription: taskEdited.description,
      taskHistory: facts.taskHistory,
    }
    await saveEvidence('gen1-summary.json', gen1Summary)
    await writeFile(join(verifyRun, 'facts.json'), JSON.stringify(facts, null, 2) + '\n')

    // =====================================================================
    // 5. Restart same temp DSH_HOME: preset/catalog/task binding persists
    // =====================================================================
    await gen1.host.stop()
    active = null
    await sleep(400)
    active = await launch(2)
    const gen2 = active
    const projectionGen2 = await readProjection(gen2, rootId)
    const projectionGen2File = await saveRpc('gen2-projection-after-restart', projectionGen2)
    const taskGen2 = projectionGen2.values?.agentTeam?.tasks?.[0]
    const catalogGen2 = projectionGen2.values?.subagentCatalog ?? []
    facts.restart = {
      projectionFile: projectionGen2File,
      rootAgentPreset: projectionGen2.values?.agentPreset,
      catalog: catalogGen2,
      task: taskGen2,
    }
    check('after Host restart root projection preserves commander preset, child catalog and edited task owner/description', projectionGen2.values?.agentPreset === COMMANDER_PRESET && catalogGen2.length === 1 && catalogGen2[0].id === childId && catalogGen2[0].name === 'xiaowang' && taskGen2?.revision === 3 && taskGen2?.ownerId === childId && (taskGen2?.description ?? '').includes('BIND06_EDIT_TOKEN'), { rootAgentPreset: projectionGen2.values?.agentPreset, catalogGen2, taskGen2 })

    const childProjGen2Raw = await gen2.rpcRaw('session/projections', { request: { sessionId: childId } })
    const childProjGen2File = await saveRpc('gen2-child-projections-after-restart', childProjGen2Raw)
    facts.restart.childProjection = { file: childProjGen2File, ok: childProjGen2Raw.ok, agentPreset: childProjGen2Raw.ok ? childProjGen2Raw.value?.values?.agentPreset ?? null : null, agentPresetSelectable: childProjGen2Raw.ok ? childProjGen2Raw.value?.values?.agentPresetSelectable ?? null : null }
    check('after Host restart child projection still returns values.agentPreset=no996-text', childProjGen2Raw.ok === true && childProjGen2Raw.value?.values?.agentPreset === COPYWRITER_PRESET, facts.restart.childProjection)

    const childPageGen2 = await childPage(gen2, rootId, childId)
    const childPageGen2File = await saveRpc('gen2-child-session-page-after-restart', childPageGen2)
    const pageGen2Events = Array.isArray(childPageGen2.records) ? childPageGen2.records.filter((record) => record.type === 'event').map((record) => record.event) : []
    const presetEventsGen2 = pageGen2Events.filter((event) => event?.type === 'agent-preset/selected')
    facts.restart.childPage = { file: childPageGen2File, presetSelectedEvents: presetEventsGen2, mentionsEditAck: JSON.stringify(childPageGen2).includes('MEMBER_DIRECT_EDIT_ACK') }
    check('after Host restart child session/events still has durable agent-preset/selected and edited history', presetEventsGen2.some((event) => event.data?.agentPreset === COPYWRITER_PRESET) && JSON.stringify(childPageGen2).includes('MEMBER_DIRECT_EDIT_ACK'), facts.restart.childPage)

    const composedPrestartGen2 = await gen2.rpcRaw('agentPresets/composed', { agentId: prestartId })
    const prestartProjGen2Raw = await gen2.rpcRaw('session/projections', { request: { sessionId: prestartId } })
    await saveRpc('gen2-prestart-composed', composedPrestartGen2)
    await saveRpc('gen2-prestart-projections', prestartProjGen2Raw)
    facts.restart.prestart = {
      composed: composedPrestartGen2,
      projectionAgentPreset: prestartProjGen2Raw.ok ? prestartProjGen2Raw.value?.values?.agentPreset ?? null : null,
      projectionOk: prestartProjGen2Raw.ok,
    }
    check('after Host restart pre-start selected session retains commander preset in composed/projection', composedPrestartGen2.ok === true && composedPrestartGen2.value === COMMANDER_PRESET && prestartProjGen2Raw.ok === true && prestartProjGen2Raw.value?.values?.agentPreset === COMMANDER_PRESET, facts.restart.prestart)

    // Final root prompt after restart remains under commander allowedAgentPresets
    const restartSeq2 = latestSeq(gen2, rootId)
    const restartPrompt = await promptRoot(gen2, rootId, 'ROOT_AFTER_RESTART: 重启后请以总指挥身份回复。')
    check('persisted root accepts prompt after restart', restartPrompt.raw.ok === true && restartPrompt.raw.value?.accepted === true, restartPrompt.raw)
    await waitAssistant(gen2, rootId, 'ROOT_RESTART_ACK:', { afterSeq: restartSeq2, label: 'ROOT_RESTART_ACK' })
    const restartReq = await waitFor(() => adapterRequests(gen2, rootId).find((req) => req.trigger === 'ROOT_AFTER_RESTART') ?? null, { label: 'ROOT_AFTER_RESTART adapter request' })
    const restartSummary = extractRequestSummary(gen2, restartReq)
    facts.restart.rootRequest = {
      file: restartSummary.file,
      agentPresetEnum: restartSummary.agentPresetProperty?.enum ?? null,
      commanderPersonaPresent: restartSummary.commanderPersonaPresent,
    }
    check('restarted root still runs commander persona and allowedAgentPresets enum', restartSummary.commanderPersonaPresent === true && JSON.stringify(restartSummary.agentPresetProperty?.enum) === JSON.stringify(expectedAllowed), facts.restart.rootRequest)

    await writeFile(join(verifyRun, 'facts.json'), JSON.stringify(facts, null, 2) + '\n')
  } catch (error) {
    failure = error
  } finally {
    if (active !== null) {
      try { await active.host.stop() } catch (error) { note('host stop error', String(error)) }
      active = null
    }
    const passed = checks.filter((item) => item.ok === true).length
    const failed = checks.filter((item) => item.ok === false)
    const summary = {
      suite: 'phase3-step06-role-binding-probe',
      startedAt: verifyRun,
      finishedAt: new Date().toISOString(),
      outcome: failure === null ? 'PASS' : 'FAIL',
      failure: failure === null ? null : sanitize(String(failure?.stack ?? failure)).slice(0, 4000),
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
    t.diagnostic(`BIND06 verifyRun=${verifyRun} outcome=${summary.outcome} passed=${passed} failed=${failed.length}`)
    if (failure !== null) t.diagnostic(String(failure?.stack ?? failure))
  }
  assert.equal(failure, null, failure === null ? undefined : String(failure?.message ?? failure))
})
