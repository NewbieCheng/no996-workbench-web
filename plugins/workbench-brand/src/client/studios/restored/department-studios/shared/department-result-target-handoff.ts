/**
 * Put a department result's selected excerpt (or whole verified reply) into
 * the exact original session's native composer as a rewrite hint.
 *
 * Uses the existing official draft writer (append, preserves attachments) and
 * never sends, regenerates, changes local review state/history/drafts, or
 * invokes any skill or model.
 */
import type { NativeChatDockHandle } from '../../../../chat/index.ts'
import {
  buildDepartmentResultTargetDraftText,
  departmentResultTargetTitle,
  isDepartmentPanelKind,
  normalizeDepartmentResultExcerpt,
  normalizeDepartmentResultValue,
  type DepartmentResultTarget,
  type DepartmentResultTargetOutcome,
} from './target-draft.ts'
import type { DepartmentPanelKind } from './types.ts'

export interface DepartmentResultTargetDeps {
  readonly kind: DepartmentPanelKind
  readonly result: string
  readonly sessionId?: string | null
  readonly busy: boolean
  readonly chatDock?: Pick<NativeChatDockHandle, 'open' | 'getSnapshot'> | null
  readonly writeDraft?: (sessionId: string, text: string) => boolean
}

function fail(message: string): DepartmentResultTargetOutcome {
  return { ok: false, message }
}

function validTarget(target: DepartmentResultTarget | null | undefined): target is DepartmentResultTarget {
  if (!target || typeof target !== 'object') return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  return typeof target.excerpt === 'string' && Boolean(normalizeDepartmentResultValue(target.excerpt))
}

export async function handoffDepartmentResultTarget(
  deps: DepartmentResultTargetDeps,
  target: DepartmentResultTarget,
): Promise<DepartmentResultTargetOutcome> {
  if (deps.busy) {
    return fail('当前正在生成或核验结果，请稍候再带入修改说明；填写草稿、原回复与历史记录保持不变。')
  }
  if (!isDepartmentPanelKind(deps.kind)) {
    return fail('当前部门结果类型无效，未带入修改说明；填写草稿、原回复与历史记录保持不变。')
  }
  if (!validTarget(target)) {
    return fail('这段结果的选区或目标无效，未带入修改说明；原回复、填写草稿与历史记录保持不变。')
  }
  const sessionId = typeof deps.sessionId === 'string' ? deps.sessionId.trim() : ''
  if (!sessionId) {
    return fail('当前结果没有已核验的来源会话，未带入修改说明；原回复、填写草稿与历史记录保持不变。')
  }
  if (!deps.chatDock
    || typeof deps.chatDock.open !== 'function'
    || typeof deps.chatDock.getSnapshot !== 'function'
    || typeof deps.writeDraft !== 'function') {
    return fail('当前宿主未提供原会话的原生输入框入口，未带入修改说明；原回复、填写草稿与历史记录保持不变。')
  }
  const current = normalizeDepartmentResultValue(deps.result)
  if (!current) {
    return fail('当前没有可带入的核验结果；请先完成生成或核验，原回复、填写草稿与历史记录保持不变。')
  }
  const source = normalizeDepartmentResultValue(target.excerpt)
  if (target.mode === 'whole' ? source !== current : !current.includes(source)) {
    return fail('所选文字已变化，未带入旧修改说明；请重新选择当前结果中的文字后再试，原回复、填写草稿与历史记录保持不变。')
  }

  const draftText = buildDepartmentResultTargetDraftText(deps.kind, target)
  const label = departmentResultTargetTitle(deps.kind)
  try {
    deps.chatDock.open({ presentation: 'dock', target: sessionId, label })
  } catch {
    return fail('未能打开该结果的原生来源会话，未写入修改说明；原回复、填写草稿与历史记录保持不变。')
  }
  let openedSessionId = ''
  try {
    const snapshot = deps.chatDock.getSnapshot()
    const currentTarget = snapshot?.target
    if (currentTarget?.kind === 'session' && typeof currentTarget.sessionId === 'string') {
      openedSessionId = currentTarget.sessionId
    }
  } catch {
    openedSessionId = ''
  }
  if (!openedSessionId || openedSessionId !== sessionId) {
    return fail('未能确认当前原生对话仍是这次结果的来源会话，未写入修改说明；原回复、填写草稿与历史记录保持不变。')
  }

  let written = false
  try {
    written = deps.writeDraft(sessionId, draftText) === true
  } catch {
    written = false
  }
  if (!written) {
    return fail('原会话原生输入框未接受这次修改说明，尚未发送；原回复、填写草稿与历史记录保持不变。')
  }
  return {
    ok: true,
    message: '已将修改位置与原回复节选放到原会话原生输入框（保留已有草稿与附件），尚未发送；请补充修改要求后自行发送。',
  }
}
