/**
 * 建立人设页的纯类型定义（模式、阶段、档案结构、候选、回执与种子卡）。
 * 仅包含可擦除类型，不依赖 React、DOM 或宿主。
 */

export type PersonaMode = 'simple' | 'advanced'
export type PersonaPhase = 'questionnaire' | 'select' | 'profile'
export type ModuleId = 'advantages' | 'audience' | 'positioning' | 'packaging' | 'redlines'
export type PositioningId = 'A' | 'B' | 'C'
export type PackagingId = 'professional' | 'warm' | 'differentiated'
export type ModuleValues = Record<ModuleId, Record<string, string>>
export type ModuleDrafts = Partial<Record<ModuleId, Record<string, string>>>

/**
 * Stable keys of the 12 one-sentence persona fields, in `INTRO_GROUPS` order.
 * Targeting, candidate metadata and handoff always use these keys, never an
 * array position, so reordered UI tabs cannot redirect a pending result.
 */
export type IntroFieldKey =
  | 'industry'
  | 'role'
  | 'products'
  | 'primaryBusiness'
  | 'ageRange'
  | 'priceRange'
  | 'regions'
  | 'targetClients'
  | 'clientSituations'
  | 'clientPainPoints'
  | 'audiences'
  | 'clientObstacles'

export interface PersonaProfile {
  // Simple mode (main ProfileFormView) + shared profile fields.
  industry: string
  role: string
  primaryBusiness: string
  targetClients: string
  clientPainPoints: string
  desiredImage: string
  additionalInfo: string
  cases: string
  taboos: string
  sources: string
  // Advanced mode (main PersonaQuestionnaireView, trimmed to one screen per step).
  publicName: string
  occupation: string
  workExperience: string
  strengths: string
  education: string
  audiences: string
  clientSituations: string
  paidStatus: string
  products: string
  delivery: string
  accountGoals: string[]
  methods: string
  competitors: string
  differentiation: string
  platforms: string
  keyword1: string
  keyword2: string
  keyword3: string
  contentThemes: string
  personaRedlines: string
  contentRedlines: string
  styleRedlines: string
  // Current-branch memory boundary capability (local only, never written).
  memoryConfirm: boolean
  memorySuggestion: boolean
  // Simplified 12-field archive (one-sentence persona generation).
  ageRange: string
  priceRange: string
  regions: string
  clientObstacles: string
}

export interface ModuleDef {
  readonly id: ModuleId
  readonly num: string
  readonly title: string
  readonly fields: readonly string[]
}

export interface IntroGroup {
  readonly label: string
  readonly fields: ReadonlyArray<{ readonly label: string; readonly key: IntroFieldKey }>
}

export type PersonaAiState = 'idle' | 'running' | 'pending' | 'completed' | 'cancelled' | 'error'

export interface PersonaAiCandidate {
  readonly id: string
  readonly moduleId: ModuleId | ''
  readonly field: string
  readonly text: string
  readonly selected: boolean
  readonly note?: string
}

export interface VerifiedKnowledgeDoc {
  readonly rel: string
  readonly hash: string
  readonly revision: number
  readonly libraryId: string
}

/** Local Markdown role draft copied from a knowledge template (never the source file itself). */
export interface PersonaDocumentDraft {
  readonly content: string
  readonly sourceRel: string
  readonly sourceHash: string
  readonly sourceLibraryId: string
  readonly sourceTitle: string
}

export interface PersonaMemoryProposalReceipt {
  readonly proposalId: string
  readonly status: string
  readonly title: string
  readonly entityId: string
  readonly entityName: string
  readonly createdAt: string
}

export interface MemoryEntityCandidate {
  readonly id: string
  readonly name: string
  readonly status: string
  readonly description: string
}

export interface MemoryProposalSummary {
  readonly id: string
  readonly status: string
  readonly title: string
}

export interface MemoryAttemptKeys {
  readonly signature: string
  readonly requestId: string
  readonly idempotencyKey: string
}

/**
 * Persisted working draft for the persona page: questionnaire profile, the
 * five editable modules (including adopted AI suggestions), refs/IDs and the
 * current un-adopted AI candidates. No AI candidate is written into modules
 * until the user explicitly adopts it.
 */
export interface PersonaDraft {
  readonly profile: PersonaProfile
  readonly modules: ModuleValues
  readonly mode: PersonaMode
  readonly phase: PersonaPhase
  /** Card template this draft was loaded from, when any. */
  readonly cardId?: string
  /** Marks the assistant opening entry as a temporary session notice, never a formal profile. */
  readonly temporary?: boolean
  readonly assistantOpening?: string
  readonly assistantOpeningSource?: string
  readonly personaRefId: string
  readonly productRefId: string
  readonly materialIds: string[]
  readonly injectOn: boolean
  readonly selectedPositioning: PositioningId | ''
  readonly selectedPackaging: PackagingId | ''
  readonly candidates: PersonaAiCandidate[]
  readonly knowledgeDoc?: VerifiedKnowledgeDoc
  /** Free-form Markdown draft created by copying a knowledge template; archived with kind: persona. */
  readonly documentDraft?: PersonaDocumentDraft
  readonly memoryProposal?: PersonaMemoryProposalReceipt
  /** One-sentence self intro used by the simplified 12-field flow. */
  readonly intro?: string
  readonly introConfirmed?: readonly boolean[]
  readonly introSource?: readonly string[]
}
