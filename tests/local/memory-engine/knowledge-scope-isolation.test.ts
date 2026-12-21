import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createBrainService } from '../../../server/brain/index.ts'
import { createMemoryAutomation } from '../../../server/memory-engine/auto.ts'
import { createKnowledgeServer } from '../../../plugins/workbench-knowledge/src/host.js'
import { apply as applyMemoryHost } from '../../../plugins/workbench-memory/src/host.js'

const OWNER_PEER = { principal: { kind: 'owner' }, signal: new AbortController().signal }
const PERSONA = 'persona_lin'
const PRODUCT = 'prod_cup'
const CHANNEL = 'moments'
const QUERY = '清露'

interface Fixture {
  temp: string
  kb: ReturnType<typeof createKnowledgeServer>
  service: any
  library: any
  pA: any
  pB: any
  aDoc1: any
  aDoc2: any
  bDoc: any
  publicDoc: any
  otherPersonaDoc: any
  otherProductDoc: any
}

async function setupKnowledge(t: { after: (fn: () => unknown) => void }): Promise<Fixture> {
  const temp = await mkdtemp(join(tmpdir(), 'no996-kb-scope-'))
  const kbRoot = join(temp, 'kb-root', '超级AI助理')
  const kb = createKnowledgeServer({
    config: { dataRoot: kbRoot },
    env: { NO996_KNOWLEDGE_SETTINGS_DIR: join(temp, 'kb-settings'), DSH_HOME: join(temp, 'kb-dsh-home') },
    watch: false,
  })
  t.after(async () => {
    try { kb.close() } catch {}
    await rm(temp, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 })
  })
  await kb.ready
  const library = kb.library
  assert.ok(library, 'knowledge library is ready')
  await library.load()
  await library.initLibrary({ includeTemplates: true })

  const pA = (await library.createProject({ name: '项目甲', category: '04-客户交付', goal: '甲项目', next: '甲下一步' })).project
  const pB = (await library.createProject({ name: '项目乙', category: '04-客户交付', goal: '乙项目', next: '乙下一步' })).project
  const front = (extra: string) => `---\n${extra}\n---\n`
  const aDoc1 = await library.createDocument({
    dir: `${pA.rel}/02-项目资料`,
    name: '规格',
    content: `${front(`personaId: ${PERSONA}\nproductId: ${PRODUCT}`)}# 规格\n\n清露主推规格：500 mL 家庭装。FACT_A_500ML\n`,
  })
  const aDoc2 = await library.createDocument({
    dir: `${pA.rel}/02-项目资料`,
    name: '主图补充',
    content: `${front(`personaId: ${PERSONA}\nproductId: ${PRODUCT}`)}# 主图补充\n\n清露项目甲第二份资料。A_SECOND_DOC_MARKER\n`,
  })
  const bDoc = await library.createDocument({
    dir: `${pB.rel}/02-项目资料`,
    name: '规格',
    content: `${front(`personaId: ${PERSONA}\nproductId: ${PRODUCT}`)}# 规格\n\n清露主推规格：800 mL 礼盒装。FACT_B_800ML\n`,
  })
  const publicDoc = await library.createDocument({
    dir: '06-知识与方法论',
    name: '公共资料',
    content: '# 公共资料\n\n清露公共方法论文档，不属于任何项目。LIBRARY_PUBLIC_MARKER\n',
  })
  const otherPersonaDoc = await library.createDocument({
    dir: `${pA.rel}/02-项目资料`,
    name: '他人设',
    content: `${front(`personaId: persona_other\nproductId: ${PRODUCT}`)}# 他人设\n\n清露其他人设资料。OTHER_PERSONA_MARKER\n`,
  })
  const otherProductDoc = await library.createDocument({
    dir: `${pA.rel}/02-项目资料`,
    name: '其他产品',
    content: `${front(`personaId: ${PERSONA}\nproductId: prod_other`)}# 其他产品\n\n清露其他产品资料。OTHER_PRODUCT_MARKER\n`,
  })
  return {
    temp,
    kb,
    service: kb.service,
    library,
    pA,
    pB,
    aDoc1,
    aDoc2,
    bDoc,
    publicDoc,
    otherPersonaDoc,
    otherProductDoc,
  }
}

