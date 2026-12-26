/**
 * Default two-pane studio shell with real business draft/history wiring.
 *
 * Mounted only in two-pane mode so the legacy workbench's hook is not active
 * at the same time. Both paths share the same pageId/draft slot; the official
 * session hook stays in the page entry so a mode switch never drops it.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { VisualHistoryView } from '../visual/shell.tsx'
import type { OfficialImageSessionController } from './useOfficialImageSession.ts'
import { useVisualTwoPaneWorkbench } from './use-visual-two-pane-workbench.ts'
import type { VisualPageKind } from './useOfficialImageSession.ts'
import { VisualTwoPane, type VisualTwoPaneWorkbenchProps } from './VisualTwoPane.tsx'

export interface VisualTwoPaneStudioProps {
  readonly pageId: VisualPageKind
  readonly title: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly session: OfficialImageSessionController
  readonly onOpenLegacy: () => void
}

export function VisualTwoPaneStudio({
  pageId,
  title,
  context,
  actions,
  session,
  onOpenLegacy,
}: VisualTwoPaneStudioProps) {
  const workbench = useVisualTwoPaneWorkbench({
    pageId,
    label: title,
    context,
    actions,
    session,
  })
  const handleOpenLegacy = (): void => {
    // Switching modes unmounts the two-pane draft hook. Flush a dirty plan
    // first so the legacy workbench reloads the same shared draft.
    void (async () => {
      if (workbench.draft.isDirty()) {
        await workbench.draft.saveDraftNow(workbench.draft.data, { kind: 'manual' })
      }
      onOpenLegacy()
    })()
  }
  const historyView = (
    <VisualHistoryView
      pageId={pageId}
      pageLabel={title}
      draft={workbench.draft}
      historyActions={workbench.historyActions}
      onSaveCurrent={workbench.onSaveVersion}
    />
  )
  const paneWorkbench: VisualTwoPaneWorkbenchProps = {
    view: workbench.view,
    onViewChange: workbench.setView,
    historyCount: workbench.historyCount,
    plan: workbench.plan,
    demo: workbench.demo,
    onPlanChange: workbench.onPlanChange,
    onSaveDraft: workbench.onSaveDraft,
    onSaveVersion: workbench.onSaveVersion,
    onExportDraft: workbench.onExportDraft,
    saving: workbench.saving,
    notice: workbench.notice,
    persistError: workbench.persistError,
    historyView,
  }
  return (
    <VisualTwoPane
      pageId={pageId}
      title={title}
      context={context}
      actions={actions}
      session={session}
      onOpenLegacy={handleOpenLegacy}
      workbench={paneWorkbench}
    />
  )
}
