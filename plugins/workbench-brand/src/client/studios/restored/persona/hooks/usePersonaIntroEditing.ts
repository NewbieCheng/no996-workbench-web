/**
 * intro 12 项字段的手工编辑与逐组确认：
 * 只确认已核实的非空白/非「待补充」字段；来源兜底只按真实依据判定；
 * 12 项全部有效确认后交由入口保存创作草稿，不等于写入正式档案。
 */
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import {
  INTRO_GROUPS,
  INTRO_SOURCE_FROM_USER,
  PROFILE_TEXT_MAX,
} from '../options.ts'
import {
  buildIntroEvidence,
  introGroupConfirmError,
  introSourceFor,
  isIntroPending,
} from '../intro.ts'
import { nextIntroGroup } from '../draft.ts'
import type { PersonaProfile } from '../types.ts'

export function usePersonaIntroEditing(args: {
  readonly actions: StudioPageProps['actions']
  readonly draft: PersonaProfile
  readonly introText: string
  readonly introConfirmed: readonly boolean[]
  readonly introSource: readonly string[]
  readonly introTab: number
  readonly introEditIndex: number | null
  readonly introEditValue: string
  readonly materialIds: readonly string[]
  readonly materials: NonNullable<StudioPageProps['context']>['materials'] | undefined
  readonly setDraft: React.Dispatch<React.SetStateAction<PersonaProfile>>
  readonly setIntroConfirmed: React.Dispatch<React.SetStateAction<boolean[]>>
  readonly setIntroSource: React.Dispatch<React.SetStateAction<string[]>>
  readonly setIntroTab: (tab: number) => void
  readonly setIntroEditIndex: (index: number | null) => void
  readonly onAllConfirmed: () => void
}) {
  const {
    actions, draft, introText, introConfirmed, introSource, introTab, introEditIndex,
    introEditValue, materialIds, materials, setDraft, setIntroConfirmed, setIntroSource,
    setIntroTab, setIntroEditIndex, onAllConfirmed,
  } = args

  const introStringOf = (key: keyof PersonaProfile): string => {
    const value = draft[key]
    return typeof value === 'string' ? value : ''
  }

  const saveIntroField = (): void => {
    if (introEditIndex === null) return
    const field = INTRO_GROUPS.flatMap((group) => group.fields)[introEditIndex]
    if (!field) return
    const value = introEditValue.trim().slice(0, PROFILE_TEXT_MAX)
    const pending = isIntroPending(value)
    setDraft((previous) => ({ ...previous, [field.key]: value }))
    setIntroConfirmed((previous) => previous.map((item, i) => i === introEditIndex ? !pending : item))
    setIntroSource((previous) => previous.map((item, i) => i === introEditIndex ? (pending ? '' : INTRO_SOURCE_FROM_USER) : item))
    setIntroEditIndex(null)
  }

  const confirmIntroGroup = (groupIndex: number = introTab): void => {
    const start = groupIndex * 4
    const group = INTRO_GROUPS[groupIndex]
    if (!group) return
    const fields = group.fields.map((field) => introStringOf(field.key))
    setIntroTab(groupIndex)
    const confirmError = introGroupConfirmError(fields, group.fields.map((field) => field.label))
    if (confirmError) {
      notify(actions, confirmError, 'warning')
      return
    }
    // 确认时的来源兜底只按依据判定，绝不把无依据的值写成「来自你的描述」。
    const materialEvidence = (materials ?? [])
      .filter((ref) => materialIds.includes(ref.id))
      .map((ref) => (typeof ref.content === 'string' ? ref.content : ''))
      .filter((text) => text.trim().length > 0)
    const evidence = buildIntroEvidence(introText, draft, introConfirmed, materialEvidence)
    const nextConfirmed = introConfirmed.map((item, i) => i >= start && i < start + 4 ? true : item)
    setIntroConfirmed(nextConfirmed)
    setIntroSource((previous) => previous.map((item, i) =>
      i >= start && i < start + 4 && !item
        ? introSourceFor(introStringOf(group.fields[i - start].key), evidence)
        : item))
    const nextEffective = nextConfirmed.map((item, i) => (
      item && !isIntroPending(introStringOf(INTRO_GROUPS.flatMap((entry) => entry.fields)[i].key))
    ))
    if (nextEffective.every(Boolean)) {
      notify(actions, '12 项信息均已确认', 'ok')
      onAllConfirmed()
    } else {
      const next = nextIntroGroup(nextEffective, groupIndex)
      if (next >= 0) setIntroTab(next)
    }
  }

  return { saveIntroField, confirmIntroGroup }
}
