/**
 * P4-17｜档案配置、示例 provenance、候选与注入契约（model；由 archive-profile-policy facade 转出）。
 * 纯数据/纯函数，不读写存储、不调用模型；不读标题或正文猜示例归属。
 */
/* ------------------------------ 常量与类型 ------------------------------- */

export const ARCHIVE_PROFILE_POLICY_FORMAT = 'no996-archive-profile-policy' as const
export const ARCHIVE_PROFILE_POLICY_VERSION = 1 as const

export const ARCHIVE_KINDS = ['real', 'demo'] as const
export type ArchiveKind = (typeof ARCHIVE_KINDS)[number]

export const ARCHIVE_KIND_LABELS: Readonly<Record<ArchiveKind, string>> = Object.freeze({
  real: '真实档案',
  demo: '演示档案',
})

export const FEATURE_SWITCHES = ['knowledgeSearch', 'memoryRecall', 'shortSummary', 'memoryProposal'] as const
export type FeatureSwitchName = (typeof FEATURE_SWITCHES)[number]
export type ArchiveSwitchSettings = Readonly<Record<FeatureSwitchName, boolean>>

export const DEFAULT_ARCHIVE_SWITCHES: ArchiveSwitchSettings = Object.freeze({
  knowledgeSearch: true,
  memoryRecall: true,
  shortSummary: true,
  memoryProposal: true,
})

/** 与 plugins/workbench-memory/src/server/starter-memories.js 的正式初始记忆来源标记一致。 */
export const STARTER_MEMORY_SOURCE_TEXT = '不加班 AI 工作台 · 初始记忆，可直接修改或删除'
export const STARTER_MEMORY_TAG = '初始记忆'
export const STARTER_MEMORY_EDITABLE_TAG = '可编辑'
export const DEMO_EXAMPLE_TAG = '演示示例'
export const DEMO_EXAMPLE_PREFIX = '演示示例：'

export const ARCHIVE_WRITE_POLICY = Object.freeze({
  real: Object.freeze({ root: 'real-root', autoMerge: false, autoDelete: false, autoMigrate: false }),
  demo: Object.freeze({ root: 'demo-root', autoMerge: false, autoDelete: false, autoMigrate: false }),
})

export interface ArchiveProfile {
  readonly kind: ArchiveKind; readonly profileId: string; readonly root: string; readonly libraryId: string
  readonly myBrainId: string; readonly indexId: string; readonly bindings: readonly string[]; readonly sessionId: string
}
export interface ArchiveIsolationIssue { readonly field: string; readonly message: string; readonly profiles?: readonly string[] }
export interface ArchiveIsolationResult { readonly ok: boolean; readonly issues: readonly ArchiveIsolationIssue[] }

export function normalizeArchiveRoot(root: string): string {
  return String(root ?? '').trim().replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
}

export function validateArchiveIsolation(profiles: readonly ArchiveProfile[]): ArchiveIsolationResult {
  const issues: ArchiveIsolationIssue[] = []
  if (!Array.isArray(profiles) || profiles.length < 2) {
    return { ok: false, issues: [{ field: 'profiles', message: '至少需要真实档案与演示档案两份配置' }] }
  }
  const real = profiles.filter((p) => p?.kind === 'real')
  const demo = profiles.filter((p) => p?.kind === 'demo')
  if (real.length !== 1 || demo.length !== 1) {
    issues.push({ field: 'kind', message: '必须恰好各有一个真实档案与演示档案' })
  }
  for (const p of profiles) {
    if (!p || !ARCHIVE_KINDS.includes(p.kind)) {
      issues.push({ field: 'kind', message: '档案类型必须是 real 或 demo' })
      continue
    }
    for (const field of ['profileId', 'root', 'libraryId', 'myBrainId', 'indexId', 'sessionId'] as const) {
      if (typeof p[field] !== 'string' || p[field].trim().length === 0) {
        issues.push({ field, message: `档案 ${p.profileId || '?'} 缺少 ${field}`, profiles: [p.profileId] })
      }
    }
    const bindings: readonly unknown[] = Array.isArray(p.bindings) ? p.bindings : []
    if (bindings.length === 0 || bindings.some((b: unknown) => typeof b !== 'string' || !b.trim())) {
      issues.push({ field: 'bindings', message: `档案 ${p.profileId || '?'} 的绑定无效`, profiles: [p.profileId] })
    }
  }
  for (let i = 0; i < profiles.length; i += 1) {
    for (let j = i + 1; j < profiles.length; j += 1) {
      const a = profiles[i]
      const b = profiles[j]
      if (!a || !b) continue
      const pair = [a.profileId, b.profileId]
      for (const field of ['profileId', 'libraryId', 'myBrainId', 'indexId', 'sessionId'] as const) {
        if (a[field] === b[field]) {
          issues.push({ field, message: `档案 ${a.profileId} 与 ${b.profileId} 共用 ${field}`, profiles: pair })
        }
      }
      const ra = normalizeArchiveRoot(a.root)
      const rb = normalizeArchiveRoot(b.root)
      if (ra.length > 0 && ra === rb) {
        issues.push({ field: 'root', message: `档案 ${a.profileId} 与 ${b.profileId} 共用根目录`, profiles: pair })
      } else if (ra.length > 0 && rb.length > 0 && (ra.startsWith(`${rb}/`) || rb.startsWith(`${ra}/`))) {
        issues.push({ field: 'root', message: `档案 ${a.profileId} 与 ${b.profileId} 的根目录相互嵌套`, profiles: pair })
      }
      const aBindings: readonly string[] = a.bindings ?? []
      const bBindings: readonly string[] = b.bindings ?? []
      const shared = aBindings.filter((binding: string) => bBindings.includes(binding))
      if (shared.length > 0) {
        issues.push({ field: 'bindings', message: `档案 ${a.profileId} 与 ${b.profileId} 共用绑定 ${shared.join(',')}`, profiles: pair })
      }
    }
  }
  return { ok: issues.length === 0, issues }
}

