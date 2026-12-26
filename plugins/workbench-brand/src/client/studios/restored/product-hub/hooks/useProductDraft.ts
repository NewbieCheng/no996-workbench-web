/**
 * 产品中心唯一草稿状态与保存队列。
 *
 * 当前空间只有一份可恢复的本地产品草稿（`product-hub:current`）；多产品草稿
 * 只在本次页面会话内存中并存，不代表按产品持久化。本 Hook 负责本地草稿读写、
 * 当前表单归一化快照、首次恢复、1 秒防抖与串行保存队列；切换产品前由页面调用
 * `flushCurrentDraft()` 先保存当前单稿，失败则阻止切换，避免静默丢稿。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  cloneProductForm,
  createProductState,
  findReference,
  productEntryKey,
  type ProductForm,
  type ProductLocalState,
} from '../../../pages/foundation-model.ts'
import {
  readFoundationDraft,
  writeFoundationDraft,
} from '../../../pages/foundation-store.ts'
import {
  useStudioHistory,
  type StudioHistoryEntry,
} from '../../shared/history.tsx'
import type { StudioPageProps } from '../../../types.ts'
import { EMPTY_PRODUCT_FORM } from '../options.ts'
import {
  clearSellingPointsConfirmation,
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
  requestedMaterialIdsOf,
} from '../model.ts'
import type { ProductHubForm } from '../types.ts'

function createInitialProductState(context: StudioPageProps['context'], scopeKey: string): ProductLocalState {
  const saved = readFoundationDraft<ProductLocalState>(scopeKey)
  if (saved && saved.drafts && typeof saved.drafts === 'object') return saved
  const base = createProductState(context)
  const key = productEntryKey(base.sourceId)
  const seed: ProductForm = {
    ...(base.drafts[key] ?? EMPTY_PRODUCT_FORM),
    // Keep explicitly prefilled IDs even when the host cannot resolve them yet;
    // the page surfaces missing references and blocks submits until resolved.
    materialRefIds: requestedMaterialIdsOf(context),
  }
  return {
    ...base,
    drafts: { ...base.drafts, [key]: seed },
    baselines: { ...base.baselines, [key]: cloneProductForm(seed) },
  }
}

function stripDraftOwner(form: ProductHubForm): ProductHubForm {
  if (!('draftOwner' in form)) return form
  const { draftOwner: _owner, ...rest } = form as ProductHubForm & { readonly draftOwner?: string }
  return rest as ProductHubForm
}

function ownedSnapshot(form: ProductHubForm, ownerKey: string): ProductHubForm {
  return { ...stripDraftOwner(normalizeProductForm(form)), draftOwner: ownerKey }
}

export interface FlushDraftResult {
  readonly ok: boolean
  /** false when there is no durable storage (draft stays in this page session only). */
  readonly persisted: boolean
  readonly reason?: 'no-storage' | 'loading' | 'unavailable' | 'conflict' | 'save-failed'
}

