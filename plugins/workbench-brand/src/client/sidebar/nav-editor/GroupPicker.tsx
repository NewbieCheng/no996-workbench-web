/**
 * Custom accessible group picker used inside entry rows (no native select).
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { NavGroupDef } from '../nav.ts'
import { GroupGlyph } from './nav-editor-icons.tsx'

export interface GroupPickerProps {
  readonly entryId: string
  readonly entryLabel: string
  readonly value: string
  readonly groups: readonly NavGroupDef[]
  readonly onSelect: (groupId: string) => void
}

export function GroupPicker({ entryId, entryLabel, value, groups, onSelect }: GroupPickerProps) {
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
      <Pressable
        ref={triggerRef}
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
      </Pressable>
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
              <Pressable
                key={group.id}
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
              </Pressable>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
