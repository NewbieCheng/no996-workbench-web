import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, parse, resolve } from 'node:path'
import test from 'node:test'
import {
  API_PREFIX,
  DATA_ROOT_ENV,
  ROUTE_REGISTRATIONS,
  createBusinessRuntime,
  install,
  resolveDataRoot,
} from '../../../plugins/workbench-business/index.js'
import { ErrorBodySchema } from '../../../shared/workbench-contract.ts'
import { CapabilityCatalogSchema } from '../../../shared/capability-contract.ts'

async function makeTempRoot(prefix = 'no996-business-') {
  return mkdtemp(join(tmpdir(), prefix))
}

function ownerPeer() {
  return { principal: { kind: 'owner' }, signal: new AbortController().signal }
}

function guestPeer() {
  return { principal: { kind: 'guest' }, signal: new AbortController().signal }
}

function responseStub() {
  return {
    statusCode: 0,
    headers: {},
    headersSent: false,
    writableEnded: false,
    body: '',
    writeHead(status, headers) {
      this.statusCode = status
      this.headers = headers ?? {}
      this.headersSent = true
      return this
    },
    setHeader(key, value) {
      this.headers[String(key).toLowerCase()] = value
    },
    end(chunk) {
      if (chunk !== undefined) this.body += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      this.writableEnded = true
      this.headersSent = true
    },
  }
}

function assertErrorBody(body, expectedCode) {
  const parsed = ErrorBodySchema.safeParse(body)
  assert.equal(parsed.success, true, `error body must match ErrorBodySchema: ${JSON.stringify(body)}`)
  assert.equal(body.error.code, expectedCode)
  assert.ok(typeof body.error.message === 'string' && body.error.message.length > 0)
}

/**
 * Real HTTP server around the plugin handler with a fake official connection:
 * `admit` mirrors the Host/Origin rejection + owner Peer contract, so the test
 * exercises the plugin's own admission branches without touching real cookies.
 */
async function createHarness(options = {}) {
  let origin = ''
  const connection = {
    admit(request) {
      const requestOrigin = request.headers.origin
      if (typeof requestOrigin === 'string' && requestOrigin !== origin) return { rejection: 403 }
      if (options.reject === 503) return { rejection: 503 }
      if (request.headers['x-test-auth'] === 'owner') return { peer: ownerPeer() }
      if (request.headers['x-test-auth'] === 'guest') return { peer: guestPeer() }
      return { rejection: 401 }
    },
  }
  const runtime = createBusinessRuntime({
    config: options.config ?? {},
    env: options.env ?? { [DATA_ROOT_ENV]: options.root },
    platform: process.platform,
    connection,
  })
  const server = createServer((req, res) => {
    const peerHeader = req.headers['x-test-peer']
    if (peerHeader === 'owner') {
      void runtime.handler(req, res, ownerPeer())
      return
    }
    if (peerHeader === 'guest') {
      void runtime.handler(req, res, guestPeer())
      return
    }
    if (peerHeader === 'aborted') {
      void runtime.handler(req, res, { principal: { kind: 'owner' }, signal: AbortSignal.abort() })
      return
    }
    void runtime.handler(req, res)
  })
  // WHATWG fetch refuses a small set of "bad ports"; retry an OS-assigned
  // loopback port if Windows happens to hand us one of them.
  const blockedFetchPorts = new Set([6000, 6566, 6665, 6666, 6667, 6668, 6669, 10080, 5060, 5061])
  for (let attempt = 0; ; attempt += 1) {
    await new Promise((resolveListen, rejectListen) => {
      server.once('error', rejectListen)
      server.listen(0, '127.0.0.1', resolveListen)
    })
    const address = server.address()
    if (!blockedFetchPorts.has(address.port)) {
      origin = `http://127.0.0.1:${address.port}`
      break
    }
    await new Promise((resolveClose) => server.close(resolveClose))
    if (attempt > 10) throw new Error('could not obtain a fetch-safe loopback port')
  }

  async function request(path, requestOptions = {}) {
    const {
      method = 'GET',
      body,
      auth = 'owner',
      origin: requestOrigin = origin,
      peer,
      headers: extraHeaders = {},
      contentType = 'application/json',
      rawBody,
    } = requestOptions
    const headers = { ...extraHeaders }
    if (auth === 'owner') headers['x-test-auth'] = 'owner'
    else if (auth === 'guest') headers['x-test-auth'] = 'guest'
    if (requestOrigin !== undefined) headers.origin = requestOrigin
    if (peer !== undefined) headers['x-test-peer'] = peer
    let payload
    if (rawBody !== undefined) {
      payload = rawBody
      if (contentType !== null) headers['content-type'] = contentType
    } else if (body !== undefined) {
      payload = JSON.stringify(body)
      if (contentType !== null) headers['content-type'] = contentType
    }
    const response = await fetch(`${origin}${path}`, { method, headers, body: payload, redirect: 'manual' })
    const text = await response.text()
    let json = null
    try {
      json = JSON.parse(text)
    } catch {
      // non-JSON responses are allowed only for transport-level assertions
    }
    return { status: response.status, body: json, text, headers: response.headers }
  }

  async function close() {
    runtime.close()
    await new Promise((resolveClose) => {
      server.close(() => resolveClose())
      server.closeAllConnections?.()
    })
  }

  return { origin, runtime, request, close }
}

