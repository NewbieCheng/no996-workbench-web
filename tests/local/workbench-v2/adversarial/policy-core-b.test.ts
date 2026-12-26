/** 对抗性测试 B：资源分享/档案隔离/生图与视频门禁/尝试账本/会话对账，全部为合成夹具。
 * 标题以 `[缺陷]` 开头的是现存缺陷的最小失败回归（保留失败，不改生产代码）。 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ArchiveProfileHost, createArchivePair, createArchiveProfileRuntime, validateArchiveIsolation, type ArchiveProfile, type MyBrainWriter } from '../../../../shared/archive-profile-policy.ts'
import { ShareGrantRegistry, SharedDocumentReader, guardKnowledgeRoute, type SharedSourceBackend } from '../../../../server/workbench-v2/resource-sharing.ts'
import { IMAGE_ADAPTER_CONTRACT_VERSION, IMAGE_PLUGIN_PACKAGE, IMAGE_PRO_PAGES, IMAGE_RECEIPT_CONTRACT_VERSION } from '../../../../shared/image-generation-contract.ts'
import { parseImageSize, validateImagePlan } from '../../../../shared/image-generation-plan.ts'
import { createImagePluginAdmissionStore, evaluateImagePluginAdmission, imagePluginFingerprint } from '../../../../shared/image-generation-plugin.ts'
import { verifyImageReceiptForTarget } from '../../../../shared/image-generation-verification.ts'
import { createImageGenerationSession } from '../../../../shared/image-generation-session.ts'
import { CODEX_IMAGE_TOOL_NAME } from '../../../../shared/codex-image-receipt.ts'
import { VIDEO_EXPORT_SCOPE, VideoHandoffRegistry, buildManualHandoff, confirmStoryboard, confirmationStatus, createStoryboard, inspectVideoFile, sniffVideoFormat, validateStoryboard, verifyVideoPlugin, videoPluginFingerprint, type StoryboardShot, type VideoAdapterContract, type VideoFileProbe, type VideoPluginInstallation } from '../../../../shared/video-storyboard-handoff.ts'
import { openCatalog } from '../../../../server/workbench-v2/catalog.ts'
import { AttemptError, canonicalJson, createAttemptLedger, digestValue } from '../../../../server/workbench-v2/attempts.ts'
import { classifyNativeObservation, createReconcileContext, createSessionReconciler, type NativeSessionObservation, type NativeSessionReconciler, type SessionBindingRef, type SessionReconcileStore, type SessionWorkRef, type WorkAccessDecision, type WorkVersionRecord } from '../../../../server/workbench-v2/session-reconcile.ts'

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}
const rejectionCode = (result: any): string => { assert.equal(result.ok, false, '预期应被拒绝'); return result.code }
const isAttemptError = (code: string) => (error: unknown): boolean => error instanceof AttemptError && error.code === code

/* ============================ 1. 档案隔离与四开关 ============================ */

const [REAL, DEMO] = createArchivePair('/synthetic/space')
const archiveWriter: MyBrainWriter = { version: () => 0, write: async () => ({ ok: true, documentId: 'doc-archive', version: 1 }) }

test('[缺陷] 含 .. 的等价根目录写法可绕过真实/演示档案隔离', () => {
  const real: ArchiveProfile = { ...REAL }
  const demo: ArchiveProfile = { ...DEMO, root: '/synthetic/space/profiles/decoy/../real' }
  const validation = validateArchiveIsolation([real, demo])
  assert.equal(validation.ok, false, `decoy/../real 与 real 指向同一目录，必须报告共用根目录；实际 ${JSON.stringify(validation.issues)}`)
  assert.throws(() => new ArchiveProfileHost([real, demo]), /ARCHIVE_ISOLATION_INVALID/)
})

test('[缺陷] 非可迭代 bindingIds 让回合抛 TypeError 而非返回失败', async () => {
  let readerCalls = 0
  const runtime = createArchiveProfileRuntime({
    profiles: [REAL, DEMO], writer: archiveWriter,
    knowledgeReader: async () => { readerCalls += 1; return { ok: false, code: 'DENIED' } },
    memoryReader: async () => [], suggestionExtractor: () => [],
  })
  let result: any
  try { result = await runtime.runTurn({ userText: '问题', userId: 'u-1', bindingIds: 42 as any }) }
  catch (error) { assert.fail(`非数组 bindingIds 应被拒绝为回合失败，实际抛 ${(error as Error).name}: ${(error as Error).message}`) }
  assert.equal(result.ok, false)
  assert.equal(readerCalls, 0)
})

test('档案策略：null/原型键/非布尔开关不能放宽隔离，返回列表与内部状态隔离', async () => {
  assert.equal(validateArchiveIsolation(null as any).ok, false)
  assert.equal(validateArchiveIsolation([REAL] as any).ok, false)
  assert.equal(validateArchiveIsolation([REAL, null, DEMO] as any).ok, false)
  const ownProto = JSON.parse(JSON.stringify(REAL))
  Object.defineProperty(ownProto, '__proto__', { value: { polluted: true }, enumerable: true })
  assert.equal((ownProto as any)['__proto__'].polluted, true)
  assert.equal(({} as any).polluted, undefined)
  const runtime = createArchiveProfileRuntime({
    profiles: [REAL, DEMO], writer: archiveWriter, activeArchiveId: REAL.profileId,
    suggestionExtractor: () => [{ key: 'k-1', sourceKind: 'assistant-proposal', title: '建议', body: '正文' }],
  })
  const before = runtime.getSwitches()
  assert.throws(() => runtime.setSwitches({ knowledgeSearch: 'false' as any }), /ARCHIVE_SWITCH_INVALID/)
  assert.deepEqual(runtime.getSwitches(), before)
  const adversarial = JSON.parse('{"__proto__":{"memoryRecall":false,"knowledgeSearch":false},"__proto_extra":true}')
  const after = runtime.setSwitches(adversarial)
  assert.deepEqual(after, before)
  assert.equal(Object.getPrototypeOf(after), Object.prototype)
  const turn = await runtime.runTurn({ userText: '提取一个建议', userId: 'u-1' })
  assert.equal(turn.ok, true)
  assert.equal(turn.proposals.length, 1)
  const leaked = runtime.listProposals() as any[]
  leaked[0].status = 'accepted'
  leaked.push({ id: 'forged' })
  assert.equal(runtime.listProposals().length, 1)
  assert.equal(runtime.listProposals()[0].status, 'pending')
})

/* ============================ 2. 跨空间只读共享 ============================ */

const SHARE_AT = '2026-12-25T16:00:00.000Z'
const shareNow = () => new Date(SHARE_AT)
function shareRegistry(extra: Record<string, unknown> = {}) {
  const registry = new ShareGrantRegistry({ now: shareNow })
  const registered = registry.register({
    grantId: 'grant-b', source: { spaceId: 'space-south', libraryId: 'lib-manual', documentId: 'doc-manual', version: 'v2', label: '青杯手册' },
    receiver: { spaceId: 'space-north', projectId: 'proj-1', userIds: ['u-1', 'u-2'] }, allowedPurposes: ['work-reference'],
    allowedFields: [{ fieldId: 'field-a', label: '字段A' }],
    effectiveFrom: '2026-12-01T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z', issuedBy: 'issuer',
    ...extra,
  } as any)
  assert.equal(registered.ok, true)
  return { registry, registered: registered as any }
}
const shareCtx = (patch: Record<string, unknown> = {}) => ({ verified: true as const, spaceId: 'space-north', userId: 'u-1', projectId: 'proj-1', sessionId: 'ses-1', ...patch })
const shareReq = (patch: Record<string, unknown> = {}) => ({ grantId: 'grant-b', targetProjectId: 'proj-1', purpose: 'work-reference', query: '杯盖', ...patch })
const encodeShareRef = (grantId = 'grant-b', fieldId = 'field-a', version = 'v2') =>
  Buffer.from(JSON.stringify({ v: 1, g: grantId, f: fieldId, ver: version }), 'utf8').toString('base64url')

