/**
 * 阶段 1/2 详情受控视图：母文档与用户洞察卡的编辑、生成、确认门控。
 * 只接收数据与回调，不直接改写草稿或发起请求。
 */
import {
  AlertTriangle,
  Check,
  FileText,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { studioBinding } from '../../../studio-action.ts'
import { ARTIFACT_TITLES, STAGE_DOC_LABELS } from '../options.ts'
import { formatAnalysisTime } from '../model.ts'
import { InsightReportView } from '../insight-report.tsx'
import { MarkdownSectionView } from '../markdown-sections.tsx'
import { ProductDocTargetField } from '../ProductDocTargetField.tsx'
import type { ProductDocTargetKey } from '../target-draft.ts'
import type {
  AnalysisDoc,
  ExtractState,
  VerifiedKnowledgeDoc,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'
import type { DocRunConflict } from '../hooks/useProductDocRun.ts'

export function ProductDocStage(props: {
  readonly step: 0 | 1
  readonly doc: AnalysisDoc | null
  readonly knowledgeConfirmed: boolean
  readonly archivedDoc: VerifiedKnowledgeDoc | null
  readonly connected: boolean
  readonly aiReason: string
  readonly runState: RunPhase
  readonly runStep: 0 | 1 | 2 | null
  readonly extractState: ExtractState
  /** Another native-draft handoff is in flight; disable only the target control. */
  readonly targetBusy?: boolean
  readonly onEdit: (content: string) => void
  readonly onStartManual: () => void
  readonly onGenerate: () => void
  readonly onConfirm: () => void
  readonly onNext: () => void
  readonly onCancel: () => void
  /** Optional: carry a selected excerpt (or the whole document) to the native chat. */
  readonly onTargetDoc?: (
    artifactKey: ProductDocTargetKey,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
  /** A completed AI result that conflicts with manual edits to this stage. */
  readonly docConflict?: DocRunConflict | null
  readonly onApplyConflict?: () => void
  readonly onKeepConflict?: () => void
}) {
  const {
    step, doc, knowledgeConfirmed, archivedDoc, connected, aiReason, runState, runStep,
    extractState, targetBusy, onEdit, onStartManual, onGenerate, onConfirm, onNext, onCancel, onTargetDoc,
    docConflict, onApplyConflict, onKeepConflict,
  } = props
  const docLabel = STAGE_DOC_LABELS[step]
  const stageTitle = `阶段 ${step + 1} · ${ARTIFACT_TITLES[step]}`
  const artifactKey: ProductDocTargetKey = step === 0 ? 'knowledge' : 'insights'
  const description = step === 0
    ? '把当前产品草稿与引用资料整理为《产品知识母文档》：忠实原始资料，标注来源、缺口与冲突，本阶段不做营销风险删除。'
    : '基于已确认的母文档反推 3–5 类核心用户、6–8 个具体消费场景与 3 组优先组合，形成《产品用户洞察确认卡》。结构化洞察报告只展示官方会话返回并经校验的字段。'
  const gateOpen = step === 0 || knowledgeConfirmed
  const gateMessage = step === 1 ? '请先确认阶段 1《产品知识母文档》，才能生成并进入阶段 2。' : ''
  const busyHere = runState === 'running' && runStep === step
  const canRun = connected && runState !== 'running' && extractState !== 'running' && gateOpen
  const runTitle = !connected
    ? aiReason
    : !gateOpen
      ? gateMessage
      : busyHere
        ? '本阶段正在执行，请等待官方会话回填'
        : '由当前空间官方会话生成真实结果'
  const stateLabel = doc ? (doc.confirmed ? '已确认' : doc.stale ? '上游已更新' : '待确认') : '待生成'
  const stateClass = doc ? (doc.confirmed ? 'is-ok' : doc.stale ? 'is-warn' : 'is-draft') : 'is-empty'
  const docMeta = doc
    ? [
        doc.origin === 'manual' ? '本人编辑' : 'AI 生成',
        formatAnalysisTime(doc.meta.generatedAt),
      ].filter(Boolean).join(' · ')
    : ''
  const StageIcon = step === 0 ? FileText : Users
  return (
    <div
      className="ph-stage"
      data-product-stage={step}
      data-product-stage-state={doc ? (doc.confirmed ? 'confirmed' : 'awaiting-confirm') : 'empty'}
      data-product-skill={studioBinding(step === 0 ? 'product-hub:knowledge' : 'product-hub:insights')}
    >
      <div className="ph-stageHead">
        <div className="ph-stageHeadMain">
          <span className="ph-stageIcon" aria-hidden="true"><StageIcon size={16} /></span>
          <div>
            <h3 className="ph-stageTitle">{stageTitle}</h3>
            <p className="ph-stageDesc">{description}</p>
          </div>
        </div>
        <span className={`ph-chip ${stateClass}`} data-product-stage-chip={step}>{stateLabel}</span>
      </div>
      {!gateOpen ? (
        <p className="ph-gate" role="note" data-product-stage-gate={step}>
          <AlertTriangle size={13} aria-hidden="true" />
          <span>{gateMessage}</span>
        </p>
      ) : null}
      {doc?.stale ? (
        <p className="ph-gate ph-gate--warn" role="note">
          <AlertTriangle size={13} aria-hidden="true" />
          <span>上游资料已更新，这份结果基于旧版本生成，建议重新生成后再确认。</span>
        </p>
      ) : null}
      {docConflict && docConflict.step === step ? (
        <div className="ph-gate ph-gate--warn" role="alert" data-product-doc-conflict={step}>
          <AlertTriangle size={13} aria-hidden="true" />
          <span>{docConflict.message}</span>
          {onApplyConflict ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onApplyConflict}
              data-product-conflict-apply={step}
            >
              采用 AI 结果（覆盖当前内容）
            </Button>
          ) : null}
          {onKeepConflict ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onKeepConflict}
              data-product-conflict-keep={step}
            >
              保留当前内容
            </Button>
          ) : null}
        </div>
      ) : null}
      {step === 1 && doc ? <InsightReportView report={doc.report} /> : null}
      {doc ? (
        <>
          <ProductDocTargetField
            docKey={artifactKey}
            artifactTitle={ARTIFACT_TITLES[step]}
            docLabel={docLabel}
            value={doc.content}
            hint={docMeta}
            targetDisabled={runState === 'running' || extractState === 'running'}
            targetBusy={targetBusy}
            onEdit={onEdit}
            onTarget={onTargetDoc
              ? (excerpt, mode) => onTargetDoc(artifactKey, excerpt, mode)
              : undefined}
          />
          <MarkdownSectionView
            content={doc.content}
            title={step === 0 ? '母文档章节视图' : '洞察卡原文章节视图'}
            dataKind={artifactKey}
          />
          {doc.confirmed ? (
            <p className="ph-confirmedLine" data-product-confirmed-at={step}>
              <Check size={13} aria-hidden="true" />
              <span>已由你确认{formatAnalysisTime(doc.confirmedAt) ? ` · ${formatAnalysisTime(doc.confirmedAt)}` : ''}；后续阶段以这份内容为准。</span>
            </p>
          ) : null}
          {archivedDoc ? (
            <p className="ph-artifactLine" data-product-artifact-archive-info={artifactKey}>
              <Check size={13} aria-hidden="true" />
              <span>
                已归档入库 · 修订 {archivedDoc.revision}
              </span>
            </p>
          ) : (
            <p className="ph-hint" data-product-artifact-archive-info={artifactKey}>
              尚未归档入库；可在下方成果卡中导出或归档。
            </p>
          )}
        </>
      ) : (
        <div className="ph-emptyDoc">
          <p>
            {gateOpen
              ? `尚未生成《${docLabel}》。点击下方按钮，由当前空间的官方会话真实执行并把结果回填到这里；也可以直接在本阶段手写内容（会标注「本人编辑」）。`
              : `尚未生成《${docLabel}》。请先完成并确认阶段 ${step}，再回到本阶段生成。`}
          </p>
          {gateOpen ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={onStartManual}
            >
              直接手写本阶段
            </Button>
          ) : null}
        </div>
      )}
      <div className="ph-stageActions">
        {doc ? (
          <Button
            variant="secondary"
            disabled={!canRun}
            title={runTitle}
            onClick={onGenerate}
            data-product-generate={step}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>{busyHere ? '生成中…' : '重新生成'}</span>
          </Button>
        ) : (
          <Button
            variant="primary"
            disabled={!canRun}
            title={runTitle}
            onClick={onGenerate}
            data-product-generate={step}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{busyHere ? '生成中…' : `生成《${docLabel}》`}</span>
          </Button>
        )}
        {doc ? (
          <Button
            variant="primary"
            disabled={doc.confirmed || !doc.content.trim() || runState === 'running' || Boolean(doc.stale)}
            title={
              doc.confirmed
                ? '本阶段已确认'
                : doc.stale
                  ? '上游已更新，请重新生成后再确认'
                  : '确认本阶段后才会进入下一阶段'
            }
            onClick={onConfirm}
            data-product-confirm={step}
          >
            <Check size={13} aria-hidden="true" />
            <span>{doc.confirmed ? '本阶段已确认' : '确认本阶段'}</span>
          </Button>
        ) : null}
        {doc?.confirmed ? (
          <Button variant="secondary" onClick={onNext}>
            <span>查看下一阶段 →</span>
          </Button>
        ) : null}
        {busyHere ? (
          <Button variant="secondary" onClick={onCancel}>取消执行</Button>
        ) : null}
        {doc && !doc.confirmed ? (
          <span className="ph-hint">确认本阶段只进入下一步；归档入库需在顶栏归档菜单单独确认。</span>
        ) : null}
      </div>
    </div>
  )
}
