/**
 * F3 — memory Host refine: source-level contract, orchestration and HTTP
 * route tests for the split of `plugins/workbench-memory/src/host.js`
 * into `plugins/workbench-memory/src/server/*`.
 *
 * No built artifact is required: this test imports the source entry directly
 * (Node type stripping) and mounts its registered prefix route on a real
 * loopback `node:http` server with only temp directories. It verifies that
 * MyBrain stays the single formal store, auto-recall/pause/restore keep their
 * honest state machine, admission/error contracts are unchanged and the Host
 * entry remains a small composition root.
 */
import assert from 'node:assert/strict'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, parse as parsePath, resolve } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import * as contract from '../../../plugins/workbench-memory/src/server/contract.js'
import * as httpLayer from '../../../plugins/workbench-memory/src/server/http.js'
import * as settingsStore from '../../../plugins/workbench-memory/src/server/settings-store.js'
import * as autoLayer from '../../../plugins/workbench-memory/src/server/auto.js'
import * as bridgeLayer from '../../../plugins/workbench-memory/src/server/native-bridge.js'
import * as hostModule from '../../../plugins/workbench-memory/src/host.js'
import { MEMORY_CONTEXT_NAME } from '../../../plugins/workbench-memory/src/native.js'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const OPEN_SIGNAL = new AbortController().signal

function makeTemp(t, prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 }))
  return dir
}

/* ------------------------------ pure contract ------------------------------ */

test('contract: root/settings resolution stays explicit, fail-closed and pinned-aware', (t) => {
  const temp = makeTemp(t, 'no996-nwm-contract-')
  const settingsDir = join(temp, 'settings')
  const resolvedSettingsDir = resolve(settingsDir)
  assert.deepEqual(contract.resolveSettingsLocation({ [contract.SETTINGS_DIR_ENV]: settingsDir }), {
    dir: resolvedSettingsDir,
    file: join(resolvedSettingsDir, contract.SETTINGS_FILE_NAME),
    source: 'explicit',
    error: null,
  })
  assert.deepEqual(contract.resolveSettingsLocation({ [contract.SETTINGS_DIR_ENV]: 'relative/settings' }), {
    dir: null,
    file: null,
    source: 'explicit',
    error: 'SETTINGS_DIR_NOT_ABSOLUTE',
  })
  assert.equal(
    contract.resolveSettingsLocation({ [contract.SETTINGS_DIR_ENV]: parsePath(resolve(temp)).root }).error,
    'SETTINGS_DIR_UNSAFE',
  )
  const dsh = contract.resolveSettingsLocation({ DSH_HOME: join(temp, 'dsh') })
  assert.equal(dsh.source, 'dsh-home')
  assert.equal(dsh.file, join(resolve(temp), 'dsh', contract.SETTINGS_DSH_SUBDIR, contract.SETTINGS_FILE_NAME))
  assert.equal(contract.resolveSettingsLocation({ DSH_HOME: 'relative' }).error, 'SETTINGS_DIR_NOT_ABSOLUTE')
  assert.deepEqual(contract.resolveSettingsLocation({}), { dir: null, file: null, source: null, error: null })

  assert.equal(contract.validateDataRoot(undefined, {}, process.platform).code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(contract.validateDataRoot('   ', {}, process.platform).code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(contract.validateDataRoot('relative/path', {}, process.platform).code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(contract.validateDataRoot(join(temp, 'nul\u0000root'), {}, process.platform).code, 'DATA_ROOT_UNSAFE')
  assert.equal(contract.validateDataRoot(parsePath(resolve(temp)).root, {}, process.platform).code, 'DATA_ROOT_UNSAFE')
  assert.equal(contract.validateDataRoot(homedir(), {}, process.platform).code, 'DATA_ROOT_UNSAFE')
  assert.equal(
    contract.validateDataRoot(join(temp, 'space'), { DSH_HOME: join(temp, 'space') }, process.platform).code,
    'DATA_ROOT_UNSAFE',
  )

  const space = join(temp, 'space')
  assert.deepEqual(contract.validateDataRoot(space, {}, process.platform), { ok: true, root: resolve(space) })
  assert.equal(contract.validateDataRoot(join(space, 'MyBrain'), {}, process.platform).code, 'DATA_ROOT_INSIDE_MYBRAIN')
  assert.equal(contract.validateDataRoot(join(space, 'mybrain', 'memory'), {}, 'win32').code, 'DATA_ROOT_INSIDE_MYBRAIN')
  assert.equal(
    contract.validateDataRoot(join(space, 'workbench', 'memory-engine', 'nested'), {}, process.platform).code,
    'DATA_ROOT_INSIDE_ENGINE',
  )
  assert.equal(
    contract.validateDataRoot(join(space, '超级AI助理', '01-关于我'), {}, process.platform).code,
    'DATA_ROOT_INSIDE_KNOWLEDGE',
  )
  // A normal space root that contains both MyBrain and a sibling knowledge library stays allowed.
  mkdirSync(join(space, 'MyBrain'), { recursive: true })
  mkdirSync(join(space, '超级AI助理'), { recursive: true })
  assert.equal(contract.validateDataRoot(space, {}, process.platform).ok, true)
  // A knowledge marker in the candidate or an ancestor is refused without creating anything.
  const marked = join(temp, 'marked')
  mkdirSync(join(marked, '.no996'), { recursive: true })
  writeFileSync(join(marked, '.no996', 'knowledge-state.json'), '{"version":1}')
  assert.equal(
    contract.validateDataRoot(join(marked, 'nested', 'deeper'), {}, process.platform).code,
    'DATA_ROOT_INSIDE_KNOWLEDGE',
  )
  assert.equal(contract.validateDataRoot(marked, {}, process.platform).code, 'DATA_ROOT_INSIDE_KNOWLEDGE')
  assert.equal(existsSync(join(marked, 'nested')), false, 'validation never creates directories')

  const settingsDir2 = join(temp, 'settings-file')
  mkdirSync(settingsDir2, { recursive: true })
  const settingsFile = join(settingsDir2, contract.SETTINGS_FILE_NAME)
  const rootA = join(temp, 'root-a')
  const rootB = join(temp, 'root-b')
  const rootC = join(temp, 'root-c')
  const env = {
    [contract.SETTINGS_DIR_ENV]: settingsDir2,
    [contract.DATA_ROOT_ENV]: rootB,
    [contract.FALLBACK_DATA_ROOT_ENV]: rootC,
  }
  assert.equal(contract.resolveDataRoot({}, {}, process.platform).code, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(contract.resolveDataRoot({ dataRoot: 'relative' }, {}, process.platform).code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(contract.resolveDataRoot({}, env, process.platform).source, `env:${contract.DATA_ROOT_ENV}`)
  assert.equal(contract.resolveDataRoot({}, env, process.platform).root, resolve(rootB))
  assert.equal(
    contract.resolveDataRoot({}, { [contract.FALLBACK_DATA_ROOT_ENV]: rootC }, process.platform).source,
    `env:${contract.FALLBACK_DATA_ROOT_ENV}`,
  )
  assert.equal(contract.resolveDataRoot({ dataRoot: rootA }, env, process.platform).source, 'config')
  writeFileSync(settingsFile, JSON.stringify({ dataRoot: rootA }))
  assert.deepEqual(contract.resolveDataRoot({}, { [contract.SETTINGS_DIR_ENV]: settingsDir2 }, process.platform), {
    configured: true,
    root: resolve(rootA),
    source: 'settings',
    code: null,
  })
  const location = contract.resolveSettingsLocation({ [contract.SETTINGS_DIR_ENV]: settingsDir2 })
  assert.equal(
    contract.resolveRootState({}, { [contract.SETTINGS_DIR_ENV]: settingsDir2 }, process.platform, location).pinned,
    false,
  )
  assert.equal(contract.resolveRootState({ dataRoot: rootA }, {}, process.platform, location).pinned, true)
  assert.equal(
    contract.resolveRootState({}, { [contract.DATA_ROOT_ENV]: rootB }, process.platform, location).pinned,
    true,
  )
  writeFileSync(settingsFile, '{broken')
  assert.equal(
    contract.resolveDataRoot({}, { [contract.SETTINGS_DIR_ENV]: settingsDir2 }, process.platform).code,
    'SETTINGS_INVALID',
  )
  writeFileSync(settingsFile, JSON.stringify({ dataRoot: '   ' }))
  assert.equal(
    contract.resolveDataRoot({}, { [contract.SETTINGS_DIR_ENV]: settingsDir2 }, process.platform).code,
    'SETTINGS_INVALID',
  )
})

test('contract: meta locks pinned/read-only roots and reports capabilities from real state only', () => {
  const location = {
    dir: '/tmp/settings',
    file: '/tmp/settings/no996-workbench-memory.json',
    source: 'explicit',
    error: null,
  }
  const configured = contract.buildMeta({
    resolution: { configured: true, root: resolve('/tmp/data'), source: 'settings', code: null, pinned: false },
    settingsLocation: location,
    nativeHooksActive: true,
    hasAuto: true,
  })
  assert.deepEqual(configured.plugin, {
    id: contract.PLUGIN_ID,
    version: contract.PLUGIN_VERSION,
    name: 'no996-workbench-memory',
  })
  assert.equal(configured.configured, true)
  assert.equal(configured.rootSource, 'settings')
  assert.equal(configured.rootError, null)
  assert.equal(configured.principalId, 'local-owner')
  assert.equal(configured.rootPinned, false)
  assert.equal(configured.rootLocked, false)
  assert.equal(configured.settingsEditable, true)
  assert.equal(configured.settingsStoreAvailable, true)
  assert.equal(configured.settingsStoreSource, 'explicit')
  assert.equal(configured.settingsStoreError, null)
  assert.equal(configured.nativeTurnInjection, true)
  assert.equal(configured.crossHomeSharing, false)
  assert.deepEqual(configured.capabilities, {
    brainRoutes: true,
    engineRoutes: true,
    proposalReview: true,
    documentSave: true,
    traceRead: true,
    nativeRecall: true,
    shortNotes: true,
    knowledgeLink: true,
  })
  assert.deepEqual(configured.paths, {
    myBrain: 'MyBrain/',
    engineState: 'workbench/memory-engine/state.json',
    searchIndex: 'workbench/brain/search-index.sqlite',
  })
  const locked = contract.buildMeta({
    resolution: { configured: true, root: resolve('/tmp/data'), source: 'config', code: null, pinned: true },
    settingsLocation: location,
    nativeHooksActive: true,
    hasAuto: true,
  })
  assert.equal(locked.rootLocked, true)
  assert.equal(locked.rootPinned, true)
  assert.equal(locked.settingsEditable, false)
  assert.equal(locked.nativeTurnInjection, true)
  const readOnly = contract.buildMeta({
    resolution: { configured: true, root: resolve('/tmp/data'), source: 'settings', code: null, pinned: false },
    settingsLocation: location,
    readOnly: true,
    nativeHooksActive: true,
    hasAuto: false,
  })
  assert.equal(readOnly.rootLocked, true)
  assert.equal(readOnly.settingsEditable, false)
  assert.equal(readOnly.nativeTurnInjection, false)
  // Hook capability reflects installed native hooks; read-only auto is null so injection stays off.
  assert.equal(readOnly.capabilities.nativeRecall, true)
  assert.equal(readOnly.capabilities.brainRoutes, true)
  const noAuto = contract.buildMeta({
    resolution: { configured: true, root: resolve('/tmp/data'), source: 'settings', code: null, pinned: false },
    settingsLocation: location,
    nativeHooksActive: true,
    hasAuto: false,
  })
  assert.equal(noAuto.rootLocked, false)
  assert.equal(noAuto.nativeTurnInjection, false)
  assert.equal(noAuto.capabilities.nativeRecall, true)
  const unconfigured = contract.buildMeta({
    resolution: { configured: false, root: null, source: null, code: 'DATA_ROOT_UNCONFIGURED', pinned: false },
    settingsLocation: { dir: null, file: null, source: null, error: null },
    nativeHooksActive: true,
  })
  assert.equal(unconfigured.configured, false)
  assert.equal(unconfigured.dataRoot, null)
  assert.equal(unconfigured.principalId, null)
  assert.equal(unconfigured.settingsEditable, false)
  assert.equal(unconfigured.nativeTurnInjection, false)
  assert.equal(unconfigured.capabilities.brainRoutes, false)
  assert.equal(unconfigured.capabilities.nativeRecall, false)
  assert.equal(unconfigured.settingsStoreAvailable, false)
})

/* ------------------------------- HTTP helpers ------------------------------ */

test('http helpers: route classification, no-store framing and the 64 KiB JSON cap', async () => {
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory'), { kind: 'api-root', sub: '', rest: '' })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/'), { kind: 'api-root', sub: '', rest: '' })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/meta'), { kind: 'meta', sub: 'meta', rest: '' })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/config'), {
    kind: 'config',
    sub: 'config',
    rest: '',
  })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/brain/document/save'), {
    kind: 'brain',
    sub: 'brain/document/save',
    rest: 'document/save',
  })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/engine/traces'), {
    kind: 'engine',
    sub: 'engine/traces',
    rest: 'traces',
  })
  assert.deepEqual(httpLayer.routeOf('/api/workbench-memory/auto/overview'), {
    kind: 'auto',
    sub: 'auto/overview',
    rest: 'overview',
  })
  assert.equal(httpLayer.routeOf('/api/workbench-memory/brain').kind, 'unknown')
  assert.equal(httpLayer.routeOf('/api/workbench-memory/unknown').kind, 'unknown')
  assert.equal(httpLayer.routeOf('/api/workbench-memory-other/meta').kind, 'unknown')
  assert.equal(httpLayer.routeOf('/other').kind, 'unknown')
  assert.equal(httpLayer.routeOf(undefined).kind, 'unknown')

  const jsonRes = {
    writableEnded: false,
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(text) {
      this.text = text
      this.writableEnded = true
    },
  }
  httpLayer.sendJson(jsonRes, 200, { ok: true }, { allow: 'GET' })
  assert.equal(jsonRes.status, 200)
  assert.deepEqual(jsonRes.headers, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    allow: 'GET',
  })
  assert.equal(jsonRes.text, '{"ok":true}')
  const errRes = {
    writableEnded: false,
    writeHead(status, headers) {
      this.status = status
      this.headers = headers
    },
    end(text) {
      this.text = text
      this.writableEnded = true
    },
  }
  httpLayer.sendError(errRes, 403, 'READ_ONLY', '当前插件配置为只读模式')
  assert.deepEqual(JSON.parse(errRes.text), {
    error: { code: 'READ_ONLY', message: '当前插件配置为只读模式', action: 'none' },
  })
  const ended = {
    writableEnded: true,
    writeHead() {
      throw new Error('must not write an ended response')
    },
    end() {
      throw new Error('must not end an ended response')
    },
  }
  httpLayer.sendJson(ended, 200, {})

  assert.deepEqual(await httpLayer.parseJsonBody(Readable.from([])), { ok: true, body: undefined })
  assert.deepEqual(await httpLayer.parseJsonBody(Readable.from([Buffer.from('{"a":1}')])), {
    ok: true,
    body: { a: 1 },
  })
  assert.deepEqual(await httpLayer.parseJsonBody(Readable.from([Buffer.from('{bad json')])), { ok: false })
  await assert.rejects(
    () => httpLayer.parseJsonBody(Readable.from([Buffer.alloc(httpLayer.MAX_BODY_BYTES + 1, 0x61)])),
    (error) => error && error.code === 'BODY_TOO_LARGE',
  )
  assert.deepEqual(
    await httpLayer.parseJsonBody(Readable.from([Buffer.alloc(httpLayer.MAX_BODY_BYTES, 0x61)])),
    { ok: false },
    'exactly 64 KiB is accepted for parsing (invalid JSON is a 400, not a 413)',
  )
})

