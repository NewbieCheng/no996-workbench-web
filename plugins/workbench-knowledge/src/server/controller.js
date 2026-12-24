/**
 * No996 Workbench Knowledge — Host controller.
 *
 * Owns the library registry, live instances, rebind tokens, session selection,
 * bootstrap jobs, long-poll waiters and the HTTP handler. Pure configuration,
 * path policy, error mapping, library scanning and the document CRUD routes
 * live in sibling modules of `src/server/`.
 */
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { lstat, mkdir, readdir, stat } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { DATA_ROOT_ENV, MAX_BOOTSTRAP_JOBS, PLUGIN_ID, PLUGIN_VERSION, PROJECT_SUBDIRS, TOP_DIRS } from './config.js'
import { KnowledgeError, rootMessage, sendError, sendJson, sendRouteError } from './errors.js'
import { normalizeSubdirRequests, resolveConfiguredRoot, settingsDir, validateRoot } from './root-policy.js'
import { ensureRecordForRoot, loadRegistryFile, makeRecordFor, persistRegistryFile } from './registry.js'
import { copyImportDirectory, inspectDirectory, probeWritableDir } from './inspect.js'
import { KnowledgeLibrary } from './library.js'
import { createKnowledgeBridge } from './bridge.js'
import { authorizePeer, handleLibraryRoute, parseApiPath, parseChangesQuery, readJsonRequestBody, unconfiguredChanges } from './routes.js'
import { atomicWrite, envValue, isPlainObject, isTextPath, libraryIdFor, normalizeSessionIdValue, nowIso, own, readSettings, samePath, sleep } from './util.js'