test('resolveDataRoot accepts only an explicit dedicated root and fails closed otherwise', async (t) => {
  const root = await makeTempRoot()
  const otherRoot = await makeTempRoot()
  t.after(() => rm(root, { recursive: true, force: true }))
  t.after(() => rm(otherRoot, { recursive: true, force: true }))

  assert.equal(resolveDataRoot({}, {}, process.platform).code, 'DATA_ROOT_UNCONFIGURED')
  assert.equal(resolveDataRoot({}, { [DATA_ROOT_ENV]: 'relative/workbench' }, process.platform).code, 'DATA_ROOT_NOT_ABSOLUTE')
  assert.equal(resolveDataRoot({}, { [DATA_ROOT_ENV]: parse(root).root }, process.platform).code, 'DATA_ROOT_UNSAFE')
  assert.equal(resolveDataRoot({}, { [DATA_ROOT_ENV]: homedir() }, process.platform).code, 'DATA_ROOT_UNSAFE')

  const homeParent = dirname(resolve(homedir()))
  if (homeParent !== parse(homeParent).root) {
    assert.equal(resolveDataRoot({}, { [DATA_ROOT_ENV]: homeParent }, process.platform).code, 'DATA_ROOT_UNSAFE')
  }
  assert.equal(
    resolveDataRoot({}, { [DATA_ROOT_ENV]: root, DSH_HOME: root }, process.platform).code,
    'DATA_ROOT_UNSAFE',
  )

  const filePath = join(root, 'not-a-directory')
  await writeFile(filePath, 'x', 'utf8')
  assert.equal(resolveDataRoot({}, { [DATA_ROOT_ENV]: filePath }, process.platform).code, 'DATA_ROOT_UNSAFE')

  const fromEnv = resolveDataRoot({}, { [DATA_ROOT_ENV]: root }, process.platform)
  assert.equal(fromEnv.configured, true)
  assert.equal(fromEnv.root, realpathSync.native(root))
  assert.equal(fromEnv.source, `env:${DATA_ROOT_ENV}`)
  assert.equal(fromEnv.code, null)

  // Explicit row config wins over process env and is validated the same way.
  const fromConfig = resolveDataRoot({ dataRoot: otherRoot }, { [DATA_ROOT_ENV]: root }, process.platform)
  assert.equal(fromConfig.configured, true)
  assert.equal(fromConfig.root, realpathSync.native(otherRoot))
  assert.equal(fromConfig.source, 'config')
})

