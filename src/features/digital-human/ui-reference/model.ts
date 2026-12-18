/**
 * U12 数字人 UI 参考 · 纯数据与纯函数。
 *
 * 只服务 `DigitalHumanReferencePage.tsx` 与本目录测试：
 * 全部是本地虚构样例；不导入旧项目/旧 API/旧存储，不请求网络，
 * 不读取文件、不调用真实配音或口型合成、不创建媒体对象、不下载或写入持久存储。
 */

export type DigitalHumanView = 'work' | 'history'
export type DigitalHumanLayout = 'cards' | 'list'
export type DigitalHumanDubSourceMode = 'ai' | 'import'
export type DigitalHumanPreviewTab = 'source' | 'result'

export type DhVoice = { id: string; label: string }

export type DhVersionStatus =
  | 'draft'
  | 'audio_queued'
  | 'audio_ready'
  | 'queued'
  | 'running'
  | 'waiting_remote'
  | 'QUEUED'
  | 'SUBMITTED'
  | 'RUNNING'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELED'

export type DhSourceAsset = {
  id: string
  name: string
  duration: number
  width: number
  height: number
  palette: [string, string]
}

export type DhSourceTemplate = {
  id: 'product-talk' | 'knowledge-share' | 'brand-story'
  name: string
  description: string
  duration: number
  width: number
  height: number
  palette: [string, string]
  script: string
  suggestedVoiceId: string
}

export type DhVersion = {
  id: string
  createdAt: number
  text: string
  voiceId: string
  voiceLabel: string
  hasAudio: boolean
  audioDuration?: number
  status: DhVersionStatus
  hasVideo: boolean
  error?: string
  sourceName?: string
  cleared?: boolean
}

export type DhSegment = {
  id: string
  text: string
  activeVersionId?: string
  versions: DhVersion[]
}

export type DhProject = {
  id: string
  name: string
  updatedLabel: string
  source: DhSourceAsset | null
  sourceUrl: string
  referenceName: string | null
  referenceUrl: string
  videoExtension: boolean
  authorized: boolean
  voiceId: string
  segments: DhSegment[]
}

export type DhHistoryTask = {
  id: string
  title: string
  projectId: string
  projectName: string
  segmentId: string
  status: 'succeeded' | 'failed' | 'cancelled'
  durationSeconds: number
  createdAt: string
  error?: string
}

export type DhRecordingSample = {
  id: string
  title: string
  voiceLabel: string
  text: string
  durationSeconds: number
  createdAt: string
}

export type DigitalHumanReferenceState = {
  view: DigitalHumanView
  layout: DigitalHumanLayout
  projects: DhProject[]
  selectedProjectId: string
  selectedSegmentId: string
  preview: DigitalHumanPreviewTab
  dubSourceMode: DigitalHumanDubSourceMode
  loop: boolean
  timelineCollapsed: boolean
  selectedTemplateId: DhSourceTemplate['id']
  history: DhHistoryTask[]
}

/* ------------------------------------------------------------------ */
/* 原版可见常量与本地虚构样例                                           */
/* ------------------------------------------------------------------ */

export const DIGITAL_HUMAN_SCRIPT_LIMIT = 350
export const DH_FIXTURE_NOTE = '本地虚构样例 · 仅 UI 预览'
export const DH_DEFAULT_TEMPLATE_ID: DhSourceTemplate['id'] = 'product-talk'
export const DH_HISTORY_EMPTY_TEXT = '暂无数字人合成历史任务，请在「创作」面板合成口播视频'
export const DH_DEFAULT_HISTORY_LAYOUTS: Array<{ id: DigitalHumanLayout; label: string }> = [
  { id: 'cards', label: '卡片' },
  { id: 'list', label: '列表' },
]
export const DH_DUB_SOURCE_MODES: Array<{ id: DigitalHumanDubSourceMode; label: string }> = [
  { id: 'ai', label: '自己配音' },
  { id: 'import', label: '导入配音' },
]

export const DH_VOICES: ReadonlyArray<DhVoice> = [
  { id: 'longanlingxin', label: '龙安灵心（女声）' },
  { id: 'longanhuan_v3.6', label: '龙安欢' },
  { id: 'longanlufeng', label: '龙安陆风（男声）' },
  { id: 'longanlingxi', label: '龙安灵犀' },
]

