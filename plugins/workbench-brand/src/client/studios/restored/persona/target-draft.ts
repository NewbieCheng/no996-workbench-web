/**
 * Pure「指哪改」draft for persona intro, template-copy draft and archive fields.
 *
 * Only a bounded excerpt, stable field identity and rewrite instruction leave
 * the page. Confirmation, archive, knowledge templates and sending are not touched.
 */
import { INTRO_FIELD_KEYS } from './intro.ts'
import { INTRO_FIELD_LABELS } from './options.ts'
import type { IntroFieldKey } from './types.ts'

export type PersonaTargetKind = 'intro' | 'templateDraft' | 'field'

export interface PersonaTarget {
  readonly kind: PersonaTargetKind
  /** Stable field key for `kind: 'field'`; positional indexes are never accepted. */
  readonly fieldKey?: IntroFieldKey
  readonly excerpt: string
  readonly mode: 'selection' | 'whole'
}

export interface PersonaTargetResult {
  readonly ok: boolean
  readonly message: string
}

export type PersonaTargetHandler = (target: PersonaTarget) => Promise<PersonaTargetResult>

export interface PersonaTargetMeta {
  readonly label: string
  readonly shortLabel: string
  readonly scope: string
  readonly note: string
}

export interface PersonaTargetExcerpt {
  readonly text: string
  readonly truncated: boolean
}

export const PERSONA_TARGET_EXCERPT_MAX = 600

/** Resolve the fixed label for a stable field key; unknown keys return ''. */
export function personaFieldLabelOfKey(key: unknown): string {
  if (typeof key !== 'string') return ''
  const index = INTRO_FIELD_KEYS.indexOf(key as IntroFieldKey)
  return index >= 0 ? INTRO_FIELD_LABELS[index] ?? '' : ''
}

function oneLine(raw: unknown, max: number): string {
  return typeof raw === 'string'
    ? raw.replace(/\s+/g, ' ').trim().slice(0, max)
    : ''
}

/** Normalize a persona target or source for identity checks without truncation. */
export function normalizePersonaTargetSource(raw: unknown): string {
  return typeof raw === 'string'
    ? raw
      .replace(/\r\n?/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    : ''
}

export function normalizePersonaTargetExcerpt(raw: unknown): PersonaTargetExcerpt {
  const cleaned = normalizePersonaTargetSource(raw)
  const chars = [...cleaned]
  if (chars.length <= PERSONA_TARGET_EXCERPT_MAX) return { text: cleaned, truncated: false }
  return { text: `${chars.slice(0, PERSONA_TARGET_EXCERPT_MAX).join('')}…`, truncated: true }
}

/** Read only a valid forward textarea selection; out-of-range offsets fail closed. */
export function readPersonaTargetSelection(value: string, start: number, end: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return ''
  if (start < 0 || end <= start || end > value.length) return ''
  return value.slice(start, end).trim()
}

export function personaTargetMetaOf(target: PersonaTarget): PersonaTargetMeta {
  if (target.kind === 'intro') {
    return {
      label: '一句话自我介绍',
      shortLabel: '一句话自我介绍',
      scope: target.mode === 'selection' ? '选段' : '整段',
      note: '说明：只修改这段自我介绍；不代表已补全或确认人设档案。',
    }
  }
  if (target.kind === 'templateDraft') {
    return {
      label: '角色草稿（模板副本）',
      shortLabel: '角色草稿',
      scope: target.mode === 'selection' ? '选段' : '整篇',
      note: '说明：仅修改本页角色草稿副本，不改知识库模板；归档仍需另行确认。',
    }
  }
  if (target.kind === 'field') {
    const fieldLabel = personaFieldLabelOfKey(target.fieldKey)
    return {
      label: fieldLabel ? `人设档案 · ${fieldLabel}` : '人设档案',
      shortLabel: fieldLabel || '人设档案',
      scope: target.mode === 'selection' ? '选段' : '整项',
      note: '说明：只修改这一项人设信息；确认、归档与正式档案仍需你单独操作。',
    }
  }
  return {
    label: '人设草稿',
    shortLabel: '人设草稿',
    scope: target.mode === 'selection' ? '选段' : '整篇',
    note: '说明：只带入修改位置与原文，不代表自动修改或保存。',
  }
}

export function buildPersonaTargetDraftText(input: {
  readonly personaTitle: string
  readonly target: PersonaTarget
}): string {
  const meta = personaTargetMetaOf(input.target)
  const persona = oneLine(input.personaTitle, 60) || '人设草稿'
  const normalized = normalizePersonaTargetExcerpt(input.target.excerpt)
  return [
    `〔指哪改｜建立人设 · ${meta.label}｜${meta.scope}〕`,
    `人设：${persona}`,
    meta.note,
    `原文${normalized.truncated ? '（节选）' : ''}：${normalized.text || '（无正文）'}`,
    '请只修改这里：',
  ].join('\n')
}
