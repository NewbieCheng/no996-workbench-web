/**
 * Pure models and normalizers for the knowledge conversation surfaces
 * (right-sidebar tab, composer button, session summary, turn sources).
 * No React, DOM or network access.
 */

/* --------------------------------- types --------------------------------- */

export type KnowledgeStatus = {
  initialized?: boolean
  docsCount?: number | null
  readOnly?: boolean
  missingRoot?: boolean
  lastScanError?: string | null
  indexing?: unknown
}

export type KnowledgeLibrary = {
  id: string
  name: string
  root?: string
  mode?: string
  structure?: string
  active?: boolean
  status?: KnowledgeStatus | null
}

export type SelectionResponse = {
  sessionId?: string
  enabled: boolean
  libraryId: string | null
  library: KnowledgeLibrary | null
  libraries: KnowledgeLibrary[]
}

export type SourceItem = {
  id?: string
  rel?: string
  title: string
  libraryId?: string
  libraryName?: string
  hash?: string
  excerpt: string
}

export type LibraryChip = { key: string; label: string; tone: 'accent' | 'warn' | 'danger'; title?: string }

/* ------------------------------- normalizers ----------------------------- */

export function normalizeLibrary(raw: any): KnowledgeLibrary | null {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : '未命名知识库'
  return {
    id: raw.id,
    name,
    root: typeof raw.root === 'string' ? raw.root : undefined,
    mode: typeof raw.mode === 'string' ? raw.mode : undefined,
    structure: typeof raw.structure === 'string' ? raw.structure : undefined,
    active: raw.active === true,
    status: raw.status && typeof raw.status === 'object' ? raw.status as KnowledgeStatus : null,
  }
}

export function normalizeLibraries(raw: unknown): KnowledgeLibrary[] {
  if (!Array.isArray(raw)) return []
  const out: KnowledgeLibrary[] = []
  for (const item of raw) {
    const lib = normalizeLibrary(item)
    if (lib && !out.some((existing) => existing.id === lib.id)) out.push(lib)
  }
  return out
}

export function normalizeSelection(raw: any, fallbackLibraries: KnowledgeLibrary[] = []): SelectionResponse {
  const libraries = Array.isArray(raw?.libraries) ? normalizeLibraries(raw.libraries) : fallbackLibraries
  const libraryRaw = normalizeLibrary(raw?.library)
  const rawId = typeof raw?.libraryId === 'string' && raw.libraryId ? raw.libraryId : null
  const library = libraryRaw ?? (rawId ? libraries.find((lib) => lib.id === rawId) ?? null : null)
  return {
    sessionId: typeof raw?.sessionId === 'string' ? raw.sessionId : undefined,
    enabled: raw?.enabled === true,
    libraryId: rawId ?? libraryRaw?.id ?? null,
    library,
    libraries,
  }
}

/* ------------------------------ status selectors ------------------------- */

export function isInitialized(lib: KnowledgeLibrary | null | undefined): boolean {
  if (!lib) return false
  if (!lib.status) return true
  return lib.status.initialized !== false
}

export function isReadOnly(lib: KnowledgeLibrary | null | undefined): boolean {
  return lib?.mode === 'readonly' || lib?.status?.readOnly === true
}

export function isIndexing(lib: KnowledgeLibrary | null | undefined): boolean {
  return Boolean(lib?.status?.indexing)
}

export function isMissingRoot(lib: KnowledgeLibrary | null | undefined): boolean {
  return lib?.status?.missingRoot === true
}

export function scanErrorOf(lib: KnowledgeLibrary | null | undefined): string {
  const raw = lib?.status?.lastScanError
  return typeof raw === 'string' && raw.trim() ? raw.trim() : ''
}

export function docsCountOf(lib: KnowledgeLibrary | null | undefined): number | null {
  const raw = lib?.status?.docsCount
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : null
}

