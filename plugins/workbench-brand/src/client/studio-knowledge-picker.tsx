/**
 * Explicit knowledge-library picker for the studio host shell.
 *
 * Nothing is fetched on mount/render. The user clicks「知识库资料」to open the
 * picker and load a bounded document index, chooses documents/categories, and
 * clicks「载入所选」so only those selected documents are read and verified.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { StudioKnowledgeClient } from './studio-knowledge.ts'
import type { StudioReference } from './studios/types.ts'
import {
  KNOWLEDGE_REFERENCE_CATEGORIES,
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCES,
  StudioKnowledgeRefsError,
  isKnowledgeReferenceCategory,
  listKnowledgeDocuments,
  loadKnowledgeReferences,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './studio-knowledge-refs.ts'

type PickerPhase = 'idle' | 'listing' | 'ready' | 'loading' | 'error'

export interface StudioKnowledgePickerProps {
  readonly client: StudioKnowledgeClient
  readonly onApply: (
    references: readonly StudioReference[],
    categories: Readonly<Record<string, KnowledgeReferenceCategory>>,
  ) => void
  readonly onClearLoaded?: () => void
  readonly loadedCount?: number
  /** Test/SSR hook only; opening normally happens on the explicit button click. */
  readonly defaultOpen?: boolean
  /** Compact topbar trigger mode with floating dropdown panel (never pushes page body down). */
  readonly compact?: boolean
}

interface LoadedReceiptItem {
  readonly name: string
  readonly rel: string
  readonly hashPrefix: string
}

function describeError(error: unknown, fallback: string): string {
  if (error instanceof StudioKnowledgeRefsError || error instanceof Error) {
    const message = typeof error.message === 'string' ? error.message.trim() : ''
    if (message) return message.slice(0, 400)
  }
  return fallback
}

