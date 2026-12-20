/**
 * Visual studio pages: ProductImagesStudio, PostersStudio, PosterRemakeStudio
 * and DetailPageStudio.
 *
 * These components accept `StudioPageProps` and embed in the shared
 * `StudioFrame`. They are offline-only drafts: no model, image generation,
 * upload, network, clipboard or persistence is called here. Local inputs and
 * snapshots live in a module-level memory store and are lost on reload.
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
import { StudioFrame } from '../StudioFrame.tsx'
import { getStudioPage } from '../pages.ts'
import { runStudioHandoff, type StudioConnectionView } from '../execution.ts'
import { useVisualStyle } from './visual-style.ts'
import {
  COMPOSITION_OPTIONS,
  DETAIL_ROLE_OPTIONS,
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  MAX_BADGE,
  MAX_EXTRA,
  MAX_KEEP,
  MAX_KEEP_TEXT,
  MAX_PRODUCT_TEXT,
  MAX_REF_ENTRIES,
  MAX_REF_NOTE,
  MAX_REPLACE,
  MAX_SCREENS,
  MAX_SCREEN_COPY,
  MAX_SCREEN_TITLE,
  MAX_SUBTITLE,
  MAX_TOPIC,
  MAX_VERSIONS,
  POSTER_HIERARCHY_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  VISUAL_METHOD_INFO,
  buildRemakeCarriedMaterials,
  buildVisualHandoff,
  cloneVisualValue,
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
  createVisualVersion,
  describeProduct,
  firstVisualError,
  hydrateVisualSession,
  isDetailEmpty,
  isPosterRemakeEmpty,
  isPostersEmpty,
  isProductImagesEmpty,
  nextVisualVersionNumber,
  readVisualDraft,
  sanitizeDetailState,
  sanitizePosterRemakeState,
  sanitizePostersState,
  sanitizeProductImagesState,
  validateDetail,
  validateDetailScreenTarget,
  validatePosterRemake,
  validatePosters,
  validateProductImages,
  visualOptionLabel,
  visualScopeKey,
  visualValuesEqual,
  writeVisualDraft,
  type DetailScreen,
  type VisualErrors,
  type VisualRefEntry,
  type VisualStoredState,
  type VisualVersion,
} from './visual-model.ts'
import type {
  StudioActions,
  StudioContext,
  StudioHandoff,
  StudioHandoffMode,
  StudioPageId,
  StudioPageProps,
  StudioReference,
} from '../types.ts'

const VISUAL_CONNECTION: StudioConnectionView = {
  connected: false,
  label: '未连接真实图片执行',
  detail:
    '尚未接入官方 codex_image_generate 图片适配器与附件回执；本页不会调用模型、上传素材或显示图片结果。即使宿主提供通用执行适配器，也不把它当作生图连接；本页只整理本地需求草稿。',
}

type VisualHandoffStatusKind = 'idle' | 'sending' | 'done' | 'cancelled' | 'error'

interface VisualHandoffStatus {
  readonly kind: VisualHandoffStatusKind
  readonly message: string
}

interface VisualSessionProps {
  readonly scopeKey: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly injectStyle?: boolean
}

interface VisualSessionApi<T> {
  readonly state: T
  readonly versions: readonly VisualVersion<T>[]
  readonly revision: number
  readonly recoveryNotice: string | null
  readonly clearRecoveryNotice: () => void
  readonly update: (updater: (previous: T) => T) => T
  readonly saveVersion: () => { readonly ok: boolean; readonly error?: string; readonly label?: string }
  readonly restoreVersion: (id: string) => boolean
  readonly deleteVersion: (id: string) => void
  readonly matchesVersion: (candidate: T) => boolean
}

function contextRefsKey(context?: StudioContext): string {
  const products = (context?.products ?? [])
    .map((item) => `${item.id}:${item.label}:${item.version ?? ''}`)
    .join('|')
  const materials = (context?.materials ?? [])
    .map((item) => `${item.id}:${item.label}:${item.version ?? ''}`)
    .join('|')
  return `${context?.spaceId ?? ''}::${context?.projectId ?? ''}::${products}::${materials}`
}

function projectLabelOf(context?: StudioContext): string {
  if (context?.projectName?.trim()) return context.projectName.trim()
  return context?.projectId ? '已关联项目' : '未选择项目'
}

function materialOptionLabel(ref: StudioReference): string {
  return `${ref.label}${ref.version ? ` · ${ref.version}` : ''} · #${ref.id}`
}

function nextUniqueId(existing: Iterable<string>, prefix: string): string {
  const used = new Set(existing)
  let number = 1
  while (used.has(`${prefix}-${number}`)) number += 1
  return `${prefix}-${number}`
}

function formatClock(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '时间未记录'
  const date = new Date(timestamp)
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function findScreenField(
  container: HTMLElement | null,
  kind: 'title' | 'copy',
  id: string,
): HTMLElement | null {
  if (!container) return null
  const attr = kind === 'title' ? 'data-visual-screen-title' : 'data-visual-screen-copy'
  const nodes = container.querySelectorAll<HTMLElement>(`[${attr}]`)
  for (const node of nodes) {
    if (node.getAttribute(attr) === id) return node
  }
  return null
}

const FOCUS_SELECTORS: Readonly<Record<string, string>> = {
  product: '[data-visual-field="product-text"]',
  template: '[data-visual-template-input]',
  composition: '[data-visual-field="composition"]',
  keepFeatures: '[data-visual-field="keep-features"]',
  topic: '[data-visual-field="topic"]',
  reference: '[data-visual-material-select], [data-visual-ref-note-input]',
  references: '[data-visual-ref-note-input], [data-visual-material-select]',
  productImage: '[data-visual-field="product-image-ref"]',
  brandRef: '[data-visual-field="brand-ref"]',
  replace: '[data-visual-field="replace-text"]',
  keepText: '[data-visual-field="keep-text"]',
  structure: '[data-visual-field="structure"]',
  screens: '[data-visual-screen-add]',
  extra: '[data-visual-param="extra"]',
  subtitle: '[data-visual-param="subtitle"]',
  badge: '[data-visual-param="badge"]',
}

function focusFirstVisualError(container: HTMLElement | null, key: string): void {
  if (!container) return
  let target: HTMLElement | null = null
  if (key.startsWith('screen-title:')) {
    target = findScreenField(container, 'title', key.slice('screen-title:'.length))
  } else if (key.startsWith('screen-copy:')) {
    target = findScreenField(container, 'copy', key.slice('screen-copy:'.length))
  } else if (key.startsWith('screen:')) {
    const id = key.slice('screen:'.length)
    target = findScreenField(container, 'title', id) ?? findScreenField(container, 'copy', id)
  } else if (key.startsWith('param:')) {
    const param = key.slice('param:'.length)
    target = container.querySelector<HTMLElement>(`[data-visual-param="${param}"]`)
  } else {
    const selector = FOCUS_SELECTORS[key]
    if (selector) target = container.querySelector<HTMLElement>(selector)
  }
  if (target) {
    target.focus()
  } else {
    container.focus()
  }
}

function useVisualSession<T>(
  scopeKey: string,
  context: StudioContext | undefined,
  createDefault: (context?: StudioContext) => T,
  sanitize: (raw: unknown, context?: StudioContext) => T,
  isEmpty: (state: T) => boolean,
): VisualSessionApi<T> {
  const [boot] = useState(() => {
    const stored = readVisualDraft<unknown>(scopeKey)
    return hydrateVisualSession(stored, createDefault, sanitize, context)
  })
  const [session, setSession] = useState<VisualStoredState<T>>(boot.session)
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(
    boot.recovered ? '本地草稿中的部分引用已失效（可能已撤销），已从草稿移除；请重新选择。' : null,
  )
  const sessionRef = useRef(session)
  sessionRef.current = session

  useEffect(() => {
    writeVisualDraft(scopeKey, sessionRef.current)
  }, [scopeKey])

  const update = useCallback(
    (updater: (previous: T) => T): T => {
      const previous = sessionRef.current.current
      const nextState = updater(previous)
      if (visualValuesEqual(previous, nextState)) return previous
      const next: VisualStoredState<T> = {
        current: nextState,
        versions: sessionRef.current.versions,
        revision: sessionRef.current.revision + 1,
      }
      sessionRef.current = next
      setSession(next)
      writeVisualDraft(scopeKey, next)
      return nextState
    },
    [scopeKey],
  )

  const contextKey = contextRefsKey(context)
  useEffect(() => {
    const current = sessionRef.current.current
    const sanitized = sanitize(current, context)
    if (visualValuesEqual(current, sanitized)) return
    const next: VisualStoredState<T> = {
      current: sanitized,
      versions: sessionRef.current.versions,
      revision: sessionRef.current.revision + 1,
    }
    sessionRef.current = next
    setSession(next)
    writeVisualDraft(scopeKey, next)
    setRecoveryNotice('部分引用已失效（可能已被撤销），已从本地草稿移除；请重新选择。')
  }, [contextKey, context, sanitize, scopeKey])

  const saveVersion = useCallback((): {
    readonly ok: boolean
    readonly error?: string
    readonly label?: string
  } => {
    const previous = sessionRef.current
    if (isEmpty(previous.current)) {
      return { ok: false, error: '当前没有可保存的草稿内容；先填写或添加至少一项。' }
    }
    if (previous.versions.length >= MAX_VERSIONS) {
      return {
        ok: false,
        error: `本地草稿已达上限（${MAX_VERSIONS} 个），请先删除不需要的草稿。`,
      }
    }
    const version = createVisualVersion(
      previous.current,
      nextVisualVersionNumber(previous.versions),
      Date.now(),
    )
    const next: VisualStoredState<T> = {
      current: previous.current,
      versions: [version, ...previous.versions],
      revision: previous.revision + 1,
    }
    sessionRef.current = next
    setSession(next)
    writeVisualDraft(scopeKey, next)
    return { ok: true, label: version.label }
  }, [isEmpty, scopeKey])

  const restoreVersion = useCallback(
    (id: string): boolean => {
      const previous = sessionRef.current
      const version = previous.versions.find((entry) => entry.id === id)
      if (!version) return false
      const restored = sanitize(cloneVisualValue(version.state), context)
      const next: VisualStoredState<T> = {
        current: restored,
        versions: previous.versions,
        revision: previous.revision + 1,
      }
      sessionRef.current = next
      setSession(next)
      writeVisualDraft(scopeKey, next)
      return true
    },
    [context, sanitize, scopeKey],
  )

  const deleteVersion = useCallback(
    (id: string): void => {
      const previous = sessionRef.current
      const versions = previous.versions.filter((entry) => entry.id !== id)
      if (versions.length === previous.versions.length) return
      const next: VisualStoredState<T> = {
        current: previous.current,
        versions,
        revision: previous.revision + 1,
      }
      sessionRef.current = next
      setSession(next)
      writeVisualDraft(scopeKey, next)
    },
    [scopeKey],
  )

  const matchesVersion = useCallback((candidate: T): boolean => {
    return visualValuesEqual(sessionRef.current.current, candidate)
  }, [])

  const clearRecoveryNotice = useCallback((): void => setRecoveryNotice(null), [])

  return {
    state: session.current,
    versions: session.versions,
    revision: session.revision,
    recoveryNotice,
    clearRecoveryNotice,
    update,
    saveVersion,
    restoreVersion,
    deleteVersion,
    matchesVersion,
  }
}

interface UseVisualHandoffOptions<T> {
  readonly state: T
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly validate: (state: T, context?: StudioContext) => VisualErrors
  readonly validateTarget?: (
    state: T,
    targetScreenId: string,
    context?: StudioContext,
  ) => VisualErrors
  readonly sanitize: (raw: unknown, context?: StudioContext) => T
  readonly buildHandoff: (
    state: T,
    options: { readonly mode: StudioHandoffMode; readonly targetScreenId?: string },
  ) => StudioHandoff
  readonly containerRef: RefObject<HTMLDivElement>
  readonly primaryRef: RefObject<HTMLButtonElement>
  readonly openParams?: () => void
  readonly paramErrorKeys?: readonly string[]
}

interface VisualHandoffApi {
  readonly errors: VisualErrors
  readonly formAlert: string | null
  readonly busy: boolean
  readonly status: VisualHandoffStatus
  readonly submitHandoff: (mode?: StudioHandoffMode, targetScreenId?: string) => Promise<void>
  readonly cancelPending: () => void
  readonly clearError: (keys: string | readonly string[]) => void
}

function useVisualHandoff<T>(options: UseVisualHandoffOptions<T>): VisualHandoffApi {
  const {
    state,
    context,
    actions,
    validate,
    validateTarget,
    sanitize,
    buildHandoff,
    containerRef,
    primaryRef,
    openParams,
    paramErrorKeys,
  } = options
  const [errors, setErrors] = useState<VisualErrors>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<VisualHandoffStatus>({ kind: 'idle', message: '' })
  const busyRef = useRef(false)
  const aliveRef = useRef(true)
  const seqRef = useRef(0)
  const focusPrimaryRef = useRef(false)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
      busyRef.current = false
    }
  }, [])

  useEffect(() => {
    if (busy || !focusPrimaryRef.current) return
    focusPrimaryRef.current = false
    if (aliveRef.current) primaryRef.current?.focus()
  }, [busy, primaryRef])

  const notifyHost = useCallback(
    (message: string, tone: 'info' | 'success' | 'error'): void => {
      try {
        actions?.notify?.(message, tone)
      } catch {
        // Host toast failures must never break the page.
      }
    },
    [actions],
  )

  const cancelPending = useCallback((): void => {
    if (!busyRef.current) return
    seqRef.current += 1
    busyRef.current = false
    setBusy(false)
    focusPrimaryRef.current = true
    setStatus({
      kind: 'cancelled',
      message: '已取消等待宿主响应；草稿与输入已保留，未确认带入对话。',
    })
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (busyRef.current) {
        event.preventDefault()
        cancelPending()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cancelPending])

  const clearError = useCallback((keys: string | readonly string[]): void => {
    const list = Array.isArray(keys) ? keys : [keys]
    setErrors((previous) => {
      let changed = false
      const next: VisualErrors = { ...previous }
      for (const key of list) {
        if (key in next) {
          delete next[key]
          changed = true
        }
      }
      return changed ? next : previous
    })
    setFormAlert(null)
  }, [])

  const submitHandoff = useCallback(
    async (mode: StudioHandoffMode = 'generate', targetScreenId?: string): Promise<void> => {
      if (busyRef.current) return
      const safeState = sanitize(state, context)
      const found =
        mode === 'rewrite' && targetScreenId && validateTarget
          ? validateTarget(safeState, targetScreenId, context)
          : validate(safeState, context)
      const keys = Object.keys(found)
      if (keys.length > 0) {
        setErrors(found)
        setFormAlert(firstVisualError(found))
        setStatus({ kind: 'idle', message: '' })
        const firstKey = keys[0]
        const inParams = Boolean(paramErrorKeys?.includes(firstKey))
        if (inParams) {
          openParams?.()
          setTimeout(() => {
            if (aliveRef.current) focusFirstVisualError(containerRef.current, firstKey)
          }, 0)
        } else {
          focusFirstVisualError(containerRef.current, firstKey)
        }
        return
      }
      setErrors({})
      setFormAlert(null)
      let handoff: StudioHandoff
      try {
        handoff = buildHandoff(safeState, { mode, targetScreenId })
      } catch (error) {
        setFormAlert(error instanceof Error ? error.message : '无法准备交接草稿。')
        return
      }
      if (busyRef.current) return
      busyRef.current = true
      setBusy(true)
      const seq = ++seqRef.current
      setStatus({ kind: 'sending', message: '正在把本地草稿交给宿主带入官方对话…' })
      try {
        const result = await runStudioHandoff(actions?.bringToConversation, handoff, {
          timeoutMs: 10_000,
        })
        if (!aliveRef.current || seq !== seqRef.current) return
        busyRef.current = false
        setBusy(false)
        if (result.kind === 'done') {
          setStatus({ kind: 'done', message: result.message })
          notifyHost(result.message, 'success')
        } else {
          setStatus({ kind: 'error', message: result.message })
          notifyHost(result.message, 'error')
        }
        focusPrimaryRef.current = true
      } finally {
        if (aliveRef.current && seq === seqRef.current && busyRef.current) {
          busyRef.current = false
          setBusy(false)
        }
      }
    },
    [
      actions,
      buildHandoff,
      containerRef,
      context,
      notifyHost,
      openParams,
      paramErrorKeys,
      primaryRef,
      sanitize,
      state,
      validate,
      validateTarget,
    ],
  )

  return { errors, formAlert, busy, status, submitHandoff, cancelPending, clearError }
}

/* ------------------------------ shared UI ------------------------------ */

