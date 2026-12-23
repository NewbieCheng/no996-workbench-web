/**
 * Host adapter between brand-owned studio pages and the official chat dock.
 *
 * The studio module keeps all business drafts local until the user explicitly
 * asks to continue in the native conversation. No model request is issued here
 * and no chat/input UI is recreated.
 */
import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import { StudioHost, type StudioActions, type StudioHandoff, type StudioPageId } from './studios/index.ts'
import { createStudioExecutionBridge, type StudioExecutionBridge } from './studios/studio-execution-bridge.ts'
import { readRootSessions } from './stage3/api.ts'
import { StudioRunStatusBar } from './studios/StudioRunStatusBar.tsx'
import { createStudioStorage } from './studio-storage.ts'
import { createSerializedRunPersister } from './studio-run-persist.ts'
import type { NativeChatDockHandle } from './chat/index.ts'
import type { StudioExecutionAdapter, StudioReference, StudioStorage } from './studios/types.ts'
import { createStudioKnowledgeClient, type StudioKnowledgeClient } from './studio-knowledge.ts'
import { StudioKnowledgePicker } from './studio-knowledge-picker.tsx'
import { StudioTopbarExtrasProvider } from './studios/restored/shared/StudioTopbarExtras.tsx'
import { guardStudioExecutionWithKnowledge } from './studio-knowledge-guard.ts'
import {
  getKnowledgeSessionBuckets,
  knowledgeSessionKey,
  setKnowledgeSessionBuckets,
} from './studio-knowledge-session.ts'
import {
  partitionKnowledgeReferences,
  type KnowledgeReferenceCategory,
  type KnowledgeReferenceBuckets,
} from './studio-knowledge-refs.ts'

const bridgeRegistry = new Map<string, StudioExecutionBridge>()
function runMutationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `run-${crypto.randomUUID()}`
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export interface StudioPanelProps {
  pageId: StudioPageId | null
  openWorkbench: () => void
  openConversation: () => void
  openStudio: (pageId: StudioPageId) => void
  chatDock?: NativeChatDockHandle | null
  spaceId?: string | null
  /** Official conversation.input draft writer for the already retained target session. */
  writeDraft?: (sessionId: string, text: string) => boolean
  /** Brand-owned same-origin studio storage; injectable for isolated UI tests. */
  studioStorage?: StudioStorage | null
  /** Same-origin knowledge client; injectable for isolated UI tests. Loads only after click. */
  knowledgeClient?: StudioKnowledgeClient | null
  /** Official runtime-injected renderer for the optional persona chat drawer. */
  renderSlot?: (key: string, owner?: Record<string, unknown>) => ReactNode
  /** Official framework-wired Session provider supplied by the slot runtime. */
  SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  /** Official session controller used to bind a temporary API-backed persona session. */
  sessions?: {
    readonly list?: {
      getSnapshot?(): {
        readonly ids?: readonly string[]
        readonly byId?: Readonly<Record<string, unknown>>
      }
      subscribe?(listener: () => void): (() => void) | void
    }
    retain?(target: string, options: {
      readonly source: 'no996ChatDock'
      readonly facets: { readonly conversation: true }
    }): SessionReference
    fork?(opts: { sessionId: string }): Promise<string>
  } | null
}

