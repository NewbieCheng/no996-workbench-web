/**
 * Stateful picker controller: explicit listing, selection, load/apply and
 * stale-response/unmount guards. Nothing is fetched until the user opens the
 * picker or explicitly refreshes/loads; only checked documents are read.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import {
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import { listKnowledgeDocuments } from './refs-list.ts'
import { loadKnowledgeReferences } from './refs-load.ts'
import type {
  LoadedReceiptItem,
  PickerPhase,
  StudioKnowledgePickerProps,
} from './picker-types.ts'
import {
  buildLoadedReceipt,
  describePickerError,
  filterListedSelection,
  mergeListedCategories,
  planKnowledgePickerLoad,
  toggleSelectedRel,
  updateSelectedCategory,
} from './picker-state.ts'

export interface KnowledgePickerController {
  readonly uid: string
  readonly panelId: string
  readonly compact: boolean
  readonly loadedCount: number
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
  readonly handleClose: () => void
  readonly handleKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void
}

export function useStudioKnowledgePicker({
  client,
  onApply,
  onClearLoaded,
  loadedCount = 0,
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
  const [receipt, setReceipt] = useState<readonly LoadedReceiptItem[] | null>(null)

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

  const busy = phase === 'listing' || phase === 'loading'
  const selectedCount = Object.keys(selected).length
  const overLimit = selectedCount > MAX_KNOWLEDGE_REFERENCES

  async function loadIndex(): Promise<void> {
    if (phase === 'listing' || phase === 'loading') return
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
  }

  function handleClearLoaded(): void {
    if (phase === 'listing' || phase === 'loading') {
      seqRef.current += 1
      setPhase('idle')
    }
    setReceipt(null)
    setError(null)
    onClearLoaded?.()
  }

  async function handleLoadSelected(): Promise<void> {
    if (phase === 'listing' || phase === 'loading') return
    const decision = planKnowledgePickerLoad(entries, selected, categories)
    if (!decision.ok) {
      setError(decision.error)
      return
    }
    const seq = ++seqRef.current
    const { chosenCategories, selections } = decision.plan
    setPhase('loading')
    setError(null)
    setReceipt(null)
    try {
      const references = await loadKnowledgeReferences(client, selections)
      if (!aliveRef.current || seq !== seqRef.current) return
      setReceipt(buildLoadedReceipt(references))
      setPhase('ready')
      onApply(references, chosenCategories)
    } catch (caught) {
      if (!aliveRef.current || seq !== seqRef.current) return
      setPhase('error')
      setError(describePickerError(caught, '载入所选资料失败，请稍后重试。'))
    }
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
    loadedCount,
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
    handleClose,
    handleKeyDown,
  }
}
