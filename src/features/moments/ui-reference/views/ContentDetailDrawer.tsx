import { useEffect } from 'react'
import type { Dispatch, MouseEvent } from 'react'
import { Copy, Loader2, Pencil, RefreshCw, Sparkles, X } from 'lucide-react'
import { VERSION_LABELS, formatDayLabel, weekdayLabel } from '../fixtures.ts'
import {
  clampVersionIndex,
  currentDrawerContent,
  getVersionMeta,
  resolveDisplayBody,
} from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

export default function ContentDetailDrawer({ state, dispatch }: Props) {
  const content = currentDrawerContent(state)
  const contentId = content?.id ?? null

  useEffect(() => {
    if (!contentId) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch({ type: 'close-drawer' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [contentId, dispatch])

  if (!content) return null
  const drawer = state.drawer
  const viewing = clampVersionIndex(drawer.viewing)
  const currentVersion = clampVersionIndex(content.currentVersion)
  const adopted = viewing === currentVersion
  const meta = getVersionMeta(content, viewing)
  const body = resolveDisplayBody(content, viewing)
  const viewingLabel = VERSION_LABELS[viewing] ?? '一'
  const currentLabel = VERSION_LABELS[currentVersion] ?? '一'
  const rewriting = state.running?.kind === 'rewrite' && state.view === 'running'

  const onBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) dispatch({ type: 'close-drawer' })
  }

  return (
    <div className="mr-overlay mr-overlay--drawer" onClick={onBackdrop}>
      <aside className="mr-drawer" role="dialog" aria-modal="true" aria-label="内容详情（示例）">
        <header className="mr-drawer__head">
          <div>
            <h2>内容详情</h2>
            <p className="mr-drawer__subtitle">
              {weekdayLabel(content.date)} {formatDayLabel(content.date)} · 第 {content.publishOrder} 条
            </p>
          </div>
          <button type="button" className="mr-icon-btn" aria-label="关闭内容详情" onClick={() => dispatch({ type: 'close-drawer' })}>
            <X size={17} aria-hidden="true" />
          </button>
        </header>

        <div className="mr-drawer__body">
          <section className="mr-drawer__section">
            <span className="mr-drawer__label">选题</span>
            <p className="mr-drawer__topic">{content.topic}</p>
          </section>

          <div className="mr-drawer__tabs" role="tablist" aria-label="文案版本">
            {content.versions.map((_, index) => {
              const angle = getVersionMeta(content, index)?.angleTitle
              const active = viewing === index
              return (
                <button
                  key={index}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`mr-drawer__tab${active ? ' is-active' : ''}`}
                  onClick={() => dispatch({ type: 'drawer-view-version', version: index })}
                >
                  <span>版本{VERSION_LABELS[index] ?? index + 1}</span>
                  {angle ? <span className="mr-drawer__tab-angle">{angle}</span> : null}
                </button>
              )
            })}
          </div>

          <section className="mr-drawer__section">
            <div className="mr-drawer__section-head">
              <span className="mr-drawer__version-title">
                版本{viewingLabel}
                {meta?.angleTitle ? ` · ${meta.angleTitle}` : ''}
              </span>
              <span className="mr-drawer__badges">
                {adopted ? <span className="mr-badge mr-badge--ok">当前采用</span> : null}
                {content.manuallyEdited && adopted ? <span className="mr-badge">已手动编辑</span> : null}
                {content.usedMock ? <span className="mr-chip mr-chip--demo">示例</span> : null}
              </span>
            </div>

            {drawer.editing ? (
              <div className="mr-drawer__edit">
                <label className="mr-field">
                  <span className="mr-field__label">编辑正文（仅当前页面预览）</span>
                  <textarea
                    id="mr-drawer-text"
                    className="mr-textarea"
                    rows={9}
                    value={drawer.draftText}
                    onChange={(event) => dispatch({ type: 'drawer-edit-change', value: event.target.value })}
                  />
                </label>
                {drawer.error ? (
                  <p className="mr-inline-error" role="alert">
                    {drawer.error}
                  </p>
                ) : null}
                <div className="mr-drawer__edit-actions">
                  <button type="button" className="mr-btn mr-btn--ghost mr-btn--sm" onClick={() => dispatch({ type: 'drawer-edit-cancel' })}>
                    取消
                  </button>
                  <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'drawer-edit-save' })}>
                    保存编辑
                  </button>
                </div>
              </div>
            ) : (
              <p className="mr-drawer__text">{body}</p>
            )}
          </section>

          {!drawer.editing && (meta?.imageSuggestion || meta?.naturalBridge) ? (
            <section className="mr-drawer__section mr-drawer__hints">
              {meta?.imageSuggestion ? (
                <p>
                  <span className="mr-drawer__hint-label">配图建议：</span>
                  {meta.imageSuggestion}
                </p>
              ) : null}
              {meta?.naturalBridge ? (
                <p>
                  <span className="mr-drawer__hint-label">自然承接：</span>
                  {meta.naturalBridge}
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="mr-drawer__actions">
            <button
              type="button"
              className="mr-btn mr-btn--outline mr-btn--sm"
              onClick={() => dispatch({ type: 'preview-copy', label: '复制正文', target: `版本${viewingLabel}` })}
            >
              <Copy size={13} aria-hidden="true" /> 复制正文
            </button>
            {!drawer.editing ? (
              <button
                type="button"
                className="mr-btn mr-btn--outline mr-btn--sm"
                onClick={() => dispatch({ type: 'drawer-edit-start' })}
              >
                <Pencil size={13} aria-hidden="true" /> 编辑正文
              </button>
            ) : null}
          </div>

          {!adopted && !drawer.editing ? (
            <div className="mr-drawer__adopt">
              <p className="mr-hint">
                当前采用「版本{currentLabel}」，采用「版本{viewingLabel}」后会替换今日卡片展示的正文（仅当前页面示例）。
              </p>
              <button type="button" className="mr-btn mr-btn--primary mr-btn--sm" onClick={() => dispatch({ type: 'drawer-adopt' })}>
                采用版本{viewingLabel}
              </button>
            </div>
          ) : null}

          <div className="mr-divider" />

          <section className="mr-drawer__section">
            <label className="mr-field" htmlFor="mr-rewrite-instruction">
              <span className="mr-field__label">优化指令</span>
              <textarea
                id="mr-rewrite-instruction"
                className="mr-textarea"
                rows={3}
                value={drawer.instruction}
                placeholder="例如：更口语化一点；保留三个版本的不同切口；不要写价格。"
                onChange={(event) => dispatch({ type: 'drawer-instruction-change', value: event.target.value })}
              />
            </label>
            {drawer.error ? (
              <p className="mr-inline-error" role="alert">
                {drawer.error}
              </p>
            ) : null}
            <button
              type="button"
              className="mr-btn mr-btn--primary mr-drawer__rewrite"
              disabled={!drawer.instruction.trim() || rewriting}
              onClick={() => dispatch({ type: 'drawer-rewrite' })}
            >
              {rewriting ? <Loader2 size={15} className="mr-spin" aria-hidden="true" /> : <RefreshCw size={15} aria-hidden="true" />}
              重新生成三个版本
            </button>
            <p className="mr-drawer__rewrite-hint">
              <Sparkles size={12} aria-hidden="true" />
              重写会保留当前采用版本，替换三个版本正文；仅切换到预置示例结果，不调用模型。
            </p>
          </section>
        </div>
      </aside>
    </div>
  )
}
