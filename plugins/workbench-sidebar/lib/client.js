window.__ModuleLoader__.load({ id: "@no996/workbench-sidebar", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_dsh_client_store = require("@deepseek-ai/dsh-client-store");
var import_dsh_client_ui_slots = require("@deepseek-ai/dsh-client-ui-slots");

// src/client/sidebar.css
var sidebar_default = `/* L4 Fork Sidebar \u2014 No996 Design Kit (Light & Dark Liquid Glass).
 * Native React layout, drag-and-drop card indicators, 64px collapsed rail,
 * always-visible \`+\` button on native workspace rows, zero right-edge seam. */

.no996-l4-sidebar {
  --no996-sb-primary: var(--dsw-alias-brand-primary, #ff6400);
  --no996-sb-fg: var(--dsw-alias-label-primary, #0a0b0d);
  --no996-sb-muted: var(--dsw-alias-label-secondary, #63666e);
  --no996-sb-border: var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.07));
  --no996-sb-hover: var(--dsw-alias-interactive-bg-hover, rgba(5, 29, 67, 0.05));
  --no996-sb-glass: var(--dsw-specific-sidebar-fill);
  --no996-sb-inner: rgba(255, 255, 255, 0.72);
  --no996-sb-shadow: rgba(9, 9, 11, 0.08);
  --no996-sb-thumb: rgba(9, 9, 11, 0.14);

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  width: 100%;
  flex: 1 1 auto;
  background: transparent;
  color: var(--no996-sb-fg);
  font-family: 'Alibaba PuHuiTi', var(--dsw-font-family, -apple-system, BlinkMacSystemFont, sans-serif);
  /* Seam-free edge: contrast between sidebar and rounded main card creates hierarchy */
  border-right: 0;
  box-shadow: none;
  user-select: none;
  transition: width 180ms cubic-bezier(0.32, 0.72, 0, 1), background-color 180ms ease, color 180ms ease;
}

body[data-ds-dark-theme] .no996-l4-sidebar {
  --no996-sb-border: var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.08));
  --no996-sb-hover: var(--dsw-alias-interactive-bg-hover, rgba(255, 255, 255, 0.07));
  --no996-sb-glass: var(--dsw-specific-sidebar-fill);
  --no996-sb-inner: rgba(255, 255, 255, 0.08);
  --no996-sb-shadow: rgba(0, 0, 0, 0.45);
  --no996-sb-thumb: rgba(255, 255, 255, 0.16);
}

.no996-l4-sidebar.is-rail {
  width: 100%;
  align-items: center;
}

.no996-l4-sidebar *,
.no996-l4-sidebar *::before,
.no996-l4-sidebar *::after {
  box-sizing: border-box;
}

/* Header \u2014 slightly taller to showcase the larger 28px brand logo */
.no996-l4-sidebar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 58px;
  padding: 0 10px 0 12px;
  flex: 0 0 auto;
}

.no996-l4-sidebar.is-rail .no996-l4-sidebar__header {
  width: 100%;
  justify-content: center;
  padding: 0;
}

.no996-l4-sidebar__brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1 1 auto;
  height: 34px;
  padding: 0 6px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  overflow: hidden;
  transition: background-color 140ms ease;
}

.no996-l4-sidebar__brand:hover {
  background: var(--no996-sb-hover);
}

.no996-l4-sidebar__toggle {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--no996-sb-muted);
  cursor: pointer;
  flex: 0 0 auto;
  transition: background-color 140ms ease, color 140ms ease;
}

.no996-l4-sidebar__toggle:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-sidebar.is-rail .no996-l4-sidebar__toggle .no996-l4-sidebar__toggleGlyph { display: none; }
.no996-l4-sidebar.is-rail .no996-l4-sidebar__toggle:hover .no996-l4-sidebar__railMark { display: none; }
.no996-l4-sidebar.is-rail .no996-l4-sidebar__toggle:hover .no996-l4-sidebar__toggleGlyph { display: inline-flex; }

.no996-l4-sidebar__railMark,
.no996-l4-sidebar__toggleGlyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 0;
}

/* Header actions: search icon + ChatGPT/Codex-style [ \u5DE5\u4F5C\u53F0 \u25BE ] switcher */
.no996-l4-headerActions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: 0 0 auto;
}

.no996-l4-headerIconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--no996-sb-muted);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.no996-l4-headerIconBtn:hover,
.no996-l4-headerIconBtn.is-active {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-viewSelect {
  position: relative;
  flex: 0 0 auto;
}

.no996-l4-viewSelect__trigger {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 7px 0 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--no996-sb-fg);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.no996-l4-viewSelect__leadIcon {
  flex: 0 0 auto;
  color: var(--no996-sb-muted);
}

.no996-l4-viewSelect__itemLeft {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.no996-l4-viewSelect__itemIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 8px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--no996-sb-muted);
}

.no996-l4-viewSelect__item.is-selected .no996-l4-viewSelect__itemIcon {
  background: var(--dsw-alias-interactive-bg-active);
  color: var(--dsw-alias-brand-primary);
}

.no996-l4-viewSelect__trigger:hover,
.no996-l4-viewSelect__trigger.is-open {
  background: var(--no996-sb-hover);
}

.no996-l4-viewSelect__caret {
  color: var(--no996-sb-muted);
  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-viewSelect__trigger.is-open .no996-l4-viewSelect__caret {
  transform: rotate(180deg);
}

@keyframes no996PopoverIn {
  from {
    opacity: 0;
    transform: translateY(-5px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes no996TabIn {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.no996-l4-viewSelect__menu {
  position: absolute;
  top: 34px;
  right: 0;
  width: 224px;
  padding: 6px;
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 14px 36px rgba(9, 9, 11, 0.14), 0 2px 6px rgba(9, 9, 11, 0.05);
  z-index: 160;
  display: flex;
  flex-direction: column;
  gap: 2px;
  transform-origin: top right;
  animation: no996PopoverIn 160ms cubic-bezier(0.16, 1, 0.3, 1);
}

body[data-ds-dark-theme] .no996-l4-viewSelect__menu {
  background: var(--dsw-alias-bg-overlay);
  border-color: var(--dsw-alias-border-l2);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35);
}

.no996-l4-viewSelect__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 9px 11px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--no996-sb-fg);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease;
}

.no996-l4-viewSelect__item:hover {
  background: var(--no996-sb-hover);
}

.no996-l4-viewSelect__item.is-selected {
  background: rgba(5, 29, 67, 0.045);
}

body[data-ds-dark-theme] .no996-l4-viewSelect__item.is-selected {
  background: rgba(255, 255, 255, 0.07);
}

.no996-l4-viewSelect__itemText {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.no996-l4-viewSelect__itemTitle {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.25;
  color: var(--no996-sb-fg);
}

.no996-l4-viewSelect__item.is-selected .no996-l4-viewSelect__itemTitle {
  font-weight: 600;
}

.no996-l4-viewSelect__itemSub {
  font-size: 11.5px;
  line-height: 1.3;
  color: var(--no996-sb-muted);
}

.no996-l4-viewSelect__check {
  flex: 0 0 auto;
  color: var(--no996-sb-fg);
}

/* Smooth collapsible search bar inside \u5DE5\u4F5C\u53F0 tab */
.no996-l4-searchSlot {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  margin-bottom: 0;
  transition:
    grid-template-rows 220ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 160ms ease,
    margin-bottom 220ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-searchSlot.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
  margin-bottom: 6px;
}

.no996-l4-searchSlot__inner {
  overflow: hidden;
}

.no996-l4-searchBox {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 8px 0 10px;
  margin: 0 2px;
  border-radius: 10px;
  border: 1px solid var(--no996-sb-border);
  background: rgba(255, 255, 255, 0.75);
  transition: border-color 140ms ease, background-color 140ms ease;
}

body[data-ds-dark-theme] .no996-l4-searchBox {
  background: rgba(255, 255, 255, 0.06);
}

.no996-l4-searchBox:focus-within {
  border-color: color-mix(in srgb, var(--no996-sb-primary) 45%, var(--no996-sb-border));
  background: #ffffff;
}

body[data-ds-dark-theme] .no996-l4-searchBox:focus-within {
  background: rgba(255, 255, 255, 0.09);
}

.no996-l4-searchBox__icon {
  flex: 0 0 auto;
  color: var(--no996-sb-muted);
}

.no996-l4-searchBox__input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--no996-sb-fg);
  font-family: inherit;
  font-size: 12.5px;
  line-height: 1;
}

.no996-l4-searchBox__input::placeholder {
  color: var(--no996-sb-muted);
  opacity: 0.75;
}

.no996-l4-searchBox__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--no996-sb-muted);
  cursor: pointer;
}

.no996-l4-searchBox__clear:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-workspacesTab {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 2px 8px 12px;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
  animation: no996TabIn 180ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-spaceSwitch {
  position: relative;
  margin: 2px 2px 8px;
}

.no996-l4-spaceSwitch__btn {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  height: 32px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.no996-l4-spaceSwitch__btn:hover {
  background: var(--dsw-alias-card-fill-hover);
  border-color: var(--dsw-alias-border-l2);
}

.no996-l4-spaceSwitch__dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #ff6400);
  flex: 0 0 auto;
}

.no996-l4-spaceSwitch__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

.no996-l4-spaceSwitch__caret {
  flex: 0 0 auto;
  color: var(--dsw-alias-label-secondary);
  transition: transform 180ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-spaceSwitch__caret.is-open {
  transform: rotate(180deg);
}

.no996-l4-spaceSwitch__menu {
  position: absolute;
  top: 38px;
  left: 0;
  right: 0;
  padding: 6px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: 0 12px 30px rgba(9, 9, 11, 0.14);
  z-index: 150;
  display: flex;
  flex-direction: column;
  gap: 4px;
  animation: no996PopoverIn 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.no996-l4-spaceSwitch__meta {
  padding: 5px 8px 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.no996-l4-spaceSwitch__meta strong {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}

.no996-l4-spaceSwitch__meta span {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}

.no996-l4-spaceSwitch__item {
  width: 100%;
  height: 30px;
  padding: 0 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}

.no996-l4-spaceSwitch__item:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.no996-l4-spaceSwitch__hint {
  padding: 6px 8px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}

.no996-l4-workspacesTab[hidden],
.no996-l4-sidebar__scroll[hidden] {
  display: none !important;
}

.no996-l4-sidebar:hover .no996-l4-workspacesTab {
  scrollbar-color: var(--no996-sb-thumb) transparent;
}

/* Scroll region \u2014 thin auto-hide scrollbar so no gray bar hugs the edge */
.no996-l4-sidebar__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 8px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
.no996-l4-sidebar:hover .no996-l4-sidebar__scroll {
  scrollbar-color: var(--no996-sb-thumb) transparent;
}
.no996-l4-sidebar__scroll::-webkit-scrollbar {
  width: 4px;
}
.no996-l4-sidebar__scroll::-webkit-scrollbar-track {
  background: transparent;
}
.no996-l4-sidebar__scroll::-webkit-scrollbar-thumb {
  background: transparent;
  border-radius: 999px;
}
.no996-l4-sidebar:hover .no996-l4-sidebar__scroll::-webkit-scrollbar-thumb {
  background: var(--no996-sb-thumb);
}

.no996-l4-sidebar.is-rail .no996-l4-sidebar__scroll {
  width: 100%;
  padding: 4px 6px 12px;
  align-items: center;
}

.no996-l4-sidebar__divider {
  height: 1px;
  margin: 8px 6px;
  background: var(--no996-sb-border);
  flex: 0 0 auto;
}

.no996-l4-sidebar.is-rail .no996-l4-sidebar__divider {
  width: 28px;
  margin: 8px auto;
}

/* Draggable bucket & rows */
.no996-l4-bucket {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  border-radius: 10px;
  transition: background-color 120ms ease, box-shadow 120ms ease;
}

.no996-l4-bucket.is-drop-target {
  background: color-mix(in srgb, var(--no996-sb-primary) 7%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--no996-sb-primary) 35%, transparent);
}

.no996-l4-bucket__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 32px;
  padding: 0 10px 0 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--no996-sb-fg);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.no996-l4-bucket__header:hover {
  background: var(--no996-sb-hover);
}

.no996-l4-bucket__headLeft {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.no996-l4-bucket__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--no996-sb-muted);
  flex: 0 0 16px;
}

.no996-l4-bucket__title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Silky CSS Grid accordion for collapsible L1/L2 groups */
.no996-l4-bucket__collapse {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transform: translateY(-3px);
  transition:
    grid-template-rows 240ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 180ms ease,
    transform 240ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-bucket__collapse.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
  transform: translateY(0);
}

.no996-l4-bucket__collapseInner {
  overflow: hidden;
  min-height: 0;
}

.no996-l4-bucket__body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-left: 20px;
  padding: 2px 0 4px 8px;
  border-left: 1px solid var(--no996-sb-border);
}

/* Image 4 NEW / BETA pill badges */
.no996-l4-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 18px;
  padding: 0 7px;
  margin-left: auto;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
  line-height: 1;
  flex: 0 0 auto;
}

.no996-l4-badge--new {
  background: color-mix(in srgb, #ff6400 13%, transparent);
  color: #e05300;
}

body[data-ds-dark-theme] .no996-l4-badge--new {
  background: color-mix(in srgb, #ff7a24 18%, transparent);
  color: #ff9c5c;
}

.no996-l4-badge--beta {
  background: color-mix(in srgb, #10b981 12%, transparent);
  color: #0d8a60;
}

body[data-ds-dark-theme] .no996-l4-badge--beta {
  background: color-mix(in srgb, #10b981 18%, transparent);
  color: #5eead4;
}

.no996-l4-bucket__chevron {
  flex: 0 0 auto;
  opacity: 0.72;
  transform: rotate(-90deg);
  transition: transform 220ms cubic-bezier(0.32, 0.72, 0, 1);
}

.no996-l4-bucket__chevron.is-open {
  transform: rotate(0deg);
}

.no996-l4-rowWrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.no996-l4-rowWrap.is-drop-before::before,
.no996-l4-rowWrap.is-drop-after::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  height: 2px;
  border-radius: 999px;
  background: var(--no996-sb-primary);
  pointer-events: none;
  z-index: 2;
}

.no996-l4-rowWrap.is-drop-before::before { top: -1px; }
.no996-l4-rowWrap.is-drop-after::after { bottom: -1px; }

.no996-l4-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 34px;
  padding: 0 10px 0 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--no996-sb-muted);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1;
  text-align: left;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease, box-shadow 120ms ease;
}

.no996-l4-row.is-indented {
  height: 32px;
  padding: 0 10px 0 10px;
  gap: 8px;
  font-size: 13px;
  font-weight: 450;
}

.no996-l4-sidebar.is-rail .no996-l4-row {
  width: 38px;
  height: 38px;
  padding: 0;
  justify-content: center;
}

.no996-l4-row:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-row.is-active {
  background: color-mix(in srgb, var(--no996-sb-primary) 10%, #FAFAFC);
  color: color-mix(in srgb, var(--no996-sb-primary) 65%, #22252B);
  font-weight: 600;
  box-shadow: none;
}

body[data-ds-dark-theme] .no996-l4-row.is-active {
  background: color-mix(in srgb, var(--no996-sb-primary) 14%, transparent);
  color: var(--no996-sb-primary);
  box-shadow: none;
}

.no996-l4-rowWrap.is-dragging {
  opacity: 0.42;
  cursor: grabbing;
}

.no996-l4-rowWrap[draggable="true"] {
  cursor: grab;
}

.no996-l4-rowWrap[draggable="true"]:active {
  cursor: grabbing;
}

.no996-l4-row__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  line-height: 0;
}

.no996-l4-row.is-active .no996-l4-row__icon {
  color: var(--no996-sb-primary);
}

.no996-l4-row__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Native workspace section \u2014 unified to the exact same x=12px datum,
   32px header height, 13px/600 font weight, 8px icon-label gap, and
   ALWAYS-VISIBLE \`+\` new-session button as the rest of the sidebar. */
.no996-l4-workspaces {
  display: flex;
  flex-direction: column;
  width: 100%;
  flex: 0 0 auto;
  margin: 0;
  font-family: inherit;
}

/* Deduplicate inner "\u5DE5\u4F5C\u533A" title (the tab already says \u5DE5\u4F5C\u533A) and keep
   only the clean right-aligned action icons (search / filter / add). */
.no996-l4-workspaces [data-sidebar-workspace-header] > span:first-child {
  display: none !important;
}

.no996-l4-workspaces [data-sidebar-workspace-header] {
  justify-content: flex-end !important;
  min-height: 28px !important;
  height: 28px !important;
  padding: 0 4px !important;
  margin: 0 0 4px !important;
  overflow: visible !important;
}

/* Tone down the native blue folder icon & triangle into clean monochrome. */
.no996-l4-workspaces [class*="projectRow"] [class*="folder"] svg,
.no996-l4-workspaces [class*="projectRow"] [class*="slot"]:first-child svg {
  color: var(--no996-sb-muted) !important;
  filter: grayscale(1);
  opacity: 0.78;
}

.no996-l4-workspaces [class*="projectRow"] [class*="chevron"] svg {
  color: var(--no996-sb-muted) !important;
  opacity: 0.6;
}

.no996-l4-workspaces [class*="projectRow"] {
  display: flex !important;
  align-items: center !important;
  gap: 8px !important;
  min-height: 32px !important;
  height: 32px !important;
  padding: 0 6px 0 12px !important;
  border-radius: 10px !important;
  font-family: inherit !important;
}

.no996-l4-workspaces [class*="projectRow"] [class*="title"] {
  font-size: 13px !important;
  font-weight: 450 !important;
  line-height: 1.3 !important;
  color: var(--no996-sb-muted) !important;
}

.no996-l4-workspaces [class*="projectRow"]:hover [class*="title"] {
  color: var(--no996-sb-fg) !important;
}

/* Match Image 1 exactly: show ONLY folder at rest; swap to chevron on hover. */
.no996-l4-workspaces [class*="projectRow"] [class*="chevron"] {
  display: none !important;
}
.no996-l4-workspaces [class*="projectRow"]:hover [class*="folder"],
.no996-l4-workspaces [class*="projectRow"]:focus-within [class*="folder"] {
  display: none !important;
}
.no996-l4-workspaces [class*="projectRow"]:hover [class*="chevron"],
.no996-l4-workspaces [class*="projectRow"]:focus-within [class*="chevron"] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 16px !important;
  height: 16px !important;
}

/* Align native session rows inside the \u5DE5\u4F5C\u533A tab to match \u9ED8\u8BA4\u5DE5\u4F5C\u533A padding */
.no996-l4-workspaces [role="treeitem"]:not([class*="projectRow"]),
.no996-l4-workspaces [class*="sessionRow"] {
  padding-left: 12px !important;
  padding-right: 10px !important;
  border-radius: 10px !important;
}

.no996-l4-workspaces [class*="projectRow"] [class*="rowActions"] {
  margin-left: auto !important;
  opacity: 0;
  transition: opacity 120ms ease;
}
.no996-l4-workspaces [class*="projectRow"]:hover [class*="rowActions"],
.no996-l4-workspaces [class*="projectRow"]:focus-within [class*="rowActions"] {
  opacity: 1 !important;
}

/* Reset layout pill */
.no996-l4-resetRow {
  display: flex;
  justify-content: flex-end;
  padding: 2px 4px 0;
}

.no996-l4-resetBtn {
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--no996-sb-muted);
  font-size: 11px;
  cursor: pointer;
}

.no996-l4-resetBtn:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

/* Footer */
.no996-l4-sidebar__footer {
  flex: 0 0 auto;
  padding: 0 8px 8px;
  width: 100%;
}

.no996-l4-sidebar__footer .no996-l4-sidebar__divider {
  margin: 0 2px 6px;
}

.no996-l4-sidebar__footerRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 34px;
}

.no996-l4-sidebar.is-rail .no996-l4-sidebar__footerRow {
  flex-direction: column;
  justify-content: center;
}

.no996-l4-sidebar__footerActions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.no996-l4-sidebar__footerRight {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.no996-l4-resetIconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--no996-sb-muted);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.no996-l4-resetIconBtn:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-sidebar__settingsSlot {
  display: inline-flex;
  align-items: center;
}

.no996-l4-sidebar :is(button):focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--no996-sb-primary) 45%, transparent);
}

/* === Global 38px TopBar + Crisp Pure White Light Mode / Pure Dark Mode === */
#root {
  padding-top: 38px;
  box-sizing: border-box;
  background: var(--dsw-specific-sidebar-fill);
}

body[data-ds-dark-theme] #root {
  background: var(--dsw-specific-sidebar-fill);
}

div:has(> [data-rightbar-col]) {
  background: transparent;
}

div:has(> [data-rightbar-col]) > div:has(.no996-l4-sidebar) {
  border-right: 0 !important;
  box-shadow: none !important;
  background: transparent;
}

div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]) {
  background: var(--dsw-alias-bg-base);
  border-left: 0 !important;
  border-top-left-radius: 16px;
  corner-shape: round;
  overflow: hidden;
  box-shadow: none !important;
}

/* Invisible at rest, interactive 8px horizontal drag-resize handle that reveals
   a subtle centered hairline pill only on hover or while actively dragging. */
div:has(> [data-rightbar-col]) > [data-side="sidebar"] {
  display: block !important;
  background: transparent !important;
  cursor: col-resize !important;
  z-index: 25 !important;
}

div:has(> [data-rightbar-col]) > [data-side="sidebar"]::after {
  content: '';
  position: absolute;
  top: 24px;
  bottom: 24px;
  left: 50%;
  width: 2px;
  transform: translateX(-50%);
  border-radius: 999px;
  background: transparent;
  transition: background-color 140ms ease, top 140ms ease, bottom 140ms ease;
}

div:has(> [data-rightbar-col]) > [data-side="sidebar"]:hover::after,
div:has(> [data-rightbar-col]) > [data-side="sidebar"][data-dragging]::after {
  top: 12px;
  bottom: 12px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #ff6400) 55%, transparent);
}

/* Embedded split chat clearance on business panels (sits strictly below 38px global topbar) */
html[data-no996-split-open="true"] div:has(> [data-rightbar-col]) > div:has(+ [data-rightbar-col]) {
  margin-right: var(--no996-split-width, 0px) !important;
  transition: margin-right 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.no996-l4-topbar__settingsWrap {
  position: relative;
}

.no996-l4-topbar__splitGroup {
  position: relative;
  display: inline-flex;
  align-items: center;
  border-radius: 9px;
}

.no996-l4-topbar__splitMain {
  border-top-right-radius: 3px;
  border-bottom-right-radius: 3px;
}

.no996-l4-topbar__splitCaret {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 3px 9px 9px 3px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.no996-l4-topbar__splitCaret:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.no996-l4-topbar__menu {
  position: absolute;
  top: 32px;
  right: 0;
  min-width: 148px;
  padding: 5px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 12px 32px rgba(9, 9, 11, 0.14);
  z-index: 160;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

body[data-ds-dark-theme] .no996-l4-topbar__menu {
  border-color: var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52);
}

.no996-l4-topbar__menuLabel {
  padding: 4px 10px 2px;
  font-size: 11px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary, #63666e);
}

.no996-l4-topbar__menuItem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 30px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}

.no996-l4-topbar__menuItem:hover {
  background: rgba(5, 29, 67, 0.06);
}

body[data-ds-dark-theme] .no996-l4-topbar__menuItem:hover {
  background: rgba(255, 255, 255, 0.08);
}

.no996-l4-topbar__menuItem.is-selected {
  color: var(--dsw-alias-brand-primary, #ff6400);
  font-weight: 600;
}

.no996-l4-topbar__check {
  font-size: 12px;
}

.no996-l4-topbar__menuSep {
  height: 1px;
  margin: 4px 6px;
  background: rgba(9, 9, 11, 0.07);
}

body[data-ds-dark-theme] .no996-l4-topbar__menuSep {
  background: rgba(255, 255, 255, 0.1);
}

.no996-l4-topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 38px;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-family: 'Alibaba PuHuiTi', var(--dsw-font-family, -apple-system, BlinkMacSystemFont, sans-serif);
  font-size: 12.5px;
  user-select: none;
}

body[data-ds-dark-theme] .no996-l4-topbar {
  background: transparent;
  color: var(--dsw-alias-label-secondary);
}

.no996-l4-topbar__left,
.no996-l4-topbar__right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}

.no996-l4-topbar__center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: min(360px, calc(100vw - 260px));
  display: flex;
  justify-content: center;
  z-index: 95;
}

.no996-l4-cmd {
  position: relative;
  width: 100%;
}

.no996-l4-cmd__bar {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  height: 26px;
  padding: 0 6px 0 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-secondary);
  cursor: text;
  transition: background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}

.no996-l4-cmd__bar:hover {
  background: var(--dsw-alias-card-fill-hover);
  border-color: var(--dsw-alias-border-l2);
}

.no996-l4-cmd.is-open .no996-l4-cmd__bar {
  background: var(--dsw-alias-bg-overlay);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #ff6400) 45%, var(--dsw-alias-border-l2));
  box-shadow: 0 4px 16px rgba(9, 9, 11, 0.08);
}

body[data-ds-dark-theme] .no996-l4-cmd.is-open .no996-l4-cmd__bar {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
}

.no996-l4-cmd__icon {
  flex: 0 0 auto;
  color: var(--dsw-alias-label-tertiary);
}

.no996-l4-cmd__input {
  flex: 1 1 auto;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
}

.no996-l4-cmd__input::placeholder {
  color: var(--dsw-alias-label-tertiary);
}

.no996-l4-cmd__kbd {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 5px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-tertiary);
  font-family: inherit;
  font-size: 10px;
  font-weight: 500;
  line-height: 1;
}

.no996-l4-cmd__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.no996-l4-cmd__clear:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.no996-l4-cmd__panel {
  position: absolute;
  top: 34px;
  left: 50%;
  transform: translateX(-50%);
  width: min(440px, 90vw);
  border-radius: 16px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 18px 44px rgba(9, 9, 11, 0.16), 0 2px 8px rgba(9, 9, 11, 0.05);
  overflow: hidden;
  z-index: 180;
  transform-origin: top center;
  animation: no996CmdIn 160ms cubic-bezier(0.16, 1, 0.3, 1);
}

body[data-ds-dark-theme] .no996-l4-cmd__panel {
  border-color: var(--dsw-alias-border-l2);
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.62), 0 2px 8px rgba(0, 0, 0, 0.35);
}

@keyframes no996CmdIn {
  from {
    opacity: 0;
    transform: translate(-50%, -6px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0) scale(1);
  }
}

.no996-l4-cmd__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 14px 7px;
  font-size: 11px;
  font-weight: 600;
  color: var(--dsw-alias-label-tertiary);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}

.no996-l4-cmd__hint {
  font-weight: 400;
  opacity: 0.85;
}

.no996-l4-cmd__list {
  max-height: 320px;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.no996-l4-cmd__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 36px;
  padding: 0 11px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: background-color 110ms ease, color 110ms ease;
}

.no996-l4-cmd__item.is-active {
  background: var(--dsw-alias-interactive-bg-active);
  color: var(--dsw-alias-brand-primary);
}

.no996-l4-cmd__itemIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  color: var(--dsw-alias-label-secondary);
}

.no996-l4-cmd__item.is-active .no996-l4-cmd__itemIcon {
  color: var(--dsw-alias-brand-primary);
}

.no996-l4-cmd__itemLabel {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.no996-l4-cmd__itemGroup {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 400;
  color: var(--dsw-alias-label-tertiary);
}

.no996-l4-cmd__empty {
  padding: 24px 16px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary);
}

@media (max-width: 680px) {
  .no996-l4-topbar__center {
    width: min(210px, calc(100vw - 180px));
  }
  .no996-l4-cmd__kbd {
    display: none;
  }
}

.no996-l4-topbar__iconBtn,
.no996-l4-topbar__noticeBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: 26px;
  padding: 0 7px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 12.5px;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.no996-l4-topbar__iconBtn:hover,
.no996-l4-topbar__noticeBtn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

body[data-ds-dark-theme] .no996-l4-topbar__iconBtn:hover,
body[data-ds-dark-theme] .no996-l4-topbar__noticeBtn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.no996-l4-topbar__noticeWrap {
  position: relative;
}

.no996-l4-topbar__popover {
  position: absolute;
  top: 32px;
  left: 0;
  width: 280px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 12px 32px rgba(9, 9, 11, 0.14);
  z-index: 120;
}

body[data-ds-dark-theme] .no996-l4-topbar__popover {
  border-color: var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52);
}

.no996-l4-topbar__popover strong {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
}

.no996-l4-topbar__popover p {
  margin: 0;
  font-size: 12px;
  line-height: 1.55;
  opacity: 0.78;
}

.no996-l4-bucket__headerRow {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.no996-l4-bucket__headerRow .no996-l4-bucket__header {
  flex: 1 1 auto;
  min-width: 0;
}

.no996-l4-extCount {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--no996-sb-primary) 12%, transparent);
  color: var(--no996-sb-primary);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1;
}

.no996-l4-extAddBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: 0 0 24px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--no996-sb-muted);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.no996-l4-extAddBtn:hover {
  background: var(--no996-sb-hover);
  color: var(--no996-sb-fg);
}

.no996-l4-extConfigList {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-top: 2px;
  padding-top: 2px;
  border-top: 1px dashed var(--no996-sb-border);
}

.no996-l4-row.is-ext-config {
  opacity: 0.86;
}

.no996-l4-extTag {
  margin-left: auto;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--no996-sb-border);
  font-size: 10px;
  font-weight: 600;
  color: var(--no996-sb-muted);
  flex: 0 0 auto;
}

@media (prefers-reduced-motion: reduce) {
  .no996-l4-sidebar,
  .no996-l4-row,
  .no996-l4-bucket__header,
  .no996-l4-bucket__collapse,
  .no996-l4-bucket__chevron,
  .no996-l4-searchSlot,
  .no996-l4-viewSelect__caret,
  .no996-l4-viewSelect__menu,
  .no996-l4-workspacesTab,
  .no996-l4-sidebar__toggle,
  .no996-l4-sidebar__brand {
    transition-duration: .01ms !important;
    animation-duration: .01ms !important;
  }
}
`;

// src/client/SidebarRoot.tsx
var import_react_dom = require("react-dom");
var import_react4 = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// ../../node_modules/lucide-react/dist/esm/createLucideIcon.mjs
var import_react3 = require("react");

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs
var toKebabCase = (string) => string?.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs
function toLucideIconData(iconName, iconNode, aliases = []) {
  if (iconNode == null) {
    throw new Error("[lucide]: iconNode is required when icon name is used");
  }
  return {
    name: toKebabCase(iconName),
    size: 24,
    node: iconNode,
    ...aliases.length > 0 ? { aliases } : {}
  };
}

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs
var toCamelCase = (string) => {
  let out = "";
  let upperNext = false;
  for (const ch of string) {
    if (ch === "-" || ch === "_" || ch <= " ") {
      upperNext = out.length > 0;
      continue;
    }
    if (out.length === 0) {
      out += ch.toLowerCase();
    } else {
      out += upperNext ? ch.toUpperCase() : ch;
    }
    upperNext = false;
  }
  return out;
};

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs
var toPascalCase = (string) => {
  const camelCase = toCamelCase(string);
  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

// ../../node_modules/lucide-react/dist/esm/Icon.mjs
var import_react2 = require("react");

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs
var mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();

// ../../node_modules/lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
};

// ../../node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs
function isDefined(value) {
  return value !== null && value !== void 0;
}
function buildLucideIconNode(icon, params = {}) {
  const attributeNames = params.attributeNames ?? {};
  const getAttributeName = (attributeName) => attributeNames[attributeName] ?? attributeName;
  const viewBoxWidth = icon.size ?? icon.width ?? defaultAttributes["width"];
  const viewBoxHeight = icon.size ?? icon.height ?? defaultAttributes["height"];
  const aliasClassNames = icon.aliases?.filter((alias) => typeof alias === "string" && alias.trim() !== "").map((alias) => `lucide-${alias}`) ?? [];
  const iconClassNames = [...icon.name ? [`lucide-${icon.name}`] : [], ...aliasClassNames];
  const classNamesFromClassName = params.className?.split(" ").filter(Boolean) ?? [];
  const className = params.includeDefaultClasses === false ? mergeClasses(...classNamesFromClassName) : mergeClasses("lucide", ...iconClassNames, ...classNamesFromClassName);
  const calculatedStrokeWidth = params.absoluteStrokeWidth ? Number(params.strokeWidth ?? defaultAttributes["stroke-width"]) * Number(icon.size ?? icon.width ?? defaultAttributes["width"]) / Number(params.size ?? params.width ?? defaultAttributes["width"]) : params.strokeWidth ?? defaultAttributes["stroke-width"];
  const attributes = {
    ...Object.entries(defaultAttributes).reduce((attrs, [attrName, value]) => {
      attrs[getAttributeName(attrName)] = value;
      return attrs;
    }, {}),
    ..."color" in params && params.color && {
      [getAttributeName("stroke")]: params.color
    },
    ..."size" in params && isDefined(params.size) && {
      [getAttributeName("width")]: params.size,
      [getAttributeName("height")]: params.size
    },
    ..."width" in params && isDefined(params.width) && {
      [getAttributeName("width")]: params.width
    },
    ..."height" in params && isDefined(params.height) && {
      [getAttributeName("height")]: params.height
    },
    [getAttributeName("stroke-width")]: calculatedStrokeWidth,
    ...className && {
      [getAttributeName("class")]: className
    },
    [getAttributeName("viewBox")]: `0 0 ${viewBoxWidth} ${viewBoxHeight}`,
    ...params.hasA11yProp === false ? {
      [getAttributeName("aria-hidden")]: "true"
    } : {},
    ..."attributes" in params && params.attributes
  };
  return [
    "svg",
    attributes,
    icon.node.map((child) => {
      const [name2, attrs, children] = child;
      const nextAttrs = params.nonScalingStroke ? { [getAttributeName("vector-effect")]: "non-scaling-stroke", ...attrs } : attrs;
      return children ? [name2, nextAttrs, children] : [name2, nextAttrs];
    })
  ];
}

// ../../node_modules/lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs
function buildLucideIconForReact(icon, params = {}) {
  return buildLucideIconNode(icon, {
    ...params,
    attributeNames: {
      ...params.attributeNames,
      class: "className",
      "stroke-width": "strokeWidth",
      "stroke-linecap": "strokeLinecap",
      "stroke-linejoin": "strokeLinejoin",
      "vector-effect": "vectorEffect"
    }
  });
}

// ../../node_modules/lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs
var hasA11yProp = (props) => {
  for (const prop in props) {
    if (prop.startsWith("aria-") || prop === "role" || prop === "title") {
      return true;
    }
  }
  return false;
};

// ../../node_modules/lucide-react/dist/esm/context.mjs
var import_react = require("react");
var LucideContext = (0, import_react.createContext)({});
var useLucideContext = () => (0, import_react.useContext)(LucideContext);

// ../../node_modules/lucide-react/dist/esm/Icon.mjs
var Icon = (0, import_react2.forwardRef)(
  ({
    color,
    size,
    width,
    height,
    strokeWidth,
    absoluteStrokeWidth,
    nonScalingStroke,
    className = "",
    children,
    iconNode = [],
    icon = {
      node: iconNode,
      aliases: [],
      size: 24
    },
    ...rest
  }, ref) => {
    const {
      size: contextSize = 24,
      strokeWidth: contextStrokeWidth = 2,
      absoluteStrokeWidth: contextAbsoluteStrokeWidth = false,
      nonScalingStroke: contextNonScalingStroke = false,
      color: contextColor = "currentColor",
      className: contextClass = ""
    } = useLucideContext() ?? {};
    const hasAccessibleProp = Boolean(children) || hasA11yProp(rest);
    const [name2, svgAttributes, builtIconNode = []] = buildLucideIconForReact(icon, {
      color: color ?? contextColor,
      width: width ?? size ?? contextSize,
      height: height ?? size ?? contextSize,
      strokeWidth: strokeWidth ?? contextStrokeWidth,
      absoluteStrokeWidth: absoluteStrokeWidth ?? contextAbsoluteStrokeWidth,
      nonScalingStroke: nonScalingStroke ?? contextNonScalingStroke,
      className: mergeClasses(contextClass, className),
      hasA11yProp: hasAccessibleProp,
      attributes: rest
    });
    return (0, import_react2.createElement)(
      name2,
      {
        ref,
        ...svgAttributes
      },
      [
        ...builtIconNode.map(([tag, attrs]) => (0, import_react2.createElement)(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);

// ../../node_modules/lucide-react/dist/esm/createLucideIcon.mjs
function createLucideIcon(iconDataOrName, iconNode = [], aliases = []) {
  const iconData = typeof iconDataOrName === "string" ? toLucideIconData(iconDataOrName, iconNode, aliases) : iconDataOrName;
  const Component = (0, import_react3.forwardRef)(
    ({ className, ...props }, ref) => (0, import_react3.createElement)(Icon, {
      ref,
      icon: iconData,
      className,
      ...props
    })
  );
  if (iconData.name) {
    Component.displayName = toPascalCase(iconData.name);
  }
  return Component;
}

// ../../node_modules/lucide-react/dist/esm/icons/audio-lines.mjs
var __iconData = {
  name: "audio-lines",
  size: 24,
  node: [
    ["path", { d: "M2 10v3", key: "1fnikh" }],
    ["path", { d: "M6 6v11", key: "11sgs0" }],
    ["path", { d: "M10 3v18", key: "yhl04a" }],
    ["path", { d: "M14 8v7", key: "3a1oy3" }],
    ["path", { d: "M18 5v13", key: "123xd1" }],
    ["path", { d: "M22 10v3", key: "154ddg" }]
  ]
};
__iconData.node;
var AudioLines = createLucideIcon(__iconData);

// ../../node_modules/lucide-react/dist/esm/icons/bell.mjs
var __iconData2 = {
  name: "bell",
  size: 24,
  node: [
    ["path", { d: "M10.268 21a2 2 0 0 0 3.464 0", key: "vwvbt9" }],
    [
      "path",
      {
        d: "M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
        key: "11g9vi"
      }
    ]
  ]
};
__iconData2.node;
var Bell = createLucideIcon(__iconData2);

// ../../node_modules/lucide-react/dist/esm/icons/blocks.mjs
var __iconData3 = {
  name: "blocks",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2",
        key: "1ah6g2"
      }
    ],
    ["rect", { x: "14", y: "2", width: "8", height: "8", rx: "1", key: "88lufb" }]
  ]
};
__iconData3.node;
var Blocks = createLucideIcon(__iconData3);

// ../../node_modules/lucide-react/dist/esm/icons/brain.mjs
var __iconData4 = {
  name: "brain",
  size: 24,
  node: [
    ["path", { d: "M12 18V5", key: "adv99a" }],
    ["path", { d: "M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4", key: "1e3is1" }],
    ["path", { d: "M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5", key: "1gqd8o" }],
    ["path", { d: "M17.997 5.125a4 4 0 0 1 2.526 5.77", key: "iwvgf7" }],
    ["path", { d: "M18 18a4 4 0 0 0 2-7.464", key: "efp6ie" }],
    ["path", { d: "M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517", key: "1gq6am" }],
    ["path", { d: "M6 18a4 4 0 0 1-2-7.464", key: "k1g0md" }],
    ["path", { d: "M6.003 5.125a4 4 0 0 0-2.526 5.77", key: "q97ue3" }]
  ]
};
__iconData4.node;
var Brain = createLucideIcon(__iconData4);

// ../../node_modules/lucide-react/dist/esm/icons/check.mjs
var __iconData5 = {
  name: "check",
  size: 24,
  node: [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]
};
__iconData5.node;
var Check = createLucideIcon(__iconData5);

// ../../node_modules/lucide-react/dist/esm/icons/chevron-down.mjs
var __iconData6 = {
  name: "chevron-down",
  size: 24,
  node: [["path", { d: "m6 9 6 6 6-6", key: "qrunsl" }]]
};
__iconData6.node;
var ChevronDown = createLucideIcon(__iconData6);

// ../../node_modules/lucide-react/dist/esm/icons/clapperboard.mjs
var __iconData7 = {
  name: "clapperboard",
  size: 24,
  node: [
    ["path", { d: "m12.296 3.464 3.02 3.956", key: "qash78" }],
    [
      "path",
      {
        d: "M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",
        key: "1h7j8b"
      }
    ],
    ["path", { d: "M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", key: "4lm6w1" }],
    ["path", { d: "m6.18 5.276 3.1 3.899", key: "zjj9t3" }]
  ]
};
__iconData7.node;
var Clapperboard = createLucideIcon(__iconData7);

// ../../node_modules/lucide-react/dist/esm/icons/clock.mjs
var __iconData8 = {
  name: "clock",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["path", { d: "M12 6v6l4 2", key: "mmk7yg" }]
  ]
};
__iconData8.node;
var Clock = createLucideIcon(__iconData8);

// ../../node_modules/lucide-react/dist/esm/icons/copy.mjs
var __iconData9 = {
  name: "copy",
  size: 24,
  node: [
    ["rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2", key: "17jyea" }],
    ["path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2", key: "zix9uf" }]
  ]
};
__iconData9.node;
var Copy = createLucideIcon(__iconData9);

// ../../node_modules/lucide-react/dist/esm/icons/download.mjs
var __iconData10 = {
  name: "download",
  size: 24,
  node: [
    ["path", { d: "M12 15V3", key: "m9g1x1" }],
    ["path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", key: "ih7n3h" }],
    ["path", { d: "m7 10 5 5 5-5", key: "brsn70" }]
  ]
};
__iconData10.node;
var Download = createLucideIcon(__iconData10);

