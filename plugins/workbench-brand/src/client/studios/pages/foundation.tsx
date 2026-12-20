/**
 * F1 foundation studio pages: 人设账号卡 (persona), 产品中心 (product-hub)
 * and 产品定位 (position).
 *
 * These three pages are deliberately local-first and honest:
 * - every input is a real editable local form/draft; drafts are kept in
 *   memory only and clearly labelled as lost on refresh/close;
 * - host-provided references (personas/products/materials) are shown with
 *   IDs/versions, can be cancelled, and never create a second data source;
 * - no model, upload, knowledge-base write, product-library write, memory
 *   write or publish is performed. Missing execution/data connections are
 *   shown explicitly and never turned into invented results.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  MAX_POSITION_ENTRIES,
  MAX_SELLING_POINTS,
  PERSONA_FIELD_LABELS,
  PERSONA_LIMITS,
  POSITION_LIMITS,
  PRODUCT_LIMITS,
  acknowledgePositionVersion,
  acknowledgeProductVersion,
  clonePersonaForm,
  clonePositionForm,
  cloneProductForm,
  createPersonaForm,
  createPersonaState,
  createPositionForm,
  createPositionState,
  createProductForm,
  createProductState,
  detachPersonaToNew,
  detachPositionProductToManual,
  detachProductToNew,
  emptyPersonaForm,
  findReference,
  foundationSelectionScopeKey,
  isPositionMaterialSelected,
  nextFoundationId,
  personaChanges,
  personaEntryKey,
  positionChanges,
  positionEntryKey,
  productChanges,
  productEntryKey,
  referenceSummary,
  setPositionMaterialSelected,
  truncateText,
  validatePersona,
  validatePosition,
  validateProduct,
  withPersonaSource,
  withPositionProduct,
  withProductSource,
  type FieldChange,
  type PersonaForm,
  type PersonaFormErrors,
  type PersonaLocalState,
  type PositionEntry,
  type PositionForm,
  type PositionFormErrors,
  type PositionLocalState,
  type PositionSuggestion,
  type ProductForm,
  type ProductLocalState,
  type SellingPoint,
} from './foundation-model.ts'
import {
  readFoundationDraft,
  readFoundationProductChoice,
  rememberFoundationProductChoice,
  writeFoundationDraft,
} from './foundation-store.ts'
import { StudioFrame } from '../StudioFrame.tsx'
import { getStudioPage } from '../pages.ts'
import { readStudioConnection } from '../execution.ts'
import { studioScopeKey } from '../draftStore.ts'
import type { StudioActions, StudioContext, StudioPageProps, StudioReference } from '../types.ts'

export { clearFoundationDrafts } from './foundation-store.ts'

/* ------------------------------------------------------------------ */
/* Shared local UI helpers                                             */
/* ------------------------------------------------------------------ */

type FocusableRef = { readonly current: HTMLElement | null }

interface FoundationSessionProps {
  readonly scopeKey: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly injectStyle?: boolean
}

function focusNextFrame(ref: FocusableRef): void {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => ref.current?.focus())
  } else {
    ref.current?.focus()
  }
}

function useFoundationState<T>(
  scopeKey: string,
  createInitial: () => T,
): [T, (updater: (previous: T) => T) => T] {
  const [state, setState] = useState<T>(() => readFoundationDraft<T>(scopeKey) ?? createInitial())
  const stateRef = useRef(state)
  stateRef.current = state
  const update = useCallback(
    (updater: (previous: T) => T): T => {
      const next = updater(stateRef.current)
      stateRef.current = next
      writeFoundationDraft(scopeKey, next)
      setState(next)
      return next
    },
    [scopeKey],
  )
  return [state, update]
}

/** Focus the confirm button when a confirm panel opens; restore focus after it closes. */
function useConfirmFocus(open: boolean, confirmRef: FocusableRef, primaryRef: FocusableRef): () => void {
  const restoreRef = useRef(false)
  useEffect(() => {
    if (open) {
      restoreRef.current = false
      confirmRef.current?.focus()
    } else if (restoreRef.current) {
      restoreRef.current = false
      primaryRef.current?.focus()
    }
  }, [open, confirmRef, primaryRef])
  return useCallback(() => {
    restoreRef.current = true
  }, [])
}

function projectLabelFor(context?: StudioContext): string {
  const name = context?.projectName?.trim()
  if (name) return name
  if (context?.projectId) return '已关联项目'
  return '未选择项目'
}

function previewChangeText(value: string): string {
  const compact = value.replace(/\s+/g, ' ').trim()
  if (!compact) return '（空白）'
  return truncateText(compact, 96)
}