export const DH_SOURCE_TEMPLATES: ReadonlyArray<DhSourceTemplate> = [
  {
    id: 'product-talk',
    name: '新品口播 · 15 秒',
    description: '正面半身、桌面产品展示，适合新品介绍与卖点口播。',
    duration: 15,
    width: 1080,
    height: 1920,
    palette: ['#dbeafe', '#60a5fa'],
    script: [
      '嗨，大家好。今天聊聊怎么用 AI超级助理 先把朋友圈初稿写出来。',
      '本地部署在你自己电脑上，个人经历、产品资料和过往作品都能放进去当参考资料。',
    ].join('\n\n'),
    suggestedVoiceId: 'longanlingxin',
  },
  {
    id: 'knowledge-share',
    name: '知识分享 · 20 秒',
    description: '横版坐姿讲解，适合一条一个观点的知识口播。',
    duration: 20,
    width: 1920,
    height: 1080,
    palette: ['#fef3c7', '#f59e0b'],
    script: [
      '想把一条内容讲清楚，可以先记住一个简单的顺序：先说结论，再给理由。',
      '最后用一个具体的例子收尾，听众就更容易记住你想表达的重点。',
    ].join('\n\n'),
    suggestedVoiceId: 'longanhuan_v3.6',
  },
  {
    id: 'brand-story',
    name: '品牌故事 · 18 秒',
    description: '方形中景、温暖光线，适合品牌理念与幕后故事。',
    duration: 18,
    width: 1080,
    height: 1080,
    palette: ['#dcfce7', '#34d399'],
    script: [
      '我们相信，把一件简单的小事认真做好，时间会替你留下答案。',
      '这份认真，也藏在你每次打开产品的那一刻。',
    ].join('\n\n'),
    suggestedVoiceId: 'longanlingxi',
  },
]

export const DH_IMPORT_SAMPLES: ReadonlyArray<DhRecordingSample> = [
  {
    id: 'recording-1',
    title: '内容创作口播 · 场景示例',
    voiceLabel: '龙安灵心（女声）',
    text: '写朋友圈之前，先把今天的素材交给 AI超级助理，让它先写一版像你的初稿。',
    durationSeconds: 6.4,
    createdAt: '今天 10:24',
  },
  {
    id: 'recording-2',
    title: '知识分享 · 开场',
    voiceLabel: '龙安陆风（男声）',
    text: '今天分享一个简单又好用的方法。',
    durationSeconds: 5.8,
    createdAt: '昨天 18:05',
  },
]

const INITIAL_HISTORY: ReadonlyArray<DhHistoryTask> = [
  {
    id: 'dh-history-1',
    title: '新品介绍 · 第 1 镜口型',
    projectId: 'project-demo',
    projectName: '新品介绍 · 第一版',
    segmentId: 'project-demo-seg-1',
    status: 'succeeded',
    durationSeconds: 15,
    createdAt: '今天 10:42',
  },
  {
    id: 'dh-history-2',
    title: '教程口播 · 失败示例',
    projectId: 'project-error',
    projectName: '教程口播 · 失败示例',
    segmentId: 'project-error-seg-1',
    status: 'failed',
    durationSeconds: 20,
    createdAt: '昨天 16:08',
    error: '示例失败：素材时长不足（未提交真实任务）',
  },
  {
    id: 'dh-history-3',
    title: '知识分享 · 第 1 镜口型',
    projectId: 'project-demo',
    projectName: '新品介绍 · 第一版',
    segmentId: 'project-demo-seg-1',
    status: 'succeeded',
    durationSeconds: 12,
    createdAt: '前天 20:30',
  },
]

export const DH_STATUS_LABELS: Record<string, string> = {
  draft: '待准备',
  audio_queued: '配音已入队',
  audio_ready: '配音已就绪',
  queued: '等待提交',
  running: '正在处理',
  waiting_remote: '等待远端结果',
  QUEUED: '远端排队中',
  SUBMITTED: '已提交，正在启动',
  RUNNING: '口型合成中',
  SUCCEEDED: '口型已完成',
  FAILED: '口型生成失败',
  EXPIRED: '任务不存在或已过期',
  CANCELED: '已取消排队',
  succeeded: '已完成',
  failed: '任务失败',
  cancelled: '已取消',
}

