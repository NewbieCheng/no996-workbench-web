/**
 * Durable per-space studio drafts, versions and run references.
 *
 * Existing `PanelWork` records are intentionally form-template work and cannot
 * carry arbitrary page state, autosaved drafts, parent versions or native run
 * cursors without loss. This module therefore stores one bounded subresource
 * under the same per-space workbench root and reuses the authenticated business
 * Host transport, owner checks, 64 KiB body limit and CAS/idempotency rules.
 * It does not create a second chat, model client or scheduler.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { PanelError } from './errors.ts'
import { resolveStudioAction } from '../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../shared/studio-skill-manifest.ts'
import { studioDeliveryPageLabel } from '../../shared/studio-delivery.ts'

export const STUDIO_API_SUFFIX = '/studio'
export const STUDIO_STATE_FORMAT = 1 as const
export const STUDIO_MAX_HISTORY = 500
export const STUDIO_MAX_RUNS = 500
export const STUDIO_MAX_REQUESTS = 1000
export const STUDIO_MAX_DATA_BYTES = 48 * 1024

const PAGE_IDS = new Set([
  'persona', 'product-hub', 'product-images', 'posters', 'poster-remake',
  'detail-page', 'position', 'titles', 'video-script', 'live-script',
  'xiaohongshu', 'wechat-article', 'moments', 'copy', 'voice',
  'digital-human', 'extension', 'dept-legal-review', 'dept-business-brief',
])

type JsonRecord = Record<string, unknown>
type StudioScope = { pageId: string; projectId: string | null }
type StudioSource = {
  runId?: string
  sessionId?: string
  turn?: number
  seq?: number
  kind?: 'manual' | 'ai' | 'restored' | 'handoff'
  /** Explicitly imported demonstration data; never a generation receipt. */
  demo?: { datasetId: string; datasetVersion: number; workId: string; label: string }
  // Derived locally, never read from a caller-supplied source.
  execution?: {
    actionId:string;skill:string;version:string;adoption:'candidate'|'filled'|'adopted'
    contentHash?:string;presetId?:string;model?:{provider:string;model:string}
    invocation?:Readonly<Record<string,unknown>>
  }
  batch?: {
    mutationId:string;rowId:string;rootSessionId:string;taskId:string;memberId:string
  }
  /** Host-verified automatic Studio delivery projected onto its persisted history version. */
  delivery?: {
    id: string
    deliveryId: string
    pageId: string
    pageLabel: string
    title: string
    summary: string
    content: string
    createdAt: number
    status: 'unread' | 'viewed'
    rootSessionId: string
    memberId: string
    memberName: string
    taskId: string
    taskRevision?: number
    actionId: string
    skillName: string
    skillVersion: string
    contentHash: string
    seq: number
    turn?: number
    historyId?: string
    presetId?: string
    model?: { provider: string; model: string }
    invocation?: Readonly<Record<string, unknown>>
    validation?: 'structured' | 'evidence'
  }
}
type StudioVersion = {
  id: string
  pageId: string
  projectId: string | null
  title: string
  summary?: string
  savedAt: number
  updatedAt: number
  revision: number
  data: unknown
  source?: StudioSource
}
type StudioDraft = {
  id: string
  pageId: string
  projectId: string | null
  title: string
  summary?: string
  updatedAt: number
  revision: number
  data: unknown
  source?: StudioSource
}
type StudioScopeState = {
  revision: number
  draft: StudioDraft | null
  history: StudioVersion[]
  runs: JsonRecord[]
  requests: Array<{ mutationId: string; action: string; fingerprint: string }>
}
type StudioState = { version: 1; scopes: Record<string, StudioScopeState> }

