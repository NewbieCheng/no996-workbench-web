import { sample, type Form } from './model.ts'
import { reviewEngine } from './review-engine.ts'
import type { Version } from './revision-model.ts'
import {
  contextSignature,
  createApplySampleConfirmation,
  createClearDraftConfirmation,
  createImportOverwriteConfirmation,
  createRebuildConfirmation,
  type ConfirmSnapshot,
  type PendingConfirmation,
} from './confirmation.ts'

export type StartCommit = {
  context: string
  versions: Record<number, Version>
  active: number
}

export type StartPlan = { error: string } | { commit: StartCommit; confirmation?: PendingConfirmation }

export type StartState = {
  form: Form
  versions: Record<number, Version>
  active: number | null
  context: string
}

/** 进入审核的纯判定：校验顺序与旧实现一致，仅在确需重建时生成确认意图。 */
export function planStart(state: StartState): StartPlan {
  const { form, versions } = state
  const engine = reviewEngine(form, state.active ?? 0)
  if (!engine.health() && !form.platformCheck && !form.adCheck) {
    return { error: '请至少选择一项审核范围。' }
  }
  if (!form.body.trim()) return { error: '请粘贴正文，或点击下方的示例文案。' }
  if (!form.selected.length && form.platformCheck) return { error: '请至少选择一个发布平台。' }
  if (engine.original.length > 15000) {
    return { error: '本地体验每次最多检查 15,000 字，请分段提交。未截断原稿。' }
  }

  const nextContext = contextSignature(form)
  const changed = state.context !== nextContext
  const selected = form.selected.length ? form.selected : [3]
  const drafts = changed ? ({} as Record<number, Version>) : { ...versions }
  for (const index of selected) {
    drafts[index] ??= { text: engine.original, undo: [], checked: false, edits: {} }
  }
  const commit: StartCommit = { context: nextContext, versions: drafts, active: selected[0] }
  const dirtyDrafts = Object.values(versions).some((version) => version.undo.length > 0)
  if (changed && dirtyDrafts) {
    const snapshot: ConfirmSnapshot = {
      form,
      versions,
      active: state.active,
      context: state.context,
    }
    return { commit, confirmation: createRebuildConfirmation(snapshot) }
  }
  return { commit }
}

export function planImportOverwrite(form: Form, text: string) {
  return {
    confirmation: createImportOverwriteConfirmation(form, text),
    change: { body: text } as Partial<Form>,
  }
}

export function planClearDraft(form: Form) {
  return {
    confirmation: createClearDraftConfirmation(form),
    change: { title: '', body: '' } as Partial<Form>,
  }
}

export function planApplySample(form: Form, index: number) {
  return {
    confirmation: createApplySampleConfirmation(form, index),
    change: sample(index),
  }
}