function HandoffStatusLine({
  status,
  idleMessage,
  onCancel,
}: {
  readonly status: VisualHandoffStatus
  readonly idleMessage: string
  readonly onCancel: () => void
}) {
  const kind = status.kind
  return (
    <div
      className={`no996-visual__status is-${kind}`}
      data-visual-status={kind}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      {kind === 'sending' ? <span className="no996-studio__spinner" aria-hidden="true" /> : null}
      <span>{status.message || idleMessage}</span>
      {kind === 'sending' ? (
        <button type="button" className="no996-studio__linkBtn" data-visual-cancel="" onClick={onCancel}>
          取消等待
        </button>
      ) : null}
    </div>
  )
}

function RecoveryNotice({
  message,
  onDismiss,
}: {
  readonly message: string
  readonly onDismiss: () => void
}) {
  return (
    <p className="no996-studio__notice" role="status" data-visual-recovery-notice="">
      <span>{message}</span>
      <button type="button" className="no996-studio__noticeBtn" onClick={onDismiss}>
        知道了
      </button>
    </p>
  )
}

function ProductFields({
  context,
  productRefId,
  productText,
  productError,
  onRefChange,
  onTextChange,
}: {
  readonly context?: StudioContext
  readonly productRefId: string
  readonly productText: string
  readonly productError?: string
  readonly onRefChange: (id: string) => void
  readonly onTextChange: (text: string) => void
}) {
  const uid = useId()
  const products = context?.products ?? []
  const selected = products.find((product) => product.id === productRefId) ?? null
  const refId = `${uid}-product-ref`
  const textId = `${uid}-product-text`
  const errorId = `${uid}-product-error`
  const labelId = `${uid}-product-label`
  return (
    <div className="no996-studio__field" role="group" aria-labelledby={labelId}>
      <span className="no996-studio__label" id={labelId}>
        产品
        <span className="no996-studio__req">必填</span>
        <span className="no996-studio__optional">可选引用 · 可取消</span>
      </span>
      {products.length > 0 ? (
        <>
          <label className="no996-studio__hint" htmlFor={refId}>
            引用当前空间里的产品（仅记录引用，不读取真实产品库）
          </label>
          <select
            id={refId}
            className="no996-studio__select"
            data-visual-field="product-ref"
            value={productRefId}
            onChange={(event) => onRefChange(event.target.value)}
          >
            <option value="">不引用已有产品</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.label}
                {product.version ? ` · ${product.version}` : ''} · #{product.id}
              </option>
            ))}
          </select>
          {selected ? (
            <div className="no996-studio__refChip" data-visual-ref-chip="product">
              <span>
                已引用：{selected.label}
                {selected.version ? `（${selected.version}）` : ''}
              </span>
              <button
                type="button"
                className="no996-studio__chipBtn"
                data-visual-cancel-ref="product"
                onClick={() => onRefChange('')}
              >
                取消引用
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="no996-studio__hint" data-visual-ref-empty="product">
          当前空间没有可引用的产品资料；可直接手写产品信息，本页不会假装已有资料。
        </p>
      )}
      <label className="no996-studio__hint" htmlFor={textId}>
        {products.length > 0 ? '产品名称 / 补充说明（手写）' : '产品名称（手写）'}
      </label>
      <input
        id={textId}
        className="no996-studio__input"
        type="text"
        data-visual-field="product-text"
        value={productText}
        maxLength={MAX_PRODUCT_TEXT}
        placeholder="例如：青柚气泡水（春季款）"
        aria-invalid={productError ? 'true' : undefined}
        aria-describedby={productError ? errorId : undefined}
        onChange={(event) => onTextChange(event.target.value)}
      />
      {productError ? (
        <p id={errorId} className="no996-studio__fieldError" data-visual-error="product">
          {productError}
        </p>
      ) : null}
    </div>
  )
}

