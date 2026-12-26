/**
 * 一句话自我介绍与 AI 补全入口（受控视图）。
 */
import { IconSparkles } from '../components/icons.tsx'
import { Wand2 } from 'lucide-react'
import { INTRO_TEXT_MAX } from '../options.ts'
import type { PersonaAiState } from '../types.ts'
import type { PersonaTargetHandler } from '../target-draft.ts'
import { usePersonaTextTarget } from '../hooks/usePersonaTextTarget.ts'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaIntroCard(props: {
  readonly introText: string
  readonly aiState: PersonaAiState
  readonly aiMessage: string
  readonly onIntroChange: (value: string) => void
  readonly onClear: () => void
  readonly onGenerate: () => void
  readonly targetDisabled?: boolean
  /** Another persona handoff is in flight; keep editing available. */
  readonly targetBusy?: boolean
  /** Optional: carry a selected excerpt (or the whole intro) to the native chat. */
  readonly onTarget?: PersonaTargetHandler
}) {
  const {
    introText, aiState, aiMessage, onIntroChange, onClear, onGenerate,
    targetDisabled = false, targetBusy = false, onTarget,
  } = props
  const target = usePersonaTextTarget({
    kind: 'intro',
    value: introText,
    disabled: targetDisabled,
    onTarget,
  })
  return (
    <section className="persona-intro-card" aria-label="用几句话介绍自己">
      <div className="persona-intro-card__cover">
        <span className="persona-intro-card__step">01 / 开口</span>
        <h2>用几句话介绍自己</h2>
        <p>像平时聊天一样说就好，不用逐项填表。</p>
      </div>
      <div className="persona-intro-card__body">
        <p className="persona-intro-card__prompt">可以从三件事说起：你是谁、在做什么、通常帮谁。</p>
        <TextArea
          ref={target.inputRef}
          rows={9}
          aria-label="自我介绍"
          data-persona-intro-input=""
          value={introText}
          maxLength={INTRO_TEXT_MAX}
          placeholder="用几句话介绍自己或这个角色，可留空稍后再写。"
          onChange={(event) => onIntroChange(event.target.value)}
          onMouseUp={target.rememberSelection}
          onKeyUp={target.rememberSelection}
          onSelect={target.rememberSelection}
        />
        <div className="persona-intro-card__row">
          {onTarget ? (
            <Button
              variant="secondary"
              size="sm"
              data-persona-target-pick="intro"
              aria-label="指哪改：一句话自我介绍"
              disabled={targetDisabled || targetBusy || target.targeting || !introText.trim()}
              title="先选中文中的一小段，或在未选中时带入整段；只带位置与节选，不自动补全、确认、归档或发送"
              icon={<Wand2 size={12} aria-hidden="true" />}
              onMouseDown={target.rememberSelection}
              onClick={() => void target.handleTarget()}
            >
              {target.targeting ? '正在带入…' : '指哪改'}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={onClear}
          >
            清空
          </Button>
        </div>
        {onTarget && target.targetNote ? (
          <p className="persona-intro-card__status" role="status" data-persona-target-note="intro">
            {target.targetNote}
          </p>
        ) : null}
        <div className="persona-intro-card__submitRow">
          <Button
            variant="primary"
            data-persona-generate=""
            disabled={aiState === 'running'}
            onClick={onGenerate}
          >
            <IconSparkles size={16} />
            <span>{aiState === 'running' ? '正在补全…' : 'AI 补全人设'}</span>
          </Button>
        </div>
        <p className="persona-intro-card__status" role="status">{aiMessage}</p>
      </div>
    </section>
  )
}
