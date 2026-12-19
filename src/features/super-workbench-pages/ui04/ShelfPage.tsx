import { useState } from 'react'
import { Info, Layers3, LibraryBig } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { DOC_CATEGORIES, SAMPLE_DOCS } from './data.ts'
import { resolveDocSelection } from './model.ts'
import { PageLead, Pill, ReferenceAction } from './Shared.tsx'
import { ShelfScene } from './ShelfScene.tsx'

export function ShelfPage({ setDraft, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(SAMPLE_DOCS[0].id)
  const selected = resolveDocSelection(SAMPLE_DOCS, selectedId) ?? SAMPLE_DOCS[0]
  const layerIndex = DOC_CATEGORIES.findIndex((category) => category.id === selected.category)
  const layer = DOC_CATEGORIES[layerIndex] ?? DOC_CATEGORIES[0]
  const layerLabels = DOC_CATEGORIES.map((category, index) => `第 ${index + 1} 层 ${category.label}`).join(' / ')

  return (
    <div className="u04 u04-shelf">
      <PageLead
        eyebrow={`3D 书架 · ${DOC_CATEGORIES.length} 层 / ${SAMPLE_DOCS.length} 本示例资料`}
        text="按用途分层浏览参考资料：产品与规则、人设与写作风格、项目资料与手册。点击书脊查看示例摘要，引用时保留出处。"
      >
        <Pill tone="neutral" icon={<LibraryBig size={13} aria-hidden="true" />}>纯 CSS 透视示意</Pill>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane u04-shelf-pane" aria-label="分层书架">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>分层书架</h2>
              <p>{layerLabels}</p>
            </div>
            <Pill tone="accent" icon={<Layers3 size={13} aria-hidden="true" />}>点击书脊查看摘要</Pill>
          </div>

          <ShelfScene
            docs={SAMPLE_DOCS}
            selectedId={selected.id}
            onSelect={setSelectedId}
          />
        </section>

        <aside className="u04-card u04-detail" aria-label="书册摘要">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">书册摘要</span>
            <Pill tone="accent">第 {layerIndex + 1} 层 · {layer.label}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.title}</h3>
          <p className="u04-detail-subline">{selected.kind} · {selected.version} · {layer.kicker}</p>
          <p className="u04-detail-summary">{selected.summary}</p>

          <div className="u04-summary-list">
            {selected.sections.slice(0, 2).map((section) => (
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
              <dt>所在层</dt>
              <dd>第 {layerIndex + 1} 层 · {layer.label} · {layer.kicker}</dd>
            </div>
            <div>
              <dt>维护与更新</dt>
              <dd>{selected.owner} · {selected.updated}</dd>
            </div>
            <div>
              <dt>引用出处</dt>
              <dd>{selected.citation}</dd>
            </div>
          </dl>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>3D 书架只是本页的 CSS 透视示意，不加载模型、图片或真实文件；书册内容均为虚构样例。</p>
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
              onClick={() => notify(`UI 预览：完整文档需接入工作区知识库后开放；本次仅展示《${selected.title}》的示例摘要，不会读取真实文件。`)}
            >
              <LibraryBig size={15} aria-hidden="true" />
              <span>查看全文（预览）</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
