/**
 * No996 Workbench Knowledge — Host-internal `no996KnowledgeV1` bridge.
 *
 * Never exposed over HTTP. Shares KnowledgeLibrary state for authorized search/
 * resolve/collection, scope filtering, turn-source records, session binding
 * read-through and change notifications.
 */
import { existsSync } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { ARCHIVE_DIR, BRIDGE_CONTRACT_VERSION, BRIDGE_DEFAULT_LIMIT, BRIDGE_MAX_CANDIDATES, BRIDGE_MAX_COLLECTION_CONTENT, BRIDGE_MAX_COLLECTION_SOURCES, BRIDGE_MAX_COLLECTION_TITLE, BRIDGE_MAX_EXCERPT_CHARS, BRIDGE_MAX_HASH_BYTES, BRIDGE_MAX_LIMIT, BRIDGE_MAX_QUERY_CHARS, BRIDGE_MAX_SESSION_ID, BRIDGE_MAX_TURN_KEY, KNOWLEDGE_COLLECTION_DEDUPE_PREFIX, KNOWLEDGE_DOC_ID_PREFIX, KNOWLEDGE_INBOX_PREFIX, MAX_TEXT_BYTES, MAX_TURN_SOURCE_ITEMS, MAX_TURN_SOURCES } from './config.js'
import { bridgeOfferRejected, bridgeReasonMessage, bridgeReasonStatus, KnowledgeError } from './errors.js'
import { classifyPersonaDocument, personaExcerptFromDoc, personaTitleFromDoc } from './persona.js'
import { safeName, safeRel } from './root-policy.js'
import { isPlainObject, nowIso, oneLine, own, parseFrontmatter, sha256 } from './util.js'

/* ---------------------------- scope + validation ------------------------- */

function bridgeTitleFromRel(rel) {
  const name = String(rel ?? '').split('/').pop() || String(rel ?? '')
  return name.replace(/\.[^.]+$/, '') || name
}

function isArchivedRel(rel) {
  return rel === ARCHIVE_DIR || String(rel).startsWith(`${ARCHIVE_DIR}/`)
}

function isInboxRel(rel) {
  return rel === '03-收集箱' || String(rel).startsWith(KNOWLEDGE_INBOX_PREFIX)
}

function relMatchesPrefix(rel, prefix) {
  return rel === prefix || rel.startsWith(`${prefix}/`)
}

function extractBridgeRef(refOrRel) {
  let raw = refOrRel
  let expectedLibraryId = null
  if (isPlainObject(raw)) {
    if (typeof raw.libraryId === 'string' && raw.libraryId) expectedLibraryId = raw.libraryId
    if (typeof raw.rel === 'string' && raw.rel.trim()) raw = raw.rel
    else if (typeof raw.id === 'string' && raw.id.trim()) raw = raw.id
    else if (typeof raw.ref === 'string' && raw.ref.trim()) raw = raw.ref
    else return { ok: false, reason: 'INVALID_REF' }
  }
  if (typeof raw !== 'string') return { ok: false, reason: 'INVALID_REF' }
  let value = raw.trim()
  if (!value) return { ok: false, reason: 'INVALID_REF' }
  if (value.toLowerCase().startsWith(KNOWLEDGE_DOC_ID_PREFIX)) value = value.slice(KNOWLEDGE_DOC_ID_PREFIX.length)
  if (!value) return { ok: false, reason: 'INVALID_REF' }
  return { ok: true, raw: value, expectedLibraryId }
}

