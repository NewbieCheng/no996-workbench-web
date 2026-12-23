/**
 * Pure knowledge library models shared by the workspace panel and its
 * submodules. Deterministic transforms only: no React, no DOM, no Host.
 */

/* --------------------------------- types --------------------------------- */

export type TreeNode = {
  name: string; rel: string; type: 'dir' | 'file'; kind?: string; editable?: boolean; size?: number | null;
  updatedAt?: string | null; skill?: string | null; children?: TreeNode[]
}

export type EditorState = {
  rel: string; content: string; saved: string; hash: string; editable: boolean; dirty: boolean;
  loading: boolean; binary: boolean; tooLarge: boolean; conflict: boolean;
  size?: number | null; updatedAt?: string | null
}

export type EditorMode = 'loading' | 'binary' | 'too-large' | 'unsupported' | 'locked' | 'editable'

/* ------------------------------ generic helpers -------------------------- */

export function explainRootError(code?: string | null): string | null {
  if (!code || code === 'DATA_ROOT_UNCONFIGURED') return null
  switch (code) {
    case 'DATA_ROOT_REQUIRED': return '请填写知识库目录的绝对路径。'
    case 'DATA_ROOT_NOT_ABSOLUTE': return '路径必须是绝对路径（例如 D:/知识库/超级AI助理）。'
    case 'DATA_ROOT_UNSAFE': return '该路径不安全：不能是盘符根、用户主目录、DSH 数据根或记忆目录，也不能与记忆目录相互包含。'
    case 'DATA_ROOT_CONFLICT_MEMORY': return '该路径与记忆数据目录冲突，请换一个独立目录。'
    case 'ROOT_LOCKED': return '当前库根已由工作台启动参数或环境变量锁定，不能在面板内修改。'
    default: return `该路径不可用（${code}）。`
  }
}

export function formatTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

export function formatFullTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function shortHash(hash?: string | null): string {
  if (!hash) return '—'
  const text = String(hash)
  return text.length > 16 ? `${text.slice(0, 16)}…` : text
}

export function libKeyOf(m: any): string {
  return `${m?.configured ? '1' : '0'}|${m?.root ?? ''}|${m?.libraryId ?? ''}`
}

export function canReconfigureRoot(meta: any): boolean {
  if (!meta) return false
  if (meta.settingsEditable === false) return false
  if (meta.settingsEditable === true) return true
  const source = meta.rootSource == null ? '' : String(meta.rootSource)
  if (source === 'config' || source.startsWith('env')) return false
  return source === 'settings' || source === 'workbench' || source === '' || !meta.configured
}

export function walkFiles(nodes: any[], out: any[] = []): any[] {
  if (!Array.isArray(nodes)) return out
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'file') out.push(node)
    else if (node.children) walkFiles(node.children, out)
  }
  return out
}

export function walkDirs(nodes: any[], out: any[] = []): any[] {
  if (!Array.isArray(nodes)) return out
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'dir') { out.push(node); if (node.children) walkDirs(node.children, out) }
  }
  return out
}

export function countFiles(node: any): number {
  if (node.type === 'file') return 1
  return ((node.children ?? []) as any[]).reduce((sum, child) => sum + countFiles(child), 0)
}

export function normalizeTemplateChildren(value: any): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (typeof item === 'string' && item.trim()) out.push(item.trim())
    else if (item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim()) out.push(item.name.trim())
  }
  return out
}

export function changeTypeLabel(type: string): string {
  switch (type) {
    case 'added': return '新增'
    case 'updated': return '更新'
    case 'removed': return '删除'
    case 'folder-added': return '新建文件夹'
    case 'skill-updated': return '技能更新'
    case 'skill-removed': return '技能移除'
    default: return type || '变更'
  }
}

export function changeTypeTone(type: string): 'added' | 'updated' | 'removed' {
  if (type === 'added') return 'added'
  if (type === 'removed' || type === 'skill-removed') return 'removed'
  return 'updated'
}

export function compareChanges(a: any, b: any): number {
  const ra = typeof a?.revision === 'number' ? a.revision : 0
  const rb = typeof b?.revision === 'number' ? b.revision : 0
  if (ra !== rb) return rb - ra
  const ta = String(a?.at ?? '')
  const tb = String(b?.at ?? '')
  if (ta !== tb) return tb.localeCompare(ta)
  return String(a?.rel ?? '').localeCompare(String(b?.rel ?? ''))
}

export function isoFromMtime(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  try { return new Date(value).toISOString() } catch { return null }
}

/* --------------------------- change log aggregation ---------------------- */

/**
 * Insert new change-log entries into the dedupe map keyed by
 * `${revision}|${type}|${rel}|${at}`. Returns the newest 300 entries sorted by
 * `compareChanges`, or null when nothing new was added.
 */
export function mergeChangeLog(map: Map<string, any>, incoming: any[]): any[] | null {
  if (!Array.isArray(incoming) || incoming.length === 0) return null
  let added = false
  for (const change of incoming) {
    if (!change || typeof change !== 'object' || !change.type || !change.rel) continue
    const key = `${change.revision ?? ''}|${change.type}|${change.rel}|${change.at ?? ''}`
    if (!map.has(key)) { map.set(key, change); added = true }
  }
  if (!added) return null
  return Array.from(map.values()).sort(compareChanges).slice(0, 300)
}

/* ------------------------------ editor models ---------------------------- */

export function editorStateFromDoc(doc: any, fallbackRel: string): EditorState {
  const binary = Boolean(doc?.binary)
  const tooLarge = Boolean(doc?.tooLarge)
  return {
    rel: doc?.rel ?? fallbackRel,
    content: binary || tooLarge ? '' : (doc?.content ?? ''),
    saved: binary || tooLarge ? '' : (doc?.content ?? ''),
    hash: doc?.hash ?? '',
    editable: Boolean(doc?.editable) && !binary && !tooLarge,
    dirty: false, loading: false, binary, tooLarge, conflict: false,
    size: typeof doc?.size === 'number' ? doc.size : null,
    updatedAt: isoFromMtime(doc?.mtimeMs),
  }
}

