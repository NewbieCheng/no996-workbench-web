/**
 * No996 Workbench Knowledge — the on-disk knowledge library.
 *
 * Owns `<root>/.no996/knowledge-state.json`, the single-writer lock, file
 * watching/polling, reconcile/scan (documents + local Skills), bootstrap,
 * document CRUD, project/delivery index, search, inbox offers, session
 * bindings and the public meta/changes snapshots.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, statSync, unlinkSync, watch, writeFileSync } from 'node:fs'
import { lstat, mkdir, readFile, readdir, realpath, rename, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { ARCHIVE_DIR, BRIDGE_MAX_COLLECTION_TITLE, DEBOUNCE_MS, DEFAULT_POLL_MS, GUIDE_DIR_REL, GUIDE_REL, KNOWLEDGE_COLLECTION_DIR, KNOWLEDGE_INBOX_PREFIX, LOCK_FILE, MAX_CHANGES, MAX_DRAFTS, MAX_TEXT_BYTES, META_DIR, PERSONA_TEMPLATE_DIR, PERSONA_TEMPLATE_VERSION, PLUGIN_ID, PLUGIN_VERSION, PROJECT_INDEX_REL, PROJECT_SUBDIRS, RESERVED_OBJECT_KEYS, SKILLS_DIR, SKIP_DIRS_LOWER, STATE_FILE, TOP_DIRS } from './config.js'
import { KnowledgeError } from './errors.js'
import { classifyPersonaDocument, loadPersonaTemplateSeeds, personaExcerptFromDoc, personaTitleFromDoc } from './persona.js'
import { formatProjectHistory, parseProjectReadme, presentProjectSubdirs, projectDateValue, projectFromReadmeRel, projectIdForRel, readmeQualifiesAsProject } from './project-model.js'
import { normalizeSubdirRequests, safeName, safeRel } from './root-policy.js'
import { STARTER_DOCS, STARTER_EXAMPLES_VERSION, STARTER_PROJECTS, STARTER_SKILLS, starterHistoryFor, starterSkillContent } from './starter-examples.js'
import { atomicWrite, encodeLinkPath, escapeTableCell, isEditablePath, isPlainObject, isProcessAlive, isTextPath, isWithin, libraryIdFor, normalizeField, normalizeSessionIdValue, nowIso, oneLine, own, parseFrontmatter, pathExt, readLockFile, sectionValue, sha256 } from './util.js'

function emptyState() {
  return {
    version: 1,
    libraryId: null,
    createdAt: null,
    initialized: false,
    structure: null,
    revision: 0,
    docs: {},
    skills: {},
    projects: {},
    deliveries: {},
    offers: {},
    changes: [],
    sessionBindings: {},
    personaTemplateInit: null,
    starterExamples: null,
  }
}

export class KnowledgeLibrary {
  constructor(root, env = process.env, options = {}) {
    this.root = resolve(root)
    this.env = env
    this.options = options
    this.externalState = typeof options.stateDir === 'string' && options.stateDir.trim() ? resolve(options.stateDir) : null
    this.stateDir = this.externalState || join(this.root, META_DIR)
    this.stateFile = join(this.stateDir, STATE_FILE)
    this.lockFile = join(this.stateDir, LOCK_FILE)
    this.name = typeof options.name === 'string' && options.name.trim() ? options.name.trim() : (basename(this.root) || '知识库')
    this.forcedReadOnly = options.readonly === true || options.readOnly === true || options.mode === 'readonly'
    this.instanceId = typeof options.instanceId === 'string' && options.instanceId ? options.instanceId : randomUUID()
    this.state = emptyState()
    this.loaded = false
    this.loadPromise = null
    this.queue = Promise.resolve()
    this.watchHandle = null
    this.pollTimer = null
    this.debounceTimer = null
    this.watching = false
    this.disposed = false
    this.lastScanAt = null
    this.lastScanError = null
    this.lastReason = null
    this.watcherMode = 'off'
    this.missingRoot = !existsSync(this.root)
    this.readOnly = this.forcedReadOnly
    this.lockConflict = null
    this.lockHeld = false
    this.waiters = new Set()
    this.onDocsChanged = typeof options.onDocsChanged === 'function' ? options.onDocsChanged : null
  }

  async load() {
    if (this.loaded) return
    if (this.loadPromise) return this.loadPromise
    this.loadPromise = this._load().finally(() => { this.loadPromise = null })
    return this.loadPromise
  }

  async _load() {
    this.missingRoot = !existsSync(this.root)
    if (!this.missingRoot) {
      try {
        const parsed = JSON.parse(await readFile(this.stateFile, 'utf8'))
        if (parsed && parsed.version === 1) {
          const base = emptyState()
          this.state = { ...base, ...parsed }
          for (const key of ['docs', 'skills', 'projects', 'deliveries', 'offers', 'sessionBindings']) {
            if (!isPlainObject(this.state[key])) this.state[key] = {}
          }
          if (!Array.isArray(this.state.changes)) this.state.changes = []
          this.state.revision = Number.isInteger(this.state.revision) && this.state.revision >= 0 ? this.state.revision : 0
        }
      } catch {
        // No state yet (or corrupt): rebuilt from Markdown below.
      }
    }
    const expectedLibraryId = libraryIdFor(this.root)
    if (!this.state.libraryId || this.state.libraryId !== expectedLibraryId) {
      this.state.libraryId = expectedLibraryId
      if (!this.state.createdAt) this.state.createdAt = nowIso()
    }
    if (!this.missingRoot && !this.disposed) {
      const rootStat = await stat(this.root).catch(() => null)
      if (rootStat && rootStat.isDirectory()) {
        if (!this.state.initialized) this.state.initialized = await this._detectInitializedFs()
        if (this.state.initialized && !this.disposed) this.tryAcquireLock()
      }
    }
    this.loaded = true
  }

  async persist() {
    if (!this.state.initialized || this.disposed) return false
    if (this.forcedReadOnly) {
      if (!this.externalState || !this.lockHeld || this.lockConflict) return false
    } else if (this.readOnly || !this.lockHeld) return false
    if (!existsSync(this.root)) return false
    try {
      await mkdir(this.stateDir, { recursive: true })
      const copy = { ...this.state, changes: (Array.isArray(this.state.changes) ? this.state.changes : []).slice(-MAX_CHANGES) }
      await atomicWrite(this.stateFile, `${JSON.stringify(copy, null, 2)}\n`)
      return true
    } catch {
      this.lastScanError = 'STATE_WRITE_FAILED'
      return false
    }
  }

  serialize(work) {
    const run = this.queue.then(work, work)
    this.queue = run.then(() => undefined, () => undefined)
    return run
  }

  /* ------------------------------- locking ------------------------------- */

  markLockConflict(existing, reason = 'LOCK_CONFLICT') {
    this.lockHeld = false
    this.readOnly = true
    this.lockConflict = existing
      ? {
          pid: Number.isInteger(existing.pid) ? existing.pid : null,
          instanceId: typeof existing.instanceId === 'string' ? existing.instanceId : null,
          at: existing.at || existing.acquiredAt || null,
        }
      : { pid: null, instanceId: null, at: null, reason }
  }

  tryAcquireLock() {
    if (this.lockHeld) return true
    if (this.disposed) return false
    if (!existsSync(this.root)) return false
    try {
      mkdirSync(this.stateDir, { recursive: true })
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const at = nowIso()
        const payload = JSON.stringify({ pid: process.pid, instanceId: this.instanceId, at, acquiredAt: at })
        try {
          writeFileSync(this.lockFile, payload, { encoding: 'utf8', flag: 'wx' })
          this.lockHeld = true
          this.readOnly = this.forcedReadOnly
          this.lockConflict = null
          return true
        } catch (error) {
          if (error?.code !== 'EEXIST') {
            this.markLockConflict(null, 'LOCK_IO_ERROR')
            return false
          }
          const existing = readLockFile(this.lockFile)
          if (existing && existing.instanceId === this.instanceId && isProcessAlive(existing.pid)) {
            this.lockHeld = true
            this.readOnly = this.forcedReadOnly
            this.lockConflict = null
            return true
          }
          if (!existing || !isProcessAlive(existing.pid)) {
            try { unlinkSync(this.lockFile) } catch { /* another racer may have removed it */ }
            continue
          }
          this.markLockConflict(existing)
          return false
        }
      }
      this.markLockConflict(null, 'LOCK_BUSY')
      return false
    } catch {
      this.markLockConflict(null, 'LOCK_IO_ERROR')
      return false
    }
  }

  releaseLockSync() {
    if (!this.lockHeld) return
    try {
      const current = readLockFile(this.lockFile)
      if (current && current.instanceId === this.instanceId) unlinkSync(this.lockFile)
    } catch {
      // best effort release
    }
    this.lockHeld = false
  }

  async assertWritable() {
    if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
    if (!existsSync(this.root)) {
      this.missingRoot = true
      throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
    }
    if (!this.lockHeld) this.tryAcquireLock()
    if (!this.lockHeld || this.lockConflict || (this.readOnly && !this.forcedReadOnly)) {
      throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
    }
    if (this.forcedReadOnly) throw new KnowledgeError(403, 'READ_ONLY', '知识库为只读模式，不能修改文档')
  }

  async assertStateWritable() {
    if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
    if (!existsSync(this.root)) {
      this.missingRoot = true
      throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
    }
    if (!this.lockHeld) this.tryAcquireLock()
    if (!this.lockHeld || this.lockConflict || (this.readOnly && !this.forcedReadOnly)) {
      throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
    }
    if (this.forcedReadOnly && !this.externalState) throw new KnowledgeError(403, 'READ_ONLY', '知识库为只读模式')
  }

  /* ------------------------------- paths --------------------------------- */

  async _detectInitializedFs() {
    if (!existsSync(this.root)) return false
    for (const dir of TOP_DIRS) {
      try {
        const s = await stat(join(this.root, dir.name))
        if (s.isDirectory()) return true
      } catch {
        // keep checking
      }
    }
    return false
  }

  async detectInitialized() {
    await this.load()
    return this._detectInitializedFs()
  }

  async resolveSafe(rel) {
    const clean = safeRel(rel)
    if (!clean) throw new KnowledgeError(400, 'INVALID_PATH', '无效的资源路径')
    const target = resolve(this.root, clean)
    if (!isWithin(this.root, target)) throw new KnowledgeError(400, 'INVALID_PATH', '资源路径超出知识库根')
    try {
      const realRoot = await realpath(this.root)
      let existing = target
      while (!existsSync(existing)) {
        const parent = dirname(existing)
        if (parent === existing) break
        existing = parent
      }
      if (existsSync(existing)) {
        const realExisting = await realpath(existing)
        if (!isWithin(realRoot, realExisting)) throw new KnowledgeError(403, 'PATH_ESCAPE', '资源路径指向知识库之外')
      }
    } catch (error) {
      if (error instanceof KnowledgeError) throw error
    }
    return { rel: clean, abs: target }
  }

  /* ------------------------------- scanning ------------------------------ */

  async scanFile(abs) {
    const s = await stat(abs)
    if (!s.isFile()) return null
    return { size: s.size, mtimeMs: Math.round(s.mtimeMs) }
  }

  async walk(absDir, relDir, out) {
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase()
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith('.tmp')) continue
      const abs = join(absDir, entry.name)
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) continue
      let info = null
      try { info = await lstat(abs) } catch { continue }
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) {
        if (!isWithin(this.root, abs)) continue
        out.dirs.push(rel)
        await this.walk(abs, rel, out)
      } else if (info.isFile()) {
        out.files.push({ rel, abs })
      }
    }
  }

  async hashFile(abs) {
    try {
      const s = await stat(abs)
      if (s.size > 8 * 1024 * 1024) return `size:${s.size}:${Math.round(s.mtimeMs)}`
      return sha256(await readFile(abs))
    } catch {
      return null
    }
  }

  async reconcile(reason = 'scan', progress = null) {
    return this.serialize(() => this._reconcile(reason, progress))
  }

  async _reconcile(reason = 'scan', progress = null) {
    if (this.disposed) return
    if (!existsSync(this.root)) {
      this.missingRoot = true
      this.lastScanAt = nowIso()
      this.stopFsWatch()
      this.lastReason = reason
      return
    }
    const rootStat = await stat(this.root).catch(() => null)
    if (!rootStat || !rootStat.isDirectory()) {
      this.missingRoot = true
      this.lastScanAt = nowIso()
      this.stopFsWatch()
      this.lastReason = reason
      return
    }
    this.missingRoot = false
    if (!this.state.initialized) {
      if (await this._detectInitializedFs()) this.state.initialized = true
      else {
        this.lastScanAt = nowIso()
        this.lastScanError = null
        this.lastReason = reason
        this.ensureFsWatch()
        return
      }
    }
    if (!this.lockHeld && !this.disposed) this.tryAcquireLock()
    const collected = { dirs: [], files: [] }
    await this.walk(this.root, '', collected)
    const nextDocs = {}
    const prevDocs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const changes = []
    const at = nowIso()
    const progressTotal = collected.files.filter((file) => isTextPath(file.rel)).length
    let progressDone = 0
    const reportProgress = () => {
      if (typeof progress !== 'function') return
      try { progress(progressDone, progressTotal) } catch { /* progress listeners never break reconcile */ }
    }
    for (const file of collected.files) {
      const rel = file.rel
      let s
      try {
        s = await this.scanFile(file.abs)
      } catch {
        continue
      }
      if (!s) continue
      const prev = prevDocs[rel]
      let hash = prev && prev.size === s.size && prev.mtimeMs === s.mtimeMs ? prev.hash : null
      if (!hash) hash = await this.hashFile(file.abs)
      if (!hash) continue
      if (prev && prev.hash === hash) {
        nextDocs[rel] = { ...prev, size: s.size, mtimeMs: s.mtimeMs }
        if (isTextPath(rel)) { progressDone += 1; reportProgress() }
        continue
      }
      nextDocs[rel] = { hash, size: s.size, mtimeMs: s.mtimeMs, kind: isTextPath(rel) ? 'document' : 'file', updatedAt: at }
      changes.push({ type: prev ? 'updated' : 'added', rel, at })
      if (isTextPath(rel)) { progressDone += 1; reportProgress() }
    }
    for (const rel of Object.keys(prevDocs)) {
      if (!nextDocs[rel]) changes.push({ type: 'removed', rel, at })
    }
    this.state.docs = nextDocs
    await this.scanSkills(collected.files, nextDocs, changes, at)
    const discovery = await this.discoverProjects(collected, nextDocs)
    if (changes.length > 0 || discovery.changed) {
      const nextRevision = (this.state.revision || 0) + 1
      const stamped = changes.map((c) => ({ revision: nextRevision, type: c.type, rel: c.rel, at: c.at || at }))
      this.state.revision = nextRevision
      const previousChanges = Array.isArray(this.state.changes) ? this.state.changes : []
      this.state.changes = [...previousChanges, ...stamped].slice(-MAX_CHANGES)
      this.state.lastChangeAt = at
      this.lastScanAt = at
      this.lastScanError = null
      await this.persist()
      this.notifyWaiters()
      if (stamped.length > 0) this.emitDocsChanged({ revision: this.state.revision, changes: stamped, reason, at })
    } else {
      this.lastScanAt = at
      this.lastScanError = null
    }
    this.lastReason = reason
    this.ensureFsWatch()
  }

  /**
   * Register standard projects found by the scan but missing from
   * `state.projects` (copied/legacy folders). Registration only writes the
   * library state file — source folders, READMEs and the generated project
   * index are never touched, so read-only external-state libraries work too.
   * Returns whether the registration set changed (one revision bump upstream).
   */
  async discoverProjects(collected, nextDocs) {
    const result = { changed: false, added: [], migrated: [] }
    if (!isPlainObject(this.state.projects)) this.state.projects = {}
    const dirSet = new Set(collected.dirs)
    const candidates = []
    for (const file of collected.files) {
      const located = projectFromReadmeRel(file.rel)
      if (!located) continue
      if (safeRel(file.rel) !== file.rel || safeRel(located.rel) !== located.rel) continue
      candidates.push({ ...located, readmeRel: file.rel, abs: file.abs })
    }
    if (candidates.length === 0) return result

    const byRel = new Map()
    for (const [id, project] of Object.entries(this.state.projects)) {
      if (project && typeof project.rel === 'string') byRel.set(project.rel, { id, project })
    }
    const groups = new Map()
    for (const candidate of candidates) {
      let parsed = null
      try {
        const info = await lstat(candidate.abs)
        if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue
        parsed = parseProjectReadme(await readFile(candidate.abs, 'utf8'), candidate.name)
      } catch {
        continue
      }
      const present = presentProjectSubdirs(candidate.rel, dirSet)
      if (!readmeQualifiesAsProject(parsed, present)) continue
      const id = parsed.projectId || projectIdForRel(this.root, candidate.rel)
      const readmeDoc = nextDocs[candidate.readmeRel]
      const mtimeMs = Number(readmeDoc?.mtimeMs)
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id).push({
        ...candidate,
        id,
        owner: parsed.owner || '',
        category: candidate.categorySegment || (safeName(parsed.category || '') || '未分类'),
        createdAt: Number.isFinite(mtimeMs) && mtimeMs > 0
          ? new Date(mtimeMs).toISOString()
          : (typeof this.state.createdAt === 'string' && this.state.createdAt ? this.state.createdAt : null),
      })
    }

    for (const [id, group] of groups) {
      const registered = own(this.state.projects, id) ? this.state.projects[id] : null
      const registeredExists = Boolean(registered && typeof registered.rel === 'string' && existsSync(join(this.root, registered.rel)))
      if (registeredExists) continue
      const viable = group.filter((candidate) => {
        const holder = byRel.get(candidate.rel)
        return !holder || holder.id === id
      })
      if (viable.length !== 1) continue
      const candidate = viable[0]
      if (registered) {
        const previousRel = registered.rel
        registered.rel = candidate.rel
        registered.name = candidate.name
        registered.category = candidate.category
        if (candidate.owner) registered.owner = candidate.owner
        const delivery = isPlainObject(this.state.deliveries) ? this.state.deliveries[id] : null
        if (delivery && typeof delivery.rel === 'string' && typeof previousRel === 'string' && delivery.rel.startsWith(`${previousRel}/`)) {
          const suffix = delivery.rel.slice(previousRel.length)
          const movedRel = `${candidate.rel}${suffix}`
          if (own(nextDocs, movedRel)) delivery.rel = movedRel
        }
        byRel.delete(previousRel)
        byRel.set(candidate.rel, { id, project: registered })
        result.changed = true
        result.migrated.push(id)
        continue
      }
      const project = {
        id,
        name: candidate.name,
        category: candidate.category,
        rel: candidate.rel,
        owner: candidate.owner,
        createdAt: candidate.createdAt,
      }
      this.state.projects[id] = project
      byRel.set(candidate.rel, { id, project })
      result.changed = true
      result.added.push(id)
    }
    return result
  }

  emitDocsChanged(event) {
    if (this.disposed || typeof this.onDocsChanged !== 'function') return
    try { this.onDocsChanged(event) } catch { /* bridge listeners never break reconcile */ }
  }

  async scanSkills(files, nextDocs, changes, at) {
    const skillMap = {}
    const skillsState = isPlainObject(this.state.skills) ? this.state.skills : {}
    const prefix = `${SKILLS_DIR}/`
    const byDir = new Map()
    for (const file of files) {
      if (!file.rel.startsWith(prefix)) continue
      const rest = file.rel.slice(prefix.length)
      const parts = rest.split('/')
      if (parts.length < 2) continue
      const skillDir = parts[0]
      if (!byDir.has(skillDir)) byDir.set(skillDir, [])
      byDir.get(skillDir).push(file)
    }
    for (const [skillName, rawFiles] of byDir) {
      const relDir = `${SKILLS_DIR}/${skillName}`
      const skillFiles = rawFiles.slice().sort((a, b) => a.rel.localeCompare(b.rel))
      const main = skillFiles.find((f) => f.rel === `${relDir}/SKILL.md`)
      if (!main) continue
      const fileList = skillFiles.map((f) => f.rel.slice(relDir.length + 1))
      const manifest = skillFiles.map((f) => `${f.rel.slice(relDir.length + 1)}:${nextDocs[f.rel]?.hash || ''}`).sort().join('\n')
      const packageHash = sha256(manifest)
      const prev = own(skillsState, relDir) ? skillsState[relDir] : null
      const source = { kind: 'local', rel: relDir }
      const hostEffective = { status: 'unknown', version: null }
      if (prev && prev.valid && prev.hash === packageHash && own(prev, 'displayName')) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective }
        continue
      }
      if (prev && !prev.valid && prev.currentHash === packageHash && own(prev, 'displayName')) {
        skillMap[relDir] = { ...prev, files: fileList, lastSeenAt: at, source, hostEffective }
        continue
      }
      let parsed = { data: {}, body: '', hasFrontmatter: false }
      let readError = null
      try {
        parsed = parseFrontmatter(await readFile(main.abs, 'utf8'))
      } catch {
        readError = 'SKILL.md 无法读取'
      }
      const skillNm = typeof parsed.data.name === 'string' ? parsed.data.name.trim() : ''
      const description = typeof parsed.data.description === 'string' ? parsed.data.description.trim() : ''
      const version = typeof parsed.data.version === 'string' && parsed.data.version.trim() ? parsed.data.version.trim() : null
      const displayScalar = (...keys) => {
        for (const key of keys) {
          const value = parsed.data[key]
          if (typeof value === 'string' && value.trim()) return value.trim()
        }
        return null
      }
      const skillCategory = displayScalar('category')
      const skillInput = displayScalar('input')
      const skillOutput = displayScalar('output')
      const skillExample = displayScalar('example')
      const displayName = displayScalar('display_name', 'displayName', 'title') || skillNm || (prev && typeof prev.name === 'string' && prev.name.trim() ? prev.name.trim() : '') || skillName
      const displayFields = {
        displayName,
        ...(skillCategory ? { category: skillCategory } : {}),
        ...(skillInput ? { input: skillInput } : {}),
        ...(skillOutput ? { output: skillOutput } : {}),
        ...(skillExample ? { example: skillExample } : {}),
      }
      const valid = Boolean(parsed.hasFrontmatter && skillNm && description)
      if (!valid) {
        const error = readError || (!parsed.hasFrontmatter
          ? 'SKILL.md 缺少有效的 frontmatter（需包含 name 与 description）'
          : 'SKILL.md 的 frontmatter 缺少 name 或 description')
        let record
        if (prev && (prev.valid || (prev.revision || 0) > 0 || prev.status === 'invalid')) {
          const base = prev.valid
            ? prev
            : prev
          record = {
            ...base,
            ...displayFields,
            rel: relDir,
            name: base.name || skillNm || skillName,
            description: base.description || description || '',
            version: base.version ?? version ?? null,
            revision: base.revision || 0,
            hash: base.hash ?? (prev.valid ? prev.hash : null),
            valid: false,
            status: 'invalid',
            error,
            currentHash: packageHash,
            files: fileList,
            updatedAt: base.updatedAt ?? null,
            detectedAt: prev.status === 'invalid' ? (prev.detectedAt || at) : at,
            lastSeenAt: at,
            source,
            hostEffective,
          }
        } else {
          record = {
            rel: relDir,
            ...displayFields,
            name: skillNm || skillName,
            description: description || '',
            version,
            revision: 0,
            hash: packageHash,
            currentHash: packageHash,
            valid: false,
            status: 'invalid',
            error,
            files: fileList,
            updatedAt: null,
            detectedAt: at,
            lastSeenAt: at,
            source,
            hostEffective,
          }
        }
        for (const key of ['category', 'input', 'output', 'example']) {
          if (!own(displayFields, key)) delete record[key]
        }
        skillMap[relDir] = record
        const prevSig = prev ? `${prev.status}:${prev.currentHash || prev.hash || ''}:${prev.error || ''}` : 'none'
        const nextSig = `invalid:${packageHash}:${error}`
        if (prevSig !== nextSig) changes.push({ type: 'skill-updated', rel: relDir, at })
        continue
      }
      const priorRevision = prev ? (Number.isInteger(prev.revision) ? prev.revision : 0) : 0
      const samePackage = Boolean(prev && prev.valid && prev.hash === packageHash)
      const nextRevision = samePackage ? priorRevision : priorRevision + 1
      skillMap[relDir] = {
        rel: relDir,
        ...displayFields,
        name: skillNm,
        description,
        version,
        revision: nextRevision,
        hash: packageHash,
        currentHash: packageHash,
        valid: true,
        status: 'valid',
        error: null,
        files: fileList,
        updatedAt: samePackage ? (prev.updatedAt ?? at) : at,
        detectedAt: null,
        lastSeenAt: at,
        source,
        hostEffective,
      }
      if (!samePackage) changes.push({ type: 'skill-updated', rel: relDir, at })
    }
    for (const rel of Object.keys(skillsState)) {
      if (!own(skillMap, rel)) changes.push({ type: 'skill-removed', rel, at })
    }
    this.state.skills = skillMap
  }

  /* ------------------------------ bootstrap ------------------------------ */

  async initLibrary({ includeTemplates = false, subdirs = undefined, fullSubdirs = false } = {}) {
    const extra = normalizeSubdirRequests(subdirs)
    const includeAll = includeTemplates === true || fullSubdirs === true
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (existsSync(this.root)) {
        const st = await stat(this.root).catch(() => null)
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '知识库根路径已存在但不是目录')
      } else {
        try {
          await mkdir(this.root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'ACCESS_DENIED', '无法创建知识库目录')
        }
        this.missingRoot = false
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
      }
      this.missingRoot = false
      const created = []
      const existing = []
      const conflicts = []
      const topStatus = new Map()
      const ensureDir = async (rel) => {
        const abs = join(this.root, rel)
        let info = null
        try { info = await lstat(abs) } catch (error) { if (error?.code !== 'ENOENT') { if (!conflicts.includes(rel)) conflicts.push(rel); return false } }
        if (info) {
          if (info.isSymbolicLink() || !info.isDirectory()) {
            if (!conflicts.includes(rel)) conflicts.push(rel)
            return false
          }
          if (!existing.includes(rel)) existing.push(rel)
          return true
        }
        try {
          await mkdir(abs)
          if (!created.includes(rel)) created.push(rel)
          return true
        } catch (error) {
          if (error?.code === 'EEXIST') {
            const again = await lstat(abs).catch(() => null)
            if (again && again.isDirectory() && !again.isSymbolicLink()) {
              if (!existing.includes(rel)) existing.push(rel)
              return true
            }
          }
          if (!conflicts.includes(rel)) conflicts.push(rel)
          return false
        }
      }
      for (const dir of TOP_DIRS) {
        const ok = await ensureDir(dir.name)
        topStatus.set(dir.name, ok)
      }
      const ensureChild = async (rel) => {
        const topName = rel.split('/')[0]
        if (topStatus.get(topName) === false) {
          if (!conflicts.includes(rel)) conflicts.push(rel)
          return false
        }
        return ensureDir(rel)
      }
      if (topStatus.get('00-总控台') !== false) await ensureChild('00-总控台/05-项目管理')
      const selectedChildren = new Set()
      if (includeAll) {
        for (const dir of TOP_DIRS) {
          for (const child of dir.children) selectedChildren.add(`${dir.name}/${child}`)
        }
      }
      for (const entry of extra) {
        if (entry.includes('/')) selectedChildren.add(entry)
      }
      for (const dir of TOP_DIRS) {
        for (const child of dir.children) {
          const rel = `${dir.name}/${child}`
          if (selectedChildren.has(rel)) await ensureChild(rel)
        }
      }
      // Guide is always generated once (never overwritten) under 00-总控台/08-系统管理规则.
      if (topStatus.get('00-总控台') !== false) {
        const guideDirOk = await ensureChild(GUIDE_DIR_REL)
        if (guideDirOk) {
          const guideAbs = join(this.root, GUIDE_REL)
          let ginfo = null
          try { ginfo = await lstat(guideAbs) } catch { /* missing */ }
          if (ginfo) {
            if (ginfo.isSymbolicLink() || !ginfo.isFile()) {
              if (!conflicts.includes(GUIDE_REL)) conflicts.push(GUIDE_REL)
            } else if (!existing.includes(GUIDE_REL)) {
              existing.push(GUIDE_REL)
            }
          } else {
            const lines = ['# 知识库目录规则', '', '本库遵循《超级AI助理 · 知识库目录框架与使用指南》通用版 V1.0：一份原件只维护一个正式位置，其他位置用链接引用。', '', '| 目录 | 用途 |', '|---|---|', ...TOP_DIRS.map((d) => `| ${d.name} | ${d.desc} |`), '']
            try {
              await writeFile(guideAbs, lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
              created.push(GUIDE_REL)
            } catch (error) {
              if (error?.code === 'EEXIST') existing.push(GUIDE_REL)
              else throw error
            }
          }
        }
      }
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso()
      this.state.initialized = true
      if (this.state.structure !== 'custom') this.state.structure = 'standard'
      const persisted = await this.persist()
      if (!persisted) throw new KnowledgeError(500, 'STATE_WRITE_FAILED', '无法写入知识库元数据')
      return { initialized: true, created, existing, conflicts }
    })
  }

  /**
   * Index an existing folder without creating the 11 standard directories or
   * any guide document. Used for `mode: "index"` and for readonly libraries
   * whose metadata lives in an external state directory.
   */
  async initIndexOnly() {
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (existsSync(this.root)) {
        const st = await stat(this.root).catch(() => null)
        if (!st || !st.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '知识库根路径已存在但不是目录')
      } else {
        if (this.forcedReadOnly) throw new KnowledgeError(409, 'ROOT_MISSING', '只读模式需要已存在的知识库目录')
        try {
          await mkdir(this.root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'ACCESS_DENIED', '无法创建知识库目录')
        }
        this.missingRoot = false
      }
      if (!this.tryAcquireLock()) {
        throw new KnowledgeError(423, 'LIBRARY_LOCKED', '知识库正被另一个实例写入，当前实例为只读；请关闭另一个实例后重试')
      }
      this.missingRoot = false
      this.state.structure = 'custom'
      if (!this.state.initialized) this.state.createdAt = this.state.createdAt || nowIso()
      this.state.initialized = true
      const persisted = await this.persist()
      if (!persisted) throw new KnowledgeError(500, 'STATE_WRITE_FAILED', '无法写入知识库元数据')
      return { initialized: true, created: [], existing: [], conflicts: [], mode: 'index', structure: 'custom' }
    })
  }

  /**
   * Seed the optional first-run example content through the ordinary library
   * services (createProject/createDocument/setDelivery). The bootstrap
   * controller only calls this for a brand-new empty writable standard
   * library; each item is recorded in `state.starterExamples` as it finishes
   * so a retry resumes instead of overwriting user edits. Per-item failures
   * are reported as warnings and never roll back the built library.
   */
  async seedStarterExamples() {
    await this.load()
    const emptyResult = (reason) => ({ seeded: false, reason, version: STARTER_EXAMPLES_VERSION, created: [], skipped: [], warnings: [], completed: [] })
    if (this.disposed) return emptyResult('LIBRARY_DISPOSED')
    if (!this.state.initialized) return emptyResult('NOT_INITIALIZED')
    try {
      await this.assertWritable()
    } catch (error) {
      return emptyResult(error?.code || 'READ_ONLY')
    }
    const previous = isPlainObject(this.state.starterExamples) && this.state.starterExamples.version === STARTER_EXAMPLES_VERSION
      ? this.state.starterExamples
      : null
    const completedSet = new Set(Array.isArray(previous?.completed) ? previous.completed.filter((k) => typeof k === 'string') : [])
    const created = []
    const skipped = []
    const warnings = []
    const persistRecord = async () => {
      this.state.starterExamples = {
        version: STARTER_EXAMPLES_VERSION,
        completed: [...completedSet],
        updatedAt: nowIso(),
      }
      await this.persist()
    }
    const markDone = async (key) => {
      if (completedSet.has(key)) {
        skipped.push(key)
        return
      }
      completedSet.add(key)
      created.push(key)
      await persistRecord()
    }
    const upsertDocument = async (dir, name, content) => {
      const rel = dir ? `${dir}/${name}` : name
      const target = await this.resolveSafe(rel)
      if (existsSync(target.abs)) return 'existing'
      try {
        await this.createDocument({ dir, name, content })
        return 'created'
      } catch (error) {
        if (error?.code === 'ALREADY_EXISTS') return 'existing'
        throw error
      }
    }

    for (const spec of STARTER_PROJECTS) {
      if (completedSet.has(spec.key)) { skipped.push(spec.key); continue }
      try {
        const relDir = `04-业务项目/${spec.category}/${spec.name}`
        let project = Object.values(this.state.projects || {}).find((p) => p && p.rel === relDir) || null
        if (!project) {
          try {
            const res = await this.createProject({
              name: spec.name,
              category: spec.category,
              goal: spec.goal,
              owner: spec.owner,
              next: spec.next,
              description: spec.background,
              background: spec.background,
              currentProgress: spec.currentProgress,
              completed: spec.completed,
              doing: spec.doing,
              history: starterHistoryFor(spec),
            })
            project = res.project
          } catch (error) {
            if (error?.code !== 'PROJECT_EXISTS') throw error
            project = Object.values(this.state.projects || {}).find((p) => p && p.rel === relDir) || null
            if (!project) throw error
          }
        }
        for (const mat of spec.materials) {
          await upsertDocument(`${relDir}/02-项目资料`, mat.name, mat.content)
        }
        if (spec.delivery) {
          await upsertDocument(`${relDir}/05-成果与交付`, spec.delivery.name, spec.delivery.content)
          const deliveryRel = `${relDir}/05-成果与交付/${spec.delivery.name}`
          const current = isPlainObject(this.state.deliveries) ? this.state.deliveries[project.id] : null
          const currentUsable = Boolean(current?.rel && existsSync(join(this.root, current.rel)))
          if (!currentUsable && existsSync(join(this.root, deliveryRel))) {
            await this.setDelivery({ projectId: project.id, rel: deliveryRel })
          }
        }
        await markDone(spec.key)
      } catch (error) {
        warnings.push({ key: spec.key, message: error?.message || String(error) })
      }
    }
    for (const doc of STARTER_DOCS) {
      if (completedSet.has(doc.key)) { skipped.push(doc.key); continue }
      try {
        await upsertDocument(doc.dir, doc.name, doc.content)
        await markDone(doc.key)
      } catch (error) {
        warnings.push({ key: doc.key, message: error?.message || String(error) })
      }
    }
    for (const skill of STARTER_SKILLS) {
      if (completedSet.has(skill.key)) { skipped.push(skill.key); continue }
      try {
        await upsertDocument(`${SKILLS_DIR}/${skill.dirName}`, 'SKILL.md', starterSkillContent(skill))
        await markDone(skill.key)
      } catch (error) {
        warnings.push({ key: skill.key, message: error?.message || String(error) })
      }
    }
    await this.reconcile('starter-examples')
    await persistRecord()
    return {
      seeded: true,
      reason: null,
      version: STARTER_EXAMPLES_VERSION,
      created,
      skipped,
      warnings,
      completed: [...completedSet],
    }
  }

  /* -------------------------------- tree --------------------------------- */

  async tree() {
    await this.load()
    if (!existsSync(this.root)) return { children: [], initialized: !!this.state.initialized }
    const root = { name: '超级AI助理', rel: '', type: 'dir', children: [] }
    await this.buildTree(this.root, '', root, 0)
    return { children: root.children, initialized: !!this.state.initialized }
  }

  async buildTree(absDir, relDir, node, depth) {
    if (depth > 12) return
    let entries
    try {
      entries = await readdir(absDir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
      return a.name.localeCompare(b.name, 'zh-CN')
    })
    for (const entry of entries) {
      const lowerName = entry.name.toLowerCase()
      if (SKIP_DIRS_LOWER.has(lowerName) || entry.name.endsWith('.tmp')) continue
      const childAbs = join(absDir, entry.name)
      const childRel = relDir ? `${relDir}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) continue
      let info = null
      try { info = await lstat(childAbs) } catch { continue }
      if (info.isSymbolicLink()) continue
      if (info.isDirectory()) {
        const child = { name: entry.name, rel: childRel, type: 'dir', children: [] }
        await this.buildTree(childAbs, childRel, child, depth + 1)
        node.children.push(child)
      } else if (info.isFile()) {
        const doc = this.state.docs?.[childRel]
        node.children.push({
          name: entry.name,
          rel: childRel,
          type: 'file',
          kind: isTextPath(childRel) ? 'document' : 'file',
          editable: isEditablePath(childRel),
          size: doc?.size ?? info.size ?? null,
          updatedAt: doc?.updatedAt ?? null,
          skill: childRel.endsWith('/SKILL.md') && childRel.startsWith(`${SKILLS_DIR}/`) ? childRel.slice(SKILLS_DIR.length + 1).split('/')[0] : null,
        })
      }
    }
  }

  /* ------------------------------ documents ------------------------------ */

  async readDocument(rel) {
    await this.load()
    const target = await this.resolveSafe(rel)
    if (!existsSync(target.abs)) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
    const s = await stat(target.abs)
    if (!s.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
    if (!isTextPath(target.rel)) {
      return { rel: target.rel, binary: true, editable: false, size: s.size, mtimeMs: s.mtimeMs }
    }
    if (s.size > MAX_TEXT_BYTES) {
      return { rel: target.rel, binary: false, editable: false, tooLarge: true, size: s.size, content: '', hash: `size:${s.size}:${Math.round(s.mtimeMs)}`, mtimeMs: s.mtimeMs }
    }
    const buf = await readFile(target.abs)
    const content = buf.toString('utf8')
    return { rel: target.rel, content, editable: isEditablePath(target.rel), hash: sha256(buf), size: s.size, mtimeMs: s.mtimeMs, revision: this.state.revision, kind: 'document' }
  }

  async saveDocument(rel, content, expectedHash) {
    if (typeof content !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'content 必须是文本')
    if (Buffer.byteLength(content, 'utf8') > MAX_TEXT_BYTES) throw new KnowledgeError(413, 'DOCUMENT_TOO_LARGE', '文档超过 1 MiB 上限')
    if (expectedHash !== undefined && expectedHash !== null && typeof expectedHash !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'expectedHash 必须是字符串')
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const target = await this.resolveSafe(rel)
      if (!isEditablePath(target.rel)) throw new KnowledgeError(400, 'NOT_EDITABLE', '仅支持编辑 Markdown、文本与配置类文档')
      const exists = existsSync(target.abs)
      if (exists) {
        const s = await stat(target.abs)
        if (!s.isFile()) throw new KnowledgeError(409, 'NOT_A_FILE', '目标不是文件')
        const current = sha256(await readFile(target.abs))
        if (!expectedHash || current !== expectedHash) throw new KnowledgeError(409, 'HASH_CONFLICT', '文件已被外部修改，请重新读取后再保存')
      } else if (expectedHash && expectedHash !== 'NEW') {
        throw new KnowledgeError(409, 'DOCUMENT_MISSING', '文档已不存在，无法按旧版本保存')
      }
      await mkdir(dirname(target.abs), { recursive: true })
      if (!exists) {
        try {
          await writeFile(target.abs, content, { encoding: 'utf8', flag: 'wx' })
        } catch (error) {
          if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
          throw error
        }
      } else {
        await atomicWrite(target.abs, content)
      }
      await this._reconcile('save')
      const s = await stat(target.abs)
      const raw = await readFile(target.abs)
      return { rel: target.rel, hash: sha256(raw), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs }
    })
  }

  async createDocument(input = {}) {
    const { dir, name: fileName, content } = input ?? {}
    const cleanDir = dir ? safeRel(dir) : ''
    if (dir && !cleanDir) throw new KnowledgeError(400, 'INVALID_PATH', '无效目录')
    let clean = safeName(fileName)
    if (!clean) throw new KnowledgeError(400, 'INVALID_NAME', '文件名无效')
    if (!pathExt(clean)) clean += '.md'
    if (!isEditablePath(clean)) throw new KnowledgeError(400, 'NOT_EDITABLE', '仅支持创建文本类文档')
    if (typeof content === 'string' && Buffer.byteLength(content, 'utf8') > MAX_TEXT_BYTES) throw new KnowledgeError(413, 'DOCUMENT_TOO_LARGE', '文档过大')
    if (content !== undefined && content !== null && typeof content !== 'string') throw new KnowledgeError(400, 'INVALID_INPUT', 'content 必须是文本')
    const rel = cleanDir ? `${cleanDir}/${clean}` : clean
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const target = await this.resolveSafe(rel)
      if (existsSync(target.abs)) throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
      await mkdir(dirname(target.abs), { recursive: true })
      const body = typeof content === 'string' ? content : `# ${clean.replace(/\.[^.]+$/, '')}\n\n`
      try {
        await writeFile(target.abs, body, { encoding: 'utf8', flag: 'wx' })
      } catch (error) {
        if (error?.code === 'EEXIST') throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文档已存在')
        throw error
      }
      await this._reconcile('create')
      const s = await stat(target.abs)
      return { rel: target.rel, hash: sha256(await readFile(target.abs)), revision: this.state.revision, size: s.size, mtimeMs: s.mtimeMs }
    })
  }

  /* ------------------------------ folders -------------------------------- */

  /**
   * Verify that every segment of a root-relative directory already exists and
   * is a real directory (never a symbolic link). Used before creating a folder
   * so a symlinked parent can never redirect the write outside the library.
   */
  async assertExistingDirectory(relDir, label = '目录') {
    const parts = String(relDir ?? '').split('/').filter(Boolean)
    let acc = ''
    for (const part of parts) {
      acc = acc ? `${acc}/${part}` : part
      const target = await this.resolveSafe(acc)
      let info = null
      try {
        info = await lstat(target.abs)
      } catch (error) {
        if (error?.code === 'ENOENT') throw new KnowledgeError(404, 'PARENT_NOT_FOUND', `${label}不存在`)
        if (error?.code === 'ENOTDIR') throw new KnowledgeError(400, 'PARENT_NOT_DIRECTORY', `${label}不是文件夹`)
        throw error
      }
      if (info.isSymbolicLink()) throw new KnowledgeError(403, 'PATH_ESCAPE', '路径不能包含符号链接')
      if (!info.isDirectory()) throw new KnowledgeError(400, 'PARENT_NOT_DIRECTORY', `${label}不是文件夹`)
    }
    return true
  }

  /**
   * Create one real empty folder inside the library root. `parent` must already
   * exist as a directory; the target must not exist. No recursive creation of
   * missing parents, no overwrite, no deletion, no private `.no996` segment.
   */
  async createFolder(input = {}) {
    const rawName = input && typeof input === 'object' ? input.name : undefined
    const name = safeName(rawName)
    if (!name) throw new KnowledgeError(400, 'INVALID_NAME', '文件夹名称无效')
    const lowerName = name.toLowerCase()
    if (SKIP_DIRS_LOWER.has(lowerName) || lowerName.endsWith('.tmp')) {
      throw new KnowledgeError(400, 'INVALID_NAME', '该文件夹名称不可用')
    }
    const rawParent = input && typeof input === 'object' && input.parent !== undefined && input.parent !== null ? input.parent : ''
    if (typeof rawParent !== 'string') throw new KnowledgeError(400, 'INVALID_PATH', '父目录路径无效')
    let parentRel = ''
    if (rawParent.trim() !== '') {
      parentRel = safeRel(rawParent)
      if (!parentRel) throw new KnowledgeError(400, 'INVALID_PATH', '父目录路径无效')
    }
    const rel = parentRel ? `${parentRel}/${name}` : name
    if (!safeRel(rel)) throw new KnowledgeError(400, 'INVALID_PATH', '文件夹路径无效')
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '请先初始化知识库')
      if (parentRel) await this.assertExistingDirectory(parentRel, '父目录')
      const target = await this.resolveSafe(rel)
      try {
        await mkdir(target.abs)
      } catch (error) {
        if (error?.code === 'EEXIST') {
          // An existing file, directory or symlink at the target is preserved.
          throw new KnowledgeError(409, 'ALREADY_EXISTS', '同名文件夹或文件已存在')
        }
        if (error?.code === 'ENOENT') throw new KnowledgeError(404, 'PARENT_NOT_FOUND', '父目录不存在')
        if (error?.code === 'ENOTDIR') throw new KnowledgeError(400, 'PARENT_NOT_DIRECTORY', '父路径不是文件夹')
        if (error?.code === 'EACCES' || error?.code === 'EPERM') {
          throw new KnowledgeError(403, 'ACCESS_DENIED', '没有权限创建该文件夹')
        }
        throw error
      }
      const at = nowIso()
      this.state.revision = (this.state.revision || 0) + 1
      const stamped = { revision: this.state.revision, type: 'folder-added', rel, at }
      const previousChanges = Array.isArray(this.state.changes) ? this.state.changes : []
      this.state.changes = [...previousChanges, stamped].slice(-MAX_CHANGES)
      this.state.lastChangeAt = at
      this.lastScanAt = at
      await this.persist()
      this.notifyWaiters()
      this.emitDocsChanged({ revision: this.state.revision, changes: [stamped], reason: 'folder-create', at })
      return { rel, name, parent: parentRel, created: true, revision: this.state.revision }
    })
  }

  /* ------------------------------ personas ------------------------------- */

  personaTemplateInitState() {
    const marker = isPlainObject(this.state.personaTemplateInit) ? this.state.personaTemplateInit : null
    const libraryId = this.state.libraryId || null
    return {
      done: Boolean(marker && marker.libraryId === libraryId && Number(marker.version) >= PERSONA_TEMPLATE_VERSION),
      version: marker && Number.isFinite(Number(marker.version)) ? Number(marker.version) : null,
      at: marker && typeof marker.at === 'string' ? marker.at : null,
      dir: PERSONA_TEMPLATE_DIR,
    }
  }

  /**
   * One-time starter template initialization into the bound library's relative
   * `01-关于我/人设模板/` folder. The "initialized" marker lives in the
   * library's own private state (per libraryId + template version) and is only
   * written after every seed was created or already existed. Existing files
   * and folders are never overwritten; a partial failure keeps retryable.
   */
  async ensurePersonaTemplates() {
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '请先初始化知识库')
      const libraryId = this.state.libraryId || null
      const marker = isPlainObject(this.state.personaTemplateInit) ? this.state.personaTemplateInit : null
      if (marker && marker.libraryId === libraryId && Number(marker.version) >= PERSONA_TEMPLATE_VERSION) {
        return {
          ok: true,
          alreadyInitialized: true,
          created: [],
          existing: [],
          dir: PERSONA_TEMPLATE_DIR,
          version: PERSONA_TEMPLATE_VERSION,
          libraryId,
          revision: this.state.revision,
        }
      }
      const assets = loadPersonaTemplateSeeds(this.options.personaTemplatesDir)
      const parts = PERSONA_TEMPLATE_DIR.split('/')
      let acc = ''
      for (const part of parts) {
        acc = acc ? `${acc}/${part}` : part
        const target = await this.resolveSafe(acc)
        let info = null
        try {
          info = await lstat(target.abs)
        } catch (error) {
          if (error?.code !== 'ENOENT') throw error
        }
        if (info) {
          if (info.isSymbolicLink()) throw new KnowledgeError(403, 'PATH_ESCAPE', '模板目录路径不能是符号链接')
          if (!info.isDirectory()) {
            throw new KnowledgeError(409, 'PATH_CONFLICT', `「${acc}」已存在且不是文件夹，未创建模板目录`)
          }
          continue
        }
        try {
          await mkdir(target.abs)
        } catch (error) {
          if (error?.code === 'EEXIST') {
            const again = await lstat(target.abs).catch(() => null)
            if (again && again.isDirectory() && !again.isSymbolicLink()) continue
            throw new KnowledgeError(409, 'PATH_CONFLICT', '模板目录创建冲突，未覆盖已有内容')
          }
          if (error?.code === 'EACCES' || error?.code === 'EPERM') {
            throw new KnowledgeError(403, 'PERMISSION_DENIED', '没有权限创建人设模板文件夹')
          }
          throw error
        }
      }
      const created = []
      const existing = []
      for (const seed of assets.seeds) {
        const rel = `${PERSONA_TEMPLATE_DIR}/${seed.name}`
        const target = await this.resolveSafe(rel)
        let info = null
        try {
          info = await lstat(target.abs)
        } catch (error) {
          if (error?.code !== 'ENOENT') throw error
        }
        if (info) {
          // Keep existing files/folders/symlinks exactly as they are.
          existing.push(rel)
          continue
        }
        try {
          await writeFile(target.abs, seed.content, { encoding: 'utf8', flag: 'wx' })
          created.push(rel)
        } catch (error) {
          if (error?.code === 'EEXIST') {
            existing.push(rel)
            continue
          }
          if (error?.code === 'EACCES' || error?.code === 'EPERM') {
            throw new KnowledgeError(403, 'PERMISSION_DENIED', '没有权限写入人设模板文件；已创建的模板保留，可稍后重试')
          }
          throw error
        }
      }
      const at = nowIso()
      this.state.personaTemplateInit = {
        version: PERSONA_TEMPLATE_VERSION,
        libraryId,
        dir: PERSONA_TEMPLATE_DIR,
        at,
        files: assets.seeds.map((seed) => seed.name),
      }
      const persisted = await this.persist()
      if (!persisted) {
        this.state.personaTemplateInit = marker
        throw new KnowledgeError(500, 'STATE_WRITE_FAILED', '无法保存模板初始化标记，请稍后重试')
      }
      await this._reconcile('persona-templates')
      return {
        ok: true,
        alreadyInitialized: false,
        created,
        existing,
        dir: PERSONA_TEMPLATE_DIR,
        version: PERSONA_TEMPLATE_VERSION,
        libraryId,
        revision: this.state.revision,
        at,
      }
    })
  }

  /**
   * Live catalog of role documents (`kind: persona` or legacy path) and
   * templates (`kind: persona-template`) from indexed Markdown files. Never
   * synthesizes built-in cards; missing/uninitialized libraries return honest
   * empty lists with a reason. Templates only carry their content so a new
   * draft can copy them; roles are metadata + excerpt.
   */
  async personaCatalog() {
    await this.load()
    const libraryId = this.state.libraryId || null
    const base = {
      available: false,
      initialized: !!this.state.initialized,
      libraryId,
      revision: Number.isInteger(this.state.revision) ? this.state.revision : 0,
      readOnly: !!this.readOnly || !!this.forcedReadOnly,
      lockConflict: this.lockConflict ? { ...this.lockConflict } : null,
      templateDir: PERSONA_TEMPLATE_DIR,
      templateVersion: PERSONA_TEMPLATE_VERSION,
      templateInit: this.personaTemplateInitState(),
      roles: [],
      templates: [],
      reason: null,
    }
    if (this.disposed) return { ...base, reason: 'LIBRARY_DISPOSED' }
    if (this.missingRoot || !existsSync(this.root)) return { ...base, reason: 'ROOT_MISSING' }
    if (!this.state.initialized) return { ...base, reason: 'NOT_INITIALIZED' }
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const roles = []
    const templates = []
    const revision = base.revision
    for (const [rel, doc] of Object.entries(docs)) {
      if (!doc || doc.kind !== 'document') continue
      if (!/\.(?:md|markdown)$/i.test(rel)) continue
      if (Number(doc.size) > MAX_TEXT_BYTES) continue
      let safe
      try {
        safe = await this.resolveSafe(rel)
      } catch {
        continue
      }
      let info
      try {
        info = await lstat(safe.abs)
      } catch {
        continue
      }
      if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_TEXT_BYTES) continue
      let bytes
      try {
        bytes = await readFile(safe.abs)
      } catch {
        continue
      }
      const content = bytes.toString('utf8')
      const classification = classifyPersonaDocument(rel, content)
      if (!classification) continue
      const item = {
        rel,
        title: personaTitleFromDoc(rel, content),
        hash: sha256(bytes),
        revision,
        updatedAt: doc.updatedAt || null,
        kind: classification,
        excerpt: personaExcerptFromDoc(content),
      }
      if (classification === 'persona-template') templates.push({ ...item, content })
      else roles.push(item)
    }
    const byTitle = (a, b) => a.title.localeCompare(b.title, 'zh-CN') || a.rel.localeCompare(b.rel)
    roles.sort(byTitle)
    templates.sort(byTitle)
    return { ...base, available: true, roles, templates }
  }

  async moveDocument(input = {}) {
    const { rel, toDir, newName } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const source = await this.resolveSafe(rel)
      let sourceInfo = null
      try { sourceInfo = await stat(source.abs) } catch { sourceInfo = null }
      if (!sourceInfo) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
      if (!sourceInfo.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
      const defaultDirRaw = dirname(source.rel)
      const defaultDir = defaultDirRaw === '.' ? '' : defaultDirRaw.replace(/\\/g, '/')
      const dirInput = toDir === undefined || toDir === null ? defaultDir : toDir
      let cleanDir
      if (dirInput === '') cleanDir = ''
      else {
        cleanDir = safeRel(dirInput)
        if (!cleanDir) throw new KnowledgeError(400, 'INVALID_PATH', '无效目标目录')
      }
      let finalName
      if (newName === undefined || newName === null || newName === '') finalName = source.rel.split('/').pop()
      else finalName = safeName(newName)
      if (!finalName) throw new KnowledgeError(400, 'INVALID_NAME', '名称无效')
      const destRel = cleanDir ? `${cleanDir}/${finalName}` : finalName
      const dest = await this.resolveSafe(destRel)
      if (existsSync(dest.abs)) throw new KnowledgeError(409, 'ALREADY_EXISTS', '目标位置已有同名文件')
      await mkdir(dirname(dest.abs), { recursive: true })
      await rename(source.abs, dest.abs)
      await this._reconcile('move')
      return { rel: dest.rel, previousRel: source.rel, revision: this.state.revision }
    })
  }

  async deleteDocument(input = {}) {
    const { rel } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const source = await this.resolveSafe(rel)
      let info = null
      try { info = await stat(source.abs) } catch { info = null }
      if (!info) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '文档不存在')
      if (!info.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '目标不是文件')
      const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
      const trash = join(this.root, META_DIR, 'trash', stamp, source.rel)
      await mkdir(dirname(trash), { recursive: true })
      await rename(source.abs, trash)
      await this._reconcile('delete')
      return { rel: source.rel, trashed: true, revision: this.state.revision }
    })
  }

  /* ------------------------------- projects ------------------------------ */

  async createProject(input = {}) {
    const { name: projectName, category, goal, owner, next, description, status, startedAt, currentProgress, completed, doing, history, background } = input ?? {}
    const clean = safeName(projectName)
    if (!clean) throw new KnowledgeError(400, 'INVALID_NAME', '项目名称无效')
    let cleanCategory = category !== undefined && category !== null && String(category).trim() ? safeName(String(category)) : '未分类'
    if (!cleanCategory) throw new KnowledgeError(400, 'INVALID_NAME', '分类名称无效')
    const goalText = normalizeField(goal)
    const nextText = normalizeField(next)
    const ownerText = oneLine(owner)
    const backgroundText = normalizeField(background)
    const descText = [normalizeField(description), backgroundText].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join('\n\n')
    const statusText = oneLine(status) || 'ongoing'
    const startedText = projectDateValue(startedAt) || null
    const progressText = normalizeField(currentProgress)
    const completedText = normalizeField(completed)
    const doingText = normalizeField(doing)
    const historyLines = formatProjectHistory(history)
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '请先初始化知识库')
      const relDir = `04-业务项目/${cleanCategory}/${clean}`
      const absDir = join(this.root, relDir)
      if (existsSync(absDir)) throw new KnowledgeError(409, 'PROJECT_EXISTS', '同名项目目录已存在')
      const projectId = `prj_${sha256(`${resolve(this.root)}:${relDir}`).slice(0, 12)}`
      if (own(this.state.projects, projectId) && existsSync(join(this.root, this.state.projects[projectId].rel))) {
        throw new KnowledgeError(409, 'PROJECT_EXISTS', '同名项目已登记')
      }
      for (const sub of PROJECT_SUBDIRS) await mkdir(join(absDir, sub), { recursive: true })
      const now = nowIso()
      const readme = [
        '---',
        `project_id: ${projectId}`,
        `title: ${oneLine(clean)}`,
        `category: ${oneLine(cleanCategory)}`,
        `owner: ${ownerText}`,
        `status: ${statusText}`,
        `started_at: ${startedText || now.slice(0, 10)}`,
        `updated_at: ${now.slice(0, 10)}`,
        '---',
        '',
        `# ${oneLine(clean)}`,
        '',
        `## 目标\n\n${goalText}`,
        '',
        `## 当前进展\n\n${progressText}`,
        '',
        `## 已完成\n\n${completedText}`,
        '',
        `## 正在做\n\n${doingText}`,
        '',
        `## 负责人\n\n${ownerText}`,
        '',
        `## 下一步\n\n${nextText}`,
        '',
        `## 说明\n\n${descText}`,
        '',
        '## 项目历程\n',
        ...(historyLines.length > 0 ? historyLines : ['']),
        '',
        '## 目录\n',
        ...PROJECT_SUBDIRS.map((s) => `- ${s}`),
        '',
      ].join('\n')
      await writeFile(join(absDir, '00-项目说明', 'README.md'), readme, { encoding: 'utf8', flag: 'wx' })
      this.state.projects[projectId] = { id: projectId, name: clean, category: cleanCategory, rel: relDir, owner: ownerText, createdAt: now }
      await this.persist()
      await this.writeProjectIndex()
      await this._reconcile('project-create')
      return { project: await this.getProject(projectId), revision: this.state.revision }
    })
  }

  deliveryView(project) {
    const delivery = this.state.deliveries?.[project.id]
    if (!delivery?.rel) return null
    const rel = delivery.rel
    const name = rel.split('/').pop()
    const exists = existsSync(join(this.root, rel))
    if (!exists) return { rel, name, setAt: delivery.setAt ?? null, exists: false, updatedAt: null, hash: null, size: null }
    const doc = this.state.docs?.[rel]
    let updatedAt = doc?.updatedAt ?? null
    let size = doc?.size ?? null
    if (!doc) {
      try {
        const info = statSync(join(this.root, rel))
        if (info) { updatedAt = new Date(info.mtimeMs).toISOString(); size = info.size }
      } catch { /* ignore */ }
    }
    return { rel, name, setAt: delivery.setAt ?? null, exists: true, updatedAt, hash: doc?.hash ?? null, size }
  }

  draftCandidates(project, delivery) {
    const prefix = `${project.rel}/`
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const deliveryRel = delivery && delivery.exists ? delivery.rel : null
    const deliveryDoc = deliveryRel ? docs[deliveryRel] : null
    const deliveryMtime = deliveryDoc ? Number(deliveryDoc.mtimeMs) : null
    const list = []
    for (const [rel, doc] of Object.entries(docs)) {
      if (!rel.startsWith(prefix)) continue
      if (rel === deliveryRel) continue
      if (rel === `${project.rel}/00-项目说明/README.md`) continue
      if (deliveryDoc && deliveryMtime !== null && !(Number(doc.mtimeMs) > deliveryMtime)) continue
      list.push({ rel, name: rel.split('/').pop(), updatedAt: doc.updatedAt ?? null, hash: doc.hash ?? null, size: doc.size ?? null, mtimeMs: doc.mtimeMs ?? null })
    }
    list.sort((a, b) => (Number(b.mtimeMs) || 0) - (Number(a.mtimeMs) || 0) || a.rel.localeCompare(b.rel, 'zh-CN'))
    return list.slice(0, MAX_DRAFTS)
  }

  async describeProject(project) {
    const empty = {
      title: project.name || '',
      status: typeof project.status === 'string' && project.status.trim() ? project.status.trim() : 'ongoing',
      startedAt: projectDateValue(project.startedAt) || (typeof project.createdAt === 'string' && project.createdAt ? project.createdAt : null),
      updatedAt: null,
      background: '',
      currentProgress: '',
      completed: '',
      doing: '',
      goal: '',
      next: '',
      owner: normalizeField(project.owner),
      history: [],
    }
    let parsed = null
    try {
      parsed = parseProjectReadme(await readFile(join(this.root, project.rel, '00-项目说明', 'README.md'), 'utf8'), project.name || '')
    } catch {
      // Missing/unreadable description is allowed; fields stay empty rather than guessed.
    }
    let maxMtime = null
    const docs = isPlainObject(this.state.docs) ? this.state.docs : {}
    const prefix = `${project.rel}/`
    for (const [rel, doc] of Object.entries(docs)) {
      if (!rel.startsWith(prefix)) continue
      const mtime = Number(doc?.mtimeMs)
      if (Number.isFinite(mtime) && mtime > 0 && (maxMtime === null || mtime > maxMtime)) maxMtime = mtime
    }
    const fields = parsed ? {
      title: parsed.title || empty.title,
      status: parsed.status || empty.status,
      startedAt: parsed.startedAt || empty.startedAt,
      updatedAt: parsed.updatedAt || (maxMtime !== null ? new Date(maxMtime).toISOString() : (typeof project.createdAt === 'string' && project.createdAt ? project.createdAt : null)),
      background: parsed.background,
      currentProgress: parsed.currentProgress,
      completed: parsed.completed,
      doing: parsed.doing,
      goal: parsed.goal,
      next: parsed.next,
      owner: parsed.data.owner !== undefined ? parsed.owner : empty.owner,
      history: parsed.history,
    } : {
      ...empty,
      updatedAt: maxMtime !== null ? new Date(maxMtime).toISOString() : (typeof project.createdAt === 'string' && project.createdAt ? project.createdAt : null),
    }
    const delivery = this.deliveryView(project)
    const drafts = this.draftCandidates(project, delivery)
    return { ...project, ...fields, delivery, drafts }
  }

  publicProject(project) {
    const delivery = this.deliveryView(project)
    return {
      ...project,
      title: typeof project.title === 'string' && project.title.trim() ? project.title : (project.name || ''),
      status: typeof project.status === 'string' && project.status.trim() ? project.status : 'ongoing',
      startedAt: projectDateValue(project.startedAt) || (typeof project.createdAt === 'string' && project.createdAt ? project.createdAt : null),
      updatedAt: projectDateValue(project.updatedAt) || (typeof project.createdAt === 'string' && project.createdAt ? project.createdAt : null),
      background: typeof project.background === 'string' ? project.background : '',
      currentProgress: typeof project.currentProgress === 'string' ? project.currentProgress : '',
      completed: typeof project.completed === 'string' ? project.completed : '',
      doing: typeof project.doing === 'string' ? project.doing : '',
      goal: typeof project.goal === 'string' ? project.goal : '',
      next: typeof project.next === 'string' ? project.next : '',
      history: Array.isArray(project.history) ? project.history : [],
      delivery,
      drafts: this.draftCandidates(project, delivery),
    }
  }

  async listProjects() {
    await this.load()
    const result = []
    for (const p of Object.values(this.state.projects || {})) {
      if (!p || typeof p.rel !== 'string' || !existsSync(join(this.root, p.rel))) continue
      result.push(await this.describeProject(p))
    }
    return result
  }

  async getProject(projectId) {
    if (typeof projectId !== 'string' || !projectId) return null
    const projects = await this.listProjects()
    return projects.find((p) => p.id === projectId) || null
  }

  async setDelivery(input = {}) {
    const { projectId, rel } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      const project = typeof projectId === 'string' && own(this.state.projects, projectId) ? this.state.projects[projectId] : null
      if (!project || !existsSync(join(this.root, project.rel))) throw new KnowledgeError(404, 'PROJECT_NOT_FOUND', '项目不存在')
      const target = await this.resolveSafe(rel)
      let info = null
      try { info = await stat(target.abs) } catch { info = null }
      if (!info) throw new KnowledgeError(404, 'DOCUMENT_NOT_FOUND', '交付文件不存在')
      if (!info.isFile()) throw new KnowledgeError(400, 'NOT_A_FILE', '交付目标必须是文件')
      if (!target.rel.startsWith(`${project.rel}/`) || !isWithin(join(this.root, project.rel), target.abs)) {
        throw new KnowledgeError(400, 'OUTSIDE_PROJECT', '交付文件必须位于该项目目录内')
      }
      try {
        const realProject = await realpath(join(this.root, project.rel))
        const realTarget = await realpath(target.abs)
        if (!isWithin(realProject, realTarget)) throw new KnowledgeError(400, 'OUTSIDE_PROJECT', '交付文件必须位于该项目目录内')
      } catch (error) {
        if (error instanceof KnowledgeError) throw error
      }
      const before = this.state.revision
      this.state.deliveries[projectId] = { rel: target.rel, setAt: nowIso() }
      await this.writeProjectIndex()
      await this._reconcile('delivery-set')
      if (this.state.revision === before) {
        this.bumpRevision()
        await this.persist()
        this.notifyWaiters()
      }
      return { project: await this.getProject(projectId), revision: this.state.revision }
    })
  }

  bumpRevision(at = nowIso()) {
    this.state.revision = (this.state.revision || 0) + 1
    this.state.lastChangeAt = at
  }

  async writeProjectIndex() {
    const projects = await this.listProjects()
    const lines = ['# 项目索引', '', '> 由知识库插件根据「设为最新交付」维护；可直接查看，不需要手改此表。', '', '| 项目 | 分类 | 负责人 | 下一步 | 最新交付 |', '|---|---|---|---|---|']
    for (const p of projects) {
      const delivery = p.delivery && p.delivery.exists ? `[${escapeTableCell(p.delivery.name)}](../../${encodeLinkPath(p.delivery.rel)})` : '未指定'
      const row = `| [${escapeTableCell(p.name)}](../../${encodeLinkPath(p.rel)}/00-项目说明/README.md) | ${escapeTableCell(p.category)} | ${escapeTableCell(p.owner || '待补充')} | ${escapeTableCell(p.next || '待补充')} | ${delivery} |`
      lines.push(row)
    }
    lines.push('')
    const target = join(this.root, PROJECT_INDEX_REL.replace(/\//g, sep))
    await mkdir(dirname(target), { recursive: true })
    await atomicWrite(target, lines.join('\n'))
  }

  /* -------------------------------- search ------------------------------- */

  async search(input = {}) {
    const { query, limit = 30, includeArchive = false } = input ?? {}
    await this.load()
    const q = String(query ?? '').trim().toLowerCase()
    if (!q) return []
    // Space-separated keywords are AND-matched across name and content; a
    // single phrase (including Chinese sentences with no spaces) keeps the
    // original contiguous substring behavior.
    const terms = Array.from(new Set(q.split(/\s+/).filter(Boolean)))
    const results = []
    for (const [rel, doc] of Object.entries(this.state.docs || {})) {
      if (doc.kind !== 'document') continue
      if (!includeArchive && rel.startsWith(`${ARCHIVE_DIR}/`)) continue
      let text
      try { text = await readFile(join(this.root, rel), 'utf8') } catch { continue }
      const title = rel.split('/').pop().replace(/\.[^.]+$/, '')
      const titleLower = `${title}\n${rel}`.toLowerCase()
      const bodyLower = text.toLowerCase()
      let titleHits = 0
      let contentHits = 0
      let firstIndex = -1
      for (const term of terms) {
        if (titleLower.includes(term)) titleHits += 1
        const at = bodyLower.indexOf(term)
        if (at >= 0) {
          contentHits += 1
          if (firstIndex < 0) firstIndex = at
        }
      }
      // Every term must appear somewhere in the title/path or content.
      if (titleHits + contentHits < terms.length) continue
      const nameHit = titleHits > 0
      const index = firstIndex
      const contentSnippet = index >= 0
        ? text.slice(Math.max(0, index - 50), index + 110).replace(/\s+/g, ' ').trim()
        : text.slice(0, 120).replace(/\s+/g, ' ').trim()
      const excerpt = index >= 0 ? contentSnippet : `${rel} · ${contentSnippet}`.trim()
      results.push({
        rel,
        title,
        excerpt,
        matchedIn: contentHits > 0 ? 'content' : 'name',
        updatedAt: doc.updatedAt || this.lastScanAt || nowIso(),
        score: titleHits * 10 + contentHits,
      })
      if (results.length >= 200) break
    }
    results.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel))
    const numericLimit = Number(limit)
    const take = Math.min(Math.max(Number.isFinite(numericLimit) ? Math.floor(numericLimit) : 30, 1), 100)
    return results.slice(0, take)
  }

  /* --------------------------------- inbox ------------------------------- */

  async offerInbox(input = {}) {
    const { dedupeKey, title, content, source } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      await this.assertWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      if (typeof dedupeKey !== 'string' && typeof dedupeKey !== 'number') throw new KnowledgeError(400, 'DEDUPE_KEY_REQUIRED', '缺少去重键')
      const key = String(dedupeKey).trim().slice(0, 200)
      if (!key) throw new KnowledgeError(400, 'DEDUPE_KEY_REQUIRED', '缺少去重键')
      if (RESERVED_OBJECT_KEYS.has(key)) throw new KnowledgeError(400, 'INVALID_DEDUPE_KEY', '去重键无效')
      if (own(this.state.offers, key) && this.state.offers[key] && this.state.offers[key].rel) {
        return { duplicate: true, rel: this.state.offers[key].rel, at: this.state.offers[key].at, revision: this.state.revision }
      }
      const stamp = nowIso().replace(/[:.]/g, '-')
      const rawTitle = oneLine(title || '会话摘录', 80).replace(/[\\/:*?"<>|]/g, ' ').trim()
      const cleanTitle = safeName(rawTitle.slice(0, 60)) || '会话摘录'
      let rel = `03-收集箱/03-聊天记录/${stamp}-${cleanTitle}.md`
      if (!rel.startsWith('03-收集箱/')) throw new KnowledgeError(400, 'INVALID_PATH', '收件目录无效')
      const sourceLine = oneLine(JSON.stringify(source ?? {}), 2000)
      const body = typeof content === 'string' ? content : (content === undefined || content === null ? '（未附正文，仅登记来源）' : String(content))
      const lines = ['---', `title: ${cleanTitle}`, `captured_at: ${nowIso()}`, `source: ${sourceLine}`, 'status: pending', '---', '', `# ${cleanTitle}`, '', body, '']
      const abs = resolve(this.root, rel)
      await mkdir(dirname(abs), { recursive: true })
      try {
        await writeFile(abs, lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
      } catch (error) {
        if (error?.code === 'EEXIST') {
          rel = `03-收集箱/03-聊天记录/${stamp}-${cleanTitle}-${sha256(key).slice(0, 6)}.md`
          await writeFile(resolve(this.root, rel), lines.join('\n'), { encoding: 'utf8', flag: 'wx' })
        } else throw error
      }
      this.state.offers[key] = { rel, at: nowIso() }
      await this._reconcile('inbox')
      return { duplicate: false, rel, revision: this.state.revision }
    })
  }

  /* ---------------------- M2 authorized collection ---------------------- */

  /**
   * Write one pending chat excerpt into `03-收集箱/03-聊天记录/`.
   * The caller (bridge) has already validated and normalized the input; this
   * method owns serialization, lock checks, idempotent dedupe through
   * `state.offers`, no-overwrite writes, persistence and index refresh.
   */
  async offerCollectionPending(input = {}) {
    const { dedupeKey, turnKey, sessionId, title, content, sources, reason, at } = input ?? {}
    return this.serialize(async () => {
      await this.load()
      if (this.disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库实例已停用')
      if (!existsSync(this.root)) {
        this.missingRoot = true
        throw new KnowledgeError(409, 'ROOT_MISSING', '知识库根目录当前不可用')
      }
      this.missingRoot = false
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      await this.assertWritable()
      if (!isPlainObject(this.state.offers)) this.state.offers = {}
      if (own(this.state.offers, dedupeKey) && isPlainObject(this.state.offers[dedupeKey]) && typeof this.state.offers[dedupeKey].rel === 'string') {
        const existing = this.state.offers[dedupeKey]
        return {
          duplicate: true,
          rel: existing.rel,
          at: existing.at ?? null,
          revision: this.state.revision || 0,
          status: 'pending',
        }
      }
      const cleanTitle = safeName(String(title ?? '').slice(0, BRIDGE_MAX_COLLECTION_TITLE)) || '会话摘记'
      const capturedAt = typeof at === 'string' && at ? at : nowIso()
      const stamp = capturedAt.replace(/[:.]/g, '-')
      const keyHash = sha256(String(dedupeKey))
      const sourceList = Array.isArray(sources) ? sources : []
      const lines = [
        '---',
        `title: ${cleanTitle}`,
        'status: pending',
        `captured_at: ${capturedAt}`,
        'source: memory-collection',
        `turn_key: ${JSON.stringify(String(turnKey))}`,
        `session_id: ${JSON.stringify(String(sessionId))}`,
        ...(reason ? [`reason: ${JSON.stringify(String(reason))}`] : []),
        `sources: ${JSON.stringify(sourceList)}`,
        '---',
        '',
        `# ${cleanTitle}`,
        '',
        '> 待确认的会话摘记：确认前不作为正式知识提供。',
        '',
        String(content ?? ''),
        '',
      ]
      const body = lines.join('\n')
      let rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}.md`
      let written = false
      let lastError = null
      for (let attempt = 0; attempt < 5 && !written; attempt += 1) {
        if (attempt === 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}.md`
        else if (attempt > 1) rel = `${KNOWLEDGE_COLLECTION_DIR}/${stamp}-${cleanTitle}-${keyHash.slice(0, 6)}-${attempt}.md`
        const abs = resolve(this.root, rel)
        if (!isWithin(this.root, abs) || !rel.startsWith(KNOWLEDGE_INBOX_PREFIX)) {
          throw new KnowledgeError(400, 'INVALID_PATH', '收件目录无效')
        }
        await mkdir(dirname(abs), { recursive: true })
        try {
          await writeFile(abs, body, { encoding: 'utf8', flag: 'wx' })
          written = true
        } catch (error) {
          lastError = error
          if (error?.code !== 'EEXIST') break
        }
      }
      if (!written) {
        if (lastError?.code === 'EEXIST') throw new KnowledgeError(409, 'OFFER_COLLISION', '归集文件已存在，未覆盖已有文件')
        throw new KnowledgeError(500, 'OFFER_FAILED', '归集写入失败，请稍后重试')
      }
      this.state.offers[dedupeKey] = {
        rel,
        at: capturedAt,
        status: 'pending',
        title: cleanTitle,
        sessionId: String(sessionId),
        turnKey: String(turnKey),
        sources: sourceList,
        ...(reason ? { reason: String(reason) } : {}),
      }
      await this.persist()
      await this._reconcile('inbox-offer')
      return { duplicate: false, rel, at: capturedAt, revision: this.state.revision, status: 'pending' }
    })
  }

  /* -------------------------------- skills ------------------------------- */

  async skills() {
    await this.load()
    return Object.values(this.state.skills || {}).map((record) => ({
      rel: record.rel,
      name: record.name,
      displayName: typeof record.displayName === 'string' && record.displayName.trim() ? record.displayName : (record.name || null),
      category: typeof record.category === 'string' && record.category.trim() ? record.category : null,
      input: typeof record.input === 'string' && record.input.trim() ? record.input : null,
      output: typeof record.output === 'string' && record.output.trim() ? record.output : null,
      example: typeof record.example === 'string' && record.example.trim() ? record.example : null,
      description: record.description,
      version: record.version ?? null,
      revision: Number.isInteger(record.revision) ? record.revision : 0,
      hash: record.hash ?? null,
      valid: record.valid !== false,
      status: record.status || (record.valid === false ? 'invalid' : 'valid'),
      error: record.error ?? null,
      files: Array.isArray(record.files) ? [...record.files] : [],
      updatedAt: record.updatedAt ?? null,
      detectedAt: record.detectedAt ?? null,
      source: { kind: 'local', rel: record.rel },
      hostEffective: { status: 'unknown', version: null },
    })).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  }

  /* ---------------------------- session binding -------------------------- */

  normalizeSessionId(raw) {
    return normalizeSessionIdValue(raw)
  }

  async getBinding(rawSessionId) {
    const sessionId = this.normalizeSessionId(rawSessionId)
    await this.load()
    const stored = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null
    const binding = stored
      ? {
          sessionId,
          projectId: stored.projectId ?? null,
          pinned: Array.isArray(stored.pinned) ? [...stored.pinned] : [],
          updatedAt: stored.updatedAt ?? null,
        }
      : { sessionId, projectId: null, pinned: [], updatedAt: null }
    const project = binding.projectId ? await this.getProject(binding.projectId) : null
    return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision }
  }

  async setBinding(input = {}) {
    const sessionId = this.normalizeSessionId(input?.sessionId)
    return this.serialize(async () => {
      await this.load()
      await this.assertStateWritable()
      if (!this.state.initialized) throw new KnowledgeError(409, 'NOT_INITIALIZED', '知识库尚未初始化')
      if (input.expectedRevision !== undefined && input.expectedRevision !== null) {
        if (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 0) {
          throw new KnowledgeError(400, 'INVALID_REVISION', 'expectedRevision 必须是非负整数')
        }
        if (input.expectedRevision !== this.state.revision) {
          throw new KnowledgeError(409, 'REVISION_CONFLICT', '知识库修订已变化，请刷新后重试')
        }
      }
      const existing = own(this.state.sessionBindings, sessionId) ? this.state.sessionBindings[sessionId] : null
      let nextProjectId = existing?.projectId ?? null
      if (own(input, 'projectId') && input.projectId !== undefined) {
        if (input.projectId === null) nextProjectId = null
        else if (typeof input.projectId !== 'string' || !input.projectId.trim()) {
          throw new KnowledgeError(400, 'INVALID_PROJECT', 'projectId 无效')
        } else {
          const pid = input.projectId.trim()
          const project = own(this.state.projects, pid) ? this.state.projects[pid] : null
          if (!project || !existsSync(join(this.root, project.rel))) throw new KnowledgeError(404, 'PROJECT_NOT_FOUND', '项目不存在')
          nextProjectId = pid
        }
      }
      let nextPinned = existing && Array.isArray(existing.pinned) ? [...existing.pinned] : []
      if (own(input, 'pinned') && input.pinned !== undefined) {
        if (!Array.isArray(input.pinned)) throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 必须是字符串数组')
        const out = []
        const seen = new Set()
        for (const item of input.pinned) {
          if (typeof item !== 'string') throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 含有无效路径')
          let resolved
          try {
            resolved = await this.resolveSafe(item)
          } catch {
            throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 含有无效或越界的资源路径')
          }
          let st = null
          try { st = await stat(resolved.abs) } catch { st = null }
          if (!st || !st.isFile()) throw new KnowledgeError(400, 'INVALID_PINNED', 'pinned 只能包含库内存在的文件')
          if (!seen.has(resolved.rel)) {
            seen.add(resolved.rel)
            out.push(resolved.rel)
          }
        }
        nextPinned = out
      }
      const at = nowIso()
      const binding = { sessionId, projectId: nextProjectId, pinned: [...nextPinned], updatedAt: at }
      this.state.sessionBindings[sessionId] = binding
      this.bumpRevision(at)
      await this.persist()
      this.notifyWaiters()
      const project = nextProjectId ? await this.getProject(nextProjectId) : null
      return { binding: { ...binding, pinned: [...binding.pinned] }, project: project || null, revision: this.state.revision }
    })
  }

  /* --------------------------------- meta -------------------------------- */

  meta() {
    const forcedReadOnly = !!this.forcedReadOnly
    const mode = forcedReadOnly ? 'readonly' : 'readwrite'
    const readOnly = !!this.readOnly || forcedReadOnly
    const structure = this.state.structure === 'custom' ? 'custom' : 'standard'
    let permissionSummary = '可读写'
    if (this.missingRoot) permissionSummary = '目录不存在'
    else if (this.lockConflict) permissionSummary = '可读取，正被另一个实例使用'
    else if (forcedReadOnly) permissionSummary = '只读模式，文档不可修改'
    return {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: true,
      root: this.root,
      name: this.name,
      structure,
      mode,
      initialized: !!this.state.initialized,
      libraryId: this.state.libraryId,
      revision: this.state.revision,
      docsCount: Object.keys(this.state.docs || {}).length,
      skillsCount: Object.keys(this.state.skills || {}).length,
      projectsCount: existsSync(this.root)
        ? Object.values(this.state.projects || {}).filter((p) => p && typeof p.rel === 'string' && existsSync(join(this.root, p.rel))).length
        : Object.keys(this.state.projects || {}).length,
      lastScanAt: this.lastScanAt,
      lastScanError: this.lastScanError || null,
      lastChangeAt: this.state.lastChangeAt || null,
      watcher: this.watcherMode,
      missingRoot: !!this.missingRoot,
      readOnly,
      lockConflict: this.lockConflict || null,
      permissionSummary,
      hasLibraryState: existsSync(this.stateFile),
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS,
    }
  }

  /* -------------------------- changes & long-poll ------------------------ */

  changesSnapshot(since, { all = false } = {}) {
    const revision = this.state.revision || 0
    const list = Array.isArray(this.state.changes) ? this.state.changes : []
    const normalize = (c) => ({ revision: c.revision, type: c.type, rel: c.rel, at: c.at })
    let reset = false
    let changes = []
    if (all) {
      changes = list.map(normalize)
    } else if (typeof since !== 'number' || !Number.isFinite(since) || since < 0 || since > revision) {
      reset = true
    } else {
      const earliest = list.length > 0 ? Math.min(...list.map((c) => Number(c.revision) || 0)) : null
      if (earliest !== null && since < earliest && revision > since) reset = true
      if (!reset) changes = list.filter((c) => Number(c.revision) > since).map(normalize)
    }
    return {
      revision,
      libraryId: this.state.libraryId || null,
      reset,
      changes,
      lastScanAt: this.lastScanAt || null,
      initialized: !!this.state.initialized,
      missingRoot: !!this.missingRoot,
      watcher: this.watcherMode || 'off',
      lastChangeAt: this.state.lastChangeAt || null,
    }
  }

  waitForRevisionChange(since, waitMs, registerCancel) {
    return new Promise((resolveWait) => {
      if (this.disposed) { resolveWait({ disposed: true }); return }
      if (this.state.revision !== since) { resolveWait({ changed: true }); return }
      let settled = false
      let timer = null
      let offCancel = null
      const waiter = {
        since,
        finish: (result) => {
          if (settled) return
          settled = true
          if (timer) clearTimeout(timer)
          this.waiters.delete(waiter)
          try { if (typeof offCancel === 'function') offCancel() } catch { /* ignore */ }
          resolveWait(result)
        },
      }
      this.waiters.add(waiter)
      timer = setTimeout(() => waiter.finish({ timedOut: true }), Math.max(1, waitMs))
      timer.unref?.()
      if (typeof registerCancel === 'function') {
        offCancel = registerCancel(() => waiter.finish({ cancelled: true }))
      }
      if (this.state.revision !== since) waiter.finish({ changed: true })
    })
  }

  notifyWaiters() {
    for (const waiter of [...this.waiters]) {
      if (this.state.revision !== waiter.since) waiter.finish({ changed: true })
    }
  }

  /* ------------------------------- watcher ------------------------------- */

  startWatching() {
    if (this.disposed) return
    this.watching = true
    const configured = Number(this.env?.NO996_KNOWLEDGE_POLL_MS)
    const pollMs = Number.isFinite(configured) && configured > 0 ? Math.max(20, Math.floor(configured)) : DEFAULT_POLL_MS
    if (!this.pollTimer) {
      this.pollTimer = setInterval(() => { void this.reconcile('poll').catch(() => {}) }, pollMs)
      this.pollTimer.unref?.()
    }
    this.ensureFsWatch()
    if (!this.watchHandle) this.watcherMode = 'poll'
  }

  ensureFsWatch() {
    if (this.disposed) return
    if (!this.watching) return
    if (this.watchHandle) return
    if (!this.state.initialized || this.missingRoot || !existsSync(this.root)) {
      this.watcherMode = 'poll'
      return
    }
    try {
      const handle = watch(this.root, { recursive: true, persistent: false }, (_event, filename) => {
        if (filename) {
          const parts = String(filename).split(/[\\/]/)
          if (parts.some((p) => SKIP_DIRS_LOWER.has(p.toLowerCase()) || p.toLowerCase().endsWith('.tmp'))) return
        }
        this.scheduleReconcile('watch')
      })
      handle.on('error', () => {
        if (this.watchHandle === handle) {
          this.watchHandle = null
          try { handle.close() } catch { /* ignore */ }
        }
        if (this.watching && !this.disposed) this.watcherMode = 'poll'
      })
      handle.on('close', () => {
        if (this.watchHandle === handle) this.watchHandle = null
        if (this.watching && !this.disposed && this.watcherMode === 'fs.watch') this.watcherMode = 'poll'
      })
      this.watchHandle = handle
      this.watcherMode = 'fs.watch'
    } catch {
      this.watchHandle = null
      this.watcherMode = 'poll'
    }
  }

  stopFsWatch() {
    if (this.watchHandle) {
      const handle = this.watchHandle
      this.watchHandle = null
      try { handle.close() } catch { /* ignore */ }
    }
    if (this.watcherMode === 'fs.watch') this.watcherMode = this.watching && !this.disposed ? 'poll' : 'off'
  }

  scheduleReconcile(reason) {
    if (this.disposed) return
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null
      void this.reconcile(reason).catch(() => {})
    }, DEBOUNCE_MS)
    this.debounceTimer.unref?.()
  }

  stopWatching() {
    this.watching = false
    if (this.watchHandle) {
      const handle = this.watchHandle
      this.watchHandle = null
      try { handle.close() } catch { /* ignore */ }
    }
    if (this.pollTimer) clearInterval(this.pollTimer)
    this.pollTimer = null
    if (this.debounceTimer) clearTimeout(this.debounceTimer)
    this.debounceTimer = null
    this.watcherMode = 'off'
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.stopWatching()
    this.releaseLockSync()
    for (const waiter of [...this.waiters]) waiter.finish({ disposed: true })
    this.waiters.clear()
  }
}

export const Library = KnowledgeLibrary
