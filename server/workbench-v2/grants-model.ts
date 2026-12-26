import { createHash } from 'node:crypto'
import { resolve, sep } from 'node:path'


export const GRANT_KINDS = ['main', 'additional', 'readonly'] as const
export type GrantKind = (typeof GRANT_KINDS)[number]
export const FILE_CATEGORIES = ['product', 'brand', 'sales', 'operations', 'legal', 'finance', 'other'] as const
export type FileCategory = (typeof FILE_CATEGORIES)[number]
export const FILE_CATEGORY_LABELS: Readonly<Record<FileCategory, string>> = Object.freeze({
  product: '产品资料', brand: '品牌营销', sales: '销售客户', operations: '运营流程',
  legal: '法务合规', finance: '财务票据', other: '其他',
})
export const MAX_GRANT_BATCH = 100
export const MAX_EDGE_LENGTH = 240
export const MAX_GRANT_FILE_BYTES = 1024 * 1024

export const READABLE_EXTENSIONS = new Set(['.txt', '.md', '.json'])
export const SENSITIVE_SEGMENTS = new Set([
  '.git', '.hg', '.svn', '.ssh', '.gnupg', '.aws', '.azure', '.kube', 'node_modules',
  '.no996', '.workbench', '.workbench-v2', '.env', '.env.local', '.env.production',
  'credentials', 'secrets',
])
export const CATEGORY_KEYWORDS: Readonly<Record<FileCategory, readonly string[]>> = {
  product: ['产品', '规格', '说明书', '手册', '参数', '材质', '型号', '配方', '成分', '使用说明', 'product', 'spec', 'manual', 'guide'],
  brand: ['品牌', '海报', '文案', '营销', '推广', '传播', '视觉', 'brand', 'marketing', 'poster', 'campaign', 'slogan'],
  sales: ['销售', '客户', '报价', '订单', '渠道', '经销商', '话术', 'sales', 'quote', 'quotation', 'customer', 'order'],
  operations: ['流程', '运营', '排期', '计划', '库存', '供应链', '生产', '质检', '交付', 'operations', 'sop', 'schedule', 'inventory', 'workflow'],
  legal: ['法务', '合同', '协议', '条款', '合规', '隐私', '授权', '知识产权', 'legal', 'contract', 'agreement', 'compliance', 'privacy'],
  finance: ['财务', '发票', '预算', '成本', '报销', '税', '付款', 'finance', 'invoice', 'budget', 'cost', 'tax', 'payment'],
  other: [],
}

export interface IsolationInput {
  readonly platform?: NodeJS.Platform
  readonly uid?: number | null
  readonly elevated?: boolean | null
  readonly verified?: boolean
}
export interface IsolationAssessment {
  readonly isolated: boolean
  readonly marker: 'isolated' | 'unisolated' | 'isolation-unverified'
  readonly reason: string
}
export interface Failure {
  readonly ok: false
  readonly code: string
  readonly message: string
  readonly isolation?: IsolationAssessment
}

/** OS privilege checks we cannot prove are reported as unverified, never as isolated. */
export function assessGrantIsolation(input: IsolationInput = {}): IsolationAssessment {
  if (input.verified === true) return { isolated: true, marker: 'isolated', reason: 'caller-attested-enforcement' }
  if (input.elevated === true) return { isolated: false, marker: 'unisolated', reason: 'elevated-process' }
  const platform = input.platform ?? process.platform
  if (platform === 'win32') {
    if (input.elevated === false) return { isolated: true, marker: 'isolated', reason: 'caller-confirmed-non-elevated' }
    return { isolated: false, marker: 'isolation-unverified', reason: 'windows-elevation-unverified' }
  }
  const uid = input.uid === undefined
    ? (typeof process.getuid === 'function' ? process.getuid() : null)
    : input.uid
  if (uid === 0) return { isolated: false, marker: 'unisolated', reason: 'root-process' }
  if (typeof uid === 'number' && uid > 0) return { isolated: true, marker: 'isolated', reason: 'posix-non-root' }
  return { isolated: false, marker: 'isolation-unverified', reason: 'process-identity-unverified' }
}
export function resolveIsolation(input?: IsolationInput | IsolationAssessment): IsolationAssessment {
  return input !== undefined && 'marker' in input ? input : assessGrantIsolation(input)
}

