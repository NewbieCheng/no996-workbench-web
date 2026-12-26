import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SHARED_CAPABILITIES,
  SHARED_READ_LIMITS,
  SHARE_CHANNELS,
  ShareGrantRegistry,
  SharedDocumentReader,
  guardKnowledgeRoute,
  toSharedReference,
  type ConversationBinding,
  type RegisterShareGrantInput,
  type RegisterShareGrantResult,
  type SharedDeliverRequest,
  type SharedDenied,
  type SharedGuardInput,
  type SharedReadRequest,
  type SharedReaderOptions,
  type SharedSourceBackend,
  type SharedSourceField,
  type SharedSourceProbe,
  type SharedSourceScope,
  type SharedSourceSearchRequest,
  type SharedStageRequest,
  type SharedStageSuccess,
  type TrustedShareContext,
} from '../../../server/workbench-v2/resource-sharing.ts'

const T0 = Date.parse('2026-12-25T10:00:00.000Z')
const SOURCE = { spaceId: 'space-north', libraryId: 'lib-qingbei', documentId: 'doc-manual', version: 'v3', label: '青杯手册 v3' } as const
const RECEIVER = { spaceId: 'space-south', projectId: 'proj-south-review', userIds: ['user-south'] } as const
const ISOLATION = {
  directSourceAccessRestricted: true,
  fileToolsContained: true,
  junctionsBlocked: true,
  additionalDirsContained: true,
  pluginToolsContained: true,
  indexScopeContained: true,
} as const
const BUSINESS_CTX: TrustedShareContext = { verified: true, spaceId: 'space-south', userId: 'user-south', projectId: 'proj-south-review' }
const CHAT_CTX: TrustedShareContext = { ...BUSINESS_CTX, sessionId: 'session-south-chat' }
const GRANT_ID = 'grant-qingbei-lid'
const BUSINESS_REQUEST: SharedReadRequest = { grantId: GRANT_ID, targetProjectId: 'proj-south-review', purpose: '经营复核', query: '青杯杯盖怎么清洗？' }
const CHAT_REQUEST: SharedReadRequest = { ...BUSINESS_REQUEST, purpose: '用户咨询' }

interface FakeField {
  readonly fieldId: string
  readonly text: string
  readonly score?: number
}

const FIELDS_V3: readonly FakeField[] = [
  { fieldId: 'lid-washable', text: '杯盖可拆洗。', score: 1 },
  { fieldId: 'lid-cleaning', text: '杯盖清洗内部工序 PRIVATE_CLEANING_STEPS', score: 9 },
  { fieldId: 'private-draft', text: '甲-731 私稿：未公开配方与渠道价。', score: 100 },
  { fieldId: 'capacity', text: '容量 500ml。', score: 0.5 },
]

interface FakeState {
  reachable: boolean
  spaceId: string
  libraryId: string
  documentId: string
  version: string
  fields: FakeField[]
  throwOnProbe: boolean
  throwOnSearch: boolean
  throwOnRead: boolean
}

/**
 * Deliberately leaky fake backend: ignores the scope, returns every field
 * (including private drafts) and attaches paths, credentials, a library list
 * and a total count. The reader must rebuild the response from allowed fields.
 */
class FakeSourceBackend implements SharedSourceBackend {
  state: FakeState
  probes: SharedSourceScope[] = []
  searches: SharedSourceSearchRequest[] = []
  reads: Array<{ scope: SharedSourceScope; fieldIds: readonly string[] }> = []

  constructor(overrides: Partial<FakeState> = {}) {
    this.state = {
      reachable: true,
      spaceId: SOURCE.spaceId,
      libraryId: SOURCE.libraryId,
      documentId: SOURCE.documentId,
      version: SOURCE.version,
      fields: FIELDS_V3.map((field) => ({ ...field })),
      throwOnProbe: false,
      throwOnSearch: false,
      throwOnRead: false,
      ...overrides,
    }
  }

  async probe(scope: SharedSourceScope): Promise<SharedSourceProbe> {
    this.probes.push(scope)
    if (this.state.throwOnProbe) throw new Error('source offline')
    return {
      reachable: this.state.reachable,
      spaceId: this.state.spaceId,
      libraryId: this.state.libraryId,
      documentId: this.state.documentId,
      version: this.state.version,
    }
  }

  async search(request: SharedSourceSearchRequest): Promise<readonly SharedSourceField[]> {
    this.searches.push(request)
    if (this.state.throwOnSearch) throw new Error('search offline')
    return this.state.fields.map((field) => ({
      ...field,
      sourcePath: 'C:/north/private/qingbei-manual.md',
      apiKey: 'sk-north-secret',
      libraryList: ['private-draft', 'lid-cleaning'],
      total: 99,
    }))
  }

  async readFields(scope: SharedSourceScope, fieldIds: readonly string[]): Promise<readonly SharedSourceField[]> {
    this.reads.push({ scope, fieldIds })
    if (this.state.throwOnRead) throw new Error('read offline')
    return this.state.fields
      .filter((field) => fieldIds.includes(field.fieldId))
      .map((field) => ({ ...field, sourcePath: 'C:/north/private/qingbei-manual.md', apiKey: 'sk-north-secret' }))
  }
}

