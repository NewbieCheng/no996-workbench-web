import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ARCHIVE_PROFILE_POLICY_FORMAT,
  ARCHIVE_PROFILE_POLICY_VERSION,
  ARCHIVE_WRITE_POLICY,
  ArchiveProfileHost,
  ArchiveProfileRuntime,
  CANDIDATE_PURPOSE_LABELS,
  STARTER_MEMORY_SOURCE_TEXT,
  classifyExampleProvenance,
  createArchivePair,
  createArchiveProfileRuntime,
  exampleAllowedInArchive,
  normalizeArchiveRoot,
  validateArchiveIsolation,
  type ArchiveProfile,
  type ArchiveProfileRuntimeState,
  type ArchiveSwitchSettings,
  type ArchiveTicket,
  type ArchiveTurnResult,
  type ExampleProvenance,
  type KnowledgeReadRequest,
  type KnowledgeReader,
  type MemoryRecallReader,
  type MemoryRecallRequest,
  type MyBrainWriteReceipt,
  type MyBrainWriteRequest,
  type MyBrainWriter,
  type SuggestionExtractor,
} from '../../../shared/archive-profile-policy.ts'
import {
  ShareGrantRegistry,
  SharedDocumentReader,
  type SharedSourceBackend,
} from '../../../server/workbench-v2/resource-sharing.ts'

// 全部为合成夹具：北岸空间、/synthetic 下的真实与演示档案、注入的合成
// writer/reader。不读写真实数据，不启动服务或浏览器，不调用模型/记忆引擎。

const AT = '2026-12-25T16:00:00.000Z'
const PROFILES = createArchivePair('/synthetic/space-north')
const REAL = PROFILES[0]
const DEMO = PROFILES[1]
const ALL_OFF: ArchiveSwitchSettings = {
  knowledgeSearch: false,
  memoryRecall: false,
  shortSummary: false,
  memoryProposal: false,
}

/* ------------------------------ 合成夹具 ------------------------------- */

interface VaultDoc {
  archiveId: string
  myBrainId: string
  documentId: string
  title: string
  body: string
  version: number
  sourceRef: string
  provenance: ExampleProvenance
  purpose: string
}

/** 注入的合成 MyBrain writer：只接受档案自己的 root + myBrainId，并记录每次写入。 */
class SyntheticVault implements MyBrainWriter {
  readonly docs: Record<string, VaultDoc[]> = { 'profile-real': [], 'profile-demo': [] }
  readonly writes: MyBrainWriteRequest[] = []
  readonly recallCalls: MemoryRecallRequest[] = []
  private readonly profiles: readonly ArchiveProfile[]
  versionCalls = 0
  failNextCode: string | null = null

  constructor(profiles: readonly ArchiveProfile[]) {
    this.profiles = profiles
  }

  version(archiveId: string, myBrainId: string): number {
    this.versionCalls += 1
    const profile = this.profiles.find((p) => p.profileId === archiveId)
    if (!profile || profile.myBrainId !== myBrainId) return -1
    return (this.docs[archiveId] ?? []).reduce((max, doc) => Math.max(max, doc.version), 0)
  }

  async write(req: MyBrainWriteRequest): Promise<MyBrainWriteReceipt> {
    this.writes.push(req)
    const profile = this.profiles.find((p) => p.profileId === req.archiveId)
    if (!profile || profile.root !== req.root || profile.myBrainId !== req.myBrainId || profile.kind !== req.archiveKind) {
      return { ok: false, code: 'WRONG_ARCHIVE_ROOT' }
    }
    const current = this.version(req.archiveId, req.myBrainId)
    if (current !== req.expectedVersion) return { ok: false, code: 'VERSION_CONFLICT' }
    if (this.failNextCode !== null) {
      const code = this.failNextCode
      this.failNextCode = null
      return { ok: false, code }
    }
    const version = current + 1
    const documentId = `doc-${req.archiveId}-${this.writes.length}`
    this.docs[req.archiveId]!.push({
      archiveId: req.archiveId, myBrainId: req.myBrainId, documentId, title: req.title, body: req.body,
      version, sourceRef: req.sourceRef, provenance: req.provenance, purpose: req.purpose,
    })
    return { ok: true, documentId, version }
  }

  seed(archiveId: string, input: { title: string; body: string; provenance?: ExampleProvenance; sourceRef?: string }): VaultDoc {
    const profile = this.profiles.find((p) => p.profileId === archiveId)!
    const version = this.version(archiveId, profile.myBrainId) + 1
    const doc: VaultDoc = {
      archiveId, myBrainId: profile.myBrainId, documentId: `seed-${archiveId}-${version}`,
      title: input.title, body: input.body, version, sourceRef: input.sourceRef ?? 'starter',
      provenance: input.provenance ?? 'user-authored', purpose: 'memory-recall',
    }
    this.docs[archiveId]!.push(doc)
    return doc
  }

  reader(): MemoryRecallReader {
    return async (req) => {
      this.recallCalls.push(req)
      return (this.docs[req.archiveId] ?? [])
        .filter((doc) => doc.myBrainId === req.myBrainId)
        .map((doc) => ({
          archiveId: doc.archiveId, myBrainId: doc.myBrainId, documentId: doc.documentId,
          title: doc.title, text: doc.body, version: doc.version, source: doc.sourceRef, provenance: doc.provenance,
        }))
    }
  }

  snapshot(): { docs: Record<string, VaultDoc[]> } {
    return JSON.parse(JSON.stringify({ docs: this.docs })) as { docs: Record<string, VaultDoc[]> }
  }

  restore(snapshot: { docs: Record<string, VaultDoc[]> }): void {
    for (const key of Object.keys(this.docs)) this.docs[key] = []
    for (const [key, docs] of Object.entries(snapshot.docs)) this.docs[key] = JSON.parse(JSON.stringify(docs)) as VaultDoc[]
  }
}