test('[缺陷] 撤权发生在检索途中时，迟到读取仍成功并回填缓存', async () => {
  const { registry } = shareRegistry()
  const probeGate = deferred(), searchGate = deferred(), probeStarted = deferred(), searchStarted = deferred()
  const backend: SharedSourceBackend = {
    async probe(scope) { probeStarted.resolve(); await probeGate.promise; return { reachable: true, spaceId: 'space-south', libraryId: scope.libraryId, documentId: scope.documentId, version: scope.version } },
    async search() { searchStarted.resolve(); await searchGate.promise; return [{ fieldId: 'field-a', text: '杯盖可拆洗，用温水冲洗。', score: 1 }] },
    async readFields() { return [] },
  }
  const reader = new SharedDocumentReader(registry, backend, { now: shareNow })
  const pending = reader.read(shareCtx(), shareReq())
  await probeStarted.promise; probeGate.resolve(); await searchStarted.promise
  assert.equal(registry.revoke('grant-b', { actor: 'admin', reason: '撤权' }).ok, true)
  searchGate.resolve()
  const result = await pending
  assert.equal(result.ok, false, '撤权立即生效：检索途中被撤权的迟到读取不得成功')
  assert.deepEqual(reader.stats(), { cacheEntries: 0, pendingExcerpts: 0 }, '撤权后的迟到结果不得重新回填缓存')
})

test('[缺陷] 撤权发生在送入模型途中时，迟到 stage 仍成功并残留待发摘录', async () => {
  const { registry } = shareRegistry()
  const probeGate = deferred(), probeStarted = deferred()
  const backend: SharedSourceBackend = {
    async probe(scope) { probeStarted.resolve(); await probeGate.promise; return { reachable: true, spaceId: 'space-south', libraryId: scope.libraryId, documentId: scope.documentId, version: scope.version } },
    async search() { return [] },
    async readFields(scope, fieldIds) { return fieldIds.map((fieldId) => ({ fieldId, text: '杯盖可拆洗，用温水冲洗。' })) },
  }
  const reader = new SharedDocumentReader(registry, backend, {
    now: shareNow, resolveConversationBinding: (sessionId) => ({ spaceId: 'space-north', projectId: 'proj-1', sessionId, active: true }),
  })
  const pending = reader.stageModelExcerpt(shareCtx(), { grantId: 'grant-b', targetProjectId: 'proj-1', purpose: 'work-reference', ref: encodeShareRef() })
  await probeStarted.promise
  assert.equal(registry.revoke('grant-b', { actor: 'admin', reason: '撤权' }).ok, true)
  probeGate.resolve()
  const staged = await pending
  assert.equal(staged.ok, false, '撤权后迟到的 stage 不得报告成功')
  assert.equal(reader.stats().pendingExcerpts, 0, '撤权后不得残留待送入模型的摘录')
})

test('[缺陷] 跨空间共用 source libraryId 时，知识路由守卫按首条授权放行', () => {
  const registry = new ShareGrantRegistry({ now: shareNow })
  const source = { libraryId: 'lib-collide', documentId: 'doc-1', version: 'v1', label: '手册' }
  const scope = {
    receiver: { spaceId: 'space-other', projectId: 'proj-x', userIds: ['u-x'] },
    allowedPurposes: ['work-reference'], allowedFields: [{ fieldId: 'f', label: '字段' }],
    effectiveFrom: '2026-12-01T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z', issuedBy: 'issuer',
  }
  const own = registry.register({ ...scope, grantId: 'grant-own', source: { ...source, spaceId: 'space-own' } })
  const foreign = registry.register({
    ...scope, grantId: 'grant-foreign', source: { ...source, spaceId: 'space-foreign', documentId: 'doc-2' },
    receiver: { spaceId: 'space-own', projectId: 'proj-1', userIds: ['u-1'] },
  })
  assert.equal(own.ok, true)
  const verdict = guardKnowledgeRoute(registry, {
    context: { verified: true, spaceId: 'space-own', userId: 'u-1', projectId: 'proj-1' },
    route: { method: 'POST', sub: 'query', body: {} },
    activeLibrary: { spaceId: 'space-own', libraryId: 'lib-collide' },
  })
  assert.ok(!foreign.ok || !verdict.ok, `同一库 ID 同时是外空间共享来源时，登记或守卫必须拒绝；实际登记=${foreign.ok} 守卫=${verdict.code}`)
})

test('共享契约：额外/蛇形/继承写入键与原型键字段被拒绝，原型命名 ID 不污染对象', async () => {
  const registry = new ShareGrantRegistry({ now: shareNow })
  const registered = registry.register({
    grantId: '__proto__',
    source: { spaceId: 'space-south', libraryId: 'lib-manual', documentId: 'doc-manual', version: 'v2', label: '手册' },
    receiver: { spaceId: 'space-north', projectId: 'proj-1', userIds: ['__proto__', ' u-1 ', 'u-1'] },
    allowedPurposes: ['work-reference', 'work-reference'],
    allowedFields: [{ fieldId: 'constructor', label: '字段' }],
    effectiveFrom: '2026-12-01T00:00:00.000Z', expiresAt: '2027-01-01T00:00:00.000Z', issuedBy: 'issuer',
  })
  assert.equal(registered.ok, true)
  if (!registered.ok) return
  assert.deepEqual([...registered.grant.receiver.userIds], ['__proto__', 'u-1'])
  assert.deepEqual([...registered.grant.allowedPurposes], ['work-reference'])
  let backendCalls = 0
  const backend: SharedSourceBackend = {
    async probe(scope) { backendCalls += 1; return { reachable: true, spaceId: 'space-south', libraryId: scope.libraryId, documentId: scope.documentId, version: scope.version } },
    async search() { backendCalls += 1; return [{ fieldId: 'constructor', text: '杯盖内容', score: 1 }] },
    async readFields(scope, fieldIds) { backendCalls += 1; return fieldIds.map((fieldId) => ({ fieldId, text: '杯盖内容' })) },
  }
  const reader = new SharedDocumentReader(registry, backend, { now: shareNow })
  const ctx = { verified: true as const, spaceId: 'space-north', userId: '__proto__', projectId: 'proj-1' }
  const valid = { grantId: '__proto__', targetProjectId: 'proj-1', purpose: 'work-reference', query: '杯盖' }
  const ownProto = JSON.parse('{"grantId":"__proto__","targetProjectId":"proj-1","purpose":"work-reference","query":"杯盖","__proto__":{"polluted":true}}')
  const rejectedOwn = await reader.read(ctx, ownProto)
  assert.equal(rejectedOwn.ok, false)
  if (!rejectedOwn.ok) assert.equal(rejectedOwn.code, 'REQUEST_FIELD_NOT_ALLOWED')
  const inherited = Object.create({ content: '写入尝试' })
  Object.assign(inherited, valid)
  const rejectedInherited = await reader.read(ctx, inherited)
  assert.equal(rejectedInherited.ok, false)
  if (!rejectedInherited.ok) assert.equal(rejectedInherited.code, 'WRITE_NOT_ALLOWED')
  const rejectedSnake = await reader.read(ctx, { ...valid, target_project_id: 'proj-2' })
  assert.equal(rejectedSnake.ok, false)
  if (!rejectedSnake.ok) assert.equal(rejectedSnake.code, 'REQUEST_FIELD_NOT_ALLOWED')
  assert.equal((await reader.read(ctx, [] as any)).ok, false)
  assert.equal(backendCalls, 0)
  const success = await reader.read(ctx, valid)
  assert.equal(success.ok, true)
  if (success.ok) {
    assert.equal(success.excerpts.length, 1)
    assert.equal(success.excerpts[0].fieldId, 'constructor')
    assert.equal(success.excerpts[0].excerpt, '杯盖内容')
  }
  assert.equal(registry.get('__proto__')?.grantId, '__proto__')
  assert.equal(({} as any).polluted, undefined)
  const zeroWidthUser = await reader.read({ ...ctx, userId: '__proto__\u200b' }, valid)
  assert.equal(zeroWidthUser.ok, false)
  if (!zeroWidthUser.ok) assert.equal(zeroWidthUser.code, 'USER_NOT_AUTHORIZED')
  for (const query of ['坏\u0000查询', 'x'.repeat(501)]) {
    const denied = await reader.read(ctx, { ...valid, query })
    assert.equal(denied.ok, false)
    if (!denied.ok) assert.equal(denied.code, 'QUERY_INVALID')
  }
})

