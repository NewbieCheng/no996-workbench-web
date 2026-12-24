/** Controlled memory evidence / proposal-diff / auto-settings views. */
import { Fragment } from 'react'
import { Button, Input, Switch } from '../../../../../shared/workbench-ui/client/ui'
import { autoStageCounts } from './auto-model'
import type { AutoSettingsForm } from './types'
export function AutoStageChain({ turn }: { turn: any }) {
  const counts = autoStageCounts(turn)
  const steps: Array<{ key: 'retrieved' | 'assembled' | 'carried' | 'referenced'; label: string }> = [
    { key: 'retrieved', label: '检索命中' },
    { key: 'assembled', label: '已组装' },
    { key: 'carried', label: '已实际携带' },
    { key: 'referenced', label: '回答引用' },
  ]
  return (
    <div
      className="nwm-auto-chain"
      data-nwm-auto-chain=""
      role="group"
      aria-label={`本轮阶段证据：检索命中 ${counts.retrieved}，已组装 ${counts.assembled}，已实际携带 ${counts.carried}，回答引用 ${counts.referenced}`}
    >
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          {index > 0 ? (
            <span className="nwm-auto-chain__arrow" aria-hidden="true">
              →
            </span>
          ) : null}
          <span className={`nwm-auto-chain__step nwm-auto-chain__step--${step.key}`} data-nwm-stage={step.key}>
            {step.label} <b data-nwm-count={step.key}>{counts[step.key]}</b>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

export function ProposalDiff({ changes }: { changes: any[] }) {
  if (changes.length === 0) return null
  return (
    <div className="nwm-diff" data-nwm-proposal-diff="">
      {changes.map((change: any) => (
        <div key={change.field} className="nwm-diff__row">
          <span className="nwm-diff__field">{change.field}</span>
          <div className="nwm-diff__cols">
            <div>
              <span className="nwm-diff__label">旧</span>
              <pre className="nwm-diff__before">{typeof change.before === 'string' ? change.before : JSON.stringify(change.before, null, 2)}</pre>
            </div>
            <div>
              <span className="nwm-diff__label">新</span>
              <pre className="nwm-diff__after">{typeof change.after === 'string' ? change.after : JSON.stringify(change.after, null, 2)}</pre>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function AutoSettingsFormView({
  form,
  disabled,
  busy,
  onPatch,
  onSave,
  footerNote,
}: {
  form: AutoSettingsForm
  disabled?: boolean
  busy?: boolean
  onPatch: (patch: Partial<AutoSettingsForm>) => void
  onSave: () => void
  footerNote?: string
}) {
  const controlsDisabled = disabled === true || busy === true
  return (
    <div className="nwm-auto-form nwm-auto-form--user" data-nwm-auto-form="">
      <div className="nwm-auto-row" data-nwm-auto-setting="autoRecall">
        <div className="nwm-auto-row__copy">
          <b>自动查找相关记忆</b>
          <small>回答前，AI 会在你允许的范围内查找相关记忆和资料。</small>
        </div>
        <Switch
          checked={form.autoRecall}
          onChange={(next) => onPatch({ autoRecall: next })}
          label="自动查找相关记忆"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row" data-nwm-auto-setting="shortNotes">
        <div className="nwm-auto-row__copy">
          <b>临时保存对话摘要</b>
          <small>对话完成后，暂存目标、结果和待办事项。到期自动失效，不会写入长期记忆。</small>
        </div>
        <Switch
          checked={form.shortNotes}
          onChange={(next) => onPatch({ shortNotes: next })}
          label="临时保存对话摘要"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row" data-nwm-auto-setting="autoAggregate">
        <div className="nwm-auto-row__copy">
          <b>允许把对话中的资料加入知识库收集箱</b>
          <small>开启后把待确认的对话摘要放入知识库收集箱，不复制完整对话；仍需在具体对话右侧栏开启。</small>
        </div>
        <Switch
          checked={form.autoAggregate}
          onChange={(next) => onPatch({ autoAggregate: next })}
          label="允许把对话中的资料加入知识库收集箱"
          disabled={controlsDisabled}
        />
      </div>
      <div className="nwm-auto-row">
        <div className="nwm-auto-row__copy">
          <b>摘要保留天数</b>
          <small>可设置 1 到 365 天，到期后不再使用这份摘要。</small>
        </div>
        <Input
          containerClassName="nwm-auto-days"
          type="number"
          min={1}
          max={365}
          step={1}
          inputMode="numeric"
          data-nwm-auto-setting="retentionDays"
          value={form.retentionDays}
          onChange={(event) => onPatch({ retentionDays: event.target.value })}
          disabled={controlsDisabled}
          aria-label="摘要保留天数"
        />
      </div>
      <div className="nwm-auto-form__actions">
        <Button
          variant="primary"
          size="md"
          data-nwm-action="save-auto-settings"
          onClick={onSave}
          disabled={controlsDisabled}
          loading={busy === true}
        >
          {busy ? '保存中…' : '保存自动记忆设置'}
        </Button>
        {footerNote ? <span className="nwm-muted">{footerNote}</span> : null}
      </div>
    </div>
  )
}
