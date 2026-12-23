import { useMemo, useState } from 'react'
import { Copy, Send } from 'lucide-react'
import { createStudioStorage } from '../../studio-storage.ts'
import {
  RestoredBody, RestoredHeader, RestoredRoot, RestoredTopbarButton,
  RestoredTopbarStatus, useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView, StudioViewCompactSelect, StudioViewSwitch,
  useStudioHistory, type StudioViewMode,
} from './shared/history.tsx'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import { LocalReview } from './department-studios/legal-review/index.tsx'
import { config as legal } from './department-studios/legal-review/config.ts'
import { config as business } from './department-studios/business-brief/config.ts'
import { StudioForm } from './department-studios/shared/StudioForm.tsx'
import { useDepartmentSession } from './department-studios/shared/useDepartmentSession.ts'
import type { DepartmentSkillStudioProps, DeptDraft } from './department-studios/shared/types.ts'
export type { DepartmentPanelKind, DepartmentSkillStudioProps } from './department-studios/shared/types.ts'

export function DepartmentSkillStudio(props: DepartmentSkillStudioProps) {
  return <DepartmentWorkspace key={`${props.spaceId}:${props.kind}`} {...props} />
}

function DepartmentWorkspace(props: DepartmentSkillStudioProps) {
  useRestoredStyle(props.kind, `${restoredCss}\n${visualCss}`)
  const isLegal = props.kind === 'legal-review'
  const cfg = isLegal ? legal : business
  const storage = useMemo(() => createStudioStorage(), [])
  const history = useStudioHistory<DeptDraft>(
    { spaceId: props.spaceId ?? undefined, projectId: null, studioStorage: storage }, cfg.storagePageId,
  )
  const [local, setLocal] = useState(isLegal)
  const [view, setView] = useState<StudioViewMode>('work')
  const [draft, setDraft] = useState<DeptDraft>(() => ({
    topic: '', body: '', notes: '', selectedChecks: cfg.checks.map(c => c.id),
  }))
  const session = useDepartmentSession(cfg, props, history, draft)
  const switchProps = { view, onChange: setView, historyCount: history.entries.length }
  function openReview(body?: string) {
    if (body) {
      if (draft.body && draft.body !== body && !confirm('用当前稿替换 AI 复核区的正文？')) return
      setDraft({ ...draft, body })
      setView('work')
    }
    setLocal(false)
  }
  return <RestoredRoot pageId={cfg.storagePageId}>
    {isLegal && <LocalReview hidden={!local} openReview={openReview} />}
    {!local && <>
      <RestoredHeader title={cfg.title}
        leading={<StudioViewSwitch {...switchProps} />}
        compact={<StudioViewCompactSelect {...switchProps} />}
        actions={<>
          {isLegal && <RestoredTopbarButton onClick={() => setLocal(true)}>本地预审</RestoredTopbarButton>}
          {props.openWorkbench && <RestoredTopbarButton onClick={props.openWorkbench}>总控台</RestoredTopbarButton>}
          <RestoredTopbarButton onClick={session.copy}><Copy size={13} />复制指令</RestoredTopbarButton>
          {session.last && props.chatDock && <RestoredTopbarButton onClick={() => session.last && session.open(session.last.sessionId)}>AI 对话</RestoredTopbarButton>}
          <RestoredTopbarButton primary disabled={session.busy || history.saving} onClick={() => { setView('work'); void session.submit() }}>
            <Send size={13} /><span>{session.busy ? '处理中…' : cfg.primaryCta}</span>
          </RestoredTopbarButton>
        </>}
      />
      <RestoredBody>
        {session.status.text && <div role="status" style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
          <RestoredTopbarStatus tone={session.status.error ? 'error' : 'info'}>{session.status.text}</RestoredTopbarStatus>
          {session.last && <RestoredTopbarButton disabled={session.busy} onClick={session.verify}>核验上次调用</RestoredTopbarButton>}
        </div>}
        {view === 'work' && session.result && <section data-department-result="" style={{width:'100%',maxWidth:920,margin:'16px auto',padding:18,background:'var(--card)',border:'1px solid var(--border)',borderRadius:12}}>
          <strong>{isLegal ? '复核结果' : '提案结果'}</strong>
          <div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',lineHeight:1.7,marginTop:10}}>{session.result}</div>
        </section>}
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
      </RestoredBody>
    </>}
  </RestoredRoot>
}