/** 生成一对默认隔离的真实/演示档案配置（仅数据，不创建目录）。 */
export function createArchivePair(spaceRoot: string): readonly [ArchiveProfile, ArchiveProfile] {
  const base = String(spaceRoot ?? '').trim().replace(/\\/g, '/').replace(/\/+$/, '')
  return Object.freeze([
    Object.freeze({
      kind: 'real' as const,
      profileId: 'profile-real',
      root: `${base}/profiles/real`,
      libraryId: 'lib-real',
      myBrainId: 'mybrain-real',
      indexId: 'index-real',
      bindings: Object.freeze(['project:north-cup', 'persona:founder']),
      sessionId: 'session-real',
    }),
    Object.freeze({
      kind: 'demo' as const,
      profileId: 'profile-demo',
      root: `${base}/profiles/demo`,
      libraryId: 'lib-demo',
      myBrainId: 'mybrain-demo',
      indexId: 'index-demo',
      bindings: Object.freeze(['project:demo-cup', 'persona:demo-founder']),
      sessionId: 'session-demo',
    }),
  ])
}

/* ----------------------------- 示例来源分类 ------------------------------ */

export type ExampleProvenance = 'formal-starter-memory' | 'formal-starter-knowledge' | 'demo-proposal' | 'user-authored' | 'unknown'
export interface ExampleSeedMarker { readonly source: 'knowledge-starter-examples'; readonly version: string; readonly itemKey: string }
/** 只描述用于分类的显式来源字段；title/body 不参与判断。 */
export interface ExampleRecord {
  readonly archiveId?: string; readonly authority?: string; readonly tags?: readonly string[]
  readonly sources?: readonly { readonly kind?: string; readonly text?: string }[]
  readonly sourceText?: string; readonly rationale?: string; readonly seed?: ExampleSeedMarker; readonly provenance?: string
}

/**
 * 按明确来源标记分类：正式初始记忆（STARTER_MEMORIES）、知识库 starterExamples
 * （seed 标记）、演示建议（ensureDemoProposals 的标记字段）、用户内容。
 * 标题写成“演示示例：…”但没有来源标记的内容仍是 user-authored。
 */
export function classifyExampleProvenance(record: unknown): ExampleProvenance {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) return 'unknown'
  const r = record as ExampleRecord
  if (r.provenance === 'user-authored') return 'user-authored'
  const tags = Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string') : []
  if (
    r.authority === 'ai_proposed' &&
    tags.includes(DEMO_EXAMPLE_TAG) &&
    typeof r.sourceText === 'string' &&
    r.sourceText.startsWith(DEMO_EXAMPLE_PREFIX) &&
    typeof r.rationale === 'string' &&
    r.rationale.startsWith(DEMO_EXAMPLE_PREFIX)
  ) {
    return 'demo-proposal'
  }
  if (
    r.authority === 'imported' &&
    tags.includes(STARTER_MEMORY_TAG) &&
    tags.includes(STARTER_MEMORY_EDITABLE_TAG) &&
    Array.isArray(r.sources) &&
    r.sources.some((s) => s && s.kind === 'import' && s.text === STARTER_MEMORY_SOURCE_TEXT)
  ) {
    return 'formal-starter-memory'
  }
  const seed = r.seed
  if (
    seed &&
    typeof seed === 'object' &&
    seed.source === 'knowledge-starter-examples' &&
    typeof seed.version === 'string' &&
    seed.version.length > 0 &&
    typeof seed.itemKey === 'string' &&
    seed.itemKey.length > 0
  ) {
    return 'formal-starter-knowledge'
  }
  return 'user-authored'
}

