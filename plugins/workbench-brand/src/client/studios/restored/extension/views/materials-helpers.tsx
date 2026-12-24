/**
 * 素材视图的受控小部件：真实运行/交接提示与只读占位展示辅助。
 */
import type { ExtensionRunState, HandoffState } from '../options.ts'

export function gradientClass(index: number): string {
  const slot = ((index % 5) + 5) % 5
  return `rext-coverGrad rext-coverGrad--${slot}`
}

export function initialOf(label: string): string {
  return label.trim().slice(0, 1) || '·'
}

export function RunStatusNote({
  runState,
  runMessage,
}: {
  readonly runState: ExtensionRunState
  readonly runMessage: string
}) {
  if (runState === 'idle' || !runMessage) return null
  const toneClass = runState === 'error' ? 'error' : runState === 'done' ? 'done' : 'sending'
  return (
    <p
      className={`rext-handoffNote is-${toneClass}`}
      role={runState === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      data-rext-run-state={runState}
    >
      {runMessage}
    </p>
  )
}

export function HandoffNote({
  handoffState,
  handoffMessage,
}: {
  readonly handoffState: HandoffState
  readonly handoffMessage: string
}) {
  if (!handoffMessage) return null
  return (
    <p className={`rext-handoffNote is-${handoffState}`} role="status" aria-live="polite">
      {handoffMessage}
    </p>
  )
}
