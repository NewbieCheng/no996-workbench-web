/**
 * Plugin-owned studio stylesheet.
 *
 * `StudioHost`/`StudioFrame` inject one ref-counted `<style data-no996-studios>`
 * while mounted, so embedding the module needs no build entry change; the node
 * is removed on unmount. Hosts may also merge `STUDIOS_CSS` into their own
 * plugin-owned style node and pass `injectStyle={false}` to avoid a duplicate.
 */
import { useEffect } from 'react'
import studiosCss from './studios.css'

export const STUDIOS_CSS: string = studiosCss

const STYLE_ATTR = 'data-no996-studios'

let holders = 0
let ownedNode: HTMLStyleElement | null = null

function acquireStudioStyle(): () => void {
  if (typeof document === 'undefined' || !document.head) return () => {}
  // Another bundle layer (e.g. the plugin's main style node) may already own the CSS.
  if (!ownedNode && document.head.querySelector(`style[${STYLE_ATTR}]`)) {
    return () => {}
  }
  if (holders === 0) {
    const node = document.createElement('style')
    node.setAttribute(STYLE_ATTR, '')
    node.textContent = STUDIOS_CSS
    document.head.appendChild(node)
    ownedNode = node
  }
  holders += 1
  let released = false
  return () => {
    if (released) return
    released = true
    holders = Math.max(0, holders - 1)
    if (holders === 0) {
      ownedNode?.remove()
      ownedNode = null
    }
  }
}

export function useStudioStyle(inject = true): void {
  useEffect(() => {
    if (!inject) return undefined
    return acquireStudioStyle()
  }, [inject])
}
