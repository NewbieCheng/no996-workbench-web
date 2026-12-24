/**
 * 采集与素材页草稿控制器：宿主历史水合、自动保存、版本历史、采集表单
 * 与素材筛选/选择状态，以及宿主素材引用失效清理。
 *
 * 所有数据来自宿主上下文或注入的 studioStorage 历史控制器；不读浏览器
 * 存储、不起请求、不产生采集结果。教程步骤只作为草稿本地字段保存。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioPageProps } from '../../../types.ts'
import { notify } from '../../shared/restored.tsx'
import {
  useStudioDeliveryHistoryFocus,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from '../../shared/history.tsx'
import {
  defaultSortFor,
  extensionSummaryOf,
  extensionTitleOf,
  normalizeExtensionDraft,
  switchPlatformPatch,
  type CaptureMode,
  type ExtensionDraft,
  type ExtensionTab,
  type MaterialViewMode,
  type PlatformId,
  type TutorialStepId,
} from '../options.ts'
import {
  filterMaterialEntries,
  materialTextOf,
  normalizeMaterials,
  pruneActiveKey,
  pruneSelectedKeys,
  selectedMaterialEntries,
  setMaterialSelected,
} from '../materials.ts'
import type { CaptureFormField, CaptureFormPatch, CaptureFormState } from '../capture-form.ts'

export function useExtensionDraftState(context: StudioPageProps['context']) {
  const history = useStudioHistory<ExtensionDraft>(context, 'extension')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('extension', () => setPageView('history'))

  /* ---------------- draft fields ---------------- */
  const [tab, setTab] = useState<ExtensionTab>('install')
  const [tutorialStep, setTutorialStep] = useState<TutorialStepId>('open')
  const [captureMode, setCaptureMode] = useState<CaptureMode>('keyword')
  const [keyword, setKeyword] = useState('')
  const [platform, setPlatform] = useState<PlatformId>('xiaohongshu')
  const [limitInput, setLimitInput] = useState('5')
  const [strategy, setStrategy] = useState('auto')
  const [sortType, setSortType] = useState(defaultSortFor('xiaohongshu'))
  const [publishTime, setPublishTime] = useState('all')
  const [minLikes, setMinLikes] = useState('any')
  const [minComments, setMinComments] = useState('any')
  const [xhsNoteType, setXhsNoteType] = useState('all')
  const [xhsSearchRange, setXhsSearchRange] = useState('all')
  const [douyinContentType, setDouyinContentType] = useState('all')
  const [douyinDuration, setDouyinDuration] = useState('all')
  const [bilibiliDuration, setBilibiliDuration] = useState('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [query, setQuery] = useState('')
  const [onlySelected, setOnlySelected] = useState(false)
  const [viewMode, setViewMode] = useState<MaterialViewMode>('grid')
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set<string>())
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [organizedText, setOrganizedText] = useState('')
  const [composing, setComposing] = useState(false)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  historyRef.current = history
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: ExtensionDraft } | null>(null)

  /* ---------------- host materials ---------------- */
  const materials = useMemo(() => normalizeMaterials(context?.materials), [context?.materials])
  const entries = materials.entries

  // Host references can disappear between renders; prune stale local choices.
  useEffect(() => {
    const valid = new Set(entries.map((entry) => entry.key))
    setSelectedKeys((previous) => pruneSelectedKeys(previous, valid))
    setActiveKey((previous) => pruneActiveKey(previous, valid))
  }, [entries])

  const capture: CaptureFormState = {
    captureMode, keyword, platform, limitInput, strategy, sortType, publishTime,
    minLikes, minComments, xhsNoteType, xhsSearchRange, douyinContentType,
    douyinDuration, bilibiliDuration, urlInput, settingsOpen,
  }

  const patchCapture = useCallback((patch: CaptureFormPatch): void => {
    const setters: { readonly [K in CaptureFormField]?: (value: CaptureFormState[K]) => void } = {
      captureMode: setCaptureMode,
      keyword: setKeyword,
      platform: setPlatform,
      limitInput: setLimitInput,
      strategy: setStrategy,
      sortType: setSortType,
      publishTime: setPublishTime,
      minLikes: setMinLikes,
      minComments: setMinComments,
      xhsNoteType: setXhsNoteType,
      xhsSearchRange: setXhsSearchRange,
      douyinContentType: setDouyinContentType,
      douyinDuration: setDouyinDuration,
      bilibiliDuration: setBilibiliDuration,
      urlInput: setUrlInput,
      settingsOpen: setSettingsOpen,
    }
    for (const key of Object.keys(patch) as CaptureFormField[]) {
      const apply = setters[key] as ((value: CaptureFormState[CaptureFormField]) => void) | undefined
      if (apply) apply(patch[key] as CaptureFormState[CaptureFormField])
    }
  }, [])

  const selectPlatform = useCallback((next: PlatformId): void => {
    const patch = switchPlatformPatch(next)
    setPlatform(patch.platform)
    setSortType(patch.sortType)
    setPublishTime(patch.publishTime)
  }, [])

  /* ---------------- snapshot / persistence ---------------- */
  const snapshot = useMemo<ExtensionDraft>(() => ({
    tab,
    tutorialStep,
    captureMode,
    keyword,
    platform,
    limitInput,
    strategy,
    sortType,
    publishTime,
    minLikes,
    minComments,
    xhsNoteType,
    xhsSearchRange,
    douyinContentType,
    douyinDuration,
    bilibiliDuration,
    urlInput,
    query,
    onlySelected,
    viewMode,
    selectedKeys: Array.from(selectedKeys).sort(),
    activeKey,
    organizedText,
  }), [
    tab, tutorialStep, captureMode, keyword, platform, limitInput, strategy, sortType,
    publishTime, minLikes, minComments, xhsNoteType, xhsSearchRange, douyinContentType,
    douyinDuration, bilibiliDuration, urlInput, query, onlySelected, viewMode,
    selectedKeys, activeKey, organizedText,
  ])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestDraft = useRef(snapshotJson)
  latestDraft.current = snapshotJson
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): ExtensionDraft => {
    const valid = new Set(entries.map((entry) => entry.key))
    const next = normalizeExtensionDraft(raw, valid)
    setTab(next.tab)
    setTutorialStep(next.tutorialStep)
    setCaptureMode(next.captureMode)
    setKeyword(next.keyword)
    setPlatform(next.platform)
    setLimitInput(next.limitInput)
    setStrategy(next.strategy)
    setSortType(next.sortType)
    setPublishTime(next.publishTime)
    setMinLikes(next.minLikes)
    setMinComments(next.minComments)
    setXhsNoteType(next.xhsNoteType)
    setXhsSearchRange(next.xhsSearchRange)
    setDouyinContentType(next.douyinContentType)
    setDouyinDuration(next.douyinDuration)
    setBilibiliDuration(next.bilibiliDuration)
    setUrlInput(next.urlInput)
    setQuery(next.query)
    setOnlySelected(next.onlySelected)
    setViewMode(next.viewMode)
    setSelectedKeys(new Set(next.selectedKeys))
    setActiveKey(next.activeKey)
    setOrganizedText(next.organizedText)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [entries])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: ExtensionDraft,
    source?: StudioHistoryEntry<ExtensionDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'extension:current',
          extensionTitleOf(currentData),
          currentData,
          extensionSummaryOf(currentData),
          source,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  /* ---------------- material selection ---------------- */
  const selectedEntries = useMemo(
    () => selectedMaterialEntries(entries, selectedKeys),
    [entries, selectedKeys],
  )
  const visibleEntries = useMemo(
    () => filterMaterialEntries(entries, query, onlySelected, selectedKeys),
    [entries, query, onlySelected, selectedKeys],
  )
  const activeEntry = activeKey
    ? entries.find((entry) => entry.key === activeKey) ?? null
    : null
  const activeEntryIndex = activeEntry ? entries.indexOf(activeEntry) : -1
  const activeSelected = activeEntry ? selectedKeys.has(activeEntry.key) : false

  const toggleSelected = (key: string, checked: boolean): void => {
    setSelectedKeys((previous) => setMaterialSelected(previous, key, checked))
  }

  const clearSelection = (): void => {
    setSelectedKeys((previous) => (previous.size === 0 ? previous : new Set<string>()))
  }

  const openDetail = (key: string): void => {
    setActiveKey(key)
  }

  /* ---------------- history actions ---------------- */
  const saveCurrentVersion = useCallback(async (actions: StudioPageProps['actions']): Promise<void> => {
    const saved = await historyRef.current.save(
      extensionTitleOf(snapshot),
      snapshot,
      extensionSummaryOf(snapshot),
      { kind: 'manual' },
    )
    if (saved) {
      const note = context?.studioStorage
        ? '已保存当前草稿到业务历史。'
        : '当前预览未连接业务存储，记录仅保留在本次会话内存中。'
      notify(actions, note, context?.studioStorage ? 'ok' : 'warning')
    } else {
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<ExtensionDraft>, actions: StudioPageProps['actions']): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<ExtensionDraft>, actions: StudioPageProps['actions']): Promise<void> => {
    const valid = new Set(entries.map((item) => item.key))
    const adopted = normalizeExtensionDraft(entry.data, valid)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      extensionTitleOf(adopted),
      adopted,
      `${extensionSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<ExtensionDraft>, actions: StudioPageProps['actions']): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '采集与素材 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<ExtensionDraft>, actions: StudioPageProps['actions']): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const valid = new Set(entries.map((item) => item.key))
    const old = normalizeExtensionDraft(entry.data, valid)
    const oldEntries = entries.filter((item) => old.selectedKeys.includes(item.key))
    const text =
      old.organizedText.trim() ||
      (oldEntries.length > 0
        ? oldEntries.map((item) => `- ${materialTextOf(item)}`).join('\n')
        : old.keyword.trim() || old.urlInput.trim())
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选内容，请在官方输入框粘贴后由你发送。'
          : '未能引用所选内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string, actions: StudioPageProps['actions']): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (actions: StudioPageProps['actions']): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  /* ---------------- AI text organization commit ---------------- */
  const persistOrganizedText = useCallback(async (
    text: string,
    source: StudioHistoryEntry<ExtensionDraft>['source'],
  ): Promise<{ readonly draftOk: boolean; readonly saved: boolean }> => {
    const bounded = text.slice(0, 20000)
    setOrganizedText(bounded)
    const nextSnapshot: ExtensionDraft = { ...snapshot, organizedText: bounded }
    const draftOk = await historyRef.current.saveDraft(
      'extension:current',
      extensionTitleOf(nextSnapshot),
      nextSnapshot,
      `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
      source,
    )
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
    const saved = await historyRef.current.save(
      extensionTitleOf(nextSnapshot),
      nextSnapshot,
      `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
      source,
    )
    return { draftOk, saved: saved !== null }
  }, [snapshot])

  return {
    history, pageView, setPageView, tab, setTab, tutorialStep, setTutorialStep,
    capture, patchCapture, selectPlatform,
    materials, entries, selectedEntries, visibleEntries, activeEntry, activeEntryIndex, activeSelected,
    query, setQuery, onlySelected, setOnlySelected, viewMode, setViewMode, selectedKeys, activeKey, setActiveKey,
    organizedText, setOrganizedText, composing, setComposing,
    toggleSelected, clearSelection, openDetail,
    snapshot, snapshotJson, latestDraft, applyDraft, persistOrganizedText,
    saveCurrentVersion, restoreEntry, adoptEntry, handleContinue, handleReference,
    handleDeleteEntry, handleClearHistory,
  }
}