test('install registers only owned /local/v1 prefixes, requires official auth, rolls back and disposes cleanly', async (t) => {
  const root = await makeTempRoot()
  t.after(() => rm(root, { recursive: true, force: true }))

  const routes = new Map()
  const effects = []
  const ctx = {
    connection: { admit: () => ({ rejection: 401 }) },
    webServer: {
      register(route) {
        const key = `${route.kind}:${route.path}`
        if (routes.has(key)) throw new Error('duplicate route')
        routes.set(key, route)
        return () => routes.delete(key)
      },
    },
    effect(fn, label) {
      effects.push({ dispose: fn(), label })
    },
  }

  const runtime = install(ctx, {}, { [DATA_ROOT_ENV]: root }, process.platform)
  assert.equal(runtime.resolution.configured, true)
  assert.equal(routes.size, ROUTE_REGISTRATIONS.length)
  assert.deepEqual(
    [...routes.keys()].sort(),
    ROUTE_REGISTRATIONS.map((r) => `${r.kind}:${r.path}`).sort(),
  )
  for (const route of routes.values()) {
    assert.equal(route.kind, 'prefix')
    assert.equal(route.auth, 'required')
    assert.ok(
      ['/local/v1/team', '/local/v1/panels', '/local/v1/deliverables', '/local/v1/capabilities', '/local/v1/system', '/local/v1/stage3', '/local/v1/collaboration', '/local/v1/studio-deliveries', '/local/v1/v2'].includes(route.path),
    )
  }
  for (const path of [
    '/local/v1/conversation-list',
    '/local/v1/models',
    '/local/v1/memory/state',
    '/local/v1/brain/state',
    '/api/sessions',
  ]) {
    const matched = [...routes.values()].some(
      (route) => path === route.path || path.startsWith(`${route.path}/`),
    )
    assert.equal(matched, false, `${path} must not be owned by workbench-business`)
  }
  assert.equal(effects.length, 1)

  const capturedHandler = routes.get(`prefix:${API_PREFIX}/panels`).handler
  effects[0].dispose()
  assert.equal(routes.size, 0)
  assert.equal(runtime.closed, true)

  const afterUnload = responseStub()
  await capturedHandler(
    { headers: {}, method: 'GET', url: `${API_PREFIX}/capabilities/catalog` },
    afterUnload,
    ownerPeer(),
  )
  assert.equal(afterUnload.statusCode, 503)
  assertErrorBody(JSON.parse(afterUnload.body), 'RUNTIME_FAILED')

  // A registration failure in the middle must roll back earlier rows and release the runtime.
  const partialRoutes = new Map()
  let registerCount = 0
  let partialRuntime = null
  const failingCtx = {
    connection: { admit: () => ({ rejection: 401 }) },
    webServer: {
      register(route) {
        registerCount += 1
        if (registerCount === 3) throw new Error('route conflict')
        const key = `${route.kind}:${route.path}`
        partialRoutes.set(key, route)
        return () => partialRoutes.delete(key)
      },
    },
    effect(fn) {
      // Cordis invokes the callback; the callback's throw propagates out of apply/install.
      const disposer = fn()
      return disposer
    },
  }
  assert.throws(
    () => {
      partialRuntime = install(failingCtx, {}, { [DATA_ROOT_ENV]: root }, process.platform)
    },
    /route conflict/,
  )
  assert.equal(partialRoutes.size, 0)
  assert.equal(partialRuntime, null)
})