/* ----------------------------- settings store ----------------------------- */

test('settings store: atomic persistence, snapshot and best-effort rollback', (t) => {
  const temp = makeTemp(t, 'no996-nwm-settings-store-')
  const file = join(temp, 'nested', 'no996-workbench-memory.json')
  const rootA = join(temp, 'root-a')
  const rootB = join(temp, 'root-b')
  settingsStore.writeSettings(file, rootA)
  const first = readFileSync(file, 'utf8')
  assert.deepEqual(JSON.parse(first), { version: 1, dataRoot: rootA })
  assert.deepEqual(readdirSync(dirname(file)), ['no996-workbench-memory.json'], 'no temp file is left behind')

  const snapshot = settingsStore.snapshotSettingsFile(file)
  assert.equal(snapshot.exists, true)
  assert.equal(snapshot.text, first)
  settingsStore.writeSettings(file, rootB)
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { version: 1, dataRoot: rootB })
  settingsStore.restoreSettingsFile(file, snapshot)
  assert.equal(readFileSync(file, 'utf8'), first, 'rollback restores the previous settings bytes')

  const missing = join(temp, 'missing', 'settings.json')
  const missingSnapshot = settingsStore.snapshotSettingsFile(missing)
  assert.deepEqual(missingSnapshot, { exists: false, text: null })
  settingsStore.writeSettings(missing, rootA)
  settingsStore.restoreSettingsFile(missing, missingSnapshot)
  assert.equal(existsSync(missing), false, 'rollback removes a newly created file')

  const blocker = join(temp, 'blocker')
  writeFileSync(blocker, 'not a directory')
  assert.throws(
    () => settingsStore.writeSettings(join(blocker, 'settings.json'), rootA),
    (error) => error && error.code === 'SETTINGS_WRITE_FAILED',
  )
})

/* ---------------------------- auto orchestration --------------------------- */

test('auto orchestration: query terms and the knowledge provider wrapper keep scope and limits', async () => {
  const terms = autoLayer.searchTerms('公众号标题怎么排版，朋友圈开头不要用家人们。Homepage_Title v2')
  assert.ok(terms.length > 0 && terms.length <= 24)
  assert.ok(terms.includes('homepage_title'))
  assert.deepEqual(autoLayer.searchTerms(''), [])
  assert.deepEqual(autoLayer.searchTerms(undefined), [])
  assert.deepEqual(
    autoLayer.searchTerms('公众号标题怎么排版，朋友圈开头不要用家人们。Homepage_Title v2'),
    terms,
    'term extraction is deterministic',
  )

  const searches = []
  let service = {
    async searchAuthorized(term, options) {
      searches.push({ term, options })
      return {
        available: true,
        items: [
          { id: 'a', rel: 'r/a.md', score: 1 },
          { id: 'b', rel: 'r/b.md', score: 2 },
        ],
      }
    },
    resolve(ref, options) {
      return { available: true, ref, options }
    },
    offerCollection(input) {
      return { ok: true, input }
    },
    getSessionBinding(sessionId) {
      return { projectId: 'p1', pinned: [], sessionId }
    },
  }
  const provider = autoLayer.createKnowledgeProvider(() => service)
  const wrapped = provider()
  assert.ok(wrapped)
  assert.equal(provider(), wrapped, 'the wrapper is cached per service instance')
  const result = await wrapped.search('产品 规格', { limit: 1, scope: { projectId: 'p1' } })
  assert.equal(result.available, true)
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].id, 'b', 'higher score wins when hit counts tie')
  assert.ok(searches.length > 1, 'query plus extracted terms are searched')
  assert.deepEqual(searches[0].options, { limit: 1, scope: { projectId: 'p1' } })
  assert.deepEqual(wrapped.resolve('r/a.md', { scope: { projectId: 'p1' } }), {
    available: true,
    ref: 'r/a.md',
    options: { scope: { projectId: 'p1' } },
  })
  assert.deepEqual(wrapped.resolve('r/a.md'), { available: true, ref: 'r/a.md', options: undefined })
  assert.deepEqual(wrapped.offerCollection({ x: 1 }), { ok: true, input: { x: 1 } })
  assert.deepEqual(wrapped.getSessionBinding('s1'), { projectId: 'p1', pinned: [], sessionId: 's1' })

  service = {
    async search() {
      return { available: false, items: [] }
    },
    resolveAuthorized(ref, options) {
      return { authorized: true, ref, options }
    },
  }
  const fallback = provider()
  assert.notEqual(fallback, wrapped)
  assert.deepEqual(fallback.resolve('r/c.md'), { authorized: true, ref: 'r/c.md', options: undefined })
  assert.deepEqual(fallback.getSessionBinding('s2'), { projectId: null, pinned: [] })
  service = null
  assert.equal(provider(), null)
  const throwingProvider = autoLayer.createKnowledgeProvider(() => {
    throw new Error('knowledge service unavailable')
  })
  assert.equal(throwingProvider(), null)
})

