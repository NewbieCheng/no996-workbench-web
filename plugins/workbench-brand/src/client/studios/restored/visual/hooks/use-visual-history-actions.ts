/**
 * 视觉四页历史操作：恢复副本、采用版本、打开/引用原会话、删除与清空。
 *
 * 恢复/采用/清空沿用原有未保存确认与真实宿主回调，不改变历史键与提示语义。
 */
import { notify } from '../../shared/restored.tsx'
import type { StudioHistoryEntry, StudioViewMode } from '../../shared/history.tsx'
import type { StudioActions, StudioContext } from '../../../types.ts'
import type { VisualDraftController, VisualHistoryActions, VisualPageMeta } from '../config.ts'

export function useVisualHistoryActions<T extends object>(params: {
  readonly label: string
  readonly context: StudioContext | undefined
  readonly actions: StudioActions | undefined
  readonly draft: VisualDraftController<T>
  readonly normalize: (raw: unknown, context?: StudioContext) => T
  readonly describe: (data: T, context?: StudioContext) => VisualPageMeta
  readonly referenceText: (data: T, context?: StudioContext) => string
  readonly setView: (view: StudioViewMode) => void
}): VisualHistoryActions<T> {
  const { label, context, actions, draft, normalize, describe, referenceText, setView } = params

  const restoreEntry = (entry: StudioHistoryEntry<T>): void => {
    if (
      typeof window !== 'undefined'
      && draft.isDirty()
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    draft.applyDraft(entry.data)
    setView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const adopted = normalize(entry.data, context)
    draft.applyDraft(adopted)
    const meta = describe(adopted, context)
    const saved = await draft.saveVersionNow(adopted, {
      kind: 'restored',
      ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}),
    })
    setView('work')
    notify(
      actions,
      saved
        ? `已采用「${meta.title}」为新的页面版本；旧版本仍保留。`
        : '采用版本保存失败，当前页面仍保留恢复内容。',
      saved ? 'success' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<T>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, `${label} · 历史原会话`)
    notify(
      actions,
      opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。',
      opened ? 'info' : 'error',
    )
  }

  const handleReference = async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const normalized = normalize(entry.data, context)
    const text = referenceText(normalized, context).trim()
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文字内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选文字放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选文字，请在官方输入框粘贴后由你发送。'
          : '未能引用所选文字，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDelete = async (id: string): Promise<void> => {
    const ok = await draft.removeEntry(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClear = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await draft.clearEntries()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  return { restoreEntry, adoptEntry, handleContinue, handleReference, handleDelete, handleClear }
}
