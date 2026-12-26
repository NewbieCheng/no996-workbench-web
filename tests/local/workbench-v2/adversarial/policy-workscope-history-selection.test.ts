/**
 * Offline adversarial contract tests for work-scope, result-history and selection-patch.
 *
 * Everything here is synthetic and in-memory: no files, browser, network, model,
 * real profile or real service is touched. Prefixes:
 *   [F-*] a confirmed production defect, kept as a minimal failing case;
 *   [P-*] an adversarial boundary that the module already rejects fail-closed.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import * as W from '../../../../server/workbench-v2/work-scope.ts'
import * as H from '../../../../server/workbench-v2/result-history.ts'
import * as S from '../../../../server/workbench-v2/selection-patch.ts'

// ---------------------------------------------------------------------------
// work-scope.ts
// ---------------------------------------------------------------------------
const W_SPACE = 'space-a'
const W_PROJECT = {
  spaceId: W_SPACE, projectId: 'prj-1', status: 'active', bindingVersion: 1,
  access: 'write', directoryRef: 'dir-1',
}
const W_GRANT = {
  grantId: 'grt-main-1', spaceId: W_SPACE, projectId: 'prj-1', kind: 'main',
  status: 'active', grantVersion: 1, pathRef: 'dir-1',
}
const W_DOC = {
  spaceId: W_SPACE, documentId: 'doc-1', projectId: 'prj-1', pageId: 'titles',
  revision: 1, status: 'active', title: '合成标题',
}

function wStore(overrides: any = {}): any {
  return {
    spaceId: W_SPACE,
    getProject: () => W_PROJECT,
    listGrants: () => [W_GRANT],
    getDocument: (documentId: string) => documentId === W_DOC.documentId ? W_DOC : undefined,
    ...overrides,
  }
}
function wReq(overrides: any = {}): any {
  return { spaceId: W_SPACE, projectId: 'prj-1', pageId: 'titles', documentId: 'doc-1', ...overrides }
}
function wFail(result: any, code: string): void {
  assert.equal(result?.ok, false, `expected failure ${code}`)
  assert.equal(result.allowed, false)
  assert.equal(result.code, code)
  assert.deepEqual(result.reasons, [code])
}

test('[F-W1] corrupt read-only project metadata must not silently become writable', () => {
  // The adapter reads access from external_refs_json. This is a truncated
  // read-only declaration (synthetic, no catalog file opened).
  const catalog = {
    spaceId: W_SPACE,
    get: () => ({
      project_id: 'prj-1', space_id: W_SPACE, status: 'active', binding_version: 1,
      external_refs_json: '{"version":1,"externalRefs":[],"access":"read"', directory_ref: 'dir-1',
    }),
    all: () => [{
      grant_id: 'grt-main-1', space_id: W_SPACE, project_id: 'prj-1', kind: 'main',
      status: 'active', grant_version: 1, path_ref: 'dir-1',
    }],
  }
  const store = W.createCatalogWorkScopeStore(catalog as never, { get: () => W_DOC })
  const result = W.resolveWorkScope(store, wReq())
  assert.equal(result.ok, false, 'malformed read-only metadata must fail closed, not default to write')
  if (!result.ok) assert.equal(result.code, 'PROJECT_READONLY')
  assert.equal('scope' in result, false)
})

test('[F-W2] zero-width and bidi-control characters must not be accepted inside work IDs', () => {
  // U+200B (zero-width space) and U+202E (right-to-left override).
  for (const bad of ['\u200b', 'titles\u200b', 'tit\u202eles']) {
    assert.throws(
      () => W.workScopeKey({ spaceId: W_SPACE, projectId: 'prj-1', pageId: bad, documentId: 'doc-1' }),
      TypeError,
      `pageId ${JSON.stringify(bad)} must be rejected by workScopeKey`,
    )
  }
  const normalized = W.normalizeWorkTarget({
    pageId: 'tit\u200bles', projectId: 'prj-1', documentId: 'doc-1', revision: 1,
  })
  assert.equal(normalized.ok, false, 'zero-width pageId must be rejected by normalizeWorkTarget')
  const doc = { ...W_DOC, pageId: 'tit\u200bles' }
  const resolved = W.resolveWorkScope(wStore({ getDocument: () => doc }), wReq({ pageId: doc.pageId }))
  assert.equal(resolved.ok, false, 'zero-width pageId must be rejected by resolveWorkScope')
})

test('[F-W3] revisions and binding versions beyond Number.MAX_SAFE_INTEGER fail closed', () => {
  const unsafe = 2 ** 53 // Number.MAX_SAFE_INTEGER + 1
  const scope = W.resolveWorkScope(wStore(), wReq())
  if (!scope.ok) assert.fail(`baseline scope failed: ${scope.code}`)
  let freezeRejected = false
  try {
    W.freezeWorkTarget({ ...scope.scope, baseRevision: unsafe, projectBindingVersion: unsafe })
  } catch {
    freezeRejected = true
  }
  const actual = {
    normalizeRejected: W.normalizeWorkTarget({
      pageId: 'titles', projectId: 'prj-1', documentId: 'doc-1', revision: unsafe,
    }).ok === false,
    revisionRejected: W.resolveWorkScope(wStore(), wReq({ expectedRevision: unsafe })).code === 'REVISION_INVALID',
    bindingRejected: W.resolveWorkScope(wStore(), wReq({ expectedProjectBindingVersion: unsafe })).code === 'BINDING_VERSION_INVALID',
    // unsafe + 1 is the same IEEE-754 number as unsafe, so distinct caller
    // revisions collapse and match a document revision of unsafe.
    collisionRejected: W.resolveWorkScope(
      wStore({ getDocument: () => ({ ...W_DOC, revision: unsafe }) }),
      wReq({ expectedRevision: unsafe + 1 }),
    ).ok === false,
    freezeRejected,
  }
  assert.deepEqual(actual, {
    normalizeRejected: true, revisionRejected: true, bindingRejected: true,
    collisionRejected: true, freezeRejected: true,
  })
})

test('[P-W1] prototype keys, inherited fields and non-record scope inputs fail closed', () => {
  const polluted = JSON.parse(
    '{"pageId":"titles","projectId":"prj-1","documentId":"doc-1","revision":1,"__proto__":{"allowed":true}}',
  )
  wFail(W.normalizeWorkTarget(polluted), 'TARGET_FIELD_UNKNOWN')
  wFail(W.normalizeWorkTarget({
    pageId: 'titles', projectId: 'prj-1', documentId: 'doc-1', revision: 1, constructor: 'x',
  }), 'TARGET_FIELD_UNKNOWN')
  const inherited = Object.assign(Object.create({ projectId: 'prj-1' }), {
    pageId: 'titles', documentId: 'doc-1', revision: 1,
  })
  wFail(W.normalizeWorkTarget(inherited), 'TARGET_PROJECT_MISSING')
  for (const bad of [null, [], 'x', 7, true]) wFail(W.normalizeWorkTarget(bad), 'TARGET_INVALID')

  const inheritedReq = Object.assign(Object.create({ projectId: 'prj-1' }), {
    spaceId: W_SPACE, pageId: 'titles', documentId: 'doc-1',
  })
  wFail(W.resolveWorkScope(wStore(), inheritedReq), 'PROJECT_BINDING_MISSING')
  for (const bad of [null, [], 'x', 7]) wFail(W.resolveWorkScope(wStore(), bad), 'INVALID_INPUT')
  assert.equal(({} as any).allowed, undefined)
})

test('[P-W2] NaN, Infinity, negatives, oversized IDs and homoglyphs cannot alias a scope', () => {
  for (const bad of [NaN, Infinity, -Infinity, -1, 1.5, '1', true, null]) {
    wFail(W.resolveWorkScope(wStore(), wReq({ expectedRevision: bad })), 'REVISION_INVALID')
    wFail(W.normalizeWorkTarget({
      pageId: 'titles', projectId: 'prj-1', documentId: 'doc-1', revision: bad,
    }), bad === null ? 'TARGET_REVISION_MISSING' : 'TARGET_REVISION_INVALID')
  }
  for (const bad of [0, -1, NaN, Infinity, -Infinity, 1.5, '1', null]) {
    wFail(W.resolveWorkScope(wStore(), wReq({ expectedProjectBindingVersion: bad })), 'BINDING_VERSION_INVALID')
  }
  for (const bad of ['', '   ', '\u0001', 'a b', 'a/b', 'a\\b', '.', '..', 'a'.repeat(161)]) {
    wFail(W.normalizeWorkTarget({
      pageId: 'titles', projectId: 'prj-1', documentId: bad, revision: 1,
    }), 'TARGET_INVALID')
    assert.throws(() => W.workScopeKey({
      spaceId: W_SPACE, projectId: 'prj-1', pageId: 'titles', documentId: bad,
    }), TypeError)
  }
  // Latin "doc-1" vs Cyrillic "dос-1": exact identity is preserved, never folded.
  const cyrillic = 'd\u043ec-1'
  assert.notEqual(
    W.workScopeKey({ spaceId: W_SPACE, projectId: 'prj-1', pageId: 'titles', documentId: 'doc-1' }),
    W.workScopeKey({ spaceId: W_SPACE, projectId: 'prj-1', pageId: 'titles', documentId: cyrillic }),
  )
  wFail(W.resolveWorkScope(wStore(), wReq({ documentId: cyrillic })), 'DOCUMENT_NOT_FOUND')
})

test('[P-W3] duplicate or forged grants and read-only projects stay blocked', () => {
  wFail(W.resolveWorkScope(wStore({ listGrants: () => [W_GRANT, { ...W_GRANT, grantId: 'grt-main-2' }] }), wReq()), 'GRANT_AMBIGUOUS')
  for (const forged of [
    { ...W_GRANT, spaceId: 'space-b' }, { ...W_GRANT, projectId: 'prj-2' },
    { ...W_GRANT, kind: 'owner' }, { ...W_GRANT, status: 'owner' },
  ]) {
    wFail(W.resolveWorkScope(wStore({ listGrants: () => [forged] }), wReq()), 'GRANT_MISSING')
  }
  for (const bad of [null, {}, 'main']) {
    wFail(W.resolveWorkScope(wStore({ listGrants: () => bad }), wReq()), 'PROJECT_BINDING_MISMATCH')
  }
  wFail(W.resolveWorkScope(wStore({ getProject: () => ({ ...W_PROJECT, access: 'admin' }) }), wReq()), 'PROJECT_BINDING_MISMATCH')
  wFail(W.resolveWorkScope(wStore({ getProject: () => ({ ...W_PROJECT, bindingVersion: NaN }) }), wReq()), 'PROJECT_BINDING_MISMATCH')
  const readonly = wStore({ getProject: () => ({ ...W_PROJECT, access: 'read' }) })
  wFail(W.resolveWorkScope(readonly, wReq()), 'PROJECT_READONLY')
  assert.equal(W.resolveWorkScope(readonly, wReq({ mode: 'read' })).ok, true)
})

test('[P-W4] frozen targets and late-response echoes cannot be redirected or mutated', () => {
  const resolved = W.resolveWorkScope(wStore(), wReq())
  if (!resolved.ok) assert.fail(`baseline scope failed: ${resolved.code}`)
  const frozen = W.freezeWorkTarget(resolved.scope)
  assert.equal(Object.isFrozen(frozen), true)
  assert.throws(() => { (frozen as any).documentId = 'doc-2' }, TypeError)
  assert.throws(() => W.freezeWorkTarget({ ...resolved.scope, scopeKey: 'v2:forged' }), TypeError)
  assert.throws(() => W.freezeWorkTarget({ ...resolved.scope, baseRevision: NaN }), TypeError)

  wFail(W.routeLateWorkResponse(wStore(), { frozen: { ...frozen, scopeKey: 'v2:forged' } }), 'INVALID_INPUT')
  for (const bad of [NaN, Infinity, -Infinity, -1, 1.5, '1', 2]) {
    wFail(W.routeLateWorkResponse(wStore(), { frozen, response: { baseRevision: bad } }), 'RESPONSE_VERSION_MISMATCH')
  }
  wFail(W.routeLateWorkResponse(wStore(), { frozen, response: { target: { documentId: 'doc-2' } } }), 'RESPONSE_TARGET_MISMATCH')
  wFail(W.routeLateWorkResponse(wStore(), { frozen, response: { target: [] } }), 'RESPONSE_TARGET_INVALID')
  assert.equal(W.routeLateWorkResponse(wStore(), { frozen, response: 'no' as never }).ok, false)

  const echoed = JSON.parse('{"target":{"__proto__":{"documentId":"doc-2"},"projectName":"同名项目"}}')
  const routed = W.routeLateWorkResponse(wStore(), {
    frozen, response: echoed, current: { ...W_DOC, documentId: 'doc-2' },
  })
  if (!routed.ok) assert.fail(`expected original-object routing, got ${routed.code}`)
  assert.equal(routed.destination.documentId, 'doc-1')
  assert.equal(routed.destination.scopeKey, frozen.scopeKey)
  assert.equal(routed.currentStillSelected, false)
})

test('[P-W5] work-scope failures do not echo synthetic secret values', () => {
  const secret = 'SYNTHETIC-SECRET-TOKEN-7f3a'
  const normalized = W.normalizeWorkTarget({
    pageId: 'titles', projectId: 'prj-1', documentId: 'doc-1', revision: 1, extraField: secret,
  })
  wFail(normalized, 'TARGET_FIELD_UNKNOWN')
  assert.equal(JSON.stringify(normalized).includes(secret), false)
  const badPage = W.resolveWorkScope(
    wStore({ getDocument: () => ({ ...W_DOC, title: secret }) }),
    wReq({ pageId: `<img src=x onerror=${secret}>` }),
  )
  wFail(badPage, 'PAGE_ID_INVALID')
  assert.equal(JSON.stringify(badPage).includes(secret), false)
})

// ---------------------------------------------------------------------------
// result-history.ts
// ---------------------------------------------------------------------------
const H_SPACE = 'space-a'
const H_SKILL_CONTENT = '# 合成 Skill\n正文\n'
const H_SKILL = { name: '合成技能', version: '1.0.0', contentHash: H.sha256Hex(H_SKILL_CONTENT) }
const H_TARGET = { projectId: 'prj-1', pageId: 'titles', documentId: 'doc-1' }

function hAttempt(overrides: any = {}): any {
  return {
    attemptId: 'att-1', spaceId: H_SPACE, rootSessionId: 'root-1', taskId: 'task-1',
    memberId: 'member-1', turn: 1, answerSeq: 5, baseRevision: 0,
    target: { ...H_TARGET }, skill: { ...H_SKILL }, output: { kind: 'text' }, ...overrides,
  }
}
function hEvents(a: any, options: any = {}): any[] {
  const callId = `call-${a.attemptId}`
  const bind = { turn: a.turn, taskId: a.taskId, memberId: a.memberId, spaceId: a.spaceId }
  const list = [
    { seq: 1, type: 'user/message', data: { ...bind, text: '合成输入' } },
    { seq: 2, type: 'tool/call', data: { ...bind, name: 'skill', callId, arguments: JSON.stringify({ name: a.skill.name }) } },
    { seq: 3, type: 'tool/result', data: { ...bind, callId, name: 'skill', message: { content: [{ type: 'text', text: options.skillBody ?? H_SKILL_CONTENT }] } } },
    { seq: a.answerSeq, type: 'assistant/message', data: { ...bind, message: { source: { kind: 'model' }, content: [{ type: 'text', text: options.answerText ?? '合成回答正文' }] } } },
    ...(options.extra ?? []),
  ]
  return list.sort((x, y) => x.seq - y.seq)
}
function hEvidence(a: any, events: any[] = hEvents(a), overrides: any = {}): any {
  return {
    binding: {
      attemptId: a.attemptId, spaceId: a.spaceId, rootSessionId: a.rootSessionId,
      taskId: a.taskId, memberId: a.memberId, turn: a.turn, answerSeq: a.answerSeq,
    },
    events, actualSkill: { name: a.skill.name, version: a.skill.version, content: H_SKILL_CONTENT },
    ...overrides,
  }
}
function hStore(): any {
  const state: any = { records: [], revision: 0, saves: [], tamperRead: null }
  const store: any = {
    async current() { return { revision: state.revision } },
    async findByMutation(mutationId: string) {
      return state.records.find((record: any) => record.mutationId === mutationId) ?? null
    },
    async saveVersion(input: any) {
      state.saves.push(input)
      const record = {
        ...input, id: `ver-${state.records.length + 1}`,
        revision: state.revision + 1, createdAt: 100 + state.records.length,
      }
      state.revision = record.revision
      state.records.push(record)
      return record
    },
    async readVersion(id: string) {
      const record = state.records.find((item: any) => item.id === id) ?? null
      if (!record) return null
      return state.tamperRead ? state.tamperRead({ ...record }) : record
    },
  }
  return { state, store }
}
function hCore(options: any = {}): any {
  const { state, store } = hStore()
  const core = H.createResultHistoryCore({ spaceId: H_SPACE, versions: store, now: () => 1000, ...options })
  return { core, state }
}
async function hIngest(core: any, a: any, options: any = {}): Promise<any> {
  const result = await core.ingestCandidate({
    attempt: a, evidence: hEvidence(a, hEvents(a, options.eventOptions), options.evidence), title: '合成成果',
  })
  if (!result.ok) assert.fail(`ingest failed: ${result.code} ${result.message}`)
  return result.candidate
}

test('[F-H1] ingest rejects an attempt whose space differs from the core space', async () => {
  const { core } = hCore()
  const foreign = hAttempt({ attemptId: 'att-foreign', spaceId: 'space-b' })
  const result = await core.ingestCandidate({
    attempt: foreign, evidence: hEvidence(foreign, hEvents(foreign)), title: '跨空间伪造',
  })
  assert.equal(result.ok, false, 'evidence verified in space-b must not become a space-a live candidate')
  if (!result.ok) assert.ok(['EVIDENCE_BINDING_MISMATCH', 'INVALID_INPUT'].includes(result.code))
})

test('[F-H2] adoption readback verifies returned content against the candidate digest', async () => {
  const { core, state } = hCore()
  const candidate = await hIngest(core, hAttempt())
  state.tamperRead = (record: any) => ({ ...record, content: '被篡改的正式正文' })
  const result = await core.adoptCandidate({
    origin: 'live', candidateId: candidate.id, expectedRevision: 0, mutationId: 'adopt-content',
  })
  assert.equal(result.ok, false, 'a version whose content was replaced but digest preserved must not be adopted')
  if (!result.ok) assert.equal(result.code, 'VERSION_READBACK_MISMATCH')
  assert.equal(core.getCandidate(candidate.id)?.status, 'pending')
})

test('[F-H3] adoption replay revalidates readback evidence instead of trusting readVersion', async () => {
  const { core, state } = hCore()
  const candidate = await hIngest(core, hAttempt())
  const request = {
    origin: 'live', candidateId: candidate.id, expectedRevision: 0, mutationId: 'adopt-replay',
  }
  const first = await core.adoptCandidate(request)
  if (!first.ok) assert.fail(`first adoption failed: ${first.code}`)
  state.tamperRead = (record: any) => ({
    ...record, contentDigest: 'f'.repeat(64), target: { ...record.target, documentId: 'doc-other' },
  })
  const replay = await core.adoptCandidate(request)
  assert.equal(replay.ok, false, 'replayed adoption must not report success with tampered version evidence')
  if (!replay.ok) assert.equal(replay.code, 'VERSION_READBACK_MISMATCH')
})

test('[F-H4] malformed image output returns a failure object instead of throwing', async () => {
  for (const output of [
    { kind: 'image' },
    { kind: 'image', requiredAttachmentIds: `sha256:${'a'.repeat(64)}` },
  ]) {
    const a = hAttempt({ attemptId: 'att-image-bad', output })
    let result: any
    try {
      result = await H.verifyAttemptEvidence(a, hEvidence(a, hEvents(a)))
    } catch (error) {
      assert.fail(`verifyAttemptEvidence must fail closed, but threw ${(error as Error).name}: ${(error as Error).message}`)
    }
    assert.equal(result?.ok, false)
    assert.ok(['INVALID_INPUT', 'ATTACHMENT_MISSING'].includes(result?.code))
  }
})

test('[F-H5] exampleConfig from loaded history is detached from caller mutations', () => {
  const { core } = hCore()
  const config = { tone: '原示例', nested: { limit: 2 } }
  const loaded = core.loadHistory({
    origin: 'demo',
    records: [{ id: 'demo-config', title: '合成示例', skill: { name: '合成技能', version: '1.0.0', exampleConfig: config } }],
  })
  if (!loaded.ok) assert.fail(`load failed: ${loaded.code}`)
  config.nested.limit = 99
  const first = core.getHistoryDetail({ origin: 'demo', id: 'demo-config' })
  if (!first?.skill.provided) assert.fail('expected example-config skill evidence')
  const evidence = first.skill.value.evidence
  if (evidence.kind !== 'example_config') assert.fail(`unexpected evidence ${evidence.kind}`)
  assert.deepEqual(evidence.config, { tone: '原示例', nested: { limit: 2 } }, 'stored config must not follow source-object mutation')
  ;(evidence.config as any).tone = '详情篡改'
  const second = core.getHistoryDetail({ origin: 'demo', id: 'demo-config' })
  if (!second?.skill.provided || second.skill.value.evidence.kind !== 'example_config') assert.fail('expected second snapshot')
  assert.deepEqual(second.skill.value.evidence.config, { tone: '原示例', nested: { limit: 2 } }, 'detail config must be a detached snapshot')
})

test('[F-H6] zero-width-only return reasons are rejected', async () => {
  const { core } = hCore()
  const candidate = await hIngest(core, hAttempt())
  const result = await core.returnCandidate({ origin: 'live', candidateId: candidate.id, reason: '\u200b\u200d' })
  assert.equal(result.ok, false, 'a visually empty return reason must not be recorded')
  if (!result.ok) assert.equal(result.code, 'RETURN_REASON_REQUIRED')
  assert.equal(core.getCandidate(candidate.id)?.status, 'pending')
})

test('[F-H7] history coverage flags a gap hidden by a wider page range', async () => {
  const read = await H.readHistoryPages(async ({ cursor }) => cursor === null
    ? { records: [{ seq: 1, type: 'noise', data: {} }], hasMore: true, nextCursor: 'p2', range: { fromSeq: 1, toSeq: 100 } }
    : { records: [{ seq: 101, type: 'noise', data: {} }], hasMore: false, range: { fromSeq: 101, toSeq: 101 } })
  assert.equal(read.coverage.status, 'incomplete', 'seq 2..100 are missing even though page.range claims they were read')
  assert.ok(read.coverage.reasons.includes('HISTORY_GAP'))
  assert.deepEqual(read.coverage.gaps, [{ fromSeq: 2, toSeq: 100 }])
})

test('[P-H1] prototype-shaped origins and IDs stay isolated', () => {
  const { core, state } = hCore()
  for (const origin of ['__proto__', 'constructor', 'toString', 'LIVE', ' live ']) {
    assert.throws(
      () => core.loadHistory({ origin, records: [] }),
      (error: any) => error?.name === 'ResultHistoryError' && error.code === 'ORIGIN_INVALID',
      JSON.stringify(origin),
    )
  }
  const loaded = core.loadHistory({
    origin: 'demo',
    records: [{ id: '__proto__', title: 'p' }, { id: 'constructor', title: 'c' }, { id: 'hasOwnProperty', title: 'h' }],
  })
  if (!loaded.ok) assert.fail(`load failed: ${loaded.code}`)
  assert.equal(loaded.total, 3)
  assert.equal(core.getHistoryDetail({ origin: 'demo', id: '__proto__' })?.title, 'p')
  assert.equal(core.getHistoryDetail({ origin: 'demo', id: 'constructor' })?.title, 'c')
  assert.equal(core.getHistoryDetail({ origin: 'demo', id: 'hasOwnProperty' })?.title, 'h')
  assert.equal(({} as any).title, undefined)
  assert.equal(core.getCandidate('__proto__'), null)
  assert.throws(() => core.loadHistory({ origin: 'live', records: [null] }), (error: any) => error?.code === 'INVALID_INPUT')
  assert.equal(state.saves.length, 0)
})

test('[P-H2] invalid paging, time ranges and adoption numbers fail closed', async () => {
  const { core, state } = hCore()
  core.loadHistory({ origin: 'demo', records: [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }] })
  const invalid = (fn: () => any) => assert.throws(
    fn,
    (error: any) => error?.name === 'ResultHistoryError' && error.code === 'INVALID_INPUT',
  )
  for (const bad of [NaN, Infinity, -Infinity, -1, 0, 1.5, '5', true]) {
    invalid(() => core.listHistory({ origin: 'demo', limit: bad as never }))
    invalid(() => core.listUnread({ limit: bad as never }))
  }
  for (const bad of [NaN, Infinity, -Infinity, -1, 1.5, '5', true]) {
    invalid(() => core.listHistory({ origin: 'demo', offset: bad as never }))
  }
  assert.equal(core.listHistory({ origin: 'demo', limit: 10 ** 9 }).limit, 500)
  assert.equal(core.listHistory({ origin: 'demo', offset: 10 ** 9 }).items.length, 0)
  for (const range of [{ from: NaN, to: 1 }, { from: 0, to: Infinity }, { from: 2, to: 1 }, { from: '0', to: 1 }]) {
    invalid(() => core.yesterdayStats(range as never))
    invalid(() => core.formalSummary(range as never))
  }
  const candidate = await hIngest(core, hAttempt())
  for (const bad of [NaN, Infinity, -Infinity, -1, 0.5, '0', null, undefined]) {
    const result = await core.adoptCandidate({
      origin: 'live', candidateId: candidate.id, expectedRevision: bad as never, mutationId: 'adopt-bad-number',
    })
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.code, 'INVALID_INPUT')
  }
  for (const bad of ['', '   ', 'm'.repeat(201), 7, null]) {
    const result = await core.adoptCandidate({
      origin: 'live', candidateId: candidate.id, expectedRevision: 0, mutationId: bad as never,
    })
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.code, 'INVALID_INPUT')
  }
  assert.equal(state.saves.length, 0)
  assert.equal(core.getCandidate(candidate.id)?.status, 'pending')
})

const H_IMAGE_ID = `sha256:${'a'.repeat(64)}`
const H_IMAGE_BYTES = 1024
const hImageReader: any = {
  async get(id: string) {
    return id === H_IMAGE_ID ? { accessible: true, bytes: H_IMAGE_BYTES, mediaType: 'image/png' } : null
  },
}
function hImageEvents(a: any, receipt: any): any[] {
  return hEvents(a, {
    extra: [
      { seq: 6, type: 'tool/call', data: { turn: a.turn, taskId: a.taskId, memberId: a.memberId, spaceId: a.spaceId, name: 'codex_image_generate', callId: 'call-image-1', arguments: '{}' } },
      { seq: 7, type: 'tool/result', data: { turn: a.turn, taskId: a.taskId, memberId: a.memberId, spaceId: a.spaceId, callId: 'call-image-1', name: 'codex_image_generate', result: receipt } },
    ],
  })
}
function hReceipt(): any {
  return {
    requestedModel: 'gpt-image-1', reportedModel: 'gpt-image-1', size: '1024x1024',
    image: { attachmentId: H_IMAGE_ID, mediaType: 'image/png', bytes: H_IMAGE_BYTES },
    original: { assetId: 'asset-1', width: 1024, height: 1024, mediaType: 'image/png', bytes: H_IMAGE_BYTES },
  }
}

test('[P-H3] duplicate normalized attachment requirements do not duplicate or forge image evidence', async () => {
  const duplicate = hAttempt({
    attemptId: 'att-image-dup', answerSeq: 9,
    output: { kind: 'image', requiredAttachmentIds: [H_IMAGE_ID, ` SHA256:${'A'.repeat(64)} `, `sha256:${'A'.repeat(64)}`] },
  })
  const verified = await H.verifyAttemptEvidence(
    duplicate, hEvidence(duplicate, hImageEvents(duplicate, hReceipt())), { attachments: hImageReader },
  )
  if (!verified.ok) assert.fail(`duplicate valid ids should dedupe: ${verified.code}`)
  assert.equal(verified.attachments.length, 1)
  assert.equal(verified.attachments[0].attachmentId, H_IMAGE_ID)

  const forged = hAttempt({
    attemptId: 'att-image-forged', answerSeq: 9,
    output: { kind: 'image', requiredAttachmentIds: [H_IMAGE_ID, 'not-a-hash'] },
  })
  const rejected = await H.verifyAttemptEvidence(
    forged, hEvidence(forged, hImageEvents(forged, hReceipt())), { attachments: hImageReader },
  )
  assert.equal(rejected.ok, false)
  if (!rejected.ok) assert.equal(rejected.code, 'ATTACHMENT_MISSING')
})

test('[P-H4] tampered adoption readback is rejected and one retry reuses the saved version', async () => {
  const { core, state } = hCore()
  const candidate = await hIngest(core, hAttempt())
  const request = { origin: 'live', candidateId: candidate.id, expectedRevision: 0, mutationId: 'adopt-read' }
  const tamperings: Record<string, (record: any) => any> = {
    space: (record) => ({ ...record, spaceId: 'space-b' }),
    target: (record) => ({ ...record, target: { ...record.target, documentId: 'doc-other' } }),
    revision: (record) => ({ ...record, revision: record.revision + 1 }),
    candidateId: (record) => ({ ...record, candidateId: 'cand-other' }),
    missing: () => null,
  }
  for (const [name, tamper] of Object.entries(tamperings)) {
    state.tamperRead = tamper
    const failed = await core.adoptCandidate(request)
    assert.equal(failed.ok, false, name)
    if (!failed.ok) assert.equal(failed.code, 'VERSION_READBACK_MISMATCH', name)
    assert.equal(core.getCandidate(candidate.id)?.status, 'pending', name)
  }
  assert.equal(state.saves.length, 1, 'failed readbacks must not write a second version')
  state.tamperRead = null
  const recovered = await core.adoptCandidate(request)
  if (!recovered.ok) assert.fail(`same-mutation retry should recover: ${recovered.code}`)
  assert.equal(recovered.candidate.status, 'adopted')
  assert.equal(state.saves.length, 1)
})

test('[P-H5] one mutationId cannot adopt a second candidate or reuse a foreign saved version', async () => {
  const { core, state } = hCore()
  const first = await hIngest(core, hAttempt({ attemptId: 'att-a', answerSeq: 5 }))
  const second = await hIngest(core, hAttempt({ attemptId: 'att-b', answerSeq: 6 }))
  const adopted = await core.adoptCandidate({
    origin: 'live', candidateId: first.id, expectedRevision: 0, mutationId: 'm-shared',
  })
  if (!adopted.ok) assert.fail(`first adoption failed: ${adopted.code}`)
  const reused = await core.adoptCandidate({
    origin: 'live', candidateId: second.id, expectedRevision: 0, mutationId: 'm-shared',
  })
  assert.equal(reused.ok, false)
  if (!reused.ok) assert.equal(reused.code, 'REQUEST_CONFLICT')
  assert.equal(state.saves.length, 1)

  state.records.push({ ...state.records[0], id: 'ver-foreign', mutationId: 'm-foreign', candidateId: 'cand-other' })
  const collision = await core.adoptCandidate({
    origin: 'live', candidateId: second.id, expectedRevision: 0, mutationId: 'm-foreign',
  })
  assert.equal(collision.ok, false)
  if (!collision.ok) assert.equal(collision.code, 'REQUEST_CONFLICT')
  assert.equal(state.saves.length, 1)
  assert.equal(core.getCandidate(second.id)?.status, 'pending')
})

// ---------------------------------------------------------------------------
// selection-patch.ts
// ---------------------------------------------------------------------------
const S_TARGET = { spaceId: 'space-a', projectId: 'prj-1', pageId: 'wechat-article', documentId: 'doc-wechat-1' }
const S_TEXT = '开头\n\n原段\n\n结尾'
const S_EDITOR = { composing: false, dirty: false, saveQueue: 'idle' }
const S_NOW = 2000

function sKey(target: any): string {
  return JSON.stringify([target.spaceId, target.projectId, target.pageId, target.documentId])
}
function sDoc(options: any = {}): any {
  const content = options.content ?? S_TEXT
  const count = options.historyCount ?? 1
  const data = { title: '合成标题', content, tags: ['合成'] }
  return {
    target: { ...S_TARGET },
    revision: options.revision ?? 1,
    draft: { id: options.draftId ?? 'draft-1', title: '合成标题', updatedAt: 1000, data },
    history: Array.from({ length: count }, (_, index) => ({
      id: `sv-v${index + 1}`, title: '合成标题', revision: 1, savedAt: 1000, updatedAt: 1000,
      data: { ...data }, source: { kind: 'manual' },
    })),
  }
}
function sSetup(initial: any = sDoc()): any {
  const state: any = {
    doc: structuredClone(initial), reads: 0, mutations: 0, writes: 0, failRead: false,
    failMutate: false, secret: '', tamperReadback: null, forgeApplied: null,
    rejectOverride: null, requests: new Map(),
  }
  const store: any = {
    async read(target: any) {
      state.reads += 1
      if (state.failRead) throw new Error(state.secret || 'synthetic read failure')
      if (!state.doc || sKey(state.doc.target) !== sKey(target)) return null
      return state.tamperReadback ? state.tamperReadback(structuredClone(state.doc)) : structuredClone(state.doc)
    },
    async mutate(target: any, mutationId: string, requestFingerprint: string, apply: any) {
      state.mutations += 1
      if (state.failMutate) throw new Error(state.secret || 'synthetic write failure')
      if (state.rejectOverride) return state.rejectOverride({ target, mutationId, requestFingerprint })
      const requestKey = `${sKey(target)}\u0000${mutationId}`
      const prior = state.requests.get(requestKey)
      if (prior) {
        if (prior.fingerprint !== requestFingerprint) {
          return {
            status: 'rejected',
            error: { ok: false, saved: false, code: 'REQUEST_CONFLICT', message: '同一变更标识对应了不同内容' },
          }
        }
        return { status: 'replayed', result: structuredClone(prior.result), snapshot: structuredClone(state.doc) }
      }
      const plan = apply(state.doc ? structuredClone(state.doc) : null)
      if (plan.kind === 'reject') return { status: 'rejected', error: plan.error }
      let next = structuredClone(plan.next)
      let result = structuredClone(plan.result)
      if (state.forgeApplied) {
        const forged = state.forgeApplied({ next, result })
        next = forged.next
        result = forged.result
      }
      state.doc = next
      state.writes += 1
      state.requests.set(requestKey, { fingerprint: requestFingerprint, result: structuredClone(result) })
      return { status: 'applied', result: structuredClone(result), snapshot: structuredClone(next) }
    },
  }
  const access: any = {
    allowed: true, bindingVersion: 7, errorMessage: '', throws: false,
    async verify() {
      if (access.throws) throw new Error(access.errorMessage || 'synthetic verifier failure')
      return { allowed: access.allowed, bindingVersion: access.bindingVersion }
    },
  }
  return { state, store, access, deps: { store, access, now: () => S_NOW } }
}
function sCaptureInput(env: any, overrides: any = {}): any {
  const content = String(env.state.doc.draft.data.content)
  const start = content.indexOf('原段')
  return {
    target: { ...S_TARGET }, field: 'content', expectedRevision: env.state.doc.revision,
    selection: { start, end: start + '原段'.length, selectedText: '原段' },
    fullTextFingerprint: S.fingerprintSelectionText(content), editor: { ...S_EDITOR }, ...overrides,
  }
}
async function sCapture(env: any, overrides: any = {}): Promise<any> {
  const result = await S.captureSelection(sCaptureInput(env, overrides), env.deps)
  if (!result.ok) assert.fail(`capture failed: ${result.code} ${result.message}`)
  return result.capture
}
async function sProposal(env: any, candidate = '新段'): Promise<any> {
  const capture = await sCapture(env)
  const result = await S.proposeSelectionPatch({
    capture, candidate, actionId: 'wechat-article:rewrite', targetItemId: 'content', targetText: '原段',
  }, env.deps)
  if (!result.ok) assert.fail(`propose failed: ${result.code} ${result.message}`)
  return result.proposal
}
function sCommitInput(proposal: any, mutationId = 'mut-1', overrides: any = {}): any {
  return { proposal, mutationId, confirmed: true, editor: { ...S_EDITOR }, ...overrides }
}

test('[F-S1] commit rejects a self-consistent store receipt and readback for the wrong content', async () => {
  const env = sSetup()
  const proposal = await sProposal(env, '杯盖可拆洗。')
  const wrong = '完全不同的正文'
  env.state.forgeApplied = ({ next, result }: any) => {
    result.content = wrong
    result.contentFingerprint = S.fingerprintSelectionText(wrong)
    next.draft.data.content = wrong
    next.history[0].data.content = wrong
    return { next, result }
  }
  const result = await S.commitSelectionPatch(sCommitInput(proposal, 'mut-wrong-content'), env.deps)
  assert.equal(result.ok, false, 'a receipt for content unrelated to the confirmed rewrite must not be reported saved')
  if (!result.ok) assert.equal(result.code, 'READBACK_MISMATCH')
})

test('[F-S2] a malformed rejected store outcome cannot pass through as a successful result', async () => {
  const env = sSetup()
  const proposal = await sProposal(env)
  env.state.rejectOverride = () => ({
    status: 'rejected',
    error: { ok: true, saved: true, code: 'FAKE_SAVED', message: '伪造成功回执' },
  })
  const result = await S.commitSelectionPatch(sCommitInput(proposal, 'mut-forged-reject'), env.deps)
  assert.equal(result?.ok, false, 'rejected outcomes must surface a sanitized SelectionPatchFailure')
  assert.equal(result?.saved, false)
  assert.equal(env.state.writes, 0)
})

test('[F-S3] full-document echo with a trivial suffix is rejected as a full-document candidate', async () => {
  const env = sSetup()
  const capture = await sCapture(env)
  for (const candidate of [`${S_TEXT}。`, `【重写】${S_TEXT}`]) {
    const result = await S.proposeSelectionPatch({
      capture, candidate, actionId: 'wechat-article:rewrite', targetItemId: 'content', targetText: '原段',
    }, env.deps)
    assert.equal(result.ok, false, 'a whole-article echo with an appended or prepended marker is still full-document')
    if (!result.ok) assert.equal(result.code, 'FULL_DOCUMENT_CANDIDATE')
  }
  assert.equal(env.state.writes, 0)
})

test('[F-S4] zero-width-only mutation identifiers are rejected', async () => {
  const env = sSetup()
  const proposal = await sProposal(env)
  const result = await S.commitSelectionPatch(sCommitInput(proposal, '\u200b\u200d'), env.deps)
  assert.equal(result.ok, false, 'a visually empty mutationId must not be accepted as an idempotency key')
  if (!result.ok) assert.equal(result.code, 'INVALID_INPUT')
  assert.equal(env.state.writes, 0)
})

test('[P-S1] null, array and prototype-shaped selection inputs fail closed or are stripped', async () => {
  const env = sSetup()
  for (const bad of [null, [], 'x', 7]) {
    for (const result of [
      await S.captureSelection(bad as never, env.deps),
      await S.proposeSelectionPatch(bad as never, env.deps),
      await S.commitSelectionPatch(bad as never, env.deps),
    ]) {
      assert.equal(result.ok, false)
      if (!result.ok) { assert.equal(result.code, 'INVALID_INPUT'); assert.equal(result.saved, false) }
    }
  }
  for (const badTarget of [
    null, [], { ...S_TARGET, projectId: '' }, { ...S_TARGET, projectId: 7 },
    { ...S_TARGET, pageId: 'titles' }, { ...S_TARGET, spaceId: '   ' },
  ]) {
    const result = await S.captureSelection(sCaptureInput(env, { target: badTarget }), env.deps)
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.code, 'INVALID_INPUT')
  }
  for (const badSelection of [
    null, [], { start: NaN, end: 2, selectedText: '原段' },
    { start: 0, end: Infinity, selectedText: '原段' },
    { start: 0, end: 1.5, selectedText: '原段' },
  ]) {
    const result = await S.captureSelection(sCaptureInput(env, { selection: badSelection }), env.deps)
    assert.equal(result.ok, false)
  }
  const pollutedTarget = JSON.parse(
    '{"spaceId":"space-a","projectId":"prj-1","pageId":"wechat-article","documentId":"doc-wechat-1","__proto__":{"allowed":true}}',
  )
  const captured = await S.captureSelection(sCaptureInput(env, { target: pollutedTarget }), env.deps)
  if (!captured.ok) assert.fail(`clean fields under a polluted target should be rebuilt: ${captured.code}`)
  assert.deepEqual(captured.capture.target, S_TARGET)
  assert.equal((captured.capture.target as any).allowed, undefined)
  assert.equal(({} as any).allowed, undefined)
  assert.equal(env.state.writes, 0)
})

test('[P-S2] invisible or formatting-only candidates cannot rewrite text', async () => {
  const env = sSetup()
  const capture = await sCapture(env)
  const cases: [string, string][] = [
    ['\u200b\u200d', 'INVALID_CANDIDATE'], ['\u2060', 'INVALID_CANDIDATE'],
    ['原段\u200b', 'NO_CHANGE'], ['　原段　', 'NO_CHANGE'], ['原段！', 'NO_CHANGE'],
  ]
  for (const [candidate, code] of cases) {
    const result = await S.proposeSelectionPatch({
      capture, candidate, actionId: 'wechat-article:rewrite', targetItemId: 'content', targetText: '原段',
    }, env.deps)
    assert.equal(result.ok, false, JSON.stringify(candidate))
    if (!result.ok) assert.equal(result.code, code, JSON.stringify(candidate))
  }
  assert.equal(env.state.writes, 0)
  assert.equal(env.state.mutations, 0)
})

test('[P-S3] readback tampering and missing readback never report saved', async () => {
  const tamperings: [string, (snapshot: any) => any][] = [
    ['dropped-version', (snapshot) => ({ ...snapshot, history: snapshot.history.slice(1) })],
    ['tampered-version-content', (snapshot) => { snapshot.history[0].data.content = '被改的版本'; return snapshot }],
    ['tampered-draft-content', (snapshot) => { snapshot.draft.data.content = '被改的草稿'; return snapshot }],
    ['tampered-draft-id', (snapshot) => ({ ...snapshot, draft: { ...snapshot.draft, id: 'draft-other' } })],
    ['tampered-target', (snapshot) => ({ ...snapshot, target: { ...snapshot.target, spaceId: 'space-b' } })],
    ['tampered-revision', (snapshot) => ({ ...snapshot, revision: snapshot.revision + 1 })],
    ['missing-history', (snapshot) => { snapshot.history = []; return snapshot }],
    ['null-readback', () => null],
  ]
  for (const [name, tamper] of tamperings) {
    const env = sSetup()
    const proposal = await sProposal(env)
    env.state.tamperReadback = tamper
    const result = await S.commitSelectionPatch(sCommitInput(proposal, `mut-${name}`), env.deps)
    assert.equal(result.ok, false, name)
    if (!result.ok) {
      assert.equal(result.code, 'READBACK_MISMATCH', name)
      assert.equal(result.saved, false, name)
      assert.equal(result.pendingVerification, true, name)
      assert.equal(result.details?.mutationId, `mut-${name}`, name)
    }
  }
})

test('[P-S4] tampered or missing commit receipts never report saved', async () => {
  const tamperings: [string, (context: { result: any; next: any }) => void][] = [
    ['missing-result', ({ result }) => { (result as any).content = undefined }],
    ['bad-fingerprint', ({ result }) => { result.contentFingerprint = '0'.repeat(64) }],
    ['wrong-mutation', ({ result }) => { result.mutationId = 'mut-other' }],
    ['wrong-proposal', ({ result }) => { result.proposalId = 'proposal-other' }],
    ['wrong-target', ({ result }) => { result.target = { ...result.target, documentId: 'doc-other' } }],
    ['wrong-previous-revision', ({ result }) => { result.previousRevision = 99 }],
    ['wrong-revision', ({ result }) => { result.revision = 7 }],
    ['nan-savedAt', ({ result }) => { result.savedAt = NaN }],
  ]
  for (const [name, tamper] of tamperings) {
    const env = sSetup()
    const proposal = await sProposal(env)
    env.state.forgeApplied = ({ next, result }: any) => {
      tamper({ result, next })
      return { next, result }
    }
    const result = await S.commitSelectionPatch(sCommitInput(proposal, `mut-receipt-${name}`), env.deps)
    assert.equal(result.ok, false, name)
    if (!result.ok) {
      assert.equal(result.code, 'READBACK_MISMATCH', name)
      assert.equal(result.pendingVerification, true, name)
      assert.equal(result.saved, false, name)
    }
  }
})

test('[P-S5] permission and storage failures never echo their internal error text', async () => {
  const secret = 'SYNTHETIC-SECRET-/private/profile/token-9c1f'
  const accessEnv = sSetup()
  accessEnv.access.throws = true
  accessEnv.access.errorMessage = secret
  const denied = await S.captureSelection(sCaptureInput(accessEnv), accessEnv.deps)
  assert.equal(denied.ok, false)
  if (!denied.ok) assert.equal(denied.code, 'ACCESS_UNAVAILABLE')
  assert.equal(JSON.stringify(denied).includes(secret), false)

  const readEnv = sSetup()
  readEnv.state.failRead = true
  readEnv.state.secret = secret
  const unread = await S.captureSelection(sCaptureInput(readEnv), readEnv.deps)
  assert.equal(unread.ok, false)
  if (!unread.ok) assert.equal(unread.code, 'STORE_UNAVAILABLE')
  assert.equal(JSON.stringify(unread).includes(secret), false)

  const writeEnv = sSetup()
  const proposal = await sProposal(writeEnv)
  writeEnv.state.failMutate = true
  writeEnv.state.secret = secret
  const failed = await S.commitSelectionPatch(sCommitInput(proposal, 'mut-secret'), writeEnv.deps)
  assert.equal(failed.ok, false)
  if (!failed.ok) {
    assert.equal(failed.code, 'STORE_UNAVAILABLE')
    assert.equal(failed.pendingVerification, true)
    assert.equal(failed.details?.mutationId, 'mut-secret')
  }
  assert.equal(JSON.stringify(failed).includes(secret), false)
})