test('knowledge bridge scope: project/prefix/persona/product/rels intersect, exact rels never widen, absent scope keeps public search', async (t) => {
  const fx = await setupKnowledge(t)
  const { service, pA, pB, aDoc1, aDoc2, bDoc, publicDoc } = fx

  // Genuinely unscoped interactive search keeps the authorized public default,
  // while documents carrying persona/product metadata stay fail-closed.
  const publicSearch = await service.searchAuthorized(QUERY)
  assert.equal(publicSearch.available, true)
  assert.deepEqual(publicSearch.items.map((item: any) => item.rel), [publicDoc.rel])

  // Project + persona + product all match -> only project A's matching doc.
  const scoped = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(scoped.items.map((item: any) => item.rel).sort(), [aDoc1.rel, aDoc2.rel].sort())

  // Project + prefix is an intersection (AND), not a union.
  const conflictPrefix = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, prefix: '06-知识与方法论' },
  })
  assert.deepEqual(conflictPrefix.items, [])
  const matchingPrefix = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, prefix: `${pA.rel}/02-项目资料`, personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(matchingPrefix.items.map((item: any) => item.rel).sort(), [aDoc1.rel, aDoc2.rel].sort())

  // Project B docs never surface under project A constraints.
  const projectA = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, personaId: PERSONA, productId: PRODUCT },
  })
  assert.ok(projectA.items.every((item: any) => item.rel !== bDoc.rel))
  const projectB = await service.searchAuthorized(QUERY, {
    scope: { projectId: pB.id, personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(projectB.items.map((item: any) => item.rel), [bDoc.rel])

  // Exact selected rel (singular or list) matches only that document.
  const oneRel = await service.searchAuthorized(QUERY, {
    scope: { rels: [aDoc1.rel], personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(oneRel.items.map((item: any) => item.rel), [aDoc1.rel])
  const oneRelAlias = await service.searchAuthorized(QUERY, {
    scope: { rel: aDoc1.rel, personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(oneRelAlias.items.map((item: any) => item.rel), [aDoc1.rel])
  const relOutsideProject = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, rels: [bDoc.rel], personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(relOutsideProject.items, [])
  const relAndPersona = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, rels: [aDoc1.rel, aDoc2.rel], personaId: PERSONA, productId: PRODUCT },
  })
  assert.deepEqual(relAndPersona.items.map((item: any) => item.rel).sort(), [aDoc1.rel, aDoc2.rel].sort())

  // Persona/product constraints are exact and intersect with project.
  const otherPersona = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, personaId: 'persona_other', productId: PRODUCT },
  })
  assert.deepEqual(otherPersona.items.map((item: any) => item.rel), [fx.otherPersonaDoc.rel])
  const otherProduct = await service.searchAuthorized(QUERY, {
    scope: { projectId: pA.id, personaId: PERSONA, productId: 'prod_other' },
  })
  assert.deepEqual(otherProduct.items.map((item: any) => item.rel), [fx.otherProductDoc.rel])

  // Resolve/recheck honors the same scope and fails closed out of scope.
  const okResolve = await service.resolveAuthorized(aDoc1.rel, {
    scope: { projectId: pA.id, personaId: PERSONA, productId: PRODUCT, rels: [aDoc1.rel] },
  })
  assert.equal(okResolve.available, true)
  const wrongProject = await service.resolveAuthorized(aDoc1.rel, {
    scope: { projectId: pB.id, personaId: PERSONA, productId: PRODUCT },
  })
  assert.equal(wrongProject.available, false)
  assert.equal(wrongProject.reason, 'OUT_OF_SCOPE')
  const wrongRel = await service.resolveAuthorized(aDoc1.rel, { scope: { rels: [aDoc2.rel] } })
  assert.equal(wrongRel.available, false)
  assert.equal(wrongRel.reason, 'OUT_OF_SCOPE')
  const wrongPersona = await service.resolveAuthorized(aDoc1.rel, {
    scope: { personaId: 'persona_other' },
  })
  assert.equal(wrongPersona.available, false)
  assert.equal(wrongPersona.reason, 'OUT_OF_SCOPE')
})

test('auto memory recall propagates scope and fails closed on project mismatch without whole-library fallback', async (t) => {
  const fx = await setupKnowledge(t)
  const brainRoot = await mkdtemp(join(tmpdir(), 'no996-scope-brain-'))
  t.after(async () => {
    await rm(brainRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 })
  })
  const brain = createBrainService({ rootDir: brainRoot, principalId: 'local-owner' })
  const searchCalls: any[] = []
  const resolveCalls: any[] = []
  const provider = {
    search(query: string, options: any) {
      searchCalls.push({ query, options })
      return fx.service.search(query, options)
    },
    resolve(ref: any, options?: any) {
      resolveCalls.push({ ref, options })
      return fx.service.resolve(ref, options)
    },
    offerCollection: (input: any) => fx.service.offerCollection(input),
  }
  const auto = createMemoryAutomation({
    rootDir: brainRoot,
    brain,
    spaceId: 'space_scope',
    workspaceDir: join(fx.temp, 'workspace'),
    knowledge: provider,
  })
  t.after(() => auto.close())

  await brain.saveDocument({
    title: '项目甲记忆',
    body: '记忆规则甲：清露规格以甲项目为准。MEM_A_RULE',
    type: 'rule',
    scope: 'project',
    projectId: fx.pA.id,
    bindings: { personaId: PERSONA, productId: PRODUCT, channel: CHANNEL },
    privacy: 'internal',
    tags: ['writing'],
  })
  await brain.saveDocument({
    title: '项目乙记忆',
    body: '记忆规则乙：清露规格以乙项目为准。MEM_B_RULE',
    type: 'rule',
    scope: 'project',
    projectId: fx.pB.id,
    bindings: { personaId: PERSONA, productId: PRODUCT, channel: CHANNEL },
    privacy: 'internal',
    tags: ['writing'],
  })

  const binding = { projectId: fx.pA.id, personaId: PERSONA, productId: PRODUCT, channel: CHANNEL }
  const claim = (overrides: any = {}) =>
    auto.beginClaim({
      sessionId: 'sess-scope-auto',
      turn: String(overrides.turn ?? 1),
      userMessageId: `msg-${overrides.turn ?? 1}`,
      spaceId: 'space_scope',
      workspaceDir: join(fx.temp, 'workspace'),
      binding,
      text: QUERY,
      ...overrides,
    })

  // Turn 1: project A bound, no pinned selection -> only project A docs, not library or B.
  const c1 = await claim({ turn: 1 })
  const a1 = await auto.assemble({
    turnKey: c1.turnKey,
    sessionId: 'sess-scope-auto',
    text: QUERY,
    binding,
  })
  assert.equal(a1.outcome, 'assembled')
  assert.ok(a1.block.includes('FACT_A_500ML'))
  assert.ok(!a1.block.includes('FACT_B_800ML'))
  assert.ok(!a1.block.includes('LIBRARY_PUBLIC_MARKER'))
  assert.ok(!a1.block.includes('MEM_B_RULE'))
  assert.ok(a1.block.includes('MEM_A_RULE'))
  assert.deepEqual(searchCalls.at(-1).options.scope, { projectId: fx.pA.id, personaId: PERSONA, productId: PRODUCT })

  // Turn 2 (same session): explicit single selected doc stays exact even though project A has more docs.
  const c2 = await claim({ turn: 2, knowledgeScope: { rels: [fx.aDoc1.rel] } })
  const a2 = await auto.assemble({
    turnKey: c2.turnKey,
    sessionId: 'sess-scope-auto',
    text: QUERY,
    binding,
  })
  assert.ok(a2.block.includes('FACT_A_500ML'))
  assert.ok(!a2.block.includes('A_SECOND_DOC_MARKER'))
  assert.ok(!a2.block.includes('FACT_B_800ML'))
  assert.ok(!a2.block.includes('LIBRARY_PUBLIC_MARKER'))
  assert.deepEqual(searchCalls.at(-1).options.scope, {
    projectId: fx.pA.id,
    personaId: PERSONA,
    productId: PRODUCT,
    rels: [fx.aDoc1.rel],
  })
  const resolveScoped = resolveCalls.find((call) => call.ref?.rel === fx.aDoc1.rel && call.options?.scope)
  assert.ok(resolveScoped, 'knowledge source recheck also receives the explicit scope')

  // Turn 3 (same session): memory project A vs knowledge project B -> fail closed, no search, clear reason.
  const beforeMismatch = searchCalls.length
  const c3 = await claim({ turn: 3, knowledgeScope: { projectId: fx.pB.id, rels: [fx.bDoc.rel] } })
  const a3 = await auto.assemble({
    turnKey: c3.turnKey,
    sessionId: 'sess-scope-auto',
    text: QUERY,
    binding,
  })
  assert.equal(a3.outcome, 'assembled')
  assert.ok(a3.items.every((item) => item.kind !== 'knowledge'))
  assert.ok(!a3.block.includes('FACT_A_500ML'))
  assert.ok(!a3.block.includes('FACT_B_800ML'))
  assert.ok(!a3.block.includes('LIBRARY_PUBLIC_MARKER'))
  assert.ok(a3.block.includes('MEM_A_RULE'), 'memory recall still works in its own project')
  assert.equal(searchCalls.length, beforeMismatch, 'mismatch must not issue any knowledge search')
  assert.equal((await auto.getTurn(c3.turnKey))?.knowledgeSkipReason, 'SCOPE_MISMATCH')

  // Turn 4 (same session): unresolved binding reason also skips knowledge search entirely.
  const c4 = await claim({ turn: 4, knowledgeSkipReason: 'BINDING_UNAVAILABLE' })
  const a4 = await auto.assemble({
    turnKey: c4.turnKey,
    sessionId: 'sess-scope-auto',
    text: QUERY,
    binding,
  })
  assert.ok(a4.items.every((item) => item.kind !== 'knowledge'))
  assert.equal(searchCalls.length, beforeMismatch)
  assert.equal((await auto.getTurn(c4.turnKey))?.knowledgeSkipReason, 'BINDING_UNAVAILABLE')
})

