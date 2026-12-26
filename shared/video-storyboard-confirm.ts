/** P4-20 分镜确认：确认绑定分镜版本与逐镜摘要，任一镜修改即过期。 */
import { digest, nonEmpty, shotDigest, storyboardVersionOf, validateStoryboard, type StoryboardDraft, type StoryboardIssue } from './video-storyboard-model.ts'
export const STORYBOARD_CONFIRMATION_SCOPE = 'storyboard-to-video' as const
export interface StoryboardConfirmation {
  readonly id: string; readonly storyboardVersion: string
  /** 仅授权「分镜转视频/交接」，不授权剪辑或导出。 */
  readonly scope: typeof STORYBOARD_CONFIRMATION_SCOPE
  readonly confirmedBy: string; readonly confirmedAt: string
  readonly shotDigests: Readonly<Record<string, string>>
}
export type ConfirmStoryboardResult =
  | { readonly ok: true; readonly confirmation: StoryboardConfirmation }
  | { readonly ok: false; readonly code: 'storyboard-incomplete' | 'confirmer-required'; readonly message: string; readonly issues: readonly StoryboardIssue[] }
export function confirmStoryboard(storyboard: StoryboardDraft, input: { readonly confirmedBy: string; readonly confirmedAt: string }): ConfirmStoryboardResult {
  const issues = validateStoryboard(storyboard)
  if (issues.length > 0) return { ok: false, code: 'storyboard-incomplete', message: '分镜未通过校验（缺项、缺图或台词未确认等），不能确认转视频。', issues }
  if (!nonEmpty(input.confirmedBy) || !nonEmpty(input.confirmedAt)) return { ok: false, code: 'confirmer-required', message: '确认缺少确认人或确认时间。', issues: [] }
  const storyboardVersion = storyboardVersionOf(storyboard)
  const shotDigests: Record<string, string> = {}
  for (const shot of storyboard.shots) shotDigests[shot.id] = shotDigest(shot)
  const confirmedBy = input.confirmedBy.trim()
  const confirmedAt = input.confirmedAt.trim()
  return {
    ok: true,
    confirmation: {
      id: digest('confirm', { storyboardVersion, confirmedBy, confirmedAt, shotDigests }),
      storyboardVersion, scope: STORYBOARD_CONFIRMATION_SCOPE, confirmedBy, confirmedAt, shotDigests,
    },
  }
}
export interface ConfirmationStatus {
  readonly current: boolean
  readonly reason: 'current' | 'missing' | 'version-mismatch' | 'shot-changed'
  readonly changedShotIds: readonly string[]
  readonly storyboardVersion: string
}
/** 任何一镜的内容（含配图、台词、缺项、素材、时长）变化都会使原确认过期。 */
export function confirmationStatus(storyboard: StoryboardDraft, confirmation: StoryboardConfirmation | null | undefined): ConfirmationStatus {
  const storyboardVersion = storyboardVersionOf(storyboard)
  if (!confirmation) return { current: false, reason: 'missing', changedShotIds: [], storyboardVersion }
  const currentDigests = new Map(storyboard.shots.map((shot) => [shot.id, shotDigest(shot)]))
  const changed = new Set<string>()
  for (const [shotId, confirmedDigest] of Object.entries(confirmation.shotDigests)) {
    if (currentDigests.get(shotId) !== confirmedDigest) changed.add(shotId)
  }
  for (const shotId of currentDigests.keys()) {
    if (!(shotId in confirmation.shotDigests)) changed.add(shotId)
  }
  const changedShotIds = [...changed].sort()
  if (confirmation.scope !== STORYBOARD_CONFIRMATION_SCOPE || changedShotIds.length > 0) return { current: false, reason: 'shot-changed', changedShotIds, storyboardVersion }
  if (confirmation.storyboardVersion !== storyboardVersion) return { current: false, reason: 'version-mismatch', changedShotIds: [], storyboardVersion }
  return { current: true, reason: 'current', changedShotIds: [], storyboardVersion }
}
