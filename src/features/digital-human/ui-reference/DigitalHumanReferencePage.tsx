import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Film,
  FileText,
  Globe,
  Headphones,
  History,
  LoaderCircle,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react'
import {
  DH_DEFAULT_TEMPLATE_ID,
  DH_DUB_SOURCE_MODES,
  DH_FIXTURE_NOTE,
  DH_IMPORT_SAMPLES,
  DH_SCRIPT_PLACEHOLDER,
  DH_SOURCE_TEMPLATES,
  DH_VOICES,
  DIGITAL_HUMAN_SCRIPT_LIMIT,
  activeVersion,
  appendVersion,
  applySourceAssetToProject,
  applyTemplateToProject,
  clearProjectSource,
  countScriptCharacters,
  createBlankProject,
  createEmptySegment,
  createInitialHistory,
  createInitialProjects,
  estimateRetalkCredits,
  estimateScriptDurationSeconds,
  estimateVoiceCredits,
  findTemplate,
  formatSegmentPreview,
  generateAudioBlockReason,
  generateSceneBlockReason,
  historyTaskStatusLabel,
  isBusyStatus,
  moveSegmentByOffset,
  nextProjectName,
  readySegmentsCount,
  removeProject,
  removeSegment,
  renameProject,
  resolveScriptDurationDisplay,
  sceneRunningVersion,
  sceneSucceededVersion,
  segmentRailState,
  selectVersion,
  splitDigitalHumanScript,
  statusLabel,
  updateSegmentInProject,
} from './model.ts'
import type {
  DhHistoryTask,
  DhProject,
  DhRecordingSample,
  DhSegment,
  DhSourceTemplate,
  DhVersion,
  DigitalHumanDubSourceMode,
  DigitalHumanLayout,
  DigitalHumanPreviewTab,
  DigitalHumanView,
} from './model.ts'
import './digital-human-reference.css'

type NoticeTone = 'info' | 'ok' | 'warn'
type NoticeState = { text: string; tone: NoticeTone }
type ModalState =
  | { kind: 'create' }
  | { kind: 'rename' }
  | { kind: 'delete' }
  | { kind: 'workshop' }
  | { kind: 'audio-url' }
  | { kind: 'advanced' }
  | null

export type DigitalHumanReferencePageProps = {
  onNotice?: (message: string) => void
}

const FAILED_STATUSES = ['failed', 'FAILED', 'expired', 'EXPIRED', 'cancelled', 'CANCELED']
const META_WAVE_BARS = [36, 78, 52, 92, 64, 40, 84, 58, 30, 70]

function clampClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function artStyle(palette: readonly [string, string]): CSSProperties {
  return { '--dhr-art-a': palette[0], '--dhr-art-b': palette[1] } as CSSProperties
}

function StageArt({
  palette,
  title,
  subtitle,
  badge,
}: {
  palette: readonly [string, string]
  title: string
  subtitle: string
  badge?: string
}) {
  return (
    <div className="dhr-stage-art" style={artStyle(palette)} role="img" aria-label={`${title} · ${subtitle}`}>
      <span className="dhr-art-glow" aria-hidden="true" />
      <span className="dhr-art-grid" aria-hidden="true" />
      <span className="dhr-art-person" aria-hidden="true">
        <i className="dhr-art-head" />
        <i className="dhr-art-body" />
      </span>
      <span className="dhr-art-caption">
        <b>{title}</b>
        <small>{subtitle}</small>
      </span>
      {badge ? <span className="dhr-art-badge">{badge}</span> : null}
      <span className="dhr-art-watermark" aria-hidden="true">UI 预览 · 本地虚构样例</span>
    </div>
  )
}

function DialogShell({
  id,
  title,
  description,
  small,
  onClose,
  footer,
  children,
}: {
  id: string
  title: string
  description?: string
  small?: boolean
  onClose: () => void
  footer: ReactNode
  children: ReactNode
}) {
  return (
    <div
      className="dhr-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`dhr-modal${small ? ' dhr-modal--small' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="dhr-modal-head">
          <div>
            <h2 id={id}>{title}</h2>
            {description ? <p className="dhr-muted">{description}</p> : null}
          </div>
          <button type="button" className="dhr-icon-btn" aria-label={`关闭${title}`} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="dhr-modal-body">{children}</div>
        <div className="dhr-modal-foot">{footer}</div>
      </div>
    </div>
  )
}