// ../../node_modules/lucide-react/dist/esm/icons/folder-kanban.mjs
var __iconData11 = {
  name: "folder-kanban",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z",
        key: "1fr9dc"
      }
    ],
    ["path", { d: "M8 10v4", key: "tgpxqk" }],
    ["path", { d: "M12 10v2", key: "hh53o1" }],
    ["path", { d: "M16 10v6", key: "1d6xys" }]
  ]
};
__iconData11.node;
var FolderKanban = createLucideIcon(__iconData11);

// ../../node_modules/lucide-react/dist/esm/icons/image.mjs
var __iconData12 = {
  name: "image",
  size: 24,
  node: [
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", ry: "2", key: "1m3agn" }],
    ["circle", { cx: "9", cy: "9", r: "2", key: "af1f0g" }],
    ["path", { d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", key: "1xmnt7" }]
  ]
};
__iconData12.node;
var Image = createLucideIcon(__iconData12);

// ../../node_modules/lucide-react/dist/esm/icons/layout-grid.mjs
var __iconData13 = {
  name: "layout-grid",
  size: 24,
  node: [
    ["rect", { width: "7", height: "7", x: "3", y: "3", rx: "1", key: "1g98yp" }],
    ["rect", { width: "7", height: "7", x: "14", y: "3", rx: "1", key: "6d4xhi" }],
    ["rect", { width: "7", height: "7", x: "14", y: "14", rx: "1", key: "nxv5o0" }],
    ["rect", { width: "7", height: "7", x: "3", y: "14", rx: "1", key: "1bb6yr" }]
  ]
};
__iconData13.node;
var LayoutGrid = createLucideIcon(__iconData13);

// ../../node_modules/lucide-react/dist/esm/icons/layout-template.mjs
var __iconData14 = {
  name: "layout-template",
  size: 24,
  node: [
    ["rect", { width: "18", height: "7", x: "3", y: "3", rx: "1", key: "f1a2em" }],
    ["rect", { width: "9", height: "7", x: "3", y: "14", rx: "1", key: "jqznyg" }],
    ["rect", { width: "5", height: "7", x: "16", y: "14", rx: "1", key: "q5h2i8" }]
  ]
};
__iconData14.node;
var LayoutTemplate = createLucideIcon(__iconData14);

// ../../node_modules/lucide-react/dist/esm/icons/library.mjs
var __iconData15 = {
  name: "library",
  size: 24,
  node: [
    ["path", { d: "m16 6 4 14", key: "ji33uf" }],
    ["path", { d: "M12 6v14", key: "1n7gus" }],
    ["path", { d: "M8 8v12", key: "1gg7y9" }],
    ["path", { d: "M4 4v16", key: "6qkkli" }]
  ]
};
__iconData15.node;
var Library = createLucideIcon(__iconData15);

// ../../node_modules/lucide-react/dist/esm/icons/message-square.mjs
var __iconData16 = {
  name: "message-square",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",
        key: "18887p"
      }
    ]
  ]
};
__iconData16.node;
var MessageSquare = createLucideIcon(__iconData16);

