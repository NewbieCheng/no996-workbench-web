import { useEffect, useMemo, useRef, useState } from 'react'
import { StudioActionBar, StudioFormField } from '../../shared/studio-ui.tsx'
import type { StudioReference } from '../../../types.ts'
import { composeModuleMarkdown, moduleTitle } from '../archive.ts'
import { MODULE_DEFS, PACKAGING_LABELS, POSITIONING_LABELS } from '../options.ts'
import type {
  ModuleDrafts,
  ModuleId,
  ModuleValues,
  PackagingId,
  PersonaProfile,
  PositioningId,
} from '../types.ts'
import { FieldShell } from './fields.tsx'
import {
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconDownload,
  IconEye,
  IconPencil,
  IconSparkles,
} from './icons.tsx'

export function PersonaMainProfileView({
  draft,
  positioning,
  packaging,
  personaRef,
  isDefaultRef,
  moduleValues,
  editingModule,
  globalEditing,
  moduleDrafts,
  onNotify,
  onStartEditModule,
  onCancelEdit,
  onSaveModule,
  onToggleGlobalEdit,
  onSaveGlobalEdit,
  onUpdateDraftField,
  onBackQuestionnaire,
  onReselect,
  onRewriteModule,
  rewriteDisabled,
  onComposingChange,
}: {
  readonly draft: PersonaProfile
  readonly positioning: PositioningId | ''
  readonly packaging: PackagingId | ''
  readonly personaRef: StudioReference | null
  readonly isDefaultRef: boolean
  readonly moduleValues: ModuleValues
  readonly editingModule: ModuleId | null
  readonly globalEditing: boolean
  readonly moduleDrafts: ModuleDrafts
  readonly onNotify: (message: string, tone?: 'info' | 'ok' | 'warning' | 'error') => void
  readonly onStartEditModule: (id: ModuleId) => void
  readonly onCancelEdit: () => void
  readonly onSaveModule: (id: ModuleId) => void
  readonly onToggleGlobalEdit: () => void
  readonly onSaveGlobalEdit: () => void
  readonly onUpdateDraftField: (id: ModuleId, label: string, value: string) => void
  readonly onBackQuestionnaire: () => void
  readonly onReselect: () => void
  readonly onRewriteModule: (id: ModuleId) => void
  readonly rewriteDisabled: boolean
  readonly onComposingChange: (active: boolean) => void
}) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current != null && typeof window !== 'undefined') window.clearTimeout(timerRef.current)
    },
    [],
  )

  const displayTitle = draft.publicName.trim() || draft.role.trim() || '人设定位 Profile'
  const positioningLabel = positioning
    ? `方案 ${positioning}｜${POSITIONING_LABELS[positioning]}`
    : '待选'
  const packagingLabel = packaging ? PACKAGING_LABELS[packaging] : '待选'
  const markdown = useMemo(
    () => composeModuleMarkdown(moduleValues, positioning, packaging),
    [moduleValues, positioning, packaging],
  )
  const hasContent = useMemo(
    () =>
      MODULE_DEFS.some((def) =>
        def.fields.some((label) => Boolean((moduleValues[def.id]?.[label] ?? '').trim())),
      ),
    [moduleValues],
  )

  async function copyProfile() {
    if (!hasContent) {
      onNotify('草稿还没有手写内容，暂无可复制内容。', 'info')
      return
    }
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      if (timerRef.current != null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  function exportMarkdown() {
    if (!hasContent) return
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${displayTitle || 'persona-profile'}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <article
      className="persona-main-profile"
      aria-label="人设档案结构预览"
      onCompositionStart={() => onComposingChange(true)}
      onCompositionEnd={() => onComposingChange(false)}
    >
      <header className="persona-main-hero">
        <div className="persona-main-hero__meta">
          <div className="persona-main-hero__title-row">
            <h2 className="persona-main-hero__title">{displayTitle}</h2>
            <div className="persona-main-hero__status">
              <span className="persona-badge persona-badge--draft">本地草稿</span>
              {isDefaultRef ? (
                <span className="persona-badge persona-badge--default">默认人设</span>
              ) : null}
              {personaRef ? (
                <span className="persona-badge persona-badge--ref">引用 · {personaRef.label}</span>
              ) : null}
              <span className="persona-badge persona-badge--demo">草稿 · 未入库</span>
            </div>
          </div>
          <p className="persona-main-hero__subtitle">
            可在问卷或下方模块中补充账号卡，未填项显示「待补充」。
          </p>
          <div className="persona-main-hero__tags">
            <span className="persona-pill-tag persona-pill-tag--positioning">
              <span className="persona-pill-tag__label">主定位</span>
              <strong className="persona-pill-tag__value">{positioningLabel}</strong>
            </span>
            <span className="persona-pill-tag persona-pill-tag--packaging">
              <span className="persona-pill-tag__label">包装风格</span>
              <strong className="persona-pill-tag__value">{packagingLabel}</strong>
            </span>
          </div>
        </div>
        <div className="persona-profile-actions" role="toolbar" aria-label="档案操作">
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={() => void copyProfile()}
          >
            {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
            <span>{copied ? '已复制' : '复制'}</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={exportMarkdown}
            disabled={!hasContent}
          >
            <IconDownload size={14} />
            <span>导出</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={onToggleGlobalEdit}
          >
            {globalEditing ? <IconEye size={14} /> : <IconPencil size={14} />}
            <span>{globalEditing ? '退出全局编辑' : '编辑档案'}</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--ghost persona-btn--sm"
            onClick={onReselect}
          >
            重选定位方案
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--ghost persona-btn--sm"
            onClick={onBackQuestionnaire}
          >
            <IconArrowLeft size={14} />
            <span>改问卷</span>
          </button>
        </div>
      </header>

      <div className="persona-modules-stack">
        {MODULE_DEFS.map((def) => {
          const isSectionEditing = globalEditing || editingModule === def.id
          const titleText = moduleTitle(def, positioning, packaging)
          const currentValues = moduleValues[def.id] ?? {}
          const draftValues = moduleDrafts[def.id] ?? {}
          return (
            <section
              key={def.id}
              id={`persona-module-${def.id}`}
              className={`persona-main-module${isSectionEditing ? ' is-editing' : ''}`}
              aria-labelledby={`persona-module-title-${def.id}`}
            >
              <header className="persona-main-module__head">
                <div className="persona-main-module__title-wrap">
                  <span className="persona-main-module__badge">{def.num}</span>
                  <h3 className="persona-main-module__title" id={`persona-module-title-${def.id}`}>
                    {titleText}
                  </h3>
                </div>
                <div className="persona-main-module__controls">
                  {isSectionEditing ? (
                    <span className="persona-editing-indicator">
                      <span className="persona-editing-indicator__dot" aria-hidden="true" />
                      编辑中
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="persona-btn persona-btn--outline persona-btn--sm"
                        disabled={rewriteDisabled}
                        data-persona-rewrite-module={def.id}
                        aria-label={`AI 改写${titleText}模块`}
                        title={rewriteDisabled ? '当前未连接可用 AI 执行，或已有任务正在执行' : '只改写本模块并进入候选区，采用后才写入模块'}
                        onClick={() => onRewriteModule(def.id)}
                      >
                        <IconSparkles size={14} />
                        <span>AI 改写</span>
                      </button>
                      <button
                        type="button"
                        className="persona-btn-edit-module"
                        disabled={editingModule !== null && editingModule !== def.id}
                        onClick={() => onStartEditModule(def.id)}
                      >
                        <IconPencil size={14} />
                        <span>编辑本模块</span>
                      </button>
                    </>
                  )}
                </div>
              </header>
              <div className="persona-main-module__content">
                {isSectionEditing ? (
                  <div className="persona-module-editor">
                    <div className="persona-module-editor__fields">
                      {def.fields.map((label) => {
                        const fieldId = `persona-edit-${def.id}-${def.fields.indexOf(label)}`
                        const value = draftValues[label] ?? currentValues[label] ?? ''
                        return (
                          <StudioFormField key={label} label={label} className="persona-editor-field">
                            <textarea
                              id={fieldId}
                              className="persona-textarea"
                              aria-label={label}
                              rows={Math.min(6, Math.max(2, Math.ceil((value || '').length / 45)))}
                              value={value}
                              placeholder="请输入内容…"
                              onChange={(event) => onUpdateDraftField(def.id, label, event.target.value)}
                            />
                          </StudioFormField>
                        )
                      })}
                    </div>
                    {!globalEditing ? (
                      <StudioActionBar className="persona-module-editor__footer">
                        <button
                          type="button"
                          className="persona-btn persona-btn--outline persona-btn--sm"
                          onClick={onCancelEdit}
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          className="persona-btn persona-btn--outline persona-btn--sm"
                          disabled={rewriteDisabled}
                          data-persona-rewrite-module={def.id}
                          aria-label={`AI 改写${titleText}模块`}
                          title={rewriteDisabled ? '当前未连接可用 AI 执行，或已有任务正在执行' : '只改写本模块并进入候选区，采用后才写入模块'}
                          onClick={() => onRewriteModule(def.id)}
                        >
                          <IconSparkles size={14} />
                          <span>AI 改写本模块</span>
                        </button>
                        <button
                          type="button"
                          className="persona-btn persona-btn--primary persona-btn--sm"
                          onClick={() => onSaveModule(def.id)}
                        >
                          保存本模块
                        </button>
                      </StudioActionBar>
                    ) : null}
                  </div>
                ) : (
                  <dl className="persona-fields-list">
                    {def.fields.map((label) => {
                      const value = currentValues[label] ?? ''
                      return (
                        <div key={label} className="persona-field-item">
                          <dt className="persona-field-item__label">{label}</dt>
                          <dd className="persona-field-item__body">
                            <div className="persona-field-item__value-wrap">
                              <div className="persona-field-item__value">
                                {value.trim() ? (
                                  value
                                ) : (
                                  <span className="persona-field-item__waiting">待补充</span>
                                )}
                              </div>
                            </div>
                          </dd>
                        </div>
                      )
                    })}
                  </dl>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {globalEditing ? (
        <StudioActionBar className="persona-global-edit-bar">
          <span className="persona-global-edit-bar__hint">全局编辑中：修改只更新本页创作草稿（自动暂存），不会写入知识库或正式档案。</span>
          <div className="persona-global-edit-bar__actions">
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={onCancelEdit}
            >
              取消
            </button>
            <button
              type="button"
              className="persona-btn persona-btn--primary persona-btn--sm"
              onClick={onSaveGlobalEdit}
            >
              保存全部修改
            </button>
            </div>
        </StudioActionBar>
      ) : null}
    </article>
  )
}
