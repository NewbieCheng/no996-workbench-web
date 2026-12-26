/**
 * 人设页显式历史动作：手动保存创作草稿、恢复/采用/打开原会话/引用/删除/清空。
 * 采用历史版本只生成新的原版本记录，不修改旧版本；恢复不写入正式档案。
 */
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import type { StudioHistoryEntry, StudioHistoryController } from '../../shared/history.tsx'
import {
  normalizePersonaDraft,
} from '../draft.ts'
import {
  personaReferenceText,
  personaSummaryOf,
  personaTitleOf,
} from '../archive.ts'
import type { PersonaDraft } from '../types.ts'

export function usePersonaHistoryActions(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly historyRef: { readonly current: Pick<StudioHistoryController<PersonaDraft>, 'status' | 'save' | 'remove' | 'clear'> }
  readonly snapshot: PersonaDraft
  readonly snapshotJson: string
  readonly lastSavedJsonRef: { current: string }
  readonly applyDraft: (raw: unknown) => PersonaDraft
  /** Source of the currently edited draft: AI receipt after apply, else manual. */
  readonly getDraftSource?: () => StudioHistoryEntry<PersonaDraft>['source'] | undefined
  /** Records an officially confirmed Session from this work after a real open/reference. */
  readonly onVerifiedSession?: (sessionId: string) => void
  readonly setHistoryDetailOpen: (open: boolean) => void
  readonly setSavingVersion: (saving: boolean) => void
  readonly setSaveState: (state: 'idle' | 'saved' | 'error') => void
  readonly setSaveMessage: (message: string) => void
}) {
  const {
    context, actions, historyRef, snapshot, snapshotJson, lastSavedJsonRef, applyDraft,
    getDraftSource, onVerifiedSession,
    setHistoryDetailOpen, setSavingVersion, setSaveState, setSaveMessage,
  } = args

  async function saveCurrentVersion(): Promise<boolean> {
    if (!context?.studioStorage) {
      const message = '当前未连接业务存储，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'warning')
      return false
    }
    const controller = historyRef.current
    if (controller.status === 'loading') {
      setSaveState('error')
      setSaveMessage('正在读取当前空间的草稿与历史，请稍候再保存。')
      return false
    }
    if (controller.status !== 'ready') {
      const message = '当前业务存储不可用，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'error')
      return false
    }
    setSavingVersion(true)
    setSaveState('idle')
    setSaveMessage('正在保存为创作草稿…')
    try {
      const data = normalizePersonaDraft(snapshot, context)
      const saved = await controller.save(
        personaTitleOf(data),
        data,
        `${personaSummaryOf(data)} · 手动保存`,
        getDraftSource?.() ?? { kind: 'manual' },
      )
      if (!saved) {
        const message = '保存失败，当前内容仍保留在页面，请稍后重试。'
        setSaveState('error')
        setSaveMessage(message)
        notify(actions, message, 'error')
        return false
      }
      const message = '已保存为创作草稿（Studio 草稿历史），可在「历史」中恢复；未写入知识库或正式档案。需要归档请单独使用「保存到知识库…」。'
      setSaveState('saved')
      setSaveMessage(message)
      notify(actions, message, 'ok')
      return true
    } finally {
      setSavingVersion(false)
    }
  }

  function restoreEntry(entry: StudioHistoryEntry<PersonaDraft>): void {
    if (
      typeof window !== 'undefined'
      && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setHistoryDetailOpen(false)
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  async function adoptEntry(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const adopted = normalizePersonaDraft(entry.data, context)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      `${personaTitleOf(adopted)} · 采用版本`,
      adopted,
      `${personaSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setHistoryDetailOpen(false)
    notify(
      actions,
      ok ? '已采用为新的历史版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  function handleContinue(entry: StudioHistoryEntry<PersonaDraft>): void {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '人设账号卡 · 历史原会话')
    if (opened) onVerifiedSession?.(sessionId)
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  async function handleReference(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const content = personaReferenceText(normalizePersonaDraft(entry.data, context))
    if (!content.trim()) {
      notify(actions, '这条历史记录没有可引用的内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, content)
    if (result !== 'failed') onVerifiedSession?.(sessionId)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选人设内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制人设内容，请在官方输入框粘贴后由你发送。'
          : '未能引用人设内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  async function handleDeleteEntry(id: string): Promise<void> {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史版本；当前草稿和原会话不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  async function handleClearHistory(): Promise<void> {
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