test('送入模型的一次性摘录：跨用户或跨会话重放不能取走，原作者只能成功送达一次', async () => {
  const { registry } = shareRegistry()
  const backend: SharedSourceBackend = {
    async probe(scope) { return { reachable: true, spaceId: 'space-south', libraryId: scope.libraryId, documentId: scope.documentId, version: scope.version } },
    async search() { return [] },
    async readFields(scope, fieldIds) { return fieldIds.map((fieldId) => ({ fieldId, text: '杯盖可拆洗，用温水冲洗。' })) },
  }
  const reader = new SharedDocumentReader(registry, backend, {
    now: shareNow, resolveConversationBinding: (sessionId) => ({ spaceId: 'space-north', projectId: 'proj-1', sessionId, active: true }),
  })
  const staged = await reader.stageModelExcerpt(shareCtx(), { grantId: 'grant-b', targetProjectId: 'proj-1', purpose: 'work-reference', ref: encodeShareRef() })
  assert.equal(staged.ok, true)
  if (!staged.ok) return
  assert.equal(reader.stats().pendingExcerpts, 1)
  const otherUser = await reader.deliverModelExcerpt(shareCtx({ userId: 'u-2' }), { grantId: 'grant-b', stagedId: staged.stagedId })
  assert.equal(otherUser.ok, false)
  if (!otherUser.ok) assert.equal(otherUser.code, 'EXCERPT_NOT_STAGED')
  const otherSession = await reader.deliverModelExcerpt(shareCtx({ sessionId: 'ses-2' }), { grantId: 'grant-b', stagedId: staged.stagedId })
  assert.equal(otherSession.ok, false)
  if (!otherSession.ok) assert.equal(otherSession.code, 'EXCERPT_NOT_STAGED')
  assert.equal(reader.stats().pendingExcerpts, 1)
  const delivered = await reader.deliverModelExcerpt(shareCtx(), { grantId: 'grant-b', stagedId: staged.stagedId })
  assert.equal(delivered.ok, true)
  if (delivered.ok) {
    assert.equal(delivered.excerpt, '杯盖可拆洗，用温水冲洗。')
    assert.equal(delivered.fieldId, 'field-a')
    assert.equal(delivered.projectId, 'proj-1')
    assert.equal(delivered.untrustedContent, true)
  }
  const replay = await reader.deliverModelExcerpt(shareCtx(), { grantId: 'grant-b', stagedId: staged.stagedId })
  assert.equal(replay.ok, false)
  if (!replay.ok) assert.equal(replay.code, 'EXCERPT_NOT_STAGED')
  assert.equal(reader.stats().pendingExcerpts, 0)
})

/* ============================ 3. 生图门禁 ============================ */

const IMG_SPACE = 'north'
const IMG_DIGEST = (n: number) => `sha256:${n.toString(16).padStart(64, '0')}`
const imgRef = (id = 'ref-p', patch: Record<string, unknown> = {}) => ({
  id, role: 'product', attachmentId: IMG_DIGEST(11), mediaType: 'image/png', bytes: 128, width: 1024, height: 1024,
  authorized: true, readable: true, spaceId: IMG_SPACE, ...patch,
})
const productPlan = (patch: Record<string, unknown> = {}) => ({
  spaceId: IMG_SPACE, page: 'product-images', aiPlan: '白底青杯，柔和侧光', size: '1024x1024',
  references: [imgRef()], productFeatures: '青绿色杯身、可拆洗杯盖', viewpoint: '正面 45 度', ...patch,
})
const remakePlan = (patch: Record<string, unknown> = {}) => ({
  spaceId: IMG_SPACE, page: 'poster-remake', aiPlan: '保留原版式复刻', size: '1024x1536',
  references: [imgRef('ref-original', { role: 'original-poster' })], keepItems: ['品牌标志'], replaceItems: ['旧标题'], ...patch,
})
function imageObservation(patch: Record<string, unknown> = {}): any {
  return {
    spaceId: IMG_SPACE, installed: true, packageName: IMAGE_PLUGIN_PACKAGE, packageVersion: '3.4.0', enabled: true, configScope: 'space',
    tools: [{ name: CODEX_IMAGE_TOOL_NAME, available: true, granted: true }],
    adapter: { id: 'workbench-image', version: '1.0.0', contractVersion: IMAGE_ADAPTER_CONTRACT_VERSION, supportedPages: [...IMAGE_PRO_PAGES] },
    receipt: { parserVersion: IMAGE_RECEIPT_CONTRACT_VERSION, supportsAttachmentId: true, supportsMediaType: true, supportsBytes: true, supportsDimensions: true, supportsOwnership: true },
    ...patch,
  }
}

test('[缺陷] 非字符串附件 ID 让回执核验抛 TypeError 而非返回失败', () => {
  const payload = {
    requestedModel: 'gpt-image-1', size: '1024x1024',
    image: { attachmentId: IMG_DIGEST(11), mediaType: 'image/png', bytes: 100 },
    original: { width: 1024, height: 1024, mediaType: 'image/png', bytes: 100 },
  }
  const request = {
    requestId: 'imgreq:1', spaceId: IMG_SPACE, projectId: 'proj-1', page: 'product-images' as const, targetId: 'primary',
    index: null, revision: 1, turnId: 'turn-1', toolCallId: 'call-1', size: '1024x1024', prompt: '白底青杯',
  }
  const round = {
    turnId: 'turn-1',
    calls: [{ id: 'call-1', name: CODEX_IMAGE_TOOL_NAME, arguments: { requestId: 'imgreq:1', targetId: 'primary' } }],
    results: [{ toolCallId: 'call-1', name: CODEX_IMAGE_TOOL_NAME, turnId: 'turn-1', result: payload }],
  }
  const attachment = {
    attachmentId: null as any, mediaType: 'image/png', bytes: 100, width: 1024, height: 1024, readable: true,
    spaceId: IMG_SPACE, projectId: 'proj-1', targetId: 'primary', revision: 1, requestId: 'imgreq:1',
  }
  for (const bad of [null, 42, ['sha256'], { toString: () => IMG_DIGEST(11) }]) {
    let result: any
    try { result = verifyImageReceiptForTarget({ request, round, attachment: { ...attachment, attachmentId: bad as any } }) }
    catch (error) { assert.fail(`畸形附件应返回失败结果而非抛异常（attachmentId=${String(bad)}）：${(error as Error).name}: ${(error as Error).message}`) }
    assert.equal(result.ok, false)
  }
})

test('图片方案：蛇形/原型键不能代替必需字段，重复、非有限值、越界尺寸与全角同形项被拒绝', () => {
  for (const bad of [null, [], 'plan', 7]) assert.equal(rejectionCode(validateImagePlan(bad)), 'INVALID_PLAN')
  const snake = productPlan()
  delete (snake as any).productFeatures
  ;(snake as any).product_features = '杯身-蛇形字段'
  Object.defineProperty(snake, '__proto__', { value: { polluted: true }, enumerable: true })
  assert.equal(rejectionCode(validateImagePlan(snake)), 'INVALID_FIELD')
  assert.equal(({} as any).polluted, undefined)
  const withExtras = validateImagePlan(productPlan({ admin: true, target_project_id: 'proj-2', role: 'owner' }))
  assert.equal(withExtras.ok, true)
  if (withExtras.ok) {
    assert.equal(JSON.stringify(withExtras.value).includes('target_project_id'), false)
    assert.equal(JSON.stringify(withExtras.value).includes('"admin"'), false)
    assert.equal(Object.isFrozen(withExtras.value.references), true)
  }
  assert.equal(rejectionCode(validateImagePlan({ spaceId: IMG_SPACE, page: 'posters', aiPlan: 'x', size: '1024x1536', references: [], main_title: 't', subtitle: 's', layout: 'l', ratio: '2:3' })), 'INVALID_FIELD')
  assert.equal(rejectionCode(validateImagePlan(productPlan({ references: [imgRef('ref-1'), imgRef('ref-2', { attachmentId: IMG_DIGEST(11).toUpperCase() })] }))), 'REFERENCE_DUPLICATE')
  for (const patch of [{ bytes: Infinity }, { bytes: NaN }, { bytes: 0 }, { width: 20001 }, { width: NaN }, { height: -1 }, { mediaType: 'image/svg+xml' }, { attachmentId: `sha256:${'z'.repeat(64)}` }, { authorized: 'true' }, { readable: false }, { spaceId: 'south' }, { role: 'product ' }]) {
    assert.equal(validateImagePlan(productPlan({ references: [imgRef('bad', patch)] })).ok, false, JSON.stringify(patch))
  }
  for (const [raw, ok] of [['64x64', true], ['8192x8192', true], ['63x64', false], ['64x8193', false], ['0x64', false], ['-64x64', false], ['1024.0x1024', false], ['99999999999999999999x64', false], [1024, false], [null, false]] as const) {
    assert.equal(parseImageSize(raw as any).ok, ok, `size=${String(raw)}`)
  }
  assert.equal(rejectionCode(validateImagePlan(remakePlan({ keepItems: ['Ａ', 'A'] }))), 'ITEM_DUPLICATE')
  assert.equal(rejectionCode(validateImagePlan(remakePlan({ keepItems: ['Ａ'], replaceItems: ['a'] }))), 'ITEM_CONFLICT')
  assert.equal(rejectionCode(validateImagePlan(remakePlan({ references: [] }))), 'MISSING_REQUIRED_REFERENCE')
})

