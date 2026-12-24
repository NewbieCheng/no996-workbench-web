/**
 * Controlled 分组 section: per-group member counts, fold switch and hint.
 */
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { NavEntryDef, NavGroupDef, NavPrefs } from '../nav.ts'
import { GroupGlyph } from './nav-editor-icons.tsx'

export interface NavEditorGroupsSectionProps {
  readonly generatedId: string
  readonly groups: readonly NavGroupDef[]
  readonly orderedEntries: readonly NavEntryDef[]
  readonly draft: NavPrefs
  readonly collapsedSet: ReadonlySet<string>
  readonly onToggleCollapsed: (groupId: string, collapsed: boolean) => void
}

export function NavEditorGroupsSection({
  generatedId,
  groups,
  orderedEntries,
  draft,
  collapsedSet,
  onToggleCollapsed,
}: NavEditorGroupsSectionProps) {
  return (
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
          const members = orderedEntries.filter((entry) => draft.groupById[entry.id] === group.id)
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
              <Pressable
                role="switch"
                aria-checked={collapsed}
                aria-label={`收起分组「${group.label}」`}
                title={collapsed ? '展开分组' : '收起分组'}
                className="no996-nav-editor__switch"
                onClick={() => onToggleCollapsed(group.id, !collapsed)}
              >
                <span className="no996-nav-editor__switchTrack" aria-hidden="true">
                  <span className="no996-nav-editor__switchThumb" />
                </span>
              </Pressable>
            </div>
          )
        })}
      </div>
      <p className="no996-nav-editor__hint">
        官方侧栏当前为平面入口列表：收起分组时，组内入口会从左侧栏隐藏，展开后恢复；可在任意一项的「分组」中移动到其他分组。
      </p>
    </section>
  )
}
