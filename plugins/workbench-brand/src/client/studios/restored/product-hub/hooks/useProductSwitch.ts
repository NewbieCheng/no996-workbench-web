/**
 * Active-product switch: flush the current single local draft first, block on
 * loading/conflict/save failure/unstable drafts, and never claim a durable
 * multi-product draft. Other products' modifications stay in this page session.
 */
import { useCallback, useRef } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps, StudioReference } from '../../../types.ts'
import {
  cloneProductForm,
  productEntryKey,
  withProductSource,
  type ProductForm,
  type ProductLocalState,
} from '../../../pages/foundation-model.ts'
import { writeFoundationDraft } from '../../../pages/foundation-store.ts'
import { productDraftHasMeaningfulContent } from '../structured-import.ts'
import type { FlushDraftResult } from './useProductDraft.ts'
import type { ProductHubForm } from '../types.ts'

export function useProductSwitch(args: {
  readonly actions: StudioPageProps['actions']
  readonly context: StudioPageProps['context']
  readonly scopeKey: string
  readonly formRef: { readonly current: ProductHubForm }
  readonly stateRef: { readonly current: ProductLocalState }
  readonly snapshotJsonRef: { readonly current: string }
  readonly flushCurrentDraft: () => Promise<FlushDraftResult>
  readonly setState: (updater: (prev: ProductLocalState) => ProductLocalState) => void
  readonly setNotice: (message: string) => void
  readonly setRunStep: (step: null) => void
  readonly setRunState: (state: 'idle') => void
  readonly setRunMessage: (message: string) => void
  readonly resetExtraction: () => void
  readonly clearSelling: () => void
  readonly clearDocConflict: () => void
}) {
  const {
    actions, context, scopeKey, formRef, stateRef, snapshotJsonRef, flushCurrentDraft, setState,
    setNotice, setRunStep, setRunState, setRunMessage, resetExtraction, clearSelling,
    clearDocConflict,
  } = args
  const switchingRef = useRef(false)

  return useCallback(async (sourceId: string, ref: StudioReference | null): Promise<void> => {
    if (switchingRef.current) return
    if (stateRef.current.sourceId === sourceId) return
    switchingRef.current = true
    try {
      let flush: FlushDraftResult | null = null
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
          ? '正在读取当前空间的草稿与历史，请稍候再切换产品；当前草稿未改变。'
          : flush.reason === 'conflict'
            ? '草稿已在其他窗口更新或存在未解决冲突，已阻止切换产品；请先处理保存冲突，当前修改仍保留在页面。'
            : flush.reason === 'unavailable'
              ? '当前业务存储不可用，未能保存当前单稿，已阻止切换产品；当前修改仍保留在页面。'
              : '保存当前产品单稿失败，已阻止切换产品以免丢稿；当前修改仍保留在页面，请稍后重试。'
        setNotice(message)
        notify(actions, message, 'error')
        return
      }
      if (!stable) {
        const message = '草稿在保存期间仍在变化，已暂不切换产品；请停止输入后稍候再试，当前内容未丢失。'
        setNotice(message)
        notify(actions, message, 'warning')
        return
      }
      const previousHadContent = productDraftHasMeaningfulContent(formRef.current)
      resetExtraction()
      clearSelling()
      clearDocConflict()
      setRunStep(null)
      setRunState('idle')
      setRunMessage('')
      setState((prev) => {
        const key = productEntryKey(sourceId)
        const existed = Boolean(prev.drafts[key])
        let next = withProductSource(prev, sourceId, ref, context)
        if (!existed) {
          const created = next.drafts[key]
          if (created) {
            const fixed: ProductForm = { ...created, materialRefIds: [] }
            next = {
              ...next,
              drafts: { ...next.drafts, [key]: fixed },
              baselines: { ...next.baselines, [key]: cloneProductForm(fixed) },
            }
          }
        }
        writeFoundationDraft(scopeKey, next)
        return next
      })
      if (!flush.persisted && previousHadContent) {
        const message = '当前环境未连接业务存储：原产品草稿只保留在本次页面会话，未能跨刷新保存；已切换产品。'
        setNotice(message)
        notify(actions, message, 'warning')
      }
    } catch {
      const message = '切换产品前保存当前单稿失败，已阻止切换以免丢稿；当前修改仍保留在页面。'
      setNotice(message)
      notify(actions, message, 'error')
    } finally {
      switchingRef.current = false
    }
  }, [
    actions, clearDocConflict, clearSelling, context, flushCurrentDraft, formRef, resetExtraction,
    scopeKey, setNotice, setRunMessage, setRunState, setRunStep, setState, snapshotJsonRef, stateRef,
  ])
}
