import type { UiPreviewNotice } from '../../../local/ui-reference/index.ts'

/**
 * 朋友圈运营 UI 参考的纯类型。
 *
 * 这里描述的是“当前页面可展示的虚构样例”，不复用旧 moments 的 service/store，
 * 也不代表真实业务接口。所有状态只存在于组件内存中，刷新即回到初始样例。
 */

export type MomentsRefView =
  | 'quick'
  | 'overview'
  | 'config'
  | 'running'
  | 'feedback'
  | 'plan'
  | 'material'
  | 'day-content'

export type MomentsRunKind = 'plan' | 'copy' | 'rewrite'

export type MomentsPlanningMode = 'daily' | 'theme'
export type MomentsWeekStatus = 'draft' | 'confirmed'
export type MomentsGenerationStatus = 'pending' | 'generating' | 'ready' | 'failed'
export type DayGoalStatus = 'empty' | 'planned' | 'generating' | 'ready' | 'failed'

export interface MomentsVersionMeta {
  version: number
  angleTitle: string
  imageSuggestion?: string
  naturalBridge?: string
}

export interface MomentsScheduleItem {
  id: string
  weekId: string
  date: string
  publishOrder: number
  contentDirection: string
  topic: string
  captureSuggestion?: string
  generationStatus: MomentsGenerationStatus
  error?: string
  updatedAt: string
}

export interface MomentsContent {
  id: string
  scheduleItemId: string
  weekId: string
  date: string
  publishOrder: number
  contentDirection: string
  topic: string
  versions: string[]
  versionMeta: MomentsVersionMeta[]
  currentVersion: number
  manuallyEdited: boolean
  editedText?: string
  usedMock?: boolean
  updatedAt: string
}

export interface MomentsWeekRecord {
  id: string
  weekStart: string
  weekEnd: string
  planningMode: MomentsPlanningMode
  status: MomentsWeekStatus
  businessPurpose: string
  coreTasks: string
  productRef?: { id: string; name: string }
  activityRef?: { name: string }
  publishSpec: { kind: 'weekly'; perWeek: number } | { kind: 'daily'; perDay: number[] }
  scheduleVersion?: string
  createdAt: string
  updatedAt: string
}

export interface MomentsWeekEntry {
  week: MomentsWeekRecord
  items: MomentsScheduleItem[]
  contents: MomentsContent[]
}

export interface MomentsWeekView extends MomentsWeekEntry {
  generatedDays: number
  scheduledDays: number
}

export interface DayRollup {
  date: string
  weekId: string | null
  hasPlan: boolean
  hasContent: boolean
  status: DayGoalStatus
}

export interface WeekRollup {
  weekStart: string
  weekEnd: string
  status: MomentsWeekStatus | 'none'
  scheduledDays: number
  generatedDays: number
  confirmed: boolean
}

export interface MomentsCalendarIndex {
  byWeekStart: Record<string, WeekRollup>
  byDate: Record<string, DayRollup>
}

export type ConfigAssistField = 'businessPurpose' | 'coreTasks'

export interface WeekConfigFormState {
  mode: MomentsPlanningMode
  productName: string
  activityName: string
  perWeek: number
  perDay: number[]
  splitByDay: boolean
  businessPurpose: string
  coreTasks: string
}

export interface PlanEditingState {
  itemId: string
  contentDirection: string
  topic: string
  captureSuggestion: string
  suggestion?: string
  error?: string
}

export interface RunningState {
  kind: MomentsRunKind
  stage: number
  size: number
  error: string
  targetDate?: string
  targetContentId?: string
  instruction?: string
  revisionInstruction?: string
  config?: WeekConfigFormState
  revise?: boolean
}

export type FeedbackBackTo = 'material' | 'config' | 'drawer' | 'overview'
export type FeedbackCode = 'USER_PROFILE_REQUIRED' | 'INVALID_INPUT' | 'QC_FAILED' | 'ERROR'

export interface FeedbackState {
  code: FeedbackCode
  message: string
  details?: string[]
  recoveryAction?: string
  backTo: FeedbackBackTo
  returnContentId?: string
}

export interface DrawerState {
  contentId: string | null
  viewing: number
  editing: boolean
  draftText: string
  instruction: string
  error?: string
  saveNotice?: string
}

export interface ExportState {
  open: boolean
  start: string
  end: string
  error: string
  preview: string | null
}

export interface CalendarState {
  open: boolean
  year: number
  month: number
}

export type MomentsNotice =
  | UiPreviewNotice
  | {
      kind: 'error'
      action: string
      label: string
      locale: 'zh-CN'
      text: string
    }

export interface PersonaSample {
  id: string
  name: string
  role: string
  tone: string
  stylePreferences: string
  samples: string
  background: string
}

export interface QuickProductOption {
  id: string
  name: string
  docReady: boolean
  description: string
  sellingPoints: string[]
  hint: string
}

export type QuickMaterialKind = 'text' | 'file' | 'link' | 'voice'

export interface QuickMaterial {
  id: string
  kind: QuickMaterialKind
  label: string
  content?: string
}

export interface QuickVariant {
  id: string
  angleTitle: string
  text: string
  imageSuggestion?: string
}

export interface QuickDraft {
  productId: string
  productName: string
  frameworkName: string
  categoryId: string
  input: string
  variants: QuickVariant[]
  personaUsed: boolean
  personaName: string
  materialCount: number
  materialLabels: string[]
  contextText: string
  generator: 'preview-sample'
}

export interface QuickWork {
  id: string
  productName: string
  input: string
  variants: QuickVariant[]
  generator: 'preview-sample'
  createdAtLabel: string
}

export interface QuickState {
  productId: string
  input: string
  materials: QuickMaterial[]
  linkOpen: boolean
  linkValue: string
  categoryId: string
  toolPanel: 'voice' | 'upload' | null
  pickIdeaIndex: number
  nextSeq: number
  generating: boolean
  result: QuickDraft | null
  error: string
  works: QuickWork[]
  worksSeq: number
}

export interface MomentsRefState {
  view: MomentsRefView
  personaId: string | null
  anchorWeekStart: string
  activeDate: string
  weeks: Record<string, MomentsWeekEntry>
  loadingStatus: 'loaded' | 'loading' | 'error'
  loadingError: string
  notice: MomentsNotice | null
  calendar: CalendarState
  config: {
    step: number
    form: WeekConfigFormState
    touched: boolean
    assist: { field: ConfigAssistField; suggestion: string } | null
  }
  running: RunningState | null
  feedback: FeedbackState | null
  planEditing: PlanEditingState | null
  planRevision: string
  planRevisionSuggestion: string | null
  material: {
    values: Record<string, string>
    skipConfirmOpen: boolean
  }
  drawer: DrawerState
  quick: QuickState
  export: ExportState
}
