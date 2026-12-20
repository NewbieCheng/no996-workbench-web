/**
 * Scoped styles for the media studio pages (voice / digital human / materials).
 *
 * Every selector is scoped under `.no996-studio`, uses the shared theme tokens
 * defined by `studios.css` (with its dark-theme fallbacks), and inherits the
 * shared reduced-motion rules. The style node is ref-counted and removed on
 * unmount; colors are never hard-coded so light/dark themes follow the host.
 */
import { useEffect } from 'react'

export const MEDIA_STUDIOS_CSS = `
.no996-studio .no996-media__column { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.no996-studio .no996-media__layout--materials { grid-template-columns: minmax(0, 1fr) minmax(0, 340px); }
.no996-studio .no996-media__stack { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
.no996-studio .no996-media__counter { font-size: 11px; line-height: 1.5; color: var(--st-muted); font-variant-numeric: tabular-nums; }
.no996-studio .no996-media__counter.is-over { color: var(--st-danger-text); font-weight: 700; }
.no996-studio .no996-media__paper {
  min-height: 280px;
  font-size: 13.5px;
  line-height: 1.9;
  padding: 9px 12px;
  background-color: var(--st-input);
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0,
    transparent calc(1.9em - 1px),
    color-mix(in srgb, var(--st-border) 72%, transparent) calc(1.9em - 1px),
    color-mix(in srgb, var(--st-border) 72%, transparent) 1.9em
  );
  background-attachment: local;
}
.no996-studio .no996-media__options { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.no996-studio .no996-media__option {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--st-border);
  border-radius: 10px;
  background: var(--st-card-soft);
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease;
}
.no996-studio .no996-media__option:hover { border-color: var(--st-accent); }
.no996-studio .no996-media__option:focus-within { border-color: var(--st-accent); }
.no996-studio .no996-media__option:has(input:checked) { border-color: var(--st-accent); background: var(--st-accent-soft); }
.no996-studio .no996-media__optionCheck { flex: none; width: 15px; height: 15px; margin: 2px 0 0; accent-color: var(--st-accent); cursor: pointer; }
.no996-studio .no996-media__optionBody { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1 1 auto; }
.no996-studio .no996-media__optionBody strong { font-size: 12.5px; line-height: 1.45; color: var(--st-text); overflow-wrap: anywhere; }
.no996-studio .no996-media__optionBody small { font-size: 11px; line-height: 1.5; color: var(--st-muted); overflow-wrap: anywhere; }
.no996-studio .no996-media__tagRow { display: flex; align-items: center; gap: 4px 6px; flex-wrap: wrap; min-width: 0; }
.no996-studio .no996-media__tag {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 1px 6px;
  border-radius: 5px;
  border: 1px solid var(--st-border);
  background: var(--st-card);
  color: var(--st-muted);
  font-size: 10px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.no996-studio .no996-media__toolbar { display: flex; align-items: flex-end; gap: 8px 12px; flex-wrap: wrap; margin-bottom: 10px; }
.no996-studio .no996-media__toolbarField { flex: 1 1 240px; min-width: 0; }
.no996-studio .no996-media__segments { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.no996-studio .no996-media__segment {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid var(--st-border);
  border-radius: 11px;
  background: var(--st-card-soft);
}
.no996-studio .no996-media__segmentHead { display: flex; align-items: center; justify-content: space-between; gap: 6px 10px; flex-wrap: wrap; }
.no996-studio .no996-media__segmentTitle { font-size: 11.5px; font-weight: 700; color: var(--st-text); }
.no996-studio .no996-media__segmentActions { display: inline-flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.no996-studio .no996-media__segment .no996-media__counter { align-self: flex-end; }
.no996-studio .no996-media__selectedList { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.no996-studio .no996-media__selectedItem {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid var(--st-border);
  border-radius: 8px;
  background: var(--st-card-soft);
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--st-muted);
}
.no996-studio .no996-media__selectedItem strong { color: var(--st-text); overflow-wrap: anywhere; }
.no996-studio .no996-media__selectedText { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1 1 140px; }
.no996-studio .no996-media__issueList { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.no996-studio .no996-media__issueList li {
  padding: 6px 9px;
  border-radius: 8px;
  border: 1px solid var(--st-danger-border);
  background: var(--st-danger-bg);
  color: var(--st-danger-text);
  font-size: 11.5px;
  line-height: 1.5;
}
.no996-studio .no996-media__emptyActions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
@media (max-width: 860px) {
  .no996-studio .no996-media__layout--materials { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .no996-studio .no996-media__option { padding: 8px; }
  .no996-studio .no996-media__paper { min-height: 220px; }
  .no996-studio .no996-media__segmentActions { width: 100%; }
  .no996-studio .no996-media__selectedItem { align-items: stretch; }
}
`

const STYLE_ATTR = 'data-no996-media-pages'

let holders = 0
let ownedNode: HTMLStyleElement | null = null

function acquireMediaStyle(): () => void {
  if (typeof document === 'undefined' || !document.head) return () => {}
  if (!ownedNode && document.head.querySelector(`style[${STYLE_ATTR}]`)) {
    return () => {}
  }
  if (holders === 0) {
    const node = document.createElement('style')
    node.setAttribute(STYLE_ATTR, '')
    node.textContent = MEDIA_STUDIOS_CSS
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

export function useMediaStyle(inject = true): void {
  useEffect(() => {
    if (!inject) return undefined
    return acquireMediaStyle()
  }, [inject])
}
