/**
 * 阶段 3 详情受控视图：核心卖点与依据、AI 候选卖点编辑/勾选、确认与提炼入口。
 * 卖点增删改与候选采用都由页面注入回调和唯一草稿状态。
 */
import {
  AlertTriangle,
  Check,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import {
  StudioFormField,
} from '../../shared/studio-ui.tsx'
import { Button, Checkbox, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { studioBinding } from '../../../studio-action.ts'
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
} from '../../../pages/foundation-model.ts'
import { ARTIFACT_TITLES } from '../options.ts'
import {
  formatAnalysisTime,
} from '../model.ts'
import type { SellingPointsStatus } from '../model.ts'
import type { ProductArtifact } from '../artifacts.ts'
import type {
  ExtractState,
  ProductAnalysisState,
  ProductHubForm,
  SellingPointCandidate,
} from '../types.ts'
import type { RunPhase } from '../view-model.ts'

export function ProductSellingPointsStage(props: {
  readonly form: ProductHubForm
  readonly analysis: ProductAnalysisState
  readonly pointsStatus: SellingPointsStatus
  readonly pointsArtifact: ProductArtifact
  readonly connected: boolean
  readonly aiReason: string
  readonly runState: RunPhase
  readonly runStep: 0 | 1 | 2 | null
  readonly extractState: ExtractState
  readonly candidates: readonly SellingPointCandidate[]
  readonly pointsExpanded: boolean
  readonly candidatesExpanded: boolean
  readonly onPointsExpandedChange: (open: boolean) => void
  readonly onCandidatesExpandedChange: (open: boolean) => void
  readonly onAddPoint: () => void
  readonly onChangePoint: (id: string, patch: { readonly text?: string; readonly evidence?: string }) => void
  readonly onRemovePoint: (id: string) => void
  readonly onConfirm: () => void
  readonly onExtract: () => void
  readonly onCancel: () => void
  readonly onToggleCandidate: (id: string) => void
  readonly onUpdateCandidate: (id: string, patch: Partial<Pick<SellingPointCandidate, 'text' | 'evidence'>>) => void
  readonly onRemoveCandidate: (id: string) => void
  readonly onAdopt: () => void
  readonly onDismissCandidates: () => void
}) {
  const {
    form, analysis, pointsStatus, pointsArtifact, connected, aiReason, runState, runStep,
    extractState, candidates, pointsExpanded, candidatesExpanded, onPointsExpandedChange,
    onCandidatesExpandedChange, onAddPoint, onChangePoint, onRemovePoint, onConfirm, onExtract,
    onCancel, onToggleCandidate, onUpdateCandidate, onRemoveCandidate, onAdopt, onDismissCandidates,
  } = props
  const busyHere = runState === 'running' && runStep === 2
  const stageThreeOpen = Boolean(analysis.knowledge?.confirmed && analysis.insights?.confirmed)
  const gateMessage = '请先依次确认阶段 1《产品知识母文档》与阶段 2《用户画像与消费场景》，才能开始阶段 3。'
  const canSell = connected && runState !== 'running' && extractState !== 'running' && stageThreeOpen
  const sellTitle = runState === 'running'
    ? '当前有 AI 执行进行中，请等待完成或先取消'
    : !connected
      ? aiReason
      : !stageThreeOpen
        ? gateMessage
        : '调用 Skill no996-studio-product-selling-points 提炼 5–8 条带原文依据的核心卖点候选（旧版 3–5 条结果仍可读）'
  const stageStateLabel = pointsStatus.label
  const stageStateClass = pointsStatus.state === 'confirmed'
    ? 'is-ok'
    : pointsStatus.state === 'stale' || pointsStatus.state === 'review'
      ? 'is-warn'
      : pointsStatus.state === 'empty'
        ? 'is-empty'
        : 'is-draft'
  const stageDataState = pointsStatus.state === 'confirmed'
    ? 'confirmed'
    : pointsStatus.state === 'empty'
      ? 'empty'
      : 'awaiting-confirm'
  const stageThreeHint = !stageThreeOpen
    ? '请先依次确认阶段 1、2，再提炼并确认有依据的核心卖点。'
    : pointsStatus.state === 'confirmed' && pointsStatus.confirmedAt
      ? `核心卖点已由你确认 · ${formatAnalysisTime(pointsStatus.confirmedAt)}。`
      : pointsStatus.reason
  const canConfirmStage = stageThreeOpen
    && pointsStatus.canConfirm
    && runState !== 'running'
    && extractState !== 'running'
  const confirmTitle = pointsStatus.state === 'confirmed'
    ? '阶段 3 已确认'
    : !stageThreeOpen
      ? gateMessage
      : pointsStatus.substantiveCount === 0
        ? '至少需要 1 条同时填写了卖点描述与依据的核心卖点'
        : '确认后完成三步分析；不代表归档入库'
  const primaryPointIndex = Math.max(
    0,
    form.sellingPoints.findIndex((point) => point.text.trim() || point.evidence.trim()),
  )
  const otherPointEntries = form.sellingPoints
    .map((point, index) => ({ point, index }))
    .filter(({ index }) => index !== primaryPointIndex)
  const selectedCandidateCount = candidates.filter((candidate) => candidate.selected).length
  const renderPointRow = (
    sp: (typeof form.sellingPoints)[number],
    idx: number,
  ) => (
    <StudioFormField key={sp.id} label={`核心卖点 ${idx + 1}`} className="ph-itemField">
      <div className="rv-screenCard">
        <div className="rv-screenHead">
          <span className="rv-screenIndex">{idx + 1}</span>
          <Input
            className="ph-plainInput"
            containerClassName="ph-plainField"
            inputClassName="rv-input"
            type="text"
            value={sp.text}
            maxLength={PRODUCT_LIMITS.sellingPointText}
            placeholder="卖点描述（如：陶瓷内胆不串味）"
            aria-label={`核心卖点 ${idx + 1} 描述`}
            onChange={(event) => onChangePoint(sp.id, { text: event.currentTarget.value })}
          />
          <Button
            variant="ghost"
            size="sm"
            className="rv-iconBtn"
            aria-label={`删除核心卖点 ${idx + 1}`}
            onClick={() => onRemovePoint(sp.id)}
            icon={<Trash2 size={13} aria-hidden="true" />}
          />
        </div>
        <Input
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={sp.evidence}
          maxLength={PRODUCT_LIMITS.sellingPointEvidence}
          placeholder="依据 / 实测来源（确认阶段 3 前必填）"
          aria-label={`核心卖点 ${idx + 1} 依据`}
          onChange={(event) => onChangePoint(sp.id, { evidence: event.currentTarget.value })}
        />
      </div>
    </StudioFormField>
  )
  const renderCandidateRow = (candidate: SellingPointCandidate, idx: number) => (
    <StudioFormField
      key={candidate.id}
      label={`AI 候选卖点 ${idx + 1}${idx === 0 ? '（首选）' : ''}`}
      className="ph-itemField"
    >
      <div className="rv-screenCard" data-product-candidate={candidate.id}>
        <div className="rv-screenHead">
          <Checkbox
            checked={candidate.selected}
            onChange={() => onToggleCandidate(candidate.id)}
            aria-label={`选择候选卖点 ${idx + 1}`}
            className="rv-checkRow"
            containerClassName="ph-plainCheckbox"
            label={<span className="rv-screenIndex">{idx + 1}</span>}
          />
          <Input
            className="ph-plainInput"
            containerClassName="ph-plainField"
            inputClassName="rv-input"
            type="text"
            value={candidate.text}
            maxLength={PRODUCT_LIMITS.sellingPointText}
            placeholder="候选卖点描述"
            aria-label={`候选卖点 ${idx + 1} 描述`}
            onChange={(event) => onUpdateCandidate(candidate.id, { text: event.currentTarget.value })}
          />
          <Button
            variant="ghost"
            size="sm"
            className="rv-iconBtn"
            aria-label={`移除候选卖点 ${idx + 1}`}
            onClick={() => onRemoveCandidate(candidate.id)}
            icon={<Trash2 size={13} aria-hidden="true" />}
          />
        </div>
        <Input
          className="ph-plainInput"
          containerClassName="ph-plainField"
          inputClassName="rv-input"
          type="text"
          value={candidate.evidence}
          maxLength={PRODUCT_LIMITS.sellingPointEvidence}
          placeholder="依据 / 原文说明（确认阶段 3 前必须填写；请核对事实后再采用）"
          aria-label={`候选卖点 ${idx + 1} 依据`}
          onChange={(event) => onUpdateCandidate(candidate.id, { evidence: event.currentTarget.value })}
        />
      </div>
    </StudioFormField>
  )
  return (
    <div
      className="ph-stage"
      data-product-stage={2}
      data-product-stage-state={stageDataState}
      data-product-skill={studioBinding('product-hub:generate')}
    >
      <div className="ph-stageHead">
        <div className="ph-stageHeadMain">
          <span className="ph-stageIcon" aria-hidden="true"><Target size={16} /></span>
          <div>
            <h3 className="ph-stageTitle">阶段 3 · {ARTIFACT_TITLES[2]}</h3>
            <p className="ph-stageDesc">
              基于已确认的母文档与洞察卡提炼核心卖点候选（默认突出首选，其余可展开）。至少核对并确认 1 条同时带卖点描述与依据的核心卖点，即可完成三步分析。
            </p>
          </div>
        </div>
        <span className={`ph-chip ${stageStateClass}`} data-product-stage-chip={2}>{stageStateLabel}</span>
      </div>
      {!stageThreeOpen ? (
        <p className="ph-gate" role="note" data-product-stage-gate={2}>
          <AlertTriangle size={13} aria-hidden="true" />
          <span>{gateMessage}</span>
        </p>
      ) : null}
      {pointsStatus.state === 'stale' ? (
        <p className="ph-gate ph-gate--warn" role="note" data-product-selling-points-stale="">
          <AlertTriangle size={13} aria-hidden="true" />
          <span>上游文档已更新，现有核心卖点基于旧版本，请重新核对并确认阶段 3。</span>
        </p>
      ) : null}
      {pointsStatus.state === 'review' ? (
        <p className="ph-gate ph-gate--warn" role="note" data-product-selling-points-review="">
          <AlertTriangle size={13} aria-hidden="true" />
          <span>核心卖点或确认记录已变化，上次确认已失效；请复核后重新确认阶段 3。</span>
        </p>
      ) : null}
      {pointsArtifact.archived ? (
        <p className="ph-artifactLine" data-product-artifact-archive-info="points">
          <Check size={13} aria-hidden="true" />
          <span>
            已归档入库 · 修订 {pointsArtifact.archiveDoc!.revision}
          </span>
        </p>
      ) : (
        <p className="ph-hint" data-product-artifact-archive-info="points">
          尚未归档入库；可在下方成果卡中导出或归档。
        </p>
      )}

      <div className="ph-subBlock" data-product-sub="selling-points">
        <div className="ph-subHead">
          <h4 className="ph-subTitle">
            核心卖点与依据 ({form.sellingPoints.length}/{MAX_SELLING_POINTS})
          </h4>
          <span className={`ph-chip ${stageStateClass}`} data-product-selling-points-chip="">
            {pointsStatus.label}
            {pointsStatus.substantiveCount > 0 ? ` · ${pointsStatus.substantiveCount} 条有依据` : ''}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rv-btn rv-btn--sm"
            disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
            onClick={onAddPoint}
          >
            <Plus size={12} aria-hidden="true" />
            <span>添加卖点</span>
          </Button>
        </div>
        {form.sellingPoints.length > 0 ? (
          <div className="rv-screenList" data-product-selling-points={form.sellingPoints.length}>
            {form.sellingPoints[primaryPointIndex]
              ? renderPointRow(form.sellingPoints[primaryPointIndex]!, primaryPointIndex)
              : null}
            {otherPointEntries.length > 0 ? (
              <details
                className="ph-more"
                data-product-more-points=""
                open={pointsExpanded}
                onToggle={(event) => onPointsExpandedChange(event.currentTarget.open)}
              >
                <summary className="ph-moreSummary">
                  查看其余 {otherPointEntries.length} 条卖点
                  <span className="ph-moreHint">默认先看首选卖点与依据</span>
                </summary>
                <div className="rv-screenList">
                  {otherPointEntries.map(({ point, index }) => renderPointRow(point, index))}
                </div>
              </details>
            ) : null}
          </div>
        ) : (
          <p className="ph-hint">尚无核心卖点：可直接「添加卖点」手写，或由官方会话提炼候选后逐项勾选采用。</p>
        )}
        <div className="ph-stageActions">
          <Button
            variant="primary"
            className="rv-primaryBtn"
            disabled={!canConfirmStage}
            title={confirmTitle}
            onClick={onConfirm}
            data-product-confirm={2}
          >
            <Check size={13} aria-hidden="true" />
            <span>{pointsStatus.state === 'confirmed' ? '本阶段已确认' : '确认本阶段'}</span>
          </Button>
          <Button
            variant="outline"
            className="rv-btn"
            disabled={!canSell}
            title={sellTitle}
            onClick={onExtract}
            data-product-generate={2}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{busyHere && runState === 'running' ? '执行中…' : 'AI 提炼核心卖点'}</span>
          </Button>
          <span className="ph-hint">
            AI 返回 5–8 条有据候选（旧版 3–5 条仍可读）；默认突出首选候选，其余可展开查看。候选需勾选并「采用所选」后才写入核心卖点。
          </span>
        </div>
        <p className="ph-hint" data-product-stage3-hint="">{stageThreeHint}</p>
        {form.sellingPoints.length > 0 && pointsStatus.state !== 'confirmed' ? (
          <p className="ph-hint">至少 1 条卖点同时填写描述与依据后才能确认；确认只完成三步分析，归档入库需在顶栏归档菜单单独确认。</p>
        ) : null}
        {candidates.length > 0 ? (
          <section aria-label="AI 候选卖点" data-product-candidates={candidates.length} className="ph-candidates">
            <h4 className="ph-subTitle">
              AI 候选卖点（{candidates.length}）· 尚未合入表单 · 已选 {selectedCandidateCount}
            </h4>
            <p className="ph-hint">
              默认突出第一候选（首选卖点）；其余候选可展开核对/编辑。候选内容可自由编辑；只有勾选并点击「采用所选」后才会写入上方「核心卖点与依据」。未勾选的候选不会改动表单；缺少描述或依据的候选不会被采用。
            </p>
            <div className="rv-screenList">
              {candidates[0] ? renderCandidateRow(candidates[0], 0) : null}
              {candidates.length > 1 ? (
                <details
                  className="ph-more"
                  data-product-more-candidates=""
                  open={candidatesExpanded}
                  onToggle={(event) => onCandidatesExpandedChange(event.currentTarget.open)}
                >
                  <summary className="ph-moreSummary">
                    展开其余 {candidates.length - 1} 条候选
                    <span className="ph-moreHint">默认先看首选候选</span>
                  </summary>
                  <div className="rv-screenList">
                    {candidates.slice(1).map((candidate, offset) => renderCandidateRow(candidate, offset + 1))}
                  </div>
                </details>
              ) : null}
            </div>
            <div className="ph-stageActions">
              <Button
                variant="primary"
                className="rv-primaryBtn"
                disabled={selectedCandidateCount === 0}
                onClick={onAdopt}
              >
                采用所选（{selectedCandidateCount}）
              </Button>
              <Button variant="outline" className="rv-btn" onClick={onDismissCandidates}>放弃候选</Button>
              <span className="ph-hint">只采用同时填写了卖点描述与依据的候选。</span>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