export function useProductDraft(context: StudioPageProps['context'], scopeKey: string) {
  const [state, setState] = useState<ProductLocalState>(() => createInitialProductState(context, scopeKey))
  const stateRef = useRef(state)
  stateRef.current = state

  const history = useStudioHistory<ProductHubForm>(context, 'product-hub')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const persistInFlightRef = useRef<Promise<boolean> | null>(null)
  const queuedSnapshotRef = useRef<{
    json: string
    data: ProductHubForm
    source?: StudioHistoryEntry<ProductHubForm>['source']
  } | null>(null)

  const currentKey = productEntryKey(state.sourceId)
  const currentKeyRef = useRef(currentKey)
  currentKeyRef.current = currentKey
  const rawForm = (state.drafts[currentKey] ?? EMPTY_PRODUCT_FORM) as ProductHubForm
  // Consumers (editors and history writers) see the single-draft owner key for
  // the currently selected product; the stored object need not carry it.
  const form = useMemo<ProductHubForm>(
    () => ({ ...stripDraftOwner(rawForm), draftOwner: currentKey }),
    [rawForm, currentKey],
  )

  const updateForm = useCallback(
    (updater: (prev: ProductHubForm) => ProductHubForm) => {
      setState((prev) => {
        const key = productEntryKey(prev.sourceId)
        const base = stripDraftOwner((prev.drafts[key] ?? EMPTY_PRODUCT_FORM) as ProductHubForm)
        const nextForm = updater(base)
        // 任何卖点增删改都使既有卖点确认失效；保留最近记录，页面据此显示“待复核”。
        const finalForm = nextForm.analysis
          && JSON.stringify(base.sellingPoints) !== JSON.stringify(nextForm.sellingPoints)
          ? { ...nextForm, analysis: clearSellingPointsConfirmation(nextForm.analysis, false) }
          : nextForm
        const next: ProductLocalState = {
          ...prev,
          drafts: { ...prev.drafts, [key]: finalForm },
        }
        writeFoundationDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  const snapshot = useMemo<ProductHubForm>(
    () => ownedSnapshot(form, currentKey),
    [form, currentKey],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const formRef = useRef<ProductHubForm>(snapshot)
  formRef.current = snapshot
  const snapshotRef = useRef<ProductHubForm>(snapshot)
  snapshotRef.current = snapshot
  const snapshotJsonRef = useRef(snapshotJson)
  snapshotJsonRef.current = snapshotJson

  /** 仅替换当前产品草稿与保存基线；调用方负责清理识别/候选等临时视图状态。 */
  const applyDraftState = useCallback((raw: unknown): ProductHubForm => {
    const next = stripDraftOwner(normalizeProductForm(raw))
    setState((prev) => {
      const key = productEntryKey(prev.sourceId)
      const updated: ProductLocalState = {
        ...prev,
        drafts: { ...prev.drafts, [key]: cloneProductForm(next) },
        baselines: { ...prev.baselines, [key]: cloneProductForm(next) },
      }
      writeFoundationDraft(scopeKey, updated)
      return updated
    })
    const ownerKey = productEntryKey(stateRef.current.sourceId)
    lastSavedJsonRef.current = JSON.stringify(ownedSnapshot(next, ownerKey))
    return next
  }, [scopeKey])

  // Hydrate once from the durable draft without clobbering edits made before load finished.
  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data as ProductHubForm | undefined
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      const rawOwner = typeof remote.draftOwner === 'string' ? remote.draftOwner.trim().slice(0, 160) : ''
      const ownerKey = rawOwner && !/[\u0000-\u001f\u007f]/.test(rawOwner) ? productEntryKey(rawOwner) : ''
      if (ownerKey && ownerKey !== currentKeyRef.current) {
        // The saved single draft belongs to another product key: restore it under
        // that key when the host still resolves it; otherwise keep it as local new draft.
        const sourceId = ownerKey === '__new__'
          || ownerKey === remote.seed?.seedId
          || findReference(context?.products ?? [], ownerKey)
          ? (ownerKey === '__new__' ? '' : ownerKey)
          : ''
        const targetKey = productEntryKey(sourceId)
        const restored = stripDraftOwner(normalizeProductForm(remote))
        setState((prev) => {
          const updated: ProductLocalState = {
            ...prev,
            sourceId,
            drafts: { ...prev.drafts, [targetKey]: cloneProductForm(restored) },
            baselines: { ...prev.baselines, [targetKey]: cloneProductForm(restored) },
            versions: { ...prev.versions, [targetKey]: prev.versions[targetKey] ?? 0 },
          }
          writeFoundationDraft(scopeKey, updated)
          return updated
        })
        lastSavedJsonRef.current = JSON.stringify(ownedSnapshot(restored, targetKey))
        hydratedRef.current = true
        return
      }
      applyDraftState(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraftState])

  const persistSnapshot = useCallback(async (
    json: string,
    data: ProductHubForm,
    source?: StudioHistoryEntry<ProductHubForm>['source'],
  ): Promise<boolean> => {
    const ownerData = ownedSnapshot(data, currentKeyRef.current)
    const ownedJson = JSON.stringify(ownerData)
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json: ownedJson, data: ownerData, source }
      const inFlight = persistInFlightRef.current
      if (!inFlight) return false
      await inFlight.catch(() => false)
      return Boolean(
        lastSavedJsonRef.current === ownedJson
        && historyRef.current.status === 'ready'
        && !historyRef.current.conflict,
      )
    }
    savePendingRef.current = true
    let allOk = true
    const run = (async (): Promise<boolean> => {
      let currentJson = ownedJson
      let currentData = ownerData
      let currentSource = source
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          queuedSnapshotRef.current = null
          break
        }
        let ok = false
        try {
          ok = await controller.saveDraft(
            'product-hub:current',
            historyTitleOf(currentData),
            currentData,
            historySummaryOf(currentData),
            currentSource,
          )
        } catch {
          ok = false
        }
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
        currentSource = queued.source
      }
      return allOk
    })()
    persistInFlightRef.current = run
    try {
      return await run
    } finally {
      if (persistInFlightRef.current === run) persistInFlightRef.current = null
      savePendingRef.current = false
    }
  }, [])

  /**
   * Immediately save the current single draft (if dirty). Switching products awaits
   * this and is blocked on failure/conflict; it never cancels an unsaved timer.
   */
  const flushCurrentDraft = useCallback(async (): Promise<FlushDraftResult> => {
    if (!context?.studioStorage) return { ok: true, persisted: false, reason: 'no-storage' }
    if (!hydratedRef.current) return { ok: false, persisted: false, reason: 'loading' }
    const controller = historyRef.current
    if (controller.status === 'loading') return { ok: false, persisted: false, reason: 'loading' }
    if (controller.status !== 'ready') return { ok: false, persisted: false, reason: 'unavailable' }
    if (controller.conflict) return { ok: false, persisted: false, reason: 'conflict' }
    const currentJson = snapshotJsonRef.current
    if (!savePendingRef.current && lastSavedJsonRef.current === currentJson) {
      return { ok: true, persisted: true }
    }
    let ok = false
    try {
      ok = await persistSnapshot(currentJson, snapshotRef.current, { kind: 'manual' })
    } catch {
      ok = false
    }
    if (ok && lastSavedJsonRef.current === currentJson) return { ok: true, persisted: true }
    const after = historyRef.current
    return {
      ok: false,
      persisted: false,
      reason: after.conflict ? 'conflict' : after.status !== 'ready' ? 'unavailable' : 'save-failed',
    }
  }, [context?.studioStorage, persistSnapshot])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, context?.studioStorage, persistSnapshot])

  return {
    state,
    setState,
    stateRef,
    history,
    historyRef,
    hydratedRef,
    lastSavedJsonRef,
    savePendingRef,
    currentKey,
    currentKeyRef,
    form,
    updateForm,
    snapshot,
    snapshotJson,
    snapshotRef,
    snapshotJsonRef,
    formRef,
    applyDraftState,
    persistSnapshot,
    flushCurrentDraft,
  }
}