test('auto overview: session filtering, limit clamps, pause/aggregate projection and honest errors', async () => {
  const state = {
    turns: [
      { turn: 1, sessionId: 'sA', status: 'completed' },
      { turn: 2, sessionId: 'sB', status: 'completed' },
      { turn: 3, sessionId: 'sA', status: 'carried', paused: true },
      { turn: 4, sessionId: 'sA', status: 'claimed' },
    ],
    notes: Array.from({ length: 20 }, (_, index) => ({
      id: `n${index + 1}`,
      sessionId: index % 2 === 0 ? 'sA' : 'sB',
    })),
    receipts: Array.from({ length: 20 }, (_, index) => ({
      id: `r${index + 1}`,
      sessionId: index % 2 === 0 ? 'sA' : 'sB',
    })),
    pendingPauses: [{ sessionId: 'sA' }],
    sessions: [
      { sessionId: 'sA', aggregate: true },
      { sessionId: 'sB', aggregate: false },
    ],
    sources: { k1: { id: 'k1' } },
    degraded: true,
    lastErrorCode: 'ENGINE_DEGRADED',
  }
  const status = { id: 'no996-memory-engine', recallActive: false }
  const settings = { autoRecall: true, retentionDays: 7, revision: 3 }
  const fakeAuto = {
    async status() {
      return status
    },
    async getSettings() {
      return settings
    },
    async listState() {
      return state
    },
  }
  const provider = { search: async () => ({ items: [] }), resolve: async () => ({}) }
  const overview = await autoLayer.readAutoOverview(fakeAuto, {
    sessionId: ' sA ',
    limit: 2,
    knowledgeProvider: () => provider,
    nativeTurnInjection: true,
    now: () => '2026-01-01T00:00:00.000Z',
  })
  assert.equal(overview.configured, true)
  assert.equal(overview.native, true)
  assert.equal(overview.nativeTurnInjection, true)
  assert.equal(overview.observedAt, '2026-01-01T00:00:00.000Z')
  assert.equal(overview.status, status)
  assert.equal(overview.settings, settings)
  assert.deepEqual(overview.turns.map((row) => row.turn), [4, 3])
  assert.equal(overview.activeTurn?.turn, 4)
  assert.equal(overview.paused, true)
  assert.equal(overview.aggregateEnabled, true)
  assert.equal(overview.knowledgeAvailable, true)
  assert.deepEqual(overview.notes.map((row) => row.id), [
    'n19',
    'n17',
    'n15',
    'n13',
    'n11',
    'n9',
    'n7',
    'n5',
    'n3',
    'n1',
  ])
  assert.deepEqual(overview.receipts.map((row) => row.id), [
    'r19',
    'r17',
    'r15',
    'r13',
    'r11',
    'r9',
    'r7',
    'r5',
    'r3',
    'r1',
  ])
  assert.equal(overview.sources, state.sources)
  assert.equal(overview.degraded, true)
  assert.equal(overview.lastErrorCode, 'ENGINE_DEGRADED')

  const all = await autoLayer.readAutoOverview(fakeAuto, {
    sessionId: 'sA',
    limit: 99,
    knowledgeProvider: () => null,
  })
  assert.deepEqual(all.turns.map((row) => row.turn), [4, 3, 1])
  assert.equal(all.knowledgeAvailable, false)
  assert.equal(all.nativeTurnInjection, false)
  const clampedLow = await autoLayer.readAutoOverview(fakeAuto, {
    sessionId: 'sA',
    limit: 0,
    knowledgeProvider: () => ({ search() {} }),
  })
  assert.deepEqual(clampedLow.turns.map((row) => row.turn), [4], 'limit below 1 clamps to one turn')
  assert.equal(clampedLow.knowledgeAvailable, false, 'a provider without resolve() is not available')
  const nonNumeric = await autoLayer.readAutoOverview(fakeAuto, { sessionId: 'sA', limit: 'nope' })
  assert.deepEqual(nonNumeric.turns.map((row) => row.turn), [4, 3, 1], 'non-numeric limit falls back to 10')
  const global = await autoLayer.readAutoOverview(fakeAuto, {
    limit: 99,
    knowledgeProvider: () => {
      throw new Error('boom')
    },
  })
  assert.deepEqual(global.turns.map((row) => row.turn), [4, 3, 2, 1])
  assert.equal(global.activeTurn, null)
  assert.equal(global.paused, false, 'space-wide overview has no session pause state')
  assert.equal(global.aggregateEnabled, false)
  assert.equal(global.knowledgeAvailable, false)

  const pausedAuto = {
    async status() {
      return status
    },
    async getSettings() {
      return settings
    },
    async listState() {
      return {
        turns: [{ turn: 9, sessionId: 'sC', status: 'assembled', paused: true }],
        notes: [],
        receipts: [],
        pendingPauses: [],
        sessions: [],
        sources: {},
        degraded: false,
        lastErrorCode: null,
      }
    },
  }
  const pausedTurn = await autoLayer.readAutoOverview(pausedAuto, { sessionId: 'sC', limit: 5 })
  assert.equal(pausedTurn.paused, true, 'an active paused turn is reported without a pending pause row')
  assert.equal(pausedTurn.activeTurn?.turn, 9)
  assert.equal(pausedTurn.lastErrorCode, null)
  assert.equal(pausedTurn.degraded, false)
})

