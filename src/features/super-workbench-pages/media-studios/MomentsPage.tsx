import { useState } from 'react'
import { CalendarDays, CheckCircle2, Circle, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  MOMENT_ACCOUNTS,
  MOMENT_DAYS,
  MOMENT_DEFAULT_NOTE,
  MOMENT_GOALS,
  MOMENT_POSTS,
  MOMENT_RHYTHMS,
  MOMENT_WEEK_LABEL,
  type MomentDayId,
  type MomentGoalId,
  type MomentRhythmId,
} from './data.ts'
import {
  appendMomentReference,
  countPostsByDay,
  momentAccountLabel,
  postsForDay,
  resolveMomentDay,
  resolveMomentPost,
} from './model.ts'
import { CitrusArt } from './art.tsx'
import { CardHead, Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Pressable, Segmented, Select, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'

type MomentFilter = MomentDayId | 'all'

function initialCopies(): Record<string, string> {
  return Object.fromEntries(MOMENT_POSTS.map((post) => [post.id, post.defaultCopy]))
}

export function MomentsPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(props.notify)
  const [filter, setFilter] = useState<MomentFilter>('all')
  const [selectedPostId, setSelectedPostId] = useState(MOMENT_POSTS[0].id)
  const [copies, setCopies] = useState<Record<string, string>>(initialCopies)
  const [accountId, setAccountId] = useState(MOMENT_ACCOUNTS[0].id)
  const [goal, setGoal] = useState<MomentGoalId>('scene')
  const [rhythm, setRhythm] = useState<MomentRhythmId>('three')
  const [note, setNote] = useState(MOMENT_DEFAULT_NOTE)

  const visiblePosts = postsForDay(MOMENT_POSTS, filter)
  const counts = countPostsByDay(MOMENT_POSTS)
  const selectedPost = resolveMomentPost(visiblePosts, selectedPostId)
  const selectedCopy = selectedPost ? (copies[selectedPost.id] ?? selectedPost.defaultCopy) : ''
  const rhythmInfo = MOMENT_RHYTHMS.find((item) => item.id === rhythm) ?? MOMENT_RHYTHMS[0]
  const gap = rhythmInfo.target - MOMENT_POSTS.length
  const accountLabel = momentAccountLabel(accountId)

  const pickDay = (next: MomentFilter) => {
    setFilter(next)
    const list = postsForDay(MOMENT_POSTS, next)
    if (list.length > 0) setSelectedPostId(list[0].id)
    if (next === 'all') {
      say(`已回到整周视图：本周共有 ${MOMENT_POSTS.length} 条示例排期。`, 'info')
      return
    }
    const day = resolveMomentDay(next)
    if (list.length === 0) {
      say(`${day.label}（6 月 ${day.date} 日）为留白日：暂无示例排期，可在右侧按节奏补充或查看整周。`, 'info')
    } else {
      say(`已筛选${day.label}（6 月 ${day.date} 日）：${list.length} 条示例排期，点击卡片可修改文案。`, 'info')
    }
  }

  const pickPost = (postId: string) => {
    const post = MOMENT_POSTS.find((item) => item.id === postId)
    if (!post) return
    setSelectedPostId(post.id)
    const day = resolveMomentDay(post.dayId)
    say(`已选中${day.label} ${post.time}「${post.kind}」，可在右侧编辑示例文案。`, 'info')
  }

  const pickGoal = (next: MomentGoalId) => {
    setGoal(next)
    say(`本周目标已切换为「${MOMENT_GOALS.find((item) => item.id === next)?.label}」（仅页内示例）。`, 'info')
  }

  const pickRhythm = (next: MomentRhythmId) => {
    setRhythm(next)
    const info = MOMENT_RHYTHMS.find((item) => item.id === next) ?? MOMENT_RHYTHMS[0]
    const remain = info.target - MOMENT_POSTS.length
    say(
      remain > 0
        ? `排期节奏已切换为「${info.label}」：当前 ${MOMENT_POSTS.length} 条示例，还差 ${remain} 条留白。`
        : `排期节奏已切换为「${info.label}」：与当前示例条数一致（仅页内示意）。`,
      'info',
    )
  }

  const appendToDraft = () => {
    if (!selectedPost) return
    const result = appendMomentReference(props.draft, selectedPost, selectedCopy, accountId)
    if (!result.added) {
      say('共享草稿里已包含这条朋友圈排期引用，未重复追加。', 'info')
      return
    }
    props.setDraft(result.draft)
    say(`已将${resolveMomentDay(selectedPost.dayId).label} ${selectedPost.time} 的示例文案引用追加到共享草稿（仅本地草稿，不会发布）。`, 'ok')
  }

  const previewWeek = () => {
    say(
      `UI 预览：本周（${MOMENT_WEEK_LABEL}）共 ${MOMENT_POSTS.length} 条示例排期；节奏「${rhythmInfo.label}」，目标「${MOMENT_GOALS.find((item) => item.id === goal)?.label}」，人设「${accountLabel}」。不会发布到朋友圈或写入真实排期。`,
      'ok',
    )
  }

  return (
    <PageFrame
      pageId="moments"
      label="朋友圈运营"
      tagline="用周日历安排一周的朋友圈主题与草稿：按天筛选、调整文案，再把选中的排期引用到共享草稿。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">本周示例 {MOMENT_POSTS.length} 条</span>}
    >
      <div className="media-studios-layout">
        <div className="media-studios-main">
          <section className="media-studios-card">
            <CardHead
              icon={<CalendarDays size={17} />}
              title="本周发布计划"
              sub={`6 月 15 日至 21 日 · ${MOMENT_DAYS[0].label}到${MOMENT_DAYS[6].label} · 示例排期`}
              extra={
                <Pressable
                  type="button"
                  className="media-studios-chip"
                  aria-pressed={filter === 'all'}
                  data-media-studios-day="all"
                  onClick={() => pickDay('all')}
                >
                  查看整周
                </Pressable>
              }
            />
            <div className="media-studios-week" role="group" aria-label="本周周日历（6 月 15 日至 21 日）">
              {MOMENT_DAYS.map((day) => {
                const count = counts[day.id] ?? 0
                const active = filter === day.id
                return (
                  <Pressable
                    key={day.id}
                    type="button"
                    className="media-studios-day"
                    aria-pressed={active}
                    aria-label={`${day.label} 6 月 ${day.date} 日，${count > 0 ? `${count} 条示例排期` : '留白'}`}
                    data-media-studios-day={day.id}
                    onClick={() => pickDay(day.id)}
                  >
                    <span className="media-studios-day-name">{day.short}</span>
                    <span className="media-studios-day-date">{day.date}</span>
                    <span className="media-studios-day-dots" aria-hidden="true">
                      {count > 0
                        ? Array.from({ length: count }, (_, index) => <i key={index} />)
                        : <i className="is-empty" />}
                    </span>
                    <small>{count > 0 ? `${count} 条` : '留白'}</small>
                  </Pressable>
                )
              })}
            </div>

            <div className="media-studios-post-list" role="group" aria-label="本周朋友圈排期列表">
              {visiblePosts.length === 0 ? (
                <div className="media-studios-empty">
                  这一天留白：暂无示例排期。可以点击「查看整周」回到全周，或切换其它日期。
                </div>
              ) : (
                visiblePosts.map((post) => {
                  const day = resolveMomentDay(post.dayId)
                  const active = selectedPost?.id === post.id
                  const copy = copies[post.id] ?? post.defaultCopy
                  return (
                    <article key={post.id} className={`media-studios-post${active ? ' is-selected' : ''}`} data-media-studios-post={post.id}>
                      <div className="media-studios-post-thumb" aria-hidden="true">
                        <CitrusArt variant={post.variant} title={post.kind} subtitle={`${day.short} ${post.time}`} compact />
                      </div>
                      <div className="media-studios-post-body">
                        <span className="media-studios-post-meta">
                          <em>{day.label} {post.time}</em>
                          <b>{post.kind}</b>
                        </span>
                        <strong>{post.title}</strong>
                        <p>{copy}</p>
                      </div>
                      <span className="media-studios-post-check" aria-hidden="true">
                        {active ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                      </span>
                      <Pressable
                        type="button"
                        className="media-studios-hit"
                        aria-pressed={active}
                        aria-label={`选择并编辑${day.label} ${post.time} ${post.kind}：${post.title}`}
                        onClick={() => pickPost(post.id)}
                      />
                    </article>
                  )
                })
              )}
            </div>
            <div className="media-studios-week-foot">
              <span>已排 {MOMENT_POSTS.length} 条示例</span>
              <span className="media-studios-dot" aria-hidden="true" />
              <span>目标节奏：{rhythmInfo.label}</span>
              <span className="media-studios-dot" aria-hidden="true" />
              <strong className={gap > 0 ? 'media-studios-warn-text' : ''}>
                {gap > 0 ? `还差 ${gap} 条留白` : '已与示例节奏一致'}
              </strong>
            </div>
            <GuardNote>日历日期、文案与节奏均为虚构示例；不读取真实朋友圈、不自动发布或定时发送。</GuardNote>
          </section>
        </div>

        <aside className="media-studios-aside" aria-label="排期与文案设置">
          <section className="media-studios-card media-studios-card--soft">
            <CardHead icon={<Sparkles size={17} />} title="排期与文案" sub="所选内容即时同步到左侧卡片" />
            <Field label="人设账号">
              <Select
                value={accountId}
                options={MOMENT_ACCOUNTS.map((account) => ({ value: account.id, label: account.label }))}
                onChange={(value) => {
                  setAccountId(value)
                  say(`示例人设已切换为「${momentAccountLabel(value)}」（仅页内示范，不读取真实账号）。`, 'info')
                }}
                ariaLabel="人设账号"
                variant="field"
                triggerClassName="media-studios-select"
              />
            </Field>
            <Field label="本周目标">
              <Segmented
                ariaLabel="本周目标"
                className="media-studios-seg"
                value={goal}
                options={MOMENT_GOALS.map((item) => ({
                  value: item.id,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.id },
                }))}
                onChange={pickGoal}
              />
            </Field>
            <Field label="排期节奏" hint={`${MOMENT_POSTS.length} / ${rhythmInfo.target} 条示例`}>
              <Segmented
                ariaLabel="排期节奏"
                className="media-studios-seg"
                value={rhythm}
                options={MOMENT_RHYTHMS.map((item) => ({
                  value: item.id,
                  label: item.label,
                  data: { 'data-media-studios-seg': item.id },
                }))}
                onChange={pickRhythm}
              />
            </Field>
            <Field label="本周备注" hint={`${note.trim().length} 字 · 仅页内`}>
              <TextArea
                className="media-studios-textarea-shell"
                textareaClassName="media-studios-textarea"
                rows={2}
                value={note}
                maxLength={120}
                aria-label="本周备注"
                onChange={(event) => setNote(event.target.value)}
              />
            </Field>

            <div className="media-studios-editor-box">
              <div className="media-studios-draft-head">
                <b>{selectedPost ? `选中排期 · ${resolveMomentDay(selectedPost.dayId).label} ${selectedPost.time}` : '未选中排期'}</b>
                {selectedPost ? <span className="media-studios-tag">{selectedPost.kind}</span> : null}
              </div>
              {selectedPost ? (
                <>
                  <Field label="朋友圈文案" hint={`${selectedCopy.trim().length} / 80`}>
                    <TextArea
                      className="media-studios-textarea-shell"
                      textareaClassName="media-studios-textarea"
                      rows={3}
                      value={selectedCopy}
                      maxLength={80}
                      aria-label="朋友圈示例文案"
                      onChange={(event) => {
                        const next = event.target.value
                        setCopies((previous) => ({ ...previous, [selectedPost.id]: next }))
                      }}
                    />
                  </Field>
                  <Pressable type="button" className="media-studios-ghost-btn media-studios-btn-block" data-media-studios-action="quote-moment" onClick={appendToDraft}>
                    引用这条排期到共享草稿
                  </Pressable>
                </>
              ) : (
                <p className="media-studios-muted">留白日没有可编辑的排期文案；可切换其它日期或查看整周。</p>
              )}
            </div>

            <Pressable type="button" className="media-studios-primary media-studios-btn-block" onClick={previewWeek}>
              <Sparkles size={15} aria-hidden="true" /> 预览本周排期
            </Pressable>
            <GuardNote>仅作内容排期预览，不会发布到朋友圈或写入真实排期数据。</GuardNote>
          </section>

          {props.draft ? (
            <section className="media-studios-card media-studios-card--draft" aria-label="共享草稿预览">
              <div className="media-studios-draft-head">
                <b>共享草稿</b>
                <span className="media-studios-muted">{props.draft.length} 字符</span>
              </div>
              <div className="media-studios-draft-body media-studios-draft-body--sm">{props.draft}</div>
            </section>
          ) : null}
        </aside>
      </div>
    </PageFrame>
  )
}
