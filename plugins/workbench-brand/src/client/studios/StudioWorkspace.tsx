/**
 * Shared result/draft workspace for the studio pages.
 *
 * Titles and Moments use this one editor: user-written drafts, completed
 * executor output appended without overwriting, per-item edit/copy/delete,
 * local in-memory versions with overwrite confirmation, and Moments' selected
 * rewrite comparison. Nothing here writes formal project data or publishes.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { copyTextToClipboard } from './clipboard.ts'
import { studioStateMatchesVersion } from './model.ts'
import type {
  StudioExecutionViewState,
  StudioHandoffViewState,
  StudioWorkspaceExecutionView,
} from './types.ts'
import type {
  StudioDraftItem,
  StudioDraftVersion,
  StudioFormState,
  StudioMethodConfig,
  StudioRewriteViewState,
} from './types.ts'

export interface StudioWorkspaceProps {
  readonly config: StudioMethodConfig
  readonly form: StudioFormState
  readonly items: readonly StudioDraftItem[]
  readonly versions: readonly StudioDraftVersion[]
  readonly execution: StudioWorkspaceExecutionView
  readonly rewrite: StudioRewriteViewState
  readonly notice: string | null
  readonly handoff: StudioHandoffViewState
  readonly busy: boolean
  readonly onAddItem: (text: string) => { readonly ok: boolean; readonly error?: string }
  readonly onEditItem: (id: string, text: string) => void
  readonly onDeleteItem: (id: string) => void
  readonly onSaveVersion: () => { readonly ok: boolean; readonly error?: string }
  readonly onRestoreVersion: (id: string) => void
  readonly onDeleteVersion: (id: string) => void
  readonly onStartRewrite: (item: StudioDraftItem) => void
  readonly onAcceptRewrite: () => void
  readonly onDismissRewrite: () => void
  readonly onCancelRewrite: () => void
  readonly onRewriteHandoff: (item: StudioDraftItem) => void
  readonly onDismissNotice: () => void
}

function formatClock(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '时间未记录'
  const date = new Date(timestamp)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function StudioWorkspace(props: StudioWorkspaceProps) {
  const {
    config,
    form,
    items,
    versions,
    execution,
    rewrite,
    notice,
    handoff,
    busy,
    onAddItem,
    onEditItem,
    onDeleteItem,
    onSaveVersion,
    onRestoreVersion,
    onDeleteVersion,
    onStartRewrite,
    onAcceptRewrite,
    onDismissRewrite,
    onCancelRewrite,
    onRewriteHandoff,
    onDismissNotice,
  } = props

  const uid = useId()
  const workspaceTitleId = `${uid}-workspace-title`
  const addId = `${uid}-add`
  const addErrorId = `${uid}-add-error`

  const [addText, setAddText] = useState('')
  const [addError, setAddError] = useState<string | null>(null)
  const [localNotice, setLocalNotice] = useState<string | null>(null)
  const [copyFeedback, setCopyFeedback] = useState<{ tone: 'ok' | 'error'; message: string } | null>(null)
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null)
  const aliveRef = useRef(true)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const restoreButtonId = (versionId: string): string => `${uid}-restore-${versionId}`
  const itemTextId = (itemId: string): string => `${uid}-item-${itemId}`

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [])

  const handleAdd = (): void => {
    const result = onAddItem(addText)
    if (!result.ok) {
      setAddError(result.error ?? '无法添加草稿。')
      return
    }
    setAddText('')
    setAddError(null)
    setCopyFeedback(null)
    setLocalNotice('已添加手写草稿（仅本地内存，未保存到正式数据）。')
  }

  const handleSaveVersion = (): void => {
    const result = onSaveVersion()
    if (!result.ok) {
      setLocalNotice(null)
      setLocalNotice(result.error ?? '无法保存本地版本。')
      return
    }
    setLocalNotice('已存为本地版本（仅内存，刷新或关闭后丢失）。')
  }

  const handleRestoreClick = (version: StudioDraftVersion): void => {
    if (studioStateMatchesVersion({ form, items }, version)) {
      onRestoreVersion(version.id)
      setConfirmRestoreId(null)
      setLocalNotice(`当前草稿与「${version.label}」一致，已重新载入该版本（仅内存）。`)
      return
    }
    setConfirmRestoreId(version.id)
    setLocalNotice(null)
  }

  const handleConfirmRestore = (version: StudioDraftVersion): void => {
    onRestoreVersion(version.id)
    setConfirmRestoreId(null)
    setLocalNotice(`已用「${version.label}」覆盖当前表单与草稿（仅内存，未保存到正式数据）。`)
  }

  const handleCancelRestore = (versionId: string): void => {
    setConfirmRestoreId(null)
    if (typeof document !== 'undefined') {
      const button = document.getElementById(restoreButtonId(versionId))
      if (button instanceof HTMLElement) button.focus()
    }
  }

  const handleDeleteVersion = (version: StudioDraftVersion): void => {
    onDeleteVersion(version.id)
    if (confirmRestoreId === version.id) setConfirmRestoreId(null)
    setLocalNotice(`已删除本地版本「${version.label}」。`)
  }

  const handleCopy = async (item: StudioDraftItem, index: number): Promise<void> => {
    const result = await copyTextToClipboard(item.text)
    if (!aliveRef.current) return
    if (result.ok) {
      setCopyFeedback({ tone: 'ok', message: `已复制草稿 ${index + 1} 到剪贴板。` })
    } else {
      setCopyFeedback({
        tone: 'error',
        message: `复制失败：${result.error ?? '当前环境不支持自动复制'}。可手动选择文本后复制。`,
      })
    }
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null
      if (aliveRef.current) setCopyFeedback(null)
    }, 3200)
  }

  const rewriteTarget =
    rewrite.phase !== 'idle' && rewrite.phase !== 'proposal' && rewrite.phase !== 'error' && rewrite.phase !== 'stale'
      ? items.find((item) => item.id === rewrite.targetId) ?? null
      : rewrite.phase === 'proposal'
        ? items.find((item) => item.id === rewrite.targetId) ?? null
        : null

  return (
    <section
      className="no996-studio__card no996-studio__workspace"
      data-studio-workspace=""
      aria-labelledby={workspaceTitleId}
    >
      <div className="no996-studio__workspaceHead">
        <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
          <h2 id={workspaceTitleId}>结果与草稿</h2>
          <p className="no996-studio__hint" data-studio-unsaved-note="">
            本地草稿只保存在当前页面内存，刷新或关闭后丢失；未保存到正式数据，也不会写入项目、知识库或发布渠道。
          </p>
        </div>
        <span className="no996-studio__chips">
          <span className="no996-studio__chip no996-studio__chip--warn" data-studio-unsaved="true">
            仅内存草稿
          </span>
          <span className="no996-studio__chip" data-studio-unsaved-formal="false">
            未保存到正式数据
          </span>
        </span>
      </div>

      <div
        className={`no996-studio__state is-${execution.kind}`}
        role="status"
        aria-live="polite"
        data-studio-exec-state={execution.kind}
      >
        {execution.kind === 'submitting' ? <span className="no996-studio__spinner" aria-hidden="true" /> : null}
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

      {items.length === 0 ? (
        <div className="no996-studio__empty" data-studio-empty="">
          <strong>还没有草稿</strong>
          <p>{config.emptyHint}</p>
        </div>
      ) : (
        <ul className="no996-studio__items" data-studio-items="">
          {items.map((item, index) => {
            const labelNumber = index + 1
            const rewritePendingHere = rewrite.phase === 'pending' && rewrite.targetId === item.id
            const isProposalTarget = rewrite.phase === 'proposal' && rewrite.targetId === item.id
            const isHandoffTarget = rewrite.phase === 'handoff-ready' && rewrite.targetId === item.id
            return (
              <li
                key={item.id}
                className="no996-studio__item"
                data-studio-item={item.id}
                data-studio-origin={item.origin}
                data-studio-rewrite-selected={isProposalTarget || isHandoffTarget ? 'true' : 'false'}
              >
                <div className="no996-studio__itemHead">
                  <label className="no996-studio__itemTitle" htmlFor={itemTextId(item.id)}>
                    <span>草稿 {labelNumber}</span>
                    <span
                      className={`no996-studio__origin${item.origin === 'execution' ? ' is-execution' : ''}`}
                      data-studio-origin-badge={item.origin}
                    >
                      {item.origin === 'execution' ? '执行结果' : '手写'}
                    </span>
                  </label>
                  <div className="no996-studio__itemActions">
                    {config.supportsRewrite ? (
                      <button
                        type="button"
                        className="no996-studio__linkBtn"
                        data-studio-rewrite-start={item.id}
                        disabled={busy || !item.text.trim()}
                        title={busy ? '当前有请求正在进行' : '只针对这一条准备改写'}
                        onClick={() => onStartRewrite(item)}
                      >
                        自然一点
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="no996-studio__linkBtn"
                      data-studio-copy={item.id}
                      disabled={!item.text.trim()}
                      onClick={() => { void handleCopy(item, index) }}
                    >
                      复制
                    </button>
                    <button
                      type="button"
                      className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                      data-studio-delete={item.id}
                      aria-label={`删除草稿 ${labelNumber}`}
                      onClick={() => onDeleteItem(item.id)}
                    >
                      删除
                    </button>
                  </div>
                </div>
                <textarea
                  id={itemTextId(item.id)}
                  className="no996-studio__itemText"
                  data-studio-item-text={item.id}
                  value={item.text}
                  rows={config.itemRows}
                  maxLength={8000}
                  placeholder={config.itemPlaceholder}
                  onChange={(event) => onEditItem(item.id, event.target.value)}
                />
                {rewritePendingHere ? (
                  <p className="no996-studio__rewriteStrip" role="status" data-studio-rewrite-pending="">
                    <span>正在为这一条准备改写…</span>
                    <button
                      type="button"
                      className="no996-studio__linkBtn"
                      data-studio-rewrite-cancel=""
                      onClick={onCancelRewrite}
                    >
                      取消
                    </button>
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      {rewrite.phase === 'proposal' ? (
        <section className="no996-studio__rewrite" data-studio-rewrite-proposal="" aria-label="改写对照">
          <div className="no996-studio__rewriteHead">
            <strong>改写对照 · 仅这一条</strong>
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
              onClick={onAcceptRewrite}
            >
              采用替换
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-rewrite-dismiss=""
              onClick={onDismissRewrite}
            >
              保留原稿
            </button>
          </div>
        </section>
      ) : null}

      {rewrite.phase === 'handoff-ready' ? (
        <section className="no996-studio__rewrite" data-studio-rewrite-handoff="" aria-label="准备改写草稿">
          <div className="no996-studio__rewriteHead">
            <strong>自然一点 · 仅这一条</strong>
            <span>未连接 AI 执行</span>
          </div>
          <p>
            只会把选中的这一条草稿交给宿主带入官方对话，不包含其它草稿，也不会在本页自动改写、替换或发送。
          </p>
          <div className="no996-studio__rewriteActions">
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
              data-studio-rewrite-handoff-go=""
              disabled={busy || !rewriteTarget}
              onClick={() => {
                if (rewriteTarget) onRewriteHandoff(rewriteTarget)
              }}
            >
              带到 AI 对话（仅这一条）
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-rewrite-handoff-cancel=""
              onClick={onDismissRewrite}
            >
              取消
            </button>
          </div>
        </section>
      ) : null}

      {rewrite.phase === 'handoff-sending' ? (
        <p className="no996-studio__rewriteStrip" role="status" data-studio-rewrite-handoff-sending="">
          <span className="no996-studio__spinner" aria-hidden="true" />
          <span>正在把选中的这一条草稿交给宿主…</span>
        </p>
      ) : null}

      {rewrite.phase === 'handoff-error' || rewrite.phase === 'error' || rewrite.phase === 'stale' ? (
        <div className="no996-studio__rewrite is-error" role="alert" data-studio-rewrite-state={rewrite.phase}>
          <p>{rewrite.message}</p>
          <div className="no996-studio__rewriteActions">
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--small"
              data-studio-rewrite-dismiss=""
              onClick={onDismissRewrite}
            >
              关闭
            </button>
          </div>
        </div>
      ) : null}

      <div className="no996-studio__add" data-studio-add-area="">
        <label className="no996-studio__label" htmlFor={addId}>
          {config.addHeading}
          <span className="no996-studio__optional">仅本地手写草稿</span>
        </label>
        <div className="no996-studio__addRow">
          <div className="no996-studio__field">
            <textarea
              id={addId}
              className="no996-studio__textarea"
              data-studio-add-input=""
              value={addText}
              rows={Math.min(config.itemRows, 3)}
              maxLength={config.itemMaxLength}
              placeholder={config.addPlaceholder}
              aria-invalid={addError ? 'true' : undefined}
              aria-describedby={addError ? addErrorId : undefined}
              onChange={(event) => {
                setAddText(event.target.value)
                if (addError) setAddError(null)
              }}
            />
          </div>
          <button
            type="button"
            className="no996-studio__btn no996-studio__btn--small"
            data-studio-add=""
            onClick={handleAdd}
          >
            {config.addLabel}
          </button>
        </div>
        {addError ? (
          <p id={addErrorId} className="no996-studio__fieldError" role="alert" data-studio-add-error="">
            {addError}
          </p>
        ) : null}
      </div>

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
            onClick={handleSaveVersion}
          >
            存为版本
          </button>
        </div>
        {versions.length === 0 ? (
          <p className="no996-studio__hint" data-studio-versions-empty="">
            还没有本地版本。保存版本只记录当前表单和草稿的内存快照。
          </p>
        ) : (
          <ul className="no996-studio__versionList">
            {versions.map((version) => (
              <li key={version.id} className="no996-studio__version" data-studio-version={version.id}>
                <div className="no996-studio__versionRow">
                  <span className="no996-studio__versionMeta">
                    <strong>{version.label}</strong>
                    <span>
                      {formatClock(version.savedAt)} · {version.items.length} 条草稿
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
                      onClick={() => handleDeleteVersion(version)}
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
    </section>
  )
}