interface KnowledgeFixture {
  registry: ShareGrantRegistry
  wrapperCalls: KnowledgeReadRequest[]
  knowledgeReader: KnowledgeReader
}

/** 知识只读 reader 接到 P4-16 的真实只读契约：先授权/范围校验，再返回摘录。 */
function makeKnowledgeFixture(): KnowledgeFixture {
  const registry = new ShareGrantRegistry({ now: () => new Date(AT) })
  const registered = registry.register({
    grantId: 'grant-cup',
    source: { spaceId: 'space-south', libraryId: 'lib-manual', documentId: 'manual-cup', version: 'v2', label: '青杯手册' },
    receiver: { spaceId: 'space-north', projectId: 'proj-cup', userIds: ['u-1', 'u-sub'] },
    allowedPurposes: ['work-reference'],
    allowedFields: [{ fieldId: 'lid-wash', label: '杯盖清洗' }],
    effectiveFrom: '2026-12-01T00:00:00.000Z',
    expiresAt: '2027-01-01T00:00:00.000Z',
    issuedBy: 'synthetic-source',
  })
  assert.equal(registered.ok, true)
  const backend: SharedSourceBackend = {
    async probe(scope) {
      return { reachable: true, spaceId: 'space-south', libraryId: scope.libraryId, documentId: scope.documentId, version: scope.version }
    },
    async search(request) {
      if (!request.query.includes('杯盖') || !request.scope.allowedFieldIds.includes('lid-wash')) return []
      return [{ fieldId: 'lid-wash', text: '杯盖可拆洗，用温水冲洗。', score: 1 }]
    },
    async readFields(scope, fieldIds) {
      if (!fieldIds.includes('lid-wash') || !scope.allowedFieldIds.includes('lid-wash')) return []
      return [{ fieldId: 'lid-wash', text: '杯盖可拆洗，用温水冲洗。' }]
    },
  }
  const reader = new SharedDocumentReader(registry, backend, { now: () => new Date(AT) })
  const wrapperCalls: KnowledgeReadRequest[] = []
  const knowledgeReader: KnowledgeReader = async (req) => {
    wrapperCalls.push(req)
    // 当前档案/库先与授权范围核对；演示档案的 lib-demo 无权读取真实库。
    if (req.archiveId !== REAL.profileId || req.libraryId !== REAL.libraryId) return { ok: false, code: 'LIBRARY_NOT_AUTHORIZED' }
    const result = await reader.read(
      { verified: true, spaceId: 'space-north', userId: req.userId, projectId: 'proj-cup', sessionId: req.sessionId },
      { grantId: 'grant-cup', targetProjectId: 'proj-cup', purpose: 'work-reference', query: req.query },
      'chat-panel',
    )
    if (!result.ok) return { ok: false, code: result.code }
    return {
      ok: true, archiveId: req.archiveId, libraryId: req.libraryId,
      excerpts: result.excerpts.map((e) => ({
        id: `${e.fieldId}@${result.version}`, title: e.label, text: e.excerpt,
        version: result.version, source: `share:${result.grantId}:${e.fieldId}`,
      })),
    }
  }
  return { registry, wrapperCalls, knowledgeReader }
}

const PREFERENCE_EXTRACTOR: SuggestionExtractor = ({ userText }) =>
  userText.includes('偏好短句')
    ? [{ key: 'short-sentences', sourceKind: 'assistant-proposal', title: '回复开头用短句', body: '建议正文-未批准标记', sourceRef: 'assistant:short-sentences' }]
    : []

const DEMO_SEED_EXTRACTOR: SuggestionExtractor = ({ userText }) =>
  userText.includes('偏好短句')
    ? [{ key: 'demo-activity-copy', sourceKind: 'demo-seed', title: '活动文案不要太夸张', body: '演示建议正文-演示标记', sourceRef: 'demo-seed:activity-copy' }]
    : []

function makeRuntime(options: {
  vault: SyntheticVault
  knowledge?: KnowledgeFixture
  extractor?: SuggestionExtractor
  permission?: (input: { archiveId: string; userId: string }) => boolean
  state?: ArchiveProfileRuntimeState
  switches?: Partial<ArchiveSwitchSettings>
}): ArchiveProfileRuntime {
  return createArchiveProfileRuntime({
    profiles: PROFILES,
    writer: options.vault,
    knowledgeReader: options.knowledge?.knowledgeReader,
    memoryReader: options.vault.reader(),
    suggestionExtractor: options.extractor ?? PREFERENCE_EXTRACTOR,
    permission: options.permission ? (input) => options.permission!(input) : undefined,
    now: () => AT,
    state: options.state,
    switches: options.switches,
  })
}

const QUESTION = { userText: '杯盖能拆洗吗？偏好短句', query: '杯盖 偏好短句', userId: 'u-1' }

/* ------------------------------ 1. 档案隔离 ----------------------------- */

test('档案隔离：真实/演示各自独立 root、档案、库、MyBrain、索引、绑定与会话', () => {
  const validation = validateArchiveIsolation(PROFILES)
  assert.equal(validation.ok, true)
  for (const field of ['profileId', 'root', 'libraryId', 'myBrainId', 'indexId', 'sessionId'] as const) {
    assert.notEqual(REAL[field], DEMO[field], `${field} 必须独立`)
  }
  assert.deepEqual([...REAL.bindings], ['project:north-cup', 'persona:founder'])
  assert.deepEqual([...DEMO.bindings], ['project:demo-cup', 'persona:demo-founder'])
  assert.equal(normalizeArchiveRoot('C:\\Work\\Real\\'), 'c:/work/real')

  const sharedRoot = [{ ...REAL }, { ...DEMO, root: `${REAL.root}/` }]
  assert.equal(validateArchiveIsolation(sharedRoot).ok, false)
  const nestedRoot = [{ ...REAL }, { ...DEMO, root: `${REAL.root}/demo` }]
  assert.ok(validateArchiveIsolation(nestedRoot).issues.some((issue) => issue.field === 'root'))
  for (const field of ['libraryId', 'myBrainId', 'indexId', 'sessionId', 'profileId'] as const) {
    const shared = [{ ...REAL }, { ...DEMO, [field]: REAL[field] }]
    assert.equal(validateArchiveIsolation(shared).ok, false, `共用 ${field} 必须被拒绝`)
  }
  const sharedBinding = [{ ...REAL }, { ...DEMO, bindings: ['project:north-cup'] }]
  assert.ok(validateArchiveIsolation(sharedBinding).issues.some((issue) => issue.field === 'bindings'))
  assert.throws(() => new ArchiveProfileHost(nestedRoot as ArchiveProfile[]), /ARCHIVE_ISOLATION_INVALID/)
  assert.equal(ARCHIVE_WRITE_POLICY.demo.autoMerge, false)
  assert.equal(ARCHIVE_WRITE_POLICY.demo.autoDelete, false)
  assert.equal(ARCHIVE_WRITE_POLICY.demo.autoMigrate, false)
})

