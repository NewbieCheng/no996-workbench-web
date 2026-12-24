/**
 * 一句话自我介绍与 AI 补全入口（受控视图）。
 */
import { IconSparkles } from '../components/icons.tsx'
import { INTRO_TEXT_MAX } from '../options.ts'
import type { PersonaAiState } from '../types.ts'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaIntroCard(props: {
  readonly introText: string
  readonly aiState: PersonaAiState
  readonly aiMessage: string
  readonly onIntroChange: (value: string) => void
  readonly onClear: () => void
  readonly onGenerate: () => void
}) {
  const { introText, aiState, aiMessage, onIntroChange, onClear, onGenerate } = props
  return (
    <section className="persona-intro-card" aria-label="用几句话介绍自己">
      <div className="persona-intro-card__cover">
        <h2>用几句话介绍自己</h2>
        <p>像平时聊天一样说就好，不用逐项填表。</p>
      </div>
      <div className="persona-intro-card__body">
        <TextArea
          className="persona-plain-textarea"
          containerClassName="persona-plain-field"
          textareaClassName="persona-intro-card__input"
          aria-label="自我介绍"
          data-persona-intro-input=""
          value={introText}
          maxLength={INTRO_TEXT_MAX}
          placeholder="用几句话介绍自己或这个角色，可留空稍后再写。"
          onChange={(event) => onIntroChange(event.target.value)}
        />
        <div className="persona-intro-card__row">
          <Button
            variant="ghost"
            size="sm"
            className="persona-btn persona-btn--ghost persona-btn--sm persona-intro-card__clear"
            onClick={onClear}
          >
            清空
          </Button>
        </div>
        <Button
          variant="primary"
          className="persona-btn persona-btn--primary persona-intro-card__submit"
          data-persona-generate=""
          disabled={aiState === 'running'}
          onClick={onGenerate}
        >
          <IconSparkles size={16} />
          <span>{aiState === 'running' ? '正在补全…' : 'AI 补全人设'}</span>
        </Button>
        <p className="persona-intro-card__status" role="status">{aiMessage}</p>
      </div>
    </section>
  )
}