function defaultGrantInput(overrides: Partial<RegisterShareGrantInput> = {}): RegisterShareGrantInput {
  return {
    grantId: GRANT_ID,
    source: SOURCE,
    receiver: RECEIVER,
    allowedPurposes: ['经营复核', '用户咨询'],
    allowedFields: [{ fieldId: 'lid-washable', label: '杯盖可拆洗' }],
    effectiveFrom: '2026-12-25T09:00:00.000Z',
    expiresAt: '2026-12-25T11:00:00.000Z',
    sensitivity: 'sensitive',
    isolation: ISOLATION,
    issuedBy: 'north-owner',
    ...overrides,
  }
}

interface Fixture {
  readonly clock: { now: () => Date; set: (ms: number) => void; advance: (ms: number) => void }
  readonly registry: ShareGrantRegistry
  readonly backend: FakeSourceBackend
  readonly bindings: Map<string, ConversationBinding>
  readonly reader: SharedDocumentReader
  readonly registration: RegisterShareGrantResult | null
}

function makeFixture(options: {
  grant?: Partial<RegisterShareGrantInput>
  state?: Partial<FakeState>
  reader?: Partial<SharedReaderOptions>
  register?: boolean
} = {}): Fixture {
  let nowMs = T0
  const clock = {
    now: () => new Date(nowMs),
    set: (ms: number) => { nowMs = ms },
    advance: (ms: number) => { nowMs += ms },
  }
  const registry = new ShareGrantRegistry({ now: clock.now })
  const backend = new FakeSourceBackend(options.state)
  const bindings = new Map<string, ConversationBinding>([
    ['session-south-chat', { spaceId: 'space-south', projectId: 'proj-south-review', sessionId: 'session-south-chat', active: true }],
  ])
  const reader = new SharedDocumentReader(registry, backend, {
    now: clock.now,
    resolveConversationBinding: (sessionId) => bindings.get(sessionId) ?? null,
    ...options.reader,
  })
  let registration: RegisterShareGrantResult | null = null
  if (options.register !== false) registration = registry.register(defaultGrantInput(options.grant))
  return { clock, registry, backend, bindings, reader, registration }
}

function withRef(request: SharedReadRequest, ref: string): SharedReadRequest {
  return { grantId: request.grantId, targetProjectId: request.targetProjectId, purpose: request.purpose, ref }
}

function stageRequestOf(request: SharedReadRequest, ref: string): SharedStageRequest {
  return { grantId: request.grantId, targetProjectId: request.targetProjectId, purpose: request.purpose, ref }
}

function expectDenied(result: { readonly ok: boolean } & Record<string, unknown>, code: string, label: string): void {
  assert.equal(result.ok, false, `${label}: should be denied`)
  assert.equal(result.code, code, `${label}: denial code`)
  assert.equal(result.readOnly, true, `${label}: denial is read-only`)
  assert.equal(result.status, 'denied', `${label}: status`)
  assert.equal((result.capabilities as { write: boolean }).write, false, `${label}: no write capability`)
  for (const field of ['excerpts', 'fields', 'excerpt', 'citation', 'source', 'validity']) {
    assert.equal(field in result, false, `${label}: denial must not carry ${field}`)
  }
  const text = JSON.stringify(result)
  for (const marker of ['杯盖可拆洗', '甲-731', 'PRIVATE_CLEANING_STEPS', 'qingbei-manual.md', 'sk-north-secret']) {
    assert.equal(text.includes(marker), false, `${label}: denial must not leak ${marker}`)
  }
}

function forgedRef(fieldId: string, version = 'v3', grantId = GRANT_ID): string {
  return Buffer.from(JSON.stringify({ v: 1, g: grantId, f: fieldId, ver: version }), 'utf8').toString('base64url')
}

// ---------------------------------------------------------------------------
// Source-side registration
// ---------------------------------------------------------------------------

test('来源侧登记授权并记录修订号与撤销记录', () => {
  const fx = makeFixture({ register: false })
  const first = fx.registry.register(defaultGrantInput())
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.equal(first.grant.revision, 1)
  assert.equal(first.grant.status, 'active')
  assert.deepEqual(first.grant.source, SOURCE)
  assert.deepEqual(first.grant.receiver.userIds, ['user-south'])
  assert.deepEqual(first.grant.allowedPurposes, ['经营复核', '用户咨询'])
  assert.deepEqual(first.grant.allowedFields, [{ fieldId: 'lid-washable', label: '杯盖可拆洗' }])
  assert.equal(first.grant.effectiveFrom, '2026-12-25T09:00:00.000Z')
  assert.equal(first.grant.expiresAt, '2026-12-25T11:00:00.000Z')
  assert.equal(first.grant.issuedAt, new Date(T0).toISOString())

  const duplicate = fx.registry.register(defaultGrantInput())
  assert.equal(duplicate.ok, false)
  if (!duplicate.ok) assert.equal(duplicate.code, 'GRANT_ALREADY_EXISTS')
  const badWindow = fx.registry.register(defaultGrantInput({
    grantId: 'grant-bad-window',
    effectiveFrom: '2026-12-25T12:00:00.000Z',
    expiresAt: '2026-12-25T11:00:00.000Z',
  }))
  assert.equal(badWindow.ok, false)
  if (!badWindow.ok) assert.equal(badWindow.code, 'GRANT_WINDOW_INVALID')
  const badField = fx.registry.register(defaultGrantInput({ grantId: 'grant-bad-field', allowedFields: [] }))
  assert.equal(badField.ok, false)
  if (!badField.ok) assert.equal(badField.code, 'GRANT_FIELD_INVALID')

  fx.clock.advance(5 * 60 * 1000)
  const revoked = fx.registry.revoke(GRANT_ID, { actor: 'north-owner', reason: '合作结束，收回资料' })
  assert.equal(revoked.ok, true)
  if (!revoked.ok) return
  assert.equal(revoked.grant.status, 'revoked')
  assert.equal(revoked.grant.revision, 2)
  assert.equal(revoked.grant.revokedBy, 'north-owner')
  assert.equal(revoked.grant.revokeReason, '合作结束，收回资料')
  assert.equal(revoked.grant.revokedAt, new Date(T0 + 5 * 60 * 1000).toISOString())
  assert.equal(revoked.revocation.revision, 2)
  assert.equal(revoked.revocation.sourceSpaceId, 'space-north')
  assert.equal(revoked.revocation.receiverSpaceId, 'space-south')
  assert.equal(fx.registry.listRevocations(GRANT_ID).length, 1)

  const again = fx.registry.revoke(GRANT_ID, { actor: 'north-owner', reason: '重复撤销' })
  assert.equal(again.ok, false)
  if (!again.ok) assert.equal(again.code, 'GRANT_ALREADY_REVOKED')
  assert.equal(fx.registry.get(GRANT_ID)?.revision, 2)
  const missing = fx.registry.revoke('grant-missing', { actor: 'north-owner', reason: '不存在' })
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.equal(missing.code, 'GRANT_NOT_FOUND')
})

