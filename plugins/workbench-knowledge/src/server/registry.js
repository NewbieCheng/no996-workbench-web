/**
 * No996 Workbench Knowledge — library registry (`<settingsDir>/libraries.json`).
 *
 * Pure normalization/record helpers plus read/write of the persisted registry.
 * Launcher-suggested records are never persisted; invalid entries and reserved
 * session keys are dropped on load so a hand-edited file cannot poison routes.
 */
import { mkdir, readFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, resolve } from 'node:path'
import { RESERVED_OBJECT_KEYS } from './config.js'
import { atomicWrite, isPlainObject, libraryIdFor, nowIso } from './util.js'

/** Normalize any parsed JSON into the v1 registry shape, dropping unsafe entries. */
export function normalizeRegistry(parsed) {
  const out = { version: 1, activeId: null, libraries: [], sessions: {} }
  if (!isPlainObject(parsed)) return out
  if (Array.isArray(parsed.libraries)) {
    for (const raw of parsed.libraries) {
      if (!isPlainObject(raw) || typeof raw.root !== 'string' || !raw.root.trim() || !isAbsolute(raw.root)) continue
      const root = resolve(raw.root)
      const id = libraryIdFor(root)
      if (out.libraries.some((entry) => entry.id === id)) continue
      out.libraries.push({
        id,
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 120) : (basename(root) || '知识库'),
        root,
        mode: raw.mode === 'readonly' ? 'readonly' : 'readwrite',
        structure: raw.structure === 'custom' ? 'custom' : 'standard',
        createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : nowIso(),
      })
    }
  }
  if (typeof parsed.activeId === 'string' && out.libraries.some((entry) => entry.id === parsed.activeId)) {
    out.activeId = parsed.activeId
  }
  if (isPlainObject(parsed.sessions)) {
    for (const [sessionId, value] of Object.entries(parsed.sessions)) {
      if (!isPlainObject(value) || RESERVED_OBJECT_KEYS.has(sessionId)) continue
      out.sessions[sessionId] = {
        libraryId: typeof value.libraryId === 'string' && value.libraryId.trim() ? value.libraryId.trim() : null,
        enabled: value.enabled !== false,
      }
    }
  }
  return out
}

/** Build a fresh active-library record for `root`. */
export function makeRecordFor(root, name) {
  return {
    id: libraryIdFor(root),
    name: name || basename(root) || '知识库',
    root: resolve(root),
    mode: 'readwrite',
    structure: 'standard',
    createdAt: nowIso(),
  }
}

/** Find or append the record for `root` in an already-loaded registry. */
export function ensureRecordForRoot(registry, root, extra = {}) {
  const id = libraryIdFor(root)
  let record = registry.libraries.find((entry) => entry.id === id)
  if (!record) {
    record = makeRecordFor(root, extra.name)
    if (extra.mode) record.mode = extra.mode
    if (extra.structure) record.structure = extra.structure
    registry.libraries.push(record)
  }
  return record
}

/** Read + normalize `<settingsDir>/libraries.json`; missing/corrupt files yield an empty registry. */
export async function loadRegistryFile(registryFile) {
  let parsed = null
  try { parsed = JSON.parse(await readFile(registryFile, 'utf8')) } catch { parsed = null }
  return normalizeRegistry(parsed)
}

/** Persist the registry atomically, omitting launcher-suggested (unconfirmed) records. */
export async function persistRegistryFile(registry, registryFile) {
  if (!registry) return false
  try {
    await mkdir(dirname(registryFile), { recursive: true })
    const persisted = { ...registry, libraries: registry.libraries.filter((entry) => !entry.suggested) }
    await atomicWrite(registryFile, `${JSON.stringify(persisted, null, 2)}\n`)
    return true
  } catch {
    return false
  }
}
