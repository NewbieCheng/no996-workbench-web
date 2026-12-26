/** P4-20 默认手动交接：只复制/带入清单，不自动发送、新建、渲染或导出。 */
import { storyboardVersionOf, totalDurationOf, validateStoryboard, type StoryboardDraft, type StoryboardIssue } from './video-storyboard-model.ts'
import { confirmationStatus, type StoryboardConfirmation } from './video-storyboard-confirm.ts'
export const MANUAL_VIDEO_ENTRY = Object.freeze({ label: '打开视频创作台（手动）', panelId: 'no996-openfilm', autoOpen: false as const })
export const HANDOFF_EFFECTS = Object.freeze({ autoCreate: false as const, autoRender: false as const, autoSend: false as const, autoExport: false as const })
export interface ManualHandoffStep {
  readonly id: 'copy' | 'open-studio' | 'select' | 'verify' | 'send'
  readonly label: string; readonly detail: string; readonly done: false
}
export interface ManualHandoffChecklist {
  readonly ready: true; readonly mode: 'manual'; readonly verification: '未核验'
  readonly storyboardVersion: string; readonly title: string
  readonly shotCount: number; readonly totalDurationSec: number
  readonly copyText: string; readonly steps: readonly ManualHandoffStep[]
  readonly entry: typeof MANUAL_VIDEO_ENTRY; readonly effects: typeof HANDOFF_EFFECTS
}
export type HandoffIssue =
  | StoryboardIssue
  | { readonly code: 'confirmation-required' | 'confirmation-stale'; readonly message: string; readonly shotIds?: readonly string[] }
export interface DraftOnlyHandoff {
  readonly ready: false; readonly state: 'draft-only'; readonly message: string
  readonly issues: readonly HandoffIssue[]
}
export type ManualHandoffResult = ManualHandoffChecklist | DraftOnlyHandoff
/** 复制给用户或带入对话的已确认分镜文本；不自动发送，不构成导出指令。 */
export function buildStoryboardCopyText(storyboard: StoryboardDraft): string {
  const version = storyboardVersionOf(storyboard)
  const lines = [
    '【已确认视频分镜交接单】',
    `标题：${storyboard.title.trim() || '未命名视频'}`,
    `分镜版本：${version}`,
    `总时长：${totalDurationOf(storyboard)} 秒（目标 ${storyboard.targetDurationSec} 秒）`,
    `镜头数：${storyboard.shots.length}`,
    '说明：仅交接已确认分镜；由你手动选择工程并自行发送，不自动剪辑、渲染或导出。',
  ]
  for (const shot of storyboard.shots) {
    const materials = shot.materialIds.length
      ? shot.materialIds.map((id) => {
          const material = storyboard.materials.find((item) => item.id === id)
          return material ? `${material.label || material.id}（${material.authorized ? '已授权' : '未授权'}，${material.kind}）` : `${id}（未找到）`
        }).join('、')
      : '无'
    lines.push(
      '', `镜头 ${shot.number}｜${shot.durationSec} 秒`,
      `画面：${shot.visual.trim()}`, `口播：${shot.spoken.trim()}`, `字幕：${shot.subtitle.trim()}`,
      `授权素材：${materials}`,
      `已采纳图：${shot.image ? `${shot.image.assetId}（${shot.image.mediaType}，${shot.image.byteSize} 字节）` : '无'}`,
      `缺项：${shot.missing.length ? shot.missing.join('、') : '无'}`,
    )
  }
  return lines.join('\n')
}
/**
 * 默认手动交接：只有分镜完整、逐镜图/台词已确认且确认仍对应当前版本时才产出清单。
 * 无适配信息、无工程绑定字段；复制/带入不自动发送，不自动新建、渲染或外发。
 */
export function buildManualHandoff(storyboard: StoryboardDraft, confirmation: StoryboardConfirmation | null | undefined): ManualHandoffResult {
  const issues: HandoffIssue[] = [...validateStoryboard(storyboard)]
  const status = confirmationStatus(storyboard, confirmation)
  if (!confirmation) {
    issues.push({ code: 'confirmation-required', message: '分镜尚未由用户确认图、台词与版本。' })
  } else if (!status.current) {
    issues.push({
      code: 'confirmation-stale',
      message: status.changedShotIds.length ? `分镜已修改（${status.changedShotIds.join('、')}），需重新确认后再交接。` : '分镜版本已变化，需重新确认后再交接。',
      ...(status.changedShotIds.length ? { shotIds: status.changedShotIds } : {}),
    })
  }
  if (issues.length > 0) {
    return { ready: false, state: 'draft-only', message: '分镜尚未完整确认或确认已过期，仅保留脚本草稿；不生成交接清单，不触发剪辑、导出或外发。', issues }
  }
  const version = storyboardVersionOf(storyboard)
  return {
    ready: true, mode: 'manual', verification: '未核验', storyboardVersion: version,
    title: storyboard.title.trim() || '未命名视频', shotCount: storyboard.shots.length,
    totalDurationSec: totalDurationOf(storyboard), copyText: buildStoryboardCopyText(storyboard),
    steps: [
      { id: 'copy', label: '复制或带入已确认分镜', detail: '只复制清单或把草稿带入对话，不自动发送。', done: false },
      { id: 'open-studio', label: '手动打开视频创作台', detail: '由你手动打开入口；打开面板不代表已绑定工程或已获准生成。', done: false },
      { id: 'select', label: '手选工程、子作品与对应对话', detail: '在插件中自行选择并核对；当前未核验，不伪造工程绑定。', done: false },
      { id: 'verify', label: '核对版本与逐镜内容', detail: `核对分镜版本 ${version}，以及逐镜画面、口播、字幕、授权素材与已采纳图。`, done: false },
      { id: 'send', label: '自行发送', detail: '核对后由你自行发送；本清单不自动新建工程、不渲染、不外发、不导出。', done: false },
    ],
    entry: MANUAL_VIDEO_ENTRY, effects: HANDOFF_EFFECTS,
  }
}
