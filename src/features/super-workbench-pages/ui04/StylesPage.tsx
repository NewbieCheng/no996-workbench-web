import { useState } from 'react'
import {
  BookOpenCheck,
  Check,
  Feather,
  Info,
  Pencil,
  Plus,
  Quote,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  SAMPLE_DOCS,
  STYLE_PERSONA,
  STYLE_PREFERENCES,
} from './data.ts'
import { filterDocs, resolveDocSelection } from './model.ts'
import { DocRow, PageLead, Pill, ReferenceAction } from './Shared.tsx'

export function StylesPage({ setDraft, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>('doc-persona')
  const docs = filterDocs(SAMPLE_DOCS, 'styles')
  const selected = resolveDocSelection(docs, selectedId) ?? docs[0]

  return (
    <div className="u04 u04-styles">
      <PageLead
        eyebrow={`人设与写作风格 · 1 张人设卡 / ${docs.length} 份风格文档（示例）`}
        text="账号人设、表达偏好与代表样例分开管理。风格只作参考，不自动改写你的草稿，也不替代产品事实与项目约束。"
      >
        <button
          type="button"
          className="u04-btn u04-btn-soft"
          onClick={() => notify('UI 预览：新建风格文档需要接入人设档案并手动保存；本次不会创建或写入任何文档。')}
        >
          <Plus size={15} aria-hidden="true" />
          <span>新建风格文档</span>
        </button>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="人设与风格资料">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>账号人设</h2>
              <p>人设只影响表达方式，不替代产品事实与项目约束。</p>
            </div>
            <Pill tone="accent">虚构人设</Pill>
          </div>

          <div className="u04-persona-card">
            <span className="u04-persona-avatar" aria-hidden="true">{STYLE_PERSONA.monogram}</span>
            <div className="u04-persona-copy">
              <h3>{STYLE_PERSONA.name}</h3>
              <p className="u04-persona-role">{STYLE_PERSONA.role}</p>
              <p className="u04-persona-positioning">{STYLE_PERSONA.positioning}</p>
              <div className="u04-tag-row">
                {STYLE_PERSONA.keywords.map((keyword) => (
                  <span key={keyword} className="u04-tag u04-tag-accent">{keyword}</span>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="u04-btn u04-btn-ghost u04-btn-sm"
              onClick={() => notify('UI 预览：编辑人设卡需要接入人设档案并手动保存；本次不会修改人设、影响召回或写入记忆库。')}
            >
              <Pencil size={14} aria-hidden="true" />
              <span>编辑（预览）</span>
            </button>
          </div>

          <div className="u04-detail-section">
            <div className="u04-section-head">
              <span className="u04-mini-label"><SlidersHorizontal size={14} aria-hidden="true" />表达偏好 · 建议与避免</span>
              <span className="u04-search-count">示例口径</span>
            </div>
            <ul className="u04-pref-list">
              {STYLE_PREFERENCES.map((preference) => (
                <li key={preference.id} className="u04-pref-item">
                  <span className="u04-pref-scene">{preference.scene}</span>
                  <div className="u04-pref-cols">
                    <span className="u04-pref-good">
                      <Check size={13} aria-hidden="true" />
                      <span>{preference.prefer}</span>
                    </span>
                    <span className="u04-pref-bad">
                      <X size={13} aria-hidden="true" />
                      <span>避免：{preference.avoid}</span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="u04-detail-section">
            <div className="u04-section-head">
              <span className="u04-mini-label"><BookOpenCheck size={14} aria-hidden="true" />风格文档</span>
              <span className="u04-search-count">{docs.length} 份示例</span>
            </div>
            <div className="u04-list">
              {docs.map((doc) => (
                <DocRow
                  key={doc.id}
                  doc={doc}
                  selected={selected.id === doc.id}
                  onSelect={() => setSelectedId(doc.id)}
                />
              ))}
            </div>
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="风格文档详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">风格文档</span>
            <Pill tone="neutral">{selected.kind} · {selected.version}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.title}</h3>
          <p className="u04-detail-subline">维护 {selected.owner} · {selected.updated} · 约 {selected.minutes} 分钟阅读</p>
          <p className="u04-detail-summary">{selected.summary}</p>

          {selected.sampleExcerpt ? (
            <blockquote className="u04-excerpt">
              <Quote size={16} aria-hidden="true" />
              <p>{selected.sampleExcerpt}</p>
              <cite>代表样例 · 虚构内容</cite>
            </blockquote>
          ) : null}

          <div className="u04-summary-list">
            {selected.sections.map((section) => (
              <div key={section.heading} className="u04-summary-item">
                <span className="u04-mini-label">{section.heading}</span>
                <p>{section.text}</p>
              </div>
            ))}
          </div>

          <div className="u04-tag-row">
            {selected.tags.map((tag) => <span key={tag} className="u04-tag">#{tag}</span>)}
          </div>

          <dl className="u04-facts">
            <div>
              <dt>引用出处</dt>
              <dd>{selected.citation}</dd>
            </div>
          </dl>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>风格只作为写作参考；引用不会自动改写草稿，也不会替代产品事实与项目约束。</p>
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
              className="u04-btn u04-btn-soft"
              onClick={() => notify(`UI 预览：设为默认风格需要接入人设设置并手动保存；本次不会修改人设或影响真实召回（涉及《${selected.title}》）。`)}
            >
              <Feather size={15} aria-hidden="true" />
              <span>设为默认风格（预览）</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