// ../../node_modules/lucide-react/dist/esm/icons/mic.mjs
var __iconData17 = {
  name: "mic",
  size: 24,
  node: [
    ["path", { d: "M12 19v3", key: "npa21l" }],
    ["path", { d: "M19 10v2a7 7 0 0 1-14 0v-2", key: "1vc78b" }],
    ["rect", { x: "9", y: "2", width: "6", height: "13", rx: "3", key: "s6n7sd" }]
  ]
};
__iconData17.node;
var Mic = createLucideIcon(__iconData17);

// ../../node_modules/lucide-react/dist/esm/icons/package.mjs
var __iconData18 = {
  name: "package",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
        key: "1a0edw"
      }
    ],
    ["path", { d: "M12 22V12", key: "d0xqtd" }],
    ["polyline", { points: "3.29 7 12 12 20.71 7", key: "ousv84" }],
    ["path", { d: "m7.5 4.27 9 5.15", key: "1c824w" }]
  ]
};
__iconData18.node;
var Package = createLucideIcon(__iconData18);

// ../../node_modules/lucide-react/dist/esm/icons/panel-right.mjs
var __iconData19 = {
  name: "panel-right",
  size: 24,
  node: [
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
    ["path", { d: "M15 3v18", key: "14nvp0" }]
  ]
};
__iconData19.node;
var PanelRight = createLucideIcon(__iconData19);

// ../../node_modules/lucide-react/dist/esm/icons/panels-top-left.mjs
var __iconData20 = {
  name: "panels-top-left",
  size: 24,
  node: [
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
    ["path", { d: "M3 9h18", key: "1pudct" }],
    ["path", { d: "M9 21V9", key: "1oto5p" }]
  ],
  aliases: ["layout"]
};
__iconData20.node;
var PanelsTopLeft = createLucideIcon(__iconData20);

// ../../node_modules/lucide-react/dist/esm/icons/pen-line.mjs
var __iconData21 = {
  name: "pen-line",
  size: 24,
  node: [
    ["path", { d: "M13 21h8", key: "1jsn5i" }],
    [
      "path",
      {
        d: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
        key: "1a8usu"
      }
    ]
  ],
  aliases: ["edit-3"]
};
__iconData21.node;
var PenLine = createLucideIcon(__iconData21);

