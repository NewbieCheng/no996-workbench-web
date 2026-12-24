/**
 * 自由输入产品资料与识别候选的受控视图。
 *
 * 只接收 props：原始输入、识别状态与候选；不保存第二份状态、不自己发请求。
 * 候选默认全部未勾选，用户显式勾选并点击“确认写入所选”后由页面写入草稿。
 */
import { Sparkles } from 'lucide-react'
import { Button, Checkbox, Input, TextArea } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  EXTRACTION_FIELD_LABELS,
  EXTRACTION_VALUE_LIMITS,
} from './extraction.ts'
import type {
  ExtractionBatch,
  ExtractionFieldKey,
  ExtractState,
} from './types.ts'

export interface ProductIntakePanelProps {
  readonly text: string
  readonly maxLength: number
  readonly connected: boolean
  readonly unavailableReason: string
  readonly blockedReason?: string
  readonly runState: ExtractState
  readonly runMessage: string
  readonly batch: ExtractionBatch | null
  readonly existingValueOf: (field: ExtractionFieldKey) => string
  readonly onTextChange: (text: string) => void
  readonly onExtract: () => void
  readonly onCancel: () => void
  readonly onToggle: (id: string) => void
  readonly onUpdate: (id: string, patch: { readonly value?: string }) => void
  readonly onSelectAll: (selected: boolean) => void
  readonly onApply: () => void
  readonly onDismiss: () => void
}

export function ProductIntakePanel(props: ProductIntakePanelProps) {
  const {
    text,
    maxLength,
    connected,
    unavailableReason,
    blockedReason,
    runState,
    runMessage,
    batch,
    existingValueOf,
    onTextChange,
    onExtract,
    onCancel,
    onToggle,
    onUpdate,
    onSelectAll,
    onApply,
    onDismiss,
  } = props
  const running = runState === 'running'
  const candidates = batch?.candidates ?? []
  const selectedCount = candidates.filter((candidate) => candidate.selected).length
  const extractTitle = !connected
    ? unavailableReason
    : blockedReason
      ? blockedReason
      : running
        ? '本产品正在进行识别，请等待或取消'
        : !text.trim()
          ? '请先粘贴或输入产品资料'
          : '由当前空间官方会话调用 Skill no996-studio-product-extract 识别带原文依据的字段候选'
  return (
    <div className="ph-intake" data-product-intake="">
      <div className="ph-intakeHead">
        <h4 className="ph-subTitle">自由输入产品资料</h4>
        <span className="ph-hint ph-intakeCount">{text.length}/{maxLength}</span>
      </div>
      <p className="ph-hint">
        粘贴产品介绍、规格、价格、证书资质或原始素材；点「识别产品信息」走当前空间官方会话。
        只映射已有可保存字段，每条候选附原文依据；原始输入会保留在本产品草稿中。
      </p>
      <TextArea
        className="ph-plainTextarea"
        containerClassName="ph-plainField"
        textareaClassName="rv-textarea ph-intakeText"
        rows={4}
        value={text}
        maxLength={maxLength}
        spellCheck={false}
        placeholder="例如：产品名称、材质容量、日常价格、检测报告编号、原始卖点描述…"
        aria-label="自由输入产品资料"
        data-product-intake-text=""
        onChange={(event) => onTextChange(event.currentTarget.value)}
      />
      <div className="ph-intakeActions">
        <Button
          variant="primary"
          className="rv-primaryBtn"
          disabled={!connected || running || Boolean(blockedReason) || !text.trim()}
          title={extractTitle}
          onClick={onExtract}
          data-product-extract=""
        >
          <Sparkles size={13} aria-hidden="true" />
          <span>{running ? '识别中…' : '识别产品信息'}</span>
        </Button>
        {running ? (
          <Button variant="outline" className="rv-btn" onClick={onCancel} data-product-extract-cancel="">
            取消识别
          </Button>
        ) : null}
        <span className="ph-hint">识别只生成候选，未确认不会写入或覆盖草稿。</span>
      </div>
      {runState !== 'idle' || runMessage ? (
        <p
          className="rv-notice ph-run"
          role={runState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-product-extract-state={runState}
        >
          {runMessage}
        </p>
      ) : null}
      {batch && candidates.length > 0 ? (
        <section className="ph-candidates ph-extractList" data-product-extract-candidates={candidates.length} aria-label="识别字段候选">
          <div className="ph-subHead">
            <h4 className="ph-subTitle">识别字段候选（{candidates.length}）· 尚未写入草稿</h4>
            <span className="ph-extractBulk">
              <Button variant="outline" size="sm" className="rv-btn rv-btn--sm" onClick={() => onSelectAll(true)}>全选</Button>
              <Button variant="outline" size="sm" className="rv-btn rv-btn--sm" onClick={() => onSelectAll(false)}>取消全选</Button>
            </span>
          </div>
          <p className="ph-hint">
            每条候选都带原文引用；只有勾选并点击「确认写入所选」才会更新对应字段，未勾选的字段保持原样。
            候选 30 分钟内有效；切换产品或修改原始资料后自动作废。
          </p>
          {batch.candidates.map((candidate, index) => {
            const existing = candidate.field === 'sellingPoint' ? '' : existingValueOf(candidate.field)
            const fieldLabel = EXTRACTION_FIELD_LABELS[candidate.field]
            return (
              <div
                className="ph-extractItem"
                key={candidate.id}
                data-extract-candidate={candidate.field}
                data-extract-candidate-id={candidate.id}
              >
                <div className="rv-screenHead">
                  <Checkbox
                    checked={candidate.selected}
                    onChange={() => onToggle(candidate.id)}
                    aria-label={`选择识别字段 ${fieldLabel} ${index + 1}`}
                    className="rv-checkRow"
                    containerClassName="ph-plainCheckbox"
                    label={<span className="ph-extractField">{fieldLabel}</span>}
                  />
                  <Input
                    className="ph-plainInput"
                    containerClassName="ph-plainField"
                    inputClassName="rv-input"
                    type="text"
                    value={candidate.value}
                    maxLength={EXTRACTION_VALUE_LIMITS[candidate.field]}
                    placeholder={`候选${fieldLabel}`}
                    aria-label={`候选字段 ${fieldLabel} 值`}
                    onChange={(event) => onUpdate(candidate.id, { value: event.currentTarget.value })}
                  />
                </div>
                <p className="ph-extractQuote" data-extract-quote="">
                  <span className="ph-extractQuoteLabel">原文依据：</span>
                  {candidate.quote}
                </p>
                {existing && existing !== candidate.value ? (
                  <p className="ph-extractCurrent">当前草稿：{existing}（勾选并确认后将替换为上方候选）</p>
                ) : null}
                {candidate.field === 'sellingPoint' ? (
                  <p className="ph-extractCurrent">确认后追加到核心卖点，依据使用上面的原文引用；达到上限或重复时跳过。</p>
                ) : null}
              </div>
            )
          })}
          <div className="ph-stageActions">
            <Button
              variant="primary"
              className="rv-primaryBtn"
              disabled={selectedCount === 0}
              onClick={onApply}
              data-product-extract-apply=""
            >
              确认写入所选（{selectedCount}）
            </Button>
            <Button variant="outline" className="rv-btn" onClick={onDismiss} data-product-extract-dismiss="">
              放弃候选
            </Button>
            <span className="ph-hint">写入只影响勾选字段；原始输入保持不变。</span>
          </div>
        </section>
      ) : null}
    </div>
  )
}
