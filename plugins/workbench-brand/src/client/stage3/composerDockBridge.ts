/**
 * Tiny read-only UI bridge so the official `conversation.input.dock` entry
 * (`Stage3NativeDockEntry`) only renders inside Stage3's compact bottom
 * composer (never on the main Conversation page or full Work Group pane) and
 * displays real execution status without introducing any second sender or store.
 */

export interface Stage3ComposerDockSnapshot {
  readonly sessionId: string
  readonly phase: 'idle' | 'running' | 'done' | 'error'
  readonly label: string
  readonly elapsedSec: number
  readonly previewOpen: boolean
  readonly onTogglePreview?: () => void
  readonly onOpenDock?: () => void
  readonly onOpenFloat?: () => void
  readonly onDismiss?: () => void
}

let currentSnapshot: Stage3ComposerDockSnapshot | null = null
const listeners = new Set<() => void>()

export function publishStage3ComposerDock(next: Stage3ComposerDockSnapshot | null): void {
  currentSnapshot = next
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore listener errors */ }
  }
}

export function getStage3ComposerDock(): Stage3ComposerDockSnapshot | null {
  return currentSnapshot
}

export function subscribeStage3ComposerDock(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