export const DH_BUSY_STATUSES: ReadonlyArray<DhVersionStatus> = [
  'audio_queued',
  'queued',
  'running',
  'waiting_remote',
  'QUEUED',
  'SUBMITTED',
  'RUNNING',
]

export const DH_SCRIPT_PLACEHOLDER =
  '写下这一段想说的话。上传已有音频时，文稿可为空；后续字幕需另补文稿或导入 SRT。'

/* ------------------------------------------------------------------ */
/* 初始状态                                                             */
/* ------------------------------------------------------------------ */

export function createVoiceList(): DhVoice[] {
  return DH_VOICES.map((voice) => ({ ...voice }))
}

export function sourceAssetFromTemplate(template: DhSourceTemplate): DhSourceAsset {
  return {
    id: `source-${template.id}`,
    name: `示例底模 · ${template.name}`,
    duration: template.duration,
    width: template.width,
    height: template.height,
    palette: [...template.palette] as [string, string],
  }
}

export function splitDigitalHumanScript(text: string, prefix = 'seg'): DhSegment[] {
  const paragraphs = text
    .trim()
    .split(/\n\s*\n/)
    .map((value) => value.trim())
    .filter(Boolean)
  const segments: DhSegment[] = []
  let counter = 0
  for (const paragraph of paragraphs) {
    const remaining = Array.from(paragraph)
    let cursor = 0
    while (cursor < remaining.length) {
      let end = Math.min(cursor + DIGITAL_HUMAN_SCRIPT_LIMIT, remaining.length)
      if (end < remaining.length) {
        let cut = -1
        for (let index = end - 1; index >= cursor; index -= 1) {
          if (/[。！？!?；;\n]/u.test(remaining[index] ?? '')) {
            cut = index + 1
            break
          }
        }
        if (cut < 0) {
          for (let index = end - 1; index >= cursor; index -= 1) {
            if (/[，,、：:]/u.test(remaining[index] ?? '')) {
              cut = index + 1
              break
            }
          }
        }
        if (cut < 0) cut = end
        end = cut
      }
      counter += 1
      segments.push({
        id: `${prefix}-${counter}`,
        text: remaining.slice(cursor, end).join(''),
        versions: [],
      })
      cursor = end
    }
  }
  return segments
}

export function buildProjectFromTemplate(
  template: DhSourceTemplate,
  name: string,
  options: { id?: string; withResult?: boolean; failed?: boolean; blankScript?: boolean } = {},
): DhProject {
  const id = options.id ?? `project-${template.id}`
  const segments = options.blankScript
    ? [createEmptySegment(`${id}-seg-1`)]
    : splitDigitalHumanScript(template.script, `${id}-seg`)
  const voice = DH_VOICES.find((item) => item.id === template.suggestedVoiceId) ?? DH_VOICES[0]!
  const first = segments[0]
  if (first) {
    const duration = Math.max(1, estimateScriptDurationSeconds(first.text))
    const status: DhVersionStatus = options.failed ? 'FAILED' : options.withResult ? 'SUCCEEDED' : 'audio_ready'
    const version: DhVersion = {
      id: `${first.id}-version-1`,
      createdAt: 1,
      text: first.text,
      voiceId: voice.id,
      voiceLabel: voice.label,
      hasAudio: true,
      audioDuration: duration,
      status,
      hasVideo: Boolean(options.withResult),
      error: options.failed ? '示例失败：素材时长不足（未提交真实任务）' : undefined,
      sourceName: options.withResult ? '示例成片 · 第 1 镜' : undefined,
    }
    first.versions = [version]
    first.activeVersionId = version.id
  }
  return {
    id,
    name,
    updatedLabel: '刚刚',
    source: sourceAssetFromTemplate(template),
    sourceUrl: '',
    referenceName: null,
    referenceUrl: '',
    videoExtension: true,
    authorized: true,
    voiceId: voice.id,
    segments,
  }
}

export function createEmptySegment(id: string): DhSegment {
  return { id, text: '', versions: [] }
}

