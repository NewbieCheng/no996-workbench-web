import type { RefObject } from 'react'
import {
  KNOWLEDGE_REFERENCE_CATEGORY_LABELS,
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import type {
  KnowledgeLoadFailure,
  LoadedKnowledgeReference,
  LoadedReceiptItem,
  PickerPhase,
} from './picker-types.ts'
import { KnowledgePickerDocumentRow } from './PickerDocumentRow.tsx'
import {
  isLoadedReferenceProblem,
  loadedReferenceRel,
  loadedReferenceStateLabel,
} from './picker-state.ts'
import { Button, Chip, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'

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
  /** The current work's loaded references with their per-item state. */
  readonly loadedEntries?: readonly LoadedKnowledgeReference[]
  /** False when the shell only supplied a count (identities unavailable). */
  readonly loadedKnown?: boolean
  /** Checked documents whose last explicit load failed; kept until removed/retried. */
  readonly failures?: readonly KnowledgeLoadFailure[]
  readonly notice?: string | null
  readonly rechecking?: boolean
  readonly onRefresh: () => void
  readonly onClearSelection: () => void
  readonly onClearLoaded?: () => void
  readonly onToggle: (rel: string) => void
  readonly onCategoryChange: (rel: string, value: string) => void
  readonly onLoadSelected: () => void
  readonly onRemoveLoaded?: (rel: string) => void
  readonly onRecheckLoaded?: () => void
  readonly onAdoptLatest?: (rel: string) => void
  readonly onRetryFailure?: (rel: string) => void
  readonly onRemoveFailure?: (rel: string) => void
  readonly onClose: () => void
}

const loadedStateTone = (entry: LoadedKnowledgeReference): 'ok' | 'warn' | 'danger' => {
  if (entry.state === 'loaded' || entry.state === 'verified') return 'ok'
  if (entry.state === 'invalid') return 'danger'
  return 'warn'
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
  loadedEntries = [],
  loadedKnown = true,
  failures = [],
  notice = null,
  rechecking = false,
  onRefresh,
  onClearSelection,
  onClearLoaded,
  onToggle,
  onCategoryChange,
  onLoadSelected,
  onRemoveLoaded,
  onRecheckLoaded,
  onAdoptLatest,
  onRetryFailure,
  onRemoveFailure,
  onClose,
}: KnowledgePickerPanelProps) {
  const effectiveLoadedCount = Math.max(loadedCount, loadedEntries.length)
  const loadedRels = new Set(loadedEntries.map((entry) => loadedReferenceRel(entry.reference)))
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
      {rechecking ? (
        <p role="status" aria-live="polite" data-studio-knowledge-rechecking="">
          <span className="no996-studio__spinner" aria-hidden="true" /> 正在重新核对已载入资料…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="no996-studio__statusLine is-error" data-studio-knowledge-error="">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" aria-live="polite" className="no996-studio__hint" data-studio-knowledge-notice="">
          {notice}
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

      {effectiveLoadedCount > 0 ? (
        <section data-studio-knowledge-loaded-section="" style={{ margin: '10px 0' }}>
          <strong>本稿已载入引用（{effectiveLoadedCount}）</strong>
          {loadedEntries.length === 0 ? (
            <p className="no996-studio__hint" data-studio-knowledge-loaded-unknown="">
              {loadedKnown
                ? '逐项信息暂不可用；可先清除已载入后重新选择。'
                : `已载入 ${effectiveLoadedCount} 篇，但当前只知道数量、无法读取逐项信息。为避免覆盖已有引用，追加、移除单篇与重新核对暂不可用；可先清除已载入后重新选择。`}
            </p>
          ) : (
            <>
              <ul
                data-studio-knowledge-loaded-list=""
                style={{ listStyle: 'none', margin: '6px 0', padding: 0 }}
              >
                {loadedEntries.map((entry) => {
                  const rel = loadedReferenceRel(entry.reference)
                  const hash = entry.reference.contentHash ?? entry.reference.version ?? ''
                  const stateLabel = loadedReferenceStateLabel(entry.state)
                  const problem = isLoadedReferenceProblem(entry.state)
                  const canAdopt = entry.state === 'changed' && Boolean(entry.latestReference) && Boolean(onAdoptLatest)
                  return (
                    <li
                      key={`${rel}\u0000${hash}`}
                      data-studio-knowledge-loaded-item={rel}
                      data-studio-knowledge-loaded-state={entry.state}
                      style={{
                        padding: '6px 0',
                        borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18))',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong>{entry.reference.label || rel || '资料'}</strong>
                        <Chip
                          tone={loadedStateTone(entry)}
                          title={entry.state === 'loaded'
                            ? '载入时已校验正文哈希；生成前会再次核对最新版本。'
                            : undefined}
                        >
                          {stateLabel}
                        </Chip>
                        <span className="no996-studio__hint">
                          {KNOWLEDGE_REFERENCE_CATEGORY_LABELS[entry.category]}
                        </span>
                      </div>
                      <span
                        className="no996-studio__hint"
                        style={{ display: 'block', wordBreak: 'break-all' }}
                      >
                        {rel}
                        {hash ? ` · 哈希 ${hash.slice(0, 8)}` : ''}
                      </span>
                      {problem && entry.reason ? (
                        <span
                          role="status"
                          data-studio-knowledge-loaded-reason={rel}
                          style={{ display: 'block', wordBreak: 'break-word' }}
                        >
                          {stateLabel}：{entry.reason}
                        </span>
                      ) : null}
                      {entry.state === 'changed' && entry.storedHash && entry.currentHash ? (
                        <span
                          className="no996-studio__hint"
                          data-studio-knowledge-loaded-diff={rel}
                          style={{ display: 'block' }}
                        >
                          本地版本 {entry.storedHash.slice(0, 8)} → 库中当前版本 {entry.currentHash.slice(0, 8)}（未自动替换）
                        </span>
                      ) : null}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {canAdopt ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            data-studio-knowledge-adopt-latest={rel}
                            disabled={busy}
                            title="明确改用重读验证过的知识库当前版本；只替换本稿这一项，不删除旧版本或其它作品。"
                            onClick={() => onAdoptLatest?.(rel)}
                          >
                            改用最新版本
                          </Button>
                        ) : null}
                        {onRemoveLoaded ? (
                          <Button
                            variant="secondary"
                            tone="danger"
                            size="sm"
                            data-studio-knowledge-remove-loaded={rel}
                            disabled={busy}
                            title="只移除当前创作会话的这一项引用，不删除知识库原件。"
                            onClick={() => onRemoveLoaded(rel)}
                          >
                            移除
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
              <p className="no996-studio__hint">
                「移除」只影响本稿已载入引用，不删除知识库原件；若页面已选用该资料，请在页面重新选择。
              </p>
              {onRecheckLoaded ? (
                <Button
                  variant="secondary"
                  size="sm"
                  data-studio-knowledge-recheck=""
                  disabled={busy}
                  title="只核对当前已载入引用在知识库中的最新版本；不会自动替换本地内容。"
                  onClick={onRecheckLoaded}
                >
                  重新核对已载入
                </Button>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {failures.length > 0 ? (
        <section data-studio-knowledge-failures="" style={{ margin: '10px 0' }}>
          <strong>未载入（{failures.length}）</strong>
          <ul style={{ listStyle: 'none', margin: '6px 0', padding: 0 }}>
            {failures.map((failure) => (
              <li
                key={failure.rel}
                data-studio-knowledge-failure={failure.rel}
                style={{
                  padding: '6px 0',
                  borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, .18))',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong>{failure.name || failure.rel}</strong>
                  <Chip tone={failure.state === 'invalid' ? 'danger' : 'warn'}>
                    {loadedReferenceStateLabel(failure.state)}
                  </Chip>
                </div>
                <span className="no996-studio__hint" style={{ display: 'block', wordBreak: 'break-all' }}>
                  {failure.rel}
                </span>
                <span
                  role="status"
                  data-studio-knowledge-failure-reason={failure.rel}
                  style={{ display: 'block', wordBreak: 'break-word' }}
                >
                  {failure.reason}
                </span>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                  {onRetryFailure ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      data-studio-knowledge-retry-failure={failure.rel}
                      disabled={busy}
                      title="重新读取并校验这一篇资料；不会读取其它未选文档。"
                      onClick={() => onRetryFailure(failure.rel)}
                    >
                      重试
                    </Button>
                  ) : null}
                  {onRemoveFailure ? (
                    <Button
                      variant="secondary"
                      tone="danger"
                      size="sm"
                      data-studio-knowledge-remove-failure={failure.rel}
                      disabled={busy}
                      title="取消勾选这一篇未载入的资料；不影响其它引用。"
                      onClick={() => onRemoveFailure(failure.rel)}
                    >
                      移除失败项
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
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
              loaded={loadedRels.has(entry.rel)}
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
          disabled={busy || selectedCount === 0 || overLimit || (!loadedKnown && effectiveLoadedCount > 0)}
          title={!loadedKnown && effectiveLoadedCount > 0
            ? '当前只知道已载入数量，无法在保留已有引用的前提下追加；请先清除已载入。'
            : undefined}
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
