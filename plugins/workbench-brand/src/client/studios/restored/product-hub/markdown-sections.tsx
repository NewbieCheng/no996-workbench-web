/**
 * 阶段文档的只读章节视图：只按正文里已有的 Markdown 标题折叠展示，
 * 与上方可编辑全文一一对应，不生成、不改写任何内容。
 */
import { splitMarkdownSections } from './markdown.ts'

export function MarkdownSectionView(props: {
  readonly content: string
  readonly title?: string
  readonly dataKind: string
}) {
  const { content, title = '章节视图', dataKind } = props
  if (!content.trim()) return null
  const sections = splitMarkdownSections(content)
  return (
    <details className="ph-more ph-sectionFold" data-product-sections={dataKind}>
      <summary className="ph-moreSummary">
        {title}
        <span className="ph-moreHint">{sections.length} 节 · 只读</span>
      </summary>
      <div className="ph-sectionList">
        {sections.map((section, index) => (
          <section
            className={`ph-sectionItem is-level-${section.level}`}
            key={`${index}-${section.heading}`}
            data-section-heading={section.heading}
          >
            <h5 className="ph-sectionTitle">{section.heading}</h5>
            {section.content ? (
              <div className="ph-sectionContent">{section.content}</div>
            ) : (
              <p className="ph-hint">（本节尚未填写内容）</p>
            )}
          </section>
        ))}
      </div>
    </details>
  )
}
