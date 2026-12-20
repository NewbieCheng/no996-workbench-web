/**
 * Session-scoped slot host that mounts the official DSH `conversation.content`
 * Factory (`variant: 'embedded'`, `phase: 'active'`, `hero: false`).
 *
 * - Default (`showTranscript: false`): passes empty `views` so ONLY the real
 *   official composer card renders at the bottom of Stage3Home, and reports
 *   execution state transitions (`idle` | `running` | `done` | `error`) for the
 *   third-state collapsed capsule above the composer (never auto-popping a window).
 * - Work Group mode (`showTranscript: true`): omits `EmptyViews` so the full
 *   official DSH message stream + composer card mounts natively inside the
 *   WeChat-style group chat pane.
 */
import { useEffect, useRef } from 'react'
import type { SessionSnapshot } from '@deepseek-ai/dsh-api-session-controller/client'
import type { WorkspaceSelectedHandler } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { PropsRenderFactories, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'

export interface Stage3RunState {
  readonly phase: 'idle' | 'running' | 'done' | 'error'
  readonly sessionId: string
  readonly errorText?: string
  readonly startedAt?: number
  readonly finishedAt?: number
}

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface SlotMap {
    /** Session-bound official composer (or full embedded conversation) for Stage3Home & GroupWork. */
    'no996.stage3.composer': {
      kind: 'single'
      scope: 'session'
      owner: {
        readonly showTranscript?: boolean
        readonly onPromptSubmitted?: (sessionId: string) => void
        readonly onRunStateChange?: (state: Stage3RunState) => void
      }
    }
  }
}

export type Stage3ComposerHostProps =
  & PropsRuntime<'no996.stage3.composer'>
  & PropsRenderFactories
  & { readonly openWorkspace: WorkspaceSelectedHandler }

function EmptyViews() {
  return null
}

function formatError(session: SessionSnapshot | undefined): string | undefined {
  if (!session) return undefined
  if (session.lastAgentError && session.lastAgentError.trim()) return session.lastAgentError.trim()
  const err = session.promptError as { message?: string; code?: string } | null | undefined
  if (err?.message && err.message.trim()) return err.message.trim()
  if (err?.code && err.code.trim()) return err.code.trim()
  return undefined
}

export function Stage3ComposerHost({
  sessionId,
  useSession,
  renderFactorySlot,
  openWorkspace,
  showTranscript = false,
  onPromptSubmitted,
  onRunStateChange,
}: Stage3ComposerHostProps) {
  const session = useSession((value: SessionSnapshot) => value)
  const prevRef = useRef<{
    sessionId: string
    running: boolean
    pendingCount: number
    promptAttempted: boolean
    errorText?: string
    startedAt?: number
  } | null>(null)

  useEffect(() => {
    const running = Boolean(session?.running)
    const pendingCount = Array.isArray(session?.pendingSubmissions) ? session.pendingSubmissions.length : 0
    const promptAttempted = Boolean(session?.promptAttempted)
    const errorText = formatError(session)
    const prev = prevRef.current

    if (prev === null || prev.sessionId !== sessionId) {
      prevRef.current = {
        sessionId,
        running,
        pendingCount,
        promptAttempted,
        errorText,
        startedAt: running ? Date.now() : undefined,
      }
      return
    }

    const becameBusy =
      (!prev.running && running)
      || (prev.pendingCount === 0 && pendingCount > 0)
      || (!prev.promptAttempted && promptAttempted)

    if (becameBusy) {
      const startedAt = prev.startedAt ?? Date.now()
      prevRef.current = { sessionId, running, pendingCount, promptAttempted, errorText, startedAt }
      if (sessionId) {
        onPromptSubmitted?.(sessionId)
        onRunStateChange?.({ phase: 'running', sessionId, startedAt })
      }
      return
    }

    const finished = prev.running && !running && pendingCount === 0
    if (finished) {
      const startedAt = prev.startedAt
      const finishedAt = Date.now()
      prevRef.current = { sessionId, running, pendingCount, promptAttempted, errorText, startedAt: undefined }
      if (sessionId) {
        if (errorText) {
          onRunStateChange?.({ phase: 'error', sessionId, errorText, startedAt, finishedAt })
        } else {
          onRunStateChange?.({ phase: 'done', sessionId, startedAt, finishedAt })
        }
      }
      return
    }

    if (!running && pendingCount === 0 && errorText && errorText !== prev.errorText) {
      prevRef.current = { sessionId, running, pendingCount, promptAttempted, errorText, startedAt: undefined }
      if (sessionId) {
        onRunStateChange?.({ phase: 'error', sessionId, errorText, finishedAt: Date.now() })
      }
      return
    }

    prevRef.current = {
      sessionId,
      running,
      pendingCount,
      promptAttempted,
      errorText,
      startedAt: running ? (prev.startedAt ?? Date.now()) : prev.startedAt,
    }
  }, [
    session,
    session?.running,
    session?.pendingSubmissions?.length,
    session?.promptAttempted,
    session?.lastAgentError,
    session?.promptError,
    sessionId,
    onPromptSubmitted,
    onRunStateChange,
  ])

  return renderFactorySlot('conversation.content', {
    variant: 'embedded',
    phase: 'active',
    hero: false,
    onWorkspaceSelected: openWorkspace,
  }, showTranscript ? undefined : {
    slots: { views: EmptyViews },
  })
}
