import { useId, useState, type ReactNode } from 'react'
import {
  Check,
  CircleDot,
  FileText,
  Info,
  MessageCircle,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Quote,
  ShieldCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { Button, Pressable } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  appendDraft,
  draftCharCount,
  type CheckItem,
  type MemoryRef,
  type ContentStudiosPageId,
} from './content-data.ts'

/* ------------------------------------------------------------------ */
/* 反馈：既更新页内状态行，也通知外壳的预览提示                         */
/* ------------------------------------------------------------------ */

export interface ContentStudiosFeedback {
  readonly feedback: string
  announce(message: string): void
}

export function useContentStudiosFeedback(notify: SuperPageProps['notify']): ContentStudiosFeedback {
  const [feedback, setFeedback] = useState('所有修改只保留在当前页面内存中，刷新后恢复示例内容。')
  function announce(message: string) {
    setFeedback(message)
    notify(`UI 预览 · ${message}`)
  }
  return { feedback, announce }
}

/** 把一段结构化引用追加进共享草稿；重复内容不会重复写入。 */
export function citeBlock(
  props: Pick<SuperPageProps, 'draft' | 'setDraft'>,
  announce: (message: string) => void,
  block: string,
  noun: string,
): void {
  const result = appendDraft(props.draft, block)
  if (!result.added) {
    announce(`${noun}已在共享草稿中，没有重复写入。`)
    return
  }
  props.setDraft(result.next)
  announce(`${noun}已引用到共享草稿（仅本页内存，不发送给模型）。`)
}

/* ------------------------------------------------------------------ */
/* 页面骨架：统一的提示条、条件栏开关与两栏布局                         */
/* ------------------------------------------------------------------ */

export interface PageShellProps {
  readonly pageId: ContentStudiosPageId
  readonly variant: string
  readonly eyebrow: string
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly actions?: ReactNode
  readonly feedback: string
  readonly asideLabel?: string
  readonly aside: ReactNode
  readonly children: ReactNode
}

