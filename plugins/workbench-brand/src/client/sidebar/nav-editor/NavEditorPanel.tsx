/**
 * Draft owner for the sidebar preference editor. All mutations flow through
 * pure `editor-model` helpers; a commit failure keeps the draft and reports an
 * error while `NavController` keeps the previously committed layout untouched.
 */
import { useCallback, useEffect, useId, useMemo, useState, type DragEvent } from 'react'
import {
  addableEditorEntries,
  dropEditorEntry,
  editorAddEntry,
  editorCollapsedToggle,
  editorCommitDescribedBy,
  editorDisplayIds,
  editorGroupChange,
  editorHiddenToggle,
  editorOrderedEntries,
  editorVisibleEntryCount,
  moveEditorEntry,
  sortedEditorGroups,
} from './editor-model.ts'
import { cloneNavPrefs, defaultNavPrefs, mergeNavPrefs, type NavPrefs } from '../nav.ts'
import type { NavController } from '../nav-controller.ts'
import { useNavSnapshot } from './use-nav-snapshot.ts'
import { NavEditorHeader } from './NavEditorHeader.tsx'
import { NavEditorStatus } from './NavEditorStatus.tsx'
import { NavEditorGroupsSection } from './NavEditorGroupsSection.tsx'
import { NavEditorEntriesSection } from './NavEditorEntriesSection.tsx'
import { NavEditorAddSection } from './NavEditorAddSection.tsx'
import { NavEditorFooter } from './NavEditorFooter.tsx'

export interface NavEditorProps {
  readonly nav: NavController
  readonly mode: 'modal' | 'embedded'
  readonly titleId?: string
}

export function NavEditorPanel({ nav, mode, titleId }: NavEditorProps) {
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
  const groups = useMemo(() => sortedEditorGroups(catalog.groups), [catalog])
  const orderedIds = useMemo(() => editorDisplayIds(mergedDraft, catalog), [mergedDraft, catalog])
  const orderedEntries = useMemo(() => editorOrderedEntries(orderedIds, catalog), [orderedIds, catalog])
  const addableEntries = useMemo(
    () => addableEditorEntries(catalog, mergedDraft.shortcuts),
    [catalog, mergedDraft.shortcuts],
  )
  const collapsedSet = useMemo(() => new Set(mergedDraft.collapsedIds), [mergedDraft.collapsedIds])
  const visibleCount = editorVisibleEntryCount(orderedEntries, mergedDraft)

  const updateDraft = useCallback((updater: (previous: NavPrefs) => NavPrefs) => {
    setDirty(true)
    setNotice(null)
    setSaveError(null)
    setDraft((previous) => updater(previous))
  }, [])

  const handleSetHidden = (id: string, hidden: boolean) => {
    updateDraft((previous) => editorHiddenToggle(previous, id, hidden, catalog))
  }

  const handleMove = (id: string, direction: -1 | 1) => {
    updateDraft((previous) => moveEditorEntry(previous, id, direction, catalog))
  }

  const handleGroupChange = (id: string, groupId: string) => {
    updateDraft((previous) => editorGroupChange(previous, id, groupId, catalog))
  }

  const handleToggleCollapsed = (groupId: string, collapsed: boolean) => {
    updateDraft((previous) => editorCollapsedToggle(previous, groupId, collapsed, catalog))
  }

  const handleAdd = (id: string) => {
    updateDraft((previous) => editorAddEntry(previous, id, catalog))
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
    updateDraft((previous) => dropEditorEntry(previous, source, targetId, catalog))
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

  return (
    <div className="no996-nav-editor" data-no996-nav-editor={mode}>
      <NavEditorHeader
        mode={mode}
        headingId={headingId}
        dirty={dirty}
        visibleCount={visibleCount}
        onClose={() => nav.closeEditor()}
      />
      <NavEditorStatus
        spaceStatus={snapshot.spaceStatus}
        spaceError={snapshot.spaceError}
        readSource={snapshot.readSource}
        saveError={saveError}
        notice={notice}
        errorId={errorId}
        noticeId={noticeId}
        onRetrySpace={() => { void nav.refreshSpace() }}
        onRetrySave={handleCommit}
      />
      <NavEditorGroupsSection
        generatedId={generatedId}
        groups={groups}
        orderedEntries={orderedEntries}
        draft={mergedDraft}
        collapsedSet={collapsedSet}
        onToggleCollapsed={handleToggleCollapsed}
      />
      <NavEditorEntriesSection
        generatedId={generatedId}
        orderedEntries={orderedEntries}
        groups={groups}
        draft={mergedDraft}
        collapsedSet={collapsedSet}
        draggingId={draggingId}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragStart={handleDragStart}
        onDragEnd={() => setDraggingId(null)}
        onMove={handleMove}
        onSetHidden={handleSetHidden}
        onGroupChange={handleGroupChange}
      />
      <NavEditorAddSection
        generatedId={generatedId}
        addableEntries={addableEntries}
        onAdd={handleAdd}
      />
      <NavEditorFooter
        describedBy={editorCommitDescribedBy(
          saveError !== null ? errorId : null,
          notice !== null ? noticeId : null,
        )}
        onReset={handleReset}
        onCancel={handleCancel}
        onCommit={handleCommit}
      />
    </div>
  )
}
