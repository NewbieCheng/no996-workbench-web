import type { RefObject } from 'react'
import { Send, X } from 'lucide-react'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import {
  DISPATCH_LIMITS,
  type CompiledTeamDispatch,
  type TeamDispatchContext,
  type TeamDispatchQuickKind,
  type TeamDispatchReference,
} from '../dispatchInstruction.ts'
import type { DispatchBackground, DispatchReceipt } from './types.ts'
import {
  DISPATCH_CARD_STYLE,
  DISPATCH_FIELD_STYLE,
  DISPATCH_INPUT_STYLE,
  DISPATCH_LABEL_STYLE,
  DISPATCH_OVERLAY_STYLE,
  DISPATCH_PILL,
  DISPATCH_PILL_PRIMARY,
} from './styles.ts'

export interface DispatchDialogProps {
  readonly plan: TeamArchitecture
  readonly quickKind: TeamDispatchQuickKind
  readonly fresh: boolean
  readonly occupied: boolean
  readonly root: string
  readonly starting: boolean
  readonly receipt: DispatchReceipt | null
  readonly newRoundRequired: boolean
  readonly background: DispatchBackground
  readonly instruction: string
  readonly deliverables: string
  readonly acceptance: string
  readonly error: string
  readonly attempted: boolean
  readonly blockers: readonly string[]
  readonly references: readonly TeamDispatchReference[]
  readonly refKeys: readonly string[]
  readonly preview: CompiledTeamDispatch
  readonly dispatchContext?: TeamDispatchContext | null
  readonly dialogRef: RefObject<HTMLDivElement>
  readonly textareaRef: RefObject<HTMLTextAreaElement>
  readonly onClose: () => void
  readonly onConfirm: () => void
  readonly onInstructionChange: (value: string) => void
  readonly onDeliverablesChange: (value: string) => void
  readonly onAcceptanceChange: (value: string) => void
  readonly onBackgroundChange: (patch: Partial<DispatchBackground>) => void
  readonly onNewRoundChange: () => void
  readonly onToggleReference: (key: string, checked: boolean) => void
}

/**
 * Controlled "按当前架构派工" confirmation dialog.
 * It only collects explicit user-confirmed fields; the parent owns one-shot
 * submission, receipt display and focus/Escape cleanup.
 */