test('档案切换：核实当前档案与代次、停用旧上下文，迟到结果只回原档案核对', () => {
  const host = new ArchiveProfileHost(PROFILES)
  const old = host.capture()
  assert.equal(old.generation, 0)
  assert.equal(host.isCurrent(old), true)
  const stale = host.switchTo(DEMO.profileId, { archiveId: REAL.profileId, generation: 5 })
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'STALE_ARCHIVE_CONTEXT')
  assert.equal(host.current().archiveId, REAL.profileId)

  const switched = host.switchTo(DEMO.profileId, { archiveId: REAL.profileId, generation: 0 })
  assert.equal(switched.ok, true)
  if (switched.ok) {
    assert.equal(switched.context.generation, 1)
    assert.equal(switched.context.archiveId, DEMO.profileId)
    assert.deepEqual([...switched.deactivated], [REAL.profileId])
  }
  assert.equal(host.isCurrent(old), false)
  const late = host.routeLateResult(old)
  assert.equal(late.destination, 'origin-archive')
  assert.equal(late.requiresOriginRecheck, true)
  assert.equal(late.canWriteCurrentPage, false)
  assert.equal(late.code, 'CROSS_ARCHIVE_LATE_RESULT')
  assert.equal(late.originArchiveId, REAL.profileId)
  assert.equal(late.currentArchiveId, DEMO.profileId)

  const current = host.capture()
  assert.equal(host.isCurrent(current), true)
  assert.equal(host.routeLateResult(current).destination, 'current-page')
  // 同一档案切回也递增代次，旧票据仍只能回原档案复核。
  assert.equal(host.switchTo(REAL.profileId, { archiveId: DEMO.profileId, generation: 1 }).ok, true)
  assert.equal(host.isCurrent(old), false)
  assert.equal(host.isCurrent(current), false)
  assert.equal(host.routeLateResult(old).code, 'STALE_ARCHIVE_GENERATION')
  assert.equal(host.routeLateResult(current).code, 'CROSS_ARCHIVE_LATE_RESULT')
  assert.equal(host.routeLateResult(current).canWriteCurrentPage, false)
})

/* ----------------------------- 2. 示例来源分类 --------------------------- */

test('示例来源按明确 provenance 分类，不凭标题或正文猜归属', () => {
  const starterMemory = {
    title: '演示示例：被人改过的标题', body: '演示示例：正文里也写着演示',
    authority: 'imported', tags: ['初始记忆', '可编辑'],
    sources: [{ kind: 'import', text: STARTER_MEMORY_SOURCE_TEXT }],
  }
  assert.equal(classifyExampleProvenance(starterMemory), 'formal-starter-memory')
  assert.equal(exampleAllowedInArchive('formal-starter-memory', 'real'), true)
  assert.equal(exampleAllowedInArchive('formal-starter-memory', 'demo'), false)

  const starterKnowledge = {
    title: '普通标题', authority: 'imported',
    seed: { source: 'knowledge-starter-examples', version: '1.0.0', itemKey: 'project:青杯' },
  }
  assert.equal(classifyExampleProvenance(starterKnowledge), 'formal-starter-knowledge')
  assert.equal(exampleAllowedInArchive('formal-starter-knowledge', 'real'), true)
  assert.equal(exampleAllowedInArchive('formal-starter-knowledge', 'demo'), false)
  assert.equal(classifyExampleProvenance({ ...starterKnowledge, seed: { source: 'knowledge-starter-examples', version: '', itemKey: 'x' } }), 'user-authored')

  const demoProposal = {
    title: '正式偏好（改标题仍不能洗白）', body: '写活动邀请先讲收获', authority: 'ai_proposed',
    tags: ['演示示例', 'writing-preference'], sourceText: '演示示例：活动邀请文案不要太夸张，先说参加者能学到什么。',
    rationale: '演示示例：用于展示“等待我确认”流程的示例建议。',
  }
  assert.equal(classifyExampleProvenance(demoProposal), 'demo-proposal')
  assert.equal(exampleAllowedInArchive('demo-proposal', 'demo'), true)
  assert.equal(exampleAllowedInArchive('demo-proposal', 'real'), false)

  // 只有标题/正文模仿演示样例，没有来源标记：仍是用户内容，不能当演示样例，也不能跨档案。
  const userLookalike = { archiveId: REAL.profileId, title: '演示示例：活动文案不要太夸张', body: '演示示例：……' }
  assert.equal(classifyExampleProvenance(userLookalike), 'user-authored')
  assert.equal(exampleAllowedInArchive('user-authored', 'real', REAL.profileId, REAL.profileId), true)
  assert.equal(exampleAllowedInArchive('user-authored', 'demo', REAL.profileId, DEMO.profileId), false)
  assert.equal(classifyExampleProvenance({ ...demoProposal, tags: ['writing-preference'] }), 'user-authored')
  assert.equal(classifyExampleProvenance(null), 'unknown')
  assert.equal(exampleAllowedInArchive('unknown', 'real'), false)
  assert.equal(classifyExampleProvenance({ provenance: 'user-authored', tags: ['演示示例'], authority: 'ai_proposed', sourceText: '演示示例：x', rationale: '演示示例：y' }), 'user-authored')
})

