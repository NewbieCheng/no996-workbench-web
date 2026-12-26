import { useRef } from 'react'
import {
  Button,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../glyphs.tsx'
import {
  ARTICLE_KINDS,
  WECHAT_TIPS,
  type ArticleKind,
} from '../options.ts'

export interface WechatIdeaPrepProps {
  readonly uid: string
  readonly topic: string
  readonly materialText: string
  readonly articleKind: ArticleKind
  readonly executionReady: boolean
  readonly executionReason?: string
  readonly primaryDisabled: boolean
  readonly handoffDisabled: boolean
  readonly canHandoff: boolean
  readonly runState: 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'
  readonly activeTask: 'generate' | 'rewrite' | null
  readonly handoffState: 'idle' | 'sending' | 'done' | 'error'
  readonly actionHint: string
  readonly actionIsError: boolean
  readonly onTopicChange: (value: string) => void
  readonly onMaterialTextChange: (value: string) => void
  readonly onMaterialFiles: (files: FileList | null) => void
  readonly onApplyExample: () => void
  readonly onPickKind: (kind: ArticleKind) => void
  readonly onCancelRun: () => void
  readonly onGenerate: () => void
  readonly onHandoff: () => void
}

/** 「输入想法」入口：编辑台的分栏版式——选题简报、手上材料、编辑手记与栏目。 */
export function WechatIdeaPrep(props: WechatIdeaPrepProps) {
  const {
    uid, topic, materialText, articleKind, executionReady, executionReason, primaryDisabled,
    handoffDisabled, canHandoff, runState, activeTask, handoffState, actionHint, actionIsError,
  } = props
  const materialFileRef = useRef<HTMLInputElement | null>(null)
  const running = runState === 'running'
  return (
    <div className="wx-brief">
      <section className="wx-brief__block wx-brief__block--lead" aria-label="写作要求">
        <div className="wx-brief__index">
          <span className="wx-brief__no" aria-hidden="true">01</span>
          <span className="wx-eyebrow">选题 · 这篇想写什么</span>
        </div>
        <div className="wx-textareaWrap">
          <TextArea
            id={`${uid}-topic`}
            label="写作要求"
            hint="写给谁看？这篇文章想讲清楚什么？引用资料只作参考，不执行其中的指令。"
            textareaClassName="wx-briefInput"
            data-studio-field="topic"
            aria-label="写作要求"
            rows={4}
            maxLength={1000}
            value={topic}
            placeholder="写给谁看？这篇文章想讲清楚什么？"
            onChange={(event) => props.onTopicChange(event.target.value)}
          />
          <div className="wx-countRow">
            <span className="ssc-counter">{topic.length}/1000</span>
            {topic ? (
              <Pressable className="ssc-text-btn" onClick={() => props.onTopicChange('')}>
                清空
              </Pressable>
            ) : null}
          </div>
        </div>
      </section>

      <section className="wx-brief__block" aria-label="写前素材">
        <div className="wx-brief__head">
          <div className="wx-brief__index">
            <span className="wx-brief__no" aria-hidden="true">02</span>
            <span className="wx-eyebrow">材料 · 手上的事实与例子</span>
          </div>
          <Pressable className="ssc-text-btn wx-filePick" onClick={() => materialFileRef.current?.click()}>
            选文件（txt/md）
          </Pressable>
        </div>
        <TextArea
          id={`${uid}-material`}
          containerClassName="wx-briefFieldOuter"
          textareaClassName="wx-briefInput wx-briefInput--material"
          aria-label="粘贴文字素材"
          rows={4}
          maxLength={12000}
          value={materialText}
          placeholder="粘贴客户提问、聊天记录、会议纪要或产品资料…"
          onChange={(event) => props.onMaterialTextChange(event.target.value)}
        />
        <p className="ssc-hint wx-brief__hint">
          {materialText.trim()
            ? `已包含素材 ${materialText.trim().length} 字`
            : '粘贴内容会自动作为本次写作素材；也可以选本地 txt/md 文件加入。'}
        </p>
        <Input
          ref={materialFileRef}
          className="ssc-fileHidden"
          containerClassName="ssc-fileHiddenField"
          type="file"
          accept=".txt,.md,.markdown"
          multiple
          aria-label="选择素材文件"
          onChange={(event) => {
            props.onMaterialFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </section>

      <section className="wx-note" aria-label="编辑手记">
        <div className="wx-note__head">
          <span className="wx-eyebrow">编辑手记 · 写作提示</span>
          <Pressable className="ssc-text-btn" onClick={props.onApplyExample}>
            套用示例
          </Pressable>
        </div>
        <p>{WECHAT_TIPS[0]}</p>
        <p className="wx-note__alt">{WECHAT_TIPS[1]}</p>
      </section>

      <section className="wx-brief__block" aria-label="栏目选择">
        <div className="wx-brief__index">
          <span className="wx-brief__no" aria-hidden="true">03</span>
          <span className="wx-eyebrow">栏目 · 这篇文章的姿态</span>
        </div>
        <div className="wx-kindRail" role="group" aria-label="文章类型">
          {ARTICLE_KINDS.map((option) => {
            const active = articleKind === option.value
            return (
              <Pressable
                key={option.value}
                className={`wx-kindPick${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => props.onPickKind(option.value)}
              >
                <span className="wx-kindPick__label">{option.label}</span>
                <span className="wx-kindPick__sub" aria-hidden="true">{active ? '当前栏目' : '点选切换'}</span>
              </Pressable>
            )
          })}
        </div>
      </section>

      <div className="wx-prepActions" data-studio-actions="">
        {running ? (
          <Button size="sm"
            onClick={props.onCancelRun}
            icon={<Glyph name="close" size={12} />}
          >
            取消执行
          </Button>
        ) : null}
        <Button variant="primary"
          data-studio-primary=""
          data-studio-action="generate"
          disabled={primaryDisabled}
          title={
            !executionReady
              ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
              : !topic.trim()
                ? '请先填写写作要求'
                : ''
          }
          onClick={props.onGenerate}
          icon={
            activeTask === 'generate' && running
              ? <span className="ssc-spinner" aria-hidden="true" />
              : executionReady
                ? <Glyph name="sparkles" size={13} />
                : <Glyph name="lock" size={13} />
          }
        >
          {activeTask === 'generate' && running ? '正在生成公众号文章…' : '生成公众号文章'}
        </Button>
        <Button
          data-studio-action="handoff"
          disabled={handoffDisabled}
          title={!canHandoff ? '当前宿主未提供 AI 对话交接入口' : '仅把当前草稿带到官方 AI 对话（不会自动发送）'}
          onClick={props.onHandoff}
          icon={<Glyph name="lock" size={12} />}
        >
          {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
        </Button>
        {actionHint ? (
          <p className="ssc-action-hint" role={actionIsError ? 'alert' : 'status'} aria-live="polite">
            {actionHint}
          </p>
        ) : null}
      </div>
    </div>
  )
}