test('图片插件准入：空值/版本边界/权限变化/原型命名空间按空间隔离，指纹对顺序稳定', () => {
  assert.equal(evaluateImagePluginAdmission(null as any).reasonCode, 'INVALID_SPACE')
  assert.equal(evaluateImagePluginAdmission({} as any).status, 'needs-review')
  const base = evaluateImagePluginAdmission(imageObservation())
  assert.equal(base.status, 'linked')
  assert.equal(base.newGenerationAllowed, true)
  assert.equal(Object.isFrozen(base), true)
  for (const packageVersion of ['3.3.9', '4.0.0', '3.4.0-rc.1', '03.4.0', 'v3.4.0', null]) {
    const result = evaluateImagePluginAdmission(imageObservation({ packageVersion }))
    assert.equal(result.status, 'needs-review', String(packageVersion))
    assert.equal(result.reasonCode, 'UNSUPPORTED_PLUGIN_VERSION', String(packageVersion))
  }
  assert.equal(evaluateImagePluginAdmission(imageObservation({ packageVersion: '3.5.0' })).status, 'linked')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ packageName: 'evil-plugin' })).reasonCode, 'PACKAGE_MISMATCH')
  const disabled = evaluateImagePluginAdmission(imageObservation({ enabled: false }))
  assert.deepEqual([disabled.status, disabled.newGenerationAllowed, disabled.linked], ['disabled', false, false])
  assert.equal(evaluateImagePluginAdmission(imageObservation({ configScope: 'profile' })).reasonCode, 'CONFIG_SCOPE_NOT_SPACE')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ tools: [{ name: CODEX_IMAGE_TOOL_NAME, available: true, granted: false }] })).reasonCode, 'TOOL_NOT_GRANTED')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ tools: null })).reasonCode, 'TOOL_UNAVAILABLE')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ adapter: null })).status, 'native-only')
  assert.equal(evaluateImagePluginAdmission({ ...imageObservation(), adapter: { ...imageObservation().adapter, id: '' } }).reasonCode, 'ADAPTER_INCOMPATIBLE')
  assert.equal(evaluateImagePluginAdmission({ ...imageObservation(), adapter: { ...imageObservation().adapter, supportedPages: ['posters'] } }).reasonCode, 'ADAPTER_INCOMPATIBLE')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ receipt: null })).status, 'native-only')
  assert.equal(evaluateImagePluginAdmission({ ...imageObservation(), receipt: { ...imageObservation().receipt, supportsOwnership: false } }).reasonCode, 'RECEIPT_CAPABILITY_INCOMPLETE')
  const toolA = { name: CODEX_IMAGE_TOOL_NAME, available: true, granted: true }
  const toolB = { name: 'extra-tool', available: true, granted: false }
  assert.equal(imagePluginFingerprint(imageObservation({ tools: [toolA, toolB] })), imagePluginFingerprint(imageObservation({ tools: [toolB, toolA] })))
  assert.notEqual(imagePluginFingerprint(imageObservation({ tools: [toolA, toolB] })), imagePluginFingerprint(imageObservation({ tools: [toolA, { ...toolB, granted: true }] })))
  const store = createImagePluginAdmissionStore()
  assert.equal(store.verify(imageObservation({ spaceId: '__proto__' })).status, 'linked')
  assert.equal(store.get('__proto__')?.status, 'linked')
  assert.equal(store.get('constructor'), null)
  assert.equal(({} as any).status, undefined)
  assert.equal(evaluateImagePluginAdmission(imageObservation({ spaceId: 'south' }), base).reasonCode, 'SPACE_CHANGED')
  assert.equal(evaluateImagePluginAdmission(imageObservation({ packageVersion: '3.5.0' }), base).reasonCode, 'PLUGIN_STATE_CHANGED')
})

test('生图会话：NaN/Infinity/负数修订、跨目标令牌与返回对象别名均被拒绝或隔离', () => {
  for (const revision of [NaN, Infinity, -Infinity, -1, 0, 1.5]) {
    assert.equal(rejectionCode(createImageGenerationSession({ spaceId: IMG_SPACE, projectId: 'proj-1', plan: productPlan(), revision })), 'INVALID_SESSION', `revision=${String(revision)}`)
  }
  for (const existingCompositionVersion of [NaN, Infinity, -1, 1.5]) {
    assert.equal(rejectionCode(createImageGenerationSession({ spaceId: IMG_SPACE, projectId: 'proj-1', plan: productPlan(), existingCompositionVersion })), 'INVALID_SESSION', `existing=${String(existingCompositionVersion)}`)
  }
  const created = createImageGenerationSession({ spaceId: IMG_SPACE, projectId: 'proj-1', plan: productPlan() })
  assert.equal(created.ok, true)
  if (!created.ok) return
  const session = created.value
  for (const bad of [NaN, Infinity, -Infinity, -1, 0, 1.5]) {
    assert.equal(rejectionCode(session.approveTextPlan(bad)), 'REVISION_MISMATCH', `expected=${String(bad)}`)
    assert.equal(rejectionCode(session.previewTarget('primary', bad)), 'REVISION_MISMATCH', `expected=${String(bad)}`)
  }
  assert.equal(session.approveTextPlan(1).ok, true)
  assert.equal(session.previewTarget('primary', 1).ok, true)
  const confirmed = session.confirmTarget('primary', 1)
  assert.equal(confirmed.ok, true)
  if (!confirmed.ok) return
  const token = confirmed.value.token
  assert.equal(rejectionCode(session.submitTarget('primary', '')), 'INVALID_CONFIRMATION')
  assert.equal(rejectionCode(session.submitTarget('other', token)), 'UNKNOWN_TARGET')
  const submitted = session.submitTarget('primary', token)
  assert.equal(submitted.ok, true)
  assert.equal(rejectionCode(session.submitTarget('primary', token)), 'ALREADY_SUBMITTED')
  assert.equal(session.requests().length, 1)
  const snap = session.snapshot()
  assert.equal(Object.isFrozen(snap.targets), true)
  assert.equal(Object.isFrozen(snap.targets[0]), true)
  assert.equal(Object.isFrozen(snap.plan.references), true)
  assert.throws(() => { (snap.targets as any)[0].status = 'adopted' })
  assert.throws(() => { (snap.targets as any).push({}) })
  assert.throws(() => { (session.requests() as any).push({}) })
  assert.equal(session.snapshot().targets[0].status, 'submitted')
})

/* ============================ 4. 视频分镜/交接 ============================ */

const V_SPACE = 'space-v'
const V_AT = '2026-12-25T10:00:00.000Z'
const V_CONTRACT: VideoAdapterContract = { pluginId: 'synthetic-video', adapterVersion: '1.0.0', minPluginVersion: '2.0.0', maxPluginVersion: '2.9.9', requiredTools: ['project.open'], requiredPermissions: ['file.read'], requiredCapabilities: [], configScope: 'space' }
const V_INST: VideoPluginInstallation = { pluginId: 'synthetic-video', version: '2.1.0', installed: true, enabled: true, spaceId: V_SPACE, configScope: 'space', adapterVersion: '1.0.0', tools: ['project.open'], permissions: ['file.read'], capabilities: [] }
const MP4_BYTES = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0, 0, 0, 0])
function vShot(patch: Record<string, unknown> = {}): any {
  return { id: 'shot-1', number: 1, durationSec: 5, visual: '青杯画面', spoken: '青杯口播', subtitle: '青杯字幕', materialIds: ['mat'], missing: [], image: { assetId: 'img-1', shotId: 'shot-1', mediaType: 'image/png', byteSize: 100, adopted: true }, spokenConfirmed: true, ...patch }
}
const vMaterial = (patch: Record<string, unknown> = {}) => ({ id: 'mat', label: '授权产品图', kind: 'image', authorized: true, ...patch })
const vBoard = (shotPatch: Record<string, unknown> = {}, boardPatch: Record<string, unknown> = {}) =>
  createStoryboard({ title: '青杯短片', targetDurationSec: 5, shots: [vShot(shotPatch) as StoryboardShot], materials: [vMaterial() as any], ...boardPatch } as any)
