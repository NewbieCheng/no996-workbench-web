import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import {
  Button,
  ConfirmDialog,
  acquireSharedStyle,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioToastStack } from '../../shared/StudioToast.tsx'
import { channels, initial, type Update } from './model.ts'
import { reviewEngine } from './review-engine.ts'
import {
  resolveConfirmation,
  type ConfirmSnapshot,
  type PendingConfirmation,
  type PendingRequest,
} from './confirmation.ts'
import {
  planApplySample,
  planClearDraft,
  planImportOverwrite,
  planStart,
} from './review-controller.ts'
import type { Version } from './revision-model.ts'
import { ReviewEditor } from './ReviewEditor.tsx'
import { ReviewSettings } from './ReviewSettings.tsx'
import { RevisionPanel } from './RevisionPanel.tsx'
import css from './review.css'

export function LocalReview({ hidden, openReview }: { hidden: boolean; openReview: (draft?: string) => void }) {
  const [form, setForm] = useState(initial)
  const [active, setActive] = useState<number | null>(null)
  const [versions, setVersions] = useState<Record<number, Version>>({})
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [pending, setPending] = useState<PendingRequest | null>(null)
  const context = useRef('')
  const root = useRef<HTMLDivElement>(null)
  const engine = useMemo(() => reviewEngine(form, active ?? 0), [form, active])
  const version = active === null ? null : versions[active]
  const step = !version ? 0 : version.checked ? 2 : 1
  const selected = form.selected.length ? form.selected : [3]

  useEffect(() => {
    root.current?.scrollTo(0, 0)
  }, [active, step])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => acquireSharedStyle(), [])

  const notify = (text: string) => setToast(text)

  const update: Update = (change) => {
    setForm((prev) => ({ ...prev, ...change }))
    setError('')
    setPending(null)
  }

  function requestConfirm(
    confirmation: PendingConfirmation,
    run: () => void,
    contextProvider?: () => Partial<ConfirmSnapshot>,
  ) {
    setPending({ confirmation, run, context: contextProvider })
  }

  function cancelConfirm() {
    setPending(null)
  }

  function confirmPending() {
    const current = pending
    if (!current) return
    setPending(null)
    const snapshot: ConfirmSnapshot = { form, active, versions, context: context.current }
    resolveConfirmation(current, snapshot)
  }

  function commitStart(commit: { context: string; versions: Record<number, Version>; active: number }) {
    context.current = commit.context
    setVersions(commit.versions)
    setActive(commit.active)
  }

  function start() {
    const plan = planStart({ form, versions, active, context: context.current })
    if ('error' in plan) {
      setError(plan.error)
      return
    }
    const commit = plan.commit
    if (plan.confirmation) {
      requestConfirm(plan.confirmation, () => commitStart(commit))
      return
    }
    commitStart(commit)
  }

  function applyDraftPlan(plan: { confirmation: PendingConfirmation | null; change: Partial<typeof form> }) {
    const apply = () => update(plan.change)
    if (plan.confirmation) {
      requestConfirm(plan.confirmation, apply)
      return
    }
    apply()
  }

  function importText(text: string) {
    applyDraftPlan(planImportOverwrite(form, text))
  }

  function clearDraft() {
    applyDraftPlan(planClearDraft(form))
  }

  function applySample(index: number) {
    applyDraftPlan(planApplySample(form, index))
  }

  function selectPlatform(index: number) {
    setPending(null)
    setActive(index)
  }

  function back() {
    setPending(null)
    setActive(null)
  }

  function updateVersion(index: number, change: Partial<Version>) {
    setPending(null)
    setVersions((prev) => ({ ...prev, [index]: { ...prev[index], ...change } }))
  }

  return (
    <div className="dept-review wb-ui" hidden={hidden} ref={root}>
      <style>{css}</style>
      <header className="review-header">
        <div className="inner review-inner">
          <div className="brand">
            <ShieldCheck aria-hidden="true" />
            <h1 className="review-title">合规审核</h1>
          </div>
          <div className="steps">
            {['提交文案', '检查与修改', '复检与导出'].map((label, index) => (
              <Fragment key={label}>
                {index > 0 && <em />}
                <span className={step === index ? 'active' : ''}>
                  <i>{index + 1}</i>
                  {label}
                </span>
              </Fragment>
            ))}
          </div>
          <Button id="ai" className="preview" variant="outline" size="sm" onClick={() => openReview()}>
            AI 复核与历史
          </Button>
        </div>
      </header>
      <main className="review-main">
        <div id="entry" hidden={!!version} className="grid">
          <ReviewEditor
            form={form}
            update={update}
            error={error}
            notify={notify}
            onImportText={importText}
            onClear={clearDraft}
            onApplySample={applySample}
          />
          <ReviewSettings form={form} update={update} engine={engine} start={start} />
        </div>
        {version && active !== null && (
          <RevisionPanel
            key={active}
            engine={engine}
            version={version}
            update={(change) => updateVersion(active, change)}
            active={active}
            notes={form.notes}
            openReview={openReview}
            notify={notify}
            onBack={back}
            tabs={selected.map((index) => ({
              index,
              label: channels[index],
              checked: Boolean(versions[index]?.checked),
            }))}
            onSelectPlatform={selectPlatform}
            requestConfirm={requestConfirm}
          />
        )}
      </main>
      <footer className="review-footer">
        本地规则仅做文字初筛，可能漏报或误报。未联网核验平台最新规则、资质和证据，也不检查图片、视频或链接。结果不代表平台放行或法律意见。
      </footer>
      <StudioToastStack
        items={
          toast
            ? [
                {
                  id: 'local-review-toast',
                  tone: 'info' as const,
                  text: toast,
                  onClose: () => notify(''),
                  dataAttr: { id: 'toast' },
                },
              ]
            : []
        }
      />
      <ConfirmDialog
        open={pending !== null}
        title="请确认"
        message={pending?.confirmation.message}
        onClose={cancelConfirm}
        onConfirm={confirmPending}
        confirmLabel="确定"
        cancelLabel="取消"
        confirmData={{ 'data-review-confirm': '' }}
        cancelData={{ 'data-review-cancel': '' }}
      />
    </div>
  )
}
