import { Fragment, useMemo, useRef, useState } from 'react'
import { Button, EmptyState, Pressable, Segmented, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { StudioActionBar, StudioSection } from '../../shared/studio-ui.tsx'
import { copyTextToClipboard } from '../../../clipboard.ts'
import { groupLabels } from './model.ts'
import type { Engine } from './review-engine.ts'
import type { Issue } from './rules.ts'
import { downloadTextFile, reviewFilename } from './download.ts'
import { buildReviewReport } from './report.ts'
import {
  createAbandonEditConfirmation,
  createBulkReplaceConfirmation,
  createDeleteSentenceConfirmation,
  type ConfirmSnapshot,
  type PendingConfirmation,
} from './confirmation.ts'
import {
  applyBulkReplacements,
  applyIssueReplacement,
  issueKey,
  replacementFor,
  reviseDraft,
  undoDraft,
  type RevisionResult,
  type TextEditRange,
  type Version,
} from './revision-model.ts'
import { RiskItem, RiskReport } from './RiskReport.tsx'

export type { Version } from './revision-model.ts'

export type PlatformTab = { index: number; label: string; checked: boolean }

type Props = {
  engine: Engine
  version: Version
  update: (change: Partial<Version>) => void
  active: number
  notes: string
  openReview: (text: string) => void
  notify: (text: string) => void
  onBack: () => void
  tabs: readonly PlatformTab[]
  onSelectPlatform: (index: number) => void
  requestConfirm: (
    confirmation: PendingConfirmation,
    run: () => void,
    context?: () => Partial<ConfirmSnapshot>,
  ) => void
}

export function RevisionPanel({
  engine,
  version,
  update,
  active,
  notes,
  openReview,
  notify,
  onBack,
  tabs,
  onSelectPlatform,
  requestConfirm,
}: Props) {
  const { text, undo, checked, edits } = version
  const [group, setGroup] = useState('')
  const [source, setSource] = useState(false)
  const [manual, setManual] = useState<string | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const manualRef = useRef<string | null>(null)
  manualRef.current = manual
  const editing = manual !== null
  const hits = useMemo(() => engine.scan(text), [engine, text])
  const visible = hits.filter((hit) => !group || hit.hits.some((rule) => rule.group === group))
  const healthInfo = engine.healthItems(text)
  const medical = engine.health(text)
  const replacement = (hit: Issue) => replacementFor(hit, edits)

  function applyResult(result: RevisionResult) {
    if (!result.ok) {
      if (result.message) notify(result.message)
      return
    }
    if (result.changed && result.patch) update(result.patch)
    setManual(null)
    setSource(false)
  }

  function modify(next: string, options?: { history?: string[]; ranges?: readonly TextEditRange[] }) {
    applyResult(
      reviseDraft({
        version,
        nextText: next,
        history: options?.history,
        currentHits: hits,
        scan: engine.scan,
        ranges: options?.ranges,
      }),
    )
  }

  function handleUndo() {
    applyResult(undoDraft({ version, currentHits: hits, scan: engine.scan }))
  }

  function guard(action: () => void) {
    if (manual !== null && manual !== text) {
      const confirmation = createAbandonEditConfirmation(active, version, manual)
      if (confirmation) {
        requestConfirm(
          confirmation,
          () => {
            setManual(null)
            action()
          },
          () => ({ manual: manualRef.current }),
        )
        return
      }
    }
    if (manual !== null) setManual(null)
    action()
  }

  function bulk() {
    const confirmation = createBulkReplaceConfirmation(active, version, hits, group, edits)
    if (!confirmation || confirmation.intent !== 'bulk-replace') return notify('没有可替换的建议')
    const replacements = confirmation.replacements
    requestConfirm(confirmation, () => {
      modify(applyBulkReplacements(text, replacements), { ranges: replacements })
    })
  }

  function removeIssue(issue: Issue) {
    const confirmation = createDeleteSentenceConfirmation(active, version, issue)
    requestConfirm(confirmation, () => {
      modify(applyIssueReplacement(text, issue, ''), {
        ranges: [{ start: issue.start, end: issue.end, value: '' }],
      })
    })
  }

  function replaceIssue(issue: Issue, value: string) {
    modify(applyIssueReplacement(text, issue, value), {
      ranges: [{ start: issue.start, end: issue.end, value }],
    })
  }

  async function copyDraft() {
    notify((await copyTextToClipboard(text)).ok ? '已复制当前稿' : '复制失败，请手动复制当前稿')
  }

  function exportCurrent() {
    downloadTextFile(reviewFilename(engine.channel, '当前稿'), text)
  }

  function exportReport() {
    const report = buildReviewReport(engine, text, hits)
    downloadTextFile(reviewFilename(engine.channel, '复检记录'), report)
  }

  function selectIssue(index: number) {
    setGroup('')
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('#issue' + index)?.focus())
  }

  return (
    <div id="review" ref={panel} className="dept-stack">
      <div className="dept-row">
        <Button id="back" variant="secondary" size="sm" onClick={() => guard(onBack)}>
          ← 返回填写
        </Button>
        <Segmented
          mode="tabs"
          size="sm"
          ariaLabel="发布平台"
          value={String(active)}
          options={tabs.map((tab) => ({
            value: String(tab.index),
            label: tab.checked ? `${tab.label} · 已复检` : tab.label,
            data: { 'data-view': String(tab.index) },
          }))}
          onChange={(value) => guard(() => onSelectPlatform(Number(value)))}
        />
        <small className="dept-hint-text dept-push-end">{engine.settings}</small>
      </div>
      <RiskReport
        engine={engine}
        hits={hits}
        text={text}
        checked={checked}
        group={group}
        filter={(key) => guard(() => setGroup(key))}
      >
        {checked ? (
          <>
            <Button
              id="continue"
              variant="secondary"
              onClick={() =>
                guard(() => {
                  update({ checked: false })
                  setGroup('')
                  setSource(false)
                })
              }
            >
              继续修改
            </Button>
            <Button id="reviewDraft" variant="secondary" onClick={() => guard(() => openReview(text))}>
              带入 AI 复核
            </Button>
            <Button
              id="copy"
              variant="secondary"
              onClick={() =>
                guard(() => {
                  void copyDraft()
                })
              }
            >
              复制当前稿
            </Button>
            <Button variant="primary" id="export" onClick={() => guard(exportCurrent)}>
              导出文本
            </Button>
          </>
        ) : (
          <>
            <Button
              id="undo"
              variant="secondary"
              disabled={editing || !undo.length}
              onClick={() => guard(handleUndo)}
            >
              撤销修改
            </Button>
            <Button
              id="recheck"
              variant="primary"
              disabled={editing}
              onClick={() =>
                guard(() => {
                  update({ checked: true })
                  setGroup('')
                  setSource(false)
                })
              }
            >
              重新审核　→
            </Button>
          </>
        )}
      </RiskReport>
      <div className="dept-revision-grid">
        <StudioSection
          title={source ? '原稿' : text === engine.original ? '当前稿' : '修订稿'}
          actions={(
            <>
              <Button
                id="toggle"
                variant="secondary"
                size="sm"
                onClick={() => guard(() => setSource(!source))}
              >
                {source ? '查看当前稿' : '对照原稿'}
              </Button>
              {!checked && (
                <Button
                  id="edit"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    guard(() => {
                      setSource(false)
                      setManual(editing ? null : text)
                    })
                  }
                >
                  {editing ? '取消编辑' : '编辑全文'}
                </Button>
              )}
            </>
          )}
        >
          {editing ? (
            <>
              <TextArea
                autoFocus
                id="manual"
                aria-label="编辑全文"
                rows={12}
                value={manual ?? ''}
                onChange={(event) => setManual(event.target.value)}
              />
              <StudioActionBar>
                <Button variant="primary" id="save" onClick={() => modify((manual ?? '').trim())}>
                  保存修改
                </Button>
              </StudioActionBar>
            </>
          ) : (
            <div className="dept-article">
              {source ? (
                engine.original
              ) : (
                <>
                  {hits.map((hit, index) => (
                    <Fragment key={hit.start}>
                      {text.slice(index ? hits[index - 1].end : 0, hit.start)}
                      <Pressable
                        className={'dept-risk-hit ' + (hit.high ? 'dept-risk-hit--danger' : 'dept-risk-hit--warn')}
                        data-issue={index}
                        onClick={() => selectIssue(index)}
                      >
                        {hit.sentence}
                      </Pressable>
                    </Fragment>
                  ))}
                  {text.slice(hits.at(-1)?.end ?? 0)}
                </>
              )}
            </div>
          )}
          <div className="dept-scope-block">
            <b>大健康专项审核　{medical ? healthInfo[0] : '未检查'}</b>
            {healthInfo.slice(medical ? 1 : 0).map((line) => (
              <p key={line} className="dept-copy-text">
                {line}
              </p>
            ))}
            {medical && (
              <details className="dept-details-block">
                <summary>专项检查范围与限制</summary>
                <p className="dept-copy-text">
                  本地匹配疾病、功效、食药物质、原料外推、研究数据、背书、体验对比及人群安全等表达。词表仅用于定位；人工核对产品身份、注册备案资料、广告审查与提示语。
                </p>
              </details>
            )}
          </div>
          <div className="dept-scope-block">
            <b>{engine.channel} · 人工核对清单</b>
            {engine.checks().map((line) => (
              <p key={line} className="dept-copy-text dept-muted-text">
                · {line}
              </p>
            ))}
            <small className="dept-hint-text">平台现行细则待核实，不作通过判断。</small>
          </div>
          {notes && (
            <div className="dept-scope-block">
              <b>产品依据或备注 · 未核验</b>
              <p className="dept-copy-text">{notes}</p>
            </div>
          )}
        </StudioSection>
        <StudioSection
          title={group ? groupLabels[group] : checked ? '复检明细' : '逐句修改'}
          actions={(
            <>
              {group && (
                <Button id="unfilter" variant="secondary" size="sm" onClick={() => guard(() => setGroup(''))}>
                  全部问题
                </Button>
              )}
              {!checked && !editing && visible.some((hit) => hit.suggestion) && (
                <Button id="bulk" variant="secondary" size="sm" onClick={() => guard(bulk)}>
                  批量采纳已有建议
                </Button>
              )}
            </>
          )}
        >
          {visible.map((hit) => (
            <RiskItem
              key={issueKey(hit)}
              issue={hit}
              index={hits.indexOf(hit)}
              editable={!checked && !editing}
              value={replacement(hit)}
              change={(value) => update({ edits: { ...edits, [issueKey(hit)]: value } })}
              replace={(value) => replaceIssue(hit, value)}
              remove={() => removeIssue(hit)}
            />
          ))}
          {!visible.length && (
            <EmptyState compact title="当前范围未命中词表。请继续检查隐含承诺、画面和证据。" />
          )}
          {checked && (
            <div className="dept-scope-block">
              <StudioActionBar>
                <Button id="report" variant="secondary" onClick={() => guard(exportReport)}>
                  下载复检记录
                </Button>
              </StudioActionBar>
              <p className="dept-note-text">导出仅包含当前平台的结果，不会发布。</p>
            </div>
          )}
        </StudioSection>
      </div>
    </div>
  )
}