/* --------------------------- 3. 四开关逐项核对 -------------------------- */

const SWITCH_CASES: readonly { name: string; switches: ArchiveSwitchSettings }[] = [
  { name: '四开关全关', switches: ALL_OFF },
  { name: '只开知识检索', switches: { ...ALL_OFF, knowledgeSearch: true } },
  { name: '只开记忆召回', switches: { ...ALL_OFF, memoryRecall: true } },
  { name: '只开短摘要', switches: { ...ALL_OFF, shortSummary: true } },
  { name: '只开记忆建议', switches: { ...ALL_OFF, memoryProposal: true } },
  { name: '四开关全开', switches: { knowledgeSearch: true, memoryRecall: true, shortSummary: true, memoryProposal: true } },
]

for (const testCase of SWITCH_CASES) {
  test(`四开关逐项核对：${testCase.name}`, async () => {
    const vault = new SyntheticVault(PROFILES)
    vault.seed(REAL.profileId, { title: '回答口径', body: '先给结论，再补充理由。', provenance: 'formal-starter-memory', sourceRef: 'starter-mem-1' })
    const knowledge = makeKnowledgeFixture()
    const runtime = makeRuntime({ vault, knowledge, switches: { shortSummary: true } })
    assert.equal(runtime.recordShortNote({ text: '本会话短期摘要：偏好短句，少用长句。' }).ok, true)
    runtime.setSwitches(testCase.switches)

    const result = await runtime.runTurn(QUESTION)
    const kOn = testCase.switches.knowledgeSearch
    const mOn = testCase.switches.memoryRecall
    const sOn = testCase.switches.shortSummary
    const pOn = testCase.switches.memoryProposal

    assert.equal(result.ok, true)
    assert.equal(result.trace.knowledgeSearch.switchOn, kOn)
    assert.equal(result.trace.knowledgeSearch.called, kOn)
    assert.equal(result.trace.knowledgeSearch.count, kOn ? 1 : 0)
    assert.equal(knowledge.wrapperCalls.length, kOn ? 1 : 0)
    assert.equal(result.trace.memoryRecall.switchOn, mOn)
    assert.equal(result.trace.memoryRecall.called, mOn)
    assert.equal(result.trace.memoryRecall.count, mOn ? 1 : 0)
    assert.equal(vault.recallCalls.length, mOn ? 1 : 0)
    assert.equal(result.trace.shortSummary.switchOn, sOn)
    assert.equal(result.trace.shortSummary.count, sOn ? 1 : 0)
    assert.equal(result.trace.memoryProposal.switchOn, pOn)
    assert.equal(result.trace.memoryProposal.called, pOn)
    assert.equal(result.trace.memoryProposal.count, pOn ? 1 : 0)

    assert.equal(result.block.includes('杯盖可拆洗'), kOn, '注入内容-知识')
    assert.equal(result.block.includes('先给结论'), mOn, '注入内容-记忆')
    assert.equal(result.block.includes('本会话短期摘要'), sOn, '注入内容-短摘要')
    assert.equal(result.block.includes('未批准标记'), false, '建议正文不得进入注入块')
    assert.deepEqual(result.injected.map((c) => c.kind), [
      ...(kOn ? ['knowledge'] : []), ...(mOn ? ['memory'] : []), ...(sOn ? ['short-note'] : []),
    ])

    if (pOn) {
      assert.equal(result.proposals.length, 1)
      assert.equal(result.proposals[0]!.purpose, 'memory-proposal')
      assert.equal(result.proposals[0]!.disclosure.includes('记忆建议'), true)
      assert.equal(result.proposals[0]!.disclosure.includes('真实档案(profile-real)'), true)
      assert.equal(result.proposals[0]!.disclosure.includes('来源=proposal:assistant-proposal'), true)
    } else {
      assert.equal(result.proposals.length, 0)
      assert.equal(result.trace.memoryProposal.reason, 'SWITCH_OFF')
    }
    // 未批准的建议和任何注入都不会写入 MyBrain；正式库记录保持只有初始一条。
    assert.equal(vault.writes.length, 0)
    assert.equal(vault.docs[REAL.profileId]!.length, 1)
    for (const candidate of result.injected) {
      assert.equal(candidate.archiveId, REAL.profileId)
      assert.equal(candidate.archiveKind, 'real')
      assert.equal(candidate.disclosure.includes('档案=真实档案(profile-real)'), true)
      assert.equal(candidate.disclosure.includes('用途=' + CANDIDATE_PURPOSE_LABELS[candidate.purpose]), true)
      assert.equal(candidate.disclosure.includes('来源='), true)
    }
    if (kOn) assert.match(result.injected[0]!.source, /^knowledge:lib-real\/share:grant-cup:lid-wash@v2$/)
  })
}

