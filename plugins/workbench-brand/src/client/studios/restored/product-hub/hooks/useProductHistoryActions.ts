/**
 * 产品中心的显式历史动作：手动保存版本、历史恢复/采用/继续/引用/删除/清空。
 *
 * 草稿自动暂存仍由 useProductDraft 独管；本 Hook 只在用户动作时写入新版本，
 * 沿用原确认、通知与“恢复不改变原历史版本”的语义。
 */
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import type { StudioViewMode, StudioHistoryEntry, StudioHistoryController } from '../../shared/history.tsx'
import { cloneProductForm, productEntryKey, type ProductLocalState } from '../../../pages/foundation-model.ts'
import {
  rememberFoundationProductChoice,
  writeFoundationDraft,
} from '../../../pages/foundation-store.ts'
import type { Dispatch, SetStateAction } from 'react'
import {
  historySummaryOf,
  historyTitleOf,
  normalizeProductForm,
} from '../model.ts'
import type { ProductHubForm } from '../types.ts'

export function useProductHistoryActions(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly historyRef: { readonly current: Pick<StudioHistoryController<ProductHubForm>, 'status' | 'save' | 'remove' | 'clear'> }
  readonly validation: { readonly ok: boolean; readonly error?: string | null }
  readonly form: ProductHubForm
  readonly snapshotJson: string
  readonly lastSavedJsonRef: { current: string }
  readonly applyDraft: (raw: unknown) => ProductHubForm
  readonly setState: Dispatch<SetStateAction<ProductLocalState>>
  readonly scopeKey: string
  readonly stateSourceId: string
  readonly setView: (view: StudioViewMode) => void
  readonly setNotice: (message: string) => void
}) {
  const {
    context, actions, historyRef, validation, form, snapshotJson, lastSavedJsonRef, applyDraft,
    setState, scopeKey, stateSourceId, setView, setNotice,
  } = args

  const saveCurrentVersion = async (): Promise<boolean> => {
    if (!validation.ok) {
      const message = validation.error || '请先填写产品名称。'
      setNotice(message)
      notify(actions, message, 'warning')
      return false
    }
    if (!context?.studioStorage) {
      const message = '当前未连接业务存储，未保存为历史版本；内容仍保留在页面。'
      setNotice(message)
      notify(actions, message, 'warning')
      return false
    }
    const controller = historyRef.current
    if (controller.status === 'loading') {
      const message = '正在读取当前空间的草稿与历史，请稍候再保存。'
      setNotice(message)
      return false
    }
    if (controller.status !== 'ready') {
      const message = '当前业务存储不可用，未保存为历史版本；内容仍保留在页面。'
      setNotice(message)
      notify(actions, message, 'error')
      return false
    }
    const data = normalizeProductForm(form)
    const saved = await controller.save(
      historyTitleOf(data),
      data,
      `${historySummaryOf(data)} · 手动保存`,
      { kind: 'manual' },
    )
    if (!saved) {
      const message = '保存失败，当前内容仍保留在页面，请稍后重试。'
      setNotice(message)
      notify(actions, message, 'error')
      return false
    }
    setState((prev) => {
      const key = productEntryKey(prev.sourceId)
      const next: ProductLocalState = {
        ...prev,
        baselines: { ...prev.baselines, [key]: cloneProductForm(data) },
        versions: { ...prev.versions, [key]: (prev.versions[key] ?? 0) + 1 },
      }
      writeFoundationDraft(scopeKey, next)
      return next
    })
    rememberFoundationProductChoice(scopeKey, stateSourceId)
    const message = '已保存到当前空间的创作历史（手动版本）；未写入知识库或 MyBrain。'
    setNotice(message)
    notify(actions, message, 'ok')
    return true
  }

  const restoreEntry = (entry: StudioHistoryEntry<ProductHubForm>): void => {
    const entryOwner = normalizeProductForm(entry.data).draftOwner ?? ''
    const currentOwner = productEntryKey(stateSourceId)
    const crossOwner = Boolean(entryOwner && entryOwner !== currentOwner)
    if (
      typeof window !== 'undefined'
      && (snapshotJson !== lastSavedJsonRef.current || crossOwner)
      && !window.confirm(
        crossOwner
          ? `该历史版本属于另一产品/本地新建草稿（${entryOwner}）；恢复会把内容写入当前产品草稿并替换当前页面内容，原历史版本不会改变。继续吗？`
          : '当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？',
      )
    ) {
      return
    }
    applyDraft(entry.data)
    setView('work')
    setNotice('已恢复为当前页面副本；原历史版本保持不变。')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<ProductHubForm>): Promise<void> => {
    const adopted = normalizeProductForm(entry.data)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      `${adopted.name.trim() || '产品草稿'} · 采用版本`,
      adopted,
      `${historySummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setView('work')
    if (ok) {
      const message = '已采用为新的历史版本；旧版本仍保留。'
      setNotice(message)
      notify(actions, message, 'ok')
    } else {
      const message = '采用版本保存失败，当前页面仍保留恢复内容。'
      setNotice(message)
      notify(actions, message, 'error')
    }
  }

  const handleContinue = (entry: StudioHistoryEntry<ProductHubForm>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '产品中心 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<ProductHubForm>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeProductForm(entry.data)
    const filled = old.sellingPoints.filter((point) => point.text.trim() || point.evidence.trim())
    const lines = [
      old.name.trim(),
      ...filled.map((point, index) => {
        const text = point.text.trim() || '（卖点内容空白）'
        const evidence = point.evidence.trim()
        return `${index + 1}. ${text}${evidence ? `（依据：${evidence}）` : ''}`
      }),
    ].filter(Boolean)
    const content = lines.join('\n').trim()
    if (!content) {
      notify(actions, '这条历史记录没有可引用的产品卖点内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, content)
    notify(
      actions,
      result === 'referenced'
        ? '已将产品卖点放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制产品卖点，请在官方输入框粘贴后由你发送。'
          : '未能引用产品卖点，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史版本；当前草稿和原会话不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  return {
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
  }
}
