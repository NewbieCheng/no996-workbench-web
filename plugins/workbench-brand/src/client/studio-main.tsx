/**
 * Host adapter between brand-owned studio pages and the official chat dock.
 *
 * The studio module keeps all business drafts local until the user explicitly
 * asks to continue in the native conversation. No model request is issued here
 * and no chat/input UI is recreated.
 */
import { useEffect, useMemo } from 'react'
import { StudioHost, type StudioActions, type StudioHandoff, type StudioPageId } from './studios/index.ts'
import { createStudioExecutionBridge } from './studios/studio-execution-bridge.ts'
import { StudioRunStatusBar } from './studios/StudioRunStatusBar.tsx'
import type { NativeChatDockHandle } from './chat/index.ts'
import { teamRootKey } from './stage3/api.ts'

export interface StudioPanelProps {
  pageId: StudioPageId | null
  openWorkbench: () => void
  openConversation: () => void
  openStudio: (pageId: StudioPageId) => void
  chatDock?: NativeChatDockHandle | null
  spaceId?: string | null
  /** Official conversation.input draft writer for the already retained target session. */
  writeDraft?: (sessionId: string, text: string) => boolean
}

async function copyHandoffText(text: string): Promise<boolean> {
  if (!text) return false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Clipboard permission can be denied; the official chat still opens and
    // the user can copy the visible local draft manually.
  }
  return false
}

export function StudioPanel({
  pageId,
  openWorkbench,
  openConversation,
  openStudio,
  chatDock,
  spaceId,
  writeDraft,
}: StudioPanelProps) {
  const actions = useMemo<StudioActions>(() => ({
    onBack: openWorkbench,
    onSelectPage: (next) => openStudio(next as StudioPageId),
    notify: () => {},
    bringToConversation: async (handoff: StudioHandoff) => {
      // Prepare the user's draft for transfer, then open the real official
      // conversation. The draft is never auto-sent and no local chat is drawn.
      const draftText = handoff.draftText ?? ''
      let placed = false
      if (chatDock) {
        let root: string | undefined
        try { root = localStorage.getItem(teamRootKey(spaceId)) || undefined } catch { /* no pin */ }
        chatDock.open({ presentation: 'dock', target: root })
        const target = chatDock.getSnapshot().target
        if (target?.kind === 'session' && (!root || target.sessionId === root) && draftText && writeDraft) {
          try { placed = writeDraft(target.sessionId, draftText) } catch { placed = false }
        }
        if (placed) return
        await copyHandoffText(draftText)
        return
      }
      await copyHandoffText(draftText)
      openConversation()
    },
  }), [openWorkbench, openStudio, openConversation, chatDock, writeDraft, spaceId])

  const effectivePageId: StudioPageId = pageId ?? 'titles'
  const bridge = useMemo(
    () => createStudioExecutionBridge({ pageId: effectivePageId, spaceId: spaceId ?? null, chatDock: chatDock ?? null }),
    [effectivePageId, spaceId, chatDock],
  )

  useEffect(() => {
    void bridge.refreshAvailability()
  }, [bridge])

  const context = useMemo(() => ({
    spaceId: spaceId ?? undefined,
    projectId: null,
    projectName: null,
    products: [],
    personas: [],
    materials: [],
    execution: bridge.adapter,
  }), [spaceId, bridge])

  return (
    <div className="no996-studio-host" data-no996-studio-host="" data-studio-current-page={pageId ?? 'directory'}>
      {pageId ? <StudioRunStatusBar bridge={bridge} /> : null}
      <StudioHost pageId={pageId} context={context} actions={actions} />
    </div>
  )
}
