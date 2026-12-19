import { useMemo, useState } from 'react'
import {
  ChevronRight,
  Clock,
  Lightbulb,
  Pencil,
  Plus,
  Quote,
  ShieldCheck,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { SAMPLE_RULES } from './data.ts'
import {
  filterRulesByScope,
  resolveRuleSelection,
  type ScopeFilter,
} from './model.ts'
import {
  PageLead,
  Pill,
  PROPOSAL_SCOPE_LABELS,
  ReferenceAction,
  ScopeTag,
} from './Shared.tsx'

const FILTERS: readonly { readonly value: ScopeFilter; readonly label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'global', label: '全局' },
  { value: 'project', label: '项目' },
  { value: 'session', label: '当前会话' },
]

export function MemoryPage({ setDraft, notify }: SuperPageProps) {
  const [filter, setFilter] = useState<ScopeFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(SAMPLE_RULES[0].id)

  const visibleRules = useMemo(() => filterRulesByScope(SAMPLE_RULES, filter), [filter])
  const selected = resolveRuleSelection(visibleRules, selectedId)

  const countFor = (value: ScopeFilter): number => {
    if (value === 'all') return SAMPLE_RULES.length
    return SAMPLE_RULES.filter((rule) => rule.scope === value).length
  }

  const createRule = (): void => {
    notify('UI 预览：新建记忆需要手动填写并确认后写入 MyBrain 正式库；当前离线预览不会创建、保存或自动确认规则。')
  }

  return (
    <div className="u04 u04-memory">
      <PageLead
        eyebrow={`已确认规则 · ${SAMPLE_RULES.length} 条示例`}
        text="所有工具共用一个记忆入口，按本次任务的适用范围引用。全局入口不等于全部注入，正式规则仍由 MyBrain 维护。"
      >
        <button type="button" className="u04-btn u04-btn-soft" onClick={createRule}>
          <Plus size={15} aria-hidden="true" />
          <span>新建记忆</span>
        </button>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="已确认规则列表">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>已确认规则</h2>
              <p>先按作用范围筛选，再选择一条查看来源、依据与适用范围。</p>
            </div>
            <Pill tone="ok" icon={<ShieldCheck size={13} aria-hidden="true" />}>人工确认样例</Pill>
          </div>

          <div className="u04-filter-row" role="group" aria-label="按作用范围筛选规则">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                className="u04-filter-chip"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
              >
                <span>{item.label}</span>
                <em>{countFor(item.value)}</em>
              </button>
            ))}
          </div>

          {visibleRules.length > 0 ? (
            <div className="u04-list">
              {visibleRules.map((rule) => {
                const active = selected?.id === rule.id
                return (
                  <button
                    key={rule.id}
                    type="button"
                    className="u04-row u04-rule-row"
                    aria-pressed={active}
                    onClick={() => setSelectedId(rule.id)}
                  >
                    <span className="u04-row-glyph" aria-hidden="true">
                      <Lightbulb size={17} />
                    </span>
                    <span className="u04-row-copy">
                      <span className="u04-row-title-line">
                        <span className="u04-row-title">{rule.title}</span>
                        <ScopeTag scope={rule.scope} muted={!active} />
                      </span>
                      <span className="u04-row-sub">{rule.summary}</span>
                      <span className="u04-row-meta">{rule.category} · {rule.source}</span>
                    </span>
                    <ChevronRight className="u04-row-chevron" size={16} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="u04-empty-inline">这个作用范围下没有示例规则，切换其他范围再看看。</p>
          )}
        </section>

        {selected ? (
          <aside className="u04-card u04-detail" aria-label="记忆详情">
            <div className="u04-detail-head">
              <span className="u04-eyebrow">记忆详情</span>
              <Pill tone="ok" icon={<ShieldCheck size={13} aria-hidden="true" />}>已确认 · 示例</Pill>
            </div>
            <h3 className="u04-detail-title">{selected.title}</h3>
            <p className="u04-detail-summary">{selected.summary}</p>

            <div className="u04-rule-quote">
              <Quote size={16} aria-hidden="true" />
              <p>{selected.content}</p>
            </div>

            <dl className="u04-facts">
              <div>
                <dt>生效范围</dt>
                <dd><ScopeTag scope={selected.scope} /> <span>{PROPOSAL_SCOPE_LABELS[selected.scope]}</span></dd>
              </div>
              <div>
                <dt>来源</dt>
                <dd>{selected.source}</dd>
              </div>
              <div>
                <dt>依据</dt>
                <dd>{selected.evidence}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd><span className="u04-inline-icon"><Clock size={13} aria-hidden="true" />{selected.updated}</span></dd>
              </div>
            </dl>

            <div className="u04-tag-row">
              {selected.tags.map((tag) => <span key={tag} className="u04-tag">#{tag}</span>)}
            </div>

            <div className="u04-hint">
              <Lightbulb size={15} aria-hidden="true" />
              <p>自动捕获只生成待确认提案，不会直接改写正式记忆。当前为离线预览，不会写入 MyBrain。</p>
            </div>

            <div className="u04-actions">
              <ReferenceAction
                title={selected.title}
                citation={selected.citation}
                setDraft={setDraft}
                notify={notify}
              />
              <button
                type="button"
                className="u04-btn u04-btn-ghost"
                onClick={() => notify(`UI 预览：编辑「${selected.title}」需要接入正式记忆库并经人工确认；本次不会修改任何规则。`)}
              >
                <Pencil size={15} aria-hidden="true" />
                <span>编辑（预览）</span>
              </button>
            </div>
          </aside>
        ) : (
          <aside className="u04-card u04-detail" aria-label="记忆详情">
            <p className="u04-empty-inline">请选择一条可见的示例规则。</p>
          </aside>
        )}
      </div>
    </div>
  )
}