test('owner real HTTP flow persists team/panels/deliverables, reports honest unconnected team actions and isolates roots', async (t) => {
  const root = await makeTempRoot()
  const otherRoot = await makeTempRoot()
  t.after(() => rm(root, { recursive: true, force: true }))
  t.after(() => rm(otherRoot, { recursive: true, force: true }))

  const harness = await createHarness({ root })
  t.after(() => harness.close())

  // Capability catalog and read-only system overview are real, owner-only reads.
  const capabilityResponse = await harness.request('/local/v1/capabilities/catalog')
  assert.equal(capabilityResponse.status, 200)
  const capability = CapabilityCatalogSchema.safeParse(capabilityResponse.body)
  assert.equal(capability.success, true, JSON.stringify(capabilityResponse.body).slice(0, 300))
  assert.ok(capabilityResponse.body.items.length > 0)
  const overview = await harness.request('/local/v1/system/overview')
  assert.equal(overview.status, 200)
  assert.equal(overview.body.product, '不加班 AI 工作台')
  assert.equal(overview.body.dshVersion, '0.4.0-alpha.1')
  assert.equal(overview.body.architecture, 'official-dsh-web')

  // Panels: proposal -> save -> persisted document; list route reads it back.
  const emptyPanels = await harness.request('/local/v1/panels/snapshot', { method: 'POST', body: {} })
  assert.equal(emptyPanels.status, 200)
  assert.deepEqual(emptyPanels.body, { panels: [], works: [], activities: [] })

  const proposal = await harness.request('/local/v1/panels/proposal-from-text', {
    method: 'POST',
    body: { text: '建个每周写稿小组，每周写三条文案，先写然后审核，不要发布' },
  })
  assert.equal(proposal.status, 200)
  const saveRequestId = randomUUID()
  const saveBody = { requestId: saveRequestId, ...proposal.body }
  const savedPanel = await harness.request('/local/v1/panels/save', { method: 'POST', body: saveBody })
  assert.equal(savedPanel.status, 200)
  assert.equal(savedPanel.body.revision, 1)
  const panelReplay = await harness.request('/local/v1/panels/save', { method: 'POST', body: saveBody })
  assert.equal(panelReplay.status, 200)
  assert.equal(panelReplay.body.id, savedPanel.body.id)
  const panelsFile = join(root, 'workbench', 'panels', 'state.json')
  assert.ok((await readFile(panelsFile, 'utf8')).includes(savedPanel.body.id))

  // Deliverables: create + list, idempotent replay and persisted document.
  const conversationId = randomUUID()
  const deliverableCreate = {
    requestId: randomUUID(),
    title: '爆款标题稿件',
    content: 'v1 候选标题：1. 青柚气泡水太爽了',
    cardKey: 'titles',
    pageId: 'titles',
    slotKey: 'titleDraft',
    conversationId,
    sourceKind: 'assistant_turn',
    sourceRunId: 'run_1',
  }
  const createdDeliverable = await harness.request('/local/v1/deliverables/create', {
    method: 'POST',
    body: deliverableCreate,
  })
  assert.equal(createdDeliverable.status, 200)
  assert.equal(createdDeliverable.body.currentVersion, 1)
  const replayedDeliverable = await harness.request('/local/v1/deliverables/create', {
    method: 'POST',
    body: deliverableCreate,
  })
  assert.equal(replayedDeliverable.status, 200)
  assert.equal(replayedDeliverable.body.id, createdDeliverable.body.id)
  const listedDeliverables = await harness.request('/local/v1/deliverables/list', {
    method: 'POST',
    body: { cardKey: 'titles' },
  })
  assert.equal(listedDeliverables.status, 200)
  assert.equal(listedDeliverables.body.items.length, 1)
  assert.equal(listedDeliverables.body.items[0].id, createdDeliverable.body.id)
  const deliverablesFile = join(root, 'workbench', 'deliverables', 'state.json')
  assert.ok((await readFile(deliverablesFile, 'utf8')).includes(createdDeliverable.body.id))

  // Team: pure business note/messages/plan persistence works; runtime-bound
  // observation/send/confirm stay honestly disconnected and never fake success.
  const noteRequestId = randomUUID()
  const noteText = `项目备注-${randomUUID()}`
  const noted = await harness.request('/local/v1/team/note', {
    method: 'POST',
    body: { requestId: noteRequestId, text: noteText },
  })
  assert.equal(noted.status, 200)
  const roomId = noted.body.message.roomId
  const messages = await harness.request('/local/v1/team/messages', {
    method: 'POST',
    body: { roomId },
  })
  assert.equal(messages.status, 200)
  assert.ok(messages.body.messages.some((message) => message.text === noteText))

  const snapshot = await harness.request('/local/v1/team/snapshot', {
    method: 'POST',
    body: { conversationId: null },
  })
  assert.equal(snapshot.status, 200)
  assert.equal(snapshot.body.native.observed, false)
  assert.equal(snapshot.body.capabilities.sendToLead, false)
  assert.equal(snapshot.body.capabilities.note, true)
  assert.ok(snapshot.body.messages.some((message) => message.text === noteText))

  const sendTurn = await harness.request('/local/v1/team/send', {
    method: 'POST',
    body: { conversationId: randomUUID(), requestId: randomUUID(), text: '发给总管' },
  })
  assert.equal(sendTurn.status, 503)
  assertErrorBody(sendTurn.body, 'RUNTIME_FAILED')
  const afterSend = await harness.request('/local/v1/team/messages', {
    method: 'POST',
    body: { roomId },
  })
  assert.equal(afterSend.body.messages.length, messages.body.messages.length)

  const plan = await harness.request('/local/v1/team/plan/create', {
    method: 'POST',
    body: {
      requestId: randomUUID(),
      conversationId: randomUUID(),
      title: '上新计划',
      steps: [{ stepKey: 'write', title: '写稿', roleKey: 'writer', dependsOn: [] }],
    },
  })
  assert.equal(plan.status, 200)
  assert.equal(plan.body.status, 'draft')
  const confirmPlan = await harness.request('/local/v1/team/plan/confirm', {
    method: 'POST',
    body: {
      requestId: randomUUID(),
      planId: plan.body.id,
      expectedRevision: 1,
      confirmed: true,
    },
  })
  assert.equal(confirmPlan.status, 503)
  assertErrorBody(confirmPlan.body, 'STORAGE_UNAVAILABLE')
  const planList = await harness.request('/local/v1/team/plan/list', { method: 'POST', body: {} })
  assert.equal(planList.status, 200)
  const storedPlan = planList.body.items.find((item) => item.id === plan.body.id)
  assert.equal(storedPlan.status, 'draft')
  assert.equal(storedPlan.revision, 1)
  const teamFile = join(root, 'workbench', 'team', 'state.json')
  const teamRaw = await readFile(teamFile, 'utf8')
  assert.ok(teamRaw.includes(noteText))
  assert.ok(teamRaw.includes(plan.body.id))
  assert.equal(teamRaw.includes('发给总管'), false)

  // Simulate plugin unload + restart: a new runtime over the same root reads the
  // persisted panel, deliverable and team records back from disk.
  await harness.close()
  const restarted = await createHarness({ root })
  try {
    const panelsAfterRestart = await restarted.request('/local/v1/panels/snapshot', { method: 'POST', body: {} })
    assert.equal(panelsAfterRestart.status, 200)
    assert.equal(panelsAfterRestart.body.panels.length, 1)
    assert.equal(panelsAfterRestart.body.panels[0].id, savedPanel.body.id)
    const deliverablesAfterRestart = await restarted.request('/local/v1/deliverables/list', {
      method: 'POST',
      body: {},
    })
    assert.equal(deliverablesAfterRestart.status, 200)
    assert.equal(deliverablesAfterRestart.body.items.length, 1)
    assert.equal(deliverablesAfterRestart.body.items[0].id, createdDeliverable.body.id)
    const teamAfterRestart = await restarted.request('/local/v1/team/messages', {
      method: 'POST',
      body: { roomId },
    })
    assert.equal(teamAfterRestart.status, 200)
    assert.ok(teamAfterRestart.body.messages.some((message) => message.text === noteText))

    // A second space root has its own empty stores; no cross-space leakage.
    const other = await createHarness({ root: otherRoot })
    try {
      const otherPanels = await other.request('/local/v1/panels/snapshot', { method: 'POST', body: {} })
      assert.deepEqual(otherPanels.body, { panels: [], works: [], activities: [] })
      const otherTeam = await other.request('/local/v1/team/messages', {
        method: 'POST',
        body: { roomId },
      })
      assert.equal(otherTeam.status, 200)
      assert.equal(otherTeam.body.messages.length, 0)
      const otherDeliverables = await other.request('/local/v1/deliverables/list', {
        method: 'POST',
        body: {},
      })
      assert.equal(otherDeliverables.status, 200)
      assert.equal(otherDeliverables.body.items.length, 0)
    } finally {
      await other.close()
    }
  } finally {
    await restarted.close()
  }
})