/** 正式初始内容只属于真实档案，演示样例只属于演示档案；未知来源一律拒绝。 */
export function exampleAllowedInArchive(
  provenance: ExampleProvenance,
  archiveKind: ArchiveKind,
  recordArchiveId?: string,
  targetArchiveId?: string,
): boolean {
  switch (provenance) {
    case 'formal-starter-memory':
    case 'formal-starter-knowledge':
      return archiveKind === 'real'
    case 'demo-proposal':
      return archiveKind === 'demo'
    case 'user-authored':
      return recordArchiveId === undefined || (targetArchiveId !== undefined && recordArchiveId === targetArchiveId)
    default:
      return false
  }
}

/* --------------------------- 档案上下文与代次 ---------------------------- */

export interface ArchiveContext {
  readonly archiveId: string; readonly kind: ArchiveKind; readonly root: string; readonly libraryId: string
  readonly myBrainId: string; readonly indexId: string; readonly bindings: readonly string[]; readonly sessionId: string
  readonly generation: number; readonly active: boolean
}
export interface ArchiveTicket {
  readonly archiveId: string; readonly generation: number; readonly sessionId: string; readonly kind: ArchiveKind
  readonly root: string; readonly libraryId: string; readonly myBrainId: string; readonly indexId: string
}

export type SwitchArchiveResult =
  | { readonly ok: true; readonly context: ArchiveContext; readonly deactivated: readonly string[] }
  | { readonly ok: false; readonly code: string; readonly message: string }

export interface LateResultRoute {
  readonly destination: 'current-page' | 'origin-archive'; readonly requiresOriginRecheck: boolean
  readonly canWriteCurrentPage: boolean; readonly originArchiveId: string; readonly currentArchiveId: string; readonly code: string
}
export interface ArchiveHostState { readonly activeArchiveId: string; readonly generation: number }
export interface ArchiveHostOptions { readonly activeArchiveId?: string; readonly generation?: number }

export function contextOf(profile: ArchiveProfile, generation: number, active: boolean): ArchiveContext {
  return Object.freeze({
    archiveId: profile.profileId,
    kind: profile.kind,
    root: profile.root,
    libraryId: profile.libraryId,
    myBrainId: profile.myBrainId,
    indexId: profile.indexId,
    bindings: Object.freeze([...profile.bindings]),
    sessionId: profile.sessionId,
    generation,
    active,
  })
}


/* ------------------------- 注入接口、候选与状态 -------------------------- */

export const CANDIDATE_PURPOSES = ['knowledge-reference', 'memory-recall', 'short-term-summary', 'memory-proposal'] as const
export type CandidatePurpose = (typeof CANDIDATE_PURPOSES)[number]
export const CANDIDATE_PURPOSE_LABELS: Readonly<Record<CandidatePurpose, string>> = Object.freeze({
  'knowledge-reference': '知识引用',
  'memory-recall': '记忆召回',
  'short-term-summary': '短期摘要',
  'memory-proposal': '记忆建议',
})

export type CandidateKind = 'knowledge' | 'memory' | 'short-note' | 'suggestion'
export type CandidateSourceKind = 'knowledge' | 'mybrain' | 'short-summary' | 'proposal'

export interface ProfileCandidate {
  readonly id: string; readonly kind: CandidateKind; readonly archiveId: string; readonly archiveKind: ArchiveKind
  readonly source: string; readonly sourceKind: CandidateSourceKind; readonly purpose: CandidatePurpose
  readonly purposeLabel: string; readonly title: string; readonly text: string
  readonly version: number | string; readonly disclosure: string
}

export function formatCandidateDisclosure(c: Pick<ProfileCandidate, 'archiveId' | 'archiveKind' | 'source' | 'purpose'>): string {
  return `档案=${ARCHIVE_KIND_LABELS[c.archiveKind]}(${c.archiveId})｜来源=${c.source}｜用途=${CANDIDATE_PURPOSE_LABELS[c.purpose]}`
}