test('正例：关记忆、开知识，新会话可引手册；拒绝建议后正式记忆无新增', async () => {
  const vault = new SyntheticVault(PROFILES)
  vault.seed(REAL.profileId, { title: '回答口径', body: '先给结论，再补充理由。', provenance: 'formal-starter-memory' })
  const knowledge = makeKnowledgeFixture()
  const runtime = makeRuntime({
    vault, knowledge,
    switches: { knowledgeSearch: true, memoryRecall: false, shortSummary: false, memoryProposal: true },
  })
  const result = await runtime.runTurn({ userText: '杯盖能拆洗吗？偏好短句', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(result.ok, true)
  assert.equal(result.block.includes('杯盖可拆洗'), true)
  assert.equal(result.block.includes('先给结论'), false)
  assert.equal(vault.recallCalls.length, 0)
  assert.equal(result.proposals.length, 1)
  const before = vault.docs[REAL.profileId]!.length
  const rejected = await runtime.decideSuggestion({ suggestionId: result.proposals[0]!.id, decision: 'reject', userId: 'u-1' })
  assert.equal(rejected.ok, true)
  if (rejected.ok) assert.equal(rejected.decision, 'rejected')
  assert.equal(vault.writes.length, 0)
  assert.equal(vault.docs[REAL.profileId]!.length, before)
  const again = await runtime.runTurn({ userText: '杯盖能拆洗吗？偏好短句', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(again.proposals.length, 0, '已拒绝建议不得复活')
  assert.ok(again.skipped.includes('proposal:already-decided'))
  assert.equal(vault.writes.length, 0)
})

/* ------------------------ 4. 知识先按 P4-16 校验 ------------------------- */

test('知识检索先按 P4-16 授权/范围校验；撤销后新会话不显示知识命中', async () => {
  const vault = new SyntheticVault(PROFILES)
  const knowledge = makeKnowledgeFixture()
  const runtime = makeRuntime({
    vault, knowledge,
    switches: { knowledgeSearch: true, memoryRecall: false, shortSummary: false, memoryProposal: false },
  })
  const first = await runtime.runTurn({ userText: '杯盖能拆洗吗？', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(first.trace.knowledgeSearch.count, 1)
  assert.equal(first.injected[0]!.source.includes('share:grant-cup:lid-wash@v2'), true)
  assert.equal(first.injected[0]!.disclosure.includes('档案=真实档案(profile-real)'), true)

  const revoked = knowledge.registry.revoke('grant-cup', { actor: 'synthetic-source', reason: '合成撤权' })
  assert.equal(revoked.ok, true)
  const second = await runtime.runTurn({ userText: '杯盖能拆洗吗？', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(second.trace.knowledgeSearch.count, 0)
  assert.equal(second.trace.knowledgeSearch.reason, 'GRANT_REVOKED')
  assert.equal(second.block.includes('杯盖可拆洗'), false)
  assert.equal(second.injected.length, 0)

  // 错误档案/库的回显即使 reader 声称成功也不能注入。
  const leaky = makeRuntime({
    vault,
    knowledge: {
      wrapperCalls: [],
      knowledgeReader: async () => ({
        ok: true, archiveId: DEMO.profileId, libraryId: DEMO.libraryId,
        excerpts: [{ id: 'leak', title: '跨档案知识', text: '不应注入的跨档案内容', version: 'v1' }],
      }),
      registry: knowledge.registry,
    },
    switches: { knowledgeSearch: true, memoryRecall: false, shortSummary: false, memoryProposal: false },
  })
  const mismatched = await leaky.runTurn({ userText: '杯盖能拆洗吗？', query: '杯盖', userId: 'u-1' })
  assert.equal(mismatched.trace.knowledgeSearch.reason, 'KNOWLEDGE_SCOPE_MISMATCH')
  assert.equal(mismatched.injected.length, 0)
})

test('演示档案不能用真实库的授权；切回真实档案后知识检索恢复且不携带演示内容', async () => {
  const vault = new SyntheticVault(PROFILES)
  const knowledge = makeKnowledgeFixture()
  const runtime = makeRuntime({
    vault, knowledge,
    switches: { knowledgeSearch: true, memoryRecall: false, shortSummary: false, memoryProposal: false },
  })
  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  const demo = await runtime.runTurn({ userText: '杯盖能拆洗吗？', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(demo.trace.knowledgeSearch.count, 0)
  assert.equal(demo.trace.knowledgeSearch.reason, 'LIBRARY_NOT_AUTHORIZED')
  assert.equal(demo.block.includes('杯盖可拆洗'), false)
  assert.equal(knowledge.wrapperCalls[0]!.libraryId, DEMO.libraryId)
  assert.equal(knowledge.wrapperCalls[0]!.archiveId, DEMO.profileId)

  assert.equal(runtime.switchArchive(REAL.profileId).ok, true)
  const real = await runtime.runTurn({ userText: '杯盖能拆洗吗？', query: '杯盖能拆洗吗？', userId: 'u-1' })
  assert.equal(real.trace.knowledgeSearch.count, 1)
  assert.equal(real.block.includes('杯盖可拆洗'), true)
  assert.equal(real.block.includes('lib-demo'), false)
})

/* ----------------------- 5. 子成员与短摘要边界 -------------------------- */

test('子成员仅获授权摘录，不复制主管混合历史，也不能生成建议', async () => {
  const vault = new SyntheticVault(PROFILES)
  vault.seed(REAL.profileId, { title: '主管混合历史', body: '主管与客户 A 的混合历史-不得复制', provenance: 'user-authored' })
  const knowledge = makeKnowledgeFixture()
  const runtime = makeRuntime({
    vault, knowledge,
    switches: { knowledgeSearch: true, memoryRecall: true, shortSummary: true, memoryProposal: true },
  })
  assert.equal(runtime.recordShortNote({ text: '主管本会话私有摘要-不得复制', audience: 'session' }).ok, true)
  assert.equal(runtime.recordShortNote({ text: '给子成员的授权摘录：只写青杯杯盖', audience: 'u-sub' }).ok, true)

  const sub = await runtime.runTurn({ userText: '帮我写杯盖文案，偏好短句', query: '杯盖', userId: 'u-sub', role: 'submember' })
  assert.equal(sub.ok, true)
  assert.equal(sub.trace.knowledgeSearch.called, true)
  assert.equal(knowledge.wrapperCalls.at(-1)!.role, 'submember')
  assert.equal(sub.trace.knowledgeSearch.count, 1)
  assert.equal(sub.trace.memoryRecall.called, false)
  assert.equal(sub.trace.memoryRecall.reason, 'SUBMEMBER_NO_MEMORY_RECALL')
  assert.equal(vault.recallCalls.length, 0, '子成员不得触发主管记忆召回')
  assert.equal(sub.trace.memoryProposal.called, false)
  assert.equal(sub.trace.memoryProposal.reason, 'SUBMEMBER_NO_PROPOSALS')
  assert.equal(sub.block.includes('主管混合历史'), false)
  assert.equal(sub.block.includes('主管本会话私有摘要'), false)
  assert.equal(sub.block.includes('给子成员的授权摘录'), true)
  assert.equal(sub.proposals.length, 0)

  const lead = await runtime.runTurn({ userText: '整理本会话，偏好短句', query: '杯盖', userId: 'u-1', role: 'lead' })
  assert.equal(lead.trace.memoryRecall.called, true)
  assert.equal(lead.trace.memoryRecall.count, 1)
  assert.equal(lead.block.includes('主管混合历史'), true)
  assert.equal(lead.block.includes('主管本会话私有摘要'), true)
  assert.equal(lead.trace.memoryProposal.count, 1)
})

test('短摘要不等于记忆建议：各自独立开关，短摘要从不落正式库', async () => {
  const vault = new SyntheticVault(PROFILES)
  const runtime = makeRuntime({
    vault,
    switches: { knowledgeSearch: false, memoryRecall: false, shortSummary: true, memoryProposal: false },
  })
  assert.equal(runtime.recordShortNote({ text: '短摘要：偏好短句。' }).ok, true)
  const noteOnly = await runtime.runTurn({ userText: '杯盖文案', query: '杯盖', userId: 'u-1' })
  assert.equal(noteOnly.trace.shortSummary.count, 1)
  assert.equal(noteOnly.trace.memoryProposal.called, false)
  assert.equal(noteOnly.proposals.length, 0)
  assert.equal(noteOnly.block.includes('短摘要：偏好短句。'), true)
  assert.equal(vault.writes.length, 0)

  runtime.setSwitches({ shortSummary: false, memoryProposal: true })
  const proposalOnly = await runtime.runTurn({ userText: '偏好短句', query: '杯盖', userId: 'u-1' })
  assert.equal(proposalOnly.trace.shortSummary.count, 0)
  assert.equal(proposalOnly.block.includes('短摘要：偏好短句。'), false)
  assert.equal(proposalOnly.trace.memoryProposal.called, true)
  assert.equal(proposalOnly.proposals.length, 1)
  assert.equal(vault.writes.length, 0, '未批准建议不得落库')
  assert.equal(vault.docs[REAL.profileId]!.length, 0)
  assert.equal(runtime.recordShortNote({ text: '关闭时不应记录' }).ok, false)
})

/* ------------------------ 6. 建议审批与写入边界 ------------------------- */

test('接受前复核目标档案、MyBrain 版本与写权限；正式写入只经注入 writer', async () => {
  const vault = new SyntheticVault(PROFILES)
  vault.seed(REAL.profileId, { title: '回答口径', body: '先给结论，再补充理由。', provenance: 'formal-starter-memory' })
  let permitted = true
  const runtime = makeRuntime({
    vault,
    permission: () => permitted,
    switches: { knowledgeSearch: false, memoryRecall: false, shortSummary: false, memoryProposal: true },
  })
  const turn = await runtime.runTurn({ userText: '偏好短句', userId: 'u-1' })
  const ticket = turn.ticket as ArchiveTicket
  const proposal = turn.proposals[0]!
  assert.equal(proposal.text, '建议正文-未批准标记')
  assert.equal(vault.writes.length, 0)
  assert.equal(vault.docs[REAL.profileId]!.length, 1)

  // 版本冲突：不写入，建议保持待确认。
  const conflict = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 0, userId: 'u-1' })
  assert.equal(conflict.ok, false)
  if (!conflict.ok) assert.equal(conflict.code, 'VERSION_CONFLICT')
  assert.equal(vault.writes.length, 0)
  assert.equal(runtime.listProposals()[0]!.status, 'pending')

  // 失权：不写入，且结果不回显建议原文。
  permitted = false
  const denied = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 1, userId: 'u-1' })
  assert.equal(denied.ok, false)
  if (!denied.ok) assert.equal(denied.code, 'WRITE_PERMISSION_DENIED')
  const deniedJson = JSON.stringify(denied)
  assert.equal(deniedJson.includes('回复开头用短句'), false)
  assert.equal(deniedJson.includes('未批准标记'), false)
  assert.equal(vault.writes.length, 0)
  assert.equal(runtime.listProposals()[0]!.status, 'pending')

  // 失权后原档案读取也不回显该未批准建议的原文（它从未进入 MyBrain）。
  const recallAfterDenied = await runtime.runTurn({ userText: '短句', userId: 'u-1' })
  assert.equal(recallAfterDenied.block.includes('未批准标记'), false)
  assert.equal(vault.writes.length, 0)

  permitted = true
  const accepted = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 1, userId: 'u-1' })
  assert.equal(accepted.ok, true)
  if (accepted.ok && accepted.decision === 'accepted') {
    assert.equal(accepted.archiveId, REAL.profileId)
    assert.equal(accepted.version, 2)
    assert.equal(accepted.documentId, vault.docs[REAL.profileId]!.at(-1)!.documentId)
  } else {
    assert.fail('应当接受成功')
  }
  assert.equal(vault.writes.length, 1)
  const write = vault.writes[0]!
  assert.equal(write.purpose, 'memory-proposal-accepted')
  assert.equal(write.archiveId, REAL.profileId)
  assert.equal(write.root, REAL.root)
  assert.equal(write.myBrainId, REAL.myBrainId)
  assert.equal(write.provenance, 'user-authored')
  assert.equal(vault.docs[REAL.profileId]!.at(-1)!.body, '建议正文-未批准标记')

  const duplicate = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 2, userId: 'u-1' })
  assert.equal(duplicate.ok, false)
  if (!duplicate.ok) assert.equal(duplicate.code, 'ALREADY_DECIDED')
  assert.equal(vault.writes.length, 1, '重复接受只写一次')

  // writer 失败：建议保持待确认，不谎报成功。
  const second = await runtime.runTurn({ userText: '偏好短句', userId: 'u-1' })
  assert.equal(second.proposals.length, 0, '已接受的同键建议不重复生成')
})

test('writer 写入失败保持待确认；旧代次票据不能写入', async () => {
  const vault = new SyntheticVault(PROFILES)
  const runtime = makeRuntime({ vault, switches: { ...ALL_OFF, memoryProposal: true } })
  const turn = await runtime.runTurn({ userText: '偏好短句', userId: 'u-1' })
  const ticket = turn.ticket as ArchiveTicket
  const proposal = turn.proposals[0]!
  vault.failNextCode = 'STORAGE_DOWN'
  const failed = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 0, userId: 'u-1' })
  assert.equal(failed.ok, false)
  if (!failed.ok) assert.equal(failed.code, 'STORAGE_DOWN')
  assert.equal(JSON.stringify(failed).includes('未批准标记'), false)
  assert.equal(runtime.listProposals()[0]!.status, 'pending')
  assert.equal(vault.docs[REAL.profileId]!.length, 0)

  // 切换离开再切回：代次变化，旧票据必须重新核对。
  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  assert.equal(runtime.switchArchive(REAL.profileId).ok, true)
  const stale = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket, expectedVersion: 0, userId: 'u-1' })
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'STALE_ARCHIVE_CONTEXT')
  assert.equal(vault.writes.length, 1, '仅失败的写入尝试，无成功落库')
  assert.equal(runtime.listProposals()[0]!.status, 'pending')

  const freshTicket = runtime.ticket()
  const accepted = await runtime.decideSuggestion({ suggestionId: proposal.id, decision: 'accept', ticket: freshTicket, expectedVersion: 0, userId: 'u-1' })
  assert.equal(accepted.ok, true)
  assert.equal(vault.docs[REAL.profileId]!.length, 1)
})