const EMPTY_KNOWLEDGE_BUCKETS: KnowledgeReferenceBuckets = {
  products: [],
  personas: [],
  materials: [],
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
  studioStorage,
  knowledgeClient,
  renderSlot,
  SessionProvider,
  sessions,
}: StudioPanelProps) {
  const storage = useMemo(() => studioStorage ?? createStudioStorage(), [studioStorage])
  const defaultKnowledgeClient = useMemo(() => createStudioKnowledgeClient(), [])
  const resolvedKnowledgeClient = knowledgeClient ?? defaultKnowledgeClient
  const knowledgeKey = knowledgeSessionKey(spaceId)
  const [knowledgeState, setKnowledgeState] = useState<{ key: string; buckets: KnowledgeReferenceBuckets }>(
    () => ({ key: knowledgeKey, buckets: getKnowledgeSessionBuckets(knowledgeKey) ?? EMPTY_KNOWLEDGE_BUCKETS }),
  )
  const [assistantSession, setAssistantSession] = useState<SessionReference | null>(null)

  // Optional collapsible persona drawer embeds the official conversation via a
  // temporary API-backed session; it never writes formal persona records.
  useEffect(() => {
    if (pageId !== 'persona' || !renderSlot || !SessionProvider
      || !sessions || typeof sessions.retain !== 'function') {
      setAssistantSession(null)
      return undefined
    }
    let disposed = false
    let syncing = false
    let reference: SessionReference | null = null
    const releaseReference = (): void => {
      if (!reference) return
      const previous = reference
      reference = null
      try { previous.release() } catch { /* already released */ }
    }
    const sync = async (): Promise<void> => {
      if (disposed || syncing) return
      syncing = true
      try {
        const storageKey = `no996.persona.assistant.${spaceId ?? 'default'}`
        let target = ''
        try { target = sessionStorage.getItem(storageKey) || '' } catch { /* session storage unavailable */ }
        if (!target) {
          const root = readRootSessions(sessions)[0]?.id ?? ''
          if (sessions.fork && root) {
            try {
              target = await sessions.fork({ sessionId: root })
              try { sessionStorage.setItem(storageKey, target) } catch { /* ignore */ }
            } catch {
              target = root
            }
          } else {
            target = root
          }
        }
        if (disposed || !target) return
        if (reference && reference.sessionId === target) return
        releaseReference()
        try {
          const next = sessions.retain!(target, {
            source: 'no996ChatDock',
            facets: { conversation: true },
          })
          reference = next
          setAssistantSession(next)
          Promise.resolve(next.ready).catch(() => { /* retain error leaves the slot empty */ })
        } catch {
          setAssistantSession(null)
        }
      } finally {
        syncing = false
      }
    }
    void sync()
    const unsubscribe = sessions.list?.subscribe?.(() => void sync())
    return () => {
      disposed = true
      try { if (typeof unsubscribe === 'function') unsubscribe() } catch { /* already disposed */ }
      releaseReference()
      setAssistantSession(null)
    }
  }, [pageId, renderSlot, SessionProvider, sessions, spaceId])

  // Never render the previous space's references for even one frame while a
  // space switch is propagating into this component.
  const knowledgeBuckets = knowledgeState.key === knowledgeKey
    ? knowledgeState.buckets
    : (getKnowledgeSessionBuckets(knowledgeKey) ?? EMPTY_KNOWLEDGE_BUCKETS)
  const knowledgeLoadedCount =
    knowledgeBuckets.products.length + knowledgeBuckets.personas.length + knowledgeBuckets.materials.length

  const handleKnowledgeApply = useCallback(
    (
      references: readonly StudioReference[],
      categories: Readonly<Record<string, KnowledgeReferenceCategory>>,
    ) => {
      const next = partitionKnowledgeReferences(references, categories)
      setKnowledgeSessionBuckets(knowledgeKey, next)
      setKnowledgeState({ key: knowledgeKey, buckets: next })
    },
    [knowledgeKey],
  )
  const handleKnowledgeClear = useCallback(() => {
    setKnowledgeSessionBuckets(knowledgeKey, EMPTY_KNOWLEDGE_BUCKETS)
    setKnowledgeState({ key: knowledgeKey, buckets: EMPTY_KNOWLEDGE_BUCKETS })
  }, [knowledgeKey])
  const actions = useMemo<StudioActions>(() => ({
    onBack: openWorkbench,
    onSelectPage: (next) => openStudio(next as StudioPageId),
    notify: () => {},
    openSession: (sessionId, label) => {
      if (!chatDock) return false
      try {
        chatDock.open({ presentation: 'dock', target: sessionId, ...(label ? { label } : {}) })
        const target = chatDock.getSnapshot().target
        return target?.kind === 'session' && target.sessionId === sessionId
      } catch {
        return false
      }
    },
    referenceResult: async (sessionId, text) => {
      if (!chatDock || !text.trim()) return 'failed'
      try {
        chatDock.open({ presentation: 'dock', target: sessionId, label: '历史结果' })
        const target = chatDock.getSnapshot().target
        if (target?.kind !== 'session' || target.sessionId !== sessionId) return 'failed'
      } catch {
        return 'failed'
      }
      const copied = await copyHandoffText(text)
      return copied ? 'copied' : 'failed'
    },
    bringToConversation: async (handoff: StudioHandoff) => {
      // Prepare the user's draft for transfer, then open the real official
      // conversation. The draft is never auto-sent and no local chat is drawn.
      const draftText = handoff.draftText ?? ''
      let placed = false
      if (chatDock) {
        chatDock.open({ presentation: 'dock' })
        const target = chatDock.getSnapshot().target
        if (target?.kind === 'session' && draftText && writeDraft) {
          try { placed = writeDraft(target.sessionId, draftText) } catch { placed = false }
        }
        if (placed) return true
        return await copyHandoffText(draftText)
      }
      const copied = await copyHandoffText(draftText)
      openConversation()
      return copied
    },
  }), [openWorkbench, openStudio, openConversation, chatDock, writeDraft])

  const effectivePageId: StudioPageId = pageId ?? 'titles'
  const bridge = useMemo(() => {
    const persistRun = createSerializedRunPersister(storage, effectivePageId, { mutationId: runMutationId })
    // Injected storage is an isolated test/preview: never share a bridge.
    if (studioStorage !== undefined) {
      return createStudioExecutionBridge({
        pageId: effectivePageId,
        spaceId: spaceId ?? null,
        chatDock: chatDock ?? null,
        persistRun,
      })
    }
    const key = `${spaceId ?? 'default'}::${effectivePageId}`
    const existing = bridgeRegistry.get(key)
    if (existing) return existing
    const created = createStudioExecutionBridge({
      pageId: effectivePageId,
      spaceId: spaceId ?? null,
      chatDock: chatDock ?? null,
      persistRun,
    })
    bridgeRegistry.set(key, created)
    return created
  }, [effectivePageId, spaceId, chatDock, storage, studioStorage])

  useEffect(() => {
    void bridge.refreshAvailability()
  }, [bridge])

  const executionAdapter = useMemo<StudioExecutionAdapter>(() => {
    return guardStudioExecutionWithKnowledge(bridge.adapter, resolvedKnowledgeClient)
  }, [bridge, resolvedKnowledgeClient])

  const context = useMemo(() => ({
    spaceId: spaceId ?? undefined,
    projectId: null,
    projectName: null,
    products: knowledgeBuckets.products,
    personas: knowledgeBuckets.personas,
    materials: knowledgeBuckets.materials,
    execution: executionAdapter,
    studioStorage: storage,
  }), [spaceId, storage, executionAdapter, knowledgeBuckets])

  const topbarExtras = (
    <StudioKnowledgePicker
      key={knowledgeKey}
      client={resolvedKnowledgeClient}
      onApply={handleKnowledgeApply}
      onClearLoaded={handleKnowledgeClear}
      loadedCount={knowledgeLoadedCount}
      compact
    />
  )

  return (
    <div className="no996-studio-host" data-no996-studio-host="" data-studio-current-page={pageId ?? 'directory'}>
      {!pageId ? (
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 18px 0' }}>
          {topbarExtras}
        </div>
      ) : null}
      <StudioTopbarExtrasProvider extras={pageId ? topbarExtras : null}>
        {pageId ? (
          <StudioRunStatusBar
            key={`${storage.id}:${spaceId ?? ''}:${pageId ?? ''}`}
            bridge={bridge}
            storage={storage}
            pageId={pageId}
            projectId={null}
          />
        ) : null}
        <StudioHost pageId={pageId} context={context} actions={actions} aiAssistant={
          pageId === 'persona' && SessionProvider && assistantSession
            ? (
              <SessionProvider key={assistantSession.sessionId} session={assistantSession}>
                {renderSlot?.('no996.studio.persona.assistant', {})}
              </SessionProvider>
            )
            : undefined
        } />
      </StudioTopbarExtrasProvider>
    </div>
  )
}
