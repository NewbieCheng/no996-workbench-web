/**
 * Page-scoped styles for the visual studio pages. All selectors are scoped
 * under `.no996-visual` inside `.no996-studio` and reuse the shared studio
 * theme tokens (including the dark-theme overrides in studios.css).
 */
import { useEffect } from 'react'

export const VISUAL_CSS = `
.no996-visual {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.no996-visual__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr);
  gap: 16px;
  align-items: start;
}

.no996-visual__col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.no996-visual__form {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}

.no996-visual__sectionLabel {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
  font-size: 12px;
  font-weight: 700;
  color: var(--st-text);
}

.no996-visual__sectionHint {
  margin: 0;
  font-size: 11px;
  line-height: 1.55;
  color: var(--st-muted);
}

.no996-visual__fieldRow {
  display: flex;
  align-items: flex-end;
  gap: 7px;
  flex-wrap: wrap;
  min-width: 0;
}

.no996-visual__fieldRow > .no996-studio__field,
.no996-visual__fieldRow > select,
.no996-visual__fieldRow > input {
  flex: 1 1 180px;
  min-width: 0;
}

.no996-visual__fieldRow > .no996-studio__btn {
  flex: none;
}

.no996-visual__optionGrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.no996-visual__option {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--st-border);
  border-radius: 10px;
  background: var(--st-card-soft);
  color: var(--st-text);
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease;
}

.no996-visual__option:hover {
  border-color: var(--st-accent);
}

.no996-visual__option.is-selected {
  border-color: var(--st-accent);
  background: var(--st-accent-soft);
}

.no996-visual__option:focus-within {
  border-color: var(--st-accent);
}

.no996-visual__option input[type="radio"] {
  flex: none;
  width: 15px;
  height: 15px;
  margin: 2px 0 0;
  accent-color: var(--st-accent);
}

.no996-visual__optionText {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.no996-visual__optionText b {
  font-size: 12px;
  line-height: 1.45;
}

.no996-visual__optionText small {
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--st-muted);
}

.no996-visual__refList {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.no996-visual__refItem {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 7px 10px;
  flex-wrap: wrap;
  min-width: 0;
  padding: 7px 9px;
  border: 1px solid var(--st-border);
  border-radius: 10px;
  background: var(--st-card-soft);
}

.no996-visual__refMain {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 170px;
  min-width: 0;
}

.no996-visual__refLabel {
  font-size: 12px;
  font-weight: 650;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.no996-visual__meta {
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--st-muted);
  overflow-wrap: anywhere;
}

.no996-visual__refActions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  flex: none;
}

.no996-visual__refItem > .no996-studio__confirm {
  flex: 1 1 100%;
}

.no996-visual__emptyInline {
  margin: 0;
  padding: 8px 10px;
  border: 1px dashed var(--st-border);
  border-radius: 9px;
  background: var(--st-card-soft);
  color: var(--st-muted);
  font-size: 11.5px;
  line-height: 1.55;
}

.no996-visual__inlineError {
  margin: 0;
  color: var(--st-danger-text);
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.5;
}

.no996-visual__status {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  flex-wrap: wrap;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--st-border);
  border-radius: 10px;
  background: var(--st-card-soft);
  color: var(--st-muted);
  font-size: 11.5px;
  line-height: 1.55;
}

.no996-visual__status > span {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.no996-visual__status .no996-studio__spinner {
  flex: none;
  margin-top: 3px;
}

.no996-visual__status.is-sending {
  border-color: color-mix(in srgb, var(--st-accent) 40%, var(--st-border));
  background: var(--st-accent-soft);
  color: var(--st-text);
}

.no996-visual__status.is-done {
  border-color: var(--st-ok-border);
  background: var(--st-ok-bg);
  color: var(--st-ok-text);
}

.no996-visual__status.is-error {
  border-color: var(--st-danger-border);
  background: var(--st-danger-bg);
  color: var(--st-danger-text);
}

.no996-visual__status.is-cancelled {
  border-color: var(--st-warn-border);
  background: var(--st-warn-bg);
  color: var(--st-warn-text);
}

.no996-visual__summaryList {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.no996-visual__summaryRow {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
  flex-wrap: wrap;
  min-width: 0;
  font-size: 11.5px;
  line-height: 1.5;
}

.no996-visual__summaryRow span {
  color: var(--st-muted);
}

.no996-visual__summaryRow b {
  font-weight: 600;
  color: var(--st-text);
  text-align: right;
  overflow-wrap: anywhere;
  min-width: 0;
}

.no996-visual__carriedList {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.no996-visual__carriedItem {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  padding: 6px 8px;
  border: 1px solid var(--st-border);
  border-radius: 8px;
  background: var(--st-card);
  font-size: 11.5px;
  line-height: 1.5;
}

.no996-visual__carriedItem b {
  font-size: 11px;
  color: var(--st-accent);
}

.no996-visual__carriedItem span {
  overflow-wrap: anywhere;
}

.no996-visual__screenList {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.no996-visual__screen {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 9px 10px 10px;
  border: 1px solid var(--st-border);
  border-radius: 11px;
  background: var(--st-card-soft);
}

.no996-visual__screenHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
}

.no996-visual__screenTitle {
  font-size: 12px;
  font-weight: 700;
  color: var(--st-text);
}

.no996-visual__screenActions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}

.no996-visual__screenGrid {
  display: grid;
  grid-template-columns: minmax(0, 160px) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}

.no996-visual__checkRow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--st-text);
}

.no996-visual__checkRow input[type="checkbox"] {
  width: 15px;
  height: 15px;
  accent-color: var(--st-accent);
}

.no996-visual__cardHeadRow {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
}

.no996-visual__asideFoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 10px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px dashed var(--st-border);
}

.no996-visual__disclosureBody {
  padding-top: 9px;
}

@media (max-width: 860px) {
  .no996-visual__layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .no996-visual__optionGrid {
    grid-template-columns: minmax(0, 1fr);
  }
  .no996-visual__fieldRow {
    align-items: stretch;
    flex-direction: column;
  }
  .no996-visual__fieldRow > .no996-studio__btn {
    width: 100%;
  }
  .no996-visual__screenGrid {
    grid-template-columns: minmax(0, 1fr);
  }
  .no996-visual__screenActions {
    width: 100%;
  }
  .no996-visual__refActions {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .no996-visual *,
  .no996-visual *::before,
  .no996-visual *::after {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
  }
  .no996-visual .no996-studio__spinner {
    animation: none;
  }
}
`

const STYLE_ATTR = 'data-no996-visual-pages'
let holders = 0
let ownedNode: HTMLStyleElement | null = null

function acquireVisualStyle(): () => void {
  if (typeof document === 'undefined' || !document.head) return () => {}
  if (!ownedNode && document.head.querySelector(`style[${STYLE_ATTR}]`)) {
    return () => {}
  }
  if (holders === 0) {
    const node = document.createElement('style')
    node.setAttribute(STYLE_ATTR, '')
    node.textContent = VISUAL_CSS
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

export function useVisualStyle(inject = true): void {
  useEffect(() => {
    if (!inject) return undefined
    return acquireVisualStyle()
  }, [inject])
}
