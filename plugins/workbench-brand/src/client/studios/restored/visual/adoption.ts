/**
 * 视觉结果采用：只接受未过期、已完成且字段经过校验的文字候选。
 *
 * 采用前核对表单指纹、采用后回填草稿并保存历史；回执来源字段沿用原语义。
 */
import { notify } from '../shared/restored.tsx'
import type { StudioActions } from '../../types.ts'
import type { StudioHistoryEntry } from '../shared/history.tsx'
import type { ExecResultState, VisualCandidateField, VisualDraftController } from './config.ts'
import { adoptSummarySuffix } from './model.ts'

export async function adoptVisualResult<T extends object>(
  draft: VisualDraftController<T>,
  actions: StudioActions | undefined,
  setNotice: (message: string) => void,
  result: ExecResultState,
  applyCandidates: (prev: T, candidates: readonly VisualCandidateField[]) => T,
  markAdopted: (fingerprint: string) => void,
): Promise<void> {
  if (result.formFingerprint !== JSON.stringify(draft.data)) {
    notify(actions, '草稿已变更，请重新生成文字方案。', 'warning')
    return
  }
  if (result.phase !== 'done') {
    notify(actions, '只有已完成且返回有效文字的结果才能回填。', 'warning')
    return
  }
  const nextData = applyCandidates(draft.data, result.candidates)
  if (JSON.stringify(nextData) === JSON.stringify(draft.data)) {
    notify(actions, '候选字段为空，未改动当前草稿。', 'warning')
    return
  }
  draft.setData(nextData)
  markAdopted(JSON.stringify(nextData))
  const source: StudioHistoryEntry<T>['source'] = {
    kind: result.edited ? 'manual' : 'ai',
    ...(result.receiptId ? { runId: result.receiptId } : {}),
    ...(result.sessionId ? { sessionId: result.sessionId } : {}),
    ...(result.turn !== undefined ? { turn: result.turn } : {}),
    ...(result.seq !== undefined ? { seq: result.seq } : {}),
  }
  const draftOk = await draft.saveDraftNow(nextData, source, adoptSummarySuffix(result))
  const saved = await draft.saveVersionNow(nextData, source, adoptSummarySuffix(result))
  if (!saved) {
    const message = '已回填到当前草稿，但历史版本保存失败，请勿刷新并稍后重试保存。'
    setNotice(message)
    notify(actions, message, 'error')
    return
  }
  const adoptedRewrite = result.lastMode === 'rewrite'
  const message = draftOk
    ? (adoptedRewrite ? '已采用局部改写结果到当前草稿，并保存为历史版本。' : '已采用文字结果到当前草稿，并保存为历史版本。')
    : (adoptedRewrite
      ? '已采用局部改写结果到当前草稿并保存历史版本；草稿暂存失败，内容仍保留在页面，稍后会自动重试。'
      : '已采用到当前草稿并保存历史版本；草稿暂存失败，内容仍保留在页面，稍后会自动重试。')
  setNotice(message)
  notify(actions, message, draftOk ? 'success' : 'info')
}
