/**
 * Rebuildable local SQLite FTS5 index for MyBrain (M06).
 *
 * The index is a disposable cache: MyBrain state.json and memory/*.md remain
 * the sole source of truth. Private documents are never written to the index.
 * CJK text is indexed one character per FTS token (joined with spaces) so FTS5's
 * unicode61 tokenizer can match Chinese words/bigrams without external deps.
 */
import { DatabaseSync } from 'node:sqlite'
import { closeSync, existsSync, openSync, readSync, renameSync, rmSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname } from 'node:path'
import { mkdirSync } from 'node:fs'

const INDEX_SCHEMA_VERSION = 1

export interface MemoryIndexDocument {
  id: string
  revision: number
  title: string
  body: string
  tags: readonly string[]
  privacy: 'private' | 'internal' | 'public'
}

export interface MemoryIndexHit {
  id: string
  revision: number
  title: string
  snippet: string
  score: number
}

export interface RebuildIndexResult {
  ok: true
  indexed: number
  excludedPrivate: number
  indexPath: string
}

export interface MemoryIndexMeta {
  /** MyBrain state revision this cache was built from. */
  snapshotRevision?: number
  /** Optional source revision alias; falls back to snapshotRevision. */
  sourceRevision?: number
}

export type SearchIndexResult =
  | { ok: true; hits: MemoryIndexHit[] }
  | { ok: false; error: 'INDEX_MISSING' | 'INDEX_CORRUPT' | 'INDEX_UNAVAILABLE' }

export function indexText(input: string): string {
  // Emit one FTS token per non-whitespace code point. Phrase queries then
  // behave like the linear scanner's case-insensitive substring matching for
  // CJK and Latin/digits alike (FTS5's unicode61 tokenizer drops separators).
  return [...input]
    .map((ch) => (/\s/.test(ch) ? ' ' : ` ${ch.toLowerCase()} `))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildFtsQuery(query: string): string {
  // Split the ORIGINAL query on whitespace (same semantics as the linear
  // scanner). Each term becomes one FTS phrase: CJK terms are spaced one
  // character per token so the phrase only matches contiguous characters,
  // while Latin words stay intact. Multiple terms are combined with AND.
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((term) => term.length > 0)
    .slice(0, 24)
  const parts: string[] = []
  for (const term of terms) {
    // A punctuation-only term has no FTS tokens; let the caller fall back to
    // the authoritative linear scan so its substring semantics are preserved.
    if (!/[\p{L}\p{N}]/u.test(term)) return ''
    const text = indexText(term)
    if (!text) continue
    parts.push(`"${text.replace(/"/g, '""')}"`)
  }
  return parts.join(' AND ')
}

function openReadable(indexPath: string): DatabaseSync | null {
  if (!existsSync(indexPath)) return null
  if (!hasSqliteHeader(indexPath)) return null
  try {
    const db = new DatabaseSync(indexPath, { readOnly: true })
    const rows = db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name='memory_index'").all()
    if (rows.length === 0) {
      db.close()
      return null
    }
    return db
  } catch {
    return null
  }
}

function hasSqliteHeader(indexPath: string): boolean {
  try {
    const fd = openSync(indexPath, 'r')
    try {
      const header = Buffer.alloc(16)
      const read = readSync(fd, header, 0, 16, 0)
      return read === 16 && header.toString('latin1') === 'SQLite format 3\0'
    } finally {
      closeSync(fd)
    }
  } catch {
    return false
  }
}

export function memoryIndexStatus(indexPath: string): 'ready' | 'dirty' | 'not_built' {
  if (!existsSync(indexPath)) return 'not_built'
  const db = openReadable(indexPath)
  if (!db) return 'dirty'
  try {
    db.prepare('SELECT count(*) AS n FROM memory_index').get()
    return 'ready'
  } catch {
    return 'dirty'
  } finally {
    db.close()
  }
}

/** Atomically rebuild the whole index from source documents. */
/** Read the state revision recorded when the cache was built, or null if unknown/corrupt. */
export function readMemoryIndexRevision(indexPath: string): number | null {
  const db = openReadable(indexPath)
  if (!db) return null
  try {
    const row = db.prepare("SELECT value FROM meta WHERE key = 'snapshot_revision'").get() as
      | { value?: unknown }
      | undefined
    if (!row || typeof row.value !== 'string') return null
    const revision = Number(row.value)
    return Number.isInteger(revision) && revision >= 0 ? revision : null
  } catch {
    return null
  } finally {
    try {
      db.close()
    } catch {
      // ignore close errors on a corrupt cache
    }
  }
}

export function rebuildMemoryIndex(
  indexPath: string,
  docs: readonly MemoryIndexDocument[],
  meta: MemoryIndexMeta = {},
): RebuildIndexResult {
  mkdirSync(dirname(indexPath), { recursive: true })
  const temp = `${indexPath}.${process.pid}.${randomUUID()}.tmp`
  const db = new DatabaseSync(temp)
  let indexed = 0
  let excludedPrivate = 0
  try {
    db.exec(`
      PRAGMA journal_mode = DELETE;
      CREATE TABLE docs (
        id TEXT PRIMARY KEY, revision INTEGER NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, tags TEXT NOT NULL
      );
      CREATE VIRTUAL TABLE fts USING fts5(id UNINDEXED, text);
      CREATE VIEW memory_index AS SELECT id, revision FROM docs;
      CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `)
    const insertDoc = db.prepare('INSERT INTO docs (id, revision, title, body, tags) VALUES (?, ?, ?, ?, ?)')
    const insertFts = db.prepare('INSERT INTO fts (id, text) VALUES (?, ?)')
    const insertMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)')
    const snapshotRevision = meta.snapshotRevision ?? meta.sourceRevision
    const sourceRevision = meta.sourceRevision ?? meta.snapshotRevision
    db.exec('BEGIN')
    insertMeta.run('schema_version', String(INDEX_SCHEMA_VERSION))
    if (snapshotRevision !== undefined) insertMeta.run('snapshot_revision', String(snapshotRevision))
    if (sourceRevision !== undefined) insertMeta.run('source_revision', String(sourceRevision))
    for (const doc of docs) {
      if (doc.privacy === 'private') {
        excludedPrivate += 1
        continue
      }
      const searchable = indexText(`${doc.title} ${doc.tags.join(' ')} ${doc.body}`)
      insertDoc.run(doc.id, doc.revision, doc.title, doc.body, doc.tags.join(' '))
      insertFts.run(doc.id, searchable)
      indexed += 1
    }
    db.exec('COMMIT')
  } finally {
    db.close()
  }
  try {
    renameSync(temp, indexPath)
  } catch (error) {
    rmSync(temp, { force: true })
    throw error
  }
  return { ok: true, indexed, excludedPrivate, indexPath }
}