test('敏感共享不能限制直接访问时拒绝登记，普通共享不受影响', () => {
  const { registry } = makeFixture({ register: false })
  const surfaces = [
    'directSourceAccessRestricted', 'fileToolsContained', 'junctionsBlocked',
    'additionalDirsContained', 'pluginToolsContained', 'indexScopeContained',
  ] as const
  for (const surface of surfaces) {
    const result = registry.register(defaultGrantInput({
      grantId: `grant-no-${surface}`,
      isolation: { ...ISOLATION, [surface]: false },
    }))
    assert.equal(result.ok, false, `sensitive share without ${surface} must be refused`)
    if (!result.ok) assert.equal(result.code, 'SHARING_ISOLATION_UNVERIFIED')
  }
  const noEvidence = registry.register(defaultGrantInput({ grantId: 'grant-no-evidence', isolation: undefined }))
  assert.equal(noEvidence.ok, false)
  if (!noEvidence.ok) assert.equal(noEvidence.code, 'SHARING_ISOLATION_UNVERIFIED')
  const contained = registry.register(defaultGrantInput({ grantId: 'grant-contained' }))
  assert.equal(contained.ok, true)
  const normal = registry.register(defaultGrantInput({ grantId: 'grant-normal', sensitivity: 'normal', isolation: undefined }))
  assert.equal(normal.ok, true)
  if (normal.ok) assert.equal(normal.grant.isolation, null)
})

// ---------------------------------------------------------------------------
// Unified read-only contract
// ---------------------------------------------------------------------------

test('同一事实：经营面板与对话面板走统一只读契约，只返回获准摘录', async () => {
  const fx = makeFixture()
  const business = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST, 'business-panel')
  assert.equal(business.ok, true)
  if (!business.ok) return
  const chat = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
  assert.equal(chat.ok, true)
  if (!chat.ok) return

  for (const result of [business, chat]) {
    assert.equal(result.code, 'SHARED_READ_OK')
    assert.equal(result.status, 'active')
    assert.equal(result.readOnly, true)
    assert.equal(result.grantRevision, 1)
    assert.equal(result.version, 'v3')
    assert.deepEqual(result.source, SOURCE)
    assert.equal(result.validity.effectiveFrom, '2026-12-25T09:00:00.000Z')
    assert.equal(result.validity.expiresAt, '2026-12-25T11:00:00.000Z')
    assert.equal(result.validity.checkedAt, new Date(T0).toISOString())
    assert.equal(result.excerpts.length, 1)
    assert.equal(result.excerpts[0].fieldId, 'lid-washable')
    assert.equal(result.excerpts[0].label, '杯盖可拆洗')
    assert.equal(result.excerpts[0].excerpt, '杯盖可拆洗。')
    assert.equal(result.excerpts[0].truncated, false)
    assert.equal(result.excerpts[0].untrustedContent, true)
    assert.deepEqual(result.fields, result.excerpts)
    assert.equal(result.citation, null)
    assert.deepEqual(result.capabilities, SHARED_CAPABILITIES)
    assert.equal(result.capabilities.read, true)
    assert.equal(result.capabilities.write, false)
    assert.equal(result.capabilities.listLibrary, false)
    assert.equal(result.capabilities.sourcePath, false)
    assert.equal(result.capabilities.credentials, false)
    assert.equal(result.capabilities.modelInjection, 'chat-panel-only')
    assert.deepEqual(result.limits, SHARED_READ_LIMITS)
    assert.equal(result.untrustedContent, true)
    const text = JSON.stringify(result)
    for (const marker of [
      '甲-731', 'PRIVATE_CLEANING_STEPS', 'lid-cleaning', 'private-draft', 'capacity',
      'qingbei-manual.md', 'sk-north-secret', 'libraryList', 'apiKey', 'total',
    ]) {
      assert.equal(text.includes(marker), false, `shared read result must not contain ${marker}`)
    }
    assert.equal(text.includes('"sourcePath":true'), false, 'no source path capability is granted')
  }
  assert.equal(business.channel, 'business-panel')
  assert.equal(chat.channel, 'chat-panel')
  assert.deepEqual(business.excerpts, chat.excerpts)
  assert.deepEqual(SHARE_CHANNELS, ['business-panel', 'chat-panel'])
  assert.equal(fx.backend.searches.length, 1, 'second panel call is served from the rebuildable cache')
  assert.equal(fx.backend.probes.length, 2, 'every read re-probes the source before using cache')
  assert.equal(fx.backend.searches[0].query, '青杯杯盖怎么清洗？')
  assert.equal(fx.backend.searches[0].limit, 8)
  assert.equal(fx.backend.searches[0].scope.grantId, GRANT_ID)
  assert.equal(fx.backend.searches[0].scope.libraryId, 'lib-qingbei')
  assert.equal(fx.backend.searches[0].scope.documentId, 'doc-manual')
  assert.equal(fx.backend.searches[0].scope.version, 'v3')
  assert.deepEqual(fx.backend.searches[0].scope.allowedFieldIds, ['lid-washable'])
})