export interface ProjectRow {
  project_id: string
  space_id: string
  directory_ref: string | null
  directory_real: string | null
  binding_version: number
  status: string
}
export interface GrantRow {
  grant_id: string
  space_id: string
  project_id: string
  kind: GrantKind
  path_ref: string
  path_real: string
  inbox_ref: string | null
  grant_version: number
  status: 'active' | 'revoked' | 'stale'
  created_at: string
  updated_at: string
}
export interface FileRow {
  space_id: string
  project_id: string
  source_id: string
  file_ref: string
  version: string
  content_hash: string
  filename: string
  first_line: string
  last_line: string
  category: string | null
  category_source: string | null
  status: 'pending' | 'indexed' | 'skipped' | 'stale'
  skip_reason: string | null
  grant_version: number
  confirmed_at: string | null
  indexed_at: string | null
  updated_at: string
}
export interface ResolvedGrant {
  readonly grantId: string
  readonly kind: GrantKind
  readonly pathRef: string
  readonly inboxRef: string | null
  readonly grantVersion: number
  readonly status: 'active'
  readonly readable: true
  readonly writable: boolean
}
export interface ProjectGrants {
  readonly ok: true
  readonly spaceId: string
  readonly projectId: string
  readonly projectBindingVersion: number
  readonly permissionVersion: string
  readonly isolation: IsolationAssessment
  readonly grants: readonly ResolvedGrant[]
  readonly main: readonly ResolvedGrant[]
  readonly additional: readonly ResolvedGrant[]
  readonly readonly: readonly ResolvedGrant[]
  readonly invalid: readonly { readonly grantId: string; readonly code: string }[]
}
export type ProjectGrantsResult = ProjectGrants | Failure
export type GrantFileStatus = 'pending' | 'indexed' | 'skipped' | 'stale'
export interface GrantFileView {
  readonly sourceId: string
  readonly grantId: string
  readonly filename: string
  readonly fileRef: string
  readonly version: string
  readonly contentHash: string
  readonly firstLine: string
  readonly lastLine: string
  readonly category: FileCategory | null
  readonly categoryLabel: string | null
  readonly categorySource: string | null
  readonly status: GrantFileStatus
  readonly skipReason: string | null
  readonly confirmedAt: string | null
  readonly indexedAt: string | null
}
export interface ClassificationEdges {
  readonly filename: string
  readonly firstSentence: string
  readonly lastSentence: string
}
export interface CategorySuggestion {
  readonly category: FileCategory
  readonly label: string
  readonly confidence: number
  readonly matched: readonly string[]
  readonly reason: string
}

export function errnoCode(error: unknown): string {
  return (error as NodeJS.ErrnoException | null)?.code ?? 'UNKNOWN'
}
export function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}
export function pathKey(path: string): string {
  const normalized = resolve(path)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}
export function samePath(a: string, b: string): boolean { return pathKey(a) === pathKey(b) }
export function isInside(root: string, candidate: string): boolean {
  const r = pathKey(root)
  const c = pathKey(candidate)
  if (r === c) return true
  return c.startsWith(r.endsWith(sep) ? r : `${r}${sep}`)
}
export function overlaps(a: string, b: string): boolean { return isInside(a, b) || isInside(b, a) }
export function clip(value: unknown, max = MAX_EDGE_LENGTH): string {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}
export function safeFilename(value: unknown): string {
  const name = clip(value, 160).replace(/[\\/]/g, '_')
  return name || 'file'
}
export function isSensitiveName(name: string): boolean {
  const lower = name.toLowerCase()
  if (SENSITIVE_SEGMENTS.has(lower) || lower.startsWith('.env')) return true
  return lower === 'id_rsa' || lower === 'id_ed25519'
    || lower.endsWith('.pem') || lower.endsWith('.key') || lower.endsWith('.p12')
    || lower.endsWith('.pfx') || lower.endsWith('.kdbx')
}
export function hasSensitiveSegment(path: string): boolean {
  return resolve(path).split(/[\\/]+/).some((part) => part.length > 0 && isSensitiveName(part))
}
export function pathRefFor(realPath: string): string {
  return `gref_${sha256(pathKey(realPath)).slice(0, 24)}`
}
export function sourceIdFor(grantId: string, rel: string): string {
  return `src_${sha256(`${grantId}\0${rel}`).slice(0, 32)}`
}
export function fileRefFor(grantId: string, rel: string): string { return `grant:${grantId}:${rel}` }
export function versionForHash(hash: string): string { return `sha256:${hash}` }
export function normalizeRelative(value: string): string | null {
  const raw = value.replace(/\\/g, '/')
  if (!raw || raw.includes('\0') || /[\x00-\x1f\x7f]/.test(raw) || raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) return null
  const parts = raw.split('/')
  if (parts.some((part) => !part || part === '.' || part === '..' || part.endsWith(' ') || part.endsWith('.'))) return null
  return parts.join('/')
}
export function parseFileRef(fileRef: string): { grantId: string; rel: string } | null {
  if (!fileRef.startsWith('grant:')) return null
  const rest = fileRef.slice('grant:'.length)
  const cut = rest.indexOf(':')
  if (cut <= 0) return null
  const grantId = rest.slice(0, cut)
  if (!/^[A-Za-z0-9_-]{4,100}$/.test(grantId)) return null
  const rel = normalizeRelative(rest.slice(cut + 1))
  return rel === null ? null : { grantId, rel }
}