function vConfirm(board: any) {
  const result = confirmStoryboard(board, { confirmedBy: 'owner', confirmedAt: V_AT })
  assert.equal(result.ok, true)
  if (!result.ok) throw new Error(result.code)
  return result.confirmation
}
const vProbe = (overrides: Partial<VideoFileProbe> = {}, statSize = MP4_BYTES.length): VideoFileProbe => ({
  realpath: async (path: string) => path, stat: async () => ({ isFile: true, size: statSize }), readFile: async () => MP4_BYTES, ...overrides,
})
async function videoSetup(options: Record<string, unknown> = {}) {
  let tick = 0
  const now = () => new Date(Date.parse(V_AT) + (++tick) * 1000).toISOString()
  const registry = new VideoHandoffRegistry({ contract: V_CONTRACT, spaceId: V_SPACE, now, ...options } as any)
  assert.equal(registry.verify(V_INST).state, 'linkable')
  const board = vBoard()
  const confirmation = vConfirm(board)
  const bind = (subWorkId: string, overrides: Record<string, unknown> = {}) => {
    const result = registry.bindProject({ businessProjectId: 'biz-project', pluginProjectId: 'plugin-project', subWorkId, sessionRef: 'session-ref', projectIdentity: 'plugin-identity', location: '/projects/p1', title: '青杯短片', authorizedRoots: ['/roots'], targetFormat: 'mp4', storyboard: board, confirmation, ...overrides } as any)
    if (!result.ok) throw new Error(`${result.code}: ${result.message}`)
    return result.binding
  }
  const b1 = bind('work-1')
  const b2 = bind('work-2')
  for (const binding of [b1, b2]) {
    const receipt = await registry.applyReceipt({ kind: 'draft-readback', receiptId: `rb-${binding.id}`, pluginId: V_INST.pluginId, spaceId: V_SPACE, pluginProjectId: 'plugin-project', subWorkId: binding.subWorkId, storyboardVersion: binding.storyboardVersion, readbackDigest: binding.storyboardVersion, receivedAt: now() })
    if (!receipt.ok) throw new Error(`${receipt.code}: ${receipt.message}`)
  }
  return { registry, board, confirmation, b1, b2, now }
}

test('[缺陷] 镜号 __proto__ 会丢失逐镜摘要，缺失逐镜摘要仍被判为当前确认', () => {
  const board = createStoryboard({
    title: '原型镜', targetDurationSec: 5, materials: [],
    shots: [vShot({ id: '__proto__', materialIds: [], image: { assetId: 'img-1', shotId: '__proto__', mediaType: 'image/png', byteSize: 100, adopted: true } }) as StoryboardShot],
  })
  assert.deepEqual([...validateStoryboard(board)], [])
  const confirmed = confirmStoryboard(board, { confirmedBy: 'owner', confirmedAt: V_AT })
  assert.equal(confirmed.ok, true)
  if (!confirmed.ok) return
  assert.equal(confirmationStatus(board, { ...confirmed.confirmation, shotDigests: {} }).current, false, '缺失 __proto__ 镜头的逐镜摘要时不能判为当前确认')
  assert.equal(Object.prototype.hasOwnProperty.call(confirmed.confirmation.shotDigests, '__proto__'), true, '真实确认对象必须自带该镜头的摘要')
})

test('[缺陷] 非布尔的真值不能冒充台词已确认/素材已授权/配图已采纳/模拟标记', () => {
  const board = vBoard(
    { spokenConfirmed: 'false', image: { assetId: 'img-1', shotId: 'shot-1', mediaType: 'image/png', byteSize: 100, adopted: 'yes', simulated: 'true' } },
    { materials: [vMaterial({ authorized: 'false' })] },
  )
  const codes = validateStoryboard(board).map((issue) => issue.code)
  assert.ok(codes.includes('spoken-unconfirmed'), `非布尔真值不能冒充台词确认；实际 issues=${JSON.stringify(codes)}`)
  assert.ok(codes.includes('material-unauthorized'), `非布尔真值不能冒充素材授权；实际 issues=${JSON.stringify(codes)}`)
  assert.ok(codes.includes('image-not-adopted'), `非布尔真值不能冒充配图采纳；实际 issues=${JSON.stringify(codes)}`)
  assert.ok(codes.includes('image-simulated'), `非布尔真值不能冒充非模拟标记；实际 issues=${JSON.stringify(codes)}`)
  assert.equal(confirmStoryboard(board, { confirmedBy: 'owner', confirmedAt: V_AT }).ok, false)
})

test('[缺陷] 零宽字符可冒充有效画面/口播/字幕与确认人', () => {
  const blank = '\u200b'
  const board = vBoard({ visual: blank, spoken: blank, subtitle: blank })
  const codes = validateStoryboard(board).map((issue) => issue.code)
  for (const code of ['empty-visual', 'empty-spoken', 'empty-subtitle']) {
    assert.ok(codes.includes(code), `仅零宽字符的镜头字段应视为空（缺 ${code}）；实际 issues=${JSON.stringify(codes)}`)
  }
  const confirmed = confirmStoryboard(vBoard(), { confirmedBy: blank, confirmedAt: blank })
  assert.equal(confirmed.ok, false, '仅零宽字符的确认人/确认时间不能视为已确认')
})

test('[缺陷] 成片文件读回字节少于 stat.size 时仍被登记为成功', async () => {
  const check = await inspectVideoFile(vProbe({}, MP4_BYTES.length + 100), {
    filePath: '/roots/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'],
  })
  assert.equal(check.ok, false, `仅读回 ${MP4_BYTES.length} 字节但 stat.size 为 ${MP4_BYTES.length + 100}，不得当作完整可读成片`)
})

test('[缺陷] requestExport 接受未经 approveExport 签发的伪造授权', async () => {
  const { registry, b1 } = await videoSetup()
  const forged = { id: 'forged-never-issued', scope: VIDEO_EXPORT_SCOPE, bindingId: b1.id, storyboardVersion: b1.storyboardVersion, approvedBy: '', approvedAt: '' }
  const result = registry.requestExport(forged as any, { taskId: 'task-forged' })
  assert.equal(result.ok, false, '结构化字段伪造、从未签发的授权不能被当作已批准导出')
})

test('[缺陷] 授权 ID 冲突时 requestExport 返回另一绑定的任务', async () => {
  const { registry, board, confirmation, b1, b2 } = await videoSetup()
  const auth1 = registry.approveExport(b1.id, board, confirmation, { approvedBy: 'owner', approvedAt: V_AT })
  if (!auth1.ok) throw new Error(auth1.code)
  const first = registry.requestExport({ ...auth1.authorization, id: 'shared-auth-id' }, { taskId: 'task-a' })
  if (!first.ok) throw new Error(first.code)
  const auth2 = registry.approveExport(b2.id, board, confirmation, { approvedBy: 'owner', approvedAt: V_AT })
  if (!auth2.ok) throw new Error(auth2.code)
  const second = registry.requestExport({ ...auth2.authorization, id: 'shared-auth-id' }, { taskId: 'task-b' })
  assert.ok(
    !second.ok || second.task.bindingId === b2.id,
    `撞车授权必须拒绝或返回本绑定任务；实际复用 ${second.ok ? second.task.bindingId : 'rejected'}`,
  )
})

test('[缺陷] getBinding 暴露可变内部 authorizedRoots 数组，可反向修改登记表', async () => {
  const { registry, b1 } = await videoSetup()
  const leaked = registry.getBinding(b1.id) as any
  leaked.authorizedRoots.push('/roots-unapproved')
  assert.equal(registry.getBinding(b1.id)?.authorizedRoots.includes('/roots-unapproved'), false, '读取结果不能反向修改登记表授权目录')
})

test('[缺陷] 配图字节数为 Infinity 仍被视为有效图片', () => {
  const board = vBoard({ image: { assetId: 'img-1', shotId: 'shot-1', mediaType: 'image/png', byteSize: Infinity, adopted: true } })
  const codes = validateStoryboard(board).map((issue) => issue.code)
  assert.ok(codes.includes('image-invalid'), `Infinity 字节数不是有效图片；实际 issues=${JSON.stringify(codes)}`)
})