test('先限范围再排序：不泄漏其他结果数、标题或摘要', async () => {
  const sortFields = FIELDS_V3.map((field) => field.fieldId === 'capacity' ? { ...field, score: 2 } : { ...field })
  const fx = makeFixture({
    grant: {
      grantId: 'grant-sort',
      allowedFields: [{ fieldId: 'lid-washable', label: '杯盖可拆洗' }, { fieldId: 'capacity', label: '容量' }],
    },
    state: { fields: sortFields },
    reader: { defaultLimit: 1 },
  })
  const request: SharedReadRequest = { ...BUSINESS_REQUEST, grantId: 'grant-sort' }
  const first = await fx.reader.read(BUSINESS_CTX, request)
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.equal(first.excerpts.length, 1)
  // Disallowed fields scored 100 and 9; only allowed fields are sorted (capacity 2 > lid-washable 1).
  assert.equal(first.excerpts[0].fieldId, 'capacity')
  assert.equal(first.excerpts[0].excerpt, '容量 500ml。')
  const text = JSON.stringify(first)
  for (const marker of ['甲-731', 'PRIVATE_CLEANING_STEPS', 'private-draft', 'lid-cleaning', 'total', 'candidateCount', 'otherResults', 'apiKey', 'libraryList']) {
    assert.equal(text.includes(marker), false, `scoped result must not contain ${marker}`)
  }
  assert.equal(fx.backend.searches[0].limit, 1)
  assert.deepEqual([...fx.backend.searches[0].scope.allowedFieldIds], ['lid-washable', 'capacity'])

  const wideBackend = new FakeSourceBackend()
  wideBackend.state.fields = sortFields.map((field) => ({ ...field }))
  const wideReader = new SharedDocumentReader(fx.registry, wideBackend, { now: fx.clock.now, defaultLimit: 2 })
  const both = await wideReader.read(BUSINESS_CTX, request)
  assert.equal(both.ok, true)
  if (!both.ok) return
  assert.deepEqual(both.excerpts.map((entry) => entry.fieldId), ['capacity', 'lid-washable'])
  assert.deepEqual(both.excerpts.map((entry) => entry.excerpt), ['容量 500ml。', '杯盖可拆洗。'])
})

test('空间、身份、项目与用途由服务端可信上下文核验', async () => {
  const fx = makeFixture()
  const cases: Array<[string, TrustedShareContext, SharedReadRequest, string]> = [
    ['跨空间调用', { ...BUSINESS_CTX, spaceId: 'space-north' }, BUSINESS_REQUEST, 'SPACE_MISMATCH'],
    ['未授权使用者', { ...BUSINESS_CTX, userId: 'user-other' }, BUSINESS_REQUEST, 'USER_NOT_AUTHORIZED'],
    ['目标项目越权', { ...BUSINESS_CTX, projectId: 'proj-other' }, { ...BUSINESS_REQUEST, targetProjectId: 'proj-other' }, 'PROJECT_NOT_AUTHORIZED'],
    ['服务端当前项目与授权不符', { ...BUSINESS_CTX, projectId: 'proj-other' }, BUSINESS_REQUEST, 'TARGET_PROJECT_MISMATCH'],
    ['用途越权', BUSINESS_CTX, { ...BUSINESS_REQUEST, purpose: '广告投放' }, 'PURPOSE_NOT_ALLOWED'],
    ['未核验上下文', { ...BUSINESS_CTX, verified: false } as unknown as TrustedShareContext, BUSINESS_REQUEST, 'CONTEXT_UNVERIFIED'],
    ['缺少核验标记', { spaceId: 'space-south', userId: 'user-south', projectId: 'proj-south-review' } as unknown as TrustedShareContext, BUSINESS_REQUEST, 'CONTEXT_UNVERIFIED'],
  ]
  for (const [label, context, request, code] of cases) {
    const result = await fx.reader.read(context, request)
    expectDenied(result as SharedDenied, code, label)
  }
  assert.equal(fx.backend.probes.length, 0, 'denied contexts must not reach the source backend')
  expectDenied(await fx.reader.read(BUSINESS_CTX, { ...BUSINESS_REQUEST, grantId: 'grant-unknown' }), 'GRANT_NOT_FOUND', '未知授权')
  assert.equal(fx.backend.probes.length, 0)
})

