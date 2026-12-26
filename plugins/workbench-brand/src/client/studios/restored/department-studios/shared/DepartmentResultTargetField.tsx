/**
 * Verified department result with optional local「指哪改」targeting.
 *
 * Keeps the original plain result text and class. With a host handler, a
 * fragment selected in the result (or the whole reply when nothing is
 * selected) is handed off as a rewrite hint. The result itself is read-only.
 */
import { useEffect, useRef, useState } from 'react'
import { Wand2 } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  departmentResultSectionLabel,
  readDepartmentResultRange,
  type DepartmentResultTarget,
  type DepartmentResultTargetHandler,
} from './target-draft.ts'
import type { DepartmentPanelKind } from './types.ts'

export interface DepartmentResultTargetFieldProps {
  readonly kind: DepartmentPanelKind
  readonly result: string
  readonly targetDisabled: boolean
  readonly onTarget?: DepartmentResultTargetHandler
}

function readVisibleResultSelection(root: HTMLElement | null): string {
  if (!root || typeof window === 'undefined') return ''
  const selection = window.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return ''
  const range = selection.getRangeAt(0)
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return ''
  const full = root.textContent ?? ''
  if (!full.trim() || !range.toString().trim()) return ''
  try {
    const before = root.ownerDocument.createRange()
    before.selectNodeContents(root)
    before.setEnd(range.startContainer, range.startOffset)
    return readDepartmentResultRange(full, before.toString().length, before.toString().length + range.toString().length)
  } catch {
    return ''
  }
}

export function DepartmentResultTargetField({
  kind,
  result,
  targetDisabled,
  onTarget,
}: DepartmentResultTargetFieldProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const pendingSelectionRef = useRef('')
  const targetRequestRef = useRef(0)
  const targetInFlightRef = useRef(false)
  const mountedRef = useRef(true)
  const [targeting, setTargeting] = useState(false)
  const [targetNote, setTargetNote] = useState<{
    readonly tone: 'sending' | 'done' | 'error'
    readonly text: string
  } | null>(null)
  const sectionLabel = departmentResultSectionLabel(kind)
  const isLegal = kind === 'legal-review'

  useEffect(() => {
    pendingSelectionRef.current = ''
    targetRequestRef.current += 1
    targetInFlightRef.current = false
    setTargeting(false)
    setTargetNote(null)
  }, [kind, result, targetDisabled])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      targetRequestRef.current += 1
      targetInFlightRef.current = false
    }
  }, [])

  const rememberSelection = (): void => {
    // mousedown reads the live DOM selection before the button takes focus.
    pendingSelectionRef.current = readVisibleResultSelection(rootRef.current)
  }

  const handleTarget = async (): Promise<void> => {
    if (!onTarget || targetDisabled || targeting || targetInFlightRef.current || !result.trim()) return
    const selected = pendingSelectionRef.current || readVisibleResultSelection(rootRef.current)
    pendingSelectionRef.current = ''
    const target: DepartmentResultTarget = {
      excerpt: selected || result,
      mode: selected ? 'selection' : 'whole',
    }
    const requestId = ++targetRequestRef.current
    targetInFlightRef.current = true
    setTargeting(true)
    setTargetNote({ tone: 'sending', text: '正在把修改位置带到这次结果的原会话原生输入框，尚未发送…' })
    try {
      const outcome = await onTarget(target)
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({ tone: outcome.ok ? 'done' : 'error', text: outcome.message })
    } catch {
      if (!mountedRef.current || targetRequestRef.current !== requestId) return
      setTargetNote({
        tone: 'error',
        text: '未能把修改位置带到原会话原生输入框；原回复、填写草稿与历史记录保持不变。',
      })
    } finally {
      if (mountedRef.current && targetRequestRef.current === requestId) {
        targetInFlightRef.current = false
        setTargeting(false)
      }
    }
  }

  return (
    <div data-dept-result-target-field={kind}>
      <div ref={rootRef} className="dept-result-body">{result}</div>
      {onTarget ? (
        <div className="dept-result-target-row">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-dept-target-pick=""
            disabled={targetDisabled || targeting || !result.trim()}
            aria-label={`指哪改：${sectionLabel}`}
            title={`在${sectionLabel}中拖选一小段，或未选中时带入整条；只放到这次结果的原会话原生输入框，不改填写草稿或本地审核状态、不重新生成或核验、不自动发送`}
            icon={<Wand2 size={12} aria-hidden="true" />}
            onMouseDown={rememberSelection}
            onClick={() => void handleTarget()}
          >
            {targeting ? '正在带入…' : '指哪改'}
          </Button>
          <span className="dept-hint-text">
            {isLegal
              ? '在复核结果中选中小段后点击；未选中则带入整条。只写入原会话原生输入框，不重新审核、不改原稿、不自动发送。'
              : '在提案结果中选中小段后点击；未选中则带入整条。只写入原会话原生输入框，不重新生成、不改草稿、不自动发送。'}
          </span>
        </div>
      ) : null}
      {onTarget && targetNote ? (
        <p
          className={`dept-target-note is-${targetNote.tone}`}
          role={targetNote.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-dept-target-note=""
        >
          {targetNote.text}
        </p>
      ) : null}
    </div>
  )
}
