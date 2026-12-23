import {
  KNOWLEDGE_REFERENCE_CATEGORIES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'

export interface KnowledgePickerDocumentRowProps {
  readonly entry: KnowledgeDocumentOption
  readonly index: number
  readonly uid: string
  readonly checked: boolean
  readonly category: KnowledgeReferenceCategory
  readonly busy: boolean
  readonly onToggle: (rel: string) => void
  readonly onCategoryChange: (rel: string, value: string) => void
}

/** Controlled document row; selection and category are owned by the hook. */
export function KnowledgePickerDocumentRow({
  entry,
  index,
  uid,
  checked,
  category,
  busy,
  onToggle,
  onCategoryChange,
}: KnowledgePickerDocumentRowProps) {
  const checkId = `${uid}-knowledge-doc-${index}`
  return (
    <li
      data-studio-knowledge-doc={entry.rel}
      data-studio-knowledge-suggested={entry.suggestedCategory}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 0',
        borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18))',
        flexWrap: 'wrap',
      }}
    >
      <input
        id={checkId}
        type="checkbox"
        data-studio-knowledge-check={entry.rel}
        checked={checked}
        disabled={busy}
        onChange={() => onToggle(entry.rel)}
      />
      <label htmlFor={checkId} style={{ flex: '1 1 220px', minWidth: 0, cursor: 'pointer' }}>
        <span style={{ display: 'block', fontWeight: 600 }}>{entry.name}</span>
        <span
          className="no996-studio__hint"
          style={{ display: 'block', wordBreak: 'break-all' }}
        >
          {entry.path || '（知识库根目录）'} · {entry.rel}
        </span>
      </label>
      <select
        aria-label={`「${entry.name}」的资料分类`}
        data-studio-knowledge-category={entry.rel}
        value={category}
        disabled={busy}
        onChange={(event) => onCategoryChange(entry.rel, event.target.value)}
        style={{
          padding: '4px 8px',
          borderRadius: 8,
          border: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .35))',
          background: 'var(--dsw-alias-bg-layer-1, transparent)',
          color: 'inherit',
        }}
      >
        {KNOWLEDGE_REFERENCE_CATEGORIES.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
    </li>
  )
}
