/**
 * 人设页「记忆提案」面板状态与写入：
 * - 打开面板只预填提案内容，不读取/写入记忆库；
 * - 读取快照、创建实体、提交待确认提案均为显式动作；
 * - 同一失败请求重试保留原 requestId/idempotencyKey，内容变化才重新生成；
 * - 无有效回执不显示成功；提案不等于正式记忆。
 */
import { useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import type { StudioPageProps } from '../../../types.ts'
import {
  createStudioMemoryClient,
} from '../../../../studio-knowledge.ts'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import {
  PERSONA_MEMORY_ENTITY_NAME_MAX,
  PERSONA_PROPOSAL_BODY_MAX,
  PERSONA_PROPOSAL_TITLE_MAX,
} from '../options.ts'
import {
  normalizePersonaDraft,
} from '../draft.ts'
import {
  buildPersonaMemoryEntityName,
  buildPersonaProposalBody,
  buildPersonaProposalSourceText,
  buildPersonaProposalTitle,
  describeMemoryError,
  extractCreatedPersonaEntity,
  parseMemorySnapshot,
  parseProposalCreateResult,
} from '../proposal.ts'
import type {
  MemoryAttemptKeys,
  MemoryEntityCandidate,
  MemoryProposalSummary,
  PersonaDraft,
  PersonaMemoryProposalReceipt,
} from '../types.ts'

function newMemoryRequestId(): string {
  const cryptoValue = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoValue && typeof cryptoValue.randomUUID === 'function') return cryptoValue.randomUUID()
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
  return template.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16)
    const digit = char === 'x' ? value : (value & 0x3) | 0x8
    return digit.toString(16)
  })
}