test('authentication, origin fence pass-through, schema validation, 64K body limit and no-query contract stay intact', async (t) => {
  const root = await makeTempRoot()
  t.after(() => rm(root, { recursive: true, force: true }))
  const harness = await createHarness({ root })
  t.after(() => harness.close())

  // Anonymous -> 401 contract body (official transport would reject earlier too).
  const anonymous = await harness.request('/local/v1/capabilities/catalog', { auth: 'none' })
  assert.equal(anonymous.status, 401)
  assertErrorBody(anonymous.body, 'LOCAL_AUTH_REQUIRED')

  // Wrong Origin -> 403; non-owner / aborted Peer -> 403; live owner Peer -> 200.
  const badOrigin = await harness.request('/local/v1/capabilities/catalog', { origin: 'http://evil.example' })
  assert.equal(badOrigin.status, 403)
  assertErrorBody(badOrigin.body, 'ORIGIN_DENIED')
  const guest = await harness.request('/local/v1/capabilities/catalog', { auth: 'guest' })
  assert.equal(guest.status, 403)
  assertErrorBody(guest.body, 'ORIGIN_DENIED')
  const guestPeer = await harness.request('/local/v1/capabilities/catalog', {
    auth: 'none',
    peer: 'guest',
    origin: undefined,
  })
  assert.equal(guestPeer.status, 403)
  const abortedPeer = await harness.request('/local/v1/capabilities/catalog', {
    auth: 'none',
    peer: 'aborted',
    origin: undefined,
  })
  assert.equal(abortedPeer.status, 403)
  const ownerPeerResponse = await harness.request('/local/v1/capabilities/catalog', {
    auth: 'none',
    peer: 'owner',
    origin: undefined,
  })
  assert.equal(ownerPeerResponse.status, 200)

  // Query parameter is rejected by the legacy no-query rule.
  const query = await harness.request('/local/v1/capabilities/catalog?x=1')
  assert.equal(query.status, 400)
  assertErrorBody(query.body, 'INVALID_INPUT')

  // Wrong content type, invalid JSON and schema violations keep ErrorBody.
  const wrongType = await harness.request('/local/v1/panels/snapshot', {
    method: 'POST',
    rawBody: '{}',
    contentType: 'text/plain',
  })
  assert.equal(wrongType.status, 400)
  assertErrorBody(wrongType.body, 'INVALID_INPUT')
  const invalidJson = await harness.request('/local/v1/panels/snapshot', {
    method: 'POST',
    rawBody: '{broken',
  })
  assert.equal(invalidJson.status, 400)
  assertErrorBody(invalidJson.body, 'INVALID_INPUT')
  const invalidSchema = await harness.request('/local/v1/panels/save', {
    method: 'POST',
    body: { requestId: randomUUID() },
  })
  assert.equal(invalidSchema.status, 400)
  assertErrorBody(invalidSchema.body, 'INVALID_INPUT')

  // Existing 64 KiB request-body bound.
  const oversized = await harness.request('/local/v1/panels/proposal-from-text', {
    method: 'POST',
    rawBody: JSON.stringify({ text: 'a'.repeat(70 * 1024) }),
  })
  assert.equal(oversized.status, 413)
  assertErrorBody(oversized.body, 'INPUT_TOO_LARGE')
})

