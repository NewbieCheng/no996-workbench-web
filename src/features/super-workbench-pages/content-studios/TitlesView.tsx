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
  Button,
  Input,
  Pressable,
  Segmented,
  TextArea,
  type SegmentedOption,
} from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  TITLE_ANGLES,
  TITLE_CANDIDATES,
  TITLE_TOPIC_SAMPLE,
  CONTENT_STUDIOS_MEMORY_REFS,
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
  citeBlock,
  useContentStudiosFeedback,
} from './shared.tsx'

export function TitlesView(props: SuperPageProps) {
  const [topic, setTopic] = useState(TITLE_TOPIC_SAMPLE)
  const [customTitles, setCustomTitles] = useState<TitleCandidate[]>([])
  const [customInput, setCustomInput] = useState('')
  const [seq, setSeq] = useState(1)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [referencedIds, setReferencedIds] = useState<string[]>([])
  const [filter, setFilter] = useState<TitleAngleFilter>('all')
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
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
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将清空本页自定义标题、选中与引用记录（不改动共享草稿）。')}
        onConfirm={resetSample}
      >
        重置练习
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        disabled={!selected}
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={() => {
          if (selected) citeCandidate(selected)
        }}
      >
        引用所选到草稿
      </Button>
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
          <ul className="content-studios-ref-list">
            {referenced.map((candidate) => (
              <li key={candidate.id}>
                <span>{titleAngleLabel(candidate.angle)}</span>
                <p>{candidate.title}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="content-studios-muted-line">还没有引用。点击候选卡选中后「引用到草稿」，或在卡片右下角直接引用。</p>
        )}
        {referenced.length > 0 ? (
          <Button className="content-studios-btn content-studios-btn-ghost content-studios-btn-block" onClick={clearReferences}>
            清空引用清单记录
          </Button>
        ) : null}
        <p className="content-studios-aside-foot">标题均为离线示例候选，没有调用模型，也不代表平台真实点击率。</p>
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS.titles} />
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
      <section className="content-studios-card">
        <div className="content-studios-card-head">
          <div>
            <span className="content-studios-kicker">选题条件</span>
            <h3>这次围绕什么写</h3>
          </div>
          <span className="content-studios-pill">本地样例 · 不联网生成</span>
        </div>
        <TextArea
          containerClassName="content-studios-field content-studios-field-wide"
          label={<><span>主题与背景</span><em>{topic.length}/120</em></>}
          className="content-studios-textarea"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          rows={2}
          maxLength={120}
          hint="这里只保存选题描述，页面不会根据主题调用模型或生成新标题；可以手动把自己的想法加入下方候选。"
          placeholder="写清产品、卖点与想影响的人"
        />
      </section>

      <div className="content-studios-filterbar">
        <div className="content-studios-filter-copy">
          <h3>候选标题</h3>
          <span className="content-studios-muted-line">共 {allCandidates.length} 张 · 当前显示 {visible.length} 张</span>
        </div>
        <Segmented
          ariaLabel="按切入角度筛选候选标题"
          value={filter}
          onChange={chooseFilter}
          options={filterOptions}
          size="sm"
          className="content-studios-segmented content-studios-segmented-sm"
        />
      </div>

      <form className="content-studios-custom-form" onSubmit={addCustom}>
        <label className="content-studios-sr-only" htmlFor={customInputId}>补充一条自己的标题</label>
        <Input
          id={customInputId}
          className="content-studios-input"
          type="text"
          value={customInput}
          maxLength={40}
          placeholder="自己写一条标题，加入「我的草稿」候选…"
          onChange={(event) => setCustomInput(event.target.value)}
        />
        <Button
          type="submit"
          className="content-studios-btn content-studios-btn-soft"
          icon={<Plus size={15} strokeWidth={1.75} aria-hidden="true" />}
        >
          加入候选
        </Button>
      </form>

      <div className="content-studios-title-grid">
        {visible.map((candidate) => {
          const active = selectedId === candidate.id
          const isReferenced = referencedIds.includes(candidate.id)
          return (
            <article
              key={candidate.id}
              className={`content-studios-title-card ${active ? 'is-selected' : ''}`.trim()}
              data-angle={candidate.angle}
              data-referenced={isReferenced ? 'true' : 'false'}
            >
              <Pressable
                className="content-studios-title-select"
                aria-pressed={active}
                onClick={() => selectCandidate(candidate)}
              >
                <span className="content-studios-title-meta">
                  <span className="content-studios-angle-tag" data-angle={candidate.angle}>{titleAngleLabel(candidate.angle)}</span>
                  <span className="content-studios-title-id">{candidate.id.startsWith('custom-') ? '我的草稿' : candidate.id.toUpperCase()}</span>
                  {active ? <span className="content-studios-selected-mark"><Check size={12} strokeWidth={2.1} aria-hidden="true" /> 已选</span> : null}
                </span>
                <strong className="content-studios-title-text">{candidate.title}</strong>
                <span className="content-studios-title-why">{candidate.why}</span>
                <span className="content-studios-title-place"><MapPin size={12} strokeWidth={1.75} aria-hidden="true" /> {candidate.placement}</span>
              </Pressable>
              <footer className="content-studios-title-foot">
                <span className={`content-studios-ref-state ${isReferenced ? 'is-done' : ''}`}>
                  {isReferenced ? '已引用到草稿' : '尚未引用'}
                </span>
                <Button
                  className="content-studios-btn content-studios-btn-soft content-studios-btn-small"
                  onClick={() => citeCandidate(candidate)}
                >
                  {isReferenced ? '再次引用' : '引用到草稿'}
                </Button>
              </footer>
            </article>
          )
        })}
      </div>

      <div className="content-studios-pickbar" data-empty={selected ? 'false' : 'true'}>
        <div className="content-studios-pick-copy">
          <span className="content-studios-kicker">当前选中</span>
          {selected
            ? <p>{selected.title}</p>
            : <p className="content-studios-muted-line">点击任意候选卡选中，再确认引用到共享草稿；只选中不会改动草稿。</p>}
        </div>
        <div className="content-studios-pick-actions">
          {selected ? (
            <Button
              className="content-studios-btn content-studios-btn-ghost"
              onClick={() => {
                setSelectedId(null)
                announce('已取消选中，已引用的内容不会从共享草稿中移除。')
              }}
            >
              取消选择
            </Button>
          ) : null}
          <Button
            className="content-studios-btn content-studios-btn-primary"
            disabled={!selected}
            icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => {
              if (selected) citeCandidate(selected)
            }}
          >
            引用所选到草稿
          </Button>
        </div>
      </div>
    </PageShell>
  )
}
