import {
  Button,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../glyphs.tsx'
import { WECHAT_TITLE_MAX } from '../options.ts'

export interface WechatBodyComposeProps {
  readonly uid: string
  readonly title: string
  readonly content: string
  readonly rewriteDisabled: boolean
  readonly executionReady: boolean
  readonly executionReason?: string
  readonly activeTask: 'generate' | 'rewrite' | null
  readonly runState: 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'
  readonly actionHint: string
  readonly actionIsError: boolean
  readonly onTitleChange: (value: string) => void
  readonly onContentChange: (value: string) => void
  readonly onLayout: () => void
  readonly onRewrite: () => void
  readonly onCancelRun: () => void
  /** Same local edit as the preview editor's「插入小标题」; appends a heading scaffold. */
  readonly onInsertHeading?: () => void
}

/** 「已有正文」入口：编辑台版心里的标题与正文原稿，纯本地编辑，不调用 AI。 */
export function WechatBodyCompose(props: WechatBodyComposeProps) {
  const { uid, title, content, rewriteDisabled, executionReady, executionReason, activeTask, runState, actionHint, actionIsError } = props
  const running = runState === 'running'
  const headings = content.split('\n').filter((line) => /^#{2,4}\s+/.test(line.trim())).length
  return (
    <div className="wx-bodyCompose">
      <div className="wx-manuscript">
        <div className="wx-manuscript__head">
          <span className="wx-eyebrow">原稿 · 标题与正文</span>
          <span className="wx-manuscript__meta">{headings > 0 ? `${headings} 个小节` : '尚未分节'}</span>
        </div>
        <Input
          id={`${uid}-body-title`}
          label="文章标题（可选）"
          hint="标题与正文直接保存为本地草稿，不调用 AI，也不受主题或模型状态影响。"
          containerClassName="wx-titleField"
          inputClassName="wx-titleInput"
          data-studio-field="title"
          aria-label="文章标题"
          type="text"
          maxLength={WECHAT_TITLE_MAX}
          value={title}
          placeholder="输入文章标题，例如：AI 时代，什么能力更值钱？"
          onChange={(event) => props.onTitleChange(event.target.value)}
        />
        <div className="wx-manuscript__rule" aria-hidden="true" />
        <div className="wx-manuscript__bar">
          <label className="wx-eyebrow" htmlFor={`${uid}-body-live`}>正文 · 直接编辑并查看排版预览</label>
          {props.onInsertHeading ? (
            <Pressable className="ssc-text-btn wx-manuscript__insert" onClick={props.onInsertHeading}>
              ＋ 插入小标题
            </Pressable>
          ) : null}
        </div>
        <TextArea
          id={`${uid}-body-live`}
          containerClassName="wx-bodyFieldOuter"
          textareaClassName="wx-bodyInput wx-manuscriptBody"
          data-studio-field="body"
          aria-label="正文"
          rows={14}
          value={content}
          placeholder={'直接输入或粘贴已有正文…\n\n用「## 小标题」分节，空行分段。'}
          onChange={(event) => props.onContentChange(event.target.value)}
        />
        <div className="wx-countRow">
          <span className="ssc-counter">{content.length} 字 · 未发布</span>
          <span className="ssc-hint">手动编辑不依赖 AI；右侧同步预览。</span>
        </div>
      </div>
      <div className="wx-prepActions" data-studio-actions="">
        <Button variant="primary"
          data-studio-primary=""
          data-studio-action="layout"
          disabled={!content.trim()}
          onClick={props.onLayout}
          icon={<Glyph name="sparkles" size={13} />}
        >
          一键排版
        </Button>
        <Button
          data-studio-action="rewrite"
          disabled={rewriteDisabled}
          title={
            !executionReady
              ? (executionReason || '当前 AI 执行未就绪')
              : !content.trim()
                ? '请先粘贴正文'
                : '可选：AI 只调整分段与小标题，保留原话与事实'
          }
          onClick={props.onRewrite}
          icon={<Glyph name="wand" size={12} />}
        >
          {activeTask === 'rewrite' && running ? '正在整理…' : 'AI 整理排版（可选，保留原话）'}
        </Button>
        {running ? (
          <Button size="sm"
            onClick={props.onCancelRun}
            icon={<Glyph name="close" size={12} />}
          >
            取消执行
          </Button>
        ) : null}
        {actionHint ? (
          <p className="ssc-action-hint" role={actionIsError ? 'alert' : 'status'} aria-live="polite">
            {actionHint}
          </p>
        ) : null}
      </div>
      <p className="ssc-hint wx-bodyCompose__foot">默认直接排版，不改动原文；只有点击「AI 整理排版」才会调用 AI，且需你确认后才替换。</p>
    </div>
  )
}
