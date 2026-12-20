/**
 * Shared presentational building blocks for the five content studio pages.
 * Uses the same no996-studio classes/tokens as StudioWorkspace so the visual
 * language, narrow-screen behavior, dark theme and reduced-motion rules match
 * the shared studio frame without touching its files.
 */
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { copyTextToClipboard } from '../clipboard.ts'
import type {
  StudioHandoffViewState,
  StudioReference,
  StudioRewriteViewState,
  StudioWorkspaceExecutionView,
} from '../types.ts'
import type { ContentPageId, ContentVersion } from './content-model.ts'

export interface CopyFeedbackState {
  readonly tone: 'ok' | 'error'
  readonly message: string
}

export function useCopyFeedback(): {
  readonly feedback: CopyFeedbackState | null
  readonly copy: (text: string, okMessage: string) => Promise<boolean>
} {
  const [feedback, setFeedback] = useState<CopyFeedbackState | null>(null)
  const aliveRef = useRef(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  const copy = async (text: string, okMessage: string): Promise<boolean> => {
    const result = await copyTextToClipboard(text)
    if (!aliveRef.current) return result.ok
    if (result.ok) {
      setFeedback({ tone: 'ok', message: okMessage })
    } else {
      setFeedback({
        tone: 'error',
        message: `复制失败：${result.error ?? '当前环境不支持自动复制'}。可手动选择文本后复制。`,
      })
    }
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      if (aliveRef.current) setFeedback(null)
    }, 3600)
    return result.ok
  }

  return { feedback, copy }
}

export interface ContentActionsProps {
  readonly connected: boolean
  readonly busy: boolean
  readonly executing: boolean
  readonly handoffSending: boolean
  readonly generateLabel: string
  readonly primaryRef: RefObject<HTMLButtonElement>
  readonly onCancel: () => void
  readonly onHandoff: () => void
}

export function ContentActions({
  connected,
  busy,
  executing,
  handoffSending,
  generateLabel,
  primaryRef,
  onCancel,
  onHandoff,
}: ContentActionsProps) {
  return (
    <>
      <div className="no996-studio__actions" data-studio-actions="">
        {connected ? (
          <>
            <button
              ref={primaryRef}
              type="submit"
              className="no996-studio__btn no996-studio__btn--primary"
              data-studio-primary=""
              data-studio-action="generate"
              data-studio-content-action="generate"
              disabled={busy}
              aria-busy={executing ? true : undefined}
            >
              {executing ? (
                <>
                  <span className="no996-studio__spinner" aria-hidden="true" />
                  提交中…
                </>
              ) : (
                generateLabel
              )}
            </button>
            {executing ? (
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--ghost"
                data-studio-cancel=""
                onClick={onCancel}
              >
                取消提交
              </button>
            ) : null}
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-studio-action="handoff"
              data-studio-handoff-secondary=""
              disabled={busy}
              onClick={onHandoff}
            >
              {handoffSending ? (
                <>
                  <span className="no996-studio__spinner" aria-hidden="true" />
                  正在交给宿主…
                </>
              ) : (
                '带到 AI 对话'
              )}
            </button>
          </>
        ) : (
          <button
            ref={primaryRef}
            type="button"
            className="no996-studio__btn no996-studio__btn--primary"
            data-studio-primary=""
            data-studio-action="handoff"
            disabled={busy}
            aria-busy={handoffSending ? true : undefined}
            onClick={onHandoff}
          >
            {handoffSending ? (
              <>
                <span className="no996-studio__spinner" aria-hidden="true" />
                正在交给宿主…
              </>
            ) : (
              '带到 AI 对话'
            )}
          </button>
        )}
      </div>
      <p className="no996-studio__actionHint" data-studio-action-hint="">
        {connected
          ? '生成会提交到宿主提供的执行适配器；是否受理、完成或失败以真实回执为准；不会直接发布或保存到正式库。'
          : '当前不会在本页生成或发送任何内容；点击只会把输入与草稿交给宿主带入官方对话，由你在官方对话中确认。'}
      </p>
    </>
  )
}

export interface ContentWorkspaceSectionProps {
  readonly pageKey: ContentPageId
  readonly title: string
  readonly hint: string
  readonly chips?: readonly string[]
  readonly children: ReactNode
}