// Completion telemetry is queued independently of draft and history writes. Join
// in either order inside the existing serialized scope mutation, never on read.
function linkStudioResult(entry:StudioScopeState, scope:StudioScope, runId?:string) {
  if (!runId) return
  const run=entry.runs.find(r=>r.runId===runId)
  if (!run || run.status!=='completed' || run.validation!=='passed' || typeof run.actionId!=='string' ||
      !run.sessionId || typeof run.seq!=='number' || !run.skill || typeof run.skill!=='object') return
  const pin=run.skill as JsonRecord
  const invocation=run.invocation as JsonRecord | undefined
  if (invocation?.sourceKind!=='skill-invocation' || typeof invocation.seq!=='number' || invocation.seq>=run.seq) return
  let binding
  try { binding=resolveStudioAction(run.actionId,STUDIO_SKILLS) } catch { return }
  const {action,skill,route}=binding
  if (action.pageId!==scope.pageId || run.presetId!==route.presetId || pin.name!==skill.name ||
      pin.version!==skill.version || pin.contentHash!==skill.contentHash) return
  const matches=(source?:StudioSource)=>source && (source.kind==='ai' || source.kind==='manual') &&
    source.runId===runId && source.sessionId===run.sessionId && source.seq===run.seq && source.turn===run.turn
  const draft=entry.draft
  const linkedDraft=draft && matches(draft.source) ? draft : null
  const modelInfo = run.model && typeof run.model === 'object' && !Array.isArray(run.model)
    && typeof (run.model as JsonRecord).provider === 'string' && typeof (run.model as JsonRecord).model === 'string'
    ? { provider: String((run.model as JsonRecord).provider), model: String((run.model as JsonRecord).model) }
    : undefined
  const detail={
    actionId:action.actionId,
    skill:skill.name,
    version:skill.version,
    contentHash:skill.contentHash,
    presetId:route.presetId,
    ...(modelInfo ? { model: modelInfo } : {}),
    invocation: {
      sourceKind: invocation.sourceKind,
      seq: invocation.seq,
      ...(typeof invocation.turn === 'number' ? { turn: invocation.turn } : {}),
    },
  }
  if (linkedDraft?.source) {
    const explicit=action.adoption.mode==='target' || action.output==='visual-plan' ||
      ['persona','product-hub','position'].includes(action.pageId)
    const adoption=explicit?'adopted':'filled'
    linkedDraft.source.execution={...detail,adoption}
    run.adoption=adoption
    run.draftRevision=linkedDraft.revision
  }
  let linkedVersion=false
  for (const version of entry.history) {
    if (!version.source || !matches(version.source)) continue
    const same=linkedDraft && JSON.stringify(version.data)===JSON.stringify(linkedDraft.data)
    if (same && linkedDraft?.source?.execution) {
      version.source.execution=linkedDraft.source.execution
      if (!linkedVersion) {
        run.versionId=version.id
        run.versionRevision=version.revision
        linkedVersion=true
      }
    }
    version.source.execution ??= {...detail,adoption:'candidate'}
  }
}
type Envelope = { format: 1; checksum: string; state: StudioState }

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

function emptyState(): StudioState {
  return { version: 1, scopes: {} }
}

function scopeKey(scope: StudioScope): string {
  return `${scope.pageId}:${scope.projectId === null ? '' : encodeURIComponent(scope.projectId)}`
}

function cleanText(value: unknown, max: number, label: string, required = false): string {
  if (typeof value !== 'string') {
    if (!required && (value === undefined || value === null)) return ''
    throw new PanelError('INVALID_INPUT', `${label}必须是文本`)
  }
  const text = value.trim()
  if (required && text.length === 0) throw new PanelError('INVALID_INPUT', `${label}不能为空`)
  if ([...text].length > max) throw new PanelError('INVALID_INPUT', `${label}超过长度上限（${max} 字）`)
  return text
}

function parseScope(raw: unknown): StudioScope {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new PanelError('INVALID_INPUT', '作用域必须是对象')
  const record = raw as JsonRecord
  const pageId = typeof record.pageId === 'string' ? record.pageId : ''
  if (!PAGE_IDS.has(pageId)) throw new PanelError('INVALID_INPUT', '未知创作页面')
  let projectId: string | null = null
  if (record.projectId !== undefined && record.projectId !== null && record.projectId !== '') {
    projectId = cleanText(record.projectId, 160, '项目标识', true)
  }
  return { pageId, projectId }
}