export function StudioKnowledgePicker({
  client,
  onApply,
  onClearLoaded,
  loadedCount = 0,
  defaultOpen = false,
  compact = false,
}: StudioKnowledgePickerProps) {
  const uid = useId()
  const panelId = `${uid}-knowledge-panel`
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const aliveRef = useRef(true)
  const seqRef = useRef(0)

  const [open, setOpen] = useState(Boolean(defaultOpen))
  const [entries, setEntries] = useState<KnowledgeDocumentOption[] | null>(null)
  const [selected, setSelected] = useState<Readonly<Record<string, true>>>({})
  const [categories, setCategories] = useState<Readonly<Record<string, KnowledgeReferenceCategory>>>({})
  const [phase, setPhase] = useState<PickerPhase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<readonly LoadedReceiptItem[] | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    if (open && panelRef.current) panelRef.current.focus()
  }, [open])

  const busy = phase === 'listing' || phase === 'loading'
  const selectedCount = Object.keys(selected).length
  const overLimit = selectedCount > MAX_KNOWLEDGE_REFERENCES

  async function loadIndex(): Promise<void> {
    if (phase === 'listing' || phase === 'loading') return
    const seq = ++seqRef.current
    setPhase('listing')
    setError(null)
    setReceipt(null)
    try {
      const list = await listKnowledgeDocuments(client)
      if (!aliveRef.current || seq !== seqRef.current) return
      setEntries(list)
      setCategories((previous) => {
        const next: Record<string, KnowledgeReferenceCategory> = {}
        for (const entry of list) next[entry.rel] = previous[entry.rel] ?? entry.suggestedCategory
        return next
      })
      setSelected((previous) => {
        const next: Record<string, true> = {}
        for (const entry of list) {
          if (previous[entry.rel]) next[entry.rel] = true
        }
        return next
      })
      setPhase('ready')
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setPhase('error')
      setError(describeError(caught, '读取知识库目录失败，请稍后重试。'))
    }
  }

  function handleTriggerClick(): void {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    void loadIndex()
  }

  function handleToggle(rel: string): void {
    setSelected((previous) => {
      const next: Record<string, true> = { ...previous }
      if (next[rel]) delete next[rel]
      else next[rel] = true
      return next
    })
  }

  function handleCategoryChange(rel: string, value: string): void {
    if (!isKnowledgeReferenceCategory(value)) return
    setCategories((previous) => ({ ...previous, [rel]: value }))
  }

  function handleClearSelection(): void {
    setSelected({})
    setError(null)
  }

  function handleClearLoaded(): void {
    setReceipt(null)
    setError(null)
    onClearLoaded?.()
  }

  async function handleLoadSelected(): Promise<void> {
    if (phase === 'listing' || phase === 'loading') return
    const chosen = (entries ?? []).filter((entry) => selected[entry.rel] === true)
    if (chosen.length === 0) {
      setError('请先勾选要载入的资料。')
      return
    }
    if (chosen.length > MAX_KNOWLEDGE_REFERENCES) {
      setError(`一次最多载入 ${MAX_KNOWLEDGE_REFERENCES} 篇资料，请减少选择后重试。`)
      return
    }
    const seq = ++seqRef.current
    const chosenCategories: Record<string, KnowledgeReferenceCategory> = {}
    const selections = chosen.map((entry) => {
      const category = categories[entry.rel] ?? entry.suggestedCategory
      chosenCategories[entry.rel] = category
      return { rel: entry.rel, category }
    })
    setPhase('loading')
    setError(null)
    setReceipt(null)
    try {
      const references = await loadKnowledgeReferences(client, selections)
      if (!aliveRef.current || seq !== seqRef.current) return
      setReceipt(
        references.map((reference) => ({
          name: reference.label,
          rel: reference.sourceRel ?? '',
          hashPrefix: reference.contentHash
            ? reference.contentHash.slice(0, 8)
            : (reference.version ?? ''),
        })),
      )
      setPhase('ready')
      onApply(references, chosenCategories)
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setPhase('error')
      setError(describeError(caught, '载入所选资料失败，请稍后重试。'))
    }
  }

  function handleClose(): void {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <section
      className={compact ? undefined : 'no996-studio'}
      style={compact ? { position: 'relative', display: 'inline-flex', alignItems: 'center' } : { paddingBottom: 0 }}
      data-studio-knowledge-shell=""
      onKeyDown={handleKeyDown}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: compact ? 'nowrap' : 'wrap' }}>
        <button
          ref={triggerRef}
          type="button"
          className={compact ? 'no996-restored__topbarBtn' : 'no996-studio__btn no996-studio__btn--small'}
          data-studio-knowledge-trigger=""
          aria-expanded={open ? 'true' : 'false'}
          aria-controls={panelId}
          title="按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。"
          onClick={handleTriggerClick}
        >
          <span>{loadedCount > 0 && compact ? `知识库资料 (${loadedCount})` : '知识库资料'}</span>
        </button>
        {loadedCount > 0 ? (
          compact ? (
            <span
              data-studio-knowledge-loaded-count={String(loadedCount)}
              style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}
            >
              已载入 {loadedCount} 篇资料（仅当前创作会话）
            </span>
          ) : (
            <>
              <span
                className="no996-studio__hint"
                data-studio-knowledge-loaded-count={String(loadedCount)}
              >
                已载入 {loadedCount} 篇资料（仅当前创作会话）
              </span>
              {onClearLoaded ? (
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                  data-studio-knowledge-clear-loaded=""
                  onClick={handleClearLoaded}
                >
                  清除已载入资料
                </button>
              ) : null}
            </>
          )
        ) : compact ? null : (
          <span className="no996-studio__hint" data-studio-knowledge-hint="">
            按需选择知识库文档，仅载入所选原文；不会自动读取整库或写入正式记忆。
          </span>
        )}
      </div>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          className="no996-studio__card"
          role="dialog"
          aria-modal="false"
          aria-label="知识库资料选择"
          tabIndex={-1}
          data-studio-knowledge-panel=""
          style={compact ? {
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 6px)',
            zIndex: 90,
            width: 'min(480px, calc(100vw - 32px))',
            maxHeight: 'min(72vh, 560px)',
            overflow: 'auto',
            padding: 14,
            borderRadius: 14,
            border: '1px solid var(--dsw-alias-border-l1, #e5e7eb)',
            background: 'var(--dsw-alias-bg-overlay, #ffffff)',
            boxShadow: '0 18px 44px -14px rgba(15, 23, 42, 0.24)',
          } : { marginTop: 10, padding: 14 }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              alignItems: 'baseline',
            }}
          >
            <strong>选择要带入创作页的知识库资料</strong>
            <span className="no996-studio__hint">
              最多选 {MAX_KNOWLEDGE_REFERENCES} 篇 · 仅当前创作会话引用
            </span>
          </div>
          <p className="no996-studio__hint">
            只读取你勾选的文档并校验内容哈希；不会自动载入整个知识库、不会写入 MyBrain
            正式记忆，也不会自动发送给 AI。
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-knowledge-refresh=""
              disabled={busy}
              onClick={() => { void loadIndex() }}
            >
              刷新目录
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-knowledge-clear-selection=""
              disabled={selectedCount === 0 || busy}
              onClick={handleClearSelection}
            >
              清空选择
            </button>
            <span
              className="no996-studio__hint"
              data-studio-knowledge-selected-count={String(selectedCount)}
            >
              已选 {selectedCount} / {MAX_KNOWLEDGE_REFERENCES}
            </span>
          </div>

          {phase === 'listing' ? (
            <p role="status" aria-live="polite" data-studio-knowledge-loading="list">
              <span className="no996-studio__spinner" aria-hidden="true" /> 正在读取知识库目录…
            </p>
          ) : null}
          {phase === 'loading' ? (
            <p role="status" aria-live="polite" data-studio-knowledge-loading="refs">
              <span className="no996-studio__spinner" aria-hidden="true" /> 正在读取所选资料并校验内容…
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="no996-studio__statusLine is-error" data-studio-knowledge-error="">
              {error}
            </p>
          ) : null}
          {overLimit ? (
            <p
              role="alert"
              className="no996-studio__statusLine is-error"
              data-studio-knowledge-error="over-limit"
            >
              一次最多载入 {MAX_KNOWLEDGE_REFERENCES} 篇资料，请取消部分勾选。
            </p>
          ) : null}

          {entries !== null && entries.length === 0 && phase !== 'listing' ? (
            <p className="no996-studio__hint" data-studio-knowledge-empty="">
              知识库暂无可选文档。
            </p>
          ) : null}

          {entries !== null && entries.length > 0 ? (
            <ul
              style={{ listStyle: 'none', margin: '8px 0', padding: 0, maxHeight: 360, overflowY: 'auto' }}
              data-studio-knowledge-list=""
            >
              {entries.map((entry, index) => {
                const checkId = `${uid}-knowledge-doc-${index}`
                const checked = selected[entry.rel] === true
                const category = categories[entry.rel] ?? entry.suggestedCategory
                return (
                  <li
                    key={entry.rel}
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
                      onChange={() => handleToggle(entry.rel)}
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
                      onChange={(event) => handleCategoryChange(entry.rel, event.target.value)}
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
              })}
            </ul>
          ) : null}

          {entries !== null && entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS ? (
            <p className="no996-studio__hint">
              目录仅列出前 {MAX_KNOWLEDGE_DOCUMENT_OPTIONS} 篇文档；可在知识库面板缩小范围后重试。
            </p>
          ) : null}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
              data-studio-knowledge-load=""
              disabled={busy || selectedCount === 0 || overLimit}
              onClick={() => { void handleLoadSelected() }}
            >
              载入所选
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-knowledge-close=""
              onClick={handleClose}
            >
              关闭
            </button>
            <span className="no996-studio__hint">只读取已勾选资料，不读取其它文档。</span>
          </div>

          {receipt && receipt.length > 0 ? (
            <div role="status" aria-live="polite" data-studio-knowledge-receipt="" style={{ marginTop: 10 }}>
              <strong>已载入 {receipt.length} 篇已校验资料（仅当前创作会话引用）</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                {receipt.map((item) => (
                  <li key={item.rel} data-studio-knowledge-receipt-item={item.rel}>
                    {item.name} · {item.rel} · 哈希 {item.hashPrefix}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
