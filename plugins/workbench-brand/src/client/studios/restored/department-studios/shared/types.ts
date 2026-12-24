import type { NativeChatDockHandle } from '../../../../chat/index.ts'
export type DepartmentPanelKind = 'legal-review' | 'business-brief'

export interface PanelConfig {
  readonly kind: DepartmentPanelKind
  readonly storagePageId: `dept-${string}`
  readonly title: string
  readonly subtitle: string
  readonly presetId: string
  readonly skillId: string
  readonly primaryCta: string
  readonly topicLabel: string
  readonly topicPlaceholder: string
  readonly bodyLabel: string
  readonly bodyPlaceholder: string
  readonly notesLabel: string
  readonly notesPlaceholder: string
  readonly checkGroupLabel: string
  readonly checks: readonly { readonly id: string; readonly label: string }[]
}
export interface DeptDraft {
  readonly topic: string
  readonly body: string
  readonly notes: string
  readonly selectedChecks: readonly string[]
}

export interface DepartmentSkillStudioProps {
  readonly kind: DepartmentPanelKind
  readonly spaceId?: string | null
  readonly chatDock?: NativeChatDockHandle | null
  readonly writeDraft?: (sessionId: string, text: string) => boolean
  readonly openWorkbench?: () => void
  readonly openConversation?: () => void
}
