/**
 * 人设档案三组页签与 12 项字段确认（受控视图）。
 * 只展示当前页签的一组字段；编辑、确认与进度来源均由页面状态注入。
 */
import { StudioActionBar } from '../../shared/studio-ui.tsx'
import { Button, Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { INTRO_GROUPS, INTRO_SOURCE_FROM_USER, INTRO_SOURCE_SUGGESTED } from '../options.ts'
import {
  introFieldConfirmedOf,
  introGroupStatsOf,
  introValueOf,
  isIntroPending,
} from '../intro.ts'
import type { PersonaProfile } from '../types.ts'

export function PersonaArchiveCard(props: {
  readonly uid: string
  readonly draft: PersonaProfile
  readonly introConfirmed: readonly boolean[]
  readonly introSource: readonly string[]
  readonly activeIntroTab: number
  readonly onTabChange: (index: number) => void
  readonly onEditField: (index: number, value: string) => void
  readonly onConfirmGroup: (groupIndex: number) => void
}) {
  const {
    uid, draft, introConfirmed, introSource, activeIntroTab, onTabChange, onEditField, onConfirmGroup,
  } = props
  const introFields = INTRO_GROUPS.flatMap((group) => group.fields)
  const confirmedIntroCount = introFields.filter((_, index) => introFieldConfirmedOf(draft, introConfirmed, index)).length
  const filledIntroCount = introFields.filter((field) => !isIntroPending(introValueOf(draft, field.key))).length
  const groupIndex = activeIntroTab
  const group = INTRO_GROUPS[groupIndex]!
  const start = groupIndex * 4
  const stats = introGroupStatsOf(draft, introConfirmed, groupIndex)
  const allGroupConfirmed = stats.allConfirmed
  return (
    <section className="persona-archive-card" aria-label="人设档案">
      <header className="persona-archive-card__head">
        <div className="persona-archive-card__head-copy">
          <h2>人设档案</h2>
          <p className="persona-archive-card__lead">
            三组共 12 项，直接核对；逐组确认只记录在本页草稿，不写入知识库或正式档案。
          </p>
        </div>
        <div className="persona-archive-card__progress">
          <span>已确认 <strong>{confirmedIntroCount}</strong> / 12</span>
          <span>已填写 <strong>{filledIntroCount}</strong> / 12</span>
          <div className="persona-progress" aria-hidden="true">
            <i style={{ width: `${(confirmedIntroCount / 12) * 100}%` }} />
          </div>
        </div>
      </header>
      <div className="persona-intro-tabs" role="tablist" aria-label="人设档案分组" data-persona-intro-tabs="">
        {INTRO_GROUPS.map((tabGroup, tabIndex) => {
          const tabStats = introGroupStatsOf(draft, introConfirmed, tabIndex)
          const active = activeIntroTab === tabIndex
          return (
            <Pressable
              key={tabGroup.label}
              role="tab"
              id={`${uid}-intro-tab-${tabIndex}`}
              aria-selected={active}
              aria-controls={`${uid}-intro-panel`}
              tabIndex={active ? 0 : -1}
              className={`persona-intro-tab${active ? ' is-active' : ''}`}
              data-persona-intro-tab={tabIndex}
              data-persona-intro-tab-active={active ? 'true' : undefined}
              onClick={() => onTabChange(tabIndex)}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                event.preventDefault()
                const next = event.key === 'Home' ? 0
                  : event.key === 'End' ? INTRO_GROUPS.length - 1
                    : (tabIndex + (event.key === 'ArrowRight' ? 1 : -1) + INTRO_GROUPS.length) % INTRO_GROUPS.length
                onTabChange(next)
                if (typeof document !== 'undefined') {
                  document.getElementById(`${uid}-intro-tab-${next}`)?.focus()
                }
              }}
            >
              <span className="persona-intro-tab__label">{tabGroup.label}</span>
              <span className="persona-intro-tab__meta">
                <span data-persona-tab-confirmed={tabIndex}>已确认 {tabStats.confirmed}/{tabStats.total}</span>
                <span data-persona-tab-filled={tabIndex}>已填写 {tabStats.filled}/{tabStats.total}</span>
              </span>
            </Pressable>
          )
        })}
      </div>
      <div
        className="persona-intro-groups"
        data-persona-intro-fields=""
        data-persona-active-group={groupIndex}
        role="tabpanel"
        id={`${uid}-intro-panel`}
        aria-labelledby={`${uid}-intro-tab-${groupIndex}`}
      >
        <section
          key={group.label}
          className="persona-intro-group"
          data-persona-intro-group={groupIndex}
          aria-label={group.label}
        >
          <header className="persona-intro-group__head">
            <div className="persona-intro-group__title">
              <span className="persona-intro-group__num" aria-hidden="true">
                {String(groupIndex + 1).padStart(2, '0')}
              </span>
              <h3>{group.label}</h3>
            </div>
            <div className="persona-intro-group__meta">
              <span>已确认 {stats.confirmed}/4</span>
              <span>已填写 {stats.filled}/4</span>
              {allGroupConfirmed ? (
                <span className="persona-badge persona-badge--draft" data-persona-group-confirmed="">
                  本组已确认
                </span>
              ) : null}
            </div>
          </header>
          <div className="persona-intro-group__fields">
            {group.fields.map((field, offset) => {
              const index = start + offset
              const value = introValueOf(draft, field.key)
              const pending = isIntroPending(value)
              const confirmed = introFieldConfirmedOf(draft, introConfirmed, index)
              const source = pending ? '' : (introSource[index] || '')
              const sourceLabel = source || (!pending && !confirmed ? INTRO_SOURCE_SUGGESTED : '')
              return (
                <article className="persona-intro-field" key={field.key} data-persona-field={field.label}>
                  <div className="persona-intro-field__head">
                    <strong>{field.label}</strong>
                    <span className={`persona-field-tag${confirmed ? ' is-done' : pending ? ' is-empty' : value ? ' is-pending' : ' is-empty'}`}>
                      {confirmed ? '已确认' : pending ? '待补充' : value ? '待确认' : '待填写'}
                    </span>
                    {!pending && value && sourceLabel ? (
                      <span className={`persona-field-source${source === INTRO_SOURCE_FROM_USER ? ' is-user' : ''}`}>
                        {sourceLabel}
                      </span>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="persona-intro-field__edit"
                      aria-label={`编辑${field.label}`}
                      onClick={() => onEditField(index, value)}
                    >
                      {value ? '编辑' : '填写'}
                    </Button>
                  </div>
                  <p className={`persona-intro-field__value${value && !pending ? '' : ' is-empty'}`}>
                    {value || '尚未填写'}
                  </p>
                </article>
              )
            })}
          </div>
          <div className="persona-intro-group__foot">
            <p className="persona-intro-group__hint">
              {allGroupConfirmed
                ? '本组四项均已确认。'
                : stats.filled < group.fields.length
                  ? `还差 ${group.fields.length - stats.filled} 项未填写或待补充；补齐真实信息后再确认本组。`
                  : `本组已填写 ${stats.filled}/4 项；确认后本组四项才标为已确认。`}
            </p>
            <Button
              variant={allGroupConfirmed ? 'outline' : 'primary'}
              size="sm"
              className={`persona-btn persona-btn--sm persona-intro-group__confirm${allGroupConfirmed ? ' persona-btn--outline' : ' persona-btn--primary'}`}
              data-persona-confirm-group=""
              data-persona-confirm-group-index={groupIndex}
              disabled={allGroupConfirmed}
              onClick={() => onConfirmGroup(groupIndex)}
            >
              {allGroupConfirmed
                ? '本组已确认'
                : groupIndex === INTRO_GROUPS.length - 1 ? '确认本组' : '确认本组并继续'}
            </Button>
          </div>
        </section>
      </div>
      <StudioActionBar className="persona-archive-card__footer">
        <p className="persona-archive-card__footnote">
          确认只表示本页人设字段已核对，不代表写入知识库或 MyBrain 记忆；归档与记忆提案需在「更多」中单独操作。
        </p>
        {confirmedIntroCount === 12 ? (
          <span className="persona-badge persona-badge--draft" data-persona-all-confirmed="">
            已全部确认
          </span>
        ) : null}
      </StudioActionBar>
    </section>
  )
}