function ChangeList({
  changes,
  emptyText,
  compare = false,
}: {
  readonly changes: readonly FieldChange[]
  readonly emptyText: string
  readonly compare?: boolean
}) {
  if (changes.length === 0) {
    return (
      <p className="no996-studio__hint" data-foundation-changes-empty="">
        {emptyText}
      </p>
    )
  }
  if (compare) {
    return (
      <ul className="no996-studio__items" data-foundation-changes="">
        {changes.map((change) => (
          <li key={change.key} className="no996-studio__item" data-foundation-change={change.key}>
            <div className="no996-studio__itemHead">
              <span className="no996-studio__itemTitle">{change.label}</span>
            </div>
            <div className="no996-studio__compare">
              <div className="no996-studio__compareCol">
                <span>原值</span>
                <p className="no996-studio__compareText">{change.before || '（空白）'}</p>
              </div>
              <div className="no996-studio__compareCol">
                <span>新值</span>
                <p className="no996-studio__compareText">{change.after || '（空白）'}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul className="no996-studio__items" data-foundation-changes="">
      {changes.map((change) => (
        <li key={change.key} className="no996-studio__item" data-foundation-change={change.key}>
          <div className="no996-studio__itemHead">
            <span className="no996-studio__itemTitle">{change.label}</span>
          </div>
          <p className="no996-studio__hint">
            原：{previewChangeText(change.before)} → 新：{previewChangeText(change.after)}
          </p>
        </li>
      ))}
    </ul>
  )
}

function SaveConfirmPanel({
  changes,
  onConfirm,
  onCancel,
  confirmRef,
}: {
  readonly changes: readonly FieldChange[]
  readonly onConfirm: () => void
  readonly onCancel: () => void
  readonly confirmRef: RefObject<HTMLButtonElement>
}) {
  return (
    <div
      className="no996-studio__confirm"
      role="group"
      aria-label="确认保存本地草稿"
      data-foundation-confirm=""
    >
      <p>保存前确认将改变的字段（只更新本页内存草稿，刷新或关闭后丢失，不写入正式资料）：</p>
      <ChangeList changes={changes} emptyText="没有字段变化。" />
      <div className="no996-studio__confirmActions">
        <button
          ref={confirmRef}
          type="button"
          className="no996-studio__btn no996-studio__btn--primary no996-studio__btn--small"
          data-foundation-confirm-save=""
          onClick={onConfirm}
        >
          确认保存（仅内存）
        </button>
        <button
          type="button"
          className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
          data-foundation-confirm-cancel=""
          onClick={onCancel}
        >
          取消
        </button>
      </div>
    </div>
  )
}

function UnsavedChips({ version }: { readonly version: number }) {
  return (
    <span className="no996-studio__chips">
      <span className="no996-studio__chip no996-studio__chip--warn" data-foundation-unsaved="true">
        仅内存草稿
      </span>
      <span className="no996-studio__chip">刷新或关闭后丢失</span>
      <span className="no996-studio__chip" data-foundation-local-version={String(version)}>
        {version > 0 ? `本地 v${version}` : '尚未本地保存'}
      </span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* 人设账号卡 (15.01)                                                  */
/* ------------------------------------------------------------------ */

function PersonaSession({ scopeKey, context, actions, injectStyle = true }: FoundationSessionProps) {
  const page = getStudioPage('persona')
  const uid = useId()
  const [local, updateLocal] = useFoundationState<PersonaLocalState>(scopeKey, () =>
    createPersonaState(context),
  )
  const [errors, setErrors] = useState<PersonaFormErrors>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const primaryRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const selfRef = useRef<HTMLTextAreaElement>(null)
  const audienceRef = useRef<HTMLTextAreaElement>(null)
  const expressionRef = useRef<HTMLTextAreaElement>(null)
  const clearRefRef = useRef<HTMLButtonElement>(null)
  const detailsToggleRef = useRef<HTMLButtonElement>(null)
  const detailsPanelRef = useRef<HTMLDivElement>(null)
  const focusAfterSwitchRef = useRef(false)
  const markConfirmRestore = useConfirmFocus(confirmOpen, confirmRef, primaryRef)

  const personas = context?.personas ?? []
  const sourceId = local.sourceId
  const key = personaEntryKey(sourceId)
  const selectedRef = sourceId ? findReference(personas, sourceId) : null
  const refInvalid = sourceId !== '' && selectedRef === null
  const form = local.drafts[key] ?? createPersonaForm(selectedRef)
  const baseline = local.baselines[key] ?? clonePersonaForm(form)
  const version = local.versions[key] ?? 0
  const changes = personaChanges(baseline, form)
  const dirty = changes.length > 0
  const connection = readStudioConnection(context?.execution)
  const sameNameRefs = form.name.trim()
    ? personas.filter((ref) => ref.label.trim() === form.name.trim() && ref.id !== sourceId)
    : []
  const projectLabel = projectLabelFor(context)

  const summaryTitleId = `${uid}-summary`
  const pickLabelId = `${uid}-pick`
  const detailsPanelId = `${uid}-details`
  const nameId = `${uid}-name`
  const selfId = `${uid}-self`
  const audienceId = `${uid}-audience`
  const expressionId = `${uid}-expression`
  const taboosId = `${uid}-taboos`
  const casesId = `${uid}-cases`
  const sourcesId = `${uid}-sources`
  const memoryConfirmId = `${uid}-memory-confirm`

  useEffect(() => {
    if (!focusAfterSwitchRef.current) return
    focusAfterSwitchRef.current = false
    nameRef.current?.focus()
  }, [sourceId])

  const patchForm = (
    patch: Partial<PersonaForm>,
    clearError?: keyof PersonaFormErrors,
  ): void => {
    setFormAlert(null)
    if (clearError) setErrors((previous) => ({ ...previous, [clearError]: undefined }))
    setStatus(null)
    updateLocal((previous) => {
      const currentKey = personaEntryKey(previous.sourceId)
      const current =
        previous.drafts[currentKey] ?? createPersonaForm(findReference(personas, previous.sourceId))
      return {
        ...previous,
        drafts: { ...previous.drafts, [currentKey]: { ...current, ...patch } },
      }
    })
  }

  const selectPersona = (ref: StudioReference): void => {
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    if (sourceId === ref.id) {
      setStatus(`当前正在编辑引用「${ref.label}」。`)
      return
    }
    updateLocal((previous) => withPersonaSource(previous, ref.id, ref))
    setStatus(`已选择引用「${ref.label}」；改动只保存在本页内存草稿，不会改写原人设。`)
  }

  const chooseNewPersona = (): void => {
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    if (sourceId === '') {
      setStatus('当前已是新建本地草稿，未关联任何已有人设。')
      return
    }
    focusAfterSwitchRef.current = true
    updateLocal((previous) => withPersonaSource(previous, '', null))
    setStatus('已切换到新建本地人设；不会创建正式账号或第二条正式人设。')
  }

  const cancelPersonaRef = (): void => {
    if (sourceId === '') return
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    focusAfterSwitchRef.current = true
    updateLocal((previous) => detachPersonaToNew(previous, form))
    setStatus('已取消引用；当前内容保留为本地草稿，未改动原人设或正式资料。')
  }

  const discardChanges = (): void => {
    if (!dirty) {
      setStatus('当前没有未保存修改。')
      return
    }
    setErrors({})
    setFormAlert(null)
    setConfirmOpen(false)
    updateLocal((previous) => {
      const currentKey = personaEntryKey(previous.sourceId)
      const base =
        previous.baselines[currentKey] ??
        createPersonaForm(findReference(personas, previous.sourceId))
      return { ...previous, drafts: { ...previous.drafts, [currentKey]: clonePersonaForm(base) } }
    })
    setStatus('已放弃未保存修改，恢复上次本地草稿基线；未改动正式资料。')
    focusNextFrame(primaryRef)
  }

  const applySave = (): void => {
    if (refInvalid) {
      setFormAlert('原引用的人设当前不可用，请先取消引用（保留本地内容）再保存草稿。')
      focusNextFrame(clearRefRef)
      return
    }
    if (changes.length === 0 && version > 0) {
      setConfirmOpen(false)
      setStatus(`当前草稿没有新的修改；仍是本地 v${version}，刷新或关闭后丢失。`)
      return
    }
    const nextVersion = version + 1
    updateLocal((previous) => {
      const currentKey = personaEntryKey(previous.sourceId)
      const current = previous.drafts[currentKey] ?? form
      return {
        ...previous,
        baselines: { ...previous.baselines, [currentKey]: clonePersonaForm(current) },
        versions: { ...previous.versions, [currentKey]: (previous.versions[currentKey] ?? 0) + 1 },
      }
    })
    markConfirmRestore()
    setConfirmOpen(false)
    setErrors({})
    setFormAlert(null)
    setStatus(
      `已保存到本页内存草稿（本地 v${nextVersion}）；刷新或关闭后丢失，未写入正式资料、知识库或个人记忆。`,
    )
  }

  const cancelConfirm = (): void => {
    markConfirmRestore()
    setConfirmOpen(false)
    setStatus('已取消保存；当前修改仍保留在本页内存草稿中，刷新或关闭后仍会丢失。')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (confirmOpen) return
    setStatus(null)
    setFormAlert(null)
    const result = validatePersona(form)
    setErrors(result.errors)
    if (!result.ok) {
      const message = result.first ? result.errors[result.first] ?? '请检查必填字段。' : '请检查必填字段。'
      setFormAlert(message)
      if (result.first === 'name') nameRef.current?.focus()
      else if (result.first === 'self') selfRef.current?.focus()
      else if (result.first === 'audience') audienceRef.current?.focus()
      else if (result.first === 'expression') expressionRef.current?.focus()
      return
    }
    if (refInvalid) {
      setFormAlert('原引用的人设当前不可用，请先取消引用（保留本地内容）再保存草稿。')
      focusNextFrame(clearRefRef)
      return
    }
    if (changes.length > 0 && (sourceId !== '' || version > 0)) {
      setConfirmOpen(true)
      return
    }
    applySave()
  }

  const markMemorySuggestion = (): void => {
    if (!form.memoryConfirm) return
    patchForm({ memorySuggestion: true })
    setStatus('已在本页草稿标记为待确认记忆建议；未写入个人记忆，后续也不会自动写入，需再次明确确认。')
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (confirmOpen) {
      event.preventDefault()
      cancelConfirm()
      return
    }
    if (detailsOpen) {
      const target = event.target as Node | null
      const inside = Boolean(target && detailsPanelRef.current?.contains(target))
      if (inside || event.target === detailsToggleRef.current) {
        event.preventDefault()
        setDetailsOpen(false)
        detailsToggleRef.current?.focus()
      }
    }
  }

  return (
    <StudioFrame
      page={page}
      connection={connection}
      projectLabel={projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout" data-foundation-page="persona">
        <form
          className="no996-studio__card no996-studio__form"
          data-foundation-form="persona"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>人设账号卡</h2>
            <p>
              选已有身份或新建，填写「我是谁、写给谁、想怎么表达」。账号卡只记录内容表达资料，不是登录账号，不收集密码或验证码。
            </p>
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={pickLabelId}>
            <div className="no996-studio__labelRow">
              <span className="no996-studio__label" id={pickLabelId}>
                已有身份参考
                <span className="no996-studio__optional">选中后可编辑 · 可取消引用</span>
              </span>
              <button
                type="button"
                className="no996-studio__linkBtn"
                aria-pressed={sourceId === ''}
                data-foundation-new-persona=""
                onClick={chooseNewPersona}
              >
                新建本地人设
              </button>
            </div>
            {personas.length > 0 ? (
              <div className="no996-studio__items" data-foundation-persona-list="">
                {personas.map((ref) => {
                  const selected = sourceId === ref.id
                  return (
                    <button
                      key={ref.id}
                      type="button"
                      className="no996-studio__pageEntry"
                      aria-pressed={selected}
                      data-foundation-ref-item="persona"
                      data-ref-id={ref.id}
                      style={selected ? { borderColor: 'var(--st-accent)', background: 'var(--st-card-soft)' } : undefined}
                      onClick={() => selectPersona(ref)}
                    >
                      <span className="no996-studio__pageEntryText">
                        <span className="no996-studio__pageEntryTitle">
                          {ref.label}
                          {ref.version ? <span className="no996-studio__origin">{ref.version}</span> : null}
                        </span>
                        <span className="no996-studio__pageEntrySummary">
                          引用 ID：{ref.id}
                          {ref.hint ? ` · ${ref.hint}` : ''}
                        </span>
                      </span>
                      {selected ? <span className="no996-studio__entryBadge is-ready">当前</span> : null}
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="no996-studio__hint" data-foundation-ref-empty="persona">
                当前空间未提供可引用的人设资料，可直接新建并手写本地草稿；本页不会伪造已有人设。
              </p>
            )}
            {selectedRef ? (
              <div className="no996-studio__refChip" data-foundation-ref="persona">
                <span>已引用：{referenceSummary(selectedRef)}</span>
                <button
                  ref={!refInvalid ? clearRefRef : undefined}
                  type="button"
                  className="no996-studio__chipBtn"
                  data-foundation-clear-ref="persona"
                  onClick={cancelPersonaRef}
                >
                  取消引用
                </button>
              </div>
            ) : null}
            {refInvalid ? (
              <div
                className="no996-studio__state is-disconnected"
                role="alert"
                data-foundation-ref-invalid="persona"
              >
                <div>
                  <strong>原引用的人设已不可用</strong>
                  <p>
                    引用 ID：{sourceId} 在当前空间已找不到，可能已被移除或无权访问；已保留你的本地手写内容。
                  </p>
                  <div className="no996-studio__actions">
                    <button
                      ref={refInvalid ? clearRefRef : undefined}
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-clear-ref="persona-invalid"
                      onClick={cancelPersonaRef}
                    >
                      取消引用（保留本地内容）
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={nameId}>
              {PERSONA_FIELD_LABELS.name}
              <span className="no996-studio__req">必填</span>
            </label>
            <input
              ref={nameRef}
              id={nameId}
              className="no996-studio__input"
              type="text"
              data-foundation-field="name"
              value={form.name}
              maxLength={PERSONA_LIMITS.name}
              placeholder="用于本页区分不同人设，不是登录账号名"
              aria-required="true"
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? `${uid}-name-error ${uid}-name-hint` : `${uid}-name-hint`}
              onChange={(event) => patchForm({ name: event.target.value }, 'name')}
            />
            <p id={`${uid}-name-hint`} className="no996-studio__hint">
              编辑已有身份时会复用同一引用 ID；重名时按引用 ID 区分，不会自动创建第二条人设。
            </p>
            {errors.name ? (
              <p id={`${uid}-name-error`} className="no996-studio__fieldError">
                {errors.name}
              </p>
            ) : null}
            {sameNameRefs.length > 0 ? (
              <p className="no996-studio__hint" role="status" data-foundation-duplicate-name="">
                已有同名引用：{sameNameRefs.map((ref) => `ID ${ref.id}`).join('、')}
                。保存只会更新本页本地草稿，不会新建、覆盖或合并正式人设。
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={selfId}>
              {PERSONA_FIELD_LABELS.self}
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              ref={selfRef}
              id={selfId}
              className="no996-studio__textarea"
              data-foundation-field="self"
              value={form.self}
              rows={2}
              maxLength={PERSONA_LIMITS.self}
              placeholder="一句话说清你的身份、经历或角色，以及凭什么由你来说"
              aria-required="true"
              aria-invalid={errors.self ? 'true' : undefined}
              aria-describedby={errors.self ? `${uid}-self-error` : undefined}
              onChange={(event) => patchForm({ self: event.target.value }, 'self')}
            />
            {errors.self ? (
              <p id={`${uid}-self-error`} className="no996-studio__fieldError">
                {errors.self}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={audienceId}>
              {PERSONA_FIELD_LABELS.audience}
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              ref={audienceRef}
              id={audienceId}
              className="no996-studio__textarea"
              data-foundation-field="audience"
              value={form.audience}
              rows={2}
              maxLength={PERSONA_LIMITS.audience}
              placeholder="写给谁看：他们的处境、正在面对的问题"
              aria-required="true"
              aria-invalid={errors.audience ? 'true' : undefined}
              aria-describedby={errors.audience ? `${uid}-audience-error` : undefined}
              onChange={(event) => patchForm({ audience: event.target.value }, 'audience')}
            />
            {errors.audience ? (
              <p id={`${uid}-audience-error`} className="no996-studio__fieldError">
                {errors.audience}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={expressionId}>
              {PERSONA_FIELD_LABELS.expression}
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              ref={expressionRef}
              id={expressionId}
              className="no996-studio__textarea"
              data-foundation-field="expression"
              value={form.expression}
              rows={2}
              maxLength={PERSONA_LIMITS.expression}
              placeholder="口吻、节奏、表达边界，例如克制、具体、少用感叹号"
              aria-required="true"
              aria-invalid={errors.expression ? 'true' : undefined}
              aria-describedby={errors.expression ? `${uid}-expression-error` : undefined}
              onChange={(event) => patchForm({ expression: event.target.value }, 'expression')}
            />
            {errors.expression ? (
              <p id={`${uid}-expression-error`} className="no996-studio__fieldError">
                {errors.expression}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__secondary">
            <button
              ref={detailsToggleRef}
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={detailsOpen}
              aria-controls={detailsPanelId}
              data-foundation-disclosure="persona-details"
              onClick={() => setDetailsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>表达禁忌、案例和来源</span>
                <small>可选 · 按需展开；仅保存在本地草稿</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {detailsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              ref={detailsPanelRef}
              id={detailsPanelId}
              className="no996-studio__params"
              hidden={!detailsOpen}
              data-foundation-details="persona-details"
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={taboosId}>
                  {PERSONA_FIELD_LABELS.taboos}
                </label>
                <textarea
                  id={taboosId}
                  className="no996-studio__textarea"
                  data-foundation-field="taboos"
                  value={form.taboos}
                  rows={2}
                  maxLength={PERSONA_LIMITS.taboos}
                  placeholder="例如：不夸大功效、不使用绝对化承诺"
                  onChange={(event) => patchForm({ taboos: event.target.value })}
                />
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={casesId}>
                  {PERSONA_FIELD_LABELS.cases}
                </label>
                <textarea
                  id={casesId}
                  className="no996-studio__textarea"
                  data-foundation-field="cases"
                  value={form.cases}
                  rows={2}
                  maxLength={PERSONA_LIMITS.cases}
                  placeholder="可选：写下可参考的案例或代表表达"
                  onChange={(event) => patchForm({ cases: event.target.value })}
                />
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={sourcesId}>
                  {PERSONA_FIELD_LABELS.sources}
                </label>
                <textarea
                  id={sourcesId}
                  className="no996-studio__textarea"
                  data-foundation-field="sources"
                  value={form.sources}
                  rows={2}
                  maxLength={PERSONA_LIMITS.sources}
                  placeholder="可选：这些资料的来源说明，便于核对"
                  onChange={(event) => patchForm({ sources: event.target.value })}
                />
              </div>

              <div className="no996-studio__field" role="group" aria-label="个人记忆建议确认">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <input
                    id={memoryConfirmId}
                    type="checkbox"
                    data-foundation-field="memory-confirm"
                    checked={form.memoryConfirm}
                    onChange={(event) =>
                      patchForm({
                        memoryConfirm: event.target.checked,
                        memorySuggestion: event.target.checked ? form.memorySuggestion : false,
                      })
                    }
                  />
                  <label className="no996-studio__hint" htmlFor={memoryConfirmId}>
                    我明确确认：后续若接入记忆服务，可把这份人设作为待确认记忆建议，仍需再次确认，不会自动覆盖个人记忆。
                  </label>
                </div>
                <div className="no996-studio__actions">
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                    data-foundation-action="memory-suggestion"
                    disabled={!form.memoryConfirm}
                    onClick={markMemorySuggestion}
                  >
                    标记为待确认记忆建议（仅本地）
                  </button>
                  {form.memorySuggestion ? (
                    <span className="no996-studio__chip no996-studio__chip--warn" data-foundation-memory-mark="true">
                      待确认 · 未写入记忆
                    </span>
                  ) : null}
                </div>
                <p className="no996-studio__hint">
                  未勾选并点击前不会提出任何记忆建议；本页没有个人记忆写入接口，业务人设不会自动覆盖个人记忆。
                </p>
              </div>
              <p className="no996-studio__hint">
                按需整理表达文案需要内容创作能力；未连接 AI 执行时本页不会自动改写或生成内容，只保存你的手写输入。
              </p>
            </div>
          </div>

          <div className="no996-studio__actions" data-foundation-actions="persona">
            <button
              ref={primaryRef}
              type="submit"
              className="no996-studio__btn no996-studio__btn--primary"
              data-studio-primary=""
              data-foundation-action="save"
            >
              {sourceId !== '' || version > 0 ? '保存修改到本页草稿' : '保存本地草稿'}
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-foundation-action="discard"
              disabled={!dirty}
              onClick={discardChanges}
            >
              放弃未保存修改
            </button>
          </div>
          <p className="no996-studio__actionHint" data-foundation-action-hint="">
            保存只写入本页内存草稿，刷新或关闭后丢失；不会写入正式人设、知识库或个人记忆。
          </p>

          {confirmOpen ? (
            <SaveConfirmPanel
              changes={changes}
              confirmRef={confirmRef}
              onConfirm={applySave}
              onCancel={cancelConfirm}
            />
          ) : null}

          {formAlert ? (
            <p className="no996-studio__alert" role="alert" data-foundation-form-alert="">
              {formAlert}
            </p>
          ) : null}
          {status ? (
            <p className="no996-studio__statusLine" role="status" aria-live="polite" data-foundation-status="">
              {status}
            </p>
          ) : null}
          {!form.memoryConfirm ? null : (
            <p className="no996-studio__srOnly" aria-live="polite">
              已确认可将人设作为待确认记忆建议；不会自动写入个人记忆。
            </p>
          )}
        </form>

        <section
          className="no996-studio__card no996-studio__workspace"
          data-foundation-summary="persona"
          aria-labelledby={summaryTitleId}
        >
          <div className="no996-studio__workspaceHead">
            <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
              <h2 id={summaryTitleId}>人设草稿摘要</h2>
              <p>预览只反映你填写的内容；不会自动生成、补全或写入正式资料。</p>
            </div>
            <UnsavedChips version={version} />
          </div>

          <div
            className={`no996-studio__state ${connection.connected ? '' : 'is-disconnected'}`}
            data-foundation-ai-state={connection.connected ? 'connected' : 'disconnected'}
          >
            <span>
              {connection.connected
                ? '已连接 AI 执行适配器；本页不会自动生成、整理或改写人设内容，只保存本地输入。'
                : '未连接 AI 执行：本页不会自动生成、整理或改写人设内容。'}
            </span>
          </div>

          <ul className="no996-studio__items" data-foundation-summary-list="persona">
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">可撤销人设引用</span>
                {selectedRef ? (
                  <span className="no996-studio__origin is-execution">带版本引用</span>
                ) : refInvalid ? (
                  <span className="no996-studio__origin">引用失效</span>
                ) : (
                  <span className="no996-studio__origin">新建本地</span>
                )}
              </div>
              <p className="no996-studio__compareText">
                {selectedRef
                  ? referenceSummary(selectedRef)
                  : refInvalid
                    ? `原引用已失效：ID ${sourceId}`
                    : '当前为新建本地草稿，不关联已有人设；不会创建正式账号。'}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">{PERSONA_FIELD_LABELS.name}</span>
              </div>
              <p className="no996-studio__compareText">{form.name.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">{PERSONA_FIELD_LABELS.self}</span>
              </div>
              <p className="no996-studio__compareText">{form.self.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">{PERSONA_FIELD_LABELS.audience}</span>
              </div>
              <p className="no996-studio__compareText">{form.audience.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">{PERSONA_FIELD_LABELS.expression}</span>
              </div>
              <p className="no996-studio__compareText">{form.expression.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">其他补充</span>
              </div>
              <p className="no996-studio__compareText">
                {[
                  form.taboos.trim() ? PERSONA_FIELD_LABELS.taboos : '',
                  form.cases.trim() ? PERSONA_FIELD_LABELS.cases : '',
                  form.sources.trim() ? PERSONA_FIELD_LABELS.sources : '',
                ]
                  .filter(Boolean)
                  .join('、') || '未填写（按需展开）'}
                {form.memorySuggestion ? '；已标记待确认记忆建议（仅本地，未写入）' : ''}
              </p>
            </li>
          </ul>

          <div>
            <div className="no996-studio__versionsHead">
              <div className="no996-studio__versionsHeadText">
                <strong>保存前将改变的字段</strong>
                <span>对照上次本地草稿基线</span>
              </div>
            </div>
            <ChangeList changes={changes} emptyText="尚未修改，与当前本地基线一致。" compare />
          </div>
          <p className="no996-studio__hint">
            引用与版本只在本页内有效；未连接人设或知识库写入接口，不会写入正式人设库、知识库或个人记忆。
          </p>
        </section>
      </div>
    </StudioFrame>
  )
}

export function PersonaStudio(props: StudioPageProps) {
  const scopeKey = studioScopeKey('persona', props.context)
  return (
    <PersonaSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

/* ------------------------------------------------------------------ */
/* 产品中心 (15.02)                                                     */
/* ------------------------------------------------------------------ */

function ProductHubSession({ scopeKey, context, actions, injectStyle = true }: FoundationSessionProps) {
  const page = getStudioPage('product-hub')
  const uid = useId()
  const selectionScopeKey = foundationSelectionScopeKey(context)
  const [local, updateLocal] = useFoundationState<ProductLocalState>(scopeKey, () =>
    createProductState(context, readFoundationProductChoice(selectionScopeKey)),
  )
  const [errors, setErrors] = useState<{ name?: string }>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [query, setQuery] = useState('')

  const primaryRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const clearRefRef = useRef<HTMLButtonElement>(null)
  const ackRef = useRef<HTMLButtonElement>(null)
  const addPointRef = useRef<HTMLButtonElement>(null)
  const detailsToggleRef = useRef<HTMLButtonElement>(null)
  const detailsPanelRef = useRef<HTMLDivElement>(null)
  const focusAfterSwitchRef = useRef(false)
  const markConfirmRestore = useConfirmFocus(confirmOpen, confirmRef, primaryRef)

  const products = context?.products ?? []
  const materials = context?.materials ?? []
  const sourceId = local.sourceId
  const key = productEntryKey(sourceId)
  const selectedRef = sourceId ? findReference(products, sourceId) : null
  const refInvalid = sourceId !== '' && selectedRef === null
  const form = local.drafts[key] ?? createProductForm(selectedRef, context)
  const baseline = local.baselines[key] ?? cloneProductForm(form)
  const version = local.versions[key] ?? 0
  const changes = productChanges(baseline, form)
  const dirty = changes.length > 0
  const connection = readStudioConnection(context?.execution)
  const recordedVersion = sourceId ? local.refVersions[sourceId] ?? '' : ''
  const currentVersion = selectedRef ? selectedRef.version ?? '' : ''
  const versionConflict = selectedRef !== null && recordedVersion !== currentVersion
  const sameNameRefs = form.name.trim()
    ? products.filter((ref) => ref.label.trim() === form.name.trim() && ref.id !== sourceId)
    : []
  const invalidMaterialIds = form.materialRefIds.filter(
    (id) => !materials.some((material) => material.id === id),
  )
  const normalizedQuery = query.trim().toLowerCase()
  const filteredProducts = normalizedQuery
    ? products.filter((ref) =>
        [ref.id, ref.label, ref.version ?? '', ref.hint ?? '']
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery),
      )
    : products
  const projectLabel = projectLabelFor(context)

  const summaryTitleId = `${uid}-summary`
  const searchId = `${uid}-search`
  const listLabelId = `${uid}-list-label`
  const detailsPanelId = `${uid}-details`
  const nameId = `${uid}-name`
  const pointsLabelId = `${uid}-points`
  const materialsLabelId = `${uid}-materials`
  const specsId = `${uid}-specs`
  const priceId = `${uid}-price`
  const certificatesId = `${uid}-certificates`
  const masterDocId = `${uid}-master-doc`

  useEffect(() => {
    if (!focusAfterSwitchRef.current) return
    focusAfterSwitchRef.current = false
    nameRef.current?.focus()
  }, [sourceId])

  const mutateProduct = (
    mutator: (current: ProductForm) => ProductForm,
    clearError?: 'name',
  ): void => {
    setFormAlert(null)
    if (clearError) setErrors((previous) => ({ ...previous, [clearError]: undefined }))
    setStatus(null)
    updateLocal((previous) => {
      const currentKey = productEntryKey(previous.sourceId)
      const current =
        previous.drafts[currentKey] ?? createProductForm(findReference(products, previous.sourceId), context)
      return { ...previous, drafts: { ...previous.drafts, [currentKey]: mutator(current) } }
    })
  }

  const selectProduct = (ref: StudioReference): void => {
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    if (sourceId === ref.id) {
      setStatus(`当前正在编辑引用「${ref.label}」。`)
      return
    }
    updateLocal((previous) => withProductSource(previous, ref.id, ref, context))
    rememberFoundationProductChoice(selectionScopeKey, ref.id)
    setStatus(`已引用产品「${ref.label}」；修改只保存在本页内存草稿，不会改写知识库母文档。`)
  }

  const chooseNewProduct = (): void => {
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    if (sourceId === '') {
      setStatus('当前已是新建本地草稿，未关联任何已有产品。')
      return
    }
    focusAfterSwitchRef.current = true
    updateLocal((previous) => withProductSource(previous, '', null, context))
    rememberFoundationProductChoice(selectionScopeKey, '')
    setStatus('已切换到新建本地草稿；不会在知识库或产品库创建第二条产品。')
  }

  const cancelProductRef = (): void => {
    if (sourceId === '') return
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    focusAfterSwitchRef.current = true
    updateLocal((previous) => detachProductToNew(previous, form, context))
    rememberFoundationProductChoice(selectionScopeKey, '')
    setStatus('已取消产品引用；当前内容保留为本地草稿，未改动原产品或知识库母文档。')
  }

  const acknowledgeVersion = (): void => {
    if (!selectedRef || !versionConflict) return
    const nextVersion = selectedRef.version ?? ''
    updateLocal((previous) => acknowledgeProductVersion(previous, selectedRef.id, nextVersion))
    setFormAlert(null)
    setStatus(`已按当前版本「${nextVersion || '未提供'}」继续使用本地草稿；未合并或改写知识库母文档。`)
  }

  const updatePoint = (id: string, patch: Partial<SellingPoint>): void => {
    mutateProduct((current) => ({
      ...current,
      sellingPoints: current.sellingPoints.map((point) =>
        point.id === id ? { ...point, ...patch } : point,
      ),
    }))
  }

  const addSellingPoint = (): void => {
    if (form.sellingPoints.length >= MAX_SELLING_POINTS) {
      setStatus(`最多保留 ${MAX_SELLING_POINTS} 条卖点，请先合并或移除不用的条目。`)
      return
    }
    const id = nextFoundationId('point')
    mutateProduct((current) =>
      current.sellingPoints.length >= MAX_SELLING_POINTS
        ? current
        : {
            ...current,
            sellingPoints: [...current.sellingPoints, { id, text: '', evidence: '' }],
          },
    )
    setStatus('已添加一条空白卖点（仅本地草稿，未写入产品库）。')
  }

  const removeSellingPoint = (id: string): void => {
    mutateProduct((current) => ({
      ...current,
      sellingPoints: current.sellingPoints.filter((point) => point.id !== id),
    }))
    setStatus('已移除一条卖点（仅本地草稿，未改动产品库）。')
    focusNextFrame(addPointRef)
  }

  const toggleMaterial = (materialId: string): void => {
    const wasSelected = form.materialRefIds.includes(materialId)
    mutateProduct((current) => {
      const selected = current.materialRefIds.includes(materialId)
      return {
        ...current,
        materialRefIds: selected
          ? current.materialRefIds.filter((id) => id !== materialId)
          : [...current.materialRefIds, materialId],
      }
    })
    setStatus(wasSelected ? '已取消引用该素材（仅本地草稿）。' : '已重新引用该素材（仅名称引用，无缩略图）。')
  }

  const removeInvalidMaterials = (): void => {
    mutateProduct((current) => ({
      ...current,
      materialRefIds: current.materialRefIds.filter((id) =>
        materials.some((material) => material.id === id),
      ),
    }))
    setStatus('已移除失效的素材引用（仅本地草稿）。')
  }

  const discardChanges = (): void => {
    if (!dirty) {
      setStatus('当前没有未保存修改。')
      return
    }
    setErrors({})
    setFormAlert(null)
    setConfirmOpen(false)
    updateLocal((previous) => {
      const currentKey = productEntryKey(previous.sourceId)
      const base =
        previous.baselines[currentKey] ??
        createProductForm(findReference(products, previous.sourceId), context)
      return { ...previous, drafts: { ...previous.drafts, [currentKey]: cloneProductForm(base) } }
    })
    setStatus('已放弃未保存修改，恢复上次本地草稿基线；未改动产品库或知识库。')
    focusNextFrame(primaryRef)
  }

  const applySave = (): void => {
    if (refInvalid) {
      setFormAlert('引用的产品已不可用，请先取消引用（保留本地内容）再保存草稿。')
      focusNextFrame(clearRefRef)
      return
    }
    if (versionConflict) {
      setFormAlert('产品引用版本已变化，请先确认按当前版本继续，再保存本地草稿。')
      focusNextFrame(ackRef)
      return
    }
    if (changes.length === 0 && version > 0) {
      setConfirmOpen(false)
      setStatus(`当前草稿没有新的修改；仍是本地 v${version}，刷新或关闭后丢失。`)
      return
    }
    const nextVersion = version + 1
    updateLocal((previous) => {
      const currentKey = productEntryKey(previous.sourceId)
      const current = previous.drafts[currentKey] ?? form
      return {
        ...previous,
        baselines: { ...previous.baselines, [currentKey]: cloneProductForm(current) },
        versions: { ...previous.versions, [currentKey]: (previous.versions[currentKey] ?? 0) + 1 },
      }
    })
    markConfirmRestore()
    setConfirmOpen(false)
    setErrors({})
    setFormAlert(null)
    setStatus(
      `已保存到本页内存草稿（本地 v${nextVersion}）；刷新或关闭后丢失，未写入知识库母文档或产品库。`,
    )
  }

  const cancelConfirm = (): void => {
    markConfirmRestore()
    setConfirmOpen(false)
    setStatus('已取消保存；当前修改仍保留在本页内存草稿中，刷新或关闭后仍会丢失。')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (confirmOpen) return
    setStatus(null)
    setFormAlert(null)
    const validation = validateProduct(form)
    if (!validation.ok) {
      const message = validation.error ?? '请检查必填字段。'
      setErrors({ name: message })
      setFormAlert(message)
      nameRef.current?.focus()
      return
    }
    setErrors({})
    if (refInvalid) {
      setFormAlert('引用的产品已不可用，请先取消引用（保留本地内容）再保存草稿。')
      focusNextFrame(clearRefRef)
      return
    }
    if (versionConflict) {
      setFormAlert('产品引用版本已变化，请先确认按当前版本继续，再保存本地草稿。')
      focusNextFrame(ackRef)
      return
    }
    if (changes.length > 0 && (sourceId !== '' || version > 0)) {
      setConfirmOpen(true)
      return
    }
    applySave()
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (confirmOpen) {
      event.preventDefault()
      cancelConfirm()
      return
    }
    if (detailsOpen) {
      const target = event.target as Node | null
      const inside = Boolean(target && detailsPanelRef.current?.contains(target))
      if (inside || event.target === detailsToggleRef.current) {
        event.preventDefault()
        setDetailsOpen(false)
        detailsToggleRef.current?.focus()
      }
    }
  }

  const filledPoints = form.sellingPoints.filter((point) => point.text.trim())
  const evidencedPoints = filledPoints.filter((point) => point.evidence.trim())
  const navToPositionAvailable = Boolean(actions?.onSelectPage && selectedRef)

  return (
    <StudioFrame
      page={page}
      connection={connection}
      projectLabel={projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout" data-foundation-page="product-hub">
        <form
          className="no996-studio__card no996-studio__form"
          data-foundation-form="product-hub"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>产品中心</h2>
            <p>
              搜索已有产品、选择资料或新建本地草稿。产品母资料仍由知识库持有；缺少的事实保持空白，不自动编造销量、价格或证书。
            </p>
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={searchId}>
              搜索已有产品
            </label>
            <input
              id={searchId}
              className="no996-studio__input"
              type="search"
              data-foundation-field="product-search"
              value={query}
              placeholder="按名称、引用 ID、版本或说明筛选当前空间的产品"
              onChange={(event) => setQuery(event.target.value)}
            />
            <p className="no996-studio__hint">
              只筛选当前空间提供的产品引用，不会联网、检索知识库或创建产品库。
            </p>
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={listLabelId}>
            <div className="no996-studio__labelRow">
              <span className="no996-studio__label" id={listLabelId}>
                已有产品引用
                <span className="no996-studio__optional">按引用 ID 区分 · 可取消引用</span>
              </span>
              <button
                type="button"
                className="no996-studio__linkBtn"
                aria-pressed={sourceId === ''}
                data-foundation-new-product=""
                onClick={chooseNewProduct}
              >
                新建本地草稿
              </button>
            </div>
            {products.length === 0 ? (
              <p className="no996-studio__hint" data-foundation-ref-empty="product">
                当前空间未提供可引用的产品资料，可直接新建本地草稿；本页不会伪造产品，也不会写入产品库。
              </p>
            ) : filteredProducts.length === 0 ? (
              <div className="no996-studio__empty" data-foundation-search-empty="">
                <strong>没有匹配的产品引用</strong>
                <p>当前空间共有 {products.length} 个产品引用，请调整搜索词，或新建本地草稿。</p>
              </div>
            ) : (
              <ul className="no996-studio__items" data-foundation-product-list="">
                {filteredProducts.map((ref) => {
                  const selected = sourceId === ref.id
                  return (
                    <li key={ref.id}>
                      <button
                        type="button"
                        className="no996-studio__pageEntry"
                        aria-pressed={selected}
                        data-foundation-product-pick={ref.id}
                        style={{
                          width: '100%',
                          ...(selected
                            ? { borderColor: 'var(--st-accent)', background: 'var(--st-card-soft)' }
                            : {}),
                        }}
                        onClick={() => selectProduct(ref)}
                      >
                        <span className="no996-studio__pageEntryText">
                          <span className="no996-studio__pageEntryTitle">
                            {ref.label}
                            {ref.version ? <span className="no996-studio__origin">{ref.version}</span> : null}
                          </span>
                          <span className="no996-studio__pageEntrySummary">
                            引用 ID：{ref.id}
                            {ref.hint ? ` · ${ref.hint}` : ''}
                          </span>
                        </span>
                        {selected ? <span className="no996-studio__entryBadge is-ready">当前</span> : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {selectedRef ? (
              <div className="no996-studio__refChip" data-foundation-ref="product">
                <span>
                  已引用：{referenceSummary(selectedRef)}
                  {selectedRef.hint ? ` · ${selectedRef.hint}` : ''}
                </span>
                <button
                  ref={!refInvalid ? clearRefRef : undefined}
                  type="button"
                  className="no996-studio__chipBtn"
                  data-foundation-clear-ref="product"
                  onClick={cancelProductRef}
                >
                  取消引用
                </button>
              </div>
            ) : null}
            {refInvalid ? (
              <div
                className="no996-studio__state is-disconnected"
                role="alert"
                data-foundation-ref-invalid="product"
              >
                <div>
                  <strong>引用的产品已不可用</strong>
                  <p>
                    原产品引用（ID：{sourceId}）在当前空间已找不到，可能已被删除或无权访问；你的本地手写内容已保留。
                  </p>
                  <div className="no996-studio__actions">
                    <button
                      ref={refInvalid ? clearRefRef : undefined}
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-clear-ref="product-invalid"
                      onClick={cancelProductRef}
                    >
                      取消引用（保留本地内容）
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            {versionConflict && selectedRef ? (
              <div
                className="no996-studio__state is-disconnected"
                role="alert"
                data-foundation-version-conflict="product"
              >
                <div>
                  <strong>引用版本已变化</strong>
                  <p>
                    本地草稿基于版本「{recordedVersion || '未提供'}」，当前空间提供的版本为「
                    {currentVersion || '未提供'}」。本页不会自动合并或覆盖；请确认按当前版本继续使用本地草稿。
                  </p>
                  <div className="no996-studio__actions">
                    <button
                      ref={ackRef}
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-ack-version=""
                      onClick={acknowledgeVersion}
                    >
                      按当前版本继续（保留本地草稿，仅本地）
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={nameId}>
              产品名称
              <span className="no996-studio__req">必填</span>
            </label>
            <input
              ref={nameRef}
              id={nameId}
              className="no996-studio__input"
              type="text"
              data-foundation-field="name"
              value={form.name}
              maxLength={PRODUCT_LIMITS.name}
              placeholder="来自引用标签或手写；缺少的事实保持空白"
              aria-required="true"
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? `${uid}-name-error ${uid}-name-hint` : `${uid}-name-hint`}
              onChange={(event) => mutateProduct((current) => ({ ...current, name: event.target.value }), 'name')}
            />
            <p id={`${uid}-name-hint`} className="no996-studio__hint">
              两个同名产品按引用 ID 与版本区分；保存只更新本页草稿，不会新建或合并产品。
            </p>
            {errors.name ? (
              <p id={`${uid}-name-error`} className="no996-studio__fieldError">
                {errors.name}
              </p>
            ) : null}
            {sameNameRefs.length > 0 ? (
              <p className="no996-studio__hint" role="status" data-foundation-duplicate-name="">
                当前空间已有同名产品引用：{sameNameRefs.map((ref) => `ID ${ref.id}`).join('、')}
                。引用按 ID 与版本区分，保存不会新建、合并或覆盖其它产品。
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={pointsLabelId}>
            <div className="no996-studio__labelRow">
              <span className="no996-studio__label" id={pointsLabelId}>
                卖点与依据
                <span className="no996-studio__optional">有依据才作为真实卖点</span>
              </span>
              <button
                ref={addPointRef}
                type="button"
                className="no996-studio__linkBtn"
                data-foundation-add="selling-point"
                disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
                onClick={addSellingPoint}
              >
                添加卖点
              </button>
            </div>
            {form.sellingPoints.length === 0 ? (
              <div className="no996-studio__empty" data-foundation-empty="selling-points">
                <strong>尚未填写卖点和依据</strong>
                <p>
                  未连接产品资料库或字段提取能力，缺少的事实保持空白；本页不会自动编造卖点、销量、价格或评价。
                </p>
              </div>
            ) : (
              <ul className="no996-studio__items" data-foundation-selling-points="">
                {form.sellingPoints.map((point, index) => {
                  const hasEvidence = point.evidence.trim().length > 0
                  const textId = `${uid}-point-text-${point.id}`
                  const evidenceId = `${uid}-point-evidence-${point.id}`
                  return (
                    <li key={point.id} className="no996-studio__item" data-foundation-row="selling-point">
                      <div className="no996-studio__itemHead">
                        <span className="no996-studio__itemTitle">
                          卖点 {index + 1}
                          {hasEvidence ? (
                            <span className="no996-studio__origin is-execution" data-foundation-badge="evidenced">
                              有依据
                            </span>
                          ) : (
                            <span className="no996-studio__origin" data-foundation-badge="missing-evidence">
                              缺依据
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                          data-foundation-remove={point.id}
                          aria-label={`移除卖点 ${index + 1}`}
                          onClick={() => removeSellingPoint(point.id)}
                        >
                          移除
                        </button>
                      </div>
                      <label className="no996-studio__hint" htmlFor={textId}>
                        卖点内容
                      </label>
                      <textarea
                        id={textId}
                        className="no996-studio__textarea"
                        data-foundation-field="selling-point-text"
                        rows={2}
                        maxLength={PRODUCT_LIMITS.sellingPointText}
                        value={point.text}
                        placeholder="只写你确认过的产品事实或用户利益点"
                        onChange={(event) => updatePoint(point.id, { text: event.target.value })}
                      />
                      <label className="no996-studio__hint" htmlFor={evidenceId}>
                        依据 / 来源
                      </label>
                      <input
                        id={evidenceId}
                        className="no996-studio__input"
                        type="text"
                        data-foundation-field="selling-point-evidence"
                        maxLength={PRODUCT_LIMITS.sellingPointEvidence}
                        value={point.evidence}
                        placeholder="例如：官方参数、检测报告或可核对的用户反馈"
                        onChange={(event) => updatePoint(point.id, { evidence: event.target.value })}
                      />
                      {!hasEvidence && point.text.trim() ? (
                        <p className="no996-studio__hint" data-foundation-source-warning="">
                          未填写依据：仅作为本地草稿，不会当作真实卖点，也不会写入知识库。
                        </p>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={materialsLabelId}>
            <span className="no996-studio__label" id={materialsLabelId}>
              素材缩略图
              <span className="no996-studio__optional">仅当前空间引用 · 可取消</span>
            </span>
            <p className="no996-studio__hint">
              未连接素材库与上传接口：不显示假缩略图、不接受上传，只列出可引用的素材名称与引用 ID。
            </p>
            {materials.length === 0 ? (
              <div className="no996-studio__empty" data-foundation-empty="materials">
                <strong>暂无可用素材缩略图</strong>
                <p>当前空间未提供素材引用；本页不会伪造图片、缩略图或上传结果。</p>
              </div>
            ) : (
              <ul className="no996-studio__items" data-foundation-materials="">
                {materials.map((material) => {
                  const selected = form.materialRefIds.includes(material.id)
                  return (
                    <li key={material.id} className="no996-studio__item" data-foundation-material={material.id}>
                      <div className="no996-studio__itemHead">
                        <span className="no996-studio__itemTitle">
                          {material.label}
                          {material.version ? (
                            <span className="no996-studio__origin">{material.version}</span>
                          ) : null}
                          {!selected ? <span className="no996-studio__origin">已取消引用</span> : null}
                        </span>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-foundation-material-toggle={material.id}
                          data-selected={selected ? 'true' : 'false'}
                          aria-pressed={selected}
                          onClick={() => toggleMaterial(material.id)}
                        >
                          {selected ? '取消引用' : '重新引用'}
                        </button>
                      </div>
                      <p className="no996-studio__hint">
                        引用 ID：{material.id}
                        {material.hint ? ` · ${material.hint}` : ''} · 仅名称引用，无缩略图
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
            {invalidMaterialIds.length > 0 ? (
              <div className="no996-studio__state is-disconnected" role="status" data-foundation-material-invalid="">
                <div>
                  <span>部分素材引用已失效（ID：{invalidMaterialIds.join('、')}），当前空间不再提供。</span>
                  <div className="no996-studio__actions">
                    <button
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-remove-invalid-materials=""
                      onClick={removeInvalidMaterials}
                    >
                      移除失效引用
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="no996-studio__secondary">
            <button
              ref={detailsToggleRef}
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={detailsOpen}
              aria-controls={detailsPanelId}
              data-foundation-disclosure="product-details"
              onClick={() => setDetailsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>规格、价格、证书与知识库引用</span>
                <small>可选 · 缺少的事实保持空白；按需展开</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {detailsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              ref={detailsPanelRef}
              id={detailsPanelId}
              className="no996-studio__params"
              hidden={!detailsOpen}
              data-foundation-details="product-details"
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={specsId}>
                  规格
                </label>
                <textarea
                  id={specsId}
                  className="no996-studio__textarea"
                  data-foundation-field="specs"
                  rows={2}
                  maxLength={PRODUCT_LIMITS.specs}
                  value={form.specs}
                  placeholder="没有确认过的规格请留空，不要补写"
                  onChange={(event) => mutateProduct((current) => ({ ...current, specs: event.target.value }))}
                />
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={priceId}>
                  价格口径
                </label>
                <input
                  id={priceId}
                  className="no996-studio__input"
                  type="text"
                  data-foundation-field="price"
                  maxLength={PRODUCT_LIMITS.price}
                  value={form.price}
                  placeholder="没有确认过的价格或口径请留空"
                  onChange={(event) => mutateProduct((current) => ({ ...current, price: event.target.value }))}
                />
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={certificatesId}>
                  证书 / 资质
                </label>
                <textarea
                  id={certificatesId}
                  className="no996-studio__textarea"
                  data-foundation-field="certificates"
                  rows={2}
                  maxLength={PRODUCT_LIMITS.certificates}
                  value={form.certificates}
                  placeholder="没有可核对的证书请留空，不编造编号"
                  onChange={(event) =>
                    mutateProduct((current) => ({ ...current, certificates: event.target.value }))
                  }
                />
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={masterDocId}>
                  知识库母文档引用
                  <span className="no996-studio__optional">手写，仅本地记录</span>
                </label>
                <input
                  id={masterDocId}
                  className="no996-studio__input"
                  type="text"
                  data-foundation-field="master-doc-ref"
                  maxLength={PRODUCT_LIMITS.masterDocRef}
                  value={form.masterDocRef}
                  placeholder="记录你在知识库看到的文档标题或 ID；本页不会自动检索或写入"
                  onChange={(event) =>
                    mutateProduct((current) => ({ ...current, masterDocRef: event.target.value }))
                  }
                />
                <p className="no996-studio__hint">
                  未连接知识库：这里只记录你手写的引用文本，不校验、不创建、不更新母文档，也不自建产品库。
                </p>
              </div>
              <p className="no996-studio__hint">
                产品策划字段提取需要内容创作/产品策划能力；未连接 AI 执行时不会自动提取或填充字段，请对照来源手写确认。
              </p>
            </div>
          </div>

          <div className="no996-studio__actions" data-foundation-actions="product-hub">
            <button
              ref={primaryRef}
              type="submit"
              className="no996-studio__btn no996-studio__btn--primary"
              data-studio-primary=""
              data-foundation-action="save"
            >
              {sourceId !== '' || version > 0 ? '保存修改到本页草稿' : '保存本地草稿'}
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-foundation-action="discard"
              disabled={!dirty}
              onClick={discardChanges}
            >
              放弃未保存修改
            </button>
          </div>
          <p className="no996-studio__actionHint" data-foundation-action-hint="">
            保存只写入本页内存草稿，刷新或关闭后丢失；没有写入接口，不会更新知识库母文档或创建产品库记录。
          </p>

          {confirmOpen ? (
            <SaveConfirmPanel
              changes={changes}
              confirmRef={confirmRef}
              onConfirm={applySave}
              onCancel={cancelConfirm}
            />
          ) : null}

          {formAlert ? (
            <p className="no996-studio__alert" role="alert" data-foundation-form-alert="">
              {formAlert}
            </p>
          ) : null}
          {status ? (
            <p className="no996-studio__statusLine" role="status" aria-live="polite" data-foundation-status="">
              {status}
            </p>
          ) : null}
        </form>

        <section
          className="no996-studio__card no996-studio__workspace"
          data-foundation-summary="product-hub"
          aria-labelledby={summaryTitleId}
        >
          <div className="no996-studio__workspaceHead">
            <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
              <h2 id={summaryTitleId}>产品草稿摘要</h2>
              <p>预览只反映你填写的内容；不会自动补全、编造或写入产品库。</p>
            </div>
            <UnsavedChips version={version} />
          </div>

          <div
            className={`no996-studio__state ${connection.connected ? '' : 'is-disconnected'}`}
            data-foundation-ai-state={connection.connected ? 'connected' : 'disconnected'}
          >
            <span>
              {connection.connected
                ? '已连接 AI 执行适配器；本页不提交字段提取请求，不会自动更新产品或知识库。'
                : '未连接 AI 执行：不会自动提取字段、生成卖点或分析产品，请手写并对照来源确认。'}
            </span>
          </div>
          <div className="no996-studio__state is-disconnected" data-foundation-write-state="unavailable">
            <span>
              未连接产品/知识库写入接口：当前空间提供 {products.length} 个产品引用、{materials.length}{' '}
              个素材引用；没有写入接口时仅允许预览和保存本地草稿，不自建产品库。
            </span>
          </div>

          <ul className="no996-studio__items" data-foundation-summary-list="product-hub">
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">带版本产品引用</span>
                {selectedRef ? (
                  <span className="no996-studio__origin is-execution">可撤销引用</span>
                ) : refInvalid ? (
                  <span className="no996-studio__origin">引用失效</span>
                ) : (
                  <span className="no996-studio__origin">新建本地</span>
                )}
              </div>
              <p className="no996-studio__compareText">
                {selectedRef
                  ? referenceSummary(selectedRef)
                  : refInvalid
                    ? `原引用已失效：ID ${sourceId}`
                    : '当前为新建本地草稿，不关联已有产品；不会在知识库创建第二条产品。'}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">产品名称</span>
              </div>
              <p className="no996-studio__compareText">{form.name.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">卖点与依据</span>
              </div>
              <p className="no996-studio__compareText">
                {filledPoints.length === 0
                  ? '尚未填写卖点（缺少的事实保持空白）'
                  : `已填写 ${filledPoints.length} 条卖点，其中 ${evidencedPoints.length} 条写明依据，${
                      filledPoints.length - evidencedPoints.length
                    } 条缺依据。`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">规格 / 价格 / 证书</span>
              </div>
              <p className="no996-studio__compareText">
                {[
                  form.specs.trim() ? '规格已填写' : '规格空白',
                  form.price.trim() ? '价格口径已填写' : '价格空白',
                  form.certificates.trim() ? '证书已填写' : '证书空白',
                ].join(' · ')}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">知识库母文档引用</span>
              </div>
              <p className="no996-studio__compareText">
                {form.masterDocRef.trim() || '未填写（不自动检索，不新建产品库）'}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">素材引用</span>
              </div>
              <p className="no996-studio__compareText">
                {materials.length === 0
                  ? '暂无可用素材引用（无缩略图）'
                  : `可引用 ${materials.length} 个素材，当前已引用 ${
                      materials.filter((material) => form.materialRefIds.includes(material.id)).length
                    } 个（仅名称，无缩略图）`}
                {invalidMaterialIds.length > 0 ? `；另有 ${invalidMaterialIds.length} 个失效引用` : ''}
              </p>
            </li>
          </ul>

          <div>
            <div className="no996-studio__versionsHead">
              <div className="no996-studio__versionsHeadText">
                <strong>保存前将改变的字段</strong>
                <span>对照上次本地草稿基线</span>
              </div>
            </div>
            <ChangeList changes={changes} emptyText="尚未修改，与当前本地基线一致。" compare />
          </div>

          {navToPositionAvailable && selectedRef ? (
            <div className="no996-studio__actions">
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                data-foundation-nav="position"
                onClick={() => {
                  rememberFoundationProductChoice(selectionScopeKey, selectedRef.id)
                  actions?.onSelectPage?.('position')
                }}
              >
                带着当前产品引用去产品定位
              </button>
              <span className="no996-studio__hint">只传递当前本地引用选择，不新建或改写产品。</span>
            </div>
          ) : null}

          <p className="no996-studio__hint">
            引用与版本只在本页内有效；未连接产品写入接口，不会写入知识库母文档、产品库、个人记忆或发布渠道。
          </p>
        </section>
      </div>
    </StudioFrame>
  )
}

export function ProductHubStudio(props: StudioPageProps) {
  const scopeKey = studioScopeKey('product-hub', props.context)
  return (
    <ProductHubSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

/* ------------------------------------------------------------------ */
/* 产品定位 (15.07)                                                     */
/* ------------------------------------------------------------------ */

type PositionListKind = 'facts' | 'assumptions' | 'suggestions' | 'competitors'

interface PositionSectionConfig {
  readonly title: string
  readonly hint: string
  readonly textLabel: string
  readonly textPlaceholder: string
  readonly sourceLabel: string
  readonly sourcePlaceholder: string
  readonly emptyTitle: string
  readonly emptyText: string
  readonly addLabel: string
}

const POSITION_SECTIONS: Record<PositionListKind, PositionSectionConfig> = {
  facts: {
    title: '有来源的事实',
    hint: '只有写明来源的内容才作为事实；未写来源会标记缺来源，不当作事实，也不自动抓取资料。',
    textLabel: '事实内容',
    textPlaceholder: '来自已确认的产品资料、检测报告或官方说明',
    sourceLabel: '来源',
    sourcePlaceholder: '例如：产品资料第几项、报告名称或文档引用 ID',
    emptyTitle: '尚未填写有来源的事实',
    emptyText: '未连接产品资料库或 AI 分析，不会自动生成事实；缺少的事实保持空白。',
    addLabel: '添加事实',
  },
  assumptions: {
    title: '受众假设',
    hint: '写明的人群或场景假设，未证实前只作为假设，不伪装成事实。',
    textLabel: '假设内容',
    textPlaceholder: '例如：目标人群可能更在意使用是否省心',
    sourceLabel: '依据 / 说明（可选）',
    sourcePlaceholder: '可选：观察、访谈或经验依据',
    emptyTitle: '尚未填写受众假设',
    emptyText: '把目标人群或场景的判断写在这里；不会被当作已证实事实。',
    addLabel: '添加假设',
  },
  suggestions: {
    title: '建议卖点',
    hint: '逐条编辑后可单独确认；确认只记录在本页草稿，不会写入知识库母文档。',
    textLabel: '建议卖点',
    textPlaceholder: '用户利益点或可作为标题/详情页依据的卖点',
    sourceLabel: '依据（可选）',
    sourcePlaceholder: '可选：对应的事实或假设',
    emptyTitle: '尚未填写建议卖点',
    emptyText: '未连接 AI 执行与产品写入接口，不会自动生成卖点；可手写并逐条本地确认。',
    addLabel: '添加建议',
  },
  competitors: {
    title: '竞争信息',
    hint: '竞争信息必须注明来源；没有来源时只作为待核实线索，不作为事实或卖点依据。',
    textLabel: '竞争信息',
    textPlaceholder: '例如：竞品的公开描述或对比观察',
    sourceLabel: '来源',
    sourcePlaceholder: '必须填写可核对来源；无法核对请留空',
    emptyTitle: '尚未填写竞争信息',
    emptyText: '无来源的竞争信息不会被当作事实；本页不会联网抓取或编造竞品数据。',
    addLabel: '添加竞争信息',
  },
}

function PositionSession({ scopeKey, context, actions, injectStyle = true }: FoundationSessionProps) {
  const page = getStudioPage('position')
  const uid = useId()
  const selectionScopeKey = foundationSelectionScopeKey(context)
  const [local, updateLocal] = useFoundationState<PositionLocalState>(scopeKey, () =>
    createPositionState(context, readFoundationProductChoice(selectionScopeKey)),
  )
  const [errors, setErrors] = useState<PositionFormErrors>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)

  const primaryRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const clearRefRef = useRef<HTMLButtonElement>(null)
  const ackRef = useRef<HTMLButtonElement>(null)
  const manualNameRef = useRef<HTMLInputElement>(null)
  const audienceRef = useRef<HTMLTextAreaElement>(null)
  const moreToggleRef = useRef<HTMLButtonElement>(null)
  const morePanelRef = useRef<HTMLDivElement>(null)
  const addRefs: Record<PositionListKind, RefObject<HTMLButtonElement>> = {
    facts: useRef<HTMLButtonElement>(null),
    assumptions: useRef<HTMLButtonElement>(null),
    suggestions: useRef<HTMLButtonElement>(null),
    competitors: useRef<HTMLButtonElement>(null),
  }
  const focusAfterSwitchRef = useRef(false)
  const markConfirmRestore = useConfirmFocus(confirmOpen, confirmRef, primaryRef)

  const products = context?.products ?? []
  const materials = context?.materials ?? []
  const productId = local.productId
  const key = positionEntryKey(productId)
  const selectedRef = productId ? findReference(products, productId) : null
  const refInvalid = productId !== '' && selectedRef === null
  const form = local.drafts[key] ?? createPositionForm()
  const baseline = local.baselines[key] ?? clonePositionForm(form)
  const version = local.versions[key] ?? 0
  const changes = positionChanges(baseline, form)
  const dirty = changes.length > 0
  const connection = readStudioConnection(context?.execution)
  const recordedVersion = productId ? local.refVersions[productId] ?? '' : ''
  const currentVersion = selectedRef ? selectedRef.version ?? '' : ''
  const versionConflict = selectedRef !== null && recordedVersion !== currentVersion
  const projectLabel = projectLabelFor(context)

  const summaryTitleId = `${uid}-summary`
  const productPickLabelId = `${uid}-product-pick`
  const materialsLabelId = `${uid}-materials`
  const manualNameId = `${uid}-manual-name`
  const audienceId = `${uid}-audience`
  const morePanelId = `${uid}-more`
  const constraintsId = `${uid}-constraints`
  const analyzeHintId = `${uid}-analyze-hint`

  useEffect(() => {
    if (!focusAfterSwitchRef.current) return
    focusAfterSwitchRef.current = false
    const target: FocusableRef = productId === '' ? manualNameRef : primaryRef
    target.current?.focus()
  }, [productId])

  const mutatePosition = (
    mutator: (current: PositionForm) => PositionForm,
    clearError?: keyof PositionFormErrors,
  ): void => {
    setFormAlert(null)
    if (clearError) setErrors((previous) => ({ ...previous, [clearError]: undefined }))
    setStatus(null)
    updateLocal((previous) => {
      const currentKey = positionEntryKey(previous.productId)
      const current = previous.drafts[currentKey] ?? createPositionForm()
      return { ...previous, drafts: { ...previous.drafts, [currentKey]: mutator(current) } }
    })
  }

  const selectPositionProduct = (ref: StudioReference): void => {
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    if (productId === ref.id) {
      setStatus(`当前正在处理引用「${ref.label}」。`)
      return
    }
    updateLocal((previous) => withPositionProduct(previous, ref.id, ref))
    rememberFoundationProductChoice(selectionScopeKey, ref.id)
    setStatus(`当前产品已切换为「${ref.label}」；各产品定位草稿互不混用，只保存在本页内存。`)
  }

  const cancelPositionProduct = (): void => {
    if (productId === '') return
    setErrors({})
    setFormAlert(null)
    setStatus(null)
    setConfirmOpen(false)
    focusAfterSwitchRef.current = true
    updateLocal((previous) => detachPositionProductToManual(previous, form, selectedRef))
    rememberFoundationProductChoice(selectionScopeKey, '')
    setStatus('已取消产品引用；当前内容保留为手写本地草稿，未改动产品或知识库母文档。')
  }

  const toggleMaterial = (materialId: string): void => {
    const selected = isPositionMaterialSelected(local, materialId)
    updateLocal((previous) => setPositionMaterialSelected(previous, materialId, !selected))
    setFormAlert(null)
    setStatus(
      selected
        ? '已取消引用该素材；本地定位草稿内容未变，未改动任何资料库。'
        : '已重新引用该素材（仅名称引用，未上传或读取文件）。',
    )
  }

  const acknowledgeVersion = (): void => {
    if (!selectedRef || !versionConflict) return
    const nextVersion = selectedRef.version ?? ''
    updateLocal((previous) => acknowledgePositionVersion(previous, selectedRef.id, nextVersion))
    setFormAlert(null)
    setStatus(`已按当前版本「${nextVersion || '未提供'}」继续使用本地定位草稿；未合并或改写知识库母文档。`)
  }

  const addEntry = (kind: PositionListKind): void => {
    if (form[kind].length >= MAX_POSITION_ENTRIES) {
      setStatus(`最多保留 ${MAX_POSITION_ENTRIES} 条，请先合并或移除不用的条目。`)
      return
    }
    const id = nextFoundationId(kind)
    mutatePosition((current) => {
      if (kind === 'facts') {
        return { ...current, facts: [...current.facts, { id, text: '', source: '' }] }
      }
      if (kind === 'assumptions') {
        return {
          ...current,
          assumptions: [...current.assumptions, { id, text: '', source: '' }],
        }
      }
      if (kind === 'competitors') {
        return {
          ...current,
          competitors: [...current.competitors, { id, text: '', source: '' }],
        }
      }
      return {
        ...current,
        suggestions: [...current.suggestions, { id, text: '', source: '', confirmed: false }],
      }
    })
    setStatus('已添加一条空白本地条目，请填写内容；不会自动生成事实、假设或卖点。')
  }

  const updateEntry = (
    kind: PositionListKind,
    id: string,
    patch: Partial<Pick<PositionEntry, 'text' | 'source'>>,
  ): void => {
    mutatePosition((current) => {
      if (kind === 'facts') {
        return {
          ...current,
          facts: current.facts.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
        }
      }
      if (kind === 'assumptions') {
        return {
          ...current,
          assumptions: current.assumptions.map((entry) =>
            entry.id === id ? { ...entry, ...patch } : entry,
          ),
        }
      }
      if (kind === 'competitors') {
        return {
          ...current,
          competitors: current.competitors.map((entry) =>
            entry.id === id ? { ...entry, ...patch } : entry,
          ),
        }
      }
      return {
        ...current,
        suggestions: current.suggestions.map((entry) =>
          entry.id === id ? { ...entry, ...patch } : entry,
        ),
      }
    })
  }

  const removeEntry = (kind: PositionListKind, id: string): void => {
    mutatePosition((current) => {
      if (kind === 'facts') return { ...current, facts: current.facts.filter((entry) => entry.id !== id) }
      if (kind === 'assumptions') {
        return { ...current, assumptions: current.assumptions.filter((entry) => entry.id !== id) }
      }
      if (kind === 'competitors') {
        return { ...current, competitors: current.competitors.filter((entry) => entry.id !== id) }
      }
      return {
        ...current,
        suggestions: current.suggestions.filter((entry) => entry.id !== id),
      }
    })
    setStatus('已移除条目（仅本地草稿，未改动知识库母文档或产品资料）。')
    focusNextFrame(addRefs[kind])
  }

  const toggleSuggestion = (id: string): void => {
    const target = form.suggestions.find((entry) => entry.id === id)
    if (!target || !target.text.trim()) return
    const turningOn = !target.confirmed
    const confirmedCount =
      form.suggestions.filter((entry) => entry.confirmed && entry.text.trim() && entry.id !== id).length +
      (turningOn ? 1 : 0)
    mutatePosition((current) => ({
      ...current,
      suggestions: current.suggestions.map((entry) =>
        entry.id === id ? { ...entry, confirmed: turningOn } : entry,
      ),
    }))
    setStatus(
      turningOn
        ? `已本地确认这条建议（当前共 ${confirmedCount} 条已确认）；仅保存在本页草稿，未写入知识库母文档。`
        : `已取消这条建议的本地确认（当前共 ${confirmedCount} 条已确认）；未写入知识库母文档。`,
    )
  }

  const discardChanges = (): void => {
    if (!dirty) {
      setStatus('当前没有未保存修改。')
      return
    }
    setErrors({})
    setFormAlert(null)
    setConfirmOpen(false)
    updateLocal((previous) => {
      const currentKey = positionEntryKey(previous.productId)
      const base = previous.baselines[currentKey] ?? createPositionForm()
      return {
        ...previous,
        drafts: { ...previous.drafts, [currentKey]: clonePositionForm(base) },
      }
    })
    setStatus('已放弃未保存修改，恢复上次本地定位草稿基线；未改动知识库母文档。')
    focusNextFrame(primaryRef)
  }

  const applySave = (): void => {
    if (refInvalid) {
      setFormAlert('引用的产品已不可用，请先取消引用（保留为手写草稿）再保存。')
      focusNextFrame(clearRefRef)
      return
    }
    if (versionConflict) {
      setFormAlert('产品引用版本已变化，请先确认按当前版本继续，再保存本地草稿。')
      focusNextFrame(ackRef)
      return
    }
    if (changes.length === 0 && version > 0) {
      setConfirmOpen(false)
      setStatus(`当前草稿没有新的修改；仍是本地 v${version}，刷新或关闭后丢失。`)
      return
    }
    const nextVersion = version + 1
    updateLocal((previous) => {
      const currentKey = positionEntryKey(previous.productId)
      const current = previous.drafts[currentKey] ?? form
      return {
        ...previous,
        baselines: { ...previous.baselines, [currentKey]: clonePositionForm(current) },
        versions: { ...previous.versions, [currentKey]: (previous.versions[currentKey] ?? 0) + 1 },
      }
    })
    markConfirmRestore()
    setConfirmOpen(false)
    setErrors({})
    setFormAlert(null)
    setStatus(
      `已保存定位草稿到本页内存（本地 v${nextVersion}）；刷新或关闭后丢失，未写入知识库母文档或产品资料。`,
    )
  }

  const cancelConfirm = (): void => {
    markConfirmRestore()
    setConfirmOpen(false)
    setStatus('已取消保存；当前定位修改仍保留在本页内存草稿中，刷新或关闭后仍会丢失。')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (confirmOpen) return
    setStatus(null)
    setFormAlert(null)
    const validation = validatePosition(form, productId, selectedRef !== null)
    setErrors(validation.errors)
    if (!validation.ok) {
      const message =
        validation.first ? validation.errors[validation.first] ?? '请检查必填字段。' : '请检查必填字段。'
      setFormAlert(message)
      if (validation.first === 'productRef') focusNextFrame(clearRefRef)
      else if (validation.first === 'manualProductName') manualNameRef.current?.focus()
      else if (validation.first === 'audience') audienceRef.current?.focus()
      return
    }
    if (versionConflict) {
      setFormAlert('产品引用版本已变化，请先确认按当前版本继续，再保存本地草稿。')
      focusNextFrame(ackRef)
      return
    }
    if (changes.length > 0 && version > 0) {
      setConfirmOpen(true)
      return
    }
    applySave()
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (confirmOpen) {
      event.preventDefault()
      cancelConfirm()
      return
    }
    if (moreOpen) {
      const target = event.target as Node | null
      const inside = Boolean(target && morePanelRef.current?.contains(target))
      if (inside || event.target === moreToggleRef.current) {
        event.preventDefault()
        setMoreOpen(false)
        moreToggleRef.current?.focus()
      }
    }
  }

  const filledFacts = form.facts.filter((entry) => entry.text.trim())
  const sourcedFacts = filledFacts.filter((entry) => entry.source.trim())
  const filledAssumptions = form.assumptions.filter((entry) => entry.text.trim())
  const filledSuggestions = form.suggestions.filter((entry) => entry.text.trim())
  const confirmedSuggestions = form.suggestions.filter((entry) => entry.confirmed && entry.text.trim())
  const filledCompetitors = form.competitors.filter((entry) => entry.text.trim())
  const unsourcedCompetitors = filledCompetitors.filter((entry) => !entry.source.trim())
  const selectedMaterialCount = materials.filter((material) =>
    isPositionMaterialSelected(local, material.id),
  ).length

  const renderEntries = (kind: PositionListKind): ReactNode => {
    const config = POSITION_SECTIONS[kind]
    const list: readonly (PositionEntry | PositionSuggestion)[] = form[kind]
    return (
      <div
        className="no996-studio__field"
        role="group"
        aria-labelledby={`${uid}-${kind}-label`}
        data-foundation-section={kind}
      >
        <div className="no996-studio__labelRow">
          <span className="no996-studio__label" id={`${uid}-${kind}-label`}>
            {config.title}
            <span className="no996-studio__optional">
              {kind === 'facts'
                ? '必须有来源才作为事实'
                : kind === 'assumptions'
                  ? '未证实，仅作假设'
                  : kind === 'suggestions'
                    ? '逐条确认，仅本地'
                    : '需注明来源'}
            </span>
          </span>
          <button
            ref={addRefs[kind]}
            type="button"
            className="no996-studio__linkBtn"
            data-foundation-add={kind}
            disabled={list.length >= MAX_POSITION_ENTRIES}
            onClick={() => addEntry(kind)}
          >
            {config.addLabel}
          </button>
        </div>
        <p className="no996-studio__hint">{config.hint}</p>
        {list.length === 0 ? (
          <div className="no996-studio__empty" data-foundation-empty={kind}>
            <strong>{config.emptyTitle}</strong>
            <p>{config.emptyText}</p>
          </div>
        ) : (
          <ul className="no996-studio__items" data-foundation-list={kind}>
            {list.map((entry, index) => {
              const isSuggestion = kind === 'suggestions'
              const confirmed = isSuggestion && 'confirmed' in entry ? Boolean(entry.confirmed) : false
              const hasSource = entry.source.trim().length > 0
              const textId = `${uid}-${kind}-text-${entry.id}`
              const sourceIdLocal = `${uid}-${kind}-source-${entry.id}`
              return (
                <li
                  key={entry.id}
                  className="no996-studio__item"
                  data-foundation-row={kind}
                  data-entry-id={entry.id}
                >
                  <div className="no996-studio__itemHead">
                    <span className="no996-studio__itemTitle">
                      {config.title} {index + 1}
                      {kind === 'facts' || kind === 'competitors' ? (
                        hasSource ? (
                          <span className="no996-studio__origin is-execution" data-foundation-badge="sourced">
                            有来源
                          </span>
                        ) : (
                          <span
                            className="no996-studio__origin"
                            data-foundation-badge="missing-source"
                          >
                            缺来源
                          </span>
                        )
                      ) : null}
                      {kind === 'assumptions' ? (
                        <span className="no996-studio__origin" data-foundation-badge="assumption">
                          假设
                        </span>
                      ) : null}
                      {isSuggestion ? (
                        confirmed ? (
                          <span
                            className="no996-studio__origin is-execution"
                            data-foundation-badge="confirmed"
                          >
                            已本地确认
                          </span>
                        ) : (
                          <span className="no996-studio__origin" data-foundation-badge="unconfirmed">
                            未确认
                          </span>
                        )
                      ) : null}
                      {isSuggestion ? (
                        hasSource ? (
                          <span className="no996-studio__origin">有依据</span>
                        ) : (
                          <span className="no996-studio__origin">缺依据</span>
                        )
                      ) : null}
                    </span>
                    <button
                      type="button"
                      className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                      data-foundation-remove={entry.id}
                      aria-label={`移除${config.title} ${index + 1}`}
                      onClick={() => removeEntry(kind, entry.id)}
                    >
                      移除
                    </button>
                  </div>
                  <label className="no996-studio__hint" htmlFor={textId}>
                    {config.textLabel}
                  </label>
                  <textarea
                    id={textId}
                    className="no996-studio__textarea"
                    data-foundation-field={`${kind}-text`}
                    rows={2}
                    maxLength={POSITION_LIMITS.entryText}
                    value={entry.text}
                    placeholder={config.textPlaceholder}
                    onChange={(event) => updateEntry(kind, entry.id, { text: event.target.value })}
                  />
                  <label className="no996-studio__hint" htmlFor={sourceIdLocal}>
                    {config.sourceLabel}
                  </label>
                  <input
                    id={sourceIdLocal}
                    className="no996-studio__input"
                    type="text"
                    data-foundation-field={`${kind}-source`}
                    maxLength={POSITION_LIMITS.entrySource}
                    value={entry.source}
                    placeholder={config.sourcePlaceholder}
                    onChange={(event) => updateEntry(kind, entry.id, { source: event.target.value })}
                  />
                  {!hasSource && (kind === 'facts' || kind === 'competitors') ? (
                    <p className="no996-studio__hint" data-foundation-source-warning="">
                      未填写来源：不能当作已证实的事实或竞争依据，仅作为待核实线索。
                    </p>
                  ) : null}
                  {!hasSource && isSuggestion ? (
                    <p className="no996-studio__hint" data-foundation-source-warning="">
                      未填写依据：仅作为本地建议；确认也不会写入产品资料或知识库母文档。
                    </p>
                  ) : null}
                  {isSuggestion ? (
                    <div className="no996-studio__itemActions">
                      <button
                        type="button"
                        className="no996-studio__linkBtn"
                        data-foundation-toggle-confirm={entry.id}
                        disabled={!entry.text.trim()}
                        title={!entry.text.trim() ? '先填写建议卖点内容' : undefined}
                        onClick={() => toggleSuggestion(entry.id)}
                      >
                        {confirmed ? '取消确认（仅本地）' : '确认这条（仅本地）'}
                      </button>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  return (
    <StudioFrame
      page={page}
      connection={connection}
      projectLabel={projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout" data-foundation-page="position">
        <form
          className="no996-studio__card no996-studio__form"
          data-foundation-form="position"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="no996-studio__cardHead">
            <h2>产品定位</h2>
            <p>
              当前产品、目标人群或场景、定位草稿。已有资料自动列为可取消引用；分开记录有来源的事实、受众假设和建议卖点。
            </p>
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={productPickLabelId}>
            <span className="no996-studio__label" id={productPickLabelId}>
              当前产品
              <span className="no996-studio__optional">独立入口直达定位步骤 · 可取消引用</span>
            </span>
            {products.length > 0 ? (
              <div className="no996-studio__items" data-foundation-position-products="">
                {products.map((ref) => {
                  const selected = productId === ref.id
                  return (
                    <button
                      key={ref.id}
                      type="button"
                      className="no996-studio__pageEntry"
                      aria-pressed={selected}
                      data-foundation-position-product={ref.id}
                      style={selected ? { borderColor: 'var(--st-accent)', background: 'var(--st-card-soft)' } : undefined}
                      onClick={() => selectPositionProduct(ref)}
                    >
                      <span className="no996-studio__pageEntryText">
                        <span className="no996-studio__pageEntryTitle">
                          {ref.label}
                          {ref.version ? <span className="no996-studio__origin">{ref.version}</span> : null}
                        </span>
                        <span className="no996-studio__pageEntrySummary">
                          引用 ID：{ref.id}
                          {ref.hint ? ` · ${ref.hint}` : ''}
                        </span>
                      </span>
                      {selected ? <span className="no996-studio__entryBadge is-ready">当前</span> : null}
                    </button>
                  )
                })}
              </div>
            ) : (
              <p className="no996-studio__hint" data-foundation-ref-empty="position-product">
                无可用产品资料：当前空间未提供产品引用，可直接手写产品名称和定位草稿；本页不会新建产品或伪造资料。
              </p>
            )}
            {selectedRef ? (
              <div className="no996-studio__refChip" data-foundation-ref="position-product">
                <span>已引用：{referenceSummary(selectedRef)}</span>
                <button
                  ref={!refInvalid ? clearRefRef : undefined}
                  type="button"
                  className="no996-studio__chipBtn"
                  data-foundation-clear-ref="position-product"
                  onClick={cancelPositionProduct}
                >
                  取消引用
                </button>
              </div>
            ) : null}
            {refInvalid ? (
              <div
                className="no996-studio__state is-disconnected"
                role="alert"
                data-foundation-ref-invalid="position-product"
              >
                <div>
                  <strong>引用的产品已不可用</strong>
                  <p>
                    原产品引用（ID：{productId}）在当前空间已找不到，可能已被删除或无权访问；已保留你的本地定位草稿。
                  </p>
                  <div className="no996-studio__actions">
                    <button
                      ref={refInvalid ? clearRefRef : undefined}
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-clear-ref="position-product-invalid"
                      onClick={cancelPositionProduct}
                    >
                      取消引用（保留为手写草稿）
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            {versionConflict && selectedRef ? (
              <div
                className="no996-studio__state is-disconnected"
                role="alert"
                data-foundation-version-conflict="position"
              >
                <div>
                  <strong>引用版本已变化</strong>
                  <p>
                    本地草稿基于版本「{recordedVersion || '未提供'}」，当前资料版本为「
                    {currentVersion || '未提供'}」；不会自动合并或覆盖。
                  </p>
                  <div className="no996-studio__actions">
                    <button
                      ref={ackRef}
                      type="button"
                      className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                      data-foundation-ack-version=""
                      onClick={acknowledgeVersion}
                    >
                      按当前版本继续（仅本地）
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
            {productId === '' ? (
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={manualNameId}>
                  手写产品名称
                  <span className="no996-studio__req">必填</span>
                </label>
                <input
                  ref={manualNameRef}
                  id={manualNameId}
                  className="no996-studio__input"
                  type="text"
                  data-foundation-field="manual-product-name"
                  maxLength={POSITION_LIMITS.manualProductName}
                  value={form.manualProductName}
                  placeholder="未引用已有产品时填写；仅保存在本地草稿"
                  aria-required="true"
                  aria-invalid={errors.manualProductName ? 'true' : undefined}
                  aria-describedby={
                    errors.manualProductName ? `${uid}-manual-name-error` : `${uid}-manual-name-hint`
                  }
                  onChange={(event) =>
                    mutatePosition(
                      (current) => ({ ...current, manualProductName: event.target.value }),
                      'manualProductName',
                    )
                  }
                />
                <p id={`${uid}-manual-name-hint`} className="no996-studio__hint">
                  手写名称只是本地草稿，不会在产品库或知识库创建第二条产品。
                </p>
                {errors.manualProductName ? (
                  <p id={`${uid}-manual-name-error`} className="no996-studio__fieldError">
                    {errors.manualProductName}
                  </p>
                ) : null}
              </div>
            ) : null}
            {errors.productRef ? (
              <p className="no996-studio__fieldError" data-foundation-product-error="">
                {errors.productRef}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={materialsLabelId}>
            <span className="no996-studio__label" id={materialsLabelId}>
              已有资料引用
              <span className="no996-studio__optional">自动列出可引用素材 · 可取消</span>
            </span>
            {materials.length === 0 ? (
              <p className="no996-studio__hint" data-foundation-ref-empty="position-materials">
                当前空间未提供可引用的素材或资料；不会伪造文档、图片或竞争资料，也无需重复粘贴整份资料。
              </p>
            ) : (
              <ul className="no996-studio__items" data-foundation-position-materials="">
                {materials.map((material) => {
                  const selected = isPositionMaterialSelected(local, material.id)
                  return (
                    <li
                      key={material.id}
                      className="no996-studio__item"
                      data-foundation-material={material.id}
                    >
                      <div className="no996-studio__itemHead">
                        <span className="no996-studio__itemTitle">
                          {material.label}
                          {material.version ? (
                            <span className="no996-studio__origin">{material.version}</span>
                          ) : null}
                          {!selected ? <span className="no996-studio__origin">已取消引用</span> : null}
                        </span>
                        <button
                          type="button"
                          className="no996-studio__linkBtn"
                          data-foundation-material-toggle={material.id}
                          data-selected={selected ? 'true' : 'false'}
                          aria-pressed={selected}
                          onClick={() => toggleMaterial(material.id)}
                        >
                          {selected ? '取消引用' : '重新引用'}
                        </button>
                      </div>
                      <p className="no996-studio__hint">
                        引用 ID：{material.id}
                        {material.hint ? ` · ${material.hint}` : ''}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={audienceId}>
              目标人群或场景
              <span className="no996-studio__req">必填</span>
            </label>
            <textarea
              ref={audienceRef}
              id={audienceId}
              className="no996-studio__textarea"
              data-foundation-field="audience"
              rows={2}
              maxLength={POSITION_LIMITS.audience}
              value={form.audience}
              placeholder="谁在什么场景下使用这个产品，最在意什么"
              aria-required="true"
              aria-invalid={errors.audience ? 'true' : undefined}
              aria-describedby={errors.audience ? `${uid}-audience-error` : undefined}
              onChange={(event) =>
                mutatePosition((current) => ({ ...current, audience: event.target.value }), 'audience')
              }
            />
            {errors.audience ? (
              <p id={`${uid}-audience-error`} className="no996-studio__fieldError">
                {errors.audience}
              </p>
            ) : null}
          </div>

          {renderEntries('facts')}
          {renderEntries('assumptions')}
          {renderEntries('suggestions')}

          <div className="no996-studio__secondary">
            <button
              ref={moreToggleRef}
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={moreOpen}
              aria-controls={morePanelId}
              data-foundation-disclosure="position-more"
              onClick={() => setMoreOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>竞争信息与定位参数</span>
                <small>可选 · 竞争信息必须注明来源；按需展开</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {moreOpen ? '−' : '+'}
              </span>
            </button>
            <div
              ref={morePanelRef}
              id={morePanelId}
              className="no996-studio__params"
              hidden={!moreOpen}
              data-foundation-details="position-more"
            >
              {renderEntries('competitors')}
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={constraintsId}>
                  定位参数 / 表达约束
                  <span className="no996-studio__optional">可选</span>
                </label>
                <textarea
                  id={constraintsId}
                  className="no996-studio__textarea"
                  data-foundation-field="constraints"
                  rows={2}
                  maxLength={POSITION_LIMITS.constraints}
                  value={form.constraints}
                  placeholder="例如渠道限制、合规边界或必须避开的表达；仅保存在本地草稿"
                  onChange={(event) =>
                    mutatePosition((current) => ({ ...current, constraints: event.target.value }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="no996-studio__actions" data-foundation-actions="position">
            <button
              ref={primaryRef}
              type="submit"
              className="no996-studio__btn no996-studio__btn--primary"
              data-studio-primary=""
              data-foundation-action="save"
            >
              {version > 0 ? '保存修改到本页草稿' : '保存定位草稿'}
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-foundation-action="discard"
              disabled={!dirty}
              onClick={discardChanges}
            >
              放弃未保存修改
            </button>
            <button
              type="button"
              className="no996-studio__btn no996-studio__btn--ghost"
              data-foundation-action="analyze"
              disabled
              aria-describedby={analyzeHintId}
            >
              分析定位（{connection.connected ? '未接入' : '未连接'}）
            </button>
          </div>
          <p id={analyzeHintId} className="no996-studio__actionHint" data-foundation-action-hint="">
            {connection.connected
              ? '执行适配器已连接，但定位方法提交尚未接入本页；不会自动生成定位结论、事实或卖点。'
              : '未连接 AI 执行：不会自动分析定位或生成事实、假设与卖点，请手写本地草稿。'}
            {' '}
            保存只写入本页内存草稿，刷新或关闭后丢失，不写入产品资料或知识库母文档。
          </p>

          {confirmOpen ? (
            <SaveConfirmPanel
              changes={changes}
              confirmRef={confirmRef}
              onConfirm={applySave}
              onCancel={cancelConfirm}
            />
          ) : null}

          {formAlert ? (
            <p className="no996-studio__alert" role="alert" data-foundation-form-alert="">
              {formAlert}
            </p>
          ) : null}
          {status ? (
            <p className="no996-studio__statusLine" role="status" aria-live="polite" data-foundation-status="">
              {status}
            </p>
          ) : null}
        </form>

        <section
          className="no996-studio__card no996-studio__workspace"
          data-foundation-summary="position"
          aria-labelledby={summaryTitleId}
        >
          <div className="no996-studio__workspaceHead">
            <div className="no996-studio__cardHead" style={{ marginBottom: 0 }}>
              <h2 id={summaryTitleId}>定位草稿摘要</h2>
              <p>摘要只统计你手写的草稿；不会自动生成定位结论或产品数据。</p>
            </div>
            <UnsavedChips version={version} />
          </div>

          <div
            className={`no996-studio__state ${connection.connected ? '' : 'is-disconnected'}`}
            data-foundation-ai-state={connection.connected ? 'connected' : 'disconnected'}
          >
            <span>
              {connection.connected
                ? '已连接 AI 执行适配器，但定位方法提交尚未接入本页；不会自动生成或写回定位结论。'
                : '未连接 AI 执行：本页不会自动分析定位、生成事实或建议卖点；请手写并对照来源确认。'}
            </span>
          </div>
          <div className="no996-studio__state is-disconnected" data-foundation-write-state="unavailable">
            <span>
              未连接产品写入接口：逐条确认与保存只记录在本页内存草稿，不会修改知识库母文档或创建产品。
            </span>
          </div>

          <ul className="no996-studio__items" data-foundation-summary-list="position">
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">当前产品</span>
                {selectedRef ? (
                  <span className="no996-studio__origin is-execution">带版本引用</span>
                ) : refInvalid ? (
                  <span className="no996-studio__origin">引用失效</span>
                ) : (
                  <span className="no996-studio__origin">手写本地</span>
                )}
              </div>
              <p className="no996-studio__compareText">
                {selectedRef
                  ? referenceSummary(selectedRef)
                  : refInvalid
                    ? `原引用已失效：ID ${productId}`
                    : form.manualProductName.trim() || '未填写产品名称'}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">目标人群或场景</span>
              </div>
              <p className="no996-studio__compareText">{form.audience.trim() || '（未填写）'}</p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">有来源的事实</span>
              </div>
              <p className="no996-studio__compareText">
                {filledFacts.length === 0
                  ? '尚未填写事实'
                  : `共 ${filledFacts.length} 条，其中 ${sourcedFacts.length} 条有来源，${
                      filledFacts.length - sourcedFacts.length
                    } 条缺来源（不作为事实）。`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">受众假设</span>
              </div>
              <p className="no996-studio__compareText">
                {filledAssumptions.length === 0
                  ? '尚未填写受众假设'
                  : `共 ${filledAssumptions.length} 条（均标记为假设，不当作已证实事实）。`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">建议卖点</span>
              </div>
              <p className="no996-studio__compareText">
                {filledSuggestions.length === 0
                  ? '尚未填写建议卖点'
                  : `共 ${filledSuggestions.length} 条，已本地确认 ${confirmedSuggestions.length} 条，未确认 ${
                      filledSuggestions.length - confirmedSuggestions.length
                    } 条；未写入知识库母文档。`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">竞争信息</span>
              </div>
              <p className="no996-studio__compareText">
                {filledCompetitors.length === 0
                  ? '尚未填写竞争信息'
                  : `共 ${filledCompetitors.length} 条，其中 ${unsourcedCompetitors.length} 条缺来源（仅作待核实线索）。`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">已有资料引用</span>
              </div>
              <p className="no996-studio__compareText">
                {materials.length === 0
                  ? '当前空间无可用素材引用'
                  : `已引用 ${selectedMaterialCount}/${materials.length} 个素材（仅名称引用，可取消）`}
              </p>
            </li>
            <li className="no996-studio__item">
              <div className="no996-studio__itemHead">
                <span className="no996-studio__itemTitle">定位参数 / 表达约束</span>
              </div>
              <p className="no996-studio__compareText">
                {form.constraints.trim() || '未填写（按需展开）'}
              </p>
            </li>
          </ul>

          <div>
            <div className="no996-studio__versionsHead">
              <div className="no996-studio__versionsHeadText">
                <strong>保存前将改变的字段</strong>
                <span>对照上次本地草稿基线</span>
              </div>
            </div>
            <ChangeList changes={changes} emptyText="尚未修改，与当前本地基线一致。" compare />
          </div>

          {actions?.onSelectPage && selectedRef ? (
            <div className="no996-studio__actions">
              <button
                type="button"
                className="no996-studio__btn no996-studio__btn--ghost no996-studio__btn--small"
                data-foundation-nav="product-hub"
                onClick={() => {
                  rememberFoundationProductChoice(selectionScopeKey, selectedRef.id)
                  actions?.onSelectPage?.('product-hub')
                }}
              >
                回到产品中心（同一产品引用）
              </button>
              <span className="no996-studio__hint">只回传当前本地引用选择，不新建或复制产品。</span>
            </div>
          ) : null}

          <p className="no996-studio__hint">
            只使用你选中的当前本地草稿版本；未确认的建议不会改动知识库母文档，本页也不会重复新建产品。
          </p>
        </section>
      </div>
    </StudioFrame>
  )
}

export function PositionStudio(props: StudioPageProps) {
  const scopeKey = studioScopeKey('position', props.context)
  return (
    <PositionSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

export const FOUNDATION_STUDIO_PAGES = {
  persona: PersonaStudio,
  'product-hub': ProductHubStudio,
  position: PositionStudio,
} as const