test('视频模型边界：非有限时长/字节数、重复素材、错镜配图与篡改确认均被拒绝', () => {
  for (const durationSec of [NaN, Infinity, -Infinity, -1, 0]) {
    assert.ok(validateStoryboard(vBoard({ durationSec })).map((issue) => issue.code).includes('invalid-duration'), String(durationSec))
  }
  for (const byteSize of [NaN, 0, -1]) {
    const board = vBoard({ image: { assetId: 'img-1', shotId: 'shot-1', mediaType: 'image/png', byteSize, adopted: true } })
    assert.ok(validateStoryboard(board).map((issue) => issue.code).includes('image-invalid'), String(byteSize))
  }
  assert.ok(validateStoryboard(vBoard({}, { materials: [vMaterial(), vMaterial()] })).map((issue) => issue.code).includes('duplicate-material-id'))
  assert.ok(validateStoryboard(vBoard({ image: { assetId: 'img-1', shotId: 'shot-other', mediaType: 'image/png', byteSize: 100, adopted: true } })).map((issue) => issue.code).includes('image-shot-mismatch'))
  const board = vBoard()
  const confirmation = vConfirm(board)
  assert.equal(confirmationStatus(board, { ...confirmation, scope: 'video-export' as any }).current, false)
  const changed = vBoard({ visual: '被修改后的画面' })
  const status = confirmationStatus(changed, confirmation)
  assert.equal(status.current, false)
  assert.equal(status.reason, 'shot-changed')
  assert.deepEqual([...status.changedShotIds], ['shot-1'])
  assert.equal(buildManualHandoff(changed, confirmation).ready, false)
  const manual = buildManualHandoff(board, confirmation)
  assert.equal(manual.ready, true)
  if (manual.ready) {
    assert.equal(manual.verification, '未核验')
    assert.equal(manual.effects.autoExport, false)
    assert.equal(manual.effects.autoSend, false)
    assert.equal(manual.steps.every((step) => step.done === false), true)
  }
  assert.equal(confirmStoryboard(vBoard({ spokenConfirmed: false }), { confirmedBy: 'owner', confirmedAt: V_AT }).ok, false)
  assert.equal(confirmStoryboard(board, { confirmedBy: '   ', confirmedAt: V_AT }).ok, false)
})

