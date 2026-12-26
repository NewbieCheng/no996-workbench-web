/**
 * Local "new product" draft slot flow: the page has exactly one `__new__`
 * draft bucket. Opening the dialog is free; submitting first flushes the current
 * single draft (blocking on failure) and requires explicit in-page confirmation
 * before replacing existing `__new__` content. Only TXT/MD files are read;
 * other files are rejected and never attached.
 */
import { useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import { cloneProductForm, productEntryKey, type ProductLocalState } from '../../../pages/foundation-model.ts'
import { writeFoundationDraft } from '../../../pages/foundation-store.ts'
import { EMPTY_PRODUCT_FORM } from '../options.ts'
import { normalizeProductForm, PRODUCT_INTAKE_LIMIT } from '../model.ts'
import { productDraftHasMeaningfulContent } from '../structured-import.ts'
import type { ProductHubForm } from '../types.ts'
import type { FlushDraftResult } from './useProductDraft.ts'
import type { Dispatch, SetStateAction } from 'react'

export interface ProductCreateFlowDeps {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly formRef: { current: ProductHubForm }
  readonly snapshotJsonRef: { current: string }
  readonly stateRef: { current: ProductLocalState }
  readonly setState: Dispatch<SetStateAction<ProductLocalState>>
  readonly scopeKey: string
  readonly flushCurrentDraft: () => Promise<FlushDraftResult>
  readonly resetExtraction: () => void
  readonly clearSellingCandidates: () => void
  readonly clearDocConflict: () => void
  readonly setRunStep: (step: null) => void
  readonly setRunState: (state: 'idle') => void
  readonly setRunMessage: (message: string) => void
  readonly setNotice: (message: string) => void
  readonly selectAnalysisStep: (step: number) => void
  readonly setStageOpen: (open: boolean) => void
}

export function useProductCreateFlow(deps: ProductCreateFlowDeps) {
  const {
    context, actions, formRef, snapshotJsonRef, stateRef, setState, scopeKey, flushCurrentDraft,
    resetExtraction, clearSellingCandidates, clearDocConflict, setRunStep, setRunState,
    setRunMessage, setNotice, selectAnalysisStep, setStageOpen,
  } = deps
  const [createOpen, setCreateOpen] = useState(false)
  const [createText, setCreateText] = useState('')
  const [createAttachments, setCreateAttachments] = useState<string[]>([])
  const [pendingCreateOverwrite, setPendingCreateOverwrite] = useState<boolean | null>(null)
  const createFileRef = useRef<HTMLInputElement | null>(null)
  const creatingRef = useRef(false)

  const closeCreate = (): void => {
    setCreateOpen(false)
    setPendingCreateOverwrite(null)
  }

  const startNewProduct = (): void => {
    setCreateText('')
    setCreateAttachments([])
    setPendingCreateOverwrite(null)
    setCreateOpen(true)
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        const el = document.getElementById('product-create-text')
        el?.focus()
      })
    }
  }

  /** Only TXT/MD are read as text; other files are rejected and never attached/sent. */
  const handleCreateFiles = async (files: FileList | null): Promise<void> => {
    if (!files || files.length === 0) return
    const texts: string[] = []
    const others: string[] = []
    for (const file of Array.from(files)) {
      const readable = /\.(txt|md)$/i.test(file.name)
      if (readable) {
        try { texts.push(await file.text()) } catch { others.push(file.name) }
      } else {
        others.push(file.name)
      }
    }
    if (texts.length > 0) {
      const joined = texts.join('\n\n')
      setCreateText((prev) => `${prev ? `${prev.trimEnd()}\n\n` : ''}${joined}`.slice(0, PRODUCT_INTAKE_LIMIT))
    }
    if (others.length > 0) setCreateAttachments((prev) => [...prev, ...others])
    if (others.length > 0) {
      const message = `未读取也未附加以下文件：${others.join('、')}。当前仅支持 TXT/MD 文本；PDF、DOCX、XLSX、CSV 与图片暂未支持解析。`
      setNotice(message)
      notify(actions, message, 'warning')
    }
  }

  const commitCreate = (openStage: boolean, forceOverwrite: boolean): void => {
    const text = createText.trim()
    const existingNew = stateRef.current.drafts.__new__ as ProductHubForm | undefined
    const hasExistingNew = Boolean(existingNew && productDraftHasMeaningfulContent(existingNew))
    if (hasExistingNew && !forceOverwrite) {
      setPendingCreateOverwrite(openStage)
      return
    }
    void (async () => {
      if (creatingRef.current) return
      creatingRef.current = true
      try {
        let flush: FlushDraftResult | null = null
        if (stateRef.current.sourceId !== '') {
          let stable = false
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const before = snapshotJsonRef.current
            flush = await flushCurrentDraft()
            if (!flush.ok) break
            if (snapshotJsonRef.current === before) {
              stable = true
              break
            }
          }
          if (!flush) return
          if (!flush.ok) {
            const message = flush.reason === 'loading'
              ? '正在读取当前空间的草稿与历史，请稍候再新建产品；当前草稿未改变。'
              : flush.reason === 'conflict'
                ? '草稿已在其他窗口更新或存在未解决冲突，已阻止新建产品；当前修改仍保留在页面。'
                : flush.reason === 'unavailable'
                  ? '当前业务存储不可用，未能保存当前单稿，已阻止新建产品；当前修改仍保留在页面。'
                  : '保存当前产品单稿失败，已阻止新建产品以免丢稿；当前修改仍保留在页面，请稍后重试。'
            setNotice(message)
            notify(actions, message, 'error')
            return
          }
          if (!stable) {
            const message = '草稿在保存期间仍在变化，已暂不新建产品；请停止输入后稍候再试，当前内容未丢失。'
            setNotice(message)
            notify(actions, message, 'warning')
            return
          }
        }
        const previousHadContent = Boolean(
          stateRef.current.sourceId !== ''
          && productDraftHasMeaningfulContent(formRef.current),
        )
        const now = Date.now()
        const fresh = normalizeProductForm({
          ...EMPTY_PRODUCT_FORM,
          materialRefIds: [],
          ...(text
            ? { intake: { text: createText.slice(0, PRODUCT_INTAKE_LIMIT), updatedAt: now } }
            : {}),
        })
        resetExtraction()
        clearSellingCandidates()
        clearDocConflict()
        setRunStep(null)
        setRunState('idle')
        setRunMessage('')
        setState((prev) => {
          const key = productEntryKey('')
          const next = {
            ...prev,
            sourceId: '',
            drafts: { ...prev.drafts, [key]: cloneProductForm(fresh) },
            baselines: { ...prev.baselines, [key]: cloneProductForm(fresh) },
            versions: { ...prev.versions, [key]: 0 },
          }
          writeFoundationDraft(scopeKey, next)
          return next
        })
        closeCreate()
        setCreateText('')
        setCreateAttachments([])
        if (flush && !flush.persisted && previousHadContent) {
          const message = '当前环境未连接业务存储：原产品草稿只保留在本次页面会话，未能跨刷新保存；已新建本地草稿。'
          setNotice(message)
          notify(actions, message, 'warning')
        }
        if (openStage) {
          selectAnalysisStep(0)
          setStageOpen(true)
        }
      } finally {
        creatingRef.current = false
      }
    })()
  }

  const submitCreate = (openStage: boolean): void => commitCreate(openStage, false)
  const confirmOverwriteCreate = (openStage: boolean): void => {
    setPendingCreateOverwrite(null)
    commitCreate(openStage, true)
  }

  return {
    createOpen,
    createText,
    setCreateText,
    createAttachments,
    createFileRef,
    pendingCreateOverwrite,
    setPendingCreateOverwrite,
    startNewProduct,
    handleCreateFiles,
    submitCreate,
    confirmOverwriteCreate,
    closeCreate,
  }
}
