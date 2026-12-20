/**
 * Streamlined 爆款文案 (copy) sharing the RestoredHeader single-row topbar.
 * Replaces the legacy StudioFrame layout with the clean left-input / right-output
 * experience connected directly to `context.execution` and `bringToConversation`.
 */
import { useId, useMemo, useRef, useState } from 'react'
import { Copy, Sparkles } from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioViewMode,
} from './shared/history.tsx'
import type { StudioPageProps } from '../types.ts'

const VIEW_OPTIONS = [
  { value: 'work', label: '创作' },
  { value: 'history', label: '历史' },
] as const

const PLATFORM_OPTIONS = [
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音口播' },
  { value: 'wechat', label: '公众号' },
  { value: 'moments', label: '朋友圈' },
  { value: 'general', label: '通用营销' },
] as const

const STYLE_OPTIONS = [
  { value: 'conversion', label: '种草转化' },
  { value: 'tutorial', label: '干货教程' },
  { value: 'contrast', label: '痛点反差' },
  { value: 'story', label: '故事共鸣' },
] as const

interface CopySnapshot {
  readonly topic: string
  readonly sellingPoints: string
  readonly audience: string
  readonly extra: string
  readonly platform: string
  readonly style: string
  readonly output: string
}

export function RestoredCopyStudio({ context, actions }: StudioPageProps) {
  const titleId = useId()
  useRestoredStyle('copy-studio', `${restoredCss}\n${visualCss}`)

  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<CopySnapshot>(context?.spaceId, 'copy')
  const [platform, setPlatform] = useState('xiaohongshu')
  const [style, setStyle] = useState('conversion')
  const [topic, setTopic] = useState('')
  const [sellingPoints, setSellingPoints] = useState('')
  const [audience, setAudience] = useState('')
  const [extra, setExtra] = useState('')
  const [output, setOutput] = useState('')
  const [running, setRunning] = useState(false)
  const [notice, setNotice] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const connected = context?.execution?.status().state === 'ready'
  const platformLabel = PLATFORM_OPTIONS.find((p) => p.value === platform)?.label ?? platform
  const styleLabel = STYLE_OPTIONS.find((s) => s.value === style)?.label ?? style

  const promptPreview = useMemo(() => {
    return [
      `平台/场景：${platformLabel}`,
      `表达风格：${styleLabel}`,
      topic ? `主题/产品：${topic}` : '',
      sellingPoints ? `核心卖点：${sellingPoints}` : '',
      audience ? `目标人群：${audience}` : '',
      extra ? `补充要求：${extra}` : '',
    ].filter(Boolean).join('\n')
  }, [platformLabel, styleLabel, topic, sellingPoints, audience, extra])

  const saveVersion = (overrideOutput?: string) => {
    const finalOut = overrideOutput ?? output
    history.save(
      topic.trim() || `${platformLabel} · ${styleLabel}`,
      { topic, sellingPoints, audience, extra, platform, style, output: finalOut },
      finalOut || sellingPoints || `${platformLabel} · ${styleLabel}`,
    )
    setNotice('已保存到本空间历史')
  }

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setNotice('请先填写文案主题或产品名称')
      return
    }
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      await handoffDraft(actions, {
        pageId: 'copy',
        methodId: 'copy',
        title: `爆款文案 · ${topic}`,
        draftText: promptPreview,
        context,
      })
      return
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setRunning(true)
    setNotice('')
    try {
      const outcome = await adapter.submit(
        {
          pageId: 'copy',
          presetId: 'content-creation',
          methodId: 'copy',
          mode: 'generate',
          projectId: context?.projectId ?? null,
          spaceId: context?.spaceId ?? null,
          form: {
            topic,
            productRefId: '',
            productText: sellingPoints,
            personaRefId: '',
            personaText: audience,
            goal: styleLabel,
            platform: platformLabel,
            params: { style, extra },
          },
          items: [],
          selectedItemIds: [],
          targetItemId: null,
          draftText: promptPreview,
          requestId: `rv-copy-${Date.now()}`,
        },
        { signal: controller.signal, timeoutMs: context?.executionTimeoutMs ?? 60_000 },
      )
      if (controller.signal.aborted) return
      const nextOut = outcome.text || outcome.items?.map((i) => i.text).filter(Boolean).join('\n\n') || outcome.message || ''
      setOutput(nextOut)
      if (nextOut) saveVersion(nextOut)
    } catch (err) {
      if (!controller.signal.aborted) setNotice(err instanceof Error ? err.message : '生成失败')
    } finally {
      setRunning(false)
    }
  }

  return (
    <RestoredRoot pageId="copy" labelledBy={titleId}>
      <RestoredHeader
        title="爆款文案"
        titleId={titleId}
        leading={
          <>
            <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />
            <RestoredSelect variant="topbar" value={platform} options={[...PLATFORM_OPTIONS]} onChange={setPlatform} ariaLabel="平台" />
            <RestoredSelect variant="topbar" value={style} options={[...STYLE_OPTIONS]} onChange={setStyle} ariaLabel="风格" />
          </>
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />}
        actions={
          <>
            <RestoredTopbarStatus title={connected ? '已连接官方 AI 执行' : '未连接 AI 执行'}>
              <span className={`rv-statusDot ${connected ? 'is-live' : 'is-idle'}`} aria-hidden="true" />
              <span>{connected ? '已连接 AI 执行' : '未连接'}</span>
            </RestoredTopbarStatus>
            <RestoredTopbarButton onClick={() => saveVersion()}>保存版本</RestoredTopbarButton>
          </>
        }
        onBack={actions?.onBack}
      />
      <RestoredBody>
        <div className="rv-wrap">
          {view === 'history' ? (
            <StudioHistoryView
              pageLabel="爆款文案"
              entries={history.entries}
              onSaveCurrent={() => saveVersion()}
              onRestore={(entry) => {
                setTopic(entry.data.topic)
                setSellingPoints(entry.data.sellingPoints)
                setAudience(entry.data.audience)
                setExtra(entry.data.extra ?? '')
                setPlatform(entry.data.platform || 'xiaohongshu')
                setStyle(entry.data.style || 'conversion')
                setOutput(entry.data.output)
                setView('work')
                setNotice(`已恢复「${entry.title}」`)
              }}
              onDelete={history.remove}
              onClear={history.clear}
            />
          ) : (
            <div className="rv-split">
              <div className="rv-pane rv-pane--left">
                <div className="rv-card">
                  <div className="rv-field">
                    <label className="rv-label"><span>主题 / 产品名称<span className="rv-labelReq">*</span></span></label>
                    <input
                      type="text"
                      className="rv-input"
                      value={topic}
                      onChange={(e) => setTopic(e.currentTarget.value)}
                      placeholder="例如：秋冬哑光陶瓷保温杯，主打早八通勤"
                    />
                  </div>
                  <div className="rv-field">
                    <label className="rv-label"><span>核心卖点</span></label>
                    <textarea
                      className="rv-textarea"
                      value={sellingPoints}
                      onChange={(e) => setSellingPoints(e.currentTarget.value)}
                      placeholder="列出 2-4 个客观卖点，例如：陶瓷内胆不串味、12小时保温、仅重 230g"
                    />
                  </div>
                  <div className="rv-fieldRow">
                    <div className="rv-field">
                      <label className="rv-label"><span>目标人群</span></label>
                      <input
                        type="text"
                        className="rv-input"
                        value={audience}
                        onChange={(e) => setAudience(e.currentTarget.value)}
                        placeholder="例如：上班族 / 咖啡爱好者"
                      />
                    </div>
                    <div className="rv-field">
                      <label className="rv-label"><span>补充要求</span></label>
                      <input
                        type="text"
                        className="rv-input"
                        value={extra}
                        onChange={(e) => setExtra(e.currentTarget.value)}
                        placeholder="例如：300字内，带互动结尾"
                      />
                    </div>
                  </div>
                  {notice ? <p className="rv-notice">{notice}</p> : null}
                  <div className="rv-actions">
                    <button type="button" className="rv-primaryBtn" disabled={running} onClick={() => void handleGenerate()}>
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{running ? '生成中…' : '立即生成'}</span>
                    </button>
                    <button
                      type="button"
                      className="rv-btn"
                      onClick={() =>
                        void handoffDraft(actions, {
                          pageId: 'copy',
                          methodId: 'copy',
                          title: `爆款文案 · ${topic || platformLabel}`,
                          draftText: promptPreview,
                          context,
                        })
                      }
                    >
                      带到 AI 对话
                    </button>
                  </div>
                </div>
              </div>
              <RestoredColumnDivider
                label="拖动调整左右面板比例"
                previewSelector=".rv-pane--left"
                widthVariable="--rv-left-width"
                defaultRatio={0.5}
                minWidth={300}
                minMainWidth={280}
              />
              <div className="rv-pane rv-pane--right">
                <div className="rv-cardHead">
                  <h2 className="rv-cardTitle">
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{output ? 'AI 生成文案' : '产出预览'}</span>
                  </h2>
                  {output ? (
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                          void navigator.clipboard.writeText(output).then(() => setNotice('已复制'))
                        }
                      }}
                    >
                      <Copy size={12} aria-hidden="true" />
                      <span>复制</span>
                    </button>
                  ) : null}
                </div>
                {running ? (
                  <div className="rv-idleCanvas">
                    <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
                    <p className="rv-idleTitle">正在生成文案…</p>
                    <p className="rv-idleDesc">正在通过当前空间官方会话处理中，请稍候。</p>
                  </div>
                ) : output ? (
                  <pre className="rv-outputPre">{output}</pre>
                ) : (
                  <div className="rv-idleCanvas">
                    <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
                    <p className="rv-idleTitle">准备就绪</p>
                    <p className="rv-idleDesc">填写左侧主题与卖点后，点击「立即生成」产出文案。</p>
                    <div className="rv-idlePills">
                      <span className="rv-idlePill">{platformLabel}</span>
                      <span className="rv-idlePill">{styleLabel}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
