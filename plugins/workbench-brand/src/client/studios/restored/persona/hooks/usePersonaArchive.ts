/**
 * 人设知识库归档：显式确认创建/更新、回执回读校验、冲突保留当前表单；
 * 归档成功后可刷新目录并记录工作区当前人设偏好，但不自动写入 MyBrain。
 */
import { useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import {
  StudioKnowledgeError,
  createStudioKnowledgeClient,
  type StudioKnowledgeVerifiedDocument,
} from '../../../../studio-knowledge.ts'
import type { StudioKnowledgePersonaCatalog } from '../../../../studio-knowledge/knowledge-types.ts'
import {
  withPersonaDocumentKind,
  PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR,
  type PersonaSelectionPreference,
} from '../../../../studio-knowledge/persona.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import {
  buildPersonaArchiveMarkdown,
  personaArchiveDefaultName,
  personaTitleOf,
} from '../archive.ts'
import {
  extractVerifiedKnowledgeDoc,
  normalizePersonaDraft,
} from '../draft.ts'
import type {
  PersonaDocumentDraft,
  PersonaDraft,
  VerifiedKnowledgeDoc,
} from '../types.ts'

function verifiedPersonaDocFromReceipt(receipt: StudioKnowledgeVerifiedDocument): VerifiedKnowledgeDoc {
  const doc = extractVerifiedKnowledgeDoc(receipt)
  if (!doc) {
    throw new StudioKnowledgeError('保存回执缺少位置、哈希、修订或知识库标识，无法确认写入结果。', 502, 'VERIFY_FAILED', 'retry')
  }
  return doc
}

function describePersonaKnowledgeError(error: unknown, mode: 'create' | 'update'): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const status = error && typeof error === 'object' && typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null
  const action = mode === 'update' ? '更新知识库原件' : '保存到知识库'
  switch (code) {
    case 'HASH_CONFLICT':
      return '知识库原件已被外部修改（HASH_CONFLICT），未覆盖原件；当前表单已保留，请先核对知识库原件再决定是否另存或更新。'
    case 'LIBRARY_CHANGED':
      return '保存期间知识库已切换（LIBRARY_CHANGED），未确认写入；当前表单已保留，请重新读取知识库后再保存。'
    case 'VERIFY_FAILED':
      return '保存后回读校验失败（VERIFY_FAILED），无法确认原件内容、哈希或修订一致；当前表单已保留，请核对知识库原件。'
    case 'ALREADY_EXISTS':
      return '目标目录下已存在同名知识库文档（ALREADY_EXISTS）；请修改目录或文件名，或打开原件后使用更新。当前表单已保留。'
    case 'DOCUMENT_MISSING':
    case 'DOCUMENT_NOT_FOUND':
      return '知识库原件已不存在或当前知识库已变化，未更新；当前表单已保留。可另存为新的知识库文档。'
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return '连接不到当前空间的知识库服务（离线或服务不可用），未保存；当前表单已保留，请稍后重试。'
    case 'ABORTED':
      return '知识库请求已取消，未确认写入；当前表单已保留。'
    default: {
      const detail = error instanceof Error && error.message.trim()
        ? error.message.trim()
        : (status === 0 ? '连接不到当前空间的知识库服务（离线或服务不可用）' : '请稍后重试')
      return `${action}失败${code ? `（${code}）` : ''}：${detail}；当前表单已保留。`
    }
  }
}