test('memory host prepareClaim: pinned selection, project mismatch and same-session subsequent turns stay isolated', async (t) => {
  const fx = await setupKnowledge(t)
  const memRoot = await mkdtemp(join(tmpdir(), 'no996-scope-mem-'))
  const workspaceDir = join(fx.temp, 'workspace')
  const hooks = new Map<string, Function>()
  const routeState: { route: any; disposers: Array<() => void> } = { route: null, disposers: [] }
  const ctx = {
    webServer: {
      register(route: any) {
        routeState.route = route
        return () => {}
      },
    },
    connection: { admit: () => ({ rejection: 401 }) },
    get(name: string) {
      return name === 'no996KnowledgeV1' ? fx.service : undefined
    },
    on(name: string, fn: Function) {
      hooks.set(name, fn)
      return () => {}
    },
    effect(fn: () => unknown) {
      const disposer = fn()
      if (typeof disposer === 'function') routeState.disposers.push(disposer as () => void)
    },
  }
  applyMemoryHost(ctx as any, { dataRoot: memRoot })
  t.after(async () => {
    for (const disposer of routeState.disposers.splice(0).reverse()) {
      try { disposer() } catch {}
    }
    await rm(memRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 50 })
  })
  assert.ok(routeState.route, 'memory host route registered')
  assert.ok(hooks.has('agent/inbox/claimed') && hooks.has('system-prompt/assemble'))

  const server = createServer((req, res) => {
    void routeState.route.handler(req, res, OWNER_PEER)
  })
  await new Promise<void>((resolveListen) => server.listen(0, '127.0.0.1', () => resolveListen()))
  t.after(() => new Promise<void>((resolveClose) => server.close(() => resolveClose())))
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const endpoint = `http://127.0.0.1:${address.port}/api/workbench-memory`

  async function post(sub: string, body: unknown) {
    const res = await fetch(`${endpoint}${sub}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: endpoint },
      body: JSON.stringify(body),
    })
    const text = await res.text()
    let json: any = null
    try { json = JSON.parse(text) } catch {}
    assert.equal(res.status, 200, `${sub} failed: ${res.status} ${text.slice(0, 300)}`)
    return json
  }

  const saveRule = (projectId: string, title: string, body: string) =>
    post('/brain/document/save', {
      type: 'rule',
      title,
      body,
      scope: 'project',
      projectId,
      bindings: { personaId: PERSONA, productId: PRODUCT, channel: CHANNEL },
      privacy: 'internal',
      tags: ['writing'],
    })

  await saveRule(fx.pA.id, '甲项目记忆', '记忆规则甲：清露甲项目。MEM_A_RULE')
  await saveRule(fx.pB.id, '乙项目记忆', '记忆规则乙：清露乙项目。MEM_B_RULE')
  const sessionId = 'session-scope-host'
  await post('/engine/binding/set', {
    conversationId: sessionId,
    scope: { projectId: fx.pA.id, personaId: PERSONA, productId: PRODUCT, channel: CHANNEL },
  })
  await post('/auto/settings', { autoRecall: true, expectedRevision: 0 })

  const claimHook = hooks.get('agent/inbox/claimed')!
  const assembleHook = hooks.get('system-prompt/assemble')!

  async function runTurn(turn: number, text: string) {
    const session = { id: sessionId, header: { cwd: workspaceDir } }
    claimHook({
      agent: { session },
      message: { id: `msg-${turn}`, source: { kind: 'user' }, content: [{ type: 'text', text }] },
      turn,
    })
    const assembly = { contexts: [] as any[] }
    await assembleHook({}, { agent: { session }, session }, async () => assembly)
    const block =
      assembly.contexts.find((entry) => entry.name === 'no996.memory.recall')?.text ?? ''
    const state = JSON.parse(await readFile(join(memRoot, 'workbench', 'memory-engine', 'auto-state.json'), 'utf8'))
    const savedTurn = Object.values(state.turns).find((row: any) => row.sessionId === sessionId && row.turn === String(turn)) as any
    return { block, turn: savedTurn }
  }

  // Turn 1: project A bound, pinned empty -> only project A docs (never B or root library).
  await fx.library.setBinding({ sessionId, projectId: fx.pA.id, pinned: [] })
  const t1 = await runTurn(1, QUERY)
  assert.ok(t1.block.includes('FACT_A_500ML'))
  assert.ok(!t1.block.includes('FACT_B_800ML'))
  assert.ok(!t1.block.includes('LIBRARY_PUBLIC_MARKER'))
  assert.ok(t1.block.includes('MEM_A_RULE'))
  assert.ok(!t1.block.includes('MEM_B_RULE'))

  // Turn 2 (same session): single pinned doc stays exact, no widening to other A docs.
  await fx.library.setBinding({ sessionId, projectId: fx.pA.id, pinned: [fx.aDoc1.rel] })
  const t2 = await runTurn(2, QUERY)
  assert.ok(t2.block.includes('FACT_A_500ML'))
  assert.ok(!t2.block.includes('A_SECOND_DOC_MARKER'))
  assert.ok(!t2.block.includes('FACT_B_800ML'))
  assert.ok(!t2.block.includes('LIBRARY_PUBLIC_MARKER'))

  // Turn 3 (same session): memory project A vs knowledge project B -> fail closed with clear reason.
  await fx.library.setBinding({ sessionId, projectId: fx.pB.id, pinned: [fx.bDoc.rel] })
  const t3 = await runTurn(3, QUERY)
  assert.ok(!t3.block.includes('FACT_B_800ML'))
  assert.ok(!t3.block.includes('FACT_A_500ML'))
  assert.ok(!t3.block.includes('LIBRARY_PUBLIC_MARKER'))
  assert.ok(t3.block.includes('MEM_A_RULE'))
  assert.equal(t3.turn?.knowledgeSkipReason, 'SCOPE_MISMATCH')
  assert.ok((t3.turn?.items ?? []).every((item: any) => item.kind !== 'knowledge'))

  // Turn 4 (same session): fixing both bindings back to project A restores scoped recall.
  await fx.library.setBinding({ sessionId, projectId: fx.pA.id, pinned: [fx.aDoc1.rel] })
  const t4 = await runTurn(4, QUERY)
  assert.ok(t4.block.includes('FACT_A_500ML'))
  assert.ok(!t4.block.includes('FACT_B_800ML'))
  assert.equal(t4.turn?.knowledgeSkipReason ?? null, null)

  // Turn 5 (same session): knowledge session binding unavailable must not fall back to whole-library search.
  fx.kb.close()
  const t5 = await runTurn(5, QUERY)
  assert.ok(t5.turn?.knowledgeSkipReason)
  assert.ok(!t5.block.includes('FACT_A_500ML'))
  assert.ok(!t5.block.includes('FACT_B_800ML'))
  assert.ok(!t5.block.includes('LIBRARY_PUBLIC_MARKER'))
})