test('跨档案迟到结果不写当前页：演示档案接受只写演示根，正式档案看不到', async () => {
  const vault = new SyntheticVault(PROFILES)
  vault.seed(REAL.profileId, { title: '回答口径', body: '先给结论，再补充理由。', provenance: 'formal-starter-memory' })
  vault.seed(DEMO.profileId, { title: '演示人设', body: '演示人设正文：演示样例。', provenance: 'demo-proposal', sourceRef: 'demo-seed:persona' })
  const realBefore = vault.docs[REAL.profileId]!.length
  const runtime = makeRuntime({ vault, extractor: DEMO_SEED_EXTRACTOR, switches: { ...ALL_OFF, memoryRecall: true, memoryProposal: true } })

  // 真实档案里即便提取器吐出演示种子，也不得生成演示建议。
  const realTurn = await runtime.runTurn({ userText: '偏好短句', query: '短句', userId: 'u-1' })
  assert.equal(realTurn.proposals.length, 0)
  assert.ok(realTurn.skipped.includes('proposal:provenance-not-allowed'))
  assert.equal(realTurn.block.includes('演示人设正文'), false)

  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  const demoTurn = await runtime.runTurn({ userText: '偏好短句', query: '短句', userId: 'u-1' })
  assert.equal(demoTurn.ok, true)
  assert.equal(demoTurn.proposals.length, 1)
  assert.equal(demoTurn.proposals[0]!.archiveId, DEMO.profileId)
  assert.equal(demoTurn.proposals[0]!.disclosure.includes('档案=演示档案(profile-demo)'), true)
  assert.equal(demoTurn.block.includes('演示人设正文'), true)
  assert.equal(demoTurn.block.includes('先给结论'), false)
  const demoTicket = demoTurn.ticket as ArchiveTicket
  const demoProposalId = demoTurn.proposals[0]!.id

  assert.equal(runtime.switchArchive(REAL.profileId).ok, true)
  const late = await runtime.decideSuggestion({ suggestionId: demoProposalId, decision: 'accept', ticket: demoTicket, expectedVersion: 1, userId: 'u-1' })
  assert.equal(late.ok, false)
  if (!late.ok) assert.equal(late.code, 'ARCHIVE_NOT_CURRENT')
  assert.equal(JSON.stringify(late).includes('演示建议正文'), false)
  assert.equal(vault.writes.length, 0)
  assert.equal(vault.docs[REAL.profileId]!.length, realBefore)

  // 回到原档案，用新票据复核版本后接受：只写演示根。
  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  const demoAccepted = await runtime.decideSuggestion({
    suggestionId: demoProposalId, decision: 'accept', ticket: runtime.ticket(), expectedVersion: 1, userId: 'u-1',
  })
  assert.equal(demoAccepted.ok, true)
  assert.equal(vault.writes.length, 1)
  const write = vault.writes[0]!
  assert.equal(write.archiveId, DEMO.profileId)
  assert.equal(write.root, DEMO.root)
  assert.equal(write.myBrainId, DEMO.myBrainId)
  assert.equal(write.provenance, 'demo-proposal')
  assert.equal(vault.docs[DEMO.profileId]!.at(-1)!.body, '演示建议正文-演示标记')
  assert.equal(vault.docs[REAL.profileId]!.length, realBefore, '演示写入不得进入真实根')

  assert.equal(runtime.switchArchive(REAL.profileId).ok, true)
  const realAfter = await runtime.runTurn({ userText: '演示建议', query: '演示建议', userId: 'u-1' })
  assert.equal(realAfter.block.includes('演示建议正文'), false)
  assert.equal(realAfter.injected.some((c) => c.archiveKind === 'demo'), false)
  assert.equal(realAfter.block.includes('先给结论'), true)
  assert.equal(vault.docs[REAL.profileId]!.length, realBefore)
})

