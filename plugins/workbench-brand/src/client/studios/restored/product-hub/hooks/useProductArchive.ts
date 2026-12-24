/**
 * 产品档案的知识库归档：显式打开确认、创建/更新预览、回读回执校验与
 * 冲突保留表单。不调用模型，不自动写入知识库。
 */
import { useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps, StudioReference } from '../../../types.ts'
import { createStudioKnowledgeClient } from '../../../../studio-knowledge.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import {
  archiveDefaultBaseName,
  buildProductArchiveMarkdown,
  describeKnowledgeError,
  extractVerifiedKnowledgeDoc,
  normalizeArtifactDocs,
  normalizeProductForm,
  verifiedDocFromReceipt,
} from '../model.ts'
import type { ProductArtifact } from '../artifacts.ts'
import { buildProductArtifacts } from '../artifacts.ts'
import type {
  ProductArtifactKey,
  ProductHubForm,
  VerifiedKnowledgeDoc,
} from '../types.ts'

export function useProductArchive(args: {
  readonly actions: StudioPageProps['actions']
  readonly form: ProductHubForm
  readonly formRef: { current: ProductHubForm }
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly artifacts: Record<ProductArtifactKey, ProductArtifact>
  readonly selectedProductRef: StudioReference | null
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (json: string, data: ProductHubForm, source?: StudioHistoryEntry<ProductHubForm>['source']) => Promise<boolean>
}) {
  const { actions, form, formRef, knowledgeDoc, artifacts, selectedProductRef, updateForm, persistSnapshot } = args
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState<'legacy' | ProductArtifactKey>('legacy')
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState('02-项目资料')
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')

  const openArchiveDialog = (mode: 'create' | 'update', target: 'legacy' | ProductArtifactKey = 'legacy'): void => {
    if (target === 'legacy') {
      if (mode === 'update' && !knowledgeDoc) {
        setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
        return
      }
      setArchiveTarget('legacy')
      setArchiveName(archiveDefaultBaseName(form.name, '产品资料'))
    } else {
      const artifact = artifacts[target]
      if (!artifact.produced) {
        notify(actions, `「${artifact.title}」尚未产出，暂不能归档。`, 'warning')
        return
      }
      if (mode === 'update' && !artifact.archiveDoc) {
        notify(actions, `「${artifact.title}」尚未归档入库；请先归档创建。`, 'warning')
        return
      }
      setArchiveTarget(target)
      setArchiveName(artifact.archiveBaseName)
    }
    setArchiveMode(mode)
    setArchiveDir('02-项目资料')
    setKnowledgeError('')
    setKnowledgeMessage('')
    setArchiveOpen(true)
  }

  const cancelArchiveDialog = (): void => {
    if (archiveBusy) return
    setArchiveOpen(false)
    setKnowledgeError('')
  }

  const confirmArchive = async (): Promise<void> => {
    if (archiveBusy) return
    const currentForm = formRef.current
    const target = archiveTarget
    const currentDoc = target === 'legacy'
      ? extractVerifiedKnowledgeDoc(currentForm.knowledgeDoc)
      : (normalizeArtifactDocs(currentForm.artifactDocs)?.[target] ?? null)
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError(target === 'legacy'
        ? '当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。'
        : '该档案还没有已验证的归档回执；请取消后重新点击「归档入库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const currentArtifact = target === 'legacy' ? null : buildProductArtifacts(currentForm, selectedProductRef)[target]
    const content = target === 'legacy'
      ? buildProductArchiveMarkdown(currentForm, selectedProductRef)
      : (currentArtifact?.markdown ?? '')
    if (!content.trim()) {
      setKnowledgeError(target === 'legacy' ? '当前草稿为空，无法生成知识库文档。' : '该档案尚未产出正文，无法归档。')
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
      const verified = verifiedDocFromReceipt(receipt)
      const nextForm = target === 'legacy'
        ? normalizeProductForm({
            ...currentForm,
            knowledgeDoc: verified,
            masterDocRef: verified.rel,
          })
        : normalizeProductForm({
            ...currentForm,
            artifactDocs: {
              ...(normalizeArtifactDocs(currentForm.artifactDocs) ?? {}),
              [target]: verified,
            },
          })
      updateForm(() => nextForm)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const artifactLabel = currentArtifact ? `「${currentArtifact.title}」` : ''
      const message = `已${mode === 'update' ? '更新入库' : '归档入库'}并回读验证${artifactLabel}：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）`
      setKnowledgeMessage(message)
      notify(actions, message, 'ok')
      void persistSnapshot(JSON.stringify(nextForm), nextForm, { kind: 'manual' })
    } catch (error) {
      const message = describeKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      notify(actions, message, 'error')
    }
  }

  return {
    archiveOpen,
    archiveTarget,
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
    confirmArchive,
  }
}