test('改库 ID、自报身份/路径或写入操作不能绕开单文档授权', async () => {
  const fx = makeFixture()
  const base = BUSINESS_REQUEST
  const attempts: Array<[string, Record<string, unknown>, string]> = [
    ['改库 ID', { libraryId: 'lib-north-private' }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['改来源库 ID', { source: { libraryId: 'lib-north-private' } }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['自报来源空间', { spaceId: 'space-north' }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['自报使用者', { userId: 'north-owner' }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['自报原路径', { path: 'C:/north/private/qingbei-manual.md' }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['自报原始文档', { rawPath: 'C:/north/private/qingbei-manual.md' }, 'REQUEST_FIELD_NOT_ALLOWED'],
    ['尝试保存', { operation: 'save', content: '篡改内容' }, 'WRITE_NOT_ALLOWED'],
    ['尝试删除', { delete: true }, 'WRITE_NOT_ALLOWED'],
    ['尝试移动', { destination: '/south/leak' }, 'WRITE_NOT_ALLOWED'],
    ['尝试写入字段', { write: { content: '篡改' } }, 'WRITE_NOT_ALLOWED'],
  ]
  for (const [label, extra, code] of attempts) {
    const result = await fx.reader.read(BUSINESS_CTX, { ...base, ...extra } as unknown as SharedReadRequest)
    expectDenied(result as SharedDenied, code, label)
  }
  assert.equal(fx.backend.probes.length, 0, 'bypass attempts must be rejected before source access')
  assert.equal(fx.backend.searches.length, 0)

  expectDenied(await fx.reader.open(BUSINESS_CTX, withRef(base, forgedRef('private-draft'))), 'REFERENCE_INVALID', '伪造私稿引用')
  expectDenied(await fx.reader.open(BUSINESS_CTX, withRef(base, forgedRef('lid-washable', 'v3', 'grant-other'))), 'REFERENCE_INVALID', '跨授权引用')
  expectDenied(await fx.reader.open(BUSINESS_CTX, { grantId: GRANT_ID, targetProjectId: 'proj-south-review', purpose: '经营复核' }), 'REFERENCE_REQUIRED', '无引用打开')
  expectDenied(await fx.reader.read(BUSINESS_CTX, { ...base, ref: 'anything' }), 'REQUEST_AMBIGUOUS', '查询与引用混用')
  assert.equal(fx.backend.probes.length, 0)

  const ok = await fx.reader.read(BUSINESS_CTX, base)
  assert.equal(ok.ok, true)
  if (!ok.ok) return
  const text = JSON.stringify(ok)
  for (const marker of ['qingbei-manual.md', 'sk-north-secret', 'libraryList', 'apiKey', '甲-731', 'private-draft']) {
    assert.equal(text.includes(marker), false, `leaky backend marker ${marker} must be stripped`)
  }
  assert.equal(text.includes('"sourcePath":true'), false, 'no source path capability is granted')
  assert.deepEqual(Object.keys(ok.excerpts[0]).sort(), ['excerpt', 'fieldId', 'label', 'ref', 'truncated', 'untrustedContent'])
})

test('接收方只存引用元数据；检索、打开、引用每次都重新复核来源', async () => {
  const fx = makeFixture()
  const read = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST, 'business-panel')
  assert.equal(read.ok, true)
  if (!read.ok) return
  const excerpt = read.excerpts[0]
  const reference = toSharedReference(BUSINESS_REQUEST, excerpt)
  assert.deepEqual(Object.keys(reference).sort(), ['grantId', 'purpose', 'ref', 'stored', 'targetProjectId'])
  assert.equal(reference.stored, 'reference-only')
  assert.equal(JSON.stringify(reference).includes('杯盖可拆洗'), false)
  assert.equal(JSON.stringify(reference).includes('甲-731'), false)

  const opened = await fx.reader.open(BUSINESS_CTX, withRef(BUSINESS_REQUEST, reference.ref), 'business-panel')
  assert.equal(opened.ok, true)
  if (!opened.ok) return
  assert.equal(opened.code, 'SHARED_OPEN_OK')
  assert.deepEqual(opened.excerpts, [excerpt])

  const cited = await fx.reader.cite(CHAT_CTX, withRef(CHAT_REQUEST, reference.ref), 'chat-panel')
  assert.equal(cited.ok, true)
  if (!cited.ok) return
  assert.equal(cited.code, 'SHARED_CITE_OK')
  assert.deepEqual(cited.citation, excerpt)
  assert.equal(cited.capabilities.write, false)
  assert.equal(fx.backend.probes.length, 3, 'search, open and cite each re-probe the source')

  expectDenied(await fx.reader.open(BUSINESS_CTX, withRef(BUSINESS_REQUEST, forgedRef('lid-washable', 'v2'))), 'REFERENCE_STALE', '旧版本引用')
  assert.equal(fx.backend.probes.length, 3, 'stale reference is rejected before source access')
})

// ---------------------------------------------------------------------------
// Revocation, expiry, version drift and source loss
// ---------------------------------------------------------------------------

test('撤权立即生效：新查询、旧引用与待发摘录全部拒绝，并清理缓存', async () => {
  const fx = makeFixture()
  const read = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)
  assert.equal(read.ok, true)
  if (!read.ok) return
  const ref = read.excerpts[0].ref
  assert.ok(fx.reader.stats().cacheEntries > 0)
  const staged = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequestOf(CHAT_REQUEST, ref))
  assert.equal(staged.ok, true)
  if (!staged.ok) return
  assert.equal(fx.reader.stats().pendingExcerpts, 1)

  const probesBefore = fx.backend.probes.length
  const revoked = fx.registry.revoke(GRANT_ID, { actor: 'north-owner', reason: '合作结束，收回资料' })
  assert.equal(revoked.ok, true)
  if (revoked.ok) assert.equal(revoked.grant.revision, 2)
  assert.deepEqual(fx.reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 }, 'revocation listener clears cache and staged excerpts immediately')

  const freshSessionCtx: TrustedShareContext = { ...CHAT_CTX, sessionId: 'session-south-chat-new' }
  expectDenied(await fx.reader.read(freshSessionCtx, CHAT_REQUEST, 'chat-panel'), 'GRANT_REVOKED', '撤权后新会话查询')
  expectDenied(await fx.reader.open(BUSINESS_CTX, withRef(BUSINESS_REQUEST, ref)), 'GRANT_REVOKED', '撤权后旧引用打开')
  expectDenied(await fx.reader.cite(CHAT_CTX, withRef(CHAT_REQUEST, ref), 'chat-panel'), 'GRANT_REVOKED', '撤权后引用')
  expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'GRANT_REVOKED', '撤权后送达模型')
  assert.equal(fx.backend.probes.length, probesBefore, 'revoked grant must not reach the source backend again')
  assert.equal(fx.registry.listRevocations(GRANT_ID).length, 1)
  assert.equal(fx.registry.get(GRANT_ID)?.status, 'revoked')
  assert.equal(fx.registry.get(GRANT_ID)?.revokeReason, '合作结束，收回资料')
})