function parseSource(raw: unknown): StudioSource | undefined {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new PanelError('INVALID_INPUT', '来源必须是对象')
  const record = raw as JsonRecord
  const source: StudioSource = {}
  if (record.runId !== undefined) source.runId = cleanText(record.runId, 160, '运行编号', true)
  if (record.sessionId !== undefined) source.sessionId = cleanText(record.sessionId, 160, '会话编号', true)
  if (record.turn !== undefined) {
    if (typeof record.turn !== 'number' || !Number.isInteger(record.turn) || record.turn < 0) {
      throw new PanelError('INVALID_INPUT', '轮次必须是非负整数')
    }
    source.turn = record.turn
  }
  if (record.seq !== undefined) {
    if (typeof record.seq !== 'number' || !Number.isInteger(record.seq) || record.seq < 0) {
      throw new PanelError('INVALID_INPUT', '事件序号必须是非负整数')
    }
    source.seq = record.seq
  }
  if (record.kind !== undefined) {
    if (!['manual', 'ai', 'restored', 'handoff'].includes(String(record.kind))) {
      throw new PanelError('INVALID_INPUT', '来源类型无效')
    }
    source.kind = record.kind as StudioSource['kind']
  }
  if (record.demo !== undefined) {
    if (!record.demo || typeof record.demo !== 'object' || Array.isArray(record.demo)) {
      throw new PanelError('INVALID_INPUT', '示例来源必须是对象')
    }
    const demo = record.demo as JsonRecord
    const datasetId = cleanText(demo.datasetId, 80, '示例数据集', true)
    const workId = cleanText(demo.workId, 100, '示例成果标识', true)
    if (!/^[a-z0-9][a-z0-9-]*$/.test(datasetId) || !/^[a-z0-9][a-z0-9-]*$/.test(workId)) {
      throw new PanelError('INVALID_INPUT', '示例来源标识格式无效')
    }
    if (typeof demo.datasetVersion !== 'number' || !Number.isInteger(demo.datasetVersion) || demo.datasetVersion < 1) {
      throw new PanelError('INVALID_INPUT', '示例数据集版本无效')
    }
    source.demo = {
      datasetId,
      workId,
      datasetVersion: demo.datasetVersion,
      label: cleanText(demo.label, 40, '示例标签', false) || '示例 · 文档导入',
    }
  }
  return source
}

function parseData(raw: unknown): unknown {
  if (raw === undefined) throw new PanelError('INVALID_INPUT', '草稿内容不能为空')
  let serialized: string
  try {
    serialized = JSON.stringify(raw)
  } catch {
    throw new PanelError('INVALID_INPUT', '草稿内容无法序列化')
  }
  if (serialized === undefined) throw new PanelError('INVALID_INPUT', '草稿内容无法序列化')
  if (Buffer.byteLength(serialized, 'utf8') > STUDIO_MAX_DATA_BYTES) {
    throw new PanelError('INVALID_INPUT', '草稿内容超过保存上限，请复制备份后缩短内容')
  }
  // Avoid silently persisting binary payloads or transient browser blob URLs.
  if (/data:image\/|blob:https?:/i.test(serialized)) {
    throw new PanelError('INVALID_INPUT', '草稿只保存文本与附件引用，不保存内嵌图片数据')
  }
  return JSON.parse(serialized) as unknown
}

function parseExpectedRevision(raw: unknown): number | undefined {
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0) {
    throw new PanelError('INVALID_INPUT', '修订号必须是非负整数')
  }
  return raw
}

function requireMutationId(raw: unknown): string {
  return cleanText(raw, 120, '变更标识', true)
}

function cleanTitle(raw: unknown): string {
  return cleanText(raw, 200, '标题', false) || '未命名草稿'
}

function optionalSummary(raw: unknown): string | undefined {
  const text = cleanText(raw, 500, '摘要', false)
  return text || undefined
}

function validateState(value: unknown): StudioState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid state')
  const state = value as StudioState
  if (state.version !== 1 || !state.scopes || typeof state.scopes !== 'object' || Array.isArray(state.scopes)) {
    throw new Error('invalid state')
  }
  for (const scope of Object.values(state.scopes)) {
    if (!scope || typeof scope !== 'object' || !Number.isInteger(scope.revision) || !Array.isArray(scope.history) || !Array.isArray(scope.runs) || !Array.isArray(scope.requests)) {
      throw new Error('invalid scope')
    }
  }
  return state
}

function decodeEnvelope(raw: string): StudioState | null {
  try {
    const parsed = JSON.parse(raw) as Envelope
    if (!parsed || parsed.format !== STUDIO_STATE_FORMAT || typeof parsed.checksum !== 'string') return null
    const state = validateState(parsed.state)
    if (sha256(JSON.stringify(state)) !== parsed.checksum) return null
    return state
  } catch {
    return null
  }
}

async function syncDirectory(dir: string): Promise<void> {
  try {
    const handle = await open(dir, 'r')
    try {
      await handle.sync()
    } finally {
      await handle.close()
    }
  } catch {
    // Directory fsync is not portable (notably Windows); the file itself is synced.
  }
}

