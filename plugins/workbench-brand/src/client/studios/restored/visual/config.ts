/**
 * 视觉创作页的页面配置、默认运行状态与共享类型。
 *
 * 纯常量与类型定义，不依赖 React、DOM 或宿主。
 */
import type { StudioHistoryController, StudioHistoryEntry } from '../shared/history.tsx'
import type {
  DetailState,
  PosterRemakeState,
  PostersState,
  ProductImagesState,
} from '../../pages/visual-model.ts'
import type {
  StudioExecutionInput,
  StudioFormState,
  StudioReference,
} from '../../types.ts'
import type { VisualEvidenceFields } from '../visual-chat/visual-evidence.ts'

export const VIEW_OPTIONS = [
  { value: 'work', label: '创作' },
  { value: 'history', label: '历史' },
] as const

export type VisualRunPhase = 'idle' | 'running' | 'pending' | 'cancelled' | 'done' | 'error'

export interface VisualCandidateField {
  readonly key: string
  readonly label: string
  readonly value: string
  readonly maxLength: number
  readonly multiline: boolean
  readonly hint?: string
}

export interface RewriteRunState {
  readonly phase: 'idle' | 'running' | 'pending' | 'cancelled' | 'error'
  readonly targetKey: string
  readonly targetLabel: string
  readonly message: string
  readonly receiptId: string
  readonly sessionId: string
}

export const IDLE_REWRITE: RewriteRunState = Object.freeze({
  phase: 'idle',
  targetKey: '',
  targetLabel: '',
  message: '',
  receiptId: '',
  sessionId: '',
})

export interface ExecResultState {
  readonly phase: VisualRunPhase
  readonly edited?: boolean
  readonly message: string
  readonly receiptId: string
  readonly sessionId: string
  readonly turn?: number
  readonly seq?: number
  readonly candidates: readonly VisualCandidateField[]
  readonly adopted: boolean
  readonly lastMode: 'generate' | 'rewrite' | null
  readonly rewriteTargetKey?: string
  readonly rewriteTargetLabel?: string
  readonly formFingerprint?: string
}

export const IDLE_RESULT: ExecResultState = Object.freeze({
  phase: 'idle',
  message: '',
  receiptId: '',
  sessionId: '',
  candidates: Object.freeze([] as VisualCandidateField[]),
  adopted: false,
  lastMode: null,
})

export const MAX_PLAN = 4000

export type ProductImagesDraft = ProductImagesState & { readonly aiPlan?: string } & VisualEvidenceFields
export type PostersDraft = PostersState & { readonly aiPlan?: string } & VisualEvidenceFields
export type PosterRemakeDraft = PosterRemakeState & { readonly aiPlan?: string } & VisualEvidenceFields
export type DetailDraft = DetailState & { readonly aiPlan?: string } & VisualEvidenceFields

export interface VisualPageMeta {
  readonly title: string
  readonly summary: string
  readonly goal: string
  readonly goalLabel: string
  readonly platform: string
  readonly product: StudioReference | null
  readonly persona: StudioReference | null
  readonly materials: readonly StudioReference[]
  readonly form: StudioFormState
  readonly params: Readonly<Record<string, string>>
  readonly draftText: string
}

export type VisualInput = StudioExecutionInput & { actionId: string }

export interface VisualDraftController<T> {
  readonly history: StudioHistoryController<T>
  readonly data: T
  readonly setData: (next: T) => void
  readonly update: (updater: (prev: T) => T) => void
  readonly applyDraft: (raw: unknown) => T
  readonly composing: boolean
  readonly setComposing: (value: boolean) => void
  readonly isDirty: () => boolean
  readonly saveDraftNow: (
    nextData: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ) => Promise<boolean>
  readonly saveVersionNow: (
    nextData?: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ) => Promise<StudioHistoryEntry<T> | null>
  readonly removeEntry: (id: string) => Promise<boolean>
  readonly clearEntries: () => Promise<boolean>
}

export interface VisualHistoryActions<T> {
  readonly restoreEntry: (entry: StudioHistoryEntry<T>) => void
  readonly adoptEntry: (entry: StudioHistoryEntry<T>) => Promise<void>
  readonly handleContinue: (entry: StudioHistoryEntry<T>) => void
  readonly handleReference: (entry: StudioHistoryEntry<T>) => Promise<void>
  readonly handleDelete: (id: string) => Promise<void>
  readonly handleClear: () => Promise<void>
}