// ../../node_modules/lucide-react/dist/esm/icons/plus.mjs
var __iconData22 = {
  name: "plus",
  size: 24,
  node: [
    ["path", { d: "M5 12h14", key: "1ays0h" }],
    ["path", { d: "M12 5v14", key: "s699le" }]
  ]
};
__iconData22.node;
var Plus = createLucideIcon(__iconData22);

// ../../node_modules/lucide-react/dist/esm/icons/puzzle.mjs
var __iconData23 = {
  name: "puzzle",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z",
        key: "w46dr5"
      }
    ]
  ]
};
__iconData23.node;
var Puzzle = createLucideIcon(__iconData23);

// ../../node_modules/lucide-react/dist/esm/icons/rotate-ccw.mjs
var __iconData24 = {
  name: "rotate-ccw",
  size: 24,
  node: [
    ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", key: "1357e3" }],
    ["path", { d: "M3 3v5h5", key: "1xhq8a" }]
  ]
};
__iconData24.node;
var RotateCcw = createLucideIcon(__iconData24);

// ../../node_modules/lucide-react/dist/esm/icons/search.mjs
var __iconData25 = {
  name: "search",
  size: 24,
  node: [
    ["path", { d: "m21 21-4.34-4.34", key: "14j7rj" }],
    ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }]
  ]
};
__iconData25.node;
var Search = createLucideIcon(__iconData25);

// ../../node_modules/lucide-react/dist/esm/icons/settings.mjs
var __iconData26 = {
  name: "settings",
  size: 24,
  node: [
    [
      "path",
      {
        d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
        key: "1i5ecw"
      }
    ],
    ["circle", { cx: "12", cy: "12", r: "3", key: "1v7zrd" }]
  ]
};
__iconData26.node;
var Settings = createLucideIcon(__iconData26);

// ../../node_modules/lucide-react/dist/esm/icons/shopping-bag.mjs
var __iconData27 = {
  name: "shopping-bag",
  size: 24,
  node: [
    ["path", { d: "M16 10a4 4 0 0 1-8 0", key: "1ltviw" }],
    ["path", { d: "M3.103 6.034h17.794", key: "awc11p" }],
    [
      "path",
      {
        d: "M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z",
        key: "o988cm"
      }
    ]
  ]
};
__iconData27.node;
var ShoppingBag = createLucideIcon(__iconData27);

// ../../node_modules/lucide-react/dist/esm/icons/square-user-round.mjs
var __iconData28 = {
  name: "square-user-round",
  size: 24,
  node: [
    ["path", { d: "M18 21a6 6 0 0 0-12 0", key: "kaz2du" }],
    ["circle", { cx: "12", cy: "11", r: "4", key: "1gt34v" }],
    ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }]
  ],
  aliases: ["user-square-2"]
};
__iconData28.node;
var SquareUserRound = createLucideIcon(__iconData28);

// ../../node_modules/lucide-react/dist/esm/icons/target.mjs
var __iconData29 = {
  name: "target",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
    ["circle", { cx: "12", cy: "12", r: "6", key: "1vlfrh" }],
    ["circle", { cx: "12", cy: "12", r: "2", key: "1c9p78" }]
  ]
};
__iconData29.node;
var Target = createLucideIcon(__iconData29);

// ../../node_modules/lucide-react/dist/esm/icons/type.mjs
var __iconData30 = {
  name: "type",
  size: 24,
  node: [
    ["path", { d: "M12 4v16", key: "1654pz" }],
    ["path", { d: "M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2", key: "e0r10z" }],
    ["path", { d: "M9 20h6", key: "s66wpe" }]
  ]
};
__iconData30.node;
var Type = createLucideIcon(__iconData30);

// ../../node_modules/lucide-react/dist/esm/icons/user-round.mjs
var __iconData31 = {
  name: "user-round",
  size: 24,
  node: [
    ["circle", { cx: "12", cy: "8", r: "5", key: "1hypcn" }],
    ["path", { d: "M20 21a8 8 0 0 0-16 0", key: "rfgkzh" }]
  ],
  aliases: ["user-2"]
};
__iconData31.node;
var UserRound = createLucideIcon(__iconData31);

// ../../node_modules/lucide-react/dist/esm/icons/users.mjs
var __iconData32 = {
  name: "users",
  size: 24,
  node: [
    ["path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", key: "1yyitq" }],
    ["path", { d: "M16 3.128a4 4 0 0 1 0 7.744", key: "16gr8j" }],
    ["path", { d: "M22 21v-2a4 4 0 0 0-3-3.87", key: "kshegd" }],
    ["circle", { cx: "9", cy: "7", r: "4", key: "nufk8" }]
  ]
};
__iconData32.node;
var Users = createLucideIcon(__iconData32);

// ../../node_modules/lucide-react/dist/esm/icons/video.mjs
var __iconData33 = {
  name: "video",
  size: 24,
  node: [
    [
      "path",
      {
        d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",
        key: "ftymec"
      }
    ],
    ["rect", { x: "2", y: "6", width: "14", height: "12", rx: "2", key: "158x01" }]
  ]
};
__iconData33.node;
var Video = createLucideIcon(__iconData33);

// ../../node_modules/lucide-react/dist/esm/icons/x.mjs
var __iconData34 = {
  name: "x",
  size: 24,
  node: [
    ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
    ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
  ]
};
__iconData34.node;
var X = createLucideIcon(__iconData34);

// ../workbench-brand/src/client/design-kit/PlatformIcons.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function XiaohongshuIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 1024 1024", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M512 63.146667C266.24 63.146667 64.853333 262.826667 64.853333 510.293333S264.533333 957.44 512 957.44s447.146667-199.68 447.146667-447.146667S757.76 63.146667 512 63.146667zM829.44 409.6c1.706667-10.24 13.653333-17.066667 25.6-17.066667s20.48 8.533333 22.186667 18.773334c0 10.24-8.533333 20.48-20.48 22.186666h-27.306667c0-8.533333-1.706667-17.066667 0-23.893333z m-424.96 46.08c11.946667-23.893333 25.6-47.786667 39.253333-71.68 1.706667-1.706667 6.826667-3.413333 10.24-3.413333h39.253334c-11.946667 20.48-22.186667 39.253333-32.426667 58.026666h1.706667c15.36-11.946667 34.133333-3.413333 54.613333-6.826666-15.36 25.6-27.306667 49.493333-42.666667 75.093333 11.946667 0 20.48 1.706667 30.72 1.706667-5.12 10.24-10.24 20.48-17.066666 30.72 0 1.706667-5.12 3.413333-6.826667 3.413333-15.36 0-29.013333 1.706667-44.373333 0-15.36-1.706667-22.186667-8.533333-15.36-22.186667s15.36-29.013333 23.893333-44.373333c-10.24 0-20.48 0-29.013333-1.706667-11.946667-1.706667-17.066667-10.24-11.946667-18.773333zM179.2 580.266667c-8.533333-15.36-17.066667-29.013333-25.6-42.666667v-5.12c3.413333-30.72 8.533333-63.146667 13.653333-97.28h49.493334c-10.24 47.786667 0 98.986667-37.546667 145.066667z m116.053333-18.773334c0 25.6-17.066667 39.253333-44.373333 37.546667-18.773333-1.706667-29.013333-11.946667-34.133333-34.133333h30.72V382.293333h46.08c1.706667 1.706667 1.706667 3.413333 1.706666 5.12v174.08z m32.426667-126.293333H375.466667c1.706667 23.893333 5.12 47.786667 6.826666 71.68v5.12c11.946667 25.6-6.826667 44.373333-20.48 68.266667-35.84-44.373333-25.6-95.573333-34.133333-145.066667z m129.706667 163.84h-71.68c10.24-15.36 17.066667-27.306667 23.893333-39.253333 1.706667-1.706667 5.12-3.413333 6.826667-3.413334 11.946667 0 22.186667 1.706667 34.133333 1.706667h35.84c-8.533333 13.653333-15.36 25.6-22.186667 37.546667-1.706667 1.706667-5.12 3.413333-6.826666 3.413333z m194.56-1.706667h-165.546667c8.533333-13.653333 15.36-27.306667 23.893333-40.96h46.08v-122.88h-29.013333V392.533333h109.226667v40.96h-30.72v122.88h46.08V597.333333z m175.786666 0c-27.306667-1.706667-42.666667-13.653333-44.373333-35.84h46.08v-39.253333c0-8.533333-5.12-13.653333-15.36-13.653333H750.933333V597.333333h-47.786666v-85.333333h-47.786667v-40.96h46.08v-34.133333c-10.24 0-20.48-1.706667-30.72-1.706667v-40.96h30.72c0-5.12 1.706667-8.533333 1.706667-13.653333h46.08c0 3.413333 1.706667 6.826667 1.706666 11.946666 22.186667 0 47.786667 0 58.026667 20.48 10.24 17.066667 10.24 35.84 15.36 56.32h8.533333c25.6 1.706667 40.96 15.36 42.666667 37.546667 1.706667 18.773333 1.706667 37.546667 1.706667 56.32-1.706667 22.186667-20.48 34.133333-49.493334 34.133333z", fill: "#FF3F3C" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M750.933333 435.2v32.426667h22.186667c3.413333-34.133333 1.706667-35.84-22.186667-32.426667z", fill: "#FF3F3C" })
  ] });
}
function WechatIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: size, height: size, viewBox: "0 0 1024 1024", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M664.250054 368.541681c10.015098 0 19.892049 0.732687 29.67281 1.795902-26.647917-122.810047-159.358451-214.077703-310.826188-214.077703-169.353083 0-308.085774 114.232694-308.085774 259.274068 0 83.708494 46.165436 152.460344 123.281791 205.78483l-30.80868 91.730191 107.688651-53.455469c38.558178 7.53665 69.459978 15.308661 107.924012 15.308661 9.66308 0 19.230993-0.470721 28.752858-1.225921-6.025227-20.36584-9.521864-41.723264-9.521864-63.862493C402.328693 476.632491 517.908058 368.541681 664.250054 368.541681zM498.62897 285.87389c23.200398 0 38.557154 15.120372 38.557154 38.061874 0 22.846334-15.356756 38.156018-38.557154 38.156018-23.107277 0-46.260603-15.309684-46.260603-38.156018C452.368366 300.994262 475.522716 285.87389 498.62897 285.87389zM283.016307 362.090758c-23.107277 0-46.402843-15.309684-46.402843-38.156018 0-22.941502 23.295566-38.061874 46.402843-38.061874 23.081695 0 38.46301 15.120372 38.46301 38.061874C321.479317 346.782098 306.098002 362.090758 283.016307 362.090758zM945.448458 606.151333c0-121.888048-123.258255-221.236753-261.683954-221.236753-146.57838 0-262.015505 99.348706-262.015505 221.236753 0 122.06508 115.437126 221.200938 262.015505 221.200938 30.66644 0 61.617359-7.609305 92.423993-15.262612l84.513836 45.786813-23.178909-76.17082C899.379213 735.776599 945.448458 674.90216 945.448458 606.151333zM598.803483 567.994292c-15.332197 0-30.807656-15.096836-30.807656-30.501688 0-15.190981 15.47546-30.477129 30.807656-30.477129 23.295566 0 38.558178 15.286148 38.558178 30.477129C637.361661 552.897456 622.099049 567.994292 598.803483 567.994292zM768.25071 567.994292c-15.213493 0-30.594809-15.096836-30.594809-30.501688 0-15.190981 15.381315-30.477129 30.594809-30.477129 23.107277 0 38.558178 15.286148 38.558178 30.477129C806.808888 552.897456 791.357987 567.994292 768.25071 567.994292z", fill: "#07C160" }) });
}
function WechatMomentsIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 1024 1024", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M512.74 3.413c-19.425 0-38.515 1.14-57.377 3.304a504.166 504.166 0 0 0-131.905 33.38S666.682 378.544 675.775 390.96V30.188c-10.23-3.65-20.794-6.612-31.362-9.346C602.266 9.564 558.186 3.413 512.741 3.413z", fill: "#FA5452" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M871.076 150.368c-13.865-13.783-28.293-26.198-42.95-38.165a513.12 513.12 0 0 0-117.02-69.372s2.496 480.962 0 496.11l256.199-255.286c-4.653-9.684-9.998-19.367-15.562-28.71-21.821-37.14-48.514-72.451-80.667-104.577z", fill: "#6467F0" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M983.665 324.205S644.079 666.187 631.583 675.297h362.083c3.631-10.25 6.703-20.729 9.434-31.211 11.36-42.039 17.49-85.668 17.49-130.895 0-19.367-1.133-38.393-3.29-57.187-5.346-46.476-17.047-90.443-33.635-131.799z", fill: "#5283F0" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M480.02 713.12l256.195 255.294a393.308 393.308 0 0 0 28.856-15.493 498.156 498.156 0 0 0 105.319-80.429c13.63-13.554 26.358-28.14 38.29-42.837 28.857-36.219 52.146-75.407 69.527-116.538-0.106 0.003-482.738 2.512-498.187 0.003z", fill: "#00B1FE" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M348.57 633.037v360.779c10.223 3.642 20.79 6.608 31.361 9.339a504.064 504.064 0 0 0 131.448 17.428c19.425 0 38.516-1.136 57.371-3.304A503.945 503.945 0 0 0 700.662 983.9c-0.004 0.004-342.89-338.445-352.092-350.863z", fill: "#66D020" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M312.552 482.434L56.358 737.724c4.655 9.683 9.997 19.37 15.56 28.706 21.59 37.594 48.511 72.905 80.665 105.038 13.636 13.78 28.293 26.198 42.95 38.158 36.352 28.71 75.663 51.944 117.02 69.376 0-0.338-2.496-481.297 0-496.568z", fill: "#9AD122" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M20.91 380.484A497.63 497.63 0 0 0 3.413 511.372a500.55 500.55 0 0 0 3.294 57.184c5.226 46.144 16.586 90.112 33.52 131.464 0 0 339.247-341.982 352.081-350.863H30.341a365.998 365.998 0 0 0-9.43 31.327z", fill: "#FFC817" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M256.54 73.015a498.558 498.558 0 0 0-105.32 80.428c-13.857 13.786-26.357 28.14-38.283 42.837-28.86 36.223-52.152 75.64-69.533 116.88 0 0 482.628-2.506 498.196 0L285.4 57.863c-9.769 4.676-19.429 9.912-28.86 15.152z", fill: "#FF7612" })
  ] });
}

// src/client/icons.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var PANEL_ICON_BY_LABEL = /* @__PURE__ */ new Map([
  ["\u603B\u63A7\u53F0", LayoutGrid],
  ["\u6211\u7684\u56E2\u961F", Users],
  ["\u8BB0\u5FC6", Brain],
  ["\u6211\u7684\u8BB0\u5FC6", Brain],
  ["\u77E5\u8BC6\u5E93", Library],
  ["\u6211\u7684\u9879\u76EE", FolderKanban],
  ["\u6211\u7684\u9762\u677F", PanelsTopLeft],
  ["\u4EBA\u8BBE\u8D26\u53F7\u5361", UserRound],
  ["\u4EA7\u54C1\u4E2D\u5FC3", Package],
  ["\u4EA7\u54C1\u7EC6\u8282\u56FE", Image],
  ["\u6A21\u677F\u6D77\u62A5", LayoutTemplate],
  ["\u6D77\u62A5\u590D\u523B", Copy],
  ["\u7535\u5546\u8BE6\u60C5\u9875", ShoppingBag],
  ["\u4EA7\u54C1\u5B9A\u4F4D", Target],
  ["\u7206\u6B3E\u6807\u9898", Type],
  ["\u89C6\u9891\u811A\u672C", Clapperboard],
  ["\u76F4\u64AD\u811A\u672C", Mic],
  ["\u914D\u97F3\u5DE5\u574A", AudioLines],
  ["\u6570\u5B57\u4EBA", SquareUserRound],
  ["\u91C7\u96C6\u4E0E\u7D20\u6750", Download],
  ["\u63D2\u4EF6", Blocks],
  ["\u81EA\u52A8\u5316\u4EFB\u52A1", Clock]
]);
function renderUnifiedPanelIcon(label, size = 16) {
  if (label === "\u5C0F\u7EA2\u4E66\u5DE5\u574A") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(XiaohongshuIcon, { size });
  if (label === "\u516C\u4F17\u53F7\u5DE5\u574A") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(WechatIcon, { size });
  if (label === "\u670B\u53CB\u5708\u8FD0\u8425") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(WechatMomentsIcon, { size });
  const Icon2 = PANEL_ICON_BY_LABEL.get(label);
  if (Icon2) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Icon2, { size, strokeWidth: 1.75, "aria-hidden": "true" });
  return null;
}
function UnifiedGroupIcon({ id, size = 16 }) {
  if (id === "content") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(PenLine, { size, strokeWidth: 1.75, "aria-hidden": "true" });
  if (id === "audio-video") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Video, { size, strokeWidth: 1.75, "aria-hidden": "true" });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Puzzle, { size, strokeWidth: 1.75, "aria-hidden": "true" });
}

