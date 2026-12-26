/**
 * 公众号编辑台 · 报头（纯展示）。
 *
 * 只呈现调用方给出的真实稿件状态：当前主题/版式、已有字数、存储状态、
 * 运行状态与已存版本数；没有数据时不展示示例稿或虚构指标。
 */
export type WechatRunTone = 'idle' | 'ready' | 'running' | 'error' | 'done'

export interface WechatMastheadProps {
  readonly themeName: string
  readonly templateLabel: string
  readonly contentLength: number
  readonly titleLength: number
  readonly paragraphCount: number
  readonly imageCount: number
  readonly historyCount: number
  readonly persistNote: string
  readonly runLabel: string
  readonly runTone: WechatRunTone
  readonly topic: string
}

function clip(text: string, max = 22): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

export function WechatMasthead(props: WechatMastheadProps) {
  const {
    themeName, templateLabel, contentLength, titleLength, paragraphCount, imageCount,
    historyCount, persistNote, runLabel, runTone, topic,
  } = props
  const topicLabel = clip(topic)
  return (
    <header className="wx-masthead" aria-label="公众号编辑台概览">
      <div className="wx-masthead__main">
        <p className="wx-masthead__kicker">不加班内容工坊 · 编辑与校样</p>
        <div className="wx-masthead__titleRow">
          <h2 className="wx-masthead__title">公众号编辑台</h2>
          <span className="wx-masthead__edition" aria-hidden="true">THE EDITOR&rsquo;S DESK</span>
        </div>
        <p className="wx-masthead__deck">把想说的话写成一篇有标题、有章节的文章，再亲手排成一张可以带走的稿纸。</p>
      </div>
      <dl className="wx-ledger" aria-label="当前稿件状态">
        <div className="wx-ledger__item">
          <dt>当前版式</dt>
          <dd>
            {themeName}
            <span className="wx-ledger__sub">{templateLabel}</span>
          </dd>
        </div>
        <div className="wx-ledger__item">
          <dt>正文</dt>
          <dd>
            <strong>{contentLength}</strong> 字
            <span className="wx-ledger__sub">标题 {titleLength} 字 · {paragraphCount} 段 · 配图 {imageCount} 张</span>
          </dd>
        </div>
        <div className="wx-ledger__item">
          <dt>存版</dt>
          <dd>
            {historyCount > 0 ? `已存 ${historyCount} 个版本` : '尚未存版'}
            <span className="wx-ledger__sub">{persistNote}</span>
          </dd>
        </div>
        <div className={`wx-ledger__item is-${runTone}`}>
          <dt>运行</dt>
          <dd>
            <span className="wx-ledger__dot" aria-hidden="true" />
            {runLabel}
            <span className="wx-ledger__sub">{topicLabel ? `选题：${topicLabel}` : '选题：尚未填写'}</span>
          </dd>
        </div>
      </dl>
    </header>
  )
}