test('auto actions: validation, pause/resume conventions, honest restore 409 and no fake receipts', async () => {
  const state = {
    turns: [{ turn: 1, sessionId: 'sA', status: 'completed' }],
    notes: [],
    receipts: [],
    pendingPauses: [],
    sessions: [],
    sources: [],
    degraded: false,
    lastErrorCode: null,
  }
  const calls = []
  const restoreResults = []
  const fakeAuto = {
    async status() {
      return { id: 'no996-memory-engine' }
    },
    async getSettings() {
      return { autoRecall: true, revision: 1 }
    },
    async listState() {
      return state
    },
    async saveSettings(payload) {
      calls.push(['saveSettings', payload])
      return { settings: { ...payload, revision: 2 } }
    },
    async pauseNext(input) {
      calls.push(['pauseNext', input])
    },
    async resumeNext(input) {
      calls.push(['resumeNext', input])
    },
    async setSessionAggregate(input) {
      calls.push(['setSessionAggregate', input])
      return { sessionId: input.sessionId, aggregate: input.enabled }
    },
    async revalidateSources() {
      calls.push(['revalidateSources'])
      return { checked: 2, restored: 0 }
    },
    async restoreSource(ref) {
      calls.push(['restoreSource', ref])
      return restoreResults.shift()
    },
  }
  const url = (query) => new URL(`http://dsh.invalid/api/workbench-memory/auto/overview${query}`)

  const overview = await autoLayer.handleAutoRoute({
    method: 'GET',
    rest: 'overview',
    body: undefined,
    url: url('?sessionId=sA&limit=5'),
    auto: fakeAuto,
    nativeTurnInjection: true,
  })
  assert.equal(overview.status, 200)
  assert.equal(overview.body.configured, true)
  assert.equal(overview.body.nativeTurnInjection, true)
  assert.deepEqual(overview.body.turns.map((row) => row.turn), [1])

  const status = await autoLayer.handleAutoRoute({
    method: 'GET',
    rest: 'status',
    body: undefined,
    url: url('?sessionId=sA'),
    auto: fakeAuto,
    nativeTurnInjection: true,
    knowledgeProvider: () => ({ search() {}, resolve() {} }),
  })
  assert.equal(status.status, 200)
  assert.equal(status.body.id, 'no996-memory-engine')
  assert.equal(status.body.configured, true)
  assert.equal(status.body.paused, false)
  assert.equal(status.body.nativeTurnInjection, true)
  assert.equal(status.body.knowledgeAvailable, true)
  assert.deepEqual(status.body.settings, { autoRecall: true, revision: 1 })

  assert.equal(
    await autoLayer.handleAutoRoute({ method: 'GET', rest: 'settings', url: url(''), auto: fakeAuto }),
    null,
  )
  assert.equal(
    await autoLayer.handleAutoRoute({ method: 'PUT', rest: 'settings', body: {}, url: url(''), auto: fakeAuto }),
    null,
  )
  assert.equal(
    await autoLayer.handleAutoRoute({ method: 'POST', rest: 'overview', body: {}, url: url(''), auto: fakeAuto }),
    null,
  )
  assert.equal(
    await autoLayer.handleAutoRoute({ method: 'POST', rest: 'nope', body: {}, url: url(''), auto: fakeAuto }),
    null,
  )

  const saved = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'settings',
    body: { autoRecall: false, expectedRevision: 1 },
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(saved, {
    status: 200,
    body: { settings: { autoRecall: false, expectedRevision: 1, revision: 2 } },
  })
  assert.deepEqual(calls.at(-1), ['saveSettings', { autoRecall: false, expectedRevision: 1 }])

  for (const bad of [{}, { sessionId: 'sA' }, { sessionId: '   ', paused: true }, { sessionId: 'sA', paused: 'yes' }]) {
    const res = await autoLayer.handleAutoRoute({
      method: 'POST',
      rest: 'pause',
      body: bad,
      url: url(''),
      auto: fakeAuto,
    })
    assert.equal(res.status, 400)
    assert.equal(res.body.error.code, 'INVALID_INPUT')
  }
  const paused = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'pause',
    body: { sessionId: ' sA ', paused: true },
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(paused, { status: 200, body: { sessionId: 'sA', paused: true } })
  assert.deepEqual(calls.at(-1), ['pauseNext', { sessionId: 'sA' }])
  const resumed = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'pause',
    body: { sessionId: 'sA', paused: false },
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(resumed, { status: 200, body: { sessionId: 'sA', paused: false } })
  assert.deepEqual(calls.at(-1), ['resumeNext', 'sA'], 'resumeNext receives the session id directly when supported')
  const legacyAuto = { ...fakeAuto, resumeNext: undefined }
  const legacyResumed = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'pause',
    body: { sessionId: 'sA', paused: false },
    url: url(''),
    auto: legacyAuto,
  })
  assert.deepEqual(legacyResumed, { status: 200, body: { sessionId: 'sA', paused: false } })

  for (const bad of [{}, { sessionId: 'sA' }, { sessionId: 'sA', enabled: 'yes' }]) {
    const res = await autoLayer.handleAutoRoute({
      method: 'POST',
      rest: 'aggregate',
      body: bad,
      url: url(''),
      auto: fakeAuto,
    })
    assert.equal(res.status, 400)
    assert.equal(res.body.error.code, 'INVALID_INPUT')
  }
  const aggregate = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'aggregate',
    body: { sessionId: ' sA ', enabled: false },
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(aggregate, { status: 200, body: { sessionId: 'sA', enabled: false } })
  assert.deepEqual(calls.at(-1), ['setSessionAggregate', { sessionId: 'sA', enabled: false }])

  const revalidated = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'revalidate',
    body: {},
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(revalidated, { status: 200, body: { sources: { checked: 2, restored: 0 } } })

  assert.equal(
    (await autoLayer.handleAutoRoute({ method: 'POST', rest: 'restore', body: {}, url: url(''), auto: fakeAuto }))
      .status,
    400,
  )
  restoreResults.push({ restored: true, sourceKey: 'sk-1', rel: 'kb/a.md' })
  const restored = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'restore',
    body: { sourceKey: 'sk-1' },
    url: url(''),
    auto: fakeAuto,
  })
  assert.deepEqual(restored, { status: 200, body: { restored: true, sourceKey: 'sk-1', rel: 'kb/a.md' } })
  assert.deepEqual(calls.at(-1), ['restoreSource', 'sk-1'])
  restoreResults.push({ restored: false, reason: 'unavailable', source: { id: 'k1', rel: 'kb/a.md' } })
  const refused = await autoLayer.handleAutoRoute({
    method: 'POST',
    rest: 'restore',
    body: { id: 'k1' },
    url: url(''),
    auto: fakeAuto,
  })
  assert.equal(refused.status, 409)
  assert.equal(refused.body.restored, false)
  assert.equal(refused.body.reason, 'unavailable')
  assert.deepEqual(refused.body.source, { id: 'k1', rel: 'kb/a.md' })
  assert.deepEqual(refused.body.error, {
    code: 'SOURCE_NOT_RESTORED',
    message: '来源仍不可用或版本尚未确认，暂停召回保持不变',
    action: 'none',
  })
  assert.deepEqual(calls.at(-1), ['restoreSource', 'k1'], 'restore accepts ref/sourceKey/id/rel without widening')
})

/* ------------------------------- native bridge ----------------------------- */

test('native bridge scope: project mismatch fails closed and pinned/library scope stays exact', () => {
  assert.deepEqual(bridgeLayer.deriveKnowledgeScope({ memoryScope: {}, kbBinding: null }), {
    adoptProjectId: null,
    knowledgeScope: null,
    knowledgeSkipReason: 'BINDING_UNAVAILABLE',
  })
  const longReason = `  ${'x'.repeat(240)}  `
  assert.deepEqual(
    bridgeLayer.deriveKnowledgeScope({ memoryScope: {}, kbBinding: { available: false, reason: longReason } }),
    { adoptProjectId: null, knowledgeScope: null, knowledgeSkipReason: 'x'.repeat(200) },
  )
  assert.equal(
    bridgeLayer.deriveKnowledgeScope({ memoryScope: {}, kbBinding: { enabled: false } }).knowledgeSkipReason,
    'SESSION_DISABLED',
  )
  assert.equal(
    bridgeLayer.deriveKnowledgeScope({
      memoryScope: {},
      kbBinding: { enabled: false, reason: '  no session  ' },
    }).knowledgeSkipReason,
    'no session',
  )
  assert.deepEqual(
    bridgeLayer.deriveKnowledgeScope({
      memoryScope: { projectId: 'pA' },
      kbBinding: { projectId: 'pB', pinned: ['r1'] },
    }),
    { adoptProjectId: null, knowledgeScope: null, knowledgeSkipReason: 'SCOPE_MISMATCH' },
  )
  assert.deepEqual(
    bridgeLayer.deriveKnowledgeScope({
      memoryScope: {},
      kbBinding: { projectId: ' pB ', pinned: ['r1', ' r1 ', '', 7, 'r2'] },
    }),
    {
      adoptProjectId: 'pB',
      knowledgeScope: { projectId: 'pB', rels: ['r1', 'r2'] },
      knowledgeSkipReason: null,
    },
  )
  assert.deepEqual(
    bridgeLayer.deriveKnowledgeScope({
      memoryScope: { projectId: 'pA' },
      kbBinding: { projectId: 'pA', pinned: [], libraryId: ' lib ', available: true },
      sessionId: 's1',
      turn: 5,
    }),
    {
      adoptProjectId: null,
      knowledgeScope: { projectId: 'pA', libraryId: 'lib', sessionId: 's1', turn: 5 },
      knowledgeSkipReason: null,
    },
  )
  assert.deepEqual(
    bridgeLayer.deriveKnowledgeScope({
      memoryScope: {},
      kbBinding: { pinned: [], libraryId: 'lib' },
      sessionId: 's2',
      turn: { turn: 7 },
    }),
    {
      adoptProjectId: null,
      knowledgeScope: { libraryId: 'lib', sessionId: 's2', turn: 7 },
      knowledgeSkipReason: null,
    },
  )
  assert.deepEqual(bridgeLayer.deriveKnowledgeScope({ memoryScope: {}, kbBinding: { pinned: [] } }), {
    adoptProjectId: null,
    knowledgeScope: null,
    knowledgeSkipReason: null,
  })
  assert.deepEqual(bridgeLayer.deriveKnowledgeScope({ memoryScope: {}, kbBinding: { pinned: ['only'] } }), {
    adoptProjectId: null,
    knowledgeScope: { rels: ['only'] },
    knowledgeSkipReason: null,
  })
})

