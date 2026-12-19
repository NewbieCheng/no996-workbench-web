import { useId, useState } from 'react'
import {
  BookOpenCheck,
  Feather,
  FileText,
  FolderKanban,
  Info,
  LibraryBig,
  ListFilter,
  Plus,
  Search,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  DOC_CATEGORIES,
  SAMPLE_DOCS,
  type DocCategory,
} from './data.ts'
import {
  filterDocs,
  resolveDocSelection,
  searchDocs,
} from './model.ts'
import { DocRow, PageLead, Pill, ReferenceAction } from './Shared.tsx'
import { ShelfScene } from './ShelfScene.tsx'

const CATEGORY_ICONS: Readonly<Record<DocCategory, typeof BookOpenCheck>> = {
  corpus: BookOpenCheck,
  styles: Feather,
  manuals: FolderKanban,
}

export function KnowledgePage({ setDraft, notify }: SuperPageProps) {
  const [view, setView] = useState<'category' | 'shelf'>('category')
  const [selectedId, setSelectedId] = useState<string | null>('doc-product')
  const [query, setQuery] = useState('')
  const searchId = useId()

  const visibleDocs = searchDocs(SAMPLE_DOCS, query)
  const selected = resolveDocSelection(visibleDocs, selectedId)
  const selectedCategory = selected
    ? DOC_CATEGORIES.find((category) => category.id === selected.category)
    : null

  const createDoc = (): void => {
    notify('UI 预览：新建文档需要接入工作区知识库并手动保存；当前离线预览不会创建或写入任何文档。')
  }

  return (
    <div className="u04 u04-knowledge">
      <PageLead
        eyebrow={`知识库 · ${SAMPLE_DOCS.length} 份示例文档 / ${DOC_CATEGORIES.length} 个分类`}
        text="统一管理产品资料、风格范例与项目手册。引用时保留出处；资料不会自动变成全局记忆，也不代表真实文件已接入。"
      >
        <button type="button" className="u04-btn u04-btn-soft" onClick={createDoc}>
          <Plus size={15} aria-hidden="true" />
          <span>新建文档</span>
        </button>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="全部文档">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>全部文档</h2>
              <p>按内容归类，或切到书架按用途浏览；两种视图都可选择文档并引用到草稿。</p>
            </div>
            <div className="u04-segmented" role="group" aria-label="知识库视图切换">
              <button
                type="button"
                className="u04-seg-btn"
                aria-pressed={view === 'category'}
                onClick={() => setView('category')}
              >
                <ListFilter size={15} aria-hidden="true" />
                <span>分类视图</span>
              </button>
              <button
                type="button"
                className="u04-seg-btn"
                aria-pressed={view === 'shelf'}
                onClick={() => setView('shelf')}
              >
                <LibraryBig size={15} aria-hidden="true" />
                <span>书架视图</span>
              </button>
            </div>
          </div>

          <div className="u04-search-row">
            <label className="u04-search" htmlFor={searchId}>
              <Search size={16} aria-hidden="true" />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索示例文档：产品、口吻、审核…"
                autoComplete="off"
              />
            </label>
            {query ? (
              <button type="button" className="u04-btn u04-btn-ghost u04-btn-sm" onClick={() => setQuery('')}>
                <X size={14} aria-hidden="true" />
                <span>清空</span>
              </button>
            ) : (
              <span className="u04-search-count">共 {visibleDocs.length} 份示例</span>
            )}
          </div>

          {view === 'category' ? (
            <div className="u04-cat-list">
              {DOC_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category.id]
                const docs = filterDocs(visibleDocs, category.id)
                return (
                  <section key={category.id} className={`u04-cat-group u04-cat-${category.id}`} aria-label={category.label}>
                    <div className="u04-cat-head">
                      <span className="u04-cat-glyph" aria-hidden="true"><Icon size={18} /></span>
                      <div className="u04-cat-copy">
                        <h3>{category.label}</h3>
                        <p>{category.kicker} · {category.description}</p>
                      </div>
                      <span className="u04-cat-count">{docs.length} 份</span>
                    </div>
                    {docs.length > 0 ? (
                      <div className="u04-list">
                        {docs.map((doc) => (
                          <DocRow
                            key={doc.id}
                            doc={doc}
                            selected={selected?.id === doc.id}
                            onSelect={() => setSelectedId(doc.id)}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="u04-empty-inline">这个分类下没有匹配的示例文档。</p>
                    )}
                  </section>
                )
              })}
            </div>
          ) : (
            <ShelfScene
              docs={visibleDocs}
              selectedId={selected?.id ?? null}
              onSelect={setSelectedId}
              compact
              emptyText="没有匹配的示例书册，试试清空搜索或换一个关键词。"
            />
          )}
        </section>

        <aside className="u04-card u04-detail" aria-label="文档摘要">
          {selected && selectedCategory ? (
            <>
              <div className="u04-detail-head">
                <span className="u04-eyebrow">文档摘要</span>
                <Pill tone="neutral">{selectedCategory.label}</Pill>
              </div>
              <h3 className="u04-detail-title">{selected.title}</h3>
              <p className="u04-detail-subline">{selected.kind} · {selected.version} · {selected.updated}</p>
              <p className="u04-detail-summary">{selected.summary}</p>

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
                  <dt>归属</dt>
                  <dd>{selectedCategory.kicker} · 维护 {selected.owner}</dd>
                </div>
                <div>
                  <dt>引用出处</dt>
                  <dd>{selected.citation}</dd>
                </div>
              </dl>

              <div className="u04-hint">
                <Info size={15} aria-hidden="true" />
                <p>引用文档时保留来源。资料不会自动变成全局记忆，仍需人工确认与适用范围授权。</p>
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
                  onClick={() => notify(`UI 预览：完整文档需接入工作区知识库后开放；本次仅展示《${selected.title}》的示例摘要。`)}
                >
                  <FileText size={15} aria-hidden="true" />
                  <span>查看全文（预览）</span>
                </button>
              </div>
            </>
          ) : (
            <div className="u04-empty">
              <span className="u04-empty-icon" aria-hidden="true"><Search size={22} /></span>
              <h3>没有匹配的示例文档</h3>
              <p>当前搜索只过滤本页的虚构样例，不会访问真实知识库。清空关键词后再看看。</p>
              <button type="button" className="u04-btn u04-btn-soft" onClick={() => setQuery('')}>
                <X size={14} aria-hidden="true" />
                <span>清空搜索</span>
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
