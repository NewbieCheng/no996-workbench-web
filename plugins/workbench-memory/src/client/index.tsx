/**
 * No996 Workbench Memory — official DSH Web Client half.
 *
 * Adds ONLY additive seats:
 *   - `sidebar.panellist` entry "记忆"
 *   - `main` keyed panel with the SAME key (`no996.workbench-memory`)
 *   - `conversation.session.panel.section` summary `no996.memory.summary`
 *   - `conversation.input.right` compact per-session toggle `no996.memory.toggle`
 *
 * Every row shown here comes from the current Host's authenticated
 * `/api/workbench-memory/*` routes, which in turn call the existing
 * `server/brain` and `server/memory-engine` services against the configured
 * space data root. No sample data, no iframe, no external shell, no second
 * memory store, and no automatic panel selection.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Button,
  IconChevronLeftOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconDatabaseOutlineRegular,
  IconEditOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import css from './panel.css'
import { SHARED_CSS, Banner, Chip, EmptyState, InfoHelp, SelectField, SkeletonRows } from '../../../../shared/workbench-ui/client/ui'
import {
  createApiClient,
  describeWorkbenchError,
} from '../../../../shared/workbench-ui/client/api'
import {
  MemoryErrorView,
  MemoryLoadingView,
  MemoryOverview,
  MemorySecondaryHeader,
  MemoryUnconfiguredView,
  MemoryUpdatesView,
} from './overview'
import {
  buildMemoryOverview,
  matchesMemoryFilter,
  memoryCategoryLabel,
  type MemoryCategoryKey,
  type MemoryCategoryFilter,
} from './overview-model'

export const name = 'no996-workbench-memory-client'
export const inject = ['slots', 'layout']

const PANEL_KEY = 'no996.workbench-memory'
const API_PREFIX = '/api/workbench-memory'

/* ------------------------------- transport ------------------------------- */

const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到当前空间的记忆服务，请确认官方 Host 仍在运行。',
  forbiddenMessage: '当前身份无权访问该记忆数据根。',
  notFoundMessage: '记忆插件路由未挂载（404）。',
})

function describeError(error: unknown): string {
  return describeWorkbenchError(error)
}

/* --------------------------------- labels -------------------------------- */

const SCOPE_LABEL: Record<string, string> = { personal: '个人', workspace: '工作区', project: '项目' }
const SCOPE_HINT: Record<string, string> = {
  personal: '仅属于本人，不默认跨项目提供',
  workspace: '当前工作区内共用',
  project: '需绑定项目 ID，仅该项目可用',
}
const PRIVACY_LABEL: Record<string, string> = { private: '私密', internal: '工作台内部', public: '可引用外发' }
const AUTHORITY_LABEL: Record<string, string> = {
  user_confirmed: '本人确认',
  user_authored: '本人编写',
  imported: '导入',
  ai_proposed: 'AI 提议',
  policy_auto: '策略自动',
}
const ATTRIBUTION_LABEL: Record<string, string> = { self: '本人', quoted: '引用', derived: '整理', other: '其他', ai: 'AI' }
const DOC_STATUS_LABEL: Record<string, string> = { active: '生效中', archived: '已归档' }
const PROPOSAL_KIND_LABEL: Record<string, string> = { new: '新建', update: '修改', conflict: '冲突' }
const PROPOSAL_STATUS_LABEL: Record<string, string> = { pending: '待确认', accepted: '已接受', rejected: '已拒绝' }
const OUTCOME_LABEL: Record<string, string> = { provided: '已提供', empty: '无匹配', disabled: '已关闭', degraded: '降级' }
const OUTCOME_TONE: Record<string, Tone> = { provided: 'ok', empty: 'neutral', disabled: 'muted', degraded: 'warn' }
const ENGINE_STATE_LABEL: Record<string, string> = { ready: '就绪', degraded: '降级' }
/* M2 native auto-memory labels. Stage names keep retrieved / assembled / carried strictly apart. */
const AUTO_STATUS_LABEL: Record<string, string> = {
  claimed: '已认领',
  assembled: '已组装',
  carried: '已实际携带',
  completed: '已完成',
  aborted: '已中止',
  failed: '失败',
  skipped: '已跳过',
  degraded: '降级',
}
const AUTO_STATUS_TONE: Record<string, Tone> = {
  claimed: 'neutral',
  assembled: 'accent',
  carried: 'ok',
  completed: 'ok',
  aborted: 'warn',
  failed: 'danger',
  skipped: 'muted',
  degraded: 'warn',
}
const AUTO_OUTCOME_LABEL: Record<string, string> = {
  assembled: '已组装',
  empty: '无命中',
  disabled: '已关闭',
  paused: '已暂停',
  skipped: '已跳过',
  degraded: '降级',
}
const AUTO_OUTCOME_TONE: Record<string, Tone> = {
  assembled: 'accent',
  empty: 'neutral',
  disabled: 'muted',
  paused: 'warn',
  skipped: 'muted',
  degraded: 'danger',
}
const AUTO_STAGE_LABEL: Record<string, string> = { retrieved: '检索命中', assembled: '已组装', carried: '已实际携带' }
const AUTO_STAGE_TONE: Record<string, Tone> = { retrieved: 'neutral', assembled: 'accent', carried: 'ok' }
const AUTO_KIND_LABEL: Record<string, string> = { memory: '记忆', knowledge: '知识库', note: '短摘记' }
const AUTO_AGGREGATE_LABEL: Record<string, string> = {
  not_requested: '未请求归集',
  not_available: '不可归集',
  aggregated: '已归集到知识库收集箱',
  duplicate: '已归集（幂等去重）',
  failed: '归集失败',
  skipped: '已跳过归集',
}
const AUTO_AGGREGATE_TONE: Record<string, Tone> = {
  not_requested: 'muted',
  not_available: 'warn',
  aggregated: 'ok',
  duplicate: 'ok',
  failed: 'danger',
  skipped: 'muted',
}
const AUTO_NOTE_STATE_LABEL: Record<string, string> = {
  active: '生效中',
  stale: '来源失效（陈旧）',
  needsReview: '待复核',
  expired: '已过期',
}
const AUTO_NOTE_STATE_TONE: Record<string, Tone> = { active: 'ok', stale: 'warn', needsReview: 'warn', expired: 'muted' }
const AUTO_REASON_LABEL: Record<string, string> = {
  paused: '已暂停（本次不用）',
  not_admitted: '本轮未纳入自动记忆（子代理/回放/未认领）',
  terminal: '本轮已结束，未生成成功摘记',
  runtime_context_required: '缺少原生运行上下文',
  marker_missing: '未在实际请求中观察到本轮标记',
  no_items: '没有可携带的条目',
  degraded: '引擎降级，本轮跳过',
  unknown_turn: '未找到本轮记录',
  session_mismatch: '会话不匹配',
  auto_aggregate_off: '全局归集开关关闭（默认关闭）',
  session_not_enabled: '本会话未开启归集',
  no_short_note: '本轮没有短摘记',
  no_knowledge_provider: '知识库不可用',
  duplicate: '已存在（幂等去重）',
  provider_error: '知识库归集错误',
  offer_failed: '知识库拒收归集',
  not_requested: '未请求',
  completed: '正常完成',
  aborted: '已中止',
  failed: '失败',
  skipped: '已跳过',
}
const ROOT_SOURCE_LABEL: Record<string, string> = {
  config: 'Host 配置注入 · config.dataRoot',
  'env:WORKBENCH_MEMORY_DATA_ROOT': '环境变量 · WORKBENCH_MEMORY_DATA_ROOT',
  'env:WORKBENCH_DATA_ROOT': '环境变量 · WORKBENCH_DATA_ROOT',
  settings: '插件设置 · 已持久化到 Host 设置文件',
}
const ROOT_ERROR_MESSAGE: Record<string, string> = {
  DATA_ROOT_UNCONFIGURED: '当前 Host 尚未配置记忆数据根。',
  DATA_ROOT_NOT_ABSOLUTE: '数据根必须是绝对路径（例如 D:\\workbench-data），已拒绝访问。',
  DATA_ROOT_UNSAFE: '数据根不能是磁盘根、用户主目录或 DSH_HOME 本身，已拒绝访问。',
  DATA_ROOT_INSIDE_MYBRAIN: '数据根不能位于 MyBrain 投影目录内，已拒绝访问。',
  DATA_ROOT_INSIDE_ENGINE: '数据根不能位于 workbench/memory-engine 内，已拒绝访问。',
  DATA_ROOT_INSIDE_KNOWLEDGE: '数据根不能位于知识库根（超级AI助理 / .no996 状态）内，已拒绝访问。',
  SETTINGS_DIR_NOT_ABSOLUTE: '插件设置目录必须是绝对路径。',
  SETTINGS_DIR_UNSAFE: '插件设置目录不能是磁盘根。',
  SETTINGS_READ_FAILED: '读取插件设置文件失败，请在 Host 侧检查权限。',
  SETTINGS_INVALID: '插件设置文件内容不合法，可通过下方重新填写数据根修复。',
  SERVICE_INIT_FAILED: '记忆服务初始化失败，请检查数据根与文件权限。',
}

/* --------------------------- main-panel intents -------------------------- */

type MemoryIntent =
  | { kind: 'provenance'; conversationId?: string | null; traceId?: string | null; turnKey?: string | null }
  | { kind: 'pending' }
  | { kind: 'setup' }

let pendingIntent: MemoryIntent | null = null
const intentListeners = new Set<(intent: MemoryIntent) => void>()

function publishIntent(intent: MemoryIntent): void {
  pendingIntent = intent
  for (const listener of [...intentListeners]) {
    try {
      listener(intent)
    } catch {
      // A stale listener must never break the session panel action.
    }
  }
}

function takePendingIntent(): MemoryIntent | null {
  const intent = pendingIntent
  pendingIntent = null
  return intent
}

/* Lightweight in-module signal so the composer toggle and the session
 * summary reflect a pause/aggregate write immediately; the Host remains the
 * single source of truth and both still re-read /auto/overview periodically. */
type AutoSignal = { sessionId?: string | null; paused?: boolean; aggregateEnabled?: boolean }
const autoSignalListeners = new Set<(signal: AutoSignal) => void>()

function publishAutoSignal(signal: AutoSignal): void {
  for (const listener of [...autoSignalListeners]) {
    try {
      listener(signal)
    } catch {
      // A stale listener must never break the toggle action.
    }
  }
}

function subscribeAutoSignal(listener: (signal: AutoSignal) => void): () => void {
  autoSignalListeners.add(listener)
  return () => {
    autoSignalListeners.delete(listener)
  }
}

async function fetchAutoOverview(sessionId?: string | null): Promise<any> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
  return api(`/auto/overview${query}`)
}

function autoReasonLabel(code?: string | null): string {
  if (!code) return '—'
  return AUTO_REASON_LABEL[code] ?? code
}

function AutoReasonCode({ code }: { code?: string | null }) {
  if (!code) return null
  const known = Object.prototype.hasOwnProperty.call(AUTO_REASON_LABEL, code)
  return (
    <>
      {known ? AUTO_REASON_LABEL[code] : code}
      {known ? <code className="nwm-auto-code"> {code}</code> : null}
    </>
  )
}

function autoTurnTimestamp(turn: any): string {
  return String(turn?.claimedAt ?? turn?.createdAt ?? '')
}

function latestAutoTurn(turns: any): any | null {
  const list = Array.isArray(turns) ? turns.filter((turn) => turn && typeof turn === 'object') : []
  if (list.length === 0) return null
  return [...list].sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))[0]
}

/**
 * Real per-stage counts for one native turn. `retrieved` counts unique
 * candidates that reached retrieval; `assembled` is assembled OR carried;
 * `carried` only items the engine observed inside the real request; and
 * `referenced` only explicit answer citations. Never promotes assembled→carried.
 */
function autoStageCounts(turn: any): { retrieved: number; assembled: number; carried: number; referenced: number } {
  const items: any[] = Array.isArray(turn?.items) ? turn.items.filter((item: any) => item && typeof item === 'object') : []
  let retrieved = items.length
  if (Array.isArray(turn?.retrieved)) {
    const keys = new Set<string>()
    for (const item of [...turn.retrieved, ...items]) {
      if (!item || typeof item !== 'object') continue
      keys.add(`${item.kind ?? ''}:${item.sourceKey ?? item.rel ?? item.id ?? ''}`)
    }
    retrieved = Math.max(items.length, keys.size)
  }
  const assembled = items.filter((item) => item.stage === 'assembled' || item.stage === 'carried').length
  const carried = items.filter((item) => item.stage === 'carried').length
  const referencedArray = Array.isArray(turn?.referenced) ? turn.referenced.length : 0
  const referencedFlags = items.filter((item) => item.referenced === true).length
  return { retrieved, assembled, carried, referenced: Math.max(referencedArray, referencedFlags) }
}

function receiptAttachments(receipt: any): any[] {
  return Array.isArray(receipt?.attachments) ? receipt.attachments.filter((item: any) => item && typeof item === 'object') : []
}

/** A "delivered" receipt without a real attachment reference is never a delivery. */
function receiptEffectiveStatus(receipt: any): 'delivered' | 'failed' {
  if (receipt?.status === 'delivered' && receiptAttachments(receipt).length > 0) return 'delivered'
  return 'failed'
}

function receiptFailureText(receipt: any): string | null {
  if (receipt?.failureReason) return String(receipt.failureReason)
  if (receipt?.status === 'delivered' && receiptAttachments(receipt).length === 0) {
    return '成功回执缺少真实附件引用，不算交付'
  }
  if (receipt?.status === 'failed') return '工具未返回可交付结果（未提供失败原因）'
  return null
}