function SingleMaterialRefField({
  label,
  optional = true,
  hint,
  emptyText,
  selectLabel,
  materials,
  value,
  error,
  errorKey,
  fieldAttr,
  chipAttr,
  cancelAttr,
  emptyAttr,
  onChange,
}: {
  readonly label: string
  readonly optional?: boolean
  readonly hint: string
  readonly emptyText: string
  readonly selectLabel: string
  readonly materials: readonly StudioReference[]
  readonly value: string
  readonly error?: string
  readonly errorKey: string
  readonly fieldAttr: string
  readonly chipAttr: string
  readonly cancelAttr: string
  readonly emptyAttr: string
  readonly onChange: (id: string) => void
}) {
  const uid = useId()
  const selectId = `${uid}-select`
  const errorId = `${uid}-error`
  const selected = materials.find((material) => material.id === value) ?? null
  return (
    <div className="no996-studio__field" role="group" aria-label={label}>
      <span className="no996-studio__label">
        {label}
        {optional ? <span className="no996-studio__optional">可选 · 可取消</span> : null}
      </span>
      <p className="no996-studio__hint">{hint}</p>
      {materials.length > 0 ? (
        <>
          <label className="no996-studio__hint" htmlFor={selectId}>
            {selectLabel}
          </label>
          <select
            id={selectId}
            className="no996-studio__select"
            data-visual-field={fieldAttr}
            value={value}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">不引用</option>
            {materials.map((material) => (
              <option key={material.id} value={material.id}>
                {materialOptionLabel(material)}
              </option>
            ))}
          </select>
          {selected ? (
            <div className="no996-studio__refChip" data-visual-ref-chip={chipAttr}>
              <span>
                已引用：{selected.label}
                {selected.version ? `（${selected.version}）` : ''} · #{selected.id}
              </span>
              <button
                type="button"
                className="no996-studio__chipBtn"
                data-visual-cancel-ref={cancelAttr}
                onClick={() => onChange('')}
              >
                取消引用
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="no996-visual__emptyInline" data-visual-ref-empty={emptyAttr}>
          {emptyText}
        </p>
      )}
      {error ? (
        <p id={errorId} className="no996-studio__fieldError" data-visual-error={errorKey}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

function ReferenceOrderedList({
  entries,
  context,
  emptyText,
  primaryLabel,
  onMove,
  onRemove,
}: {
  readonly entries: readonly VisualRefEntry[]
  readonly context?: StudioContext
  readonly emptyText: string
  readonly primaryLabel?: string
  readonly onMove: (index: number, delta: -1 | 1) => void
  readonly onRemove: (id: string) => void
}) {
  if (entries.length === 0) {
    return (
      <p className="no996-visual__emptyInline" data-visual-ref-empty-list="">
        {emptyText}
      </p>
    )
  }
  const materials = context?.materials ?? []
  return (
    <ol className="no996-visual__refList" data-visual-ref-list="">
      {entries.map((entry, index) => {
        const material =
          entry.kind === 'material'
            ? materials.find((item) => item.id === entry.materialId) ?? null
            : null
        const displayLabel =
          entry.kind === 'material' && material
            ? `${material.label}${material.version ? `（${material.version}）` : ''}`
            : entry.label
        const meta =
          entry.kind === 'material'
            ? `${primaryLabel ? (index === 0 ? `${primaryLabel} · ` : '补充参考 · ') : ''}宿主素材引用 · #${entry.materialId ?? ''}`
            : '本地手写说明 · 未上传 · 非官方附件'
        return (
          <li
            key={entry.id}
            className="no996-visual__refItem"
            data-visual-ref-item=""
            data-ref-kind={entry.kind}
            data-ref-id={entry.id}
            data-material-id={entry.materialId ?? ''}
          >
            <div className="no996-visual__refMain">
              <span className="no996-visual__refLabel">
                {index + 1}. {displayLabel}
              </span>
              <span className="no996-visual__meta">{meta}</span>
            </div>
            <div className="no996-visual__refActions">
              <button
                type="button"
                className="no996-studio__linkBtn"
                data-visual-ref-up=""
                aria-label={`上移第 ${index + 1} 项：${displayLabel}`}
                disabled={index === 0}
                onClick={() => onMove(index, -1)}
              >
                上移
              </button>
              <button
                type="button"
                className="no996-studio__linkBtn"
                data-visual-ref-down=""
                aria-label={`下移第 ${index + 1} 项：${displayLabel}`}
                disabled={index === entries.length - 1}
                onClick={() => onMove(index, 1)}
              >
                下移
              </button>
              <button
                type="button"
                className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                data-visual-ref-remove=""
                aria-label={`移除第 ${index + 1} 项：${displayLabel}`}
                onClick={() => onRemove(entry.id)}
              >
                移除
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

interface DraftsCardProps<T> {
  readonly versions: readonly VisualVersion<T>[]
  readonly matchesVersion: (state: T) => boolean
  readonly onSave: () => { readonly ok: boolean; readonly error?: string; readonly label?: string }
  readonly onRestore: (id: string) => boolean
  readonly onDelete: (id: string) => void
  readonly summaryRows: readonly { readonly label: string; readonly value: string }[]
  readonly note?: string
  readonly carried?: ReactNode
  readonly children?: ReactNode
  readonly modeSwitch?: {
    readonly label: string
    readonly pageId: StudioPageId
    readonly onSelect?: (pageId: StudioPageId) => void
  }
}

function DraftsCard<T>({
  versions,
  matchesVersion,
  onSave,
  onRestore,
  onDelete,
  summaryRows,
  note,
  carried,
  children,
  modeSwitch,
}: DraftsCardProps<T>) {
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const pendingFocusRef = useRef<string | null>(null)

  useEffect(() => {
    if (confirmId !== null || !pendingFocusRef.current) return
    const id = pendingFocusRef.current
    pendingFocusRef.current = null
    const nodes = rootRef.current?.querySelectorAll<HTMLElement>('[data-visual-version-restore]')
    if (!nodes) return
    for (const node of nodes) {
      if (node.getAttribute('data-visual-version-restore') === id) {
        node.focus()
        break
      }
    }
  }, [confirmId])

  const handleSave = (): void => {
    const result = onSave()
    if (!result.ok) {
      setNotice(result.error ?? '无法保存本地草稿。')
      return
    }
    setNotice(
      `已保存为本地草稿「${result.label ?? '草稿'}」（仅当前页面内存，刷新或关闭后丢失；未保存到正式数据）。`,
    )
  }

  const handleStartRestore = (version: VisualVersion<T>): void => {
    if (matchesVersion(version.state)) {
      onRestore(version.id)
      setConfirmId(null)
      setNotice(`当前输入与「${version.label}」一致，已重新载入该草稿（仅内存）。`)
      return
    }
    setConfirmId(version.id)
    setNotice(null)
  }

  const handleConfirmRestore = (version: VisualVersion<T>): void => {
    const ok = onRestore(version.id)
    pendingFocusRef.current = version.id
    setConfirmId(null)
    setNotice(
      ok
        ? `已用「${version.label}」覆盖当前输入（仅内存，未保存到正式数据）。`
        : '恢复失败：该本地草稿不存在。',
    )
  }

  const handleCancelRestore = (versionId: string): void => {
    pendingFocusRef.current = versionId
    setConfirmId(null)
    setNotice('已取消覆盖，当前输入保留。')
  }

  const handleDelete = (version: VisualVersion<T>): void => {
    onDelete(version.id)
    if (confirmId === version.id) setConfirmId(null)
    setNotice(`已删除本地草稿「${version.label}」。`)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || !confirmId) return
    event.preventDefault()
    event.stopPropagation()
    handleCancelRestore(confirmId)
  }

  return (
    <aside
      ref={rootRef}
      className="no996-studio__card no996-visual__col"
      data-visual-drafts=""
      aria-label="本地草稿与记录"
      onKeyDown={handleKeyDown}
    >
      <div className="no996-studio__cardHead">
        <div className="no996-visual__cardHeadRow">
          <div>
            <h2>本地草稿（仅内存）</h2>
            <p>
              仅保存在当前页面内存，刷新或关闭后丢失；未保存到正式数据，也不会写入项目、知识库或发布渠道。
            </p>
          </div>
          <span className="no996-studio__chips">
            <span className="no996-studio__chip no996-studio__chip--warn" data-visual-memory-only="true">
              仅内存草稿
            </span>
            <span className="no996-studio__chip">未保存到正式数据</span>
          </span>
        </div>
      </div>

      <ul className="no996-visual__summaryList" data-visual-summary="">
        {summaryRows.map((row) => (
          <li
            key={row.label}
            className="no996-visual__summaryRow"
            data-visual-summary-row={row.label}
          >
            <span>{row.label}</span>
            <b>{row.value}</b>
          </li>
        ))}
      </ul>

      {carried}
      {note ? (
        <p className="no996-studio__hint" data-visual-drafts-note="">
          {note}
        </p>
      ) : null}
      {children}

      <div className="no996-visual__fieldRow">
        <button
          type="button"
          className="no996-studio__btn no996-studio__btn--small"
          data-visual-draft-save=""
          onClick={handleSave}
        >
          保存本地草稿
        </button>
        <span className="no996-studio__hint">保存只记录当前表单与清单的内存快照。</span>
      </div>

      {notice ? (
        <p className="no996-studio__hint" role="status" aria-live="polite" data-visual-drafts-notice="">
          {notice}
        </p>
      ) : null}

      {versions.length === 0 ? (
        <p className="no996-studio__hint" data-visual-drafts-empty="">
          还没有保存本地草稿。刷新后所有草稿与快照都会丢失。
        </p>
      ) : (
        <ul className="no996-visual__refList" data-visual-version-list="">
          {versions.map((version) => (
            <li
              key={version.id}
              className="no996-visual__refItem"
              data-visual-version={version.id}
            >
              <div className="no996-visual__refMain">
                <span className="no996-visual__refLabel">{version.label}</span>
                <span className="no996-visual__meta">
                  {formatClock(version.savedAt)} · 仅内存快照 · 刷新丢失
                </span>
              </div>
              <div className="no996-visual__refActions">
                <button
                  type="button"
                  className="no996-studio__linkBtn"
                  data-visual-version-restore={version.id}
                  aria-label={`恢复${version.label}`}
                  onClick={() => handleStartRestore(version)}
                >
                  恢复
                </button>
                <button
                  type="button"
                  className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                  data-visual-version-delete={version.id}
                  aria-label={`删除${version.label}`}
                  onClick={() => handleDelete(version)}
                >
                  删除
                </button>
              </div>
              {confirmId === version.id ? (
                <div
                  className="no996-studio__confirm"
                  data-visual-restore-confirm={version.id}
                  role="alert"
                >
                  <p>用「{version.label}」覆盖当前输入？当前未保存的修改会被替换（仅内存）。</p>
                  <div className="no996-studio__confirmActions">
                    <button
                      type="button"
                      className="no996-studio__btn no996-studio__btn--small no996-studio__btn--primary"
                      data-visual-restore-accept=""
                      onClick={() => handleConfirmRestore(version)}
                    >
                      确认覆盖
                    </button>
                    <button
                      type="button"
                      className="no996-studio__btn no996-studio__btn--small"
                      data-visual-restore-cancel=""
                      onClick={() => handleCancelRestore(version.id)}
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <div className="no996-visual__asideFoot">
        <span className="no996-studio__hint">不会自动保存到正式数据，也不会自动发送或发布。</span>
        {modeSwitch && modeSwitch.onSelect ? (
          <button
            type="button"
            className="no996-studio__linkBtn"
            data-visual-mode-switch={modeSwitch.pageId}
            onClick={() => modeSwitch.onSelect?.(modeSwitch.pageId)}
          >
            {modeSwitch.label}
          </button>
        ) : null}
      </div>
    </aside>
  )
}

function ParamsDisclosure({
  open,
  onToggle,
  paramsId,
  summary,
  children,
}: {
  readonly open: boolean
  readonly onToggle: () => void
  readonly paramsId: string
  readonly summary: string
  readonly children: ReactNode
}) {
  return (
    <div className="no996-studio__secondary">
      <button
        type="button"
        className="no996-studio__disclosure"
        data-visual-params-toggle=""
        aria-expanded={open}
        aria-controls={paramsId}
        onClick={onToggle}
      >
        <span className="no996-studio__disclosureText">
          <span>次要参数</span>
          <small>{summary}</small>
        </span>
        <span className="no996-studio__chev" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      <div
        id={paramsId}
        className="no996-studio__params no996-visual__disclosureBody"
        data-visual-params=""
        hidden={!open}
      >
        {children}
      </div>
    </div>
  )
}

function PrimaryActionRow({
  busy,
  primaryRef,
  label = '带到 AI 对话',
}: {
  readonly busy: boolean
  readonly primaryRef: RefObject<HTMLButtonElement>
  readonly label?: string
}) {
  return (
    <div className="no996-studio__actions" data-visual-actions="">
      <button
        ref={primaryRef}
        type="submit"
        className="no996-studio__btn no996-studio__btn--primary"
        data-visual-primary=""
        data-visual-action="handoff"
        disabled={busy}
        aria-busy={busy ? true : undefined}
      >
        {busy ? (
          <>
            <span className="no996-studio__spinner" aria-hidden="true" />
            正在交给宿主…
          </>
        ) : (
          label
        )}
      </button>
    </div>
  )
}

function FormAlert({ message }: { readonly message: string | null }) {
  if (!message) return null
  return (
    <p className="no996-studio__alert" role="alert" data-visual-form-error="">
      {message}
    </p>
  )
}

/* ------------------------------ 产品细节图 ------------------------------ */

function ProductImagesSession({ scopeKey, context, actions, injectStyle = true }: VisualSessionProps) {
  useVisualStyle(injectStyle)
  const uid = useId()
  const paramsId = `${uid}-params`
  const compositionId = `${uid}-composition`
  const compositionErrorId = `${uid}-composition-error`
  const keepId = `${uid}-keep`
  const keepErrorId = `${uid}-keep-error`
  const refsLabelId = `${uid}-refs-label`
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const [paramsOpen, setParamsOpen] = useState(false)
  const [materialChoice, setMaterialChoice] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [refAddError, setRefAddError] = useState<string | null>(null)

  const session = useVisualSession(
    scopeKey,
    context,
    createDefaultProductImagesState,
    sanitizeProductImagesState,
    isProductImagesEmpty,
  )
  const handoff = useVisualHandoff({
    state: session.state,
    context,
    actions,
    validate: validateProductImages,
    sanitize: sanitizeProductImagesState,
    buildHandoff: (state, options) =>
      buildVisualHandoff({
        pageId: 'product-images',
        state,
        context,
        scopeKey,
        revision: session.revision,
        mode: options.mode,
        targetScreenId: options.targetScreenId,
      }),
    containerRef,
    primaryRef,
    openParams: () => setParamsOpen(true),
    paramErrorKeys: ['extra'],
  })

  const state = session.state
  const materials = context?.materials ?? []

  const changeProductRef = (id: string): void => {
    session.update((previous) => ({ ...previous, productRefId: id }))
    handoff.clearError('product')
  }
  const changeProductText = (productText: string): void => {
    session.update((previous) => ({ ...previous, productText }))
    handoff.clearError('product')
  }
  const changeComposition = (composition: string): void => {
    session.update((previous) => ({ ...previous, composition }))
    handoff.clearError('composition')
  }
  const changeKeep = (keepFeatures: string): void => {
    session.update((previous) => ({ ...previous, keepFeatures }))
    handoff.clearError('keepFeatures')
  }
  const changeParam = (key: 'ratio' | 'style' | 'extra', value: string): void => {
    session.update((previous) => ({
      ...previous,
      params: { ...previous.params, [key]: value },
    }))
    handoff.clearError(key)
  }

  const addMaterialReference = (): void => {
    const material = materials.find((item) => item.id === materialChoice)
    if (!material) {
      setRefAddError(
        materials.length > 0
          ? '请先选择一个授权素材引用再添加。'
          : '当前空间没有可引用的素材，未添加任何引用。',
      )
      return
    }
    if (state.references.length >= MAX_REF_ENTRIES) {
      setRefAddError(`参考图最多 ${MAX_REF_ENTRIES} 项，请先移除不需要的条目。`)
      return
    }
    if (state.references.some((entry) => entry.kind === 'material' && entry.materialId === material.id)) {
      setRefAddError('该素材引用已在参考图清单中，未重复添加。')
      return
    }
    session.update((previous) => ({
      ...previous,
      references: [
        ...previous.references,
        {
          id: nextUniqueId(previous.references.map((entry) => entry.id), 'ref'),
          kind: 'material',
          materialId: material.id,
          label: material.label,
          ...(material.version ? { version: material.version } : {}),
        },
      ],
    }))
    setMaterialChoice('')
    setRefAddError(null)
    handoff.clearError('references')
  }

  const addNoteReference = (): void => {
    const note = noteInput.trim()
    if (!note) {
      setRefAddError('请先写一句本地参考图说明再添加。')
      return
    }
    if (note.length > MAX_REF_NOTE) {
      setRefAddError(`参考图说明请控制在 ${MAX_REF_NOTE} 字以内。`)
      return
    }
    if (state.references.length >= MAX_REF_ENTRIES) {
      setRefAddError(`参考图最多 ${MAX_REF_ENTRIES} 项，请先移除不需要的条目。`)
      return
    }
    if (state.references.some((entry) => entry.kind === 'note' && entry.label === note)) {
      setRefAddError('这条参考图说明已存在，未重复添加。')
      return
    }
    session.update((previous) => ({
      ...previous,
      references: [
        ...previous.references,
        {
          id: nextUniqueId(previous.references.map((entry) => entry.id), 'ref'),
          kind: 'note',
          label: note,
        },
      ],
    }))
    setNoteInput('')
    setRefAddError(null)
    handoff.clearError('references')
  }

  const moveReference = (index: number, delta: -1 | 1): void => {
    session.update((previous) => {
      const target = index + delta
      if (target < 0 || target >= previous.references.length) return previous
      const next = [...previous.references]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...previous, references: next }
    })
    setRefAddError(null)
    handoff.clearError('references')
  }

  const removeReference = (id: string): void => {
    session.update((previous) => ({
      ...previous,
      references: previous.references.filter((entry) => entry.id !== id),
    }))
    setRefAddError(null)
    handoff.clearError('references')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void handoff.submitHandoff('generate')
  }

  const materialCount = state.references.filter((entry) => entry.kind === 'material').length
  const noteCount = state.references.filter((entry) => entry.kind === 'note').length
  const summaryRows = [
    { label: '产品', value: describeProduct(state, context) },
    {
      label: '局部 / 构图',
      value: visualOptionLabel(COMPOSITION_OPTIONS, state.composition) || '未选择',
    },
    {
      label: '参考图',
      value:
        state.references.length === 0
          ? '未添加'
          : `${state.references.length} 项（${materialCount} 项授权引用 / ${noteCount} 项本地说明）`,
    },
    {
      label: '画幅',
      value: visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, state.params.ratio),
    },
    { label: '当前状态', value: '本地草稿 · 未生成图片' },
  ]

  return (
    <StudioFrame
      page={getStudioPage('product-images')}
      connection={VISUAL_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={handoff.busy}
      onBack={actions?.onBack}
      injectStyle={injectStyle}
    >
      <div
        className="no996-visual"
        data-visual-page="product-images"
        ref={containerRef}
        tabIndex={-1}
      >
        {session.recoveryNotice ? (
          <RecoveryNotice
            message={session.recoveryNotice}
            onDismiss={session.clearRecoveryNotice}
          />
        ) : null}
        <div className="no996-visual__layout">
          <form
            className="no996-studio__card no996-visual__form"
            data-visual-form=""
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="no996-studio__cardHead">
              <h2>填写要做的细节图需求</h2>
              <p>
                先选产品与有权使用的参考图，再选要表现的局部或构图；输入只保存在当前页面内存，刷新后丢失。
              </p>
            </div>

            <ProductFields
              context={context}
              productRefId={state.productRefId}
              productText={state.productText}
              productError={handoff.errors.product}
              onRefChange={changeProductRef}
              onTextChange={changeProductText}
            />

            <div className="no996-studio__field" role="group" aria-labelledby={refsLabelId}>
              <span className="no996-studio__label" id={refsLabelId}>
                参考图（有权使用）
                <span className="no996-studio__optional">可取消引用 · 可排序</span>
              </span>
              <p className="no996-visual__sectionHint">
                缺参考图不能做指定产品复刻。可引用宿主授权素材，或手写说明（仅本地文字，不上传文件、不是官方附件）。
              </p>
              {materials.length > 0 ? (
                <div className="no996-visual__fieldRow">
                  <select
                    className="no996-studio__select"
                    aria-label="选择要添加的授权素材引用"
                    data-visual-material-select=""
                    value={materialChoice}
                    onChange={(event) => {
                      setMaterialChoice(event.target.value)
                      setRefAddError(null)
                    }}
                  >
                    <option value="">选择授权素材引用</option>
                    {materials.map((material) => (
                      <option key={material.id} value={material.id}>
                        {materialOptionLabel(material)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small"
                    data-visual-material-add=""
                    onClick={addMaterialReference}
                  >
                    添加引用
                  </button>
                </div>
              ) : (
                <p className="no996-visual__emptyInline" data-visual-ref-empty="material">
                  当前空间没有可引用的素材；本页不会假装有可用图片，也不提供上传。
                </p>
              )}
              <div className="no996-visual__fieldRow">
                <input
                  className="no996-studio__input"
                  type="text"
                  aria-label="手写参考图说明"
                  data-visual-ref-note-input=""
                  value={noteInput}
                  maxLength={MAX_REF_NOTE}
                  placeholder="手写参考图说明（不上传，例如：绿色叶片标志在包装左上）"
                  onChange={(event) => {
                    setNoteInput(event.target.value)
                    setRefAddError(null)
                  }}
                />
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-visual-ref-note-add=""
                  onClick={addNoteReference}
                >
                  添加本地说明
                </button>
              </div>
              {refAddError ? (
                <p className="no996-visual__inlineError" role="alert" data-visual-ref-add-error="">
                  {refAddError}
                </p>
              ) : null}
              {handoff.errors.references ? (
                <p className="no996-studio__fieldError" data-visual-error="references">
                  {handoff.errors.references}
                </p>
              ) : null}
              <ReferenceOrderedList
                entries={state.references}
                context={context}
                emptyText="还没有添加参考图；缺参考图不能做指定产品复刻，仅凭文字只能整理需求。"
                onMove={moveReference}
                onRemove={removeReference}
              />
            </div>

            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={compositionId}>
                要表现的局部 / 构图
                <span className="no996-studio__req">必填</span>
              </label>
              <select
                id={compositionId}
                className="no996-studio__select"
                data-visual-field="composition"
                value={state.composition}
                aria-invalid={handoff.errors.composition ? 'true' : undefined}
                aria-describedby={handoff.errors.composition ? compositionErrorId : undefined}
                onChange={(event) => changeComposition(event.target.value)}
              >
                <option value="">请选择要表现的局部或构图</option>
                {COMPOSITION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {handoff.errors.composition ? (
                <p
                  id={compositionErrorId}
                  className="no996-studio__fieldError"
                  data-visual-error="composition"
                >
                  {handoff.errors.composition}
                </p>
              ) : null}
            </div>

            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={keepId}>
                必须保留的外观、标志、结构
                <span className="no996-studio__optional">会随任务传递</span>
              </label>
              <textarea
                id={keepId}
                className="no996-studio__textarea"
                rows={2}
                data-visual-field="keep-features"
                value={state.keepFeatures}
                maxLength={MAX_KEEP}
                placeholder="例如：保留瓶身绿色叶片标志与磨砂质感"
                aria-invalid={handoff.errors.keepFeatures ? 'true' : undefined}
                aria-describedby={handoff.errors.keepFeatures ? keepErrorId : undefined}
                onChange={(event) => changeKeep(event.target.value)}
              />
              {handoff.errors.keepFeatures ? (
                <p
                  id={keepErrorId}
                  className="no996-studio__fieldError"
                  data-visual-error="keepFeatures"
                >
                  {handoff.errors.keepFeatures}
                </p>
              ) : null}
            </div>

            <ParamsDisclosure
              open={paramsOpen}
              onToggle={() => setParamsOpen((open) => !open)}
              paramsId={paramsId}
              summary="画幅、风格、额外要求"
            >
              <div className="no996-studio__paramGrid">
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-ratio`}>
                    画幅
                  </label>
                  <select
                    id={`${paramsId}-ratio`}
                    className="no996-studio__select"
                    data-visual-param="ratio"
                    value={state.params.ratio}
                    onChange={(event) => changeParam('ratio', event.target.value)}
                  >
                    {PRODUCT_IMAGE_RATIO_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-style`}>
                    画面风格
                  </label>
                  <select
                    id={`${paramsId}-style`}
                    className="no996-studio__select"
                    data-visual-param="style"
                    value={state.params.style}
                    onChange={(event) => changeParam('style', event.target.value)}
                  >
                    {PRODUCT_IMAGE_STYLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${paramsId}-extra`}>
                  额外要求
                  <span className="no996-studio__optional">可选</span>
                </label>
                <input
                  id={`${paramsId}-extra`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="extra"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：背景保持浅色，不要出现额外文字"
                  onChange={(event) => changeParam('extra', event.target.value)}
                />
              </div>
            </ParamsDisclosure>

            <FormAlert message={handoff.formAlert} />
            <PrimaryActionRow busy={handoff.busy} primaryRef={primaryRef} />
            <HandoffStatusLine
              status={handoff.status}
              idleMessage={VISUAL_METHOD_INFO['product-images'].idleMessage}
              onCancel={handoff.cancelPending}
            />
            <p className="no996-studio__actionHint">
              未连接真实生图：不会调用模型、上传参考文件或显示样张；主操作只把这份本地草稿交给宿主带入官方对话。
            </p>
          </form>

          <DraftsCard
            versions={session.versions}
            matchesVersion={session.matchesVersion}
            onSave={session.saveVersion}
            onRestore={session.restoreVersion}
            onDelete={session.deleteVersion}
            summaryRows={summaryRows}
            note="带到对话时只携带当前字段与参考图清单；不会上传参考图原件，也不会显示生成结果或版本回执。"
          />
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ 模板海报 ------------------------------ */

function PostersSession({ scopeKey, context, actions, injectStyle = true }: VisualSessionProps) {
  useVisualStyle(injectStyle)
  const uid = useId()
  const paramsId = `${uid}-params`
  const topicId = `${uid}-topic`
  const topicErrorId = `${uid}-topic-error`
  const templateLabelId = `${uid}-template-label`
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const [paramsOpen, setParamsOpen] = useState(false)

  const session = useVisualSession(
    scopeKey,
    context,
    createDefaultPostersState,
    sanitizePostersState,
    isPostersEmpty,
  )
  const handoff = useVisualHandoff({
    state: session.state,
    context,
    actions,
    validate: validatePosters,
    sanitize: sanitizePostersState,
    buildHandoff: (state, options) =>
      buildVisualHandoff({
        pageId: 'posters',
        state,
        context,
        scopeKey,
        revision: session.revision,
        mode: options.mode,
        targetScreenId: options.targetScreenId,
      }),
    containerRef,
    primaryRef,
    openParams: () => setParamsOpen(true),
    paramErrorKeys: ['subtitle', 'badge', 'extra'],
  })

  const state = session.state
  const materials = context?.materials ?? []
  const selectedTemplate = POSTER_TEMPLATES.find((template) => template.value === state.templateId) ?? null
  const selectedBrand = materials.find((material) => material.id === state.brandRefId) ?? null

  const changeTemplate = (templateId: string): void => {
    session.update((previous) => ({ ...previous, templateId }))
    handoff.clearError('template')
  }
  const changeTopic = (topic: string): void => {
    session.update((previous) => ({ ...previous, topic }))
    handoff.clearError('topic')
  }
  const changeProductRef = (id: string): void => {
    session.update((previous) => ({ ...previous, productRefId: id }))
    handoff.clearError('product')
  }
  const changeProductText = (productText: string): void => {
    session.update((previous) => ({ ...previous, productText }))
    handoff.clearError('product')
  }
  const changeBrandRef = (brandRefId: string): void => {
    session.update((previous) => ({ ...previous, brandRefId }))
    handoff.clearError('brandRef')
  }
  const changeParam = (
    key: 'ratio' | 'visual' | 'hierarchy' | 'subtitle' | 'badge' | 'extra',
    value: string,
  ): void => {
    session.update((previous) => ({
      ...previous,
      params: { ...previous.params, [key]: value },
    }))
    handoff.clearError(key)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void handoff.submitHandoff('generate')
  }

  const summaryRows = [
    { label: '模板版式', value: selectedTemplate ? selectedTemplate.label : '未选择' },
    { label: '主标题', value: state.topic.trim() || '未填写' },
    { label: '产品', value: describeProduct(state, context) },
    {
      label: '品牌素材',
      value: selectedBrand
        ? `${selectedBrand.label}${selectedBrand.version ? `（${selectedBrand.version}）` : ''}`
        : '未引用',
    },
    { label: '尺寸', value: visualOptionLabel(POSTER_RATIO_OPTIONS, state.params.ratio) },
    { label: '当前状态', value: '本地草稿 · 未生成图片' },
  ]

  return (
    <StudioFrame
      page={getStudioPage('posters')}
      connection={VISUAL_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={handoff.busy}
      onBack={actions?.onBack}
      injectStyle={injectStyle}
    >
      <div className="no996-visual" data-visual-page="posters" ref={containerRef} tabIndex={-1}>
        {session.recoveryNotice ? (
          <RecoveryNotice
            message={session.recoveryNotice}
            onDismiss={session.clearRecoveryNotice}
          />
        ) : null}
        <div className="no996-visual__layout">
          <form
            className="no996-studio__card no996-visual__form"
            data-visual-form=""
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="no996-studio__cardHead">
              <h2>选择版式并填写海报文案</h2>
              <p>
                先选模板版式，再填主题与产品；改版只切换文字版式，不会清空已填标题与文案。输入仅在当前页面内存，刷新后丢失。
              </p>
            </div>

            <div
              className="no996-studio__field"
              role="group"
              aria-labelledby={templateLabelId}
            >
              <span className="no996-studio__label" id={templateLabelId}>
                模板版式
                <span className="no996-studio__req">必填</span>
              </span>
              <p className="no996-visual__sectionHint">
                仅文字版式说明；本页不显示模板缩略图或样张，也不会把模板当作生成结果。
              </p>
              <div className="no996-visual__optionGrid">
                {POSTER_TEMPLATES.map((template) => {
                  const active = state.templateId === template.value
                  const descId = `${uid}-template-${template.value}-desc`
                  return (
                    <label
                      key={template.value}
                      className={`no996-visual__option${active ? ' is-selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`${uid}-poster-template`}
                        value={template.value}
                        checked={active}
                        data-visual-template-input=""
                        data-visual-template={template.value}
                        aria-describedby={descId}
                        onChange={() => changeTemplate(template.value)}
                      />
                      <span className="no996-visual__optionText">
                        <b>{template.label}</b>
                        <small id={descId}>{template.description}</small>
                      </span>
                    </label>
                  )
                })}
              </div>
              <p className="no996-studio__hint" data-visual-template-note="">
                已填主标题、副标题与角标在切换模板时保留；不会用模板缩略图充当结果。
              </p>
              {handoff.errors.template ? (
                <p className="no996-studio__fieldError" data-visual-error="template">
                  {handoff.errors.template}
                </p>
              ) : null}
            </div>

            <div className="no996-studio__field">
              <div className="no996-visual__sectionLabel">
                <label className="no996-studio__label" htmlFor={topicId}>
                  主题 / 主标题
                  <span className="no996-studio__req">必填</span>
                </label>
                <span className="no996-studio__optional">
                  {state.topic.length} / {MAX_TOPIC}
                </span>
              </div>
              <input
                id={topicId}
                className="no996-studio__input"
                type="text"
                data-visual-field="topic"
                value={state.topic}
                maxLength={MAX_TOPIC * 2}
                placeholder="例如：青柚一夏 · 气泡水上新"
                aria-invalid={handoff.errors.topic ? 'true' : undefined}
                aria-describedby={handoff.errors.topic ? topicErrorId : undefined}
                onChange={(event) => changeTopic(event.target.value)}
              />
              {handoff.errors.topic ? (
                <p
                  id={topicErrorId}
                  className="no996-studio__fieldError"
                  data-visual-error="topic"
                >
                  {handoff.errors.topic}
                </p>
              ) : null}
            </div>

            <ProductFields
              context={context}
              productRefId={state.productRefId}
              productText={state.productText}
              productError={handoff.errors.product}
              onRefChange={changeProductRef}
              onTextChange={changeProductText}
            />

            <SingleMaterialRefField
              label="品牌素材引用"
              hint="仅引用宿主授权素材，可取消；当前空间没有素材时不假装有可用资料。"
              emptyText="当前空间没有可引用的品牌素材，可跳过；本页不会假装有素材。"
              selectLabel="选择品牌素材引用"
              materials={materials}
              value={state.brandRefId}
              error={handoff.errors.brandRef}
              errorKey="brandRef"
              fieldAttr="brand-ref"
              chipAttr="brand"
              cancelAttr="brand"
              emptyAttr="brand"
              onChange={changeBrandRef}
            />

            <ParamsDisclosure
              open={paramsOpen}
              onToggle={() => setParamsOpen((open) => !open)}
              paramsId={paramsId}
              summary="尺寸、主视觉、文案层级、副标题/角标、额外要求"
            >
              <div className="no996-studio__paramGrid">
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-ratio`}>
                    尺寸
                  </label>
                  <select
                    id={`${paramsId}-ratio`}
                    className="no996-studio__select"
                    data-visual-param="ratio"
                    value={state.params.ratio}
                    onChange={(event) => changeParam('ratio', event.target.value)}
                  >
                    {POSTER_RATIO_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-visual`}>
                    主视觉
                  </label>
                  <select
                    id={`${paramsId}-visual`}
                    className="no996-studio__select"
                    data-visual-param="visual"
                    value={state.params.visual}
                    onChange={(event) => changeParam('visual', event.target.value)}
                  >
                    {POSTER_VISUAL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-hierarchy`}>
                    文案层级
                  </label>
                  <select
                    id={`${paramsId}-hierarchy`}
                    className="no996-studio__select"
                    data-visual-param="hierarchy"
                    value={state.params.hierarchy}
                    onChange={(event) => changeParam('hierarchy', event.target.value)}
                  >
                    {POSTER_HIERARCHY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="no996-studio__field">
                <div className="no996-visual__sectionLabel">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-subtitle`}>
                    副标题
                  </label>
                  <span className="no996-studio__optional">
                    {state.params.subtitle.length} / {MAX_SUBTITLE}
                  </span>
                </div>
                <input
                  id={`${paramsId}-subtitle`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="subtitle"
                  value={state.params.subtitle}
                  maxLength={MAX_SUBTITLE * 2}
                  placeholder="例如：清爽微苦 · 冰镇更好喝"
                  aria-invalid={handoff.errors.subtitle ? 'true' : undefined}
                  onChange={(event) => changeParam('subtitle', event.target.value)}
                />
                {handoff.errors.subtitle ? (
                  <p className="no996-studio__fieldError" data-visual-error="subtitle">
                    {handoff.errors.subtitle}
                  </p>
                ) : null}
              </div>
              <div className="no996-studio__field">
                <div className="no996-visual__sectionLabel">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-badge`}>
                    角标文案
                  </label>
                  <span className="no996-studio__optional">
                    {state.params.badge.length} / {MAX_BADGE}
                  </span>
                </div>
                <input
                  id={`${paramsId}-badge`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="badge"
                  value={state.params.badge}
                  maxLength={MAX_BADGE * 2}
                  placeholder="例如：新品上市"
                  aria-invalid={handoff.errors.badge ? 'true' : undefined}
                  onChange={(event) => changeParam('badge', event.target.value)}
                />
                {handoff.errors.badge ? (
                  <p className="no996-studio__fieldError" data-visual-error="badge">
                    {handoff.errors.badge}
                  </p>
                ) : null}
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${paramsId}-extra`}>
                  额外要求
                  <span className="no996-studio__optional">可选</span>
                </label>
                <input
                  id={`${paramsId}-extra`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="extra"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：留白多一点，文案不要压住产品"
                  onChange={(event) => changeParam('extra', event.target.value)}
                />
              </div>
            </ParamsDisclosure>

            <FormAlert message={handoff.formAlert} />
            <PrimaryActionRow busy={handoff.busy} primaryRef={primaryRef} />
            <HandoffStatusLine
              status={handoff.status}
              idleMessage={VISUAL_METHOD_INFO.posters.idleMessage}
              onCancel={handoff.cancelPending}
            />
            <p className="no996-studio__actionHint">
              未连接真实生图：本页不显示模板缩略图、样张或虚构进度；主操作只把版式与文案草稿交给宿主带入官方对话。
            </p>
          </form>

          <DraftsCard
            versions={session.versions}
            matchesVersion={session.matchesVersion}
            onSave={session.saveVersion}
            onRestore={session.restoreVersion}
            onDelete={session.deleteVersion}
            summaryRows={summaryRows}
            note="模板只是文字版式说明；不会用模板缩略图充当结果，也不会保存或发布海报。"
            modeSwitch={
              actions?.onSelectPage
                ? {
                    label: '切换到海报复刻',
                    pageId: 'poster-remake',
                    onSelect: actions.onSelectPage,
                  }
                : undefined
            }
          />
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ 海报复刻 ------------------------------ */

function PosterRemakeSession({ scopeKey, context, actions, injectStyle = true }: VisualSessionProps) {
  useVisualStyle(injectStyle)
  const uid = useId()
  const paramsId = `${uid}-params`
  const refsLabelId = `${uid}-refs-label`
  const replaceId = `${uid}-replace`
  const replaceErrorId = `${uid}-replace-error`
  const keepId = `${uid}-keep`
  const keepErrorId = `${uid}-keep-error`
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const [paramsOpen, setParamsOpen] = useState(false)
  const [materialChoice, setMaterialChoice] = useState('')
  const [refAddError, setRefAddError] = useState<string | null>(null)

  const session = useVisualSession(
    scopeKey,
    context,
    createDefaultPosterRemakeState,
    sanitizePosterRemakeState,
    isPosterRemakeEmpty,
  )
  const handoff = useVisualHandoff({
    state: session.state,
    context,
    actions,
    validate: validatePosterRemake,
    sanitize: sanitizePosterRemakeState,
    buildHandoff: (state, options) =>
      buildVisualHandoff({
        pageId: 'poster-remake',
        state,
        context,
        scopeKey,
        revision: session.revision,
        mode: options.mode,
        targetScreenId: options.targetScreenId,
      }),
    containerRef,
    primaryRef,
    openParams: () => setParamsOpen(true),
    paramErrorKeys: ['extra'],
  })

  const state = session.state
  const materials = context?.materials ?? []
  const carried = buildRemakeCarriedMaterials(state, context)
  const carriedLabels = carried
    .map((item) => `${item.role}：${item.label}${item.version ? `（${item.version}）` : ''} #${item.materialId}`)
    .join('；')

  const addReference = (): void => {
    const material = materials.find((item) => item.id === materialChoice)
    if (!material) {
      setRefAddError(
        materials.length > 0
          ? '请先选择一张授权参考图再添加。'
          : '当前空间没有可用的授权参考图；无法复刻，未添加任何引用。',
      )
      return
    }
    if (state.references.length >= MAX_REF_ENTRIES) {
      setRefAddError(`参考图最多 ${MAX_REF_ENTRIES} 项，请先移除不需要的条目。`)
      return
    }
    if (state.references.some((entry) => entry.kind === 'material' && entry.materialId === material.id)) {
      setRefAddError('该参考图已在清单中，未重复添加。')
      return
    }
    session.update((previous) => ({
      ...previous,
      references: [
        ...previous.references,
        {
          id: nextUniqueId(previous.references.map((entry) => entry.id), 'ref'),
          kind: 'material',
          materialId: material.id,
          label: material.label,
          ...(material.version ? { version: material.version } : {}),
        },
      ],
    }))
    setMaterialChoice('')
    setRefAddError(null)
    handoff.clearError('reference')
  }

  const moveReference = (index: number, delta: -1 | 1): void => {
    session.update((previous) => {
      const target = index + delta
      if (target < 0 || target >= previous.references.length) return previous
      const next = [...previous.references]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...previous, references: next }
    })
    setRefAddError(null)
    handoff.clearError('reference')
  }

  const removeReference = (id: string): void => {
    session.update((previous) => ({
      ...previous,
      references: previous.references.filter((entry) => entry.id !== id),
    }))
    setRefAddError(null)
    handoff.clearError('reference')
  }

  const changeProductImage = (productImageRefId: string): void => {
    session.update((previous) => ({ ...previous, productImageRefId }))
    handoff.clearError('productImage')
  }
  const changeReplace = (replaceText: string): void => {
    session.update((previous) => ({ ...previous, replaceText }))
    handoff.clearError('replace')
  }
  const changeKeep = (keepText: string): void => {
    session.update((previous) => ({ ...previous, keepText }))
    handoff.clearError('keepText')
  }
  const changeParam = (key: 'ratio' | 'scope' | 'tone' | 'extra', value: string): void => {
    session.update((previous) => ({
      ...previous,
      params: { ...previous.params, [key]: value },
    }))
    handoff.clearError(key)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void handoff.submitHandoff('generate')
  }

  const summaryRows = [
    {
      label: '参考海报图',
      value: state.references.length === 0 ? '未选择' : `${state.references.length} 项（第 1 项为主参考）`,
    },
    {
      label: '产品图',
      value: materials.find((material) => material.id === state.productImageRefId)
        ? materialOptionLabel(materials.find((material) => material.id === state.productImageRefId)!)
        : '未引用',
    },
    { label: '替换内容', value: state.replaceText.trim() ? '已填写' : '未填写' },
    { label: '保留内容', value: state.keepText.trim() ? '已填写' : '未填写' },
    { label: '调整范围', value: visualOptionLabel(REMAKE_SCOPE_OPTIONS, state.params.scope) },
    { label: '当前状态', value: '本地草稿 · 未生成图片' },
  ]

  const carriedBlock = (
    <div className="no996-studio__field" data-visual-carried="">
      <div className="no996-visual__sectionLabel">
        <span>提交前携带清单</span>
        <span className="no996-studio__optional">移除引用后同步更新</span>
      </div>
      {carried.length === 0 ? (
        <p className="no996-visual__emptyInline" data-visual-carried-empty="">
          尚未携带任何素材引用；无参考图不能复刻，也不会盲生成。
        </p>
      ) : (
        <ul className="no996-visual__carriedList" data-visual-carried-list="">
          {carried.map((item) => (
            <li
              key={item.key}
              className="no996-visual__carriedItem"
              data-visual-carried-item={item.materialId}
              data-carried-kind={item.kind}
            >
              <b>{item.role}</b>
              <span>
                {item.label}
                {item.version ? `（${item.version}）` : ''} · 引用 ID：{item.materialId}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="no996-studio__hint">
        移除引用后会立即从任务与清单同步移除；本页不上传素材、不复制原图；素材外发需在官方对话中经你确认并具备授权。
      </p>
    </div>
  )

  return (
    <StudioFrame
      page={getStudioPage('poster-remake')}
      connection={VISUAL_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={handoff.busy}
      onBack={actions?.onBack}
      injectStyle={injectStyle}
    >
      <div
        className="no996-visual"
        data-visual-page="poster-remake"
        ref={containerRef}
        tabIndex={-1}
      >
        {session.recoveryNotice ? (
          <RecoveryNotice
            message={session.recoveryNotice}
            onDismiss={session.clearRecoveryNotice}
          />
        ) : null}
        <div className="no996-visual__layout">
          <form
            className="no996-studio__card no996-visual__form"
            data-visual-form=""
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="no996-studio__cardHead">
              <h2>选择授权参考图并写清替换 / 保留内容</h2>
              <p>
                无参考图不能复刻；只引用宿主提供的授权素材，不读取本地文件、不上传图片。输入仅在当前页面内存，刷新后丢失。
              </p>
            </div>

            <div className="no996-studio__field" role="group" aria-labelledby={refsLabelId}>
              <span className="no996-studio__label" id={refsLabelId}>
                参考海报图（必须有权使用）
                <span className="no996-studio__req">必填</span>
                <span className="no996-studio__optional">可取消 · 可排序</span>
              </span>
              <p className="no996-visual__sectionHint">
                原图与结果对照需等真实生图接入后以官方附件回执为准；本页不显示原图预览或伪造结果。
              </p>
              {materials.length > 0 ? (
                <div className="no996-visual__fieldRow">
                  <select
                    className="no996-studio__select"
                    aria-label="选择要添加的授权参考图"
                    data-visual-material-select=""
                    value={materialChoice}
                    aria-invalid={handoff.errors.reference ? 'true' : undefined}
                    onChange={(event) => {
                      setMaterialChoice(event.target.value)
                      setRefAddError(null)
                    }}
                  >
                    <option value="">选择授权参考图</option>
                    {materials.map((material) => (
                      <option key={material.id} value={material.id}>
                        {materialOptionLabel(material)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--small"
                    data-visual-material-add=""
                    onClick={addReference}
                  >
                    添加参考图
                  </button>
                </div>
              ) : (
                <p className="no996-visual__emptyInline" data-visual-ref-empty="reference">
                  当前空间没有可用的授权参考图；无法复刻，本页不会假装有可用参考图，也不提供本地上传或文件选择。
                </p>
              )}
              {refAddError ? (
                <p className="no996-visual__inlineError" role="alert" data-visual-ref-add-error="">
                  {refAddError}
                </p>
              ) : null}
              {handoff.errors.reference ? (
                <p className="no996-studio__fieldError" data-visual-error="reference">
                  {handoff.errors.reference}
                </p>
              ) : null}
              <ReferenceOrderedList
                entries={state.references}
                context={context}
                emptyText="尚未选择参考图；无图不能复刻，也不会盲生成。"
                primaryLabel="主参考图"
                onMove={moveReference}
                onRemove={removeReference}
              />
            </div>

            <SingleMaterialRefField
              label="产品图引用（与参考海报图分开记录）"
              hint="只引用宿主授权素材；移除后会从提交清单同步移除，不读取本地文件。"
              emptyText="当前空间没有可引用的产品图素材；可留空，不会假装有可用图片。"
              selectLabel="选择产品图引用"
              materials={materials}
              value={state.productImageRefId}
              error={handoff.errors.productImage}
              errorKey="productImage"
              fieldAttr="product-image-ref"
              chipAttr="product-image"
              cancelAttr="product-image"
              emptyAttr="product-image"
              onChange={changeProductImage}
            />

            <div className="no996-studio__field">
              <div className="no996-visual__sectionLabel">
                <label className="no996-studio__label" htmlFor={replaceId}>
                  要替换的内容
                  <span className="no996-studio__req">必填</span>
                </label>
                <span className="no996-studio__optional">
                  {state.replaceText.length} / {MAX_REPLACE}
                </span>
              </div>
              <textarea
                id={replaceId}
                className="no996-studio__textarea"
                rows={2}
                data-visual-field="replace-text"
                value={state.replaceText}
                maxLength={MAX_REPLACE * 2}
                placeholder="例如：把原海报的产品和主标题换成我们的气泡水与新品文案"
                aria-invalid={handoff.errors.replace ? 'true' : undefined}
                aria-describedby={handoff.errors.replace ? replaceErrorId : undefined}
                onChange={(event) => changeReplace(event.target.value)}
              />
              {handoff.errors.replace ? (
                <p
                  id={replaceErrorId}
                  className="no996-studio__fieldError"
                  data-visual-error="replace"
                >
                  {handoff.errors.replace}
                </p>
              ) : null}
            </div>

            <div className="no996-studio__field">
              <div className="no996-visual__sectionLabel">
                <label className="no996-studio__label" htmlFor={keepId}>
                  要保留的内容
                  <span className="no996-studio__optional">可选</span>
                </label>
                <span className="no996-studio__optional">
                  {state.keepText.length} / {MAX_KEEP_TEXT}
                </span>
              </div>
              <textarea
                id={keepId}
                className="no996-studio__textarea"
                rows={2}
                data-visual-field="keep-text"
                value={state.keepText}
                maxLength={MAX_KEEP_TEXT * 2}
                placeholder="例如：保留左右分栏构图、顶部留白和圆形角标位置"
                aria-invalid={handoff.errors.keepText ? 'true' : undefined}
                aria-describedby={handoff.errors.keepText ? keepErrorId : undefined}
                onChange={(event) => changeKeep(event.target.value)}
              />
              {handoff.errors.keepText ? (
                <p
                  id={keepErrorId}
                  className="no996-studio__fieldError"
                  data-visual-error="keepText"
                >
                  {handoff.errors.keepText}
                </p>
              ) : null}
            </div>

            <ParamsDisclosure
              open={paramsOpen}
              onToggle={() => setParamsOpen((open) => !open)}
              paramsId={paramsId}
              summary="尺寸、调整范围、色调、额外要求"
            >
              <div className="no996-studio__paramGrid">
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-ratio`}>
                    尺寸
                  </label>
                  <select
                    id={`${paramsId}-ratio`}
                    className="no996-studio__select"
                    data-visual-param="ratio"
                    value={state.params.ratio}
                    onChange={(event) => changeParam('ratio', event.target.value)}
                  >
                    {REMAKE_RATIO_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-scope`}>
                    调整范围
                  </label>
                  <select
                    id={`${paramsId}-scope`}
                    className="no996-studio__select"
                    data-visual-param="scope"
                    value={state.params.scope}
                    onChange={(event) => changeParam('scope', event.target.value)}
                  >
                    {REMAKE_SCOPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="no996-studio__field">
                  <label className="no996-studio__label" htmlFor={`${paramsId}-tone`}>
                    色调
                  </label>
                  <select
                    id={`${paramsId}-tone`}
                    className="no996-studio__select"
                    data-visual-param="tone"
                    value={state.params.tone}
                    onChange={(event) => changeParam('tone', event.target.value)}
                  >
                    {REMAKE_TONE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${paramsId}-extra`}>
                  额外要求
                  <span className="no996-studio__optional">可选</span>
                </label>
                <input
                  id={`${paramsId}-extra`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="extra"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：只替换主体，说明文字保持原语气"
                  onChange={(event) => changeParam('extra', event.target.value)}
                />
              </div>
            </ParamsDisclosure>

            <FormAlert message={handoff.formAlert} />
            <PrimaryActionRow busy={handoff.busy} primaryRef={primaryRef} />
            <HandoffStatusLine
              status={handoff.status}
              idleMessage={VISUAL_METHOD_INFO['poster-remake'].idleMessage}
              onCancel={handoff.cancelPending}
            />
            <p className="no996-studio__actionHint">
              未连接真实生图：不会上传参考图、生成对照结果或显示成品；主操作只把携带清单与替换要求交给宿主带入官方对话。
            </p>
          </form>

          <DraftsCard
            versions={session.versions}
            matchesVersion={session.matchesVersion}
            onSave={session.saveVersion}
            onRestore={session.restoreVersion}
            onDelete={session.deleteVersion}
            summaryRows={summaryRows}
            note={
              carriedLabels
                ? `当前携带素材仅记录引用：${carriedLabels}。不会上传、复制或外发原图。`
                : '当前没有携带任何素材引用；不会上传或外发任何图片。'
            }
            carried={carriedBlock}
            modeSwitch={
              actions?.onSelectPage
                ? {
                    label: '切回模板海报',
                    pageId: 'posters',
                    onSelect: actions.onSelectPage,
                  }
                : undefined
            }
          />
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ 电商详情页 ------------------------------ */

function DetailPageSession({ scopeKey, context, actions, injectStyle = true }: VisualSessionProps) {
  useVisualStyle(injectStyle)
  const uid = useId()
  const paramsId = `${uid}-params`
  const structureId = `${uid}-structure`
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const [paramsOpen, setParamsOpen] = useState(false)
  const [screenNotice, setScreenNotice] = useState<string | null>(null)
  const pendingFocusScreenRef = useRef<string | null>(null)

  const session = useVisualSession(
    scopeKey,
    context,
    createDefaultDetailState,
    sanitizeDetailState,
    isDetailEmpty,
  )
  const handoff = useVisualHandoff({
    state: session.state,
    context,
    actions,
    validate: validateDetail,
    validateTarget: validateDetailScreenTarget,
    sanitize: sanitizeDetailState,
    buildHandoff: (state, options) =>
      buildVisualHandoff({
        pageId: 'detail-page',
        state,
        context,
        scopeKey,
        revision: session.revision,
        mode: options.mode,
        targetScreenId: options.targetScreenId,
      }),
    containerRef,
    primaryRef,
    openParams: () => setParamsOpen(true),
    paramErrorKeys: ['extra'],
  })

  const state = session.state

  useEffect(() => {
    const id = pendingFocusScreenRef.current
    if (!id) return
    const target = findScreenField(containerRef.current, 'title', id)
    if (target) {
      pendingFocusScreenRef.current = null
      target.focus()
    }
  }, [state.screens])

  const changeProductRef = (id: string): void => {
    session.update((previous) => ({ ...previous, productRefId: id }))
    handoff.clearError('product')
  }
  const changeProductText = (productText: string): void => {
    session.update((previous) => ({ ...previous, productText }))
    handoff.clearError('product')
  }
  const changeStructure = (structure: string): void => {
    session.update((previous) => ({ ...previous, structureId: structure }))
    handoff.clearError('screens')
    setScreenNotice('已切换详情结构；已填分屏内容保留，不会自动覆盖或清空。')
  }
  const changeParam = (key: 'tone' | 'extra', value: string): void => {
    session.update((previous) => ({
      ...previous,
      params: { ...previous.params, [key]: value },
    }))
    handoff.clearError(key)
  }

  const addScreen = (): void => {
    if (state.screens.length >= MAX_SCREENS) {
      setScreenNotice(`最多 ${MAX_SCREENS} 屏，请先删除不需要的分屏。`)
      return
    }
    let newId = ''
    session.update((previous) => {
      if (previous.screens.length >= MAX_SCREENS) return previous
      const id = nextUniqueId(previous.screens.map((screen) => screen.id), 'screen')
      newId = id
      return {
        ...previous,
        screens: [
          ...previous.screens,
          { id, role: 'custom', title: '', copy: '', needsImage: true },
        ],
      }
    })
    if (!newId) {
      setScreenNotice(`最多 ${MAX_SCREENS} 屏，请先删除不需要的分屏。`)
      return
    }
    pendingFocusScreenRef.current = newId
    setScreenNotice(`已添加第 ${state.screens.length + 1} 个空白分屏（仅本地结构，未生成文案或图片）。`)
    handoff.clearError('screens')
  }

  const addStructureScreens = (): void => {
    const structure = DETAIL_STRUCTURES.find((item) => item.value === state.structureId) ?? DETAIL_STRUCTURES[0]
    const existingRoles = new Set(state.screens.map((screen) => screen.role))
    const missingRoles = structure.roles.filter((role) => !existingRoles.has(role))
    const capacity = MAX_SCREENS - state.screens.length
    if (missingRoles.length === 0) {
      setScreenNotice('所选结构的分屏角色已存在，未重复添加；可添加空白分屏或修改现有分屏。')
      return
    }
    if (capacity <= 0) {
      setScreenNotice(`最多 ${MAX_SCREENS} 屏，已达上限，请先删除不需要的分屏。`)
      return
    }
    const toAdd = missingRoles.slice(0, capacity)
    let firstId = ''
    session.update((previous) => {
      const used = new Set(previous.screens.map((screen) => screen.id))
      const added = toAdd.map((role) => {
        const id = nextUniqueId(used, 'screen')
        used.add(id)
        if (!firstId) firstId = id
        return { id, role, title: '', copy: '', needsImage: role !== 'spec' }
      })
      return { ...previous, screens: [...previous.screens, ...added] }
    })
    if (!firstId) return
    pendingFocusScreenRef.current = firstId
    handoff.clearError('screens')
    setScreenNotice(
      `已按「${structure.label}」加入 ${toAdd.length} 个空白分屏骨架${
        toAdd.length < missingRoles.length ? '（达到上限，其余未加入）' : ''
      }；仅本地结构，未生成文案或图片，已有分屏未被改动。`,
    )
  }

  const updateScreen = (
    id: string,
    patch: Partial<Pick<DetailScreen, 'role' | 'title' | 'copy' | 'needsImage'>>,
  ): void => {
    session.update((previous) => ({
      ...previous,
      screens: previous.screens.map((screen) =>
        screen.id === id ? { ...screen, ...patch } : screen,
      ),
    }))
    handoff.clearError([`screen:${id}`, `screen-title:${id}`, `screen-copy:${id}`])
  }

  const moveScreen = (index: number, delta: -1 | 1): void => {
    session.update((previous) => {
      const target = index + delta
      if (target < 0 || target >= previous.screens.length) return previous
      const next = [...previous.screens]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return { ...previous, screens: next }
    })
    setScreenNotice(null)
  }

  const deleteScreen = (id: string, index: number): void => {
    session.update((previous) => ({
      ...previous,
      screens: previous.screens.filter((screen) => screen.id !== id),
    }))
    handoff.clearError([`screen:${id}`, `screen-title:${id}`, `screen-copy:${id}`, 'screens'])
    setScreenNotice(`已删除第 ${index + 1} 屏；其余分屏已填内容保留。`)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void handoff.submitHandoff('generate')
  }

  const structure = DETAIL_STRUCTURES.find((item) => item.value === state.structureId) ?? DETAIL_STRUCTURES[0]
  const needsImageCount = state.screens.filter((screen) => screen.needsImage).length
  const summaryRows = [
    { label: '产品', value: describeProduct(state, context) },
    { label: '详情结构', value: structure.label },
    {
      label: '本地分屏',
      value:
        state.screens.length === 0
          ? '0 屏'
          : `${state.screens.length} 屏（需配图 ${needsImageCount} 屏，均未生成图片）`,
    },
    {
      label: '文案语气',
      value: visualOptionLabel(DETAIL_TONE_OPTIONS, state.params.tone),
    },
    { label: '当前状态', value: '本地草稿 · 非成品 · 未上架' },
  ]

  return (
    <StudioFrame
      page={getStudioPage('detail-page')}
      connection={VISUAL_CONNECTION}
      projectLabel={projectLabelOf(context)}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={handoff.busy}
      onBack={actions?.onBack}
      injectStyle={injectStyle}
    >
      <div
        className="no996-visual"
        data-visual-page="detail-page"
        ref={containerRef}
        tabIndex={-1}
      >
        {session.recoveryNotice ? (
          <RecoveryNotice
            message={session.recoveryNotice}
            onDismiss={session.clearRecoveryNotice}
          />
        ) : null}
        <div className="no996-visual__layout">
          <form
            className="no996-studio__card no996-visual__form"
            data-visual-form=""
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="no996-studio__cardHead">
              <h2>选择产品并编排详情分屏</h2>
              <p>
                先给可编辑的本地结构，再决定哪些屏需要制作；不会一次点击静默触发多次生图。输入仅在当前页面内存，刷新后丢失。
              </p>
            </div>

            <ProductFields
              context={context}
              productRefId={state.productRefId}
              productText={state.productText}
              productError={handoff.errors.product}
              onRefChange={changeProductRef}
              onTextChange={changeProductText}
            />

            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={structureId}>
                详情结构
                <span className="no996-studio__req">必填</span>
              </label>
              <select
                id={structureId}
                className="no996-studio__select"
                data-visual-field="structure"
                value={state.structureId}
                onChange={(event) => changeStructure(event.target.value)}
              >
                {DETAIL_STRUCTURES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}（{option.description}）
                  </option>
                ))}
              </select>
              <p className="no996-studio__hint">
                结构只决定空白分屏的顺序建议，不会自动生成文案或图片；切换结构不会清空已填分屏。
              </p>
              <div className="no996-visual__fieldRow">
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-visual-add-structure-screens=""
                  disabled={handoff.busy}
                  onClick={addStructureScreens}
                >
                  按所选结构加入空白分屏
                </button>
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--small"
                  data-visual-screen-add=""
                  disabled={handoff.busy || state.screens.length >= MAX_SCREENS}
                  onClick={addScreen}
                >
                  添加空白分屏
                </button>
              </div>
              {screenNotice ? (
                <p className="no996-studio__hint" role="status" data-visual-screen-notice="">
                  {screenNotice}
                </p>
              ) : null}
              {handoff.errors.screens ? (
                <p className="no996-studio__fieldError" data-visual-error="screens">
                  {handoff.errors.screens}
                </p>
              ) : null}
            </div>

            <div className="no996-studio__field">
              <div className="no996-visual__sectionLabel">
                <span>本地分屏（可添加、删除、排序）</span>
                <span className="no996-studio__optional">
                  {state.screens.length} / {MAX_SCREENS} 屏 · 仅内存
                </span>
              </div>
              <div className="no996-visual__screenList" data-visual-screens="">
                {state.screens.length === 0 ? (
                  <p className="no996-visual__emptyInline" data-visual-screens-empty="">
                    还没有分屏。可先添加空白分屏，或按所选结构加入空白骨架；不会一次点击静默触发多次生图。
                  </p>
                ) : null}
                {state.screens.map((screen, index) => {
                  const roleLabel =
                    visualOptionLabel(DETAIL_ROLE_OPTIONS, screen.role) || screen.role
                  const screenError = handoff.errors[`screen:${screen.id}`]
                  const titleError = handoff.errors[`screen-title:${screen.id}`]
                  const copyError = handoff.errors[`screen-copy:${screen.id}`]
                  const roleId = `${uid}-role-${screen.id}`
                  const titleId = `${uid}-title-${screen.id}`
                  const copyId = `${uid}-copy-${screen.id}`
                  const imageId = `${uid}-image-${screen.id}`
                  return (
                    <section
                      key={screen.id}
                      className="no996-visual__screen"
                      data-visual-screen={screen.id}
                      aria-label={`第 ${index + 1} 屏`}
                    >
                      <div className="no996-visual__screenHead">
                        <span className="no996-visual__screenTitle">
                          第 {index + 1} 屏 · {roleLabel}
                        </span>
                        <div className="no996-visual__screenActions">
                          <button
                            type="button"
                            className="no996-studio__linkBtn"
                            data-visual-screen-up=""
                            aria-label={`上移第 ${index + 1} 屏`}
                            disabled={index === 0}
                            onClick={() => moveScreen(index, -1)}
                          >
                            上移
                          </button>
                          <button
                            type="button"
                            className="no996-studio__linkBtn"
                            data-visual-screen-down=""
                            aria-label={`下移第 ${index + 1} 屏`}
                            disabled={index === state.screens.length - 1}
                            onClick={() => moveScreen(index, 1)}
                          >
                            下移
                          </button>
                          <button
                            type="button"
                            className="no996-studio__linkBtn"
                            data-visual-screen-handoff={screen.id}
                            disabled={handoff.busy}
                            title="只把这一屏交给宿主带入对话，不改动其它屏"
                            onClick={() => {
                              void handoff.submitHandoff('rewrite', screen.id)
                            }}
                          >
                            仅此屏带到 AI 对话
                          </button>
                          <button
                            type="button"
                            className="no996-studio__linkBtn no996-studio__linkBtn--danger"
                            data-visual-screen-delete={screen.id}
                            aria-label={`删除第 ${index + 1} 屏`}
                            onClick={() => deleteScreen(screen.id, index)}
                          >
                            删除
                          </button>
                        </div>
                      </div>
                      <div className="no996-visual__screenGrid">
                        <div className="no996-studio__field">
                          <label className="no996-studio__label" htmlFor={roleId}>
                            分屏角色
                          </label>
                          <select
                            id={roleId}
                            className="no996-studio__select"
                            data-visual-screen-role={screen.id}
                            value={screen.role}
                            onChange={(event) =>
                              updateScreen(screen.id, { role: event.target.value })
                            }
                          >
                            {DETAIL_ROLE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="no996-studio__field">
                          <div className="no996-visual__sectionLabel">
                            <label className="no996-studio__label" htmlFor={titleId}>
                              分屏标题
                            </label>
                            <span className="no996-studio__optional">
                              {screen.title.length} / {MAX_SCREEN_TITLE}
                            </span>
                          </div>
                          <input
                            id={titleId}
                            className="no996-studio__input"
                            type="text"
                            data-visual-screen-title={screen.id}
                            value={screen.title}
                            maxLength={MAX_SCREEN_TITLE * 2}
                            placeholder={`第 ${index + 1} 屏标题（例如：${roleLabel}）`}
                            aria-invalid={titleError || screenError ? 'true' : undefined}
                            onChange={(event) =>
                              updateScreen(screen.id, { title: event.target.value })
                            }
                          />
                        </div>
                      </div>
                      <div className="no996-studio__field">
                        <div className="no996-visual__sectionLabel">
                          <label className="no996-studio__label" htmlFor={copyId}>
                            分屏文案
                          </label>
                          <span className="no996-studio__optional">
                            {screen.copy.length} / {MAX_SCREEN_COPY}
                          </span>
                        </div>
                        <textarea
                          id={copyId}
                          className="no996-studio__textarea"
                          rows={2}
                          data-visual-screen-copy={screen.id}
                          value={screen.copy}
                          maxLength={MAX_SCREEN_COPY * 2}
                          placeholder="写下这一屏要表达的文案；这里只保存本地草稿，不会自动生成。"
                          aria-invalid={copyError ? 'true' : undefined}
                          onChange={(event) =>
                            updateScreen(screen.id, { copy: event.target.value })
                          }
                        />
                        {screenError ? (
                          <p
                            className="no996-studio__fieldError"
                            data-visual-error={`screen:${screen.id}`}
                          >
                            {screenError}
                          </p>
                        ) : null}
                        {titleError ? (
                          <p
                            className="no996-studio__fieldError"
                            data-visual-error={`screen-title:${screen.id}`}
                          >
                            {titleError}
                          </p>
                        ) : null}
                        {copyError ? (
                          <p
                            className="no996-studio__fieldError"
                            data-visual-error={`screen-copy:${screen.id}`}
                          >
                            {copyError}
                          </p>
                        ) : null}
                      </div>
                      <div className="no996-visual__checkRow">
                        <label className="no996-visual__checkRow" htmlFor={imageId}>
                          <input
                            id={imageId}
                            type="checkbox"
                            data-visual-screen-image={screen.id}
                            checked={screen.needsImage}
                            onChange={(event) =>
                              updateScreen(screen.id, { needsImage: event.target.checked })
                            }
                          />
                          本屏需要配图（仅记录需求）
                        </label>
                        <span
                          className="no996-visual__meta"
                          data-visual-screen-image-status={screen.id}
                        >
                          {screen.needsImage
                            ? '配图状态：未连接图片执行 · 无图片回执'
                            : '配图状态：仅文字草稿，不要求配图'}
                        </span>
                      </div>
                    </section>
                  )
                })}
              </div>
            </div>

            <ParamsDisclosure
              open={paramsOpen}
              onToggle={() => setParamsOpen((open) => !open)}
              paramsId={paramsId}
              summary="文案语气、补充要求"
            >
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${paramsId}-tone`}>
                  文案语气
                </label>
                <select
                  id={`${paramsId}-tone`}
                  className="no996-studio__select"
                  data-visual-param="tone"
                  value={state.params.tone}
                  onChange={(event) => changeParam('tone', event.target.value)}
                >
                  {DETAIL_TONE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="no996-studio__field">
                <label className="no996-studio__label" htmlFor={`${paramsId}-extra`}>
                  补充要求
                  <span className="no996-studio__optional">可选</span>
                </label>
                <input
                  id={`${paramsId}-extra`}
                  className="no996-studio__input"
                  type="text"
                  data-visual-param="extra"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：先给可编辑提纲，图片逐屏确认后再制作"
                  onChange={(event) => changeParam('extra', event.target.value)}
                />
              </div>
            </ParamsDisclosure>

            <FormAlert message={handoff.formAlert} />
            <PrimaryActionRow busy={handoff.busy} primaryRef={primaryRef} />
            <HandoffStatusLine
              status={handoff.status}
              idleMessage={VISUAL_METHOD_INFO['detail-page'].idleMessage}
              onCancel={handoff.cancelPending}
            />
            <p className="no996-studio__actionHint">
              未连接真实模型或生图：主操作只把本地分屏草稿交给宿主带入官方对话；文字草稿不代表整屏完成，图片仍需官方附件回执。
            </p>
          </form>

          <DraftsCard
            versions={session.versions}
            matchesVersion={session.matchesVersion}
            onSave={session.saveVersion}
            onRestore={session.restoreVersion}
            onDelete={session.deleteVersion}
            summaryRows={summaryRows}
            note="各屏独立编辑；「仅此屏带到 AI 对话」只携带目标屏，不会改动或覆盖其他屏。文字草稿不等于整屏完成，图片仍需官方附件回执，成品只供人工审核，不直接上架。"
          />
        </div>
      </div>
    </StudioFrame>
  )
}

/* ------------------------------ exports ------------------------------ */

export function ProductImagesStudio(props: StudioPageProps) {
  const scopeKey = visualScopeKey('product-images', props.context)
  return (
    <ProductImagesSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

export function PostersStudio(props: StudioPageProps) {
  const scopeKey = visualScopeKey('posters', props.context)
  return (
    <PostersSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

export function PosterRemakeStudio(props: StudioPageProps) {
  const scopeKey = visualScopeKey('poster-remake', props.context)
  return (
    <PosterRemakeSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}

export function DetailPageStudio(props: StudioPageProps) {
  const scopeKey = visualScopeKey('detail-page', props.context)
  return (
    <DetailPageSession
      key={scopeKey}
      scopeKey={scopeKey}
      context={props.context}
      actions={props.actions}
      injectStyle={props.injectStyle}
    />
  )
}
