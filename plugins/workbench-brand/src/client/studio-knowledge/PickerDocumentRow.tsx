import {
  KNOWLEDGE_REFERENCE_CATEGORIES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import { Checkbox, Chip, Select } from '../../../../../shared/workbench-ui/client/ui.tsx'

const CATEGORY_OPTIONS = KNOWLEDGE_REFERENCE_CATEGORIES.map((option) => ({
  value: option.key,
  label: option.label,
}))

export interface KnowledgePickerDocumentRowProps {
  readonly entry: KnowledgeDocumentOption
  readonly index: number
  readonly uid: string
  readonly checked: boolean
  readonly category: KnowledgeReferenceCategory
  /** This document is already part of the current work's loaded references. */
  readonly loaded?: boolean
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
  loaded = false,
  busy,
  onToggle,
  onCategoryChange,
}: KnowledgePickerDocumentRowProps) {
  const checkId = `${uid}-knowledge-doc-${index}`
  return (
    <li
      data-studio-knowledge-doc={entry.rel}
      data-studio-knowledge-suggested={entry.suggestedCategory}
      {...(loaded ? { 'data-studio-knowledge-doc-loaded': entry.rel } : {})}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 0',
        borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18))',
        flexWrap: 'wrap',
      }}
    >
      <Checkbox
        id={checkId}
        data-studio-knowledge-check={entry.rel}
        checked={checked}
        disabled={busy}
        onChange={() => onToggle(entry.rel)}
      />
      <label htmlFor={checkId} style={{ flex: '1 1 220px', minWidth: 0, cursor: 'pointer' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600 }}>{entry.name}</span>
          {loaded ? <Chip tone="neutral" title="本稿已载入该资料；勾选后再次载入不会重复读取。">已在本稿引用</Chip> : null}
        </span>
        <span
          className="no996-studio__hint"
          style={{ display: 'block', wordBreak: 'break-all' }}
        >
          {entry.path || '（知识库根目录）'} · {entry.rel}
        </span>
      </label>
      <Select
        size="sm"
        ariaLabel={`「${entry.name}」的资料分类`}
        value={category}
        options={CATEGORY_OPTIONS}
        disabled={busy}
        onChange={(value) => onCategoryChange(entry.rel, value)}
        triggerData={{ 'data-studio-knowledge-category': entry.rel }}
      />
    </li>
  )
}
