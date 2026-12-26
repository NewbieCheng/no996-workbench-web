import { useEffect, useMemo, useState } from 'react'
import { Copy, Send } from 'lucide-react'
import { acquireSharedStyle, Banner, Button, ConfirmDialog } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { createStudioStorage } from '../../studio-storage.ts'
import {
  RestoredBody, RestoredHeader, RestoredRoot,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView, StudioViewCompactSelect, StudioViewSwitch,
  useStudioHistory, type StudioViewMode,
} from './shared/history.tsx'
import { StudioActionBar, StudioSection } from './shared/studio-ui.tsx'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import deptSharedLayoutCss from './department-studios/shared/layout.css'
import legalLayoutCss from './department-studios/legal-review/layout.css'
import { LocalReview } from './department-studios/legal-review/index.tsx'
import { config as legal } from './department-studios/legal-review/config.ts'
import { config as business } from './department-studios/business-brief/config.ts'
import { StudioForm } from './department-studios/shared/StudioForm.tsx'
import { DepartmentResultTargetField } from './department-studios/shared/DepartmentResultTargetField.tsx'
import { useDepartmentSession } from './department-studios/shared/useDepartmentSession.ts'
import type { DepartmentSkillStudioProps, DeptDraft } from './department-studios/shared/types.ts'
export type { DepartmentPanelKind, DepartmentSkillStudioProps } from './department-studios/shared/types.ts'

export function DepartmentSkillStudio(props: DepartmentSkillStudioProps) {
  return <DepartmentWorkspace key={`${props.spaceId}:${props.kind}`} {...props} />
}

function DepartmentWorkspace(props: DepartmentSkillStudioProps) {
  const isLegal = props.kind === 'legal-review'
  useRestoredStyle(props.kind, `${restoredCss}\n${visualCss}\n${deptSharedLayoutCss}\n${legalLayoutCss}`)
  const cfg = isLegal ? legal : business
  const storage = useMemo(() => createStudioStorage(), [])
  const history = useStudioHistory<DeptDraft>(
    { spaceId: props.spaceId ?? undefined, projectId: null, studioStorage: storage }, cfg.storagePageId,
  )
  const [local, setLocal] = useState(isLegal)
  const showLocal = isLegal && local
  const [view, setView] = useState<StudioViewMode>('work')
  const [pendingReviewBody, setPendingReviewBody] = useState<string | null>(null)
  const [draft, setDraft] = useState<DeptDraft>(() => ({
    topic: '', body: '', notes: '', selectedChecks: cfg.checks.map(c => c.id),
  }))
  useEffect(() => acquireSharedStyle(), [])
  const session = useDepartmentSession(cfg, props, history, draft)
  const canTargetResult = Boolean(session.result && session.last?.sessionId && props.chatDock && props.writeDraft)
  const switchProps = { view, onChange: setView, historyCount: history.entries.length }
  function applyReviewBody(body: string) {
    setDraft((current) => ({ ...current, body }))
    setView('work')
    setLocal(false)
    setPendingReviewBody(null)
  }
  function openReview(body?: string) {
    if (body) {
      if (draft.body && draft.body !== body) {
        setPendingReviewBody(body)
        return
      }
      applyReviewBody(body)
      return
    }
    setLocal(false)
  }
  return <RestoredRoot pageId={cfg.storagePageId}>
    <RestoredHeader title={cfg.title}
      leading={!showLocal ? <StudioViewSwitch {...switchProps} /> : undefined}
      compact={!showLocal ? <StudioViewCompactSelect {...switchProps} /> : undefined}
      actions={showLocal ? (
        <Button id="ai" variant="secondary" onClick={() => setLocal(false)}>AI 复核与历史</Button>
      ) : (<>
        {isLegal && <Button variant="secondary" onClick={() => setLocal(true)}>本地预审</Button>}
        {props.openWorkbench && <Button variant="secondary" onClick={props.openWorkbench}>总控台</Button>}
        <Button variant="secondary" onClick={session.copy} icon={<Copy size={13} />}>复制指令</Button>
        {session.last && props.chatDock && <Button variant="secondary" onClick={() => session.last && session.open(session.last.sessionId)}>AI 对话</Button>}
        <Button variant="primary" disabled={session.busy || history.saving} onClick={() => { setView('work'); void session.submit() }} icon={<Send size={13} />}>
          <span>{session.busy ? '处理中…' : cfg.primaryCta}</span>
        </Button>
      </>)}
    />
    <RestoredBody>
      {isLegal && <LocalReview hidden={!showLocal} openReview={openReview} />}
      {!showLocal && <>
        {session.status.text && <>
          <Banner
            tone={session.status.error ? 'error' : 'info'}
            role={session.status.error ? 'alert' : 'status'}
          >
            {session.status.text}
          </Banner>
          {session.last && <StudioActionBar>
            <Button variant="secondary" disabled={session.busy} onClick={session.verify}>核验上次调用</Button>
          </StudioActionBar>}
        </>}
        {view === 'work' && session.result && <div data-department-result="">
          <StudioSection title={isLegal ? '复核结果' : '提案结果'}>
            <DepartmentResultTargetField
              kind={cfg.kind}
              result={session.result}
              targetDisabled={session.busy}
              onTarget={canTargetResult ? session.targetResult : undefined}
            />
          </StudioSection>
        </div>}
        {view === 'history' ? <StudioHistoryView
          pageLabel={cfg.title} entries={history.entries} status={history.status} error={history.error}
          saving={history.saving} conflict={history.conflict}
          onSaveCurrent={() => void history.save(draft.topic.trim() || cfg.title, draft, draft.body.slice(0, 120))}
          onRetry={() => void history.reload()}
          onRestore={entry => {
            if (!entry.data || session.busy) return
            setDraft(entry.data)
            session.restore(entry.data, entry.source?.sessionId)
            setView('work')
          }}
          onDelete={id => void history.remove(id)}
        /> : <StudioForm cfg={cfg} draft={draft} update={setDraft} />}
      </>}
    </RestoredBody>
    <ConfirmDialog
      open={pendingReviewBody !== null}
      onClose={() => setPendingReviewBody(null)}
      onConfirm={() => { if (pendingReviewBody !== null) applyReviewBody(pendingReviewBody) }}
      title="请确认"
      message="用当前稿替换 AI 复核区的正文？"
    />
  </RestoredRoot>
}