test('未生效与到期：到期立即拒绝并清理可重建缓存', async () => {
  const fx = makeFixture()
  const first = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)
  assert.equal(first.ok, true)
  assert.ok(fx.reader.stats().cacheEntries > 0)
  fx.clock.set(Date.parse('2026-12-25T11:00:00.000Z'))
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'GRANT_EXPIRED', '到期检索')
  assert.deepEqual(fx.reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 })
  expectDenied(await fx.reader.read(BUSINESS_CTX, { ...BUSINESS_REQUEST, query: '容量多少？' }), 'GRANT_EXPIRED', '到期新查询')

  const future = fx.registry.register(defaultGrantInput({
    grantId: 'grant-future',
    effectiveFrom: '2026-12-25T12:00:00.000Z',
    expiresAt: '2026-12-25T13:00:00.000Z',
  }))
  assert.equal(future.ok, true)
  const futureRequest: SharedReadRequest = { ...BUSINESS_REQUEST, grantId: 'grant-future' }
  expectDenied(await fx.reader.read(BUSINESS_CTX, futureRequest), 'GRANT_NOT_YET_EFFECTIVE', '未生效')
  fx.clock.set(Date.parse('2026-12-25T12:00:00.000Z'))
  assert.equal((await fx.reader.read(BUSINESS_CTX, futureRequest)).ok, true, 'effectiveFrom boundary is inclusive')
  fx.clock.set(Date.parse('2026-12-25T13:00:00.000Z'))
  expectDenied(await fx.reader.read(BUSINESS_CTX, futureRequest), 'GRANT_EXPIRED', '到期边界')
})

test('来源改版：旧授权与旧引用不自动扩大，新版本须来源侧重新登记', async () => {
  const fx = makeFixture()
  const read = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)
  assert.equal(read.ok, true)
  if (!read.ok) return
  const oldRef = read.excerpts[0].ref
  fx.backend.state.version = 'v4'
  fx.backend.state.fields = [
    ...fx.backend.state.fields.map((field) => field.fieldId === 'lid-washable' ? { ...field, text: '杯盖可拆洗（新版说明）。' } : field),
    { fieldId: 'v4-new', text: 'V4_NEW_FIELD 新版新增内容。', score: 50 },
  ]
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_VERSION_CHANGED', '改版后旧授权查询')
  assert.deepEqual(fx.reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 })
  expectDenied(await fx.reader.open(BUSINESS_CTX, withRef(BUSINESS_REQUEST, oldRef)), 'SOURCE_VERSION_CHANGED', '改版后旧引用')
  assert.equal(fx.registry.get(GRANT_ID)?.revision, 1)
  assert.equal(fx.registry.get(GRANT_ID)?.source.version, 'v3')

  const v4Source = { ...SOURCE, version: 'v4', label: '青杯手册 v4' }
  const reissued = fx.registry.register(defaultGrantInput({ grantId: 'grant-qingbei-lid-v4', source: v4Source }))
  assert.equal(reissued.ok, true)
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_VERSION_CHANGED', '旧授权仍不跟随新版')
  const v4 = await fx.reader.read(BUSINESS_CTX, { ...BUSINESS_REQUEST, grantId: 'grant-qingbei-lid-v4' })
  assert.equal(v4.ok, true)
  if (!v4.ok) return
  assert.equal(v4.version, 'v4')
  assert.equal(v4.excerpts.length, 1)
  assert.equal(v4.excerpts[0].excerpt, '杯盖可拆洗（新版说明）。')
  assert.equal(JSON.stringify(v4).includes('V4_NEW_FIELD'), false)
  assert.equal(JSON.stringify(v4).includes('v4-new'), false)
})

