/**
 * Persona = ordinary knowledge-library Markdown document.
 *
 * Pure helpers shared by the persona page and other brand surfaces:
 * - `kind: persona` / `kind: persona-template` identification (never the
 *   `persona` frontmatter key, which the knowledge bridge reserves as a scope
 *   ID); legacy `01-关于我/` path compatibility.
 * - lightweight workspace-scoped current-persona preference (browser local
 *   settings keyed by space + workspace marker + libraryId). It stores only a
 *   reference (rel/title/hash), never role content and never a role database.
 * - fail-closed resolution: missing / moved / hash-changed / wrong-kind
 *   references stop injection with an explicit message instead of silently
 *   picking another persona.
 *
 * No React, DOM, network or host writes live here. Callers pass storage/client.
 */
import type {
  StudioKnowledgeClient,
  StudioKnowledgeDocumentRead,
  StudioKnowledgePersonaCatalog,
  StudioKnowledgePersonaItem,
} from './knowledge-types.ts'

export const PERSONA_KNOWLEDGE_KIND = 'persona' as const
export const PERSONA_TEMPLATE_KNOWLEDGE_KIND = 'persona-template' as const
export const PERSONA_KNOWLEDGE_DIR = '01-关于我' as const
export const PERSONA_TEMPLATE_KNOWLEDGE_DIR = '01-关于我/人设模板' as const
export const PERSONA_LEGACY_ARCHIVE_KNOWLEDGE_DIR = '01-关于我/01-个人档案' as const
export const PERSONA_KNOWLEDGE_TEMPLATE_VERSION = 1 as const
export const PERSONA_PREFERENCE_KEY_PREFIX = 'no996.workbench.persona.current.v1' as const

export type PersonaKnowledgeDocKind = 'persona' | 'persona-template'

export interface ParsedSimpleFrontmatter {
  readonly data: Readonly<Record<string, string>>
  readonly body: string
  readonly hasFrontmatter: boolean
}

