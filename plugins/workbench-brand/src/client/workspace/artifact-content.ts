/**
 * Read-only content contract for the native artwork stage.
 *
 * There is no artwork content backend in this adapter. Business modules that
 * already own a real, user-authorized snapshot can register a synchronous
 * reader here. A snapshot is accepted only when its workId, revision and scope
 * all match the verified tab binding; anything else is reported as stale and
 * never rendered. This module is pure TypeScript: no React, DOM or storage.
 */
import type { WorkTabBinding } from './contract.ts'

export type NativeArtifactBlock =
  | { readonly type: 'heading'; readonly id?: string; readonly text: string }
  | { readonly type: 'paragraph'; readonly id?: string; readonly text: string }
  | { readonly type: 'quote'; readonly id?: string; readonly text: string }
  | { readonly type: 'list'; readonly id?: string; readonly items: readonly string[] }

export interface NativeArtifactSnapshot {
  readonly workId: string
  readonly revision: number
  readonly scope?: string
  readonly kindLabel?: string
  readonly summary?: string
  readonly sourceLabel?: string
  readonly blocks: readonly NativeArtifactBlock[]
}

export type NativeArtifactReaderResult = NativeArtifactSnapshot | null | undefined

export interface NativeArtifactContentProvider {
  /** Stable business identifier, for example `wechat.article.saved-snapshot`. */
  readonly id: string
  /** Human-readable source label shown next to readable content. */
  readonly label?: string
  /** Read-only lookup. Return `null`/`undefined` when this provider has no snapshot for the binding. */
  readonly resolve: (binding: WorkTabBinding) => NativeArtifactReaderResult
}

export type NativeArtifactContentResolution =
  | {
    readonly status: 'ready'
    readonly snapshot: NativeArtifactSnapshot
    readonly sourceId: string
    readonly sourceLabel: string
  }
  | { readonly status: 'empty'; readonly reason: 'no-provider' | 'no-snapshot' }
  | { readonly status: 'stale'; readonly message: string }
  | { readonly status: 'error'; readonly message: string }

export interface NativeArtifactContentRegistry {
  register(provider: NativeArtifactContentProvider): () => void
  /** Resolves the most recently registered matching snapshot, never a mismatched one. */
  resolve(binding: WorkTabBinding): NativeArtifactContentResolution
  readonly size: number
}

type SnapshotParse =
  | { readonly ok: true; readonly snapshot: NativeArtifactSnapshot }
  | { readonly ok: false; readonly kind: 'stale' | 'invalid' }

const STALE_MESSAGE = '只读内容快照与当前作品、修订或范围不一致，已拒绝显示旧正文。请从作品页重新保存后打开。'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalLabel(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed : undefined
}

function normalizeBlocks(value: unknown): readonly NativeArtifactBlock[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const blocks: NativeArtifactBlock[] = []
  for (const entry of value) {
    if (!isRecord(entry)) return null
    const id = optionalLabel(entry.id)
    if (entry.type === 'list') {
      if (!Array.isArray(entry.items)) return null
      const items: string[] = []
      for (const item of entry.items) {
        if (typeof item !== 'string' || item.trim() === '') return null
        items.push(item)
      }
      if (items.length === 0) return null
      blocks.push(Object.freeze({
        type: 'list',
        ...(id === undefined ? {} : { id }),
        items: Object.freeze(items),
      }))
      continue
    }
    if (entry.type !== 'heading' && entry.type !== 'paragraph' && entry.type !== 'quote') return null
    if (typeof entry.text !== 'string' || entry.text.trim() === '') return null
    blocks.push(Object.freeze({
      type: entry.type,
      ...(id === undefined ? {} : { id }),
      text: entry.text,
    }))
  }
  return Object.freeze(blocks)
}

function parseSnapshot(value: unknown, binding: WorkTabBinding): SnapshotParse {
  if (!isRecord(value)) return { ok: false, kind: 'invalid' }
  const { workId, revision, scope } = value
  if (typeof workId !== 'string' || typeof revision !== 'number' || !Number.isInteger(revision)) {
    return { ok: false, kind: 'invalid' }
  }
  if (scope !== undefined && typeof scope !== 'string') return { ok: false, kind: 'invalid' }
  if (workId !== binding.workId || revision !== binding.revision || (scope ?? null) !== (binding.scope ?? null)) {
    return { ok: false, kind: 'stale' }
  }
  const blocks = normalizeBlocks(value.blocks)
  if (blocks === null) return { ok: false, kind: 'invalid' }
  const kindLabel = optionalLabel(value.kindLabel)
  const summary = optionalLabel(value.summary)
  const sourceLabel = optionalLabel(value.sourceLabel)
  return {
    ok: true,
    snapshot: Object.freeze({
      workId,
      revision,
      ...(scope === undefined ? {} : { scope }),
      ...(kindLabel === undefined ? {} : { kindLabel }),
      ...(summary === undefined ? {} : { summary }),
      ...(sourceLabel === undefined ? {} : { sourceLabel }),
      blocks,
    }),
  }
}

/**
 * Creates an isolated registry (useful for tests or a single business module).
 * The default registry lives in {@link nativeArtifactContentRegistry}.
 */
export function createNativeArtifactContentRegistry(): NativeArtifactContentRegistry {
  const providers: NativeArtifactContentProvider[] = []
  return {
    register(provider) {
      if (!provider || typeof provider !== 'object'
        || typeof provider.id !== 'string' || provider.id.trim() === ''
        || typeof provider.resolve !== 'function') {
        throw new TypeError('原生作品内容来源必须提供非空 id 与 resolve(binding) 函数。')
      }
      const normalized: NativeArtifactContentProvider = Object.freeze({
        id: provider.id.trim(),
        ...(optionalLabel(provider.label) === undefined ? {} : { label: optionalLabel(provider.label) }),
        resolve: provider.resolve,
      })
      providers.push(normalized)
      let disposed = false
      return () => {
        if (disposed) return
        disposed = true
        const index = providers.indexOf(normalized)
        if (index >= 0) providers.splice(index, 1)
      }
    },
    resolve(binding) {
      if (providers.length === 0) return Object.freeze({ status: 'empty', reason: 'no-provider' })
      let stale = false
      let failed = false
      // Later registrations are more specific and win when they can answer.
      for (let index = providers.length - 1; index >= 0; index -= 1) {
        const provider = providers[index]!
        let raw: unknown
        try {
          raw = provider.resolve(binding)
        } catch {
          // Never surface raw exception text (it may carry paths or payloads).
          failed = true
          continue
        }
        if (raw === null || raw === undefined) continue
        const parsed = parseSnapshot(raw, binding)
        if (!parsed.ok) {
          if (parsed.kind === 'stale') stale = true
          else failed = true
          continue
        }
        return Object.freeze({
          status: 'ready',
          snapshot: parsed.snapshot,
          sourceId: provider.id,
          sourceLabel: parsed.snapshot.sourceLabel ?? provider.label ?? '已注册的只读内容来源',
        })
      }
      if (stale) return Object.freeze({ status: 'stale', message: STALE_MESSAGE })
      if (failed) return Object.freeze({ status: 'error', message: '读取内容来源时出错，未显示任何正文。' })
      return Object.freeze({ status: 'empty', reason: 'no-snapshot' })
    },
    get size() {
      return providers.length
    },
  }
}

/** Shared registry; business modules register real, already-authorized read-only snapshots. */
export const nativeArtifactContentRegistry: NativeArtifactContentRegistry = createNativeArtifactContentRegistry()

export function getNativeArtifactContentRegistry(): NativeArtifactContentRegistry {
  return nativeArtifactContentRegistry
}