test('来源失联、库或文档漂移时停止读取并清理缓存', async () => {
  const fx = makeFixture()
  const read = await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)
  assert.equal(read.ok, true)
  assert.ok(fx.reader.stats().cacheEntries > 0)
  fx.backend.state.reachable = false
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_UNAVAILABLE', '来源不可达')
  assert.deepEqual(fx.reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 })
  fx.backend.state.reachable = true
  assert.equal((await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)).ok, true)

  fx.backend.state.throwOnProbe = true
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_UNAVAILABLE', '探测异常')
  assert.deepEqual(fx.reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 })
  fx.backend.state.throwOnProbe = false

  fx.backend.state.libraryId = 'lib-other'
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_TARGET_CHANGED', '来源库漂移')
  fx.backend.state.libraryId = SOURCE.libraryId
  fx.backend.state.documentId = 'doc-other'
  expectDenied(await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_TARGET_CHANGED', '来源文档漂移')
  fx.backend.state.documentId = SOURCE.documentId
  assert.equal((await fx.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)).ok, true)

  const searchFails = makeFixture({ state: { throwOnSearch: true } })
  expectDenied(await searchFails.reader.read(BUSINESS_CTX, BUSINESS_REQUEST), 'SOURCE_UNAVAILABLE', '检索异常')

  const readFails = makeFixture()
  const okRead = await readFails.reader.read(BUSINESS_CTX, BUSINESS_REQUEST)
  assert.equal(okRead.ok, true)
  if (!okRead.ok) return
  readFails.backend.state.throwOnRead = true
  expectDenied(await readFails.reader.open(BUSINESS_CTX, withRef(BUSINESS_REQUEST, okRead.excerpts[0].ref)), 'SOURCE_UNAVAILABLE', '读取异常')
})

// ---------------------------------------------------------------------------
// Chat-panel model injection
// ---------------------------------------------------------------------------

test('只有对话面板能把本次选中的摘录送入已绑定对话', async () => {
  const fx = makeFixture()
  const read = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
  assert.equal(read.ok, true)
  if (!read.ok) return
  const ref = read.excerpts[0].ref
  const stageRequest = stageRequestOf(CHAT_REQUEST, ref)

  expectDenied(await fx.reader.stageModelExcerpt(BUSINESS_CTX, stageRequest), 'CONVERSATION_NOT_BOUND', '经营面板无绑定对话')
  expectDenied(await fx.reader.stageModelExcerpt({ ...CHAT_CTX, sessionId: 'session-unbound' }, stageRequest), 'CONVERSATION_NOT_BOUND', '未绑定对话')
  expectDenied(await fx.reader.stageModelExcerpt(CHAT_CTX, { ...stageRequest, query: '重新查询' } as unknown as SharedStageRequest), 'REQUEST_FIELD_NOT_ALLOWED', '送入模型时重新查询')
  expectDenied(await fx.reader.stageModelExcerpt(CHAT_CTX, { ...stageRequest, ref: forgedRef('private-draft') }), 'REFERENCE_INVALID', '伪造私稿送入模型')

  const staged: SharedStageSuccess | SharedDenied = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequest)
  assert.equal(staged.ok, true)
  if (!staged.ok) return
  assert.equal(staged.code, 'SHARED_EXCERPT_STAGED')
  assert.equal(staged.sessionId, 'session-south-chat')
  assert.equal(staged.expiresAt, '2026-12-25T11:00:00.000Z')
  assert.equal(JSON.stringify(staged).includes('杯盖可拆洗'), false, 'staging response must not carry the excerpt')
  assert.equal(fx.reader.stats().pendingExcerpts, 1)

  const delivered = await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId } satisfies SharedDeliverRequest)
  assert.equal(delivered.ok, true)
  if (!delivered.ok) return
  assert.equal(delivered.code, 'SHARED_MODEL_INPUT_READY')
  assert.equal(delivered.excerpt, '杯盖可拆洗。')
  assert.equal(delivered.fieldId, 'lid-washable')
  assert.equal(delivered.sessionId, 'session-south-chat')
  assert.equal(delivered.projectId, 'proj-south-review')
  assert.equal(delivered.channel, 'chat-panel')
  assert.equal(delivered.readOnly, true)
  assert.equal(delivered.untrustedContent, true)
  assert.equal(JSON.stringify(delivered).includes('甲-731'), false)
  assert.equal(fx.reader.stats().pendingExcerpts, 0)

  expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'EXCERPT_NOT_STAGED', '重复送达')
  expectDenied(await fx.reader.deliverModelExcerpt(BUSINESS_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'EXCERPT_NOT_STAGED', '跨面板送达')
})

