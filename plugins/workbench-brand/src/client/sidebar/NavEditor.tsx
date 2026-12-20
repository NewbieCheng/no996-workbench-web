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
import type { DragEvent } from 'react'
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
  type NavPrefs,
} from './nav.ts'
import type { NavController, NavSnapshot } from './nav-controller.ts'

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

  const updateDraft = useCallback((updater: (previous: NavPrefs) => NavPrefs) => {
    setDirty(true)
    setNotice(null)
    setSaveError(null)
    setDraft((previous) => updater(previous))
  }, [])

  const handleToggleHidden = (id: string, visible: boolean) => {
    updateDraft((previous) => setNavHidden(previous, id, !visible, catalog))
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
        <h2 id={headingId} className="no996-nav-editor__title">自定义侧栏</h2>
        <p className="no996-nav-editor__lead">
          调整左侧业务入口的显隐、顺序与分组。这里只管理已装配的业务入口；原生对话、插件管理、自动化、设置与相邻插件入口保持可达。隐藏入口不会停用插件或删除项目。
        </p>
      </header>

      {spaceStatus === 'loading' ? (
        <p className="no996-nav-editor__status" role="status" data-no996-nav-space-status="loading">正在读取当前空间标识…</p>
      ) : null}
      {spaceStatus === 'error' && snapshot.spaceError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" data-no996-nav-space-error="">
          <span>读取当前空间标识失败：{snapshot.spaceError}。未取得稳定空间 ID 前不会读取或写入其他空间的偏好。</span>
          <button type="button" className="no996-nav-editor__btn no996-nav-editor__btn--small" onClick={() => { void nav.refreshSpace() }}>
            重试读取空间信息
          </button>
        </div>
      ) : null}
      {readHint !== null && spaceStatus === 'ready' ? (
        <p className="no996-nav-editor__status" role="status" data-no996-nav-read-hint="">{readHint}</p>
      ) : null}
      {saveError !== null ? (
        <div className="no996-nav-editor__alert" role="alert" id={errorId} data-no996-nav-save-error="">
          <span>{saveError}。草稿与当前生效布局均已保留。</span>
          <button type="button" className="no996-nav-editor__btn no996-nav-editor__btn--small" onClick={handleCommit}>
            重试保存
          </button>
        </div>
      ) : null}
      {notice !== null ? (
        <p className="no996-nav-editor__status no996-nav-editor__status--ok" role="status" id={noticeId} data-no996-nav-notice="">{notice}</p>
      ) : null}

      <fieldset className="no996-nav-editor__groups">
        <legend>分组</legend>
        <div className="no996-nav-editor__groupList">
          {groups.map((group) => {
            const members = orderedEntries.filter((entry) => mergedDraft.groupById[entry.id] === group.id)
            const collapsed = mergedDraft.collapsedIds.includes(group.id)
            return (
              <label key={group.id} className="no996-nav-editor__check" data-no996-nav-group={group.id}>
                <input
                  type="checkbox"
                  checked={collapsed}
                  onChange={(event) => handleToggleCollapsed(group.id, event.target.checked)}
                  aria-label={`收起分组「${group.label}」`}
                />
                <span>收起「{group.label}」</span>
                <small>{members.length} 项</small>
              </label>
            )
          })}
        </div>
        <p className="no996-nav-editor__hint">
          官方侧栏当前为平面入口列表：收起分组时，组内入口会从左侧栏隐藏，展开后恢复；可在任意一项的「分组」中移动到其他分组。
        </p>
      </fieldset>

      <fieldset className="no996-nav-editor__list">
        <legend>侧栏入口</legend>
        {orderedEntries.length === 0 ? (
          <p className="no996-nav-editor__hint">当前没有可管理的入口。</p>
        ) : (
          <ol className="no996-nav-editor__items">
            {orderedEntries.map((entry, index) => {
              const hidden = mergedDraft.hiddenBusinessIds.includes(entry.id)
              const groupId = mergedDraft.groupById[entry.id] ?? ''
              const groupCollapsed = mergedDraft.collapsedIds.includes(groupId)
              const stateLabel = hidden ? '已隐藏' : groupCollapsed ? '所属分组已收起' : null
              const groupLabel = navGroupById(groupId, catalog)?.label ?? groupId
              return (
                <li
                  key={entry.id}
                  className={`no996-nav-editor__item${draggingId === entry.id ? ' is-dragging' : ''}${stateLabel !== null ? ' is-hidden' : ''}`}
                  data-no996-nav-item={entry.id}
                  onDragOver={handleDragOver}
                  onDrop={(event) => handleDrop(event, entry.id)}
                >
                  <span
                    className="no996-nav-editor__handle"
                    draggable
                    aria-hidden="true"
                    title="拖动排序"
                    onDragStart={(event) => handleDragStart(event, entry.id)}
                    onDragEnd={() => setDraggingId(null)}
                  >⋮⋮</span>
                  <label className="no996-nav-editor__show">
                    <input
                      type="checkbox"
                      checked={!hidden}
                      onChange={(event) => handleToggleHidden(entry.id, event.target.checked)}
                      aria-label={`在侧栏显示「${entry.label}」`}
                    />
                    <span className="no996-nav-editor__itemText">
                      <strong>{entry.label}</strong>
                      <small>{entry.description}{groupCollapsed && !hidden ? ' · 所属分组已收起' : ''}{hidden ? ' · 已隐藏' : ''}</small>
                    </span>
                  </label>
                  <label className="no996-nav-editor__groupPick">
                    <span>分组</span>
                    <select
                      value={groupId}
                      onChange={(event) => handleGroupChange(entry.id, event.target.value)}
                      aria-label={`「${entry.label}」移到分组`}
                    >
                      {groups.map((group) => <option key={group.id} value={group.id}>{group.label}</option>)}
                    </select>
                  </label>
                  <span className="no996-nav-editor__secondLine">
                    <small className="no996-nav-editor__state">{stateLabel ?? `当前分组：${groupLabel}`}</small>
                    <span className="no996-nav-editor__move">
                      <button
                        type="button"
                        className="no996-nav-editor__iconBtn"
                        onClick={() => handleMove(entry.id, -1)}
                        disabled={index === 0}
                        aria-label={`上移「${entry.label}」`}
                        title="上移"
                      >↑</button>
                      <button
                        type="button"
                        className="no996-nav-editor__iconBtn"
                        onClick={() => handleMove(entry.id, 1)}
                        disabled={index === orderedEntries.length - 1}
                        aria-label={`下移「${entry.label}」`}
                        title="下移"
                      >↓</button>
                    </span>
                  </span>
                </li>
              )
            })}
          </ol>
        )}
      </fieldset>

      <fieldset className="no996-nav-editor__add">
        <legend>添加入口</legend>
        {addableEntries.length === 0 ? (
          <p className="no996-nav-editor__hint">
            当前空间没有额外可添加的已授权业务入口。这里只接受已装配且可用的业务页、插件面板、项目快捷方式与收藏面板的稳定 ID，不接受自由脚本、网址或路径，也不复制已有条目。
          </p>
        ) : (
          <ul className="no996-nav-editor__addList">
            {addableEntries.map((entry) => (
              <li key={entry.id}>
                <span><strong>{entry.label}</strong><small>{entry.description}</small></span>
                <button
                  type="button"
                  className="no996-nav-editor__btn no996-nav-editor__btn--small"
                  data-no996-nav-add={entry.id}
                  onClick={() => handleAdd(entry.id)}
                >添加</button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <footer className="no996-nav-editor__footer">
        <button
          type="button"
          className="no996-nav-editor__btn"
          onClick={handleReset}
          data-no996-nav-action="reset"
        >恢复默认</button>
        <span className="no996-nav-editor__footerEnd">
          <button
            type="button"
            className="no996-nav-editor__btn"
            onClick={handleCancel}
            data-no996-nav-action="cancel"
          >取消</button>
          <button
            type="button"
            className="no996-nav-editor__btn no996-nav-editor__btn--primary"
            onClick={handleCommit}
            data-no996-nav-action="done"
            aria-describedby={saveError !== null ? errorId : undefined}
          >完成</button>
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
        event.preventDefault()
        event.stopPropagation()
        nav.closeEditor()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (dialog === null) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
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

  return (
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