/** Knowledge sources needing review: prefer Host-provided records, also surface flagged knowledge items. */
function collectReviewSources(overview: any): any[] {
  const found: any[] = []
  const seen = new Set<string>()
  const add = (source: any, fallbackState?: string) => {
    if (!source || typeof source !== 'object') return
    const key = `${source.id ?? ''}:${source.rel ?? ''}:${source.sourceKey ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    found.push({
      sourceKey: source.sourceKey ?? null,
      id: source.id ?? null,
      rel: source.rel ?? source.sourceKey ?? null,
      title: source.title || source.rel || source.id || '未命名知识源',
      state: typeof source.state === 'string' ? source.state : fallbackState,
      stale: source.stale === true,
      needsReview: source.needsReview === true,
      reason: source.reason ?? null,
    })
  }
  const sourceRecords: any[] = Array.isArray(overview?.sources)
    ? overview.sources
    : overview?.sources && typeof overview.sources === 'object'
      ? Object.values(overview.sources)
      : []
  if (sourceRecords.length > 0) {
    for (const source of sourceRecords) {
      if (!source || typeof source !== 'object') continue
      const state = typeof source.state === 'string' ? source.state : ''
      const flagged =
        source.needsReview === true ||
        source.stale === true ||
        source.available === false ||
        ['stale', 'missing', 'unavailable', 'needsReview', 'invalid'].includes(state)
      if (flagged) add(source)
    }
  }
  const turns: any[] = Array.isArray(overview?.turns) ? overview.turns : []
  for (const turn of turns) {
    for (const list of [turn?.items, turn?.retrieved]) {
      if (!Array.isArray(list)) continue
      for (const item of list) {
        if (!item || item.kind !== 'knowledge') continue
        if (item.stale !== true && item.needsReview !== true) continue
        add(item, item.stale === true ? 'stale' : 'needsReview')
      }
    }
  }
  return found
}

function reviewSourceBadge(source: any): string {
  if (source.state === 'missing') return '来源缺失'
  if (source.state === 'unavailable') return '来源不可用'
  if (source.state === 'stale' || source.stale === true) return '来源已失效'
  if (source.state === 'needsReview' || source.needsReview === true) return '待复核'
  return '待复核'
}

function isBindableSessionId(value: unknown): value is string {
  // Mirrors the backend MEMORY_CONVERSATION_ID contract: official session-* IDs
  // and UUIDs are both bindable; leading char alphanumeric, then . _ : - allowed.
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value)
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function formatChars(count: number, total: number): string {
  return `${count} / ${total} 字符`
}

function describeScope(scope: any): string {
  return (
    [
      scope?.personaId ? `persona=${scope.personaId}` : null,
      scope?.productId ? `product=${scope.productId}` : null,
      scope?.channel ? `channel=${scope.channel}` : null,
      scope?.projectId ? `project=${scope.projectId}` : null,
    ]
      .filter(Boolean)
      .join(' · ') || '通用（未绑定任何范围）'
  )
}

function truncate(text: string, max: number): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}

/* --------------------------------- icons --------------------------------- */

function MemoryGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="3.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" />
    </svg>
  )
}

/* ------------------------------- components ------------------------------ */

type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger' | 'muted'

function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const sharedTone = tone === 'muted' ? 'neutral' : tone
  const toneClass = sharedTone === 'neutral' ? '' : `wb-chip--${sharedTone}`
  return <span className={`wb-chip nwm-badge ${toneClass} ${tone === 'muted' ? 'nwm-badge--muted' : ''}`.trim()}>{children}</span>
}

function EmptyBlock({
  title,
  hint,
  action,
  icon,
}: {
  title: string
  hint?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <EmptyState
      icon={icon ?? <IconDatabaseOutlineRegular size={20} />}
      title={title}
      hint={hint}
      action={action}
    />
  )
}

/* ------------------------- native auto memory views ---------------------- */

function AutoStageChain({ turn }: { turn: any }) {
  const counts = autoStageCounts(turn)
  const steps: Array<{ key: 'retrieved' | 'assembled' | 'carried' | 'referenced'; label: string }> = [
    { key: 'retrieved', label: '检索命中' },
    { key: 'assembled', label: '已组装' },
    { key: 'carried', label: '已实际携带' },
    { key: 'referenced', label: '回答引用' },
  ]
  return (
    <div
      className="nwm-auto-chain"
      data-nwm-auto-chain=""
      role="group"
      aria-label={`本轮阶段证据：检索命中 ${counts.retrieved}，已组装 ${counts.assembled}，已实际携带 ${counts.carried}，回答引用 ${counts.referenced}`}
    >
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          {index > 0 ? (
            <span className="nwm-auto-chain__arrow" aria-hidden="true">
              →
            </span>
          ) : null}
          <span className={`nwm-auto-chain__step nwm-auto-chain__step--${step.key}`} data-nwm-stage={step.key}>
            {step.label} <b data-nwm-count={step.key}>{counts[step.key]}</b>
          </span>
        </Fragment>
      ))}
    </div>
  )
}

function AutoTurnItems({ turn, emptyHint }: { turn: any; emptyHint: string }) {
  const items: any[] = Array.isArray(turn?.items) ? turn.items.filter((item: any) => item && typeof item === 'object') : []
  if (items.length === 0) return <p className="nwm-auto-empty-line">{emptyHint}</p>
  return (
    <ul className="nwm-auto-items" data-nwm-auto-items="">
      {items.map((item: any, index: number) => {
        const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0
        return (
          <li
            key={`${item.kind ?? 'item'}:${item.id ?? index}:${index}`}
            className="nwm-auto-item"
            data-nwm-auto-item={item.kind ?? 'unknown'}
            data-nwm-item-id={item.id ?? ''}
            data-nwm-item-stage={item.stage ?? ''}
          >
            <div className="nwm-auto-item__head">
              <Badge tone={AUTO_STAGE_TONE[item.stage] ?? 'neutral'}>
                <span data-nwm-item-stage-label="">{AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? '—'}</span>
              </Badge>
              <span className="nwm-auto-item__title">{item.title || item.id || '未命名条目'}</span>
            </div>
            <div className="nwm-auto-item__meta">
              <span>{AUTO_KIND_LABEL[item.kind] ?? item.kind ?? '条目'}</span>
              <span data-nwm-item-chars={chars}>{chars} 字符</span>
              {item.stale === true ? <Badge tone="warn">来源已失效</Badge> : null}
              {item.needsReview === true ? <Badge tone="warn">待复核</Badge> : null}
              {item.referenced === true ? <Badge tone="ok">回答已引用</Badge> : null}
            </div>
            {item.rel ? <code className="nwm-auto-item__id">{item.rel}</code> : null}
          </li>
        )
      })}
    </ul>
  )
}

function AutoOutcomeNote({ turn }: { turn: any }) {
  const outcome = turn?.recallOutcome
  if (outcome === 'paused') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--warn" data-nwm-reason="outcome" data-nwm-outcome-reason="paused">
        本轮已暂停（本次不用）：未召回、未生成摘记、未归集。
      </div>
    )
  }
  if (outcome === 'skipped') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="skipped">
        本轮已跳过自动记忆：未纳入子代理/回放/未认领等不适用轮次。
      </div>
    )
  }
  if (outcome === 'disabled') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="disabled">
        本轮自动召回已关闭（长期设置 autoRecall=false）。
      </div>
    )
  }
  if (outcome === 'degraded') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--danger" role="status" data-nwm-reason="outcome" data-nwm-outcome-reason="degraded">
        本轮自动记忆降级：未阻断正常对话，本轮没有携带记忆；请查看结束原因或稍后重试下一轮。
      </div>
    )
  }
  if (outcome === 'empty') {
    return (
      <div className="nwm-auto-reason nwm-auto-reason--muted" data-nwm-reason="outcome" data-nwm-outcome-reason="empty">
        本轮检索无命中，未组装也未携带任何条目。
      </div>
    )
  }
  return null
}

function AutoAggregateLine({ aggregate, compact = true }: { aggregate: any; compact?: boolean }) {
  if (!aggregate || typeof aggregate !== 'object') {
    return <span className="nwm-auto-muted">尚无归集记录</span>
  }
  const state = String(aggregate.state ?? 'not_requested')
  return (
    <span className="nwm-auto-aggregate">
      <Badge tone={AUTO_AGGREGATE_TONE[state] ?? 'neutral'}>
        <span data-nwm-aggregate-state={state}>{AUTO_AGGREGATE_LABEL[state] ?? state}</span>
      </Badge>
      {aggregate.reason ? (
        <span className="nwm-auto-muted" data-nwm-aggregate-reason={aggregate.reason}>
          {' '}
          原因：<AutoReasonCode code={aggregate.reason} />
        </span>
      ) : null}
      {!compact && aggregate.rel ? (
        <code className="nwm-auto-item__id" data-nwm-aggregate-rel={aggregate.rel}>
          {aggregate.rel}
        </code>
      ) : null}
    </span>
  )
}

interface EditorState {
  mode: 'create' | 'edit'
  id?: string
  expectedRevision?: number
  expectedHash?: string
  type: string
  title: string
  body: string
  scope: 'personal' | 'workspace' | 'project'
  projectId: string
  privacy: 'private' | 'internal' | 'public'
  tags: string
  revisionNote: string
}

type Tab = 'memories' | 'proposals' | 'traces'

interface AutoSettingsForm {
  autoRecall: boolean
  shortNotes: boolean
  autoAggregate: boolean
  retentionDays: string
}

function autoFormFromSettings(settings: any, fallback?: AutoSettingsForm | null): AutoSettingsForm {
  const base: AutoSettingsForm = fallback ?? { autoRecall: true, shortNotes: true, autoAggregate: false, retentionDays: '7' }
  if (!settings || typeof settings !== 'object') return { ...base }
  const days = Number(settings.retentionDays)
  return {
    autoRecall: typeof settings.autoRecall === 'boolean' ? settings.autoRecall : base.autoRecall,
    shortNotes: typeof settings.shortNotes === 'boolean' ? settings.shortNotes : base.shortNotes,
    autoAggregate: typeof settings.autoAggregate === 'boolean' ? settings.autoAggregate : base.autoAggregate,
    retentionDays: Number.isInteger(days) && days >= 1 && days <= 365 ? String(days) : base.retentionDays,
  }
}

function SetupView({
  meta,
  busy = false,
  locked = false,
  error = null,
  onSave,
  onCancel,
}: {
  meta: any | null
  busy?: boolean
  locked?: boolean
  error?: string | null
  onSave?: (dataRoot: string) => void
  onCancel?: () => void
}) {
  const [value, setValue] = useState<string>(typeof meta?.dataRoot === 'string' ? meta.dataRoot : '')
  const storeUnavailable = meta?.settingsStoreAvailable === false || Boolean(meta?.settingsStoreError)
  const rootErrorCode = typeof meta?.rootError === 'string' ? meta.rootError : null
  const disabled = busy || storeUnavailable || locked

  return (
    <section className="wb-surface nwm-setup" data-nwm-setup="" data-nwm-root-locked={locked ? '' : undefined}>
      <div className="wb-header nwm-setup__head">
        <div className="wb-header__row">
          <div className="wb-header__left">
            <p className="nwm-eyebrow">数据根设置</p>
            <h2 className="wb-header__title">{locked ? '记忆数据根由 Host 锁定' : meta?.configured ? '更改记忆数据根' : '连接记忆数据根'}</h2>
          </div>
          {onCancel ? (
            <div className="wb-header__actions">
              <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
                取消
              </Button>
            </div>
          ) : null}
        </div>
        <div className="wb-header__rule" />
      </div>

      {locked ? (
        <>
          <p className="nwm-setup__text">
            当前数据根由 Host 配置行或环境变量指定，插件面板只读展示来源与原因，不能在这里修改；请调整启动参数或环境变量后重启当前空间 Host。
          </p>
          <dl className="nwm-kv nwm-kv--compact">
            <div>
              <dt>来源</dt>
              <dd>{ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'}</dd>
            </div>
            <div>
              <dt>状态</dt>
              <dd>{meta?.configured ? '已连接（只读展示）' : '未连接'}</dd>
            </div>
            {rootErrorCode && rootErrorCode !== 'DATA_ROOT_UNCONFIGURED' ? (
              <div className="nwm-kv__wide">
                <dt>原因</dt>
                <dd>{ROOT_ERROR_MESSAGE[rootErrorCode] ?? '数据根校验未通过，请检查 Host 配置。'}</dd>
              </div>
            ) : null}
          </dl>
        </>
      ) : (
        <>
          <p className="nwm-setup__text">
            填写当前空间的记忆数据根绝对路径。保存后由 Host 校验并持久化到插件设置文件（<code>no996-workbench-memory.json</code>），随后重建 MyBrain 与
            No996 Memory Engine 连接；不会复制或删除已有数据。
          </p>
          {storeUnavailable ? (
            <Banner tone="error" role="alert" data-nwm-store-unavailable="">
              Host 未提供设置存储目录：需要显式 <code>DSH_HOME</code>（写入其下 <code>plugin-data/</code>）或 <code>NO996_MEMORY_SETTINGS_DIR</code>。
              当前无法从界面持久化数据根，请由启动器注入环境变量或配置 Host 配置行。
            </Banner>
          ) : null}
          {rootErrorCode && rootErrorCode !== 'DATA_ROOT_UNCONFIGURED' ? (
            <Banner tone="error" role="alert" data-nwm-root-error={rootErrorCode}>
              当前数据根不可用：{ROOT_ERROR_MESSAGE[rootErrorCode] ?? '校验未通过。'}
            </Banner>
          ) : null}
          <form
            className="nwm-form nwm-setup__form"
            onSubmit={(event) => {
              event.preventDefault()
              if (disabled) return
              const next = value.trim()
              if (!next) return
              onSave?.(next)
            }}
          >
            <label className="nwm-field nwm-field--wide">
              <span>数据根绝对路径 *</span>
              <input
                data-nwm-field="data-root"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="例如 D:\workbench\space-data"
                spellCheck={false}
                autoComplete="off"
                disabled={disabled}
              />
            </label>
            <div className="nwm-form__actions">
              <span className="nwm-muted">
                校验通过后写入 Host 设置并立即重新连接；相对路径、磁盘根、HOME / DSH_HOME、MyBrain、workbench/memory-engine 与知识库目录会被拒绝。
              </span>
              <Button
                type="submit"
                variant="primary"
                size="md"
                data-nwm-action="save-config"
                disabled={disabled || value.trim().length === 0}
              >
                {busy ? '保存并连接中…' : '保存并连接'}
              </Button>
            </div>
          </form>
        </>
      )}

      {error ? (
        <Banner tone="error" role="alert" data-nwm-config-error="">
          {error}
        </Banner>
      ) : null}
    </section>
  )
}

function MemoryPanel() {
  const [meta, setMeta] = useState<any | null>(null)
  const [metaError, setMetaError] = useState<string | null>(null)
  const [brainStatus, setBrainStatus] = useState<any | null>(null)
  const [overview, setOverview] = useState<any | null>(null)
  const [snapshot, setSnapshot] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [dataVersion, setDataVersion] = useState(0)

  const [tab, setTab] = useState<Tab>('memories')
  const [view, setView] = useState<'overview' | 'workspace' | 'updates' | 'settings'>('overview')
  const [query, setQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | 'workspace' | 'project'>('all')
  const [statusFilter, setStatusFilter] = useState<'active' | 'archived' | 'all'>('active')
  const [categoryFilter, setCategoryFilter] = useState<MemoryCategoryFilter>('all')
  const [searchResult, setSearchResult] = useState<any | null>(null)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<any | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  const [editor, setEditor] = useState<EditorState | null>(null)
  const [editorError, setEditorError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [reviewBusy, setReviewBusy] = useState<string | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [conflictId, setConflictId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [traceData, setTraceData] = useState<{ traces: any[]; total: number } | null>(null)
  const [traceLoading, setTraceLoading] = useState(false)
  const [traceError, setTraceError] = useState<string | null>(null)

  const [bindingConvId, setBindingConvId] = useState('')
  const [bindingResult, setBindingResult] = useState<any | null>(null)
  const [bindingError, setBindingError] = useState<string | null>(null)
  const [bindingLoading, setBindingLoading] = useState(false)

  const [configBusy, setConfigBusy] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)
  const [showSetup, setShowSetup] = useState(false)
  const [intentTraceId, setIntentTraceId] = useState<string | null>(null)
  const [intentTurnKey, setIntentTurnKey] = useState<string | null>(null)
  const [intentTick, setIntentTick] = useState(0)
  const [autoOverview, setAutoOverview] = useState<any | null>(null)
  const [autoLoading, setAutoLoading] = useState(false)
  const [autoError, setAutoError] = useState<string | null>(null)
  const [autoForm, setAutoForm] = useState<AutoSettingsForm | null>(null)
  const [autoSaveBusy, setAutoSaveBusy] = useState(false)
  const [autoSaveError, setAutoSaveError] = useState<string | null>(null)
  const [autoNotice, setAutoNotice] = useState<string | null>(null)
  const [isWide, setIsWide] = useState<boolean>(() =>
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : window.matchMedia('(min-width: 900px)').matches,
  )

  const panelRef = useRef<HTMLDivElement>(null)
  const dataGenRef = useRef(0)
  const autoReqRef = useRef(0)
  const autoFormDirtyRef = useRef(false)
  const aliveRef = useRef(true)
  const returnFocusRef = useRef<string | null>(null)
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  // Wide panels auto-select the first item so the detail column never sits
  // empty; narrow panels stay list-first and only open detail on click.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(min-width: 900px)')
    const update = () => setIsWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const refreshData = useCallback(async (silent = false, generation?: number) => {
    const gen = generation ?? dataGenRef.current
    if (silent) setRefreshing(true)
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api('/brain/status'),
        api('/engine/overview'),
        api('/brain/snapshot', { method: 'POST', body: {} }),
      ])
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setBrainStatus(status)
      setOverview(engineOverview)
      setSnapshot(snap)
      setLoadError(null)
      setDataVersion((value) => value + 1)
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc: any) => doc.id === current)) return current
        return null
      })
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setLoadError(describeError(error))
    } finally {
      if (aliveRef.current && gen === dataGenRef.current && silent) setRefreshing(false)
    }
  }, [])

  const boot = useCallback(async () => {
    const gen = ++dataGenRef.current
    setLoading(true)
    setMetaError(null)
    setLoadError(null)
    try {
      const info = await api('/meta')
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setMeta(info)
      if (!info.configured) {
        setBrainStatus(null)
        setOverview(null)
        setSnapshot(null)
        setTraceData(null)
        setAutoOverview(null)
        setAutoError(null)
        setAutoForm(null)
        autoFormDirtyRef.current = false
        return
      }
      await refreshData(false, gen)
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setMetaError(describeError(error))
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setLoading(false)
    }
  }, [refreshData])

  useEffect(() => {
    void boot()
  }, [boot])

  const submitConfig = useCallback(
    async (rawRoot: string) => {
      setConfigError(null)
      if (!rawRoot) {
        setConfigError('请填写数据根绝对路径。')
        return
      }
      setConfigBusy(true)
      try {
        // Host validates, persists and rebinds; no local optimistic "connected" state.
        await api('/config', { method: 'POST', body: { dataRoot: rawRoot } })
        if (!aliveRef.current) return
        dataGenRef.current += 1
        setConfigError(null)
        setShowSetup(false)
        setSelectedId(null)
        setHistory(null)
        setHistoryError(null)
        setSearchResult(null)
        setSearchError(null)
        setTraceData(null)
        setAutoOverview(null)
        setAutoError(null)
        setAutoForm(null)
        autoFormDirtyRef.current = false
        setAutoSaveError(null)
        setAutoNotice(null)
        setBindingResult(null)
        setBindingError(null)
        setNotice('数据根已保存，正在重新读取 MyBrain 与 Memory Engine 状态…')
        await boot()
      } catch (error) {
        if (aliveRef.current) setConfigError(describeError(error))
      } finally {
        if (aliveRef.current) setConfigBusy(false)
      }
    },
    [boot],
  )

  // Module-level intents from the session-panel summary select the matching
  // main-panel area; when the panel mounts later it consumes the pending one.
  useEffect(() => {
    const applyIntent = (intent: MemoryIntent) => {
      takePendingIntent()
      if (intent.kind === 'pending') {
        setTab('proposals')
        setView('workspace')
        setShowSetup(false)
        setNotice(null)
        setIntentTick((value) => value + 1)
      } else if (intent.kind === 'provenance') {
        setTab('traces')
        setView('workspace')
        setShowSetup(false)
        setNotice(null)
        setIntentTraceId(intent.traceId ?? null)
        setIntentTurnKey(intent.turnKey ?? null)
        setIntentTick((value) => value + 1)
      } else if (intent.kind === 'setup') {
        setConfigError(null)
        setShowSetup(true)
        setView('settings')
      }
    }
    intentListeners.add(applyIntent)
    const first = takePendingIntent()
    if (first) applyIntent(first)
    return () => {
      intentListeners.delete(applyIntent)
    }
  }, [])

  useEffect(() => {
    if (intentTick === 0 || !meta?.configured) return
    void refreshData(true)
  }, [intentTick, meta?.configured, refreshData])

  useEffect(() => {
    if (tab !== 'traces' || (!intentTraceId && !intentTurnKey)) return
    const timer = setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const nodes = root.querySelectorAll('[data-auto-turn-key], [data-trace-id]')
      for (const node of Array.from(nodes)) {
        const matchTurn = intentTurnKey !== null && node.getAttribute('data-auto-turn-key') === intentTurnKey
        const matchTrace = intentTraceId !== null && node.getAttribute('data-trace-id') === intentTraceId
        if (matchTurn || matchTrace) {
          try {
            node.scrollIntoView({ block: 'nearest' })
          } catch {
            // Scrolling is best-effort; the highlighted row stays visible in the list.
          }
          break
        }
      }
    }, 60)
    return () => clearTimeout(timer)
  }, [tab, intentTraceId, intentTurnKey, traceData, autoOverview])

  /* ------------------------------- search ------------------------------- */

  useEffect(() => {
    if (!meta?.configured) return
    const q = query.trim()
    if (!q) {
      setSearchResult(null)
      setSearchError(null)
      setSearching(false)
      return
    }
    let cancelled = false
    const gen = dataGenRef.current
    setSearching(true)
    setSearchError(null)
    const timer = setTimeout(async () => {
      try {
        const filters: Record<string, unknown> = { status: statusFilter }
        if (scopeFilter !== 'all') filters.scope = scopeFilter
        const result = await api('/brain/search', {
          method: 'POST',
          body: { query: q, mode: 'current', limit: 50, filters },
        })
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearchResult(result)
      } catch (error) {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) {
          setSearchResult(null)
          setSearchError(describeError(error))
        }
      } finally {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearching(false)
      }
    }, 260)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, scopeFilter, statusFilter, meta?.configured, dataVersion])

  /* ------------------------------- derived ------------------------------ */

  const templates: any[] = Array.isArray(snapshot?.templates) ? snapshot.templates : []
  const templateName = useCallback(
    (key: string) => templates.find((item) => item.key === key)?.name ?? key,
    [templates],
  )

  const documents: any[] = useMemo(() => {
    const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : []
    list.sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
    return list
  }, [snapshot])

  const filteredDocuments = useMemo(
    () =>
      documents.filter(
        (doc) =>
          (scopeFilter === 'all' || doc.scope === scopeFilter) &&
          (statusFilter === 'all' || doc.status === statusFilter) &&
          matchesMemoryFilter(doc, categoryFilter),
      ),
    [documents, scopeFilter, statusFilter, categoryFilter],
  )

  const hasQuery = query.trim().length > 0
  const listItems: any[] = useMemo(() => {
    if (hasQuery) {
      const items = Array.isArray(searchResult?.items) ? searchResult.items : []
      return items
        .filter((item: any) => item?.document && matchesMemoryFilter(item.document, categoryFilter))
        .map((item: any) => ({
          doc: item.document,
          snippet: item.snippet,
          matchedIn: item.matchedIn,
          score: item.score,
        }))
    }
    return filteredDocuments.map((doc) => ({
      doc,
      snippet: truncate(doc.body, 96),
      matchedIn: null,
      score: null,
    }))
  }, [hasQuery, searchResult, filteredDocuments, categoryFilter])

  const overviewModel = useMemo(() => buildMemoryOverview(snapshot), [snapshot])

  const selectedDoc = useMemo(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId)
      if (hit) return hit
      const listed = listItems.find((item: any) => item?.doc?.id === selectedId)
      if (listed?.doc) return listed.doc
    }
    if (!isWide) return null
    return listItems[0]?.doc ?? null
  }, [documents, selectedId, listItems, isWide])

  const proposals: any[] = Array.isArray(snapshot?.proposals) ? snapshot.proposals : []
  const pendingProposals = useMemo(() => proposals.filter((p) => p.status === 'pending'), [proposals])
  const reviewedProposals = useMemo(
    () =>
      proposals
        .filter((p) => p.status !== 'pending')
        .sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? '').localeCompare(String(a.reviewedAt ?? a.updatedAt ?? '')))
        .slice(0, 8),
    [proposals],
  )

  /* ------------------------------- actions ------------------------------ */

  const selectDoc = useCallback((id: string) => {
    setSelectedId(id)
    setHistory(null)
    setHistoryError(null)
    setEditor(null)
    setEditorError(null)
  }, [])

  const openHistory = useCallback(async (docId: string) => {
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const result = await api('/brain/history', { method: 'POST', body: { id: docId } })
      if (aliveRef.current) setHistory(result)
    } catch (error) {
      if (aliveRef.current) {
        setHistory(null)
        setHistoryError(describeError(error))
      }
    } finally {
      if (aliveRef.current) setHistoryLoading(false)
    }
  }, [])

  const startCreate = useCallback(() => {
    const fallback = templates.some((t) => t.key === 'preference') ? 'preference' : templates[0]?.key ?? 'blank'
    setEditor({
      mode: 'create',
      type: fallback,
      title: '',
      body: '',
      scope: 'personal',
      projectId: '',
      privacy: 'internal',
      tags: '',
      revisionNote: '',
    })
    setEditorError(null)
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('active')
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    setTab('memories')
    setView('workspace')
  }, [templates])

  const startEdit = useCallback((doc: any) => {
    setEditor({
      mode: 'edit',
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      type: doc.type,
      title: doc.title ?? '',
      body: doc.body ?? '',
      scope: doc.scope,
      projectId: doc.projectId ?? '',
      privacy: doc.privacy,
      tags: Array.isArray(doc.tags) ? doc.tags.join(', ') : '',
      revisionNote: '',
    })
    setEditorError(null)
  }, [])

  const saveEditor = useCallback(async () => {
    if (!editor) return
    const title = editor.title.trim()
    if (!title) {
      setEditorError('请填写标题。')
      return
    }
    if (editor.scope === 'project' && !editor.projectId.trim()) {
      setEditorError('项目范围必须填写项目 ID（projectId）。')
      return
    }
    const payload: Record<string, unknown> = {
      title,
      body: editor.body,
      scope: editor.scope,
      projectId: editor.scope === 'project' ? editor.projectId.trim() : null,
      privacy: editor.privacy,
      tags: editor.tags
        .split(/[,，\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      revisionNote: editor.revisionNote.trim(),
    }
    if (editor.mode === 'create') {
      payload.type = editor.type
    } else {
      payload.id = editor.id
      payload.expectedRevision = editor.expectedRevision
      payload.expectedHash = editor.expectedHash
    }
    setSaving(true)
    setEditorError(null)
    try {
      const result = await api('/brain/document/save', { method: 'POST', body: payload })
      if (!aliveRef.current) return
      const doc = result?.document
      setEditor(null)
      setNotice(
        result?.changed
          ? result?.created
            ? `已新建记忆「${doc?.title ?? title}」V${doc?.revision ?? 1}`
            : `已保存「${doc?.title ?? title}」为 V${doc?.revision ?? '?'}`
          : '内容没有变化，未生成新版本。',
      )
      if (doc?.id) setSelectedId(doc.id)
      setHistory(null)
      await refreshData(true)
    } catch (error) {
      if (aliveRef.current) setEditorError(describeError(error))
    } finally {
      if (aliveRef.current) setSaving(false)
    }
  }, [editor, refreshData])

  const reviewProposal = useCallback(
    async (proposal: any, decision: 'accept' | 'reject', resolution?: 'keep_both' | 'overwrite') => {
      setReviewBusy(`${decision}:${proposal.id}`)
      setReviewError(null)
      setNotice(null)
      try {
        const body: Record<string, unknown> = { proposalId: proposal.id, decision }
        if (resolution) body.resolution = resolution
        const result = await api('/brain/proposal/review', { method: 'POST', body })
        if (!aliveRef.current) return
        if (result?.outcome === 'conflict') {
          setConflictId(proposal.id)
          setNotice('目标记忆已有新版本：请选择“保留双方（另存新记忆）”或“覆盖当前目标”。')
        } else if (result?.outcome === 'accepted') {
          setConflictId(null)
          setNotice(`已接受提案，写入正式记忆「${result.document?.title ?? proposal.proposed?.title ?? ''}」V${result.document?.revision ?? '?'}。`)
        } else if (result?.outcome === 'rejected') {
          setConflictId(null)
          setNotice('已拒绝该提案，正式记忆未被修改。')
        } else {
          setConflictId(null)
          setNotice('提案已处理。')
        }
        await refreshData(true)
      } catch (error) {
        if (aliveRef.current) setReviewError(describeError(error))
      } finally {
        if (aliveRef.current) setReviewBusy(null)
      }
    },
    [refreshData],
  )

  const loadTraces = useCallback(async () => {
    const gen = dataGenRef.current
    setTraceLoading(true)
    setTraceError(null)
    try {
      const result = await api('/engine/traces', { method: 'POST', body: { limit: 30 } })
      if (!aliveRef.current || gen !== dataGenRef.current) return
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) })
    } catch (error) {
      if (aliveRef.current && gen === dataGenRef.current) {
        setTraceError(describeError(error))
        setTraceData(null)
      }
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setTraceLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab === 'traces' && meta?.configured) void loadTraces()
  }, [tab, meta?.configured, loadTraces, intentTick])

  const loadAutoOverview = useCallback(async (initial = false) => {
    const req = ++autoReqRef.current
    if (initial) setAutoLoading(true)
    try {
      // Main panel has no session binding: no sessionId asks the Host for the
      // global recent native turns / notes / receipts view.
      const result = await fetchAutoOverview()
      if (!aliveRef.current || req !== autoReqRef.current) return
      setAutoOverview(result ?? null)
      setAutoError(null)
      if (result && typeof result === 'object' && !autoFormDirtyRef.current) {
        setAutoForm((current) => autoFormFromSettings(result.settings, current))
      }
    } catch (error) {
      if (aliveRef.current && req === autoReqRef.current) setAutoError(describeError(error))
    } finally {
      if (aliveRef.current && req === autoReqRef.current) setAutoLoading(false)
    }
  }, [])

  // Native auto-memory status + evidence for the main panel: 2s while visible,
  // 10s (every fifth tick) while hidden; fully cleared on unmount. Polled on
  // every tab so the engine status card never relies on the legacy heartbeat.
  useEffect(() => {
    if (!meta?.configured) return
    autoFormDirtyRef.current = false
    let ticks = 0
    let inFlight = false
    const run = async () => {
      if (inFlight) return
      inFlight = true
      try {
        await loadAutoOverview(false)
      } finally {
        inFlight = false
      }
    }
    void loadAutoOverview(true)
    const timer = setInterval(() => {
      ticks += 1
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && ticks % 5 !== 0) return
      void run()
    }, 2_000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ticks = 0
        void run()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      autoReqRef.current += 1
    }
  }, [tab, meta?.configured, loadAutoOverview])

  const saveAutoSettings = useCallback(async () => {
    if (!autoForm || autoSaveBusy) return
    const days = Number(autoForm.retentionDays)
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setAutoSaveError('保留天数必须是 1–365 的整数。')
      return
    }
    setAutoSaveBusy(true)
    setAutoSaveError(null)
    setAutoNotice(null)
    try {
      const body: Record<string, unknown> = {
        autoRecall: autoForm.autoRecall,
        shortNotes: autoForm.shortNotes,
        autoAggregate: autoForm.autoAggregate,
        retentionDays: days,
      }
      const revision = autoOverview?.settings?.revision
      if (typeof revision === 'number') body.expectedRevision = revision
      const result = await api('/auto/settings', { method: 'POST', body })
      if (!aliveRef.current) return
      const saved = result?.settings
      if (saved) {
        setAutoOverview((prev) => (prev ? { ...prev, settings: saved } : prev))
        autoFormDirtyRef.current = false
        setAutoForm((current) => autoFormFromSettings(saved, current))
      }
      setAutoNotice('自动记忆设置已保存。')
      await loadAutoOverview(false)
    } catch (error) {
      if (aliveRef.current) setAutoSaveError(describeError(error))
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false)
    }
  }, [autoForm, autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview])

  const lookupBinding = useCallback(async () => {
    const conversationId = bindingConvId.trim()
    if (!conversationId) {
      setBindingError('请输入会话 ID。')
      setBindingResult(null)
      return
    }
    setBindingLoading(true)
    setBindingError(null)
    setBindingResult(null)
    try {
      const result = await api('/engine/binding/get', { method: 'POST', body: { conversationId } })
      if (aliveRef.current) setBindingResult(result?.binding ?? null)
    } catch (error) {
      if (aliveRef.current) setBindingError(describeError(error))
    } finally {
      if (aliveRef.current) setBindingLoading(false)
    }
  }, [bindingConvId])

  const manualRefresh = useCallback(async () => {
    if (!meta?.configured) {
      await boot()
      return
    }
    setNotice(null)
    await refreshData(true)
    if (tab === 'traces') await Promise.all([loadTraces(), loadAutoOverview(true)])
  }, [meta?.configured, boot, refreshData, tab, loadTraces, loadAutoOverview])

  /* -------------------------------- render ------------------------------- */

  const configured = Boolean(meta?.configured)
  const overviewFrame = loading || Boolean(metaError) || !configured || (Boolean(loadError) && !snapshot) || view === 'overview' || view === 'updates'
  const autoSettings = autoOverview?.settings
  const autoTurns: any[] = Array.isArray(autoOverview?.turns)
    ? [...autoOverview.turns].filter((turn: any) => turn && typeof turn === 'object').sort((a: any, b: any) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))
    : []
  const autoPaused = autoOverview?.paused === true
  const autoNativeOnline = autoOverview ? autoOverview.native === true && autoOverview.nativeTurnInjection === true : false
  const autoKnowledgeAvailable = autoOverview?.knowledgeAvailable === true
  const autoStatus = autoOverview?.status ?? null
  const autoEngineState = autoStatus?.state ?? overview?.status?.state
  const autoEngineVersion = autoStatus?.version ?? overview?.status?.version ?? '0.1.0'
  const autoSettingsRev = autoSettings?.revision ?? overview?.settings?.revision
  const autoRecallOn = autoOverview?.settings ? autoSettings?.autoRecall !== false : Boolean(overview?.settings?.autoRecall)
  const autoRecallBudget = autoOverview?.settings ? autoSettings?.contextBudget : overview?.settings?.contextBudget
  const autoRecallItems = autoOverview?.settings ? autoSettings?.maxRecallItems : overview?.settings?.maxRecallItems
  const settingsForm: AutoSettingsForm = autoForm ?? autoFormFromSettings(autoSettings)
  const editAutoForm = (patch: Partial<AutoSettingsForm>) => {
    autoFormDirtyRef.current = true
    setAutoSaveError(null)
    setAutoNotice(null)
    setAutoForm((current) => ({ ...(current ?? autoFormFromSettings(autoSettings)), ...patch }))
  }
  const clearFilters = () => {
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('active')
  }
  const clearSearchAndFilters = () => {
    clearFilters()
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
  }
  const backToList = () => {
    setSelectedId(null)
    if (editor) {
      setEditor(null)
      setEditorError(null)
    }
  }
  const detailActive = Boolean(editor || selectedDoc)
  const filtersActive = categoryFilter !== 'all' || scopeFilter !== 'all' || statusFilter !== 'active'
  const showWorkspaceList = listItems.length > 0 && (isWide || !detailActive)

  /* ------------------------- overview navigation ------------------------- */

  const backToOverview = () => {
    if (editor?.dirty && typeof window !== 'undefined' && !window.confirm('当前记忆有未保存更改，返回概览会保留草稿但不会自动保存。继续吗？')) return
    setView('overview')
  }

  const closeSetup = () => {
    setShowSetup(false)
    setConfigError(null)
    setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const selector = meta?.configured ? '[data-nwm-action="edit-config"]' : '[data-nwm-action="setup-root"]'
      const target = root.querySelector(selector) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
  }

  const openMemories = (filter: MemoryCategoryFilter, focusSelector: string) => {
    returnFocusRef.current = focusSelector
    setCategoryFilter(filter)
    setScopeFilter('all')
    setStatusFilter('active')
    setSelectedId(null)
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    if (!editor?.dirty) {
      setEditor(null)
      setEditorError(null)
    }
    setTab('memories')
    setView('workspace')
  }

  const openPendingProposals = () => {
    returnFocusRef.current = '[data-nwm-stat="pending"]'
    setTab('proposals')
    setView('workspace')
  }

  const openUpdates = () => {
    returnFocusRef.current = '[data-nwm-entry="updates"]'
    setView('updates')
  }

  const openDocumentFromUpdates = (id: string) => {
    if (editor?.dirty && typeof window !== 'undefined' && !window.confirm('当前记忆有未保存更改，打开其他条目将离开当前草稿。继续吗？')) return
    setSelectedId(id)
    setEditor(null)
    setEditorError(null)
    setCategoryFilter('all')
    setScopeFilter('all')
    setStatusFilter('all')
    setQuery('')
    setSearchResult(null)
    setSearchError(null)
    setHistory(null)
    setHistoryError(null)
    setTab('memories')
    setView('workspace')
  }

  const openTracesFromUpdates = () => {
    setTab('traces')
    setView('workspace')
  }

  const openSettings = () => {
    setConfigError(null)
    setShowSetup(false)
    setView('settings')
  }

  const workspaceTabs: Tab[] = ['memories', 'proposals', 'traces']
  const onWorkspaceTabKeyDown = (event: any, current: Tab) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
    const index = workspaceTabs.indexOf(current)
    let nextIndex = index
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % workspaceTabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + workspaceTabs.length) % workspaceTabs.length
    else if (event.key === 'Home') nextIndex = 0
    else nextIndex = workspaceTabs.length - 1
    event.preventDefault()
    const next = workspaceTabs[nextIndex]
    setTab(next)
    if (typeof document !== 'undefined') {
      const target = document.querySelector(`[data-nwm-tab="${next}"]`) as HTMLElement | null
      if (target) {
        try {
          target.focus()
        } catch {
          // Focus movement is best effort.
        }
      }
    }
  }

  const handleRootKeyDown = (event: any) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (showSetup) {
      event.preventDefault()
      closeSetup()
      return
    }
    if (view === 'overview') return
    if (view === 'workspace' && editor) {
      if (editor.dirty) return
      event.preventDefault()
      setEditor(null)
      setEditorError(null)
      return
    }
    event.preventDefault()
    backToOverview()
  }

  useEffect(() => {
    const root = panelRef.current
    if (!root) return
    if (view === 'overview') {
      const selector = returnFocusRef.current
      if (!selector) return
      returnFocusRef.current = null
      const target = root.querySelector(selector) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
      return
    }
    if (view === 'workspace' && editor && !editor.loading) {
      const title = root.querySelector('[data-nwm-field="title"]') as HTMLElement | null
      if (title) {
        try {
          title.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
        return
      }
    }
    const back = root.querySelector('[data-nwm-secondary-back]') as HTMLElement | null
    if (back) {
      try {
        back.focus({ preventScroll: true })
      } catch {
        // Focus restoration is best effort.
      }
    }
  }, [view])

  useEffect(() => {
    if (!showSetup) return
    const timer = setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const target = (root.querySelector('[data-nwm-field="data-root"]') ??
        root.querySelector('[data-nwm-setup] button:not([disabled])')) as HTMLElement | null
      if (target) {
        try {
          target.focus({ preventScroll: true })
        } catch {
          // Focus restoration is best effort.
        }
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [showSetup])

  return (
    <div
      ref={panelRef}
      className="nwm-root wb-ui"
      data-workbench-memory-panel=""
      data-nwm-root-source={meta?.rootSource ?? undefined}
      data-nwm-root-locked={meta?.rootLocked === true ? '' : undefined}
      onKeyDown={handleRootKeyDown}
    >
      <div className={`nwm-frame${overviewFrame ? ' nwm-frame--overview' : ''}`}>
        {loading ? (
          <MemoryLoadingView />
        ) : metaError ? (
          <MemoryErrorView title="记忆未连接" message={metaError} onRetry={() => void boot()} />
        ) : !configured ? (
          showSetup ? (
            <SetupView
              meta={meta}
              locked={meta?.rootLocked === true}
              busy={configBusy}
              error={configError}
              onSave={(value) => void submitConfig(value)}
              onCancel={closeSetup}
            />
          ) : (
            <MemoryUnconfiguredView
              locked={meta?.rootLocked === true}
              onOpenSetup={() => {
                setConfigError(null)
                setShowSetup(true)
              }}
            />
          )
        ) : loadError && !snapshot ? (
          <MemoryErrorView title="读取正式记忆库失败" message={loadError} onRetry={() => void refreshData(true)} />
        ) : view === 'overview' ? (
          <MemoryOverview
            model={overviewModel}
            canCreate={Boolean(snapshot)}
            onStartCreate={startCreate}
            onOpenEntries={() => openMemories('all', '[data-nwm-stat="entries"]')}
            onOpenCases={() => openMemories('case', '[data-nwm-stat="cases"]')}
            onOpenPending={openPendingProposals}
            onOpenCategory={(key: MemoryCategoryKey) => openMemories(key, `[data-nwm-category="${key}"]`)}
            onOpenUpdates={openUpdates}
            refreshError={loadError}
            onRetry={() => void refreshData(true)}
            notice={notice}
          />
        ) : view === 'updates' ? (
          <>
            <MemoryUpdatesView
              model={overviewModel}
              onBack={backToOverview}
              onOpenDocument={openDocumentFromUpdates}
              onOpenTraces={openTracesFromUpdates}
              onOpenSettings={openSettings}
              onRetry={() => void refreshData(true)}
            />
            {loadError ? (
              <Banner
                tone="error"
                role="alert"
                action={
                  <Button variant="outline" size="sm" onClick={() => void refreshData(true)}>
                    重试
                  </Button>
                }
              >
                刷新失败：{loadError}
              </Banner>
            ) : null}
          </>
        ) : (
          <>
            <MemorySecondaryHeader
              title={
                view === 'settings'
                  ? '数据根与设置'
                  : tab === 'memories'
                    ? '记忆条目'
                    : tab === 'proposals'
                      ? '待确认记忆'
                      : '召回与自动记忆'
              }
              subtitle={
                view === 'settings'
                  ? '连接位置、引擎状态与写入边界；停用或卸载插件不会删除已有数据。'
                  : tab === 'memories'
                    ? '搜索、查看详情、版本历史与作用范围'
                    : tab === 'proposals'
                      ? '接受后才写入正式记忆，拒绝不会修改正式库'
                      : '原生每轮证据、自动记忆设置与旧引擎只读审计'
              }
              onBack={backToOverview}
              actions={
                view === 'settings' ? (
                  <Button variant="outline" size="sm" onClick={openTracesFromUpdates} data-nwm-settings-open-traces="">
                    召回与自动记忆
                  </Button>
                ) : (
                  <>
                    {tab === 'memories' ? (
                      <Button
                        variant="primary"
                        size="md"
                        onClick={startCreate}
                        disabled={!snapshot}
                        icon={<IconPlusOutlineRegular size={16} />}
                      >
                        新建记忆
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void manualRefresh()}
                      disabled={loading || refreshing || Boolean(metaError)}
                      icon={<IconRefreshOutlineRegular size={15} />}
                    >
                      {refreshing ? '刷新中…' : '刷新'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={openSettings} data-nwm-open-settings="">
                      数据根与设置
                    </Button>
                  </>
                )
              }
            />

            {view === 'settings' && showSetup && meta?.rootLocked === false ? (
              <SetupView
                meta={meta}
                busy={configBusy}
                error={configError}
                onSave={(value) => void submitConfig(value)}
                onCancel={closeSetup}
              />
            ) : null}

            {view === 'settings' ? (
              <>
            {/* ---------------------------- status strip --------------------------- */}
            <section className="nwm-status" aria-label="当前数据根与引擎状态">
              <div
                className="wb-surface nwm-status__card nwm-status__card--root"
                data-nwm-root-source={meta?.rootSource ?? undefined}
                data-nwm-root-locked={meta?.rootLocked === true ? '' : undefined}
              >
                <div className="nwm-status__head">
                  <span className="nwm-status__label">当前数据根</span>
                  {meta?.rootLocked === true ? (
                    <Badge tone="muted">只读 · Host 配置锁定</Badge>
                  ) : (
                    <Badge tone="ok">已连接</Badge>
                  )}
                </div>
                <code className="nwm-path" title={meta?.dataRoot ?? ''}>
                  {meta?.dataRoot}
                </code>
                <p className="nwm-status__meta">
                  {ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'} · 正式库身份{' '}
                  <code>{meta?.principalId}</code>
                </p>
                {meta?.rootLocked === true ? (
                  <p className="nwm-status__meta" data-nwm-root-locked-note="">
                    数据根由 Host 配置行或环境变量指定，面板只读展示来源，不能在界面中修改。
                  </p>
                ) : meta?.rootLocked === false ? (
                  <div className="nwm-status__actions">
                    <Button
                      variant="outline"
                      size="sm"
                      data-nwm-action="edit-config"
                      onClick={() => {
                        setConfigError(null)
                        setShowSetup((value) => !value)
                      }}
                      disabled={configBusy || meta?.settingsEditable === false}
                    >
                      {showSetup ? '收起数据根设置' : '修改数据根…'}
                    </Button>
                    {meta?.settingsEditable === false ? (
                      <span className="nwm-muted">设置存储不可用（需显式 DSH_HOME 或 NO996_MEMORY_SETTINGS_DIR）</span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="wb-surface nwm-status__card">
                <div className="nwm-status__head">
                  <span className="nwm-status__label">MyBrain 正式库</span>
                  <Badge tone={brainStatus?.state === 'ready' ? 'ok' : 'warn'}>
                    {ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? '—'}
                  </Badge>
                </div>
                <div className="nwm-stats">
                  <span>
                    <b>{brainStatus?.counts?.activeDocuments ?? '—'}</b> 生效
                  </span>
                  <span>
                    <b>{brainStatus?.counts?.archivedDocuments ?? 0}</b> 归档
                  </span>
                  <span>
                    <b>{brainStatus?.counts?.pendingProposals ?? pendingProposals.length}</b> 待确认
                  </span>
                  <span>
                    <b>{brainStatus?.counts?.revisions ?? '—'}</b> 修订
                  </span>
                </div>
                <p className="nwm-status__meta">
                  快照 rev {brainStatus?.snapshotRevision ?? '—'} · 索引{' '}
                  {brainStatus?.engine?.indexState ?? '—'} · 搜索{' '}
                  {brainStatus?.engine?.searchBackend === 'sqlite-fts5' ? 'SQLite FTS5' : '进程内扫描'}
                </p>
              </div>

              <div className="wb-surface nwm-status__card">
                <div className="nwm-status__head">
                  <span className="nwm-status__label">No996 Memory Engine</span>
                  <Badge tone={autoEngineState === 'ready' ? 'ok' : autoEngineState ? 'warn' : 'muted'}>
                    {ENGINE_STATE_LABEL[autoEngineState] ?? autoEngineState ?? '读取中'}
                  </Badge>
                </div>
                <div className="nwm-pills">
                  <Badge tone={autoOverview ? (autoNativeOnline ? 'ok' : 'warn') : 'muted'}>
                    <span data-nwm-panel-native-status={autoOverview ? (autoNativeOnline ? 'online' : 'offline') : 'unknown'}>
                      {autoOverview
                        ? autoNativeOnline
                          ? '原生每轮注入 · 在线'
                          : '原生每轮注入 · 未生效'
                        : '原生自动记忆 · 读取中'}
                    </span>
                  </Badge>
                  <Badge tone={autoOverview ? (autoRecallOn ? 'ok' : 'muted') : 'muted'}>
                    {autoOverview
                      ? autoRecallOn
                        ? '自动召回 · 已开启'
                        : '自动召回 · 长期关闭'
                      : '自动召回 · 等待状态'}
                  </Badge>
                </div>
                <p className="nwm-status__meta">
                  原生自动记忆 v{autoEngineVersion} · 设置 rev {autoSettingsRev ?? '—'} · 自动召回 {autoRecallOn ? '开' : '关'} ·
                  短规则摘记 {autoOverview?.settings ? (autoSettings?.shortNotes === false ? '关' : '开') : '—'} · 预算{' '}
                  {autoRecallBudget ?? '—'} 字符 / {autoRecallItems ?? '—'} 条
                </p>
              </div>
            </section>

            <div className="nwm-honest" role="note">
              <strong>如实说明</strong>
              <span>
                官方对话的原生每轮自动记忆已由本插件接入：本面板真实直连 MyBrain、No996 Memory Engine 与原生自动记忆状态，可读可写正式库；右栏的“本轮原生自动记忆”分别展示检索命中、已组装、已实际携带与回答引用，不把组装当成实际携带。规则短摘记仅私有短期保存、不写正式库；归集到知识库默认关闭且仍需按会话开启，只进 03 收集箱待确认。跨 HOME 全局共享未启用，本插件不读取其他 HOME 的 MyBrain。
              </span>
            </div>
              </>
            ) : null}

            {notice ? (
              <Banner
                tone="info"
                role="status"
                action={
                  <button type="button" className="wb-link" onClick={() => setNotice(null)} aria-label="关闭提示">
                    关闭
                  </button>
                }
              >
                {notice}
              </Banner>
            ) : null}
            {loadError ? (
              <Banner
                tone="error"
                role="alert"
                action={
                  <Button variant="outline" size="sm" onClick={() => void refreshData(true)}>
                    重试
                  </Button>
                }
              >
                刷新失败：{loadError}
              </Banner>
            ) : null}

            {view === 'workspace' ? (
              <>
            {/* ------------------------------- tabs ------------------------------ */}
            <div className="wb-tabs nwm-tabs" role="tablist" aria-label="记忆视图">
              <button
                id="nwm-tab-memories"
                type="button"
                role="tab"
                aria-selected={tab === 'memories'}
                tabIndex={tab === 'memories' ? 0 : -1}
                data-nwm-tab="memories"
                className={`wb-tab nwm-tab ${tab === 'memories' ? 'is-active' : ''}`}
                onClick={() => setTab('memories')}
                onKeyDown={(event) => onWorkspaceTabKeyDown(event, 'memories')}
              >
                记忆条目 <span className="wb-tab__count nwm-tab__count">{documents.length}</span>
              </button>
              <button
                id="nwm-tab-proposals"
                type="button"
                role="tab"
                aria-selected={tab === 'proposals'}
                tabIndex={tab === 'proposals' ? 0 : -1}
                data-nwm-tab="proposals"
                className={`wb-tab nwm-tab ${tab === 'proposals' ? 'is-active' : ''}`}
                onClick={() => setTab('proposals')}
                onKeyDown={(event) => onWorkspaceTabKeyDown(event, 'proposals')}
              >
                待确认{' '}
                <span className={`wb-tab__count nwm-tab__count ${pendingProposals.length > 0 ? 'is-hot' : ''}`}>
                  {pendingProposals.length}
                </span>
              </button>
              <button
                id="nwm-tab-traces"
                type="button"
                role="tab"
                aria-selected={tab === 'traces'}
                tabIndex={tab === 'traces' ? 0 : -1}
                data-nwm-tab="traces"
                className={`wb-tab nwm-tab ${tab === 'traces' ? 'is-active' : ''}`}
                onClick={() => setTab('traces')}
                onKeyDown={(event) => onWorkspaceTabKeyDown(event, 'traces')}
              >
                召回记录 <span className="nwm-tab-note">只读</span>
              </button>
            </div>

            {tab === 'memories' ? (
              <div className="nwm-memories">
                <div className="wb-toolbar nwm-toolbar">
                  <label className="wb-search nwm-search">
                    <IconSearchOutlineRegular size={15} />
                    <input
                      type="search"
                      value={query}
                      data-nwm-field="search"
                      placeholder="搜索标题、正文、标签或历史版本…"
                      aria-label="搜索记忆"
                      onChange={(event) => setQuery(event.target.value)}
                    />
                    {searching ? <span className="nwm-spinner nwm-spinner--sm" aria-hidden="true" /> : null}
                  </label>
                  <div className="wb-filters nwm-filters">
                    <SelectField
                      label="分类"
                      value={categoryFilter}
                      onChange={(value) => setCategoryFilter(value as MemoryCategoryFilter)}
                      ariaLabel="按分类筛选"
                      dataField="category"
                      options={[
                        { value: 'all', label: '全部分类' },
                        { value: 'profile', label: '个人档案' },
                        { value: 'preference', label: '个人偏好' },
                        { value: 'business', label: '业务知识' },
                        { value: 'experience', label: '能力经验' },
                        { value: 'case', label: '优秀案例' },
                        { value: 'uncategorized', label: '未分类' },
                      ]}
                    />
                    <SelectField
                      label="范围"
                      value={scopeFilter}
                      onChange={(value) => setScopeFilter(value as any)}
                      ariaLabel="按作用域筛选"
                      options={[
                        { value: 'all', label: '全部范围' },
                        { value: 'personal', label: '个人' },
                        { value: 'workspace', label: '工作区' },
                        { value: 'project', label: '项目' },
                      ]}
                    />
                    <InfoHelp label="作用域说明" className="nwm-scope-help">
                      <div className="wb-help__row">
                        <Chip tone="accent">个人</Chip>
                        <span>{SCOPE_HINT.personal}</span>
                      </div>
                      <div className="wb-help__row">
                        <Chip tone="ok">工作区</Chip>
                        <span>{SCOPE_HINT.workspace}</span>
                      </div>
                      <div className="wb-help__row">
                        <Chip>项目</Chip>
                        <span>{SCOPE_HINT.project}</span>
                      </div>
                      <p>会话级绑定见「召回记录」中的绑定查询与 trace 范围。</p>
                    </InfoHelp>
                    <SelectField
                      label="状态"
                      value={statusFilter}
                      onChange={(value) => setStatusFilter(value as any)}
                      ariaLabel="按状态筛选"
                      options={[
                        { value: 'active', label: '生效中' },
                        { value: 'archived', label: '已归档' },
                        { value: 'all', label: '全部' },
                      ]}
                    />
                  </div>
                </div>

                {searchError ? (
                  <Banner tone="error" role="alert">
                    搜索失败：{searchError}
                  </Banner>
                ) : null}

                <div className="wb-list-head nwm-list__head">
                  <div className="wb-list-head__meta">
                    <span className="wb-count">
                      {hasQuery
                        ? searching
                          ? '搜索中…'
                          : `搜索“${query.trim()}” · ${categoryFilter === 'all' ? (searchResult?.total ?? listItems.length) : listItems.length} 条`
                        : `共 ${filteredDocuments.length} 条`}
                    </span>
                    {categoryFilter !== 'all' ? (
                      <span className="nwm-filter-chip" data-nwm-category-chip={categoryFilter}>
                        <Chip tone="accent">
                          {memoryCategoryLabel(categoryFilter)}
                          <Tooltip label="清除分类筛选">
                            <button
                              type="button"
                              className="nwm-chip-clear"
                              onClick={() => setCategoryFilter('all')}
                              data-nwm-clear-category=""
                              aria-label="清除分类筛选"
                            >
                              <IconCloseOutlineRegular size={12} />
                            </button>
                          </Tooltip>
                        </Chip>
                      </span>
                    ) : null}
                    {scopeFilter !== 'all' ? (
                      <Chip>
                        {SCOPE_LABEL[scopeFilter] ?? scopeFilter}
                        <button type="button" className="nwm-chip-clear" onClick={() => setScopeFilter('all')} aria-label="清除范围筛选">
                          <IconCloseOutlineRegular size={12} />
                        </button>
                      </Chip>
                    ) : null}
                    {statusFilter !== 'active' ? (
                      <Chip>
                        {statusFilter === 'archived' ? '已归档' : '全部状态'}
                        <button type="button" className="nwm-chip-clear" onClick={() => setStatusFilter('active')} aria-label="清除状态筛选">
                          <IconCloseOutlineRegular size={12} />
                        </button>
                      </Chip>
                    ) : null}
                    {hasQuery && searchResult ? (
                      <span className="nwm-list-mode">服务端搜索 · {searchResult.mode === 'history' ? '含历史' : '当前版本'}</span>
                    ) : null}
                  </div>
                  {filtersActive || hasQuery ? (
                    <button type="button" className="wb-link nwm-clear-filters" onClick={clearSearchAndFilters}>
                      {hasQuery ? '清除搜索与筛选' : '清除筛选'}
                    </button>
                  ) : null}
                </div>

                {listItems.length === 0 && !editor ? (
                  <div className="nwm-workspace nwm-workspace--empty">
                    {searching && hasQuery ? (
                      <div className="nwm-empty-stage">
                        <SkeletonRows rows={4} label="正在搜索记忆…" />
                      </div>
                    ) : hasQuery ? (
                      <EmptyState
                        icon={<IconSearchOutlineRegular size={20} />}
                        title="没有匹配的记忆"
                        hint={
                          categoryFilter !== 'all'
                            ? `当前分类「${memoryCategoryLabel(categoryFilter)}」内没有匹配；可以清除分类限定或换关键词。`
                            : '换一个关键词，或调整范围 / 状态筛选。'
                        }
                        action={
                          <Button
                            variant="primary"
                            size="md"
                            onClick={categoryFilter !== 'all' ? () => setCategoryFilter('all') : clearSearchAndFilters}
                          >
                            {categoryFilter !== 'all' ? '在全部条目中搜索' : '清除搜索与筛选'}
                          </Button>
                        }
                      />
                    ) : documents.length === 0 ? (
                      <EmptyState
                        icon={<IconDatabaseOutlineRegular size={20} />}
                        title="当前数据根还没有记忆条目"
                        hint="新建第一条记忆会通过现有 MyBrain 写入服务保存为正式版本。"
                        action={
                          <Button variant="primary" size="md" onClick={startCreate} icon={<IconPlusOutlineRegular size={16} />}>
                            新建第一条记忆
                          </Button>
                        }
                      />
                    ) : categoryFilter !== 'all' ? (
                      <EmptyState
                        icon={<IconDatabaseOutlineRegular size={20} />}
                        title={`「${memoryCategoryLabel(categoryFilter)}」分类下没有条目`}
                        hint="未分类或自定义模板的记忆可以在「全部条目」找回，也可以切换分类或状态筛选。"
                        action={
                          <Button variant="primary" size="md" onClick={() => setCategoryFilter('all')}>
                            查看全部条目
                          </Button>
                        }
                      />
                    ) : (
                      <EmptyState
                        icon={<IconDatabaseOutlineRegular size={20} />}
                        title="当前筛选下没有条目"
                        hint="可以切换范围或状态筛选。"
                        action={
                          <Button variant="primary" size="md" onClick={clearFilters}>
                            清除筛选
                          </Button>
                        }
                      />
                    )}
                  </div>
                ) : (
                  <div className={`nwm-workspace${isWide ? '' : ' nwm-workspace--narrow'}${showWorkspaceList ? '' : ' nwm-workspace--detail-only'}`}>
                    {showWorkspaceList ? (
                      <section className="wb-surface nwm-list" aria-label="记忆列表">
                        <ul className="nwm-list__items">
                          {listItems.map(({ doc, snippet, matchedIn }: any) => (
                            <li key={doc.id}>
                              <button
                                type="button"
                                className={`nwm-row ${selectedDoc?.id === doc.id ? 'is-active' : ''}`}
                                onClick={() => selectDoc(doc.id)}
                                data-doc-id={doc.id}
                              >
                                <span className="nwm-row__top">
                                  <span className="nwm-row__title">{doc.title}</span>
                                  <span className="nwm-row__rev">V{doc.revision}</span>
                                </span>
                                <span className="nwm-row__badges">
                                  <Badge tone={doc.scope === 'workspace' ? 'ok' : doc.scope === 'project' ? 'neutral' : 'accent'}>
                                    {SCOPE_LABEL[doc.scope] ?? doc.scope}
                                  </Badge>
                                  <Badge tone="muted">{templateName(doc.type)}</Badge>
                                  {doc.privacy === 'private' ? <Badge tone="warn">私密</Badge> : null}
                                  {doc.status === 'archived' ? <Badge tone="warn">已归档</Badge> : null}
                                </span>
                                <span className="nwm-row__snippet">{snippet || '（正文为空）'}</span>
                                <span className="nwm-row__foot">
                                  <span>{formatTime(doc.updatedAt)}</span>
                                  {Array.isArray(matchedIn) && matchedIn.length > 0 ? (
                                    <span className="nwm-row__match">命中：{matchedIn.join(' / ')}</span>
                                  ) : null}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ) : null}

                    {editor || selectedDoc ? (
                      <section className="wb-surface nwm-detail" aria-label="记忆详情">
                        {editor ? (
                          <div className="nwm-editor">
                            <div className="nwm-detail__head">
                              <div>
                                <p className="nwm-eyebrow">{editor.mode === 'create' ? '新建记忆' : `编辑 ${editor.id?.slice(0, 14) ?? ''}…`}</p>
                                <h2>{editor.mode === 'create' ? '写入 MyBrain 正式库' : '保存为新版本'}</h2>
                              </div>
                              <div className="nwm-detail__actions">
                                {!isWide ? (
                                  <Button variant="ghost" size="sm" onClick={backToList} icon={<IconChevronLeftOutlineRegular size={15} />}>
                                    列表
                                  </Button>
                                ) : null}
                                <Button variant="ghost" size="sm" onClick={() => setEditor(null)} disabled={saving}>
                                  取消
                                </Button>
                              </div>
                            </div>
                            {editorError ? (
                              <Banner tone="error" role="alert">
                                {editorError}
                              </Banner>
                            ) : null}
                            <div className="nwm-form">
                              <div className="nwm-field nwm-field--wide">
                                <span>模板类型</span>
                                {editor.mode === 'create' ? (
                                  <SelectField
                                    value={editor.type}
                                    onChange={(value) => setEditor({ ...editor, type: value })}
                                    ariaLabel="模板类型"
                                    dataField="type"
                                    className="nwm-field__select"
                                    options={(templates.length > 0 ? templates : [{ key: 'blank', name: '空白' }]).map((tpl: any) => ({
                                      value: tpl.key,
                                      label: `${tpl.name}（${tpl.key}）`,
                                    }))}
                                  />
                                ) : (
                                  <input value={templateName(editor.type)} readOnly aria-readonly="true" />
                                )}
                              </div>
                              <label className="nwm-field nwm-field--wide">
                                <span>标题 *</span>
                                <input
                                  data-nwm-field="title"
                                  value={editor.title}
                                  maxLength={200}
                                  placeholder="一句话说明这条记忆"
                                  onChange={(e) => setEditor({ ...editor, title: e.target.value })}
                                />
                              </label>
                              <label className="nwm-field nwm-field--wide">
                                <span>正文</span>
                                <textarea
                                  data-nwm-field="body"
                                  rows={8}
                                  value={editor.body}
                                  placeholder="记忆内容；请只写入本人确认的事实、偏好或经验。"
                                  onChange={(e) => setEditor({ ...editor, body: e.target.value })}
                                />
                              </label>
                              <div className="nwm-field">
                                <span>作用域</span>
                                <SelectField
                                  value={editor.scope}
                                  onChange={(value) => setEditor({ ...editor, scope: value as EditorState['scope'] })}
                                  ariaLabel="作用域"
                                  dataField="scope"
                                  className="nwm-field__select"
                                  options={[
                                    { value: 'personal', label: '个人（personal）' },
                                    { value: 'workspace', label: '工作区（workspace）' },
                                    { value: 'project', label: '项目（project）' },
                                  ]}
                                />
                              </div>
                              <div className="nwm-field">
                                <span>隐私级别</span>
                                <SelectField
                                  value={editor.privacy}
                                  onChange={(value) => setEditor({ ...editor, privacy: value as EditorState['privacy'] })}
                                  ariaLabel="隐私级别"
                                  dataField="privacy"
                                  className="nwm-field__select"
                                  options={[
                                    { value: 'private', label: '私密（private，不参与召回）' },
                                    { value: 'internal', label: '工作台内部（internal）' },
                                    { value: 'public', label: '可引用外发（public）' },
                                  ]}
                                />
                              </div>
                              <label className="nwm-field nwm-field--wide">
                                <span>项目 ID{editor.scope === 'project' ? ' *' : '（仅项目范围可填）'}</span>
                                <input
                                  data-nwm-field="projectId"
                                  value={editor.projectId}
                                  disabled={editor.scope !== 'project'}
                                  placeholder="例如 project_xxx"
                                  onChange={(e) => setEditor({ ...editor, projectId: e.target.value })}
                                />
                              </label>
                              <label className="nwm-field nwm-field--wide">
                                <span>标签（逗号分隔）</span>
                                <input data-nwm-field="tags" value={editor.tags} placeholder="例如 写作偏好, 朋友圈" onChange={(e) => setEditor({ ...editor, tags: e.target.value })} />
                              </label>
                              <label className="nwm-field nwm-field--wide">
                                <span>修订说明</span>
                                <input
                                  data-nwm-field="revisionNote"
                                  value={editor.revisionNote}
                                  maxLength={1000}
                                  placeholder={editor.mode === 'create' ? '可选' : '可选：这次修改了什么'}
                                  onChange={(e) => setEditor({ ...editor, revisionNote: e.target.value })}
                                />
                              </label>
                            </div>
                            <div className="nwm-form__actions">
                              <span className="nwm-muted">
                                {editor.mode === 'edit'
                                  ? `基于 V${editor.expectedRevision} 乐观并发保存；冲突会被原有服务拒绝。`
                                  : '通过 POST /brain/document/save 写入唯一正式库。'}
                              </span>
                              <Button
                                variant="primary"
                                size="md"
                                data-nwm-action="save-document"
                                onClick={() => void saveEditor()}
                                disabled={saving}
                              >
                                {saving ? '保存中…' : editor.mode === 'create' ? '保存记忆' : '保存新版本'}
                              </Button>
                            </div>
                          </div>
                        ) : selectedDoc ? (
                          <>
                            <div className="nwm-detail__head">
                              <div className="nwm-detail__title">
                                {!isWide ? (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={backToList}
                                    icon={<IconChevronLeftOutlineRegular size={15} />}
                                  >
                                    列表
                                  </Button>
                                ) : null}
                                <div>
                                  <p className="nwm-eyebrow">记忆详情 · {selectedDoc.id}</p>
                                  <h2>{selectedDoc.title}</h2>
                                </div>
                              </div>
                              <div className="nwm-detail__actions">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => startEdit(selectedDoc)}
                                  icon={<IconEditOutlineRegular size={15} />}
                                >
                                  编辑 / 改范围
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => void openHistory(selectedDoc.id)}
                                  disabled={historyLoading}
                                  icon={<IconClockOutlineRegular size={15} />}
                                >
                                  {historyLoading ? '读取历史…' : '版本历史'}
                                </Button>
                              </div>
                            </div>

                            <div className="nwm-detail__badges">
                              <Badge tone="accent">V{selectedDoc.revision}</Badge>
                              <Badge tone={selectedDoc.scope === 'workspace' ? 'ok' : selectedDoc.scope === 'project' ? 'neutral' : 'accent'}>
                                {SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope}
                                {selectedDoc.scope === 'project' && selectedDoc.projectId ? ` · ${selectedDoc.projectId}` : ''}
                              </Badge>
                              <Badge tone="muted">{templateName(selectedDoc.type)}</Badge>
                              <Badge tone={selectedDoc.privacy === 'private' ? 'warn' : 'muted'}>{PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy}</Badge>
                              <Badge tone={selectedDoc.status === 'active' ? 'ok' : 'warn'}>
                                {DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status}
                              </Badge>
                              <Badge tone="muted">{AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority}</Badge>
                            </div>

                            <dl className="nwm-kv">
                              <div>
                                <dt>更新时间</dt>
                                <dd>{formatTime(selectedDoc.updatedAt)}</dd>
                              </div>
                              <div>
                                <dt>来源归属</dt>
                                <dd>{ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution}</dd>
                              </div>
                              <div>
                                <dt>有效期</dt>
                                <dd>
                                  {formatTime(selectedDoc.validFrom)} → {selectedDoc.validTo ? formatTime(selectedDoc.validTo) : '长期'}
                                </dd>
                              </div>
                              <div>
                                <dt>模板</dt>
                                <dd>
                                  {selectedDoc.templateKey} v{selectedDoc.templateVersion}
                                </dd>
                              </div>
                              {Object.keys(selectedDoc.bindings ?? {}).length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>绑定</dt>
                                  <dd>
                                    {Object.entries(selectedDoc.bindings)
                                      .map(([key, value]) => `${key}=${value}`)
                                      .join(' · ')}
                                  </dd>
                                </div>
                              ) : null}
                              {Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>标签</dt>
                                  <dd>
                                    <span className="nwm-tags">
                                      {selectedDoc.tags.map((tag: string) => (
                                        <span key={tag} className="nwm-tag">
                                          #{tag}
                                        </span>
                                      ))}
                                    </span>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>

                            <article className="nwm-body">
                              <h3>正文</h3>
                              {selectedDoc.body ? <pre>{selectedDoc.body}</pre> : <p className="nwm-muted">（正文为空）</p>}
                            </article>

                            <div className="nwm-sources">
                              <h3>依据与来源</h3>
                              {Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? (
                                <ul>
                                  {selectedDoc.sources.map((source: any, index: number) => (
                                    <li key={index}>
                                      <Badge tone="muted">{source.kind}</Badge>
                                      <span>{source.text || '（未附原话）'}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="nwm-muted">这条记忆没有附带来源原话。</p>
                              )}
                              {selectedDoc.revisionNote ? (
                                <p className="nwm-status__meta">
                                  本版说明：<span>{selectedDoc.revisionNote}</span>
                                </p>
                              ) : null}
                            </div>

                            {historyError ? (
                              <Banner tone="error" role="alert">
                                读取历史失败：{historyError}
                              </Banner>
                            ) : null}
                            {history && history.id === selectedDoc.id ? (
                              <div className="nwm-history">
                                <div className="nwm-history__head">
                                  <h3>版本历史</h3>
                                  <span className="nwm-muted">
                                    共 {history.revisions?.length ?? 0} 个版本 · 当前 V{history.currentRevision}
                                  </span>
                                </div>
                                <ol>
                                  {[...(history.revisions ?? [])].reverse().map((entry: any) => (
                                    <li key={entry.meta?.revision ?? entry.document?.revision}>
                                      <details>
                                        <summary>
                                          <span className="nwm-history__rev">V{entry.meta?.revision ?? entry.document?.revision}</span>
                                          <span className="nwm-history__title">{entry.meta?.title ?? entry.document?.title}</span>
                                          <span className="nwm-muted">{formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt)}</span>
                                          {entry.meta?.revisionNote ? <span className="nwm-history__note">{entry.meta.revisionNote}</span> : null}
                                        </summary>
                                        <pre className="nwm-history__body">{entry.document?.body || '（正文为空）'}</pre>
                                      </details>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            ) : null}
                          </>
                        ) : null}
                      </section>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}

            {tab === 'proposals' ? (
              <div className="nwm-proposals">
                {reviewError ? (
                  <Banner tone="error" role="alert">
                    处理提案失败：{reviewError}
                  </Banner>
                ) : null}
                <section className="wb-surface nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>待确认提案</h2>
                      <p>提案只能由本人接受或拒绝；接受后才通过既有写入服务生成或更新正式记忆版本。</p>
                    </div>
                    <Badge tone={pendingProposals.length > 0 ? 'warn' : 'muted'}>{pendingProposals.length} 条待确认</Badge>
                  </div>
                  {pendingProposals.length === 0 ? (
                    <EmptyBlock
                      title="没有待确认的提案"
                      hint="现有捕获 / 复盘规则在对话或手动 review 后只会生成 pending 提案；本面板不制造假候选。"
                    />
                  ) : (
                    <ul className="nwm-proposal-list">
                      {pendingProposals.map((proposal: any) => {
                        const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`)
                        const proposed = proposal.proposed ?? {}
                        const changes: any[] = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : []
                        return (
                          <li key={proposal.id} className="nwm-proposal" data-proposal-id={proposal.id}>
                            <div className="nwm-proposal__head">
                              <div>
                                <p className="nwm-eyebrow">提案 {proposal.id}</p>
                                <h3>{proposed.title || '（无标题）'}</h3>
                              </div>
                              <div className="nwm-detail__badges">
                                <Badge tone="warn">{PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind}</Badge>
                                <Badge tone="neutral">{PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}</Badge>
                                <Badge tone="muted">来源：{proposal.sourceKind}</Badge>
                              </div>
                            </div>
                            <div className="nwm-proposal__meta">
                              <span>创建 {formatTime(proposal.createdAt)}</span>
                              {proposal.targetId ? (
                                <span>
                                  目标 <code>{proposal.targetId}</code>（base V{proposal.baseRevision ?? '—'}）
                                </span>
                              ) : (
                                <span>新建条目</span>
                              )}
                              {proposed.scope ? (
                                <span>
                                  作用域 {SCOPE_LABEL[proposed.scope] ?? proposed.scope}
                                  {proposed.scope === 'project' && proposed.projectId ? ` · ${proposed.projectId}` : ''}
                                </span>
                              ) : null}
                              {proposed.privacy ? <span>隐私 {PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy}</span> : null}
                            </div>
                            {proposal.rationale ? <p className="nwm-proposal__rationale">{proposal.rationale}</p> : null}
                            {proposal.sourceText ? (
                              <blockquote className="nwm-quote">
                                <span>来源原话</span>
                                {proposal.sourceText}
                              </blockquote>
                            ) : null}
                            {changes.length > 0 ? (
                              <div className="nwm-diff">
                                {changes.map((change: any) => (
                                  <div key={change.field} className="nwm-diff__row">
                                    <span className="nwm-diff__field">{change.field}</span>
                                    <div className="nwm-diff__cols">
                                      <div>
                                        <span className="nwm-diff__label">旧</span>
                                        <pre className="nwm-diff__before">{typeof change.before === 'string' ? change.before : JSON.stringify(change.before, null, 2)}</pre>
                                      </div>
                                      <div>
                                        <span className="nwm-diff__label">新</span>
                                        <pre className="nwm-diff__after">{typeof change.after === 'string' ? change.after : JSON.stringify(change.after, null, 2)}</pre>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="nwm-proposal__body">
                                <span className="nwm-muted">提议正文</span>
                                <pre>{proposed.body || '（正文为空）'}</pre>
                              </div>
                            )}
                            <div className="nwm-proposal__actions">
                              {conflictId === proposal.id ? (
                                <>
                                  <span className="nwm-muted">目标已有新版本，请选择处理方式：</span>
                                  <Button
                                    variant="primary"
                                    size="md"
                                    data-nwm-action="keep-both"
                                    onClick={() => void reviewProposal(proposal, 'accept', 'keep_both')}
                                    disabled={busy}
                                  >
                                    保留双方（另存新记忆）
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="md"
                                    className="nwm-btn-danger"
                                    data-nwm-action="overwrite"
                                    onClick={() => void reviewProposal(proposal, 'accept', 'overwrite')}
                                    disabled={busy}
                                  >
                                    覆盖当前目标
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    variant="primary"
                                    size="md"
                                    data-nwm-action="accept"
                                    onClick={() => void reviewProposal(proposal, 'accept')}
                                    disabled={busy}
                                  >
                                    {busy ? '处理中…' : '接受并写入正式记忆'}
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="md"
                                    data-nwm-action="reject"
                                    onClick={() => void reviewProposal(proposal, 'reject')}
                                    disabled={busy}
                                  >
                                    拒绝
                                  </Button>
                                </>
                              )}
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </section>

                {reviewedProposals.length > 0 ? (
                  <section className="wb-surface nwm-panel">
                    <div className="nwm-panel__head">
                      <div>
                        <h2>最近已处理</h2>
                        <p>只读回执，来自 MyBrain 提案记录。</p>
                      </div>
                    </div>
                    <ul className="nwm-reviewed">
                      {reviewedProposals.map((proposal: any) => (
                        <li key={proposal.id}>
                          <Badge tone={proposal.status === 'accepted' ? 'ok' : 'muted'}>
                            {PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status}
                          </Badge>
                          <span className="nwm-reviewed__title">{proposal.proposed?.title ?? proposal.id}</span>
                          <span className="nwm-muted">
                            {PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind} · 审核于 {formatTime(proposal.reviewedAt)}
                            {proposal.status === 'accepted' && proposal.acceptedRevision ? ` · → V${proposal.acceptedRevision}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            ) : null}

            {tab === 'traces' ? (
              <div className="nwm-traces">
                <section className="wb-surface nwm-panel nwm-auto-panel" data-workbench-memory-auto="">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>本轮原生自动记忆</h2>
                      <p>
                        来自当前空间的原生自动记忆状态（最近最多 10 轮）。阶段分别计数：检索命中 → 已组装 → 已实际携带 → 回答引用；只有引擎在实际请求中观察到本轮标记才升为“已实际携带”，组装不等于模型已收到。
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      data-nwm-action="refresh-auto"
                      onClick={() => void loadAutoOverview(true)}
                      disabled={autoLoading}
                      icon={<IconRefreshOutlineRegular size={15} />}
                    >
                      {autoLoading ? '读取中…' : '刷新自动记忆'}
                    </Button>
                  </div>
                  {autoOverview ? (
                    <div className="nwm-auto-policy" data-nwm-auto-policy="">
                      <div className="nwm-auto-policy__badges">
                        <Badge tone={autoNativeOnline ? 'ok' : 'warn'}>
                          <span data-nwm-native-status="">{autoNativeOnline ? '原生每轮注入 · 在线' : '原生每轮注入 · 未生效'}</span>
                        </Badge>
                        <Badge tone={autoPaused ? 'warn' : 'ok'}>
                          <span data-nwm-paused-state="">{autoPaused ? '当前暂停（本次不用）' : '原生链路运行中'}</span>
                        </Badge>
                        <Badge tone={autoSettings?.autoRecall === false ? 'muted' : 'ok'}>
                          自动召回设置：{autoSettings?.autoRecall === false ? '关闭' : '开启'}
                        </Badge>
                        <Badge tone={autoSettings?.shortNotes === false ? 'muted' : 'ok'}>
                          短规则摘记：{autoSettings?.shortNotes === false ? '关闭' : '开启'}
                        </Badge>
                        <Badge tone={autoSettings?.autoAggregate === true ? 'accent' : 'muted'}>
                          全局允许归集：{autoSettings?.autoAggregate === true ? '开启' : '关闭（默认）'}
                        </Badge>
                        <Badge tone={autoKnowledgeAvailable ? 'ok' : 'muted'}>
                          知识库：{autoKnowledgeAvailable ? '可用' : '不可用'}
                        </Badge>
                      </div>
                      <p className="nwm-auto-muted">
                        短摘记默认保留 {autoSettings?.retentionDays ?? '—'} 天 · 预算 {autoSettings?.contextBudget ?? '—'} 字符 / 最多{' '}
                        {autoSettings?.maxRecallItems ?? '—'} 条 · 设置 rev {autoSettings?.revision ?? '—'}
                      </p>
                    </div>
                  ) : null}
                  {autoError ? (
                    <Banner
                      tone="error"
                      role="alert"
                      data-nwm-auto-error=""
                      action={
                        <Button variant="outline" size="sm" onClick={() => void loadAutoOverview(true)}>
                          重试
                        </Button>
                      }
                    >
                      读取原生自动记忆失败：{autoError}
                      {autoOverview ? '（下方为上次成功读取的数据）' : ''}
                    </Banner>
                  ) : null}
                  {autoLoading && !autoOverview ? (
                    <p className="nwm-muted" role="status" data-nwm-auto-loading="">
                      正在读取原生自动记忆…
                    </p>
                  ) : null}
                  {!autoError && autoOverview && autoTurns.length === 0 ? (
                    <div data-nwm-auto-empty="">
                      <EmptyBlock
                        title="还没有原生自动记忆轮次"
                        hint="在官方对话发送一条消息后，这里会显示该轮的真实自动记忆状态与阶段证据；若一直为空，请检查原生链路状态与自动召回设置。"
                      />
                    </div>
                  ) : null}
                  {autoTurns.length > 0 ? (
                    <>
                      <p className="nwm-muted nwm-trace-total">最近 {autoTurns.length} 轮（最新在前）</p>
                      <ul className="nwm-auto-turn-list" data-nwm-auto-turns="">
                        {autoTurns.map((turn: any, index: number) => {
                          const target = intentTurnKey !== null && intentTurnKey === turn.turnKey
                          return (
                            <li
                              key={turn.turnKey ?? index}
                              className={`nwm-auto-turn ${target ? 'is-intent-target' : ''}`}
                              data-auto-turn-key={turn.turnKey ?? ''}
                              data-nwm-auto-status={turn.status ?? ''}
                              data-nwm-auto-outcome={turn.recallOutcome ?? ''}
                              data-intent-target={target ? '' : undefined}
                            >
                              <div className="nwm-auto-turn__head">
                                <div className="nwm-detail__badges">
                                  <Badge tone={AUTO_STATUS_TONE[turn.status] ?? 'neutral'}>
                                    <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? '—'}</span>
                                  </Badge>
                                  {turn.recallOutcome ? (
                                    <Badge tone={AUTO_OUTCOME_TONE[turn.recallOutcome] ?? 'neutral'}>
                                      <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome}</span>
                                    </Badge>
                                  ) : (
                                    <Badge tone="muted">尚无召回结果</Badge>
                                  )}
                                  <Badge tone="muted">{formatTime(autoTurnTimestamp(turn))}</Badge>
                                  {turn.paused === true ? <Badge tone="warn">本次暂停</Badge> : null}
                                  {turn.isSubagent === true ? <Badge tone="muted">子代理</Badge> : null}
                                  {turn.isReplay === true ? <Badge tone="muted">回放</Badge> : null}
                                  {turn.admitted === false && turn.paused !== true ? <Badge tone="muted">未纳入</Badge> : null}
                                </div>
                                <div className="nwm-auto-turn__ids">
                                  <span>轮次 {turn.turn ?? '—'}</span>
                                  <code>{turn.turnKey ?? '—'}</code>
                                </div>
                              </div>
                              <AutoStageChain turn={turn} />
                              <AutoOutcomeNote turn={turn} />
                              <dl className="nwm-kv nwm-kv--compact nwm-auto-turn__facts">
                                <div>
                                  <dt>认领时间</dt>
                                  <dd>{formatTime(turn.claimedAt ?? turn.createdAt)}</dd>
                                </div>
                                <div>
                                  <dt>已组装时间</dt>
                                  <dd>{formatTime(turn.assembledAt)}</dd>
                                </div>
                                <div>
                                  <dt>实际携带证据</dt>
                                  <dd>{formatTime(turn.carriedAt)}</dd>
                                </div>
                                {turn.completedReason ? (
                                  <div className="nwm-kv__wide">
                                    <dt>结束原因</dt>
                                    <dd data-nwm-reason="completed">
                                      <AutoReasonCode code={turn.completedReason} />
                                    </dd>
                                  </div>
                                ) : null}
                                {turn.noteId ? (
                                  <div>
                                    <dt>短摘记</dt>
                                    <dd>
                                      <code>{turn.noteId}</code>
                                    </dd>
                                  </div>
                                ) : null}
                              </dl>
                              <AutoTurnItems turn={turn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
                              <div className="nwm-auto-turn__aggregate" data-nwm-turn-aggregate="">
                                <span className="nwm-auto-turn__aggregate-label">归集状态</span>
                                <AutoAggregateLine aggregate={turn.aggregate} compact={false} />
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    </>
                  ) : null}
                </section>

                <section className="wb-surface nwm-panel" data-workbench-memory-auto-settings="">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>自动记忆设置</h2>
                      <p>
                        保存后写入当前空间引擎状态并立即刷新；更改只影响后续轮次，已发送请求不能追溯撤销。自动召回与短规则摘记默认开启，允许归集默认关闭且仍需按会话开启。
                      </p>
                    </div>
                  </div>
                  {autoError && !autoForm ? (
                    <Banner tone="error" role="alert" data-nwm-auto-settings-unavailable="">
                      自动记忆设置读取失败：{autoError}。恢复连接后才能修改。
                    </Banner>
                  ) : null}
                  <div className="nwm-auto-form">
                    <label className="nwm-auto-check">
                      <input
                        type="checkbox"
                        data-nwm-auto-setting="autoRecall"
                        checked={settingsForm.autoRecall}
                        onChange={(event) => editAutoForm({ autoRecall: event.target.checked })}
                        disabled={!autoForm || autoSaveBusy}
                        aria-label="自动召回"
                      />
                      <span>
                        <b>自动召回</b>
                        <small>原生每轮在授权、会话绑定、时效与预算内检索并装配记忆上下文；关闭后不召回。</small>
                      </span>
                    </label>
                    <label className="nwm-auto-check">
                      <input
                        type="checkbox"
                        data-nwm-auto-setting="shortNotes"
                        checked={settingsForm.shortNotes}
                        onChange={(event) => editAutoForm({ shortNotes: event.target.checked })}
                        disabled={!autoForm || autoSaveBusy}
                        aria-label="短规则摘记"
                      />
                      <span>
                        <b>短规则摘记</b>
                        <small>仅成功完成的用户轮异步记录目标、结果、未完成项与来源；私有短期保存、可过期，不进入 MyBrain 正式库。</small>
                      </span>
                    </label>
                    <label className="nwm-auto-check">
                      <input
                        type="checkbox"
                        data-nwm-auto-setting="autoAggregate"
                        checked={settingsForm.autoAggregate}
                        onChange={(event) => editAutoForm({ autoAggregate: event.target.checked })}
                        disabled={!autoForm || autoSaveBusy}
                        aria-label="允许归集到知识库"
                      />
                      <span>
                        <b>允许归集到知识库（默认关闭）</b>
                        <small>即使在此允许，仍需在会话右栏为本会话单独开启；只在 03 收集箱新增待确认引用，不写正式资料、不自动确认、不复制全聊。</small>
                      </span>
                    </label>
                    <label className="nwm-auto-field">
                      <span>
                        <b>短摘记保留天数</b>
                        <small>1–365 天；到期后自动过期，不再作为可用摘记携带。</small>
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        step={1}
                        inputMode="numeric"
                        data-nwm-auto-setting="retentionDays"
                        value={settingsForm.retentionDays}
                        onChange={(event) => editAutoForm({ retentionDays: event.target.value })}
                        disabled={!autoForm || autoSaveBusy}
                        aria-label="短摘记保留天数"
                      />
                    </label>
                  </div>
                  <div className="nwm-auto-form__actions">
                    <Button
                      variant="primary"
                      size="md"
                      data-nwm-action="save-auto-settings"
                      onClick={() => void saveAutoSettings()}
                      disabled={!autoForm || autoSaveBusy}
                    >
                      {autoSaveBusy ? '保存中…' : '保存自动记忆设置'}
                    </Button>
                    <span className="nwm-muted">
                      {!autoForm
                        ? autoError
                          ? '设置尚未读取，暂不能保存。'
                          : '正在读取自动记忆设置…'
                        : '允许归集默认关闭；会话级开关在右栏「归集到知识库（本会话）」。'}
                    </span>
                  </div>
                  {autoSaveError ? (
                    <Banner tone="error" role="alert" data-nwm-auto-settings-error="">
                      保存自动记忆设置失败：{autoSaveError}
                    </Banner>
                  ) : null}
                  {autoNotice ? (
                    <Banner tone="ok" role="status" data-nwm-auto-settings-notice="">
                      {autoNotice}
                    </Banner>
                  ) : null}
                </section>

                <section className="wb-surface nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>召回 traces · 只读审计</h2>
                      <p>
                        旧引擎历史召回记录只读保留，作为历史审计；它不等同于上方原生自动记忆的本轮真实阶段证据。只有真正拼入运行输入的记忆才记为“已提供”，预览不算提供。
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void loadTraces()}
                      disabled={traceLoading}
                      icon={<IconRefreshOutlineRegular size={15} />}
                    >
                      {traceLoading ? '读取中…' : '刷新记录'}
                    </Button>
                  </div>
                  {traceError ? (
                    <Banner tone="error" role="alert">
                      读取召回记录失败：{traceError}
                    </Banner>
                  ) : null}
                  {traceData && traceData.traces.length === 0 ? (
                    <EmptyBlock
                      title="还没有召回记录"
                      hint="该只读列表来自旧引擎历史审计记录，为空是正常状态；官方对话的本轮真实证据请看上方「本轮原生自动记忆」。"
                    />
                  ) : null}
                  {traceData && traceData.traces.length > 0 ? (
                    <>
                      <p className="nwm-muted nwm-trace-total">
                        显示最近 {traceData.traces.length} 条 / 共 {traceData.total} 条
                      </p>
                      <ul className="nwm-trace-list">
                        {traceData.traces.map((trace: any) => (
                          <li
                            key={trace.traceId}
                            className={`nwm-trace ${intentTraceId === trace.traceId ? 'is-intent-target' : ''}`}
                            data-trace-id={trace.traceId}
                            data-intent-target={intentTraceId === trace.traceId ? '' : undefined}
                          >
                            <div className="nwm-trace__head">
                              <div className="nwm-detail__badges">
                                <Badge tone={OUTCOME_TONE[trace.outcome] ?? 'neutral'}>{OUTCOME_LABEL[trace.outcome] ?? trace.outcome}</Badge>
                                <Badge tone="muted">{formatTime(trace.createdAt)}</Badge>
                                <Badge tone="muted">
                                  {formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0)}
                                </Badge>
                                {trace.truncated ? <Badge tone="warn">已截断</Badge> : null}
                              </div>
                              <code className="nwm-trace__id">{trace.traceId}</code>
                            </div>
                            <dl className="nwm-kv nwm-kv--compact">
                              <div>
                                <dt>会话</dt>
                                <dd>
                                  {trace.conversationId ? (
                                    <button type="button" className="wb-link nwm-mono" onClick={() => setBindingConvId(trace.conversationId)}>
                                      {trace.conversationId}
                                    </button>
                                  ) : (
                                    '—'
                                  )}
                                </dd>
                              </div>
                              <div>
                                <dt>运行</dt>
                                <dd>{trace.runId ?? '—'}</dd>
                              </div>
                              <div className="nwm-kv__wide">
                                <dt>命中范围</dt>
                                <dd>
                                  {[
                                    trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                                    trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                                    trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                                    trace.scope?.channel ? `channel=${trace.scope.channel}` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ') || '通用（无绑定）'}
                                </dd>
                              </div>
                              {trace.errorCode ? (
                                <div className="nwm-kv__wide">
                                  <dt>错误码</dt>
                                  <dd>
                                    <code>{trace.errorCode}</code>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                            {Array.isArray(trace.items) && trace.items.length > 0 ? (
                              <ul className="nwm-trace-items">
                                {trace.items.map((item: any) => (
                                  <li key={`${item.id}@${item.revision}`}>
                                    <span className="nwm-badge nwm-badge--ok">
                                      {item.title} · V{item.revision}
                                    </span>
                                    <span className="nwm-muted">
                                      {item.chars} 字符{item.truncated ? '（截断）' : ''}
                                    </span>
                                    {Array.isArray(item.reasons) && item.reasons.length > 0 ? (
                                      <span className="nwm-trace-reasons">依据：{item.reasons.join('；')}</span>
                                    ) : null}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="nwm-muted nwm-trace-empty">本轮 trace 没有实际提供的条目。</p>
                            )}
                            {Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? (
                              <p className="nwm-status__meta">回复中明确引用：{trace.referencedIds.join('、')}</p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </section>

                <section className="wb-surface nwm-panel">
                  <div className="nwm-panel__head">
                    <div>
                      <h2>会话作用域绑定 · 只读查询</h2>
                      <p>按会话 ID 读取 Memory Engine 保存的绑定范围（人设 / 产品 / 渠道 / 项目）；本面板不在此处写入绑定。</p>
                    </div>
                  </div>
                  <div className="nwm-binding-form">
                    <input
                      data-nwm-field="binding-conversation"
                      value={bindingConvId}
                      onChange={(event) => setBindingConvId(event.target.value)}
                      placeholder="输入会话 ID，或点击上方 trace 中的会话"
                      aria-label="会话 ID"
                      spellCheck={false}
                    />
                    <Button variant="outline" size="sm" data-nwm-action="lookup-binding" onClick={() => void lookupBinding()} disabled={bindingLoading}>
                      {bindingLoading ? '查询中…' : '查询绑定'}
                    </Button>
                  </div>
                  {bindingError ? (
                    <Banner tone="error" role="alert">
                      {bindingError}
                    </Banner>
                  ) : null}
                  {bindingResult ? (
                    <dl className="nwm-kv nwm-kv--compact">
                      <div>
                        <dt>绑定版本</dt>
                        <dd>rev {bindingResult.revision}</dd>
                      </div>
                      <div>
                        <dt>更新时间</dt>
                        <dd>{formatTime(bindingResult.updatedAt)}</dd>
                      </div>
                      <div className="nwm-kv__wide">
                        <dt>范围</dt>
                        <dd>
                          {[
                            bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                            bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                            bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                            bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || '通用（未绑定任何范围）'}
                        </dd>
                      </div>
                    </dl>
                  ) : null}
                </section>
              </div>
            ) : null}
              </>
            ) : null}

            {view === 'settings' ? (
              <footer className="nwm-footer">
                <span>
                  插件 <code>{meta?.plugin?.name ?? name}</code> v{meta?.plugin?.version ?? '0.1.0'} · 官方 DSH Web Host / Client
                </span>
                <span>
                  数据归属：仅当前数据根内 <code>MyBrain/</code> 与 <code>workbench/memory-engine/state.json</code>；停用或卸载插件不会删除数据。
                </span>
              </footer>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

/* -------------------- conversation session panel summary ------------------ */

function MemorySummary({
  sessionId,
  presentation,
  dismissOverlay,
  layout,
}: {
  sessionId?: string
  presentation?: 'docked' | 'overlay'
  dismissOverlay?: () => void
  layout?: any
}) {
  const [meta, setMeta] = useState<any | null>(null)
  const [phase, setPhase] = useState<'loading' | 'unconfigured' | 'error' | 'ready'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [auto, setAuto] = useState<any | null>(null)
  const [autoError, setAutoError] = useState<string | null>(null)
  const [pauseBusy, setPauseBusy] = useState(false)
  const [pauseError, setPauseError] = useState<string | null>(null)
  const [aggregateBusy, setAggregateBusy] = useState(false)
  const [aggregateError, setAggregateError] = useState<string | null>(null)
  const [restoreBusy, setRestoreBusy] = useState<string | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [binding, setBinding] = useState<any | null>(null)
  const [bindingUnavailable, setBindingUnavailable] = useState(false)
  const [bindingError, setBindingError] = useState<string | null>(null)
  const [traces, setTraces] = useState<any[]>([])
  const [traceTotal, setTraceTotal] = useState(0)
  const [traceError, setTraceError] = useState<string | null>(null)
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [snapshotError, setSnapshotError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const autoReqRef = useRef(0)
  const secondaryReqRef = useRef(0)
  const aliveRef = useRef(true)
  const hasSession = typeof sessionId === 'string' && sessionId.length > 0

  /* ---- native auto overview: real per-turn evidence, Host is the truth ---- */
  const loadAuto = useCallback(async () => {
    const req = ++autoReqRef.current
    try {
      const info = await api('/meta')
      if (!aliveRef.current || req !== autoReqRef.current) return
      setMeta(info)
      setError(null)
      if (!info.configured) {
        setAuto(null)
        setAutoError(null)
        setPhase('unconfigured')
        return
      }
      if (!sessionId) {
        setAuto(null)
        setAutoError('缺少当前会话 ID，无法读取本会话自动记忆。')
        setPhase('ready')
        return
      }
      try {
        const overview = await fetchAutoOverview(sessionId)
        if (!aliveRef.current || req !== autoReqRef.current) return
        setAuto(overview ?? null)
        setAutoError(null)
        setPhase(overview?.configured === false ? 'unconfigured' : 'ready')
      } catch (err) {
        if (!aliveRef.current || req !== autoReqRef.current) return
        setAutoError(describeError(err))
        setPhase('ready')
      }
    } catch (err) {
      if (!aliveRef.current || req !== autoReqRef.current) return
      setError(describeError(err))
      setPhase('error')
    }
  }, [sessionId])

  /* ---- older read-only evidence: pending proposals, binding, legacy traces ---- */
  const loadSecondary = useCallback(async () => {
    const req = ++secondaryReqRef.current
    const current = () => aliveRef.current && req === secondaryReqRef.current
    const bindable = isBindableSessionId(sessionId)
    if (!aliveRef.current) return
    setBindingUnavailable(!bindable)
    const tasks: Promise<void>[] = []

    tasks.push(
      api('/brain/snapshot', { method: 'POST', body: {} })
        .then((snap) => {
          if (!current()) return
          const proposals = Array.isArray(snap?.proposals) ? snap.proposals : []
          setPendingCount(proposals.filter((proposal: any) => proposal.status === 'pending').length)
          setSnapshotError(null)
        })
        .catch((err) => {
          if (!current()) return
          setPendingCount(null)
          setSnapshotError(describeError(err))
        }),
    )

    if (bindable) {
      tasks.push(
        api('/engine/binding/get', { method: 'POST', body: { conversationId: sessionId } })
          .then((result) => {
            if (!current()) return
            setBinding(result?.binding ?? null)
            setBindingError(null)
          })
          .catch((err) => {
            if (!current()) return
            setBinding(null)
            setBindingError(describeError(err))
          }),
      )
      tasks.push(
        api('/engine/traces', { method: 'POST', body: { conversationId: sessionId, limit: 5 } })
          .then((result) => {
            if (!current()) return
            setTraces(Array.isArray(result?.traces) ? result.traces : [])
            setTraceTotal(Number(result?.total ?? 0))
            setTraceError(null)
          })
          .catch((err) => {
            if (!current()) return
            setTraces([])
            setTraceTotal(0)
            setTraceError(describeError(err))
          }),
      )
    } else {
      setBinding(null)
      setBindingError(null)
      setTraces([])
      setTraceTotal(0)
      setTraceError(null)
    }
    await Promise.all(tasks)
  }, [sessionId])

  useEffect(() => {
    aliveRef.current = true
    setMeta(null)
    setPhase('loading')
    setError(null)
    setAuto(null)
    setAutoError(null)
    setPauseBusy(false)
    setPauseError(null)
    setAggregateBusy(false)
    setAggregateError(null)
    setRestoreBusy(null)
    setRestoreError(null)
    setBinding(null)
    setBindingUnavailable(false)
    setBindingError(null)
    setTraces([])
    setTraceTotal(0)
    setTraceError(null)
    setPendingCount(null)
    setSnapshotError(null)
    setRefreshing(false)

    let ticks = 0
    let autoInFlight = false
    const runAuto = async () => {
      if (autoInFlight) return
      autoInFlight = true
      try {
        await loadAuto()
      } finally {
        autoInFlight = false
      }
    }
    void runAuto()
    void loadSecondary()

    // 2s while visible; every fifth tick (10s) while hidden. All owned timers
    // and listeners are cleared on unmount or session switch.
    const autoTimer = setInterval(() => {
      ticks += 1
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && ticks % 5 !== 0) return
      void runAuto()
    }, 2_000)
    const slowTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      void loadSecondary()
    }, 15_000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ticks = 0
        void runAuto()
        void loadSecondary()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionId) return
      if (typeof signal.paused === 'boolean') {
        setAuto((prev) => (prev ? { ...prev, paused: signal.paused } : prev))
      }
      if (typeof signal.aggregateEnabled === 'boolean') {
        setAuto((prev) => (prev ? { ...prev, aggregateEnabled: signal.aggregateEnabled } : prev))
      }
    })
    return () => {
      aliveRef.current = false
      autoReqRef.current += 1
      secondaryReqRef.current += 1
      clearInterval(autoTimer)
      clearInterval(slowTimer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSignal()
    }
  }, [sessionId, loadAuto, loadSecondary])

  const manualRefresh = useCallback(async () => {
    if (refreshing) return
    setRefreshing(true)
    try {
      await Promise.all([loadAuto(), loadSecondary()])
    } finally {
      if (aliveRef.current) setRefreshing(false)
    }
  }, [refreshing, loadAuto, loadSecondary])

  const togglePause = useCallback(async () => {
    if (!auto || pauseBusy || !sessionId) return
    const nextPaused = !(auto.paused === true)
    setPauseBusy(true)
    setPauseError(null)
    try {
      const result = await api('/auto/pause', { method: 'POST', body: { sessionId, paused: nextPaused } })
      if (!aliveRef.current) return
      const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
      setAuto((prev) => (prev ? { ...prev, paused: serverPaused } : prev))
      publishAutoSignal({ sessionId, paused: serverPaused })
      // Re-read Host truth (also drops any older in-flight overview reply).
      void loadAuto()
    } catch (err) {
      if (aliveRef.current) setPauseError(describeError(err))
    } finally {
      if (aliveRef.current) setPauseBusy(false)
    }
  }, [auto, pauseBusy, sessionId, loadAuto])

  const toggleAggregate = useCallback(
    async (enabled: boolean) => {
      if (!auto || aggregateBusy || !sessionId) return
      const previous = auto.aggregateEnabled === true
      setAggregateBusy(true)
      setAggregateError(null)
      // Optimistic checkbox feedback so the native input flips immediately;
      // the Host response is still authoritative and failures revert below.
      setAuto((prev) => (prev ? { ...prev, aggregateEnabled: enabled } : prev))
      publishAutoSignal({ sessionId, aggregateEnabled: enabled })
      // Drop any older in-flight overview reply that still carries the old switch value.
      autoReqRef.current += 1
      try {
        const result = await api('/auto/aggregate', { method: 'POST', body: { sessionId, enabled } })
        if (!aliveRef.current) return
        const serverEnabled = typeof result?.enabled === 'boolean' ? result.enabled : enabled
        setAuto((prev) => (prev ? { ...prev, aggregateEnabled: serverEnabled } : prev))
        publishAutoSignal({ sessionId, aggregateEnabled: serverEnabled })
        void loadAuto()
      } catch (err) {
        if (aliveRef.current) {
          setAuto((prev) => (prev ? { ...prev, aggregateEnabled: previous } : prev))
          publishAutoSignal({ sessionId, aggregateEnabled: previous })
          setAggregateError(describeError(err))
        }
      } finally {
        if (aliveRef.current) setAggregateBusy(false)
      }
    },
    [auto, aggregateBusy, sessionId, loadAuto],
  )

  const restoreSource = useCallback(
    async (source: any, busyKey: string) => {
      if (restoreBusy !== null) return
      const ref = String(source?.sourceKey ?? source?.id ?? source?.rel ?? '').trim()
      if (!ref) {
        setRestoreError('重新确认失败：该知识源缺少可用的来源引用。')
        return
      }
      setRestoreBusy(busyKey)
      setRestoreError(null)
      try {
        // Host re-validates the real source; only an explicit restore re-admits it
        // to future recalls (409 keeps the pause when still unavailable).
        const result = await api('/auto/restore', { method: 'POST', body: { ref } })
        if (!aliveRef.current) return
        if (result && result.restored === false) {
          setRestoreError(`重新确认「${source.title || source.rel || source.id || ref}」失败：来源仍不可用或版本尚未确认。`)
        } else {
          setRestoreError(null)
        }
        await loadAuto()
      } catch (err) {
        if (aliveRef.current) {
          setRestoreError(`重新确认「${source.title || source.rel || source.id || ref}」失败：${describeError(err)}`)
        }
      } finally {
        if (aliveRef.current) setRestoreBusy(null)
      }
    },
    [restoreBusy, loadAuto],
  )

  const openMain = useCallback(
    (intent: MemoryIntent) => {
      // Publish first so a freshly mounted main panel can consume it; a
      // retained main panel receives it through the listener.
      publishIntent(intent)
      let selected = false
      try {
        if (layout && typeof layout.selectPanel === 'function') {
          layout.selectPanel(PANEL_KEY)
          selected = true
        }
      } catch {
        selected = false
      }
      if (selected) {
        try {
          dismissOverlay?.()
        } catch {
          // Closing the overlay is best-effort; selection already happened.
        }
      }
    },
    [layout, dismissOverlay],
  )

  const presentationName = presentation ?? 'docked'
  const paused = auto?.paused === true
  const autoRecallOff = auto?.settings?.autoRecall === false
  const aggregateEnabled = auto?.aggregateEnabled === true
  const nativeOnline = auto ? auto.native === true && auto.nativeTurnInjection === true : false
  const latestTurn = latestAutoTurn(auto?.turns)
  const notes: any[] = Array.isArray(auto?.notes)
    ? [...auto.notes].filter((note: any) => note && typeof note === 'object').sort((a: any, b: any) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    : []
  const receipts: any[] = Array.isArray(auto?.receipts)
    ? [...auto.receipts]
        .filter((receipt: any) => receipt && typeof receipt === 'object')
        .sort((a: any, b: any) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    : []
  const reviewSources = collectReviewSources(auto)
  const latestTrace = traces.length > 0 ? traces[0] : null
  const latestItems: any[] = latestTrace && Array.isArray(latestTrace.items) ? latestTrace.items : []

  return (
    <div
      className={`nwm-side nwm-side--${presentationName} wb-ui`}
      data-workbench-memory-summary=""
      data-nwm-side="root"
      data-nwm-side-state={phase}
      data-nwm-side-presentation={presentationName}
    >
      {phase === 'loading' ? (
        <div className="nwm-side__loading" role="status">
          <span className="nwm-spinner nwm-spinner--sm" aria-hidden="true" /> 正在读取会话记忆状态…
        </div>
      ) : null}

      {phase === 'error' ? (
        <div className="nwm-side__error" role="alert" data-nwm-side-error="">
          <p>无法读取记忆状态：{error}</p>
          <Button
            variant="outline"
            size="sm"
            data-nwm-side-action="refresh"
            onClick={() => {
              setError(null)
              setPhase('loading')
              void manualRefresh()
            }}
          >
            重试
          </Button>
        </div>
      ) : null}

      {phase === 'unconfigured' ? (
        <div className="nwm-side__empty" data-nwm-side="unconfigured">
          <p className="nwm-side__empty-title">记忆未连接</p>
          <p className="nwm-side__muted">{ROOT_ERROR_MESSAGE[meta?.rootError] ?? '当前 Host 尚未配置数据根。'}</p>
          {meta?.rootLocked === true ? (
            <p className="nwm-side__muted">
              数据根由 Host 配置锁定（{ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'}），请在 Host 侧修正后重启。
            </p>
          ) : (
            <Button
              variant="primary"
              size="sm"
              data-nwm-side-action="setup"
              onClick={() => openMain({ kind: 'setup' })}
            >
              去设置数据根
            </Button>
          )}
        </div>
      ) : null}

      {phase === 'ready' ? (
        <>
          <div
            className="nwm-side__chain-status"
            data-nwm-side="native-chain"
            data-nwm-native={auto ? (nativeOnline ? 'online' : 'offline') : 'unknown'}
            data-nwm-paused={paused ? 'true' : 'false'}
          >
            <div className="nwm-side__badges">
              <Badge tone={!auto ? 'warn' : nativeOnline ? 'ok' : 'warn'}>
                <span data-nwm-native-status="">
                  {!auto ? '原生自动记忆 · 状态未知' : nativeOnline ? '原生每轮注入 · 在线' : '原生每轮注入 · 未生效'}
                </span>
              </Badge>
              <Badge tone={paused ? 'warn' : 'ok'}>
                <span data-nwm-paused-state="">{paused ? '已暂停（本次不用）' : '自动记忆 · 开启'}</span>
              </Badge>
              <Badge tone={autoRecallOff ? 'muted' : 'ok'}>自动召回 {autoRecallOff ? '关闭' : '开启'}</Badge>
              <Badge tone={auto?.knowledgeAvailable ? 'ok' : 'muted'}>知识库 {auto?.knowledgeAvailable ? '可用' : '不可用'}</Badge>
            </div>
            {auto && autoRecallOff && !paused ? (
              <div className="nwm-side__warn" data-nwm-side="auto-disabled">
                自动召回长期设置为关闭：下一轮不会召回；可在「记忆 → 召回记录 → 自动记忆设置」开启。
              </div>
            ) : null}
            {autoError ? (
              <div className="nwm-side__error" role="alert" data-nwm-side-error="auto" data-nwm-side="auto-error">
                <p>
                  读取原生自动记忆失败：{autoError}
                  {auto ? '（下方为上次成功读取的数据）' : ''}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  data-nwm-side-action="refresh-auto"
                  onClick={() => void loadAuto()}
                >
                  重试
                </Button>
              </div>
            ) : null}
          </div>

          <div
            className="nwm-side__block"
            data-nwm-side="auto-turn"
            data-nwm-turn-key={latestTurn?.turnKey ?? undefined}
            data-nwm-auto-status={latestTurn?.status ?? undefined}
            data-nwm-auto-outcome={latestTurn?.recallOutcome ?? undefined}
          >
            <div className="nwm-side__label">当前会话最新一轮 · 原生自动记忆证据</div>
            {!auto ? (
              <p className="nwm-side__muted">
                {autoError ? '原生自动记忆暂不可读，见上方错误与重试。' : '正在等待原生自动记忆状态…'}
              </p>
            ) : !latestTurn ? (
              <p className="nwm-side__muted" data-nwm-side="auto-turn-empty">
                该会话还没有原生自动记忆轮次；发送一条消息后会在此显示真实阶段证据。
              </p>
            ) : (
              <>
                <div className="nwm-side__badges">
                  <Badge tone={AUTO_STATUS_TONE[latestTurn.status] ?? 'neutral'}>
                    <span data-nwm-turn-status="">{AUTO_STATUS_LABEL[latestTurn.status] ?? latestTurn.status ?? '—'}</span>
                  </Badge>
                  {latestTurn.recallOutcome ? (
                    <Badge tone={AUTO_OUTCOME_TONE[latestTurn.recallOutcome] ?? 'neutral'}>
                      <span data-nwm-turn-outcome="">召回 {AUTO_OUTCOME_LABEL[latestTurn.recallOutcome] ?? latestTurn.recallOutcome}</span>
                    </Badge>
                  ) : null}
                  <span className="nwm-side__muted" data-nwm-turn-time="">
                    {formatTime(autoTurnTimestamp(latestTurn))}
                  </span>
                </div>
                <AutoStageChain turn={latestTurn} />
                <AutoOutcomeNote turn={latestTurn} />
                {latestTurn.completedReason ? (
                  <div className="nwm-side__reason" data-nwm-reason="completed">
                    结束原因：<AutoReasonCode code={latestTurn.completedReason} />
                  </div>
                ) : null}
                {latestTurn.paused === true && latestTurn.recallOutcome !== 'paused' ? (
                  <div className="nwm-auto-reason nwm-auto-reason--warn">本轮因“本次不用”而暂停，未召回、未记短摘记、未归集。</div>
                ) : null}
                <AutoTurnItems turn={latestTurn} emptyHint="本轮没有条目进入检索/组装/携带阶段。" />
                <div className="nwm-side__footnote">
                  阶段按真实记录分别计数：已组装不等于实际携带，回答引用只计显式引用。
                  {latestTurn.turn ? ` 轮次 ${latestTurn.turn}。` : ''}
                </div>
              </>
            )}
          </div>

          <div className="nwm-side__block" data-nwm-side="pause">
            <div className="nwm-side__label">本次暂停</div>
            <div className="nwm-side__pause">
              <Button
                variant={paused ? 'primary' : 'outline'}
                size="sm"
                data-nwm-side-action="pause"
                aria-pressed={paused}
                aria-label={paused ? '记忆已暂停（本次不用），点击恢复本轮自动记忆' : '暂停本次自动记忆（本轮与下一轮）'}
                disabled={!auto || pauseBusy || !sessionId}
                onClick={() => void togglePause()}
              >
                {pauseBusy ? '提交中…' : paused ? '恢复本轮记忆' : '暂停本次'}
              </Button>
              {paused ? (
                <div className="nwm-side__warn" data-nwm-side="paused" role="status">
                  已暂停（本次不用）：本轮/下一轮不召回、不记短摘记、不归集；整轮结束后自动恢复开启，不删除历史。
                </div>
              ) : (
                <span className="nwm-side__footnote">
                  暂停本轮及下一轮：不召回、不记短摘记、不归集；整轮结束后自动恢复开启，长期设置不变。
                </span>
              )}
            </div>
            {pauseError ? (
              <div className="nwm-side__error" role="alert" data-nwm-side-error="pause">
                <p>暂停开关保存失败：{pauseError}</p>
              </div>
            ) : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="notes">
            <div className="nwm-side__label">规则短摘记 · 共 {notes.length} 条</div>
            {notes.length === 0 ? (
              <p className="nwm-side__muted">
                暂无规则短摘记。仅成功完成的用户轮会异步生成目标/结果/未完成项；私有短期、可过期，不写正式记忆库。
              </p>
            ) : (
              <ul className="nwm-side__items">
                {notes.slice(0, 5).map((note: any, index: number) => {
                  const state = typeof note.state === 'string' ? note.state : 'active'
                  return (
                    <li
                      key={note.id ?? index}
                      data-nwm-note-id={note.id ?? ''}
                      data-nwm-note-state={state}
                      data-nwm-note-needs-review={note.needsReview === true ? '' : undefined}
                    >
                      <div className="nwm-side__badges">
                        <Badge tone={AUTO_NOTE_STATE_TONE[state] ?? 'warn'}>{AUTO_NOTE_STATE_LABEL[state] ?? state}</Badge>
                        {note.needsReview === true && state !== 'needsReview' ? <Badge tone="warn">需人工复核</Badge> : null}
                        <span className="nwm-side__muted">
                          {formatTime(note.createdAt)} · 有效至 {formatTime(note.expiresAt)}
                        </span>
                      </div>
                      <div className="nwm-auto-note__row">
                        <span className="nwm-auto-note__key">目标</span>
                        <span data-nwm-note-goal="">{note.goal || '—'}</span>
                      </div>
                      <div className="nwm-auto-note__row">
                        <span className="nwm-auto-note__key">结果</span>
                        <span data-nwm-note-result="">{note.result || '—'}</span>
                      </div>
                      <div className="nwm-auto-note__row">
                        <span className="nwm-auto-note__key">未完成</span>
                        <span data-nwm-note-unfinished="">
                          {Array.isArray(note.unfinished) && note.unfinished.length > 0 ? note.unfinished.join('；') : '无'}
                        </span>
                      </div>
                      {Array.isArray(note.sources) && note.sources.length > 0 ? (
                        <div className="nwm-side__footnote">
                          来源：
                          {note.sources
                            .map((source: any) => source?.title || source?.rel || source?.id)
                            .filter(Boolean)
                            .slice(0, 4)
                            .join('、')}
                          {note.sources.length > 4 ? ` 等 ${note.sources.length} 项` : ''}
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
            {notes.length > 5 ? <p className="nwm-side__footnote">仅显示最近 5 条，共 {notes.length} 条。</p> : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="receipts">
            <div className="nwm-side__label">绘图工具回执 · 共 {receipts.length} 条</div>
            {receipts.length === 0 ? (
              <p className="nwm-side__muted">
                暂无绘图回执。仅以成功工具回执且带有真实附件引用记为已交付；失败原因可见，缺附件不算成功。
              </p>
            ) : (
              <ul className="nwm-side__items">
                {receipts.slice(0, 5).map((receipt: any, index: number) => {
                  const effective = receiptEffectiveStatus(receipt)
                  const attachments = receiptAttachments(receipt)
                  const failure = receiptFailureText(receipt)
                  const names = attachments
                    .map((attachment: any) => attachment?.name || attachment?.ref)
                    .filter(Boolean)
                    .slice(0, 3)
                    .map((name: any) => truncate(String(name), 60))
                    .join('、')
                  return (
                    <li
                      key={receipt.id ?? index}
                      data-nwm-receipt-id={receipt.id ?? ''}
                      data-nwm-receipt-status={effective}
                      data-nwm-receipt-raw-status={receipt.status ?? ''}
                      data-nwm-receipt-tool={receipt.toolName ?? ''}
                    >
                      <div className="nwm-side__badges">
                        <Badge tone={effective === 'delivered' ? 'ok' : 'danger'}>
                          <span data-nwm-receipt-label="">{effective === 'delivered' ? '已交付' : '失败'}</span>
                        </Badge>
                        <span className="nwm-auto-item__title">{receipt.toolName || 'codex_image_generate'}</span>
                        <span className="nwm-side__muted">{formatTime(receipt.createdAt)}</span>
                      </div>
                      {effective === 'delivered' ? (
                        <div className="nwm-side__footnote" data-nwm-receipt-attachments={attachments.length}>
                          真实附件 {attachments.length} 个{names ? `：${names}` : ''}
                        </div>
                      ) : (
                        <div className="nwm-side__reason" data-nwm-receipt-failure="">
                          {failure ?? '未交付'}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
            {receipts.length > 5 ? <p className="nwm-side__footnote">仅显示最近 5 条，共 {receipts.length} 条。</p> : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="aggregate">
            <div className="nwm-side__label">知识库归集</div>
            <div className="nwm-side__row">
              <span>本会话归集</span>
              <span data-nwm-aggregate-enabled={aggregateEnabled ? 'true' : 'false'}>
                {aggregateEnabled ? '已开启' : '未开启（默认关闭）'}
              </span>
            </div>
            <div className="nwm-side__row">
              <span>最新一轮聚合</span>
              <span>
                <AutoAggregateLine aggregate={latestTurn?.aggregate} compact={false} />
              </span>
            </div>
            {auto?.settings?.autoAggregate === false ? (
              <p className="nwm-side__footnote">
                全局“允许归集”默认关闭；即使本会话开启，也需在「记忆 → 召回记录 → 自动记忆设置」中允许才会写入知识库 03 收集箱待确认引用。
              </p>
            ) : null}
            {aggregateEnabled && auto?.knowledgeAvailable !== true ? (
              <div className="nwm-side__warn">
                知识库当前不可用：本轮会记为不可归集或跳过，不偷偷补传或写入正式资料。
              </div>
            ) : null}
            <label className="nwm-side__switch">
              <input
                type="checkbox"
                role="switch"
                data-nwm-side-control="aggregate"
                checked={aggregateEnabled}
                disabled={!auto || aggregateBusy || !sessionId}
                onChange={(event) => void toggleAggregate(event.target.checked)}
                aria-label="归集到知识库（仅本会话）"
              />
              <span>{aggregateBusy ? '保存中…' : '归集到知识库（本会话）'}</span>
            </label>
            {aggregateError ? (
              <div className="nwm-side__error" role="alert" data-nwm-side-error="aggregate">
                <p>保存归集开关失败：{aggregateError}</p>
              </div>
            ) : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="sources-review">
            <div className="nwm-side__label">知识源待复核 · {reviewSources.length} 条</div>
            {reviewSources.length === 0 ? (
              <p className="nwm-side__muted">暂无待复核、已失效或不可用的知识源。</p>
            ) : (
              <ul className="nwm-side__items">
                {reviewSources.slice(0, 5).map((source: any, index: number) => {
                  const busyKey = `${source.sourceKey ?? ''}|${source.id ?? ''}|${source.rel ?? ''}|${index}`
                  const restoreRef = String(source.sourceKey ?? source.id ?? source.rel ?? '').trim()
                  const busy = restoreBusy === busyKey
                  return (
                    <li
                      key={`${source.id ?? source.rel ?? index}:${index}`}
                      data-nwm-review-source={source.id ?? source.rel ?? ''}
                      data-nwm-review-state={source.state ?? ''}
                    >
                      <div className="nwm-side__badges">
                        <Badge tone="warn">{reviewSourceBadge(source)}</Badge>
                        <span className="nwm-auto-item__title">{source.title || source.rel || source.id}</span>
                      </div>
                      {source.reason ? (
                        <span className="nwm-side__reason">
                          原因：<AutoReasonCode code={source.reason} />
                        </span>
                      ) : null}
                      {source.rel ? <span className="nwm-side__footnote">{source.rel}</span> : null}
                      <div className="nwm-side__restore-row">
                        <Button
                          variant="outline"
                          size="sm"
                          data-nwm-action="restore-source"
                          data-nwm-restore-ref={restoreRef || undefined}
                          data-nwm-restore-busy={busy ? '' : undefined}
                          aria-label={`重新确认知识源 ${source.title || source.rel || source.id || restoreRef}`}
                          title="重新向知识库核验该来源当前版本；仍不可用或版本未确认时保持暂停召回"
                          disabled={restoreBusy !== null || !restoreRef}
                          onClick={() => void restoreSource(source, busyKey)}
                        >
                          {busy ? '重新确认中…' : '重新确认'}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
            {reviewSources.length > 5 ? (
              <p className="nwm-side__footnote">仅显示前 5 条，共 {reviewSources.length} 条。</p>
            ) : null}
            {restoreError ? (
              <div className="nwm-side__error" role="alert" data-nwm-side-error="restore" data-nwm-restore-error="">
                <p>{restoreError}</p>
              </div>
            ) : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="scope">
            <div className="nwm-side__label">当前会话记忆作用域</div>
            {bindingError ? (
              <div className="nwm-side__muted" role="alert" data-nwm-side-error="binding">
                读取会话绑定失败：{bindingError}
              </div>
            ) : null}
            {!bindingUnavailable && !bindingError ? (
              binding ? (
                <>
                  <div className="nwm-side__row">
                    <span>范围</span>
                    <span data-nwm-binding-scope="" data-nwm-binding-rev={binding.revision}>
                      {describeScope(binding.scope)}
                    </span>
                  </div>
                  <div className="nwm-side__footnote">
                    绑定 rev {binding.revision} · 更新 {formatTime(binding.updatedAt)} · 只读
                  </div>
                </>
              ) : (
                <div className="nwm-side__muted">尚无绑定记录（通用范围）</div>
              )
            ) : null}
            {bindingUnavailable ? (
              <div className="nwm-side__warn" data-nwm-side="unbindable">
                当前会话 ID 格式不受支持，无法绑定会话记忆作用域（不可绑定）。
              </div>
            ) : null}
          </div>

          <div className="nwm-side__block" data-nwm-side="pending">
            <div className="nwm-side__label">待审提案</div>
            {snapshotError ? (
              <div className="nwm-side__muted" role="alert" data-nwm-side-error="pending">
                读取待审提案失败：{snapshotError}
              </div>
            ) : null}
            {pendingCount !== null ? (
              <div className="nwm-side__row">
                <span>待确认</span>
                <span>
                  <b data-nwm-pending-count="">{pendingCount}</b> 条
                </span>
              </div>
            ) : null}
          </div>

          <details className="nwm-side__legacy" data-nwm-side="legacy-trace">
            <summary>历史召回审计（只读旧记录）</summary>
            <div className="nwm-side__legacy-body" data-nwm-side="trace">
              <div className="nwm-side__label">最近一次历史召回记录</div>
              {traceError ? (
                <div className="nwm-side__muted" role="alert" data-nwm-side-error="trace">
                  读取历史召回记录失败：{traceError}
                </div>
              ) : null}
              {bindingUnavailable ? (
                <p className="nwm-side__muted">会话 ID 格式不受支持，未查询该会话的旧引擎历史召回记录。</p>
              ) : null}
              {!bindingUnavailable && !traceError ? (
                latestTrace ? (
                  <>
                    <div className="nwm-side__badges">
                      <Badge tone={OUTCOME_TONE[latestTrace.outcome] ?? 'neutral'}>
                        {OUTCOME_LABEL[latestTrace.outcome] ?? latestTrace.outcome}
                      </Badge>
                      <span className="nwm-side__muted" data-nwm-trace-time="">
                        {formatTime(latestTrace.createdAt)}
                      </span>
                    </div>
                    <div className="nwm-side__stats" data-nwm-trace-id={latestTrace.traceId}>
                      <span>
                        历史记录提供 <b data-nwm-provided-count="">{latestItems.length}</b> 条
                      </span>
                      <span>共 {traceTotal} 条历史记录</span>
                    </div>
                    {latestItems.length > 0 ? (
                      <ul className="nwm-side__items">
                        {latestItems.map((item: any) => (
                          <li key={`${item.id}@${item.revision}`}>
                            <span className="nwm-side__item-title">
                              {item.title} <span className="nwm-side__muted">V{item.revision}</span>
                            </span>
                            {Array.isArray(item.reasons) && item.reasons.length > 0 ? (
                              <span className="nwm-side__reason">依据：{item.reasons.join('；')}</span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="nwm-side__muted">该历史记录没有提供的条目。</p>
                    )}
                    <p className="nwm-side__footnote">
                      来自旧引擎历史审计记录，仅作历史参考；当前轮次真实证据以本栏上方「原生自动记忆」为准。
                    </p>
                  </>
                ) : (
                  <p className="nwm-side__muted" data-nwm-side="trace-empty">
                    暂无该会话的旧引擎历史召回记录。
                  </p>
                )
              ) : null}
            </div>
          </details>

          <div className="nwm-side__actions">
            <Button
              variant="primary"
              size="sm"
              data-nwm-side-action="provenance"
              onClick={() =>
                openMain({
                  kind: 'provenance',
                  conversationId: sessionId ?? null,
                  traceId: latestTrace?.traceId ?? null,
                  turnKey: latestTurn?.turnKey ?? null,
                })
              }
            >
              查看依据
            </Button>
            <Button
              variant="outline"
              size="sm"
              data-nwm-side-action="pending"
              onClick={() => openMain({ kind: 'pending' })}
            >
              待审{pendingCount !== null ? ` ${pendingCount}` : ''}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              data-nwm-side-action="refresh"
              onClick={() => void manualRefresh()}
              disabled={refreshing}
            >
              {refreshing ? '刷新中…' : '刷新'}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}

/* ------------------ composer input row: session memory toggle ------------- */

function MemoryInputToggle({ sessionId }: { sessionId?: string }) {
  const [meta, setMeta] = useState<any | null>(null)
  const [overview, setOverview] = useState<any | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const aliveRef = useRef(true)
  const reqRef = useRef(0)
  const sessionKey = typeof sessionId === 'string' ? sessionId : ''

  useEffect(() => {
    aliveRef.current = true
    setMeta(null)
    setOverview(null)
    setLoadError(null)
    setActionError(null)
    setBusy(false)
    if (!sessionKey) {
      return () => {
        aliveRef.current = false
        reqRef.current += 1
      }
    }
    let ticks = 0
    let inFlight = false
    const refresh = async () => {
      const req = ++reqRef.current
      try {
        const info = await api('/meta')
        if (!aliveRef.current || req !== reqRef.current) return
        setMeta(info)
        if (!info.configured) {
          setOverview(null)
          setLoadError(null)
          return
        }
        const auto = await fetchAutoOverview(sessionKey)
        if (!aliveRef.current || req !== reqRef.current) return
        setOverview(auto ?? null)
        setLoadError(null)
      } catch (err) {
        if (aliveRef.current && req === reqRef.current) setLoadError(describeError(err))
      }
    }
    const run = async () => {
      if (inFlight) return
      inFlight = true
      try {
        await refresh()
      } finally {
        inFlight = false
      }
    }
    void run()
    // Keep the composer control in sync with the session summary and the
    // engine (which auto-restores after a turn completes): 2s visible / 10s hidden.
    const timer = setInterval(() => {
      ticks += 1
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && ticks % 5 !== 0) return
      void run()
    }, 2_000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ticks = 0
        void run()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionKey) return
      if (typeof signal.paused === 'boolean') {
        setOverview((prev) => (prev ? { ...prev, paused: signal.paused } : prev))
      }
    })
    return () => {
      aliveRef.current = false
      reqRef.current += 1
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSignal()
    }
  }, [sessionKey])

  const toggle = useCallback(async () => {
    if (!overview || busy || !sessionKey) return
    const nextPaused = !(overview.paused === true)
    setBusy(true)
    setActionError(null)
    try {
      const result = await api('/auto/pause', { method: 'POST', body: { sessionId: sessionKey, paused: nextPaused } })
      if (!aliveRef.current) return
      const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
      setOverview((prev) => (prev ? { ...prev, paused: serverPaused } : prev))
      publishAutoSignal({ sessionId: sessionKey, paused: serverPaused })
      // Drop any older in-flight polling reply, then re-read Host truth.
      const req = ++reqRef.current
      fetchAutoOverview(sessionKey)
        .then((fresh) => {
          if (!aliveRef.current || req !== reqRef.current) return
          if (fresh) setOverview(fresh)
        })
        .catch(() => {})
    } catch (err) {
      if (aliveRef.current) setActionError(describeError(err))
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [overview, busy, sessionKey])

  if (!sessionKey) return null

  const configured = meta?.configured === true
  const knownUnconfigured = meta !== null && configured === false
  const paused = overview?.paused === true
  const autoRecallOff = overview?.settings?.autoRecall === false
  const titleUnconfigured = '记忆尚未连接数据根：请先在「记忆」面板完成连接后再使用自动记忆开关。'

  if (knownUnconfigured) {
    return (
      <button
        type="button"
        className="nwm-input__toggle is-disabled wb-ui"
        data-workbench-memory-toggle=""
        data-nwm-action="toggle-pause"
        data-nwm-auto-state="unconfigured"
        disabled
        aria-pressed={false}
        aria-label="记忆未连接：请先在记忆面板配置数据根"
        title={titleUnconfigured}
      >
        记忆：未连接
      </button>
    )
  }

  if (loadError && !overview) {
    return (
      <button
        type="button"
        className="nwm-input__toggle is-error wb-ui"
        data-workbench-memory-toggle=""
        data-nwm-action="toggle-pause"
        data-nwm-auto-state="error"
        data-nwm-toggle-error={loadError}
        disabled
        aria-pressed={false}
        aria-label={`记忆状态读取失败：${loadError}`}
        title={`记忆状态读取失败：${loadError}`}
      >
        记忆：状态未知
      </button>
    )
  }

  if (!overview || !configured) return null

  const state = paused ? 'paused' : autoRecallOff ? 'disabled' : 'enabled'
  const label = paused ? '记忆：已暂停' : autoRecallOff ? '记忆：已关闭' : '记忆：开启'
  const title = paused
    ? '本次不用已生效：本轮/下一轮不召回、不记短摘记、不归集；整轮结束后自动恢复开启，不删除历史。点击恢复本轮。'
    : autoRecallOff
      ? '自动召回长期设置为关闭（可在「记忆 → 召回记录 → 自动记忆设置」开启）。'
      : '本轮自动记忆已开启。点击暂停本次/下一轮：不召回、不记短摘记、不归集；整轮结束后自动恢复开启。'
  const ariaLabel = paused
    ? '记忆：已暂停（本次不用），点击恢复本轮自动记忆'
    : autoRecallOff
      ? '记忆：自动召回长期关闭'
      : '记忆：开启，点击暂停本次与下一轮自动记忆'

  return (
    <span className="nwm-input wb-ui" data-nwm-auto-state={state}>
      <button
        type="button"
        className={`nwm-input__toggle ${paused ? 'is-paused' : ''} ${autoRecallOff ? 'is-off' : ''}`}
        data-workbench-memory-toggle=""
        data-nwm-action="toggle-pause"
        data-nwm-auto-state={state}
        aria-pressed={paused}
        aria-label={ariaLabel}
        title={actionError ? `${title}（上次切换失败：${actionError}）` : title}
        disabled={busy || autoRecallOff}
        onClick={() => void toggle()}
      >
        <span className="nwm-input__dot" aria-hidden="true" />
        <span className="nwm-input__label">{label}</span>
        {busy ? (
          <span className="nwm-input__pending" role="status">
            提交中
          </span>
        ) : null}
      </button>
      {actionError ? (
        <span className="nwm-input__error" role="alert" title={actionError}>
          失败
        </span>
      ) : null}
    </span>
  )
}

/* ------------------------------ slot exports ----------------------------- */

export function apply(ctx: any) {
  // Style lives exactly as long as the plugin entry; nothing leaks after unload.
  ctx.effect(() => {
    if (typeof document === 'undefined') return () => {}
    const style = document.createElement('style')
    style.setAttribute('data-plugin', 'no996-workbench-memory')
    style.textContent = `${SHARED_CSS}\n${css}`
    document.head.appendChild(style)
    return () => {
      style.remove()
    }
  }, 'workbench-memory: scoped styles')

  ctx.effect(
    () =>
      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: PANEL_KEY }, MemoryPanel),
      ),
    'workbench-memory: main panel',
  )
  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_KEY,
            order: 40,
            label: () => '记忆',
          },
          MemoryGlyph,
        ),
      ),
    'workbench-memory: sidebar entry',
  )
  const Summary = (props: { sessionId?: string; presentation?: 'docked' | 'overlay'; dismissOverlay?: () => void }) => (
    <MemorySummary {...props} layout={ctx.layout} />
  )
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.session.panel.section', () =>
        ctx.slots.register(
          {
            name: 'conversation.session.panel.section',
            id: 'no996.memory.summary',
            order: 50,
            label: () => '记忆',
          },
          Summary,
        ),
      ),
    'workbench-memory: conversation session summary',
  )
  const InputToggle = (props: { sessionId?: string }) => <MemoryInputToggle {...props} />
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.input.right', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.right',
            id: 'no996.memory.toggle',
            order: 80,
          },
          InputToggle,
        ),
      ),
    'workbench-memory: composer memory toggle',
  )
}
