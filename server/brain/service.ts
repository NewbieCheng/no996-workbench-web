import { randomBytes, randomUUID } from 'node:crypto'
import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import * as C from '../../shared/brain-contract.ts'
import { BrainError, conflict, corrupted, invalid, notFound, storageUnavailable } from './errors.ts'
import {
  atomicWriteFile,
  brainPaths,
  readTextIfExists,
  removeFileIfExists,
  renderDocumentMarkdown,
  sha256Hex,
  writeIfChanged,
} from './fs.ts'
import type { BrainPaths } from './fs.ts'
import {
  PersistedBrainStateSchema,
  TombstoneFileSchema,
  createInitialState,
} from './state.ts'
import type { PersistedBrainState } from './state.ts'
import { buildFtsQuery, memoryIndexStatus, readMemoryIndexRevision, rebuildMemoryIndex, searchMemoryIndex } from './search-index.ts'
import type { MemoryIndexDocument } from './search-index.ts'

/**
 * One optional starter document. It is validated and materialized through the
 * exact same draft/patch/template pipeline as a user-created memory.
 */
export type BrainStarterDocument = C.BrainEditablePatch & { title: string; body: string }

export interface BrainServiceOptions {
  rootDir: string
  principalId: string
  /** Optional disposable FTS cache path. When omitted, search stays linear-scan. */
  searchIndexPath?: string
  /**
   * Optional starter documents written once, only when the vault is completely
   * blank. Omitted or empty keeps the historical empty-vault behavior.
   */
  starterDocuments?: readonly BrainStarterDocument[]
}

const PATCH_KEYS = [
  'type',
  'title',
  'body',
  'scope',
  'projectId',
  'bindings',
  'templateKey',
  'templateVersion',
  'authority',
  'attribution',
  'privacy',
  'confidence',
  'validFrom',
  'validTo',
  'tags',
  'sources',
  'revisionNote',
] as const

const DIFF_FIELDS = [
  'type',
  'title',
  'body',
  'scope',
  'projectId',
  'bindings',
  'templateKey',
  'templateVersion',
  'authority',
  'attribution',
  'privacy',
  'confidence',
  'validFrom',
  'validTo',
  'tags',
  'sources',
] as const

const REMOVE_SCOPE_NOTE =
  '永久删除只覆盖工作台受控的记忆库；聊天原文、DSH 历史、外部编辑器副本、离线旧备份与物理介质不在删除范围内。删除不可恢复。'

type WriteMetaInput = { requestId?: string; idempotencyKey?: string }
type DocumentBody = Omit<C.BrainDocument, 'hash'>

interface WriteOutcome<T> {
  result: T
  project?: C.BrainDocument[]
  removeDocs?: string[]
}

function nowIso(): string {
  return new Date().toISOString()
}

function toIso(value: string): string {
  return new Date(value).toISOString()
}

function newId(prefix: string): string {
  return `${prefix}${randomUUID()}`
}

