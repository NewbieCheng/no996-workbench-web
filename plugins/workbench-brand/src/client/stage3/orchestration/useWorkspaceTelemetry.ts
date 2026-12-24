/**
 * Read-only same-origin telemetry aggregator for Stage 3 Panorama view.
 *
 * Connects real existing endpoints without creating any fake backend, second
 * store, or mutation side effect:
 * - Memory (MyBrain): `/api/workbench-memory/meta`, `/auto/overview`, `/brain/snapshot`
 * - Knowledge: `/api/workbench-knowledge/meta`, `/projects`, `/skills`, `/changes?all=1`
 * - Collaboration ledger (this repo's workbench-business plugin): `/local/v1/collaboration/state`
 * - System overview: `/local/v1/system/overview`
 * - Studio delivery ledger: `shared/workbench-delivery-store.ts`
 *
 * Disabled/unconfigured sources degrade cleanly and report truthful states.
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { getCollaborationState } from '../api.ts'
import { leadLedger } from './leadLedger.ts'
import {
  getDeliveryState,
  subscribeDeliveries,
  startDeliveryPolling,
} from '../../../../../../shared/workbench-delivery-store.ts'
import type {
  KnowledgeTelemetrySummary,
  MemoryStageCounts,
  MemoryTelemetrySummary,
  OrchestrationLogEntry,
  OrchestrationReviewItem,
  SourceConnectionItem,
  WorkspaceTelemetrySnapshot,
} from './types.ts'

export interface WorkspaceTelemetryResult {
  readonly telemetry: WorkspaceTelemetrySnapshot | null
  readonly extraLogs: readonly OrchestrationLogEntry[]
  readonly extraReviews: readonly OrchestrationReviewItem[]
  readonly loading: boolean
  readonly refresh: () => void
}

async function fetchJson(url: string, init: RequestInit, signal: AbortSignal): Promise<any | null> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { accept: 'application/json', ...(init.headers ?? {}) },
      ...init,
      signal,
    })
    if (!res.ok) return null
    const text = await res.text()
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

function formatClock(raw?: string | number): string {
  if (raw === undefined || raw === null || raw === '') return '实时'
  const date = typeof raw === 'number' ? new Date(raw) : new Date(raw)
  if (Number.isNaN(date.getTime())) return typeof raw === 'string' ? raw.slice(0, 16) : '实时'
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

function computeMemoryStages(turn: any): MemoryStageCounts | undefined {
  if (!turn || typeof turn !== 'object') return undefined
  const items = Array.isArray(turn.items) ? turn.items : []
  const retrievedSet = new Set<string>()
  let assembled = 0
  let carried = 0
  let itemRefCount = 0
  for (const item of items) {
    if (!item || typeof item !== 'object') continue
    const key = typeof item.id === 'string' ? item.id : typeof item.rel === 'string' ? item.rel : ''
    if (key) retrievedSet.add(key)
    if (item.stage === 'assembled' || item.stage === 'carried') assembled += 1
    if (item.stage === 'carried') carried += 1
    if (item.referenced === true) itemRefCount += 1
  }
  const extraRetrieved = Array.isArray(turn.retrieved) ? turn.retrieved : []
  for (const item of extraRetrieved) {
    const key = typeof item === 'string' ? item : typeof item?.id === 'string' ? item.id : typeof item?.rel === 'string' ? item.rel : ''
    if (key) retrievedSet.add(key)
  }
  const refArr = Array.isArray(turn.referenced) ? turn.referenced.length : 0
  return {
    retrieved: Math.max(retrievedSet.size, items.length),
    assembled,
    carried,
    referenced: Math.max(refArr, itemRefCount),
  }
}

function buildEmptyMemory(): MemoryTelemetrySummary {
  return {
    state: 'offline',
    nativeOnline: false,
    paused: false,
    autoRecall: false,
    documentCount: 0,
    pendingProposals: 0,
    shortNotesCount: 0,
    receiptsCount: 0,
    deliveredReceiptsCount: 0,
  }
}

function buildEmptyKnowledge(): KnowledgeTelemetrySummary {
  return {
    state: 'offline',
    documentCount: 0,
    projectCount: 0,
    skillCount: 0,
    recentChanges: [],
  }
}

export function useWorkspaceTelemetry(options: {
  readonly enabled: boolean
  readonly rootSessionId: string
  readonly active?: boolean
}): WorkspaceTelemetryResult {
  const { enabled, rootSessionId, active = true } = options
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)
  const [tick, setTick] = useState(0)
  const [loading, setLoading] = useState(false)
  const [lastSample, setRaw] = useState<{
    rootSessionId: string
    memory: MemoryTelemetrySummary
    knowledge: KnowledgeTelemetrySummary
    collab: ReturnType<typeof leadLedger>
    systemOnline: boolean
    memoryLogs: OrchestrationLogEntry[]
    knowledgeLogs: OrchestrationLogEntry[]
    collabLogs: OrchestrationLogEntry[]
    collabReviews: OrchestrationReviewItem[]
    observedAt: string
  } | null>(null)
  const raw = lastSample?.rootSessionId === rootSessionId ? lastSample : null

  useEffect(() => {
    if (!enabled || !active) return undefined
    try {
      return startDeliveryPolling()
    } catch {
      return undefined
    }
  }, [enabled, active])

  useEffect(() => {
    if (!enabled || !active) return undefined
    let cancelled = false
    const controller = new AbortController()

    const load = async () => {
      if (typeof document !== 'undefined' && document.hidden) return
      setLoading(true)
      const [
        memMeta,
        memAuto,
        memSnapshot,
        kbMeta,
        kbProjects,
        kbSkills,
        kbChanges,
        workspaceLedger,
        sysOverview,
      ] = await Promise.all([
        fetchJson('/api/workbench-memory/meta', { method: 'GET' }, controller.signal),
        fetchJson('/api/workbench-memory/auto/overview', { method: 'GET' }, controller.signal),
        fetchJson(
          '/api/workbench-memory/brain/snapshot',
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({}),
          },
          controller.signal,
        ),
        fetchJson('/api/workbench-knowledge/meta', { method: 'GET' }, controller.signal),
        fetchJson('/api/workbench-knowledge/projects', { method: 'GET' }, controller.signal),
        fetchJson('/api/workbench-knowledge/skills', { method: 'GET' }, controller.signal),
        fetchJson('/api/workbench-knowledge/changes?all=1', { method: 'GET' }, controller.signal),
        getCollaborationState(controller.signal).catch(() => null),
        fetchJson('/local/v1/system/overview', { method: 'GET' }, controller.signal),
      ])

      if (cancelled || controller.signal.aborted) return

      // --- Memory summary ---
      const memoryLogs: OrchestrationLogEntry[] = []
      let memory: MemoryTelemetrySummary = buildEmptyMemory()
      if (memMeta) {
        const configured = Boolean(memMeta.configured)
        const docCount = Array.isArray(memSnapshot?.documents)
          ? memSnapshot.documents.length
          : typeof memSnapshot?.documentCount === 'number'
            ? memSnapshot.documentCount
            : 0
        const pendingProposals = Array.isArray(memSnapshot?.proposals)
          ? memSnapshot.proposals.filter((p: any) => !p?.status || p.status === 'pending').length
          : 0
        const turns = Array.isArray(memAuto?.turns) ? memAuto.turns : []
        const latestTurn = turns[0]
        const stages = computeMemoryStages(latestTurn)
        const notes = Array.isArray(memAuto?.notes) ? memAuto.notes : []
        const receipts = Array.isArray(memAuto?.receipts) ? memAuto.receipts : []
        const deliveredReceipts = receipts.filter(
          (r: any) => r?.status === 'delivered' && Array.isArray(r?.attachments) && r.attachments.length > 0,
        ).length
        memory = {
          state: configured ? 'connected' : 'unconfigured',
          nativeOnline: Boolean(memAuto?.native === true && memAuto?.nativeTurnInjection === true),
          paused: Boolean(memAuto?.paused),
          autoRecall: Boolean(memAuto?.settings?.autoRecall),
          documentCount: docCount,
          pendingProposals,
          shortNotesCount: notes.length,
          receiptsCount: receipts.length,
          deliveredReceiptsCount: deliveredReceipts,
          lastTurnStatus: typeof latestTurn?.status === 'string' ? latestTurn.status : undefined,
          lastTurnStages: stages,
          lastError: typeof memMeta?.rootError === 'string' ? memMeta.rootError : typeof memAuto?.lastErrorCode === 'string' ? memAuto.lastErrorCode : undefined,
        }
        for (const turn of turns.slice(0, 4)) {
          const ts = computeMemoryStages(turn)
          memoryLogs.push({
            id: `mem-turn-${turn.turnKey ?? turn.claimedAt ?? Math.random()}`,
            category: 'memory',
            title: turn.recallOutcome ? `记忆召回：${turn.recallOutcome}` : '原生每轮自动记忆',
            summary: ts
              ? `检索 ${ts.retrieved} → 组装 ${ts.assembled} → 携带 ${ts.carried} → 引用 ${ts.referenced}`
              : '已完成本轮状态核对',
            actor: 'MyBrain 记忆引擎',
            status: turn.status === 'error' || turn.degraded ? 'warn' : turn.status === 'running' ? 'running' : 'ok',
            timestamp: formatClock(turn.claimedAt ?? turn.createdAt),
            target: { kind: 'panel', id: 'no996.workbench-memory' },
          })
        }
        for (const receipt of receipts.slice(0, 3)) {
          const delivered = receipt?.status === 'delivered' && Array.isArray(receipt?.attachments) && receipt.attachments.length > 0
          memoryLogs.push({
            id: `mem-receipt-${receipt.id ?? receipt.at ?? Math.random()}`,
            category: 'tool',
            title: `${receipt.tool || 'codex_image_generate'} 绘图回执`,
            summary: delivered ? `已交付 ${receipt.attachments.length} 个真实附件` : '回执未交付或缺少真实附件引用',
            actor: '绘图核验',
            toolName: receipt.tool || 'codex_image_generate',
            status: delivered ? 'ok' : 'warn',
            timestamp: formatClock(receipt.at ?? receipt.createdAt),
            target: { kind: 'panel', id: 'no996.workbench-memory' },
          })
        }
      }

      // --- Knowledge summary ---
      const knowledgeLogs: OrchestrationLogEntry[] = []
      let knowledge: KnowledgeTelemetrySummary = buildEmptyKnowledge()
      if (kbMeta) {
        const initialized = Boolean(kbMeta.initialized && !kbMeta.missingRoot)
        const docCount = typeof kbMeta.docCount === 'number'
          ? kbMeta.docCount
          : typeof kbMeta.counts?.docs === 'number'
            ? kbMeta.counts.docs
            : 0
        const projectsArr = Array.isArray(kbProjects?.projects)
          ? kbProjects.projects
          : Array.isArray(kbProjects)
            ? kbProjects
            : []
        const skillsArr = Array.isArray(kbSkills?.skills)
          ? kbSkills.skills
          : Array.isArray(kbSkills)
            ? kbSkills
            : []
        const rawChanges = Array.isArray(kbChanges?.changes)
          ? kbChanges.changes
          : Array.isArray(kbChanges)
            ? kbChanges
            : []
        const recentChanges = rawChanges.slice(0, 5).map((ch: any, idx: number) => ({
          id: `${ch?.revision ?? idx}-${ch?.rel ?? 'doc'}`,
          label: typeof ch?.rel === 'string' ? ch.rel : typeof ch?.title === 'string' ? ch.title : '文档变更',
          type: typeof ch?.type === 'string' ? ch.type : 'update',
          at: formatClock(ch?.at),
        }))
        knowledge = {
          state: initialized ? 'connected' : kbMeta.missingRoot ? 'error' : 'unconfigured',
          libraryName: typeof kbMeta.libraryName === 'string' ? kbMeta.libraryName : typeof kbMeta.name === 'string' ? kbMeta.name : undefined,
          documentCount: docCount,
          projectCount: projectsArr.length,
          skillCount: skillsArr.length,
          readOnly: Boolean(kbMeta.readOnly),
          recentChanges,
          lastError: kbMeta.missingRoot ? '库目录暂不可达' : typeof kbMeta.rootError === 'string' ? kbMeta.rootError : undefined,
        }
        for (const ch of recentChanges.slice(0, 4)) {
          knowledgeLogs.push({
            id: `kb-ch-${ch.id}`,
            category: 'knowledge',
            title: `知识库${ch.type === 'create' ? '新增' : ch.type === 'delete' ? '移出' : '更新'}`,
            summary: ch.label,
            actor: '知识库监听',
            status: 'ok',
            timestamp: ch.at || '实时',
            target: { kind: 'panel', id: 'no996.workbench-knowledge' },
          })
        }
      }

      // --- Collaboration ledger logs & pending reviews ---
      const collabState = leadLedger(workspaceLedger, rootSessionId)
      const collabLogs: OrchestrationLogEntry[] = []
      const collabReviews: OrchestrationReviewItem[] = []
      if (collabState) {
        const reviewedDeliveryIds = new Set(collabState.reviews.map((r) => r.deliveryId))
        for (const del of collabState.deliveries) {
          if (!reviewedDeliveryIds.has(del.id)) {
            collabReviews.push({
              id: `collab-del-${del.id}`,
              taskId: del.taskId,
              departmentId: 'unassigned',
              departmentName: '协作交付',
              roleId: del.roleId,
              title: del.note ? del.note.slice(0, 32) : `任务 ${del.taskId} · 第 ${del.round} 轮交付`,
              subtitle: `任务 ${del.taskId} · 修订 v${del.taskRevision}`,
              status: 'pending',
              deliverableSummary: del.note || '未提供交付说明',
            })
          }
        }
        for (const ev of [...collabState.events].reverse().slice(0, 6)) {
          collabLogs.push({
            id: `collab-ev-${ev.id}`,
            category: ev.type.startsWith('review') ? 'review' : 'delivery',
            title:
              ev.type === 'delivery-created' ? '提交协作交付记录'
                : ev.type === 'review-approved' ? '独立审核通过'
                  : ev.type === 'review-returned' ? '独立审核退回返工'
                    : '开启返工轮次',
            summary: `任务 ${ev.taskId} · 第 ${ev.round} 轮`,
            actor: '协作台账',
            status: ev.type === 'review-returned' ? 'warn' : 'ok',
            timestamp: formatClock(ev.at),
          })
        }
      }

      setRaw({
        rootSessionId,
        memory,
        knowledge,
        collab: collabState,
        systemOnline: Boolean(sysOverview?.product),
        memoryLogs,
        knowledgeLogs,
        collabLogs,
        collabReviews,
        observedAt: new Date().toISOString(),
      })
      setLoading(false)
    }

    void load()
    const timer = window.setInterval(() => {
      if (!document.hidden) void load()
    }, 15_000)

    return () => {
      cancelled = true
      controller.abort()
      window.clearInterval(timer)
    }
  }, [enabled, active, tick, rootSessionId])

  if (!enabled) {
    return {
      telemetry: null,
      extraLogs: [],
      extraReviews: [],
      loading: false,
      refresh: () => setTick((n) => n + 1),
    }
  }

  const deliveries = deliveryState.deliveries
  const unreadCount = deliveries.filter((d) => d.status === 'unread').length
  const deliveryLogs: OrchestrationLogEntry[] = [...deliveries]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)
    .map((d) => ({
      id: `studio-del-${d.id}`,
      category: 'delivery',
      title: `创作交付：${d.title}`,
      summary: `${d.pageLabel} · ${d.status === 'unread' ? '待查看' : '已查看'}`,
      actor: d.memberId || '智能体',
      status: d.status === 'unread' ? 'warn' : 'ok',
      timestamp: formatClock(d.createdAt),
      target: { kind: 'delivery', id: d.id },
    }))

  const memory = raw?.memory ?? buildEmptyMemory()
  const knowledge = raw?.knowledge ?? buildEmptyKnowledge()
  const sources: SourceConnectionItem[] = [
    {
      id: 'src-team',
      name: '团队主会话',
      connected: Boolean(rootSessionId),
      detail: rootSessionId ? `已绑定 #${rootSessionId.slice(-6)}` : '未绑定主会话',
    },
    {
      id: 'src-memory',
      name: 'MyBrain 记忆库',
      connected: memory.state === 'connected',
      detail: memory.state === 'connected'
        ? `${memory.documentCount} 条 · ${memory.nativeOnline ? '原生在线' : memory.paused ? '已暂停' : '待机'}`
        : memory.state === 'unconfigured' ? '未配置数据根' : '未连接',
      panelId: 'no996.workbench-memory',
    },
    {
      id: 'src-kb',
      name: '本地知识库',
      connected: knowledge.state === 'connected',
      detail: knowledge.state === 'connected'
        ? `${knowledge.documentCount} 篇文档 · ${knowledge.skillCount} Skill`
        : knowledge.state === 'error' ? '目录不可达' : knowledge.state === 'unconfigured' ? '未初始化' : '未连接',
      panelId: 'no996.workbench-knowledge',
    },
    {
      id: 'src-collab',
      name: '交付与审核台账',
      connected: Boolean(raw?.collab),
      detail: raw?.collab
        ? `${raw.collab.summary.deliveryCount} 次交付 · ${raw.collab.summary.approvedCount} 通过`
        : '按需读取',
    },
    {
      id: 'src-system',
      name: '空间业务与扩展服务',
      connected: Boolean(raw?.systemOnline),
      detail: raw?.systemOnline ? '同源服务在线' : '检测中…',
    },
  ]

  const telemetry: WorkspaceTelemetrySnapshot = {
    memory,
    knowledge,
    collaborationDeliveries: raw?.collab?.summary.deliveryCount ?? 0,
    collaborationApproved: raw?.collab?.summary.approvedCount ?? 0,
    collaborationReturned: raw?.collab?.summary.returnedCount ?? 0,
    studioUnreadCount: unreadCount,
    sources,
    observedAt: raw?.observedAt,
  }

  const extraLogs: OrchestrationLogEntry[] = [
    ...(raw?.collabLogs ?? []),
    ...deliveryLogs,
    ...(raw?.memoryLogs ?? []),
    ...(raw?.knowledgeLogs ?? []),
  ].slice(0, 24)

  const extraReviews: OrchestrationReviewItem[] = raw?.collabReviews ?? []

  return {
    telemetry,
    extraLogs,
    extraReviews,
    loading,
    refresh: () => setTick((n) => n + 1),
  }
}