// src/client/model.ts
var SIDEBAR_LAYOUT_VERSION = 1;
var SIDEBAR_LAYOUT_STORAGE_KEY = "no996.l4.sidebar.layout.v1";
var SEEN_EXTENSIONS_STORAGE_KEY = "no996.l4.sidebar.seenExtensions.v1";
var SIDEBAR_BUCKETS = [
  { id: "core", label: "\u6838\u5FC3\u5165\u53E3", collapsible: false, defaultCollapsed: false },
  { id: "content", label: "\u5185\u5BB9\u521B\u4F5C", collapsible: true, defaultCollapsed: false },
  { id: "audio-video", label: "\u97F3\u89C6\u9891", collapsible: true, defaultCollapsed: true },
  { id: "extensions", label: "\u63D2\u4EF6\u62D3\u5C55", collapsible: true, defaultCollapsed: false }
];
var DEFAULT_CORE_RANK = /* @__PURE__ */ new Map([
  ["\u603B\u63A7\u53F0", 10],
  ["\u8BB0\u5FC6", 20],
  ["\u6211\u7684\u8BB0\u5FC6", 20],
  ["\u77E5\u8BC6\u5E93", 30],
  ["\u81EA\u52A8\u5316\u4EFB\u52A1", 40]
]);
var HIDDEN_PANEL_IDS = /* @__PURE__ */ new Set(["no996.projects", "no996.tools", "no996.agents"]);
var HIDDEN_PANEL_LABELS = /* @__PURE__ */ new Set(["\u6211\u7684\u9879\u76EE", "\u6211\u7684\u9762\u677F", "\u6211\u7684\u56E2\u961F"]);
function isSidebarPanelHidden(entry) {
  return HIDDEN_PANEL_IDS.has(entry.id) || HIDDEN_PANEL_LABELS.has(entry.label);
}
var DEFAULT_CONTENT_RANK = /* @__PURE__ */ new Map([
  ["\u4EBA\u8BBE\u8D26\u53F7\u5361", 110],
  ["\u4EA7\u54C1\u4E2D\u5FC3", 120],
  ["\u4EA7\u54C1\u7EC6\u8282\u56FE", 130],
  ["\u6A21\u677F\u6D77\u62A5", 140],
  ["\u6D77\u62A5\u590D\u523B", 150],
  ["\u7535\u5546\u8BE6\u60C5\u9875", 160],
  ["\u4EA7\u54C1\u5B9A\u4F4D", 170],
  ["\u7206\u6B3E\u6807\u9898", 180],
  ["\u89C6\u9891\u811A\u672C", 190],
  ["\u76F4\u64AD\u811A\u672C", 200],
  ["\u5C0F\u7EA2\u4E66\u5DE5\u574A", 210],
  ["\u516C\u4F17\u53F7\u5DE5\u574A", 220],
  ["\u670B\u53CB\u5708\u8FD0\u8425", 230]
]);
var DEFAULT_AV_RANK = /* @__PURE__ */ new Map([
  ["\u914D\u97F3\u5DE5\u574A", 310],
  ["\u6570\u5B57\u4EBA", 320]
]);
function isDynamicExtensionPanel(entry) {
  if (entry.id === "plugins" || entry.label === "\u63D2\u4EF6" || entry.label === "\u91C7\u96C6\u4E0E\u7D20\u6750") return false;
  return defaultBucketForEntry(entry).bucket === "extensions";
}
function defaultBucketForEntry(entry) {
  const coreRank = DEFAULT_CORE_RANK.get(entry.label);
  if (coreRank !== void 0) return { bucket: "core", rank: coreRank };
  const contentRank = DEFAULT_CONTENT_RANK.get(entry.label);
  if (contentRank !== void 0) return { bucket: "content", rank: contentRank };
  const avRank = DEFAULT_AV_RANK.get(entry.label);
  if (avRank !== void 0) return { bucket: "audio-video", rank: avRank };
  if (entry.label === "\u91C7\u96C6\u4E0E\u7D20\u6750") return { bucket: "extensions", rank: 510 };
  if (entry.id === "plugins" || entry.label === "\u63D2\u4EF6") return { bucket: "extensions", rank: 520 };
  return { bucket: "extensions", rank: 400 + entry.order };
}
function createEmptyLayout() {
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems: {
      core: [],
      content: [],
      "audio-video": [],
      extensions: []
    },
    collapsedBuckets: ["audio-video"],
    customized: false
  };
}
function resolveGroupedPanels(entries, layout) {
  const visibleEntries = entries.filter((entry) => !isSidebarPanelHidden(entry));
  const byId = new Map(visibleEntries.map((entry) => [entry.id, entry]));
  const assigned = /* @__PURE__ */ new Set();
  const out = {
    core: [],
    content: [],
    "audio-video": [],
    extensions: []
  };
  for (const bucket of SIDEBAR_BUCKETS) {
    const savedIds = layout.bucketItems[bucket.id] ?? [];
    for (const id of savedIds) {
      if (assigned.has(id)) continue;
      const entry = byId.get(id);
      if (!entry) continue;
      out[bucket.id].push(entry);
      assigned.add(id);
    }
  }
  const unassigned = visibleEntries.filter((entry) => !assigned.has(entry.id)).map((entry) => ({ entry, ...defaultBucketForEntry(entry) })).sort((a, b) => a.rank - b.rank);
  for (const item of unassigned) {
    out[item.bucket].push(item.entry);
  }
  return out;
}
function movePanelItem(entries, layout, sourceId, targetBucket, targetId, position = "before") {
  if (!sourceId || sourceId === targetId) return layout;
  const grouped = resolveGroupedPanels(entries, layout);
  const nextBucketItems = {
    core: grouped.core.map((e) => e.id).filter((id) => id !== sourceId),
    content: grouped.content.map((e) => e.id).filter((id) => id !== sourceId),
    "audio-video": grouped["audio-video"].map((e) => e.id).filter((id) => id !== sourceId),
    extensions: grouped.extensions.map((e) => e.id).filter((id) => id !== sourceId)
  };
  const dest = nextBucketItems[targetBucket];
  if (targetId) {
    const idx = dest.indexOf(targetId);
    if (idx >= 0) {
      dest.splice(position === "after" ? idx + 1 : idx, 0, sourceId);
    } else {
      dest.push(sourceId);
    }
  } else {
    dest.push(sourceId);
  }
  const nextCollapsed = layout.collapsedBuckets.filter((id) => id !== targetBucket);
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems: nextBucketItems,
    collapsedBuckets: nextCollapsed,
    customized: true
  };
}
function toggleBucketCollapsed(layout, bucketId) {
  const def = SIDEBAR_BUCKETS.find((b) => b.id === bucketId);
  if (!def || !def.collapsible) return layout;
  const set = new Set(layout.collapsedBuckets);
  if (set.has(bucketId)) set.delete(bucketId);
  else set.add(bucketId);
  return {
    ...layout,
    collapsedBuckets: [...set]
  };
}
function parseSidebarLayout(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw;
  if (record.version !== SIDEBAR_LAYOUT_VERSION) return null;
  const rawBuckets = record.bucketItems;
  if (!rawBuckets || typeof rawBuckets !== "object" || Array.isArray(rawBuckets)) return null;
  const bucketMap = rawBuckets;
  const bucketItems = {
    core: [],
    content: [],
    "audio-video": [],
    extensions: []
  };
  for (const bucket of SIDEBAR_BUCKETS) {
    const arr = bucketMap[bucket.id];
    if (Array.isArray(arr)) {
      bucketItems[bucket.id] = arr.filter((item) => typeof item === "string" && item.trim().length > 0);
    }
  }
  if (Array.isArray(bucketMap.panels)) {
    for (const item of bucketMap.panels) {
      if (typeof item === "string" && item.trim().length > 0 && !bucketItems.core.includes(item)) {
        bucketItems.core.push(item);
      }
    }
  }
  const validIds = new Set(SIDEBAR_BUCKETS.map((b) => b.id));
  const collapsedBuckets = Array.isArray(record.collapsedBuckets) ? record.collapsedBuckets.filter((id) => typeof id === "string" && validIds.has(id)) : ["audio-video"];
  return {
    version: SIDEBAR_LAYOUT_VERSION,
    bucketItems,
    collapsedBuckets,
    customized: record.customized === true
  };
}
function readSidebarLayout() {
  try {
    if (typeof localStorage === "undefined") return createEmptyLayout();
    const raw = localStorage.getItem(SIDEBAR_LAYOUT_STORAGE_KEY);
    if (!raw) return createEmptyLayout();
    const parsed = parseSidebarLayout(JSON.parse(raw));
    return parsed ?? createEmptyLayout();
  } catch {
    return createEmptyLayout();
  }
}
function writeSidebarLayout(state) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(SIDEBAR_LAYOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
  }
}
function readSeenExtensionIds() {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(SEEN_EXTENSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}
function writeSeenExtensionIds(ids) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(SEEN_EXTENSIONS_STORAGE_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
  }
}
function markExtensionSeen(currentIds, id) {
  if (!id || currentIds.includes(id)) return [...currentIds];
  const next = [...currentIds, id];
  writeSeenExtensionIds(next);
  return next;
}