function parseInput<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (!parsed.success) throw invalid('请求参数不合法，请检查必填字段与取值')
  return parsed.data
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null'
    return JSON.stringify(value) ?? 'null'
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item === undefined ? null : item)).join(',')}]`
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${stableStringify(entryValue)}`).join(',')}}`
}

function stripHash(doc: C.BrainDocument): DocumentBody {
  const { hash: _hash, ...rest } = doc
  return rest
}

function computeDocHash(doc: DocumentBody): string {
  return sha256Hex(stableStringify(doc))
}

function sealDocument(doc: DocumentBody): C.BrainDocument {
  return { ...doc, hash: computeDocHash(doc) }
}

function normalizeBindings(input?: C.BrainBindings | C.BrainBindingsPatch | null): C.BrainBindings {
  const result: C.BrainBindings = {}
  if (!input) return result
  for (const key of C.BRAIN_BINDING_KEYS) {
    const value = input[key]
    if (typeof value === 'string' && value.length > 0) result[key] = value
  }
  return result
}

function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const tag of tags) {
    const trimmed = tag.trim()
    if (trimmed.length === 0 || seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
  }
  return result.slice(0, C.BRAIN_MAX_TAGS)
}

function normalizeSources(sources: readonly { kind: C.BrainSourceKind; text?: string }[]): C.BrainSource[] {
  return sources.map((source) => ({ kind: source.kind, text: source.text ?? '' }))
}

function editableFromDocument(doc: C.BrainDocument): C.BrainDocumentDraft {
  return {
    type: doc.type,
    title: doc.title,
    body: doc.body,
    scope: doc.scope,
    projectId: doc.projectId,
    bindings: normalizeBindings(doc.bindings),
    templateKey: doc.templateKey,
    templateVersion: doc.templateVersion,
    authority: doc.authority === 'policy_auto' ? 'user_confirmed' : doc.authority,
    attribution: doc.attribution,
    privacy: doc.privacy,
    confidence: doc.confidence,
    validFrom: doc.validFrom,
    validTo: doc.validTo,
    tags: [...doc.tags],
    sources: normalizeSources(doc.sources),
    revisionNote: doc.revisionNote,
  }
}

function findTemplateIn(
  customTemplates: readonly C.BrainTemplate[],
  key: string,
): C.BrainTemplate | null {
  const builtin = C.BRAIN_BUILTIN_TEMPLATES.find((template) => template.key === key)
  if (builtin) return builtin
  return customTemplates.find((template) => template.key === key) ?? null
}

function applyEditablePatch(
  base: C.BrainDocumentDraft,
  patch: C.BrainEditablePatch,
  lookup: (key: string) => C.BrainTemplate,
  opts: { isNew: boolean },
): C.BrainDocumentDraft {
  const next: C.BrainDocumentDraft = {
    ...base,
    bindings: { ...base.bindings },
    tags: [...base.tags],
    sources: base.sources.map((source) => ({ ...source })),
  }
  if (patch.type !== undefined) next.type = patch.type
  if (patch.title !== undefined) next.title = patch.title.trim()
  if (patch.body !== undefined) next.body = patch.body
  if (patch.scope !== undefined) next.scope = patch.scope
  if (patch.projectId !== undefined) next.projectId = patch.projectId
  if (patch.bindings !== undefined) next.bindings = normalizeBindings(patch.bindings)
  const templateKeyExplicit = patch.templateKey !== undefined
  if (patch.templateKey !== undefined) next.templateKey = patch.templateKey
  if (patch.templateVersion !== undefined) next.templateVersion = patch.templateVersion
  if (patch.authority !== undefined) next.authority = patch.authority
  if (patch.attribution !== undefined) next.attribution = patch.attribution
  if (patch.privacy !== undefined) next.privacy = patch.privacy
  if (patch.confidence !== undefined) next.confidence = patch.confidence
  if (patch.validFrom !== undefined) next.validFrom = toIso(patch.validFrom)
  if (patch.validTo !== undefined) next.validTo = patch.validTo === null ? null : toIso(patch.validTo)
  if (patch.tags !== undefined) next.tags = normalizeTags(patch.tags)
  if (patch.sources !== undefined) next.sources = normalizeSources(patch.sources)
  if (patch.revisionNote !== undefined) next.revisionNote = patch.revisionNote

  if (opts.isNew && !templateKeyExplicit && patch.type !== undefined && C.BRAIN_BUILTIN_TEMPLATE_KEYS.includes(patch.type)) {
    next.templateKey = patch.type
  }
  const template = lookup(next.templateKey)
  if (opts.isNew && patch.templateVersion === undefined) next.templateVersion = template.version
  if (!opts.isNew && templateKeyExplicit && patch.templateVersion === undefined) next.templateVersion = template.version

  if (next.title.trim().length === 0) throw invalid('标题不能为空')
  if (next.scope !== 'project') {
    if (patch.projectId !== undefined && patch.projectId !== null) throw invalid('仅项目范围可设置 projectId')
    next.projectId = null
  } else if (!next.projectId) {
    throw invalid('项目范围必须提供 projectId')
  }
  if (next.validTo !== null && Date.parse(next.validTo) <= Date.parse(next.validFrom)) {
    throw invalid('validTo 必须晚于 validFrom')
  }
  return next
}

function addSourceEntry(
  draft: C.BrainDocumentDraft,
  kind: C.BrainSourceKind,
  text: string,
): C.BrainDocumentDraft {
  if (draft.sources.some((source) => source.kind === kind && source.text === text)) return draft
  if (draft.sources.length >= C.BRAIN_MAX_SOURCES) throw invalid('来源数量超过上限')
  return { ...draft, sources: [...draft.sources.map((source) => ({ ...source })), { kind, text }] }
}

function contentEqualIgnoringNoteAndStatus(a: C.BrainDocumentDraft, b: C.BrainDocumentDraft): boolean {
  const pick = (draft: C.BrainDocumentDraft): Record<string, unknown> => {
    const result: Record<string, unknown> = {}
    for (const field of DIFF_FIELDS) result[field] = (draft as unknown as Record<string, unknown>)[field]
    return result
  }
  return stableStringify(pick(a)) === stableStringify(pick(b))
}

function buildDocument(params: {
  draft: C.BrainDocumentDraft
  id: string
  revision: number
  previousRevision: number | null
  status: C.BrainDocumentStatus
  createdAt: string
  updatedAt: string
  restoredFrom: number | null
}): C.BrainDocument {
  const { draft } = params
  const body: DocumentBody = {
    id: params.id,
    revision: params.revision,
    previousRevision: params.previousRevision,
    type: draft.type,
    title: draft.title.trim(),
    body: draft.body,
    status: params.status,
    scope: draft.scope,
    projectId: draft.scope === 'project' ? draft.projectId : null,
    bindings: normalizeBindings(draft.bindings),
    templateKey: draft.templateKey,
    templateVersion: draft.templateVersion,
    authority: draft.authority,
    attribution: draft.attribution,
    privacy: draft.privacy,
    confidence: draft.confidence,
    createdAt: params.createdAt,
    updatedAt: params.updatedAt,
    validFrom: draft.validFrom,
    validTo: draft.validTo,
    tags: normalizeTags(draft.tags),
    sources: normalizeSources(draft.sources),
    revisionNote: draft.revisionNote,
    restoredFrom: params.restoredFrom,
  }
  return sealDocument(body)
}

function metaFromDocument(doc: C.BrainDocument): C.BrainRevisionMeta {
  return {
    id: doc.id,
    revision: doc.revision,
    previousRevision: doc.previousRevision,
    hash: doc.hash,
    type: doc.type,
    title: doc.title,
    status: doc.status,
    authority: doc.authority,
    attribution: doc.attribution,
    privacy: doc.privacy,
    confidence: doc.confidence,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    revisionNote: doc.revisionNote,
    restoredFrom: doc.restoredFrom,
  }
}

function makeDiff(base: C.BrainDocument, proposed: C.BrainDocumentDraft): C.BrainProposalDiff {
  const before = editableFromDocument(base)
  const changes: C.BrainProposalDiffChange[] = []
  for (const field of DIFF_FIELDS) {
    const beforeValue = (before as unknown as Record<string, unknown>)[field]
    const afterValue = (proposed as unknown as Record<string, unknown>)[field]
    if (stableStringify(beforeValue) !== stableStringify(afterValue)) {
      changes.push({
        field,
        before: beforeValue === undefined ? null : JSON.parse(JSON.stringify(beforeValue)) as unknown,
        after: afterValue === undefined ? null : JSON.parse(JSON.stringify(afterValue)) as unknown,
      })
    }
  }
  return { baseRevision: base.revision, changes }
}

function mergePatches(
  existing: C.BrainEditablePatch | null,
  incoming: C.BrainEditablePatch | undefined,
): C.BrainEditablePatch | null {
  if (!incoming) return existing
  if (!existing) return incoming
  return { ...existing, ...incoming }
}

function engineStatus(searchIndexPath: string | null): C.BrainEngineStatus {
  let indexState: 'not_built' | 'ready' | 'dirty' = 'not_built'
  if (searchIndexPath !== null) {
    try {
      indexState = memoryIndexStatus(searchIndexPath)
    } catch {
      indexState = 'dirty'
    }
  }
  return {
    mode: 'local',
    state: indexState === 'dirty' ? 'degraded' : 'ready',
    version: 'local-files-v1',
    pluginConnected: false,
    semanticSearch: false,
    autoCaptureActive: false,
    idleReviewActive: false,
    strategy: 'local-manual',
    searchBackend: searchIndexPath === null ? 'in-process-scan' : 'sqlite-fts5',
    indexState,
    supportedModes: ['current', 'history'],
    lastErrorCode: indexState === 'dirty' ? 'SEARCH_INDEX_DIRTY' : null,
  }
}

function byUpdatedDesc(a: { updatedAt: string; id: string }, b: { updatedAt: string; id: string }): number {
  const delta = Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
  if (delta !== 0) return delta
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

function privacyRank(privacy: C.BrainPrivacy): number {
  switch (privacy) {
    case 'private':
      return 0
    case 'internal':
      return 1
    case 'public':
    default:
      return 2
  }
}

function stricterPrivacy(a: C.BrainPrivacy, b: C.BrainPrivacy): C.BrainPrivacy {
  return privacyRank(a) <= privacyRank(b) ? a : b
}

function isCurrentlyValid(doc: { validFrom: string; validTo: string | null }, nowMs: number): boolean {
  return Date.parse(doc.validFrom) <= nowMs && (doc.validTo === null || nowMs < Date.parse(doc.validTo))
}

function makeSnippet(body: string, terms: readonly string[]): string {
  const normalized = body.toLowerCase()
  let index = -1
  for (const term of terms) {
    const at = normalized.indexOf(term)
    if (at >= 0 && (index < 0 || at < index)) index = at
  }
  let start = 0
  let end = Math.min(body.length, 160)
  if (index >= 0) {
    start = Math.max(0, index - 40)
    end = Math.min(body.length, index + 120)
  }
  let text = body.slice(start, end).replace(/\s+/g, ' ').trim()
  if (start > 0) text = `…${text}`
  if (end < body.length) text = `${text}…`
  return text
}

function normalizeTemplateFields(fields: readonly z.infer<typeof C.BrainTemplateFieldInputSchema>[]): C.BrainTemplateField[] {
  const seen = new Set<string>()
  return fields.map((field) => {
    if (seen.has(field.key)) throw invalid('模板字段键不能重复')
    seen.add(field.key)
    if (field.options !== undefined && field.kind !== 'select') throw invalid('仅 select 字段可以设置 options')
    const normalized: C.BrainTemplateField = { key: field.key, label: field.label, kind: field.kind, required: field.required }
    if (field.options !== undefined) normalized.options = [...field.options]
    return normalized
  })
}

function extractPatch(input: Record<string, unknown>): C.BrainEditablePatch {
  const patch: Record<string, unknown> = {}
  for (const key of PATCH_KEYS) {
    const value = input[key]
    if (value !== undefined) patch[key] = value
  }
  return patch as C.BrainEditablePatch
}

function assertStateIntegrity(state: PersistedBrainState): void {
  for (const [key, doc] of Object.entries(state.documents)) {
    if (key !== doc.id) throw corrupted()
    const versions = state.revisions[key]
    if (!versions || versions.length !== doc.revision) throw corrupted()
    for (let index = 0; index < versions.length; index += 1) {
      const version = versions[index] as C.BrainDocument
      if (version.id !== doc.id || version.revision !== index + 1) throw corrupted()
      if (index === 0 ? version.previousRevision !== null : version.previousRevision !== index) throw corrupted()
      if (computeDocHash(stripHash(version)) !== version.hash) throw corrupted()
    }
    if (stableStringify(versions[versions.length - 1]) !== stableStringify(doc)) throw corrupted()
  }
  for (const key of Object.keys(state.revisions)) {
    if (!(key in state.documents)) throw corrupted()
  }
  for (const template of state.customTemplates) {
    if (template.builtIn || C.BRAIN_BUILTIN_TEMPLATE_KEYS.includes(template.key)) throw corrupted()
  }
  for (const [key, entity] of Object.entries(state.entities)) {
    if (key !== entity.id) throw corrupted()
  }
  for (const [key, proposal] of Object.entries(state.proposals)) {
    if (key !== proposal.id) throw corrupted()
  }
}

export interface BrainService {
  snapshot(): Promise<C.BrainSnapshot>
  saveDocument(input: C.BrainDocumentSaveRequest): Promise<C.BrainSaveResult>
  archive(input: C.BrainArchiveRequest): Promise<C.BrainDocumentResult>
  archive(id: string, expectedRevision: number, archived?: boolean): Promise<C.BrainDocumentResult>
  restore(input: C.BrainRestoreRequest): Promise<C.BrainDocumentResult>
  restore(id: string, targetRevision: number, expectedRevision: number): Promise<C.BrainDocumentResult>
  history(ref: string | C.BrainHistoryRequest): Promise<C.BrainHistory>
  deletePreview(input: C.BrainDeletePreviewRequest): Promise<C.BrainDeletePreview>
  deletePreview(id: string, expectedRevision: number, expectedHash: string): Promise<C.BrainDeletePreview>
  deleteConfirm(input: C.BrainDeleteConfirmRequest): Promise<C.BrainDeleteConfirmResult>
  deleteConfirm(
    id: string,
    ticket: string,
    meta?: { requestId?: string; idempotencyKey?: string },
  ): Promise<C.BrainDeleteConfirmResult>
  proposalCreate(input: C.BrainProposalCreateRequest): Promise<C.BrainProposalCreateResult>
  proposalReview(input: C.BrainProposalReviewRequest): Promise<C.BrainProposalReviewResult>
  proposalReview(
    proposalId: string,
    decision: 'accept' | 'reject',
    overrides?: C.BrainEditablePatch,
  ): Promise<C.BrainProposalReviewResult>
  entity(input: C.BrainEntityRequest): Promise<C.BrainEntityResult>
  entity(
    action: 'create' | 'rename' | 'archive',
    input: Omit<C.BrainEntityRequest, 'action'>,
  ): Promise<C.BrainEntityResult>
  templateSave(input: C.BrainTemplateSaveRequest): Promise<C.BrainTemplateSaveResult>
  search(input: C.BrainSearchRequest): Promise<C.BrainSearchResult>
  contextPreview(input: C.BrainContextPreviewRequest): Promise<C.BrainContextPreviewResult>
  settingsSave(input: C.BrainSettingsSaveRequest): Promise<C.BrainSettingsResult>
  activity(input?: C.BrainActivityRequest): Promise<C.BrainActivityResult>
  status(): Promise<C.BrainStatus>
}

export class BrainLibrary {
  readonly paths: BrainPaths
  readonly principalId: string
  private state: PersistedBrainState | null = null
  private loaded = false
  private loading: Promise<void> | null = null
  private readonly searchIndexPath: string | null
  private readonly starterDocuments: readonly BrainStarterDocument[]

  constructor(
    rootDir: string,
    principalId: string,
    searchIndexPath?: string,
    starterDocuments: readonly BrainStarterDocument[] = [],
  ) {
    this.paths = brainPaths(rootDir)
    this.principalId = principalId
    this.searchIndexPath = typeof searchIndexPath === 'string' && searchIndexPath.trim().length > 0
      ? searchIndexPath
      : null
    const provided = Array.isArray(starterDocuments) ? starterDocuments : []
    this.starterDocuments = provided.map((doc) => structuredClone(doc))
  }

  private get s(): PersistedBrainState {
    if (!this.state) throw storageUnavailable()
    return this.state
  }

  private templateLookup(key: string): C.BrainTemplate {
    const template = findTemplateIn(this.s.customTemplates, key)
    if (!template) throw invalid(`模板 ${key} 不存在或不可用`)
    return template
  }

  private allTemplates(): C.BrainTemplate[] {
    return [
      ...C.BRAIN_BUILTIN_TEMPLATES.map((template) => structuredClone(template)),
      ...this.s.customTemplates.map((template) => structuredClone(template)),
    ]
  }

  private sortedEntities(): C.BrainEntity[] {
    return Object.values(this.s.entities).sort((a, b) => {
      const delta = Date.parse(a.createdAt) - Date.parse(b.createdAt)
      if (delta !== 0) return delta
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
    })
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return
    if (!this.loading) {
      this.loading = this.load().finally(() => {
        this.loading = null
      })
    }
    await this.loading
  }

  private async cleanupTmpFiles(dir: string): Promise<void> {
    let entries: string[] = []
    try {
      entries = await readdir(dir)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    for (const name of entries) {
      if (/\.(json|md)\.[0-9]+\.[0-9a-f]{12}\.tmp$/.test(name)) {
        await removeFileIfExists(join(dir, name))
      }
    }
  }

  private async load(): Promise<void> {
    this.loaded = false
    this.state = null
    try {
      const paths = this.paths
      await mkdir(paths.stateDir, { recursive: true })
      await mkdir(paths.tombstonesDir, { recursive: true })
      await mkdir(paths.memoryDir, { recursive: true })
      await this.cleanupTmpFiles(paths.stateDir)
      await this.cleanupTmpFiles(paths.memoryDir)

      const raw = await readTextIfExists(paths.statePath)
      let state: PersistedBrainState
      let needsSave = false
      if (raw === null) {
        const existingDocs = (await readdir(paths.memoryDir)).filter((name) => name.endsWith('.md'))
        if (existingDocs.length > 0) {
          throw corrupted('状态文件缺失，但记忆目录仍存在文档；为避免覆盖，已停止初始化，请从备份恢复状态文件')
        }
        state = createInitialState({
          vaultId: newId('vault_'),
          ownerPrincipalId: this.principalId,
          now: nowIso(),
        })
        needsSave = true
      } else {
        let parsed: unknown
        try {
          parsed = JSON.parse(raw) as unknown
        } catch {
          throw corrupted()
        }
        const result = PersistedBrainStateSchema.safeParse(parsed)
        if (!result.success) throw corrupted()
        if (result.data.ownerPrincipalId !== this.principalId) {
          throw conflict('该记忆库属于其他本地身份，当前身份不能访问', 'none')
        }
        assertStateIntegrity(result.data)
        state = result.data
      }
      this.state = state

      // 启动恢复 1：先合并持久墓碑（.brain/tombstones），损坏则拒绝加载而不是忽略封禁。
      let entries: string[] = []
      try {
        entries = await readdir(paths.tombstonesDir)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
      for (const name of entries) {
        if (!name.endsWith('.json')) continue
        const base = name.slice(0, -'.json'.length)
        if (!C.BrainDocumentIdSchema.safeParse(base).success) continue
        const content = await readTextIfExists(join(paths.tombstonesDir, name))
        if (content === null) continue
        let parsedFile: unknown
        try {
          parsedFile = JSON.parse(content) as unknown
        } catch {
          throw corrupted('删除封禁记录损坏，已停止加载以避免复活已删除内容')
        }
        const fileResult = TombstoneFileSchema.safeParse(parsedFile)
        if (!fileResult.success || fileResult.data.id !== base) {
          throw corrupted('删除封禁记录损坏，已停止加载以避免复活已删除内容')
        }
        if (!state.tombstones[base]) {
          state.tombstones[base] = {
            id: base,
            deletedAt: fileResult.data.deletedAt,
            lastRevision: fileResult.data.lastRevision,
            lastHash: fileResult.data.lastHash,
          }
          needsSave = true
        }
      }

      // 启动恢复 2：把状态里登记但磁盘缺失的墓碑补写回去，确保封禁持久。
      for (const tombstone of Object.values(state.tombstones)) {
        const tombstonePath = join(paths.tombstonesDir, `${tombstone.id}.json`)
        const existing = await readTextIfExists(tombstonePath)
        if (existing === null) {
          await atomicWriteFile(
            tombstonePath,
            JSON.stringify({ version: 1, ...tombstone }, null, 2),
          )
        }
      }

      // 启动恢复 3：清理被墓碑封禁的文档/版本/相关候选/内容型回执。
      if (this.purgeTombstonedInState()) needsSave = true
      if (this.pruneTickets()) needsSave = true

      // 仅对从未产生过任何内容的空白库播种初始记忆；已有数据或删除痕迹的库不覆盖、不复活。
      if (this.seedStarterDocuments()) needsSave = true

      // 启动恢复 4：清理已删除文档的投影，按状态重投影全部头版本。
      for (const id of Object.keys(state.tombstones)) {
        if (C.BrainDocumentIdSchema.safeParse(id).success) {
          await removeFileIfExists(join(paths.memoryDir, `${id}.md`))
        }
      }
      for (const doc of Object.values(state.documents)) {
        await writeIfChanged(join(paths.memoryDir, `${doc.id}.md`), renderDocumentMarkdown(doc))
      }
      if (needsSave) {
        await atomicWriteFile(paths.statePath, JSON.stringify(state))
      }
      this.loaded = true
    } catch (error) {
      this.state = null
      this.loaded = false
      if (error instanceof BrainError) throw error
      throw storageUnavailable('记忆库当前无法读写，请检查数据目录后重试')
    }
  }

  /** 仅当 documents/revisions/proposals/activities/tombstones/deleteTickets/consumedTickets 全空时为 true。 */
  private isBlankForStarter(): boolean {
    const state = this.s
    return Object.keys(state.documents).length === 0
      && Object.keys(state.revisions).length === 0
      && Object.keys(state.proposals).length === 0
      && state.activities.length === 0
      && Object.keys(state.tombstones).length === 0
      && state.deleteTickets.length === 0
      && Object.keys(state.consumedTickets).length === 0
  }

  /**
   * 把可选 starter documents 写入空白初始库。每篇都走 freshDraft →
   * applyEditablePatch → templateLookup → newDocumentFromDraft，随后像普通新建
   * 一样写入 documents/revisions、推进 snapshotRevision 并记录 document.created。
   * 调用方负责在返回 true 时持久化 state，并在 load 末尾重投影全部头版本。
   */
  private seedStarterDocuments(): boolean {
    if (this.starterDocuments.length === 0 || !this.isBlankForStarter()) return false
    const state = this.s
    const now = nowIso()
    for (const starter of this.starterDocuments) {
      const draft = applyEditablePatch(
        this.freshDraft(now),
        starter,
        (key) => this.templateLookup(key),
        { isNew: true },
      )
      const doc = this.newDocumentFromDraft(draft, now, 'active')
      this.storeNewDocument(doc)
      state.snapshotRevision += 1
      this.pushActivity('document.created', '初始化初始记忆，可直接修改或删除', {
        documentId: doc.id,
        revision: 1,
      })
    }
    state.updatedAt = now
    return true
  }

  /** 移除所有被墓碑封禁对象的内容与相关候选；只留不含正文的操作事实（活动/墓碑）。 */
  private purgeTombstonedInState(): boolean {
    const state = this.state
    if (!state) return false
    const ids = Object.keys(state.tombstones)
    if (ids.length === 0) return false
    let changed = false
    for (const id of ids) {
      if (state.documents[id]) {
        delete state.documents[id]
        changed = true
      }
      if (state.revisions[id]) {
        delete state.revisions[id]
        changed = true
      }
      for (const proposal of Object.values(state.proposals)) {
        if (proposal.targetId === id || proposal.acceptedDocumentId === id) {
          delete state.proposals[proposal.id]
          changed = true
        }
      }
      const ticketsBefore = state.deleteTickets.length
      state.deleteTickets = state.deleteTickets.filter((ticket) => ticket.documentId !== id)
      if (state.deleteTickets.length !== ticketsBefore) changed = true
      // consumedTickets 只保存不含正文的删除回执，用于一次性票据的幂等重放，不随清理删除。
      for (const [key, record] of Object.entries(state.idempotency)) {
        if (record.operation === 'document.deleteConfirm') continue
        let serialized = ''
        try {
          serialized = JSON.stringify(record.result) ?? ''
        } catch {
          serialized = ''
        }
        if (serialized.includes(id)) {
          delete state.idempotency[key]
          changed = true
        }
      }
    }
    return changed
  }

  private pruneTickets(): boolean {
    const state = this.state
    if (!state) return false
    const nowMs = Date.now()
    let changed = false
    const kept = state.deleteTickets.filter(
      (ticket) => ticket.consumedAt === null && Date.parse(ticket.expiresAt) > nowMs,
    )
    if (kept.length !== state.deleteTickets.length) {
      state.deleteTickets = kept.slice(-20)
      changed = true
    }
    const consumed = Object.entries(state.consumedTickets)
    if (consumed.length > 20) {
      consumed.sort(([, a], [, b]) => Date.parse(a.consumedAt) - Date.parse(b.consumedAt))
      for (const [hash] of consumed.slice(0, consumed.length - 20)) {
        delete state.consumedTickets[hash]
      }
      changed = true
    }
    return changed
  }

  private async safeCommit(project?: C.BrainDocument[], removeDocs?: string[]): Promise<void> {
    try {
      this.pruneTickets()
      this.s.updatedAt = nowIso()
      await atomicWriteFile(this.paths.statePath, JSON.stringify(this.s))
    } catch (error) {
      this.loaded = false
      this.state = null
      throw storageUnavailable('记忆库写入失败，请稍后重试')
    }
    try {
      for (const doc of project ?? []) {
        await writeIfChanged(join(this.paths.memoryDir, `${doc.id}.md`), renderDocumentMarkdown(doc))
      }
      for (const id of removeDocs ?? []) {
        await removeFileIfExists(join(this.paths.memoryDir, `${id}.md`))
      }
    } catch (error) {
      // 状态已经提交；下一次加载会按状态重投影。让后续操作重新读取磁盘。
      this.loaded = false
      this.state = null
      throw storageUnavailable('记忆库文档投影写入失败，请稍后重试')
    }
  }

  private pushActivity(
    kind: C.BrainActivityKind,
    summary: string,
    refs: {
      documentId?: string | null
      revision?: number | null
      proposalId?: string | null
      entityId?: string | null
      templateKey?: string | null
    } = {},
  ): void {
    const state = this.s
    state.activitySeq += 1
    const seq = state.activitySeq
    const activity: C.BrainActivity = {
      id: `act_${seq}`,
      seq,
      at: nowIso(),
      kind,
      summary,
      documentId: refs.documentId ?? null,
      revision: refs.revision ?? null,
      proposalId: refs.proposalId ?? null,
      entityId: refs.entityId ?? null,
      templateKey: refs.templateKey ?? null,
      actor: 'user',
    }
    state.activities.push(activity)
    if (state.activities.length > 500) {
      state.activities.splice(0, state.activities.length - 500)
    }
  }

  private idempotencyKeyFor(operation: string, meta: WriteMetaInput): string | null {
    if (meta.requestId) return `r:${meta.requestId}`
    if (meta.idempotencyKey) return `k:${operation}:${meta.idempotencyKey}`
    return null
  }

  private checkIdempotent<T>(
    operation: string,
    key: string | null,
    input: unknown,
  ): { value: T } | null {
    if (!key) return null
    const record = this.s.idempotency[key]
    if (!record) return null
    const requestHash = sha256Hex(stableStringify(input))
    if (record.operation !== operation || record.requestHash !== requestHash) {
      throw conflict('同一请求标识已用于其他操作或不同内容，请更换 requestId', 'none')
    }
    return { value: record.result as T }
  }

  private rememberIdempotent(operation: string, key: string | null, input: unknown, result: unknown): void {
    if (!key) return
    this.s.idempotency[key] = {
      operation,
      requestHash: sha256Hex(stableStringify(input)),
      result: JSON.parse(JSON.stringify(result)) as unknown,
      at: nowIso(),
    }
    const keys = Object.keys(this.s.idempotency)
    if (keys.length > 200) {
      for (const oldKey of keys.slice(0, keys.length - 200)) delete this.s.idempotency[oldKey]
    }
  }

  private async runWrite<T>(
    operation: string,
    input: unknown,
    meta: WriteMetaInput,
    fn: () => Promise<WriteOutcome<T>> | WriteOutcome<T>,
  ): Promise<T> {
    const key = this.idempotencyKeyFor(operation, meta)
    const replay = this.checkIdempotent<T>(operation, key, input)
    if (replay !== null) return replay.value
    let outcome: WriteOutcome<T>
    try {
      outcome = await fn()
    } catch (error) {
      // 未提交的失败不留内存脏状态；下一次操作从磁盘重新加载。
      this.loaded = false
      this.state = null
      throw error
    }
    this.rememberIdempotent(operation, key, input, outcome.result)
    await this.safeCommit(outcome.project, outcome.removeDocs)
    return outcome.result
  }

  private getHead(id: string): C.BrainDocument {
    const state = this.s
    if (state.tombstones[id] || !state.documents[id]) throw notFound()
    return state.documents[id] as C.BrainDocument
  }

  private newDocumentFromDraft(
    draft: C.BrainDocumentDraft,
    now: string,
    status: C.BrainDocumentStatus = 'active',
  ): C.BrainDocument {
    return buildDocument({
      draft,
      id: newId('mem_'),
      revision: 1,
      previousRevision: null,
      status,
      createdAt: now,
      updatedAt: now,
      restoredFrom: null,
    })
  }

  private storeNewDocument(doc: C.BrainDocument): void {
    this.s.documents[doc.id] = doc
    this.s.revisions[doc.id] = [doc]
  }

  private replaceHead(head: C.BrainDocument, next: C.BrainDocument): void {
    this.s.documents[next.id] = next
    const versions = this.s.revisions[next.id]
    if (!versions) throw corrupted()
    versions.push(next)
    if (versions[versions.length - 1]?.revision !== (head.revision + 1)) throw corrupted()
  }

  // -------------------------------------------------------------------------
  // 读取：快照 / 状态 / 活动 / 搜索 / 场景预览
  // -------------------------------------------------------------------------

  async snapshot(): Promise<C.BrainSnapshot> {
    await this.ensureLoaded()
    const state = this.s
    return {
      revision: state.snapshotRevision,
      documents: Object.values(state.documents).sort(byUpdatedDesc),
      templates: this.allTemplates(),
      entities: this.sortedEntities(),
      proposals: Object.values(state.proposals).sort(byUpdatedDesc),
      activities: [...state.activities].reverse().slice(0, 100),
      settings: state.settings,
      engine: engineStatus(this.searchIndexPath),
    }
  }

  async status(): Promise<C.BrainStatus> {
    await this.ensureLoaded()
    const state = this.s
    const docs = Object.values(state.documents)
    const entities = Object.values(state.entities)
    const proposals = Object.values(state.proposals)
    return {
      state: 'ready',
      engine: engineStatus(this.searchIndexPath),
      vaultId: state.vaultId,
      policyVersion: 1,
      contractVersion: C.BRAIN_CONTRACT_VERSION,
      snapshotRevision: state.snapshotRevision,
      storage: { stateVersion: state.version, healthy: true },
      index: { backend: 'in-process-scan', state: 'linear-scan', semanticSearch: false },
      counts: {
        documents: docs.length,
        activeDocuments: docs.filter((doc) => doc.status === 'active').length,
        archivedDocuments: docs.filter((doc) => doc.status === 'archived').length,
        revisions: Object.values(state.revisions).reduce((sum, versions) => sum + versions.length, 0),
        templates: C.BRAIN_BUILTIN_TEMPLATES.length + state.customTemplates.length,
        entities: entities.length,
        activeEntities: entities.filter((entity) => entity.status === 'active').length,
        proposals: proposals.length,
        pendingProposals: proposals.filter((proposal) => proposal.status === 'pending').length,
        activities: state.activities.length,
      },
    }
  }

  async activity(input?: C.BrainActivityRequest): Promise<C.BrainActivityResult> {
    await this.ensureLoaded()
    const parsed = parseInput(C.BrainActivityRequestSchema, input ?? {})
    const limit = parsed.limit ?? 30
    const all = [...this.s.activities].reverse()
    const filtered = parsed.beforeSeq !== undefined ? all.filter((item) => item.seq < parsed.beforeSeq!) : all
    const items = filtered.slice(0, limit)
    const hasMore = filtered.length > items.length
    const last = items[items.length - 1]
    return { items, nextCursor: hasMore && last ? String(last.seq) : null }
  }

  /**
   * Narrow current documents to FTS candidates. The index is a disposable
   * cache keyed by state.snapshotRevision: missing/corrupt/stale caches are
   * rebuilt from memory, and any failure falls back to the full linear scan.
   * Private docs are never handed to the index.
   */
  private currentSearchCandidates(state: PersistedBrainState, query: string): C.BrainDocument[] {
    const docs = Object.values(state.documents)
    const indexPath = this.searchIndexPath
    if (indexPath === null || query.trim().length === 0 || buildFtsQuery(query).length === 0) return docs
    const indexDocs: MemoryIndexDocument[] = docs
      .filter((doc) => doc.privacy !== 'private')
      .map((doc) => ({
        id: doc.id,
        revision: doc.revision,
        title: doc.title,
        body: doc.body,
        tags: doc.tags,
        privacy: doc.privacy,
      }))
    const revision = state.snapshotRevision
    try {
      if (readMemoryIndexRevision(indexPath) !== revision) {
        rebuildMemoryIndex(indexPath, indexDocs, { snapshotRevision: revision, sourceRevision: revision })
      }
      let result = searchMemoryIndex(indexPath, query, 1_000_000)
      if (!result.ok) {
        // Corrupt or unreadable cache content discovered at query time: rebuild once.
        rebuildMemoryIndex(indexPath, indexDocs, { snapshotRevision: revision, sourceRevision: revision })
        result = searchMemoryIndex(indexPath, query, 1_000_000)
      }
      if (!result.ok) return docs
      const hitIds = new Set(result.hits.map((hit) => hit.id))
      return docs.filter((doc) => hitIds.has(doc.id))
    } catch {
      // Fall back to the authoritative in-memory scan; never reuse a stale index.
      return docs
    }
  }

  async search(input: C.BrainSearchRequest): Promise<C.BrainSearchResult> {
    await this.ensureLoaded()
    const parsed = parseInput(C.BrainSearchRequestSchema, input)
    const state = this.s
    const mode = parsed.mode ?? 'current'
    const limit = parsed.limit ?? 30
    const filters = parsed.filters ?? {}
    const statusFilter = filters.status ?? (mode === 'history' ? 'all' : 'active')
    const includeExpired = filters.includeExpired ?? (mode === 'history')
    const nowMs = Date.now()
    const terms = parsed.query.toLowerCase().split(/\s+/).filter((term) => term.length > 0)

    const candidates: C.BrainDocument[] = []
    if (mode === 'current') {
      candidates.push(...this.currentSearchCandidates(state, parsed.query))
    } else {
      for (const versions of Object.values(state.revisions)) candidates.push(...versions)
    }

    const matches: Array<{ document: C.BrainDocument; score: number; matchedIn: Array<'title' | 'body' | 'tags'>; snippet: string }> = []
    for (const doc of candidates) {
      if (statusFilter !== 'all' && doc.status !== statusFilter) continue
      // private 不进入全文检索（仅随本人明确查看的条目出现）。
      if (doc.privacy === 'private') continue
      if (filters.type !== undefined && doc.type !== filters.type) continue
      if (filters.scope !== undefined && doc.scope !== filters.scope) continue
      if (filters.templateKey !== undefined && doc.templateKey !== filters.templateKey) continue
      if (filters.tag !== undefined && !doc.tags.includes(filters.tag)) continue
      if (filters.projectId !== undefined) {
        if (doc.scope === 'project' && doc.projectId !== filters.projectId) continue
        if (doc.scope !== 'project' && doc.projectId !== null) continue
      }
      let bindingMismatch = false
      for (const key of C.BRAIN_BINDING_KEYS) {
        const wanted = filters[key]
        if (wanted !== undefined && doc.bindings[key] !== wanted) {
          bindingMismatch = true
          break
        }
      }
      if (bindingMismatch) continue
      if (!includeExpired && !isCurrentlyValid(doc, nowMs)) continue

      const titleText = doc.title.toLowerCase()
      const bodyText = doc.body.toLowerCase()
      const tagsText = doc.tags.join(' ').toLowerCase()
      const haystack = `${titleText}\n${tagsText}\n${bodyText}`
      if (!terms.every((term) => haystack.includes(term))) continue

      let score = 0
      const matchedIn: Array<'title' | 'body' | 'tags'> = []
      let titleHit = false
      let bodyHit = false
      let tagsHit = false
      for (const term of terms) {
        if (titleText.includes(term)) {
          score += 10
          titleHit = true
        }
        if (tagsText.includes(term)) {
          score += 6
          tagsHit = true
        }
        if (bodyText.includes(term)) {
          score += 3
          bodyHit = true
        }
      }
      if (titleHit) matchedIn.push('title')
      if (tagsHit) matchedIn.push('tags')
      if (bodyHit) matchedIn.push('body')
      matches.push({ document: doc, score, matchedIn, snippet: makeSnippet(doc.body, terms) })
    }

    matches.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      const delta = Date.parse(b.document.updatedAt) - Date.parse(a.document.updatedAt)
      if (delta !== 0) return delta
      if (a.document.id !== b.document.id) return a.document.id < b.document.id ? -1 : 1
      return b.document.revision - a.document.revision
    })

    const items = matches.slice(0, limit).map((match): C.BrainSearchItem => {
      const head = state.documents[match.document.id]
      const isCurrent =
        head !== undefined && head.revision === match.document.revision && head.hash === match.document.hash
      return { ...match, isCurrent }
    })
    return {
      mode,
      query: parsed.query,
      items,
      total: matches.length,
      hasMore: matches.length > items.length,
    }
  }

  async contextPreview(input: C.BrainContextPreviewRequest): Promise<C.BrainContextPreviewResult> {
    await this.ensureLoaded()
    const parsed = parseInput(C.BrainContextPreviewRequestSchema, input)
    const state = this.s
    const nowMs = Date.now()
    const selection = {
      projectId: parsed.projectId ?? null,
      personaId: parsed.personaId ?? null,
      productId: parsed.productId ?? null,
      channel: parsed.channel ?? null,
      purpose: parsed.purpose ?? null,
    }
    const limit = parsed.limit ?? 20
    const externalPurpose =
      selection.purpose !== null && /(publish|external|public|发布|外发|公开)/i.test(selection.purpose)
    const counts = {
      evaluated: 0,
      included: 0,
      excludedPrivate: 0,
      excludedValidity: 0,
      excludedArchived: 0,
      excludedProject: 0,
      excludedBinding: 0,
      excludedPurpose: 0,
    }
    let includedProjectDocs = 0
    let includedPersonaDocs = 0
    let includedProductDocs = 0
    let includedChannelDocs = 0
    const candidates: Array<{ document: C.BrainDocument; reasons: string[]; score: number }> = []

    for (const doc of Object.values(state.documents)) {
      counts.evaluated += 1
      if (doc.status !== 'active') {
        counts.excludedArchived += 1
        continue
      }
      if (doc.privacy === 'private') {
        counts.excludedPrivate += 1
        continue
      }
      if (externalPurpose && doc.privacy !== 'public') {
        counts.excludedPurpose += 1
        continue
      }
      if (!isCurrentlyValid(doc, nowMs)) {
        counts.excludedValidity += 1
        continue
      }
      const projectOk = selection.projectId !== null
        ? doc.scope === 'project'
          ? doc.projectId === selection.projectId
          : doc.scope === 'personal' || doc.scope === 'workspace'
        : doc.scope !== 'project'
      if (!projectOk) {
        counts.excludedProject += 1
        continue
      }
      const bindingOk =
        (doc.bindings.personaId ?? null) === selection.personaId &&
        (doc.bindings.productId ?? null) === selection.productId &&
        (doc.bindings.channel ?? null) === selection.channel
      if (!bindingOk) {
        counts.excludedBinding += 1
        continue
      }
      counts.included += 1
      if (doc.scope === 'project') includedProjectDocs += 1
      if (doc.bindings.personaId !== undefined) includedPersonaDocs += 1
      if (doc.bindings.productId !== undefined) includedProductDocs += 1
      if (doc.bindings.channel !== undefined) includedChannelDocs += 1
      const scopeText =
        doc.scope === 'project'
          ? `项目 ${doc.projectId ?? ''}`.trim()
          : doc.scope === 'workspace'
            ? '工作区通用'
            : '个人通用'
      const bindingParts: string[] = []
      if (doc.bindings.personaId) bindingParts.push(`人设 ${doc.bindings.personaId}`)
      if (doc.bindings.productId) bindingParts.push(`产品 ${doc.bindings.productId}`)
      if (doc.bindings.channel) bindingParts.push(`渠道 ${doc.bindings.channel}`)
      const bindingText = bindingParts.length > 0 ? bindingParts.join(' · ') : '未限定人设/产品/渠道（通用）'
      const privacyText =
        doc.privacy === 'public'
          ? 'public，可用于外部发布且可引用'
          : 'internal，仅限已授权的内部任务'
      const reasons = [
        `作用域匹配：${scopeText}`,
        `绑定匹配：${bindingText}`,
        `当前有效：V${doc.revision}${doc.validTo === null ? '，长期有效' : `，有效期至 ${doc.validTo}`}`,
        `隐私：${privacyText}`,
        `来源：${doc.authority} / ${doc.attribution}`,
      ]
      const score =
        (doc.scope === 'project' ? 10 : 0) +
        (doc.bindings.personaId ? 2 : 0) +
        (doc.bindings.productId ? 2 : 0) +
        (doc.bindings.channel ? 2 : 0) +
        (doc.authority === 'user_confirmed' || doc.authority === 'user_authored' ? 3 : 0)
      candidates.push({ document: doc, reasons, score })
    }

    candidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return byUpdatedDesc(a.document, b.document)
    })
    const items: C.BrainContextPreviewItem[] = candidates
      .slice(0, limit)
      .map((candidate) => ({ document: candidate.document, reasons: candidate.reasons }))

    const missing: string[] = []
    const entityActive = (id: string, type: C.BrainEntityType): boolean => {
      const entity = state.entities[id]
      return entity !== undefined && entity.status === 'active' && entity.type === type
    }
    if (selection.projectId !== null && !entityActive(selection.projectId, 'project')) {
      missing.push('所选项目尚未登记或已归档，请先创建或恢复项目登记')
    }
    if (selection.personaId !== null && !entityActive(selection.personaId, 'persona')) {
      missing.push('所选人设尚未登记或已归档，请先创建或恢复人设登记')
    }
    if (selection.productId !== null && !entityActive(selection.productId, 'product')) {
      missing.push('所选产品尚未登记或已归档，请先创建或恢复产品登记')
    }
    if (counts.included === 0) {
      missing.push('当前选择下没有可提供的有效记忆，可先补充一条，或取消部分筛选查看通用记忆')
    } else {
      if (selection.projectId !== null && includedProjectDocs === 0) {
        missing.push('本项目暂无匹配当前选择的已确认记忆，可先补充项目决策或从对话记住')
      }
      if (selection.personaId !== null && includedPersonaDocs === 0) {
        missing.push('所选人设下暂无匹配当前选择的已确认记忆')
      }
      if (selection.productId !== null && includedProductDocs === 0) {
        missing.push('所选产品下暂无匹配当前选择的已确认记忆')
      }
      if (selection.channel !== null && includedChannelDocs === 0) {
        missing.push('所选渠道下暂无匹配当前选择的已确认写作规则或产品记忆')
      }
      if (counts.included > items.length) {
        missing.push(`仅返回前 ${items.length} 条，当前选择下共有 ${counts.included} 条可用记忆`)
      }
    }
    if (counts.excludedPrivate > 0) missing.push(`有 ${counts.excludedPrivate} 条 private 私密记忆不会随任务提供`)
    if (counts.excludedPurpose > 0) missing.push(`外发/发布用途仅允许 public 记忆，有 ${counts.excludedPurpose} 条未纳入`)
    if (counts.excludedBinding > 0) missing.push(`有 ${counts.excludedBinding} 条记忆因绑定与当前选择不一致未纳入`)
    if (counts.excludedProject > 0) {
      missing.push(
        selection.projectId !== null
          ? `有 ${counts.excludedProject} 条其他项目或范围不符的记忆未纳入`
          : `未选择项目，${counts.excludedProject} 条项目记忆未纳入`,
      )
    }
    if (counts.excludedValidity > 0) missing.push(`有 ${counts.excludedValidity} 条记忆已过期或尚未生效`)
    if (counts.excludedArchived > 0) missing.push(`有 ${counts.excludedArchived} 条已归档记忆未纳入`)

    return { selection, items, missing, counts }
  }

  // -------------------------------------------------------------------------
  // 文档写入 / 归档 / 恢复 / 历史
  // -------------------------------------------------------------------------

  async saveDocument(rawInput: C.BrainDocumentSaveRequest): Promise<C.BrainSaveResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainDocumentSaveRequestSchema, rawInput)
    return this.runWrite<C.BrainSaveResult>('document.save', input, input, async () => {
      let head: C.BrainDocument | null = null
      if (input.id !== undefined) {
        if (input.expectedRevision === undefined || input.expectedHash === undefined) {
          throw invalid('更新文档必须同时提供 expectedRevision 与 expectedHash')
        }
        head = this.getHead(input.id)
        if (head.revision !== input.expectedRevision || head.hash !== input.expectedHash) {
          throw conflict(`文档已更新到 V${head.revision}，请重新加载后再试`, 'review')
        }
      } else if (input.expectedRevision !== undefined || input.expectedHash !== undefined) {
        throw invalid('新建文档不能提供 expectedRevision 或 expectedHash')
      }
      const now = nowIso()
      let draftBase = head ? editableFromDocument(head) : this.freshDraft(now)
      draftBase.revisionNote = ''
      const patch = extractPatch(input as unknown as Record<string, unknown>)
      let draft = applyEditablePatch(draftBase, patch, (key) => this.templateLookup(key), { isNew: head === null })
      if (input.sourceKind !== undefined || input.sourceText !== undefined) {
        draft = addSourceEntry(draft, input.sourceKind ?? 'manual', input.sourceText ?? '')
      }
      const status = input.status ?? head?.status ?? 'active'
      if (head === null) {
        const doc = this.newDocumentFromDraft(draft, now, status)
        this.storeNewDocument(doc)
        this.s.snapshotRevision += 1
        this.pushActivity('document.created', '新建记忆', { documentId: doc.id, revision: 1 })
        return { result: { document: doc, created: true, changed: true }, project: [doc] }
      }
      if (head.status === status && contentEqualIgnoringNoteAndStatus(editableFromDocument(head), draft)) {
        return { result: { document: head, created: false, changed: false } }
      }
      const next = buildDocument({
        draft,
        id: head.id,
        revision: head.revision + 1,
        previousRevision: head.revision,
        status,
        createdAt: head.createdAt,
        updatedAt: now,
        restoredFrom: null,
      })
      this.replaceHead(head, next)
      this.s.snapshotRevision += 1
      this.pushActivity('document.updated', '更新记忆，保存新版本', { documentId: next.id, revision: next.revision })
      return { result: { document: next, created: false, changed: true }, project: [next] }
    })
  }

  private freshDraft(now: string): C.BrainDocumentDraft {
    const blank = this.templateLookup('blank')
    return {
      type: 'blank',
      title: '未命名',
      body: '',
      scope: 'personal',
      projectId: null,
      bindings: {},
      templateKey: 'blank',
      templateVersion: blank.version,
      authority: 'user_confirmed',
      attribution: 'self',
      privacy: 'internal',
      confidence: 'medium',
      validFrom: now,
      validTo: null,
      tags: [],
      sources: [],
      revisionNote: '',
    }
  }

  async archive(input: C.BrainArchiveRequest): Promise<C.BrainDocumentResult> {
    await this.ensureLoaded()
    const parsed = parseInput(C.BrainArchiveRequestSchema, input)
    return this.runWrite(`document.${parsed.archived === false ? 'unarchive' : 'archive'}`, parsed, parsed, async () => {
      const head = this.getHead(parsed.id)
      if (head.revision !== parsed.expectedRevision) {
        throw conflict(`文档已更新到 V${head.revision}，请重新加载后再试`, 'review')
      }
      if (parsed.expectedHash !== undefined && parsed.expectedHash !== head.hash) {
        throw conflict(`文档已更新到 V${head.revision}，请重新加载后再试`, 'review')
      }
      const archived = parsed.archived ?? true
      const targetStatus: C.BrainDocumentStatus = archived ? 'archived' : 'active'
      if (head.status === targetStatus) {
        return { result: { document: head } }
      }
      const now = nowIso()
      const draft = editableFromDocument(head)
      draft.revisionNote = parsed.revisionNote ?? (archived ? '归档' : '取消归档')
      const next = buildDocument({
        draft,
        id: head.id,
        revision: head.revision + 1,
        previousRevision: head.revision,
        status: targetStatus,
        createdAt: head.createdAt,
        updatedAt: now,
        restoredFrom: null,
      })
      this.replaceHead(head, next)
      this.s.snapshotRevision += 1
      this.pushActivity(
        archived ? 'document.archived' : 'document.unarchived',
        archived ? '归档记忆（可恢复，不再参与默认召回）' : '取消归档记忆',
        { documentId: next.id, revision: next.revision },
      )
      return { result: { document: next }, project: [next] }
    })
  }

  async restore(input: C.BrainRestoreRequest): Promise<C.BrainDocumentResult> {
    await this.ensureLoaded()
    const parsed = parseInput(C.BrainRestoreRequestSchema, input)
    return this.runWrite('document.restore', parsed, parsed, async () => {
      const head = this.getHead(parsed.id)
      if (head.revision !== parsed.expectedRevision) {
        throw conflict(`文档已更新到 V${head.revision}，请重新加载后再试`, 'review')
      }
      if (parsed.expectedHash !== undefined && parsed.expectedHash !== head.hash) {
        throw conflict(`文档已更新到 V${head.revision}，请重新加载后再试`, 'review')
      }
      const versions = this.s.revisions[head.id]
      const target = versions?.[parsed.targetRevision - 1]
      if (!target || target.revision !== parsed.targetRevision) throw notFound('目标历史版本不存在')
      const now = nowIso()
      const nowMs = Date.parse(now)
      const draft = editableFromDocument(target)
      draft.revisionNote = parsed.revisionNote ?? `恢复自 V${target.revision}`
      draft.validFrom = now
      draft.validTo = target.validTo !== null && Date.parse(target.validTo) > nowMs ? target.validTo : null
      draft.privacy = stricterPrivacy(head.privacy, target.privacy)
      draft.authority = 'user_confirmed'
      const next = buildDocument({
        draft,
        id: head.id,
        revision: head.revision + 1,
        previousRevision: head.revision,
        status: 'active',
        createdAt: head.createdAt,
        updatedAt: now,
        restoredFrom: target.revision,
      })
      this.replaceHead(head, next)
      this.s.snapshotRevision += 1
      this.pushActivity('document.restored', '从历史版本恢复为新的当前版本', {
        documentId: next.id,
        revision: next.revision,
      })
      return { result: { document: next }, project: [next] }
    })
  }

  async history(ref: string | C.BrainHistoryRequest): Promise<C.BrainHistory> {
    await this.ensureLoaded()
    const rawId = typeof ref === 'string' ? ref : (ref as { id?: unknown } | null)?.id
    const parsed = parseInput(C.BrainHistoryRequestSchema, { id: rawId })
    const head = this.getHead(parsed.id)
    const versions = this.s.revisions[parsed.id] ?? []
    return {
      id: parsed.id,
      currentRevision: head.revision,
      revisions: versions.map((doc) => ({ meta: metaFromDocument(doc), document: doc })),
    }
  }

  // -------------------------------------------------------------------------
  // 两步永久删除
  // -------------------------------------------------------------------------

  async deletePreview(rawInput: C.BrainDeletePreviewRequest): Promise<C.BrainDeletePreview> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainDeletePreviewRequestSchema, rawInput)
    const head = this.getHead(input.id)
    if (head.revision !== input.expectedRevision || head.hash !== input.expectedHash) {
      throw conflict(`文档已更新到 V${head.revision}，请重新预览删除影响后再确认`, 'review')
    }
    const state = this.s
    const proposals = Object.values(state.proposals).filter(
      (proposal) => proposal.targetId === head.id || proposal.acceptedDocumentId === head.id,
    ).length
    const ticket = randomBytes(32).toString('base64url')
    const now = nowIso()
    const expiresAt = new Date(Date.now() + C.BRAIN_DELETE_TICKET_TTL_MS).toISOString()
    state.deleteTickets = state.deleteTickets.filter(
      (record) => record.consumedAt === null && Date.parse(record.expiresAt) > Date.now(),
    )
    state.deleteTickets.push({
      ticketHash: sha256Hex(ticket),
      documentId: head.id,
      revision: head.revision,
      hash: head.hash,
      expiresAt,
      consumedAt: null,
    })
    state.deleteTickets = state.deleteTickets.slice(-20)
    await this.safeCommit()
    return {
      ticket,
      expiresAt,
      documentId: head.id,
      revision: head.revision,
      hash: head.hash,
      title: head.title,
      impacts: {
        revisions: state.revisions[head.id]?.length ?? 0,
        proposals,
        sources: head.sources.length,
        conversationSources: head.sources.filter((source) => source.kind === 'conversation').length,
      },
      irreversible: true,
      scopeNote: REMOVE_SCOPE_NOTE,
    }
  }

  async deleteConfirm(rawInput: C.BrainDeleteConfirmRequest): Promise<C.BrainDeleteConfirmResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainDeleteConfirmRequestSchema, rawInput)
    return this.runWrite('document.deleteConfirm', input, input, async () => {
      const state = this.s
      const ticketHash = sha256Hex(input.ticket)
      const head = state.documents[input.id]
      if (!head) {
        const consumed = state.consumedTickets[ticketHash]
        if (consumed && consumed.documentId === input.id) {
          return { result: consumed.receipt }
        }
        throw notFound('文档不存在或已永久删除')
      }
      const record = state.deleteTickets.find((ticket) => ticket.ticketHash === ticketHash)
      if (
        !record ||
        record.documentId !== input.id ||
        record.consumedAt !== null ||
        Date.parse(record.expiresAt) <= Date.now()
      ) {
        throw conflict('删除确认票据无效或已过期，请重新预览后再确认', 'review')
      }
      if (record.revision !== head.revision || record.hash !== head.hash) {
        throw conflict('文档在预览后已发生变化，请重新预览后再确认', 'review')
      }

      const now = nowIso()
      const tombstone = {
        id: head.id,
        deletedAt: now,
        lastRevision: head.revision,
        lastHash: head.hash,
      }
      // 先持久化最小封禁记录（墓碑）并刷盘，再清理任何正文/版本/候选。
      await atomicWriteFile(
        join(this.paths.tombstonesDir, `${head.id}.json`),
        JSON.stringify({ version: 1, ...tombstone }, null, 2),
      )
      state.tombstones[head.id] = tombstone
      this.purgeTombstonedInState()
      state.snapshotRevision += 1
      this.pushActivity('document.deleted', '永久删除记忆（全部版本与相关候选）', {
        documentId: head.id,
        revision: head.revision,
      })
      const result: C.BrainDeleteConfirmResult = {
        documentId: head.id,
        deleted: true,
        deletedAt: now,
        revision: head.revision,
        hash: head.hash,
      }
      state.consumedTickets[ticketHash] = { documentId: head.id, consumedAt: now, receipt: result }
      return { result, removeDocs: [head.id] }
    })
  }

  // -------------------------------------------------------------------------
  // 候选提案
  // -------------------------------------------------------------------------

  async proposalCreate(rawInput: C.BrainProposalCreateRequest): Promise<C.BrainProposalCreateResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainProposalCreateRequestSchema, rawInput)
    return this.runWrite('proposal.create', input, input, async () => {
      const state = this.s
      const now = nowIso()
      const sourceKind = input.sourceKind ?? 'manual'
      const sourceText = input.sourceText ?? ''
      const rationale = input.rationale ?? ''

      let existing: C.BrainProposal | null = null
      let targetId: string | null = null
      if (input.proposalId !== undefined) {
        existing = state.proposals[input.proposalId] ?? null
        if (!existing) throw notFound('提案不存在')
        if (existing.status !== 'pending') throw conflict('提案已审核，不能再次修改', 'review')
        if (input.targetId !== undefined && input.targetId !== existing.targetId) {
          throw conflict('已保存的提案不能改绑目标，请新建提案', 'review')
        }
        targetId = existing.targetId
      } else {
        targetId = input.targetId ?? null
        const duplicate = Object.values(state.proposals).find(
          (proposal) =>
            (proposal.status === 'pending' || proposal.status === 'rejected') &&
            proposal.sourceKind === sourceKind &&
            proposal.sourceText === sourceText &&
            proposal.proposed.title === input.title.trim() &&
            proposal.proposed.body === input.body &&
            proposal.targetId === targetId,
        )
        if (duplicate) {
          // 相同来源/标题/正文幂等；被拒绝的同一证据不反复出现。
          return { result: { proposal: duplicate, created: false } }
        }
      }

      let baseDoc: C.BrainDocument | null = null
      if (targetId !== null) {
        baseDoc = this.getHead(targetId)
      }
      const patch = extractPatch(input as unknown as Record<string, unknown>)
      let baseDraft: C.BrainDocumentDraft
      if (existing) {
        baseDraft = existing.proposed
      } else if (baseDoc) {
        baseDraft = editableFromDocument(baseDoc)
        baseDraft.revisionNote = ''
      } else {
        baseDraft = this.freshDraft(now)
      }
      let proposed = applyEditablePatch(baseDraft, patch, (key) => this.templateLookup(key), {
        isNew: baseDoc === null && existing === null,
      })
      if (input.sourceKind !== undefined || input.sourceText !== undefined) {
        proposed = addSourceEntry(proposed, sourceKind, sourceText)
      }
      const diff = baseDoc ? makeDiff(baseDoc, proposed) : null
      if (!existing && baseDoc && diff && diff.changes.length === 0) {
        throw invalid('提案内容与目标当前版本一致，无需创建更新提案')
      }
      const kind: C.BrainProposalKind = targetId === null ? 'new' : 'update'
      const proposal: C.BrainProposal = {
        id: existing?.id ?? newId('prop_'),
        kind,
        status: 'pending',
        sourceKind,
        sourceText,
        rationale,
        targetId,
        baseRevision: baseDoc ? baseDoc.revision : null,
        proposed,
        overrides: existing?.overrides ?? null,
        diff,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        reviewedAt: null,
        acceptedDocumentId: null,
        acceptedRevision: null,
      }
      state.proposals[proposal.id] = proposal
      state.snapshotRevision += 1
      this.pushActivity(existing ? 'proposal.updated' : 'proposal.created', existing ? '更新待确认的记忆提案' : '记录待确认的记忆提案', {
        proposalId: proposal.id,
        documentId: targetId,
        revision: baseDoc?.revision ?? null,
      })
      return { result: { proposal, created: existing === null } }
    })
  }

  async proposalReview(rawInput: C.BrainProposalReviewRequest): Promise<C.BrainProposalReviewResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainProposalReviewRequestSchema, rawInput)
    return this.runWrite('proposal.review', input, input, async () => {
      const state = this.s
      const proposal = state.proposals[input.proposalId]
      if (!proposal) throw notFound('提案不存在')
      const now = nowIso()

      if (input.decision === 'reject') {
        if (proposal.status === 'rejected') {
          return { result: { outcome: 'rejected', proposal } }
        }
        if (proposal.status === 'accepted') {
          throw conflict('提案已被采纳，不能再拒绝', 'review')
        }
        proposal.status = 'rejected'
        proposal.reviewedAt = now
        proposal.updatedAt = now
        state.snapshotRevision += 1
        this.pushActivity('proposal.rejected', '拒绝记忆提案', {
          proposalId: proposal.id,
          documentId: proposal.targetId,
          revision: proposal.baseRevision,
        })
        return { result: { outcome: 'rejected', proposal } }
      }

      if (proposal.status === 'rejected') {
        throw conflict('提案已被拒绝，不能再次采纳；如需修改请新建提案', 'review')
      }
      if (proposal.status === 'accepted') {
        const acceptedId = proposal.acceptedDocumentId
        const acceptedRevision = proposal.acceptedRevision
        let document: C.BrainDocument | null = null
        if (acceptedId && acceptedRevision !== null) {
          const head = state.documents[acceptedId]
          if (head && head.revision === acceptedRevision) document = head
          else document = state.revisions[acceptedId]?.find((version) => version.revision === acceptedRevision) ?? null
        }
        return {
          result: {
            outcome: 'accepted',
            proposal,
            document,
            created: acceptedRevision === 1,
            replacedRevision: acceptedRevision !== null && acceptedRevision > 1 ? acceptedRevision - 1 : null,
          },
        }
      }

      // 1) 计算“修改后接受”的有效草案（提案 overrides + 本次 overrides）。
      let effective = proposal.proposed
      if (proposal.overrides) {
        effective = applyEditablePatch(effective, proposal.overrides, (key) => this.templateLookup(key), { isNew: false })
      }
      if (input.overrides) {
        effective = applyEditablePatch(effective, input.overrides, (key) => this.templateLookup(key), { isNew: false })
      }
      const mergedOverrides = mergePatches(proposal.overrides, input.overrides)
      const fallbackNote = rationaleNote(proposal.rationale)
      const withNote = (draft: C.BrainDocumentDraft): C.BrainDocumentDraft => ({
        ...draft,
        revisionNote: draft.revisionNote.trim().length > 0 ? draft.revisionNote : fallbackNote,
      })

      const acceptNew = (target: C.BrainDocument | null, summary: string): WriteOutcome<C.BrainProposalReviewResult> => {
        const doc = this.newDocumentFromDraft(withNote(effective), now, 'active')
        this.storeNewDocument(doc)
        proposal.status = 'accepted'
        proposal.reviewedAt = now
        proposal.updatedAt = now
        proposal.acceptedDocumentId = doc.id
        proposal.acceptedRevision = 1
        proposal.overrides = mergedOverrides
        if (target) proposal.kind = 'conflict'
        state.snapshotRevision += 1
        this.pushActivity('proposal.accepted', summary, {
          proposalId: proposal.id,
          documentId: doc.id,
          revision: 1,
        })
        return {
          result: {
            outcome: 'accepted',
            proposal,
            document: doc,
            created: true,
            replacedRevision: null,
          },
          project: [doc],
        }
      }

      const acceptUpdate = (
        target: C.BrainDocument,
        summary: string,
      ): WriteOutcome<C.BrainProposalReviewResult> => {
        const draft = withNote(effective)
        if (contentEqualIgnoringNoteAndStatus(editableFromDocument(target), draft)) {
          proposal.status = 'accepted'
          proposal.reviewedAt = now
          proposal.updatedAt = now
          proposal.acceptedDocumentId = target.id
          proposal.acceptedRevision = target.revision
          proposal.overrides = mergedOverrides
          if (proposal.kind === 'conflict') proposal.kind = 'update'
          state.snapshotRevision += 1
          this.pushActivity('proposal.accepted', '采纳提案（内容与当前版本一致，未生成新版本）', {
            proposalId: proposal.id,
            documentId: target.id,
            revision: target.revision,
          })
          return {
            result: {
              outcome: 'accepted',
              proposal,
              document: target,
              created: false,
              replacedRevision: null,
            },
          }
        }
        const next = buildDocument({
          draft,
          id: target.id,
          revision: target.revision + 1,
          previousRevision: target.revision,
          status: target.status,
          createdAt: target.createdAt,
          updatedAt: now,
          restoredFrom: null,
        })
        this.replaceHead(target, next)
        proposal.status = 'accepted'
        proposal.reviewedAt = now
        proposal.updatedAt = now
        proposal.acceptedDocumentId = next.id
        proposal.acceptedRevision = next.revision
        proposal.overrides = mergedOverrides
        if (proposal.kind === 'conflict') proposal.kind = 'conflict'
        state.snapshotRevision += 1
        this.pushActivity('proposal.accepted', summary, {
          proposalId: proposal.id,
          documentId: next.id,
          revision: next.revision,
        })
        return {
          result: {
            outcome: 'accepted',
            proposal,
            document: next,
            created: false,
            replacedRevision: target.revision,
          },
          project: [next],
        }
      }

      if (proposal.targetId === null) {
        return acceptNew(null, '采纳提案并生成正式记忆')
      }

      const target = state.documents[proposal.targetId]
      if (!target) throw notFound('提案目标已不存在或已永久删除')
      const baseMatches = proposal.baseRevision === target.revision
      const resolution = input.resolution

      if (baseMatches) {
        if (resolution === 'keep_both') {
          return acceptNew(target, '采纳提案并另存为新记忆（保留原目标）')
        }
        return acceptUpdate(target, '采纳提案，更新目标记忆到新版本')
      }

      // 目标已有新版本：默认返回冲突结果供用户选择保留双方或覆盖。
      if (resolution === undefined) {
        proposal.kind = 'conflict'
        proposal.updatedAt = now
        proposal.overrides = mergedOverrides
        state.snapshotRevision += 1
        this.pushActivity('proposal.conflict', '提案目标已有新版本，等待选择保留双方或覆盖', {
          proposalId: proposal.id,
          documentId: target.id,
          revision: target.revision,
        })
        return { result: { outcome: 'conflict', proposal, current: target } }
      }
      if (resolution === 'keep_both') {
        return acceptNew(target, '采纳提案并另存为新记忆（保留目标新版本）')
      }
      return acceptUpdate(target, '覆盖采纳提案，更新目标记忆到最新版本')
    })
  }

  // -------------------------------------------------------------------------
  // 主体登记 / 模板 / 设置
  // -------------------------------------------------------------------------

  async entity(rawInput: C.BrainEntityRequest): Promise<C.BrainEntityResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainEntityRequestSchema, rawInput)
    const action = input.action
    return this.runWrite(`entity.${action}`, input, input, async () => {
      const state = this.s
      const now = nowIso()
      if (action === 'create') {
        if (input.id !== undefined || input.expectedRevision !== undefined) {
          throw invalid('新建主体不能提供 id 或 expectedRevision')
        }
        if (input.type === undefined) throw invalid('新建主体必须提供 type')
        if (input.name === undefined) throw invalid('新建主体必须提供 name')
        const prefix = input.type === 'project' ? 'prj_' : input.type === 'persona' ? 'per_' : 'prd_'
        const entity: C.BrainEntity = {
          id: newId(prefix),
          type: input.type,
          name: input.name,
          description: input.description ?? '',
          status: 'active',
          revision: 1,
          createdAt: now,
          updatedAt: now,
        }
        state.entities[entity.id] = entity
        state.snapshotRevision += 1
        this.pushActivity('entity.created', `登记${entityTypeLabel(entity.type)}主体`, { entityId: entity.id })
        return { result: { entity, entities: this.sortedEntities() } }
      }
      if (input.id === undefined) throw invalid('必须提供主体 id')
      const entity = state.entities[input.id]
      if (!entity) throw notFound('主体不存在')
      if (action === 'rename') {
        if (input.type !== undefined) throw invalid('重命名主体不支持修改类型')
        if (input.name === undefined) throw invalid('重命名主体必须提供 name')
        if (input.expectedRevision !== undefined && input.expectedRevision !== entity.revision) {
          throw conflict(`主体已更新到 V${entity.revision}，请重新加载后再试`, 'review')
        }
        const description = input.description ?? entity.description
        if (entity.name === input.name && entity.description === description) {
          return { result: { entity, entities: this.sortedEntities() } }
        }
        const next: C.BrainEntity = {
          ...entity,
          name: input.name,
          description,
          revision: entity.revision + 1,
          updatedAt: now,
        }
        state.entities[next.id] = next
        state.snapshotRevision += 1
        this.pushActivity('entity.renamed', '重命名主体（ID 与绑定保持不变）', { entityId: next.id })
        return { result: { entity: next, entities: this.sortedEntities() } }
      }
      // archive
      if (input.type !== undefined || input.name !== undefined || input.description !== undefined) {
        throw invalid('归档主体只接受 id 与 expectedRevision')
      }
      if (input.expectedRevision !== undefined && input.expectedRevision !== entity.revision) {
        throw conflict(`主体已更新到 V${entity.revision}，请重新加载后再试`, 'review')
      }
      if (entity.status === 'archived') {
        return { result: { entity, entities: this.sortedEntities() } }
      }
      const next: C.BrainEntity = {
        ...entity,
        status: 'archived',
        revision: entity.revision + 1,
        updatedAt: now,
      }
      state.entities[next.id] = next
      state.snapshotRevision += 1
      this.pushActivity('entity.archived', '归档主体（不删除关联记忆）', { entityId: next.id })
      return { result: { entity: next, entities: this.sortedEntities() } }
    })
  }

  async templateSave(rawInput: C.BrainTemplateSaveRequest): Promise<C.BrainTemplateSaveResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainTemplateSaveRequestSchema, rawInput)
    return this.runWrite('template.save', input, input, async () => {
      const state = this.s
      const now = nowIso()
      let key = input.key
      let existing: C.BrainTemplate | undefined
      if (key !== undefined) {
        if (C.BRAIN_BUILTIN_TEMPLATE_KEYS.includes(key)) {
          throw invalid('内置模板不可覆盖，请使用新的自定义模板键')
        }
        existing = state.customTemplates.find((template) => template.key === key)
        if (existing) {
          if (input.expectedVersion !== undefined && input.expectedVersion !== existing.version) {
            throw conflict(`模板已更新到 V${existing.version}，请重新加载后再试`, 'review')
          }
        } else if (input.expectedVersion !== undefined) {
          throw notFound('模板不存在或已被移除')
        }
      } else {
        if (input.expectedVersion !== undefined) throw notFound('新模板不能提供 expectedVersion')
        key = newId('custom_')
      }
      const fields = input.fields !== undefined
        ? normalizeTemplateFields(input.fields)
        : existing?.fields.map((field) => ({ ...field })) ?? []
      const template: C.BrainTemplate = {
        key,
        name: input.name,
        description: input.description ?? existing?.description ?? '',
        fields,
        version: existing ? existing.version + 1 : 1,
        builtIn: false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      }
      if (existing) {
        const index = state.customTemplates.findIndex((item) => item.key === existing?.key)
        state.customTemplates[index] = template
      } else {
        state.customTemplates.push(template)
      }
      state.snapshotRevision += 1
      this.pushActivity('template.saved', existing ? '更新自定义记忆模板' : '保存自定义记忆模板', {
        templateKey: template.key,
      })
      return { result: { template, templates: this.allTemplates() } }
    })
  }

  async settingsSave(rawInput: C.BrainSettingsSaveRequest): Promise<C.BrainSettingsResult> {
    await this.ensureLoaded()
    const input = parseInput(C.BrainSettingsSaveRequestSchema, rawInput)
    return this.runWrite('settings.save', input, input, async () => {
      const state = this.s
      const current = state.settings
      if (input.expectedRevision !== undefined && input.expectedRevision !== current.revision) {
        throw conflict(`设置已更新到版本 ${current.revision}，请重新加载后再试`, 'review')
      }
      const next: C.BrainSettings = {
        autoSuggest: input.autoSuggest ?? current.autoSuggest,
        autoCapture: input.autoCapture ?? current.autoCapture,
        idleReview: input.idleReview ?? current.idleReview,
        defaultProjectId:
          input.defaultProjectId !== undefined ? input.defaultProjectId : current.defaultProjectId,
        defaultPrivacy: input.defaultPrivacy ?? current.defaultPrivacy,
        maxRecallItems: input.maxRecallItems ?? current.maxRecallItems,
        revision: current.revision,
        updatedAt: current.updatedAt,
      }
      if (stableStringify(next) === stableStringify(current)) {
        return { result: { settings: current } }
      }
      next.revision = current.revision + 1
      next.updatedAt = nowIso()
      state.settings = next
      state.snapshotRevision += 1
      this.pushActivity('settings.updated', '保存记忆设置（自动学习仅保存意图，本地引擎未连接时不自动执行）')
      return { result: { settings: next } }
    })
  }
}

function rationaleNote(rationale: string): string {
  const trimmed = rationale.trim()
  if (trimmed.length === 0) return '采纳提案'
  return trimmed.slice(0, 200)
}

function entityTypeLabel(type: C.BrainEntityType): string {
  switch (type) {
    case 'project':
      return '项目'
    case 'persona':
      return '人设'
    case 'product':
    default:
      return '产品'
  }
}

export function createBrainService(options: BrainServiceOptions): BrainService {
  if (!options || typeof options !== 'object') {
    throw new TypeError('createBrainService requires { rootDir, principalId }')
  }
  const { rootDir, principalId, searchIndexPath, starterDocuments } = options
  if (typeof rootDir !== 'string' || rootDir.trim().length === 0) {
    throw new TypeError('rootDir must be a non-empty string')
  }
  if (typeof principalId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:@-]{0,127}$/.test(principalId)) {
    throw new TypeError('principalId must be a safe principal identifier injected by the server')
  }
  if (searchIndexPath !== undefined && (typeof searchIndexPath !== 'string' || searchIndexPath.trim().length === 0)) {
    throw new TypeError('searchIndexPath must be a non-empty string when provided')
  }
  const library = new BrainLibrary(rootDir, principalId, searchIndexPath, starterDocuments ?? [])
  let tail: Promise<void> = Promise.resolve()
  const run = <T>(fn: () => Promise<T>): Promise<T> => {
    const next = tail.then(fn, fn)
    tail = next.then(() => undefined, () => undefined)
    return next.then((value) => structuredClone(value))
  }

  const service: BrainService = {
    snapshot: () => run(() => library.snapshot()),
    saveDocument: (input) => run(() => library.saveDocument(input)),
    archive: ((input: unknown, expectedRevision?: number, archived?: boolean) => {
      const request =
        typeof input === 'string'
          ? { id: input, expectedRevision, archived: archived ?? true }
          : input
      return run(() => library.archive(request as C.BrainArchiveRequest))
    }) as BrainService['archive'],
    restore: ((input: unknown, targetRevision?: number, expectedRevision?: number) => {
      const request =
        typeof input === 'string' ? { id: input, targetRevision, expectedRevision } : input
      return run(() => library.restore(request as C.BrainRestoreRequest))
    }) as BrainService['restore'],
    history: (ref) => run(() => library.history(ref)),
    deletePreview: ((input: unknown, expectedRevision?: number, expectedHash?: string) => {
      const request =
        typeof input === 'string' ? { id: input, expectedRevision, expectedHash } : input
      return run(() => library.deletePreview(request as C.BrainDeletePreviewRequest))
    }) as BrainService['deletePreview'],
    deleteConfirm: ((input: unknown, ticket?: string, meta?: { requestId?: string; idempotencyKey?: string }) => {
      const request =
        typeof input === 'string'
          ? {
              id: input,
              ticket,
              ...(meta && typeof meta === 'object' ? meta : {}),
            }
          : input
      return run(() => library.deleteConfirm(request as C.BrainDeleteConfirmRequest))
    }) as BrainService['deleteConfirm'],
    proposalCreate: (input) => run(() => library.proposalCreate(input)),
    proposalReview: ((input: unknown, decision?: 'accept' | 'reject', overrides?: C.BrainEditablePatch) => {
      const request =
        typeof input === 'string'
          ? { proposalId: input, decision, ...(overrides !== undefined ? { overrides } : {}) }
          : input
      return run(() => library.proposalReview(request as C.BrainProposalReviewRequest))
    }) as BrainService['proposalReview'],
    entity: ((input: unknown, rest?: unknown) => {
      const request =
        typeof input === 'string'
          ? { ...(rest && typeof rest === 'object' ? (rest as Record<string, unknown>) : {}), action: input }
          : input
      return run(() => library.entity(request as C.BrainEntityRequest))
    }) as BrainService['entity'],
    templateSave: (input) => run(() => library.templateSave(input)),
    search: (input) => run(() => library.search(input)),
    contextPreview: (input) => run(() => library.contextPreview(input)),
    settingsSave: (input) => run(() => library.settingsSave(input)),
    activity: (input) => run(() => library.activity(input)),
    status: () => run(() => library.status()),
  }
  return service
}