test('native bridge claims: user-turn scope isolation, paused/admitted gates and memory context assembly', async () => {
  const calls = []
  const state = {
    binding: { scope: { projectId: 'pA', personaId: 'persona' } },
    kbBinding: { projectId: 'pA', pinned: [' r1 ', 'r1', 'r2'], libraryId: 'lib', available: true },
    beginResult: { turnKey: 'turn-1', admitted: true },
    block: 'MEMORY BLOCK',
  }
  const runtime = {
    brain: {},
    engine: {
      async getBinding(sessionId) {
        calls.push(['getBinding', sessionId])
        return state.binding
      },
    },
    auto: {
      async beginClaim(input) {
        calls.push(['beginClaim', input])
        return state.beginResult
      },
      async assemble(input) {
        calls.push(['assemble', input])
        return { block: state.block }
      },
      async markCarried(input) {
        calls.push(['markCarried', input])
        return {}
      },
      async completeTurn(input) {
        calls.push(['completeTurn', input])
        return {}
      },
    },
  }
  const kb = {
    async getSessionBinding(sessionId) {
      calls.push(['getSessionBinding', sessionId])
      return state.kbBinding
    },
  }
  const bridge = bridgeLayer.createNativeBridge({
    withRuntime: (work) => work(runtime),
    knowledgeProvider: () => kb,
    getWorkspaceRoot: (session) => String(session.header?.cwd ?? 'fallback'),
    getSpaceId: () => 'space-9',
  })
  const session = { id: 'sess-1', header: { cwd: 'C:/workspace' } }
  const userMessage = {
    id: 'm1',
    source: { kind: 'user' },
    content: [{ type: 'text', text: '  写一个发布方案  ' }],
  }
  bridge.prepareClaim({ session }, userMessage, 3)
  const assembly = { contexts: [] }
  assert.equal(await bridge.assembleNative(session, assembly), assembly)
  assert.deepEqual(assembly.contexts, [
    { name: MEMORY_CONTEXT_NAME, text: 'MEMORY BLOCK', interpolate: false },
  ])
  const claimInput = calls.find((call) => call[0] === 'beginClaim')[1]
  assert.deepEqual(claimInput, {
    sessionId: 'sess-1',
    turn: 3,
    userMessageId: 'm1',
    spaceId: 'space-9',
    workspaceDir: 'C:/workspace',
    binding: { projectId: 'pA', personaId: 'persona' },
    knowledgeScope: { projectId: 'pA', rels: ['r1', 'r2'], libraryId: 'lib', sessionId: 'sess-1', turn: 3 },
    text: '  写一个发布方案  ',
    isSubagent: false,
    isReplay: false,
  })
  assert.deepEqual(calls.find((call) => call[0] === 'assemble')[1], {
    turnKey: 'turn-1',
    sessionId: 'sess-1',
    text: '  写一个发布方案  ',
    binding: { projectId: 'pA', personaId: 'persona' },
  })

  // An existing memory context is replaced in place, untouched blocks stay.
  state.beginResult = { turnKey: 'turn-2', admitted: true }
  state.block = 'FRESH BLOCK'
  bridge.prepareClaim(
    { session },
    { id: 'm2', source: { kind: 'user' }, content: [{ type: 'text', text: '第二轮' }] },
    4,
  )
  const existingAssembly = {
    contexts: [
      { name: 'other', text: 'keep' },
      { name: MEMORY_CONTEXT_NAME, text: 'stale', interpolate: true },
    ],
  }
  await bridge.assembleNative(session, existingAssembly)
  assert.deepEqual(existingAssembly.contexts, [
    { name: 'other', text: 'keep' },
    { name: MEMORY_CONTEXT_NAME, text: 'FRESH BLOCK', interpolate: false },
  ])

  // An assembly without a contexts array is returned untouched.
  state.beginResult = { turnKey: 'turn-3', admitted: true }
  bridge.prepareClaim(
    { session },
    { id: 'm3', source: { kind: 'user' }, content: [{ type: 'text', text: '第三轮' }] },
    5,
  )
  const noContexts = { marker: true }
  assert.equal(await bridge.assembleNative(session, noContexts), noContexts)
  assert.equal('contexts' in noContexts, false)

  // Paused, rejected and keyless claims never call assemble.
  const assembleBefore = calls.filter((call) => call[0] === 'assemble').length
  state.beginResult = { turnKey: 'turn-4', admitted: true, paused: true }
  bridge.prepareClaim(
    { session },
    { id: 'm4', source: { kind: 'user' }, content: [{ type: 'text', text: '暂停轮' }] },
    6,
  )
  const pausedAssembly = { contexts: [] }
  await bridge.assembleNative(session, pausedAssembly)
  assert.deepEqual(pausedAssembly.contexts, [])
  state.beginResult = { turnKey: 'turn-5', admitted: false }
  bridge.prepareClaim(
    { session },
    { id: 'm5', source: { kind: 'user' }, content: [{ type: 'text', text: '被拒绝轮' }] },
    7,
  )
  const rejectedAssembly = { contexts: [] }
  await bridge.assembleNative(session, rejectedAssembly)
  assert.deepEqual(rejectedAssembly.contexts, [])
  state.beginResult = { admitted: true }
  bridge.prepareClaim(
    { session },
    { id: 'm6', source: { kind: 'user' }, content: [{ type: 'text', text: '无 turnKey' }] },
    8,
  )
  const noKeyAssembly = { contexts: [] }
  await bridge.assembleNative(session, noKeyAssembly)
  assert.deepEqual(noKeyAssembly.contexts, [])
  assert.equal(calls.filter((call) => call[0] === 'assemble').length, assembleBefore)

  // Subagent, non-user and empty-text messages never begin a claim.
  const beginBefore = calls.filter((call) => call[0] === 'beginClaim').length
  bridge.prepareClaim({ session: { id: 'sub-1', header: { origin: 'parent' } } }, userMessage, 9)
  bridge.prepareClaim(
    { session },
    { id: 'm9', source: { kind: 'assistant' }, content: [{ type: 'text', text: '不是用户' }] },
    9,
  )
  bridge.prepareClaim(
    { session },
    { id: 'm10', source: { kind: 'user' }, content: [{ type: 'text', text: '   ' }] },
    9,
  )
  await new Promise((resolveTick) => setTimeout(resolveTick, 0))
  assert.equal(calls.filter((call) => call[0] === 'beginClaim').length, beginBefore)

  // Mismatched project scope skips knowledge without widening the binding.
  state.binding = { scope: { projectId: 'pA' } }
  state.kbBinding = { projectId: 'pB', pinned: ['r9'] }
  bridge.prepareClaim(
    { session },
    { id: 'm12', source: { kind: 'user' }, content: [{ type: 'text', text: '项目不一致' }] },
    10,
  )
  await bridge.assembleNative(session, { contexts: [] })
  const mismatchInput = calls.filter((call) => call[0] === 'beginClaim').at(-1)[1]
  assert.equal(mismatchInput.knowledgeSkipReason, 'SCOPE_MISMATCH')
  assert.equal('knowledgeScope' in mismatchInput, false)
  assert.deepEqual(mismatchInput.binding, { projectId: 'pA' })

  // A throwing knowledge provider degrades to BINDING_UNAVAILABLE and still claims.
  const degradedBridge = bridgeLayer.createNativeBridge({
    withRuntime: (work) => work(runtime),
    knowledgeProvider: () => {
      throw new Error('kb down')
    },
    getWorkspaceRoot: () => 'C:/fallback',
    getSpaceId: () => 'space-9',
  })
  calls.length = 0
  degradedBridge.prepareClaim(
    { session },
    { id: 'm13', source: { kind: 'user' }, content: [{ type: 'text', text: '知识库异常' }] },
    11,
  )
  await degradedBridge.assembleNative(session, { contexts: [] })
  const degradedInput = calls.find((call) => call[0] === 'beginClaim')[1]
  assert.equal(degradedInput.knowledgeSkipReason, 'BINDING_UNAVAILABLE')
  assert.equal(degradedInput.workspaceDir, 'C:/fallback')
})

test('native bridge events: carried evidence, tool projections and turn completion stay honest', async () => {
  const calls = []
  const state = { beginResult: { turnKey: 'turn-obs', admitted: true } }
  const runtime = {
    brain: {},
    engine: {
      async getBinding() {
        return { scope: {} }
      },
    },
    auto: {
      async beginClaim(input) {
        calls.push(['beginClaim', input])
        return state.beginResult
      },
      async assemble() {
        return { block: 'BLOCK' }
      },
      async markCarried(input) {
        calls.push(['markCarried', input])
        return {}
      },
      async completeTurn(input) {
        calls.push(['completeTurn', input])
        return {}
      },
    },
  }
  const bridge = bridgeLayer.createNativeBridge({
    withRuntime: (work) => work(runtime),
    knowledgeProvider: () => null,
    getWorkspaceRoot: () => 'C:/workspace',
    getSpaceId: () => 'default',
  })
  const session = { id: 'sess-obs', header: { cwd: 'C:/workspace' } }
  bridge.prepareClaim(
    { session },
    { id: 'msg-obs', source: { kind: 'user' }, content: [{ type: 'text', text: '生成一张图' }] },
    6,
  )
  bridge.observeSessionEvent(session, {
    type: 'assistant/message',
    data: {
      message: {
        content: [
          { type: 'text', text: '我来生成。' },
          { type: 'tool-call', id: 'call-1', name: 'codex_image_generate', arguments: { prompt: 'cat' } },
        ],
      },
    },
  })
  bridge.observeSessionEvent(session, {
    type: 'tool/result',
    data: {
      message: {
        toolCallId: 'call-1',
        content: [
          { type: 'text', text: '已生成' },
          {
            type: 'image',
            attachment: { attachmentId: 'att-1', name: 'cat.png', mediaType: 'image/png', bytes: 12 },
          },
        ],
      },
    },
  })
  const section = '<workbench_memory_context>recalled</workbench_memory_context>'
  const userEvent = {
    seq: 7,
    type: 'user/message',
    data: {
      source: {
        kind: 'runtime-context',
        sections: [{ name: MEMORY_CONTEXT_NAME, text: section }],
      },
    },
  }
  bridge.observeSessionEvent(session, userEvent)
  bridge.observeSessionEvent(session, userEvent)
  // A mismatched turn number does not complete the claim.
  bridge.observeSessionEvent(session, { type: 'turn/end', data: { turn: 99, reason: { kind: 'cancelled' } } })
  bridge.observeSessionEvent(session, { type: 'turn/end', data: { turn: 6, reason: { kind: 'completed' } } })
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  const carried = calls.filter((call) => call[0] === 'markCarried')
  assert.equal(carried.length, 1, 'duplicate carried snapshot events only mark once')
  assert.deepEqual(carried[0][1], { turnKey: 'turn-obs', sessionId: 'sess-obs', runtimeContextText: section })
  const completed = calls.filter((call) => call[0] === 'completeTurn')
  assert.equal(completed.length, 1)
  assert.deepEqual(completed[0][1], {
    turnKey: 'turn-obs',
    sessionId: 'sess-obs',
    turn: 6,
    reasonKind: 'completed',
    userText: '生成一张图',
    assistantText: '我来生成。',
    toolResults: [
      {
        toolName: 'codex_image_generate',
        callId: 'call-1',
        isError: false,
        errorText: null,
        contentText: '已生成',
        attachments: [{ attachmentId: 'att-1', name: 'cat.png', mediaType: 'image/png', bytes: 12 }],
        meta: null,
      },
    ],
  })
  // Subagent session events are ignored entirely.
  const countBefore = calls.length
  const subagent = { id: 'sub', header: { parentSession: 'sess-obs' } }
  bridge.observeSessionEvent(subagent, { type: 'turn/end', data: { turn: 6, reason: { kind: 'completed' } } })
  bridge.observeSessionEvent(subagent, userEvent)
  await new Promise((resolveTick) => setTimeout(resolveTick, 0))
  assert.equal(calls.length, countBefore)
  bridge.clear()
  const afterClear = { contexts: [] }
  await bridge.assembleNative(session, afterClear)
  assert.deepEqual(afterClear.contexts, [], 'clear drops pending claims during rebind/unload')
})