interface CandidateInput {
  readonly id: string; readonly kind: CandidateKind; readonly source: string; readonly sourceKind: CandidateSourceKind
  readonly purpose: CandidatePurpose; readonly title: string; readonly text: string; readonly version: number | string
}
export function makeCandidate(ctx: ArchiveContext, input: CandidateInput): ProfileCandidate {
  const base = {
    id: input.id, kind: input.kind, archiveId: ctx.archiveId, archiveKind: ctx.kind,
    source: input.source, sourceKind: input.sourceKind, purpose: input.purpose,
    purposeLabel: CANDIDATE_PURPOSE_LABELS[input.purpose], title: input.title, text: input.text, version: input.version,
  }
  return Object.freeze({ ...base, disclosure: formatCandidateDisclosure(base) })
}

export interface KnowledgeExcerptInput { readonly id: string; readonly title: string; readonly text: string; readonly version: string; readonly source?: string }
export interface KnowledgeReadRequest {
  readonly archiveId: string; readonly libraryId: string; readonly query: string; readonly purpose: string
  readonly userId: string; readonly projectId: string; readonly sessionId: string; readonly role: 'lead' | 'submember'
}
/** archiveId/libraryId 回显本次被校验的当前档案/库；excerpts 只含 P4-16 允许字段的摘录。 */
export interface KnowledgeReadResult {
  readonly ok: boolean; readonly code?: string; readonly archiveId?: string; readonly libraryId?: string
  readonly excerpts?: readonly KnowledgeExcerptInput[]
}
/** 注入的只读知识 reader：调用方须先用 P4-16 授权与范围校验，再返回获准摘录。 */
export type KnowledgeReader = (request: KnowledgeReadRequest) => Promise<KnowledgeReadResult>

export interface MemoryRecallRequest {
  readonly archiveId: string; readonly myBrainId: string; readonly query: string
  readonly role: 'lead' | 'submember'; readonly userId: string; readonly sessionId: string
}
export interface MemoryRecallHit {
  readonly archiveId: string; readonly myBrainId: string; readonly documentId: string; readonly title: string
  readonly text: string; readonly version: number; readonly source?: string; readonly provenance?: ExampleProvenance
}
export type MemoryRecallReader = (request: MemoryRecallRequest) => Promise<readonly MemoryRecallHit[]>

export type SuggestionSourceKind = 'demo-seed' | 'assistant-proposal' | 'user-explicit'
export interface SuggestionDraft {
  readonly key: string; readonly sourceKind: SuggestionSourceKind; readonly title: string; readonly body: string; readonly sourceRef?: string
}
export type SuggestionExtractor = (input: {
  readonly archiveId: string; readonly archiveKind: ArchiveKind; readonly userText: string
}) => readonly SuggestionDraft[]

export interface MyBrainWriteRequest {
  readonly archiveId: string; readonly archiveKind: ArchiveKind; readonly root: string; readonly myBrainId: string
  readonly suggestionId: string; readonly title: string; readonly body: string; readonly sourceRef: string
  readonly purpose: 'memory-proposal-accepted'; readonly provenance: ExampleProvenance
  readonly expectedVersion: number; readonly userId: string
}
export interface MyBrainWriteReceipt { readonly ok: boolean; readonly code?: string; readonly documentId?: string; readonly version?: number }
/** 唯一正式写入通道；实现方必须按 request.root 写入对应档案的 MyBrain。 */
export interface MyBrainWriter {
  version(archiveId: string, myBrainId: string): number | Promise<number>
  write(request: MyBrainWriteRequest): Promise<MyBrainWriteReceipt>
}

export type ArchiveWritePermission = (input: {
  readonly archiveId: string; readonly archiveKind: ArchiveKind; readonly myBrainId: string
  readonly root: string; readonly userId: string
}) => boolean | Promise<boolean>

export interface PendingSuggestion {
  readonly id: string; readonly archiveId: string; readonly archiveKind: ArchiveKind; readonly sourceKind: SuggestionSourceKind
  readonly provenance: ExampleProvenance; readonly sourceRef: string; readonly purpose: 'memory-proposal'
  readonly title: string; readonly body: string; readonly createdAt: string
  status: 'pending' | 'accepted' | 'rejected'; documentId: string | null; decidedAt: string | null
}

export interface ShortNote {
  readonly id: string; readonly archiveId: string; readonly sessionId: string; readonly text: string
  /** 'session' 表示本档案本会话；其他字符串为仅该 userId 可读的授权摘录。 */
  readonly audience: 'session' | string; readonly createdAt: string
}

