/**
 * Pure orchestration for carrying one persona text modification request to the
 * native chat. Does not save, confirm, archive, alter knowledge templates or send.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildPersonaTargetDraftText,
  normalizePersonaTargetExcerpt,
  personaFieldLabelOfKey,
  normalizePersonaTargetSource,
  personaTargetMetaOf,
  type PersonaTarget,
  type PersonaTargetKind,
  type PersonaTargetResult,
} from './target-draft.ts'

export interface PersonaTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly personaTitle: string
  readonly running: boolean
  /** Exact official Session already verified for this work; never a borrowed current chat. */
  readonly targetSessionId?: string | null
  /** Latest text for this intro, template-copy draft or archive field. */
  readonly getTargetText: (target: PersonaTarget) => string | null | undefined
}

const TARGET_KINDS: readonly PersonaTargetKind[] = ['intro', 'templateDraft', 'field']

function validPersonaTarget(target: PersonaTarget | null | undefined): target is PersonaTarget {
  if (!target || typeof target !== 'object') return false
  if (!TARGET_KINDS.includes(target.kind)) return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  if (typeof target.excerpt !== 'string' || !target.excerpt.trim()) return false
  if (target.kind === 'field') {
    if (!personaFieldLabelOfKey(target.fieldKey)) return false
  }
  return true
}

function invalidOutcome(): PersonaTargetResult {
  return { ok: false, message: '这段人设内容不完整，未带入修改说明；当前草稿、确认状态与正式档案保持不变。' }
}

export async function handoffPersonaTarget(
  deps: PersonaTargetDeps,
  target: PersonaTarget,
): Promise<PersonaTargetResult> {
  const targetSessionId = typeof deps.targetSessionId === 'string' && deps.targetSessionId.trim()
    ? deps.targetSessionId.trim()
    : ''
  if (deps.running) {
    return { ok: false, message: '当前有 AI 任务正在执行或等待回填，请稍候再带入修改说明；人设草稿与档案保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；人设草稿与档案保持不变。' }
  }
  if (!targetSessionId) {
    return {
      ok: false,
      message: '尚未绑定本作品已核验的原生会话；请先完成本页生成或从本页历史打开原会话，再使用「指哪改」。未带入修改说明，当前草稿与档案保持不变。',
    }
  }
  if (!validPersonaTarget(target)) return invalidOutcome()
  let latestRaw: string | null | undefined
  try {
    latestRaw = deps.getTargetText(target)
  } catch {
    return { ok: false, message: '无法核对当前人设文字，未带入旧修改说明；人设草稿与档案保持不变。' }
  }
  const source = normalizePersonaTargetSource(target.excerpt)
  const current = normalizePersonaTargetSource(latestRaw)
  if (!source || !current) {
    return { ok: false, message: '这段或这项人设内容当前不存在或为空，未带入修改说明；请重新选择。' }
  }
  if (target.mode === 'whole' ? source !== current : !current.includes(source)) {
    return { ok: false, message: '所选人设文字已变化，未带入旧修改说明；请重新选择当前草稿中的文字后再试，草稿、确认状态与正式档案保持不变。' }
  }
  const meta = personaTargetMetaOf(target)
  const personaTitle = deps.personaTitle.replace(/\s+/g, ' ').trim().slice(0, 60)
  const bounded = normalizePersonaTargetExcerpt(source).text
  const itemId = target.kind === 'field'
    ? `persona-field-${target.fieldKey}`
    : target.kind === 'templateDraft'
      ? 'persona-template-draft'
      : 'persona-intro'
  const draftText = buildPersonaTargetDraftText({
    personaTitle,
    target: { ...target, excerpt: source },
  })
  const ok = await handoffDraft(deps.actions, {
    pageId: 'persona',
    methodId: 'persona-targeted-selection',
    title: `${personaTitle || '人设草稿'} · ${meta.shortLabel}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${meta.label}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
    targetSessionId,
  })
  if (!ok) {
    notify(deps.actions, '未能把人设修改说明带入原生对话，当前草稿、确认状态与正式档案保持不变。', 'warning')
    return { ok: false, message: '未能把人设修改位置带到原生对话；当前草稿、确认状态与正式档案保持不变。' }
  }
  notify(deps.actions, '已把人设修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
