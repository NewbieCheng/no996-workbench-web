import { ChevronDown, Star } from 'lucide-react'
import { useRef, type KeyboardEvent, type RefObject } from 'react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { DISPLAY_MODE_ICONS } from './navigation.ts'
import { DISPLAY_MODE_OPTIONS, type DisplayMode, type Stage3Mode } from './config.ts'

export interface ViewMenuProps {
  readonly mode: Stage3Mode
  readonly lastDisplayMode: DisplayMode
  readonly defaultMode: Stage3Mode
  readonly open: boolean
  readonly menuRef: RefObject<HTMLDivElement>
  readonly onToggle: () => void
  readonly onSelectMode: (id: DisplayMode) => void
  readonly onSetDefaultMode: (id: DisplayMode) => void
}

/** Controlled display-mode menu and default star. */
export function ViewMenu({
  mode,
  lastDisplayMode,
  defaultMode,
  open,
  menuRef,
  onToggle,
  onSelectMode,
  onSetDefaultMode,
}: ViewMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const entry = DISPLAY_MODE_OPTIONS.find(([id]) => id === (mode === 'team' ? lastDisplayMode : mode)) ?? DISPLAY_MODE_OPTIONS[0]
  const EntryIcon = DISPLAY_MODE_ICONS[entry[0]]
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !open) return
    event.preventDefault()
    event.stopPropagation()
    onToggle()
    triggerRef.current?.focus()
  }
  return (
    <div className="no996-s3__moreWrap no996-s3__viewWrap" ref={menuRef} onKeyDown={onKeyDown}>
      <Pressable
        ref={triggerRef}
        id={`no996-s3-tab-${lastDisplayMode}`}
        data-stage3-mode-tab={lastDisplayMode}
        data-active={mode !== 'team' ? 'true' : 'false'}
        className={`no996-s3__mode${mode !== 'team' ? ' is-active' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
      >
        <EntryIcon size={14} />
        <span>{entry[1]}</span>
        <ChevronDown size={13} strokeWidth={2} style={{ opacity: 0.85, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }} />
      </Pressable>
      {open ? (
        <div className="no996-s3__archPop no996-s3__viewPop" role="menu" aria-label="切换展示形式">
          <div className="no996-s3__archPopHead">
            <strong>展示形式</strong>
            <span>点星标设为默认</span>
          </div>
          <div className="no996-s3__archList">
            {DISPLAY_MODE_OPTIONS.map(([id, label, desc]) => {
              const isActive = mode === id
              const isDefault = defaultMode === id
              const Icon = DISPLAY_MODE_ICONS[id]
              return (
                <div key={id} className={`no996-s3__viewRow${isActive ? ' is-selected' : ''}`}>
                  <Pressable
                    role="menuitemradio"
                    aria-checked={isActive}
                    className="no996-s3__viewRowMain"
                    onClick={() => onSelectMode(id)}
                  >
                    <span className="no996-s3__archItemIcon" aria-hidden="true">
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    <span className="no996-s3__archItemBody">
                      <span className="no996-s3__archItemTitle">
                        <strong>{label}</strong>
                        {isDefault ? <span className="no996-s3__archDefaultBadge">默认</span> : null}
                      </span>
                      <span className="no996-s3__archItemDesc">{desc}</span>
                    </span>
                  </Pressable>
                  <Pressable
                    className={`no996-s3__starBtn${isDefault ? ' is-default' : ''}`}
                    aria-label={isDefault ? `${label}已是默认视图` : `将${label}设为默认视图`}
                    title={isDefault ? '当前默认视图' : '设为默认视图'}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSetDefaultMode(id)
                    }}
                  >
                    <Star size={14} strokeWidth={1.9} fill={isDefault ? 'currentColor' : 'none'} />
                  </Pressable>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
