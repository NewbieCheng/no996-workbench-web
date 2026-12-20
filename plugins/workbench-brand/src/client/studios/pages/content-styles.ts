/**
 * Supplemental layout styles for the five content studio pages.
 *
 * Scoped under `.no996-studio` and built on the same `--st-*` tokens as
 * studios.css, so light/dark themes, focus rings and reduced-motion rules keep
 * working. Injected once per mounted tree and removed on unmount.
 */
import { useEffect } from 'react'

export const CONTENT_STYLES_CSS: string = `
.no996-studio__contentBlocks {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.no996-studio__contentBlock {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--st-border);
  border-radius: 11px;
  background: var(--st-card-soft);
}

.no996-studio__contentBlockHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  flex-wrap: wrap;
  min-width: 0;
}

.no996-studio__contentBlockTitle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--st-text);
}

.no996-studio__contentBlockMeta {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--st-faint);
  font-variant-numeric: tabular-nums;
}

.no996-studio__contentBlockActions {
  display: inline-flex;
  align-items: center;
  gap: 4px 8px;
  flex-wrap: wrap;
}

.no996-studio__contentGrid2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}

.no996-studio__contentNumber {
  max-width: 120px;
}

.no996-studio__contentToolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.no996-studio__contentSummary {
  display: flex;
  align-items: center;
  gap: 6px 10px;
  flex-wrap: wrap;
  padding: 6px 9px;
  border: 1px solid var(--st-border);
  border-radius: 9px;
  background: var(--st-card-soft);
  font-size: 11.5px;
  color: var(--st-muted);
}

.no996-studio__contentWarn {
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border: 1px solid var(--st-warn-border);
  border-radius: 6px;
  background: var(--st-warn-bg);
  color: var(--st-warn-text);
  font-size: 11px;
  font-weight: 700;
  line-height: 1.5;
}

.no996-studio__contentOk {
  color: var(--st-ok-text);
  font-size: 11px;
  font-weight: 600;
}

.no996-studio__contentTabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--st-border);
  border-radius: 9px;
  background: var(--st-card-soft);
  flex-wrap: wrap;
}

.no996-studio__contentTab {
  min-height: 28px;
  padding: 4px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--st-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.no996-studio__contentTab.is-active {
  border-color: var(--st-border);
  background: var(--st-card);
  color: var(--st-text);
  box-shadow: 0 1px 3px rgba(58, 38, 20, .06);
}

.no996-studio__contentTab:hover {
  color: var(--st-text);
}

.no996-studio__contentPreview {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--st-border);
  border-radius: 11px;
  background: var(--st-card-soft);
}

.no996-studio__contentPreviewBanner {
  margin: 0;
  padding: 6px 8px;
  border: 1px solid var(--st-warn-border);
  border-radius: 8px;
  background: var(--st-warn-bg);
  color: var(--st-warn-text);
  font-size: 11px;
  line-height: 1.55;
}

.no996-studio__contentPreviewTitle {
  margin: 0;
  font-size: 17px;
  line-height: 1.35;
  color: var(--st-text);
  overflow-wrap: anywhere;
}

.no996-studio__contentPreviewText {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: var(--st-text);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.no996-studio__contentPreviewLabel {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  color: var(--st-muted);
}

.no996-studio__contentTagList {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.no996-studio__contentTag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 2px 7px;
  border: 1px solid var(--st-border);
  border-radius: 999px;
  background: var(--st-card);
  color: var(--st-text);
  font-size: 11px;
  line-height: 1.55;
}

.no996-studio__contentTagRemove {
  display: inline-grid;
  place-items: center;
  min-width: 18px;
  min-height: 18px;
  padding: 0 2px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--st-muted);
  font-size: 12px;
  line-height: 1;
}

.no996-studio__contentTagRemove:hover {
  color: var(--st-danger-text);
}

.no996-studio__contentAddRow {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.no996-studio__contentAddRow .no996-studio__input {
  flex: 1 1 140px;
  width: auto;
  min-width: 0;
}

.no996-studio__contentInlineRow {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.no996-studio__contentRefConfirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  border: 1px solid var(--st-warn-border);
  border-radius: 9px;
  background: var(--st-warn-bg);
  color: var(--st-warn-text);
  font-size: 11.5px;
  line-height: 1.55;
}

.no996-studio__contentRefConfirm p {
  margin: 0;
}

.no996-studio__contentCharacters {
  font-size: 10.5px;
  color: var(--st-faint);
  font-variant-numeric: tabular-nums;
}

.no996-studio__contentStageNote {
  margin: 0;
  padding: 7px 9px;
  border: 1px dashed var(--st-border);
  border-radius: 9px;
  background: var(--st-card-soft);
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--st-muted);
}

body[data-ds-dark-theme] .no996-studio__contentTab.is-active {
  box-shadow: none;
}

@media (max-width: 560px) {
  .no996-studio__contentGrid2 {
    grid-template-columns: minmax(0, 1fr);
  }
  .no996-studio__contentBlockActions {
    width: 100%;
  }
  .no996-studio__contentAddRow {
    align-items: stretch;
  }
  .no996-studio__contentAddRow .no996-studio__input {
    flex: 1 1 100%;
  }
  .no996-studio__contentNumber {
    max-width: 100%;
  }
}
`

const STYLE_ATTR = 'data-no996-studio-content'

let holders = 0
let ownedNode: HTMLStyleElement | null = null

function acquireContentStyle(): () => void {
  if (typeof document === 'undefined' || !document.head) return () => {}
  if (!ownedNode && document.head.querySelector(`style[${STYLE_ATTR}]`)) {
    return () => {}
  }
  if (holders === 0) {
    const node = document.createElement('style')
    node.setAttribute(STYLE_ATTR, '')
    node.textContent = CONTENT_STYLES_CSS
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

export function useContentStyle(): void {
  useEffect(() => acquireContentStyle(), [])
}