test('视频插件/成片路径边界：版本上下界、相似目录前缀、相对路径与读失败均不得越权', async () => {
  assert.equal(verifyVideoPlugin(null, V_CONTRACT, V_SPACE, V_AT).state, 'not-installed')
  assert.equal(verifyVideoPlugin({ ...V_INST, version: '2.0.0' }, V_CONTRACT, V_SPACE, V_AT).state, 'linkable')
  assert.equal(verifyVideoPlugin({ ...V_INST, version: '2.9.9' }, V_CONTRACT, V_SPACE, V_AT).state, 'linkable')
  assert.equal(verifyVideoPlugin({ ...V_INST, version: '2.9.10' }, V_CONTRACT, V_SPACE, V_AT).state, 'needs-review')
  assert.equal(verifyVideoPlugin({ ...V_INST, version: '3.0.0' }, V_CONTRACT, V_SPACE, V_AT).state, 'needs-review')
  assert.equal(verifyVideoPlugin({ ...V_INST, configScope: 'user' }, V_CONTRACT, V_SPACE, V_AT).state, 'needs-review')
  const twoTools = { ...V_INST, tools: ['project.open', 'extra.tool'] }
  assert.equal(videoPluginFingerprint(twoTools), videoPluginFingerprint({ ...twoTools, tools: ['extra.tool', 'project.open'] }))
  assert.notEqual(videoPluginFingerprint(twoTools), videoPluginFingerprint({ ...twoTools, tools: ['project.open'] }))
  const probe = vProbe()
  const outsidePrefix = await inspectVideoFile(probe, { filePath: '/roots-evil/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })
  assert.equal(outsidePrefix.ok, false)
  if (!outsidePrefix.ok) assert.equal(outsidePrefix.code, 'outside-authorized-root')
  assert.equal((await inspectVideoFile(probe, { filePath: 'roots/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })).ok, false)
  assert.equal((await inspectVideoFile(probe, { filePath: 'C:relative.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })).ok, false)
  assert.equal((await inspectVideoFile(probe, { filePath: '/roots/out.mp4', targetFormat: 'mp4', authorizedRoots: [] })).ok, false)
  const wrongFormat = await inspectVideoFile(probe, { filePath: '/roots/out.mp4', targetFormat: 'webm', authorizedRoots: ['/roots'] })
  assert.equal(wrongFormat.ok, false)
  if (!wrongFormat.ok) assert.equal(wrongFormat.code, 'format-mismatch')
  const empty = await inspectVideoFile(vProbe({}, 0), { filePath: '/roots/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })
  assert.equal(empty.ok, false)
  if (!empty.ok) assert.equal(empty.code, 'empty')
  const notFile = await inspectVideoFile(vProbe({ stat: async () => ({ isFile: false, size: MP4_BYTES.length }) }), { filePath: '/roots/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })
  assert.equal(notFile.ok, false)
  if (!notFile.ok) assert.equal(notFile.code, 'not-a-file')
  const unreadable = await inspectVideoFile(vProbe({ readFile: async () => { throw new Error('EACCES') } }), { filePath: '/roots/out.mp4', targetFormat: 'mp4', authorizedRoots: ['/roots'] })
  assert.equal(unreadable.ok, false)
  if (!unreadable.ok) assert.equal(unreadable.code, 'not-readable')
  assert.equal(sniffVideoFormat(MP4_BYTES), 'mp4')
  assert.equal(sniffVideoFormat(MP4_BYTES.slice(0, 7)), null)
  assert.equal(sniffVideoFormat(new Uint8Array()), null)
})

test('成片回执乱序与重放：终态不被迟到回执改写，模拟成功不登记，重复回执不重复生效', async () => {
  const { registry, board, confirmation, b1 } = await videoSetup({ fileProbe: vProbe() })
  const approved = registry.approveExport(b1.id, board, confirmation, { approvedBy: 'owner', approvedAt: V_AT })
  if (!approved.ok) throw new Error(approved.code)
  const created = registry.requestExport(approved.authorization, { taskId: 'task-1' })
  if (!created.ok) throw new Error(created.code)
  const base = {
    kind: 'export-status' as const, pluginId: V_INST.pluginId, spaceId: V_SPACE, pluginProjectId: 'plugin-project',
    subWorkId: 'work-1', taskId: 'task-1', storyboardVersion: created.task.storyboardVersion, receivedAt: V_AT,
  }
  assert.equal((await registry.applyReceipt({ ...base, receiptId: 'r-queued', status: 'queued' })).ok, true)
  assert.equal((await registry.applyReceipt({ ...base, receiptId: 'r-running', status: 'running' })).ok, true)
  const success = await registry.applyReceipt({ ...base, receiptId: 'r-success', status: 'succeeded', file: { path: '/roots/out.mp4', format: 'mp4' } })
  assert.equal(success.ok, true)
  if (success.ok) {
    assert.equal(success.status, 'succeeded')
    assert.equal(success.deliverable?.filePath, '/roots/out.mp4')
    assert.equal(success.deliverable?.byteSize, MP4_BYTES.length)
  }
  for (const [receiptId, status] of [['r-late-failed', 'failed'], ['r-late-queued', 'queued'], ['r-late-unknown', 'unknown'], ['r-late-running', 'running']] as const) {
    const late = await registry.applyReceipt({ ...base, receiptId, status })
    assert.equal(late.ok, true)
    if (late.ok) assert.equal(late.ignored, true, `迟到 ${status} 回执应被忽略`)
  }
  const replay = await registry.applyReceipt({ ...base, receiptId: 'r-success', status: 'succeeded', file: { path: '/roots/other.mp4', format: 'mp4' } })
  assert.equal(replay.ok, true)
  if (replay.ok) assert.equal(replay.ignored, true)
  const simulated = await registry.applyReceipt({ ...base, receiptId: 'r-simulated', status: 'failed', simulated: true })
  assert.equal(simulated.ok, true)
  if (simulated.ok) {
    assert.equal(simulated.simulated, true)
    assert.equal(simulated.status, 'succeeded')
  }
  assert.equal(registry.getTask('task-1')?.status, 'succeeded')
  assert.equal(registry.getDeliverable('task-1')?.filePath, '/roots/out.mp4')
  assert.equal(registry.getTask('task-1')?.history.filter((entry) => entry.status === 'succeeded').length, 1)
})

/* ============================ 5. 尝试账本 ============================ */

function attemptTarget(patch: Record<string, unknown> = {}) {
  return { pageId: 'titles', documentId: 'doc-1', actionId: 'titles.generate', baseRevision: 2, ...patch }
}
function openAttemptLedger(t: { after(fn: () => void): void }, options: { authorize?: any } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'no996-policy-b-'))
  const clock = { now: Date.parse('2026-06-01T00:00:00.000Z') }
  const catalog = openCatalog({ businessRoot: join(root, 'spaces', 'space-a', 'workbench'), spaceId: 'space-a', now: () => new Date(clock.now) })
  t.after(() => { try { catalog.close() } catch { /* 已关闭 */ } rmSync(root, { recursive: true, force: true }) })
  const state: { calls: number; saveCalls: number; deliverCalls: number; gate: Promise<void> | null; onStart: (() => void) | null } = {
    calls: 0, saveCalls: 0, deliverCalls: 0, gate: null, onStart: null,
  }
  const versions: any[] = []
  const receipts: any[] = []
  const ledger = createAttemptLedger({
    catalog,
    native: {
      async generate() {
        state.calls += 1; state.onStart?.(); if (state.gate) await state.gate
        return { sessionId: 'sess-1', turnId: 'turn-1', messageSeq: 1, output: { text: '迟到输出' } }
      },
    },
    versions: {
      async findByAttempt(query: any) { return versions.find((record) => record.spaceId === query.spaceId && record.attemptId === query.attemptId && digestValue(record.data) === query.outputDigest) ?? null },
      async saveVersion(value: any) {
        state.saveCalls += 1
        const record = { id: `ver-${versions.length + 1}`, spaceId: value.spaceId, attemptId: value.attemptId, mutationId: value.mutationId, projectId: value.target.projectId, pageId: value.target.pageId, documentId: value.target.documentId, actionId: value.target.actionId, revision: versions.length + 1, data: value.data }
        versions.push(record)
        return record
      },
    },
    deliveries: {
      async findReceipt(query: any) { return receipts.find((receipt) => receipt.spaceId === query.spaceId && receipt.deliveryId === query.deliveryId && receipt.attemptId === query.attemptId) ?? null },
      async deliver(value: any) {
        state.deliverCalls += 1
        const receipt = { deliveryId: value.deliveryId, spaceId: value.spaceId, attemptId: value.attemptId, versionId: value.version.id, outputDigest: value.outputDigest, projectId: value.target.projectId, pageId: value.target.pageId, documentId: value.target.documentId, actionId: value.target.actionId }
        receipts.push(receipt)
        return receipt
      },
    },
    evidence: () => ({ ok: true, evidence: { refs: ['ev-1'] } }),
    authorize: options.authorize ?? (() => true),
    now: () => clock.now,
  })
  return { ledger, state, catalog, versions, receipts }
}

test('[缺陷] 执行在途中已确认取消，迟到成功仍覆盖取消并继续保存/交付', async (t) => {
  const env = openAttemptLedger(t)
  const gate = deferred<void>()
  const started = deferred<void>()
  env.state.gate = gate.promise
  env.state.onStart = () => started.resolve()
  const first = await env.ledger.startAttempt({ requestId: 'req-cancel', target: attemptTarget(), input: { prompt: '写一句' } })
  const attemptId = first.attempt.attemptId
  const running = env.ledger.executeAttempt({ attemptId })
  await started.promise
  const cancelled = await env.ledger.cancelAttempt({ attemptId, confirmed: true })
  assert.equal(cancelled.status, 'failed')
  assert.equal(cancelled.steps[0].reason, 'CANCELLED')
  gate.resolve()
  const late = await running
  const final = env.ledger.getAttempt(attemptId)!
  assert.equal(late.code === 'ATTEMPT_DELIVERED', false, '已确认取消后，迟到成功不能把尝试自动推进到交付')
  assert.equal(final.steps[0].status, 'failed', `执行步骤应保持取消；实际 ${final.steps[0].status}/${final.steps[0].reason}`)
  assert.equal(final.steps[0].reason, 'CANCELLED')
})

test('[缺陷] canonicalJson 对稀疏数组输出非法 JSON 且与 [null,1] 不等价', () => {
  const sparse = new Array(2)
  sparse[1] = 1
  let encoded: string | undefined
  try { encoded = canonicalJson(sparse) } catch (error) { assert.ok(error instanceof AttemptError); return }
  assert.doesNotThrow(() => JSON.parse(encoded as string), `canonicalJson 必须输出合法 JSON；实际 ${encoded}`)
  assert.equal(canonicalJson([null, 1]), encoded)
})

test('尝试账本输入边界：恶意修订/token/原型键/非有限输入被拒绝，查询异常入参返回 null', async (t) => {
  const env = openAttemptLedger(t)
  for (const patch of [
    { baseRevision: -1 }, { baseRevision: NaN }, { baseRevision: Infinity }, { baseRevision: 1.5 }, { baseRevision: '2' }, { baseRevision: null },
    { pageId: '' }, { pageId: 'a\nb' }, { pageId: 'x'.repeat(201) }, { documentId: '   ' }, { actionId: 7 },
  ]) {
    await assert.rejects(env.ledger.startAttempt({ requestId: 'req-invalid', target: attemptTarget(patch) as any, input: { p: 'x' } }), isAttemptError('ATTEMPT_INVALID'), JSON.stringify(patch))
  }
  const cyclic: any = { a: 1 }
  cyclic.self = cyclic
  for (const badInput of [NaN, Infinity, undefined, () => {}, 1n, Symbol('x'), new Date(), new Map(), cyclic, [undefined, 1]]) {
    await assert.rejects(env.ledger.startAttempt({ requestId: 'req-bad-input', target: attemptTarget(), input: badInput }), isAttemptError('ATTEMPT_INVALID'))
  }
  const protoInput = JSON.parse('{"__proto__":{"polluted":true},"b":1,"a":2}')
  assert.equal(canonicalJson(protoInput), '{"__proto__":{"polluted":true},"a":2,"b":1}')
  assert.equal(canonicalJson({ b: 1, a: 2 }), canonicalJson({ a: 2, b: 1 }))
  assert.equal(({} as any).polluted, undefined)
  const created = await env.ledger.startAttempt({ requestId: 'req-proto', target: attemptTarget(), input: protoInput })
  assert.equal(created.created, true)
  assert.equal(Object.prototype.hasOwnProperty.call(created.attempt.input, '__proto__'), true)
  assert.equal(({} as any).polluted, undefined)
  const attemptId = created.attempt.attemptId
  for (const binding of [
    { sessionId: 'sess-1', messageSeq: -1 }, { sessionId: 'sess-1', messageSeq: 1.5 }, { sessionId: 'sess-1', messageSeq: NaN },
    { sessionId: 'sess-1', messageSeq: Infinity }, { sessionId: 'sess-1', turnId: '   ' }, { sessionId: 'sess-1', turnId: 'bad\nline' },
  ]) {
    await assert.rejects(env.ledger.bindNative({ attemptId, ...(binding as any) }), isAttemptError('ATTEMPT_INVALID'), JSON.stringify(binding))
  }
  await assert.rejects(env.ledger.cancelAttempt({ attemptId, confirmed: 'true' as any }), isAttemptError('ATTEMPT_INVALID'))
  assert.equal(env.ledger.getAttempt(null as any), null)
  assert.equal(env.ledger.getAttempt([] as any), null)
  assert.equal(env.ledger.getAttempt({} as any), null)
  assert.equal(env.ledger.getAttemptByRequest(null as any), null)
  assert.equal(env.ledger.getAttemptByRequest(''), null)
  const strict = openAttemptLedger(t, { authorize: () => 'yes' })
  await assert.rejects(strict.ledger.startAttempt({ requestId: 'req-auth', target: attemptTarget(), input: { p: 'x' } }), isAttemptError('FORBIDDEN'))
})

/* ============================ 6. 会话对账 ============================ */

const S_SPACE = 'space-a'
const S_SESSION = 'ses-1'
const sAvailable = (): NativeSessionObservation => ({ state: 'available', sessionId: S_SESSION, spaceId: S_SPACE, summary: '可用摘要' })
class MemStore implements SessionReconcileStore {
  readonly spaceId = S_SPACE
  binding: SessionBindingRef | null = {
    spaceId: S_SPACE, sessionId: S_SESSION, projectId: 'proj-a', pageId: 'wechat', documentId: 'doc-a',
    bindingVersion: 2, source: 'team', summary: '绑定摘要',
  }
  version: WorkVersionRecord = {
    spaceId: S_SPACE, projectId: 'proj-a', pageId: 'wechat', documentId: 'doc-a', versionId: 'ver-1', revision: 1,
    title: '首发稿', summary: '原件摘要', content: { text: '独立原件正文' }, contentHash: 'hash-1',
    savedAt: '2026-12-24T10:00:00.000Z', sourceSessionId: S_SESSION, sourceSpaceId: S_SPACE, sourceMarker: 'source:ses-1', status: 'active',
  }
  refs: SessionWorkRef[] = [{ spaceId: S_SPACE, projectId: 'proj-a', pageId: 'wechat', documentId: 'doc-a', versionId: 'ver-1', revision: 1 }]
  access: WorkAccessDecision = { allowed: true, mode: 'read' }
  getSessionBinding(sessionId: string): SessionBindingRef | null { return sessionId === S_SESSION ? this.binding : null }
  listSessionWorkRefs(sessionId: string): readonly SessionWorkRef[] { return sessionId === S_SESSION ? this.refs : [] }
  getWorkVersion(spaceId: string, versionId: string): WorkVersionRecord | null {
    return spaceId === this.version.spaceId && versionId === this.version.versionId ? this.version : null
  }
  checkWorkAccess(): WorkAccessDecision { return this.access }
}

test('[缺陷] openIndependentOriginal 返回内部 content 引用，调用方改写会污染后续原件', async () => {
  const store = new MemStore()
  const reconciler = createSessionReconciler({ store, native: { inspect: async () => sAvailable() } })
  const first = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1' })
  assert.equal(first.ok, true)
  if (!first.ok) return
  ;(first.original.content as any).text = '被调用方改写'
  assert.equal((store.version.content as any).text, '独立原件正文', '返回的原件不能是存储内部对象的可变别名')
  const second = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1' })
  assert.equal(second.ok && (second.original.content as any).text, '独立原件正文')
})

test('原生观测分类：数组/null/身份不符不泄漏摘要，401/403/404/429/5xx 边界 fail-closed', () => {
  const expected = { spaceId: S_SPACE, sessionId: S_SESSION }
  for (const raw of [null, undefined, [], ['available'], 5, 'available']) {
    assert.equal(classifyNativeObservation(raw, expected).state, 'unknown')
  }
  const noSpace = classifyNativeObservation({ state: 'available', sessionId: S_SESSION, summary: '机密摘要' }, expected)
  assert.equal(noSpace.state, 'unknown')
  assert.equal(noSpace.summary, null)
  const wrongSession = classifyNativeObservation({ state: 'available', sessionId: 'ses-other', spaceId: S_SPACE, summary: '机密摘要' }, expected)
  assert.equal(wrongSession.state, 'unknown')
  assert.equal(wrongSession.summary, null)
  assert.equal(classifyNativeObservation({ state: 'archived', sessionId: S_SESSION, spaceId: 'space-b', summary: 'x' }, expected).summary, null)
  const deletedOther = classifyNativeObservation({ state: 'deleted', summary: '不应展示', evidence: { kind: 'tombstone', sessionId: S_SESSION, spaceId: 'space-b' } }, expected)
  assert.equal(deletedOther.state, 'unknown')
  assert.equal(deletedOther.evidence, null)
  assert.equal(deletedOther.summary, null)
  assert.equal(classifyNativeObservation({ state: 'deleted', summary: '不应展示', evidence: { kind: 'delete-receipt', sessionId: S_SESSION, spaceId: S_SPACE } }, expected).summary, null)
  assert.equal(classifyNativeObservation({ state: 'denied', summary: '机密摘要' }, expected).summary, null)
  for (const [httpStatus, state] of [[401, 'denied'], [403, 'denied'], [404, 'unknown'], [429, 'offline'], [500, 'offline'], [599, 'offline'], [600, 'unknown']] as const) {
    assert.equal(classifyNativeObservation({ state: 'error', httpStatus }, expected).state, state, `httpStatus=${httpStatus}`)
  }
  assert.equal(classifyNativeObservation({ state: 'not-found' }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'list', items: [] }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'list', items: [{}] }, expected).state, 'unknown')
  assert.equal(classifyNativeObservation({ state: 'weird' }, expected).state, 'unknown')
  const context = createReconcileContext(S_SPACE)
  const before = context.current()
  assert.equal(context.switchSpace(S_SPACE), before.generation + 1)
  assert.equal(context.current().spaceId, S_SPACE)
  ;(before as any).spaceId = 'hacked'
  assert.equal(context.current().spaceId, S_SPACE)
  assert.throws(() => context.switchSpace('   '), /valid spaceId/)
})

test('真实超时：挂起的 inspect 不判删且迟到结果不改结论；非布尔确认与空确认 ID 不新建关联', async () => {
  const store = new MemStore()
  const stalled = deferred<NativeSessionObservation>()
  let inspectCalls = 0
  const reconciler = createSessionReconciler({
    store, timeoutMs: 15, now: () => '2026-12-25T15:00:00.000Z',
    native: { inspect: () => { inspectCalls += 1; return stalled.promise } },
  })
  const report = await reconciler.reconcile({ spaceId: S_SPACE, sessionId: S_SESSION })
  assert.equal(report.ok, true)
  assert.equal(report.state, 'offline')
  assert.equal(report.code, 'NATIVE_TIMEOUT')
  assert.equal(report.evidence, null)
  assert.equal(report.usable, false)
  assert.equal(report.actions.canCreateLinkedSession, false)
  assert.equal(report.works.length, 1)
  assert.equal(report.works[0].openable, true)
  assert.equal(inspectCalls, 1)
  stalled.resolve({ state: 'deleted', evidence: { kind: 'tombstone', sessionId: S_SESSION, spaceId: S_SPACE } })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(report.state, 'offline', '已返回报告不能因迟到原生结果改变')
  let createCalls = 0
  const native2: NativeSessionReconciler = {
    inspect: async () => sAvailable(),
    createLinked: async () => { createCalls += 1; return { ok: true, sessionId: 'ses-new' } },
  }
  const second = createSessionReconciler({ store, native: native2, now: () => '2026-12-25T15:00:00.000Z' })
  const unconfirmed = await second.createLinkedSession({ spaceId: S_SPACE, sourceSessionId: S_SESSION, userConfirmed: 'true' as any, confirmationId: 'c-1' })
  assert.equal(unconfirmed.code, 'USER_CONFIRMATION_REQUIRED')
  const blankConfirmation = await second.createLinkedSession({ spaceId: S_SPACE, sourceSessionId: S_SESSION, userConfirmed: true, confirmationId: '   ' })
  assert.equal(blankConfirmation.code, 'CONFIRMATION_ID_REQUIRED')
  const notDeleted = await second.createLinkedSession({ spaceId: S_SPACE, sourceSessionId: S_SESSION, userConfirmed: true, confirmationId: 'c-2' })
  assert.equal(notDeleted.code, 'SOURCE_NOT_CONFIRMED_DELETED')
  assert.equal(createCalls, 0)
})

test('独立原件打开：NaN/Infinity/负修订、错文档/项目、删除态与失权均拒绝且不回显正文', async () => {
  const store = new MemStore()
  const reconciler = createSessionReconciler({ store, native: { inspect: async () => sAvailable() } })
  for (const expectedRevision of [NaN, Infinity, -Infinity, -1, 1.5]) {
    const result = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1', expectedRevision })
    assert.equal(result.ok, false, `expectedRevision=${String(expectedRevision)}`)
    if (!result.ok) assert.equal(result.code, 'VERSION_MISMATCH')
  }
  const wrongDoc = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1', expectedDocumentId: 'doc-other' })
  assert.equal(wrongDoc.ok, false)
  if (!wrongDoc.ok) assert.equal(wrongDoc.code, 'DOCUMENT_MISMATCH')
  const wrongProject = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1', expectedProjectId: null })
  assert.equal(wrongProject.ok, false)
  if (!wrongProject.ok) assert.equal(wrongProject.code, 'PROJECT_MISMATCH')
  const wrongSpace = await reconciler.openIndependentOriginal({ spaceId: 'space-b', versionId: 'ver-1' })
  assert.equal(wrongSpace.ok, false)
  if (!wrongSpace.ok) assert.equal(wrongSpace.code, 'SPACE_MISMATCH')
  const missing = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-other' })
  assert.equal(missing.ok, false)
  if (!missing.ok) assert.equal(missing.code, 'ORIGINAL_NOT_FOUND')
  store.access = { allowed: false, reason: 'WORK_ACCESS_DENIED' }
  const denied = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1' })
  assert.equal(denied.ok, false)
  if (!denied.ok) assert.equal(denied.code, 'WORK_ACCESS_DENIED')
  assert.equal(JSON.stringify(denied).includes('独立原件正文'), false)
  store.access = { allowed: true, mode: 'read' }
  const opened = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1', expectedRevision: 1, expectedDocumentId: 'doc-a', expectedProjectId: 'proj-a' })
  assert.equal(opened.ok, true)
  if (opened.ok) {
    assert.equal((opened.original.content as any).text, '独立原件正文')
    assert.equal(opened.original.versionId, 'ver-1')
    assert.equal(opened.original.source.marker, 'source:ses-1')
  }
  store.version.status = 'deleted'
  const removed = await reconciler.openIndependentOriginal({ spaceId: S_SPACE, versionId: 'ver-1' })
  assert.equal(removed.ok, false)
  if (!removed.ok) assert.equal(removed.code, 'ORIGINAL_REMOVED')
})
