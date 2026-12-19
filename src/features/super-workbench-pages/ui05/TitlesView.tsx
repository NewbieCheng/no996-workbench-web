import { useId, useState, type FormEvent } from 'react'
import {
  Check,
  FilePenLine,
  Heading,
  MapPin,
  Plus,
  RotateCcw,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  TITLE_ANGLES,
  TITLE_CANDIDATES,
  TITLE_TOPIC_SAMPLE,
  UI05_MEMORY_REFS,
  buildTitleDraft,
  countTitleCandidates,
  filterTitleCandidates,
  makeCustomCandidate,
  titleAngleLabel,
  type TitleAngleFilter,
  type TitleCandidate,
} from './content-data.ts'
import {
  AsideCard,
  ConfirmButton,
  DraftReferenceCard,
  MemoryReferences,
  PageShell,
  Segmented,
  TextAreaField,
  citeBlock,
  useUi05Feedback,
  type SegmentedOption,
} from './shared.tsx'

export function TitlesView(props: SuperPageProps) {
  const [topic, setTopic] = useState(TITLE_TOPIC_SAMPLE)
  const [customTitles, setCustomTitles] = useState<TitleCandidate[]>([])
  const [customInput, setCustomInput] = useState('')
  const [seq, setSeq] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [referencedIds, setReferencedIds] = useState<string[]>([])
  const [filter, setFilter] = useState<TitleAngleFilter>('all')
  const { feedback, announce } = useUi05Feedback(props.notify)
  const customInputId = useId()

  const allCandidates: TitleCandidate[] = [...customTitles, ...TITLE_CANDIDATES]
  const visible = filterTitleCandidates(allCandidates, filter)
  const selected = allCandidates.find((candidate) => candidate.id === selectedId) ?? null
  const referenced = referencedIds
    .map((id) => allCandidates.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is TitleCandidate => Boolean(candidate))

  const filterOptions: SegmentedOption<TitleAngleFilter>[] = [
    { value: 'all', label: `全部 ${countTitleCandidates(allCandidates, 'all')}` },
    ...TITLE_ANGLES.map((angle) => ({
      value: angle.id,
      label: `${angle.label} ${countTitleCandidates(allCandidates, angle.id)}`,
    })),
  ]

  function chooseFilter(next: TitleAngleFilter) {
    setFilter(next)
    announce(`已按「${titleAngleLabel(next)}」筛选，当前显示 ${countTitleCandidates(allCandidates, next)} 张候选卡；不会改动已选与已引用内容。`)
  }

  function selectCandidate(candidate: TitleCandidate) {
    setSelectedId(candidate.id)
    announce(`已选中「${candidate.title}」，尚未写入草稿；可在下方或卡片上确认引用。`)
  }

  function markReferenced(id: string) {
    setReferencedIds((previous) => (previous.includes(id) ? previous : [...previous, id]))
  }

  function citeCandidate(candidate: TitleCandidate) {
    setSelectedId(candidate.id)
    citeBlock(props, announce, buildTitleDraft(candidate), '所选标题')
    markReferenced(candidate.id)
  }

  function addCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = customInput.trim()
    if (!clean) {
      announce('先写一条自己的标题，再加入候选。')
      return
    }
    if (customTitles.some((candidate) => candidate.title === clean)) {
      announce('这条标题已经在「我的草稿」候选里，没有重复添加。')
      return
    }
    const candidate = makeCustomCandidate(seq, clean)
    setCustomTitles((previous) => [candidate, ...previous])
    setSeq((previous) => previous + 1)
    setCustomInput('')
    setSelectedId(candidate.id)
    setFilter('all')
    announce(`已把「${clean}」加入「我的草稿」候选并选中，仅保存在本页内存。`)
  }

  function resetSample() {
    setTopic(TITLE_TOPIC_SAMPLE)
    setCustomTitles([])
    setCustomInput('')
    setSelectedId(null)
    setReferencedIds([])
    setFilter('all')
    announce('已重置标题练习的选题、筛选与引用记录；共享草稿里的已有文字不会被清除。')
  }

  function clearReferences() {
    setReferencedIds([])
    announce('已清空本页的引用清单记录，不会改动共享草稿。')
  }

  const actions = (
    <>
      <ConfirmButton
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将清空本页自定义标题、选中与引用记录（不改动共享草稿）。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置练习
      </ConfirmButton>
      <button
        type="button"
        className="ui05-btn ui05-btn-primary"
        disabled={!selected}
        onClick={() => {
          if (selected) citeCandidate(selected)
        }}
      >
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用所选到草稿
      </button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="引用清单"
        badge={`${referenced.length} 条`}
        hint="记录本页引用过的标题，方便对比不同切入角度；清空记录不会改动共享草稿里的文字。"
      >
        {referenced.length > 0 ? (
          <ul className="ui05-ref-list">
            {referenced.map((candidate) => (
              <li key={candidate.id}>
                <span>{titleAngleLabel(candidate.angle)}</span>
                <p>{candidate.title}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="ui05-muted-line">还没有引用。点击候选卡选中后「引用到草稿」，或在卡片右下角直接引用。</p>
        )}
        {referenced.length > 0 ? (
          <button type="button" className="ui05-btn ui05-btn-ghost ui05-btn-block" onClick={clearReferences}>
            清空引用清单记录
          </button>
        ) : null}
        <p className="ui05-aside-foot">标题均为离线示例候选，没有调用模型，也不代表平台真实点击率。</p>
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={UI05_MEMORY_REFS.titles} />
    </>
  )

  return (
    <PageShell
      pageId="titles"
      variant="titles"
      eyebrow="内容创作 · 爆款标题"
      icon={Heading}
      title="先选一个切入角度，再决定标题怎么说"
      description="十张离线候选取自好奇、场景、利益、反常识与清单五个角度。点击卡片选中、筛角度看差异，确认后才会把标题引用进共享草稿。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="标题条件栏与记忆引用"
    >
      <section className="ui05-card">
        <div className="ui05-card-head">
          <div>
            <span className="ui05-kicker">选题条件</span>
            <h3>这次围绕什么写</h3>
          </div>
          <span className="ui05-pill">本地样例 · 不联网生成</span>
        </div>
        <TextAreaField
          label="主题与背景"
          value={topic}
          onChange={setTopic}
          rows={2}
          maxLength={120}
          hint="这里只保存选题描述，页面不会根据主题调用模型或生成新标题；可以手动把自己的想法加入下方候选。"
          placeholder="写清产品、卖点与想影响的人"
        />
      </section>

      <div className="ui05-filterbar">
        <div className="ui05-filter-copy">
          <h3>候选标题</h3>
          <span className="ui05-muted-line">共 {allCandidates.length} 张 · 当前显示 {visible.length} 张</span>
        </div>
        <Segmented
          ariaLabel="按切入角度筛选候选标题"
          value={filter}
          onChange={chooseFilter}
          options={filterOptions}
          size="sm"
        />
      </div>

      <form className="ui05-custom-form" onSubmit={addCustom}>
        <label className="ui05-sr-only" htmlFor={customInputId}>补充一条自己的标题</label>
        <input
          id={customInputId}
          className="ui05-input"
          type="text"
          value={customInput}
          maxLength={40}
          placeholder="自己写一条标题，加入「我的草稿」候选…"
          onChange={(event) => setCustomInput(event.target.value)}
        />
        <button type="submit" className="ui05-btn ui05-btn-soft">
          <Plus size={15} strokeWidth={1.75} aria-hidden="true" /> 加入候选
        </button>
      </form>

      <div className="ui05-title-grid">
        {visible.map((candidate) => {
          const active = selectedId === candidate.id
          const isReferenced = referencedIds.includes(candidate.id)
          return (
            <article
              key={candidate.id}
              className={`ui05-title-card ${active ? 'is-selected' : ''}`.trim()}
              data-angle={candidate.angle}
              data-referenced={isReferenced ? 'true' : 'false'}
            >
              <button
                type="button"
                className="ui05-title-select"
                aria-pressed={active}
                onClick={() => selectCandidate(candidate)}
              >
                <span className="ui05-title-meta">
                  <span className="ui05-angle-tag" data-angle={candidate.angle}>{titleAngleLabel(candidate.angle)}</span>
                  <span className="ui05-title-id">{candidate.id.startsWith('custom-') ? '我的草稿' : candidate.id.toUpperCase()}</span>
                  {active ? <span className="ui05-selected-mark"><Check size={12} strokeWidth={2.1} aria-hidden="true" /> 已选</span> : null}
                </span>
                <strong className="ui05-title-text">{candidate.title}</strong>
                <span className="ui05-title-why">{candidate.why}</span>
                <span className="ui05-title-place"><MapPin size={12} strokeWidth={1.75} aria-hidden="true" /> {candidate.placement}</span>
              </button>
              <footer className="ui05-title-foot">
                <span className={`ui05-ref-state ${isReferenced ? 'is-done' : ''}`}>
                  {isReferenced ? '已引用到草稿' : '尚未引用'}
                </span>
                <button
                  type="button"
                  className="ui05-btn ui05-btn-soft ui05-btn-small"
                  onClick={() => citeCandidate(candidate)}
                >
                  {isReferenced ? '再次引用' : '引用到草稿'}
                </button>
              </footer>
            </article>
          )
        })}
      </div>

      <div className="ui05-pickbar" data-empty={selected ? 'false' : 'true'}>
        <div className="ui05-pick-copy">
          <span className="ui05-kicker">当前选中</span>
          {selected
            ? <p>{selected.title}</p>
            : <p className="ui05-muted-line">点击任意候选卡选中，再确认引用到共享草稿；只选中不会改动草稿。</p>}
        </div>
        <div className="ui05-pick-actions">
          {selected ? (
            <button
              type="button"
              className="ui05-btn ui05-btn-ghost"
              onClick={() => {
                setSelectedId(null)
                announce('已取消选中，已引用的内容不会从共享草稿中移除。')
              }}
            >
              取消选择
            </button>
          ) : null}
          <button
            type="button"
            className="ui05-btn ui05-btn-primary"
            disabled={!selected}
            onClick={() => {
              if (selected) citeCandidate(selected)
            }}
          >
            <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用所选到草稿
          </button>
        </div>
      </div>
    </PageShell>
  )
}