export function splitSentences(text: string): string[] {
  return text.split(/[。！？!?；;…]+|\r?\n+|(?<=[.!?])\s+/u).map((part) => clip(part)).filter(Boolean)
}
export function collectJsonStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') { out.push(value); return }
  if (Array.isArray(value)) { for (const item of value) collectJsonStrings(item, out); return }
  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) collectJsonStrings(item, out)
  }
}
export function edgesFromText(text: string, filename: string): { ok: true; firstLine: string; lastLine: string } | { ok: false; code: string; reason: string } {
  const cleaned = text.replace(/^\uFEFF/u, '').trim()
  if (!cleaned) return { ok: false, code: 'EMPTY_TEXT', reason: 'empty-text' }
  if (filename.toLowerCase().endsWith('.json')) {
    let parsed: unknown
    try { parsed = JSON.parse(cleaned) } catch { return { ok: false, code: 'INVALID_JSON', reason: 'invalid-json' } }
    const strings: string[] = []
    collectJsonStrings(parsed, strings)
    const nonEmpty = strings.filter((item) => item.trim().length > 0)
    if (nonEmpty.length === 0) return { ok: false, code: 'NO_TEXT', reason: 'no-text-in-json' }
    const first = splitSentences(nonEmpty[0])[0] ?? ''
    const lastParts = splitSentences(nonEmpty[nonEmpty.length - 1])
    const last = lastParts[lastParts.length - 1] ?? ''
    if (!first && !last) return { ok: false, code: 'NO_TEXT', reason: 'no-text-in-json' }
    return { ok: true, firstLine: clip(first), lastLine: clip(last) }
  }
  const parts = splitSentences(cleaned)
  if (parts.length === 0) return { ok: false, code: 'NO_TEXT', reason: 'no-text' }
  return { ok: true, firstLine: clip(parts[0]), lastLine: clip(parts[parts.length - 1]) }
}
export function decodeAndExtract(data: Buffer, filename: string): { ok: true; firstLine: string; lastLine: string } | { ok: false; code: string; reason: string } {
  if (data.includes(0)) return { ok: false, code: 'INVALID_TEXT', reason: 'binary-content' }
  let text: string
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(data) } catch { return { ok: false, code: 'INVALID_TEXT', reason: 'invalid-utf8' } }
  return edgesFromText(text, filename)
}
export function normalizeCategory(value: unknown): FileCategory | null {
  if (typeof value !== 'string') return null
  const cleaned = value.trim().toLowerCase()
  if (cleaned.length === 0 || cleaned.length > 40 || /[\x00-\x1f\x7f]/.test(cleaned)) return null
  if ((FILE_CATEGORIES as readonly string[]).includes(cleaned)) return cleaned as FileCategory
  for (const category of FILE_CATEGORIES) {
    if (FILE_CATEGORY_LABELS[category].toLowerCase() === cleaned) return category
  }
  return null
}
export function extractEdges(input: {
  readonly filename?: string
  readonly text?: string
  readonly firstLine?: string
  readonly lastLine?: string
}): { ok: true; edges: ClassificationEdges } | { ok: false; code: string; reason: string } {
  const filename = safeFilename(input.filename)
  if (typeof input.text === 'string') {
    const extracted = edgesFromText(input.text, filename)
    if (!extracted.ok) return extracted
    return { ok: true, edges: { filename, firstSentence: extracted.firstLine, lastSentence: extracted.lastLine } }
  }
  if (typeof input.firstLine !== 'string' && typeof input.lastLine !== 'string') {
    return { ok: false, code: 'NO_EDGES', reason: 'missing-first-last-sentence' }
  }
  return { ok: true, edges: { filename, firstSentence: clip(input.firstLine), lastSentence: clip(input.lastLine) } }
}

/** Uses only filename and the bounded first/last sentence; never full document text. */
export function suggestCategory(edges: ClassificationEdges): CategorySuggestion {
  const filename = clip(edges.filename, 160).toLowerCase()
  const first = clip(edges.firstSentence).toLowerCase()
  const last = clip(edges.lastSentence).toLowerCase()
  let best: FileCategory = 'other'
  let bestScore = 0
  let bestMatched: string[] = []
  for (const category of FILE_CATEGORIES) {
    if (category === 'other') continue
    let score = 0
    const matched: string[] = []
    for (const keyword of CATEGORY_KEYWORDS[category]) {
      const needle = keyword.toLowerCase()
      const inName = filename.includes(needle)
      const inEdges = first.includes(needle) || last.includes(needle)
      if (inName || inEdges) {
        score += inName ? 2 : 1
        if (inEdges) score += 1
        matched.push(keyword)
      }
    }
    if (score > bestScore) { best = category; bestScore = score; bestMatched = matched }
  }
  const confidence = bestScore === 0 ? 0 : Math.min(1, 0.4 + bestScore * 0.15)
  return {
    category: best, label: FILE_CATEGORY_LABELS[best], confidence, matched: bestMatched.slice(0, 6),
    reason: bestScore === 0 ? 'no-keyword-match' : `keywords:${bestMatched.slice(0, 6).join(',')}`,
  }
}

export interface DiscoveredFile {
  readonly grant: GrantRow
  readonly rel: string
  readonly sourceId: string
  readonly fileRef: string
  readonly filename: string
  readonly fullPath: string | null
  readonly size: number
  readonly skipReason: string | null
}
export interface ScanOutcome {
  readonly kind: 'pending' | 'skipped'
  readonly version: string
  readonly contentHash: string
  readonly firstLine: string
  readonly lastLine: string
  readonly category: FileCategory | null
  readonly skipReason: string | null
}