export function createBlankProject(id: string, name: string, voiceId = DH_VOICES[0]!.id): DhProject {
  return {
    id,
    name,
    updatedLabel: '刚刚',
    source: null,
    sourceUrl: '',
    referenceName: null,
    referenceUrl: '',
    videoExtension: true,
    authorized: true,
    voiceId,
    segments: [createEmptySegment(`${id}-seg-1`)],
  }
}

export function createInitialProjects(): DhProject[] {
  const productTemplate = DH_SOURCE_TEMPLATES[0]!
  const knowledgeTemplate = DH_SOURCE_TEMPLATES[1]!
  const demo = buildProjectFromTemplate(productTemplate, '新品介绍 · 第一版', {
    id: 'project-demo',
    withResult: true,
  })
  demo.updatedLabel = '今天 10:42'
  const failed = buildProjectFromTemplate(knowledgeTemplate, '教程口播 · 失败示例', {
    id: 'project-error',
    failed: true,
  })
  failed.updatedLabel = '昨天 16:08'
  const blank = createBlankProject('project-blank', '口播项目1')
  blank.updatedLabel = '今天 09:10'
  return [demo, failed, blank]
}

export function createInitialHistory(): DhHistoryTask[] {
  return INITIAL_HISTORY.map((task) => ({ ...task }))
}

export function createInitialDigitalHumanState(): DigitalHumanReferenceState {
  return {
    view: 'work',
    layout: 'cards',
    projects: createInitialProjects(),
    selectedProjectId: 'project-demo',
    selectedSegmentId: 'project-demo-seg-1',
    preview: 'source',
    dubSourceMode: 'ai',
    loop: true,
    timelineCollapsed: false,
    selectedTemplateId: DH_DEFAULT_TEMPLATE_ID,
    history: createInitialHistory(),
  }
}

/* ------------------------------------------------------------------ */
/* 项目与模板                                                           */
/* ------------------------------------------------------------------ */

export function findTemplate(templateId: string): DhSourceTemplate | undefined {
  return DH_SOURCE_TEMPLATES.find((template) => template.id === templateId)
}

export function applyTemplateToProject(
  project: DhProject,
  template: DhSourceTemplate,
  options: { withResult?: boolean; failed?: boolean } = {},
): DhProject {
  const built = buildProjectFromTemplate(template, project.name, {
    id: project.id,
    withResult: options.withResult,
    failed: options.failed,
  })
  return {
    ...built,
    name: project.name,
    updatedLabel: '刚刚',
    authorized: project.authorized,
    videoExtension: project.videoExtension,
    referenceName: project.referenceName,
    referenceUrl: project.referenceUrl,
  }
}

export function applySourceAssetToProject(project: DhProject, template: DhSourceTemplate): DhProject {
  return {
    ...project,
    source: sourceAssetFromTemplate(template),
    updatedLabel: '刚刚',
  }
}

export function clearProjectSource(project: DhProject): DhProject {
  return { ...project, source: null, sourceUrl: '', updatedLabel: '刚刚' }
}

export function nextProjectName(projects: ReadonlyArray<Pick<DhProject, 'name'>>, prefix = '口播项目'): string {
  const pattern = new RegExp(`^${prefix}(\\d+)$`)
  let max = 0
  for (const project of projects) {
    const matched = project.name.trim().match(pattern)
    if (matched) max = Math.max(max, Number.parseInt(matched[1] ?? '0', 10))
    else if (project.name.trim().startsWith(prefix)) max = Math.max(max, 1)
  }
  return `${prefix}${max + 1}`
}

export function renameProject(projects: ReadonlyArray<DhProject>, projectId: string, name: string): DhProject[] {
  return projects.map((project) => (project.id === projectId ? { ...project, name, updatedLabel: '刚刚' } : project))
}

export function removeProject(
  projects: ReadonlyArray<DhProject>,
  projectId: string,
): { projects: DhProject[]; selectedProjectId: string } {
  const remaining = projects.filter((project) => project.id !== projectId)
  if (remaining.length > 0) {
    return { projects: remaining, selectedProjectId: remaining[0]!.id }
  }
  const replacement = createBlankProject(`project-new-${Date.now()}`, nextProjectName([]))
  return { projects: [replacement], selectedProjectId: replacement.id }
}

/* ------------------------------------------------------------------ */
/* 稿件与时长估算                                                       */
/* ------------------------------------------------------------------ */