export interface ArchiveProfileRuntimeState {
  readonly format: typeof ARCHIVE_PROFILE_POLICY_FORMAT; readonly version: typeof ARCHIVE_PROFILE_POLICY_VERSION
  readonly activeArchiveId: string; readonly generation: number; readonly switches: ArchiveSwitchSettings
  readonly proposals: readonly PendingSuggestion[]; readonly shortNotes: readonly ShortNote[]
}

export interface BranchTrace { readonly switchOn: boolean; readonly called: boolean; readonly count: number; readonly reason: string | null }
export interface ArchiveTurnTrace {
  readonly knowledgeSearch: BranchTrace; readonly memoryRecall: BranchTrace
  readonly shortSummary: BranchTrace; readonly memoryProposal: BranchTrace
}

export interface ArchiveTurnInput {
  readonly userText: string; readonly query?: string; readonly role?: 'lead' | 'submember'; readonly userId: string
  readonly projectId?: string; readonly purpose?: string; readonly bindingIds?: readonly string[]; readonly ticket?: ArchiveTicket
}

export interface ArchiveTurnResult {
  readonly ok: boolean; readonly code: string; readonly ticket: ArchiveTicket | null; readonly block: string
  readonly injected: readonly ProfileCandidate[]; readonly proposals: readonly ProfileCandidate[]
  readonly trace: ArchiveTurnTrace; readonly skipped: readonly string[]
}

export type SuggestionDecisionResult =
  | { readonly ok: true; readonly decision: 'accepted'; readonly suggestionId: string; readonly archiveId: string; readonly documentId: string; readonly version: number }
  | { readonly ok: true; readonly decision: 'rejected'; readonly suggestionId: string; readonly archiveId: string }
  | { readonly ok: false; readonly code: string; readonly message: string }

export interface DecideSuggestionInput {
  readonly suggestionId: string; readonly decision: 'accept' | 'reject'; readonly ticket?: ArchiveTicket
  readonly expectedVersion?: number; readonly userId: string
}
export interface RecordShortNoteInput { readonly text: string; readonly audience?: 'session' | string; readonly userId?: string }

export interface ArchiveProfileRuntimeOptions {
  readonly profiles: readonly ArchiveProfile[]; readonly writer: MyBrainWriter
  readonly knowledgeReader?: KnowledgeReader; readonly memoryReader?: MemoryRecallReader
  readonly suggestionExtractor?: SuggestionExtractor; readonly permission?: ArchiveWritePermission
  readonly now?: () => string; readonly state?: ArchiveProfileRuntimeState
  readonly activeArchiveId?: string; readonly switches?: Partial<ArchiveSwitchSettings>
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function isNonEmptyText(value: unknown, max = 4000): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

export function branch(switchOn: boolean, called = false, count = 0, reason: string | null = null): BranchTrace {
  return { switchOn, called, count, reason }
}

export function emptyTrace(switches: ArchiveSwitchSettings): ArchiveTurnTrace {
  return {
    knowledgeSearch: branch(switches.knowledgeSearch, false, 0, switches.knowledgeSearch ? null : 'SWITCH_OFF'),
    memoryRecall: branch(switches.memoryRecall, false, 0, switches.memoryRecall ? null : 'SWITCH_OFF'),
    shortSummary: branch(switches.shortSummary, false, 0, switches.shortSummary ? null : 'SWITCH_OFF'),
    memoryProposal: branch(switches.memoryProposal, false, 0, switches.memoryProposal ? null : 'SWITCH_OFF'),
  }
}

export function normalizeSwitches(current: ArchiveSwitchSettings, partial: Partial<ArchiveSwitchSettings> | undefined): ArchiveSwitchSettings {
  const next: Record<FeatureSwitchName, boolean> = { ...current }
  if (partial !== undefined) {
    for (const name of FEATURE_SWITCHES) {
      const value = partial[name]
      if (value === undefined) continue
      if (typeof value !== 'boolean') throw new TypeError(`ARCHIVE_SWITCH_INVALID: ${name} 必须是布尔值`)
      next[name] = value
    }
  }
  return Object.freeze(next)
}

export function proposalCandidate(p: PendingSuggestion): ProfileCandidate {
  const source = `proposal:${p.sourceKind}:${p.sourceRef}`
  const base = {
    id: p.id, kind: 'suggestion' as const, archiveId: p.archiveId, archiveKind: p.archiveKind,
    source, sourceKind: 'proposal' as const, purpose: 'memory-proposal' as const,
    purposeLabel: CANDIDATE_PURPOSE_LABELS['memory-proposal'], title: p.title, text: p.body, version: 1,
  }
  return Object.freeze({ ...base, disclosure: formatCandidateDisclosure(base) })
}