test('missing data root fails closed with 503 without touching disk', async () => {
  const runtime = createBusinessRuntime({
    env: {},
    connection: { admit: () => ({ peer: ownerPeer() }) },
  })
  assert.equal(runtime.resolution.configured, false)
  assert.equal(runtime.resolution.code, 'DATA_ROOT_UNCONFIGURED')
  const response = responseStub()
  await runtime.handler(
    { headers: {}, method: 'GET', url: '/local/v1/capabilities/catalog' },
    response,
    ownerPeer(),
  )
  assert.equal(response.statusCode, 503)
  const body = JSON.parse(response.body)
  assertErrorBody(body, 'STORAGE_UNAVAILABLE')
  assert.ok(body.error.message.includes(DATA_ROOT_ENV))
  runtime.close()
})

test('owner real HTTP collaboration flow persists delivery/review records, stays authenticated and isolates spaces', async (t) => {
  const root = await makeTempRoot('no996-business-collab-')
  const otherRoot = await makeTempRoot('no996-business-collab-other-')
  t.after(() => rm(root, { recursive: true, force: true }))
  t.after(() => rm(otherRoot, { recursive: true, force: true }))

  const harness = await createHarness({ root })
  let restarted = null
  let other = null
  try {
    const anonymous = await harness.request('/local/v1/collaboration/state', { auth: 'none' })
    assert.equal(anonymous.status, 401)
    assertErrorBody(anonymous.body, 'LOCAL_AUTH_REQUIRED')
    const guest = await harness.request('/local/v1/collaboration/state', { auth: 'guest' })
    assert.equal(guest.status, 403)
    assertErrorBody(guest.body, 'ORIGIN_DENIED')
    const query = await harness.request('/local/v1/collaboration/state?x=1')
    assert.equal(query.status, 400)
    assertErrorBody(query.body, 'INVALID_INPUT')

    const empty = await harness.request('/local/v1/collaboration/state')
    assert.equal(empty.status, 200)
    assert.deepEqual(empty.body, {
      version: 1,
      deliveries: [],
      reviews: [],
      events: [],
      summary: { deliveryCount: 0, approvedCount: 0, returnedCount: 0, openReworkCount: 0 },
    })

    const taskId = `task-${randomUUID()}`
    const deliveryBody = {
      templateId: 'brand-delivery',
      roleId: 'copywriter',
      memberId: 'child-author-http-1',
      rootSessionId: 'root-http-1',
      taskId,
      taskRevision: 1,
      deliverableId: 'dlv_http_1',
      deliverableVersion: 1,
      note: 'HTTP 交付引用',
      evidenceRefs: ['receipt:http-run-1'],
    }
    const created = await harness.request('/local/v1/collaboration/deliveries', {
      method: 'POST',
      body: deliveryBody,
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.delivery.round, 1)
    assert.equal(created.body.state.summary.deliveryCount, 1)
    const deliveryId = created.body.delivery.id

    const selfReview = await harness.request('/local/v1/collaboration/reviews', {
      method: 'POST',
      body: {
        deliveryId,
        reviewerRoleId: 'copywriter',
        reviewerMemberId: 'another-member',
        decision: 'approved',
      },
    })
    assert.equal(selfReview.status, 409)
    assert.equal(selfReview.body.error.code, 'SELF_REVIEW_FORBIDDEN')
    assert.equal(selfReview.body.error.action, 'review')
    assert.ok(typeof selfReview.body.error.message === 'string' && selfReview.body.error.message.length > 0)

    const returned = await harness.request('/local/v1/collaboration/reviews', {
      method: 'POST',
      body: {
        deliveryId,
        reviewerRoleId: 'independent-reviewer',
        reviewerMemberId: 'child-reviewer-http-1',
        decision: 'returned',
        reasons: ['HTTP 返工原因'],
      },
    })
    assert.equal(returned.status, 201)
    assert.equal(returned.body.review.decision, 'returned')
    assert.equal(returned.body.state.summary.openReworkCount, 1)

    const rework = await harness.request('/local/v1/collaboration/deliveries', {
      method: 'POST',
      body: {
        ...deliveryBody,
        taskRevision: 2,
        deliverableVersion: 2,
        note: '第二轮返工交付引用',
      },
    })
    assert.equal(rework.status, 201)
    assert.equal(rework.body.delivery.round, 2)
    assert.equal(rework.body.delivery.reworkOfDeliveryId, deliveryId)
    const reworkId = rework.body.delivery.id

    const approved = await harness.request('/local/v1/collaboration/reviews', {
      method: 'POST',
      body: {
        deliveryId: reworkId,
        reviewerRoleId: 'independent-reviewer',
        reviewerMemberId: 'child-reviewer-http-1',
        decision: 'approved',
        reasons: ['第二轮复核通过'],
      },
    })
    assert.equal(approved.status, 201)
    assert.equal(approved.body.review.round, 2)
    assert.deepEqual(approved.body.state.summary, {
      deliveryCount: 2,
      approvedCount: 1,
      returnedCount: 1,
      openReworkCount: 0,
    })

    const storedRaw = await readFile(join(root, 'stage3', 'collaboration.json'), 'utf8')
    const stored = JSON.parse(storedRaw)
    assert.equal(stored.version, 1)
    assert.equal(stored.deliveries.length, 2)
    assert.equal(stored.reviews.length, 2)
    assert.equal(stored.events.length, 5)
    assert.equal(storedRaw.includes('"summary"'), false)
    assert.equal(storedRaw.includes('"status"'), false)
    assert.equal(storedRaw.includes('"published"'), false)

    await harness.close()
    restarted = await createHarness({ root })
    const afterRestart = await restarted.request('/local/v1/collaboration/state')
    assert.equal(afterRestart.status, 200)
    assert.equal(afterRestart.body.summary.deliveryCount, 2)
    assert.equal(afterRestart.body.summary.approvedCount, 1)
    assert.equal(afterRestart.body.deliveries[1].reworkOfDeliveryId, deliveryId)

    other = await createHarness({ root: otherRoot })
    const otherSpace = await other.request('/local/v1/collaboration/state')
    assert.equal(otherSpace.status, 200)
    assert.equal(otherSpace.body.summary.deliveryCount, 0)
  } finally {
    if (restarted) await restarted.close()
    if (other) await other.close()
    if (!harness.runtime.closed) await harness.close()
  }
})

test('corrupt state files fail closed through existing store contracts without overwriting data', async (t) => {
  const panelRoot = await makeTempRoot('no996-business-corrupt-panel-')
  const deliverableRoot = await makeTempRoot('no996-business-corrupt-deliverable-')
  const teamRoot = await makeTempRoot('no996-business-corrupt-team-')
  t.after(() => rm(panelRoot, { recursive: true, force: true }))
  t.after(() => rm(deliverableRoot, { recursive: true, force: true }))
  t.after(() => rm(teamRoot, { recursive: true, force: true }))

  // Panels: corrupt checksum/JSON with no backup -> 503 STORAGE_UNAVAILABLE, file untouched.
  const panelsDir = join(panelRoot, 'workbench', 'panels')
  await mkdir(panelsDir, { recursive: true })
  const panelsFile = join(panelsDir, 'state.json')
  const brokenPanels = '{not-valid-panel-state'
  await writeFile(panelsFile, brokenPanels, 'utf8')
  const panels = await createHarness({ root: panelRoot })
  try {
    const snapshot = await panels.request('/local/v1/panels/snapshot', { method: 'POST', body: {} })
    assert.equal(snapshot.status, 503)
    assertErrorBody(snapshot.body, 'STORAGE_UNAVAILABLE')
    const save = await panels.request('/local/v1/panels/save', {
      method: 'POST',
      body: {
        requestId: randomUUID(),
        name: '不能覆盖损坏文件',
        fields: [],
        blocks: [],
        roles: [],
        steps: [],
      },
    })
    assert.equal(save.status, 503)
    assertErrorBody(save.body, 'STORAGE_UNAVAILABLE')
    assert.equal(await readFile(panelsFile, 'utf8'), brokenPanels)
  } finally {
    await panels.close()
  }

  // Deliverables: corrupt JSON -> existing route maps to 500 INTERNAL_ERROR and never overwrites.
  const deliverableDir = join(deliverableRoot, 'workbench', 'deliverables')
  await mkdir(deliverableDir, { recursive: true })
  const deliverableFile = join(deliverableDir, 'state.json')
  const brokenDeliverables = '{not-valid-deliverable-state'
  await writeFile(deliverableFile, brokenDeliverables, 'utf8')
  const deliverables = await createHarness({ root: deliverableRoot })
  try {
    const list = await deliverables.request('/local/v1/deliverables/list', { method: 'POST', body: {} })
    assert.equal(list.status, 500)
    assertErrorBody(list.body, 'INTERNAL_ERROR')
    const create = await deliverables.request('/local/v1/deliverables/create', {
      method: 'POST',
      body: {
        requestId: randomUUID(),
        title: '不能覆盖损坏文件',
        content: '稿件',
        sourceKind: 'assistant_turn',
      },
    })
    assert.equal(create.status, 500)
    assertErrorBody(create.body, 'INTERNAL_ERROR')
    assert.equal(await readFile(deliverableFile, 'utf8'), brokenDeliverables)
  } finally {
    await deliverables.close()
  }

  // Team: corrupt state -> snapshot reports team_state_unreadable and writes stay blocked.
  const teamDir = join(teamRoot, 'workbench', 'team')
  await mkdir(teamDir, { recursive: true })
  const teamFile = join(teamDir, 'state.json')
  const brokenTeam = '{not-valid-team-state'
  await writeFile(teamFile, brokenTeam, 'utf8')
  const team = await createHarness({ root: teamRoot })
  try {
    const snapshot = await team.request('/local/v1/team/snapshot', {
      method: 'POST',
      body: { conversationId: null },
    })
    assert.equal(snapshot.status, 200)
    assert.equal(snapshot.body.failure, 'team_state_unreadable')
    assert.equal(snapshot.body.capabilities.note, false)
    assert.equal(snapshot.body.capabilities.sendToLead, false)
    const note = await team.request('/local/v1/team/note', {
      method: 'POST',
      body: { requestId: randomUUID(), text: '不能落盘' },
    })
    assert.equal(note.status, 503)
    assertErrorBody(note.body, 'STORAGE_UNAVAILABLE')
    assert.equal(await readFile(teamFile, 'utf8'), brokenTeam)
  } finally {
    await team.close()
  }
})

test('owner HTTP studio drafts persist across restart with CAS and space isolation', async (t) => {
  const root = await makeTempRoot('no996-studio-http-')
  const otherRoot = await makeTempRoot('no996-studio-http-other-')
  t.after(() => rm(root, { recursive: true, force: true }))
  t.after(() => rm(otherRoot, { recursive: true, force: true }))
  const scope = { pageId: 'titles', projectId: null }
  let restarted
  let other
  try {
    const harness = await createHarness({ root })
    try {
      const empty = await harness.request('/local/v1/panels/studio/snapshot', { method: 'POST', body: scope })
      assert.equal(empty.status, 200)
      assert.equal(empty.body.available, true)
      assert.equal(empty.body.revision, 0)
      assert.equal(empty.body.draft, null)
      const saved = await harness.request('/local/v1/panels/studio/draft/save', {
        method: 'POST',
        body: {
          ...scope, draftId: 'titles:current', mutationId: 'm1', expectedRevision: 0,
          title: '通勤杯标题', data: { topic: '保温杯', count: '5', items: [{ id: '1', text: '标题一' }] },
        },
      })
      assert.equal(saved.status, 200)
      assert.equal(saved.body.revision, 1)
      assert.equal(saved.body.draft.title, '通勤杯标题')
      const replay = await harness.request('/local/v1/panels/studio/draft/save', {
        method: 'POST',
        body: {
          ...scope, draftId: 'titles:current', mutationId: 'm1', expectedRevision: 0,
          title: '通勤杯标题', data: { topic: '保温杯', count: '5', items: [{ id: '1', text: '标题一' }] },
        },
      })
      assert.equal(replay.status, 200)
      assert.equal(replay.body.revision, 1)
      const conflict = await harness.request('/local/v1/panels/studio/draft/save', {
        method: 'POST',
        body: { ...scope, draftId: 'titles:current', mutationId: 'm2', expectedRevision: 0, title: '覆盖', data: {} },
      })
      assert.equal(conflict.status, 409)
      assertErrorBody(conflict.body, 'REQUEST_CONFLICT')
      const anonymous = await harness.request('/local/v1/panels/studio/snapshot', {
        method: 'POST', body: scope, auth: 'none',
      })
      assert.equal(anonymous.status, 401)
      const guest = await harness.request('/local/v1/panels/studio/snapshot', {
        method: 'POST', body: scope, auth: 'guest',
      })
      assert.ok(guest.status === 401 || guest.status === 403)
    } finally {
      await harness.close()
    }
    restarted = await createHarness({ root })
    const loaded = await restarted.request('/local/v1/panels/studio/snapshot', { method: 'POST', body: scope })
    assert.equal(loaded.status, 200)
    assert.equal(loaded.body.revision, 1)
    assert.equal(loaded.body.draft.data.topic, '保温杯')
    other = await createHarness({ root: otherRoot })
    const isolated = await other.request('/local/v1/panels/studio/snapshot', { method: 'POST', body: scope })
    assert.equal(isolated.status, 200)
    assert.equal(isolated.body.revision, 0)
    assert.equal(isolated.body.draft, null)
  } finally {
    if (restarted) await restarted.close()
    if (other) await other.close()
  }
})