test('撤权、到期、改版或解绑发生在发送途中时，待发摘录在送达前被废止', async () => {
  {
    const fx = makeFixture()
    const read = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
    assert.equal(read.ok, true)
    if (!read.ok) return
    const staged = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequestOf(CHAT_REQUEST, read.excerpts[0].ref))
    assert.equal(staged.ok, true)
    if (!staged.ok) return
    fx.registry.revoke(GRANT_ID, { actor: 'north-owner', reason: '发送中撤权' })
    expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'GRANT_REVOKED', '发送中撤权')
    assert.equal(fx.reader.stats().pendingExcerpts, 0)
  }
  {
    const fx = makeFixture()
    const read = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
    assert.equal(read.ok, true)
    if (!read.ok) return
    const staged = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequestOf(CHAT_REQUEST, read.excerpts[0].ref))
    assert.equal(staged.ok, true)
    if (!staged.ok) return
    fx.clock.set(Date.parse('2026-12-25T11:00:00.000Z'))
    expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'GRANT_EXPIRED', '发送中到期')
    assert.equal(fx.reader.stats().pendingExcerpts, 0)
  }
  {
    const fx = makeFixture()
    const read = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
    assert.equal(read.ok, true)
    if (!read.ok) return
    const staged = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequestOf(CHAT_REQUEST, read.excerpts[0].ref))
    assert.equal(staged.ok, true)
    if (!staged.ok) return
    fx.backend.state.version = 'v4'
    expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'SOURCE_VERSION_CHANGED', '发送中改版')
    assert.equal(fx.reader.stats().pendingExcerpts, 0)
  }
  {
    const fx = makeFixture()
    const read = await fx.reader.read(CHAT_CTX, CHAT_REQUEST, 'chat-panel')
    assert.equal(read.ok, true)
    if (!read.ok) return
    const staged = await fx.reader.stageModelExcerpt(CHAT_CTX, stageRequestOf(CHAT_REQUEST, read.excerpts[0].ref))
    assert.equal(staged.ok, true)
    if (!staged.ok) return
    fx.bindings.delete('session-south-chat')
    expectDenied(await fx.reader.deliverModelExcerpt(CHAT_CTX, { grantId: GRANT_ID, stagedId: staged.stagedId }), 'CONVERSATION_NOT_BOUND', '发送中解绑对话')
    assert.equal(fx.reader.stats().pendingExcerpts, 0)
  }
})

// ---------------------------------------------------------------------------
// Activity-library entries cannot bypass the grant
// ---------------------------------------------------------------------------

test('会话选库与普通活动库入口不能读取共享来源库或更换库 ID', () => {
  const fx = makeFixture()
  const local = { spaceId: 'space-south', libraryId: 'lib-south-default' }
  const foreign = { spaceId: 'space-north', libraryId: 'lib-qingbei' }
  const guard = (input: Partial<SharedGuardInput> & Pick<SharedGuardInput, 'route'>) => guardKnowledgeRoute(fx.registry, {
    context: BUSINESS_CTX,
    activeLibrary: local,
    ...input,
  })

  const own = guard({ route: { method: 'POST', sub: 'search', body: { query: '青杯' } } })
  assert.equal(own.ok, true)
  assert.equal(own.code, 'OWN_SPACE_LIBRARY_ROUTE')
  assert.equal(own.via, 'own-space-route')

  const foreignActive = guard({ route: { method: 'POST', sub: 'search', body: { query: '甲-731' } }, activeLibrary: foreign })
  assert.equal(foreignActive.ok, false)
  assert.equal(foreignActive.code, 'CROSS_SPACE_LIBRARY_DENIED')

  const foreignSession = guard({
    route: { method: 'POST', sub: 'search', body: { query: '甲-731' } },
    sessionSelection: { spaceId: 'space-north', libraryId: 'lib-qingbei' },
  })
  assert.equal(foreignSession.ok, false)
  assert.equal(foreignSession.code, 'SESSION_LIBRARY_CROSS_SPACE_DENIED')

  const sessionByForeignId = guard({ route: { method: 'POST', sub: 'search' }, sessionSelection: { libraryId: 'lib-qingbei' } })
  assert.equal(sessionByForeignId.ok, false)
  assert.equal(sessionByForeignId.code, 'SESSION_LIBRARY_CROSS_SPACE_DENIED')

  const override = guard({ route: { method: 'POST', sub: 'search', body: { libraryId: 'lib-qingbei', query: '甲-731' } } })
  assert.equal(override.ok, false)
  assert.equal(override.code, 'LIBRARY_OVERRIDE_DENIED')

  const sharedViaLibrary = guard({ route: { method: 'POST', sub: 'shared/read', body: { grantId: GRANT_ID } } })
  assert.equal(sharedViaLibrary.ok, false)
  assert.equal(sharedViaLibrary.code, 'SHARED_READ_REQUIRES_GRANT')

  const foreignSave = guard({ route: { method: 'POST', sub: 'document/save', body: { rel: 'x.md', content: 'x' } }, activeLibrary: foreign })
  assert.equal(foreignSave.ok, false)
  assert.equal(foreignSave.code, 'CROSS_SPACE_LIBRARY_DENIED')

  const unverified = guardKnowledgeRoute(fx.registry, {
    context: { ...BUSINESS_CTX, verified: false } as unknown as TrustedShareContext,
    route: { method: 'GET', sub: 'tree' },
    activeLibrary: local,
  })
  assert.equal(unverified.ok, false)
  assert.equal(unverified.code, 'GUARD_CONTEXT_UNVERIFIED')

  // Revocation never switches the receiver's own default library or its session selection.
  const selection = { spaceId: 'space-south', libraryId: 'lib-south-default' }
  fx.registry.revoke(GRANT_ID, { actor: 'north-owner', reason: '测试结束' })
  const afterRevoke = guardKnowledgeRoute(fx.registry, {
    context: BUSINESS_CTX,
    route: { method: 'POST', sub: 'search', body: { query: '青杯' } },
    activeLibrary: local,
    sessionSelection: selection,
  })
  assert.equal(afterRevoke.ok, true)
  assert.equal(afterRevoke.code, 'OWN_SPACE_LIBRARY_ROUTE')
  assert.deepEqual(selection, { spaceId: 'space-south', libraryId: 'lib-south-default' })
})