export function searchMemoryIndex(indexPath: string, query: string, limit = 20): SearchIndexResult {
  if (!existsSync(indexPath)) return { ok: false, error: 'INDEX_MISSING' }
  if (!hasSqliteHeader(indexPath)) return { ok: false, error: 'INDEX_CORRUPT' }
  const ftsQuery = buildFtsQuery(query)
  if (!ftsQuery) return { ok: true, hits: [] }
  const maxRows = Number.isFinite(limit) ? Math.max(1, Math.min(1_000_000, Math.floor(limit))) : 1_000_000
  let db: DatabaseSync | null = null
  try {
    db = new DatabaseSync(indexPath, { readOnly: true })
    db.prepare('SELECT count(*) AS n FROM memory_index').get()
    const rows = db.prepare(`
      SELECT d.id AS id, d.revision AS revision, d.title AS title, d.body AS body, bm25(fts) AS rank
      FROM fts JOIN docs d ON d.id = fts.id
      WHERE fts MATCH ?
      ORDER BY rank ASC, d.id ASC
      LIMIT ?
    `).all(ftsQuery, maxRows) as Array<{
      id: string; revision: number; title: string; body: string; rank: number
    }>
    return {
      ok: true,
      hits: rows.map((row) => ({
        id: row.id,
        revision: Number(row.revision),
        title: row.title,
        snippet: snippet(row.body, query),
        score: Number.isFinite(row.rank) ? -Number(row.rank) : 0,
      })),
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (/no such table|does not exist|not a database|file is not a database/i.test(message)) {
      return { ok: false, error: 'INDEX_CORRUPT' }
    }
    return { ok: false, error: 'INDEX_CORRUPT' }
  } finally {
    try {
      db?.close()
    } catch {
      // ignore close errors on a corrupt cache
    }
  }
}

function snippet(body: string, query: string): string {
  const flat = body.replace(/\s+/g, ' ').trim()
  if (flat.length <= 120) return flat
  const compactQuery = query.trim().split(/\s+/).filter(Boolean)[0]?.toLowerCase() ?? ''
  const lower = flat.toLowerCase()
  const index = compactQuery ? lower.indexOf(compactQuery) : -1
  const start = Math.max(0, Math.min(flat.length - 120, index < 0 ? 0 : index - 40))
  return `${start > 0 ? '…' : ''}${flat.slice(start, start + 120)}${start + 120 < flat.length ? '…' : ''}`
}