// src/client/SidebarRoot.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var TAB_STORAGE_KEY = "no996.l4.sidebar.tab.v1";
function readActiveTab() {
  try {
    if (typeof localStorage === "undefined") return "workbench";
    return localStorage.getItem(TAB_STORAGE_KEY) === "workspaces" ? "workspaces" : "workbench";
  } catch {
    return "workbench";
  }
}
function writeActiveTab(tab) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(TAB_STORAGE_KEY, tab);
  } catch {
  }
}
var ROW_BADGES = /* @__PURE__ */ new Map([
  ["\u4EA7\u54C1\u5B9A\u4F4D", "new"],
  ["\u5C0F\u7EA2\u4E66\u5DE5\u574A", "beta"],
  ["\u516C\u4F17\u53F7\u5DE5\u574A", "beta"],
  ["\u670B\u53CB\u5708\u8FD0\u8425", "new"],
  ["\u91C7\u96C6\u4E0E\u7D20\u6750", "beta"]
]);
function CollapseIcon({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { width: size, height: size, viewBox: "0 0 18 18", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("rect", { x: "2.2", y: "2.8", width: "13.6", height: "12.4", rx: "2.4" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M6.8 2.8v12.4" })
  ] });
}
function ChevronIcon({ open }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "svg",
    {
      className: `no996-l4-bucket__chevron${open ? " is-open" : ""}`,
      width: "13",
      height: "13",
      viewBox: "0 0 16 16",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M4.2 6.2 8 10l3.8-3.8" })
    }
  );
}
function SidebarRoot({
  collapsed = false,
  width = 248,
  drawer = false,
  animating = false,
  toggleSidebar,
  selectPanel,
  openNativeSettings,
  openPluginsPanel,
  setThemePreference,
  openSplitChat,
  toggleSplitChat,
  createAndOpenSplitChat,
  usePanels,
  useInstalledBundles,
  usePanelInfo,
  useColorScheme,
  renderSlot,
  renderFactorySlot,
  sectionHookContext
}) {
  const wide = drawer || !collapsed;
  const panels = usePanels((snapshot) => snapshot);
  const useBundles = useInstalledBundles ?? ((selector) => selector([]));
  const installedBundles = useBundles((snapshot) => snapshot);
  const activePanelId = usePanelInfo((info) => info.activePanelId);
  const [activeTab, setActiveTab] = (0, import_react4.useState)(() => readActiveTab());
  const [layout, setLayout] = (0, import_react4.useState)(() => readSidebarLayout());
  const [seenExtIds, setSeenExtIds] = (0, import_react4.useState)(() => readSeenExtensionIds());
  const [draggingId, setDraggingId] = (0, import_react4.useState)(null);
  const [dropIndicator, setDropIndicator] = (0, import_react4.useState)(null);
  const [noticeOpen, setNoticeOpen] = (0, import_react4.useState)(false);
  const [viewMenuOpen, setViewMenuOpen] = (0, import_react4.useState)(false);
  const [settingsMenuOpen, setSettingsMenuOpen] = (0, import_react4.useState)(false);
  const [splitMenuOpen, setSplitMenuOpen] = (0, import_react4.useState)(false);
  const [spaceMenuOpen, setSpaceMenuOpen] = (0, import_react4.useState)(false);
  const [spaceInfo, setSpaceInfo] = (0, import_react4.useState)(null);
  const [searchOpen, setSearchOpen] = (0, import_react4.useState)(false);
  const [searchQuery, setSearchQuery] = (0, import_react4.useState)("");
  const [searchIndex, setSearchIndex] = (0, import_react4.useState)(0);
  const useScheme = useColorScheme ?? ((selector) => selector("light"));
  const themeMode = useScheme((scheme) => scheme);
  const viewMenuRef = (0, import_react4.useRef)(null);
  const settingsMenuRef = (0, import_react4.useRef)(null);
  const splitMenuRef = (0, import_react4.useRef)(null);
  const spaceMenuRef = (0, import_react4.useRef)(null);
  const searchWrapRef = (0, import_react4.useRef)(null);
  const scrollerRef = (0, import_react4.useRef)(null);
  const searchInputRef = (0, import_react4.useRef)(null);
  (0, import_react4.useEffect)(() => {
    let active = true;
    fetch("/local/v1/space/context", { credentials: "same-origin", cache: "no-store" }).then((res) => res.ok ? res.json() : null).then((data) => {
      if (!active || !data || data.ok !== true || !data.spaceId) return;
      setSpaceInfo({
        spaceId: String(data.spaceId),
        label: String(data.label || data.spaceId),
        controlOrigin: String(data.controlOrigin || "")
      });
    }).catch(() => {
    });
    return () => {
      active = false;
    };
  }, []);
  (0, import_react4.useEffect)(() => {
    const onGlobalKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        setSearchOpen(true);
        setSearchIndex(0);
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    };
    document.addEventListener("keydown", onGlobalKey);
    return () => document.removeEventListener("keydown", onGlobalKey);
  }, []);
  const applyThemeMode = (0, import_react4.useCallback)((mode) => {
    setThemePreference?.(mode);
    setSettingsMenuOpen(false);
  }, [setThemePreference]);
  (0, import_react4.useEffect)(() => {
    if (!viewMenuOpen && !settingsMenuOpen && !splitMenuOpen && !spaceMenuOpen && !searchOpen) return void 0;
    const onPointerDown = (event) => {
      const target = event.target;
      if (viewMenuOpen && viewMenuRef.current && !viewMenuRef.current.contains(target)) {
        setViewMenuOpen(false);
      }
      if (settingsMenuOpen && settingsMenuRef.current && !settingsMenuRef.current.contains(target)) {
        setSettingsMenuOpen(false);
      }
      if (splitMenuOpen && splitMenuRef.current && !splitMenuRef.current.contains(target)) {
        setSplitMenuOpen(false);
      }
      if (spaceMenuOpen && spaceMenuRef.current && !spaceMenuRef.current.contains(target)) {
        setSpaceMenuOpen(false);
      }
      if (searchOpen && searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setViewMenuOpen(false);
        setSettingsMenuOpen(false);
        setSplitMenuOpen(false);
        setSpaceMenuOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [viewMenuOpen, settingsMenuOpen, splitMenuOpen, spaceMenuOpen, searchOpen]);
  const handleOpenNativeSettings = (0, import_react4.useCallback)(() => {
    if (openNativeSettings) {
      openNativeSettings();
      return;
    }
    const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
    window.dispatchEvent(new KeyboardEvent("keydown", {
      key: ",",
      code: "Comma",
      ctrlKey: !isMac,
      metaKey: isMac,
      altKey: true,
      bubbles: true,
      cancelable: true
    }));
  }, [openNativeSettings]);
  (0, import_react4.useEffect)(() => {
    writeSidebarLayout(layout);
  }, [layout]);
  (0, import_react4.useEffect)(() => {
    writeActiveTab(activeTab);
  }, [activeTab]);
  const grouped = (0, import_react4.useMemo)(() => resolveGroupedPanels(panels, layout), [panels, layout]);
  const collapsedSet = (0, import_react4.useMemo)(() => new Set(layout.collapsedBuckets), [layout.collapsedBuckets]);
  const dynamicExtPanels = (0, import_react4.useMemo)(
    () => panels.filter((entry) => !isSidebarPanelHidden(entry) && isDynamicExtensionPanel(entry)),
    [panels]
  );
  const unseenExtSet = (0, import_react4.useMemo)(
    () => new Set(dynamicExtPanels.filter((entry) => !seenExtIds.includes(entry.id)).map((entry) => entry.id)),
    [dynamicExtPanels, seenExtIds]
  );
  const configOnlyBundles = (0, import_react4.useMemo)(() => {
    const panelNames = new Set(panels.map((p) => p.label.toLowerCase()));
    return installedBundles.filter((bundle) => {
      if (bundle.name === "@newbiecheng/dsh-no996-editor" && panels.some((p) => p.id === "no996-openfilm")) return false;
      return !panelNames.has(bundle.label.toLowerCase());
    });
  }, [installedBundles, panels]);
  (0, import_react4.useEffect)(() => {
    if (unseenExtSet.size === 0) return;
    setLayout((prev) => {
      if (!prev.collapsedBuckets.includes("extensions")) return prev;
      return { ...prev, collapsedBuckets: prev.collapsedBuckets.filter((id) => id !== "extensions") };
    });
  }, [unseenExtSet]);
  const handleSelectPanel = (0, import_react4.useCallback)((id) => {
    if (isDynamicExtensionPanel({ id, order: 0, label: panels.find((p) => p.id === id)?.label ?? id })) {
      setSeenExtIds((prev) => markExtensionSeen(prev, id));
    }
    selectPanel?.(id);
  }, [panels, selectPanel]);
  const openWorkbench = (0, import_react4.useCallback)(() => {
    setActiveTab("workbench");
    selectPanel?.("no996.workbench");
  }, [selectPanel]);
  const handleToggleBucket = (0, import_react4.useCallback)((bucketId) => {
    setLayout((prev) => toggleBucketCollapsed(prev, bucketId));
  }, []);
  const handleResetLayout = (0, import_react4.useCallback)(() => {
    setLayout(createEmptyLayout());
  }, []);
  const clearDrag = (0, import_react4.useCallback)(() => {
    setDraggingId(null);
    setDropIndicator(null);
  }, []);
  const commitMove = (0, import_react4.useCallback)(
    (sourceId, bucket, targetId, position) => {
      setLayout((prev) => movePanelItem(panels, prev, sourceId, bucket, targetId, position));
      clearDrag();
    },
    [panels, clearDrag]
  );
  const handleRowDragStart = (event, id) => {
    if (!wide) {
      event.preventDefault();
      return;
    }
    setDraggingId(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  };
  const handleRowDragOver = (event, bucket, targetId) => {
    if (!draggingId || draggingId === targetId) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    const rect = event.currentTarget.getBoundingClientRect();
    const position = event.clientY - rect.top < rect.height / 2 ? "before" : "after";
    setDropIndicator({ bucket, targetId, position });
  };
  const handleRowDrop = (event, bucket, targetId) => {
    event.preventDefault();
    event.stopPropagation();
    const sourceId = draggingId || event.dataTransfer.getData("text/plain");
    if (!sourceId || sourceId === targetId) {
      clearDrag();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const position = event.clientY - rect.top < rect.height / 2 ? "before" : "after";
    commitMove(sourceId, bucket, targetId, position);
  };
  const handleBucketDragOver = (event, bucket) => {
    if (!draggingId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropIndicator({ bucket, targetId: null, position: "after" });
  };
  const handleBucketDrop = (event, bucket) => {
    event.preventDefault();
    const sourceId = draggingId || event.dataTransfer.getData("text/plain");
    if (!sourceId) {
      clearDrag();
      return;
    }
    commitMove(sourceId, bucket, null, "after");
  };
  const handleRowKeyDown = (event, bucket, id) => {
    if (!event.altKey || event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    const items = grouped[bucket];
    const idx = items.findIndex((item) => item.id === id);
    if (idx < 0) return;
    const targetIdx = event.key === "ArrowUp" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    event.preventDefault();
    const target = items[targetIdx];
    commitMove(id, bucket, target.id, event.key === "ArrowUp" ? "before" : "after");
  };
  const renderRow = (entry, bucket, indented = false) => {
    const active = entry.id === activePanelId;
    const isDragging = draggingId === entry.id;
    const isBefore = dropIndicator?.bucket === bucket && dropIndicator.targetId === entry.id && dropIndicator.position === "before";
    const isAfter = dropIndicator?.bucket === bucket && dropIndicator.targetId === entry.id && dropIndicator.position === "after";
    const badge = ROW_BADGES.get(entry.label) ?? (unseenExtSet.has(entry.id) ? "new" : void 0);
    const isDynamic = isDynamicExtensionPanel(entry);
    const unifiedIcon = isDynamic ? null : renderUnifiedPanelIcon(entry.label, wide ? 16 : 18);
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "div",
      {
        draggable: wide,
        className: `no996-l4-rowWrap${isBefore ? " is-drop-before" : ""}${isAfter ? " is-drop-after" : ""}${isDragging ? " is-dragging" : ""}`,
        onDragStart: (event) => handleRowDragStart(event, entry.id),
        onDragEnd: clearDrag,
        onDragOver: (event) => handleRowDragOver(event, bucket, entry.id),
        onDrop: (event) => handleRowDrop(event, bucket, entry.id),
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: entry.label, side: "right", portal: true, disabled: wide, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            className: `no996-l4-row${indented ? " is-indented" : ""}${active ? " is-active" : ""}`,
            "data-no996-panel-id": entry.id,
            "aria-current": active ? "page" : void 0,
            "aria-label": entry.label,
            onClick: () => handleSelectPanel(entry.id),
            onKeyDown: (event) => handleRowKeyDown(event, bucket, entry.id),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-row__icon", "aria-hidden": "true", children: unifiedIcon ?? renderFactorySlot("sidebar.panel.icon", { id: entry.id, size: wide ? 16 : 18, active }) ?? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Puzzle, { size: wide ? 16 : 18, strokeWidth: 1.75, "aria-hidden": "true" }) }),
              wide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-row__label", children: entry.label }) : null,
              wide && badge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `no996-l4-badge no996-l4-badge--${badge}`, children: badge === "new" ? "NEW" : "BETA" }) : null
            ]
          }
        ) })
      },
      entry.id
    );
  };
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const searchResults = (0, import_react4.useMemo)(() => {
    const bucketLabels = new Map(SIDEBAR_BUCKETS.map((b) => [b.id, b.label]));
    const flat = [];
    for (const bucket of SIDEBAR_BUCKETS) {
      for (const entry of grouped[bucket.id]) {
        if (!normalizedQuery || entry.label.toLowerCase().includes(normalizedQuery) || (bucketLabels.get(bucket.id) ?? "").toLowerCase().includes(normalizedQuery)) {
          flat.push({
            id: entry.id,
            label: entry.label,
            group: bucketLabels.get(bucket.id) ?? "",
            badge: ROW_BADGES.get(entry.label) ?? (unseenExtSet.has(entry.id) ? "new" : void 0)
          });
        }
      }
    }
    for (const bundle of configOnlyBundles) {
      if (!normalizedQuery || bundle.label.toLowerCase().includes(normalizedQuery) || bundle.name.toLowerCase().includes(normalizedQuery) || "\u63D2\u4EF6\u62D3\u5C55".includes(normalizedQuery)) {
        flat.push({
          id: "plugins",
          label: `${bundle.label}\uFF08\u914D\u7F6E\uFF09`,
          group: "\u63D2\u4EF6\u62D3\u5C55"
        });
      }
    }
    return flat;
  }, [grouped, normalizedQuery, unseenExtSet, configOnlyBundles]);
  const selectSearchResult = (0, import_react4.useCallback)((id) => {
    handleSelectPanel(id);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchIndex(0);
    searchInputRef.current?.blur();
  }, [handleSelectPanel]);
  const renderCollapsibleBucket = (bucketId, label) => {
    const items = grouped[bucketId];
    const isExt = bucketId === "extensions";
    if (items.length === 0 && !draggingId && !(isExt && configOnlyBundles.length > 0)) return null;
    const open = !collapsedSet.has(bucketId);
    const isDropTarget = draggingId !== null && dropIndicator?.bucket === bucketId && dropIndicator.targetId === null;
    const extCount = isExt ? dynamicExtPanels.length + configOnlyBundles.length : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "section",
      {
        className: `no996-l4-bucket${isDropTarget ? " is-drop-target" : ""}`,
        "data-no996-bucket": bucketId,
        "aria-label": label,
        onDragOver: (event) => handleBucketDragOver(event, bucketId),
        onDrop: (event) => handleBucketDrop(event, bucketId),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-bucket__headerRow", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                type: "button",
                className: "no996-l4-bucket__header",
                "aria-expanded": open,
                onClick: () => handleToggleBucket(bucketId),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "no996-l4-bucket__headLeft", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-bucket__icon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(UnifiedGroupIcon, { id: bucketId, size: 16 }) }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-bucket__title", children: label }),
                    isExt && extCount > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-extCount", "aria-label": `\u5DF2\u5B89\u88C5 ${extCount} \u4E2A\u63D2\u4EF6`, children: extCount }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ChevronIcon, { open })
                ]
              }
            ),
            isExt ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u7BA1\u7406\u6216\u5B89\u88C5\u63D2\u4EF6", side: "right", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "button",
              {
                type: "button",
                className: "no996-l4-extAddBtn",
                "aria-label": "\u7BA1\u7406\u6216\u5B89\u88C5\u63D2\u4EF6",
                onClick: (event) => {
                  event.stopPropagation();
                  if (openPluginsPanel) openPluginsPanel();
                  else selectPanel?.("plugins");
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Plus, { size: 13.5, strokeWidth: 1.9, "aria-hidden": "true" })
              }
            ) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "div",
            {
              className: `no996-l4-bucket__collapse${open ? " is-open" : ""}`,
              "aria-hidden": !open,
              ...!open ? { inert: "" } : {},
              children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-bucket__collapseInner", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-bucket__body", children: [
                items.map((entry) => renderRow(entry, bucketId, true)),
                isExt && configOnlyBundles.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-extConfigList", role: "group", "aria-label": "\u5DF2\u542F\u7528\u7684\u6269\u5C55\u80FD\u529B", children: configOnlyBundles.map((bundle) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-row is-indented is-ext-config",
                    "data-no996-bundle-name": bundle.name,
                    onClick: () => openPluginsPanel ? openPluginsPanel() : selectPanel?.("plugins"),
                    title: `${bundle.name}\uFF08\u70B9\u51FB\u6253\u5F00\u63D2\u4EF6\u7BA1\u7406\uFF09`,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-row__icon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Puzzle, { size: 14, strokeWidth: 1.75 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-row__label", children: bundle.label }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-extTag", children: "\u914D\u7F6E" })
                    ]
                  },
                  bundle.name
                )) }) : null
              ] }) })
            }
          )
        ]
      },
      bucketId
    );
  };
  const coreDropTarget = draggingId !== null && dropIndicator?.bucket === "core" && dropIndicator.targetId === null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "aside",
    {
      className: `no996-l4-sidebar${wide ? " is-wide" : " is-rail"}${drawer ? " is-drawer" : ""}`,
      "data-no996-l4-sidebar": "",
      "data-sidebar-collapsed": wide ? void 0 : "",
      "data-sidebar-animating": animating || void 0,
      style: wide ? { width } : void 0,
      "aria-label": "\u5BFC\u822A",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__header", "data-window-drag": "true", children: wide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u56DE\u5230\u603B\u63A7\u53F0", side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "button",
            {
              type: "button",
              className: "no996-l4-sidebar__brand",
              "aria-label": "\u56DE\u5230\u603B\u63A7\u53F0",
              onClick: openWorkbench,
              children: [
                renderSlot("sidebar.brand.mark", { size: 24 }),
                renderSlot("sidebar.brand.name", {})
              ]
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-headerActions", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: viewMenuRef, className: "no996-l4-viewSelect", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                type: "button",
                className: `no996-l4-viewSelect__trigger${viewMenuOpen ? " is-open" : ""}`,
                "aria-haspopup": "menu",
                "aria-expanded": viewMenuOpen,
                "aria-label": "\u5207\u6362\u6A21\u5F0F",
                onClick: () => setViewMenuOpen((v) => !v),
                children: [
                  activeTab === "workbench" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(LayoutGrid, { className: "no996-l4-viewSelect__leadIcon", size: 13, strokeWidth: 1.8, "aria-hidden": "true" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MessageSquare, { className: "no996-l4-viewSelect__leadIcon", size: 13, strokeWidth: 1.8, "aria-hidden": "true" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: activeTab === "workbench" ? "\u5DE5\u4F5C\u53F0" : "\u8D85\u7EA7\u5BF9\u8BDD" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ChevronDown, { className: "no996-l4-viewSelect__caret", size: 12.5, strokeWidth: 1.85, "aria-hidden": "true" })
                ]
              }
            ),
            viewMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-viewSelect__menu", role: "menu", "aria-label": "\u5207\u6362\u6A21\u5F0F", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  role: "menuitemradio",
                  "aria-checked": activeTab === "workbench",
                  className: `no996-l4-viewSelect__item${activeTab === "workbench" ? " is-selected" : ""}`,
                  onClick: () => {
                    setActiveTab("workbench");
                    setViewMenuOpen(false);
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "no996-l4-viewSelect__itemLeft", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(LayoutGrid, { size: 14, strokeWidth: 1.8 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "no996-l4-viewSelect__itemText", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemTitle", children: "\u5DE5\u4F5C\u53F0" }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemSub", children: "\u603B\u63A7\u3001\u5DE5\u5177\u4E0E\u63D2\u4EF6" })
                      ] })
                    ] }),
                    activeTab === "workbench" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Check, { className: "no996-l4-viewSelect__check", size: 14, strokeWidth: 2.1, "aria-hidden": "true" }) : null
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  role: "menuitemradio",
                  "aria-checked": activeTab === "workspaces",
                  className: `no996-l4-viewSelect__item${activeTab === "workspaces" ? " is-selected" : ""}`,
                  onClick: () => {
                    setActiveTab("workspaces");
                    setViewMenuOpen(false);
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "no996-l4-viewSelect__itemLeft", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemIcon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MessageSquare, { size: 14, strokeWidth: 1.8 }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "no996-l4-viewSelect__itemText", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemTitle", children: "\u8D85\u7EA7\u5BF9\u8BDD" }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-viewSelect__itemSub", children: "\u5BF9\u8BDD\u3001\u76EE\u5F55\u4E0E\u5386\u53F2" })
                      ] })
                    ] }),
                    activeTab === "workspaces" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Check, { className: "no996-l4-viewSelect__check", size: 14, strokeWidth: 2.1, "aria-hidden": "true" }) : null
                  ]
                }
              )
            ] }) : null
          ] }) })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u5C55\u5F00\u4FA7\u8FB9\u680F", side: "right", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            "data-sidebar-toggle": "true",
            className: "no996-l4-sidebar__toggle",
            "aria-label": "\u5C55\u5F00\u4FA7\u8FB9\u680F",
            onClick: () => toggleSidebar?.(),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-sidebar__railMark", "aria-hidden": "true", children: renderSlot("sidebar.brand.mark", { size: 24 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-sidebar__toggleGlyph", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CollapseIcon, { size: 17 }) }),
              renderSlot("sidebar.toggle.badge", {})
            ]
          }
        ) }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "div",
          {
            ref: scrollerRef,
            className: "no996-l4-sidebar__scroll",
            "data-sidebar-scrollport": wide ? "" : void 0,
            hidden: wide && activeTab !== "workbench",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "section",
                {
                  className: `no996-l4-bucket${coreDropTarget ? " is-drop-target" : ""}`,
                  "data-no996-bucket": "core",
                  "aria-label": "\u6838\u5FC3\u5165\u53E3",
                  onDragOver: (event) => handleBucketDragOver(event, "core"),
                  onDrop: (event) => handleBucketDrop(event, "core"),
                  children: grouped.core.map((entry) => renderRow(entry, "core"))
                }
              ),
              wide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__divider", role: "separator" }) : dynamicExtPanels.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__divider", role: "separator" }) : null,
              wide ? SIDEBAR_BUCKETS.filter((b) => b.collapsible).map((b) => renderCollapsibleBucket(b.id, b.label)) : dynamicExtPanels.map((entry) => renderRow(entry, "extensions"))
            ]
          }
        ),
        wide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "div",
          {
            className: "no996-l4-workspacesTab",
            role: "tabpanel",
            "aria-label": "\u8D85\u7EA7\u5BF9\u8BDD",
            hidden: activeTab !== "workspaces",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: spaceMenuRef, className: "no996-l4-spaceSwitch", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-spaceSwitch__btn",
                    "aria-haspopup": "menu",
                    "aria-expanded": spaceMenuOpen,
                    onClick: () => setSpaceMenuOpen((v) => !v),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-spaceSwitch__dot", "aria-hidden": "true" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-spaceSwitch__label", children: spaceInfo?.label ?? "\u9ED8\u8BA4\u7A7A\u95F4" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ChevronDown, { className: `no996-l4-spaceSwitch__caret${spaceMenuOpen ? " is-open" : ""}`, size: 13, strokeWidth: 1.85, "aria-hidden": "true" })
                    ]
                  }
                ),
                spaceMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-spaceSwitch__menu", role: "menu", "aria-label": "\u5DE5\u4F5C\u7A7A\u95F4", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-spaceSwitch__meta", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: spaceInfo?.label ?? "\u9ED8\u8BA4\u7A7A\u95F4" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: spaceInfo?.spaceId ?? "space-main" })
                  ] }),
                  spaceInfo?.controlOrigin ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      className: "no996-l4-spaceSwitch__item",
                      onClick: () => {
                        setSpaceMenuOpen(false);
                        window.location.href = spaceInfo.controlOrigin;
                      },
                      children: "\u5207\u6362 / \u7BA1\u7406\u7A7A\u95F4"
                    }
                  ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-spaceSwitch__hint", children: "\u5F53\u524D\u4E3A\u5355\u7A7A\u95F4\u6A21\u5F0F" })
                ] }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-workspaces", children: renderSlot("sidebar.workspaces", {
                wide,
                expandSidebar: () => {
                  if (collapsed) toggleSidebar?.();
                }
              }, { hookContext: sectionHookContext }) })
            ]
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-sidebar__footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__divider", role: "separator" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-sidebar__footerRow", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__footerActions", children: renderSlot("sidebar.footer.action", { wide }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-sidebar__footerRight", children: [
              wide && layout.customized ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u6062\u590D\u9ED8\u8BA4\u6392\u5E8F", side: "top", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "no996-l4-resetIconBtn",
                  "aria-label": "\u6062\u590D\u9ED8\u8BA4\u6392\u5E8F",
                  onClick: handleResetLayout,
                  children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(RotateCcw, { size: 14, strokeWidth: 1.75, "aria-hidden": "true" })
                }
              ) }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-sidebar__settingsSlot", children: renderSlot("sidebar.settings", { wide }) })
            ] })
          ] })
        ] }),
        typeof document !== "undefined" ? (0, import_react_dom.createPortal)(
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "no996-l4-topbar", "data-no996-l4-topbar": "", "aria-label": "\u9876\u90E8\u5DE5\u5177\u680F", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__left", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: wide ? "\u6536\u8D77\u4FA7\u8FB9\u680F" : "\u5C55\u5F00\u4FA7\u8FB9\u680F", side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "no996-l4-topbar__iconBtn",
                  "aria-label": wide ? "\u6536\u8D77\u4FA7\u8FB9\u680F" : "\u5C55\u5F00\u4FA7\u8FB9\u680F",
                  onClick: () => toggleSidebar?.(),
                  children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CollapseIcon, { size: 15 })
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__noticeWrap", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-topbar__noticeBtn",
                    "aria-expanded": noticeOpen,
                    onClick: () => setNoticeOpen((v) => !v),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Bell, { size: 14, strokeWidth: 1.75, "aria-hidden": "true" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u516C\u544A" })
                    ]
                  }
                ),
                noticeOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__popover", role: "status", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u5DE5\u4F5C\u53F0\u516C\u544A" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u5F53\u524D\u4E3A\u300C\u4ECA\u5929\u4E0D\u52A0\u73ED AI\u300D\u684C\u9762\u7AEF L4 \u4FA7\u680F\u7248\u672C\uFF0C\u652F\u6301\u6D45/\u6DF1\u8272\u5207\u6362\u3001\u53CC\u6807\u7B7E\u9875\u5DE5\u4F5C\u533A\u4E0E\u62D6\u62FD\u6392\u5E8F\u3002" })
                ] }) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-topbar__center", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: searchWrapRef, className: `no996-l4-cmd${searchOpen ? " is-open" : ""}`, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-cmd__bar", onClick: () => {
                setSearchOpen(true);
                searchInputRef.current?.focus();
              }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Search, { className: "no996-l4-cmd__icon", size: 13.5, strokeWidth: 1.8, "aria-hidden": "true" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    ref: searchInputRef,
                    type: "text",
                    className: "no996-l4-cmd__input",
                    value: searchQuery,
                    placeholder: "\u641C\u7D22\u5DE5\u5177\u3001\u9875\u9762\u6216\u63D2\u4EF6\u2026",
                    "aria-label": "\u5168\u5C40\u641C\u7D22",
                    "aria-expanded": searchOpen,
                    "aria-autocomplete": "list",
                    onFocus: () => setSearchOpen(true),
                    onChange: (event) => {
                      setSearchQuery(event.target.value);
                      setSearchIndex(0);
                      setSearchOpen(true);
                    },
                    onKeyDown: (event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setSearchIndex((i) => searchResults.length ? (i + 1) % searchResults.length : 0);
                      } else if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setSearchIndex((i) => searchResults.length ? (i - 1 + searchResults.length) % searchResults.length : 0);
                      } else if (event.key === "Enter" && searchResults[searchIndex]) {
                        event.preventDefault();
                        selectSearchResult(searchResults[searchIndex].id);
                      } else if (event.key === "Escape") {
                        setSearchOpen(false);
                        setSearchQuery("");
                        searchInputRef.current?.blur();
                      }
                    }
                  }
                ),
                searchQuery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-cmd__clear",
                    "aria-label": "\u6E05\u7A7A\u641C\u7D22",
                    onClick: (event) => {
                      event.stopPropagation();
                      setSearchQuery("");
                      setSearchIndex(0);
                      searchInputRef.current?.focus();
                    },
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(X, { size: 12.5, strokeWidth: 1.9, "aria-hidden": "true" })
                  }
                ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("kbd", { className: "no996-l4-cmd__kbd", children: "Ctrl K" })
              ] }),
              searchOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-cmd__panel", role: "listbox", "aria-label": "\u641C\u7D22\u7ED3\u679C", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-cmd__head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: normalizedQuery ? `\u5339\u914D\u5230 ${searchResults.length} \u9879` : "\u5FEB\u901F\u8DF3\u8F6C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-cmd__hint", children: "\u2191\u2193 \u9009\u62E9 \xB7 Enter \u6253\u5F00" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-cmd__list", children: searchResults.length > 0 ? searchResults.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "button",
                  {
                    type: "button",
                    role: "option",
                    "aria-selected": idx === searchIndex,
                    className: `no996-l4-cmd__item${idx === searchIndex ? " is-active" : ""}`,
                    onMouseEnter: () => setSearchIndex(idx),
                    onClick: () => selectSearchResult(item.id),
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-cmd__itemIcon", "aria-hidden": "true", children: renderUnifiedPanelIcon(item.label, 15) ?? renderFactorySlot("sidebar.panel.icon", { id: item.id, size: 15, active: idx === searchIndex }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-cmd__itemLabel", children: item.label }),
                      item.badge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `no996-l4-badge no996-l4-badge--${item.badge}`, children: item.badge === "new" ? "NEW" : "BETA" }) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-cmd__itemGroup", children: item.group })
                    ]
                  },
                  item.id
                )) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-cmd__empty", children: [
                  "\u672A\u627E\u5230\u4E0E\u300C",
                  searchQuery,
                  "\u300D\u5339\u914D\u7684\u5DE5\u5177\u6216\u9875\u9762"
                ] }) })
              ] }) : null
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__right", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: splitMenuRef, className: "no996-l4-topbar__splitGroup", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u5C55\u5F00 / \u6536\u8D77\u53F3\u4FA7\u5206\u5C4F\u5BF9\u8BDD", side: "bottom", align: "end", portal: true, disabled: splitMenuOpen, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-topbar__iconBtn no996-l4-topbar__splitMain",
                    "aria-label": "\u5C55\u5F00\u6216\u6536\u8D77\u53F3\u4FA7\u5206\u5C4F\u5BF9\u8BDD",
                    onClick: () => toggleSplitChat ? toggleSplitChat() : openSplitChat?.("sidebar"),
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PanelRight, { size: 15, strokeWidth: 1.75, "aria-hidden": "true" })
                  }
                ) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-topbar__splitCaret",
                    "aria-label": "\u66F4\u591A\u5206\u5C4F\u9009\u9879",
                    "aria-haspopup": "menu",
                    "aria-expanded": splitMenuOpen,
                    onClick: () => setSplitMenuOpen((v) => !v),
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(ChevronDown, { size: 12, strokeWidth: 2, "aria-hidden": "true" })
                  }
                ),
                splitMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__menu", role: "menu", "aria-label": "\u5BF9\u8BDD\u663E\u793A\u65B9\u5F0F", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__menuLabel", children: [
                    "AI \u5206\u5C4F\u5BF9\u8BDD",
                    activePanelId ? ` \xB7 ${panels.find((p) => p.id === activePanelId)?.label ?? "\u5F53\u524D\u9875"}` : ""
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      className: "no996-l4-topbar__menuItem",
                      onClick: () => {
                        setSplitMenuOpen(false);
                        openSplitChat?.("sidebar");
                      },
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u53F3\u4FA7\u5206\u5C4F\u505C\u9760" })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      className: "no996-l4-topbar__menuItem",
                      onClick: () => {
                        setSplitMenuOpen(false);
                        openSplitChat?.("float");
                      },
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u72EC\u7ACB\u60AC\u6D6E\u7A97" })
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-topbar__menuSep", role: "separator" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      className: "no996-l4-topbar__menuItem",
                      onClick: () => {
                        setSplitMenuOpen(false);
                        void createAndOpenSplitChat?.();
                      },
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u65B0\u5EFA\u5E76\u5206\u5C4F" })
                    }
                  )
                ] }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u56DE\u5230\u603B\u63A7\u53F0", side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "button",
                {
                  type: "button",
                  className: "no996-l4-topbar__iconBtn",
                  "aria-label": "\u56DE\u5230\u603B\u63A7\u53F0",
                  onClick: openWorkbench,
                  children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(LayoutGrid, { size: 15, strokeWidth: 1.75, "aria-hidden": "true" })
                }
              ) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { ref: settingsMenuRef, className: "no996-l4-topbar__settingsWrap", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: "\u663E\u793A\u4E0E\u8BBE\u7F6E", side: "bottom", align: "end", portal: true, disabled: settingsMenuOpen, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "no996-l4-topbar__iconBtn",
                    "aria-label": "\u663E\u793A\u4E0E\u8BBE\u7F6E",
                    "aria-haspopup": "menu",
                    "aria-expanded": settingsMenuOpen,
                    onClick: () => setSettingsMenuOpen((v) => !v),
                    children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Settings, { size: 15, strokeWidth: 1.75, "aria-hidden": "true" })
                  }
                ) }),
                settingsMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "no996-l4-topbar__menu", role: "menu", "aria-label": "\u663E\u793A\u4E3B\u9898\u4E0E\u8BBE\u7F6E", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-topbar__menuLabel", children: "\u663E\u793A\u4E3B\u9898" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                    "button",
                    {
                      type: "button",
                      role: "menuitemradio",
                      "aria-checked": themeMode === "light",
                      className: `no996-l4-topbar__menuItem${themeMode === "light" ? " is-selected" : ""}`,
                      onClick: () => applyThemeMode("light"),
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6D45\u8272" }),
                        themeMode === "light" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-topbar__check", children: "\u2713" }) : null
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                    "button",
                    {
                      type: "button",
                      role: "menuitemradio",
                      "aria-checked": themeMode === "dark",
                      className: `no996-l4-topbar__menuItem${themeMode === "dark" ? " is-selected" : ""}`,
                      onClick: () => applyThemeMode("dark"),
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6DF1\u8272" }),
                        themeMode === "dark" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "no996-l4-topbar__check", children: "\u2713" }) : null
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "no996-l4-topbar__menuSep", role: "separator" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      className: "no996-l4-topbar__menuItem",
                      onClick: () => {
                        setSettingsMenuOpen(false);
                        handleOpenNativeSettings();
                      },
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6253\u5F00\u5B8C\u6574\u8BBE\u7F6E" })
                    }
                  )
                ] }) : null
              ] })
            ] })
          ] }),
          document.body
        ) : null
      ]
    }
  );
}