export function parseBridgeScope(raw) {
  const out = {
    prefixes: [],
    projectIds: [],
    rels: [],
    personaIds: [],
    productIds: [],
    includeInbox: false,
    filtered: false,
    invalid: false,
    prefixConstraint: false,
    projectConstraint: false,
    relConstraint: false,
    personaConstraint: false,
    productConstraint: false,
    currentPersonaRel: null,
    currentPersonaHash: null,
  }
  if (raw === undefined || raw === null || raw === '') return out
  const addPrefix = (value) => {
    if (typeof value !== 'string') { out.invalid = true; return }
    const trimmed = value.trim()
    if (!trimmed) { out.invalid = true; return }
    const clean = safeRel(trimmed)
    if (!clean) { out.invalid = true; return }
    if (isInboxRel(clean)) out.includeInbox = true
    if (!isArchivedRel(clean)) out.prefixes.push(clean)
  }
  const addExactRel = (value) => {
    if (typeof value !== 'string') { out.invalid = true; return }
    const trimmed = value.trim()
    if (!trimmed) { out.invalid = true; return }
    const clean = safeRel(trimmed)
    if (!clean) { out.invalid = true; return }
    if (isInboxRel(clean)) out.includeInbox = true
    if (!isArchivedRel(clean)) out.rels.push(clean)
  }
  const addScopeId = (list, value) => {
    if (typeof value !== 'string' || !value.trim()) { out.invalid = true; return }
    list.push(value.trim())
  }
  if (typeof raw === 'string') {
    out.filtered = true
    out.prefixConstraint = true
    addPrefix(raw)
    out.prefixes = [...new Set(out.prefixes)]
    return out
  }
  if (Array.isArray(raw)) {
    out.filtered = true
    out.prefixConstraint = true
    for (const entry of raw) addPrefix(entry)
    out.prefixes = [...new Set(out.prefixes)]
    return out
  }
  if (!isPlainObject(raw)) { out.invalid = true; return out }
  if (own(raw, 'includeInbox') && raw.includeInbox !== undefined) {
    if (raw.includeInbox === true) out.includeInbox = true
    else if (raw.includeInbox !== false) out.invalid = true
  }
  for (const key of ['relPrefix', 'prefix', 'relPrefixes', 'prefixes']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.prefixConstraint = true
    const value = raw[key]
    if (Array.isArray(value)) {
      for (const entry of value) addPrefix(entry)
    } else {
      addPrefix(value)
    }
  }
  for (const key of ['rel', 'rels']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.relConstraint = true
    const value = raw[key]
    if (Array.isArray(value)) {
      for (const entry of value) addExactRel(entry)
    } else {
      addExactRel(value)
    }
  }
  const addProject = (value) => {
    if (typeof value !== 'string' || !value.trim()) { out.invalid = true; return }
    out.projectIds.push(value.trim())
  }
  for (const key of ['projectId', 'projectIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.projectConstraint = true
    if (key === 'projectIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addProject(entry)
    } else {
      addProject(raw[key])
    }
  }
  for (const key of ['personaId', 'personaIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.personaConstraint = true
    if (key === 'personaIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addScopeId(out.personaIds, entry)
    } else {
      addScopeId(out.personaIds, raw[key])
    }
  }
  for (const key of ['productId', 'productIds']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    out.filtered = true
    out.productConstraint = true
    if (key === 'productIds') {
      if (!Array.isArray(raw[key])) out.invalid = true
      else for (const entry of raw[key]) addScopeId(out.productIds, entry)
    } else {
      addScopeId(out.productIds, raw[key])
    }
  }
  // Optional session/library routing fields carried through the recall bridge.
  // They never filter documents by themselves and must not invalidate a scope.
  if (own(raw, 'libraryId') && raw.libraryId !== undefined && raw.libraryId !== null) {
    if (typeof raw.libraryId !== 'string' || !raw.libraryId.trim()) out.invalid = true
    else out.libraryId = raw.libraryId.trim()
  }
  if (own(raw, 'sessionId') && raw.sessionId !== undefined && raw.sessionId !== null) {
    if (typeof raw.sessionId !== 'string' || !raw.sessionId.trim()) out.invalid = true
    else out.sessionId = raw.sessionId.trim()
  }
  if (own(raw, 'turn') && raw.turn !== undefined && raw.turn !== null) {
    const value = raw.turn
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) out.turn = value
    else if (typeof value === 'string' && value.trim()) out.turn = value.trim()
    else out.invalid = true
  }
  // Optional currently-selected workspace persona (a knowledge-library doc).
  // This is intentionally distinct from the legacy `personaId/personaIds`
  // frontmatter scope IDs: business documents are NOT filtered by it, only
  // unselected persona/template documents are kept out of general recall and
  // the selected persona is returned as a required, hash-verifiable reference.
  for (const key of ['currentPersonaRel', 'personaRel']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    if (typeof raw[key] !== 'string') { out.invalid = true; continue }
    const clean = safeRel(raw[key])
    if (!clean) { out.invalid = true; continue }
    if (isArchivedRel(clean)) { out.invalid = true; continue }
    out.currentPersonaRel = clean
  }
  for (const key of ['currentPersonaHash', 'personaHash']) {
    if (!own(raw, key) || raw[key] === undefined || raw[key] === null) continue
    if (typeof raw[key] !== 'string' || !/^[0-9a-f]{64}$/.test(raw[key])) { out.invalid = true; continue }
    out.currentPersonaHash = raw[key]
  }
  out.prefixes = [...new Set(out.prefixes)]
  out.projectIds = [...new Set(out.projectIds)]
  out.rels = [...new Set(out.rels)]
  out.personaIds = [...new Set(out.personaIds)]
  out.productIds = [...new Set(out.productIds)]
  return out
}

function scopeProjectPrefixes(scope, projects) {
  const out = []
  if (!scope.projectConstraint) return out
  for (const projectId of scope.projectIds) {
    if (!own(projects, projectId)) continue
    const project = projects[projectId]
    if (!isPlainObject(project) || typeof project.rel !== 'string') continue
    const cleanRel = safeRel(project.rel)
    if (!cleanRel || isArchivedRel(cleanRel)) continue
    out.push(cleanRel)
  }
  return [...new Set(out)]
}

function scopeIdValues(value) {
  if (typeof value !== 'string') return []
  const out = []
  const cleaned = value.trim().replace(/^\[|\]$/g, '')
  for (const part of cleaned.split(/[,\s]+/)) {
    const id = part.trim().replace(/^["']|["']$/g, '')
    if (id) out.push(id)
  }
  return out
}

function documentScopeMetadata(text) {
  let data = {}
  try {
    data = parseFrontmatter(text).data
  } catch {
    data = {}
  }
  const personaIds = new Set()
  const productIds = new Set()
  for (const key of ['personaId', 'persona', 'personaIds']) {
    for (const id of scopeIdValues(data[key])) personaIds.add(id)
  }
  for (const key of ['productId', 'product', 'productIds']) {
    for (const id of scopeIdValues(data[key])) productIds.add(id)
  }
  return { personaIds, productIds }
}

function scopeAllowsMetadata(scope, meta) {
  if (scope.personaConstraint) {
    if (meta.personaIds.size === 0) return false
    if (![...meta.personaIds].some((id) => scope.personaIds.includes(id))) return false
  } else if (meta.personaIds.size > 0) {
    return false
  }
  if (scope.productConstraint) {
    if (meta.productIds.size === 0) return false
    if (![...meta.productIds].some((id) => scope.productIds.includes(id))) return false
  } else if (meta.productIds.size > 0) {
    return false
  }
  return true
}

function scopeAllowsRelStructure(scope, projects, rel) {
  if (scope.prefixConstraint) {
    if (scope.prefixes.length === 0) return false
    if (!scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false
  }
  if (scope.projectConstraint) {
    const projectPrefixes = scopeProjectPrefixes(scope, projects)
    if (projectPrefixes.length === 0) return false
    if (!projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) return false
  }
  if (scope.relConstraint) {
    if (scope.rels.length === 0) return false
    if (!scope.rels.includes(rel)) return false
  }
  if (!scope.includeInbox && isInboxRel(rel)) return false
  return true
}

export function validateBridgeCollectionInput(input) {
  const fail = (code, message) => ({ ok: false, code, message })
  if (!isPlainObject(input)) return fail('INVALID_INPUT', '归集参数必须是对象')
  if (typeof input.turnKey !== 'string') return fail('INVALID_TURN_KEY', 'turnKey 必须是非空字符串')
  const turnKey = input.turnKey.trim()
  if (!turnKey || turnKey.length > BRIDGE_MAX_TURN_KEY || /[\u0000-\u001f\u007f]/.test(turnKey)) {
    return fail('INVALID_TURN_KEY', 'turnKey 必须非空且不超过 200 个字符')
  }
  if (typeof input.sessionId !== 'string') return fail('INVALID_SESSION_ID', 'sessionId 必须是非空字符串')
  const sessionId = input.sessionId.trim()
  if (!sessionId || sessionId.length > BRIDGE_MAX_SESSION_ID || /[\u0000-\u001f\u007f]/.test(sessionId)) {
    return fail('INVALID_SESSION_ID', 'sessionId 必须非空且不超过 200 个字符')
  }
  let title = '会话摘记'
  if (input.title !== undefined && input.title !== null) {
    if (typeof input.title !== 'string') return fail('INVALID_TITLE', 'title 必须是字符串')
    if (input.title.length > 400) return fail('INVALID_TITLE', 'title 过长')
    const cleaned = oneLine(input.title, 160)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[.\s]+/, '')
      .trim()
    if (cleaned) {
      const candidate = safeName(cleaned.slice(0, BRIDGE_MAX_COLLECTION_TITLE))
      if (candidate) title = candidate
    }
  }
  if (typeof input.content !== 'string') return fail('INVALID_CONTENT', 'content 必须是引擎生成的短摘记文本')
  const content = input.content.replace(/\r\n?/g, '\n').trim()
  if (!content) return fail('INVALID_CONTENT', 'content 不能为空')
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(content)) return fail('INVALID_CONTENT', 'content 含有无效控制字符')
  if (Array.from(content).length > BRIDGE_MAX_COLLECTION_CONTENT) {
    return fail('CONTENT_TOO_LONG', 'content 仅接受不超过 4000 字的引擎摘记')
  }
  if (!Array.isArray(input.sources)) return fail('INVALID_SOURCES', 'sources 必须是数组')
  if (input.sources.length > BRIDGE_MAX_COLLECTION_SOURCES) return fail('TOO_MANY_SOURCES', 'sources 最多 20 项')
  const sources = []
  for (const source of input.sources) {
    if (!isPlainObject(source)) return fail('INVALID_SOURCES', 'sources 含有无效项')
    const out = {}
    let hasRef = false
    if (source.id !== undefined && source.id !== null) {
      if (typeof source.id !== 'string') return fail('INVALID_SOURCES', 'sources.id 必须是字符串')
      const id = source.id.trim()
      if (!id || id.length > 200 || /[\u0000-\u001f\u007f]/.test(id)) return fail('INVALID_SOURCES', 'sources.id 无效')
      out.id = id
      hasRef = true
    }
    if (source.rel !== undefined && source.rel !== null) {
      if (typeof source.rel !== 'string') return fail('INVALID_SOURCES', 'sources.rel 必须是字符串')
      const rel = safeRel(source.rel)
      if (!rel || isArchivedRel(rel)) return fail('INVALID_SOURCES', 'sources.rel 无效')
      out.rel = rel
      hasRef = true
    }
    if (!hasRef) return fail('INVALID_SOURCES', 'sources 每项至少需要 id 或 rel')
    if (source.hash !== undefined && source.hash !== null) {
      if (typeof source.hash !== 'string' || !/^[A-Za-z0-9:_-]{1,128}$/.test(source.hash)) {
        return fail('INVALID_SOURCES', 'sources.hash 无效')
      }
      out.hash = source.hash
    }
    if (source.title !== undefined && source.title !== null) {
      if (typeof source.title !== 'string') return fail('INVALID_SOURCES', 'sources.title 必须是字符串')
      out.title = oneLine(source.title, 200)
    }
    sources.push(out)
  }
  let reason = null
  if (input.reason !== undefined && input.reason !== null) {
    if (typeof input.reason !== 'string') return fail('INVALID_REASON', 'reason 必须是字符串')
    if (input.reason.length > 400) return fail('INVALID_REASON', 'reason 过长')
    reason = oneLine(input.reason, 200).trim() || null
  }
  return { ok: true, value: { turnKey, sessionId, title, content, sources, reason } }
}

/* ----------------------------- bridge service ---------------------------- */

/**
 * Create the optional Host-internal `no996KnowledgeV1` service.
 * `getLibrary` is read on every call so a controller rebind (root change)
 * immediately redirects the same service to the current library; the old
 * library is disposed and its references stop resolving.
 */
export function createKnowledgeBridge(getLibrary, options = {}) {
  const readLibrary = typeof getLibrary === 'function' ? getLibrary : () => getLibrary
  const opts = isPlainObject(options) ? options : {}
  const isServiceDisposed = typeof opts.isDisposed === 'function' ? opts.isDisposed : () => false
  const rootReason = typeof opts.rootReason === 'function' ? opts.rootReason : () => 'DATA_ROOT_UNCONFIGURED'
  const listeners = new Set()
  const turnSources = new Map()

  function normalizeTurnValue(turn) {
    if (isPlainObject(turn) && own(turn, 'turn')) turn = turn.turn
    if (typeof turn === 'number' && Number.isFinite(turn)) return turn
    if (typeof turn === 'string' && turn.trim()) return turn.trim()
    return null
  }

  function normalizeSessionValue(value) {
    return typeof value === 'string' && value.trim() ? value.trim() : null
  }

  async function prepareLibrary(lib) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (isServiceDisposed()) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (!lib) {
        const reason = rootReason()
        return { lib: null, reason: typeof reason === 'string' && reason ? reason : 'DATA_ROOT_UNCONFIGURED' }
      }
      if (lib.disposed) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (!lib.loaded) {
        try { await lib.load() } catch { /* re-evaluated on the next loop turn */ }
        continue
      }
      if (lib.disposed) return { lib: null, reason: 'LIBRARY_DISPOSED' }
      if (lib.missingRoot || !existsSync(lib.root)) return { lib: null, reason: 'ROOT_MISSING' }
      if (!lib.state || !lib.state.initialized) return { lib: null, reason: 'NOT_INITIALIZED' }
      const readonlyAllowed = lib.forcedReadOnly && lib.externalState && lib.lockHeld && !lib.lockConflict
      if (!readonlyAllowed && (lib.readOnly || !lib.lockHeld || lib.lockConflict)) return { lib: null, reason: 'LIBRARY_LOCKED' }
      if (lib.lockConflict || !lib.lockHeld) return { lib: null, reason: 'LIBRARY_LOCKED' }
      return { lib, reason: null }
    }
    return { lib: null, reason: 'LIBRARY_UNAVAILABLE' }
  }

  async function loadState() {
    return prepareLibrary(readLibrary())
  }

  async function resolveTarget(optionsInput, scope) {
    if (isServiceDisposed()) return { reason: 'LIBRARY_DISPOSED' }
    const sessionId = normalizeSessionValue(optionsInput.sessionId) || (scope ? normalizeSessionValue(scope.sessionId) : null)
    let libraryId = typeof optionsInput.libraryId === 'string' && optionsInput.libraryId.trim() ? optionsInput.libraryId.trim() : null
    if (!libraryId && scope && typeof scope.libraryId === 'string' && scope.libraryId.trim()) libraryId = scope.libraryId.trim()
    const rawTurn = optionsInput.turn !== undefined ? optionsInput.turn : (scope ? scope.turn : undefined)
    const turn = normalizeTurnValue(rawTurn)
    if (sessionId && typeof opts.resolveSession === 'function') {
      const resolved = await opts.resolveSession(sessionId, libraryId)
      if (resolved && resolved.disabled) return { sessionId, turn, libraryId, disabled: true, reason: 'SESSION_DISABLED' }
      if (resolved && resolved.lib) return { sessionId, turn, libraryId, lib: resolved.lib, libraryName: resolved.libraryName || resolved.lib.name || null }
      return { sessionId, turn, libraryId, reason: resolved?.reason || 'LIBRARY_UNAVAILABLE' }
    }
    if (libraryId && typeof opts.resolveLibraryById === 'function') {
      const lib = await opts.resolveLibraryById(libraryId)
      if (!lib) return { sessionId, turn, libraryId, reason: 'LIBRARY_UNAVAILABLE' }
      return { sessionId, turn, libraryId, lib, libraryName: lib.name || null }
    }
    return { sessionId, turn, libraryId, lib: readLibrary() }
  }

  function recordTurnSources(sessionId, turn, libraryId, libraryName, items) {
    if (!sessionId || turn === null || turn === undefined) return
    const key = `${sessionId}:${String(turn)}`
    let entry = turnSources.get(key)
    if (!entry) {
      if (turnSources.size >= MAX_TURN_SOURCES) {
        const oldest = turnSources.keys().next().value
        if (oldest !== undefined) turnSources.delete(oldest)
      }
      entry = { sessionId, turn, at: nowIso(), libraryId: libraryId || null, libraryName: libraryName || null, items: [] }
    }
    entry.at = nowIso()
    entry.libraryId = libraryId || entry.libraryId || null
    entry.libraryName = libraryName || entry.libraryName || null
    const merged = new Map()
    for (const item of entry.items) {
      if (!item) continue
      merged.set(`${item.libraryId || ''}:${item.id || item.rel}`, item)
    }
    for (const item of items) {
      if (!item || !item.rel) continue
      const record = {
        id: item.id,
        rel: item.rel,
        title: item.title,
        libraryId: item.libraryId || libraryId || null,
        libraryName: item.libraryName || libraryName || null,
        hash: item.hash,
        excerpt: item.excerpt,
      }
      merged.set(`${record.libraryId || ''}:${record.id || record.rel}`, record)
    }
    entry.items = [...merged.values()].slice(0, MAX_TURN_SOURCE_ITEMS)
    turnSources.set(key, entry)
  }

  function getTurnSources(sessionId, turn) {
    const sid = typeof sessionId === 'string' ? sessionId.trim() : String(sessionId ?? '')
    const normalizedTurn = normalizeTurnValue(turn)
    const entry = normalizedTurn === null ? null : turnSources.get(`${sid}:${String(normalizedTurn)}`)
    if (!entry) return { sessionId: sid, turn: normalizedTurn, at: null, libraryId: null, libraryName: null, items: [] }
    return {
      sessionId: entry.sessionId,
      turn: entry.turn,
      at: entry.at,
      libraryId: entry.libraryId || null,
      libraryName: entry.libraryName || null,
      items: entry.items.map((item) => ({ ...item })),
    }
  }

  async function searchAuthorized(query, searchOptions = {}) {
    try {
      const optionsInput = isPlainObject(searchOptions) ? searchOptions : {}
      const scope = parseBridgeScope(optionsInput.scope)
      const route = await resolveTarget(optionsInput, scope)
      if (route.disabled) return { available: false, items: [], libraryId: null, libraryName: null, reason: 'SESSION_DISABLED' }
      if (!route.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: route.reason || 'DATA_ROOT_UNCONFIGURED' }
      const state = await prepareLibrary(route.lib)
      if (!state.lib) return { available: false, items: [], libraryId: null, libraryName: null, reason: state.reason }
      const lib = state.lib
      const libraryId = lib.state.libraryId || null
      const libraryName = lib.name || route.libraryName || null
      const revision = Number.isInteger(lib.state.revision) ? lib.state.revision : 0
      const empty = (extra = {}) => ({ available: true, items: [], libraryId, libraryName, revision, ...extra })
      let limit = Number(optionsInput.limit)
      limit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), BRIDGE_MAX_LIMIT) : BRIDGE_DEFAULT_LIMIT
      if (typeof query !== 'string') return empty()
      const q = query.trim().toLowerCase().slice(0, BRIDGE_MAX_QUERY_CHARS)
      if (!q) return empty()
      if (scope.invalid) return empty({ reason: 'INVALID_SCOPE' })
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {}
      const projectPrefixes = scopeProjectPrefixes(scope, projects)
      if (scope.projectConstraint && projectPrefixes.length === 0) return empty()
      if (scope.prefixConstraint && scope.prefixes.length === 0) return empty()
      if (scope.relConstraint && scope.rels.length === 0) return empty()
      if (scope.personaConstraint && scope.personaIds.length === 0) return empty()
      if (scope.productConstraint && scope.productIds.length === 0) return empty()
      const exactRels = scope.relConstraint ? new Set(scope.rels) : null
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {}
      const candidates = []
      let personaSelection = null
      if (scope.currentPersonaRel) {
        const personaRel = scope.currentPersonaRel
        const selected = { required: true, available: false, rel: personaRel }
        try {
          const doc = own(docs, personaRel) ? docs[personaRel] : null
          if (!doc || doc.kind !== 'document') {
            personaSelection = { ...selected, reason: 'PERSONA_NOT_FOUND' }
          } else {
            const safe = await lib.resolveSafe(personaRel)
            const info = await lstat(safe.abs)
            if (info.isSymbolicLink() || !info.isFile()) {
              personaSelection = { ...selected, reason: 'PERSONA_NOT_FOUND' }
            } else if (info.size > MAX_TEXT_BYTES) {
              personaSelection = { ...selected, reason: 'PERSONA_TOO_LARGE' }
            } else {
              const bytes = await readFile(safe.abs)
              const text = bytes.toString('utf8')
              const classification = classifyPersonaDocument(personaRel, text)
              const hash = sha256(bytes)
              if (classification === 'persona-template') {
                personaSelection = { ...selected, reason: 'PERSONA_IS_TEMPLATE' }
              } else if (classification !== 'persona') {
                personaSelection = { ...selected, reason: 'PERSONA_NOT_ROLE' }
              } else if (scope.currentPersonaHash && hash !== scope.currentPersonaHash) {
                personaSelection = { ...selected, reason: 'PERSONA_CHANGED', hash }
              } else {
                const title = personaTitleFromDoc(personaRel, text)
                personaSelection = {
                  required: true,
                  available: true,
                  id: `${KNOWLEDGE_DOC_ID_PREFIX}${personaRel}`,
                  rel: personaRel,
                  title,
                  hash,
                  revision,
                  excerpt: personaExcerptFromDoc(text, BRIDGE_MAX_EXCERPT_CHARS),
                }
              }
            }
          }
        } catch {
          personaSelection = { ...selected, reason: 'PERSONA_UNREADABLE' }
        }
      }
      for (const [rel, doc] of Object.entries(docs)) {
        if (!doc || doc.kind !== 'document') continue
        if (typeof rel !== 'string' || !safeRel(rel)) continue
        if (isArchivedRel(rel)) continue
        if (!scope.includeInbox && isInboxRel(rel)) continue
        if (scope.prefixConstraint && !scope.prefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue
        if (scope.projectConstraint && !projectPrefixes.some((prefix) => relMatchesPrefix(rel, prefix))) continue
        if (exactRels && !exactRels.has(rel)) continue
        if (Number(doc.size) > MAX_TEXT_BYTES) continue
        let bytes
        try {
          const safe = await lib.resolveSafe(rel)
          const info = await lstat(safe.abs)
          if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue
          bytes = await readFile(safe.abs)
        } catch {
          continue
        }
        if (!bytes || bytes.length > MAX_TEXT_BYTES) continue
        const text = bytes.toString('utf8')
        if (scope.currentPersonaRel) {
          const classification = classifyPersonaDocument(rel, text)
          if (classification === 'persona-template') continue
          if (classification === 'persona' && rel !== scope.currentPersonaRel) continue
        }
        if (!scopeAllowsMetadata(scope, documentScopeMetadata(text))) continue
        const title = bridgeTitleFromRel(rel)
        const nameHit = title.toLowerCase().includes(q) || rel.toLowerCase().includes(q)
        const index = text.toLowerCase().indexOf(q)
        if (!nameHit && index < 0) continue
        const contentSnippet = index >= 0
          ? text.slice(Math.max(0, index - 50), index + 120).replace(/\s+/g, ' ').trim()
          : text.slice(0, 120).replace(/\s+/g, ' ').trim()
        const excerpt = (index >= 0 ? contentSnippet : `${rel} · ${contentSnippet}`).trim().slice(0, BRIDGE_MAX_EXCERPT_CHARS)
        candidates.push({
          score: (nameHit ? 10 : 0) + (index >= 0 ? 1 : 0),
          item: { id: `${KNOWLEDGE_DOC_ID_PREFIX}${rel}`, rel, title, excerpt, hash: sha256(bytes), revision },
        })
        if (candidates.length >= BRIDGE_MAX_CANDIDATES) break
      }
      candidates.sort((a, b) => b.score - a.score || a.item.rel.localeCompare(b.item.rel))
      const routed = Boolean(route.sessionId || route.libraryId)
      const personaItem = personaSelection && personaSelection.available
        ? {
            id: personaSelection.id,
            rel: personaSelection.rel,
            title: personaSelection.title,
            excerpt: personaSelection.excerpt,
            hash: personaSelection.hash,
            revision: personaSelection.revision,
          }
        : null
      const businessLimit = personaItem ? Math.max(0, limit - 1) : limit
      const items = candidates
        .filter((entry) => entry.item.rel !== personaSelection?.rel)
        .slice(0, businessLimit)
        .map((entry) => {
        const item = { ...entry.item }
        if (routed) {
          item.libraryId = libraryId
          item.libraryName = libraryName
        }
        return item
      })
      if (personaItem) {
        if (routed) {
          personaItem.libraryId = libraryId
          personaItem.libraryName = libraryName
        }
        items.unshift(personaItem)
      }
      if (route.sessionId && route.turn !== null) recordTurnSources(route.sessionId, route.turn, libraryId, libraryName, items)
      return {
        available: true,
        items,
        libraryId,
        libraryName,
        revision,
        ...(personaSelection ? { persona: personaSelection } : {}),
      }
    } catch {
      return { available: false, items: [], libraryId: null, reason: 'SEARCH_FAILED' }
    }
  }

  async function resolveAuthorized(refOrRel, options = {}) {
    try {
      const optionsInput = isPlainObject(options) ? options : {}
      const scope = optionsInput.scope !== undefined && optionsInput.scope !== null ? parseBridgeScope(optionsInput.scope) : null
      const route = await resolveTarget(optionsInput, scope)
      if (route.disabled) return { available: false, reason: 'SESSION_DISABLED' }
      if (!route.lib) return { available: false, reason: route.reason || 'DATA_ROOT_UNCONFIGURED' }
      const state = await prepareLibrary(route.lib)
      if (!state.lib) return { available: false, reason: state.reason }
      const lib = state.lib
      if (scope && scope.invalid) return { available: false, reason: 'INVALID_SCOPE' }
      const extracted = extractBridgeRef(refOrRel)
      if (!extracted.ok) return { available: false, reason: extracted.reason }
      const libraryId = lib.state.libraryId || null
      const libraryName = lib.name || route.libraryName || null
      if (extracted.expectedLibraryId && extracted.expectedLibraryId !== libraryId) {
        return { available: false, reason: 'LIBRARY_CHANGED' }
      }
      const clean = safeRel(extracted.raw)
      if (!clean) return { available: false, reason: 'INVALID_PATH' }
      if (isArchivedRel(clean)) return { available: false, reason: 'ARCHIVED' }
      const projects = isPlainObject(lib.state.projects) ? lib.state.projects : {}
      if (scope && !scopeAllowsRelStructure(scope, projects, clean)) return { available: false, reason: 'OUT_OF_SCOPE' }
      const docs = isPlainObject(lib.state.docs) ? lib.state.docs : {}
      const doc = own(docs, clean) ? docs[clean] : null
      if (!doc) return { available: false, reason: 'NOT_INDEXED' }
      if (doc.kind !== 'document') return { available: false, reason: 'NOT_DOCUMENT' }
      let safe
      try {
        safe = await lib.resolveSafe(clean)
      } catch (error) {
        return { available: false, reason: error instanceof KnowledgeError ? error.code : 'INVALID_PATH' }
      }
      let info
      try {
        info = await lstat(safe.abs)
      } catch (error) {
        return { available: false, reason: error?.code === 'ENOENT' || error?.code === 'ENOTDIR' ? 'NOT_FOUND' : 'UNREADABLE' }
      }
      if (info.isSymbolicLink()) return { available: false, reason: 'PATH_ESCAPE' }
      if (!info.isFile()) return { available: false, reason: 'NOT_FOUND' }
      if (info.size > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: 'FILE_TOO_LARGE' }
      let bytes
      try {
        bytes = await readFile(safe.abs)
      } catch (error) {
        return { available: false, reason: error?.code === 'ENOENT' ? 'NOT_FOUND' : 'UNREADABLE' }
      }
      if (bytes.length > BRIDGE_MAX_HASH_BYTES) return { available: false, reason: 'FILE_TOO_LARGE' }
      if (scope && scope.currentPersonaRel) {
        const classification = classifyPersonaDocument(clean, bytes.toString('utf8'))
        if (classification === 'persona-template') return { available: false, reason: 'OUT_OF_SCOPE' }
        if (classification === 'persona' && clean !== scope.currentPersonaRel) return { available: false, reason: 'OUT_OF_SCOPE' }
        if (clean === scope.currentPersonaRel && scope.currentPersonaHash && sha256(bytes) !== scope.currentPersonaHash) {
          return { available: false, reason: 'PERSONA_CHANGED' }
        }
      }
      if (scope && !scopeAllowsMetadata(scope, documentScopeMetadata(bytes.toString('utf8')))) {
        return { available: false, reason: 'OUT_OF_SCOPE' }
      }
      return {
        available: true,
        id: `${KNOWLEDGE_DOC_ID_PREFIX}${clean}`,
        rel: clean,
        title: bridgeTitleFromRel(clean),
        hash: sha256(bytes),
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        libraryId,
        libraryName,
      }
    } catch {
      return { available: false, reason: 'RESOLVE_FAILED' }
    }
  }

  async function offerCollection(input) {
    try {
      const validation = validateBridgeCollectionInput(input)
      if (!validation.ok) return bridgeOfferRejected(validation.code, validation.message, 400)
      const state = await loadState()
      if (!state.lib) {
        const code = state.reason || 'LIBRARY_UNAVAILABLE'
        return bridgeOfferRejected(code, bridgeReasonMessage(code), bridgeReasonStatus(code))
      }
      const value = validation.value
      try {
        const result = await state.lib.offerCollectionPending({
          dedupeKey: `${KNOWLEDGE_COLLECTION_DEDUPE_PREFIX}${value.turnKey}`,
          turnKey: value.turnKey,
          sessionId: value.sessionId,
          title: value.title,
          content: value.content,
          sources: value.sources,
          reason: value.reason,
        })
        return {
          ok: true,
          duplicate: result.duplicate === true,
          rel: result.rel,
          revision: result.revision,
          status: 'pending',
          libraryId: state.lib.state.libraryId || null,
        }
      } catch (error) {
        if (error instanceof KnowledgeError) return bridgeOfferRejected(error.code, error.message, error.status)
        return bridgeOfferRejected('OFFER_FAILED', bridgeReasonMessage('OFFER_FAILED'), 500)
      }
    } catch {
      return bridgeOfferRejected('OFFER_FAILED', bridgeReasonMessage('OFFER_FAILED'), 500)
    }
  }

  function onChange(listener) {
    if (typeof listener !== 'function') return () => {}
    if (isServiceDisposed()) return () => {}
    listeners.add(listener)
    let active = true
    return () => {
      if (!active) return
      active = false
      listeners.delete(listener)
    }
  }

  function emit(event) {
    for (const listener of [...listeners]) {
      try {
        const result = listener(event)
        if (result && typeof result.catch === 'function') result.catch(() => {})
      } catch {
        // A listener failure must never break reconcile or another listener.
      }
    }
  }

  function emitFromLibrary(lib, event) {
    if (isServiceDisposed()) return
    if (readLibrary() !== lib) return
    const changes = Array.isArray(event?.changes)
      ? event.changes.map((entry) => ({ revision: entry.revision, type: entry.type, rel: entry.rel, at: entry.at }))
      : []
    emit({
      type: 'docs-changed',
      libraryId: lib.state?.libraryId || null,
      revision: Number.isInteger(lib.state?.revision) ? lib.state.revision : 0,
      at: typeof event?.at === 'string' && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === 'string' ? event.reason : 'scan',
      changes,
    })
  }

  function notifyControllerEvent(event) {
    emit({
      type: event?.type === 'library-disposed' ? 'library-disposed' : 'library-rebound',
      libraryId: event?.libraryId ?? null,
      revision: Number.isInteger(event?.revision) ? event.revision : 0,
      at: typeof event?.at === 'string' && event.at ? event.at : nowIso(),
      reason: typeof event?.reason === 'string' ? event.reason : undefined,
    })
  }

  function clearListeners() {
    listeners.clear()
    turnSources.clear()
  }

  async function getSessionBinding(sessionId) {
    try {
      if (typeof sessionId !== 'string' || !sessionId.trim()) {
        return { projectId: null, pinned: [], available: false, reason: 'INVALID_SESSION' }
      }
      const sid = sessionId.trim()
      if (isServiceDisposed()) return { projectId: null, pinned: [], available: false, reason: 'LIBRARY_DISPOSED' }
      let selection = null
      if (typeof opts.getSessionSelection === 'function') {
        try { selection = await opts.getSessionSelection(sid) } catch { selection = null }
      }
      if (selection && selection.enabled === false) {
        return {
          projectId: null,
          pinned: [],
          available: true,
          enabled: false,
          libraryId: selection.libraryId ?? null,
          libraryName: selection.libraryName ?? null,
          reason: selection.reason || 'SESSION_DISABLED',
        }
      }
      let targetLib = selection && selection.lib ? selection.lib : null
      if (!targetLib && typeof opts.resolveSession === 'function') {
        const resolved = await opts.resolveSession(sid)
        if (resolved && resolved.disabled) {
          return {
            projectId: null,
            pinned: [],
            available: true,
            enabled: false,
            libraryId: selection?.libraryId ?? null,
            libraryName: selection?.libraryName ?? resolved.libraryName ?? null,
            reason: 'SESSION_DISABLED',
          }
        }
        if (resolved && resolved.lib) targetLib = resolved.lib
      }
      if (!targetLib) targetLib = readLibrary()
      const state = await prepareLibrary(targetLib)
      if (!state.lib) {
        return {
          projectId: null,
          pinned: [],
          available: false,
          enabled: selection?.enabled !== false,
          libraryId: selection?.libraryId ?? targetLib?.state?.libraryId ?? null,
          libraryName: targetLib?.name ?? selection?.libraryName ?? null,
          reason: state.reason || 'LIBRARY_UNAVAILABLE',
        }
      }
      const result = await state.lib.getBinding(sid)
      return {
        projectId: result?.binding?.projectId ?? null,
        pinned: Array.isArray(result?.binding?.pinned) ? [...result.binding.pinned] : [],
        available: true,
        enabled: true,
        libraryId: state.lib.state.libraryId || null,
        libraryName: state.lib.name || null,
      }
    } catch {
      return { projectId: null, pinned: [], available: false, reason: 'BINDING_UNAVAILABLE' }
    }
  }

  const service = {
    version: BRIDGE_CONTRACT_VERSION,
    searchAuthorized,
    resolveAuthorized,
    offerCollection,
    onChange,
    search: searchAuthorized,
    resolve: resolveAuthorized,
    getSessionBinding,
    getTurnSources,
  }
  Object.defineProperties(service, {
    _emitFromLibrary: { value: emitFromLibrary, enumerable: false },
    _notifyControllerEvent: { value: notifyControllerEvent, enumerable: false },
    _clearListeners: { value: clearListeners, enumerable: false },
    _listenerCount: { get: () => listeners.size, enumerable: false },
  })
  return service
}
