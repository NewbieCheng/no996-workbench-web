import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { ChevronDown, RotateCcw, Sparkles } from 'lucide-react'
import {
  Button,
  Input,
  Pressable,
  Select,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { StudioChoiceOption, StudioMethodConfig } from '../../../types.ts'
import { EXAMPLES, PLATFORMS, TONE_STOPS, type TitlePlatform } from '../options.ts'

export type TitlesRunState = 'idle' | 'running' | 'pending' | 'error' | 'done'
export type TitlesHandoffState = 'idle' | 'sending' | 'done' | 'error'

export interface TitlesFormProps {
  readonly uid: string
  readonly method: StudioMethodConfig
  readonly audience: string
  readonly topic: string
  readonly platform: TitlePlatform
  readonly toneIntensity: number
  readonly supplement: string
  readonly productRefId: string
  readonly personaRefId: string
  readonly goal: string
  readonly count: string
  readonly productOptions: readonly StudioChoiceOption[]
  readonly personaOptions: readonly StudioChoiceOption[]
  readonly countOptions: readonly StudioChoiceOption[]
  readonly detailsOpen: boolean
  readonly detailsId: string
  readonly filledDetailCount: number
  readonly productsCount: number
  readonly personasCount: number
  readonly persistAlert: ReactNode
  readonly runState: TitlesRunState
  readonly runMessage: string
  readonly handoffState: TitlesHandoffState
  /** A located title handoff is in flight, so the whole-draft handoff must wait. */
  readonly handoffBusy?: boolean
  readonly handoffAvailable: boolean
  readonly canHandoff: boolean
  readonly studioReady: boolean
  readonly primaryLabel: string
  readonly primaryDisabled: boolean
  readonly primaryTitle?: string
  readonly selectedId: string | null
  readonly onCompositionStart: () => void
  readonly onCompositionEnd: () => void
  readonly onToggleDetails: () => void
  readonly onAudienceChange: (value: string) => void
  readonly onTopicChange: (value: string) => void
  readonly onPlatformChange: (platform: TitlePlatform) => void
  readonly onToneChange: (value: number) => void
  readonly onSupplementChange: (value: string) => void
  readonly onProductChange: (value: string) => void
  readonly onPersonaChange: (value: string) => void
  readonly onGoalChange: (value: string) => void
  readonly onCountChange: (value: string) => void
  readonly onApplyExample: (example: (typeof EXAMPLES)[number]) => void
  readonly onResetForm: () => void
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void
  readonly onGenerateRewrite: () => void
  readonly onCancelRun: () => void
  readonly onHandoff: () => void
}

export function TitlesForm(props: TitlesFormProps) {
  const {
    uid, method, audience, topic, platform, toneIntensity, supplement, productRefId, personaRefId,
    goal, count, productOptions, personaOptions, countOptions, detailsOpen, detailsId,
    filledDetailCount, productsCount, personasCount, persistAlert, runState, runMessage, handoffState,
    handoffAvailable, canHandoff, studioReady, primaryLabel, primaryDisabled, primaryTitle, selectedId,
  } = props
  const toneLabel = toneIntensity < 34 ? '克制' : toneIntensity < 67 ? '抓人' : '犀利'
  return (
    <form
      className="tl-form"
      aria-label="爆款标题创作表单"
      onCompositionStart={props.onCompositionStart}
      onCompositionEnd={props.onCompositionEnd}
      onSubmit={props.onSubmit}
    >
      {persistAlert}
      <div className="tl-briefLead">
        <span className="tl-briefLead__label">一句话交代 · THE BRIEF</span>
        <p className="tl-briefLead__hint">先把最重要的事说清：写给谁看，要写哪件事。</p>
      </div>

      <div className="tl-briefFields" role="group" aria-label="标题创作意图">
        <div className="tl-briefField">
          <div className="tl-briefField__meta">
            <label className="tl-briefField__label" htmlFor={`${uid}-audience`}>
              受众 <span>AUDIENCE</span>
            </label>
            <span className="tl-briefField__hint">写给谁看</span>
          </div>
          <TextArea
            id={`${uid}-audience`}
            containerClassName="tl-briefField__control"
            textareaClassName="tl-briefInput"
            rows={1}
            value={audience}
            maxLength={60}
            placeholder="例如：上班族"
            aria-label="目标受众"
            onChange={(event) => props.onAudienceChange(event.target.value.replace(/[\r\n]+/g, ' '))}
          />
        </div>
        <div className="tl-briefField">
          <div className="tl-briefField__meta">
            <label className="tl-briefField__label" htmlFor={`${uid}-topic`}>
              主题 <span>TOPIC</span>
            </label>
            <span className="tl-briefField__hint">要写哪件事</span>
          </div>
          <TextArea
            id={`${uid}-topic`}
            containerClassName="tl-briefField__control"
            textareaClassName="tl-briefInput"
            rows={2}
            value={topic}
            maxLength={120}
            placeholder="例如：早八通勤穿搭"
            aria-label="标题主题"
            onChange={(event) => props.onTopicChange(event.target.value.replace(/[\r\n]+/g, ' '))}
          />
        </div>
      </div>

      <div className="tl-metaRow">
        <div className="tl-platformGroup" role="radiogroup" aria-label="发布平台">
          <span className="tl-metaLabel">平台</span>
          {PLATFORMS.map((option) => (
            <Pressable
              key={option}
              role="radio"
              aria-checked={platform === option}
              className="tl-pill"
              onClick={() => props.onPlatformChange(option)}
            >
              {option}
            </Pressable>
          ))}
        </div>
        <div className="tl-toneGroup">
          <span className="tl-metaLabel">强度</span>
          <span className="tl-toneLabel" aria-hidden="true">
            {toneLabel}
          </span>
          <Input
            className="tl-toneRangeWrap"
            inputClassName="tl-toneRange"
            type="range"
            min={TONE_STOPS.min}
            max={TONE_STOPS.max}
            step={TONE_STOPS.step}
            value={toneIntensity}
            style={{ '--tl-tone-fill': `${toneIntensity}%` } as CSSProperties}
            aria-label="标题强度"
            aria-valuetext={`${toneLabel} ${toneIntensity}`}
            onChange={(event) => props.onToneChange(Number(event.target.value))}
          />
          <span className="tl-toneValue" aria-hidden="true">
            {toneIntensity}
          </span>
        </div>
      </div>

      <div className="tl-details">
        <Pressable
          className="tl-detailsToggle"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          onClick={props.onToggleDetails}
        >
          <ChevronDown
            size={15}
            aria-hidden="true"
            className={`tl-detailsChevron${detailsOpen ? ' is-open' : ''}`}
          />
          <span>补充素材与引用</span>
          <span className="tl-detailsToggle__hint">可选</span>
          {filledDetailCount > 0 ? <span className="tl-detailsBadge">{filledDetailCount}</span> : null}
        </Pressable>
        {detailsOpen ? (
          <div id={detailsId} className="tl-detailsBody">
            <div className="tl-refGrid">
              <div className="tl-field">
                <label htmlFor={`${uid}-product`}>产品引用</label>
                <Select
                  id={`${uid}-product`}
                  variant="field"
                  ariaLabel="产品引用"
                  value={productRefId}
                  options={productOptions}
                  onChange={props.onProductChange}
                />
              </div>
              <div className="tl-field">
                <label htmlFor={`${uid}-persona`}>人设引用</label>
                <Select
                  id={`${uid}-persona`}
                  variant="field"
                  ariaLabel="人设引用"
                  value={personaRefId}
                  options={personaOptions}
                  onChange={props.onPersonaChange}
                />
              </div>
              <div className="tl-field">
                <label htmlFor={`${uid}-goal`}>写作目标</label>
                <Select
                  id={`${uid}-goal`}
                  variant="field"
                  ariaLabel="写作目标"
                  value={goal}
                  options={method.goals}
                  onChange={props.onGoalChange}
                />
              </div>
              <div className="tl-field">
                <label htmlFor={`${uid}-count`}>候选数量</label>
                <Select
                  id={`${uid}-count`}
                  variant="field"
                  ariaLabel="候选数量"
                  value={count}
                  options={countOptions}
                  onChange={props.onCountChange}
                />
              </div>
            </div>
            <div className="tl-field">
              <label htmlFor={`${uid}-supplement`}>补充素材与约束</label>
              <TextArea
                id={`${uid}-supplement`}
                className="tl-textareaWrap"
                textareaClassName="tl-textarea tl-supplement"
                rows={3}
                maxLength={600}
                value={supplement}
                placeholder="例如：新品上市，突出回甘与办公室冲泡场景；避免绝对化用语。"
                onChange={(event) => props.onSupplementChange(event.target.value)}
              />
            </div>
            <p className="tl-fieldHint">
              {productsCount === 0 && personasCount === 0
                ? '当前空间暂未提供可选的产品或人设引用；引用只作为草稿上下文，不会自动读取或注入资料。'
                : '产品、人设引用只作为草稿上下文，随草稿一并带入 AI 对话；本页不会自动读取资料或注入模型。'}
            </p>
          </div>
        ) : null}
      </div>

      <div className="tl-examplesRow">
        <span className="tl-examplesLabel">试试：</span>
        {EXAMPLES.map((example) => (
          <Pressable
            key={example.topic}
            className="tl-exampleChip"
            onClick={() => props.onApplyExample(example)}
          >
            {example.audience} · {example.topic}
          </Pressable>
        ))}
        <Pressable className="tl-resetLink" onClick={props.onResetForm}>
          <RotateCcw size={13} aria-hidden="true" />
          重置
        </Pressable>
      </div>

      <div className="tl-submitSection">
        <div className="tl-submitBar">
          <Button variant="primary"
            type="submit"
            data-titles-primary=""
            data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
            disabled={primaryDisabled}
            aria-busy={runState === 'running' || undefined}
            title={primaryTitle}
            icon={<Sparkles size={17} aria-hidden="true" />}
            style={{ width: '100%' }}
          >
            {primaryLabel}
          </Button>
          {selectedId && studioReady ? (
            <Button
              disabled={runState === 'running'}
              onClick={props.onGenerateRewrite}
            >
              改写所选标题
            </Button>
          ) : null}
          <Button
            disabled={!handoffAvailable || !canHandoff || handoffState === 'sending' || runState === 'running' || props.handoffBusy}
            onClick={props.onHandoff}
          >
            {handoffState === 'sending' ? '正在带入 AI 对话…' : props.handoffBusy ? '正在带入…' : '仅带到 AI 对话'}
          </Button>
          {runState === 'running' ? (
            <Button onClick={props.onCancelRun}>
              取消执行
            </Button>
          ) : null}
          {(!handoffAvailable || !canHandoff) && (
            <p className="tl-submitNote">
              {!handoffAvailable ? 'AI 对话暂不可用。' : '请填写受众与主题后生成；也可仅把现有草稿带到 AI 对话。'}
            </p>
          )}
        </div>
        {runState !== 'idle' && (
          <p
            className={`tl-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
            role={runState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {runMessage}
          </p>
        )}
        {handoffState !== 'idle' && (
          <p
            className={`tl-handoffMsg${handoffState === 'error' ? ' is-error' : handoffState === 'done' ? ' is-ok' : ''}`}
            role="status"
            aria-live="polite"
          >
            {handoffState === 'sending'
              ? '正在打开官方 AI 对话并带入草稿…'
              : handoffState === 'done'
                ? '已把草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                : '未能带入 AI 对话，本地草稿已保留，可稍后重试。'}
          </p>
        )}
      </div>
    </form>
  )
}