export default function DigitalHumanReferencePage({ onNotice }: DigitalHumanReferencePageProps = {}) {
  const [view, setView] = useState<DigitalHumanView>('work')
  const [layout, setLayout] = useState<DigitalHumanLayout>('cards')
  const [projects, setProjects] = useState<DhProject[]>(() => createInitialProjects())
  const [selectedProjectId, setSelectedProjectId] = useState('project-demo')
  const [selectedSegmentId, setSelectedSegmentId] = useState('project-demo-seg-1')
  const [preview, setPreview] = useState<DigitalHumanPreviewTab>('source')
  const [dubSourceMode, setDubSourceMode] = useState<DigitalHumanDubSourceMode>('ai')
  const [loop, setLoop] = useState(true)
  const [timelineCollapsed, setTimelineCollapsed] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<DhSourceTemplate['id']>(DH_DEFAULT_TEMPLATE_ID)
  const [history, setHistory] = useState<DhHistoryTask[]>(() => createInitialHistory())
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [modalInput, setModalInput] = useState('')
  const [publicAudioInput, setPublicAudioInput] = useState('')
  const [busy, setBusy] = useState<'' | 'audio' | 'scene'>('')
  const [previewPlaying, setPreviewPlaying] = useState(false)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [sourceMenuOpen, setSourceMenuOpen] = useState(false)
  const [scriptToolsOpen, setScriptToolsOpen] = useState(false)
  const [advVideoMode, setAdvVideoMode] = useState<'none' | 'url'>('none')
  const [advFaceMode, setAdvFaceMode] = useState<'file' | 'url'>('file')

  const timersRef = useRef<number[]>([])
  const runRef = useRef(0)
  const versionSeqRef = useRef(0)
  const segmentSeqRef = useRef(0)
  const projectSeqRef = useRef(0)
  const historySeqRef = useRef(0)

  const schedule = (callback: () => void, delay: number) => {
    const timerId = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((id) => id !== timerId)
      callback()
    }, delay)
    timersRef.current.push(timerId)
  }

  useEffect(
    () => () => {
      for (const timerId of timersRef.current) window.clearTimeout(timerId)
      timersRef.current = []
    },
    [],
  )

  useEffect(() => {
    if (!modal) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModal(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [modal])

  const notify = (text: string, tone: NoticeTone = 'info') => {
    setNotice({ text, tone })
    onNotice?.(text)
  }

  const project = projects.find((item) => item.id === selectedProjectId) ?? projects[0]!
  const segment = project.segments.find((item) => item.id === selectedSegmentId) ?? project.segments[0]!
  const segmentIndex = Math.max(0, project.segments.findIndex((item) => item.id === segment.id))
  const version = activeVersion(segment)
  const currentVoiceId = project.voiceId || DH_VOICES[0]!.id
  const currentVoiceLabel = DH_VOICES.find((voice) => voice.id === currentVoiceId)?.label ?? DH_VOICES[0]!.label
  const selectedTemplate = findTemplate(selectedTemplateId) ?? DH_SOURCE_TEMPLATES[0]!
  const hasSource = Boolean(project.source || project.sourceUrl.trim())
  const readyCount = readySegmentsCount(project)
  const busyAny = busy !== ''
  const charCount = countScriptCharacters(segment.text)
  const scriptDuration = resolveScriptDurationDisplay({
    text: segment.text,
    versionText: version?.text,
    audioDuration: version?.audioDuration,
  })
  const audioReady = Boolean(version?.hasAudio || version?.audioDuration)
  const audioMismatchVersion = [...segment.versions].reverse().find(
    (item) => item.hasAudio && item.text !== segment.text,
  )
  const primaryBlockReason = audioReady
    ? generateSceneBlockReason(project, segment, busyAny)
    : generateAudioBlockReason(project, segment, busyAny)
  const palette: readonly [string, string] = project.source?.palette ?? selectedTemplate.palette
  const activeHistoryCount = history.length

  const updateProject = (updater: (previous: DhProject) => DhProject) => {
    setProjects((previous) => previous.map((item) => (item.id === project.id ? updater(item) : item)))
  }

  const updateCurrentSegment = (updater: (current: DhSegment) => DhSegment) => {
    updateProject((previous) => updateSegmentInProject(previous, segment.id, updater))
  }

  const selectProject = (projectId: string) => {
    if (projectId === project.id || busyAny) return
    const nextProject = projects.find((item) => item.id === projectId)
    if (!nextProject) return
    setSelectedProjectId(projectId)
    const firstSegment = nextProject.segments[0]
    setSelectedSegmentId(firstSegment?.id ?? '')
    const firstVersion = firstSegment ? activeVersion(firstSegment) : undefined
    setPreview(firstVersion?.hasVideo ? 'result' : 'source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    setSourceMenuOpen(false)
    setScriptToolsOpen(false)
    notify(`UI 预览：已切换到项目「${nextProject.name}」。`, 'info')
  }

  const selectSegment = (segmentId: string) => {
    const target = project.segments.find((item) => item.id === segmentId)
    if (!target) return
    setSelectedSegmentId(segmentId)
    const targetVersion = activeVersion(target)
    setPreview(targetVersion?.hasVideo ? 'result' : 'source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
  }

  const selectTemplateAndId = (templateId: string) => {
    const template = findTemplate(templateId)
    if (!template) return
    setSelectedTemplateId(template.id)
  }

  /* ------------------------------ 项目与模板 ------------------------------ */

  const applyTemplate = (withResult: boolean) => {
    if (busyAny) {
      notify('当前有示例任务正在处理，请稍候。', 'warn')
      return
    }
    setProjects((previous) =>
      previous.map((item) =>
        item.id === project.id ? applyTemplateToProject(item, selectedTemplate, { withResult }) : item,
      ),
    )
    setSelectedSegmentId(`${project.id}-seg-1`)
    setPreview(withResult ? 'result' : 'source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    setSourceMenuOpen(false)
    setScriptToolsOpen(false)
    notify(
      withResult
        ? `UI 预览：已载入「${selectedTemplate.name}」的成片演示示例（未请求或合成真实视频）。`
        : `UI 预览：已载入「${selectedTemplate.name}」的示例素材、配音与台词（仅页内预览）。`,
      'ok',
    )
  }

  const openSourceMenu = () => {
    setScriptToolsOpen(false)
    setSourceMenuOpen((open) => !open)
  }

  const openAdvancedModal = () => {
    setSourceMenuOpen(false)
    setAdvVideoMode(project.sourceUrl.trim() ? 'url' : 'none')
    setAdvFaceMode(project.referenceUrl.trim() ? 'url' : 'file')
    setModal({ kind: 'advanced' })
  }

  const openCreateModal = () => {
    setModalInput(nextProjectName(projects))
    setModal({ kind: 'create' })
  }

  const openRenameModal = () => {
    setModalInput(project.name)
    setModal({ kind: 'rename' })
  }

  const confirmCreateProject = () => {
    const name = modalInput.trim()
    if (!name) {
      notify('请先为新的口播项目填写名称。', 'warn')
      return
    }
    projectSeqRef.current += 1
    const created = createBlankProject(`project-new-${projectSeqRef.current}`, name)
    setProjects((previous) => [...previous, created])
    setSelectedProjectId(created.id)
    setSelectedSegmentId(created.segments[0]!.id)
    setPreview('source')
    setView('work')
    setModal(null)
    notify(`UI 预览：已创建空白项目「${name}」（仅当前页面状态，不写入本机存储）。`, 'ok')
  }

  const confirmRenameProject = () => {
    const name = modalInput.trim() || '未命名口播项目'
    setProjects((previous) => renameProject(previous, project.id, name))
    setModal(null)
    notify(`UI 预览：项目已重命名为「${name}」。`, 'ok')
  }

  const confirmDeleteProject = () => {
    const removedName = project.name
    const result = removeProject(projects, project.id)
    const nextProject = result.projects.find((item) => item.id === result.selectedProjectId) ?? result.projects[0]!
    setProjects(result.projects)
    setSelectedProjectId(nextProject.id)
    setSelectedSegmentId(nextProject.segments[0]?.id ?? '')
    setPreview('source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    setModal(null)
    notify(`UI 预览：已从当前页面移除项目「${removedName}」，仅影响本地示例状态。`, 'info')
  }

  /* ------------------------------ 底模与素材 ------------------------------ */

  const handleSourceUpload = () => {
    if (busyAny) return
    if (!project.authorized) {
      notify('请先勾选肖像合规，确认肖像与声音使用权。', 'warn')
      return
    }
    updateProject((previous) => applySourceAssetToProject(previous, selectedTemplate))
    setPreview('source')
    setPreviewPlaying(false)
    setSourceMenuOpen(false)
    notify(`UI 预览：已选用「${selectedTemplate.name}」的本地虚构示例底模，不会读取本机文件或上传。`, 'ok')
  }

  const handleClearSource = () => {
    if (busyAny) {
      notify('当前有示例任务正在处理，请稍候。', 'warn')
      return
    }
    updateProject(clearProjectSource)
    setPreview('source')
    setPreviewPlaying(false)
    setSourceMenuOpen(false)
    notify('UI 预览：已移除当前示例底模，可重新上传示例或载入模板。', 'info')
  }

  const handleToggleAuthorize = (checked: boolean) => {
    updateProject((previous) => ({ ...previous, authorized: checked }))
    notify(
      checked
        ? 'UI 预览：已确认肖像与声音使用权，可进行示例配音与口型演示。'
        : 'UI 预览：已取消肖像合规确认，上传与合成入口将被禁用。',
      checked ? 'ok' : 'info',
    )
  }

  const handleToggleLoop = () => {
    setLoop((value) => !value)
    notify(`UI 预览：循环预览原视频已${loop ? '关闭' : '开启'}。`, 'info')
  }

  const handlePreviewTab = (next: DigitalHumanPreviewTab) => {
    if (next === preview) return
    setPreview(next)
    setPreviewPlaying(false)
  }

  const handleTogglePreviewPlay = (ready: boolean, label: string) => {
    if (!ready) {
      notify(`当前没有可预览的${label}。`, 'warn')
      return
    }
    setPreviewPlaying((playing) => !playing)
    notify(
      previewPlaying
        ? `UI 预览：已停止模拟预览${label}。`
        : `UI 预览：正在模拟预览${label}，不会播放真实视频或媒体文件。`,
      'info',
    )
  }

  /* ------------------------------ 文稿与配音 ------------------------------ */

  const handleScriptChange = (value: string) => {
    if (busyAny) return
    const nextCount = countScriptCharacters(value)
    if (nextCount > DIGITAL_HUMAN_SCRIPT_LIMIT && nextCount > charCount) {
      notify('单段最多 350 字，长文可直接粘贴后自动拆分。', 'warn')
      return
    }
    setAudioPlaying(false)
    updateCurrentSegment((current) => ({ ...current, text: value, activeVersionId: undefined }))
  }

  const applyAudioTake = (input: {
    voiceId: string
    voiceLabel: string
    durationSeconds: number
    text: string
  }) => {
    versionSeqRef.current += 1
    const nextVersion: DhVersion = {
      id: `version-local-${versionSeqRef.current}`,
      createdAt: 0,
      text: input.text,
      voiceId: input.voiceId,
      voiceLabel: input.voiceLabel,
      hasAudio: true,
      audioDuration: input.durationSeconds,
      status: 'audio_ready',
      hasVideo: false,
    }
    updateCurrentSegment((current) => appendVersion({ ...current, text: input.text }, nextVersion))
    setAudioPlaying(false)
    setPreview('source')
    setPreviewPlaying(false)
    setScriptToolsOpen(false)
  }

  const handleGenerateAudio = () => {
    const reason = generateAudioBlockReason(project, segment, busyAny)
    if (reason) {
      notify(reason, 'warn')
      return
    }
    const run = (runRef.current += 1)
    const targetProjectId = project.id
    const targetSegmentId = segment.id
    const targetText = segment.text
    const voice = DH_VOICES.find((item) => item.id === currentVoiceId) ?? DH_VOICES[0]!
    setBusy('audio')
    setAudioPlaying(false)
    notify('UI 预览：正在模拟生成第 ' + (segmentIndex + 1) + ' 镜配音，不会调用真实语音合成。', 'info')
    schedule(() => {
      if (runRef.current !== run) return
      versionSeqRef.current += 1
      const nextVersion: DhVersion = {
        id: `version-audio-${versionSeqRef.current}`,
        createdAt: 0,
        text: targetText,
        voiceId: voice.id,
        voiceLabel: voice.label,
        hasAudio: true,
        audioDuration: Math.max(1, estimateScriptDurationSeconds(targetText)),
        status: 'audio_ready',
        hasVideo: false,
      }
      setProjects((previous) =>
        previous.map((item) =>
          item.id === targetProjectId
            ? updateSegmentInProject(item, targetSegmentId, (current) =>
                appendVersion({ ...current, text: targetText }, nextVersion),
              )
            : item,
        ),
      )
      setBusy('')
      setPreview('source')
      notify(`UI 预览：已生成第 ${segmentIndex + 1} 镜示例配音（${nextVersion.audioDuration?.toFixed(1)} 秒）；未调用真实合成、未写入音频文件。`, 'ok')
    }, 700)
  }

  const handleDeleteAudio = () => {
    if (busyAny) {
      notify('当前有示例任务正在处理，请稍候。', 'warn')
      return
    }
    if (!version || !audioReady) {
      notify('当前片段没有可删除的配音。', 'info')
      return
    }
    if (version.hasVideo) {
      notify('当前配音已绑定成片或任务进行中，无法删除。可切换其他版本。', 'warn')
      return
    }
    updateCurrentSegment((current) => ({
      ...current,
      versions: current.versions.map((item) =>
        item.id === version.id
          ? { ...item, hasAudio: false, audioDuration: undefined, status: 'draft' }
          : item,
      ),
    }))
    setAudioPlaying(false)
    notify('UI 预览：已删除本镜示例配音（仅当前版本状态）。', 'info')
  }

  const toggleAudioPlay = () => {
    if (!audioReady) {
      notify('请先生成本段配音或在导入配音中选择音频。', 'warn')
      return
    }
    setAudioPlaying((playing) => !playing)
    notify(
      audioPlaying
        ? 'UI 预览：已停止模拟试听本镜配音。'
        : 'UI 预览：正在模拟试听本镜配音，不会播放真实音频。',
      'info',
    )
  }

  const handleRestoreVersionText = () => {
    if (!audioMismatchVersion) return
    updateCurrentSegment((current) => ({
      ...current,
      text: audioMismatchVersion.text,
      activeVersionId: audioMismatchVersion.id,
    }))
    notify('UI 预览：已恢复与该版配音对应的文稿。', 'ok')
  }

  const generateScene = () => {
    const reason = generateSceneBlockReason(project, segment, busy !== '')
    if (reason) {
      notify(reason, 'warn')
      return
    }
    const runningVersionId = version?.id
    if (!runningVersionId) {
      notify('请先生成本段配音，再生成口型场景。', 'warn')
      return
    }
    const run = (runRef.current += 1)
    const targetProjectId = project.id
    const targetProjectName = project.name
    const targetSegmentId = segment.id
    const targetIndex = segmentIndex
    const duration = version?.audioDuration ?? scriptDuration.seconds
    setBusy('scene')
    setPreview('result')
    setPreviewPlaying(false)
    setSourceMenuOpen(false)
    setScriptToolsOpen(false)
    setProjects((previous) =>
      previous.map((item) =>
        item.id === targetProjectId
          ? updateSegmentInProject(item, targetSegmentId, (current) => ({
              ...current,
              versions: current.versions.map((entry) =>
                entry.id === runningVersionId ? sceneRunningVersion(entry) : entry,
              ),
            }))
          : item,
      ),
    )
    notify(`UI 预览：正在模拟第 ${targetIndex + 1} 镜口型合成，不会提交真实任务。`, 'info')
    schedule(() => {
      if (runRef.current !== run) return
      const sourceName = `示例成片 · 第 ${targetIndex + 1} 镜`
      setProjects((previous) =>
        previous.map((item) =>
          item.id === targetProjectId
            ? updateSegmentInProject(item, targetSegmentId, (current) => ({
                ...current,
                versions: current.versions.map((entry) =>
                  entry.id === runningVersionId ? sceneSucceededVersion(entry, sourceName) : entry,
                ),
              }))
            : item,
        ),
      )
      historySeqRef.current += 1
      const task: DhHistoryTask = {
        id: `dh-history-local-${historySeqRef.current}`,
        title: `${targetProjectName} · 第 ${targetIndex + 1} 镜口型`,
        projectId: targetProjectId,
        projectName: targetProjectName,
        segmentId: targetSegmentId,
        status: 'succeeded',
        durationSeconds: duration,
        createdAt: '刚刚',
      }
      setHistory((previous) => [task, ...previous])
      setBusy('')
      setPreview('result')
      notify(`UI 预览：已模拟完成第 ${targetIndex + 1} 镜口型成片并加入合成历史；未调用真实合成、未播放或下载视频。`, 'ok')
    }, 950)
  }

  const handlePrimaryGenerate = () => {
    if (busyAny) return
    if (audioReady) generateScene()
    else handleGenerateAudio()
  }

  const handleRetryGenerate = () => {
    if (audioReady) generateScene()
    else handleGenerateAudio()
  }

  /* ------------------------------ 导入配音 ------------------------------ */

  const changeDubSourceMode = (mode: DigitalHumanDubSourceMode) => {
    if (busyAny || mode === dubSourceMode) return
    setDubSourceMode(mode)
    setAudioPlaying(false)
    notify(`UI 预览：已切换配音方式为「${mode === 'ai' ? '自己配音' : '导入配音'}」。`, 'info')
  }

  const applyRecording = (sample: DhRecordingSample, useSampleTextWhenEmpty: boolean) => {
    if (busyAny) {
      notify('当前有示例任务正在处理，请稍候。', 'warn')
      return
    }
    const nextText = segment.text.trim()
      ? segment.text
      : useSampleTextWhenEmpty
        ? sample.text
        : segment.text
    applyAudioTake({
      voiceId: `sample-${sample.id}`,
      voiceLabel: sample.voiceLabel,
      durationSeconds: sample.durationSeconds,
      text: nextText,
    })
    setModal(null)
    notify(`UI 预览：已选用「${sample.title}」作为本镜示例配音，不会播放或写入真实音频。`, 'ok')
  }

  const handleUploadAudioSimulated = () => {
    if (busyAny) return
    if (!project.authorized) {
      notify('请先勾选肖像合规，确认肖像与声音使用权。', 'warn')
      return
    }
    applyAudioTake({
      voiceId: 'import-local',
      voiceLabel: '本地上传示例音频',
      durationSeconds: 6.8,
      text: segment.text.trim() || '这是一段本地上传示例音频对应的虚构文稿。',
    })
    notify('UI 预览：已用本地示例音频占位（6.8 秒），不会读取本机文件或上传。', 'ok')
  }

  const confirmPublicAudio = () => {
    const value = publicAudioInput.trim()
    if (!value) {
      notify('请先填写示例音频地址。', 'warn')
      return
    }
    if (busyAny) return
    applyAudioTake({
      voiceId: 'import-public',
      voiceLabel: '公网音频示例',
      durationSeconds: 7.2,
      text: segment.text.trim() || '这是一段公网音频示例对应的虚构文稿。',
    })
    setPublicAudioInput('')
    setModal(null)
    notify('UI 预览：已把输入内容作为示例配音占位，未访问该地址、未读取任何音频。', 'ok')
  }

  const previewRecording = (sample: DhRecordingSample) => {
    notify(`UI 预览：正在模拟试听「${sample.title}」，不会播放真实音频。`, 'info')
  }

  /* ------------------------------ 分段与时间线 ------------------------------ */

  const handleAddSegment = () => {
    if (busyAny) return
    segmentSeqRef.current += 1
    const nextSegment = createEmptySegment(`segment-local-${segmentSeqRef.current}`)
    updateProject((previous) => ({
      ...previous,
      updatedLabel: '刚刚',
      segments: [...previous.segments, nextSegment],
    }))
    setSelectedSegmentId(nextSegment.id)
    setPreview('source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    notify(`UI 预览：已增加第 ${project.segments.length + 1} 段口播文稿。`, 'info')
  }

  const handleDeleteSegment = (segmentId: string) => {
    if (busyAny) {
      notify('当前有示例任务正在处理，请稍候。', 'warn')
      return
    }
    if (project.segments.length <= 1) {
      notify('至少保留一段口播文稿。', 'warn')
      return
    }
    const target = project.segments.find((item) => item.id === segmentId)
    if (target?.versions.some((item) => isBusyStatus(item.status))) {
      notify('该片段有进行中的示例任务，暂时无法删除。', 'warn')
      return
    }
    const nextSegments = removeSegment(project.segments, segmentId)
    updateProject((previous) => ({ ...previous, updatedLabel: '刚刚', segments: nextSegments }))
    if (selectedSegmentId === segmentId) setSelectedSegmentId(nextSegments[0]?.id ?? '')
    setPreview('source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    notify('UI 预览：已删除该段口播文稿（仅当前页面状态）。', 'info')
  }

  const handleMoveSegment = (segmentId: string, offset: -1 | 1) => {
    if (busyAny) return
    const nextSegments = moveSegmentByOffset(project.segments, segmentId, offset)
    updateProject((previous) => ({ ...previous, updatedLabel: '刚刚', segments: nextSegments }))
    notify('UI 预览：已调整口播段落顺序。', 'info')
  }

  const handleSelectTake = (segmentId: string, versionId: string) => {
    if (busyAny) return
    const target = project.segments.find((item) => item.id === segmentId)
    const targetVersion = target?.versions.find((item) => item.id === versionId)
    if (!target || !targetVersion) return
    updateProject((previous) =>
      previous.segments.some((item) => item.id === segmentId)
        ? updateSegmentInProject(previous, segmentId, (current) => selectVersion(current, versionId))
        : previous,
    )
    if (segmentId === selectedSegmentId) {
      setPreview(targetVersion.hasVideo ? 'result' : 'source')
      setPreviewPlaying(false)
      setAudioPlaying(false)
    }
    const versionIndex = target.versions.findIndex((item) => item.id === versionId) + 1
    const segmentNumber = project.segments.findIndex((item) => item.id === segmentId) + 1
    notify(`UI 预览：已切换第 ${segmentNumber} 段到版本 ${versionIndex}（${statusLabel(targetVersion.status)}）。`, 'info')
  }

  const handleMergeVideo = () => {
    if (busyAny) return
    if (readyCount < 2) {
      notify('至少需要 2 段已就绪的成片才能合并。', 'warn')
      return
    }
    notify('UI 预览：合并成片未连接，不会拼接、编码或生成真实视频文件。', 'info')
  }

  const openHistory = () => {
    setSourceMenuOpen(false)
    setScriptToolsOpen(false)
    setPreviewPlaying(false)
    setAudioPlaying(false)
    setView('history')
  }

  const handleOpenHistoryTask = (task: DhHistoryTask) => {
    const targetProject = projects.find((item) => item.id === task.projectId)
    if (!targetProject) {
      notify('这条历史记录对应的示例项目已不在当前列表中。', 'warn')
      return
    }
    const targetSegment = targetProject.segments.find((item) => item.id === task.segmentId) ?? targetProject.segments[0]
    setSelectedProjectId(targetProject.id)
    setSelectedSegmentId(targetSegment?.id ?? '')
    setPreview('result')
    setView('work')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    notify(`UI 预览：已打开「${task.title}」对应的示例项目与结果状态。`, 'info')
  }

  const removeHistoryTask = (task: DhHistoryTask) => {
    setHistory((previous) => previous.filter((item) => item.id !== task.id))
    notify(`UI 预览：已从合成历史中移除「${task.title}」（仅当前页面状态）。`, 'info')
  }

  /* ------------------------------ 文案工具 ------------------------------ */

  const handleSplitParagraphs = () => {
    if (busyAny) return
    segmentSeqRef.current += 1
    const pieces = splitDigitalHumanScript(segment.text, `segment-local-${segmentSeqRef.current}`)
    if (pieces.length <= 1) {
      setScriptToolsOpen(false)
      notify('当前文案没有可按空行拆分的多个段落。', 'warn')
      return
    }
    const nextSegments = project.segments.flatMap((item) => (item.id === segment.id ? pieces : [item]))
    updateProject((previous) => ({ ...previous, updatedLabel: '刚刚', segments: nextSegments }))
    setSelectedSegmentId(pieces[0]!.id)
    setPreview('source')
    setPreviewPlaying(false)
    setAudioPlaying(false)
    setScriptToolsOpen(false)
    notify(`UI 预览：已按空行拆分为 ${pieces.length} 段，可逐段编辑与调整顺序。`, 'ok')
  }

  /* ------------------------------ 弹窗渲染 ------------------------------ */

  const renderModals = () => {
    if (!modal) return null
    if (modal.kind === 'create') {
      return (
        <DialogShell
          id="dhr-create-title"
          title="新建项目"
          description="为新的口播项目填写名称，创建后将自动切换到该项目"
          small
          onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="dhr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              <button type="button" className="dhr-primary-btn" disabled={!modalInput.trim()} onClick={confirmCreateProject}>创建</button>
            </>
          }
        >
          <label className="dhr-field">
            <span>项目名称</span>
            <input
              type="text"
              className="dhr-input"
              aria-label="新项目名称"
              maxLength={80}
              placeholder="例如：新品介绍 · 第一版"
              value={modalInput}
              onChange={(event) => setModalInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') confirmCreateProject()
              }}
            />
          </label>
        </DialogShell>
      )
    }
    if (modal.kind === 'rename') {
      return (
        <DialogShell
          id="dhr-rename-title"
          title="重命名项目"
          description="修改当前数字人项目的显示名称"
          small
          onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="dhr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              <button type="button" className="dhr-primary-btn" onClick={confirmRenameProject}>保存</button>
            </>
          }
        >
          <label className="dhr-field">
            <span>项目名称</span>
            <input
              type="text"
              className="dhr-input"
              aria-label="重命名项目"
              maxLength={80}
              placeholder="例如：新品介绍 · 第一版"
              value={modalInput}
              onChange={(event) => setModalInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') confirmRenameProject()
              }}
            />
          </label>
        </DialogShell>
      )
    }
    if (modal.kind === 'delete') {
      return (
        <DialogShell
          id="dhr-delete-title"
          title="删除项目"
          description="删除此项目的本机素材与片段记录，不会删除其他页面的成片或取消已提交的远端任务。请先下载需要保留的结果。"
          small
          onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="dhr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              <button type="button" className="dhr-danger-btn" onClick={confirmDeleteProject}>确认删除本机项目</button>
            </>
          }
        >
          <p>当前项目：<strong>{project.name}</strong></p>
          <p className="dhr-muted">UI 预览：此操作仅从当前页面示例列表中移除该项目，不会删除任何真实本机数据。</p>
        </DialogShell>
      )
    }
    if (modal.kind === 'workshop') {
      return (
        <DialogShell
          id="dhr-workshop-title"
          title="配音工坊录音"
          description="试听并选用历史配音，注入当前镜头"
          onClose={() => setModal(null)}
          footer={<button type="button" className="dhr-ghost-btn" onClick={() => setModal(null)}>关闭</button>}
        >
          <div className="dhr-workshop-list">
            {DH_IMPORT_SAMPLES.map((sample) => (
              <article key={sample.id} className="dhr-workshop-item">
                <div className="dhr-workshop-head">
                  <b>{sample.title}</b>
                  <span className="dhr-pill">{sample.voiceLabel}</span>
                </div>
                <p>{sample.text}</p>
                <small className="dhr-muted">{sample.createdAt} · {sample.durationSeconds.toFixed(1)} 秒 · 本地虚构样例</small>
                <div className="dhr-workshop-actions">
                  <button type="button" className="dhr-chip" onClick={() => previewRecording(sample)}>
                    <Play size={12} /><span>试听示例</span>
                  </button>
                  <button type="button" className="dhr-primary-btn" disabled={busyAny} onClick={() => applyRecording(sample, true)}>
                    <Check size={13} /><span>选用到本镜</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </DialogShell>
      )
    }
    if (modal.kind === 'audio-url') {
      return (
        <DialogShell
          id="dhr-audio-url-title"
          title="或使用公网音频地址"
          description="输入可公开跨域访问的音频直链（.wav / .mp3）——本页仅保存为预览文本，不会访问或读取该地址。"
          small
          onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="dhr-ghost-btn" onClick={() => setModal(null)}>取消</button>
              <button type="button" className="dhr-primary-btn" disabled={!publicAudioInput.trim() || busyAny} onClick={confirmPublicAudio}>读取并使用该音频</button>
            </>
          }
        >
          <label className="dhr-field">
            <span>公网音频地址（仅示例文本）</span>
            <input
              type="text"
              className="dhr-input"
              aria-label="公网音频地址"
              placeholder="示例音频地址（仅预览，不发起请求）"
              value={publicAudioInput}
              onChange={(event) => setPublicAudioInput(event.target.value)}
            />
          </label>
          <p className="dhr-muted">UI 预览：不会解析、下载或播放该地址，也不会产生任何网络请求。</p>
        </DialogShell>
      )
    }
    return (
      <DialogShell
        id="dhr-advanced-title"
        title="底模高级参数"
        description="公网直链、人脸参考与画面延展（仅页内示例，不请求任何地址、不读取文件）"
        onClose={() => setModal(null)}
        footer={
          <button
            type="button"
            className="dhr-primary-btn"
            onClick={() => {
              setModal(null)
              notify('UI 预览：高级设置已更新到当前页面草稿。', 'info')
            }}
          >
            完成设置
          </button>
        }
      >
        <div className="dhr-advanced-row">
          <label className="dhr-field">
            <span>人物视频公网地址</span>
            <select
              className="dhr-select"
              aria-label="人物视频地址方式"
              value={advVideoMode}
              onChange={(event) => {
                const mode = event.target.value === 'url' ? 'url' : 'none'
                setAdvVideoMode(mode)
                if (mode === 'none') updateProject((previous) => ({ ...previous, sourceUrl: '' }))
              }}
            >
              <option value="none">不填写</option>
              <option value="url">公网直链</option>
            </select>
          </label>
          {advVideoMode === 'url' ? (
            <div className="dhr-advanced-panel">
              <input
                type="text"
                className="dhr-input"
                aria-label="人物视频公网地址"
                placeholder="示例视频地址（仅预览，不发起请求）"
                value={project.sourceUrl}
                onChange={(event) => updateProject((previous) => ({ ...previous, sourceUrl: event.target.value }))}
              />
              <p className="dhr-muted">填写后优先于本地上传；本页不会下载或验证该地址。</p>
            </div>
          ) : null}
        </div>

        <div className="dhr-advanced-row">
          <label className="dhr-field">
            <span>目标人脸参考图</span>
            <select
              className="dhr-select"
              aria-label="目标人脸参考图来源"
              value={advFaceMode}
              onChange={(event) => {
                const mode = event.target.value === 'url' ? 'url' : 'file'
                setAdvFaceMode(mode)
                if (mode === 'file') updateProject((previous) => ({ ...previous, referenceUrl: '' }))
              }}
            >
              <option value="file">本地上传</option>
              <option value="url">公网直链</option>
            </select>
          </label>
          {advFaceMode === 'file' ? (
            <div className="dhr-advanced-panel dhr-advanced-panel--row">
              <button
                type="button"
                className="dhr-ghost-btn"
                onClick={() => {
                  updateProject((previous) => ({ ...previous, referenceName: '示例参考图 · 女主.png', referenceUrl: '' }))
                  notify('UI 预览：已选用本地虚构示例参考图，不会读取本机文件。', 'info')
                }}
              >
                <Upload size={14} /><span>上传本地参考图</span>
              </button>
              <span className="dhr-muted">{project.referenceName ?? '未选择本地文件'}</span>
            </div>
          ) : (
            <div className="dhr-advanced-panel">
              <input
                type="text"
                className="dhr-input"
                aria-label="目标人脸参考图公网地址"
                placeholder="示例参考图地址（仅预览，不发起请求）"
                value={project.referenceUrl}
                onChange={(event) => updateProject((previous) => ({ ...previous, referenceUrl: event.target.value }))}
              />
              <p className="dhr-muted">多人素材请指定目标人脸；本页仅保存为示例文本。</p>
            </div>
          )}
        </div>

        <label className="dhr-switch-row">
          <span>
            <b>允许原视频正放 / 倒放交替延长</b>
            <small>底模短于配音时，将自动正放与倒放交替补齐时长，避免口播被截断。</small>
          </span>
          <input
            type="checkbox"
            checked={project.videoExtension !== false}
            onChange={(event) => updateProject((previous) => ({ ...previous, videoExtension: event.target.checked }))}
          />
        </label>
      </DialogShell>
    )
  }

  /* ------------------------------ 创作视图 ------------------------------ */

  const renderMonitor = () => {
    const sourceReady = hasSource
    const resultReady = Boolean(version?.hasVideo)
    const resultFailed = Boolean(version && FAILED_STATUSES.includes(version.status))
    const audioDuration = version?.audioDuration ?? scriptDuration.seconds
    return (
      <section className="dhr-monitor" aria-label="视频预览">
        <div className="dhr-monitor-card">
          <div className="dhr-monitor-top">
            <div className="dhr-monitor-tabs" role="tablist" aria-label="预览内容">
              <button
                type="button"
                role="tab"
                aria-selected={preview === 'source'}
                className={`dhr-monitor-tab${preview === 'source' ? ' is-active' : ''}`}
                onClick={() => handlePreviewTab('source')}
              >
                原始形象
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={preview === 'result'}
                className={`dhr-monitor-tab${preview === 'result' ? ' is-active' : ''}`}
                onClick={() => handlePreviewTab('result')}
              >
                合成成片
                {readyCount > 0 ? <span className="dhr-tab-dot" aria-hidden="true" /> : null}
              </button>
            </div>
            <div className="dhr-source-menu-wrap">
              <button
                type="button"
                className="dhr-monitor-menu-btn"
                aria-expanded={sourceMenuOpen}
                aria-label="底模设置与参数"
                onClick={openSourceMenu}
              >
                <Settings2 size={13} />
                <span>底模设置</span>
                <ChevronDown size={12} />
              </button>
              {sourceMenuOpen ? (
                <div className="dhr-menu dhr-menu--right" role="menu" aria-label="底模设置菜单">
                  {project.source ? (
                    <div className="dhr-menu-source">
                      <b>{project.source.name}</b>
                      <small>{project.source.duration.toFixed(1)} 秒 · {project.source.width} × {project.source.height}</small>
                    </div>
                  ) : null}
                  <button type="button" role="menuitem" onClick={handleSourceUpload}>
                    <Upload size={14} /><span>{hasSource ? '更换本地底模视频' : '上传本地底模视频'}</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => applyTemplate(false)}>
                    <Sparkles size={14} /><span>载入官方示例素材</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => applyTemplate(true)}>
                    <Film size={14} /><span>载入成片演示示例</span>
                  </button>
                  <hr />
                  <button type="button" role="menuitem" onClick={handleToggleLoop}>
                    <RefreshCw size={14} />
                    <span className="dhr-menu-split">
                      <span>循环预览原视频</span>
                      <em>{loop ? '已开启' : '关闭'}</em>
                    </span>
                  </button>
                  <button type="button" role="menuitem" onClick={openAdvancedModal}>
                    <Settings2 size={14} /><span>高级设置（人脸参考图 / 延展模式）</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="dhr-screen" data-preview={preview}>
            {preview === 'source' ? (
              sourceReady ? (
                <div className="dhr-player" data-playing={previewPlaying}>
                  <StageArt
                    palette={palette}
                    title="原始形象"
                    subtitle={project.source?.name ?? '公网视频示例（仅预览文本）'}
                  />
                  <div className="dhr-player-bar">
                    <button
                      type="button"
                      className="dhr-play-btn"
                      aria-label={previewPlaying ? '暂停原始形象预览' : '播放原始形象预览'}
                      onClick={() => handleTogglePreviewPlay(sourceReady, '原始形象')}
                    >
                      {previewPlaying ? <Pause size={15} /> : <Play size={15} />}
                    </button>
                    <div className="dhr-progress" aria-hidden="true"><i /></div>
                    <span className="dhr-player-time">00:00 / {clampClock(project.source?.duration ?? selectedTemplate.duration)}</span>
                    <button
                      type="button"
                      className="dhr-icon-btn dhr-icon-btn--dark"
                      aria-label="删除底模视频"
                      disabled={busyAny}
                      onClick={handleClearSource}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="dhr-player-meta">
                    {project.source
                      ? `${project.source.duration.toFixed(1)} 秒 · ${project.source.width} × ${project.source.height} · 循环预览${loop ? '已开启' : '已关闭'}`
                      : `公网直链示例（仅文本）· 循环预览${loop ? '已开启' : '已关闭'}`}
                  </p>
                </div>
              ) : (
                <div className="dhr-monitor-empty">
                  <div className="dhr-empty-icon"><Upload size={22} /></div>
                  <h4>先放入你的人物视频</h4>
                  <p>正面单人、脸部清晰、光线均匀，少遮挡、少转头。</p>
                  <p className="dhr-empty-limits">MP4/MOV/AVI · 10–20 秒 · ≤200 MB · 推荐 H.264</p>
                  <div className="dhr-empty-actions">
                    <button type="button" className="dhr-primary-btn" onClick={handleSourceUpload}>
                      <Upload size={13} /><span>上传人物视频</span>
                    </button>
                    <button type="button" className="dhr-ghost-btn" onClick={() => applyTemplate(false)}>
                      <Sparkles size={13} /><span>官方示例</span>
                    </button>
                  </div>
                  <p className="dhr-empty-note">UI 预览：点击只会选用本地虚构示例底模，不会读取本机文件或上传。</p>
                </div>
              )
            ) : resultReady ? (
              <div className="dhr-player" data-playing={previewPlaying}>
                <StageArt
                  palette={palette}
                  title="合成成片"
                  subtitle={version?.sourceName ?? '示例成片 · 仅预览'}
                  badge="口型已完成"
                />
                <div className="dhr-player-bar">
                  <button
                    type="button"
                    className="dhr-play-btn"
                    aria-label={previewPlaying ? '暂停合成成片预览' : '播放合成成片预览'}
                    onClick={() => handleTogglePreviewPlay(resultReady, '合成成片')}
                  >
                    {previewPlaying ? <Pause size={15} /> : <Play size={15} />}
                  </button>
                  <div className="dhr-progress" aria-hidden="true"><i /></div>
                  <span className="dhr-player-time">00:00 / {clampClock(audioDuration)}</span>
                  <button
                    type="button"
                    className="dhr-chip dhr-chip--dark"
                    onClick={() => notify('UI 预览：下载未连接，不会生成或下载视频文件。', 'info')}
                  >
                    <Upload size={12} /><span>下载口型视频</span>
                  </button>
                </div>
                <p className="dhr-player-meta">
                  {version?.audioDuration ? `${Math.round(version.audioDuration)}s · ` : ''}站内视频默认保留约 7 天；请及时下载（本页仅示例）。
                </p>
              </div>
            ) : resultFailed ? (
              <div className="dhr-monitor-empty dhr-monitor-empty--result">
                <Film size={34} className="dhr-empty-icon-svg" />
                <h4>{statusLabel(version?.status)}</h4>
                <p>{version?.error || '视频地址已不存在或超过保留期。请检查任务记录，按需重新生成。'}</p>
                <button type="button" className="dhr-ghost-btn" disabled={busyAny} onClick={handleRetryGenerate}>
                  <RefreshCw size={13} /><span>重新生成</span>
                </button>
              </div>
            ) : busy === 'scene' ? (
              <div className="dhr-monitor-empty dhr-monitor-empty--result">
                <LoaderCircle size={28} className="dhr-spin" />
                <h4>场景生成中…</h4>
                <p>远端正在处理，可离开本页；回来后恢复查询。这里展示真实阶段，不虚构完成百分比。</p>
                <span className="dhr-pill">UI 预览 · 未提交真实任务</span>
              </div>
            ) : (
              <div className="dhr-monitor-empty dhr-monitor-empty--result">
                <Film size={34} className="dhr-empty-icon-svg" />
                <h4>{statusLabel(version?.status)}</h4>
                <p>在右侧确认配音并试听后生成口型，成片将在这里播放。</p>
                <button type="button" className="dhr-ghost-btn" onClick={() => applyTemplate(true)}>
                  <Sparkles size={13} /><span>载入成片演示示例</span>
                </button>
              </div>
            )}

            {preview === 'result' && version ? (
              <span className="dhr-monitor-badge"><i aria-hidden="true" />{statusLabel(version.status)}</span>
            ) : null}
          </div>

          <div className="dhr-monitor-foot">
            <div className="dhr-monitor-caption">
              {preview === 'result' && resultReady ? (
                <>
                  <b>{version?.sourceName?.trim() || '合成成片'}</b>
                  <small>
                    {[audioReady && version?.audioDuration ? `${Math.round(version.audioDuration)}s` : null, '本地示例']
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </>
              ) : (
                <small>{hasSource ? '当前为原始形象示例预览' : '尚未选择人物底模素材'}</small>
              )}
            </div>
            <label className="dhr-auth-pill" data-authorized={project.authorized}>
              <input
                type="checkbox"
                checked={project.authorized}
                disabled={busyAny}
                aria-label="肖像合规授权"
                onChange={(event) => handleToggleAuthorize(event.target.checked)}
              />
              <ShieldCheck size={13} />
              <span>{project.authorized ? '肖像合规' : '待授权'}</span>
            </label>
          </div>
          <p className="dhr-auth-hint">
            {project.authorized
              ? '已确认肖像与声音使用权，可上传底模并合成口型（示例预览）。'
              : '确认底模肖像与声音使用权，勾选右侧「肖像合规」后再上传或合成。'}
          </p>
        </div>
      </section>
    )
  }

  const renderAudioPlayer = () => (
    <div className="dhr-audio-player" data-playing={audioPlaying}>
      <button
        type="button"
        className="dhr-play-btn dhr-play-btn--soft"
        aria-label={audioPlaying ? '暂停本镜配音试听' : '试听本镜配音'}
        onClick={toggleAudioPlay}
      >
        {audioPlaying ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div className="dhr-audio-meta">
        <b>试听配音</b>
        <small>
          {version?.voiceLabel ?? currentVoiceLabel}
          {version?.audioDuration || version?.hasAudio ? ` · ${(version?.audioDuration ?? scriptDuration.seconds).toFixed(1)} 秒` : ''}
          {' · '}配音已就绪
        </small>
      </div>
      <div className="dhr-mini-wave" aria-hidden="true">
        {META_WAVE_BARS.map((height, index) => (
          <i key={index} style={{ height: `${height}%` }} />
        ))}
      </div>
      <div className="dhr-audio-actions">
        <button
          type="button"
          className="dhr-chip"
          disabled={busyAny}
          onClick={handleGenerateAudio}
        >
          {busy === 'audio' ? <LoaderCircle size={12} className="dhr-spin" /> : <RefreshCw size={12} />}
          <span>{busy === 'audio' ? '配音生成中…' : '重新生成配音'}</span>
        </button>
        <button
          type="button"
          className="dhr-icon-btn"
          aria-label="删除配音"
          title="删除配音"
          disabled={busyAny}
          onClick={handleDeleteAudio}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )

  const renderScriptCard = () => {
    const toolsDisabled = busyAny
    const singleScript = countScriptCharacters(segment.text) <= DIGITAL_HUMAN_SCRIPT_LIMIT && !/\n\s*\n/.test(segment.text)
    return (
      <section className="dhr-script-card" aria-label="文稿与配音">
        <div className="dhr-dub-head">
          <div className="dhr-dub-title">
            <span className="dhr-shot-tag">SHOT {segmentIndex + 1}</span>
            <h3>第 {segmentIndex + 1} 镜 · 台词与口播配音</h3>
          </div>
          <div className="dhr-dub-tools">
            <label className="dhr-inline-field">
              <span className="dhr-sr-only">配音方式</span>
              <select
                className="dhr-select dhr-select--sm"
                aria-label="配音方式"
                value={dubSourceMode}
                disabled={busyAny}
                onChange={(event) => changeDubSourceMode(event.target.value as DigitalHumanDubSourceMode)}
              >
                {DH_DUB_SOURCE_MODES.map((mode) => (
                  <option key={mode.id} value={mode.id}>{mode.label}</option>
                ))}
              </select>
            </label>
            {dubSourceMode === 'ai' ? (
              <label className="dhr-inline-field">
                <span className="dhr-sr-only">配音音色</span>
                <span className="dhr-voice-select">
                  <Mic size={12} aria-hidden="true" />
                  <select
                    className="dhr-select dhr-select--sm"
                    aria-label="选择配音音色"
                    value={currentVoiceId}
                    disabled={busyAny}
                    onChange={(event) => {
                      const nextVoice = DH_VOICES.find((voice) => voice.id === event.target.value)
                      if (!nextVoice) return
                      updateProject((previous) => ({ ...previous, voiceId: nextVoice.id }))
                      notify(`UI 预览：本镜配音音色已切换为「${nextVoice.label}」。`, 'info')
                    }}
                  >
                    {DH_VOICES.map((voice) => (
                      <option key={voice.id} value={voice.id}>{voice.label}</option>
                    ))}
                  </select>
                </span>
              </label>
            ) : null}
          </div>
        </div>

        <div className="dhr-script-editor-wrap">
          <textarea
            className="dhr-script-textarea"
            aria-label="口播文稿"
            value={segment.text}
            disabled={busyAny}
            maxLength={DIGITAL_HUMAN_SCRIPT_LIMIT + 50}
            placeholder={DH_SCRIPT_PLACEHOLDER}
            onChange={(event) => handleScriptChange(event.target.value)}
          />
        </div>

        {audioMismatchVersion ? (
          <div className="dhr-mismatch-banner">
            <span><RefreshCw size={13} /><span>文案已修改，与当前配音不一致。请重新配音或恢复此前文案。</span></span>
            <button type="button" className="dhr-chip" disabled={busyAny} onClick={handleRestoreVersionText}>
              <span>恢复该版本文稿</span>
            </button>
          </div>
        ) : null}

        {dubSourceMode === 'ai' ? (
          audioReady ? (
            renderAudioPlayer()
          ) : (
            <div className="dhr-dub-empty">
              <button
                type="button"
                className="dhr-primary-btn"
                disabled={busyAny || generateAudioBlockReason(project, segment, busyAny) !== null}
                onClick={handleGenerateAudio}
              >
                {busy === 'audio' ? <LoaderCircle size={14} className="dhr-spin" /> : <Mic size={14} />}
                <span>{busy === 'audio' ? '配音生成中…' : '生成本段配音'}</span>
              </button>
              <span className="dhr-muted">完成配音后在本页试听，再生成口型</span>
              {!hasSource ? <span className="dhr-muted">上传底模视频后可进行示例配音与合成。</span> : null}
            </div>
          )
        ) : (
          <div className="dhr-import-panel" role="region" aria-label="导入来源">
            {audioReady ? renderAudioPlayer() : null}
            <p className="dhr-muted">从以下来源导入音频</p>
            <div className="dhr-import-cards">
              <button type="button" className="dhr-import-card dhr-import-card--primary" disabled={busyAny} onClick={() => setModal({ kind: 'workshop' })}>
                <span className="dhr-import-icon"><Headphones size={18} /></span>
                <span><b>配音工坊</b><small>从配音工坊挑选已生成音频</small></span>
              </button>
              <button type="button" className="dhr-import-card" disabled={busyAny} onClick={handleUploadAudioSimulated}>
                <span className="dhr-import-icon"><Upload size={18} /></span>
                <span><b>本地上传</b><small>上传本机 mp3、wav 等音频文件</small></span>
              </button>
            </div>
            <div className="dhr-import-more">
              <button
                type="button"
                className="dhr-chip"
                disabled={busyAny}
                onClick={() => {
                  setPublicAudioInput('')
                  setModal({ kind: 'audio-url' })
                }}
              >
                <Globe size={13} /><span>公网音频</span>
              </button>
              <button
                type="button"
                className="dhr-chip"
                disabled={busyAny}
                onClick={() => applyRecording(DH_IMPORT_SAMPLES[0]!, true)}
              >
                <Sparkles size={13} /><span>示例配音</span>
              </button>
            </div>
            <p className="dhr-muted">UI 预览：导入内容仅作为示例音频占位，不读取文件、不访问地址、不播放声音。</p>
          </div>
        )}

        <div className="dhr-script-meta">
          <div className="dhr-meta-items">
            <span><strong>{charCount}</strong> 字</span>
            {hasSource ? (
              <>
                <i aria-hidden="true" />
                <span><Clock size={11} aria-hidden="true" />{scriptDuration.approximate ? '~' : ''}{scriptDuration.seconds} 秒</span>
                <i aria-hidden="true" />
                <span><Coins size={11} aria-hidden="true" />配音 <strong>{estimateVoiceCredits(charCount)}</strong></span>
                <i aria-hidden="true" />
                <span><Film size={11} aria-hidden="true" />合成 <strong>{estimateRetalkCredits(version?.audioDuration ?? scriptDuration.seconds)}</strong></span>
              </>
            ) : (
              <>
                <i aria-hidden="true" />
                <span>上传底模视频后显示时长与积分预估</span>
              </>
            )}
          </div>
          <div className="dhr-script-tools">
            <button
              type="button"
              className="dhr-chip dhr-tools-trigger"
              aria-expanded={scriptToolsOpen}
              onClick={() => {
                setSourceMenuOpen(false)
                setScriptToolsOpen((open) => !open)
              }}
            >
              <FileText size={13} /><span>文案工具</span><ChevronDown size={12} />
            </button>
            {scriptToolsOpen ? (
              <div className="dhr-menu dhr-menu--right dhr-menu--tools" role="menu" aria-label="文案工具菜单">
                <button type="button" role="menuitem" onClick={() => { setScriptToolsOpen(false); notify('UI 预览：文档导入未连接，不会读取本机 TXT / MD / Word 文件。', 'info') }}>
                  <Upload size={14} /><span>导入文档（.txt / .md / .docx）</span>
                </button>
                <button type="button" role="menuitem" onClick={() => applyTemplate(false)}>
                  <Sparkles size={14} /><span>导入官方示例（底模+配音+台词）</span>
                </button>
                <button type="button" role="menuitem" disabled={toolsDisabled || !segment.text.trim() || singleScript} onClick={handleSplitParagraphs}>
                  <FileText size={14} /><span>按空行拆为多段</span>
                </button>
                <button type="button" role="menuitem" onClick={() => { setScriptToolsOpen(false); notify('UI 预览：脚本创作历史导入未连接，不会读取任何历史记录。', 'info') }}>
                  <FileText size={14} /><span>从脚本创作历史导入</span>
                </button>
                {project.segments.length > 1 ? (
                  <button type="button" role="menuitem" disabled={toolsDisabled} onClick={() => { setScriptToolsOpen(false); notify('UI 预览：整篇顺序生成未连接，不会自动配音或合成。', 'info') }}>
                    <Sparkles size={14} /><span>一键顺序生成整篇（配音与口型）</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="dhr-generate-row">
          <button
            type="button"
            className="dhr-generate-btn"
            disabled={primaryBlockReason !== null || busyAny}
            title={primaryBlockReason ?? undefined}
            onClick={handlePrimaryGenerate}
          >
            {busy === 'scene' ? <LoaderCircle size={16} className="dhr-spin" /> : audioReady ? <Video size={16} /> : <Mic size={16} />}
            <span>
              {busy === 'scene'
                ? '场景生成中…'
                : busy === 'audio'
                  ? '配音生成中…'
                  : audioReady
                    ? '确认配音，生成场景'
                    : '生成本段配音'}
            </span>
          </button>
          {primaryBlockReason && !busyAny ? (
            <span className="dhr-generate-hint">{primaryBlockReason}</span>
          ) : (
            <span className="dhr-generate-hint">
              {audioReady
                ? `生成目标：第 ${segmentIndex + 1} 镜 · 约 ${estimateRetalkCredits(version?.audioDuration ?? scriptDuration.seconds)} 积分（示例预估）`
                : '先生成或导入本段配音，再确认口型合成。'}
            </span>
          )}
        </div>

        {version?.status === 'FAILED' || version?.status === 'failed' || version?.status === 'EXPIRED' ? (
          <p className="dhr-warn-note">重新生成需要再次提交，并可能产生新的费用；请先检查失败原因、素材及音频。本页为 UI 预览，不会真实扣费。</p>
        ) : null}
      </section>
    )
  }

  const renderTimeline = () => {
    const total = project.segments.length
    if (timelineCollapsed) {
      return (
        <section className="dhr-timeline is-collapsed" aria-label="口播段落">
          <div className="dhr-timeline-summary">
            <button type="button" className="dhr-timeline-summary-main" onClick={() => setTimelineCollapsed(false)}>
              <Film size={14} /><span>口播段落 · {total} 段 · {readyCount} 段已成片</span>
            </button>
            <div className="dhr-timeline-actions">
              <button type="button" className="dhr-icon-btn" aria-label="合成历史" onClick={openHistory}><History size={14} /></button>
              <button type="button" className="dhr-icon-btn" aria-label="展开口播段落" onClick={() => setTimelineCollapsed(false)}><ChevronUp size={14} /></button>
            </div>
          </div>
        </section>
      )
    }
    return (
      <section className="dhr-timeline" aria-label="口播段落">
        <div className="dhr-timeline-head">
          <div className="dhr-timeline-title">
            <Film size={14} />
            <h4>口播段落</h4>
            <span className="dhr-count-pill">{total} 段 · {readyCount} 已成片</span>
          </div>
          <div className="dhr-timeline-actions">
            {readyCount >= 2 ? (
              <button type="button" className="dhr-ghost-btn dhr-merge-btn" disabled={busyAny} onClick={handleMergeVideo}>
                <Film size={13} /><span>合并成片</span>
              </button>
            ) : null}
            <button type="button" className="dhr-icon-btn" aria-label="合成历史" title="合成历史" onClick={openHistory}>
              <History size={14} />
            </button>
            <button type="button" className="dhr-icon-btn" aria-label="增加口播段" title="增加口播段" disabled={busyAny} onClick={handleAddSegment}>
              <Plus size={14} />
            </button>
            <button type="button" className="dhr-icon-btn" aria-label="收起口播段落" title="收起" onClick={() => setTimelineCollapsed(true)}>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
        <div className="dhr-track">
          {project.segments.map((item, index) => {
            const railState = segmentRailState(item)
            const itemVersion = activeVersion(item)
            const selected = item.id === segment.id
            const previewText = formatSegmentPreview(item.text)
            return (
              <article
                key={item.id}
                className={`dhr-segment${selected ? ' is-active' : ''}`}
                data-status={railState.kind}
              >
                <button type="button" className="dhr-segment-select" onClick={() => selectSegment(item.id)}>
                  <span className="dhr-segment-index" aria-hidden="true">{index + 1}</span>
                  <span className="dhr-segment-rail">
                    <span className="dhr-segment-status">{railState.label}</span>
                    <span className="dhr-segment-preview" data-empty={!previewText}>{previewText || '暂无台词'}</span>
                  </span>
                </button>
                <div className="dhr-segment-ops">
                  {item.versions.length > 0 ? (
                    <select
                      className="dhr-select dhr-select--xs"
                      aria-label={`第 ${index + 1} 段版本`}
                      value={item.activeVersionId ?? itemVersion?.id ?? ''}
                      disabled={busyAny}
                      onChange={(event) => handleSelectTake(item.id, event.target.value)}
                    >
                      {item.versions.map((entry, versionIndex) => (
                        <option key={entry.id} value={entry.id}>
                          版本 {versionIndex + 1} · {statusLabel(entry.status)}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  <button
                    type="button"
                    className="dhr-icon-btn"
                    aria-label={`将第 ${index + 1} 段上移`}
                    title="上移"
                    disabled={index === 0 || busyAny}
                    onClick={() => handleMoveSegment(item.id, -1)}
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="dhr-icon-btn"
                    aria-label={`将第 ${index + 1} 段下移`}
                    title="下移"
                    disabled={index === project.segments.length - 1 || busyAny}
                    onClick={() => handleMoveSegment(item.id, 1)}
                  >
                    <ChevronDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="dhr-icon-btn dhr-icon-btn--danger"
                    aria-label={`删除第 ${index + 1} 段`}
                    title="删除此片段"
                    disabled={project.segments.length <= 1 || busyAny}
                    onClick={() => handleDeleteSegment(item.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
        <p className="dhr-timeline-hint">每段独立配音和合成，完成后可一起放入 IP 视频。单次素材实际时长为 2–120 秒。</p>
      </section>
    )
  }

  const renderWork = () => (
    <>
      <section className="dhr-project-bar" aria-label="项目与模板">
        <div className="dhr-project-row">
          <label className="dhr-inline-field dhr-project-select">
            <span>当前项目</span>
            <select
              className="dhr-select"
              aria-label="切换口播项目"
              value={project.id}
              disabled={busyAny}
              onChange={(event) => selectProject(event.target.value)}
            >
              {projects.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <span className="dhr-save-status" role="status">
            <CheckCircle2 size={13} />
            UI 预览草稿 · 不写入本机存储
          </span>
          <span className="dhr-muted">最近编辑：{project.updatedLabel}</span>
          <div className="dhr-project-actions">
            <button type="button" className="dhr-ghost-btn" aria-label="新建项目" onClick={openCreateModal}>
              <Plus size={14} /><span>新建项目</span>
            </button>
            <button type="button" className="dhr-ghost-btn" aria-label="重命名当前项目" disabled={busyAny} onClick={openRenameModal}>
              <Pencil size={14} /><span>重命名</span>
            </button>
            <button type="button" className="dhr-ghost-btn dhr-ghost-btn--danger" aria-label="删除项目" disabled={busyAny} onClick={() => setModal({ kind: 'delete' })}>
              <Trash2 size={14} /><span>删除项目</span>
            </button>
          </div>
        </div>
        <div className="dhr-template-row">
          <div className="dhr-template-head">
            <Sparkles size={14} />
            <b>模板与示例素材</b>
            <span className="dhr-pill">3 个虚构模板</span>
          </div>
          <label className="dhr-inline-field dhr-template-select">
            <span className="dhr-sr-only">数字人模板</span>
            <select
              className="dhr-select"
              aria-label="选择数字人模板"
              value={selectedTemplateId}
              onChange={(event) => selectTemplateAndId(event.target.value)}
            >
              {DH_SOURCE_TEMPLATES.map((template) => (
                <option key={template.id} value={template.id}>{template.name}</option>
              ))}
            </select>
          </label>
          <div className="dhr-template-info">
            <p>{selectedTemplate.description}</p>
            <small className="dhr-muted">
              {selectedTemplate.duration} 秒 · {selectedTemplate.width} × {selectedTemplate.height} · 建议音色：{DH_VOICES.find((voice) => voice.id === selectedTemplate.suggestedVoiceId)?.label ?? '示例音色'}
            </small>
          </div>
          <div className="dhr-template-actions">
            <button type="button" className="dhr-ghost-btn" disabled={busyAny} onClick={() => applyTemplate(false)}>
              <Upload size={14} /><span>载入模板素材</span>
            </button>
            <button type="button" className="dhr-primary-btn" disabled={busyAny} onClick={() => applyTemplate(true)}>
              <Film size={14} /><span>载入成片演示示例</span>
            </button>
          </div>
        </div>
      </section>

      <div className="dhr-studio">
        {renderMonitor()}
        <div className="dhr-editor-column">{renderScriptCard()}</div>
      </div>

      {renderTimeline()}
    </>
  )

  /* ------------------------------ 历史视图 ------------------------------ */

  const renderHistory = () => (
    <section className="dhr-history" aria-label="合成历史">
      <div className="dhr-history-head">
        <div>
          <h2>合成历史</h2>
          <p className="dhr-muted">本地虚构样例记录；打开或删除只影响当前页面，不读取真实任务或存储。</p>
        </div>
        <div className="dhr-layout-tabs" role="group" aria-label="历史展示方式">
          {(['cards', 'list'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`dhr-layout-tab${layout === option ? ' is-active' : ''}`}
              aria-pressed={layout === option}
              onClick={() => setLayout(option)}
            >
              {option === 'cards' ? '卡片' : '列表'}
            </button>
          ))}
        </div>
      </div>
      {history.length === 0 ? (
        <div className="dhr-history-empty">
          <History size={28} />
          <p>暂无数字人合成历史任务，请在「创作」面板合成口播视频</p>
          <button type="button" className="dhr-primary-btn" onClick={() => setView('work')}>返回创作</button>
        </div>
      ) : layout === 'cards' ? (
        <div className="dhr-history-list">
          {history.map((task) => (
            <article key={task.id} className="dhr-history-card">
              <div className="dhr-history-card-head">
                <div>
                  <b>{task.title}</b>
                  <small className="dhr-muted">{task.projectName} · {task.createdAt} · {task.durationSeconds} 秒</small>
                </div>
                <span className={`dhr-status is-${task.status}`}>{historyTaskStatusLabel(task)}</span>
              </div>
              {task.error ? <p className="dhr-history-error">{task.error}</p> : null}
              <div className="dhr-history-card-foot">
                <button type="button" className="dhr-ghost-btn" onClick={() => handleOpenHistoryTask(task)}>
                  <Film size={13} /><span>在工作台查看成片</span>
                </button>
                <button type="button" className="dhr-chip dhr-chip--danger" onClick={() => removeHistoryTask(task)}>
                  <Trash2 size={12} /><span>删除</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="dhr-table-wrap">
          <table className="dhr-history-table">
            <thead>
              <tr>
                <th>标题</th>
                <th>项目</th>
                <th>状态</th>
                <th>时长</th>
                <th>提交时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {history.map((task) => (
                <tr key={task.id}>
                  <td>
                    <b>{task.title}</b>
                    {task.error ? <small className="dhr-history-error">{task.error}</small> : null}
                  </td>
                  <td>{task.projectName}</td>
                  <td><span className={`dhr-status is-${task.status}`}>{historyTaskStatusLabel(task)}</span></td>
                  <td>{task.durationSeconds} 秒</td>
                  <td>{task.createdAt}</td>
                  <td>
                    <div className="dhr-table-actions">
                      <button type="button" className="dhr-chip" onClick={() => handleOpenHistoryTask(task)}>
                        <Film size={12} /><span>在工作台查看成片</span>
                      </button>
                      <button type="button" className="dhr-chip dhr-chip--danger" onClick={() => removeHistoryTask(task)}>
                        <Trash2 size={12} /><span>删除</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )

  return (
    <div className="dhr-page">
      <header className="dhr-head">
        <div className="dhr-head-copy">
          <span className="dhr-eyebrow">数字人 · UI 参考</span>
          <div className="dhr-title-row">
            <h1>数字人</h1>
            <span className="dhr-pill dhr-pill--accent">{DH_FIXTURE_NOTE}</span>
          </div>
          <p className="dhr-lead">准备人物视频，确认配音，分段制作口型，再去 IP 视频中编排成片。</p>
        </div>
        <nav className="dhr-view-tabs" aria-label="数字人页面视图">
          <button
            type="button"
            className={`dhr-view-tab${view === 'work' ? ' is-active' : ''}`}
            aria-pressed={view === 'work'}
            onClick={() => setView('work')}
          >
            创作
          </button>
          <button
            type="button"
            className={`dhr-view-tab${view === 'history' ? ' is-active' : ''}`}
            aria-pressed={view === 'history'}
            onClick={() => setView('history')}
          >
            合成历史
            {activeHistoryCount > 0 ? <span className="dhr-tab-badge">{activeHistoryCount}</span> : null}
          </button>
        </nav>
      </header>

      {notice ? (
        <div className={`dhr-notice is-${notice.tone}`} role="status" aria-live="polite">
          <span>{notice.text}</span>
          <button type="button" className="dhr-icon-btn" aria-label="关闭提示" onClick={() => setNotice(null)}>
            <X size={14} />
          </button>
        </div>
      ) : null}

      {view === 'work' ? renderWork() : renderHistory()}

      {renderModals()}

      <footer className="dhr-foot">
        <span>UI 预览 · {DH_FIXTURE_NOTE}</span>
        <span>所有交互只改变当前页面状态：不请求接口、不调用真实配音或口型合成、不播放或下载真实媒体、不读取本机文件、不写入持久存储；刷新后回到确定的示例状态。</span>
      </footer>
    </div>
  )
}
