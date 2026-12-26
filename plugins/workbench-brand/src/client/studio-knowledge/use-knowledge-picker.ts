/**
 * Stateful picker controller: explicit listing, selection, load/apply and
 * stale-response/unmount guards. Nothing is fetched until the user opens the
 * picker or explicitly refreshes/loads; only checked documents are read.
 *
 * Library state (`entries`) and the per-work loaded selection (`loaded`) are
 * separate: the checkbox selection is only a pending load request. Loaded
 * references are never dropped or silently replaced when another document is
 * loaded, and a count-only shell state is kept honestly unknown instead of
 * being reconstructed from guesses.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import {
  MAX_KNOWLEDGE_REFERENCES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import { listKnowledgeDocuments } from './refs-list.ts'
import { inspectKnowledgeReferences } from './refs-check.ts'
import { knowledgeDocumentName, suggestKnowledgeReferenceCategory } from './refs-normalize.ts'
import type {
  KnowledgeLoadFailure,
  KnowledgePickerLoadSelection,
  LoadedKnowledgeReference,
  LoadedReceiptItem,
  PickerPhase,
  StudioKnowledgePickerProps,
} from './picker-types.ts'
import {
  adoptLatestLoadedReference,
  applyKnowledgeInspections,
  describePickerError,
  filterListedSelection,
  isLoadedReferenceProblem,
  loadFailureFromInspection,
  loadedCategoriesOf,
  loadedEntryFromInspection,
  loadedReferenceRel,
  loadedReferenceStateLabel,
  loadedReferencesOf,
  mergeLoadedReferences,
  mergeListedCategories,
  planKnowledgePickerLoad,
  removeLoadedReference,
  resolveLoadedKnowledgeView,
  toggleSelectedRel,
  updateSelectedCategory,
} from './picker-state.ts'

export interface KnowledgePickerController {
  readonly uid: string
  readonly panelId: string
  readonly compact: boolean
  readonly loadedCount: number
  readonly loadedEntries: readonly LoadedKnowledgeReference[]
  readonly loadedKnown: boolean
  readonly failures: readonly KnowledgeLoadFailure[]
  readonly notice: string | null
  readonly rechecking: boolean
  readonly problemCount: number
  readonly onClearLoaded?: () => void
  readonly open: boolean
  readonly entries: KnowledgeDocumentOption[] | null
  readonly selected: Readonly<Record<string, true>>
  readonly categories: Readonly<Record<string, KnowledgeReferenceCategory>>
  readonly phase: PickerPhase
  readonly error: string | null
  readonly receipt: readonly LoadedReceiptItem[] | null
  readonly busy: boolean
  readonly selectedCount: number
  readonly overLimit: boolean
  readonly triggerRef: RefObject<HTMLButtonElement>
  readonly panelRef: RefObject<HTMLDivElement>
  readonly loadIndex: () => Promise<void>
  readonly handleTriggerClick: () => void
  readonly handleToggle: (rel: string) => void
  readonly handleCategoryChange: (rel: string, value: string) => void
  readonly handleClearSelection: () => void
  readonly handleClearLoaded: () => void
  readonly handleLoadSelected: () => Promise<void>
  readonly handleRemoveLoaded: (rel: string) => void
  readonly handleRecheckLoaded: () => Promise<void>
  readonly handleAdoptLatest: (rel: string) => void
  readonly handleRemoveFailure: (rel: string) => void
  readonly handleRetryFailure: (rel: string) => Promise<void>
  readonly handleClose: () => void
  readonly handleKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void
}

const UNKNOWN_LOADED_MESSAGE = '当前稿已有已载入引用，但本面板无法读取它们的逐项信息；为避免覆盖或误删，未执行本次操作。请先清除已载入后重新选择，或由创作页传入现有引用（loadedBuckets）。'

export function useStudioKnowledgePicker({
  client,
  onApply,
  onClearLoaded,
  loadedCount = 0,
  loadedBuckets = null,
  defaultOpen = false,
  compact = false,
}: StudioKnowledgePickerProps): KnowledgePickerController {
  const uid = useId()
  const panelId = `${uid}-knowledge-panel`
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const aliveRef = useRef(true)
  const seqRef = useRef(0)

  const [open, setOpen] = useState(Boolean(defaultOpen))
  const [entries, setEntries] = useState<KnowledgeDocumentOption[] | null>(null)
  const [selected, setSelected] = useState<Readonly<Record<string, true>>>({})
  const [categories, setCategories] = useState<Readonly<Record<string, KnowledgeReferenceCategory>>>({})
  const [phase, setPhase] = useState<PickerPhase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<readonly LoadedReceiptItem[] | null>(null)
  const [localLoaded, setLocalLoaded] = useState<readonly LoadedKnowledgeReference[] | null>(null)
  const [failures, setFailures] = useState<readonly KnowledgeLoadFailure[]>([])
  const [rechecking, setRechecking] = useState(false)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    if (open && panelRef.current) panelRef.current.focus()
  }, [open])

  const loadedView = resolveLoadedKnowledgeView({
    loadedBuckets,
    loadedCount,
    local: localLoaded,
    previous: localLoaded ?? undefined,
  })
  const currentLoaded = loadedView.entries
  const busy = phase === 'listing' || phase === 'loading' || rechecking
  const selectedCount = Object.keys(selected).length
  const overLimit = selectedCount > MAX_KNOWLEDGE_REFERENCES
  const problemCount = currentLoaded.filter((entry) => isLoadedReferenceProblem(entry.state)).length
    + failures.length

  async function loadIndex(): Promise<void> {
    if (phase === 'listing' || phase === 'loading' || rechecking) return
    const seq = ++seqRef.current
    setPhase('listing')
    setError(null)
    setReceipt(null)
    try {
      const list = await listKnowledgeDocuments(client)
      if (!aliveRef.current || seq !== seqRef.current) return
      setEntries(list)
      setCategories((previous) => mergeListedCategories(list, previous))
      setSelected((previous) => filterListedSelection(list, previous))
      setPhase('ready')
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setPhase('error')
      setError(describePickerError(caught, '读取知识库目录失败，请稍后重试。'))
    }
  }

  function handleTriggerClick(): void {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    void loadIndex()
  }

  function handleToggle(rel: string): void {
    setSelected((previous) => toggleSelectedRel(previous, rel))
  }

  function handleCategoryChange(rel: string, value: string): void {
    setCategories((previous) => updateSelectedCategory(previous, rel, value))
  }

  function handleClearSelection(): void {
    setSelected({})
    setError(null)
    setNotice(null)
  }

  function handleClearLoaded(): void {
    if (phase === 'listing' || phase === 'loading') {
      seqRef.current += 1
      setPhase('idle')
    } else if (rechecking) {
      seqRef.current += 1
      setRechecking(false)
    }
    setLocalLoaded([])
    setFailures([])
    setReceipt(null)
    setError(null)
    setNotice(null)
    onClearLoaded?.()
  }

  async function loadSelections(
    selections: readonly KnowledgePickerLoadSelection[],
    baseLoaded: readonly LoadedKnowledgeReference[],
  ): Promise<void> {
    if (selections.length === 0) return
    const seq = ++seqRef.current
    const categoryByRel: Record<string, KnowledgeReferenceCategory> = {}
    for (const selection of selections) categoryByRel[selection.rel] = selection.category
    setPhase('loading')
    setError(null)
    setNotice(null)
    setReceipt(null)
    try {
      const inspections = await inspectKnowledgeReferences(
        client,
        selections.map((selection) => ({
          rel: selection.rel,
          label: knowledgeDocumentName(selection.rel),
          category: selection.category,
        })),
      )
      if (!aliveRef.current || seq !== seqRef.current) return

      const incoming: LoadedKnowledgeReference[] = []
      const failed: KnowledgeLoadFailure[] = []
      const nextReceipt: LoadedReceiptItem[] = []
      for (const inspection of inspections) {
        const category = categoryByRel[inspection.rel] ?? inspection.category ?? 'material'
        const entry = loadedEntryFromInspection(inspection, category)
        if (entry) {
          incoming.push(entry)
          nextReceipt.push({
            name: entry.reference.label,
            rel: inspection.rel,
            hashPrefix: entry.reference.contentHash
              ? entry.reference.contentHash.slice(0, 8)
              : (entry.reference.version ?? ''),
          })
        } else {
          failed.push(loadFailureFromInspection(inspection, category))
        }
      }

      const merged = mergeLoadedReferences(baseLoaded, incoming)
      const attempted = new Set(selections.map((selection) => selection.rel))
      setLocalLoaded(merged)
      setFailures((previous) => [
        ...previous.filter((failure) => !attempted.has(failure.rel)),
        ...failed,
      ])
      // Keep the old receipt shape for the tests and show only freshly loaded items.
      setReceipt(nextReceipt.length > 0 ? nextReceipt : null)
      if (nextReceipt.length > 0) {
        onApply(loadedReferencesOf(merged), loadedCategoriesOf(merged))
      }
      if (failed.length > 0) {
        const details = failed
          .map((failure) => `${failure.name}（${failure.reason}）`)
          .join('；')
        setError(
          nextReceipt.length > 0
            ? `${nextReceipt.length} 篇已载入；${failed.length} 篇未载入：${details}。失败项保留在清单中，可重试或移除。`
            : `${failed.length} 篇未载入：${details}`,
        )
      }
      setPhase('ready')
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setPhase('error')
      setError(describePickerError(caught, '载入所选资料失败，请稍后重试。'))
    }
  }

  async function handleLoadSelected(): Promise<void> {
    if (busy) return
    const decision = planKnowledgePickerLoad(entries, selected, categories)
    if (!decision.ok) {
      setError(decision.error)
      return
    }
    if (!loadedView.known && loadedView.count > 0) {
      setError(`${UNKNOWN_LOADED_MESSAGE}（当前共 ${loadedView.count} 篇）`)
      return
    }

    const loadedRels = new Set(currentLoaded.map((entry) => loadedReferenceRel(entry.reference)))
    // Explicit category changes on an already loaded document do not need a
    // re-read, but they must not be dropped as a "dead" control either.
    const updatedBase = currentLoaded.map((entry) => {
      const rel = loadedReferenceRel(entry.reference)
      const chosen = decision.plan.chosenCategories[rel]
      return chosen && chosen !== entry.category ? { ...entry, category: chosen } : entry
    })
    const categoryChanged = updatedBase.some((entry, index) => entry !== currentLoaded[index])

    const fresh = decision.plan.selections.filter((selection) => !loadedRels.has(selection.rel))
    if (fresh.length === 0) {
      if (categoryChanged) {
        setLocalLoaded(updatedBase)
        setError(null)
        setNotice('已更新已载入资料的分类，未重复读取资料。')
        onApply(loadedReferencesOf(updatedBase), loadedCategoriesOf(updatedBase))
        return
      }
      setError('勾选的资料已在当前稿中，未重复读取。若需更新版本，请先「重新核对已载入」，或移除后再重新载入。')
      return
    }
    if (currentLoaded.length + fresh.length > MAX_KNOWLEDGE_REFERENCES) {
      setError(
        `当前稿已载入 ${currentLoaded.length} 篇，再载入 ${fresh.length} 篇会超过 ${MAX_KNOWLEDGE_REFERENCES} 篇上限，请先移除部分引用。`,
      )
      return
    }
    if (categoryChanged) {
      setLocalLoaded(updatedBase)
      onApply(loadedReferencesOf(updatedBase), loadedCategoriesOf(updatedBase))
    }
    await loadSelections(fresh, updatedBase)
  }

  function handleRemoveLoaded(rel: string): void {
    if (busy) return
    const remaining = removeLoadedReference(currentLoaded, rel)
    if (remaining.length === currentLoaded.length) return
    setLocalLoaded(remaining)
    setReceipt((previous) => previous ? previous.filter((item) => item.rel !== rel) : previous)
    setFailures((previous) => previous.filter((item) => item.rel !== rel))
    setError(null)
    setNotice(null)
    onApply(loadedReferencesOf(remaining), loadedCategoriesOf(remaining))
  }

  function handleRemoveFailure(rel: string): void {
    if (busy) return
    setFailures((previous) => previous.filter((item) => item.rel !== rel))
    setSelected((previous) => {
      if (!previous[rel]) return previous
      const next = { ...previous }
      delete next[rel]
      return next
    })
    setError(null)
  }

  async function handleRetryFailure(rel: string): Promise<void> {
    if (busy) return
    const failure = failures.find((item) => item.rel === rel)
    if (!failure) return
    if (!loadedView.known && loadedView.count > 0) {
      setError(`${UNKNOWN_LOADED_MESSAGE}（当前共 ${loadedView.count} 篇）`)
      return
    }
    if (currentLoaded.some((entry) => loadedReferenceRel(entry.reference) === rel)) {
      setFailures((previous) => previous.filter((item) => item.rel !== rel))
      setError(null)
      return
    }
    if (currentLoaded.length + 1 > MAX_KNOWLEDGE_REFERENCES) {
      setError(`当前稿已载入 ${currentLoaded.length} 篇，已达 ${MAX_KNOWLEDGE_REFERENCES} 篇上限，请先移除部分引用。`)
      return
    }
    const category = failure.category ?? suggestKnowledgeReferenceCategory(rel)
    await loadSelections([{ rel, category }], currentLoaded)
  }

  async function handleRecheckLoaded(): Promise<void> {
    if (busy) return
    if (!loadedView.known) {
      setError(UNKNOWN_LOADED_MESSAGE)
      return
    }
    if (currentLoaded.length === 0) {
      setNotice('当前稿没有已载入资料可核对。')
      return
    }
    const current = currentLoaded
    const seq = ++seqRef.current
    setRechecking(true)
    setError(null)
    setNotice(null)
    try {
      const inspections = await inspectKnowledgeReferences(
        client,
        current.map((entry) => ({
          rel: loadedReferenceRel(entry.reference),
          label: entry.reference.label,
          category: entry.category,
          expectedHash: entry.reference.contentHash,
        })),
      )
      if (!aliveRef.current || seq !== seqRef.current) return
      // Explicit check only: keep local content and expose the newer version
      // separately for an explicit "adopt latest" decision.
      const updated = applyKnowledgeInspections(current, inspections)
      setLocalLoaded(updated)
      const problems = updated.filter((entry) => isLoadedReferenceProblem(entry.state))
      setNotice(
        problems.length === 0
          ? `已核对 ${updated.length} 篇：均与当前知识库版本一致。`
          : `已核对 ${updated.length} 篇：${updated.length - problems.length} 篇一致，${problems.length} 篇需处理（${problems.map((entry) => `${entry.reference.label || loadedReferenceRel(entry.reference)}：${loadedReferenceStateLabel(entry.state)}`).join('；')}）。未自动替换任何引用。`,
      )
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setError(`无法完成核对：${describePickerError(caught, '请稍后重试')}。本地引用未被删除或替换。`)
    } finally {
      if (aliveRef.current && seq === seqRef.current) setRechecking(false)
    }
  }

  function handleAdoptLatest(rel: string): void {
    if (busy) return
    const next = adoptLatestLoadedReference(currentLoaded, rel)
    if (next === currentLoaded) return
    setLocalLoaded(next)
    setReceipt(null)
    setFailures((previous) => previous.filter((item) => item.rel !== rel))
    setError(null)
    setNotice('已改用该资料在知识库中的当前版本；生成前系统仍会再次核对。')
    onApply(loadedReferencesOf(next), loadedCategoriesOf(next))
  }

  function handleClose(): void {
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    setOpen(false)
    triggerRef.current?.focus()
  }

  return {
    uid,
    panelId,
    compact,
    loadedCount: loadedView.count,
    loadedEntries: currentLoaded,
    loadedKnown: loadedView.known,
    failures,
    notice,
    rechecking,
    problemCount,
    onClearLoaded,
    open,
    entries,
    selected,
    categories,
    phase,
    error,
    receipt,
    busy,
    selectedCount,
    overLimit,
    triggerRef,
    panelRef,
    loadIndex,
    handleTriggerClick,
    handleToggle,
    handleCategoryChange,
    handleClearSelection,
    handleClearLoaded,
    handleLoadSelected,
    handleRemoveLoaded,
    handleRecheckLoaded,
    handleAdoptLatest,
    handleRemoveFailure,
    handleRetryFailure,
    handleClose,
    handleKeyDown,
  }
}