export function normalizeSourceItems(raw: unknown): SourceItem[] {
  if (!Array.isArray(raw)) return []
  const out: SourceItem[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    const rel = typeof item.rel === 'string' && item.rel.trim() ? item.rel.trim() : undefined
    const rawTitle = typeof item.title === 'string' ? item.title.trim() : ''
    const title = rawTitle || (rel ? rel.split('/').pop() || rel : '未命名资料')
    out.push({
      id: typeof item.id === 'string' && item.id ? item.id : undefined,
      rel,
      title,
      libraryId: typeof item.libraryId === 'string' && item.libraryId ? item.libraryId : undefined,
      libraryName: typeof item.libraryName === 'string' && item.libraryName.trim() ? item.libraryName.trim() : undefined,
      hash: typeof item.hash === 'string' && item.hash ? item.hash : undefined,
      excerpt: typeof item.excerpt === 'string' ? item.excerpt.trim() : '',
    })
  }
  return out
}

export function libraryChips(lib: KnowledgeLibrary): LibraryChip[] {
  const chips: LibraryChip[] = []
  if (isIndexing(lib)) chips.push({ key: 'indexing', label: '正在索引', tone: 'accent', title: '后台正在建立或更新索引' })
  if (!isInitialized(lib)) chips.push({ key: 'uninitialized', label: '未初始化', tone: 'warn' })
  if (isReadOnly(lib)) chips.push({ key: 'readonly', label: '只读', tone: 'warn', title: '只读模式：可检索，不可写入' })
  if (isMissingRoot(lib)) chips.push({ key: 'missing', label: '目录失联', tone: 'danger', title: '知识库目录暂时无法访问' })
  const err = scanErrorOf(lib)
  if (err) chips.push({ key: 'scan-error', label: '索引异常', tone: 'danger', title: err })
  return chips
}

export function selectedLibraryOf(selection: SelectionResponse | null | undefined): KnowledgeLibrary | null {
  if (!selection) return null
  const id = selection.libraryId ?? null
  return selection.library ?? (id ? selection.libraries.find((lib) => lib.id === id) ?? null : null)
}

export function filterLibrariesByName(libraries: KnowledgeLibrary[], query: string): KnowledgeLibrary[] {
  const filterText = query.trim().toLowerCase()
  return filterText
    ? libraries.filter((lib) => lib.name.toLowerCase().includes(filterText))
    : libraries
}

/* ------------------------------ view state ------------------------------- */

export function derivePanelTabState(input: {
  sid: string
  loading: boolean
  selection: SelectionResponse | null
  loadError: string | null
  libraries: KnowledgeLibrary[]
  enabled: boolean
}): string {
  const { sid, loading, selection, loadError, libraries, enabled } = input
  if (!sid) return 'no-session'
  if (loading && !selection) return 'loading'
  if (loadError && !selection) return 'error'
  if (libraries.length === 0) return 'empty'
  if (enabled) return 'enabled'
  return 'disabled'
}

export type ComposerState = 'on' | 'off' | 'unconfigured' | 'error'

export function deriveComposerState(input: {
  sid: string
  loadError: string | null
  selection: SelectionResponse | null
  meta: any
}): ComposerState {
  const { sid, loadError, selection, meta } = input
  if (loadError) return 'error'
  if (!sid) return 'off'
  if (!selection) return 'off'
  const libs = selection.libraries ?? []
  const lib = selectedLibraryOf(selection)
  if (selection.enabled) return lib && isInitialized(lib) ? 'on' : 'unconfigured'
  const anyReady = libs.length > 0
    ? libs.some((item) => isInitialized(item))
    : meta?.configured === true && meta?.initialized === true
  return anyReady && meta?.configured !== false ? 'off' : 'unconfigured'
}

export function deriveSummaryState(input: {
  sid: string
  loading: boolean
  selection: SelectionResponse | null
  loadError: string | null
  enabled: boolean
}): string {
  const { sid, loading, selection, loadError, enabled } = input
  if (!sid) return 'no-session'
  if (loading && !selection) return 'loading'
  if (loadError && !selection) return 'error'
  if (selection) return enabled ? 'enabled' : 'disabled'
  return 'disabled'
}