export function ContentWorkspaceSection({
  pageKey,
  title,
  hint,
  chips,
  children,
}: ContentWorkspaceSectionProps) {
  const titleId = useId()
  return (
    <section
      className="no996-studio__card no996-studio__workspace"
      data-studio-workspace=""
      data-studio-content-workspace={pageKey}
      aria-labelledby={titleId}
    >
      <div className="no996-studio__workspaceHead">
        <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
          <h2 id={titleId}>{title}</h2>
          <p className="no996-studio__hint" data-studio-unsaved-note="">
            {hint}
          </p>
        </div>
        <span className="no996-studio__chips">
          <span className="no996-studio__chip no996-studio__chip--warn" data-studio-unsaved="true">
            仅内存草稿
          </span>
          <span className="no996-studio__chip" data-studio-unsaved-formal="false">
            未保存到正式数据
          </span>
          {(chips ?? []).map((chip) => (
            <span key={chip} className="no996-studio__chip">
              {chip}
            </span>
          ))}
        </span>
      </div>
      {children}
    </section>
  )
}

export interface WorkspaceStatusProps {
  readonly execution: StudioWorkspaceExecutionView
  readonly handoff: StudioHandoffViewState
  readonly notice: string | null
  readonly localNotice: string | null
  readonly copyFeedback?: CopyFeedbackState | null
  readonly onDismissNotice: () => void
}

export function FormStatus({
  formAlert,
  handoffState,
}: {
  readonly formAlert: string | null
  readonly handoffState: StudioHandoffViewState
}) {
  const main = handoffState.source !== 'rewrite'
  return (
    <>
      {formAlert ? (
        <p
          className="no996-studio__alert"
          role="alert"
          data-studio-form-error=""
          data-studio-content-form-error=""
        >
          {formAlert}
        </p>
      ) : null}
      {main && handoffState.kind === 'sending' ? (
        <p
          className="no996-studio__statusLine"
          role="status"
          aria-live="polite"
          data-studio-handoff-state="sending"
        >
          {handoffState.message}
        </p>
      ) : null}
      {main && handoffState.kind === 'done' ? (
        <p
          className="no996-studio__statusLine is-done"
          role="status"
          aria-live="polite"
          data-studio-handoff-state="done"
        >
          {handoffState.message}
        </p>
      ) : null}
      {main && handoffState.kind === 'error' ? (
        <p
          className="no996-studio__alert"
          role="alert"
          data-studio-handoff-state="error"
          data-studio-handoff-error=""
        >
          {handoffState.message}
        </p>
      ) : null}
    </>
  )
}

