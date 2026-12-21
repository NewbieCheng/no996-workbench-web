/**
 * Sidebar preference editor shared by the official settings section
 * (embedded) and the sidebar-blank context-menu dialog (modal).
 *
 * Changes stay in a draft until 「完成」. A failed save keeps the draft and
 * the previously committed layout; 「取消」 discards the draft. The editor
 * only manages brand-owned catalog entries; official and sibling panels keep
 * their own registrations.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { DragEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  AlertCircle,
  Blocks,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Eye,
  EyeOff,
  FolderKanban,
  GripVertical,
  LayoutDashboard,
  Layers,
  PanelLeft,
  PanelsTopLeft,
  PenLine,
  Plus,
  ShieldCheck,
  RotateCcw,
  UsersRound,
  X,
} from 'lucide-react'
import {
  addNavEntry,
  cloneNavPrefs,
  defaultNavPrefs,
  mergeNavPrefs,
  navEntryById,
  navGroupById,
  reorderNavIds,
  setNavGroup,
  setNavGroupCollapsed,
  setNavHidden,
  type NavCatalog,
  type NavEntryDef,
  type NavGroupDef,
  type NavPrefs,
} from './nav.ts'
import type { NavController, NavSnapshot } from './nav-controller.ts'

type GlyphComponent = typeof LayoutDashboard

const GROUP_GLYPHS: Record<string, GlyphComponent> = {
  core: LayoutDashboard,
  panels: PanelsTopLeft,
  content: PenLine,
  'audio-video': Clapperboard,
  'biz-review': ShieldCheck,
  extensions: Blocks,
}

const ENTRY_GLYPHS: Record<NavEntryDef['icon'], GlyphComponent> = {
  control: LayoutDashboard,
  team: UsersRound,
  projects: FolderKanban,
  panels: PanelsTopLeft,
  studio: PenLine,
  legal: ShieldCheck,
  business: Briefcase,
}

function GroupGlyph({ id, size = 15 }: { id: string; size?: number }) {
  const Icon = GROUP_GLYPHS[id] ?? Layers
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

function EntryGlyph({ entry, size = 15 }: { entry: NavEntryDef; size?: number }) {
  const Icon = ENTRY_GLYPHS[entry.icon] ?? Layers
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

export function useNavSnapshot(nav: NavController): NavSnapshot {
  const [snapshot, setSnapshot] = useState<NavSnapshot>(() => nav.getSnapshot())
  useEffect(() => {
    setSnapshot(nav.getSnapshot())
    return nav.subscribe(() => setSnapshot(nav.getSnapshot()))
  }, [nav])
  return snapshot
}

function editorDisplayIds(prefs: NavPrefs, catalog: NavCatalog): string[] {
  const merged = mergeNavPrefs(prefs, catalog)
  const out: string[] = []
  for (const id of merged.orderedIds) {
    const entry = navEntryById(id, catalog)
    if (!entry) continue
    if (entry.optional === true && !merged.shortcuts.includes(id)) continue
    out.push(id)
  }
  return out
}

interface GroupPickerProps {
  readonly entryId: string
  readonly entryLabel: string
  readonly value: string
  readonly groups: readonly NavGroupDef[]
  readonly onSelect: (groupId: string) => void
}

/** Custom accessible dropdown; native selects are intentionally not shown. */
function GroupPicker({ entryId, entryLabel, value, groups, onSelect }: GroupPickerProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const listId = useId()
  const selected = groups.find((group) => group.id === value)

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      const target = menuRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')
        ?? menuRef.current?.querySelector<HTMLElement>('[role="option"]')
      target?.focus()
    })
    const onPointerDown = (event: Event) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const choose = (groupId: string) => {
    onSelect(groupId)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const moveOptionFocus = (direction: 1 | -1) => {
    const options = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
    if (options.length === 0) return
    const index = options.indexOf(document.activeElement as HTMLElement)
    options[(index + direction + options.length) % options.length]?.focus()
  }

  return (
    <div
      ref={rootRef}
      className="no996-nav-editor__groupPick"
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="no996-nav-editor__pickBtn"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`「${entryLabel}」移到分组`}
        data-no996-nav-group-pick={entryId}
        onClick={() => setOpen((previous) => !previous)}
        onKeyDown={(event: ReactKeyboardEvent<HTMLButtonElement>) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        <GroupGlyph id={value} size={13} />
        <span className="no996-nav-editor__pickText">{selected?.label ?? value}</span>
        <ChevronDown
          size={13}
          strokeWidth={1.9}
          className={`no996-nav-editor__pickChevron${open ? ' is-open' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div
          ref={menuRef}
          id={listId}
          role="listbox"
          className="no996-nav-editor__groupMenu"
          aria-label={`选择「${entryLabel}」的分组`}
          data-no996-nav-group-menu={entryId}
        >
          {groups.map((group) => {
            const active = group.id === value
            return (
              <button
                key={group.id}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={-1}
                className={`no996-nav-editor__groupOption${active ? ' is-selected' : ''}`}
                onClick={() => choose(group.id)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    moveOptionFocus(1)
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    moveOptionFocus(-1)
                  } else if (event.key === 'Home') {
                    event.preventDefault()
                    menuRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus()
                  } else if (event.key === 'End') {
                    event.preventDefault()
                    const options = menuRef.current?.querySelectorAll<HTMLElement>('[role="option"]')
                    options?.[options.length - 1]?.focus()
                  }
                }}
              >
                <span className="no996-nav-editor__groupOptionIcon"><GroupGlyph id={group.id} size={14} /></span>
                <span className="no996-nav-editor__groupOptionText">{group.label}</span>
                {active ? <Check size={14} strokeWidth={2.2} aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export interface NavEditorProps {
  readonly nav: NavController
  readonly mode: 'modal' | 'embedded'
  readonly titleId?: string
}

export function NavEditor({ nav, mode, titleId }: NavEditorProps) {
  const generatedId = useId()
  const headingId = titleId ?? generatedId
  const snapshot = useNavSnapshot(nav)
  const catalog = nav.catalog
  const [draft, setDraft] = useState<NavPrefs>(() => cloneNavPrefs(snapshot.prefs))
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const errorId = useId()
  const noticeId = useId()

  // Follow space/preference loads while the user has not edited the draft yet.
  useEffect(() => {
    if (!dirty) setDraft(cloneNavPrefs(snapshot.prefs))
  }, [snapshot.prefs, dirty])

  const mergedDraft = useMemo(() => mergeNavPrefs(draft, catalog), [draft, catalog])
  const groups = useMemo(() => [...catalog.groups].sort((a, b) => a.order - b.order), [catalog])
  const orderedIds = useMemo(() => editorDisplayIds(mergedDraft, catalog), [mergedDraft, catalog])
  const orderedEntries = useMemo(() => orderedIds
    .map((id) => navEntryById(id, catalog))
    .filter((entry): entry is NavEntryDef => entry !== undefined), [orderedIds, catalog])
  const addableEntries = useMemo(
    () => catalog.entries.filter((entry) => entry.optional === true && !mergedDraft.shortcuts.includes(entry.id)),
    [catalog, mergedDraft.shortcuts],
  )
  const collapsedSet = useMemo(() => new Set(mergedDraft.collapsedIds), [mergedDraft.collapsedIds])
  const visibleCount = orderedEntries.filter((entry) => {
    if (mergedDraft.hiddenBusinessIds.includes(entry.id)) return false
    const groupId = mergedDraft.groupById[entry.id] ?? ''
    return !collapsedSet.has(groupId)
  }).length

  const updateDraft = useCallback((updater: (previous: NavPrefs) => NavPrefs) => {
    setDirty(true)
    setNotice(null)
    setSaveError(null)
    setDraft((previous) => updater(previous))
  }, [])

  const handleSetHidden = (id: string, hidden: boolean) => {
    updateDraft((previous) => setNavHidden(previous, id, hidden, catalog))
  }

  const handleMove = (id: string, direction: -1 | 1) => {
    updateDraft((previous) => {
      const merged = mergeNavPrefs(previous, catalog)
      const display = editorDisplayIds(merged, catalog)
      const from = display.indexOf(id)
      const to = from + direction
      if (from < 0 || to < 0 || to >= display.length) return previous
      const [moved] = display.splice(from, 1)
      display.splice(to, 0, moved)
      const rest = merged.orderedIds.filter((candidate) => !display.includes(candidate))
      return reorderNavIds(merged, [...display, ...rest], catalog)
    })
  }

  const handleGroupChange = (id: string, groupId: string) => {
    updateDraft((previous) => setNavGroup(previous, id, groupId, catalog))
  }

  const handleToggleCollapsed = (groupId: string, collapsed: boolean) => {
    updateDraft((previous) => setNavGroupCollapsed(previous, groupId, collapsed, catalog))
  }

  const handleAdd = (id: string) => {
    updateDraft((previous) => addNavEntry(previous, id, catalog))
  }

  const handleDragStart = (event: DragEvent<HTMLElement>, id: string) => {
    setDraggingId(id)
    try {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', id)
    } catch {
      // Some browsers restrict DataTransfer in synthetic drags; draggingId still tracks the row.
    }
  }

  const handleDragOver = (event: DragEvent<HTMLLIElement>) => {
    if (draggingId === null) return
    event.preventDefault()
    try { event.dataTransfer.dropEffect = 'move' } catch { /* ignore synthetic event dataTransfer */ }
  }

  const handleDrop = (event: DragEvent<HTMLLIElement>, targetId: string) => {
    event.preventDefault()
    let dragged = draggingId
    if (dragged === null) {
      try { dragged = event.dataTransfer.getData('text/plain') || null } catch { dragged = null }
    }
    setDraggingId(null)
    if (dragged === null || dragged === targetId) return
    const source = dragged
    updateDraft((previous) => {
      const merged = mergeNavPrefs(previous, catalog)
      const display = editorDisplayIds(merged, catalog)
      if (!display.includes(source) || !display.includes(targetId)) return previous
      const without = display.filter((id) => id !== source)
      const targetIndex = without.indexOf(targetId)
      if (targetIndex < 0) return previous
      without.splice(targetIndex, 0, source)
      const rest = merged.orderedIds.filter((candidate) => !without.includes(candidate))
      return reorderNavIds(merged, [...without, ...rest], catalog)
    })
  }

  const handleReset = () => {
    setDraft(defaultNavPrefs(catalog))
    setDirty(true)
    setSaveError(null)
    setNotice('已恢复默认布局草稿，点击「完成」后保存到当前空间。')
  }

  const handleCancel = () => {
    setDraggingId(null)
    setNotice(null)
    setSaveError(null)
    if (mode === 'modal') {
      nav.closeEditor()
      return
    }
    setDraft(cloneNavPrefs(snapshot.prefs))
    setDirty(false)
  }

  const handleCommit = () => {
    const result = nav.commit(mergedDraft)
    if (!result.ok) {
      setSaveError(result.error)
      setNotice(null)
      return
    }
    setDraft(cloneNavPrefs(result.prefs))
    setDirty(false)
    setSaveError(null)
    setNotice('已保存当前空间的侧栏布局。')
    if (mode === 'modal') nav.closeEditor()
  }

  const spaceStatus = snapshot.spaceStatus
  const readHint = snapshot.readSource === 'corrupt'
    ? '本地保存的侧栏偏好已损坏，已安全重置为默认布局；完成保存后会覆盖损坏记录。'
    : snapshot.readSource === 'error'
      ? '读取本地偏好失败，当前使用默认布局；原记录未被删除。'
      : snapshot.readSource === 'unavailable'
        ? '当前空间标识尚未就绪，暂不能读取或保存偏好。'
        : null

  return (
    <div className="no996-nav-editor" data-no996-nav-editor={mode}>
      <header className="no996-nav-editor__head">
        <div className="no996-nav-editor__headMain">
          <span className="no996-nav-editor__mark" aria-hidden="true">
            <PanelLeft size={19} strokeWidth={1.8} />
          </span>
          <div className="no996-nav-editor__headText">
            <div className="no996-nav-editor__titleRow">
              <h2 id={headingId} className="no996-nav-editor__title">自定义侧栏</h2>
              {dirty ? <span className="no996-nav-editor__dirty" data-no996-nav-dirty="">未保存</span> : null}
            </div>
            <p className="no996-nav-editor__lead">
              调整左侧业务入口的显隐、顺序与分组。这里只管理已装配的业务入口；原生对话、插件管理、自动化、设置与相邻插件入口保持可达。隐藏入口不会停用插件或删除项目。
            </p>
          </div>
        </div>
        <div className="no996-nav-editor__headMeta">
          <span className="no996-nav-editor__summary" title="当前会出现在左侧栏的业务入口">
            <Eye size={14} strokeWidth={1.85} aria-hidden="true" />
            <span><strong>{visibleCount}</strong> 项显示中</span>
          </span>
          {mode === 'modal' ? (
            <button
              type="button"
              className="no996-nav-editor__closeBtn"
              aria-label="关闭自定义侧栏"
              title="关闭"
              data-no996-nav-close=""
              onClick={() => nav.closeEditor()}
            >
              <X size={16} strokeWidth={1.9} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {spaceStatus === 'loading' ? (
        <p className="no996-nav-editor__status" role="status" data-no996-nav-space-status="loading">
          <span className="no996-nav-editor__spinner" aria-hidden="true" />
          <span>正在读取当前空间标识…</span>
        </p>
      ) : null}
      {spaceStatus === 'error' && snapshot.spaceError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" data-no996-nav-space-error="">
          <AlertCircle size={16} strokeWidth={1.85} className="no996-nav-editor__alertIcon" aria-hidden="true" />
          <span className="no996-nav-editor__alertCopy">
            读取当前空间标识失败：{snapshot.spaceError}。未取得稳定空间 ID 前不会读取或写入其他空间的偏好。
          </span>
          <button type="button" className="no996-nav-editor__btn no996-nav-editor__btn--small" onClick={() => { void nav.refreshSpace() }}>
            <RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />
            <span>重试读取空间信息</span>
          </button>
        </div>
      ) : null}
      {readHint !== null && spaceStatus === 'ready' ? (
        <p className="no996-nav-editor__status no996-nav-editor__status--warn" role="status" data-no996-nav-read-hint="">
          <AlertCircle size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>{readHint}</span>
        </p>
      ) : null}
      {saveError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" id={errorId} data-no996-nav-save-error="">
          <AlertCircle size={16} strokeWidth={1.85} className="no996-nav-editor__alertIcon" aria-hidden="true" />
          <span className="no996-nav-editor__alertCopy">{saveError}。草稿与当前生效布局均已保留。</span>
          <button type="button" className="no996-nav-editor__btn no996-nav-editor__btn--small" onClick={handleCommit}>
            <RotateCcw size={13} strokeWidth={1.9} aria-hidden="true" />
            <span>重试保存</span>
          </button>
        </div>
      ) : null}
      {notice !== null ? (
        <p className="no996-nav-editor__notice" role="status" id={noticeId} data-no996-nav-notice="">
          <CheckCircle2 size={14} strokeWidth={1.9} aria-hidden="true" />
          <span>{notice}</span>
        </p>
      ) : null}

      <section className="no996-nav-editor__section no996-nav-editor__section--groups" aria-labelledby={`${generatedId}-groups`}>
        <div className="no996-nav-editor__sectionHead">
          <div className="no996-nav-editor__sectionHeading">
            <h3 id={`${generatedId}-groups`} className="no996-nav-editor__sectionTitle">分组</h3>
            <p className="no996-nav-editor__sectionDesc">收起后，该组入口会从左栏暂时隐藏，展开即恢复。</p>
          </div>
          <span className="no996-nav-editor__countPill">{groups.length} 个分组</span>
        </div>
        <div className="no996-nav-editor__groupList">
          {groups.map((group) => {
            const members = orderedEntries.filter((entry) => mergedDraft.groupById[entry.id] === group.id)
            const collapsed = collapsedSet.has(group.id)
            return (
              <div
                key={group.id}
                className={`no996-nav-editor__groupCard${collapsed ? ' is-collapsed' : ''}`}
                data-no996-nav-group={group.id}
              >
                <span className="no996-nav-editor__groupGlyph" aria-hidden="true">
                  <GroupGlyph id={group.id} size={16} />
                </span>
                <span className="no996-nav-editor__groupCopy">
                  <strong>{group.label}</strong>
                  <small>{members.length} 项 · {collapsed ? '已收起' : '显示中'}</small>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={collapsed}
                  aria-label={`收起分组「${group.label}」`}
                  title={collapsed ? '展开分组' : '收起分组'}
                  className="no996-nav-editor__switch"
                  onClick={() => handleToggleCollapsed(group.id, !collapsed)}
                >
                  <span className="no996-nav-editor__switchTrack" aria-hidden="true">
                    <span className="no996-nav-editor__switchThumb" />
                  </span>
                </button>
              </div>
            )
          })}
        </div>
        <p className="no996-nav-editor__hint">
          官方侧栏当前为平面入口列表：收起分组时，组内入口会从左侧栏隐藏，展开后恢复；可在任意一项的「分组」中移动到其他分组。
        </p>
      </section>

      <section className="no996-nav-editor__section no996-nav-editor__section--entries" aria-labelledby={`${generatedId}-entries`}>
        <div className="no996-nav-editor__sectionHead">
          <div className="no996-nav-editor__sectionHeading">
            <h3 id={`${generatedId}-entries`} className="no996-nav-editor__sectionTitle">侧栏入口</h3>
            <p className="no996-nav-editor__sectionDesc">拖动左侧手柄，或用上下按钮调整显示顺序。</p>
          </div>
          <span className="no996-nav-editor__countPill">{orderedEntries.length} 项</span>
        </div>
        {orderedEntries.length === 0 ? (
          <p className="no996-nav-editor__emptyState">当前没有可管理的入口。</p>
        ) : (
          <ol className="no996-nav-editor__items">
            {orderedEntries.map((entry, index) => {
              const hidden = mergedDraft.hiddenBusinessIds.includes(entry.id)
              const groupId = mergedDraft.groupById[entry.id] ?? ''
              const groupCollapsed = collapsedSet.has(groupId)
              const stateLabel = hidden ? '已隐藏' : groupCollapsed ? '分组已收起' : null
              return (
                <li
                  key={entry.id}
                  className={`no996-nav-editor__item${draggingId === entry.id ? ' is-dragging' : ''}${stateLabel !== null ? ' is-hidden' : ''}`}
                  data-no996-nav-item={entry.id}
                  data-no996-nav-entry-group={groupId}
                  onDragOver={handleDragOver}
                  onDrop={(event) => handleDrop(event, entry.id)}
                >
                  <span
                    className="no996-nav-editor__handle"
                    draggable
                    aria-hidden="true"
                    title="拖动排序"
                    data-no996-nav-drag={entry.id}
                    onDragStart={(event) => handleDragStart(event, entry.id)}
                    onDragEnd={() => setDraggingId(null)}
                  >
                    <GripVertical size={16} strokeWidth={1.8} />
                  </span>
                  <span className="no996-nav-editor__entryGlyph" aria-hidden="true">
                    <EntryGlyph entry={entry} size={15} />
                  </span>
                  <div className="no996-nav-editor__entryBody">
                    <div className="no996-nav-editor__entryTitleRow">
                      <strong className="no996-nav-editor__entryName">{entry.label}</strong>
                      {stateLabel !== null ? (
                        <span className={`no996-nav-editor__stateTag${hidden ? ' is-off' : ' is-folded'}`}>
                          {hidden
                            ? <EyeOff size={11} strokeWidth={1.9} aria-hidden="true" />
                            : <ChevronUp size={11} strokeWidth={2} aria-hidden="true" />}
                          <span>{stateLabel}</span>
                        </span>
                      ) : null}
                    </div>
                    <p className="no996-nav-editor__entryDesc">{entry.description}</p>
                    <div className="no996-nav-editor__entryTools">
                      <GroupPicker
                        entryId={entry.id}
                        entryLabel={entry.label}
                        value={groupId}
                        groups={groups}
                        onSelect={(nextGroup) => handleGroupChange(entry.id, nextGroup)}
                      />
                    </div>
                  </div>
                  <div className="no996-nav-editor__entryActions">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={!hidden}
                      aria-label={`在侧栏显示「${entry.label}」`}
                      className="no996-nav-editor__visibilityBtn"
                      title={hidden ? '在侧栏显示' : '从侧栏隐藏'}
                      onClick={() => handleSetHidden(entry.id, !hidden)}
                    >
                      <span className="no996-nav-editor__visibilityText">{hidden ? '隐藏' : '显示'}</span>
                      <span className="no996-nav-editor__switchTrack" aria-hidden="true">
                        <span className="no996-nav-editor__switchThumb" />
                      </span>
                    </button>
                    <span className="no996-nav-editor__move">
                      <button
                        type="button"
                        className="no996-nav-editor__iconBtn"
                        onClick={() => handleMove(entry.id, -1)}
                        disabled={index === 0}
                        aria-label={`上移「${entry.label}」`}
                        title="上移"
                      >
                        <ChevronUp size={15} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="no996-nav-editor__iconBtn"
                        onClick={() => handleMove(entry.id, 1)}
                        disabled={index === orderedEntries.length - 1}
                        aria-label={`下移「${entry.label}」`}
                        title="下移"
                      >
                        <ChevronDown size={15} strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section className="no996-nav-editor__section no996-nav-editor__section--add" aria-labelledby={`${generatedId}-add`}>
        <div className="no996-nav-editor__sectionHead">
          <div className="no996-nav-editor__sectionHeading">
            <h3 id={`${generatedId}-add`} className="no996-nav-editor__sectionTitle">添加入口</h3>
            <p className="no996-nav-editor__sectionDesc">把已装配但尚未显示的入口加回侧栏。</p>
          </div>
          {addableEntries.length > 0 ? (
            <span className="no996-nav-editor__countPill">{addableEntries.length} 项可添加</span>
          ) : null}
        </div>
        {addableEntries.length === 0 ? (
          <p className="no996-nav-editor__hint no996-nav-editor__hint--boxed">
            当前空间没有额外可添加的已授权业务入口。这里只接受已装配且可用的业务页、插件面板、项目快捷方式与收藏面板的稳定 ID，不接受自由脚本、网址或路径，也不复制已有条目。
          </p>
        ) : (
          <ul className="no996-nav-editor__addList">
            {addableEntries.map((entry) => (
              <li key={entry.id} className="no996-nav-editor__addItem">
                <span className="no996-nav-editor__addGlyph" aria-hidden="true">
                  <EntryGlyph entry={entry} size={15} />
                </span>
                <span className="no996-nav-editor__addCopy">
                  <strong>{entry.label}</strong>
                  <small>{entry.description}</small>
                </span>
                <button
                  type="button"
                  className="no996-nav-editor__btn no996-nav-editor__btn--small no996-nav-editor__btn--add"
                  data-no996-nav-add={entry.id}
                  onClick={() => handleAdd(entry.id)}
                >
                  <Plus size={13} strokeWidth={2} aria-hidden="true" />
                  <span>添加</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="no996-nav-editor__footer">
        <button
          type="button"
          className="no996-nav-editor__btn no996-nav-editor__btn--ghost"
          onClick={handleReset}
          data-no996-nav-action="reset"
        >
          <RotateCcw size={14} strokeWidth={1.85} aria-hidden="true" />
          <span>恢复默认</span>
        </button>
        <span className="no996-nav-editor__footerEnd">
          <button
            type="button"
            className="no996-nav-editor__btn"
            onClick={handleCancel}
            data-no996-nav-action="cancel"
          >
            <X size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>取消</span>
          </button>
          <button
            type="button"
            className="no996-nav-editor__btn no996-nav-editor__btn--primary"
            onClick={handleCommit}
            data-no996-nav-action="done"
            aria-describedby={[
              saveError !== null ? errorId : null,
              notice !== null ? noticeId : null,
            ].filter(Boolean).join(' ') || undefined}
          >
            <Check size={15} strokeWidth={2.1} aria-hidden="true" />
            <span>完成</span>
          </button>
        </span>
      </footer>
    </div>
  )
}

/** Full-viewport modal wrapper; focus starts on the dialog and returns on close. */
export function NavEditorModal({ nav }: { nav: NavController }) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const documentRef = typeof document === 'undefined' ? null : document
    const previous = documentRef !== null && documentRef.activeElement instanceof HTMLElement
      ? documentRef.activeElement
      : null
    dialogRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (dialogRef.current?.querySelector('[data-no996-nav-group-menu]')) return
        event.preventDefault()
        event.stopPropagation()
        nav.closeEditor()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )].filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true')
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = documentRef?.activeElement ?? null
      if (event.shiftKey && (active === first || active === null || !dialog.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || active === null || !dialog.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }
    documentRef?.addEventListener('keydown', onKeyDown, true)
    return () => {
      documentRef?.removeEventListener('keydown', onKeyDown, true)
      if (previous !== null && typeof previous.focus === 'function') previous.focus()
    }
  }, [nav])

  const modal = (
    <div className="no996-nav-modal" role="presentation" data-no996-nav-modal="">
      <div className="no996-nav-modal__mask" aria-hidden="true" onClick={() => nav.closeEditor()} />
      <div
        ref={dialogRef}
        className="no996-nav-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-no996-nav-dialog=""
      >
        <NavEditor nav={nav} mode="modal" titleId={titleId} />
      </div>
    </div>
  )
  // Portal to body so the dialog always clears the shell's sidebar stacking
  // context (especially the compact mobile drawer and floating side panels).
  return typeof document === 'undefined' ? null : createPortal(modal, document.body)
}

/** `shell.overlay` occupant: renders the modal only while the nav store says it is open. */
export function NavEditorOverlay({ nav }: { nav: NavController }) {
  const snapshot = useNavSnapshot(nav)
  if (!snapshot.modalOpen) return null
  return <NavEditorModal nav={nav} />
}

/** Official settings section occupant (`settings.section`), same editor embedded. */
export function SidebarSettingsSection({ nav }: { nav: NavController }) {
  return (
    <section className="no996-nav-settings" data-no996-sidebar-settings="" aria-label="自定义侧栏">
      <NavEditor nav={nav} mode="embedded" />
    </section>
  )
}
