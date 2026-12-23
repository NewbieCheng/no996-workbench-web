/**
 * Mounted-lifetime browser hooks for the sidebar shell. Each effect attaches
 * listeners only while needed and removes them on cleanup/unmount.
 */
import { useEffect, useRef, useState, type RefObject } from 'react'
import type { SidebarSpaceInfo } from './sidebar-config.ts'

/** Read the current space context; ignore stale responses after unmount. */
export function useSidebarSpaceInfo(): SidebarSpaceInfo | null {
  const [spaceInfo, setSpaceInfo] = useState<SidebarSpaceInfo | null>(null)
  useEffect(() => {
    let active = true
    fetch('/local/v1/space/context', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || data.ok !== true || !data.spaceId) return
        setSpaceInfo({
          spaceId: String(data.spaceId),
          label: String(data.label || data.spaceId),
          controlOrigin: String(data.controlOrigin || ''),
        })
      })
      .catch(() => {})
    return () => { active = false }
  }, [])
  return spaceInfo
}

/** Ctrl/Cmd+K opens the command palette and focuses its input. */
export function useSearchShortcut(onOpen: () => void): void {
  const handlerRef = useRef(onOpen)
  handlerRef.current = onOpen
  useEffect(() => {
    const onGlobalKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        handlerRef.current()
      }
    }
    document.addEventListener('keydown', onGlobalKey)
    return () => document.removeEventListener('keydown', onGlobalKey)
  }, [])
}

export interface DismissableLayersOptions {
  readonly anyOpen: boolean
  readonly onOutsidePointerDown: (target: Node) => void
  readonly onEscape: () => void
}

/** Close open popovers on outside mousedown or Escape, cleaning up together. */
export function useDismissableLayers({ anyOpen, onOutsidePointerDown, onEscape }: DismissableLayersOptions): void {
  const handlersRef = useRef({ onOutsidePointerDown, onEscape })
  handlersRef.current = { onOutsidePointerDown, onEscape }
  useEffect(() => {
    if (!anyOpen) return undefined
    const onPointerDown = (event: MouseEvent) => {
      handlersRef.current.onOutsidePointerDown(event.target as Node)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') handlersRef.current.onEscape()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [anyOpen])
}

/** Convenience type for refs forwarded into controlled sidebar chrome. */
export type SidebarElementRef = RefObject<HTMLElement>
