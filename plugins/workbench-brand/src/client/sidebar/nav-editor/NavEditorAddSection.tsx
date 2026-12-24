/**
 * Controlled 添加入口 section: optional catalog entries not yet in shortcuts.
 */
import { Plus } from 'lucide-react'
import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { NavEntryDef } from '../nav.ts'
import { EntryGlyph } from './nav-editor-icons.tsx'

export interface NavEditorAddSectionProps {
  readonly generatedId: string
  readonly addableEntries: readonly NavEntryDef[]
  readonly onAdd: (id: string) => void
}

export function NavEditorAddSection({ generatedId, addableEntries, onAdd }: NavEditorAddSectionProps) {
  return (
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
              <Button
                variant="outline"
                className="no996-nav-editor__btn no996-nav-editor__btn--small no996-nav-editor__btn--add"
                data-no996-nav-add={entry.id}
                onClick={() => onAdd(entry.id)}
                icon={<Plus size={13} strokeWidth={2} aria-hidden="true" />}
              >
                添加
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
