/**
 * 预置示例产品导入：账本去重、本地版本落盘与知识库尽力归档。
 * 保留“本地成功 + 知识库失败不阻断、如实提示”的原语义；仅在空空间首次
 * 挂载完成时自动检查一次。
 */
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps, StudioReference } from '../../../types.ts'
import { createStudioKnowledgeClient } from '../../../../studio-knowledge.ts'
import { cloneProductForm, type ProductLocalState } from '../../../pages/foundation-model.ts'
import { writeFoundationDraft } from '../../../pages/foundation-store.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import type { StudioHistoryController } from '../../shared/history.tsx'
import { EMPTY_PRODUCT_FORM } from '../options.ts'
import {
  buildProductArchiveMarkdown,
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
  verifiedDocFromReceipt,
} from '../model.ts'
import {
  buildSeedProductForm,
  emptySeedLedger,
  isBlankProductDraft,
  planSeedImport,
  readSeedLedger,
  shouldAutoSeedProductExamples,
  writeSeedLedger,
  type ProductSeedLedger,
} from '../seed-import.ts'
import type { ProductHubForm } from '../types.ts'

export function useProductSeedImport(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly scopeKey: string
  readonly state: ProductLocalState
  readonly stateRef: { current: ProductLocalState }
  readonly setState: Dispatch<SetStateAction<ProductLocalState>>
  readonly history: Pick<StudioHistoryController<ProductHubForm>, 'status'>
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'save' | 'draft'> }
  readonly hydratedRef: { current: boolean }
  readonly snapshotJson: string
  readonly setNotice: (message: string) => void
}) {
  const { context, actions, scopeKey, state, stateRef, setState, history, historyRef, hydratedRef, snapshotJson, setNotice } = args
  const actionsRef = useRef(actions)
  actionsRef.current = actions
  const hostRef = useRef(context?.products ?? [])
  hostRef.current = context?.products ?? []
  const [seedLedger, setSeedLedger] = useState<ProductSeedLedger | null>(() => readSeedLedger(scopeKey))
  const seedLedgerRef = useRef(seedLedger)
  seedLedgerRef.current = seedLedger
  const seedImportInFlightRef = useRef(false)
  const autoSeedCheckedRef = useRef(false)
  const [seedImporting, setSeedImporting] = useState(false)

  /**
   * 导入预置示例产品：先建本地版本（版本号 + saveVersion），再尽力写入知识库；
   * 知识库失败不回滚本地版本，只在消息里提示稍后在卡片上归档。账本防重复导入。
   */
  const runSeedImport = useCallback(async (reason: 'auto' | 'manual'): Promise<void> => {
    if (seedImportInFlightRef.current) return
    seedImportInFlightRef.current = true
    setSeedImporting(true)
    try {
      const now = Date.now()
      const ledgerNow = readSeedLedger(scopeKey) ?? seedLedgerRef.current
      const draftsNow = stateRef.current.drafts as Record<string, ProductHubForm>
      const hostNames = (hostRef.current ?? []).map((product) => product.label)
      const plan = planSeedImport({ ledger: ledgerNow, drafts: draftsNow, hostNames })
      const entries = [...plan.create, ...plan.retryKnowledge]
      if (entries.length === 0) {
        if (reason === 'manual') {
          const message = '示例产品已在账本中导入，或已有同名产品，暂无需要导入的示例。'
          setNotice(message)
          notify(actionsRef.current, message, 'info')
        }
        return
      }
      const currentBlank = Object.values(draftsNow).every((draft) => isBlankProductDraft(draft))
      const createdForms = new Map<string, ProductHubForm>()
      for (const entry of plan.create) createdForms.set(entry.seed.id, buildSeedProductForm(entry.seed, now))
      if (createdForms.size > 0) {
        const firstId = plan.create[0]!.seed.id
        setState((prev) => {
          const drafts = { ...prev.drafts }
          const baselines = { ...prev.baselines }
          const versions = { ...prev.versions }
          for (const [id, form] of createdForms) {
            drafts[id] = cloneProductForm(form)
            baselines[id] = cloneProductForm(form)
            versions[id] = (prev.versions[id] ?? 0) + 1
          }
          const next: ProductLocalState = {
            ...prev,
            drafts,
            baselines,
            versions,
            ...(currentBlank ? { sourceId: firstId } : {}),
          }
          writeFoundationDraft(scopeKey, next)
          return next
        })
      }
      const ledger: ProductSeedLedger = {
        ...(ledgerNow ?? emptySeedLedger(now)),
        importedAt: ledgerNow?.importedAt || now,
        seedIds: [...new Set([...(ledgerNow?.seedIds ?? []), ...entries.map((entry) => entry.seed.id)])],
        tombstones: ledgerNow?.tombstones ?? [],
      }
      writeSeedLedger(scopeKey, ledger)
      seedLedgerRef.current = ledger
      setSeedLedger(ledger)
      for (const form of createdForms.values()) {
        try {
          await historyRef.current.save(
            historyTitleOf(form),
            form,
            `${historySummaryOf(form)} · 预置示例导入（示例 · 待确认）`,
            { kind: 'manual' },
          )
        } catch {
          // 本地草稿已落盘（writeFoundationDraft）；版本保存失败不阻断导入，消息中如实提示。
        }
      }
      const kbFailed: string[] = []
      for (const entry of entries) {
        const baseForm = createdForms.get(entry.seed.id)
          ?? normalizeProductForm(draftsNow[entry.seed.id] ?? EMPTY_PRODUCT_FORM)
        if (baseForm.knowledgeDoc) continue
        try {
          const receipt = await createStudioKnowledgeClient().saveArchiveDocument({
            mode: 'create',
            dir: '02-项目资料',
            name: `${entry.seed.name} 产品资料`,
            content: buildProductArchiveMarkdown(baseForm, null),
          })
          const verified = verifiedDocFromReceipt(receipt)
          setState((prev) => {
            const current = normalizeProductForm(prev.drafts[entry.seed.id] ?? baseForm)
            if (current.knowledgeDoc) return prev
            const nextForm = normalizeProductForm({ ...current, knowledgeDoc: verified, masterDocRef: verified.rel })
            const next: ProductLocalState = {
              ...prev,
              drafts: { ...prev.drafts, [entry.seed.id]: nextForm },
            }
            writeFoundationDraft(scopeKey, next)
            return next
          })
        } catch {
          kbFailed.push(entry.seed.name)
        }
      }
      const parts: string[] = []
      if (createdForms.size > 0) parts.push(`已导入 ${createdForms.size} 款示例产品（示例 · 待确认）。`)
      if (plan.retryKnowledge.length > 0 && createdForms.size === 0) parts.push('示例产品已在本地草稿中。')
      if (kbFailed.length > 0) {
        parts.push(`「${kbFailed.join('、')}」知识库写入未完成，已保留本地版本，可稍后在卡片上归档。`)
      }
      const message = parts.join('')
      if (message) {
        setNotice(message)
        notify(actionsRef.current, message, kbFailed.length > 0 ? 'warning' : 'ok')
      }
    } catch {
      const message = reason === 'manual'
        ? '导入示例产品失败，本地草稿未受影响，可稍后重试。'
        : '示例产品自动导入失败，可在空列表点「导入示例产品」重试。'
      setNotice(message)
      notify(actionsRef.current, message, 'warning')
    } finally {
      seedImportInFlightRef.current = false
      setSeedImporting(false)
    }
  }, [scopeKey, historyRef, setState, stateRef, setNotice])

  // 首次打开自动导入：宿主与本地均无产品、账本不存在时才触发（只检查一次）。
  useEffect(() => {
    if (autoSeedCheckedRef.current) return
    if (history.status !== 'ready' || !hydratedRef.current) return
    autoSeedCheckedRef.current = true
    const remoteDraft = historyRef.current.draft?.data as ProductHubForm | undefined
    // stateRef still holds this commit's pre-hydration value. Include the
    // durable remote draft so auto-seeding can never race and overwrite it.
    if (!shouldAutoSeedProductExamples({
      hostCount: (hostRef.current ?? []).length,
      hasLedger: Boolean(readSeedLedger(scopeKey) ?? seedLedgerRef.current),
      remoteDraft,
      localDrafts: stateRef.current.drafts as Record<string, ProductHubForm>,
    })) return
    void runSeedImport('auto')
  }, [history.status, scopeKey, runSeedImport, snapshotJson, hydratedRef, stateRef])

  /** 本地种子草稿合成的列表引用（宿主尚未回流时也要能在表内被选中/搜索）。 */
  const seedDraftRefs = useMemo<StudioReference[]>(() => {
    const hostProducts = context?.products ?? []
    const hostIds = new Set(hostProducts.map((product) => product.id))
    const refs: StudioReference[] = []
    for (const [key, draft] of Object.entries(state.drafts)) {
      const seed = (draft as ProductHubForm).seed
      if (!seed || key !== seed.seedId || hostIds.has(seed.seedId)) continue
      refs.push({ id: seed.seedId, label: draft.name.trim() || seed.seedId, hint: seed.subtitle })
    }
    return refs
  }, [context?.products, state.drafts])

  const seedPlan = useMemo(
    () => planSeedImport({
      ledger: seedLedger,
      drafts: state.drafts as Record<string, ProductHubForm>,
      hostNames: (context?.products ?? []).map((product) => product.label),
    }),
    [seedLedger, state.drafts, context?.products],
  )
  const pendingSeedCount = seedPlan.create.length + seedPlan.retryKnowledge.length

  return {
    seedLedger,
    seedImporting,
    runSeedImport,
    seedDraftRefs,
    pendingSeedCount,
  }
}
