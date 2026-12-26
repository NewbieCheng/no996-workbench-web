/**
 * 产品档案的知识库归档：显式打开确认、冻结预览基线、创建/更新预览、回读
 * 回执校验与冲突保留表单。不调用模型，不自动写入知识库。
 *
 * 确认时只写入冻结预览的内容；草稿或回执在预览后变化则拒绝并要求重看。
 * 归档写入成功但草稿回执保存失败时，回读同一 rel 重新绑定，绝不重复创建。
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
  hasLegacyArchiveEvidence,
  normalizeArtifactDocs,
  normalizeProductForm,
  verifiedDocFromReadback,
  verifiedDocFromReceipt,
} from '../model.ts'
import type { ProductArtifact } from '../artifacts.ts'
import { buildProductArtifacts } from '../artifacts.ts'
import type {
  ProductArtifactKey,
  ProductHubForm,
  VerifiedKnowledgeDoc,
} from '../types.ts'

export interface ProductArchivePreview {
  readonly target: 'legacy' | ProductArtifactKey
  readonly mode: 'create' | 'update'
  readonly content: string
  readonly doc: VerifiedKnowledgeDoc | null
  readonly artifactTitle: string
  readonly formBaselineJson: string
  readonly sourceRefKey: string
  readonly frozenAt: number
}

export function useProductArchive(args: {
  readonly actions: StudioPageProps['actions']
  readonly form: ProductHubForm
  readonly formRef: { current: ProductHubForm }
  readonly knowledgeDoc: VerifiedKnowledgeDoc | null
  readonly artifacts: Record<ProductArtifactKey, ProductArtifact>
  readonly selectedProductRef: StudioReference | null
  readonly updateForm: (updater: (prev: ProductHubForm) => ProductHubForm) => void
  readonly persistSnapshot: (json: string, data: ProductHubForm, source?: StudioHistoryEntry<ProductHubForm>['source']) => Promise<boolean>
  readonly setNotice: (message: string) => void
}) {
  const {
    actions, form, formRef, knowledgeDoc, artifacts, selectedProductRef, updateForm,
    persistSnapshot, setNotice,
  } = args
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveTarget, setArchiveTarget] = useState<'legacy' | ProductArtifactKey>('legacy')
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState('02-项目资料')
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')
  const [archivePreview, setArchivePreview] = useState<ProductArchivePreview | null>(null)

  const sourceRefKeyOf = (ref: StudioReference | null): string =>
    ref ? `${ref.id}:${ref.version ?? ''}` : ''

  const fail = (message: string): void => {
    setKnowledgeError(message)
    setNotice(message)
    notify(actions, message, 'warning')
  }

  const openArchiveDialog = (mode: 'create' | 'update', target: 'legacy' | ProductArtifactKey = 'legacy'): void => {
    const currentForm = normalizeProductForm(formRef.current)
    const refKey = sourceRefKeyOf(selectedProductRef)
    if (target === 'legacy') {
      if (mode === 'update' && !knowledgeDoc) {
        fail('当前还没有已验证的知识库原件；请先保存到知识库。')
        return
      }
      if (mode === 'create' && !hasLegacyArchiveEvidence(currentForm)) {
        fail('当前草稿还没有可归档的资料证据（名称、规格、价格、证书、介绍、原始输入或卖点）；未打开归档预览。')
        return
      }
      const content = buildProductArchiveMarkdown(currentForm, selectedProductRef)
      if (!content.trim()) {
        fail('当前草稿为空，无法生成知识库文档。')
        return
      }
      const currentDoc = mode === 'update' ? extractVerifiedKnowledgeDoc(currentForm.knowledgeDoc) : null
      if (mode === 'update' && !currentDoc) {
        fail('当前还没有已验证的知识库原件；请先保存到知识库。')
        return
      }
      setArchiveTarget('legacy')
      setArchiveName(archiveDefaultBaseName(currentForm.name, '产品资料'))
      setArchivePreview({
        target: 'legacy',
        mode,
        content,
        doc: currentDoc,
        artifactTitle: '',
        formBaselineJson: JSON.stringify(currentForm),
        sourceRefKey: refKey,
        frozenAt: Date.now(),
      })
    } else {
      const currentArtifact = buildProductArtifacts(currentForm, selectedProductRef)[target]
      if (!currentArtifact.produced || !currentArtifact.markdown.trim()) {
        notify(actions, `「${currentArtifact.title}」尚未产出，暂不能归档。`, 'warning')
        return
      }
      const archiveDoc = normalizeArtifactDocs(currentForm.artifactDocs)?.[target] ?? null
      if (mode === 'update' && !archiveDoc) {
        notify(actions, `「${currentArtifact.title}」尚未归档入库；请先归档创建。`, 'warning')
        return
      }
      setArchiveTarget(target)
      setArchiveName(currentArtifact.archiveBaseName)
      setArchivePreview({
        target,
        mode,
        content: currentArtifact.markdown,
        doc: mode === 'update' ? archiveDoc : null,
        artifactTitle: currentArtifact.title,
        formBaselineJson: JSON.stringify(currentForm),
        sourceRefKey: refKey,
        frozenAt: Date.now(),
      })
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
    setArchivePreview(null)
    setKnowledgeError('')
  }

  const confirmArchive = async (): Promise<void> => {
    if (archiveBusy) return
    const preview = archivePreview
    if (!preview || preview.target !== archiveTarget || preview.mode !== archiveMode) {
      setKnowledgeError('归档预览基线已失效，请关闭弹窗后重新打开并核对预览。')
      return
    }
    const currentForm = normalizeProductForm(formRef.current)
    if (JSON.stringify(currentForm) !== preview.formBaselineJson) {
      setKnowledgeError('预览后当前草稿已变化，未写入知识库；请关闭弹窗重新预览并确认范围与内容。')
      setNotice('预览后草稿已变化，未写入知识库；请重新预览。')
      notify(actions, '预览后草稿已变化，未写入知识库；请重新预览。', 'warning')
      return
    }
    if (sourceRefKeyOf(selectedProductRef) !== preview.sourceRefKey) {
      setKnowledgeError('预览后所选产品引用已变化，未写入知识库；请关闭弹窗重新核对来源后预览。')
      notify(actions, '预览后产品引用已变化，未写入知识库；请重新预览。', 'warning')
      return
    }
    const liveDoc = preview.target === 'legacy'
      ? extractVerifiedKnowledgeDoc(currentForm.knowledgeDoc)
      : (normalizeArtifactDocs(currentForm.artifactDocs)?.[preview.target] ?? null)
    if (preview.mode === 'update') {
      if (
        !preview.doc
        || !liveDoc
        || liveDoc.rel !== preview.doc.rel
        || liveDoc.hash !== preview.doc.hash
        || liveDoc.revision !== preview.doc.revision
        || liveDoc.libraryId !== preview.doc.libraryId
      ) {
        setKnowledgeError('预览后归档回执或知识库原件已变化，未覆盖原件；请关闭弹窗重新读取后再预览。')
        notify(actions, '预览后归档回执已变化，未写入知识库；请重新预览。', 'warning')
        return
      }
    }
    const mode: 'create' | 'update' = preview.mode
    const target = preview.target
    const content = preview.content
    let input
    if (mode === 'update') {
      input = {
        mode: 'update' as const,
        rel: preview.doc!.rel,
        expectedHash: preview.doc!.hash,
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
      setArchivePreview(null)
      setArchiveBusy(false)
      const artifactLabel = preview.artifactTitle ? `「${preview.artifactTitle}」` : ''
      const baseMessage = `已${mode === 'update' ? '更新入库' : '归档入库'}并回读验证${artifactLabel}：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）`
      const persisted = await persistSnapshot(JSON.stringify(nextForm), nextForm, { kind: 'manual' })
      if (persisted) {
        const message = `${baseMessage}；草稿回执已保存。`
        setKnowledgeMessage(message)
        setNotice(message)
        notify(actions, message, 'ok')
        return
      }
      // Archive write succeeded but saving the draft receipt failed. Never create
      // again: re-read the existing rel and rebind only if it still matches.
      let rereadNote = ''
      try {
        const read = await createStudioKnowledgeClient().readDocument(verified.rel)
        const rebound = verifiedDocFromReadback(read, verified)
        if (!rebound) {
          rereadNote = '回读到的原件位置、哈希或知识库与本次回执不一致，未重新绑定；请勿重复创建，先核对知识库原件。'
        } else {
          const latestForm = normalizeProductForm(formRef.current)
          const reboundForm = target === 'legacy'
            ? normalizeProductForm({
                ...latestForm,
                knowledgeDoc: rebound,
                masterDocRef: rebound.rel,
              })
            : normalizeProductForm({
                ...latestForm,
                artifactDocs: {
                  ...(normalizeArtifactDocs(latestForm.artifactDocs) ?? {}),
                  [target]: rebound,
                },
              })
          updateForm(() => reboundForm)
          rereadNote = `已重新回读同一原件 ${rebound.rel}（修订 ${rebound.revision}）并绑定，未重复创建。`
        }
      } catch {
        rereadNote = '回读已有原件失败，未重复创建；请稍后核对知识库原件并重试保存当前草稿。'
      }
      const message = `${baseMessage}；但草稿回执保存失败。${rereadNote} 请保留当前页面并稍后重试保存，不要重复点击归档。`
      setKnowledgeMessage(message)
      setNotice(message)
      notify(actions, message, 'error')
    } catch (error) {
      const message = describeKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      setNotice(message)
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
    archivePreview,
    openArchiveDialog,
    cancelArchiveDialog,
    confirmArchive,
  }
}