export function WorkspaceStatus({
  execution,
  handoff,
  notice,
  localNotice,
  copyFeedback,
  onDismissNotice,
}: WorkspaceStatusProps) {
  return (
    <>
      <div
        className={`no996-studio__state is-${execution.kind}`}
        role="status"
        aria-live="polite"
        data-studio-exec-state={execution.kind}
      >
        {execution.kind === 'submitting' ? (
          <span className="no996-studio__spinner" aria-hidden="true" />
        ) : null}
        <span>{execution.message}</span>
      </div>

      {handoff.message && handoff.source === 'rewrite' && handoff.kind !== 'idle' ? (
        <p
          className={`no996-studio__statusLine ${handoff.kind === 'done' ? 'is-done' : handoff.kind === 'error' ? 'is-error' : ''}`}
          role={handoff.kind === 'error' ? 'alert' : 'status'}
          data-studio-workspace-handoff={handoff.kind}
        >
          {handoff.message}
        </p>
      ) : null}

      {notice ? (
        <p className="no996-studio__notice" role="status" data-studio-notice="">
          <span>{notice}</span>
          <button type="button" className="no996-studio__noticeBtn" onClick={onDismissNotice}>
            知道了
          </button>
        </p>
      ) : null}

      {localNotice ? (
        <p className="no996-studio__notice" role="status" aria-live="polite" data-studio-local-notice="">
          <span>{localNotice}</span>
        </p>
      ) : null}

      {copyFeedback ? (
        <p
          className={`no996-studio__copyFeedback${copyFeedback.tone === 'error' ? ' is-error' : ''}`}
          role={copyFeedback.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-studio-copy-feedback={copyFeedback.tone}
        >
          {copyFeedback.message}
        </p>
      ) : null}
    </>
  )
}

export interface RefFieldProps {
  readonly fieldKey: string
  readonly label: string
  readonly optionalNote?: string
  readonly refs: readonly StudioReference[]
  readonly value: string
  readonly onSelect: (id: string) => void
  readonly textValue: string
  readonly onText: (text: string) => void
  readonly selectHint: string
  readonly emptyOptionLabel?: string
  readonly emptyHint: string
  readonly textLabel: string
  readonly placeholder: string
  readonly error?: string
  readonly textMaxLength?: number
}

export function RefField({
  fieldKey,
  label,
  optionalNote,
  refs,
  value,
  onSelect,
  textValue,
  onText,
  selectHint,
  emptyOptionLabel = '不引用已有内容',
  emptyHint,
  textLabel,
  placeholder,
  error,
  textMaxLength = 200,
}: RefFieldProps) {
  const uid = useId()
  const groupLabelId = `${uid}-label`
  const selectId = `${uid}-select`
  const textId = `${uid}-text`
  const errorId = `${uid}-error`
  const selected = refs.find((ref) => ref.id === value) ?? null
  return (
    <div className="no996-studio__field" role="group" aria-labelledby={groupLabelId} data-studio-ref-group={fieldKey}>
      <span className="no996-studio__label" id={groupLabelId}>
        {label}
        <span className="no996-studio__optional">{optionalNote ?? '可选 · 可取消引用'}</span>
      </span>
      {refs.length > 0 ? (
        <div className="no996-studio__refSelect">
          <label className="no996-studio__hint" htmlFor={selectId}>
            {selectHint}
          </label>
          <select
            id={selectId}
            className="no996-studio__select"
            data-studio-field={`${fieldKey}-ref`}
            value={value}
            onChange={(event) => onSelect(event.target.value)}
          >
            <option value="">{emptyOptionLabel}</option>
            {refs.map((ref) => (
              <option key={ref.id} value={ref.id}>
                {ref.label}
                {ref.version ? ` · ${ref.version}` : ''}
              </option>
            ))}
          </select>
          {selected ? (
            <div className="no996-studio__refChip" data-studio-ref={fieldKey}>
              <span>
                已引用：{selected.label}
                {selected.version ? `（${selected.version}）` : ''}
              </span>
              <button
                type="button"
                className="no996-studio__chipBtn"
                data-studio-clear-ref={fieldKey}
                onClick={() => onSelect('')}
              >
                取消引用
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="no996-studio__hint" data-studio-ref-empty={fieldKey}>
          {emptyHint}
        </p>
      )}
      <label className="no996-studio__hint" htmlFor={textId}>
        {refs.length > 0 ? `${textLabel}（补充说明，可留空）` : textLabel}
      </label>
      <input
        id={textId}
        className="no996-studio__input"
        type="text"
        data-studio-field={`${fieldKey}-text`}
        value={textValue}
        maxLength={textMaxLength}
        placeholder={placeholder}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onText(event.target.value)}
      />
      {error ? (
        <p id={errorId} className="no996-studio__fieldError">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export interface MaterialsFieldProps {
  readonly label: string
  readonly optionalNote?: string
  readonly refs: readonly StudioReference[]
  readonly selectedIds: readonly string[]
  readonly onAdd: (id: string) => void
  readonly onRemove: (id: string) => void
  readonly textValue: string
  readonly onText: (text: string) => void
  readonly selectHint?: string
  readonly emptyHint: string
  readonly textLabel: string
  readonly textPlaceholder: string
}

export function MaterialsField({
  label,
  optionalNote,
  refs,
  selectedIds,
  onAdd,
  onRemove,
  textValue,
  onText,
  selectHint = '从当前空间添加参考资料',
  emptyHint,
  textLabel,
  textPlaceholder,
}: MaterialsFieldProps) {
  const uid = useId()
  const groupLabelId = `${uid}-label`
  const selectId = `${uid}-select`
  const textId = `${uid}-text`
  const options = refs.filter((ref) => !selectedIds.includes(ref.id))
  const selectedRefs = selectedIds
    .map((id) => refs.find((ref) => ref.id === id))
    .filter((ref): ref is StudioReference => Boolean(ref))
  return (
    <div className="no996-studio__field" role="group" aria-labelledby={groupLabelId} data-studio-ref-group="material">
      <span className="no996-studio__label" id={groupLabelId}>
        {label}
        <span className="no996-studio__optional">{optionalNote ?? '可选 · 可取消引用'}</span>
      </span>
      {refs.length > 0 ? (
        <>
          <label className="no996-studio__hint" htmlFor={selectId}>
            {selectHint}
          </label>
          <select
            id={selectId}
            className="no996-studio__select"
            data-studio-field="material-select"
            data-studio-material-select=""
            value=""
            disabled={options.length === 0}
            onChange={(event) => {
              if (event.target.value) onAdd(event.target.value)
            }}
          >
            <option value="">
              {options.length === 0 ? '已引用全部可用资料' : '选择资料并添加引用'}
            </option>
            {options.map((ref) => (
              <option key={ref.id} value={ref.id}>
                {ref.label}
                {ref.version ? ` · ${ref.version}` : ''}
              </option>
            ))}
          </select>
          {selectedRefs.length > 0 ? (
            <ul className="no996-studio__contentTagList" data-studio-material-list="">
              {selectedRefs.map((ref) => (
                <li key={ref.id} className="no996-studio__contentTag" data-studio-material-chip={ref.id}>
                  <span>
                    已引用：{ref.label}
                    {ref.version ? `（${ref.version}）` : ''}
                  </span>
                  <button
                    type="button"
                    className="no996-studio__contentTagRemove"
                    data-studio-material-remove={ref.id}
                    aria-label={`取消引用 ${ref.label}`}
                    onClick={() => onRemove(ref.id)}
                  >
                    取消引用
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="no996-studio__hint" data-studio-material-empty="">
              尚未引用任何资料；引用只保留来源标注，不会自动生成出处。
            </p>
          )}
        </>
      ) : (
        <p className="no996-studio__hint" data-studio-ref-empty="material">
          {emptyHint}
        </p>
      )}
      <label className="no996-studio__hint" htmlFor={textId}>
        {textLabel}
      </label>
      <textarea
        id={textId}
        className="no996-studio__textarea"
        data-studio-field="material-text"
        value={textValue}
        rows={3}
        maxLength={1000}
        placeholder={textPlaceholder}
        onChange={(event) => onText(event.target.value)}
      />
    </div>
  )
}

export interface RewritePanelProps {
  readonly rewrite: StudioRewriteViewState
  readonly busy: boolean
  readonly canGo: boolean
  readonly onAccept: () => void
  readonly onDismiss: () => void
  readonly onCancel: () => void
  readonly onRewriteHandoff: () => void
}

export function RewritePanel({
  rewrite,
  busy,
  canGo,
  onAccept,
  onDismiss,
  onCancel,
  onRewriteHandoff,
}: RewritePanelProps) {
  if (rewrite.phase === 'idle') return null

  if (rewrite.phase === 'pending') {
    return (
      <p className="no996-studio__rewriteStrip" role="status" data-studio-rewrite-pending="">
        <span>正在为这一段准备改写…</span>
        <button type="button" className="no996-studio__linkBtn" data-studio-rewrite-cancel="" onClick={onCancel}>
          取消
        </button>
      </p>
    )
  }

  if (rewrite.phase === 'proposal') {
    return (
      <section className="no996-studio__rewrite" data-studio-rewrite-proposal="" aria-label="改写对照">
        <div className="no996-studio__rewriteHead">
          <strong>改写对照 · 仅这一段</strong>
          <span>确认前不会改动原稿</span>
        </div>
        <div className="no996-studio__compare">
          <div className="no996-studio__compareCol">
            <span>原文</span>
            <p className="no996-studio__compareText" data-studio-rewrite-original="">
              {rewrite.original}
            </p>
          </div>
          <div className="no996-studio__compareCol">
            <span>建议</span>
            <p className="no996-studio__compareText" data-studio-rewrite-suggestion="">
              {rewrite.suggestion}
            </p>
          </div>
        </div>
        <div className="no996-studio__rewriteActions">
          <button
            type="button"
            className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
            data-studio-rewrite-accept=""
            onClick={onAccept}
          >
            采用替换
          </button>
          <button
            type="button"
            className="no996-studio__btn no996-studio__btn--small"
            data-studio-rewrite-dismiss=""
            onClick={onDismiss}
          >
            保留原稿
          </button>
        </div>
      </section>
    )
  }

  if (rewrite.phase === 'handoff-ready') {
    return (
      <section className="no996-studio__rewrite" data-studio-rewrite-handoff="" aria-label="准备改写草稿">
        <div className="no996-studio__rewriteHead">
          <strong>改写这一段 · 仅这一段</strong>
          <span>未连接 AI 执行</span>
        </div>
        <p>
          只会把选中的这一段草稿交给宿主带入官方对话，不包含其它段落，也不会在本页自动改写、替换或发送。
        </p>
        <div className="no996-studio__rewriteActions">
          <button
            type="button"
            className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
            data-studio-rewrite-handoff-go=""
            disabled={busy || !canGo}
            onClick={onRewriteHandoff}
          >
            带到 AI 对话（仅这一段）
          </button>
          <button
            type="button"
            className="no996-studio__btn no996-studio__btn--small"
            data-studio-rewrite-handoff-cancel=""
            onClick={onDismiss}
          >
            取消
          </button>
        </div>
      </section>
    )
  }

  if (rewrite.phase === 'handoff-sending') {
    return (
      <p className="no996-studio__rewriteStrip" role="status" data-studio-rewrite-handoff-sending="">
        <span className="no996-studio__spinner" aria-hidden="true" />
        <span>正在把选中的这一段草稿交给宿主…</span>
      </p>
    )
  }

  return (
    <div className="no996-studio__rewrite is-error" role="alert" data-studio-rewrite-state={rewrite.phase}>
      <p>{rewrite.message}</p>
      <div className="no996-studio__rewriteActions">
        <button
          type="button"
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-rewrite-dismiss=""
          onClick={onDismiss}
        >
          关闭
        </button>
      </div>
    </div>
  )
}

function formatVersionClock(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '时间未记录'
  const date = new Date(timestamp)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export interface VersionsPanelProps {
  readonly versions: readonly ContentVersion[]
  readonly matchesVersion: (version: ContentVersion) => boolean
  readonly onSave: () => { readonly ok: boolean; readonly error?: string }
  readonly onRestore: (version: ContentVersion) => void
  readonly onDelete: (versionId: string) => void
  readonly summarize?: (version: ContentVersion) => string
}

export function VersionsPanel({
  versions,
  matchesVersion,
  onSave,
  onRestore,
  onDelete,
  summarize,
}: VersionsPanelProps) {
  const uid = useId()
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null)
  const restoreButtonId = (versionId: string): string => `${uid}-restore-${versionId}`

  const handleSave = (): void => {
    onSave()
  }

  const handleRestoreClick = (version: ContentVersion): void => {
    if (matchesVersion(version)) {
      onRestore(version)
      setConfirmRestoreId(null)
      return
    }
    setConfirmRestoreId(version.id)
  }

  const handleCancelRestore = (versionId: string): void => {
    setConfirmRestoreId(null)
    if (typeof document !== 'undefined') {
      const button = document.getElementById(restoreButtonId(versionId))
      if (button instanceof HTMLElement) button.focus()
    }
  }

  const handleConfirmRestore = (version: ContentVersion): void => {
    onRestore(version)
    setConfirmRestoreId(null)
  }

  const handleDelete = (versionId: string): void => {
    onDelete(versionId)
    if (confirmRestoreId === versionId) setConfirmRestoreId(null)
  }

  return (
    <div className="no996-studio__versions" data-studio-versions="">
      <div className="no996-studio__versionsHead">
        <span className="no996-studio__versionsHeadText">
          <strong>本地版本</strong>
          <span>仅内存快照，刷新后丢失</span>
        </span>
        <button
          type="button"
          className="no996-studio__btn no996-studio__btn--small"
          data-studio-save-version=""
          onClick={handleSave}
        >
          存为版本
        </button>
      </div>
      {versions.length === 0 ? (
        <p className="no996-studio__hint" data-studio-versions-empty="">
          还没有本地版本。保存版本只记录当前表单和草稿的内存快照，不会写入正式项目或知识库。
        </p>
      ) : (
        <ul className="no996-studio__versionList">
          {versions.map((version) => (
            <li key={version.id} className="no996-studio__version" data-studio-version={version.id}>
              <div className="no996-studio__versionRow">
                <span className="no996-studio__versionMeta">
                  <strong>{version.label}</strong>
                  <span>
                    {formatVersionClock(version.savedAt)}
                    {summarize ? ` · ${summarize(version)}` : ''}
                  </span>
                </span>
                <span className="no996-studio__versionActions">
                  <button
                    type="button"
                    id={restoreButtonId(version.id)}
                    className="no996-studio__linkBtn"
                    data-studio-restore-version={version.id}
                    onClick={() => handleRestoreClick(version)}
                  >
                    恢复
                  </button>
                  <button
                    type="button"
                    className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                    data-studio-delete-version={version.id}
                    aria-label={`删除${version.label}`}
                    onClick={() => handleDelete(version.id)}
                  >
                    删除
                  </button>
                </span>
              </div>
              {confirmRestoreId === version.id ? (
                <div
                  className="no996-studio__confirm"
                  role="alertdialog"
                  aria-label="确认覆盖当前草稿"
                  data-studio-restore-confirm=""
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      event.stopPropagation()
                      handleCancelRestore(version.id)
                    }
                  }}
                >
                  <p>恢复会用「{version.label}」覆盖当前表单与草稿（仅内存），确定继续？</p>
                  <div className="no996-studio__confirmActions">
                    <button
                      type="button"
                      className="no996-studio__btn no996-studio__btn--small"
                      data-studio-restore-cancel=""
                      autoFocus
                      onClick={() => handleCancelRestore(version.id)}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      className="no996-studio__btn no996-studio__btn--danger no996-studio__btn--small"
                      data-studio-restore-accept=""
                      onClick={() => handleConfirmRestore(version)}
                    >
                      确认覆盖
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