export function DispatchDialog({
  plan,
  quickKind,
  fresh,
  occupied,
  root,
  starting,
  receipt,
  newRoundRequired,
  background,
  instruction,
  deliverables,
  acceptance,
  error,
  attempted,
  blockers,
  references,
  refKeys,
  preview,
  dispatchContext,
  dialogRef,
  textareaRef,
  onClose,
  onConfirm,
  onInstructionChange,
  onDeliverablesChange,
  onAcceptanceChange,
  onBackgroundChange,
  onNewRoundChange,
  onToggleReference,
}: DispatchDialogProps) {
  return (
    <div
      className="no996-s3__dispatchOverlay"
      data-stage3-dispatch-overlay=""
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      style={DISPATCH_OVERLAY_STYLE}
    >
      <div
        ref={dialogRef}
        className="no996-s3__dispatchDialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="no996-s3-dispatch-title"
        data-stage3-dispatch-dialog=""
        tabIndex={-1}
        style={DISPATCH_CARD_STYLE}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            <strong id="no996-s3-dispatch-title" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.35 }}>按当前架构派工</strong>
            <span style={{ fontSize: 12, color: 'var(--s3-ink-2)', lineHeight: 1.5 }}>独立于官方对话输入框：先填写并核对指令，确认后只派发一次。</span>
          </div>
          <button type="button" className="no996-s3__moreBtn" aria-label="关闭派工确认" title="关闭" disabled={starting} onClick={onClose}>
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {receipt ? (
          <div data-stage3-dispatch-last-receipt="" style={{ padding: '7px 10px', borderRadius: 10, border: '1px solid #b9e2cc', background: '#e9f8f0', color: '#14603f', fontSize: 11.5, lineHeight: 1.55 }}>
            上次派工回执：已受理 {receipt.taskIds.length} 项任务（{receipt.architectureName}，任务 {receipt.taskIds.join('、')}）。受理不代表任务已完成。
          </div>
        ) : null}

        <div data-stage3-dispatch-recipient="" style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--s3-border)', background: 'var(--s3-surface-hi)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <span style={DISPATCH_PILL_PRIMARY}>将发给：团队主管</span>
            <span style={DISPATCH_PILL}>当前架构：{TEAM_ARCHITECTURES[plan].name}</span>
            {plan === 'quick' ? <span style={DISPATCH_PILL}>类型：{quickKind === 'image' ? '图片创作' : '文本创作'}</span> : null}
          </div>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink-2)' }}>
            {TEAM_ARCHITECTURES[plan].description}。{fresh || !root
              ? '确认后将新建空白主管会话并派工，不改动现有工作群。'
              : occupied
                ? '当前工作群已有成员或任务，直接确认会被后端拒绝；请勾选下方「改为新建一轮」。'
                : '确认后由当前主管会话一次性派工；若该会话已有对话、成员或任务，后端会拒绝，不会重排旧群。'}
          </p>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink-2)' }}>
            分工：{TEAM_ARCHITECTURES[plan].steps.map(step => `${step.name}${step.after.length ? `（前置：${step.after.map(id => TEAM_ARCHITECTURES[plan].steps.find(item => item.id === id)?.name ?? id).join('、')}）` : ''}`).join('；')}
          </p>
          {newRoundRequired ? (
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, lineHeight: 1.55, color: 'var(--s3-ink)', cursor: 'pointer' }}>
              <input type="checkbox" checked={false} disabled={starting} data-stage3-dispatch-new-round="" onChange={onNewRoundChange} style={{ marginTop: 3 }} />
              <span>改为新建一轮空白主管会话（旧群保持不变）</span>
            </label>
          ) : null}
        </div>

        <label style={DISPATCH_FIELD_STYLE}>
          <span style={DISPATCH_LABEL_STYLE}>工作指令 <span style={{ color: 'var(--s3-accent)' }}>*</span></span>
          <textarea
            ref={textareaRef}
            data-stage3-dispatch-instruction=""
            aria-label="工作指令"
            value={instruction}
            onChange={(event) => onInstructionChange(event.currentTarget.value)}
            placeholder="写明任务对象、目标、数量、风格与禁忌。例如：为通勤杯新品写 3 条小红书标题，每条不超过 20 字，不使用绝对化用语。"
            rows={4}
            maxLength={DISPATCH_LIMITS.instruction}
            disabled={starting}
            style={{ ...DISPATCH_INPUT_STYLE, minHeight: 96, resize: 'vertical', lineHeight: 1.6 }}
          />
          <span style={{ alignSelf: 'flex-end', fontSize: 11, color: 'var(--s3-ink-3)' }}>{instruction.trim().length}/{DISPATCH_LIMITS.instruction}</span>
        </label>

        <details style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: '8px 12px', background: 'var(--s3-surface)' }}>
          <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600, lineHeight: 1.5 }}>交付物、验收标准与背景（可选）</summary>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              <label style={DISPATCH_FIELD_STYLE}>
                <span style={DISPATCH_LABEL_STYLE}>交付物（每行一项）</span>
                <textarea
                  data-stage3-dispatch-deliverables=""
                  aria-label="交付物"
                  value={deliverables}
                  onChange={(event) => onDeliverablesChange(event.currentTarget.value)}
                  placeholder="留空则按当前架构生成默认交付清单"
                  rows={3}
                  disabled={starting}
                  style={{ ...DISPATCH_INPUT_STYLE, resize: 'vertical' }}
                />
              </label>
              <label style={DISPATCH_FIELD_STYLE}>
                <span style={DISPATCH_LABEL_STYLE}>验收标准（每行一项）</span>
                <textarea
                  data-stage3-dispatch-acceptance=""
                  aria-label="验收标准"
                  value={acceptance}
                  onChange={(event) => onAcceptanceChange(event.currentTarget.value)}
                  placeholder="留空则使用默认验收清单（含架构对应的审核/图片要求）"
                  rows={3}
                  disabled={starting}
                  style={{ ...DISPATCH_INPUT_STYLE, resize: 'vertical' }}
                />
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <label style={DISPATCH_FIELD_STYLE}>
                <span style={DISPATCH_LABEL_STYLE}>项目（背景，选填）</span>
                <input
                  data-stage3-dispatch-project=""
                  aria-label="项目背景"
                  type="text"
                  value={background.project}
                  onChange={(event) => onBackgroundChange({ project: event.currentTarget.value })}
                  placeholder="例如：通勤杯新品"
                  disabled={starting}
                  style={DISPATCH_INPUT_STYLE}
                />
              </label>
              <label style={DISPATCH_FIELD_STYLE}>
                <span style={DISPATCH_LABEL_STYLE}>页面 / 业务页（选填）</span>
                <input
                  data-stage3-dispatch-page=""
                  aria-label="页面背景"
                  type="text"
                  value={background.page}
                  onChange={(event) => onBackgroundChange({ page: event.currentTarget.value })}
                  placeholder="例如：产品定位"
                  disabled={starting}
                  style={DISPATCH_INPUT_STYLE}
                />
              </label>
              <label style={DISPATCH_FIELD_STYLE}>
                <span style={DISPATCH_LABEL_STYLE}>动作（选填）</span>
                <input
                  data-stage3-dispatch-action=""
                  aria-label="动作背景"
                  type="text"
                  value={background.action}
                  onChange={(event) => onBackgroundChange({ action: event.currentTarget.value })}
                  placeholder="例如：生成定位草案"
                  disabled={starting}
                  style={DISPATCH_INPUT_STYLE}
                />
              </label>
            </div>
            {references.length > 0 ? (
              <fieldset data-stage3-dispatch-references="" style={{ margin: 0, border: '1px solid var(--s3-border)', borderRadius: 10, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <legend style={{ padding: '0 4px', fontSize: 12, fontWeight: 600 }}>本轮资料（仅勾选的已授权资料写入指令）</legend>
                {references.map((reference, index) => {
                  const key = String(index)
                  const usable = reference.authorized === true && reference.isolated !== true
                  const checked = refKeys.includes(key)
                  return (
                    <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 12, lineHeight: 1.5, opacity: usable ? 1 : 0.65 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!usable || starting}
                        data-stage3-dispatch-reference={key}
                        onChange={(event) => onToggleReference(key, event.currentTarget.checked)}
                        style={{ marginTop: 3 }}
                      />
                      <span style={{ minWidth: 0 }}>
                        <span>{reference.label || `参考资料 ${index + 1}`}</span>
                        <span style={{ color: 'var(--s3-ink-3)' }}>
                          {reference.isolated === true ? ' · 需要隔离，不能随全体成员共用的团队指令发出' : reference.authorized !== true ? ' · 尚未授权，不能附带' : reference.detail ? ` · ${reference.detail}` : ' · 已授权'}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            ) : null}
            {dispatchContext?.templateName || dispatchContext?.templateId || dispatchContext?.roleName || dispatchContext?.roleId ? (
              <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.55, color: 'var(--s3-ink-3)' }}>
                来源参考（仅作背景，不改变收件人）：{[dispatchContext.templateName || dispatchContext.templateId, dispatchContext.roleName || dispatchContext.roleId].filter(Boolean).join(' · ')}
              </p>
            ) : null}
          </div>
        </details>

        {error ? (
          <div role="alert" data-stage3-dispatch-error="" style={{ padding: '8px 10px', borderRadius: 10, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12, lineHeight: 1.55 }}>
            {error}
          </div>
        ) : null}
        {(attempted || instruction.trim().length > 0 || newRoundRequired) && blockers.length > 0 ? (
          <ul data-stage3-dispatch-issues="" role="alert" style={{ margin: 0, padding: '8px 10px 8px 26px', borderRadius: 10, border: '1px solid #f1d39b', background: '#fff7e6', color: '#7d4c00', fontSize: 12, lineHeight: 1.55 }}>
            {blockers.map(issue => <li key={issue}>{issue}</li>)}
          </ul>
        ) : null}

        <div style={DISPATCH_FIELD_STYLE}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <span style={DISPATCH_LABEL_STYLE}>派工指令预览 <span style={{ fontWeight: 500, color: 'var(--s3-ink-3)', fontSize: 11.5 }}>（确认后原样作为 instruction 交给现有派工流程）</span></span>
            <span style={{ fontSize: 11, color: 'var(--s3-ink-3)' }}>
              {preview.usedDefaultDeliverables ? '交付物使用默认清单' : '交付物使用自定义清单'} · {preview.usedDefaultAcceptance ? '验收使用默认清单' : '验收使用自定义清单'}
              {preview.includedReferences > 0 ? ` · 已授权资料 ${preview.includedReferences} 项` : ''}
            </span>
          </div>
          <pre
            data-stage3-dispatch-preview=""
            aria-label="派工指令预览"
            style={{
              margin: 0, padding: '10px 12px', maxHeight: 210, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              borderRadius: 10, border: '1px solid var(--s3-border)', background: 'var(--s3-surface-hi)', color: 'var(--s3-ink)',
              fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)', fontSize: 11.5, lineHeight: 1.65,
            }}
          >
            {preview.text}
          </pre>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11.5, lineHeight: 1.5, color: 'var(--s3-ink-2)' }}>
            确认后只调用一次现有派工流程；成功后显示真实受理回执。若超时或冲突，请先核对任务看板，系统不会自动重发。
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
            <button type="button" className="no996-s3__btn" disabled={starting} onClick={onClose}>取消</button>
            <button
              type="button"
              className="no996-s3__btn no996-s3__btn--primary"
              data-stage3-dispatch-confirm=""
              disabled={starting || blockers.length > 0}
              aria-busy={starting}
              onClick={onConfirm}
            >
              <Send size={13} strokeWidth={1.9} aria-hidden="true" />
              <span>{starting ? '正在派工…' : '确认派工（发给团队主管）'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