export function createKnowledgeController({ config = {}, env = process.env, admit, settingsFile: explicitSettingsFile = null, watchEnabled = true, libraryRoute = handleLibraryRoute }) {
  const settingsDirPath = explicitSettingsFile ? dirname(resolve(explicitSettingsFile)) : settingsDir(env)
  const settingsFile = explicitSettingsFile || join(settingsDirPath, 'no996-workbench-knowledge.json')
  const registryFile = join(settingsDirPath, 'libraries.json')
  let library = null
  let activeRoot = null
  let activeSource = null
  let activeError = null
  let bindingToken = 0
  let disposed = false
  let lastRebind = null
  let registry = null
  let registryLoaded = false
  const instances = new Map()
  const jobs = new Map()
  const indexingIds = new Set()

  function rootLocked() {
    return Boolean((typeof config?.dataRoot === 'string' && config.dataRoot.trim()) || envValue(env, DATA_ROOT_ENV))
  }

  function knownLockInstanceIds() {
    const ids = new Set()
    for (const entry of instances.values()) {
      if (entry?.lib?.instanceId) ids.add(entry.lib.instanceId)
    }
    return ids
  }

  function computeSource(root) {
    if (typeof config?.dataRoot === 'string' && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env)
      if (cfg.ok && samePath(cfg.root, root)) return 'config'
    }
    const envRaw = envValue(env, DATA_ROOT_ENV)
    if (envRaw) {
      const ev = validateRoot(envRaw, env)
      if (ev.ok && samePath(ev.root, root)) return `env:${DATA_ROOT_ENV}`
    }
    return 'settings'
  }

  function rootSourceFor(recordRoot, resolution, persisted) {
    if (typeof config?.dataRoot === 'string' && config.dataRoot.trim()) {
      const cfg = validateRoot(config.dataRoot, env)
      if (cfg.ok && samePath(cfg.root, recordRoot)) return 'config'
    }
    const envRaw = envValue(env, DATA_ROOT_ENV)
    if (envRaw) {
      const ev = validateRoot(envRaw, env)
      if (ev.ok && samePath(ev.root, recordRoot)) return `env:${DATA_ROOT_ENV}`
    }
    if (typeof persisted?.dataRoot === 'string' && persisted.dataRoot.trim()) {
      const pv = validateRoot(persisted.dataRoot, env)
      if (pv.ok && samePath(pv.root, recordRoot)) return 'settings'
    }
    if (resolution?.ok && resolution.root && samePath(resolution.root, recordRoot)) return resolution.source
    return 'settings'
  }

  async function ensureRegistryLoaded() {
    if (registryLoaded && registry) return registry
    registry = await loadRegistryFile(registryFile)
    registryLoaded = true
    return registry
  }

  async function persistRegistry() {
    return persistRegistryFile(registry, registryFile)
  }

  function disposeEntry(entry) {
    if (!entry) return
    try { entry.lib?.dispose() } catch { /* ignore */ }
    if (instances.get(entry.record.id) === entry) instances.delete(entry.record.id)
  }

  async function ensureInstance(record) {
    const existing = instances.get(record.id)
    const desiredExternal = record.mode === 'readonly'
    if (existing && existing.lib && !existing.lib.disposed && samePath(existing.record.root, record.root) && existing.external === desiredExternal) {
      existing.record = { ...record }
      existing.lib.name = record.name
      await existing.ready
      return existing
    }
    if (existing) disposeEntry(existing)
    const external = desiredExternal
    const stateDir = external ? join(settingsDirPath, 'library-state', record.id) : undefined
    const lib = new KnowledgeLibrary(record.root, env, {
      name: record.name,
      stateDir,
      readonly: external,
      onDocsChanged: (event) => bridge._emitFromLibrary(lib, event),
    })
    const entry = { record: { ...record }, lib, mode: record.mode, external, root: record.root, watching: false, ready: null }
    instances.set(record.id, entry)
    entry.ready = (async () => {
      try { await lib.load() } catch { /* load tolerates missing state */ }
      if (disposed || lib.disposed) return
      if (lib.state.initialized) {
        try { await lib.reconcile('startup') } catch { /* reconcile keeps old state */ }
      }
      if (disposed || lib.disposed) return
      if (watchEnabled && !entry.watching) {
        entry.watching = true
        try { lib.startWatching() } catch { /* polling fallback */ }
      }
    })()
    await entry.ready
    return entry
  }

  async function loadAllInstances() {
    await ensureRegistryLoaded()
    for (const record of [...registry.libraries]) {
      try { await ensureInstance(record) } catch { /* keep listing */ }
    }
  }

  function recordStatus(record) {
    const entry = instances.get(record.id)
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null)
    const meta = lib ? lib.meta() : null
    return {
      initialized: Boolean(lib?.state?.initialized),
      docsCount: lib ? Object.keys(lib.state.docs || {}).length : 0,
      readOnly: Boolean(meta?.readOnly),
      missingRoot: lib ? Boolean(lib.missingRoot) : true,
      lastScanError: lib?.lastScanError || null,
      indexing: indexingIds.has(record.id),
    }
  }

  function recordPublic(record) {
    return {
      id: record.id,
      name: record.name,
      root: record.root,
      mode: record.mode,
      structure: record.structure,
      active: registry?.activeId === record.id,
      status: recordStatus(record),
    }
  }

  // A launcher-suggested default root (resolution.source === 'workbench') is
  // only a proposal; it must not appear as a usable library until the user
  // actually initializes or connects it.
  function isVisibleRecord(record) {
    if (!record) return false
    if (!record.suggested) return true
    return Boolean(instances.get(record.id)?.lib?.state?.initialized)
  }

  function visibleRecords() {
    if (!registry || !Array.isArray(registry.libraries)) return []
    return registry.libraries.filter(isVisibleRecord)
  }

  async function listLibrariesInternal() {
    await loadAllInstances()
    return visibleRecords().map(recordPublic)
  }

  function defaultSelection() {
    const activeId = registry?.activeId || null
    if (!activeId) return { libraryId: null, enabled: false }
    const record = visibleRecords().find((entry) => entry.id === activeId)
    if (!record) return { libraryId: activeId, enabled: false }
    const entry = instances.get(activeId)
    const lib = entry?.lib || (library && samePath(library.root, record.root) ? library : null)
    return { libraryId: activeId, enabled: Boolean(lib?.state?.initialized) }
  }

  function getSelectionSync(sessionId) {
    const stored = registry?.sessions && own(registry.sessions, sessionId) ? registry.sessions[sessionId] : null
    if (stored) {
      let libraryId = stored.libraryId ?? null
      if (libraryId && !visibleRecords().some((entry) => entry.id === libraryId)) libraryId = null
      let enabled = stored.enabled !== false
      if (!libraryId && enabled) {
        const fallback = defaultSelection()
        libraryId = fallback.libraryId
        if (!libraryId) enabled = false
      }
      return { libraryId, enabled }
    }
    return defaultSelection()
  }

  async function selectionView(sessionId) {
    await loadAllInstances()
    const selection = getSelectionSync(sessionId)
    const records = visibleRecords()
    const record = selection.libraryId ? records.find((entry) => entry.id === selection.libraryId) : null
    const libraries = records.map(recordPublic)
    let libraryView = null
    if (record) {
      const pub = recordPublic(record)
      libraryView = { id: pub.id, name: pub.name, root: pub.root, mode: pub.mode, structure: pub.structure, status: pub.status }
    }
    return { sessionId, enabled: selection.enabled, libraryId: selection.libraryId, library: libraryView, libraries }
  }

  async function resolveSessionLibrary(sessionId) {
    await ensureRegistryLoaded()
    const selection = getSelectionSync(sessionId)
    let record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null
    if (!record && registry.activeId) record = visibleRecords().find((entry) => entry.id === registry.activeId) || null
    let lib = null
    if (record) {
      try { lib = (await ensureInstance(record)).lib } catch { lib = null }
    }
    if (!lib) lib = library
    return { selection, record, lib }
  }

  const bridge = createKnowledgeBridge(() => library, {
    isDisposed: () => disposed,
    rootReason: () => activeError || 'DATA_ROOT_UNCONFIGURED',
    resolveSession: async (sessionId, libraryIdOverride) => {
      if (disposed) return { reason: 'LIBRARY_DISPOSED' }
      await ensureRegistryLoaded()
      const selection = getSelectionSync(sessionId)
      if (!selection.enabled) return { disabled: true, reason: 'SESSION_DISABLED' }
      const targetId = libraryIdOverride || selection.libraryId || registry.activeId || null
      const record = targetId ? visibleRecords().find((entry) => entry.id === targetId) : null
      if (!record) return { reason: libraryIdOverride ? 'LIBRARY_UNAVAILABLE' : (activeError || 'LIBRARY_UNAVAILABLE') }
      try {
        const entry = await ensureInstance(record)
        return { lib: entry.lib, libraryName: entry.record.name || entry.lib.name }
      } catch {
        return { reason: 'LIBRARY_UNAVAILABLE' }
      }
    },
    resolveLibraryById: async (libraryId) => {
      if (disposed) return null
      await ensureRegistryLoaded()
      const record = visibleRecords().find((entry) => entry.id === libraryId)
      if (!record) return null
      try { return (await ensureInstance(record)).lib } catch { return null }
    },
    getSessionSelection: async (sessionId) => {
      if (disposed) return { enabled: false, libraryId: null, libraryName: null, reason: 'LIBRARY_DISPOSED' }
      await ensureRegistryLoaded()
      const selection = getSelectionSync(sessionId)
      const record = selection.libraryId ? visibleRecords().find((entry) => entry.id === selection.libraryId) : null
      if (selection.enabled && record) {
        try {
          const entry = await ensureInstance(record)
          return { ...selection, lib: entry.lib, libraryName: entry.record.name || entry.lib.name }
        } catch { /* fall through */ }
      }
      return { ...selection, libraryName: record?.name ?? null }
    },
  })

  async function rebindInternal() {
    const my = ++bindingToken
    let persisted = {}
    if (!rootLocked()) {
      persisted = await readSettings(settingsFile)
      if (my !== bindingToken) return
    }
    await ensureRegistryLoaded()
    if (my !== bindingToken) return
    const resolution = resolveConfiguredRoot(config, env, persisted)
    let activeRecord = null
    let source = resolution.ok ? resolution.source : null
    let errorCode = resolution.ok ? null : resolution.code
    let persistNeeded = false
    if (rootLocked()) {
      if (resolution.ok) {
        const id = libraryIdFor(resolution.root)
        activeRecord = registry.libraries.find((entry) => entry.id === id) || null
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root)
          registry.libraries.push(activeRecord)
          persistNeeded = true
        }
        if (registry.activeId !== id) {
          registry.activeId = id
          persistNeeded = true
        }
        source = resolution.source
      } else {
        activeRecord = null
        errorCode = resolution.code
      }
    } else {
      const existingActive = registry.activeId ? registry.libraries.find((entry) => entry.id === registry.activeId) : null
      if (existingActive) {
        activeRecord = existingActive
        source = rootSourceFor(activeRecord.root, resolution, persisted)
      } else if (resolution.ok) {
        const id = libraryIdFor(resolution.root)
        activeRecord = registry.libraries.find((entry) => entry.id === id) || null
        if (!activeRecord) {
          activeRecord = makeRecordFor(resolution.root)
          if (resolution.source === 'workbench') activeRecord.suggested = true
          registry.libraries.push(activeRecord)
        }
        registry.activeId = id
        if (resolution.source !== 'workbench') persistNeeded = true
        source = resolution.source
      }
    }
    if (persistNeeded) await persistRegistry().catch(() => {})
    if (my !== bindingToken) return
    if (!activeRecord) {
      activeRoot = null
      activeSource = null
      activeError = errorCode || 'DATA_ROOT_UNCONFIGURED'
      library = null
      if (disposed) return
      bridge._notifyControllerEvent({ type: 'library-rebound', libraryId: null, revision: 0, reason: activeError, at: nowIso() })
      return
    }
    let entry = null
    try { entry = await ensureInstance(activeRecord) } catch { entry = null }
    if (my !== bindingToken || disposed) return
    if (!entry) {
      activeRoot = activeRecord.root
      activeSource = source || 'settings'
      activeError = 'LIBRARY_UNAVAILABLE'
      library = null
      return
    }
    activeRoot = activeRecord.root
    activeSource = source || 'settings'
    activeError = null
    library = entry.lib
    bridge._notifyControllerEvent({
      type: 'library-rebound',
      libraryId: library.state.libraryId || activeRecord.id,
      revision: Number.isInteger(library.state.revision) ? library.state.revision : 0,
      reason: 'bound',
      at: nowIso(),
    })
  }

  function rebind() {
    const run = rebindInternal()
    lastRebind = run
    run.catch(() => {}).finally(() => { if (lastRebind === run) lastRebind = null })
    return run
  }

  function publicMeta() {
    const settingsEditable = !rootLocked()
    const base = {
      plugin: { id: PLUGIN_ID, version: PLUGIN_VERSION, name: PLUGIN_ID },
      configured: false,
      root: null,
      rootSource: activeSource || null,
      rootError: activeError || 'DATA_ROOT_UNCONFIGURED',
      settingsEditable,
      initialized: false,
      libraryId: null,
      name: null,
      structure: null,
      mode: 'readwrite',
      revision: 0,
      docsCount: 0,
      skillsCount: 0,
      projectsCount: 0,
      lastScanAt: null,
      lastScanError: null,
      lastChangeAt: null,
      watcher: 'off',
      missingRoot: false,
      readOnly: false,
      lockConflict: null,
      permissionSummary: '尚未配置知识库目录',
      hasLibraryState: false,
      template: TOP_DIRS,
      projectSubdirs: PROJECT_SUBDIRS,
    }
    if (!activeRoot) return base
    if (!library) return { ...base, root: activeRoot }
    return { ...library.meta(), rootSource: activeSource, rootError: null, settingsEditable }
  }

  function trimJobs() {
    while (jobs.size > MAX_BOOTSTRAP_JOBS) {
      let victim = null
      for (const [key, job] of jobs) {
        if (job.state !== 'running') { victim = key; break }
      }
      if (!victim) victim = jobs.keys().next().value
      if (victim === undefined) break
      jobs.delete(victim)
    }
  }

  function publicJob(job) {
    return {
      id: job.id,
      state: job.state,
      stage: job.stage,
      label: job.label,
      processed: job.processed,
      total: job.total,
      logs: job.logs.map((entry) => ({ ...entry })),
      error: job.error ? { ...job.error } : null,
      result: job.result,
    }
  }

  function jobLog(job, stage, message, level = 'info') {
    job.logs.push({ at: nowIso(), stage, message, level })
    if (job.logs.length > 400) job.logs.splice(0, job.logs.length - 400)
  }

  function jobStage(job, stage, label) {
    job.stage = stage
    job.label = label
  }

  async function countIndexableFiles(lib) {
    const collected = { dirs: [], files: [] }
    try { await lib.walk(lib.root, '', collected) } catch { return 0 }
    return collected.files.filter((file) => isTextPath(file.rel)).length
  }

  function isRetryableError(error) {
    if (error instanceof KnowledgeError) return false
    const code = error?.code
    if (['EACCES', 'EPERM', 'ENOENT', 'ENOTDIR', 'EISDIR', 'EEXIST', 'EROFS'].includes(code)) return false
    return true
  }

  function startBootstrapJob(body) {
    const validation = validateRoot(body.dataRoot, env)
    if (!validation.ok) throw new KnowledgeError(400, validation.code, rootMessage(validation.code))
    const root = validation.root
    if (rootLocked() && (!activeRoot || !samePath(root, activeRoot))) {
      throw new KnowledgeError(403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能更改')
    }
    const mode = body.mode === undefined || body.mode === null || body.mode === '' ? 'standard' : body.mode
    if (mode !== 'standard' && mode !== 'index') throw new KnowledgeError(400, 'INVALID_MODE', 'mode 只能是 standard 或 index')
    if (body.readOnly !== undefined && typeof body.readOnly !== 'boolean') throw new KnowledgeError(400, 'INVALID_INPUT', 'readOnly 必须是布尔值')
    if (body.includeExamples !== undefined && typeof body.includeExamples !== 'boolean') throw new KnowledgeError(400, 'INVALID_INPUT', 'includeExamples 必须是布尔值')
    const subdirs = normalizeSubdirRequests(body.subdirs)
    const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true
    const job = {
      id: `job_${randomUUID()}`,
      state: 'running',
      stage: 'permission',
      label: '检查目录权限',
      processed: 0,
      total: 0,
      logs: [],
      error: null,
      result: null,
      _root: root,
      _mode: mode,
      _subdirs: subdirs,
      _includeTemplates: includeTemplates,
      _readOnly: body.readOnly === true,
      _includeExamples: body.includeExamples === true,
      _createdAt: Date.now(),
    }
    jobs.set(job.id, job)
    trimJobs()
    void runBootstrapJob(job)
    return job.id
  }

  async function runBootstrapJob(job) {
    const root = job._root
    const libraryId = libraryIdFor(root)
    let createdEntry = null
    let replacedEntry = null
    let existingEntry = null
    let lib = null
    const rollback = async () => {
      if (createdEntry) {
        try { createdEntry.lib.dispose() } catch { /* ignore */ }
        if (instances.get(libraryId) === createdEntry) instances.delete(libraryId)
      }
      if (replacedEntry) {
        try {
          const restored = await ensureInstance(replacedEntry.record)
          if (registry && registry.activeId === replacedEntry.record.id) {
            library = restored.lib
            activeRoot = replacedEntry.record.root
            activeError = null
          }
        } catch { /* old library remains on disk */ }
      } else if (existingEntry && !existingEntry.lib.disposed && instances.get(libraryId) === existingEntry) {
        // Reused the existing instance; keep it active and usable.
        if (registry && registry.activeId === libraryId) {
          library = existingEntry.lib
          activeRoot = existingEntry.record.root
          activeError = null
        }
      }
    }
    try {
      jobStage(job, 'permission', '检查目录权限')
      jobLog(job, 'permission', '正在检查目标目录权限')
      const rootStat = await stat(root).catch(() => null)
      if (rootStat && !rootStat.isDirectory()) throw new KnowledgeError(409, 'BOOTSTRAP_CONFLICT', '目标路径已存在但不是文件夹')
      const rootExists = Boolean(rootStat)
      if (job._readOnly && !rootExists) throw new KnowledgeError(409, 'ROOT_MISSING', '只读模式需要已存在的知识库目录')
      const writable = probeWritableDir(root)
      const effectiveReadOnly = job._readOnly === true || !writable
      if (!writable && !job._readOnly) jobLog(job, 'permission', '目录不可写，将以只读模式建立外部索引', 'warn')
      else if (job._readOnly) jobLog(job, 'permission', '按请求使用只读模式', 'info')
      else jobLog(job, 'permission', '目录可读写')

      // Example seeding is gated on a genuinely new library: no prior
      // registration or live initialized/locked instance, and the target is
      // missing or truly empty. Connecting an existing folder never seeds.
      let examplesEligible = false
      if (job._includeExamples === true) {
        let rootEmpty = false
        if (rootExists && rootStat?.isDirectory()) {
          try { rootEmpty = (await readdir(root)).length === 0 } catch { rootEmpty = false }
        }
        await ensureRegistryLoaded()
        // A registry shell record alone (created by rebind for a configured
        // root that was never initialized) does not block seeding; the
        // missing/truly-empty target plus initialized/locked checks do.
        const priorEntry = instances.get(libraryId) || null
        const priorBlocks = Boolean(
          priorEntry?.lib?.state?.initialized
          || priorEntry?.lib?.lockConflict
          || Object.keys(priorEntry?.lib?.state?.projects || {}).length > 0
          || Object.keys(priorEntry?.lib?.state?.docs || {}).length > 1
        )
        examplesEligible = job._mode === 'standard' && !effectiveReadOnly && !priorBlocks && (!rootExists || rootEmpty)
        if (!examplesEligible) jobLog(job, 'permission', '未创建示例内容：这不是新建的空知识库', 'warn')
      }

      jobStage(job, 'config', '准备知识库配置')
      jobLog(job, 'config', '正在准备知识库状态与配置')
      if (!rootExists) {
        try {
          await mkdir(root, { recursive: true })
        } catch {
          throw new KnowledgeError(403, 'PERMISSION_DENIED', '无法创建知识库目录')
        }
      }
      await ensureRegistryLoaded()
      const existingRecord = registry.libraries.find((entry) => entry.id === libraryId) || null
      const recordName = existingRecord?.name || basename(root) || '知识库'
      const desiredMode = effectiveReadOnly ? 'readonly' : 'readwrite'
      existingEntry = instances.get(libraryId) || null
      if (existingEntry && !existingEntry.lib.disposed && samePath(existingEntry.record.root, root) && existingEntry.external === effectiveReadOnly) {
        lib = existingEntry.lib
      } else {
        if (existingEntry) {
          replacedEntry = existingEntry
          try { existingEntry.lib.dispose() } catch { /* ignore */ }
          instances.delete(libraryId)
        }
        const stateDir = effectiveReadOnly ? join(settingsDirPath, 'library-state', libraryId) : undefined
        const createdLib = new KnowledgeLibrary(root, env, {
          name: recordName,
          stateDir,
          readonly: effectiveReadOnly,
          onDocsChanged: (event) => bridge._emitFromLibrary(createdLib, event),
        })
        lib = createdLib
        createdEntry = {
          record: existingRecord ? { ...existingRecord } : makeRecordFor(root, recordName),
          lib: createdLib,
          mode: desiredMode,
          external: effectiveReadOnly,
          root,
          watching: false,
          ready: Promise.resolve(),
        }
        instances.set(libraryId, createdEntry)
      }
      indexingIds.add(libraryId)
      let initTry = 0
      for (;;) {
        initTry += 1
        try {
          await lib.load()
          if (effectiveReadOnly || job._mode === 'index') await lib.initIndexOnly()
          else await lib.initLibrary({ includeTemplates: job._includeTemplates, fullSubdirs: job._includeTemplates, subdirs: job._subdirs })
          break
        } catch (error) {
          if (initTry < 2 && isRetryableError(error)) {
            jobLog(job, 'config', `初始化遇到临时错误，正在重试（${initTry}/2）`, 'warn')
            await sleep(120)
            continue
          }
          throw error
        }
      }
      if (effectiveReadOnly && job._mode === 'standard') {
        jobLog(job, 'config', '只读模式不创建 11 个目录，已按保留结构方式建立索引', 'warn')
      }
      jobLog(job, 'config', `知识库配置已准备（${effectiveReadOnly ? '只读外部状态' : job._mode === 'index' ? '保留目录结构' : '标准 11 目录'}）`)

      jobStage(job, 'index', '正在建立索引')
      jobLog(job, 'index', '开始扫描并索引文档')
      job.processed = 0
      job.total = await countIndexableFiles(lib)
      let reconcileTry = 0
      for (;;) {
        reconcileTry += 1
        try {
          await lib.reconcile('bootstrap-run', (processed, total) => {
            job.processed = processed
            if (Number.isFinite(total)) job.total = total
          })
          break
        } catch (error) {
          if (reconcileTry < 2 && isRetryableError(error)) {
            jobLog(job, 'index', `索引遇到临时错误，正在重试（${reconcileTry}/2）`, 'warn')
            await sleep(120)
            continue
          }
          throw error
        }
      }
      if (job.processed === 0 && job.total === 0) jobLog(job, 'index', '目录中没有可索引的文本文件')
      else jobLog(job, 'index', `已处理 ${job.processed}/${job.total} 个文本文件`)

      if (examplesEligible) {
        jobStage(job, 'index', '创建示例项目和资料')
        try {
          const seed = await lib.seedStarterExamples()
          if (seed.reason) jobLog(job, 'index', `示例内容未创建：${seed.reason}`, 'warn')
          for (const warning of seed.warnings || []) {
            jobLog(job, 'index', `示例内容 ${warning.key} 未创建：${warning.message}`, 'warn')
          }
          if (Array.isArray(seed.created) && seed.created.length > 0) {
            jobLog(job, 'index', `已创建 ${seed.created.length} 项示例内容`)
          }
          await lib.reconcile('bootstrap-examples')
        } catch (error) {
          jobLog(job, 'index', `示例内容创建失败，已建知识库保留：${error?.message || '未知错误'}`, 'warn')
        }
      }

      jobStage(job, 'verify', '校验索引结果')
      jobLog(job, 'verify', '正在校验索引结果')
      await lib.load()
      if (!lib.state.initialized) throw new KnowledgeError(500, 'VERIFY_FAILED', '知识库初始化校验失败')
      if (!existsSync(lib.stateFile)) throw new KnowledgeError(500, 'VERIFY_FAILED', '知识库状态文件缺失')
      const docsCount = Object.keys(lib.state.docs || {}).length
      jobLog(job, 'verify', `已索引 ${docsCount} 个文件，修订 ${lib.state.revision || 0}`)
      if (disposed) throw new KnowledgeError(503, 'LIBRARY_DISPOSED', '知识库服务已停用')

      const record = existingRecord || makeRecordFor(root, recordName)
      record.root = root
      record.name = record.name || recordName
      record.mode = desiredMode
      record.structure = lib.state.structure === 'custom' ? 'custom' : 'standard'
      if (record.suggested) delete record.suggested
      if (!existingRecord) registry.libraries.push(record)
      registry.activeId = record.id
      if (!rootLocked()) {
        try {
          await mkdir(dirname(settingsFile), { recursive: true })
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: root }, null, 2)}\n`)
        } catch {
          throw new KnowledgeError(500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED'))
        }
      }
      await persistRegistry()
      let entry = instances.get(record.id)
      if (!entry) {
        entry = { record: { ...record }, lib, mode: desiredMode, external: effectiveReadOnly, root, watching: false, ready: Promise.resolve() }
        instances.set(record.id, entry)
      } else {
        entry.record = { ...record }
        entry.mode = desiredMode
        entry.external = effectiveReadOnly
        entry.root = root
      }
      lib.name = record.name
      library = lib
      activeRoot = root
      activeSource = computeSource(root)
      activeError = null
      if (watchEnabled && !entry.watching) {
        entry.watching = true
        try { lib.startWatching() } catch { /* polling fallback */ }
      }
      bridge._notifyControllerEvent({
        type: 'library-rebound',
        libraryId: lib.state.libraryId || record.id,
        revision: Number.isInteger(lib.state.revision) ? lib.state.revision : 0,
        reason: 'bootstrap',
        at: nowIso(),
      })
      job.processed = job.total
      job.state = 'done'
      job.stage = 'done'
      job.label = '完成'
      job.result = publicMeta()
    } catch (error) {
      try { await rollback() } catch { /* ignore */ }
      job.state = 'error'
      job.stage = 'error'
      job.label = '失败'
      let code = 'BOOTSTRAP_FAILED'
      let message = '知识库初始化失败，请稍后重试'
      let action = 'retry'
      if (error instanceof KnowledgeError) {
        code = error.code
        message = error.message
        action = error.status === 403 ? 'chooseDirectory' : 'none'
      } else if (error?.code === 'EACCES' || error?.code === 'EPERM') {
        code = 'PERMISSION_DENIED'
        message = '没有权限访问目标目录'
        action = 'chooseDirectory'
      } else if (error?.code === 'ENOSPC') {
        code = 'NO_SPACE'
        message = '磁盘空间不足'
        action = 'retry'
      }
      job.error = { code, message, action }
      jobLog(job, 'error', `${code}: ${message}`, 'error')
    } finally {
      indexingIds.delete(libraryId)
    }
  }

  async function handler(request, response, peer) {
    try {
      const gate = await authorizePeer({ admit, peer, request })
      if (!gate.ok) { sendError(response, gate.status, gate.code, gate.message); return }
      if (lastRebind) await lastRebind.catch(() => {})
      const url = new URL(request.url ?? '/', 'http://dsh.invalid')
      const pathname = url.pathname
      let sub = parseApiPath(pathname)
      if (sub === null) { sendError(response, 404, 'NOT_FOUND', '接口不存在'); return }
      const method = String(request.method ?? 'GET').toUpperCase()
      let body = {}
      if (method !== 'GET' && method !== 'HEAD') {
        const parsed = await readJsonRequestBody(request)
        if (!parsed.ok) { sendError(response, parsed.status, parsed.code, parsed.message); return }
        body = parsed.body
      }
      if (sub === '' || sub === '/') sub = 'meta'

      if (sub === 'meta' && method === 'GET') { sendJson(response, 200, publicMeta()); return }

      if (sub === 'config' && method === 'POST') {
        if (rootLocked()) { sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能在面板中更改'); return }
        const validation = validateRoot(body.dataRoot, env)
        if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
        await ensureRegistryLoaded()
        const record = ensureRecordForRoot(registry, validation.root, { mode: 'readwrite' })
        registry.activeId = record.id
        try {
          await mkdir(settingsDir(env), { recursive: true })
          await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
        } catch {
          sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
        }
        await persistRegistry().catch(() => {})
        await rebind()
        sendJson(response, 200, publicMeta()); return
      }

      if (sub === 'bootstrap/inspect' && method === 'POST') {
        let candidate
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') candidate = validateRoot(body.dataRoot, env)
        else if (activeRoot) candidate = validateRoot(activeRoot, env)
        else candidate = { ok: false, code: activeError || 'DATA_ROOT_UNCONFIGURED' }
        if (!candidate.ok) { sendError(response, 400, candidate.code || 'DATA_ROOT_UNCONFIGURED', rootMessage(candidate.code)); return }
        const analysis = await inspectDirectory(candidate.root, env, { knownLockInstanceIds: knownLockInstanceIds() })
        sendJson(response, 200, analysis); return
      }

      if (sub === 'bootstrap/preview' && method === 'POST') {
        let candidate
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') candidate = validateRoot(body.dataRoot, env)
        else if (activeRoot) candidate = validateRoot(activeRoot, env)
        else candidate = { ok: false, code: activeError || 'DATA_ROOT_UNCONFIGURED' }
        if (!candidate.ok) { sendError(response, 400, candidate.code || 'DATA_ROOT_UNCONFIGURED', rootMessage(candidate.code)); return }
        const root = candidate.root
        const analysis = await inspectDirectory(root, env, { knownLockInstanceIds: knownLockInstanceIds() })
        let rootExists = false
        let rootIsDir = false
        let rootConflict = false
        try {
          const st = await stat(root)
          rootExists = true
          if (st.isDirectory()) rootIsDir = true
          else rootConflict = true
        } catch { /* root missing */ }
        const dirs = []
        for (const dir of TOP_DIRS) {
          let status = 'missing'
          if (rootExists) {
            if (!rootIsDir) status = 'conflict'
            else {
              try {
                const st = await lstat(join(root, dir.name))
                if (st.isSymbolicLink() || !st.isDirectory()) status = 'conflict'
                else status = 'existing'
              } catch { status = 'missing' }
            }
          }
          dirs.push({ name: dir.name, desc: dir.desc, status, children: [...dir.children] })
        }
        sendJson(response, 200, { ...analysis, root, rootExists, rootIsDir, rootConflict, dirs, template: TOP_DIRS }); return
      }

      if (sub === 'bootstrap/run' && method === 'POST') {
        const jobId = startBootstrapJob(body)
        sendJson(response, 200, { jobId }); return
      }

      if (sub === 'bootstrap/job' && method === 'GET') {
        const id = url.searchParams.get('id')
        const job = id ? jobs.get(id) : null
        if (!job) { sendError(response, 404, 'JOB_NOT_FOUND', '初始化任务不存在或已过期'); return }
        sendJson(response, 200, publicJob(job)); return
      }

      if (sub === 'library/copy-import' && method === 'POST') {
        const result = await copyImportDirectory(body.source, body.target)
        sendJson(response, 200, result); return
      }

      if (sub === 'libraries' && method === 'GET') {
        await ensureRegistryLoaded()
        const libraries = await listLibrariesInternal()
        sendJson(response, 200, { activeId: registry.activeId || null, libraries }); return
      }

      if (sub === 'libraries/activate' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        if (!id) { sendError(response, 400, 'INVALID_INPUT', '缺少知识库 id'); return }
        const record = registry.libraries.find((entry) => entry.id === id)
        if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        if (rootLocked() && (!activeRoot || !samePath(record.root, activeRoot))) {
          sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能切换知识库'); return
        }
        const entry = await ensureInstance(record)
        registry.activeId = id
        if (!rootLocked()) {
          try {
            await mkdir(dirname(settingsFile), { recursive: true })
            await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: record.root }, null, 2)}\n`)
          } catch {
            sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
          }
        }
        await persistRegistry()
        library = entry.lib
        activeRoot = record.root
        activeSource = computeSource(record.root)
        activeError = null
        bridge._notifyControllerEvent({
          type: 'library-rebound',
          libraryId: entry.lib.state.libraryId || record.id,
          revision: Number.isInteger(entry.lib.state.revision) ? entry.lib.state.revision : 0,
          reason: 'activate',
          at: nowIso(),
        })
        sendJson(response, 200, publicMeta()); return
      }

      if (sub === 'libraries/rename' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        const record = id ? registry.libraries.find((entry) => entry.id === id) : null
        if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        const newName = typeof body.name === 'string' ? body.name.trim() : ''
        if (!newName || newName.length > 120 || /[\x00-\x1f\x7f]/.test(newName)) {
          sendError(response, 400, 'INVALID_NAME', '知识库名称无效'); return
        }
        record.name = newName
        const entry = instances.get(id)
        if (entry?.lib) entry.lib.name = newName
        await persistRegistry()
        sendJson(response, 200, { ok: true }); return
      }

      if (sub === 'libraries/remove' && method === 'POST') {
        await ensureRegistryLoaded()
        const id = typeof body.id === 'string' ? body.id.trim() : ''
        const index = id ? registry.libraries.findIndex((entry) => entry.id === id) : -1
        if (index < 0) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
        const record = registry.libraries[index]
        if (rootLocked() && activeRoot && samePath(record.root, activeRoot)) {
          sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能移除'); return
        }
        registry.libraries.splice(index, 1)
        for (const [sessionId, selection] of Object.entries(registry.sessions)) {
          if (selection && selection.libraryId === id) delete registry.sessions[sessionId]
        }
        const wasActive = registry.activeId === id
        const entry = instances.get(id)
        if (entry) {
          try { entry.lib.dispose() } catch { /* ignore */ }
          instances.delete(id)
        }
        if (wasActive) {
          let next = registry.libraries.find((candidate) => instances.get(candidate.id)?.lib?.state?.initialized) || registry.libraries[0] || null
          if (next) {
            let nextEntry = null
            try { nextEntry = await ensureInstance(next) } catch { nextEntry = null }
            if (nextEntry) {
              registry.activeId = next.id
              library = nextEntry.lib
              activeRoot = next.root
              activeSource = computeSource(next.root)
              activeError = null
              if (!rootLocked()) {
                try {
                  await mkdir(dirname(settingsFile), { recursive: true })
                  await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: next.root }, null, 2)}\n`)
                } catch { /* keep registry */ }
              }
              bridge._notifyControllerEvent({
                type: 'library-rebound',
                libraryId: nextEntry.lib.state.libraryId || next.id,
                revision: Number.isInteger(nextEntry.lib.state.revision) ? nextEntry.lib.state.revision : 0,
                reason: 'remove',
                at: nowIso(),
              })
            }
          } else {
            registry.activeId = null
            library = null
            activeRoot = null
            activeSource = null
            activeError = 'DATA_ROOT_UNCONFIGURED'
            bridge._notifyControllerEvent({ type: 'library-rebound', libraryId: null, revision: 0, reason: 'remove', at: nowIso() })
          }
        }
        await persistRegistry()
        sendJson(response, 200, { ok: true }); return
      }

      if (sub === 'session/selection/get' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        sendJson(response, 200, await selectionView(sessionId)); return
      }

      if (sub === 'session/selection/set' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        await loadAllInstances()
        const current = getSelectionSync(sessionId)
        let enabled = current.enabled
        if (own(body, 'enabled') && body.enabled !== undefined) {
          if (typeof body.enabled !== 'boolean') { sendError(response, 400, 'INVALID_INPUT', 'enabled 必须是布尔值'); return }
          enabled = body.enabled
        }
        let libraryId = current.libraryId
        if (own(body, 'libraryId') && body.libraryId !== undefined) {
          if (body.libraryId === null) libraryId = null
          else if (typeof body.libraryId !== 'string' || !body.libraryId.trim()) {
            sendError(response, 400, 'INVALID_INPUT', 'libraryId 无效'); return
          } else {
            const id = body.libraryId.trim()
            const record = registry.libraries.find((entry) => entry.id === id)
            if (!record) { sendError(response, 404, 'LIBRARY_NOT_FOUND', '知识库不存在'); return }
            const entry = await ensureInstance(record)
            if (!entry.lib.state.initialized) {
              sendError(response, 409, 'LIBRARY_NOT_INITIALIZED', '知识库尚未初始化'); return
            }
            libraryId = id
          }
        }
        registry.sessions[sessionId] = { libraryId: libraryId ?? null, enabled }
        if (!(await persistRegistry())) {
          sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
        }
        sendJson(response, 200, await selectionView(sessionId)); return
      }

      if (sub === 'session/sources' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const turn = isPlainObject(body.turn) && own(body.turn, 'turn') ? body.turn.turn : body.turn
        if (!(typeof turn === 'number' && Number.isFinite(turn)) && !(typeof turn === 'string' && turn.trim())) {
          sendError(response, 400, 'INVALID_TURN', 'turn 无效'); return
        }
        sendJson(response, 200, bridge.getTurnSources(sessionId, turn)); return
      }

      if (sub === 'session/binding/get' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const { selection, record, lib } = await resolveSessionLibrary(sessionId)
        if (!lib) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const result = await lib.getBinding(sessionId)
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null,
        }); return
      }

      if (sub === 'session/binding/set' && method === 'POST') {
        const sessionId = normalizeSessionIdValue(body.sessionId)
        const { selection, record, lib } = await resolveSessionLibrary(sessionId)
        if (!lib) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const result = await lib.setBinding(body)
        sendJson(response, 200, {
          ...result,
          enabled: selection.enabled,
          libraryId: lib.state.libraryId || record?.id || null,
          libraryName: record?.name || lib.name || null,
        }); return
      }

      if (sub === 'bootstrap/confirm' && method === 'POST') {
        normalizeSubdirRequests(body.subdirs)
        const locked = rootLocked()
        if (body.dataRoot !== undefined && body.dataRoot !== null && body.dataRoot !== '') {
          const validation = validateRoot(body.dataRoot, env)
          if (!validation.ok) { sendError(response, 400, validation.code, rootMessage(validation.code)); return }
          if (locked) {
            if (!activeRoot || !samePath(validation.root, activeRoot)) {
              sendError(response, 403, 'ROOT_LOCKED', '当前 Host 的数据根由启动配置固定，不能更改'); return
            }
          } else if (!activeRoot || !samePath(validation.root, activeRoot)) {
            await ensureRegistryLoaded()
            const record = ensureRecordForRoot(registry, validation.root, { mode: 'readwrite' })
            registry.activeId = record.id
            try {
              await mkdir(settingsDir(env), { recursive: true })
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: validation.root }, null, 2)}\n`)
            } catch {
              sendError(response, 500, 'SETTINGS_WRITE_FAILED', rootMessage('SETTINGS_WRITE_FAILED')); return
            }
            await persistRegistry().catch(() => {})
            await rebind()
          }
        }
        if (!library) { sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED')); return }
        const includeTemplates = body.includeTemplates === true || body.fullSubdirs === true
        const result = await library.initLibrary({ includeTemplates, fullSubdirs: body.fullSubdirs === true, subdirs: body.subdirs })
        await library.reconcile('bootstrap')
        if (watchEnabled) {
          const entry = [...instances.values()].find((item) => item.lib === library)
          if (entry) entry.watching = true
          library.startWatching()
        }
        await ensureRegistryLoaded()
        const activeRecord = registry.libraries.find((entry) => entry.id === registry.activeId)
        if (activeRecord) {
          activeRecord.mode = library.forcedReadOnly ? 'readonly' : 'readwrite'
          activeRecord.structure = library.state.structure === 'custom' ? 'custom' : 'standard'
          activeRecord.name = activeRecord.name || library.name
          if (!rootLocked() && activeSource === 'workbench') {
            try {
              await mkdir(dirname(settingsFile), { recursive: true })
              await atomicWrite(settingsFile, `${JSON.stringify({ dataRoot: activeRecord.root }, null, 2)}\n`)
              activeSource = 'settings'
            } catch { /* keep suggestion */ }
          }
          await persistRegistry().catch(() => {})
        }
        sendJson(response, 200, { ...result, ...publicMeta(), revision: library.state.revision }); return
      }

      if (sub === 'changes' && method === 'GET') {
        const { since, wait, all } = parseChangesQuery(url.searchParams)
        if (!library) { sendJson(response, 200, unconfiguredChanges(since, all)); return }
        let snapshot = library.changesSnapshot(since, { all })
        if (!all && wait > 0 && snapshot.revision === since && !snapshot.reset) {
          const controller = new AbortController()
          const onClose = () => { if (!response.writableEnded) controller.abort() }
          response.on('close', onClose)
          request.on('aborted', onClose)
          await library.waitForRevisionChange(since, wait, (cb) => {
            if (controller.signal.aborted) { cb(); return () => {} }
            controller.signal.addEventListener('abort', cb, { once: true })
            return () => controller.signal.removeEventListener('abort', cb)
          })
          response.removeListener('close', onClose)
          request.removeListener('aborted', onClose)
          if (controller.signal.aborted || response.destroyed) return
          snapshot = library.changesSnapshot(since, { all })
        }
        sendJson(response, 200, snapshot); return
      }

      const activeLibrary = library
      if (!activeLibrary) {
        sendError(response, 503, activeError || 'DATA_ROOT_UNCONFIGURED', rootMessage(activeError || 'DATA_ROOT_UNCONFIGURED'))
        return
      }

      await libraryRoute({ method, sub, body, url, request, response, library: activeLibrary })
      return
    } catch (error) {
      sendRouteError(response, error)
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    bindingToken += 1
    const previous = library
    library = null
    const previousLibraryId = previous?.state?.libraryId ?? null
    const previousRevision = Number.isInteger(previous?.state?.revision) ? previous.state.revision : 0
    for (const entry of [...instances.values()]) {
      try { entry.lib?.dispose() } catch { /* ignore */ }
    }
    instances.clear()
    bridge._notifyControllerEvent({
      type: 'library-disposed',
      libraryId: previousLibraryId,
      revision: previousRevision,
      reason: 'disposed',
      at: nowIso(),
    })
    bridge._clearListeners()
  }

  return {
    handler,
    rebind,
    publicMeta,
    dispose,
    get library() { return library },
    get service() { return bridge },
    get bridge() { return bridge },
    get settingsFile() { return settingsFile },
    get registryFile() { return registryFile },
  }
}
