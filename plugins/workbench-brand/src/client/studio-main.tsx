/**
 * Host adapter between brand-owned studio pages and the official chat dock.
 *
 * The studio module keeps all business drafts local until the user explicitly
 * asks to continue in the native conversation. No model request is issued here
 * and no chat/input UI is recreated.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Banner, Button, SkeletonRows } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioHost,
  type StudioActions,
  type StudioDraftFileInput,
  type StudioDraftFileResult,
  type StudioHandoff,
  type StudioPageId,
} from './studios/index.ts'
import { createStudioExecutionBridge, type StudioExecutionBridge } from './studios/studio-execution-bridge.ts'
import { PersonaAssistantHost } from './studio-persona-assistant.tsx'
import { StudioRunStatusBar } from './studios/StudioRunStatusBar.tsx'
import { useStudioStyle } from './studios/useStudioStyle.ts'
import { createStudioStorage } from './studio-storage.ts'
import { createSerializedRunPersister } from './studio-run-persist.ts'
import { useNativeChatLeftDock, type NativeChatDockHandle } from './chat/index.ts'
import { resolveDraftImageTarget } from './chat/draft-writer.ts'
import type { StudioExecutionAdapter, StudioReference, StudioStorage } from './studios/types.ts'
import { createStudioKnowledgeClient, type StudioKnowledgeClient } from './studio-knowledge.ts'
import {
  handoffDraftToOfficialChat,
  isConfirmedSessionTarget,
  referenceResultInOfficialChat,
} from './studio-handoff-target.ts'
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
import { useProjectScope } from './stage3/project/useProjectScope.ts'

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
  /** Current project scope forwarded by the host; absent means an unbound personal draft. */
  projectId?: string | null
  /** Current project document/version identity for the unified work key. */
  documentId?: string | null
  /** Official conversation.input draft writer for the already retained target session. */
  writeDraft?: (sessionId: string, text: string) => boolean
  /** Explicit user-click attachment staging through the exported ConversationController draft API. */
  attachDraftImage?: (
    sessionId: string,
    input: StudioDraftFileInput,
  ) => StudioDraftFileResult | Promise<StudioDraftFileResult>
  /** Brand-owned same-origin studio storage; injectable for isolated UI tests. */
  studioStorage?: StudioStorage | null
  /** Same-origin knowledge client; injectable for isolated UI tests. Loads only after click. */
  knowledgeClient?: StudioKnowledgeClient | null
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
  projectId,
  documentId = null,
  writeDraft,
  attachDraftImage,
  studioStorage,
  knowledgeClient,
}: StudioPanelProps) {
  useStudioStyle()
  // The official dock stays the same mounted conversation; this only asks the
  // host to place it in the left workbench column while a creative page is open.
  useNativeChatLeftDock(chatDock, pageId !== null, { width: 400 })
  const storage = useMemo(() => studioStorage ?? createStudioStorage(), [studioStorage])
  const defaultKnowledgeClient = useMemo(() => createStudioKnowledgeClient(), [])
  const resolvedKnowledgeClient = knowledgeClient ?? defaultKnowledgeClient
  // Only the host can establish a project binding in production. Injected
  // storage is an isolated preview/test: it must pass projectId explicitly.
  const resolveProjectFromHost = projectId === undefined && studioStorage === undefined
  const projectScope = useProjectScope(resolveProjectFromHost ? (spaceId ?? null) : null)
  const scopeResolved = !resolveProjectFromHost
    || (projectScope.resolved
      && projectScope.resolvedSpaceId === (spaceId ?? null)
      && projectScope.error === '')
  const effectiveProjectId = projectId !== undefined
    ? (projectId ?? null)
    : resolveProjectFromHost
      ? (projectScope.project && projectScope.project.spaceId === spaceId ? projectScope.project.projectId : null)
      : null
  const effectiveDocumentId = documentId ?? null
  const knowledgeKey = knowledgeSessionKey(spaceId, {
    projectId: effectiveProjectId,
    documentId: effectiveDocumentId,
    pageId,
  })
  const [knowledgeState, setKnowledgeState] = useState<{ key: string; buckets: KnowledgeReferenceBuckets }>(
    () => ({ key: knowledgeKey, buckets: getKnowledgeSessionBuckets(knowledgeKey) ?? EMPTY_KNOWLEDGE_BUCKETS }),
  )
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
        return isConfirmedSessionTarget(chatDock.getSnapshot(), sessionId)
      } catch {
        return false
      }
    },
    referenceResult: async (sessionId, text) => {
      if (!chatDock || !text.trim()) return 'failed'
      const result = await referenceResultInOfficialChat({
        chatDock,
        writeDraft,
        targetSessionId: sessionId,
        draftText: text,
        copyText: copyHandoffText,
      })
      return result.outcome === 'placed' ? 'referenced'
        : result.outcome === 'copied' ? 'copied' : 'failed'
    },
    attachDraftFile: async (input) => {
      const target = chatDock?.getSnapshot?.().target
      const destination = resolveDraftImageTarget(target, input.expectedSessionId)
      if (!destination.ok) return destination
      if (!attachDraftImage) {
        return { ok: false, message: '当前宿主未提供原生图片附件入口；仍可复制或下载局部图。' }
      }
      try {
        return await attachDraftImage(destination.sessionId, input)
      } catch {
        return { ok: false, message: '原生图片附件未能加入，尚未发送；局部图未被修改。' }
      }
    },
    bringToConversation: async (handoff: StudioHandoff, options) => {
      // Prepare the user's draft for transfer, then open the real official
      // conversation. The draft is never auto-sent and no local chat is drawn.
      const result = await handoffDraftToOfficialChat({
        chatDock: chatDock ?? null,
        writeDraft,
        draftText: handoff.draftText ?? '',
        mode: handoff.mode,
        targetSessionId: options?.targetSessionId,
        copyText: copyHandoffText,
        openConversation,
      })
      // Legacy boolean contract: only an actual placement counts as brought
      // into the conversation. Clipboard-only copy must never report true.
      return result.outcome === 'placed'
    },
  }), [openWorkbench, openStudio, openConversation, chatDock, writeDraft, attachDraftImage])

  const effectivePageId: StudioPageId = pageId ?? 'titles'
  const bridge = useMemo(() => {
    const persistRun = createSerializedRunPersister(storage, effectivePageId, {
      projectId: effectiveProjectId,
      mutationId: runMutationId,
    })
    return createStudioExecutionBridge({
        pageId: effectivePageId,
        spaceId: spaceId ?? null,
        projectId: effectiveProjectId,
        documentId: effectiveDocumentId,
        chatDock: chatDock ?? null,
        persistRun,
    })
  }, [effectivePageId, spaceId, effectiveProjectId, effectiveDocumentId, chatDock, storage])

  // One bridge belongs to one mount and one verified work scope. Cleanup is
  // deferred one task so React StrictMode's setup/cleanup probe keeps the same
  // live bridge while a real unmount or scope change detaches it.
  const liveBridge = useRef<StudioExecutionBridge | null>(null)
  useEffect(() => {
    liveBridge.current = bridge
    return () => {
      const previous = bridge
      if (liveBridge.current === previous) liveBridge.current = null
      setTimeout(() => {
        if (liveBridge.current !== previous) previous.dispose()
      }, 0)
    }
  }, [bridge])

  useEffect(() => {
    void bridge.refreshAvailability()
  }, [bridge])

  const executionAdapter = useMemo<StudioExecutionAdapter>(() => {
    return guardStudioExecutionWithKnowledge(bridge.adapter, resolvedKnowledgeClient)
  }, [bridge, resolvedKnowledgeClient])
  const runSnapshot = useSyncExternalStore(
    useCallback((listener: () => void) => bridge.subscribe(listener), [bridge]),
    useCallback(() => bridge.getSnapshot(), [bridge]),
    useCallback(() => bridge.getSnapshot(), [bridge]),
  )

  const context = useMemo(() => ({
    spaceId: spaceId ?? undefined,
    projectId: effectiveProjectId,
    documentId: effectiveDocumentId,
    projectName: null,
    products: knowledgeBuckets.products,
    personas: knowledgeBuckets.personas,
    materials: knowledgeBuckets.materials,
    execution: executionAdapter,
    studioStorage: storage,
  }), [spaceId, effectiveProjectId, effectiveDocumentId, storage, executionAdapter, knowledgeBuckets])

  const topbarExtras = (
    <StudioKnowledgePicker
      key={knowledgeKey}
      client={resolvedKnowledgeClient}
      onApply={handleKnowledgeApply}
      onClearLoaded={handleKnowledgeClear}
      loadedCount={knowledgeLoadedCount}
      loadedBuckets={knowledgeBuckets}
      compact
    />
  )

  if (!scopeResolved) {
    const failed = projectScope.error !== ''
    return (
      <div className="no996-studio-host wb-ui" data-no996-studio-host="" data-studio-scope-state={failed ? 'error' : 'loading'}>
        <div style={{ padding: '20px', maxWidth: '820px' }}>
          {failed ? (
            <Banner
              tone="error"
              role="alert"
              action={(
                <Button variant="secondary" size="sm" onClick={() => { void projectScope.reload() }}>
                  重试
                </Button>
              )}
            >
              当前项目作用域尚未核验，创作页未加载，避免把草稿写入错误项目：{projectScope.error}
            </Banner>
          ) : (
            <SkeletonRows rows={3} label="正在核对当前项目作用域…" />
          )}
        </div>
      </div>
    )
  }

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
            projectId={effectiveProjectId}
          />
        ) : null}
        <StudioHost pageId={pageId} context={context} actions={actions} runSnapshot={runSnapshot} aiAssistant={
          pageId === 'persona' && chatDock ? <PersonaAssistantHost bridge={bridge} /> : null
        } />
      </StudioTopbarExtrasProvider>
    </div>
  )
}