export interface StudioStore {
  snapshot(scope: StudioScope): Promise<StudioScopeState>
  mutate(
    scope: StudioScope,
    action: string,
    mutationId: string,
    fingerprintPayload: unknown,
    apply: (draft: StudioScopeState) => unknown,
  ): Promise<{ result: unknown; snapshot: StudioScopeState }>
}

export type StudioLayout = 'legacy' | 'v2'

export function createStudioStore(rootDir: string, layout: StudioLayout = 'legacy'): StudioStore {
  const dir = layout === 'v2' ? join(rootDir, 'studio') : join(rootDir, 'workbench', 'studio')
  const statePath = join(dir, 'state.json')
  const backupPath = join(dir, 'state.bak.json')
  let cache: StudioState | null = null
  let queue: Promise<unknown> = Promise.resolve()
  let tempCounter = 0

  async function load(): Promise<StudioState> {
    if (cache) return cache
    let raw: string
    try {
      raw = await readFile(statePath, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        cache = emptyState()
        return cache
      }
      throw new PanelError('STORAGE_UNAVAILABLE', '创作草稿存储暂时无法读取')
    }
    const state = decodeEnvelope(raw)
    if (!state) throw new PanelError('STORAGE_UNAVAILABLE', '创作草稿文件校验失败，请先备份或修复，未覆盖原文件')
    cache = state
    return state
  }

  async function save(state: StudioState): Promise<void> {
    try {
      await mkdir(dir, { recursive: true })
      const serialized = JSON.stringify({ format: STUDIO_STATE_FORMAT, checksum: sha256(JSON.stringify(state)), state })
      const tempPath = join(dir, `.state-${process.pid}-${Date.now()}-${++tempCounter}.tmp`)
      const handle = await open(tempPath, 'wx')
      try {
        await handle.writeFile(serialized, 'utf8')
        await handle.sync()
      } finally {
        await handle.close()
      }
      try {
        await rename(statePath, backupPath)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
      await rename(tempPath, statePath)
      await syncDirectory(dir)
      cache = state
    } catch (error) {
      if (error instanceof PanelError) throw error
      throw new PanelError('STORAGE_UNAVAILABLE', '创作草稿暂时无法保存，当前编辑请保留或复制')
    }
  }

  function exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn)
    queue = run.then(() => undefined, () => undefined)
    return run
  }

  function scopeOf(state: StudioState, scope: StudioScope): StudioScopeState {
    const key = scopeKey(scope)
    let entry = state.scopes[key]
    if (!entry) {
      entry = { revision: 0, draft: null, history: [], runs: [], requests: [] }
      state.scopes[key] = entry
    }
    return entry
  }

  return {
    snapshot(scope) {
      return exclusive(async () => {
        const state = await load()
        const entry = scopeOf(state, scope)
        return structuredClone(entry)
      })
    },
    mutate(scope, action, mutationId, fingerprintPayload, apply) {
      return exclusive(async () => {
        const state = await load()
        // Work on a private copy so a failed write never mutates the cached state.
        const working = structuredClone(state)
        const entry = { ...scopeOf(working, scope), requests: [...(working.scopes[scopeKey(scope)]?.requests ?? [])] }
        const fingerprint = sha256(JSON.stringify({ action, payload: fingerprintPayload }))
        const prior = entry.requests.find((item) => item.mutationId === mutationId)
        if (prior) {
          if (prior.action !== action || prior.fingerprint !== fingerprint) {
            throw new PanelError('REQUEST_CONFLICT', '同一变更标识对应了不同内容，请重新读取后再试')
          }
          const current = structuredClone(working.scopes[scopeKey(scope)] ?? entry)
          return { result: undefined, snapshot: current }
        }
        const result = apply(entry)
        entry.requests = [...entry.requests, { mutationId, action, fingerprint }].slice(-STUDIO_MAX_REQUESTS)
        entry.revision += 1
        working.scopes[scopeKey(scope)] = entry
        await save(working)
        return { result, snapshot: structuredClone(entry) }
      })
    },
  }
}

export interface StudioService {
  snapshot(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  saveDraft(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  saveVersion(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  deleteVersion(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  clearHistory(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  saveRun(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  /** Host-only adoption of one batch candidate whose official Skill evidence was re-verified. */
  applyBatchCandidate(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
  /** Host-only atomic persistence of one verified task delivery into history (never touches the draft). */
  recordDelivery(raw: unknown): Promise<StudioScopeState & { scope: StudioScope; available: true }>
}

function bodyRecord(raw: unknown): JsonRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new PanelError('INVALID_INPUT', '请求体必须是对象')
  return raw as JsonRecord
}

function publicSnapshot(scope: StudioScope, entry: StudioScopeState): StudioScopeState & { scope: StudioScope; available: true } {
  return { ...structuredClone(entry), scope, available: true }
}

export function createStudioService(options: { rootDir: string; layout?: StudioLayout }): StudioService {
  const store = createStudioStore(options.rootDir, options.layout)

  return {
    async snapshot(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      return publicSnapshot(scope, await store.snapshot(scope))
    },
    async saveDraft(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      const draftId = cleanText(record.draftId, 160, '草稿标识', true)
      const mutationId = requireMutationId(record.mutationId)
      const expectedRevision = parseExpectedRevision(record.expectedRevision)
      const title = cleanTitle(record.title)
      const summary = optionalSummary(record.summary)
      const data = parseData(record.data)
      const source = parseSource(record.source)
      const payload = { scope, draftId, expectedRevision, title, summary, data, source }
      const { snapshot } = await store.mutate(scope, 'draft.save', mutationId, payload, (entry) => {
        // Run evidence and history append to the same scope but do not edit its draft.
        // A snapshot may precede those writes, never the latest draft change.
        if (expectedRevision !== undefined && (expectedRevision > entry.revision ||
            expectedRevision < (entry.draft ? entry.draft.revision ?? entry.revision : 0))) {
          throw new PanelError('REQUEST_CONFLICT', '草稿已被其他页面或窗口更新，请先读取最新版本，勿覆盖未合并修改')
        }
        entry.draft = {
          id: draftId, pageId: scope.pageId, projectId: scope.projectId, title,
          ...(summary ? { summary } : {}), updatedAt: Date.now(), revision: entry.revision + 1,
          data, ...(source ? { source } : {}),
        }
        linkStudioResult(entry,scope,source?.runId)
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async saveVersion(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      const mutationId = requireMutationId(record.mutationId)
      const title = cleanTitle(record.title)
      const summary = optionalSummary(record.summary)
      const data = parseData(record.data)
      const source = parseSource(record.source)
      const payload = { scope, title, summary, data, source }
      const { snapshot } = await store.mutate(scope, 'history.save', mutationId, payload, (entry) => {
        if (entry.history.length >= STUDIO_MAX_HISTORY) {
          throw new PanelError('REQUEST_CONFLICT', `历史版本已达上限（${STUDIO_MAX_HISTORY}），请先删除不再需要的版本`)
        }
        const savedAt = Date.now()
        const revision = entry.revision + 1
        entry.history.unshift({
          id: `sv-${savedAt.toString(36)}-${randomUUID().slice(0, 8)}`,
          pageId: scope.pageId, projectId: scope.projectId, title,
          ...(summary ? { summary } : {}), savedAt, updatedAt: savedAt, revision, data,
          ...(source ? { source } : {}),
        })
        linkStudioResult(entry,scope,source?.runId)
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async deleteVersion(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      const mutationId = requireMutationId(record.mutationId)
      const id = cleanText(record.id, 160, '版本标识', true)
      const payload = { scope, id }
      const { snapshot } = await store.mutate(scope, 'history.delete', mutationId, payload, (entry) => {
        if (!entry.history.some((item) => item.id === id)) throw new PanelError('NOT_FOUND', '未找到对应历史版本')
        entry.history = entry.history.filter((item) => item.id !== id)
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async clearHistory(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      const mutationId = requireMutationId(record.mutationId)
      const payload = { scope }
      const { snapshot } = await store.mutate(scope, 'history.clear', mutationId, payload, (entry) => {
        entry.history = []
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async saveRun(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record)
      const mutationId = requireMutationId(record.mutationId)
      const run = record.run
      if (!run || typeof run !== 'object' || Array.isArray(run)) throw new PanelError('INVALID_INPUT', '运行记录必须是对象')
      const runRecord = run as JsonRecord
      const runId = cleanText(runRecord.runId, 160, '运行编号', true)
      const data = parseData(runRecord)
      const payload = { scope, runId, run: data }
      const { snapshot } = await store.mutate(scope, 'run.save', mutationId, payload, (entry) => {
        const normalized = data as JsonRecord
        const index = entry.runs.findIndex((item) => item.runId === runId)
        if (index === -1 && entry.runs.length >= STUDIO_MAX_RUNS) {
          throw new PanelError('REQUEST_CONFLICT', `运行记录已达上限（${STUDIO_MAX_RUNS}），请先删除旧记录`)
        }
        if (normalized.actionId) {
          // A client may record a candidate, not assert that a write succeeded.
          delete normalized.versionId
          delete normalized.versionRevision
          delete normalized.draftRevision
          if (normalized.adoption!==undefined) normalized.adoption='candidate'
        }
        if (index === -1) entry.runs.unshift(normalized)
        else if (entry.runs[index].validation==='passed' && entry.runs[index].status==='completed') return undefined
        else entry.runs[index] = { ...entry.runs[index], ...normalized }
        linkStudioResult(entry,scope,runId)
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async applyBatchCandidate(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record.scope)
      const mutationId = requireMutationId(record.mutationId)
      const draftId = cleanText(record.draftId, 160, '草稿标识', true)
      const expectedRevision = parseExpectedRevision(record.expectedRevision)
      const title = cleanTitle(record.title)
      const summary = optionalSummary(record.summary)
      const data = parseData(record.data)
      const draftChanged = record.draftChanged === true
      const evidence = bodyRecord(record.evidence)
      const actionId = cleanText(evidence.actionId, 160, '动作标识', true)
      const pageId = cleanText(evidence.pageId, 80, '目标页面', true)
      const presetId = cleanText(evidence.presetId, 160, '预设标识', true)
      const sessionId = cleanText(evidence.sessionId, 160, '会话标识', true)
      const taskId = cleanText(evidence.taskId, 160, '任务标识', true)
      const memberId = cleanText(evidence.memberId, 160, '成员标识', true)
      const rootSessionId = cleanText(evidence.rootSessionId, 160, '主管根标识', true)
      const rowId = cleanText(evidence.rowId, 80, '行标识', true)
      const batchMutationId = cleanText(evidence.batchMutationId, 160, '批次标识', true)
      const skillVersion = cleanText(record.skillVersion, 80, 'Skill 版本', true)
      const contentHash = cleanText(record.contentHash, 64, 'Skill 内容哈希', true)
      if (typeof evidence.seq !== 'number' || !Number.isInteger(evidence.seq) || evidence.seq < 0) {
        throw new PanelError('INVALID_INPUT', '证据事件序号无效')
      }
      if (pageId !== scope.pageId) throw new PanelError('INVALID_INPUT', '候选目标页面与存储作用域不一致')
      const binding = resolveStudioAction(actionId, STUDIO_SKILLS)
      if (binding.action.pageId !== scope.pageId || binding.route.presetId !== presetId ||
          binding.skill.version !== skillVersion || binding.skill.contentHash !== contentHash) {
        throw new PanelError('INVALID_INPUT', '候选 Skill 绑定或预设与当前合同不一致，未采用')
      }
      const invocation = isRecord(evidence.invocation) ? evidence.invocation : null
      if (!invocation || invocation.mode !== 'tool' || invocation.sourceKind !== 'tool/result') {
        throw new PanelError('INVALID_INPUT', '缺少真实 Skill 工具调用证据，未采用')
      }
      if (draftChanged && !rawRecordHasDraftPayload(data)) {
        throw new PanelError('INVALID_INPUT', '回填内容不是页面草稿对象')
      }
      const source: StudioSource = {
        kind: 'ai',
        sessionId,
        ...(typeof evidence.turn === 'number' && Number.isInteger(evidence.turn) && evidence.turn >= 0 ? { turn: evidence.turn } : {}),
        seq: evidence.seq,
        execution: {
          actionId, skill: binding.skill.name, version: binding.skill.version, adoption: 'adopted',
          contentHash: binding.skill.contentHash, presetId,
          ...(isRecord(evidence.model) ? { model: { provider: String(evidence.model.provider ?? ''), model: String(evidence.model.model ?? '') } } : {}),
          invocation,
        },
        batch: { mutationId: batchMutationId, rowId, rootSessionId, taskId, memberId },
      }
      const payload = { scope, draftId, expectedRevision, title, summary, data, draftChanged, source }
      const { snapshot } = await store.mutate(scope, 'batch.adopt', mutationId, payload, (entry) => {
        if (expectedRevision !== undefined && (expectedRevision > entry.revision ||
            expectedRevision < (entry.draft ? entry.draft.revision ?? entry.revision : 0))) {
          throw new PanelError('REQUEST_CONFLICT', '草稿已被其他页面或窗口更新，请刷新目标页面后重试，不会覆盖人工稿')
        }
        if (entry.history.length >= STUDIO_MAX_HISTORY) {
          throw new PanelError('REQUEST_CONFLICT', `历史版本已达上限（${STUDIO_MAX_HISTORY}），请先删除不再需要的版本`)
        }
        const revision = entry.revision + 1
        if (draftChanged) {
          entry.draft = {
            id: draftId, pageId: scope.pageId, projectId: scope.projectId, title,
            ...(summary ? { summary } : {}), updatedAt: Date.now(), revision, data, source,
          }
        }
        const savedAt = Date.now()
        entry.history.unshift({
          id: `sv-${savedAt.toString(36)}-${randomUUID().slice(0, 8)}`,
          pageId: scope.pageId, projectId: scope.projectId, title,
          ...(summary ? { summary } : {}), savedAt, updatedAt: savedAt, revision, data, source,
        })
        return undefined
      })
      return publicSnapshot(scope, snapshot)
    },
    async recordDelivery(raw) {
      const record = bodyRecord(raw)
      const scope = parseScope(record.scope)
      const mutationId = requireMutationId(record.mutationId)
      const title = cleanTitle(record.title)
      const summary = optionalSummary(record.summary)
      const data = parseData(record.data)
      const delivery = bodyRecord(record.delivery)
      const deliveryId = cleanText(delivery.id, 160, '交付标识', true)
      const pageId = cleanText(delivery.pageId, 80, '目标页面', true)
      if (pageId !== scope.pageId) throw new PanelError('INVALID_INPUT', '交付目标页面与存储作用域不一致')
      const actionId = cleanText(delivery.actionId, 160, '动作标识', true)
      const skillName = cleanText(delivery.skillName, 160, 'Skill 名称', true)
      const skillVersion = cleanText(delivery.skillVersion, 80, 'Skill 版本', true)
      const contentHash = cleanText(delivery.contentHash, 64, 'Skill 内容哈希', true)
      const binding = resolveStudioAction(actionId, STUDIO_SKILLS)
      if (binding.action.pageId !== scope.pageId || binding.skill.name !== skillName ||
          binding.skill.version !== skillVersion || binding.skill.contentHash !== contentHash) {
        throw new PanelError('INVALID_INPUT', '交付 Skill 绑定与当前合同不一致，未保存')
      }
      const rootSessionId = cleanText(delivery.rootSessionId, 160, '主管根标识', true)
      const memberId = cleanText(delivery.memberId, 160, '成员标识', true)
      const memberName = cleanText(delivery.memberName, 200, '成员名称', true)
      const taskId = cleanText(delivery.taskId, 160, '任务标识', true)
      const content = cleanText(delivery.content, 48000, '交付正文', true)
      const pageLabel = studioDeliveryPageLabel(pageId)
      if (typeof delivery.seq !== 'number' || !Number.isInteger(delivery.seq) || delivery.seq < 0) {
        throw new PanelError('INVALID_INPUT', '交付事件序号无效')
      }
      const seq = delivery.seq
      const turn = typeof delivery.turn === 'number' && Number.isInteger(delivery.turn) && delivery.turn >= 0
        ? delivery.turn : undefined
      const taskRevision = typeof delivery.taskRevision === 'number' && Number.isInteger(delivery.taskRevision) &&
        delivery.taskRevision >= 0 ? delivery.taskRevision : undefined
      const createdAt = typeof delivery.createdAt === 'number' && Number.isFinite(delivery.createdAt)
        ? Math.floor(delivery.createdAt) : Date.now()
      const presetId = cleanText(delivery.presetId, 160, '预设标识', true)
      if (binding.route.presetId !== presetId) {
        throw new PanelError('INVALID_INPUT', '交付预设与动作路由不一致，未保存')
      }
      const invocation = isRecord(delivery.invocation) ? delivery.invocation : null
      if (!invocation || invocation.mode !== 'tool' || invocation.sourceKind !== 'tool/result') {
        throw new PanelError('INVALID_INPUT', '缺少真实 Skill 工具调用证据，未保存交付')
      }
      const modelInfo = isRecord(delivery.model) &&
        typeof delivery.model.provider === 'string' && typeof delivery.model.model === 'string'
        ? { provider: delivery.model.provider.slice(0, 200), model: delivery.model.model.slice(0, 200) }
        : undefined
      const validation: 'evidence' | 'structured' = delivery.validation === 'evidence' ? 'evidence' : 'structured'
      const existingId = typeof record.historyId === 'string' && record.historyId.trim()
        ? cleanText(record.historyId, 160, '历史版本标识', true) : null
      const execution = {
        actionId,
        skill: binding.skill.name,
        version: binding.skill.version,
        adoption: 'candidate' as const,
        contentHash: binding.skill.contentHash,
        presetId,
        ...(modelInfo ? { model: modelInfo } : {}),
        invocation,
      }
      const payload = {
        scope, mutationId, title, summary, data, deliveryId, pageId, content, rootSessionId, memberId,
        memberName, taskId, taskRevision, actionId, skillName, skillVersion, contentHash, seq: delivery.seq,
        turn, createdAt, presetId, modelInfo, invocation, validation, existingId,
      }
      const { snapshot } = await store.mutate(scope, 'delivery.record', mutationId, payload, (entry) => {
        const existingDelivery = entry.history.find((item) =>
          item.source?.delivery?.id === deliveryId || item.source?.delivery?.deliveryId === deliveryId)
        if (existingDelivery) return { created: false, historyId: existingDelivery.id }
        const savedAt = Date.now()
        const revision = entry.revision + 1
        const target = existingId ? entry.history.find((item) => item.id === existingId) : undefined
        if (existingId && !target) {
          throw new PanelError('REQUEST_CONFLICT', '同证据历史版本已不存在，请稍后重新核对交付')
        }
        if (target) {
          // Same root/task/member/answer evidence already came from a manual
          // batch adoption. Project this delivery onto that version instead of
          // saving a second history copy; the draft is never touched.
          const source = target.source ?? {}
          const same =
            source.sessionId === memberId && source.seq === delivery.seq &&
            source.execution?.actionId === actionId && source.execution?.skill === skillName &&
            source.execution?.version === skillVersion &&
            (!source.execution?.contentHash || source.execution.contentHash === contentHash) &&
            (!source.batch || (source.batch.rootSessionId === rootSessionId &&
              source.batch.taskId === taskId && source.batch.memberId === memberId))
          if (!same) {
            throw new PanelError('REQUEST_CONFLICT', '已有历史版本的证据不一致，未覆盖原版本')
          }
          const nextDelivery = {
            id: deliveryId, deliveryId, pageId, pageLabel, title, summary: summary ?? '', content, createdAt,
            status: 'unread' as const, rootSessionId, memberId, memberName, taskId,
            ...(taskRevision !== undefined ? { taskRevision } : {}),
            actionId, skillName, skillVersion, contentHash, seq,
            ...(turn !== undefined ? { turn } : {}), historyId: target.id, presetId,
            ...(modelInfo ? { model: modelInfo } : {}), invocation, validation,
          }
          target.source = { ...source, delivery: nextDelivery }
          target.updatedAt = savedAt
          return { created: false, historyId: target.id }
        }
        if (entry.history.length >= STUDIO_MAX_HISTORY) {
          throw new PanelError('REQUEST_CONFLICT', `历史版本已达上限（${STUDIO_MAX_HISTORY}），请先删除不再需要的版本`)
        }
        const historyId = `sv-${savedAt.toString(36)}-${randomUUID().slice(0, 8)}`
        const deliveryMeta = {
          id: deliveryId, deliveryId, pageId, pageLabel, title, summary: summary ?? '', content, createdAt,
          status: 'unread' as const, rootSessionId, memberId, memberName, taskId,
          ...(taskRevision !== undefined ? { taskRevision } : {}),
          actionId, skillName, skillVersion, contentHash, seq,
          ...(turn !== undefined ? { turn } : {}), historyId, presetId,
          ...(modelInfo ? { model: modelInfo } : {}), invocation, validation,
        }
        const source: StudioSource = {
          kind: 'ai', sessionId: memberId, seq,
          ...(turn !== undefined ? { turn } : {}),
          execution,
          delivery: deliveryMeta,
        }
        entry.history.unshift({
          id: historyId, pageId: scope.pageId, projectId: scope.projectId, title,
          ...(summary ? { summary } : {}), savedAt, updatedAt: savedAt, revision, data, source,
        })
        return { created: true, historyId }
      })
      return publicSnapshot(scope, snapshot)
    },
  }
}

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function rawRecordHasDraftPayload(value: unknown): boolean {
  return isRecord(value)
}

export const STUDIO_ROUTE_PATHS = Object.freeze({
  snapshot: 'studio/snapshot',
  saveDraft: 'studio/draft/save',
  saveVersion: 'studio/history/save',
  deleteVersion: 'studio/history/delete',
  clearHistory: 'studio/history/clear',
  saveRun: 'studio/run/save',
} as const)
