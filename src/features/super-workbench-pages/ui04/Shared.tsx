import type { ReactNode } from 'react'
import {
  ChevronRight,
  FileText,
  FolderKanban,
  Globe2,
  MessageSquare,
  Quote,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import type { KnowledgeDoc, ScopeLevel } from './data.ts'
import { appendDraftReference } from './model.ts'

export function PageLead({
  eyebrow,
  text,
  children,
}: {
  eyebrow: string
  text: string
  children?: ReactNode
}) {
  return (
    <header className="u04-lead">
      <div className="u04-lead-copy">
        <span className="u04-eyebrow">{eyebrow}</span>
        <p className="u04-lead-text">{text}</p>
      </div>
      {children ? <div className="u04-lead-actions">{children}</div> : null}
    </header>
  )
}

export type PillTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

export function Pill({
  tone = 'neutral',
  icon,
  children,
}: {
  tone?: PillTone
  icon?: ReactNode
  children: ReactNode
}) {
  return (
    <span className={`u04-pill u04-pill-${tone}`}>
      {icon}
      <span>{children}</span>
    </span>
  )
}

export interface SegmentedOption<T extends string> {
  readonly value: T
  readonly label: string
  readonly icon?: ReactNode
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly SegmentedOption<T>[]
  onChange(value: T): void
}) {
  return (
    <div className="u04-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="u04-seg-btn"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  )
}

const SCOPE_ICONS: Readonly<Record<ScopeLevel, ReactNode>> = {
  global: <Globe2 size={14} aria-hidden="true" />,
  project: <FolderKanban size={14} aria-hidden="true" />,
  session: <MessageSquare size={14} aria-hidden="true" />,
}

export const SCOPE_LABELS: Readonly<Record<ScopeLevel, string>> = {
  global: '全局',
  project: '项目',
  session: '当前会话',
}

export const PROPOSAL_SCOPE_LABELS: Readonly<Record<ScopeLevel, string>> = {
  global: '全局',
  project: '仅青柚气泡水上新',
  session: '当前会话',
}

export function ScopeTag({ scope, muted = false }: { scope: ScopeLevel; muted?: boolean }) {
  return (
    <span className={`u04-scope-tag u04-scope-${scope}${muted ? ' is-muted' : ''}`}>
      {SCOPE_ICONS[scope]}
      <span>{SCOPE_LABELS[scope]}</span>
    </span>
  )
}

/**
 * 唯一的“引用到草稿”动作：只通过 setDraft 追加本地草稿标注并 notify 预览提示，
 * 不发送、不写入知识库，也不声称内容已被模型接收。
 */
export function ReferenceAction({
  title,
  citation,
  setDraft,
  notify,
  label = '引用到草稿',
  variant = 'primary',
}: {
  title: string
  citation: string
  setDraft: SuperPageProps['setDraft']
  notify: SuperPageProps['notify']
  label?: string
  variant?: 'primary' | 'ghost'
}) {
  const handleReference = (): void => {
    setDraft((previous) => appendDraftReference(previous, title, citation))
    notify(`UI 预览：已把《${title}》的引用标注追加到当前草稿；仅保存在本地草稿，未发送，也未写入知识库。`)
  }
  return (
    <button
      type="button"
      className={`u04-btn ${variant === 'primary' ? 'u04-btn-primary' : 'u04-btn-ghost'}`}
      onClick={handleReference}
    >
      <Quote size={15} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}

export function DocRow({
  doc,
  selected,
  onSelect,
}: {
  doc: KnowledgeDoc
  selected: boolean
  onSelect(): void
}) {
  return (
    <button
      type="button"
      className="u04-row u04-doc-row"
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="u04-row-glyph" aria-hidden="true">
        <FileText size={17} />
      </span>
      <span className="u04-row-copy">
        <span className="u04-row-title">{doc.title}</span>
        <span className="u04-row-sub">
          {doc.kind} · {doc.version} · {doc.updated}
        </span>
      </span>
      <ChevronRight className="u04-row-chevron" size={16} aria-hidden="true" />
    </button>
  )
}