export function PageShell({
  pageId,
  variant,
  eyebrow,
  icon,
  title,
  description,
  actions,
  feedback,
  asideLabel,
  aside,
  children,
}: PageShellProps) {
  const [asideOpen, setAsideOpen] = useState(true)
  const baseId = useId()
  const headingId = `${baseId}-heading`
  const asideId = `${baseId}-aside`
  const Icon = icon
  return (
    <div className="content-studios" data-content-studios-page={pageId} data-content-studios-variant={variant}>
      <section className="content-studios-brief" aria-labelledby={headingId}>
        <div className="content-studios-brief-head">
          <span className="content-studios-brief-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.75} /></span>
          <div className="content-studios-brief-copy">
            <span className="content-studios-eyebrow">{eyebrow}</span>
            <h2 id={headingId}>{title}</h2>
            <p>{description}</p>
          </div>
        </div>
        {actions ? <div className="content-studios-brief-actions">{actions}</div> : null}
      </section>

      <div className="content-studios-statusline">
        <span className="content-studios-local-tag">
          <CircleDot size={12} strokeWidth={1.9} aria-hidden="true" /> 离线样例 · 仅内存
        </span>
        <span className="content-studios-feedback" role="status" aria-live="polite">
          <Info size={13} strokeWidth={1.75} aria-hidden="true" /><span>{feedback}</span>
        </span>
        <Button
          className="content-studios-btn content-studios-btn-ghost content-studios-aside-toggle"
          aria-expanded={asideOpen}
          aria-controls={asideId}
          onClick={() => setAsideOpen((value) => !value)}
          icon={asideOpen
            ? <PanelRightClose size={15} strokeWidth={1.75} aria-hidden="true" />
            : <PanelRightOpen size={15} strokeWidth={1.75} aria-hidden="true" />}
        >
          {asideOpen ? '收起条件栏' : '展开条件栏'}
        </Button>
      </div>

      <div className="content-studios-grid" data-aside={asideOpen ? 'open' : 'closed'}>
        <div className="content-studios-main">{children}</div>
        <aside
          id={asideId}
          className="content-studios-aside"
          hidden={!asideOpen}
          aria-label={asideLabel ?? '条件栏与记忆引用'}
        >
          {aside}
        </aside>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 条件栏：卡片、首次确认按钮、共享草稿、记忆引用、检查清单             */
/* ------------------------------------------------------------------ */

export interface AsideCardProps {
  readonly title: string
  readonly hint?: string
  readonly badge?: string
  readonly children: ReactNode
}

export function AsideCard({ title, hint, badge, children }: AsideCardProps) {
  return (
    <section className="content-studios-aside-card">
      <header className="content-studios-aside-head">
        <h3>{title}</h3>
        {badge ? <span className="content-studios-mini-badge">{badge}</span> : null}
      </header>
      {hint ? <p className="content-studios-aside-hint">{hint}</p> : null}
      <div className="content-studios-aside-body">{children}</div>
    </section>
  )
}

export interface ConfirmButtonProps {
  readonly children: ReactNode
  readonly confirmLabel: string
  readonly className?: string
  readonly icon?: ReactNode
  readonly onArm?: () => void
  readonly onConfirm: () => void
}

/** 两段式确认：第一次点击只进入待确认态，第二次点击才执行；失焦自动复原。 */
export function ConfirmButton({
  children,
  confirmLabel,
  className,
  icon,
  onArm,
  onConfirm,
}: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false)
  return (
    <Button
      className={`${className ?? 'content-studios-btn content-studios-btn-ghost'} ${armed ? 'is-armed' : ''}`.trim()}
      data-armed={armed ? 'true' : 'false'}
      aria-live="polite"
      icon={armed ? undefined : icon}
      onClick={() => {
        if (!armed) {
          setArmed(true)
          onArm?.()
          return
        }
        setArmed(false)
        onConfirm()
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : children}
    </Button>
  )
}

export interface DraftReferenceCardProps {
  readonly draft: string
  readonly setDraft: SuperPageProps['setDraft']
  readonly assistant: SuperPageProps['assistant']
  readonly announce: (message: string) => void
}

export function DraftReferenceCard({ draft, setDraft, assistant, announce }: DraftReferenceCardProps) {
  const trimmed = draft.trim()
  return (
    <AsideCard title="共享草稿" badge={`${draftCharCount(draft)} 字符`} hint="与右侧 AI 对话共用同一份草稿；这里只改动本页内存，不发送给模型。">
      {trimmed ? (
        <blockquote className="content-studios-draft-snippet">{trimmed}</blockquote>
      ) : (
        <p className="content-studios-draft-empty">
          <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>草稿为空。点击页面里的「引用到草稿」，把当前内容放进这里，右侧助手会看到同一份文字。</span>
        </p>
      )}
      <div className="content-studios-aside-actions">
        <Button
          className="content-studios-btn content-studios-btn-primary content-studios-btn-block"
          icon={<MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />}
          onClick={() => {
            assistant.openPanel()
            announce('右侧 AI 对话与当前页面共用草稿；不会创建新会话，也不会自动发送。')
          }}
        >
          打开 AI 助手看草稿
        </Button>
        {trimmed ? (
          <ConfirmButton
            className="content-studios-btn content-studios-btn-ghost content-studios-btn-block"
            confirmLabel="再点一次清空草稿"
            onArm={() => announce('再次点击将清空共享草稿，只影响本地内存。')}
            onConfirm={() => {
              setDraft('')
              announce('共享草稿已清空（仅本页内存）。')
            }}
          >
            清空共享草稿
          </ConfirmButton>
        ) : null}
      </div>
    </AsideCard>
  )
}

export function MemoryReferences({ items }: { readonly items: readonly MemoryRef[] }) {
  return (
    <AsideCard
      title="记忆引用（示例）"
      badge="只读样例"
      hint="以下为界面演示用的只读引用，未连接 MyBrain / Memory Engine，不会注入真实会话或写回记忆库。"
    >
      <ul className="content-studios-memory-list">
        {items.map((item) => (
          <li key={`${item.label}-${item.source}`}>
            <span className="content-studios-memory-icon" aria-hidden="true"><Quote size={13} strokeWidth={1.75} /></span>
            <div>
              <b>{item.label}</b>
              <small>{item.source}</small>
            </div>
          </li>
        ))}
      </ul>
      <p className="content-studios-aside-foot"><ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" /> 示例引用仅供写作时对照，不代表已授权召回。</p>
    </AsideCard>
  )
}

export function Checklist({ items }: { readonly items: readonly CheckItem[] }) {
  return (
    <ul className="content-studios-checklist">
      {items.map((item) => (
        <li key={item.id} data-ok={item.ok ? 'true' : 'false'}>
          <span className="content-studios-check-icon" aria-hidden="true">
            {item.ok
              ? <Check size={12} strokeWidth={2.2} />
              : <Minus size={12} strokeWidth={2.2} />}
          </span>
          <span className="content-studios-check-copy">
            <b>{item.label}</b>
            <small>{item.detail}</small>
          </span>
          <em>{item.ok ? '通过' : '待调整'}</em>
        </li>
      ))}
    </ul>
  )
}

/* ------------------------------------------------------------------ */
/* 选项                                                                */
/* ------------------------------------------------------------------ */

export interface ChoiceOption<T extends string> {
  readonly value: T
  readonly label: string
  readonly description?: string
  readonly hint?: string
}

export interface ChoiceChipsProps<T extends string> {
  readonly ariaLabel: string
  readonly value: T
  readonly onChange: (next: T) => void
  readonly options: readonly ChoiceOption<T>[]
}

export function ChoiceChips<T extends string>({
  ariaLabel,
  value,
  onChange,
  options,
}: ChoiceChipsProps<T>) {
  return (
    <div className="content-studios-choices" role="group" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            className={`content-studios-choice ${active ? 'is-active' : ''}`.trim()}
            aria-pressed={active}
            data-choice={option.value}
            onClick={() => {
              if (!active) onChange(option.value)
            }}
          >
            <span className="content-studios-choice-top">
              <b>{option.label}</b>
              {active ? <Check size={13} strokeWidth={2.1} aria-hidden="true" /> : null}
            </span>
            {option.description ? <small>{option.description}</small> : null}
            {option.hint ? <em>{option.hint}</em> : null}
          </Pressable>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 小型展示件                                                          */
/* ------------------------------------------------------------------ */

export function SourceBadge({ children }: { readonly children: ReactNode }) {
  return <span className="content-studios-source-badge"><ShieldCheck size={12} strokeWidth={1.75} aria-hidden="true" />{children}</span>
}

export function ActionNote({ children }: { readonly children: ReactNode }) {
  return (
    <p className="content-studios-action-note">
      <Info size={13} strokeWidth={1.75} aria-hidden="true" /><span>{children}</span>
    </p>
  )
}
