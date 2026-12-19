import { useState } from 'react'
import { Info, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { SAMPLE_DOCS } from './data.ts'
import { filterDocs, resolveDocSelection } from './model.ts'
import { DocRow, PageLead, Pill, ReferenceAction } from './Shared.tsx'

const CORPUS_GROUPS: readonly { readonly id: string; readonly label: string; readonly hint: string; readonly docIds: readonly string[] }[] = [
  { id: 'product', label: '产品资料', hint: '口感、规格与常见问答', docIds: ['doc-product', 'doc-faq'] },
  { id: 'rules', label: '规范与流程', hint: '品牌表达规范与审核清单', docIds: ['doc-brand', 'doc-audit'] },
]

export function CorpusPage({ setDraft, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>('doc-product')
  const docs = filterDocs(SAMPLE_DOCS, 'corpus')
  const selected = resolveDocSelection(docs, selectedId) ?? docs[0]
  const docById = (id: string) => docs.find((doc) => doc.id === id)

  return (
    <div className="u04 u04-corpus">
      <PageLead
        eyebrow="产品与规则 · 工作区正式典藏（示例）"
        text="集中查看产品资料、品牌规范与审核流程。资料不会自动变成全局规则，引用时保留出处与版本。"
      >
        <button
          type="button"
          className="u04-btn u04-btn-soft"
          onClick={() => notify('UI 预览：新建产品资料需要接入工作区知识库并手动保存；本次不会创建或写入任何文档。')}
        >
          <Plus size={15} aria-hidden="true" />
          <span>新建文档</span>
        </button>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane" aria-label="产品与规则文档">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>正式典藏</h2>
              <p>按“产品资料”与“规范与流程”两组浏览；选中文档可查看其可引用规则与出处。</p>
            </div>
            <Pill tone="ok" icon={<ShieldCheck size={13} aria-hidden="true" />}>只读样例</Pill>
          </div>

          <div className="u04-cat-list">
            {CORPUS_GROUPS.map((group) => (
              <section key={group.id} className="u04-cat-group" aria-label={group.label}>
                <div className="u04-group-head">
                  <h3 className="u04-group-title">{group.label}</h3>
                  <span className="u04-group-hint">{group.hint}</span>
                </div>
                <div className="u04-list">
                  {group.docIds.map((id) => {
                    const doc = docById(id)
                    if (!doc) return null
                    return (
                      <DocRow
                        key={doc.id}
                        doc={doc}
                        selected={selected.id === doc.id}
                        onSelect={() => setSelectedId(doc.id)}
                      />
                    )
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>本页只展示虚构的产品与规则样例，不读取真实商品库、品牌文档或 MyBrain 正式库。</p>
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="资料详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">资料详情</span>
            <Pill tone="neutral">{selected.kind} · {selected.version}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.title}</h3>
          <p className="u04-detail-subline">工作区正式典藏 · 维护 {selected.owner} · {selected.updated}</p>
          <p className="u04-detail-summary">{selected.summary}</p>

          {selected.rules && selected.rules.length > 0 ? (
            <div className="u04-detail-section u04-rule-box">
              <div className="u04-section-head">
                <span className="u04-mini-label"><ShieldCheck size={14} aria-hidden="true" />可引用规则</span>
                <Pill tone="ok">已确认 · 示例</Pill>
              </div>
              <ol className="u04-rule-list">
                {selected.rules.map((rule) => <li key={rule}>{rule}</li>)}
              </ol>
            </div>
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
            <div>
              <dt>内容性质</dt>
              <dd>离线预览样例 · 不来自 MyBrain 正式库</dd>
            </div>
          </dl>

          <div className="u04-hint">
            <Info size={15} aria-hidden="true" />
            <p>资料不会自动变成规则；转为正式规则须经人工确认，并由正式记忆库写入。</p>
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
              onClick={() => notify(`UI 预览：把《${selected.title}》转为正式规则需要人工确认并接入 MyBrain；本次不会创建或修改规则，也不会自动确认。`)}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>转为规则（预览）</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  )
}
