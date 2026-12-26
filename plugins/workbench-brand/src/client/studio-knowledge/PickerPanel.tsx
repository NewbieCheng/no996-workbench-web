import type { RefObject } from 'react'
import {
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import type { LoadedReceiptItem, PickerPhase } from './picker-types.ts'
import { KnowledgePickerDocumentRow } from './PickerDocumentRow.tsx'
import { Button, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'

export interface KnowledgePickerPanelProps {
  readonly uid: string
  readonly panelId: string
  readonly panelRef: RefObject<HTMLDivElement>
  readonly compact: boolean
  readonly entries: readonly KnowledgeDocumentOption[] | null
  readonly selected: Readonly<Record<string, true>>
  readonly categories: Readonly<Record<string, KnowledgeReferenceCategory>>
  readonly phase: PickerPhase
  readonly error: string | null
  readonly receipt: readonly LoadedReceiptItem[] | null
  readonly busy: boolean
  readonly selectedCount: number
  readonly overLimit: boolean
  readonly loadedCount?: number
  readonly onRefresh: () => void
  readonly onClearSelection: () => void
  readonly onClearLoaded?: () => void
  readonly onToggle: (rel: string) => void
  readonly onCategoryChange: (rel: string, value: string) => void
  readonly onLoadSelected: () => void
  readonly onClose: () => void
}

/** Controlled picker dialog markup; all state and requests live in the hook. */
export function KnowledgePickerPanel({
  uid,
  panelId,
  panelRef,
  compact,
  entries,
  selected,
  categories,
  phase,
  error,
  receipt,
  busy,
  selectedCount,
  overLimit,
  loadedCount = 0,
  onRefresh,
  onClearSelection,
  onClearLoaded,
  onToggle,
  onCategoryChange,
  onLoadSelected,
  onClose,
}: KnowledgePickerPanelProps) {
  return (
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
        <Pressable
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-knowledge-refresh=""
          disabled={busy}
          onClick={onRefresh}
        >
          刷新目录
        </Pressable>
        <Pressable
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-knowledge-clear-selection=""
          disabled={selectedCount === 0 || busy}
          onClick={onClearSelection}
        >
          清空选择
        </Pressable>
        <span
          className="no996-studio__hint"
          data-studio-knowledge-selected-count={String(selectedCount)}
        >
          已选 {selectedCount} / {MAX_KNOWLEDGE_REFERENCES}
        </span>
        {loadedCount > 0 && onClearLoaded ? (
          <>
            <span
              className="no996-studio__hint"
              data-studio-knowledge-panel-loaded-count={String(loadedCount)}
            >
              已载入 {loadedCount} 篇（仅当前会话引用）
            </span>
            <Button
              variant="secondary"
              tone="danger"
              size="sm"
              data-studio-knowledge-panel-clear-loaded=""
              aria-label={`清除已载入的 ${loadedCount} 篇资料引用（仅当前会话，不删除知识库原件）`}
              title="仅移除当前创作会话已载入的引用；不删除知识库原件，也不会清空未载入的勾选。"
              onClick={onClearLoaded}
            >
              清除已载入
            </Button>
          </>
        ) : null}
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
          {entries.map((entry, index) => (
            <KnowledgePickerDocumentRow
              key={entry.rel}
              entry={entry}
              index={index}
              uid={uid}
              checked={selected[entry.rel] === true}
              category={categories[entry.rel] ?? entry.suggestedCategory}
              busy={busy}
              onToggle={onToggle}
              onCategoryChange={onCategoryChange}
            />
          ))}
        </ul>
      ) : null}

      {entries !== null && entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS ? (
        <p className="no996-studio__hint">
          目录仅列出前 {MAX_KNOWLEDGE_DOCUMENT_OPTIONS} 篇文档；可在知识库面板缩小范围后重试。
        </p>
      ) : null}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
        <Pressable
          className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
          data-studio-knowledge-load=""
          disabled={busy || selectedCount === 0 || overLimit}
          onClick={onLoadSelected}
        >
          载入所选
        </Pressable>
        <Pressable
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-knowledge-close=""
          onClick={onClose}
        >
          关闭
        </Pressable>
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
  )
}