const SPEAKABLE_CHAR = /[\p{Script=Han}\p{L}\p{N}]/u
const LIGHT_PAUSE_PUNCT = /[，,、；;：:。！？!?…]/

export function countScriptCharacters(text: string): number {
  return Array.from(text).length
}

export function estimateScriptDurationSeconds(text: string, speechRate = 1): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  let speakable = 0
  let pauseWeight = 0
  for (const char of trimmed) {
    if (SPEAKABLE_CHAR.test(char)) speakable += 1
    else if (LIGHT_PAUSE_PUNCT.test(char)) pauseWeight += 1
    else if (char === '\n') pauseWeight += 2
  }
  if (speakable === 0 && pauseWeight === 0) return 0
  const rate = speechRate > 0 ? speechRate : 1
  return Math.max(1, Math.round(speakable / (6 * rate) + pauseWeight * 0.15))
}

export function resolveScriptDurationDisplay(input: {
  text: string
  versionText?: string
  audioDuration?: number
  speechRate?: number
}): { seconds: number; approximate: boolean } {
  const measured =
    typeof input.audioDuration === 'number' &&
    Number.isFinite(input.audioDuration) &&
    input.audioDuration > 0 &&
    input.versionText !== undefined &&
    input.versionText === input.text
  if (measured) return { seconds: Math.max(1, Math.round(input.audioDuration ?? 0)), approximate: false }
  return { seconds: estimateScriptDurationSeconds(input.text, input.speechRate), approximate: true }
}

export function estimateVoiceCredits(charCount: number): number {
  if (charCount <= 0) return 1
  return Math.max(1, Math.ceil(charCount / 100))
}

export function estimateRetalkCredits(durationSeconds?: number): number {
  if (!durationSeconds || durationSeconds <= 0) return 4
  return Math.max(2, Math.round(durationSeconds * 0.5))
}

export function formatSegmentPreview(text: string, maxChars = 32): string {
  const flat = text.trim().replace(/\s+/g, ' ')
  if (!flat) return ''
  const chars = Array.from(flat)
  if (chars.length <= maxChars) return flat
  return `${chars.slice(0, maxChars).join('')}…`
}

export function formatSecondsLabel(seconds: number): string {
  return `${seconds.toFixed(1)} 秒`
}

/* ------------------------------------------------------------------ */
/* 版本、分段与状态                                                     */
/* ------------------------------------------------------------------ */

export function statusLabel(status?: string): string {
  if (!status) return DH_STATUS_LABELS.draft ?? '待准备'
  return DH_STATUS_LABELS[status] ?? status
}

export function isBusyStatus(status?: string): boolean {
  return Boolean(status && DH_BUSY_STATUSES.includes(status as DhVersionStatus))
}

export function activeVersion(segment: DhSegment): DhVersion | undefined {
  return (
    segment.versions.find((version) => version.id === segment.activeVersionId) ??
    [...segment.versions].reverse().find((version) => version.text === segment.text)
  )
}

export function segmentHasAudio(segment: DhSegment): boolean {
  const version = activeVersion(segment)
  return Boolean(version?.hasAudio || version?.audioDuration)
}

export function segmentHasVideo(segment: DhSegment): boolean {
  return Boolean(activeVersion(segment)?.hasVideo)
}

export function readySegmentsCount(project: DhProject): number {
  return project.segments.filter((segment) => segmentHasVideo(segment)).length
}

export function segmentRailState(segment: DhSegment): {
  kind: 'video' | 'audio' | 'script' | 'draft'
  label: string
} {
  const version = activeVersion(segment)
  if (version?.hasVideo) return { kind: 'video', label: '成片' }
  if (version?.hasAudio || version?.audioDuration) {
    return {
      kind: 'audio',
      label: version.audioDuration ? `配音 ${version.audioDuration.toFixed(1)}s` : '配音',
    }
  }
  if (segment.text.trim()) return { kind: 'script', label: '待配音' }
  return { kind: 'draft', label: '草稿' }
}

export function selectVersion(segment: DhSegment, versionId: string): DhSegment {
  return { ...segment, activeVersionId: versionId }
}

export function appendVersion(segment: DhSegment, version: DhVersion): DhSegment {
  return { ...segment, versions: [...segment.versions, version], activeVersionId: version.id }
}

