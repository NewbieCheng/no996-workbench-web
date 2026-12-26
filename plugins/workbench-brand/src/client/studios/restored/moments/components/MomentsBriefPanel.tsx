import type { RefObject } from 'react'
import { RefreshCw, Sparkles, Trash2 } from 'lucide-react'
import { Button, Select, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  IDEA_MAX_LENGTH,
  MOMENTS_TIPS,
  type MomentVariant,
  type MomentsRunState,
} from '../options.ts'

export interface MomentsBriefPanelProps {
  readonly uid: string
  readonly idea: string
  readonly ideaInputRef: RefObject<HTMLTextAreaElement>
  readonly running: boolean
  readonly studioReady: boolean
  readonly executionReason: string
  readonly canGenerate: boolean
  readonly runState: MomentsRunState
  readonly runMessage: string
  readonly failedKinds: readonly MomentVariant[]
  readonly heroHint: string
  readonly handoffAvailable: boolean
  readonly handoffState: 'idle' | 'sending' | 'done' | 'error'
  readonly targetHandoffBusy: boolean
  readonly canHandoff: boolean
  readonly tipIndex: number
  readonly personaRefId: string
  readonly productRefId: string
  readonly personaOptions: readonly { readonly value: string; readonly label: string }[]
  readonly productOptions: readonly { readonly value: string; readonly label: string }[]
  readonly onIdeaChange: (value: string) => void
  readonly onClearIdea: () => void
  readonly onGenerate: () => void
  readonly onCancel: () => void
  readonly onRetryFailed: () => void
  readonly onHandoff: () => void
  readonly onApplyExample: () => void
  readonly onNextTip: () => void
  readonly onPersonaChange: (value: string) => void
  readonly onProductChange: (value: string) => void
}

/** Left column: idea input, generation actions, status and optional references. */
export function MomentsBriefPanel({
  uid,
  idea,
  ideaInputRef,
  running,
  studioReady,
  executionReason,
  canGenerate,
  runState,
  runMessage,
  failedKinds,
  heroHint,
  handoffAvailable,
  handoffState,
  targetHandoffBusy,
  canHandoff,
  tipIndex,
  personaRefId,
  productRefId,
  personaOptions,
  productOptions,
  onIdeaChange,
  onClearIdea,
  onGenerate,
  onCancel,
  onRetryFailed,
  onHandoff,
  onApplyExample,
  onNextTip,
  onPersonaChange,
  onProductChange,
}: MomentsBriefPanelProps) {
  return (
    <section className="mm-brief" aria-labelledby={`${uid}-briefTitle`}>
      <header className="mm-secHead">
        <div className="mm-secHead__copy">
          <h2 id={`${uid}-briefTitle`} className="mm-secHead__title">今日想法</h2>
          <p className="mm-secHead__note">只写你真正经历过的；不必先想好怎么写得漂亮。</p>
        </div>
      </header>

      <div className="mm-brief__compose">
        <TextArea
          ref={ideaInputRef}
          id={`${uid}-idea`}
          label="素材输入"
          hint="写下今天的经历、一个观点，或直接粘贴一段素材；一次生成日常分享与观点表达两版。"
          containerClassName="mm-brief__field"
          textareaClassName="mm-brief__textarea"
          aria-label="朋友圈素材"
          data-moments-idea-input=""
          rows={6}
          maxLength={IDEA_MAX_LENGTH}
          value={idea}
          placeholder="写下今天的经历、一个观点，或者直接粘贴一段素材…"
          onChange={(event) => onIdeaChange(event.target.value)}
        />
        <div className="mm-brief__meta">
          <span className="mm-fieldHint mm-brief__count">
            {idea.length} / {IDEA_MAX_LENGTH}
          </span>
          <Button size="sm"
            data-moments-idea-clear=""
            disabled={!idea || running}
            onClick={onClearIdea}
            icon={<Trash2 size={12} aria-hidden="true" />}
          >
            清空
          </Button>
        </div>
      </div>

      <div className="mm-brief__actions">
        <div className="mm-runGroup">
          <Button variant="primary"
            data-moments-primary=""
            data-moments-run-state={runState}
            disabled={!canGenerate}
            aria-busy={running || undefined}
            title={!studioReady ? executionReason || '当前宿主未提供 AI 执行入口' : !idea.trim() ? '先写下一点想法吧' : '生成日常分享与观点表达两版'}
            onClick={onGenerate}
            icon={<Sparkles size={14} aria-hidden="true" />}
          >
            {running ? '正在生成两版文案…' : '生成朋友圈文案'}
          </Button>
          {running ? (
            <Button onClick={onCancel}>
              取消执行
            </Button>
          ) : null}
          <Button
            data-moments-handoff=""
            data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
            disabled={!canHandoff || handoffState === 'sending' || running || targetHandoffBusy}
            title={!handoffAvailable ? '宿主未提供 AI 对话交接能力' : '仅把当前草稿带到官方 AI 对话，不自动发送'}
            onClick={onHandoff}
          >
            {handoffState === 'sending' || targetHandoffBusy ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
          </Button>
        </div>
      </div>

      <div className="mm-statusRegion">
        {heroHint ? (
          <p className="mm-fieldHint mm-condHint" role="status" aria-live="polite">
            {heroHint}
          </p>
        ) : null}
        {runState !== 'idle' && runMessage ? (
          <p
            className={`mm-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
            role={runState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            data-moments-run-state={runState}
          >
            {runMessage}
          </p>
        ) : null}
        {failedKinds.length > 0 && !running ? (
          <Button
            size="sm"
            data-moments-retry-failed=""
            onClick={onRetryFailed}
            icon={<RefreshCw size={12} aria-hidden="true" />}
          >
            重试失败项（{failedKinds.length}）
          </Button>
        ) : null}
        {handoffState === 'done' ? (
          <p className="mm-handoffMsg is-ok" role="status" aria-live="polite">
            已带入 AI 对话；请在官方对话中确认发送。
          </p>
        ) : null}
        {handoffState === 'error' ? (
          <p className="mm-handoffMsg is-error" role="status" aria-live="polite">
            未能带入 AI 对话，本地草稿已保留，可稍后重试。
          </p>
        ) : null}
      </div>

      <aside className="mm-ideaSide" aria-label="输入建议">
        <div className="mm-ideaSide__head">
          <Sparkles size={14} aria-hidden="true" />
          <span>输入建议</span>
        </div>
        <p className="mm-ideaSide__tip">{MOMENTS_TIPS[tipIndex]}</p>
        <div className="mm-ideaSide__actions">
          <Button size="sm" disabled={running} onClick={onApplyExample}>
            套用示例
          </Button>
          <Button size="sm"
            disabled={running}
            onClick={onNextTip}
            icon={<RefreshCw size={12} aria-hidden="true" />}
          >
            换一个
          </Button>
        </div>
      </aside>

      <div className="mm-brief__refs">
        <p className="mm-brief__refsTitle">引用与口吻（可选）</p>
        <div className="mm-grid2 mm-brief__refsGrid">
          <Select
            id={`${uid}-persona`}
            label="人设（可选）"
            ariaLabel="关联人设"
            variant="field"
            value={personaRefId}
            options={personaOptions}
            onChange={onPersonaChange}
          />
          <Select
            id={`${uid}-product`}
            label="产品（可不关联）"
            ariaLabel="关联产品"
            variant="field"
            value={productRefId}
            options={productOptions}
            onChange={onProductChange}
          />
        </div>
      </div>
    </section>
  )
}
