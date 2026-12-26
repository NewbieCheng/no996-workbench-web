import { useEffect, useRef, useState } from 'react'
import { Copy, Wand2 } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export type CopyTargetRunState = 'idle' | 'running' | 'pending' | 'done' | 'error' | 'cancelled'

export interface CopyTargetOutputPaneProps {
  readonly output: string
  readonly running: boolean
  readonly runState: CopyTargetRunState
  readonly runMessage: string
  readonly platformLabel: string
  readonly styleLabel: string
  /** True while another native-draft handoff is in flight. */
  readonly targetDisabled?: boolean
  readonly onCopyNotice: (message: string) => void
  /** Optional: carry a selected excerpt (or whole output) to the native chat draft. */
  readonly onTarget?: (excerpt: string, mode: 'selection' | 'whole') => Promise<{
    readonly ok: boolean
    readonly message: string
  }>
}

/**
 * Current-manuscript stage for 爆款文案: the paper owns the visual focus and
 * keeps the original selection/copy/targeting handlers untouched.
 */
export function CopyTargetOutputPane({
  output,
  running,
  runState,
  runMessage,
  platformLabel,
  styleLabel,
  targetDisabled,
  onCopyNotice,
  onTarget,
}: CopyTargetOutputPaneProps) {
  const outputRef = useRef<HTMLPreElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState('')
  const [copyNote, setCopyNote] = useState('')

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    setTargeting(false)
    setTargetNote('')
    setCopyNote('')
  }, [output, running])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
    }
  }, [])

  const readOutputSelection = (): string => {
    const container = outputRef.current
    if (!container || typeof window === 'undefined') return ''
    const selection = window.getSelection()
    if (!selection || selection.isCollapsed) return ''
    const anchor = selection.anchorNode
    const focus = selection.focusNode
    if (!anchor || !focus || !container.contains(anchor) || !container.contains(focus)) return ''
    return selection.toString().trim()
  }

  const rememberOutputSelection = (): void => {
    pendingSelectionRef.current = readOutputSelection()
  }

  const handleCopy = async (): Promise<void> => {
    if (!output) return
    let copied = false
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(output)
        copied = true
      }
    } catch {
      copied = false
    }
    setCopyNote(copied ? '已复制' : '复制失败，请手动选取')
    onCopyNotice(copied ? '已复制' : '复制失败，请手动选取文案复制。')
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || running || targetDisabled || targeting || !output.trim()) return
    // Mousedown remembers a live selection before the button collapses it;
    // keyboard activation falls back to reading the current selection.
    const selected = pendingSelectionRef.current || readOutputSelection()
    pendingSelectionRef.current = ''
    const mode: 'selection' | 'whole' = selected ? 'selection' : 'whole'
    const requestId = ++targetRequestRef.current
    setTargeting(true)
    setTargetNote('正在把文案修改位置带到原生对话，尚未发送…')
    try {
      const result = await onTarget(selected || output, mode)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote(result.message)
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote('未能把文案修改说明带到原生对话；当前文案保持不变。')
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) setTargeting(false)
    }
  }

  const stateKey: CopyTargetRunState | 'draft' = running
    ? 'running'
    : runState === 'error'
      ? 'error'
      : runState === 'pending'
        ? 'pending'
        : runState === 'cancelled'
          ? 'cancelled'
          : runState === 'done'
            ? 'done'
            : (output.trim() ? 'draft' : 'idle')

  const stateLabel = stateKey === 'running'
    ? '正在生成'
    : stateKey === 'pending'
      ? '等待会话回填'
      : stateKey === 'error'
        ? '执行未完成'
        : stateKey === 'cancelled'
          ? '已取消 · 草稿保留'
          : stateKey === 'done'
            ? (output.trim() ? '已成稿 · 待校对' : '执行完成 · 尚无正文')
            : stateKey === 'draft'
              ? '草稿已就位'
              : '等待落笔'

  const outputChars = output.trim().length

  return (
    <section className="cp-stage" aria-label="当前稿">
      <div className="cp-stageBar">
        <div className="cp-stageHead">
          <span className="cp-sectionNo" aria-hidden="true">02</span>
          <div className="cp-sectionBody">
            <p className="cp-eyebrow">CURRENT MANUSCRIPT</p>
            <h3 className="cp-stageTitle">
              <span>当前稿</span>
              <span className="cp-stageCount">{outputChars ? `${outputChars} 字` : '尚无正文'}</span>
            </h3>
          </div>
        </div>
        {output ? (
          <div className="cp-stageTools">
            {copyNote ? <span className="cp-toolNote" aria-hidden="true">{copyNote}</span> : null}
            {onTarget ? (
              <Button
                size="sm"
                variant="secondary"
                data-copy-action="target-pick"
                disabled={running || Boolean(targetDisabled) || targeting || !output.trim()}
                title="先选中文案中的一小段，或在未选中时带整版；只带位置和节选，不自动发送"
                icon={<Wand2 size={12} aria-hidden="true" />}
                onMouseDown={rememberOutputSelection}
                onClick={() => void handleTarget()}
              >
                {targeting ? '正在带入…' : '指哪改'}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              data-copy-action="copy-output"
              icon={<Copy size={12} aria-hidden="true" />}
              onClick={() => void handleCopy()}
            >
              复制
            </Button>
          </div>
        ) : null}
      </div>

      <div className="cp-contextBar" data-copy-context="">
        <div className="cp-contextGroup">
          <div className="cp-contextItem">
            <span className="cp-contextKey">平台</span>
            <span className="cp-contextVal">{platformLabel}</span>
          </div>
          <div className="cp-contextItem">
            <span className="cp-contextKey">风格</span>
            <span className="cp-contextVal">{styleLabel}</span>
          </div>
        </div>
        <div className="cp-runSlot">
          <span className={`cp-runChip is-${stateKey}`} data-copy-run-chip={stateKey}>
            <span className="cp-runDot" aria-hidden="true" />
            <span>{stateLabel}</span>
          </span>
        </div>
      </div>

      {runState !== 'idle' && runMessage ? (
        <p
          className={`cp-runMessage is-${runState}`}
          role={runState === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-copy-run-state={runState}
        >
          {runMessage}
        </p>
      ) : null}

      <div className="cp-sheet">
        {running ? (
          <div className="cp-idleCanvas cp-idleCanvas--running">
            <span className="cp-idleMark" aria-hidden="true">…</span>
            <p className="cp-idleTitle">正在生成文案…</p>
            <p className="cp-idleDesc">正在通过当前空间官方会话处理中，请稍候。</p>
            <span className="cp-runningRule" aria-hidden="true" />
          </div>
        ) : output ? (
          <>
            <pre
              ref={outputRef}
              className="rv-outputPre"
              onMouseUp={rememberOutputSelection}
              onKeyUp={rememberOutputSelection}
            >
              {output}
            </pre>
            {targetNote ? (
              <p className="cp-targetNote" role="status" data-copy-target-note="">{targetNote}</p>
            ) : null}
            <div className="cp-sheetFoot">
              <span className="cp-sheetFootRule" aria-hidden="true" />
              <span className="cp-sheetFootNote">
                {onTarget ? '选中任意一句，再点「指哪改」，只改这一处。' : '正文已就位，可直接复制取用。'}
              </span>
            </div>
          </>
        ) : runState === 'pending' ? (
          <div className="cp-idleCanvas cp-idleCanvas--pending">
            <span className="cp-idleMark" aria-hidden="true">…</span>
            <p className="cp-idleTitle">等待官方会话处理</p>
            <p className="cp-idleDesc">{runMessage || '当前尚未回填结果，可在右侧官方会话查看进度。'}</p>
          </div>
        ) : runState === 'error' ? (
          <div className="cp-blank cp-blank--error">
            <div className="cp-blankTop">
              <span className="cp-blankKicker">LAST RUN · 未完成</span>
              <div className="cp-idlePills">
                <span className="cp-idlePill">{platformLabel}</span>
                <span className="cp-idlePill">{styleLabel}</span>
              </div>
            </div>
            <div className="cp-blankBody">
              <span className="cp-blankMark" aria-hidden="true">…</span>
              <p className="cp-idleTitle">这一版还没落笔</p>
              <p className="cp-idleDesc">
                上一次执行没有带回可用正文。左侧简报与已有内容都还在；调整后可以再次点「立即生成」，或改用「仅带到 AI 对话」。
              </p>
            </div>
          </div>
        ) : (
          <div className="cp-blank">
            <div className="cp-blankTop">
              <span className="cp-blankKicker">
                {runState === 'cancelled' ? 'CANCELLED · 稿纸仍在' : "TODAY'S MANUSCRIPT · 待落笔"}
              </span>
              <div className="cp-idlePills">
                <span className="cp-idlePill">{platformLabel}</span>
                <span className="cp-idlePill">{styleLabel}</span>
              </div>
            </div>
            <div className="cp-blankBody">
              <span className="cp-blankMark" aria-hidden="true">“</span>
              <p className="cp-idleTitle">准备就绪</p>
              <p className="cp-idleDesc">
                先在左侧写下主题与卖点，点击「立即生成」。成稿会完整铺在这张稿纸上，供你逐句校对；也可以先选段，再点「指哪改」。
              </p>
              <span className="cp-blankRule" aria-hidden="true" />
              <p className="cp-blankGuide">
                <strong>已选好方向：</strong>
                {platformLabel} · {styleLabel}。要换平台或调性，在左侧简报里改选即可。
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
