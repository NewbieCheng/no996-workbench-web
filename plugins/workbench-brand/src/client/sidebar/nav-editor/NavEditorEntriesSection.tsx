/**
 * Controlled 侧栏入口 section: ordered draggable rows with visibility switch,
 * group picker and keyboard-accessible move-up/move-down buttons.
 */
import type { DragEvent } from 'react'
import { ChevronDown, ChevronUp, EyeOff, GripVertical } from 'lucide-react'
import type { NavEntryDef, NavGroupDef, NavPrefs } from '../nav.ts'
import { EntryGlyph } from './nav-editor-icons.tsx'
import { GroupPicker } from './GroupPicker.tsx'

export interface NavEditorEntriesSectionProps {
  readonly generatedId: string
  readonly orderedEntries: readonly NavEntryDef[]
  readonly groups: readonly NavGroupDef[]
  readonly draft: NavPrefs
  readonly collapsedSet: ReadonlySet<string>
  readonly draggingId: string | null
  readonly onDragOver: (event: DragEvent<HTMLLIElement>) => void
  readonly onDrop: (event: DragEvent<HTMLLIElement>, targetId: string) => void
  readonly onDragStart: (event: DragEvent<HTMLElement>, id: string) => void
  readonly onDragEnd: () => void
  readonly onMove: (id: string, direction: -1 | 1) => void
  readonly onSetHidden: (id: string, hidden: boolean) => void
  readonly onGroupChange: (id: string, groupId: string) => void
}

export function NavEditorEntriesSection({
  generatedId,
  orderedEntries,
  groups,
  draft,
  collapsedSet,
  draggingId,
  onDragOver,
  onDrop,
  onDragStart,
  onDragEnd,
  onMove,
  onSetHidden,
  onGroupChange,
}: NavEditorEntriesSectionProps) {
  return (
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
            const hidden = draft.hiddenBusinessIds.includes(entry.id)
            const groupId = draft.groupById[entry.id] ?? ''
            const groupCollapsed = collapsedSet.has(groupId)
            const stateLabel = hidden ? '已隐藏' : groupCollapsed ? '分组已收起' : null
            return (
              <li
                key={entry.id}
                className={`no996-nav-editor__item${draggingId === entry.id ? ' is-dragging' : ''}${stateLabel !== null ? ' is-hidden' : ''}`}
                data-no996-nav-item={entry.id}
                data-no996-nav-entry-group={groupId}
                onDragOver={onDragOver}
                onDrop={(event) => onDrop(event, entry.id)}
              >
                <span
                  className="no996-nav-editor__handle"
                  draggable
                  aria-hidden="true"
                  title="拖动排序"
                  data-no996-nav-drag={entry.id}
                  onDragStart={(event) => onDragStart(event, entry.id)}
                  onDragEnd={onDragEnd}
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
                      onSelect={(nextGroup) => onGroupChange(entry.id, nextGroup)}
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
                    onClick={() => onSetHidden(entry.id, !hidden)}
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
                      onClick={() => onMove(entry.id, -1)}
                      disabled={index === 0}
                      aria-label={`上移「${entry.label}」`}
                      title="上移"
                    >
                      <ChevronUp size={15} strokeWidth={1.9} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="no996-nav-editor__iconBtn"
                      onClick={() => onMove(entry.id, 1)}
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
  )
}