function newMemoryIdempotencyKey(): string {
  return `persona-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function usePersonaMemoryProposal(args: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly snapshotRef: { current: PersonaDraft }
  readonly memoryReceipt: PersonaMemoryProposalReceipt | null
  readonly setMemoryReceipt: (receipt: PersonaMemoryProposalReceipt | null) => void
  readonly persistSnapshot: (
    json: string,
    data: PersonaDraft,
    source?: StudioHistoryEntry<PersonaDraft>['source'],
  ) => Promise<boolean>
}) {
  const { context, actions, snapshotRef, memoryReceipt, setMemoryReceipt, persistSnapshot } = args
  const [memoryMessage, setMemoryMessage] = useState('')
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false)
  const [memoryLoadState, setMemoryLoadState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const [memoryEntities, setMemoryEntities] = useState<MemoryEntityCandidate[]>([])
  const [memoryProposals, setMemoryProposals] = useState<MemoryProposalSummary[]>([])
  const [memorySelectedEntityId, setMemorySelectedEntityId] = useState('')
  const [memoryNewEntityName, setMemoryNewEntityName] = useState('')
  const [memoryCreating, setMemoryCreating] = useState(false)
  const [memorySubmitting, setMemorySubmitting] = useState(false)
  const [memoryLoadError, setMemoryLoadError] = useState('')
  const [memoryCreateError, setMemoryCreateError] = useState('')
  const [memorySubmitError, setMemorySubmitError] = useState('')
  const [memoryProposalTitle, setMemoryProposalTitle] = useState('')
  const [memoryProposalBody, setMemoryProposalBody] = useState('')
  const memoryAttemptRef = useRef<MemoryAttemptKeys | null>(null)

  const memoryLoading = memoryLoadState === 'loading'
  const memoryBusy = memoryLoading || memoryCreating || memorySubmitting
  const selectedMemoryEntity = memoryEntities.find((item) => item.id === memorySelectedEntityId) ?? null

  /** 清空面板所有临时状态；恢复/新建草稿时用作唯一清零入口。 */
  function resetMemoryState(): void {
    setMemoryMessage('')
    setMemoryPanelOpen(false)
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryNewEntityName('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryProposalTitle('')
    setMemoryProposalBody('')
    memoryAttemptRef.current = null
  }

  function openMemoryPanel(): void {
    const current = snapshotRef.current
    setMemoryProposalTitle(buildPersonaProposalTitle(current))
    setMemoryProposalBody(buildPersonaProposalBody(current))
    setMemoryNewEntityName(buildPersonaMemoryEntityName(current))
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryMessage('')
    memoryAttemptRef.current = null
    setMemoryPanelOpen(true)
  }

  function closeMemoryPanel(): void {
    if (memoryLoadState === 'loading' || memoryCreating || memorySubmitting) return
    setMemoryPanelOpen(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
  }

  async function loadMemorySnapshot(): Promise<void> {
    if (memoryBusy) return
    setMemoryLoadState('loading')
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    try {
      const snapshotRaw = await createStudioMemoryClient().brainSnapshot()
      const parsed = parseMemorySnapshot(snapshotRaw)
      if (!parsed) {
        setMemoryLoadState('error')
        setMemoryLoadError('读取到的记忆库快照格式异常（缺少可识别的快照对象）；未展示或选择任何人设实体，当前人设草稿已保留。')
        return
      }
      setMemoryEntities(parsed.entities)
      setMemoryProposals(parsed.proposals)
      setMemorySelectedEntityId((prev) => (parsed.entities.some((item) => item.id === prev) ? prev : ''))
      setMemoryLoadState('loaded')
    } catch (error) {
      setMemoryLoadState('error')
      setMemoryLoadError(describeMemoryError(error, '读取记忆库快照'))
    }
  }

  async function createMemoryEntity(): Promise<void> {
    if (memoryBusy) return
    const name = memoryNewEntityName.trim()
    if (!name) {
      setMemoryCreateError('请先填写要登记的人设实体名称；未调用创建。')
      return
    }
    if (name.length > PERSONA_MEMORY_ENTITY_NAME_MAX) {
      setMemoryCreateError(`人设实体名称不能超过 ${PERSONA_MEMORY_ENTITY_NAME_MAX} 个字符；未调用创建。`)
      return
    }
    if (/[\u0000-\u001f\u007f]/.test(name)) {
      setMemoryCreateError('人设实体名称不能包含控制字符；未调用创建。')
      return
    }
    setMemoryCreating(true)
    setMemoryCreateError('')
    try {
      const result = await createStudioMemoryClient().createEntity({ action: 'create', type: 'persona', name })
      const entity = extractCreatedPersonaEntity(result)
      if (!entity) {
        setMemoryCreateError('登记人设实体失败：服务响应缺少有效的人设实体 ID（应为 per_ 开头），未创建提案；当前人设草稿已保留。')
        return
      }
      setMemoryEntities((prev) => (
        prev.some((item) => item.id === entity.id)
          ? prev.map((item) => (item.id === entity.id ? entity : item))
          : [...prev, entity]
      ))
      setMemorySelectedEntityId(entity.id)
      setMemoryNewEntityName(entity.name)
      setMemoryMessage(`已登记人设实体「${entity.name}」（${entity.id}）；尚未提交任何提案。`)
    } catch (error) {
      setMemoryCreateError(describeMemoryError(error, '创建人设实体'))
    } finally {
      setMemoryCreating(false)
    }
  }

  async function submitMemoryProposal(): Promise<void> {
    if (memoryBusy) return
    const entity = memoryEntities.find((item) => item.id === memorySelectedEntityId)
    if (!entity) {
      setMemorySubmitError('请先读取记忆库并明确选择一个人设实体（或显式创建后再选择）；未选择前不会提交提案。')
      return
    }
    const title = memoryProposalTitle.replace(/\r\n/g, '\n').trim()
    const body = memoryProposalBody.trim()
    if (!title) {
      setMemorySubmitError('请填写提案标题；未提交任何内容。')
      return
    }
    if (title.length > PERSONA_PROPOSAL_TITLE_MAX) {
      setMemorySubmitError(`提案标题不能超过 ${PERSONA_PROPOSAL_TITLE_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!body) {
      setMemorySubmitError('请填写提案正文；未提交任何内容。')
      return
    }
    if (body.length > PERSONA_PROPOSAL_BODY_MAX) {
      setMemorySubmitError(`提案正文不能超过 ${PERSONA_PROPOSAL_BODY_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(entity.id)) {
      setMemorySubmitError('所选人设实体 ID 不符合记忆服务的安全标识格式；未提交提案。')
      return
    }
    const current = snapshotRef.current
    const sourceText = buildPersonaProposalSourceText(current)
    const signature = JSON.stringify({ entityId: entity.id, title, body, sourceText })
    let attempt = memoryAttemptRef.current
    if (!attempt || attempt.signature !== signature) {
      attempt = {
        signature,
        requestId: newMemoryRequestId(),
        idempotencyKey: newMemoryIdempotencyKey(),
      }
      memoryAttemptRef.current = attempt
    }
    setMemorySubmitting(true)
    setMemorySubmitError('')
    try {
      const client = createStudioMemoryClient()
      const input = client.buildPersonaProposalInput({
        title,
        body,
        bindings: { personaId: entity.id },
        sourceKind: 'manual',
        sourceText,
        requestId: attempt.requestId,
        idempotencyKey: attempt.idempotencyKey,
      })
      const result = await client.createProposal(input)
      const parsed = parseProposalCreateResult(result, title, entity)
      if (!parsed) {
        setMemorySubmitError('提交响应缺少有效的提案 ID 或状态，无法确认是否形成待确认提案；未记录成功回执，当前人设草稿已保留，请先到记忆页核对。')
        return
      }
      const receipt = parsed.receipt
      const message = receipt.status === 'pending'
        ? parsed.created
          ? `已提交为待确认提案：${receipt.proposalId}（待本人确认，尚未写入正式记忆；本页未调用审核，不会自动采用或注入）。`
          : `服务端识别到相同来源的待确认提案（未重复创建）：${receipt.proposalId}（待本人确认，尚未写入正式记忆）。`
        : `提案已记录：${receipt.proposalId}，服务端返回状态 ${receipt.status}；本页未调用审核，请到记忆页核对。`
      const nextSnapshot = normalizePersonaDraft({ ...current, memoryProposal: receipt }, context)
      setMemoryReceipt(receipt)
      memoryAttemptRef.current = null
      setMemoryPanelOpen(false)
      setMemoryLoadError('')
      setMemoryCreateError('')
      setMemorySubmitError('')
      setMemoryMessage(message)
      notify(actions, message, 'info')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
    } catch (error) {
      setMemorySubmitError(describeMemoryError(error, '提交待确认提案'))
    } finally {
      setMemorySubmitting(false)
    }
  }

  return {
    memoryMessage,
    memoryPanelOpen,
    memoryLoadState,
    memoryEntities,
    memoryProposals,
    memorySelectedEntityId,
    setMemorySelectedEntityId,
    setMemoryCreateError,
    setMemorySubmitError,
    memoryNewEntityName,
    setMemoryNewEntityName,
    memoryCreating,
    memorySubmitting,
    memoryLoadError,
    memoryCreateError,
    memorySubmitError,
    memoryProposalTitle,
    setMemoryProposalTitle,
    memoryProposalBody,
    setMemoryProposalBody,
    memoryBusy,
    selectedMemoryEntity,
    resetMemoryState,
    openMemoryPanel,
    closeMemoryPanel,
    loadMemorySnapshot,
    createMemoryEntity,
    submitMemoryProposal,
  }
}