export function usePersonaArchive(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly snapshotRef: { current: PersonaDraft }
  readonly documentDraft: PersonaDocumentDraft | null
  readonly setKnowledgeDoc: (doc: VerifiedKnowledgeDoc | null) => void
  readonly setDocumentDraft: (draft: PersonaDocumentDraft | null) => void
  readonly persistSnapshot: (
    json: string,
    data: PersonaDraft,
    source?: StudioHistoryEntry<PersonaDraft>['source'],
  ) => Promise<boolean>
  readonly refreshPersonaCatalog: (options?: { autoInit?: boolean }) => Promise<StudioKnowledgePersonaCatalog | null>
  readonly saveCurrentPersona: (
    role: { rel: string; title: string; hash: string },
    libraryId: string | null,
  ) => PersonaSelectionPreference | null
}) {
  const {
    context, actions, snapshotRef, documentDraft, setKnowledgeDoc, setDocumentDraft,
    persistSnapshot, refreshPersonaCatalog, saveCurrentPersona,
  } = args
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState<string>(PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR)
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')

  function openArchiveDialog(mode: 'create' | 'update'): void {
    const doc = snapshotRef.current.knowledgeDoc ?? null
    if (mode === 'update' && !doc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
      return
    }
    setArchiveMode(mode)
    setArchiveDir(PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR)
    const currentDraft = documentDraft
    setArchiveName(personaArchiveDefaultName(
      currentDraft ? `${currentDraft.sourceTitle || '新角色'}（新角色）` : personaTitleOf(snapshotRef.current),
      currentDraft ? '新角色草稿' : '人设账号卡草稿',
    ))
    setKnowledgeError('')
    setKnowledgeMessage('')
    setArchiveOpen(true)
  }

  function cancelArchiveDialog(): void {
    if (archiveBusy) return
    setArchiveOpen(false)
    setKnowledgeError('')
  }

  async function confirmPersonaArchive(): Promise<void> {
    if (archiveBusy) return
    const current = snapshotRef.current
    const currentDoc = current.knowledgeDoc ?? null
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const content = documentDraft
      ? withPersonaDocumentKind(
          documentDraft.content,
          'persona',
          archiveName.trim().replace(/\.(?:md|markdown)$/i, '') || personaTitleOf(current) || '新角色',
        )
      : buildPersonaArchiveMarkdown(current)
    if (!content.trim()) {
      setKnowledgeError('当前人设草稿为空，无法生成知识库文档。')
      return
    }
    let input
    if (mode === 'update') {
      input = {
        mode: 'update' as const,
        rel: currentDoc!.rel,
        expectedHash: currentDoc!.hash,
        content,
      }
    } else {
      if (!archiveName.trim()) {
        setKnowledgeError('请填写知识库文件名。')
        return
      }
      const dir = archiveDir.trim()
      input = {
        mode: 'create' as const,
        name: archiveName.trim(),
        ...(dir ? { dir } : {}),
        content,
      }
    }
    setArchiveBusy(true)
    setKnowledgeError('')
    try {
      const receipt = await createStudioKnowledgeClient().saveArchiveDocument(input)
      const verified = verifiedPersonaDocFromReceipt(receipt)
      const withoutDocumentDraft: Record<string, unknown> = { ...current }
      delete withoutDocumentDraft.documentDraft
      const nextSnapshot = normalizePersonaDraft({ ...withoutDocumentDraft, knowledgeDoc: verified }, context)
      setKnowledgeDoc(verified)
      setDocumentDraft(null)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const message = `已${mode === 'update' ? '更新' : '保存'}到知识库并回读验证：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）。这是知识库归档，不会自动写入 MyBrain 或长期记忆。`
      setKnowledgeMessage(message)
      notify(actions, message, 'ok')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
      void (async () => {
        const refreshed = await refreshPersonaCatalog({ autoInit: false })
        const role = refreshed?.roles.find((item) => item.rel === verified.rel)
        if (role && refreshed?.libraryId) saveCurrentPersona(role, refreshed.libraryId)
      })()
    } catch (error) {
      const message = describePersonaKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      notify(actions, message, 'error')
    }
  }

  return {
    archiveOpen,
    archiveMode,
    archiveDir,
    setArchiveDir,
    archiveName,
    setArchiveName,
    archiveBusy,
    knowledgeError,
    knowledgeMessage,
    openArchiveDialog,
    cancelArchiveDialog,
    confirmPersonaArchive,
    setArchiveOpen,
    setArchiveBusy,
    setKnowledgeError,
    setKnowledgeMessage,
  }
}