export function editorModeOf(editor: Pick<EditorState, 'loading' | 'binary' | 'tooLarge' | 'editable'>, readOnly: boolean): EditorMode {
  if (editor.loading) return 'loading'
  if (editor.binary) return 'binary'
  if (editor.tooLarge) return 'too-large'
  if (!editor.editable) return 'unsupported'
  if (readOnly) return 'locked'
  return 'editable'
}

export function effectiveEditorView(mode: EditorMode, editorView: 'read' | 'edit'): 'read' | 'edit' {
  return mode === 'editable' && editorView === 'edit' ? 'edit' : 'read'
}

export function buildDirOptions(allDirs: any[], current: string, rootLabel = '知识库根目录'): Array<{ value: string; label: string }> {
  const options = [{ value: '', label: rootLabel }, ...allDirs.map((d: any) => ({ value: String(d.rel), label: String(d.rel) }))]
  if (current && !allDirs.some((d: any) => d.rel === current)) options.push({ value: current, label: current })
  return options
}

/* ---------------------------- panel / sidebar models --------------------- */

export type PanelState = 'loading' | 'error' | 'unconfigured' | 'uninitialized' | 'ready'

export function derivePanelState(meta: any, loading: boolean): PanelState {
  if (loading && !meta) return 'loading'
  if (!meta) return 'error'
  if (!meta.configured) return 'unconfigured'
  if (!meta.initialized) return 'uninitialized'
  return 'ready'
}

export function panelOffline(meta: any): boolean {
  return Boolean(meta && meta.configured && meta.initialized && meta.missingRoot)
}

export function panelReadOnly(meta: any): boolean {
  return Boolean(meta?.readOnly || meta?.lockConflict)
}

export function panelEmptyLibrary(meta: any, tree: any[]): boolean {
  return Boolean(
    meta && meta.configured && meta.initialized &&
      (typeof meta.docsCount === 'number' && Number.isFinite(meta.docsCount) ? meta.docsCount === 0 : tree.length === 0),
  )
}

export type SideState = 'no-session' | 'error' | 'loading' | 'uninitialized' | 'offline' | 'binding-error' | 'project-missing' | 'bound' | 'unbound'

export function deriveSideState(input: {
  sid: string
  failed: string | null
  meta: any
  bindingError: string | null
  bindingRes: any
  boundProjectId: string | null
  boundProject: any
}): SideState {
  const { sid, failed, meta, bindingError, bindingRes, boundProjectId, boundProject } = input
  if (!sid) return 'no-session'
  if (failed && !meta) return 'error'
  if (!meta) return 'loading'
  if (!meta.configured || !meta.initialized) return 'uninitialized'
  if (meta.missingRoot) return 'offline'
  if (bindingError && !bindingRes) return 'binding-error'
  if (!bindingRes) return 'loading'
  if (boundProjectId && !boundProject) return 'project-missing'
  if (boundProjectId) return 'bound'
  return 'unbound'
}

export function buildSideProjectOptions(projects: any[], boundProjectId: string | null, boundProject: any): Array<{ value: string; label: string }> {
  const options = [
    { value: '', label: '未绑定项目' },
    ...projects.map((p: any) => ({ value: String(p.id), label: String(p.name) })),
  ]
  if (boundProjectId && !projects.some((p: any) => p.id === boundProjectId)) {
    options.push({ value: boundProjectId, label: boundProject ? String(boundProject.name) : '（绑定项目已不存在）' })
  }
  return options
}

export function filterSidebarFiles(files: any[], pickerQuery: string): any[] {
  const filterText = pickerQuery.trim().toLowerCase()
  return filterText ? files.filter((f: any) => String(f.rel).toLowerCase().includes(filterText)) : files
}

/* --------------------------- projects / skills / recent ------------------ */

export function pendingDraftsByProject(projects: any[]): any[] {
  const pendingDrafts: any[] = []
  for (const p of projects) {
    const drafts: any[] = Array.isArray(p.drafts) ? p.drafts : []
    for (const d of drafts) pendingDrafts.push({ ...d, projectId: p.id, projectName: p.name })
  }
  return pendingDrafts
}

export function invalidSkillsOf(skills: any[]): any[] {
  return skills.filter((s: any) => s.valid === false || s.status === 'invalid')
}

export function skillIsValid(skill: any): boolean {
  return skill.valid !== false && skill.status !== 'invalid'
}

export function skillHash(skill: any): string {
  return skill.hash || skill.packageHash || ''
}

export function skillSourceText(skill: any): string {
  if (typeof skill.source === 'string') return skill.source
  if (skill.source?.kind === 'local') return `本地 · ${skill.source.rel || skill.rel}`
  return (skill.source?.kind || '本地')
}

export function clickableChangeRel(change: any, allFiles: any[]): string | null {
  if (change.type === 'added' || change.type === 'updated') {
    if (allFiles.some((f) => f.rel === change.rel)) return change.rel
  } else if (change.type === 'skill-updated') {
    const skillMain = `${change.rel}/SKILL.md`
    if (allFiles.some((f) => f.rel === skillMain)) return skillMain
  }
  return null
}

export function filterSearchResultsByCategory(results: any[], categoryFilter: string, categoryOfRel: (rel: string) => string): any[] {
  if (categoryFilter === 'all' || categoryFilter === 'projects' || categoryFilter === 'recent') return results
  return results.filter((item: any) => categoryOfRel(item?.rel) === categoryFilter)
}
