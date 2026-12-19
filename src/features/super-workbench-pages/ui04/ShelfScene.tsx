import { DOC_CATEGORIES, type KnowledgeDoc } from './data.ts'

/**
 * 纯 CSS 透视的分层书架：三层分别对应三类知识资料，书脊可点击选择。
 * 不加载图片、模型或真实文件；所有书册都来自页内虚构样例。
 */
export function ShelfScene({
  docs,
  selectedId,
  onSelect,
  compact = false,
  emptyText = '没有匹配的示例书册。',
}: {
  docs: readonly KnowledgeDoc[]
  selectedId: string | null
  onSelect(id: string): void
  compact?: boolean
  emptyText?: string
}) {
  const hasAny = DOC_CATEGORIES.some((category) => docs.some((doc) => doc.category === category.id))
  if (!hasAny) {
    return (
      <div className="u04-shelf-scene u04-shelf-scene-empty">
        <p className="u04-empty-inline">{emptyText}</p>
      </div>
    )
  }

  return (
    <div className={`u04-shelf-scene${compact ? ' is-compact' : ''}`}>
      <div className="u04-shelf-perspective">
        {DOC_CATEGORIES.map((category, layerIndex) => {
          const books = docs.filter((doc) => doc.category === category.id)
          return (
            <section
              key={category.id}
              className={`u04-shelf-layer u04-shelf-${category.id}`}
              aria-label={`第 ${layerIndex + 1} 层：${category.label}`}
            >
              <div className="u04-shelf-label">
                <span className="u04-shelf-index">第 {layerIndex + 1} 层</span>
                <span className="u04-shelf-title">{category.label}</span>
                <span className="u04-shelf-count">{books.length} 本 · {category.kicker}</span>
              </div>
              <div className="u04-shelf-board">
                {books.length > 0 ? (
                  books.map((doc, index) => {
                    const selected = doc.id === selectedId
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        className={`u04-book u04-book-tone-${(index % 3) + 1}${selected ? ' is-selected' : ''}`}
                        aria-pressed={selected}
                        aria-label={`《${doc.title}》，${category.label}，${doc.kind}`}
                        title={`${doc.title} · ${doc.kind}`}
                        onClick={() => onSelect(doc.id)}
                      >
                        <span className="u04-book-band" aria-hidden="true" />
                        <span className="u04-book-spine">{doc.spine}</span>
                        <span className="u04-book-dot" aria-hidden="true" />
                      </button>
                    )
                  })
                ) : (
                  <span className="u04-shelf-empty">这一层没有匹配的书册</span>
                )}
                <span className="u04-shelf-edge" aria-hidden="true" />
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
