/**
 * 当前工作区知识库的正式角色与模板目录：
 * - 只实时读取宿主绑定的知识库，不内置兜底卡片/示例；
 * - 可写且尚未初始化时一次性初始化默认模板；
 * - 当前人设偏好只保存工作区本地引用（rel/title/hash），不复制角色内容；
 * - 模板复制为独立本地草稿，原模板不修改。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import {
  createStudioKnowledgeClient,
} from '../../../../studio-knowledge.ts'
import type {
  StudioKnowledgePersonaCatalog,
  StudioKnowledgePersonaItem,
} from '../../../../studio-knowledge/knowledge-types.ts'
import {
  browserPersonaStorage,
  clearPersonaPreference,
  loadWorkspacePersona,
  resolveCurrentPersona,
  writePersonaPreference,
  classifyPersonaKnowledgeDoc,
  type PersonaSelectionPreference,
} from '../../../../studio-knowledge/persona.ts'
import type {
  PersonaAiState,
  PersonaDocumentDraft,
} from '../types.ts'

function describePersonaCatalogError(error: unknown): { message: string; unbound: boolean } {
  const record = error && typeof error === 'object' ? (error as { message?: unknown; status?: unknown; code?: unknown }) : {}
  const status = typeof record.status === 'number' ? record.status : 0
  const code = typeof record.code === 'string' ? record.code : ''
  const message = typeof record.message === 'string' && record.message.trim()
    ? record.message.trim()
    : '当前无法读取知识库人设与模板，请稍后重试。'
  return {
    message,
    unbound: status === 503 || code === 'DATA_ROOT_UNCONFIGURED' || code === 'LIBRARY_UNAVAILABLE',
  }
}

export function usePersonaCatalog(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly mountedRef: { current: boolean }
  readonly invalidateIntroRun: () => void
  readonly aiState: PersonaAiState
  readonly setAiState: (state: PersonaAiState) => void
  readonly setAiMessage: (message: string) => void
  readonly onTemplateReady: (documentDraft: PersonaDocumentDraft) => void
  readonly onTemplatePickerClose: () => void
}) {
  const {
    context, actions, mountedRef, invalidateIntroRun, aiState, setAiState, setAiMessage,
    onTemplateReady, onTemplatePickerClose,
  } = args
  const [catalog, setCatalog] = useState<StudioKnowledgePersonaCatalog | null>(null)
  const [catalogState, setCatalogState] = useState<'idle' | 'loading' | 'ready' | 'error' | 'unbound'>('idle')
  const [catalogError, setCatalogError] = useState('')
  const [personaPreference, setPersonaPreference] = useState<PersonaSelectionPreference | null>(null)
  const [templateInitState, setTemplateInitState] = useState<'idle' | 'initializing' | 'done' | 'failed' | 'readonly' | 'uninitialized' | 'unavailable'>('idle')
  const [templateInitError, setTemplateInitError] = useState('')
  const [personaActionBusy, setPersonaActionBusy] = useState(false)
  const catalogRequestRef = useRef(0)
  const actionsRef = useRef(actions)
  actionsRef.current = actions
  const onTemplateReadyRef = useRef(onTemplateReady)
  onTemplateReadyRef.current = onTemplateReady
  const onTemplatePickerCloseRef = useRef(onTemplatePickerClose)
  onTemplatePickerCloseRef.current = onTemplatePickerClose

  const resolvedPersona = useMemo(
    () => resolveCurrentPersona({ preference: personaPreference, catalog }),
    [personaPreference, catalog],
  )

  /**
   * Read roles/templates from the currently bound knowledge library. When the
   * library is writable and its one-time marker is absent, seed the default
   * template folder once (Host-enforced, relative path, never overwrites).
   * Readonly/unbound libraries are never written and show honest states.
   */
  const refreshPersonaCatalog = useCallback(async (options: { autoInit?: boolean } = {}): Promise<StudioKnowledgePersonaCatalog | null> => {
    if (typeof window === 'undefined') return null
    const seq = ++catalogRequestRef.current
    setCatalogState('loading')
    setCatalogError('')
    const client = createStudioKnowledgeClient()
    try {
      const state = await loadWorkspacePersona(client, {
        spaceId: context?.spaceId ?? null,
        storage: browserPersonaStorage(),
      })
      if (!mountedRef.current || seq !== catalogRequestRef.current) return null
      let nextCatalog = state.catalog
      const nextPreference = state.preference
      if (options.autoInit !== false && nextCatalog.available && nextCatalog.initialized && !nextCatalog.templateInit.done) {
        if (nextCatalog.readOnly || nextCatalog.lockConflict) {
          setTemplateInitState(nextCatalog.readOnly ? 'readonly' : 'unavailable')
        } else {
          setTemplateInitState('initializing')
          setTemplateInitError('')
          try {
            const result = await client.initPersonaTemplates()
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            nextCatalog = await client.personaCatalog()
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            setTemplateInitState('done')
            notify(
              actionsRef.current,
              result.created.length > 0
                ? `已在当前知识库初始化默认人设模板（${result.created.length} 个）：${result.dir}。`
                : `人设模板已就绪：${result.dir}。`,
              'ok',
            )
          } catch (error) {
            if (!mountedRef.current || seq !== catalogRequestRef.current) return null
            setTemplateInitState('failed')
            setTemplateInitError(
              error instanceof Error && error.message ? error.message : '默认人设模板初始化失败，可稍后重试。',
            )
          }
        }
      } else if (nextCatalog.available) {
        if (nextCatalog.templateInit.done) setTemplateInitState('done')
        else if (nextCatalog.readOnly || nextCatalog.lockConflict) setTemplateInitState(nextCatalog.readOnly ? 'readonly' : 'unavailable')
        else setTemplateInitState('idle')
      } else {
        setTemplateInitState(nextCatalog.initialized ? 'unavailable' : 'uninitialized')
      }
      setCatalog(nextCatalog)
      setPersonaPreference(nextPreference)
      setCatalogState('ready')
      return nextCatalog
    } catch (error) {
      if (!mountedRef.current || seq !== catalogRequestRef.current) return null
      const described = describePersonaCatalogError(error)
      setCatalog(null)
      setPersonaPreference(null)
      setCatalogState(described.unbound ? 'unbound' : 'error')
      setCatalogError(described.message)
      setTemplateInitState('unavailable')
      return null
    }
  }, [context?.spaceId, mountedRef])

  useEffect(() => {
    mountedRef.current = true
    void refreshPersonaCatalog()
    const onFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void refreshPersonaCatalog({ autoInit: false })
    }
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    return () => {
      mountedRef.current = false
      catalogRequestRef.current += 1
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
    }
  }, [refreshPersonaCatalog, mountedRef])

  /** Persist only a workspace-local reference (rel/title/hash); never copies role content. */
  function saveCurrentPersona(role: Pick<StudioKnowledgePersonaItem, 'rel' | 'title' | 'hash'>, libraryId: string | null): PersonaSelectionPreference | null {
    if (!libraryId) {
      notify(actions, '当前没有已绑定且可读的知识库，无法保存当前人设选择。', 'warning')
      return null
    }
    const saved = writePersonaPreference(
      browserPersonaStorage(),
      { spaceId: context?.spaceId ?? null, libraryId },
      { rel: role.rel, title: role.title, hash: role.hash },
    )
    if (!saved) {
      notify(actions, '当前浏览器本地设置不可用，未能保存工作区人设选择；未修改任何角色文件。', 'error')
      return null
    }
    setPersonaPreference(saved)
    notify(actions, `已将「${role.title}」设为当前工作区人设（仅保存工作区偏好，不复制角色内容）；新任务会把它作为必需已验证引用。`, 'ok')
    return saved
  }

  function selectCurrentPersona(role: StudioKnowledgePersonaItem): void {
    // 切换当前人设即作废在途生成，避免旧请求结果落到新选择下。
    invalidateIntroRun()
    if (aiState === 'running') {
      setAiState('idle')
      setAiMessage('')
    }
    saveCurrentPersona(role, catalog?.libraryId ?? null)
  }

  function clearCurrentPersona(): void {
    const removed = clearPersonaPreference(browserPersonaStorage(), {
      spaceId: context?.spaceId ?? null,
      libraryId: catalog?.libraryId ?? null,
    })
    setPersonaPreference(null)
    notify(actions, removed ? '已取消当前工作区人设选择；新任务不会自动附带人设，角色文件未改变。' : '未找到可清除的人设偏好，角色文件未改变。', 'info')
  }

  /**
   * Copy a knowledge template into a NEW local Markdown draft. The template
   * document itself is never edited; only explicit archive + verified
   * read-back turns this draft into a formal `kind: persona` role.
   */
  async function useKnowledgeTemplate(template: StudioKnowledgePersonaItem): Promise<void> {
    if (personaActionBusy) return
    const libraryId = catalog?.libraryId ?? null
    if (!catalog?.available || !libraryId) {
      notify(actions, '当前没有可用的知识库，无法从模板新建角色草稿。', 'warning')
      return
    }
    setPersonaActionBusy(true)
    try {
      let content = typeof template.content === 'string' ? template.content : ''
      if (!content) {
        const read = await createStudioKnowledgeClient().readDocument(template.rel)
        if (read.rel !== template.rel || typeof read.content !== 'string' || read.hash !== template.hash) {
          throw new Error('模板内容读取校验失败（文档可能已被修改），请刷新后重试；未修改原模板。')
        }
        content = read.content
      }
      if (classifyPersonaKnowledgeDoc(template.rel, content) !== 'persona-template') {
        throw new Error('所选文档已不是角色模板，未复制内容。')
      }
      onTemplateReadyRef.current({
        content,
        sourceRel: template.rel,
        sourceHash: template.hash,
        sourceLibraryId: libraryId,
        sourceTitle: template.title,
      })
      onTemplatePickerCloseRef.current()
      notify(actions, `已把模板「${template.title}」复制为新的本地角色草稿；知识库原模板未修改。编辑后请通过「更多」保存到知识库，归档回读成功后才成为正式角色。`, 'ok')
    } catch (error) {
      notify(actions, error instanceof Error && error.message ? error.message : '复制模板失败，请稍后重试。', 'error')
    } finally {
      if (mountedRef.current) setPersonaActionBusy(false)
    }
  }

  const selectedRole = resolvedPersona.status === 'ok' ? resolvedPersona.persona : null
  const currentPersonaTitle = selectedRole?.title
    || (personaPreference ? `${personaPreference.title || personaPreference.rel}（已失效）` : '未选择')
  const roleList = catalog?.available ? catalog.roles : []
  const templateList = catalog?.available ? catalog.templates : []

  return {
    catalog,
    catalogState,
    catalogError,
    personaPreference,
    templateInitState,
    templateInitError,
    personaActionBusy,
    resolvedPersona,
    refreshPersonaCatalog,
    saveCurrentPersona,
    selectCurrentPersona,
    clearCurrentPersona,
    useKnowledgeTemplate,
    currentPersonaTitle,
    roleList,
    templateList,
  }
}