/* ------------------------- 7. 重启后的隔离与状态 ------------------------ */

test('切换档案并重启后隔离仍成立：代次、建议、短摘要与写入记录各自归位', async () => {
  const vault = new SyntheticVault(PROFILES)
  vault.seed(REAL.profileId, { title: '真实口径', body: '真实档案记忆：先给结论。', provenance: 'formal-starter-memory' })
  const runtime = makeRuntime({ vault, extractor: DEMO_SEED_EXTRACTOR, switches: { ...ALL_OFF, memoryRecall: true, shortSummary: true, memoryProposal: true } })
  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  assert.equal(runtime.recordShortNote({ text: '演示档案会话短摘要：演示项目青杯。' }).ok, true)
  const turn = await runtime.runTurn({ userText: '偏好短句', query: '短句', userId: 'u-1' })
  const accepted = await runtime.decideSuggestion({
    suggestionId: turn.proposals[0]!.id, decision: 'accept', ticket: runtime.ticket(), expectedVersion: 0, userId: 'u-1',
  })
  assert.equal(accepted.ok, true)
  assert.equal(vault.writes.length, 1)
  assert.equal(vault.writes[0]!.root, DEMO.root)

  const state = runtime.exportState()
  assert.equal(state.format, ARCHIVE_PROFILE_POLICY_FORMAT)
  assert.equal(state.version, ARCHIVE_PROFILE_POLICY_VERSION)
  assert.equal(state.activeArchiveId, DEMO.profileId)
  assert.equal(state.generation, 1)
  const persisted = JSON.parse(JSON.stringify(state)) as ArchiveProfileRuntimeState
  const vaultSnapshot = vault.snapshot()

  // 模拟重启：新 runtime + 从快照恢复的合成存储；仍激活演示档案。
  const restartedVault = new SyntheticVault(PROFILES)
  restartedVault.restore(vaultSnapshot)
  const restarted = makeRuntime({ vault: restartedVault, extractor: DEMO_SEED_EXTRACTOR, state: persisted })
  assert.equal(restarted.current().archiveId, DEMO.profileId)
  assert.equal(restarted.current().generation, 1)
  assert.equal(restarted.current().active, true)
  assert.deepEqual(restarted.getSwitches(), state.switches)
  assert.equal(restarted.listShortNotes(DEMO.profileId).length, 1)
  assert.equal(restarted.listShortNotes(REAL.profileId).length, 0)
  assert.equal(restarted.listProposals(DEMO.profileId)[0]!.status, 'accepted')
  assert.equal(restarted.listProposals(REAL.profileId).length, 0)

  const demoAfter = await restarted.runTurn({ userText: '演示项目', query: '演示项目', userId: 'u-1' })
  assert.equal(demoAfter.block.includes('演示建议正文-演示标记'), true, '演示档案重启后仍可读自己的已接受建议')
  assert.equal(demoAfter.block.includes('演示档案会话短摘要'), true)
  assert.equal(demoAfter.block.includes('真实档案记忆'), false)

  // 重启后切到真实档案：演示写入、短摘要、建议都不可见，也不自动合并。
  assert.equal(restarted.switchArchive(REAL.profileId).ok, true)
  assert.equal(restarted.current().generation, 2)
  const realAfter = await restarted.runTurn({ userText: '演示建议', query: '演示建议', userId: 'u-1' })
  assert.equal(realAfter.block.includes('真实档案记忆'), true)
  assert.equal(realAfter.block.includes('演示建议正文'), false)
  assert.equal(realAfter.block.includes('演示档案会话短摘要'), false)
  assert.equal(realAfter.proposals.length, 0)
  assert.equal(realAfter.injected.every((c) => c.archiveId === REAL.profileId && c.archiveKind === 'real'), true)
  assert.equal(restartedVault.docs[REAL.profileId]!.length, 1)
  assert.equal(restartedVault.writes.length, 0, '重启后的只读回合不产生新写入')

  // 重启前旧票据仍失效；新票据才能写。
  const oldTicket = turn.ticket as ArchiveTicket
  const stale = await restarted.decideSuggestion({
    suggestionId: turn.proposals[0]!.id, decision: 'accept', ticket: oldTicket, expectedVersion: 1, userId: 'u-1',
  })
  assert.equal(stale.ok, false)
  if (!stale.ok) assert.equal(stale.code, 'ALREADY_DECIDED')
  assert.equal(restartedVault.writes.length, 0)
})

