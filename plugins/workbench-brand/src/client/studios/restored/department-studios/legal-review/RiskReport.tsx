import type { ReactNode } from 'react'
import { Button, Input } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { groupLabels } from './model.ts'
import type { Engine } from './review-engine.ts'
import type { Issue } from './rules.ts'

export function RiskReport({
  engine,
  hits,
  text,
  checked,
  group,
  filter,
  children,
}: {
  engine: Engine
  hits: Issue[]
  text: string
  checked: boolean
  group: string
  filter: (key: string) => void
  children: ReactNode
}) {
  const danger = hits.some((hit) => hit.high)
  const medical = engine.health(text)

  function verdict() {
    if (danger) return '建议暂缓发布'
    if (!medical && engine.reason(engine.original + text)) return '大健康专项未检查，需人工核对'
    if (hits.length) return '建议逐句核对'
    if (medical && engine.identity() === '类别待确认') return '产品类别待确认'
    if (medical && engine.identity() === '保健食品') return '待人工核对批准材料'
    return '本地词表未命中，仍需人工确认'
  }

  return (
    <div className="box status">
      <div className="row">
        <h2 className="status-title">
          {checked ? '复检结果 · ' : ''}
          {verdict()}
        </h2>
        <span className={'pill ' + (danger ? 'red' : 'gold')}>{hits.length} 句待核对</span>
        {children}
      </div>
      <p className="muted status-copy">
        {checked ? engine.changes(hits) : '逐句修改后，请重新审核当前平台的稿件。'} 各平台的修订稿互不影响。
      </p>
      <div className="dimensions">
        {Object.entries(groupLabels).map(([key, label]) => {
          const matches = hits.filter((hit) => hit.hits.some((rule) => rule.group === key))
          return (
            <Button
              key={key}
              variant="outline"
              size="sm"
              className="dimension"
              data-group={key}
              aria-pressed={group === key}
              disabled={!engine.enabledGroup(key, text)}
              onClick={() => filter(key === group ? '' : key)}
            >
              <b>{label}</b>
              <span className={'pill ' + (!matches.length ? '' : matches.some((hit) => hit.high) ? 'red' : 'gold')}>
                {engine.groupState(key, hits, text)}
              </span>
            </Button>
          )
        })}
      </div>
      <div className="sub">点击审核维度筛选问题。同一句可涉及多个维度，合计按原句去重。</div>
    </div>
  )
}

export function RiskItem({
  issue,
  index,
  editable,
  value,
  change,
  replace,
  remove,
}: {
  issue: Issue
  index: number
  editable: boolean
  value: string
  change: (value: string) => void
  replace: (value: string) => void
  remove: () => void
}) {
  const id = 'replacement' + index
  const issueHit = issue
  return (
    <article className="issue" id={'issue' + index} tabIndex={-1}>
      <div className="row">
        <span className={'pill ' + (issueHit.high ? 'red' : 'gold')}>
          {[...new Set(issueHit.hits.map((rule) => rule.group))].join(' / ')}
        </span>
        <h3 className="issue-title">{issueHit.caution ? '需结合上下文判断' : issueHit.hits[0].title}</h3>
      </div>
      <p className="quote">“{issueHit.sentence}”</p>
      {issueHit.caution && (
        <p className="issue-copy">这里可能在解释或否定某种说法。请阅读上下文，不要机械删词。</p>
      )}
      {issueHit.hits.map((rule) => (
        <p className="issue-copy" key={rule.id}>
          {rule.advice}
        </p>
      ))}
      <details className="issue-evidence">
        <summary>查看依据</summary>
        {issueHit.hits.map((rule) => (
          <p className="issue-copy" key={rule.id}>
            {rule.sourceUrl ? (
              <a target="_blank" rel="noopener" href={rule.sourceUrl}>
                {rule.evidence} ↗
              </a>
            ) : (
              rule.evidence
            )}
          </p>
        ))}
      </details>
      {editable && (
        <>
          <label className="muted issue-edit-label" htmlFor={id}>
            {issueHit.suggestion ? '建议改写，可自行编辑' : '手动改写，或确认后删除整句'}
          </label>
          <Input
            id={id}
            placeholder="填入有依据的替代表达"
            value={value}
            onChange={(event) => change(event.target.value)}
            containerClassName="issue-replacement"
          />
          <div className="actions issue-actions">
            <Button
              variant="outline"
              size="sm"
              disabled={!value.trim()}
              data-use={index}
              onClick={() => replace(value.trim())}
            >
              替换到修订稿
            </Button>
            <Button variant="danger-ghost" size="sm" data-remove={index} onClick={remove}>
              删除这句
            </Button>
          </div>
        </>
      )}
    </article>
  )
}
