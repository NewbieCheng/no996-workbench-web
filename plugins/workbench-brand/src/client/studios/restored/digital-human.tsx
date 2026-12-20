/**
 * 数字人：主分支观感的本地草稿版。
 *
 * Phase 1 restores the main-branch studio shell — context / persona strip,
 * monitor column with preview placeholder, script + dub settings editor,
 * bottom timeline rail, dub source cards and history view — with no video
 * upload, rendering, TTS, background task or persistence. The monitor uses an
 * inline SVG/CSS placeholder only (never a real or sample face photo), and
 * the primary action either hands the local segment draft to the host's
 * official conversation or stays disabled as「待接入 AI 对话」.
 */
import { useId, useRef, useState, type ReactNode } from 'react'
import type { StudioPageProps } from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import sharedCss from './shared/restored.css'
import digitalHumanCss from './digital-human.css'

const PAGE_ID = 'digital-human' as const
const SCRIPT_MAX = 350
const RAIL_PREVIEW_CHARS = 32

type PageView = 'work' | 'history'
type PreviewTab = 'source' | 'result'
type DubSourceMode = 'ai' | 'import'

interface SegmentDraft {
  readonly id: string
  readonly text: string
}

type GlyphName =
  | 'film'
  | 'video'
  | 'upload'
  | 'sparkle'
  | 'shield'
  | 'settings'
  | 'chevron-down'
  | 'chevron-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'plus'
  | 'trash'
  | 'grip'
  | 'headphones'
  | 'history'
  | 'volume'
  | 'file'
  | 'scissors'
  | 'mic'
  | 'globe'
  | 'user'

const GLYPH_PATHS: Record<GlyphName, ReactNode> = {
  film: (
    <>
      <rect x="3.2" y="4.5" width="13.6" height="11" rx="2" />
      <path d="M7 4.5v11M13 4.5v11M3.5 8h3.3M3.5 12h3.3M13.2 8h3.3M13.2 12h3.3" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="5" width="10" height="10" rx="2" />
      <path d="m13 8 4-2v8l-4-2z" />
    </>
  ),
  upload: <path d="M10 13V4.5M6.8 7.5 10 4.3l3.2 3.2M4.5 13.5v2h11v-2" />,
  sparkle: (
    <path d="m10 3 .9 3.1L14 7l-3.1.9L10 11l-.9-3.1L6 7l3.1-.9zM15 12l.5 1.5L17 14l-1.5.5L15 16l-.5-1.5L13 14l1.5-.5z" />
  ),
  shield: (
    <>
      <path d="M10 3.2 15.5 5v4.3c0 3.3-2.2 5.8-5.5 7.2-3.3-1.4-5.5-3.9-5.5-7.2V5z" />
      <path d="m7.5 9.8 1.8 1.8 3.3-3.4" />
    </>
  ),
  settings: (
    <>
      <circle cx="10" cy="10" r="2.4" />
      <path d="M10 3.2v2M10 14.8v2M3.2 10h2M14.8 10h2M5.2 5.2l1.4 1.4M13.4 13.4l1.4 1.4M14.8 5.2l-1.4 1.4M6.6 13.4l-1.4 1.4" />
    </>
  ),
  'chevron-down': <path d="m5.5 8 4.5 4.5L14.5 8" />,
  'chevron-up': <path d="m5.5 12 4.5-4.5L14.5 12" />,
  'chevron-left': <path d="m12 5.5-4.5 4.5 4.5 4.5" />,
  'chevron-right': <path d="m8 5.5 4.5 4.5L8 14.5" />,
  plus: <path d="M10 4.5v11M4.5 10h11" />,
  trash: <path d="M4.5 6h11M8 6V4.2h4V6M6 6l.7 10h6.6L14 6M8.3 9v4.2M11.7 9v4.2" />,
  grip: <path d="M8 5.5h.01M12 5.5h.01M8 10h.01M12 10h.01M8 14.5h.01M12 14.5h.01" strokeWidth="2.4" />,
  headphones: (
    <>
      <path d="M4.5 12v-2a5.5 5.5 0 0 1 11 0v2" />
      <rect x="3.5" y="11" width="3" height="5" rx="1.2" />
      <rect x="13.5" y="11" width="3" height="5" rx="1.2" />
    </>
  ),
  history: <path d="M4 10a6 6 0 1 0 1.8-4.3M4 4.5v3h3M10 7v3.2l2 1.3" />,
  volume: <path d="M4 8h3l3.5-2.8v9.6L7 12H4zM13 7.5a3.5 3.5 0 0 1 0 5M15 5.5a6 6 0 0 1 0 9" />,
  file: <path d="M5 3.5h6l3.5 3.5v9.5H5zM11 3.5V7h3.5M7.5 11h5M7.5 13.5h3.5" />,
  scissors: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="6" cy="14" r="2" />
      <path d="M7.6 7.3 16 14M7.6 12.7 16 6" />
    </>
  ),
  mic: (
    <>
      <rect x="7.5" y="3" width="5" height="8.5" rx="2.5" />
      <path d="M4.8 9.6a5.2 5.2 0 0 0 10.4 0M10 14.8V17M7.4 17h5.2" />
    </>
  ),
  globe: (
    <>
      <circle cx="10" cy="10" r="6.2" />
      <path d="M3.8 10h12.4M10 3.8c2 1.8 3 3.9 3 6.2s-1 4.4-3 6.2c-2-1.8-3-3.9-3-6.2s1-4.4 3-6.2z" />
    </>
  ),
  user: (
    <>
      <circle cx="10" cy="7" r="2.8" />
      <path d="M4.5 16.2c.6-2.6 2.6-4 5.5-4s4.9 1.4 5.5 4" />
    </>
  ),
}