// src/client/index.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var name = "no996-workbench-sidebar-client";
var inject = ["slots", "layout", "uiWorkspace", "locale", "shortcuts", "theme", "remote.pluginManager"];
var SIDEBAR_SECTION_INJECT = {
  hooks: {
    sectionScroller: (_standard, context) => context?.useSectionScroller
  }
};
function PanelIcon({ id, size, active, renderSlot }) {
  return renderSlot("sidebar.panellist", { size, active }, { only: id });
}
function PanelTrailing({ id, wide, active, renderSlot }) {
  return renderSlot("sidebar.panellist.trailing", { wide, active }, { only: id });
}
function HeaderLeadingControls({ toggleSidebar }) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
    "button",
    {
      type: "button",
      "data-sidebar-opener": "true",
      "aria-label": "\u5C55\u5F00\u4FA7\u8FB9\u680F",
      onClick: () => toggleSidebar?.(),
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 28,
        height: 28,
        border: 0,
        borderRadius: 8,
        background: "transparent",
        color: "var(--dsw-alias-label-secondary)",
        cursor: "pointer"
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("svg", { width: "16", height: "16", viewBox: "0 0 18 18", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("rect", { x: "2.2", y: "2.8", width: "13.6", height: "12.4", rx: "2.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("path", { d: "M6.8 2.8v12.4" })
      ] })
    }
  );
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.setAttribute("data-no996-l4-sidebar", "");
    style.textContent = sidebar_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, "no996-workbench-sidebar: stylesheet");
  const panels = (0, import_dsh_client_store.createSnapshotStore)([]);
  const installedBundles = (0, import_dsh_client_store.createSnapshotStore)([]);
  const initialScheme = ctx.theme.getTheme().active.colorScheme === "dark" ? "dark" : "light";
  const colorScheme = (0, import_dsh_client_store.createSnapshotStore)(initialScheme);
  let explicitScheme = null;
  const applyDomScheme = (scheme) => {
    if (typeof document === "undefined") return;
    const isDark = scheme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    if (document.body) {
      document.body.toggleAttribute("data-ds-dark-theme", isDark);
    }
  };
  applyDomScheme(initialScheme);
  const SYSTEM_BUNDLE_PREFIXES = ["@deepseek-ai/", "no996-workbench-", "@no996/workbench-"];
  const BUNDLE_LABELS = /* @__PURE__ */ new Map([
    ["dsh-codex-subscription", "Codex \u8BA2\u9605"],
    ["@newbiecheng/dsh-no996-editor", "\u89C6\u9891\u521B\u4F5C\u53F0"],
    ["dsh-opencode-go", "OpenCode Go"]
  ]);
  const friendlyBundleLabel = (name2) => {
    const known = BUNDLE_LABELS.get(name2);
    if (known) return known;
    const parts = name2.split("/");
    return parts[parts.length - 1].replace(/^dsh-/, "");
  };
  let syncingBundles = false;
  const syncInstalledBundles = async () => {
    if (syncingBundles) return;
    const pm = ctx.get?.("remote.pluginManager");
    if (!pm || typeof pm.listBundles !== "function") return;
    syncingBundles = true;
    try {
      const result = await pm.listBundles({});
      if (!result?.ok || !Array.isArray(result.value)) return;
      const next = result.value.filter((bundle) => {
        if (!bundle || typeof bundle.name !== "string") return false;
        if (bundle.installed !== true || bundle.enabled !== true) return false;
        return !SYSTEM_BUNDLE_PREFIXES.some((prefix) => bundle.name.startsWith(prefix));
      }).map((bundle) => ({
        name: String(bundle.name),
        label: friendlyBundleLabel(String(bundle.name)),
        enabled: true
      }));
      const prev = installedBundles.getSnapshot();
      if (prev.length === next.length && prev.every((item, i) => item.name === next[i].name && item.enabled === next[i].enabled)) {
        return;
      }
      installedBundles.set(next);
    } catch {
    } finally {
      syncingBundles = false;
    }
  };
  ctx.effect(() => {
    applyDomScheme(colorScheme.getSnapshot());
    const off = ctx.on("theme/change", (snapshot) => {
      const nextScheme = snapshot?.active?.colorScheme === "dark" ? "dark" : "light";
      if (explicitScheme && nextScheme !== explicitScheme) {
        applyDomScheme(explicitScheme);
        return;
      }
      explicitScheme = null;
      colorScheme.set(nextScheme);
      applyDomScheme(nextScheme);
    });
    return () => {
      if (typeof off === "function") off();
      else if (typeof ctx.off === "function") ctx.off("theme/change", off);
    };
  }, "no996-workbench-sidebar: theme");
  const syncPanels = () => {
    const next = ctx.slots.entriesOfSlot("sidebar.panellist").map(({ options }) => {
      const id = String(options?.id ?? "");
      return {
        id,
        order: Number(options?.order ?? 0),
        label: String((0, import_dsh_client_ui_slots.resolveSlotLabel)(options?.label) ?? id)
      };
    }).filter((item) => item.id.length > 0).sort((a, b) => a.order - b.order);
    const prev = panels.getSnapshot();
    if (prev.length === next.length && prev.every((item, i) => item.id === next[i].id && item.order === next[i].order && item.label === next[i].label)) {
      return;
    }
    panels.set(next);
  };
  ctx.effect(() => ctx.slots.subscribe("sidebar.panellist", syncPanels), "no996-workbench-sidebar: panels");
  ctx.effect(() => ctx.locale.subscribe(syncPanels), "no996-workbench-sidebar: locale");
  ctx.effect(() => {
    void syncInstalledBundles();
    const timer = typeof window !== "undefined" ? window.setInterval(() => {
      void syncInstalledBundles();
    }, 15e3) : null;
    return () => {
      if (timer !== null) window.clearInterval(timer);
    };
  }, "no996-workbench-sidebar: installed bundles");
  const noopScroller = () => () => {
  };
  const sectionHookContext = {
    useSectionScroller: () => noopScroller
  };
  const resolveBestSplitSessionId = () => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null;
    const sessions = ctx.get?.("sessions");
    const byId = sessions?.list?.getSnapshot?.()?.byId ?? {};
    const entries = Object.values(byId);
    const exists = (id) => typeof id === "string" && id.length > 0 && id in byId ? id : void 0;
    if (typeof activePanelId === "string" && activePanelId.length > 0) {
      try {
        const direct = exists(localStorage.getItem(`no996:studio:session:${activePanelId}`));
        if (direct) return direct;
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (key && key.startsWith("no996:studio:session:") && key.endsWith(`:${activePanelId}`)) {
            const found = exists(localStorage.getItem(key));
            if (found) return found;
          }
        }
      } catch {
      }
    }
    const main = entries.find((e) => typeof e?.id === "string" && e.id.length > 0 && (e.retainedBy?.mainView ?? 0) > 0);
    if (main?.id) return main.id;
    try {
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith("no996:team:root:")) {
          const found = exists(localStorage.getItem(key));
          if (found) return found;
        }
      }
    } catch {
    }
    return entries.find((e) => typeof e?.id === "string" && e.id.length > 0)?.id;
  };
  const openSplitChat = (destination) => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null;
    if (activePanelId !== null && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("no996:split-chat", {
        detail: { action: destination === "float" ? "float" : "dock" }
      }));
      return;
    }
    const sr = ctx.get?.("sidebarRight");
    const sessionId = resolveBestSplitSessionId();
    if (sessionId && typeof sr?.openResource === "function" && sr.mounted?.getSnapshot?.() !== void 0) {
      sr.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, {
        kind: "subagentchat",
        destination
      });
      return;
    }
    try {
      if (sr && sr.mounted?.getSnapshot?.() !== void 0 && typeof sr.isExpanded === "function" && !sr.isExpanded()) {
        sr.toggleExpanded?.();
      }
    } catch {
    }
  };
  const toggleSplitChat = () => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null;
    if (activePanelId !== null && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("no996:split-chat", { detail: { action: "toggle" } }));
      return;
    }
    const sr = ctx.get?.("sidebarRight");
    try {
      if (sr && sr.mounted?.getSnapshot?.() !== void 0 && typeof sr.isExpanded === "function" && sr.isExpanded()) {
        sr.toggleExpanded?.();
        return;
      }
    } catch {
    }
    openSplitChat("sidebar");
  };
  const createAndOpenSplitChat = async () => {
    const activePanelId = ctx.layout.panelInfo?.getSnapshot?.()?.activePanelId ?? null;
    if (activePanelId !== null && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("no996:split-chat", { detail: { action: "new" } }));
      return;
    }
    const sr = ctx.get?.("sidebarRight");
    try {
      const rpcId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const res = await fetch("/api/session/create", {
        method: "POST",
        credentials: "same-origin",
        headers: { accept: "application/json", "content-type": "application/json" },
        body: JSON.stringify({
          type: "client-request",
          rpcId,
          method: "session/create",
          payload: { args: { request: { agentPreset: "no996-team-lead" } } }
        })
      });
      const body = await res.json().catch(() => null);
      const sessionId = body?.result?.ok === true ? body?.result?.value?.sessionId : void 0;
      if (typeof sessionId === "string" && sessionId.length > 0 && typeof sr?.openResource === "function" && sr.mounted?.getSnapshot?.() !== void 0) {
        const enableRpcId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `rpc-${Date.now()}-${Math.random().toString(16).slice(2)}`;
        fetch("/api/agentTeams/setEnabled", {
          method: "POST",
          credentials: "same-origin",
          headers: { accept: "application/json", "content-type": "application/json" },
          body: JSON.stringify({
            type: "client-request",
            rpcId: enableRpcId,
            method: "agentTeams/setEnabled",
            payload: { args: { agentId: sessionId, enabled: true } }
          })
        }).catch(() => {
        });
        sr.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(sessionId)}`, {
          kind: "subagentchat",
          destination: "sidebar"
        });
        return;
      }
    } catch {
    }
    openSplitChat("sidebar");
  };
  const openNativeSettings = () => {
    const entry = ctx.shortcuts?.catalog?.getSnapshot?.()?.find((row) => row?.id === "settings.open");
    const binding = entry?.binding;
    const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform);
    const code = typeof binding?.code === "string" && binding.code.length > 0 ? binding.code : "Comma";
    const modifiers = Array.isArray(binding?.modifiers) ? binding.modifiers : [isMac ? "meta" : "control", "alt"];
    const dispatch = () => {
      if (typeof window === "undefined" || typeof document === "undefined") return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body) {
        active.blur();
      }
      window.dispatchEvent(new KeyboardEvent("keydown", {
        key: code === "Comma" ? "," : code,
        code,
        ctrlKey: modifiers.includes("control"),
        altKey: modifiers.includes("alt"),
        shiftKey: modifiers.includes("shift"),
        metaKey: modifiers.includes("meta"),
        bubbles: true,
        cancelable: true
      }));
      window.setTimeout(() => {
        if (document.querySelector('[role="dialog"]')) return;
        const directTrigger = document.querySelector('.no996-l4-sidebar__settingsSlot button[aria-haspopup="dialog"]');
        directTrigger?.click();
      }, 60);
    };
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => dispatch());
    } else {
      setTimeout(dispatch, 0);
    }
  };
  const injectProps = () => ({
    startSession: (workspaceId) => ctx.get("uiWorkspace")?.startSession?.(workspaceId),
    toggleSidebar: () => ctx.layout.toggleSidebar(),
    selectPanel: (id) => ctx.layout.selectPanel(id),
    openNativeSettings,
    setThemePreference: (mode) => {
      explicitScheme = mode;
      colorScheme.set(mode);
      applyDomScheme(mode);
      try {
        ctx.theme.setTheme(mode);
      } catch {
      }
    },
    openSplitChat,
    toggleSplitChat,
    createAndOpenSplitChat,
    sectionHookContext,
    openPluginsPanel: () => ctx.layout.selectPanel("plugins"),
    hooks: {
      panels,
      installedBundles,
      panelInfo: ctx.layout.panelInfo,
      colorScheme
    }
  });
  ctx.slots.inject("sidebar", function* () {
    yield ctx.slots.registerFactory({
      name: "sidebar.panel.icon",
      scope: "root",
      inline: true,
      children: { "sidebar.panellist": { kind: "list", scope: "root" } }
    }, PanelIcon);
    yield ctx.slots.registerFactory({
      name: "sidebar.panel.trailing",
      scope: "root",
      inline: true,
      children: { "sidebar.panellist.trailing": { kind: "list", scope: "root", inline: true } }
    }, PanelTrailing);
    yield ctx.slots.register({
      name: "sidebar",
      children: {
        "sidebar.brand.mark": { kind: "single", scope: "root" },
        "sidebar.brand.name": { kind: "single", scope: "root" },
        "sidebar.toggle.badge": { kind: "single", scope: "root" },
        "sidebar.panellist.actions": { kind: "list", scope: "root" },
        "sidebar.workspaces": { kind: "single", scope: "root", inject: SIDEBAR_SECTION_INJECT },
        "sidebar.settings": { kind: "single", scope: "root" },
        "sidebar.footer.action": { kind: "list", scope: "root" },
        "sidebar.session.action": { kind: "hoc", scope: "root" }
      },
      inject: injectProps
    }, SidebarRoot);
  });
  ctx.slots.inject("shell.leading", () => ctx.slots.register({ name: "shell.leading", inject: injectProps }, HeaderLeadingControls));
  syncPanels();
}
/*! Bundled license information:

lucide-react/dist/esm/shared/src/utils/toKebabCase.mjs:
lucide-react/dist/esm/shared/src/utils/toLucideIconData.mjs:
lucide-react/dist/esm/shared/src/utils/toCamelCase.mjs:
lucide-react/dist/esm/shared/src/utils/toPascalCase.mjs:
lucide-react/dist/esm/shared/src/utils/mergeClasses.mjs:
lucide-react/dist/esm/shared/src/build/defaultAttributes.mjs:
lucide-react/dist/esm/shared/src/build/buildLucideIconNode.mjs:
lucide-react/dist/esm/shared/src/build/buildLucideIconForReact.mjs:
lucide-react/dist/esm/shared/src/utils/hasA11yProp.mjs:
lucide-react/dist/esm/context.mjs:
lucide-react/dist/esm/Icon.mjs:
lucide-react/dist/esm/createLucideIcon.mjs:
lucide-react/dist/esm/icons/audio-lines.mjs:
lucide-react/dist/esm/icons/bell.mjs:
lucide-react/dist/esm/icons/blocks.mjs:
lucide-react/dist/esm/icons/brain.mjs:
lucide-react/dist/esm/icons/check.mjs:
lucide-react/dist/esm/icons/chevron-down.mjs:
lucide-react/dist/esm/icons/clapperboard.mjs:
lucide-react/dist/esm/icons/clock.mjs:
lucide-react/dist/esm/icons/copy.mjs:
lucide-react/dist/esm/icons/download.mjs:
lucide-react/dist/esm/icons/folder-kanban.mjs:
lucide-react/dist/esm/icons/image.mjs:
lucide-react/dist/esm/icons/layout-grid.mjs:
lucide-react/dist/esm/icons/layout-template.mjs:
lucide-react/dist/esm/icons/library.mjs:
lucide-react/dist/esm/icons/message-square.mjs:
lucide-react/dist/esm/icons/mic.mjs:
lucide-react/dist/esm/icons/package.mjs:
lucide-react/dist/esm/icons/panel-right.mjs:
lucide-react/dist/esm/icons/panels-top-left.mjs:
lucide-react/dist/esm/icons/pen-line.mjs:
lucide-react/dist/esm/icons/plus.mjs:
lucide-react/dist/esm/icons/puzzle.mjs:
lucide-react/dist/esm/icons/rotate-ccw.mjs:
lucide-react/dist/esm/icons/search.mjs:
lucide-react/dist/esm/icons/settings.mjs:
lucide-react/dist/esm/icons/shopping-bag.mjs:
lucide-react/dist/esm/icons/square-user-round.mjs:
lucide-react/dist/esm/icons/target.mjs:
lucide-react/dist/esm/icons/type.mjs:
lucide-react/dist/esm/icons/user-round.mjs:
lucide-react/dist/esm/icons/users.mjs:
lucide-react/dist/esm/icons/video.mjs:
lucide-react/dist/esm/icons/x.mjs:
lucide-react/dist/esm/lucide-react.mjs:
  (**
   * @license lucide-react v1.52.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/

return module.exports; } });
//# sourceMappingURL=client.js.map