test('回合前置校验：迟到票据、跨档案绑定、空输入均不触发任何 reader 或写入', async () => {
  const vault = new SyntheticVault(PROFILES)
  const knowledge = makeKnowledgeFixture()
  const runtime = makeRuntime({ vault, knowledge, switches: { knowledgeSearch: true, memoryRecall: true, shortSummary: true, memoryProposal: true } })
  const oldTicket = runtime.ticket()
  assert.equal(runtime.switchArchive(DEMO.profileId).ok, true)
  const stale = await runtime.runTurn({ ...QUESTION, ticket: oldTicket })
  assert.equal(stale.ok, false)
  assert.equal(stale.code, 'STALE_ARCHIVE_CONTEXT')
  assert.equal(stale.block, '')
  assert.equal(knowledge.wrapperCalls.length, 0)
  assert.equal(vault.recallCalls.length, 0)

  const wrongBinding = await runtime.runTurn({ ...QUESTION, bindingIds: ['project:north-cup'] })
  assert.equal(wrongBinding.ok, false)
  assert.equal(wrongBinding.code, 'BINDING_NOT_IN_ARCHIVE')
  assert.equal(knowledge.wrapperCalls.length, 0)

  const empty = await runtime.runTurn({ userText: '', query: '', userId: 'u-1' })
  assert.equal(empty.ok, false)
  assert.equal(empty.code, 'EMPTY_INPUT')
  assert.equal(vault.writes.length, 0)

  assert.equal(runtime.switchArchive(REAL.profileId).ok, true)
  const bound = await runtime.runTurn({ ...QUESTION, bindingIds: ['project:north-cup'], userId: 'u-1' })
  assert.equal(bound.ok, true)
  assert.equal(bound.trace.knowledgeSearch.count, 1)
})