test('native bridge snapshots: retire withdraws only this plugin memory blocks on resume', async () => {
  const appended = []
  const session = {
    surface: { nodes: [5, 9] },
    append(type, payload, options) {
      appended.push({ type, payload, options })
    },
    snapshotEvents() {
      return [
        {
          type: 'user/message',
          seq: 5,
          data: {
            source: {
              kind: 'runtime-context',
              sections: [
                { name: MEMORY_CONTEXT_NAME, text: '<workbench_memory_context>old</workbench_memory_context>' },
              ],
            },
          },
        },
        {
          type: 'user/message',
          seq: 9,
          data: {
            source: {
              kind: 'runtime-context',
              sections: [{ name: 'other.context', text: '<workbench_memory_context>not ours</workbench_memory_context>' }],
            },
          },
        },
        { type: 'assistant/message', seq: 5, data: {} },
        {
          type: 'user/message',
          seq: 12,
          data: {
            source: {
              kind: 'runtime-context',
              sections: [{ name: MEMORY_CONTEXT_NAME, text: '<workbench_memory_context>gone</workbench_memory_context>' }],
            },
          },
        },
      ]
    },
  }
  bridgeLayer.retireExistingMemorySnapshots(session)
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  assert.equal(appended.length, 1)
  assert.equal(appended[0].type, 'user/message')
  assert.equal(appended[0].payload.role, 'user')
  assert.equal(appended[0].payload.source.kind, 'runtime-context')
  assert.equal(typeof appended[0].payload.id, 'string')
  assert.ok(appended[0].payload.content[0].text.includes('撤回'))
  assert.deepEqual(appended[0].options, {
    surfaceOp: { op: 'replace', startSeq: 5, endSeq: 5 },
    sourceEventSeqs: [5],
  })
  // Unusual stores fail open; absent nodes never get a replacement event.
  bridgeLayer.retireExistingMemorySnapshots({})
  bridgeLayer.retireExistingMemorySnapshots({ surface: { nodes: [] } })
  bridgeLayer.scheduleWithdrawSnapshot({ surface: { nodes: [] } }, 5)
  bridgeLayer.scheduleWithdrawSnapshot({}, 5)
  await new Promise((resolveTick) => setTimeout(resolveTick, 10))
  assert.equal(appended.length, 1)
})

/* ------------------------------- source routes ----------------------------- */

const ENV_KEYS = [
  contract.DATA_ROOT_ENV,
  contract.FALLBACK_DATA_ROOT_ENV,
  contract.SETTINGS_DIR_ENV,
  'DSH_HOME',
]

function setEnv(t, values) {
  const saved = {}
  for (const key of ENV_KEYS) {
    saved[key] = Object.prototype.hasOwnProperty.call(process.env, key) ? process.env[key] : undefined
    if (values[key] === undefined || values[key] === null) delete process.env[key]
    else process.env[key] = String(values[key])
  }
  t.after(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key]
      else process.env[key] = saved[key]
    }
  })
}

async function mountHost(t, config, { nativeHooks = false } = {}) {
  const state = { route: null, disposers: [], hooks: new Map(), admit: null }
  const ownerPeer = { principal: { kind: 'owner' }, signal: OPEN_SIGNAL }
  const ctx = {
    webServer: {
      register(route) {
        assert.equal(state.route, null, 'route registered only once per Host')
        state.route = route
        return () => {
          state.route = null
        }
      },
    },
    effect(fn) {
      const disposer = fn()
      if (typeof disposer === 'function') state.disposers.push(disposer)
    },
    connection: {
      admit(request) {
        return state.admit ? state.admit(request) : { rejection: 401 }
      },
    },
    get() {
      return undefined
    },
  }
  if (nativeHooks) {
    ctx.on = (name, fn) => {
      state.hooks.set(name, fn)
      return () => state.hooks.delete(name)
    }
  }
  const server = createServer((req, res) => {
    if (!state.route) {
      res.writeHead(404, { 'content-type': 'text/plain' })
      res.end('route not mounted')
      return
    }
    const mode = req.headers['x-test-peer']
    let peer
    if (mode === 'owner') peer = ownerPeer
    else if (mode === 'guest') peer = { principal: { kind: 'guest' }, signal: OPEN_SIGNAL }
    else if (mode === 'aborted') peer = { principal: { kind: 'owner' }, signal: AbortSignal.abort() }
    Promise.resolve(state.route.handler(req, res, peer)).catch(() => {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' })
      if (!res.writableEnded) res.end()
    })
  })
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
  const origin = `http://127.0.0.1:${server.address().port}`
  const request = async (path, { method = 'GET', body, headers = {}, peer = 'owner', rawBody } = {}) => {
    const finalHeaders = { origin, ...headers }
    if (peer) finalHeaders['x-test-peer'] = peer
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      finalHeaders['content-type'] = finalHeaders['content-type'] ?? 'application/json'
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      finalHeaders['content-type'] = 'application/json'
    }
    const res = await fetch(origin + path, { method, headers: finalHeaders, body: payload })
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = null
    }
    return { status: res.status, text, json, headers: res.headers }
  }
  const dispose = () => {
    while (state.disposers.length > 0) {
      const disposer = state.disposers.pop()
      try {
        disposer()
      } catch {
        // Unload must not throw.
      }
    }
  }
  let closed = false
  const close = async () => {
    if (closed) return
    closed = true
    dispose()
    server.closeAllConnections?.()
    await new Promise((resolveClose) => server.close(() => resolveClose()))
  }
  t.after(() => close())
  hostModule.apply(ctx, config)
  assert.ok(state.route, 'apply registers the memory prefix route')
  return {
    state,
    origin,
    ownerPeer,
    dispose,
    close,
    request,
    get: (sub, opts) => request(`/api/workbench-memory${sub}`, opts),
    post: (sub, body, opts) => request(`/api/workbench-memory${sub}`, { method: 'POST', body: body ?? {}, ...opts }),
  }
}