export function audioVersionFor(
  segment: DhSegment,
  voice: DhVoice,
  options: { id: string; now?: number; text?: string },
): DhVersion {
  const text = options.text ?? segment.text
  const duration = Math.max(1, estimateScriptDurationSeconds(text))
  return {
    id: options.id,
    createdAt: options.now ?? 0,
    text,
    voiceId: voice.id,
    voiceLabel: voice.label,
    hasAudio: true,
    audioDuration: duration,
    status: 'audio_ready',
    hasVideo: false,
  }
}

export function sceneRunningVersion(version: DhVersion): DhVersion {
  return { ...version, status: 'RUNNING', hasVideo: false, error: undefined }
}

export function sceneSucceededVersion(version: DhVersion, sourceName?: string): DhVersion {
  return {
    ...version,
    status: 'SUCCEEDED',
    hasVideo: true,
    error: undefined,
    sourceName: sourceName ?? '示例成片',
  }
}

export function generateAudioBlockReason(project: DhProject, segment: DhSegment, busy = false): string | null {
  if (busy) return '当前有示例任务正在处理，请稍候。'
  if (!project.source && !project.sourceUrl.trim()) return '请先上传人物视频或选择示例底模。'
  if (!project.authorized) return '请先勾选肖像合规，确认肖像与声音使用权。'
  if (!segment.text.trim()) return '请先写下这一段的口播文稿。'
  return null
}

export function generateSceneBlockReason(project: DhProject, segment: DhSegment, busy = false): string | null {
  if (busy) return '当前有示例任务正在处理，请稍候。'
  if (!project.source && !project.sourceUrl.trim()) return '请先上传人物视频或选择示例底模。'
  if (!project.authorized) return '请先勾选肖像合规，确认肖像与声音使用权。'
  if (!segment.text.trim()) return '请先写下这一段的口播文稿。'
  if (!segmentHasAudio(segment)) return '请先生成本段配音，再生成口型场景。'
  return null
}

export function moveSegment(
  segments: ReadonlyArray<DhSegment>,
  sourceId: string,
  targetId: string,
): DhSegment[] {
  if (sourceId === targetId) return [...segments]
  const next = [...segments]
  const from = next.findIndex((segment) => segment.id === sourceId)
  const to = next.findIndex((segment) => segment.id === targetId)
  if (from < 0 || to < 0) return next
  const [moved] = next.splice(from, 1)
  if (moved) next.splice(to, 0, moved)
  return next
}

export function moveSegmentByOffset(
  segments: ReadonlyArray<DhSegment>,
  segmentId: string,
  offset: -1 | 1,
): DhSegment[] {
  const index = segments.findIndex((segment) => segment.id === segmentId)
  const targetIndex = index + offset
  if (index < 0 || targetIndex < 0 || targetIndex >= segments.length) return [...segments]
  const next = [...segments]
  const [moved] = next.splice(index, 1)
  if (moved) next.splice(targetIndex, 0, moved)
  return next
}

export function removeSegment(segments: ReadonlyArray<DhSegment>, segmentId: string): DhSegment[] {
  if (segments.length <= 1) return [...segments]
  return segments.filter((segment) => segment.id !== segmentId)
}

export function updateSegmentInProject(
  project: DhProject,
  segmentId: string,
  updater: (segment: DhSegment) => DhSegment,
): DhProject {
  return {
    ...project,
    updatedLabel: '刚刚',
    segments: project.segments.map((segment) => (segment.id === segmentId ? updater(segment) : segment)),
  }
}

export function taskFromSegment(project: DhProject, segment: DhSegment, id: string): DhHistoryTask {
  const version = activeVersion(segment)
  const index = project.segments.findIndex((item) => item.id === segment.id) + 1
  return {
    id,
    title: `${project.name} · 第 ${index} 镜口型`,
    projectId: project.id,
    projectName: project.name,
    segmentId: segment.id,
    status: 'succeeded',
    durationSeconds: version?.audioDuration ?? estimateScriptDurationSeconds(segment.text),
    createdAt: '刚刚',
  }
}

export function historyTaskStatusLabel(task: DhHistoryTask): string {
  return DH_STATUS_LABELS[task.status] ?? task.status
}