function Glyph({ name, size = 16 }: { readonly name: GlyphName; readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPH_PATHS[name]}
    </svg>
  )
}

function previewSegmentText(text: string, maxChars = RAIL_PREVIEW_CHARS): string {
  const flat = text.trim().replace(/\s+/g, ' ')
  if (!flat) return ''
  const chars = Array.from(flat)
  if (chars.length <= maxChars) return flat
  return `${chars.slice(0, maxChars).join('')}…`
}

export function RestoredDigitalHumanStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle(
    'digital-human',
    injectStyle ? `${sharedCss}\n${digitalHumanCss}` : '',
  )

  const uid = useId()
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const nextSegmentIdRef = useRef(2)

  const [pageView, setPageView] = useState<PageView>('work')
  const [previewTab, setPreviewTab] = useState<PreviewTab>('source')
  const [dubMode, setDubMode] = useState<DubSourceMode>('ai')
  const [segments, setSegments] = useState<readonly SegmentDraft[]>([
    { id: 'seg-1', text: '' },
  ])
  const [activeSegmentId, setActiveSegmentId] = useState('seg-1')
  const [portraitAuthorized, setPortraitAuthorized] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [timelineCollapsed, setTimelineCollapsed] = useState(false)
  const [handoffBusy, setHandoffBusy] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const canHandoff = typeof actions?.bringToConversation === 'function'
  const activeSegment =
    segments.find((segment) => segment.id === activeSegmentId) ?? segments[0]
  const activeSegmentKey = activeSegment?.id ?? activeSegmentId
  const activeIndex = Math.max(
    0,
    segments.findIndex((segment) => segment.id === activeSegmentKey),
  )
  const activeCharCount = activeSegment?.text.length ?? 0
  const hasAnyScript = segments.some((segment) => segment.text.trim().length > 0)

  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')
  const spaceLabel = context?.spaceId ? `空间 ${context.spaceId}` : '未指定空间'
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []

  const updateActiveText = (nextText: string): void => {
    if (!activeSegment) return
    const bounded = nextText.slice(0, SCRIPT_MAX)
    setSegments((previous) =>
      previous.map((segment) =>
        segment.id === activeSegmentKey ? { ...segment, text: bounded } : segment,
      ),
    )
  }

  const addSegment = (): void => {
    const id = `seg-${nextSegmentIdRef.current++}`
    setSegments((previous) => [...previous, { id, text: '' }])
    setActiveSegmentId(id)
    setTimelineCollapsed(false)
    setStatusMessage(
      `已新增第 ${segments.length + 1} 段空白台词（仅本地草稿）。`,
    )
  }

  const selectSegment = (id: string): void => {
    setActiveSegmentId(id)
  }

  const deleteSegment = (id: string): void => {
    if (segments.length <= 1) return
    const removedIndex = segments.findIndex((segment) => segment.id === id)
    const remaining = segments.filter((segment) => segment.id !== id)
    setSegments(remaining)
    if (id === activeSegmentKey) {
      const nextActive = remaining[Math.min(Math.max(removedIndex, 0), remaining.length - 1)]
      if (nextActive) setActiveSegmentId(nextActive.id)
    }
    setStatusMessage('已删除本地片段；仅修改本次会话草稿，不影响任何合成任务。')
  }

  const moveSegment = (id: string, direction: -1 | 1): void => {
    setSegments((previous) => {
      const index = previous.findIndex((segment) => segment.id === id)
      const target = index + direction
      if (index < 0 || target < 0 || target >= previous.length) return previous
      const next = [...previous]
      const [moved] = next.splice(index, 1)
      if (!moved) return previous
      next.splice(target, 0, moved)
      return next
    })
  }

  const applySplit = (): void => {
    if (!activeSegment) return
    const parts = activeSegment.text
      .split(/\r?\n\s*\r?\n/)
      .map((part) => part.trim())
      .filter(Boolean)
    if (parts.length <= 1) {
      setStatusMessage('当前台词没有空行可拆分：用空行分隔即可拆成多段。')
      notify(actions, '未找到可用于拆分的空行。', 'info')
      return
    }
    const replacement: SegmentDraft[] = parts.map((part, index) => ({
      id: index === 0 ? activeSegment.id : `seg-${nextSegmentIdRef.current++}`,
      text: part.slice(0, SCRIPT_MAX),
    }))
    setSegments((previous) =>
      previous.flatMap((segment) =>
        segment.id === activeSegment.id ? replacement : [segment],
      ),
    )
    setActiveSegmentId(replacement[0]?.id ?? activeSegment.id)
    setStatusMessage(
      `已按空行拆分为 ${parts.length} 段（仅本地编辑；未生成配音或视频）。`,
    )
    notify(actions, `已拆分为 ${parts.length} 段本地台词。`, 'info')
  }

  const switchDubMode = (mode: DubSourceMode): void => {
    setDubMode(mode)
    setToolsOpen(false)
    setStatusMessage(
      mode === 'ai'
        ? '已切换到「自己配音」界面：仅本地展示，未连接音色或配音生成。'
        : '已切换到「导入配音」界面：未连接配音工坊与音频上传，不会显示示例音频。',
    )
  }

  const buildDraftText = (): string => {
    const lines = [
      '【数字人 · 口播分段草稿】',
      `配音方式：${dubMode === 'ai' ? '自己配音' : '导入配音'}`,
      '参考音色：未指定（未连接音色目录）',
      `肖像合规本地声明：${portraitAuthorized ? '已勾选' : '未勾选'}`,
    ]
    if (context?.projectName) lines.push(`项目：${context.projectName}`)
    if (context?.spaceId) lines.push(`空间：${context.spaceId}`)
    if (personas.length) lines.push(`关联人设：${personas.map((item) => item.label).join('、')}`)
    if (products.length) lines.push(`关联产品：${products.map((item) => item.label).join('、')}`)
    if (materials.length) lines.push(`关联素材：${materials.map((item) => item.label).join('、')}`)
    lines.push('分段台词：')
    segments.forEach((segment, index) => {
      const marker = segment.id === activeSegmentKey ? '（当前镜）' : ''
      lines.push(
        `第 ${index + 1} 段${marker}：${segment.text.trim() || '（空）'}`,
      )
    })
    lines.push('说明：未连接口型合成服务，未上传底模或音频，未生成视频。')
    return lines.join('\n')
  }

  const handleGenerate = async (): Promise<void> => {
    if (!canHandoff) {
      notify(actions, '当前宿主未提供「带到 AI 对话」入口，待接入 AI 对话。', 'info')
      return
    }
    if (!hasAnyScript) {
      setStatusMessage('请先填写至少一段台词，再带到 AI 对话。')
      notify(actions, '请先填写至少一段台词。', 'error')
      return
    }
    setHandoffBusy(true)
    setStatusMessage('正在把数字人分段草稿带到 AI 对话…')
    const items = segments.map((segment) => ({ id: segment.id, text: segment.text }))
    const ok = await handoffDraft(actions, {
      pageId: PAGE_ID,
      methodId: 'digital-human-retalk',
      title: '数字人 · 口播分段草稿',
      draftText: buildDraftText(),
      context,
      items,
      selectedItemIds: [activeSegmentKey],
      targetItemId: activeSegmentKey,
      mode: 'generate',
    })
    setHandoffBusy(false)
    if (ok) {
      setStatusMessage(
        '已将分段台词草稿带到 AI 对话；请在官方对话中确认，不会上传素材、生成视频或自动发送。',
      )
      notify(actions, '已带到 AI 对话，请确认后发送。', 'info')
    } else {
      setStatusMessage('未能带到 AI 对话：交接入口不可用或被拒绝，草稿仍保留在本页。')
      notify(actions, '未能带到 AI 对话，请稍后重试。', 'error')
    }
  }

  const primaryLabel = canHandoff
    ? '生成数字人视频 · 带到 AI 对话'
    : '生成数字人视频（待接入 AI 对话）'
  const primaryTitle = !canHandoff
    ? '待接入 AI 对话：当前宿主未提供带到对话入口'
    : !hasAnyScript
      ? '请先填写至少一段台词'
      : '把分段台词草稿带到 AI 对话确认，不上传素材、不自动发送'
  const primaryIcon: GlyphName = canHandoff ? 'video' : 'film'

  return (
    <RestoredRoot pageId={PAGE_ID} className="rdh-root">
      <RestoredHeader
        title="数字人"
        onBack={actions?.onBack}
        leading={
          <div className="rdh-view-tabs no996-topbarSeg" role="tablist" aria-label="数字人页视图">
            <button
              type="button"
              role="tab"
              id={`${uid}-tab-work`}
              aria-selected={pageView === 'work'}
              aria-controls={`${uid}-panel-work`}
              className="rdh-view-tab"
              data-active={pageView === 'work' ? 'true' : undefined}
              onClick={() => setPageView('work')}
            >
              创作
            </button>
            <button
              type="button"
              role="tab"
              id={`${uid}-tab-history`}
              aria-selected={pageView === 'history'}
              aria-controls={`${uid}-panel-history`}
              className="rdh-view-tab"
              data-active={pageView === 'history' ? 'true' : undefined}
              onClick={() => setPageView('history')}
            >
              历史
            </button>
          </div>
        }
        compact={
          <RestoredSelect
            variant="topbar"
            ariaLabel="数字人页视图"
            value={pageView}
            options={[
              { value: 'work', label: '创作' },
              { value: 'history', label: '历史' },
            ]}
            onChange={(value) => setPageView(value as PageView)}
          />
        }
        actions={
          <RestoredTopbarStatus className="rdh-save-status" role="status">
            仅本次会话，刷新丢失
          </RestoredTopbarStatus>
        }
      />

      <RestoredBody defaultWidth={1260} minWidth={720}>
      {pageView === 'work' ? (
        <div
          className="rdh-panel"
          role="tabpanel"
          id={`${uid}-panel-work`}
          aria-labelledby={`${uid}-tab-work`}
        >
          <div className="rdh-context" aria-label="数字人上下文与人设">
            <div className="rdh-context-row">
              <span className="rdh-context-label">上下文</span>
              <span className="rdh-ctx-chip">项目：{projectLabel}</span>
              <span className="rdh-ctx-chip">{spaceLabel}</span>
              <span className="rdh-ctx-chip">
                产品：{products.length ? products.map((item) => item.label).join('、') : '未关联'}
              </span>
              <span className="rdh-ctx-chip">
                素材：{materials.length ? materials.map((item) => item.label).join('、') : '未关联'}
              </span>
              <span className="rdh-context-note">仅本地引用，不上传、不写入</span>
            </div>
            <div className="rdh-persona-chips" aria-label="关联人设">
              {personas.length > 0 ? (
                personas.map((persona) => (
                  <span key={persona.id} className="rdh-persona-chip">
                    <Glyph name="user" size={13} />
                    <span>{persona.label}</span>
                  </span>
                ))
              ) : (
                <span className="rdh-persona-chip rdh-persona-chip--empty">
                  <Glyph name="user" size={13} />
                  <span>未关联人设</span>
                </span>
              )}
              <span className="rdh-persona-chip rdh-persona-chip--muted">
                <Glyph name="volume" size={13} />
                <span>参考音色：未指定（未连接音色目录）</span>
              </span>
            </div>
          </div>

          <div className="rdh-studio">
            <div className="rdh-stage">
              <section className="rdh-monitor-col" aria-label="视频预览">
                <div className="rdh-monitor-card">
                  <div className="rdh-monitor-nav">
                    <div className="rdh-monitor-tabs no996-seg" role="tablist" aria-label="预览内容">
                      <button
                        type="button"
                        role="tab"
                        id={`${uid}-monitor-tab-source`}
                        aria-selected={previewTab === 'source'}
                        aria-controls={`${uid}-monitor-panel`}
                        className="rdh-monitor-tab"
                        data-active={previewTab === 'source' ? 'true' : undefined}
                        onClick={() => setPreviewTab('source')}
                      >
                        原始形象
                      </button>
                      <button
                        type="button"
                        role="tab"
                        id={`${uid}-monitor-tab-result`}
                        aria-selected={previewTab === 'result'}
                        aria-controls={`${uid}-monitor-panel`}
                        className="rdh-monitor-tab"
                        data-active={previewTab === 'result' ? 'true' : undefined}
                        onClick={() => setPreviewTab('result')}
                      >
                        合成成片
                      </button>
                    </div>
                    <button
                      type="button"
                      className="rdh-nav-btn"
                      disabled
                      title="底模设置待接入：当前不上传人物视频、不修改素材或高级参数"
                    >
                      <Glyph name="settings" size={13} />
                      <span>底模设置</span>
                      <Glyph name="chevron-down" size={11} />
                    </button>
                  </div>

                  <div className="rdh-monitor-assets">
                    <div
                      className="rdh-monitor-screen"
                      id={`${uid}-monitor-panel`}
                      role="tabpanel"
                      aria-labelledby={
                        previewTab === 'source'
                          ? `${uid}-monitor-tab-source`
                          : `${uid}-monitor-tab-result`
                      }
                      data-preview={previewTab}
                    >
                      <div className="rdh-monitor-placeholder">
                        <div className="rdh-figure" aria-hidden="true">
                          <svg
                            viewBox="0 0 180 240"
                            role="presentation"
                            focusable="false"
                          >
                            <rect
                              x="8"
                              y="8"
                              width="164"
                              height="224"
                              rx="18"
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity="0.25"
                              strokeDasharray="7 7"
                            />
                            <path
                              d="M24 28V18h12M156 28V18h-12M24 212v10h12M156 212v10h-12"
                              fill="none"
                              stroke="currentColor"
                              strokeOpacity="0.55"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle
                              cx="90"
                              cy="92"
                              r="30"
                              fill="currentColor"
                              fillOpacity="0.07"
                              stroke="currentColor"
                              strokeOpacity="0.4"
                              strokeWidth="2"
                            />
                            <path
                              d="M36 210c6-48 28-72 54-72s48 24 54 72"
                              fill="currentColor"
                              fillOpacity="0.06"
                              stroke="currentColor"
                              strokeOpacity="0.4"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <path
                              d="M66 170h48"
                              stroke="currentColor"
                              strokeOpacity="0.25"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                          <span>数字人预览占位</span>
                        </div>

                        {previewTab === 'source' ? (
                          <>
                            <h4>先放入你的人物视频</h4>
                            <p>正面单人、脸部清晰、光线均匀，少遮挡、少转头。</p>
                            <p className="rdh-monitor-limits">
                              MP4/MOV/AVI · 10–20 秒 · ≤200 MB · 推荐 H.264
                            </p>
                            <div className="rdh-monitor-actions">
                              <button
                                type="button"
                                className="rdh-dropzone-cta"
                                disabled
                                title="待接入：第一阶段不上传素材或读取本地视频"
                              >
                                <Glyph name="upload" size={14} />
                                <span>上传人物视频（待接入）</span>
                              </button>
                              <button
                                type="button"
                                className="rdh-dropzone-cta rdh-dropzone-cta--ghost"
                                disabled
                                title="待接入：不载入示例素材"
                              >
                                <Glyph name="sparkle" size={13} />
                                <span>官方示例（待接入）</span>
                              </button>
                            </div>
                            <small className="rdh-monitor-note">
                              未连接素材上传与数字人渲染服务：不上传、不显示示例人脸，仅展示预览占位。
                            </small>
                          </>
                        ) : (
                          <>
                            <h4>合成成片预览</h4>
                            <p>
                              在右侧确认配音并生成后，成片会显示在这里。
                            </p>
                            <div className="rdh-monitor-actions">
                              <button
                                type="button"
                                className="rdh-dropzone-cta rdh-dropzone-cta--ghost"
                                disabled
                                title="待接入：不载入示例成片"
                              >
                                <Glyph name="sparkle" size={13} />
                                <span>载入成片示例（待接入）</span>
                              </button>
                            </div>
                            <small className="rdh-monitor-note">
                              未连接口型合成服务：不播放视频、不显示虚构成片、进度或下载。
                            </small>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rdh-monitor-dock">
                    <div className="rdh-monitor-meta">
                      <span className="rdh-monitor-caption">
                        {previewTab === 'source'
                          ? '原始形象 · 未载入底模视频'
                          : '合成成片 · 暂无成片'}
                      </span>
                    </div>
                    <div className="rdh-monitor-dock-actions">
                      <label
                        className="rdh-auth-pill"
                        data-authorized={portraitAuthorized ? 'true' : 'false'}
                        data-source-ready="false"
                        title="仅本地声明，不上传素材；上传与合成尚未接入"
                      >
                        <input
                          type="checkbox"
                          checked={portraitAuthorized}
                          onChange={(event) => {
                            setPortraitAuthorized(event.target.checked)
                            setStatusMessage(
                              event.target.checked
                                ? '已在本地勾选肖像合规声明；未上传任何素材，也未请求合成。'
                                : '已取消本地肖像合规声明。',
                            )
                          }}
                        />
                        <Glyph name="shield" size={13} />
                        <span>{portraitAuthorized ? '肖像合规' : '待授权'}</span>
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              <RestoredColumnDivider
                className="rdh-column-divider"
                label="调整数字人监视器与编辑区宽度"
                previewSelector=".rdh-monitor-col"
                widthVariable="--rdh-monitor-width"
                defaultWidth={384}
                minWidth={280}
                minMainWidth={320}
                maxPreviewRatio={0.5}
              />

              <section className="rdh-editor-col" aria-label="台词与口播配音">
                <div className="rdh-script-card">
                  <div className="rdh-dub-settings">
                    <div className="rdh-dub-settings__shot">
                      <span className="rdh-shot-tag">SHOT {activeIndex + 1}</span>
                      <h3>第 {activeIndex + 1} 镜 · 台词与口播配音</h3>
                    </div>
                    <div className="rdh-dub-settings__controls">
                      <div
                        className="rdh-mode-switch"
                        role="group"
                        aria-label="配音方式"
                      >
                        <button
                          type="button"
                          className="rdh-mode-btn"
                          data-active={dubMode === 'ai' ? 'true' : undefined}
                          aria-pressed={dubMode === 'ai'}
                          onClick={() => switchDubMode('ai')}
                        >
                          <Glyph name="mic" size={13} />
                          <span>自己配音</span>
                        </button>
                        <button
                          type="button"
                          className="rdh-mode-btn"
                          data-active={dubMode === 'import' ? 'true' : undefined}
                          aria-pressed={dubMode === 'import'}
                          onClick={() => switchDubMode('import')}
                        >
                          <Glyph name="headphones" size={13} />
                          <span>导入配音</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        className="rdh-chip-btn rdh-chip-btn--muted"
                        disabled
                        title="参考音色待接入：未连接音色目录，无法选择或试听"
                      >
                        <Glyph name="volume" size={13} />
                        <span>参考音色（未指定）</span>
                        <Glyph name="chevron-down" size={13} />
                      </button>
                    </div>
                  </div>

                  {dubMode === 'ai' ? (
                    <>
                      <div className="rdh-script-editor-wrap">
                        <textarea
                          ref={textareaRef}
                          className="rdh-script-textarea"
                          value={activeSegment?.text ?? ''}
                          maxLength={SCRIPT_MAX}
                          placeholder="写下这一段想说的话。上传已有音频时，文稿可为空；当前未连接配音与音频导入。"
                          aria-label={`第 ${activeIndex + 1} 段台词`}
                          aria-describedby={`${uid}-script-meta`}
                          onChange={(event) => updateActiveText(event.target.value)}
                        />
                      </div>
                      <div className="rdh-script-console">
                        <div className="rdh-script-meta-bar" id={`${uid}-script-meta`}>
                          <span className="rdh-meta-item">
                            <strong>{activeCharCount}</strong> 字
                          </span>
                          <span className="rdh-meta-divider" aria-hidden="true" />
                          <span className="rdh-meta-item rdh-meta-muted">
                            上传底模视频后显示时长与积分预估
                          </span>
                          {portraitAuthorized ? (
                            <>
                              <span className="rdh-meta-divider" aria-hidden="true" />
                              <span className="rdh-meta-item">肖像合规已声明（本地）</span>
                            </>
                          ) : null}
                        </div>
                        <div className="rdh-script-actions">
                          <button
                            type="button"
                            className="rdh-chip-btn"
                            aria-expanded={toolsOpen}
                            aria-controls={`${uid}-tools`}
                            onClick={() => setToolsOpen((open) => !open)}
                          >
                            <Glyph name="file" size={14} />
                            <span>文案工具</span>
                            <Glyph
                              name={toolsOpen ? 'chevron-up' : 'chevron-down'}
                              size={14}
                            />
                          </button>
                          <button
                            type="button"
                            className="rdh-primary-btn"
                            disabled={!canHandoff || handoffBusy || !hasAnyScript}
                            onClick={() => void handleGenerate()}
                            title={primaryTitle}
                          >
                            <Glyph
                              name={handoffBusy ? 'history' : primaryIcon}
                              size={16}
                            />
                            <span>{handoffBusy ? '正在带到 AI 对话…' : primaryLabel}</span>
                          </button>
                        </div>
                      </div>
                      {toolsOpen ? (
                        <div
                          id={`${uid}-tools`}
                          className="rdh-tools-panel"
                          role="group"
                          aria-label="文案工具（仅本地编辑与待接入项）"
                        >
                          <button
                            type="button"
                            className="rdh-tool-btn"
                            onClick={applySplit}
                            disabled={!activeSegment?.text.trim()}
                          >
                            <Glyph name="scissors" size={14} />
                            <span>按空行拆为多段</span>
                          </button>
                          <button
                            type="button"
                            className="rdh-tool-btn"
                            onClick={() => updateActiveText('')}
                            disabled={!activeSegment?.text}
                          >
                            <Glyph name="trash" size={14} />
                            <span>清空本段</span>
                          </button>
                          <span className="rdh-tools-note">
                            仅本地编辑；导入、示例与历史读取待接入
                          </span>
                          <button
                            type="button"
                            className="rdh-tool-btn"
                            disabled
                            title="待接入：第一阶段不读取本地文档"
                          >
                            <Glyph name="upload" size={14} />
                            <span>导入文档 · 待接入</span>
                          </button>
                          <button
                            type="button"
                            className="rdh-tool-btn"
                            disabled
                            title="待接入：不读取历史任务或脚本创作"
                          >
                            <Glyph name="history" size={14} />
                            <span>从脚本创作历史导入 · 待接入</span>
                          </button>
                          <button
                            type="button"
                            className="rdh-tool-btn"
                            disabled
                            title="待接入：不载入示例素材"
                          >
                            <Glyph name="sparkle" size={14} />
                            <span>导入官方示例 · 待接入</span>
                          </button>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <div
                        className="rdh-import-dub-panel"
                        role="region"
                        aria-label="导入配音来源"
                      >
                        <p className="rdh-import-hint">从以下来源导入音频：</p>
                        <div className="rdh-import-empty">
                          尚未导入配音。当前阶段未连接配音工坊、本地上传与公网音频，不会显示示例音频或试听。
                        </div>
                        <div className="rdh-import-source-cards">
                          <button
                            type="button"
                            className="rdh-import-source-card rdh-import-source-card--primary"
                            disabled
                            title="待接入：未连接配音工坊音频产物"
                          >
                            <span className="rdh-import-source-icon" aria-hidden="true">
                              <Glyph name="headphones" size={18} />
                            </span>
                            <span className="rdh-import-source-body">
                              <b>配音工坊</b>
                              <small>从配音工坊挑选已生成音频（待接入）</small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="rdh-import-source-card"
                            disabled
                            title="待接入：第一阶段不上传本地音频"
                          >
                            <span className="rdh-import-source-icon" aria-hidden="true">
                              <Glyph name="upload" size={18} />
                            </span>
                            <span className="rdh-import-source-body">
                              <b>本地上传</b>
                              <small>上传本机 mp3、wav 等音频文件（待接入）</small>
                            </span>
                          </button>
                        </div>
                        <div className="rdh-import-more">
                          <button
                            type="button"
                            className="rdh-import-more-btn"
                            disabled
                            title="待接入：不读取公网音频地址"
                          >
                            <Glyph name="globe" size={14} />
                            <span>公网音频 · 待接入</span>
                          </button>
                          <span className="rdh-import-sep" aria-hidden="true" />
                          <button
                            type="button"
                            className="rdh-import-more-btn"
                            disabled
                            title="待接入：不提供示例音频"
                          >
                            <Glyph name="sparkle" size={14} />
                            <span>示例配音 · 待接入</span>
                          </button>
                        </div>
                      </div>
                      <div className="rdh-script-console rdh-script-console--import">
                        <div className="rdh-script-meta-bar">
                          <span className="rdh-meta-item rdh-meta-muted">
                            未导入配音：不显示试听、波形或音频路径
                          </span>
                        </div>
                        <div className="rdh-script-actions">
                          <button
                            type="button"
                            className="rdh-primary-btn"
                            disabled={!canHandoff || handoffBusy || !hasAnyScript}
                            onClick={() => void handleGenerate()}
                            title={primaryTitle}
                          >
                            <Glyph
                              name={handoffBusy ? 'history' : primaryIcon}
                              size={16}
                            />
                            <span>{handoffBusy ? '正在带到 AI 对话…' : primaryLabel}</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </section>
            </div>

            <section className="rdh-timeline-rail" aria-label="口播段落">
              {timelineCollapsed ? (
                <div className="rdh-timeline-summary">
                  <button
                    type="button"
                    className="rdh-timeline-summary-text"
                    onClick={() => setTimelineCollapsed(false)}
                  >
                    口播段落 · {segments.length} 段 · 0 段已成片
                  </button>
                  <div className="rdh-timeline-actions">
                    <button
                      type="button"
                      className="rdh-icon-btn"
                      onClick={() => setPageView('history')}
                      aria-label="合成历史"
                      title="合成历史"
                    >
                      <Glyph name="history" size={14} />
                    </button>
                    <button
                      type="button"
                      className="rdh-icon-btn"
                      onClick={() => setTimelineCollapsed(false)}
                      aria-label="展开口播段落"
                      title="展开口播段落"
                    >
                      <Glyph name="chevron-up" size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rdh-timeline-head">
                    <div className="rdh-timeline-title">
                      <Glyph name="film" size={14} />
                      <h4>口播段落</h4>
                      <span className="rdh-count-pill">
                        {segments.length} 段 · 0 已成片
                      </span>
                    </div>
                    <div className="rdh-timeline-actions">
                      <button
                        type="button"
                        className="rdh-btn-outline rdh-btn-sm"
                        disabled
                        title="待接入：没有已成片片段，无法合并成片"
                      >
                        <Glyph name="film" size={13} />
                        <span>合并成片（待接入）</span>
                      </button>
                      <button
                        type="button"
                        className="rdh-icon-btn"
                        onClick={() => setPageView('history')}
                        aria-label="合成历史"
                        title="合成历史"
                      >
                        <Glyph name="history" size={14} />
                      </button>
                      <button
                        type="button"
                        className="rdh-icon-btn rdh-icon-btn--primary"
                        onClick={addSegment}
                        aria-label="增加口播段"
                        title="增加口播段"
                      >
                        <Glyph name="plus" size={14} />
                      </button>
                      <button
                        type="button"
                        className="rdh-icon-btn"
                        onClick={() => setTimelineCollapsed(true)}
                        aria-label="收起口播段落"
                        title="收起口播段落"
                      >
                        <Glyph name="chevron-down" size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="rdh-timeline-track">
                    {segments.map((segment, index) => {
                      const preview = previewSegmentText(segment.text)
                      const isActive = segment.id === activeSegmentKey
                      const statusWord = preview ? '待配音' : '草稿'
                      const statusLine = preview
                        ? `${statusWord} · ${preview}`
                        : `${statusWord} · 暂无台词`
                      return (
                        <div
                          key={segment.id}
                          className="rdh-segment-card"
                          data-active={isActive ? 'true' : undefined}
                          data-status-kind={preview ? 'script' : 'draft'}
                        >
                          <button
                            type="button"
                            className="rdh-segment-main"
                            onClick={() => selectSegment(segment.id)}
                            aria-label={`第 ${index + 1} 段，${statusLine}，点击编辑`}
                            aria-current={isActive ? 'true' : undefined}
                          >
                            <span className="rdh-segment-grip" aria-hidden="true">
                              <Glyph name="grip" size={14} />
                            </span>
                            <span className="rdh-segment-index" aria-hidden="true">
                              {index + 1}
                            </span>
                            <span className="rdh-segment-line">
                              <span className="rdh-segment-status">{statusWord}</span>
                              <span
                                className="rdh-segment-preview"
                                data-empty={preview ? 'false' : 'true'}
                              >
                                {preview || '暂无台词'}
                              </span>
                            </span>
                          </button>
                          <div className="rdh-segment-ops">
                            <button
                              type="button"
                              className="rdh-seg-op"
                              disabled={index === 0}
                              onClick={() => moveSegment(segment.id, -1)}
                              aria-label={`将第 ${index + 1} 段前移`}
                              title={index === 0 ? '已在最前' : '前移'}
                            >
                              <Glyph name="chevron-left" size={13} />
                            </button>
                            <button
                              type="button"
                              className="rdh-seg-op"
                              disabled={index === segments.length - 1}
                              onClick={() => moveSegment(segment.id, 1)}
                              aria-label={`将第 ${index + 1} 段后移`}
                              title={
                                index === segments.length - 1 ? '已在最后' : '后移'
                              }
                            >
                              <Glyph name="chevron-right" size={13} />
                            </button>
                            <button
                              type="button"
                              className="rdh-seg-op rdh-seg-op--danger"
                              disabled={segments.length <= 1}
                              onClick={() => deleteSegment(segment.id)}
                              aria-label={`删除第 ${index + 1} 段`}
                              title={
                                segments.length <= 1
                                  ? '至少保留一段台词'
                                  : '删除此片段'
                              }
                            >
                              <Glyph name="trash" size={13} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          </div>

          <div className="rdh-foot">
            <p
              className="rdh-notice"
              data-handoff={canHandoff ? 'ready' : 'unavailable'}
            >
              {canHandoff
                ? '已提供「带到 AI 对话」：点击生成按钮只会把分段台词草稿交给官方对话确认，不会上传素材、生成视频或自动发送。'
                : '当前宿主未提供「带到 AI 对话」入口：生成按钮已停用（待接入 AI 对话），仍可编辑分段台词、时间线与本地声明。'}
            </p>
            <p
              className="rdh-status"
              role="status"
              aria-live="polite"
              data-empty={statusMessage ? 'false' : 'true'}
            >
              {statusMessage || '尚无操作提示。'}
            </p>
          </div>
        </div>
      ) : null}

      {pageView === 'history' ? (
        <div
          className="rdh-panel"
          role="tabpanel"
          id={`${uid}-panel-history`}
          aria-labelledby={`${uid}-tab-history`}
        >
          <section
            className="rdh-history-card"
            aria-labelledby={`${uid}-history-title`}
          >
            <div className="rdh-section-head">
              <div>
                <h2 id={`${uid}-history-title`}>合成历史</h2>
                <p>
                  主分支会在此列出数字人口型合成任务；当前阶段未连接口型合成与任务服务，不展示或伪造历史记录。
                </p>
              </div>
              <button
                type="button"
                className="rdh-btn-outline"
                onClick={() => setPageView('work')}
              >
                返回创作
              </button>
            </div>
            <div className="rdh-empty">
              <Glyph name="history" size={22} />
              <h3>暂无真实合成记录</h3>
              <p>
                提交合成后任务记录会出现在这里；当前不会调用模型、上传素材或生成视频。
              </p>
            </div>
          </section>
        </div>
      ) : null}
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredDigitalHumanStudio
