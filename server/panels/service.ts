import { createHash, randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { z } from 'zod'
import {
  ActivityRequestSchema,
  ArchivePanelRequestSchema,
  DeletePanelRequestSchema,
  DuplicatePanelRequestSchema,
  PANEL_LIMITS,
  PinPanelRequestSchema,
  ProposalFromTextRequestSchema,
  SavePanelRequestSchema,
  WorkArchiveRequestSchema,
  WorkCreateRequestSchema,
  WorkGetRequestSchema,
  WorkHandoffRequestSchema,
  WorkListRequestSchema,
  WorkReceiveRequestSchema,
  WorkUpdateRequestSchema,
  declaredOutputSlots,
  findUnsafeText,
  truncateCodePoints,
} from '../../shared/panel-contract.ts'
import type {
  PageId,
  PanelActivity,
  PanelDeleteResult,
  PanelField,
  PanelOutput,
  PanelProposal,
  PanelSnapshot,
  PanelSpec,
  PanelWork,
  PanelWorkReceiveResult,
  ProposalFromTextInput,
  SavePanelInput,
  WorkCreateInput,
  WorkHandoffInput,
  WorkListInput,
  WorkReceiveInput,
  WorkUpdateInput,
} from '../../shared/panel-contract.ts'
import { PanelError, formatZodMessage } from './errors.ts'
import { buildPanelProposalFromText } from './proposal.ts'
import { PanelFileStore, emptyPanelState } from './store.ts'
import type { PanelPersistedState } from './store.ts'

export interface PanelServiceOptions {
  /** Data root; panels are stored under `<rootDir>/workbench/panels/`. */
  rootDir: string
  /** Current local principal; used as default output author and activity actor. */
  principalId: string
}

export interface PanelService {
  snapshot(): Promise<PanelSnapshot>
  savePanel(input: SavePanelInput): Promise<PanelSpec>
  pinPanel(id: string, expectedRevision: number, pinned: boolean, requestId?: string): Promise<PanelSpec>
  archivePanel(id: string, expectedRevision: number, archived: boolean, requestId?: string): Promise<PanelSpec>
  duplicatePanel(id: string, name?: string, requestId?: string): Promise<PanelSpec>
  deletePanel(id: string, expectedRevision: number, requestId?: string): Promise<PanelDeleteResult>
  proposalFromText(input: ProposalFromTextInput): Promise<PanelProposal>
  workCreate(input: WorkCreateInput): Promise<PanelWork>
  workUpdate(input: WorkUpdateInput): Promise<PanelWork>
  workHandoff(input: WorkHandoffInput): Promise<PanelWork>
  workReceive(input: WorkReceiveInput): Promise<PanelWorkReceiveResult>
  workList(query?: WorkListInput): Promise<PanelWork[]>
  workGet(id: string): Promise<PanelWork>
  workArchive(id: string, expectedRevision: number, requestId?: string): Promise<PanelWork>
  activity(limit?: number): Promise<PanelActivity[]>
}

function parseSchema<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (!parsed.success) throw new PanelError('INVALID_INPUT', formatZodMessage(parsed.error))
  return parsed.data
}

/** Deterministic JSON (sorted object keys) for request fingerprints. */
function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const text = JSON.stringify(value)
    return text === undefined ? 'null' : text
  }
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(',')}]`
  const record = value as Record<string, unknown>
  const entries = Object.keys(record)
    .sort()
    .filter((key) => record[key] !== undefined)
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
  return `{${entries.join(',')}}`
}

function fingerprint(action: string, payload: unknown): string {
  return createHash('sha256').update(canonicalJson({ action, payload }), 'utf8').digest('hex')
}

function optionalRequestId(requestId: string | undefined): string {
  return requestId ?? `auto-${randomUUID()}`
}

function requireRevision(actual: number, expected: number, label: string): void {
  if (actual !== expected) {
    throw new PanelError(
      'REQUEST_CONFLICT',
      `${label}修订已变化（当前 v${actual}，请求基于 v${expected}），请重新读取后再操作`,
    )
  }
}

function requirePanel(state: PanelPersistedState, id: string): PanelSpec {
  const panel = state.panels.find((item) => item.id === id)
  if (!panel) throw new PanelError('NOT_FOUND', '未找到对应面板')
  return panel
}

function requireWork(state: PanelPersistedState, id: string): PanelWork {
  const work = state.works.find((item) => item.id === id)
  if (!work) throw new PanelError('NOT_FOUND', '未找到对应本次工作记录')
  return work
}

/** The panel revision pinned by a work; never silently upgrades to a newer template. */
function specForWork(state: PanelPersistedState, work: PanelWork): PanelSpec | null {
  const history = state.panelHistory[work.panelId]
  if (history) {
    const pinned = history.find((panel) => panel.revision === work.panelRevision)
    if (pinned) return pinned
  }
  const current = state.panels.find((panel) => panel.id === work.panelId)
  return current ?? null
}

function validateWorkInputs(fields: readonly PanelField[], inputs: Record<string, string>): Record<string, string> {
  const allowed = new Set(fields.map((field) => field.key))
  for (const key of Object.keys(inputs)) {
    if (!allowed.has(key)) {
      const available = fields.map((field) => field.key).join('、') || '无'
      throw new PanelError('INVALID_INPUT', `输入包含该面板未登记的字段 "${key}"；可用字段：${available}`)
    }
  }
  return inputs
}

function computeWorkStatus(panel: PanelSpec, inputs: Record<string, string>): 'draft' | 'ready' {
  for (const field of panel.fields) {
    if (!field.required) continue
    const value = inputs[field.key]
    if (typeof value !== 'string' || value.trim() === '') return 'draft'
  }
  return 'ready'
}

export function createPanelService(options: PanelServiceOptions): PanelService {
  if (!options || typeof options.rootDir !== 'string' || options.rootDir.trim() === '') {
    throw new PanelError('INVALID_INPUT', 'rootDir 不能为空')
  }
  if (typeof options.principalId !== 'string' || options.principalId.trim() === '') {
    throw new PanelError('INVALID_INPUT', 'principalId 不能为空')
  }
  const principalId = options.principalId.trim()
  if (findUnsafeText(principalId) !== null || principalId.length > PANEL_LIMITS.ref) {
    throw new PanelError('INVALID_INPUT', 'principalId 不符合安全规则')
  }

  const store = new PanelFileStore(options.rootDir)
  let state: PanelPersistedState | null = null
  let queue: Promise<void> = Promise.resolve()

  function nowIso(): string {
    return new Date().toISOString()
  }

  function newId(): string {
    return randomUUID()
  }

  function exclusive<T>(task: () => Promise<T> | T): Promise<T> {
    const run = queue.then(task, task)
    queue = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  async function ensureState(): Promise<PanelPersistedState> {
    if (state) return state
    const loaded = store.load()
    state = loaded ?? emptyPanelState()
    return state
  }

  function pushActivity(
    draft: PanelPersistedState,
    entry: {
      action: string
      panelId?: string | null
      workId?: string | null
      requestId?: string | null
      summary: string
    },
  ): void {
    const seq = draft.nextActivitySeq + 1
    draft.nextActivitySeq = seq
    draft.activities.unshift({
      id: `act-${seq}`,
      at: nowIso(),
      action: entry.action,
      actor: principalId,
      panelId: entry.panelId ?? null,
      workId: entry.workId ?? null,
      requestId: entry.requestId ?? null,
      summary: truncateCodePoints(entry.summary, PANEL_LIMITS.activitySummary),
    })
    if (draft.activities.length > PANEL_LIMITS.maxActivities) {
      draft.activities.length = PANEL_LIMITS.maxActivities
    }
  }

  function appendPanelRevision(draft: PanelPersistedState, panel: PanelSpec): void {
    const history = draft.panelHistory[panel.id] ?? []
    history.push(panel)
    if (history.length > PANEL_LIMITS.maxPanelRevisions) {
      history.splice(0, history.length - PANEL_LIMITS.maxPanelRevisions)
    }
    draft.panelHistory[panel.id] = history
  }

  function replacePanel(draft: PanelPersistedState, panel: PanelSpec): void {
    const index = draft.panels.findIndex((item) => item.id === panel.id)
    if (index < 0) throw new PanelError('NOT_FOUND', '未找到对应面板')
    draft.panels[index] = panel
    appendPanelRevision(draft, panel)
  }

  function replaceWork(draft: PanelPersistedState, work: PanelWork): void {
    const index = draft.works.findIndex((item) => item.id === work.id)
    if (index < 0) throw new PanelError('NOT_FOUND', '未找到对应本次工作记录')
    draft.works[index] = work
  }

  /**
   * Serialized read-modify-write. The mutation applies to a clone; state is
   * only committed in memory after the atomic save succeeds. A successful
   * write with requestId is recorded for exact idempotent replay; the same
   * requestId with another action/param set conflicts.
   */
  async function mutate<T>(
    action: string,
    requestId: string | undefined,
    payload: unknown,
    apply: (draft: PanelPersistedState) => T,
  ): Promise<T> {
    return exclusive(async () => {
      const current = await ensureState()
      let fp: string | null = null
      if (requestId !== undefined) {
        fp = fingerprint(action, payload)
        const existing = current.requests.find((request) => request.requestId === requestId)
        if (existing) {
          if (existing.action !== action || existing.fingerprint !== fp) {
            throw new PanelError('REQUEST_CONFLICT', '同一 requestId 已用于不同操作或不同参数，请更换 requestId')
          }
          return structuredClone(existing.result) as T
        }
      }
      const draft = structuredClone(current)
      const result = apply(draft)
      const storedResult = structuredClone(result)
      if (requestId !== undefined && fp !== null) {
        draft.requests.push({ requestId, action, fingerprint: fp, result: storedResult })
        if (draft.requests.length > PANEL_LIMITS.maxRequests) {
          draft.requests.splice(0, draft.requests.length - PANEL_LIMITS.maxRequests)
        }
      }
      await store.save(draft)
      state = draft
      return structuredClone(storedResult)
    })
  }

  async function snapshot(): Promise<PanelSnapshot> {
    return exclusive(async () => {
      const current = await ensureState()
      return {
        panels: structuredClone(current.panels),
        works: structuredClone(current.works),
        activities: structuredClone(current.activities),
      }
    })
  }

  async function savePanel(raw: SavePanelInput): Promise<PanelSpec> {
    const input = parseSchema(SavePanelRequestSchema, raw)
    if (input.id === undefined && input.expectedRevision !== undefined) {
      throw new PanelError('INVALID_INPUT', '新建面板不需要 expectedRevision')
    }
    if (input.id !== undefined && input.expectedRevision === undefined) {
      throw new PanelError('INVALID_INPUT', '更新面板必须提供 expectedRevision')
    }
    const core = {
      name: input.name,
      description: input.description,
      kind: input.kind,
      scope: input.scope,
      projectId: input.projectId,
      pageId: input.pageId,
      sourceKind: input.sourceKind,
      fields: input.fields,
      blocks: input.blocks,
      roles: input.roles,
      steps: input.steps,
      defaultView: input.defaultView,
    }
    const requestId = input.requestId
    const payload = {
      id: input.id ?? null,
      expectedRevision: input.expectedRevision ?? null,
      ...core,
    }
    return mutate('panel.save', requestId, payload, (draft) => {
      const timestamp = nowIso()
      let saved: PanelSpec
      if (input.id !== undefined) {
        const current = requirePanel(draft, input.id)
        requireRevision(current.revision, input.expectedRevision!, '面板')
        if (current.archived) {
          throw new PanelError('REQUEST_CONFLICT', '面板已归档，不能直接编辑；请先恢复为未归档')
        }
        saved = {
          id: current.id,
          revision: current.revision + 1,
          ...core,
          pinned: current.pinned,
          archived: false,
          createdAt: current.createdAt,
          updatedAt: timestamp,
        }
        replacePanel(draft, saved)
      } else {
        if (draft.panels.length >= PANEL_LIMITS.maxPanels) {
          throw new PanelError('INVALID_INPUT', `面板数量已达上限（${PANEL_LIMITS.maxPanels}），请先归档或删除不需要的面板`)
        }
        const id = newId()
        saved = {
          id,
          revision: 1,
          ...core,
          pinned: false,
          archived: false,
          createdAt: timestamp,
          updatedAt: timestamp,
        }
        draft.panels.push(saved)
        draft.panelHistory[id] = [saved]
      }
      pushActivity(draft, {
        action: 'panel.save',
        panelId: saved.id,
        requestId,
        summary: `${input.id !== undefined ? '更新' : '新建'}面板修订 v${saved.revision}`,
      })
      return saved
    })
  }

  async function pinPanel(id: string, expectedRevision: number, pinned: boolean, requestId?: string): Promise<PanelSpec> {
    const parsed = parseSchema(PinPanelRequestSchema, {
      requestId: optionalRequestId(requestId),
      id,
      expectedRevision,
      pinned,
    })
    return mutate('panel.pin', requestId, { id: parsed.id, expectedRevision: parsed.expectedRevision, pinned: parsed.pinned }, (draft) => {
      const current = requirePanel(draft, parsed.id)
      requireRevision(current.revision, parsed.expectedRevision, '面板')
      if (parsed.pinned && current.archived) {
        throw new PanelError('REQUEST_CONFLICT', '面板已归档，不能固定到侧栏；请先恢复面板')
      }
      if (current.pinned === parsed.pinned) return current
      const saved: PanelSpec = {
        ...current,
        pinned: parsed.pinned,
        revision: current.revision + 1,
        updatedAt: nowIso(),
      }
      replacePanel(draft, saved)
      pushActivity(draft, {
        action: 'panel.pin',
        panelId: saved.id,
        requestId,
        summary: `${parsed.pinned ? '固定' : '取消固定'}面板 v${saved.revision}`,
      })
      return saved
    })
  }

  async function archivePanel(id: string, expectedRevision: number, archived: boolean, requestId?: string): Promise<PanelSpec> {
    const parsed = parseSchema(ArchivePanelRequestSchema, {
      requestId: optionalRequestId(requestId),
      id,
      expectedRevision,
      archived,
    })
    return mutate('panel.archive', requestId, { id: parsed.id, expectedRevision: parsed.expectedRevision, archived: parsed.archived }, (draft) => {
      const current = requirePanel(draft, parsed.id)
      requireRevision(current.revision, parsed.expectedRevision, '面板')
      if (current.archived === parsed.archived) return current
      const saved: PanelSpec = {
        ...current,
        archived: parsed.archived,
        revision: current.revision + 1,
        updatedAt: nowIso(),
      }
      replacePanel(draft, saved)
      pushActivity(draft, {
        action: 'panel.archive',
        panelId: saved.id,
        requestId,
        summary: `${parsed.archived ? '归档' : '恢复'}面板 v${saved.revision}`,
      })
      return saved
    })
  }

  async function duplicatePanel(id: string, name?: string, requestId?: string): Promise<PanelSpec> {
    const parsed = parseSchema(DuplicatePanelRequestSchema, {
      requestId: optionalRequestId(requestId),
      id,
      ...(name !== undefined ? { name } : {}),
    })
    return mutate('panel.duplicate', requestId, { id: parsed.id, name: parsed.name ?? null }, (draft) => {
      const source = requirePanel(draft, parsed.id)
      if (draft.panels.length >= PANEL_LIMITS.maxPanels) {
        throw new PanelError('INVALID_INPUT', `面板数量已达上限（${PANEL_LIMITS.maxPanels}），请先归档或删除不需要的面板`)
      }
      const timestamp = nowIso()
      const finalName =
        parsed.name !== undefined
          ? parsed.name
          : truncateCodePoints(`${source.name} 副本`, PANEL_LIMITS.name)
      const copy: PanelSpec = {
        ...structuredClone(source),
        id: newId(),
        revision: 1,
        name: finalName,
        pinned: false,
        archived: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      draft.panels.push(copy)
      draft.panelHistory[copy.id] = [copy]
      pushActivity(draft, {
        action: 'panel.duplicate',
        panelId: copy.id,
        requestId,
        summary: `复制面板为新修订 v1（源 v${source.revision}）`,
      })
      return copy
    })
  }

  async function deletePanel(id: string, expectedRevision: number, requestId?: string): Promise<PanelDeleteResult> {
    const parsed = parseSchema(DeletePanelRequestSchema, {
      requestId: optionalRequestId(requestId),
      id,
      expectedRevision,
    })
    return mutate('panel.delete', requestId, { id: parsed.id, expectedRevision: parsed.expectedRevision }, (draft) => {
      const current = requirePanel(draft, parsed.id)
      requireRevision(current.revision, parsed.expectedRevision, '面板')
      const workCount = draft.works.filter((work) => work.panelId === parsed.id).length
      if (workCount > 0) {
        throw new PanelError(
          'REQUEST_CONFLICT',
          `该面板还有 ${workCount} 份本次工作记录，不能删除；请改用归档，历史工作会继续保留`,
        )
      }
      draft.panels = draft.panels.filter((panel) => panel.id !== parsed.id)
      delete draft.panelHistory[parsed.id]
      pushActivity(draft, {
        action: 'panel.delete',
        panelId: parsed.id,
        requestId,
        summary: '删除无工作记录的面板',
      })
      return { id: parsed.id, deleted: true as const }
    })
  }

  async function proposalFromText(raw: ProposalFromTextInput): Promise<PanelProposal> {
    const input = parseSchema(ProposalFromTextRequestSchema, raw)
    return buildPanelProposalFromText({
      text: input.text,
      pageId: (input.pageId ?? null) as PageId | null,
    })
  }

  async function workCreate(raw: WorkCreateInput): Promise<PanelWork> {
    const input = parseSchema(WorkCreateRequestSchema, raw)
    const requestId = input.requestId
    const payload = {
      panelId: input.panelId,
      name: input.name ?? null,
      inputs: input.inputs ?? {},
      projectId: input.projectId === undefined ? '__inherit__' : input.projectId,
      personaId: input.personaId ?? null,
      productId: input.productId ?? null,
      channel: input.channel ?? null,
    }
    return mutate('work.create', requestId, payload, (draft) => {
      const panel = requirePanel(draft, input.panelId)
      if (panel.archived) {
        throw new PanelError('REQUEST_CONFLICT', '面板已归档，不能新建本次工作；请先恢复面板')
      }
      if (draft.works.length >= PANEL_LIMITS.maxWorks) {
        throw new PanelError('INVALID_INPUT', `本次工作数量已达上限（${PANEL_LIMITS.maxWorks}），请先归档旧工作`)
      }
      const inputs = validateWorkInputs(panel.fields, input.inputs ?? {})
      const timestamp = nowIso()
      const name = input.name ?? truncateCodePoints(`${panel.name} · 本次工作`, PANEL_LIMITS.workName)
      const projectId =
        input.projectId !== undefined ? input.projectId : panel.scope === 'project' ? panel.projectId : null
      const work: PanelWork = {
        id: newId(),
        revision: 1,
        panelId: panel.id,
        panelRevision: panel.revision,
        name,
        status: computeWorkStatus(panel, inputs),
        inputs,
        projectId,
        personaId: input.personaId ?? null,
        productId: input.productId ?? null,
        channel: input.channel ?? null,
        handoffText: '',
        conversationId: null,
        outputs: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      draft.works.push(work)
      pushActivity(draft, {
        action: 'work.create',
        panelId: panel.id,
        workId: work.id,
        requestId,
        summary: `新建本次工作（固定模板 v${panel.revision}）`,
      })
      return work
    })
  }

  async function workUpdate(raw: WorkUpdateInput): Promise<PanelWork> {
    const input = parseSchema(WorkUpdateRequestSchema, raw)
    const requestId = input.requestId
    const payload = {
      workId: input.workId,
      expectedRevision: input.expectedRevision,
      inputs: input.inputs === undefined ? '__omitted__' : input.inputs,
    }
    return mutate('work.update', requestId, payload, (draft) => {
      const work = requireWork(draft, input.workId)
      requireRevision(work.revision, input.expectedRevision, '本次工作')
      if (work.status === 'archived') {
        throw new PanelError('REQUEST_CONFLICT', '该本次工作已归档，不能修改输入')
      }
      if (input.inputs === undefined) return work
      const spec = specForWork(draft, work)
      if (!spec) throw new PanelError('NOT_FOUND', '本次工作引用的面板版本已不存在')
      const inputs = validateWorkInputs(spec.fields, input.inputs)
      if (isDeepStrictEqual(work.inputs, inputs)) return work
      const updated: PanelWork = {
        ...work,
        inputs,
        status: computeWorkStatus(spec, inputs),
        revision: work.revision + 1,
        updatedAt: nowIso(),
      }
      replaceWork(draft, updated)
      pushActivity(draft, {
        action: 'work.update',
        panelId: work.panelId,
        workId: work.id,
        requestId,
        summary: `更新本次输入（修订 v${updated.revision}）`,
      })
      return updated
    })
  }

  async function workHandoff(raw: WorkHandoffInput): Promise<PanelWork> {
    const input = parseSchema(WorkHandoffRequestSchema, raw)
    const requestId = input.requestId
    const payload = {
      workId: input.workId,
      expectedRevision: input.expectedRevision,
      text: input.text,
      conversationId: input.conversationId === undefined ? '__keep__' : input.conversationId,
    }
    return mutate('work.handoff', requestId, payload, (draft) => {
      const work = requireWork(draft, input.workId)
      requireRevision(work.revision, input.expectedRevision, '本次工作')
      if (work.status === 'archived') {
        throw new PanelError('REQUEST_CONFLICT', '该本次工作已归档，不能记录交接')
      }
      const conversationId = input.conversationId === undefined ? work.conversationId : input.conversationId
      if (work.handoffText === input.text && work.conversationId === conversationId) return work
      const updated: PanelWork = {
        ...work,
        handoffText: input.text,
        conversationId,
        revision: work.revision + 1,
        updatedAt: nowIso(),
      }
      replaceWork(draft, updated)
      pushActivity(draft, {
        action: 'work.handoff',
        panelId: work.panelId,
        workId: work.id,
        requestId,
        summary: `保存交接文本（${[...input.text].length} 字，修订 v${updated.revision}）`,
      })
      return updated
    })
  }

  async function workReceive(raw: WorkReceiveInput): Promise<PanelWorkReceiveResult> {
    const input = parseSchema(WorkReceiveRequestSchema, raw)
    const requestId = input.requestId
    const payload = {
      workId: input.workId,
      expectedRevision: input.expectedRevision,
      slot: input.slot,
      text: input.text,
      source: input.source ?? null,
    }
    return mutate('work.receive', requestId, payload, (draft) => {
      const work = requireWork(draft, input.workId)
      requireRevision(work.revision, input.expectedRevision, '本次工作')
      if (work.status === 'archived') {
        throw new PanelError('REQUEST_CONFLICT', '该本次工作已归档，不能接收交付')
      }
      const spec = specForWork(draft, work)
      if (!spec) throw new PanelError('NOT_FOUND', '本次工作引用的面板版本已不存在')
      const allowedSlots = declaredOutputSlots(spec)
      if (!allowedSlots.includes(input.slot)) {
        throw new PanelError(
          'INVALID_INPUT',
          `未登记的交付槽 "${input.slot}"；该面板可用槽位：${allowedSlots.join('、') || '无'}`,
        )
      }
      if (work.outputs.length >= PANEL_LIMITS.outputs) {
        throw new PanelError('INVALID_INPUT', `交付记录已达上限（${PANEL_LIMITS.outputs}），请新开本次工作`)
      }
      const timestamp = nowIso()
      const output: PanelOutput = {
        slot: input.slot,
        text: input.text,
        source: input.source ?? principalId,
        updatedAt: timestamp,
      }
      const outputs = [...work.outputs, output]
      const slotVersion = outputs.filter((entry) => entry.slot === output.slot).length
      const updated: PanelWork = {
        ...work,
        outputs,
        revision: work.revision + 1,
        updatedAt: timestamp,
      }
      replaceWork(draft, updated)
      pushActivity(draft, {
        action: 'work.receive',
        panelId: work.panelId,
        workId: work.id,
        requestId,
        summary: `接收交付到槽位 ${output.slot}（第 ${slotVersion} 版）`,
      })
      return { work: updated, output, slotVersion }
    })
  }

  async function workList(raw?: WorkListInput): Promise<PanelWork[]> {
    const query = parseSchema(WorkListRequestSchema, raw ?? {})
    return exclusive(async () => {
      const current = await ensureState()
      const filtered = current.works.filter((work) => {
        if (query.panelId !== undefined && work.panelId !== query.panelId) return false
        if (query.projectId !== undefined && work.projectId !== query.projectId) return false
        if (query.status !== undefined && work.status !== query.status) return false
        return true
      })
      const sorted = [...filtered].sort((a, b) => {
        const updated = b.updatedAt.localeCompare(a.updatedAt)
        if (updated !== 0) return updated
        return b.createdAt.localeCompare(a.createdAt)
      })
      return structuredClone(sorted)
    })
  }

  async function workGet(id: string): Promise<PanelWork> {
    const input = parseSchema(WorkGetRequestSchema, { workId: id })
    return exclusive(async () => {
      const current = await ensureState()
      return structuredClone(requireWork(current, input.workId))
    })
  }

  async function workArchive(id: string, expectedRevision: number, requestId?: string): Promise<PanelWork> {
    const parsed = parseSchema(WorkArchiveRequestSchema, {
      requestId: optionalRequestId(requestId),
      workId: id,
      expectedRevision,
    })
    return mutate('work.archive', requestId, { workId: parsed.workId, expectedRevision: parsed.expectedRevision }, (draft) => {
      const work = requireWork(draft, parsed.workId)
      requireRevision(work.revision, parsed.expectedRevision, '本次工作')
      if (work.status === 'archived') return work
      const updated: PanelWork = {
        ...work,
        status: 'archived',
        revision: work.revision + 1,
        updatedAt: nowIso(),
      }
      replaceWork(draft, updated)
      pushActivity(draft, {
        action: 'work.archive',
        panelId: work.panelId,
        workId: work.id,
        requestId,
        summary: `归档本次工作（修订 v${updated.revision}）`,
      })
      return updated
    })
  }

  async function activity(limit?: number): Promise<PanelActivity[]> {
    const input = parseSchema(ActivityRequestSchema, limit === undefined ? {} : { limit })
    return exclusive(async () => {
      const current = await ensureState()
      const max = input.limit ?? 100
      return structuredClone(current.activities.slice(0, max))
    })
  }

  return {
    snapshot,
    savePanel,
    pinPanel,
    archivePanel,
    duplicatePanel,
    deletePanel,
    proposalFromText,
    workCreate,
    workUpdate,
    workHandoff,
    workReceive,
    workList,
    workGet,
    workArchive,
    activity,
  }
}
