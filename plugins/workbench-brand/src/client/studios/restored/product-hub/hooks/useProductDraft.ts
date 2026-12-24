/**
 * 产品中心唯一草稿状态与保存队列。
 *
 * 负责本地草稿读写、当前表单归一化快照、首次从业务存储恢复、1 秒防抖
 * 自动暂存与串行保存队列（新快照覆盖排队中的旧快照）。页面与业务 Hook
 * 共享同一个 state/snapshot，不另建第二份可写草稿。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  cloneProductForm,
  createProductState,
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
  explicitMaterialIdsOf,
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
} from '../model.ts'
import type { ProductHubForm } from '../types.ts'

function createInitialProductState(context: StudioPageProps['context'], scopeKey: string): ProductLocalState {
  const saved = readFoundationDraft<ProductLocalState>(scopeKey)
  if (saved && saved.drafts && typeof saved.drafts === 'object') return saved
  const base = createProductState(context)
  const key = productEntryKey(base.sourceId)
  const seed: ProductForm = {
    ...(base.drafts[key] ?? EMPTY_PRODUCT_FORM),
    materialRefIds: explicitMaterialIdsOf(context),
  }
  return {
    ...base,
    drafts: { ...base.drafts, [key]: seed },
    baselines: { ...base.baselines, [key]: cloneProductForm(seed) },
  }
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
  const queuedSnapshotRef = useRef<{
    json: string
    data: ProductHubForm
    source?: StudioHistoryEntry<ProductHubForm>['source']
  } | null>(null)

  const currentKey = productEntryKey(state.sourceId)
  const currentKeyRef = useRef(currentKey)
  currentKeyRef.current = currentKey
  const form = (state.drafts[currentKey] ?? EMPTY_PRODUCT_FORM) as ProductHubForm

  const updateForm = useCallback(
    (updater: (prev: ProductHubForm) => ProductHubForm) => {
      setState((prev) => {
        const key = productEntryKey(prev.sourceId)
        const base = (prev.drafts[key] ?? EMPTY_PRODUCT_FORM) as ProductHubForm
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

  const snapshot = useMemo<ProductHubForm>(() => normalizeProductForm(form), [form])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const formRef = useRef<ProductHubForm>(snapshot)
  formRef.current = snapshot

  /** 仅替换当前产品草稿与保存基线；调用方负责清理识别/候选等临时视图状态。 */
  const applyDraftState = useCallback((raw: unknown): ProductHubForm => {
    const next = normalizeProductForm(raw)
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
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [scopeKey])

  // Hydrate once from the durable draft without clobbering edits made before load finished.
  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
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
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data, source }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let currentSource = source
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'product-hub:current',
          historyTitleOf(currentData),
          currentData,
          historySummaryOf(currentData),
          currentSource,
        )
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
    } finally {
      savePendingRef.current = false
    }
  }, [])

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
    formRef,
    applyDraftState,
    persistSnapshot,
  }
}