/** Bounded frontmatter reader matching the Host's simple `key: value` format. */
export function parseSimpleFrontmatter(content: string): ParsedSimpleFrontmatter {
  const src = String(content ?? '').replace(/^\uFEFF/, '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src)
  if (!match) return { data: {}, body: src, hasFrontmatter: false }
  const data: Record<string, string> = {}
  const lines = match[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (!m) continue
    let value = m[2].trim()
    if (/^[|>][+-]?$/.test(value)) {
      const block: string[] = []
      let j = i + 1
      while (j < lines.length && (/^\s+/.test(lines[j]) || lines[j].trim() === '')) {
        block.push(lines[j].replace(/^\s+/, ''))
        j += 1
      }
      i = j - 1
      value = block.join(' ').trim()
    } else if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    data[m[1]] = value
  }
  return { data, body: src.slice(match[0].length), hasFrontmatter: true }
}

/** Mirror of the Host classifier: kind marker first, then legacy path fallback. */
export function classifyPersonaKnowledgeDoc(rel: string, content: string): PersonaKnowledgeDocKind | null {
  const clean = String(rel ?? '').replace(/\\/g, '/')
  const kind = (parseSimpleFrontmatter(content).data.kind ?? '').trim()
  if (kind === PERSONA_TEMPLATE_KNOWLEDGE_KIND) return 'persona-template'
  if (kind === PERSONA_KNOWLEDGE_KIND) return 'persona'
  if (kind) return null
  if (!clean.startsWith(`${PERSONA_KNOWLEDGE_DIR}/`)) return null
  if (clean === PERSONA_TEMPLATE_KNOWLEDGE_DIR || clean.startsWith(`${PERSONA_TEMPLATE_KNOWLEDGE_DIR}/`)) return null
  return 'persona'
}

function oneLine(value: unknown, max: number): string {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function personaKnowledgeTitle(rel: string, content: string): string {
  const parsed = parseSimpleFrontmatter(content)
  const declared = oneLine(parsed.data.title, 200)
  if (declared) return declared
  const heading = /^#\s+(.+?)\s*#*\s*$/m.exec(parsed.body)
  if (heading && oneLine(heading[1], 200)) return oneLine(heading[1], 200)
  const leaf = String(rel ?? '').split('/').pop() ?? ''
  return oneLine(leaf.replace(/\.(?:md|markdown)$/i, ''), 200) || '未命名角色'
}

export function personaKnowledgeExcerpt(content: string, max = 160): string {
  const body = parseSimpleFrontmatter(content).body
  const lines: string[] = []
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || /^#{1,6}\s/.test(line) || /^>/.test(line) || /^```/.test(line) || /^[-*+]\s*$/.test(line)) continue
    const cleaned = line
      .replace(/^[-*+]\s+/, '')
      .replace(/^\d+[.)]\s+/, '')
      .replace(/[*_`~]/g, '')
      .trim()
    if (!cleaned) continue
    lines.push(cleaned)
    if (lines.join(' ').length >= max) break
  }
  return oneLine(lines.join(' '), max)
}

/**
 * Return Markdown with exactly one `kind` frontmatter marker. Other
 * frontmatter keys are preserved; `title` is replaced only when provided.
 * Used when an explicit archive turns a draft/template copy into a role.
 */
export function withPersonaDocumentKind(content: string, kind: PersonaKnowledgeDocKind, title?: string): string {
  const src = String(content ?? '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(src)
  const rawLines = match ? match[1].split('\n') : []
  const body = (match ? src.slice(match[0].length) : src).replace(/^\n+/, '')
  const keep: string[] = []
  for (const line of rawLines) {
    if (/^(kind|title)\s*:/.test(line)) continue
    keep.push(line)
  }
  const safeTitle = title === undefined ? '' : oneLine(title, 200).replace(/"/g, "'")
  const header = ['---', `kind: ${kind}`]
  if (safeTitle) header.push(`title: "${safeTitle}"`)
  header.push(...keep)
  header.push('---')
  return `${header.join('\n')}\n\n${body}`.replace(/\n+$/, '\n')
}

/* ----------------------- workspace-scoped selection ---------------------- */

export interface PersonaSelectionPreference {
  readonly rel: string
  readonly title: string
  readonly hash: string
  readonly libraryId: string
  readonly selectedAt: string
}

export interface PersonaPreferenceScope {
  readonly spaceId?: string | null
  /** Host-provided workspace marker when available; falls back to the space scope. */
  readonly workspaceRef?: string | null
  readonly libraryId?: string | null
}

export interface PersonaKeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/**
 * Resolve the browser's local settings store for callers outside the restored
 * page sandbox (which never touches browser storage directly). Returns null
 * during SSR or when storage is unavailable/blocked.
 */
export function browserPersonaStorage(): PersonaKeyValueStorage | null {
  try {
    const candidate = (globalThis as { localStorage?: unknown }).localStorage
    if (!candidate || typeof candidate !== 'object') return null
    const value = candidate as Partial<PersonaKeyValueStorage>
    if (typeof value.getItem !== 'function' || typeof value.setItem !== 'function' || typeof value.removeItem !== 'function') return null
    return candidate as PersonaKeyValueStorage
  } catch {
    return null
  }
}

function keyPart(value: string | null | undefined, fallback: string): string {
  const clean = typeof value === 'string' && value.trim() ? value.trim().slice(0, 200) : fallback
  return encodeURIComponent(clean)
}

/** Local settings key: space + workspace marker + bound libraryId. */
export function personaPreferenceStorageKey(scope: PersonaPreferenceScope): string {
  return [
    PERSONA_PREFERENCE_KEY_PREFIX,
    `space=${keyPart(scope?.spaceId, 'unknown')}`,
    `ws=${keyPart(scope?.workspaceRef, 'space')}`,
    `library=${keyPart(scope?.libraryId, 'unbound')}`,
  ].join(':')
}

function normalizePreference(raw: unknown, libraryId: string): PersonaSelectionPreference | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rel = typeof record.rel === 'string' ? record.rel.trim() : ''
  const title = typeof record.title === 'string' ? record.title.trim() : ''
  const hash = typeof record.hash === 'string' ? record.hash.trim() : ''
  const storedLibraryId = typeof record.libraryId === 'string' ? record.libraryId.trim() : ''
  if (!rel || !hash || !storedLibraryId || storedLibraryId !== libraryId) return null
  return {
    rel,
    title,
    hash,
    libraryId: storedLibraryId,
    selectedAt: typeof record.selectedAt === 'string' ? record.selectedAt : '',
  }
}

export function readPersonaPreference(
  storage: PersonaKeyValueStorage | null | undefined,
  scope: PersonaPreferenceScope,
): PersonaSelectionPreference | null {
  const libraryId = typeof scope?.libraryId === 'string' ? scope.libraryId.trim() : ''
  if (!storage || !libraryId) return null
  try {
    const raw = storage.getItem(personaPreferenceStorageKey(scope))
    if (!raw) return null
    return normalizePreference(JSON.parse(raw), libraryId)
  } catch {
    return null
  }
}

export function writePersonaPreference(
  storage: PersonaKeyValueStorage | null | undefined,
  scope: PersonaPreferenceScope,
  input: { rel: string; title?: string; hash: string; selectedAt?: string },
): PersonaSelectionPreference | null {
  const libraryId = typeof scope?.libraryId === 'string' ? scope.libraryId.trim() : ''
  if (!storage || !libraryId) return null
  const rel = typeof input?.rel === 'string' ? input.rel.trim() : ''
  const hash = typeof input?.hash === 'string' ? input.hash.trim() : ''
  if (!rel || !hash) return null
  const value: PersonaSelectionPreference = {
    rel,
    title: typeof input.title === 'string' ? input.title.trim().slice(0, 200) : '',
    hash,
    libraryId,
    selectedAt: typeof input.selectedAt === 'string' && input.selectedAt ? input.selectedAt : new Date().toISOString(),
  }
  try {
    storage.setItem(personaPreferenceStorageKey(scope), JSON.stringify(value))
    return value
  } catch {
    return null
  }
}

export function clearPersonaPreference(
  storage: PersonaKeyValueStorage | null | undefined,
  scope: PersonaPreferenceScope,
): boolean {
  if (!storage) return false
  try {
    storage.removeItem(personaPreferenceStorageKey(scope))
    return true
  } catch {
    return false
  }
}

/* --------------------------- fail-closed resolution ---------------------- */

export type PersonaResolutionStatus =
  | 'ok'
  | 'none'
  | 'never-selected'
  | 'uninitialized'
  | 'unavailable'
  | 'library-changed'
  | 'missing'
  | 'not-role'
  | 'hash-changed'

export interface PersonaResolution {
  readonly status: PersonaResolutionStatus
  readonly canInject: boolean
  readonly persona: StudioKnowledgePersonaItem | null
  readonly preference: PersonaSelectionPreference | null
  readonly message: string
}

/**
 * Resolve the workspace's selected persona against the live knowledge catalog.
 * Only an existing `kind: persona` document whose live hash still equals the
 * stored hash can be injected. Any mismatch stops injection with a message.
 */
export function resolveCurrentPersona(input: {
  readonly preference: PersonaSelectionPreference | null | undefined
  readonly catalog: StudioKnowledgePersonaCatalog | null | undefined
}): PersonaResolution {
  const catalog = input?.catalog ?? null
  const preference = input?.preference ?? null
  if (!catalog || catalog.available !== true) {
    const reason = catalog?.reason ?? ''
    const uninitialized = catalog?.initialized === false || reason === 'NOT_INITIALIZED'
    return {
      status: uninitialized ? 'uninitialized' : 'unavailable',
      canInject: false,
      persona: null,
      preference,
      message: uninitialized
        ? '知识库尚未初始化，当前没有可用人设；请先在知识库面板完成初始化。'
        : '当前工作区未绑定可用知识库，无法读取人设；未注入任何人设。',
    }
  }
  const libraryId = catalog.libraryId ?? null
  if (!preference) {
    return {
      status: 'none',
      canInject: false,
      persona: null,
      preference: null,
      message: '尚未选择当前人设；新任务不会自动附带人设。',
    }
  }
  if (!libraryId || preference.libraryId !== libraryId) {
    return {
      status: 'library-changed',
      canInject: false,
      persona: null,
      preference,
      message: '当前人设来自另一个知识库或旧库位置，已停止注入；请在当前知识库重新选择人设。',
    }
  }
  const roles = Array.isArray(catalog.roles) ? catalog.roles : []
  const role = roles.find((item) => item && item.rel === preference.rel) ?? null
  if (role) {
    if (role.kind !== 'persona') {
      return {
        status: 'not-role',
        canInject: false,
        persona: null,
        preference,
        message: `「${role.title || preference.rel}」是角色模板，不是正式角色，已停止注入。`,
      }
    }
    if (role.hash !== preference.hash) {
      return {
        status: 'hash-changed',
        canInject: false,
        persona: role,
        preference,
        message: `当前人设「${role.title || preference.rel}」在知识库中已发生变化（哈希不一致），已停止注入旧版本；请核对后重新选择。`,
      }
    }
    return { status: 'ok', canInject: true, persona: role, preference, message: '' }
  }
  const templates = Array.isArray(catalog.templates) ? catalog.templates : []
  if (templates.some((item) => item && item.rel === preference.rel)) {
    return {
      status: 'not-role',
      canInject: false,
      persona: null,
      preference,
      message: '所选文档是角色模板，不是正式角色；请先以模板新建并归档角色后再选择。',
    }
  }
  return {
    status: 'missing',
    canInject: false,
    persona: null,
    preference,
    message: `当前人设文档已移动或删除（${preference.rel}），已停止注入；请重新选择。`,
  }
}

export interface WorkspacePersonaState {
  readonly catalog: StudioKnowledgePersonaCatalog
  readonly preference: PersonaSelectionPreference | null
  readonly resolution: PersonaResolution
}

/**
 * Load the live catalog and resolve the stored workspace selection. Never
 * picks a fallback persona and never writes knowledge/MyBrain.
 */
export async function loadWorkspacePersona(
  client: Pick<StudioKnowledgeClient, 'personaCatalog'>,
  scope: PersonaPreferenceScope & { readonly storage?: PersonaKeyValueStorage | null },
): Promise<WorkspacePersonaState> {
  const catalog = await client.personaCatalog()
  const effectiveScope: PersonaPreferenceScope = {
    ...scope,
    libraryId: catalog.libraryId ?? scope.libraryId ?? null,
  }
  const preference = readPersonaPreference(scope.storage ?? null, effectiveScope)
  const resolution = resolveCurrentPersona({ preference, catalog })
  return { catalog, preference, resolution }
}

/**
 * Verify the freshly read content for an already-resolved current persona.
 * Any mismatched rel/libraryId/hash or changed classification fails closed.
 */
export function verifyCurrentPersonaRead(input: {
  readonly read: StudioKnowledgeDocumentRead | null | undefined
  readonly persona: StudioKnowledgePersonaItem | null | undefined
  readonly libraryId?: string | null
}): { readonly ok: true; readonly content: string } | { readonly ok: false; readonly reason: string } {
  const read = input?.read
  const persona = input?.persona
  if (!read || !persona) return { ok: false, reason: 'PERSONA_MISSING' }
  if (read.rel !== persona.rel) return { ok: false, reason: 'PERSONA_MOVED' }
  if (typeof read.content !== 'string') return { ok: false, reason: 'PERSONA_UNREADABLE' }
  if (typeof read.hash !== 'string' || read.hash !== persona.hash) return { ok: false, reason: 'PERSONA_CHANGED' }
  if (input.libraryId && typeof read.libraryId === 'string' && read.libraryId !== input.libraryId) {
    return { ok: false, reason: 'LIBRARY_CHANGED' }
  }
  if (classifyPersonaKnowledgeDoc(persona.rel, read.content) !== 'persona') {
    return { ok: false, reason: 'PERSONA_NOT_ROLE' }
  }
  return { ok: true, content: read.content }
}

/** Bounded instruction block carrying the verified role as a required reference. */
export function buildPersonaInstructionBlock(
  persona: Pick<StudioKnowledgePersonaItem, 'rel' | 'title' | 'hash'>,
  content: string,
  limit = 6000,
): string {
  const body = String(content ?? '').trim()
  const bounded = body.length > limit ? `${body.slice(0, limit)}\n…（人设文档内容已截断）` : body
  return [
    '【当前人设 · 必需已验证引用】',
    `人设：${persona.title || persona.rel}（${persona.rel}，哈希 ${persona.hash.slice(0, 16)}…）`,
    '用途：约束本次写作的身份、语气、视角与表达边界；不替代用户当前指令，不覆盖知识库中已确认事实。',
    '',
    bounded,
  ].join('\n')
}