test('source host route: admission, HTTP guards, MyBrain writes, proposals and auto keep existing contracts', async (t) => {
  const temp = makeTemp(t, 'no996-nwm-route-')
  const settingsDir = join(temp, 'settings')
  const dataRoot = join(temp, 'space-data')
  setEnv(t, { [contract.SETTINGS_DIR_ENV]: settingsDir, DSH_HOME: join(temp, 'dsh') })
  const host = await mountHost(t, { dataRoot })
  assert.equal(host.state.route.kind, 'prefix')
  assert.equal(host.state.route.path, '/api/workbench-memory')
  assert.equal(host.state.route.auth, 'required')

  // Admission: anonymous/guest/aborted Peer rejected; live owner admitted.
  let res = await host.get('/meta', { peer: null })
  assert.equal(res.status, 401)
  assert.equal(res.json.error.code, 'UNAUTHENTICATED')
  res = await host.get('/meta', { peer: 'guest' })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'FORBIDDEN')
  res = await host.get('/meta', { peer: 'aborted' })
  assert.equal(res.status, 403)
  res = await host.get('/meta')
  assert.equal(res.status, 200)
  assert.match(res.headers.get('content-type'), /^application\/json; charset=utf-8/)
  assert.equal(res.headers.get('cache-control'), 'no-store')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  const meta = res.json
  assert.equal(meta.configured, true)
  assert.equal(meta.rootSource, 'config')
  assert.equal(resolve(meta.dataRoot), resolve(dataRoot))
  assert.equal(meta.rootLocked, true)
  assert.equal(meta.rootPinned, true)
  assert.equal(meta.settingsEditable, false)
  assert.equal(meta.nativeTurnInjection, false)
  assert.equal(meta.crossHomeSharing, false)
  assert.equal(meta.principalId, 'local-owner')
  assert.equal(meta.capabilities.brainRoutes, true)
  assert.equal(meta.capabilities.nativeRecall, false)
  // No Peer from carrier: handler falls back to connection.admit().
  host.state.admit = (req) =>
    req.headers['x-admit'] === 'owner' ? { peer: host.ownerPeer } : { rejection: 403 }
  res = await host.get('/meta', { peer: null })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'FORBIDDEN')
  res = await host.get('/meta', { peer: null, headers: { 'x-admit': 'owner' } })
  assert.equal(res.status, 200)
  host.state.admit = null

  // Method/path guards.
  res = await host.get('/config')
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'POST')
  assert.equal(res.json.error.code, 'METHOD_NOT_ALLOWED')
  res = await host.post('/meta', {})
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'GET')
  res = await host.request('/api/workbench-memory', { method: 'POST', body: {} })
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('allow'), 'GET')
  res = await host.get('/unknown')
  assert.equal(res.status, 404)
  assert.equal(res.json.error.code, 'NOT_FOUND')
  res = await host.post('/brain/missing', {})
  assert.equal(res.status, 404)
  assert.equal(res.json.error.code, 'NOT_FOUND')

  // Official MyBrain single writer through the forwarded brain routes.
  const created = await host.post('/brain/document/save', {
    type: 'preference',
    title: '拆分后规则',
    body: '记忆宿主拆分测试：仍写入 MyBrain。',
    scope: 'personal',
    privacy: 'internal',
    tags: ['refactor'],
  })
  assert.equal(created.status, 200)
  const doc = created.json.document
  assert.match(doc.id, /^mem_/)
  const disk = JSON.parse(readFileSync(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8'))
  assert.equal(disk.ownerPrincipalId, 'local-owner')
  assert.ok(disk.documents[doc.id])
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${doc.id}.md`)))
  const stale = await host.post('/brain/document/save', {
    id: doc.id,
    expectedRevision: 99,
    expectedHash: doc.hash,
    title: 'stale',
  })
  assert.equal(stale.status, 409)

  // Proposals stay pending until accepted; rejected proposals never enter MyBrain.
  const pendingCandidate = await host.post('/brain/proposal/create', {
    title: '待确认提案',
    body: '接受后才写入正式库。',
    scope: 'workspace',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '测试提案',
    rationale: 'refactor test',
  })
  assert.equal(pendingCandidate.status, 200)
  const proposalId = pendingCandidate.json.proposal?.id ?? pendingCandidate.json.proposalId
  let snapshot = await host.post('/brain/snapshot', {})
  assert.ok(snapshot.json.proposals.some((item) => item.id === proposalId && item.status === 'pending'))
  assert.equal(
    snapshot.json.documents.some((item) => item.title === '待确认提案'),
    false,
    'a pending proposal is not formal memory',
  )
  const accepted = await host.post('/brain/proposal/review', { proposalId, decision: 'accept' })
  assert.equal(accepted.status, 200)
  assert.equal(accepted.json.outcome, 'accepted')
  assert.equal(accepted.json.document.title, '待确认提案')
  const rejectedCandidate = await host.post('/brain/proposal/create', {
    title: '应拒绝提案',
    body: '不应进入正式库。',
    scope: 'personal',
    privacy: 'internal',
    sourceKind: 'manual',
    sourceText: '不应进入正式库。',
    rationale: 'refactor reject',
  })
  const rejectId = rejectedCandidate.json.proposal?.id ?? rejectedCandidate.json.proposalId
  const rejected = await host.post('/brain/proposal/review', { proposalId: rejectId, decision: 'reject' })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.json.outcome, 'rejected')
  snapshot = await host.post('/brain/snapshot', {})
  assert.equal(snapshot.json.documents.some((item) => item.title === '应拒绝提案'), false)

  // Existing engine contract stays honest.
  res = await host.get('/engine/overview')
  assert.equal(res.status, 200)
  assert.equal(res.json.status.id, 'no996-memory-engine')
  assert.equal(res.json.status.pluginConnected, false)
  assert.equal(res.json.status.recallActive, false)

  // Auto overview/pause/aggregate/restore keep their honest state and validation.
  res = await host.get('/auto/overview?sessionId=route-session')
  assert.equal(res.status, 200)
  assert.equal(res.json.configured, true)
  assert.equal(res.json.native, true)
  assert.equal(res.json.nativeTurnInjection, false)
  assert.equal(res.json.paused, false)
  assert.ok(Array.isArray(res.json.turns))
  res = await host.post('/auto/pause', { sessionId: 'route-session', paused: true })
  assert.deepEqual(res.json, { sessionId: 'route-session', paused: true })
  res = await host.get('/auto/overview?sessionId=route-session')
  assert.equal(res.json.paused, true)
  res = await host.post('/auto/pause', { sessionId: 'route-session', paused: false })
  assert.deepEqual(res.json, { sessionId: 'route-session', paused: false })
  res = await host.get('/auto/overview?sessionId=route-session')
  assert.equal(res.json.paused, false)
  res = await host.post('/auto/pause', { sessionId: 'route-session' })
  assert.equal(res.status, 400)
  assert.equal(res.json.error.code, 'INVALID_INPUT')
  res = await host.post('/auto/aggregate', { sessionId: 'route-session', enabled: true })
  assert.equal(res.status, 200)
  assert.equal(res.json.enabled, true)
  res = await host.get('/auto/overview?sessionId=route-session')
  assert.equal(res.json.aggregateEnabled, true)
  res = await host.post('/auto/restore', { ref: 'kb/missing.md' })
  assert.equal(res.status, 409)
  assert.equal(res.json.restored, false)
  assert.equal(res.json.error.code, 'SOURCE_NOT_RESTORED')
  res = await host.post('/auto/restore', {})
  assert.equal(res.status, 400)
  assert.equal(res.json.error.code, 'INVALID_INPUT')

  // Transport guards and no echo of request bodies.
  res = await host.post('/brain/document/save', undefined, { rawBody: '{bad json' })
  assert.equal(res.status, 400)
  assert.equal(res.json.error.code, 'INVALID_INPUT')
  res = await host.post('/brain/document/save', undefined, {
    rawBody: JSON.stringify({ title: 'x', body: 'a'.repeat(70 * 1024) }),
  })
  assert.equal(res.status, 413)
  assert.equal(res.json.error.code, 'BODY_TOO_LARGE')
  assert.equal(res.text.includes('a'.repeat(100)), false)

  // Unload releases the route and leaves MyBrain untouched.
  const stateBefore = readFileSync(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8')
  host.dispose()
  assert.equal(host.state.route, null)
  res = await host.get('/meta')
  assert.equal(res.status, 404)
  assert.equal(readFileSync(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8'), stateBefore)
})

test('source host read-only mode: writes 403 READ_ONLY while GET and engine/traces stay readable', async (t) => {
  const temp = makeTemp(t, 'no996-nwm-readonly-')
  const settingsDir = join(temp, 'settings')
  const dataRoot = join(temp, 'data')
  setEnv(t, { [contract.SETTINGS_DIR_ENV]: settingsDir, DSH_HOME: join(temp, 'dsh') })
  const host = await mountHost(t, { dataRoot, allowWrites: false })
  const meta = (await host.get('/meta')).json
  assert.equal(meta.configured, true)
  assert.equal(meta.rootLocked, true)
  assert.equal(meta.settingsEditable, false)
  assert.equal(meta.nativeTurnInjection, false)
  assert.equal(meta.capabilities.brainRoutes, true)
  assert.equal(meta.capabilities.nativeRecall, false)
  let res = await host.get('/brain/status')
  assert.equal(res.status, 200)
  const memoryDir = join(dataRoot, 'MyBrain', 'memory')
  const before = existsSync(memoryDir) ? readdirSync(memoryDir) : []
  res = await host.post('/brain/document/save', {
    type: 'preference',
    title: '只读不写入',
    body: '只读模式不得写入正式库。',
  })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'READ_ONLY')
  assert.deepEqual(existsSync(memoryDir) ? readdirSync(memoryDir) : [], before)
  res = await host.post('/engine/traces', { limit: 10 })
  assert.equal(res.status, 200, 'engine/traces remains readable in read-only mode')
  res = await host.post('/engine/settings', { autoCapture: false })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'READ_ONLY')
  res = await host.post('/auto/pause', { sessionId: 's1', paused: true })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'READ_ONLY')
  res = await host.get('/auto/overview')
  assert.equal(res.status, 503)
  assert.equal(res.json.error.code, 'AUTO_UNAVAILABLE')
  res = await host.post('/config', { dataRoot: join(temp, 'other') })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'READ_ONLY')
  assert.equal(existsSync(join(settingsDir, contract.SETTINGS_FILE_NAME)), false)
})

test('source host /config: invalid roots rejected, valid root persisted and live-rebound, old root kept', async (t) => {
  const temp = makeTemp(t, 'no996-nwm-config-route-')
  const settingsDir = join(temp, 'settings')
  const settingsFile = join(settingsDir, contract.SETTINGS_FILE_NAME)
  setEnv(t, { [contract.SETTINGS_DIR_ENV]: settingsDir, DSH_HOME: join(temp, 'dsh') })
  const host = await mountHost(t, {})
  let res = await host.get('/meta')
  assert.equal(res.json.configured, false)
  assert.equal(res.json.rootError, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(res.json.settingsEditable, true)
  assert.equal(res.json.settingsStoreSource, 'explicit')
  res = await host.post('/brain/status')
  assert.equal(res.status, 503)
  assert.equal(res.json.error.code, 'DATA_ROOT_UNCONFIGURED')
  res = await host.post('/config', { dataRoot: 'relative/path' })
  assert.equal(res.status, 400)
  assert.equal(res.json.error.code, 'DATA_ROOT_NOT_ABSOLUTE')
  res = await host.post('/config', { dataRoot: join(temp, 'space', 'MyBrain') })
  assert.equal(res.status, 400)
  assert.equal(res.json.error.code, 'DATA_ROOT_INSIDE_MYBRAIN')
  assert.equal(existsSync(settingsFile), false)
  const dataRoot = join(temp, 'space-data')
  res = await host.post('/config', { dataRoot })
  assert.equal(res.status, 200)
  assert.equal(res.json.ok, true)
  assert.equal(res.json.configured, true)
  assert.equal(res.json.rootSource, 'settings')
  assert.equal(res.json.rootLocked, false)
  assert.equal(res.json.settingsEditable, true)
  assert.equal(resolve(JSON.parse(readFileSync(settingsFile, 'utf8')).dataRoot), resolve(dataRoot))
  res = await host.get('/meta')
  assert.equal(res.json.configured, true)
  assert.equal(resolve(res.json.dataRoot), resolve(dataRoot))
  assert.equal(res.json.rootSource, 'settings')
  const created = await host.post('/brain/document/save', {
    type: 'preference',
    title: '配置根文档',
    body: '写入配置后的数据根。',
    scope: 'personal',
    privacy: 'internal',
  })
  assert.equal(created.status, 200)
  const docId = created.json.document.id
  assert.ok(existsSync(join(dataRoot, 'MyBrain', 'memory', `${docId}.md`)))
  const secondRoot = join(temp, 'space-data-2')
  res = await host.post('/config', { dataRoot: secondRoot })
  assert.equal(res.status, 200)
  assert.equal(resolve(JSON.parse(readFileSync(settingsFile, 'utf8')).dataRoot), resolve(secondRoot))
  const snapshot = await host.post('/brain/snapshot', {})
  assert.equal(snapshot.status, 200)
  assert.equal(snapshot.json.documents.length, 16, 'a writable fresh root starts with 16 starter memories')
  assert.ok(
    snapshot.json.documents.every((item) => item.status === 'active' && item.tags.includes('初始记忆')),
    'new root holds only the editable starter memories',
  )
  assert.equal(
    snapshot.json.documents.some((item) => item.id === docId),
    false,
    'the old root user document never leaks into the new root',
  )
  assert.ok(
    existsSync(join(dataRoot, 'MyBrain', 'memory', `${docId}.md`)),
    'old root is left untouched after rebind',
  )

  // A deleted starter memory is not re-seeded when the new root is reopened.
  const victim = snapshot.json.documents.find((item) => item.title === '回答先给结论，再展开说明')
  assert.ok(victim, 'the new root has the default starter memories')
  const preview = await host.post('/brain/delete-preview', {
    id: victim.id,
    expectedRevision: victim.revision,
    expectedHash: victim.hash,
  })
  assert.equal(preview.status, 200, preview.text.slice(0, 300))
  const confirmed = await host.post('/brain/delete-confirm', {
    id: victim.id,
    ticket: preview.json.ticket,
  })
  assert.equal(confirmed.status, 200, confirmed.text.slice(0, 300))
  assert.equal(confirmed.json.deleted, true)
  await host.close()
  const reopenedNewRoot = await mountHost(t, { dataRoot: secondRoot })
  try {
    const afterDelete = await reopenedNewRoot.post('/brain/snapshot', {})
    assert.equal(afterDelete.status, 200)
    assert.equal(afterDelete.json.documents.length, 15, 'deleting a starter memory is permanent, not re-seeded')
    assert.equal(afterDelete.json.documents.some((item) => item.id === victim.id), false)
    assert.equal(afterDelete.json.documents.some((item) => item.id === docId), false)
    assert.equal(
      afterDelete.json.activities.filter((item) => item.kind === 'document.created').length,
      16,
      'reopening never appends another seed batch',
    )
    assert.equal(afterDelete.json.activities.filter((item) => item.kind === 'document.deleted').length, 1)
  } finally {
    await reopenedNewRoot.close()
  }
  const pinned = await mountHost(t, { dataRoot })
  res = await pinned.post('/config', { dataRoot: join(temp, 'other') })
  assert.equal(res.status, 403)
  assert.equal(res.json.error.code, 'ROOT_LOCKED')
  assert.equal(
    resolve(JSON.parse(readFileSync(settingsFile, 'utf8')).dataRoot),
    resolve(secondRoot),
    'a pinned root never rewrites settings',
  )
  await pinned.close()
})

test('source host native hooks: apply registers recall hooks, injects real memory and pauses cleanly', async (t) => {
  const temp = makeTemp(t, 'no996-nwm-hooks-')
  const dataRoot = join(temp, 'data')
  setEnv(t, { [contract.SETTINGS_DIR_ENV]: join(temp, 'settings'), DSH_HOME: join(temp, 'dsh') })
  const host = await mountHost(t, { dataRoot }, { nativeHooks: true })
  assert.deepEqual([...host.state.hooks.keys()].sort(), [
    'agent/created',
    'agent/inbox/claimed',
    'session/event',
    'system-prompt/assemble',
  ])
  let meta = (await host.get('/meta')).json
  assert.equal(meta.nativeTurnInjection, true)
  assert.equal(meta.capabilities.nativeRecall, true)
  assert.equal(meta.capabilities.shortNotes, true)
  assert.equal(meta.capabilities.knowledgeLink, true)
  const seeded = await host.post('/brain/document/save', {
    type: 'preference',
    title: '标题偏好',
    body: '写标题要简洁，不要夸张感叹号。',
    scope: 'personal',
    privacy: 'internal',
  })
  assert.equal(seeded.status, 200)
  const claimHook = host.state.hooks.get('agent/inbox/claimed')
  const assembleHook = host.state.hooks.get('system-prompt/assemble')
  const eventHook = host.state.hooks.get('session/event')
  const session = { id: 'native-session', header: { cwd: join(temp, 'workspace') } }
  claimHook({
    agent: { session },
    message: {
      id: 'native-msg',
      source: { kind: 'user' },
      content: [{ type: 'text', text: '写标题要简洁' }],
    },
    turn: 1,
  })
  const assembly = { contexts: [] }
  await assembleHook({}, { agent: { session }, session }, async () => assembly)
  const memoryContext = assembly.contexts.find((entry) => entry.name === MEMORY_CONTEXT_NAME)
  assert.ok(memoryContext, 'native recall injects the memory context when the turn is admitted')
  assert.equal(memoryContext.interpolate, false)
  eventHook(session, {
    type: 'user/message',
    seq: 2,
    data: {
      source: {
        kind: 'runtime-context',
        sections: [{ name: MEMORY_CONTEXT_NAME, text: memoryContext.text }],
      },
    },
  })
  eventHook(session, { type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
  await new Promise((resolveTick) => setTimeout(resolveTick, 150))
  const autoState = JSON.parse(
    readFileSync(join(dataRoot, 'workbench', 'memory-engine', 'auto-state.json'), 'utf8'),
  )
  const savedTurn = Object.values(autoState.turns).find((row) => row.sessionId === 'native-session')
  assert.ok(savedTurn)
  assert.equal(savedTurn.status, 'completed')
  assert.equal(savedTurn.carriedAt !== null, true)
  assert.ok(
    savedTurn.items.some((item) => item.stage === 'carried'),
    'runtime-context evidence promoted the recalled item to carried before completion',
  )

  // Pausing the next turn skips recall without touching long-term settings.
  let res = await host.post('/auto/pause', { sessionId: 'native-session', paused: true })
  assert.deepEqual(res.json, { sessionId: 'native-session', paused: true })
  claimHook({
    agent: { session },
    message: {
      id: 'native-msg-2',
      source: { kind: 'user' },
      content: [{ type: 'text', text: '写标题要简洁' }],
    },
    turn: 2,
  })
  const pausedAssembly = { contexts: [] }
  await assembleHook({}, { agent: { session }, session }, async () => pausedAssembly)
  assert.deepEqual(pausedAssembly.contexts, [], 'a paused turn receives no memory context')
  res = await host.get('/auto/overview?sessionId=native-session')
  assert.equal(res.json.paused, false, 'the pending pause is consumed by the next claim')
  assert.equal(res.json.settings.autoRecall, true)

  // Unload releases hooks, engine timers and leaves MyBrain untouched.
  const before = readFileSync(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8')
  host.dispose()
  assert.equal(host.state.hooks.size, 0)
  assert.equal(readFileSync(join(dataRoot, 'MyBrain', '.brain', 'state.json'), 'utf8'), before)
})

/* --------------------------- maintainability guard ------------------------- */

test('maintainability boundary: host entry is a thin composition root and the bundle keeps real handlers', async () => {
  const hostPath = resolve(repoRoot, 'plugins/workbench-memory/src/host.js')
  const hostSource = readFileSync(hostPath, 'utf8')
  assert.ok(hostSource.split('\n').length <= 400, 'host entry stays a small composition root')
  for (const file of [
    'contract.js',
    'http.js',
    'http-adapter.js',
    'settings-store.js',
    'runtime.js',
    'auto.js',
    'native-bridge.js',
  ]) {
    assert.ok(
      existsSync(resolve(repoRoot, 'plugins/workbench-memory/src/server', file)),
      `${file} module present`,
    )
  }
  for (const name of [
    'name',
    'inject',
    'PLUGIN_ID',
    'PLUGIN_VERSION',
    'API_PREFIX',
    'DATA_ROOT_ENV',
    'FALLBACK_DATA_ROOT_ENV',
    'SETTINGS_DIR_ENV',
    'SETTINGS_FILE_NAME',
    'SETTINGS_DSH_SUBDIR',
    'PRINCIPAL_ID',
    'resolveSettingsLocation',
    'validateDataRoot',
    'resolveDataRoot',
    'apply',
  ]) {
    assert.ok(name in hostModule, `host export ${name} preserved`)
  }
  assert.equal(hostModule.name, 'no996-workbench-memory')
  assert.deepEqual(hostModule.inject, ['webServer', 'connection'])
  assert.equal(hostModule.API_PREFIX, '/api/workbench-memory')
  assert.equal(hostModule.PRINCIPAL_ID, 'local-owner')
  assert.equal(hostModule.PLUGIN_VERSION, '0.3.0')

  const bundled = await build({
    entryPoints: [hostPath],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    logLevel: 'silent',
  })
  const text = bundled.outputFiles[0].text
  for (const needle of [
    'handleBrainRoute',
    'handleMemoryRoute',
    'createMemoryAutomation',
    '/api/workbench-memory',
    'ROOT_LOCKED',
    'SETTINGS_STORE_UNAVAILABLE',
    'no996-workbench-memory.json',
    'NO996_MEMORY_SETTINGS_DIR',
    'SOURCE_NOT_RESTORED',
  ]) {
    assert.ok(text.includes(needle), `bundle retains ${needle}`)
  }
  assert.equal(text.includes('我的记忆'), false, 'host never emits the legacy name')
})
