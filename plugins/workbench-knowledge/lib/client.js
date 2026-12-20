window.__ModuleLoader__.load({ id: "no996-workbench-knowledge", factory: (require) => {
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

// plugins/workbench-knowledge/src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react2 = require("react");
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");

// shared/workbench-ui/client/ui.tsx
var import_react = require("react");
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// shared/workbench-ui/client/tokens.css
var tokens_default = `/* No996 Workbench shared UI layer v3 \u2014 \u8BB0\u5FC6 / \u77E5\u8BC6\u5E93 plugin-owned surfaces.
 * Semantic tokens follow the host theme and the \u4ECA\u5929\u4E0D\u52A0\u73ED brand override
 * (--dsw-alias-*). Never target :root, body or host-owned selectors.
 * Both plugin bundles import this file as text and inject it inside their own
 * <style data-plugin="..."> element. */

.wb-ui {
  --wb-bg: var(--dsw-alias-bg-base, #fbfbfc);
  --wb-surface: var(--dsw-alias-bg-layer-1, #ffffff);
  --wb-surface-2: var(--dsw-alias-bg-layer-2, #f7f8fa);
  --wb-surface-3: var(--dsw-alias-bg-layer-3, #f1f3f5);
  --wb-fg: var(--dsw-alias-label-primary, #0a0b0d);
  --wb-fg-2: var(--dsw-alias-label-secondary, #63666e);
  --wb-muted: var(--dsw-alias-label-tertiary, #81858c);
  --wb-border: var(--dsw-alias-border-l1, rgba(9, 9, 11, 0.07));
  --wb-border-strong: var(--dsw-alias-border-l2, rgba(9, 9, 11, 0.13));
  --wb-border-stronger: var(--dsw-alias-border-l3, rgba(9, 9, 11, 0.16));
  --wb-hover: var(--dsw-alias-interactive-bg-hover, rgba(5, 29, 67, 0.05));
  --wb-active: var(--dsw-alias-interactive-bg-active, rgba(255, 100, 0, 0.1));
  --wb-accent: var(--dsw-alias-brand-primary, #ff6400);
  --wb-accent-hover: var(--dsw-alias-button-primary-hover, color-mix(in srgb, var(--wb-accent) 88%, #000));
  --wb-accent-soft: color-mix(in srgb, var(--wb-accent) 9%, transparent);
  --wb-on-accent: var(--dsw-alias-label-primary-foreground, var(--wb-bg));
  --wb-ok: var(--dsw-alias-state-success-primary, #188a5a);
  --wb-ok-soft: color-mix(in srgb, var(--wb-ok) 12%, transparent);
  --wb-warn: var(--dsw-alias-state-warn-primary, #a76a00);
  --wb-warn-soft: color-mix(in srgb, var(--wb-warn) 13%, transparent);
  --wb-danger: var(--dsw-alias-state-error-primary, #c93b3b);
  --wb-danger-soft: color-mix(in srgb, var(--wb-danger) 11%, transparent);
  --wb-focus: var(--dsw-focus-ring-color, var(--wb-accent));
  --wb-elevation: var(--dsw-elevation-panel, 0 14px 36px -14px rgba(9, 11, 17, 0.22), 0 3px 10px -6px rgba(9, 11, 17, 0.1));
  --wb-font: var(--dsw-font-family, 'Alibaba PuHuiTi', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif);
  --wb-radius-sm: 6px;
  --wb-radius-md: 10px;
  --wb-radius-lg: 12px;
  --wb-control-h: 36px;
  --wb-control-h-sm: 30px;
  --wb-fs-xs: 11.5px;
  --wb-fs-sm: 12.5px;
  --wb-fs-base: 13.5px;
  --wb-fs-md: 15px;
  --wb-fs-lg: 18px;
  --wb-fs-xl: 20px;
  --wb-line: 1.55;
  --wb-weight-strong: 600;
  --wb-gutter: clamp(16px, 1.7vw, 24px);
  --wb-topbar-h: 64px;
  --wb-z-popover: 1300;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-ui *,
.wb-ui *::before,
.wb-ui *::after {
  box-sizing: border-box;
}

.wb-ui :where(button, input, textarea) {
  font: inherit;
  color: inherit;
}

.wb-ui :where(button, a, summary, [tabindex]):focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-ui :where(input, textarea):focus-visible {
  outline: none;
}

.wb-ui ::selection {
  background: var(--wb-accent-soft);
}

/* ----------------------------- page shell ----------------------------- */

.wb-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--wb-bg);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-page__body {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  padding: 20px var(--wb-gutter) 32px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.wb-page__body--fill {
  overflow: hidden;
  padding: 16px var(--wb-gutter) 16px;
  gap: 12px;
}

/* ------------------------------- topbar ------------------------------- */

.wb-topbar {
  flex: none;
  min-width: 0;
  padding: 0 var(--wb-gutter);
  border-bottom: 1px solid var(--wb-border);
  background: var(--wb-bg);
  color: var(--wb-fg);
}

.wb-topbar__row {
  display: flex;
  align-items: stretch;
  gap: 0;
  height: calc(var(--wb-topbar-h) - 1px);
  min-height: calc(var(--wb-topbar-h) - 1px);
  min-width: 0;
}

.wb-topbar__title {
  margin: 0;
  align-self: center;
  flex: none;
  color: var(--wb-fg);
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.wb-topbar__back {
  align-self: center;
  margin: 0 6px 0 -8px;
}

.wb-topbar__tabs {
  display: flex;
  align-items: stretch;
  gap: 22px;
  margin-left: 22px;
  min-width: 0;
  flex: 0 1 auto;
  overflow-x: auto;
  scrollbar-width: none;
}

.wb-topbar__tabs::-webkit-scrollbar {
  display: none;
}

.wb-topbar__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 1px;
  border: 0;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  flex: none;
  transition: color 0.14s ease;
}

.wb-topbar__tab:hover {
  color: var(--wb-fg);
}

.wb-topbar__tab.is-active,
.wb-topbar__tab[aria-selected="true"] {
  color: var(--wb-fg);
  font-weight: 600;
}

.wb-topbar__tab.is-active::after,
.wb-topbar__tab[aria-selected="true"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--wb-accent);
}

.wb-tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 5px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  line-height: 17px;
}

.wb-tab__count.is-hot,
.wb-tab__count.is-accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  align-self: center;
  margin-left: auto;
  padding-left: 16px;
  min-width: 0;
}

.wb-topbar__actions .wb-btn {
  height: 36px;
}

/* ------------------------------- buttons ------------------------------ */

.wb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--wb-control-h);
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  flex: none;
  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease, opacity 0.14s ease, transform 0.1s ease;
}

.wb-btn:hover:not(:disabled) {
  background: var(--wb-hover);
}

.wb-btn:active:not(:disabled) {
  transform: translateY(0.5px);
}

.wb-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wb-btn--sm {
  height: var(--wb-control-h-sm);
  padding: 0 11px;
  border-radius: 8px;
  font-size: var(--wb-fs-sm);
  gap: 5px;
}

.wb-btn--lg {
  height: 40px;
  padding: 0 18px;
}

.wb-btn--icon {
  width: var(--wb-control-h);
  padding: 0;
}

.wb-btn--sm.wb-btn--icon,
.wb-btn--icon.wb-btn--sm {
  width: var(--wb-control-h-sm);
}

.wb-btn__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.wb-btn--primary {
  background: var(--wb-accent);
  border-color: var(--wb-accent);
  color: var(--wb-on-accent);
  font-weight: 600;
}

.wb-btn--primary:hover:not(:disabled) {
  background: var(--wb-accent-hover);
  border-color: var(--wb-accent-hover);
  color: var(--wb-on-accent);
}

.wb-btn--outline {
  background: var(--wb-surface);
  border-color: var(--wb-border-strong);
  color: var(--wb-fg);
}

.wb-btn--outline:hover:not(:disabled) {
  background: var(--wb-surface-2);
  border-color: var(--wb-border-stronger);
}

.wb-btn--ghost {
  background: transparent;
  border-color: transparent;
  color: var(--wb-fg-2);
}

.wb-btn--ghost:hover:not(:disabled) {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-btn--danger {
  background: var(--wb-danger);
  border-color: var(--wb-danger);
  color: #ffffff;
  font-weight: 600;
}

.wb-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--wb-danger) 88%, #000);
  border-color: color-mix(in srgb, var(--wb-danger) 88%, #000);
}

.wb-btn--danger-ghost {
  background: transparent;
  border-color: transparent;
  color: var(--wb-danger);
}

.wb-btn--danger-ghost:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

.wb-spinner {
  width: 14px;
  height: 14px;
  flex: none;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: wb-spin 0.7s linear infinite;
}

@keyframes wb-spin {
  to { transform: rotate(360deg); }
}

.wb-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--wb-radius-md);
  background: transparent;
  color: var(--wb-fg-2);
  cursor: pointer;
  flex: none;
}

.wb-icon-btn:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--wb-accent);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.wb-link:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.wb-pressable {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.wb-pressable:disabled {
  cursor: not-allowed;
}

/* ------------------------------ segmented ----------------------------- */

.wb-seg {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--wb-control-h);
  padding: 3px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  flex: none;
}

.wb-seg__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--wb-fg-2);
  font-family: inherit;
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.wb-seg__item:hover:not(:disabled) {
  color: var(--wb-fg);
}

.wb-seg__item.is-active,
.wb-seg__item[aria-selected="true"] {
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(9, 11, 17, 0.08);
}

.wb-seg__item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wb-seg--sm {
  height: var(--wb-control-h-sm);
  padding: 2px;
  border-radius: 8px;
}

.wb-seg--sm .wb-seg__item {
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
  font-size: 12px;
}

/* ------------------------------- toolbar ------------------------------ */

.wb-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-toolbar__spacer {
  flex: 1 1 auto;
}

.wb-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 260px;
  min-width: 160px;
  max-width: 560px;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-search:hover {
  border-color: var(--wb-border-stronger);
}

.wb-search:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-search--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
}

.wb-search--full {
  max-width: none;
  width: 100%;
}

.wb-search__icon {
  flex: none;
  color: var(--wb-muted);
}

.wb-search__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-search__input::placeholder {
  color: var(--wb-muted);
}

.wb-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--wb-muted);
  cursor: pointer;
  flex: none;
}

.wb-search__clear:hover {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

/* ------------------------------- fields ------------------------------- */

.wb-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.wb-field__label {
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  font-weight: 500;
  line-height: 1.4;
}

.wb-field__hint {
  margin: 0;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

.wb-field__error {
  margin: 0;
  color: var(--wb-danger);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

.wb-input {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-muted);
  transition: border-color 0.14s ease;
}

.wb-input:hover {
  border-color: var(--wb-border-stronger);
}

.wb-input:focus-within {
  border-color: var(--wb-border-stronger);
}

.wb-input--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 10px;
}

.wb-input__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--wb-muted);
}

.wb-input__el {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
}

.wb-input__el::placeholder {
  color: var(--wb-muted);
}

.wb-field.has-error .wb-input,
.wb-field.has-error .wb-textarea {
  border-color: var(--wb-danger);
}

.wb-textarea {
  display: flex;
  min-width: 0;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  transition: border-color 0.14s ease;
}

.wb-textarea:focus-within,
.wb-textarea:hover {
  border-color: var(--wb-border-stronger);
}

.wb-textarea textarea {
  flex: 1 1 auto;
  width: 100%;
  min-height: 120px;
  min-width: 0;
  padding: 10px 12px;
  border: 0;
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-textarea textarea::placeholder {
  color: var(--wb-muted);
}

.wb-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 720px;
  min-width: 0;
}

.wb-form--wide {
  max-width: none;
}

.wb-form-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.wb-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid var(--wb-border);
  min-width: 0;
}

.wb-setting-row__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.wb-setting-row__title {
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  line-height: 1.45;
}

.wb-setting-row__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.5;
}

/* ------------------------------- select ------------------------------- */

.wb-select-wrap {
  position: relative;
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
}

.wb-select-wrap--field {
  display: flex;
  width: 100%;
}

.wb-select {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  min-width: 0;
  height: var(--wb-control-h);
  padding: 0 10px 0 12px;
  border: 1px solid var(--wb-border-strong);
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface);
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}

.wb-select:hover:not(:disabled) {
  border-color: var(--wb-border-stronger);
}

.wb-select[aria-expanded="true"] {
  border-color: var(--wb-border-stronger);
}

.wb-select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wb-select--sm {
  height: var(--wb-control-h-sm);
  border-radius: 8px;
  padding: 0 8px 0 10px;
  font-size: var(--wb-fs-sm);
}

.wb-select--field {
  width: 100%;
  justify-content: space-between;
}

.wb-select__label {
  flex: none;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  font-weight: 400;
}

.wb-select__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--wb-fg);
  font-weight: 500;
}

.wb-select--placeholder .wb-select__value {
  color: var(--wb-muted);
  font-weight: 400;
}

.wb-select__chevron {
  flex: none;
  color: var(--wb-fg-2);
  transition: transform 0.14s ease;
}

.wb-select[aria-expanded="true"] .wb-select__chevron {
  transform: rotate(180deg);
}

.wb-select__menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  overflow-y: auto;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-select__menu:focus {
  outline: none;
}

.wb-select__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.wb-select__option.is-active {
  background: var(--wb-hover);
}

.wb-select__option.is-selected {
  color: var(--wb-accent);
  font-weight: 600;
}

.wb-select__option:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-select__option-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-select__option-check {
  flex: none;
  color: var(--wb-accent);
}

@keyframes wb-pop-in {
  from { opacity: 0; transform: translateY(-3px) scale(0.985); }
  to { opacity: 1; transform: none; }
}

/* ------------------------------- menus -------------------------------- */

.wb-menu {
  position: fixed;
  z-index: var(--wb-z-popover, 1000);
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  color: var(--wb-fg);
  box-shadow: var(--wb-elevation);
  box-sizing: border-box;
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  animation: wb-pop-in 0.12s ease-out;
}

.wb-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 34px;
  padding: 6px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--wb-fg);
  font-family: inherit;
  font-size: var(--wb-fs-base);
  text-align: left;
  cursor: pointer;
}

.wb-menu__item:hover:not(:disabled),
.wb-menu__item:focus-visible {
  background: var(--wb-hover);
  outline: none;
}

.wb-menu__item.danger {
  color: var(--wb-danger);
}

.wb-menu__item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.wb-menu__item-icon {
  display: inline-flex;
  flex: none;
  color: var(--wb-fg-2);
}

.wb-menu__item.danger .wb-menu__item-icon {
  color: var(--wb-danger);
}

.wb-menu__item-label {
  flex: 1 1 auto;
  min-width: 0;
}

.wb-menu__sep {
  height: 1px;
  margin: 4px;
  background: var(--wb-border);
  flex: none;
}

/* ------------------------------- chips -------------------------------- */

.wb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  background: var(--wb-surface-2);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-xs);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-chip--accent {
  background: var(--wb-accent-soft);
  color: var(--wb-accent);
}

.wb-chip--ok {
  background: var(--wb-ok-soft);
  color: var(--wb-ok);
}

.wb-chip--warn {
  background: var(--wb-warn-soft);
  color: var(--wb-warn);
}

.wb-chip--danger {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

/* ------------------------------- banners ------------------------------ */

.wb-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 12px;
  border: 1px solid transparent;
  border-radius: var(--wb-radius-md);
  background: var(--wb-surface-2);
  color: var(--wb-fg);
  font-size: var(--wb-fs-sm);
  line-height: 1.55;
  min-width: 0;
}

.wb-banner__icon {
  flex: none;
  margin-top: 1px;
}

.wb-banner__text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.wb-banner__action {
  flex: none;
}

.wb-banner--error {
  border-color: color-mix(in srgb, var(--wb-danger) 30%, transparent);
  background: var(--wb-danger-soft);
}

.wb-banner--error .wb-banner__icon {
  color: var(--wb-danger);
}

.wb-banner--warn {
  border-color: color-mix(in srgb, var(--wb-warn) 30%, transparent);
  background: var(--wb-warn-soft);
}

.wb-banner--warn .wb-banner__icon {
  color: var(--wb-warn);
}

.wb-banner--ok {
  border-color: color-mix(in srgb, var(--wb-ok) 28%, transparent);
  background: var(--wb-ok-soft);
}

.wb-banner--ok .wb-banner__icon {
  color: var(--wb-ok);
}

.wb-banner--info {
  border-color: var(--wb-border);
  background: var(--wb-surface-2);
}

.wb-banner--info .wb-banner__icon {
  color: var(--wb-fg-2);
}

/* ------------------------------- empty -------------------------------- */

.wb-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 40px 20px;
  text-align: center;
  color: var(--wb-fg-2);
  min-width: 0;
}

.wb-empty--compact {
  padding: 24px 16px;
}

.wb-empty__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-bottom: 4px;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-muted);
}

.wb-empty__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
}

.wb-empty__hint {
  margin: 0;
  max-width: 46ch;
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.6;
}

.wb-empty__action {
  margin-top: 10px;
}

/* ------------------------------- surfaces ----------------------------- */

.wb-panel {
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  min-width: 0;
}

.wb-surface {
  background: var(--wb-surface);
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  min-width: 0;
}

.wb-section-title {
  margin: 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-md);
  font-weight: 600;
  line-height: 1.4;
}

.wb-muted {
  color: var(--wb-muted);
}

.wb-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;
  font-size: 12px;
}

/* ------------------------------- stats -------------------------------- */

.wb-stats {
  display: flex;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  border-top: 1px solid var(--wb-border);
  border-bottom: 1px solid var(--wb-border);
}

.wb-stat {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 18px 24px;
  border: 0;
  border-left: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: default;
  transition: background 0.14s ease;
}

.wb-stat:first-child {
  border-left: 0;
  padding-left: 2px;
}

button.wb-stat {
  cursor: pointer;
}

button.wb-stat:hover {
  background: color-mix(in srgb, var(--wb-hover) 65%, transparent);
}

.wb-stat__value {
  color: var(--wb-fg);
  font-size: 30px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}

.wb-stat__label {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-stat__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
}

/* ----------------------------- nav rows ------------------------------- */

.wb-navlist {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.wb-navrow {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 66px;
  padding: 12px 6px;
  border: 0;
  border-top: 1px solid var(--wb-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.14s ease;
}

.wb-navrow:last-child {
  border-bottom: 1px solid var(--wb-border);
}

.wb-navrow:hover {
  background: color-mix(in srgb, var(--wb-hover) 60%, transparent);
}

.wb-navrow__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border: 1px solid var(--wb-border);
  border-radius: 10px;
  background: var(--wb-surface);
  color: var(--wb-fg-2);
}

.wb-navrow__main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.wb-navrow__title {
  color: var(--wb-fg);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__hint {
  color: var(--wb-muted);
  font-size: var(--wb-fs-sm);
  line-height: 1.45;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wb-navrow__count {
  flex: none;
  min-width: 24px;
  text-align: right;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.wb-navrow__chevron {
  flex: none;
  display: inline-flex;
  color: var(--wb-muted);
}

/* ------------------------------- skeleton ----------------------------- */

.wb-skeleton {
  display: block;
  border-radius: var(--wb-radius-sm);
  background: linear-gradient(90deg, var(--wb-surface-2) 25%, var(--wb-surface) 50%, var(--wb-surface-2) 75%);
  background-size: 200% 100%;
  animation: wb-shimmer 1.4s ease-in-out infinite;
}

.wb-skeleton-rows {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.wb-skeleton-row {
  height: 14px;
  width: 100%;
}

@keyframes wb-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .wb-skeleton { animation: none; }
  .wb-select__menu,
  .wb-menu { animation: none; }
}

/* ------------------------------ info help ----------------------------- */

.wb-help {
  position: relative;
  display: inline-flex;
  flex: none;
}

.wb-help > summary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--wb-muted);
  cursor: pointer;
  list-style: none;
}

.wb-help > summary::-webkit-details-marker {
  display: none;
}

.wb-help > summary:hover,
.wb-help[open] > summary {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-help__panel {
  position: absolute;
  z-index: 30;
  top: calc(100% + 6px);
  right: 0;
  width: min(320px, calc(100vw - 32px));
  padding: 10px 12px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
  box-shadow: var(--wb-elevation);
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
  line-height: 1.65;
}

.wb-help__panel p {
  margin: 0 0 6px;
}

.wb-help__panel p:last-child {
  margin-bottom: 0;
}

.wb-help__row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 6px;
}

.wb-help__row:last-child {
  margin-bottom: 0;
}

/* ------------------------------- list head ---------------------------- */

.wb-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  min-height: 32px;
  padding: 0 2px;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-sm);
}

.wb-list-head__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  min-width: 0;
}

.wb-count {
  font-variant-numeric: tabular-nums;
}

.wb-section-label {
  margin: 0;
  color: var(--wb-fg);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

/* ------------------------------- dialog ------------------------------- */

.wb-dialog.wb-dialog--sm { width: min(400px, 100%); }
.wb-dialog.wb-dialog--md { width: min(480px, 100%); }
.wb-dialog.wb-dialog--lg { width: min(640px, 100%); }
.wb-dialog.wb-dialog--xl { width: min(820px, 100%); }

.wb-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
}

.wb-dialog__message {
  margin: 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.65;
}

.wb-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

/* ------------------------------- side sheet --------------------------- */

.wb-sheet-root {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  justify-content: flex-end;
}

.wb-sheet__scrim {
  position: absolute;
  inset: 0;
  background: rgba(9, 9, 11, 0.32);
  animation: wb-fade-in 0.16s ease-out;
}

.wb-sheet {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: var(--wb-sheet-width, 520px);
  max-width: 100vw;
  height: 100%;
  min-height: 0;
  background: var(--wb-surface);
  border-left: 1px solid var(--wb-border);
  box-shadow: -16px 0 44px -18px rgba(9, 11, 17, 0.28);
  color: var(--wb-fg);
  font-family: var(--wb-font);
  font-size: var(--wb-fs-base);
  line-height: var(--wb-line);
  outline: none;
  animation: wb-sheet-in 0.18s ease-out;
}

.wb-sheet__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 16px 20px;
  border-bottom: 1px solid var(--wb-border);
}

.wb-sheet__title {
  margin: 0;
  color: var(--wb-fg);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
}

.wb-sheet__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;
}

.wb-sheet__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: none;
  padding: 12px 20px;
  border-top: 1px solid var(--wb-border);
  background: var(--wb-bg);
}

@keyframes wb-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes wb-sheet-in {
  from { transform: translateX(24px); opacity: 0; }
  to { transform: none; opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .wb-sheet,
  .wb-sheet__scrim { animation: none; }
}

/* ------------------------------ responsive ---------------------------- */

@media (max-width: 960px) {
  .wb-topbar__row {
    flex-wrap: wrap;
    height: auto;
    min-height: 0;
    padding: 6px 0 0;
    gap: 0 12px;
    align-items: center;
  }

  .wb-topbar__back {
    order: 1;
    margin: 0;
  }

  .wb-topbar__title {
    order: 1;
    height: 44px;
    display: flex;
    align-items: center;
    font-size: 18px;
    line-height: 26px;
  }

  .wb-topbar__actions {
    order: 2;
    height: 44px;
    margin-left: auto;
    padding-left: 0;
    gap: 6px;
  }

  .wb-topbar__tabs {
    order: 3;
    flex: 1 1 100%;
    height: 40px;
    margin-left: 0;
    gap: 18px;
  }

  .wb-topbar__tab {
    font-size: 13.5px;
  }
}

@media (max-width: 700px) {
  .wb-page__body {
    padding: 16px 12px 24px;
    gap: 14px;
  }

  .wb-page__body--fill {
    padding: 12px 12px 12px;
  }

  .wb-topbar {
    padding: 0 12px;
  }

  .wb-stats {
    flex-direction: column;
  }

  .wb-stat {
    border-left: 0;
    border-top: 1px solid var(--wb-border);
    padding: 12px 2px;
  }

  .wb-stat:first-child {
    border-top: 0;
  }

  .wb-form-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .wb-search {
    flex-basis: 100%;
    max-width: none;
  }

  .wb-navrow {
    min-height: 60px;
    gap: 10px;
    padding: 10px 2px;
  }

  .wb-navrow__hint {
    white-space: normal;
  }

  .wb-sheet {
    width: 100vw;
  }
}
`;

// shared/workbench-ui/client/ui.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function acquireSharedStyle() {
  if (typeof document === "undefined") return () => {
  };
  const selector = "style[data-workbench-ui-shared]";
  let style = document.querySelector(selector);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("data-workbench-ui-shared", "");
    style.setAttribute("data-plugin", "shared-workbench-ui");
    style.textContent = tokens_default;
    document.head.appendChild(style);
  }
  const refs = Number(style.getAttribute("data-refs") ?? "0") + 1;
  style.setAttribute("data-refs", String(refs));
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = document.querySelector(selector);
    if (!current) return;
    const next = Math.max(0, Number(current.getAttribute("data-refs") ?? "1") - 1);
    if (next <= 0) current.remove();
    else current.setAttribute("data-refs", String(next));
  };
}
function PageShell({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-page wb-ui ${fill ? "wb-page--fill" : ""} ${className}`.trim(), ...rest, children });
}
function PageHeader({
  title,
  titleId,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel = "\u9875\u9762\u5BFC\u822A",
  actions,
  back,
  className = "",
  data
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", { className: `wb-topbar ${className}`.trim(), ...data, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "wb-topbar__row", children: [
    back ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      IconButton,
      {
        label: back.label,
        icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronLeftOutlineRegular, { size: 18 }),
        className: "wb-topbar__back wb-btn--sm",
        onClick: back.onClick,
        ...back.data ?? {}
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { className: "wb-topbar__title", id: titleId, children: title }),
    tabs && tabs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-topbar__tabs", role: "tablist", "aria-label": tabsLabel, children: tabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": tab.key === activeTab,
        tabIndex: tab.key === activeTab ? 0 : -1,
        className: `wb-topbar__tab ${tab.key === activeTab ? "is-active" : ""}`.trim(),
        onClick: () => {
          if (tab.key !== activeTab) onTabChange?.(tab.key);
        },
        ...tab.data ?? {},
        children: [
          tab.label,
          tab.count !== void 0 && tab.count !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `wb-tab__count ${tab.hot ? "is-hot" : ""}`.trim(), children: tab.count }) : null
        ]
      },
      tab.key
    )) }) : null,
    actions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-topbar__actions", children: actions }) : null
  ] }) });
}
function PageBody({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-page__body ${fill ? "wb-page__body--fill" : ""} ${className}`.trim(), ...rest, children });
}
var Button = (0, import_react.forwardRef)(function Button2({
  variant = "ghost",
  size = "md",
  icon,
  loading = false,
  className = "",
  children,
  disabled,
  ...rest
}, ref) {
  const iconOnly = (children === void 0 || children === null) && icon !== void 0;
  const classes = [
    "wb-btn",
    `wb-btn--${variant}`,
    size === "md" ? "" : `wb-btn--${size}`,
    iconOnly ? "wb-btn--icon" : "",
    className
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { ref, type: "button", className: classes, disabled: disabled || loading, ...rest, children: [
    loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-spinner", "aria-hidden": "true" }) : icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__icon", "aria-hidden": "true", children: icon }) : null,
    children !== void 0 && children !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__label", children }) : null
  ] });
});
var IconButton = (0, import_react.forwardRef)(function IconButton2({
  label,
  icon,
  variant = "ghost",
  size = "md",
  className = "",
  tooltipSide = "bottom",
  ...rest
}, ref) {
  const button = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Button,
    {
      ref,
      variant,
      size,
      icon,
      "aria-label": label,
      className: `wb-icon-btn ${className}`.trim(),
      ...rest
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Tooltip, { label, side: tooltipSide, portal: true, children: button });
});
var Pressable = (0, import_react.forwardRef)(function Pressable2({
  className = "",
  type = "button",
  ...rest
}, ref) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { ref, type, className: `wb-pressable ${className}`.trim(), ...rest });
});
function Segmented({
  value,
  options,
  onChange,
  ariaLabel,
  size = "md",
  disabled = false,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-seg ${size === "sm" ? "wb-seg--sm" : ""} ${className}`.trim(), role: "tablist", "aria-label": ariaLabel, children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: "tab",
      "aria-selected": option.value === value,
      disabled: disabled || option.disabled,
      title: option.title,
      className: `wb-seg__item ${option.value === value ? "is-active" : ""}`.trim(),
      onClick: () => {
        if (option.value !== value) onChange(option.value);
      },
      ...option.data ?? {},
      children: option.label
    },
    option.value
  )) });
}
function useFieldId(id) {
  const auto = (0, import_react.useId)();
  return id ?? auto;
}
var SearchField = (0, import_react.forwardRef)(function SearchField2({
  value,
  onChange,
  placeholder,
  ariaLabel,
  inputData,
  className = "",
  inputClassName = "",
  disabled = false,
  onSubmit,
  allowClear = true,
  clearLabel = "\u6E05\u9664\u641C\u7D22",
  autoFocus = false,
  size = "md",
  fullWidth = false
}, ref) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-search ${size === "sm" ? "wb-search--sm" : ""} ${fullWidth ? "wb-search--full" : ""} ${className}`.trim(), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconSearchOutlineRegular, { size: 16, className: "wb-search__icon", "aria-hidden": "true" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "input",
      {
        ref,
        className: `wb-search__input ${inputClassName}`.trim(),
        value,
        onChange: (event) => onChange(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Enter" && onSubmit) {
            event.preventDefault();
            onSubmit();
          }
        },
        placeholder,
        "aria-label": ariaLabel,
        disabled,
        autoFocus,
        spellCheck: false,
        ...inputData ?? {}
      }
    ),
    allowClear && value ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "wb-search__clear", "aria-label": clearLabel, onClick: () => onChange(""), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconCloseOutlineRegular, { size: 13, "aria-hidden": "true" }) }) : null
  ] });
});
var Input = (0, import_react.forwardRef)(function Input2({
  label,
  hint,
  error,
  icon,
  id,
  className = "",
  containerClassName = "",
  ...rest
}, ref) {
  const inputId = useFieldId(id);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "wb-field__label", htmlFor: inputId, children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-input ${className}`.trim(), children: [
      icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-input__icon", "aria-hidden": "true", children: icon }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { ref, id: inputId, className: "wb-input__el", ...rest })
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__hint", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__error", role: "alert", children: error }) : null
  ] });
});
var TextArea = (0, import_react.forwardRef)(function TextArea2({
  label,
  hint,
  error,
  id,
  className = "",
  containerClassName = "",
  textareaClassName = "",
  ...rest
}, ref) {
  const inputId = useFieldId(id);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "wb-field__label", htmlFor: inputId, children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-textarea ${className}`.trim(), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { ref, id: inputId, className: textareaClassName || void 0, ...rest }) }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__hint", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__error", role: "alert", children: error }) : null
  ] });
});
function popupPosition(trigger, width, align, matchWidth, minWidth) {
  const rect = trigger.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const resolvedWidth = Math.min(Math.max(matchWidth ? rect.width : Math.max(rect.width, minWidth), minWidth), vw - 16);
  let left = align === "end" ? rect.right - resolvedWidth : rect.left;
  left = Math.max(8, Math.min(left, Math.max(8, vw - resolvedWidth - 8)));
  const spaceBelow = vh - rect.bottom - 8;
  const spaceAbove = rect.top - 8;
  const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
  const maxHeight = Math.max(120, Math.min(300, openUp ? spaceAbove : spaceBelow));
  return openUp ? { left, width: resolvedWidth, maxHeight, top: "auto", bottom: vh - rect.top + 6 } : { left, width: resolvedWidth, maxHeight, top: rect.bottom + 6, bottom: "auto" };
}
function Select({
  value,
  options,
  onChange,
  ariaLabel,
  label,
  placeholder = "\u8BF7\u9009\u62E9",
  disabled = false,
  variant = "toolbar",
  size = "md",
  align = "start",
  hint,
  error,
  className = "",
  triggerClassName = "",
  triggerData,
  menuData,
  optionData,
  minMenuWidth = 176,
  id
}) {
  const autoId = (0, import_react.useId)();
  const uid = id ?? autoId;
  const labelId = `${uid}-label`;
  const menuId = `${uid}-listbox`;
  const triggerRef = (0, import_react.useRef)(null);
  const menuRef = (0, import_react.useRef)(null);
  const [open, setOpen] = (0, import_react.useState)(false);
  const [menuStyle, setMenuStyle] = (0, import_react.useState)({});
  const optionsList = (0, import_react.useMemo)(() => options, [options]);
  const selectedIndex = optionsList.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? optionsList[selectedIndex] : null;
  const [activeIndex, setActiveIndex] = (0, import_react.useState)(-1);
  const enabledIndexes = (0, import_react.useMemo)(
    () => optionsList.map((option, index) => option.disabled ? -1 : index).filter((index) => index >= 0),
    [optionsList]
  );
  const typeaheadRef = (0, import_react.useRef)("");
  const typeaheadTimer = (0, import_react.useRef)(null);
  const reposition = (0, import_react.useCallback)(() => {
    const trigger2 = triggerRef.current;
    if (!trigger2) return;
    setMenuStyle(popupPosition(trigger2, trigger2.getBoundingClientRect().width, align, true, minMenuWidth));
  }, [align, minMenuWidth]);
  const close = (0, import_react.useCallback)((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    reposition();
    const onPointerDown = (event) => {
      const target = event.target;
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      setOpen(false);
    };
    const onUpdate = () => reposition();
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
    };
  }, [open, reposition]);
  (0, import_react.useEffect)(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);
  (0, import_react.useEffect)(() => {
    if (!open || activeIndex < 0) return;
    const node = menuRef.current?.querySelector(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);
  const initialActive = () => {
    if (selectedIndex >= 0 && !optionsList[selectedIndex]?.disabled) return selectedIndex;
    return enabledIndexes[0] ?? -1;
  };
  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(initialActive());
    reposition();
    setOpen(true);
  };
  const moveActive = (step) => {
    if (enabledIndexes.length === 0) return;
    const currentPos = enabledIndexes.indexOf(activeIndex);
    const nextPos = currentPos < 0 ? step > 0 ? 0 : enabledIndexes.length - 1 : (currentPos + step + enabledIndexes.length) % enabledIndexes.length;
    setActiveIndex(enabledIndexes[nextPos] ?? -1);
  };
  const choose = (index) => {
    const option = optionsList[index];
    if (!option || option.disabled) return;
    if (option.value !== value) onChange(option.value);
    close(true);
  };
  const onTriggerKeyDown = (event) => {
    if (disabled) return;
    const { key } = event;
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else moveActive(key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (key === "Home" || key === "End") {
      if (!open) return;
      event.preventDefault();
      const next = key === "Home" ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1];
      if (next !== void 0) setActiveIndex(next);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (!open) openMenu();
      else if (activeIndex >= 0) choose(activeIndex);
      return;
    }
    if (key === "Escape") {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
      return;
    }
    if (key === "Tab") {
      if (open) setOpen(false);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeaheadRef.current += key.toLowerCase();
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = setTimeout(() => {
        typeaheadRef.current = "";
      }, 600);
      const match = enabledIndexes.find((index) => optionsList[index].label.toLowerCase().startsWith(typeaheadRef.current));
      if (match !== void 0) {
        if (!open) {
          setActiveIndex(match);
          reposition();
          setOpen(true);
        } else {
          setActiveIndex(match);
        }
      }
    }
  };
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "button",
    {
      ref: triggerRef,
      id: uid,
      type: "button",
      role: "combobox",
      "aria-haspopup": "listbox",
      "aria-expanded": open,
      "aria-controls": open ? menuId : void 0,
      "aria-activedescendant": open && activeIndex >= 0 ? `${uid}-opt-${activeIndex}` : void 0,
      "aria-label": variant === "field" && label ? void 0 : ariaLabel,
      "aria-labelledby": variant === "field" && label ? labelId : void 0,
      className: [
        "wb-select",
        variant === "field" ? "wb-select--field" : "",
        size === "sm" ? "wb-select--sm" : "",
        selected ? "" : "wb-select--placeholder",
        triggerClassName
      ].filter(Boolean).join(" "),
      disabled,
      onClick: () => {
        if (open) close(true);
        else openMenu();
      },
      onKeyDown: onTriggerKeyDown,
      ...triggerData ?? {},
      children: [
        variant !== "field" && label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-select__label", children: label }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-select__value", children: selected ? selected.label : placeholder }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronDownOutlineRegular, { size: 14, className: "wb-select__chevron", "aria-hidden": "true" })
      ]
    }
  );
  const field = variant === "field" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${className}`.trim(), children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-field__label", id: labelId, children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-select-wrap wb-select-wrap--field", children: trigger }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__hint", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-field__error", role: "alert", children: error }) : null
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-select-wrap ${className}`.trim(), children: trigger });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    field,
    open ? (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          ref: menuRef,
          id: menuId,
          role: "listbox",
          "aria-label": ariaLabel,
          className: "wb-ui wb-select__menu",
          style: menuStyle,
          ...menuData ?? {},
          children: optionsList.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                id: `${uid}-opt-${index}`,
                type: "button",
                role: "option",
                "aria-selected": isSelected,
                disabled: option.disabled,
                "data-index": index,
                "data-wb-option": option.value,
                className: `wb-select__option ${isActive ? "is-active" : ""} ${isSelected ? "is-selected" : ""}`.trim(),
                onMouseDown: (event) => event.preventDefault(),
                onMouseEnter: () => {
                  if (!option.disabled) setActiveIndex(index);
                },
                onClick: () => choose(index),
                ...optionData ? optionData(option, index) : {},
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-select__option-label", children: option.label }),
                  isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconCheckOutlineRegular, { size: 14, className: "wb-select__option-check", "aria-hidden": "true" }) : null
                ]
              },
              option.value
            );
          })
        }
      ),
      document.body
    ) : null
  ] });
}
function MenuButton({
  items,
  icon,
  label,
  variant = "ghost",
  size = "md",
  tooltip,
  triggerData,
  menuData,
  align = "end",
  menuWidth = 208,
  className = ""
}) {
  const [open, setOpen] = (0, import_react.useState)(false);
  const [style, setStyle] = (0, import_react.useState)({});
  const triggerRef = (0, import_react.useRef)(null);
  const menuRef = (0, import_react.useRef)(null);
  const menuId = (0, import_react.useId)();
  const reposition = (0, import_react.useCallback)(() => {
    const trigger2 = triggerRef.current;
    if (!trigger2) return;
    const rect = trigger2.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(menuWidth, vw - 16);
    let left = align === "end" ? rect.right - width : rect.left;
    left = Math.max(8, Math.min(left, Math.max(8, vw - width - 8)));
    const spaceBelow = vh - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(300, openUp ? spaceAbove : spaceBelow));
    setStyle(openUp ? { left, width, maxHeight, top: "auto", bottom: vh - rect.top + 6 } : { left, width, maxHeight, top: rect.bottom + 6, bottom: "auto" });
  }, [align, menuWidth]);
  const close = (0, import_react.useCallback)((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    reposition();
    const onUpdate = () => reposition();
    const onPointerDown = (event) => {
      const target = event.target;
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onUpdate);
    window.addEventListener("scroll", onUpdate, true);
    const focusTimer = setTimeout(() => {
      const first = menuRef.current?.querySelector('[role="menuitem"]:not(:disabled)');
      first?.focus();
    }, 0);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onUpdate);
      window.removeEventListener("scroll", onUpdate, true);
    };
  }, [open, reposition]);
  (0, import_react.useEffect)(() => {
    if (!open) return void 0;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") return;
      const nodes = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)') ?? []);
      if (nodes.length === 0) return;
      event.preventDefault();
      const current = nodes.indexOf(document.activeElement);
      let next = 0;
      if (event.key === "ArrowDown") next = current < 0 ? 0 : (current + 1) % nodes.length;
      else if (event.key === "ArrowUp") next = current < 0 ? nodes.length - 1 : (current - 1 + nodes.length) % nodes.length;
      else if (event.key === "Home") next = 0;
      else next = nodes.length - 1;
      nodes[next]?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);
  const toggle = () => {
    if (open) {
      close(true);
      return;
    }
    setOpen(true);
  };
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Button,
    {
      ref: triggerRef,
      variant,
      size,
      icon,
      className: `${label === void 0 || label === null ? "" : ""} ${className}`.trim(),
      "aria-haspopup": "menu",
      "aria-expanded": open,
      "aria-controls": open ? menuId : void 0,
      "aria-label": label === void 0 || label === null ? tooltip ?? "\u66F4\u591A\u64CD\u4F5C" : void 0,
      onClick: toggle,
      ...triggerData ?? {},
      children: label
    }
  );
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    label === void 0 || label === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.Tooltip, { label: tooltip ?? "\u66F4\u591A\u64CD\u4F5C", side: "bottom", portal: true, children: trigger }) : trigger,
    open ? (0, import_react_dom.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "div",
        {
          ref: menuRef,
          id: menuId,
          role: "menu",
          "aria-label": tooltip ?? "\u64CD\u4F5C\u83DC\u5355",
          className: "wb-ui wb-menu",
          style,
          ...menuData ?? {},
          children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              role: "menuitem",
              disabled: item.disabled,
              className: `wb-menu__item ${item.danger ? "danger" : ""}`.trim(),
              onClick: () => {
                setOpen(false);
                item.onSelect();
              },
              ...item.data ?? {},
              children: [
                item.icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-menu__item-icon", "aria-hidden": "true", children: item.icon }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-menu__item-label", children: item.label })
              ]
            },
            item.key
          ))
        }
      ),
      document.body
    ) : null
  ] });
}
function StatsStrip({ items, className = "" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-stats ${className}`.trim(), children: items.map((item) => {
    const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__value", children: item.value }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__label", children: item.label }),
      item.hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__hint", children: item.hint }) : null
    ] });
    return item.onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "wb-stat", onClick: item.onClick, ...item.data ?? {}, children: content }, item.key) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-stat", ...item.data ?? {}, children: content }, item.key);
  }) });
}
function NavRow({
  icon,
  title,
  hint,
  count,
  onClick,
  data,
  className = ""
}) {
  const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__icon", "aria-hidden": "true", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "wb-navrow__main", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__title", children: title }),
      hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__hint", children: hint }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__count", children: count !== void 0 && count !== null ? count : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__chevron", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronRightOutlineRegular, { size: 16 }) })
  ] });
  return onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: `wb-navrow ${className}`.trim(), onClick, ...data ?? {}, children: content }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-navrow ${className}`.trim(), ...data ?? {}, children: content });
}
function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  closeLabel = "\u5173\u95ED",
  className = "",
  bodyClassName = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    import_dsh_client_ui_primitives.Modal,
    {
      open,
      onClose,
      title,
      description,
      closeLabel,
      className: `wb-dialog wb-dialog--${size} ${className}`.trim(),
      footer: footer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-ui wb-dialog__footer", children: footer }) : void 0,
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-ui wb-dialog__body ${bodyClassName}`.trim(), children })
    }
  );
}
function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  children,
  confirmLabel = "\u786E\u5B9A",
  cancelLabel = "\u53D6\u6D88",
  tone = "default",
  busy = false,
  confirmData,
  cancelData
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    Dialog,
    {
      open,
      onClose: () => {
        if (!busy) onClose();
      },
      title,
      size: "sm",
      footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: "outline", onClick: onClose, disabled: busy, ...cancelData ?? {}, children: cancelLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, { variant: tone === "danger" ? "danger" : "primary", onClick: onConfirm, loading: busy, ...confirmData ?? {}, children: confirmLabel })
      ] }),
      children: [
        typeof message === "string" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-dialog__message", children: message }) : message,
        children
      ]
    }
  );
}
function Chip({
  tone = "neutral",
  children,
  title,
  className = ""
}) {
  const toneClass = tone === "neutral" ? "" : `wb-chip--${tone}`;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `wb-chip ${toneClass} ${className}`.trim(), title, children });
}
function Banner({
  tone = "info",
  children,
  action,
  role,
  className = "",
  ...rest
}) {
  const icon = tone === "info" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 15 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconWarningOutlineRegular, { size: 15 });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-banner wb-banner--${tone} ${className}`.trim(), role, ...rest, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__icon", "aria-hidden": "true", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__text", children }),
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__action", children: action }) : null
  ] });
}
function EmptyState({
  icon,
  title,
  hint,
  action,
  compact = false,
  className = "",
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-empty ${compact ? "wb-empty--compact" : ""} ${className}`.trim(), ...rest, children: [
    icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-empty__icon", "aria-hidden": "true", children: icon }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__title", children: title }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__hint", children: hint }) : null,
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-empty__action", children: action }) : null
  ] });
}
function Skeleton({
  width,
  height = 14,
  radius,
  className = ""
}) {
  const style = {};
  if (width !== void 0) style.width = typeof width === "number" ? `${width}px` : width;
  if (height !== void 0) style.height = typeof height === "number" ? `${height}px` : height;
  if (radius !== void 0) style.borderRadius = typeof radius === "number" ? `${radius}px` : radius;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-skeleton ${className}`.trim(), style, "aria-hidden": "true" });
}
function SkeletonRows({
  rows = 3,
  label = "\u6B63\u5728\u52A0\u8F7D\u2026",
  widths,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "status", "aria-live": "polite", "aria-label": label, className: `wb-skeleton-rows ${className}`.trim(), children: Array.from({ length: rows }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-skeleton wb-skeleton-row", style: { width: `${widths?.[index] ?? Math.max(40, 88 - index * 12)}%` } }, index)) });
}

// shared/workbench-ui/client/api.ts
var ApiError = class extends Error {
  status;
  code;
  action;
  constructor(message, status, code, action) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code ?? null;
    this.action = action ?? null;
  }
};
var DEFAULT_NETWORK = "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5B98\u65B9 Host \u4ECD\u5728\u8FD0\u884C\u3002";
var DEFAULT_READ_FAILED = "\u8BFB\u53D6\u670D\u52A1\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
var DEFAULT_FORBIDDEN = "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u6570\u636E\u3002";
var DEFAULT_NOT_FOUND = "\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u7248\u672C\u4E0E\u5DE5\u4F5C\u53F0\u5339\u914D\u3002";
function createApiClient(prefix, defaults = {}) {
  const networkMessage = defaults.networkMessage ?? DEFAULT_NETWORK;
  const readFailedMessage = defaults.readFailedMessage ?? DEFAULT_READ_FAILED;
  const forbiddenMessage = defaults.forbiddenMessage ?? DEFAULT_FORBIDDEN;
  const notFoundMessage = defaults.notFoundMessage ?? DEFAULT_NOT_FOUND;
  async function api2(path, options) {
    const hasBody = options?.body !== void 0;
    const controller = new AbortController();
    let timedOut = false;
    let timer = null;
    const onAbort = () => {
      try {
        controller.abort();
      } catch {
      }
    };
    if (options?.signal) {
      if (options.signal.aborted) onAbort();
      else options.signal.addEventListener("abort", onAbort, { once: true });
    }
    if (options?.timeoutMs && options.timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true;
        try {
          controller.abort();
        } catch {
        }
      }, options.timeoutMs);
    }
    try {
      let response;
      try {
        response = await fetch(`${prefix}${path}`, {
          method: options?.method ?? (hasBody ? "POST" : "GET"),
          credentials: "same-origin",
          headers: hasBody ? { "content-type": "application/json" } : void 0,
          body: hasBody ? JSON.stringify(options?.body) : void 0,
          signal: controller.signal
        });
      } catch {
        if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
        if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
        throw new ApiError(networkMessage, 0, "NETWORK_ERROR");
      }
      let text = "";
      try {
        text = await response.text();
      } catch {
        if (options?.signal?.aborted) throw new ApiError("\u8BF7\u6C42\u5DF2\u53D6\u6D88\u3002", 0, "ABORTED");
        if (timedOut) throw new ApiError("\u8BF7\u6C42\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002", 0, "TIMEOUT");
        throw new ApiError(readFailedMessage, 0, "NETWORK_ERROR");
      }
      let payload = null;
      if (text) {
        try {
          payload = JSON.parse(text);
        } catch {
          payload = null;
        }
      }
      if (!response.ok) {
        const error = payload && typeof payload === "object" ? payload.error : null;
        const fallback = response.status === 401 ? "\u672A\u6388\u6743\u6216\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4\u3002" : response.status === 403 ? forbiddenMessage : response.status === 404 ? notFoundMessage : response.status === 409 ? "\u6570\u636E\u5DF2\u53D1\u751F\u53D8\u5316\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002" : response.status === 413 ? "\u5185\u5BB9\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650\u3002" : response.status === 423 ? "\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u4FEE\u6539\u6570\u636E\u3002" : `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`;
        throw new ApiError(error?.message || fallback, response.status, error?.code, error?.action);
      }
      return payload;
    } finally {
      if (timer) clearTimeout(timer);
      if (options?.signal) options.signal.removeEventListener("abort", onAbort);
    }
  }
  return api2;
}
function isApiError(error) {
  return error instanceof ApiError;
}
function isAbortError(error) {
  return error instanceof ApiError && error.code === "ABORTED";
}
var ERROR_TITLES = {
  NETWORK_ERROR: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u670D\u52A1",
  TIMEOUT: "\u8BF7\u6C42\u8D85\u65F6",
  ABORTED: "\u8BF7\u6C42\u5DF2\u53D6\u6D88",
  READ_ONLY: "\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u4FEE\u6539\u6570\u636E",
  ROOT_LOCKED: "\u6570\u636E\u4F4D\u7F6E\u5DF2\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u914D\u7F6E\u9501\u5B9A",
  SETTINGS_STORE_UNAVAILABLE: "\u65E0\u6CD5\u4FDD\u5B58\u8BBE\u7F6E\uFF1A\u7F3A\u5C11\u53EF\u7528\u7684\u8BBE\u7F6E\u76EE\u5F55",
  LIBRARY_LOCKED: "\u77E5\u8BC6\u5E93\u6B63\u88AB\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u5199\u5165\uFF0C\u5F53\u524D\u4EC5\u53EF\u9605\u8BFB",
  DATA_ROOT_UNCONFIGURED: "\u5C1A\u672A\u8BBE\u7F6E\u6570\u636E\u76EE\u5F55",
  DATA_ROOT_REQUIRED: "\u8BF7\u586B\u5199\u6570\u636E\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_NOT_ABSOLUTE: "\u6570\u636E\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84",
  DATA_ROOT_UNSAFE: "\u8BE5\u6570\u636E\u76EE\u5F55\u4E0D\u53EF\u7528",
  HASH_CONFLICT: "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u8BF7\u91CD\u65B0\u8BFB\u53D6\u540E\u518D\u4FDD\u5B58",
  NOT_INITIALIZED: "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316",
  ROOT_MISSING: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u6682\u65F6\u79BB\u7EBF",
  FORBIDDEN: "\u5F53\u524D\u8EAB\u4EFD\u6CA1\u6709\u8BBF\u95EE\u6743\u9650",
  UNAUTHENTICATED: "\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u5F53\u524D\u7A7A\u95F4",
  NOT_FOUND: "\u76EE\u6807\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  INVALID_PATH: "\u8DEF\u5F84\u65E0\u6548",
  DOCUMENT_NOT_FOUND: "\u6587\u6863\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  DOCUMENT_TOO_LARGE: "\u6587\u6863\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  BODY_TOO_LARGE: "\u8BF7\u6C42\u5185\u5BB9\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  ALREADY_EXISTS: "\u540C\u540D\u5185\u5BB9\u5DF2\u5B58\u5728",
  NOT_EDITABLE: "\u8BE5\u6587\u4EF6\u7C7B\u578B\u4E0D\u652F\u6301\u5728\u9762\u677F\u5185\u7F16\u8F91",
  CONFIRM_REQUIRED: "\u8BE5\u64CD\u4F5C\u9700\u8981\u660E\u786E\u786E\u8BA4",
  UNSAFE_CONTENT: "\u5185\u5BB9\u5305\u542B\u4E0D\u5B89\u5168\u7684\u5143\u7D20\uFF0C\u65E0\u6CD5\u9884\u89C8",
  OVERSIZED_ASSET: "\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650",
  UNSUPPORTED_MEDIA_TYPE: "\u4E0D\u652F\u6301\u9884\u89C8\u8BE5\u7C7B\u578B\u7684\u6587\u4EF6",
  ASSET_NOT_FOUND: "\u56FE\u7247\u4E0D\u5B58\u5728\u6216\u5DF2\u88AB\u79FB\u52A8",
  PATH_ESCAPE: "\u8DEF\u5F84\u6307\u5411\u77E5\u8BC6\u5E93\u4E4B\u5916\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE",
  INVALID_INPUT: "\u63D0\u4EA4\u7684\u5185\u5BB9\u683C\u5F0F\u4E0D\u6B63\u786E",
  NOT_A_FILE: "\u76EE\u6807\u4E0D\u662F\u6587\u4EF6",
  INVALID_NAME: "\u540D\u79F0\u65E0\u6548",
  INVALID_SUBDIRS: "\u76EE\u5F55\u9009\u62E9\u65E0\u6548",
  SETTINGS_WRITE_FAILED: "\u4FDD\u5B58\u8BBE\u7F6E\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5",
  REBIND_FAILED: "\u5207\u6362\u6570\u636E\u76EE\u5F55\u5931\u8D25\uFF0C\u5DF2\u4FDD\u7559\u539F\u8FDE\u63A5",
  INTERNAL_ERROR: "\u670D\u52A1\u5185\u90E8\u51FA\u9519\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5"
};
function describeWorkbenchError(error, fallback = "\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5") {
  if (error instanceof ApiError) {
    const title = error.code ? ERROR_TITLES[error.code] : void 0;
    return title ?? (error.message || fallback);
  }
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}
function errorCodeOf(error) {
  return error instanceof ApiError ? error.code : null;
}

// plugins/workbench-knowledge/src/client/styles.css
var styles_default = '/* \u77E5\u8BC6\u5E93\u63D2\u4EF6 UI v3\uFF1A\u53EA\u4F7F\u7528\u5171\u4EAB .wb-ui \u8BED\u4E49\u4EE4\u724C\uFF0C\u6240\u6709\u9009\u62E9\u5668\u9650\u5B9A\u5728\u81EA\u6709 .nkb-* / .wb-* \u7C7B\u540D\u4E0B\u3002\n * \u4E0D\u5199\u6B7B\u989C\u8272\uFF0C\u4E0D\u4FEE\u6539 :root / body\uFF0C\u4E0D\u4FDD\u7559\u65E7\u9875\u5934\u4E0E\u9875\u811A\u6837\u5F0F\u3002 */\n\n.nkb-root,\n.nkb-side,\n.nkb-reader-root {\n  --nkb-bg: var(--wb-bg);\n  --nkb-surface: var(--wb-surface);\n  --nkb-surface-2: var(--wb-surface-2);\n  --nkb-fg: var(--wb-fg);\n  --nkb-fg-2: var(--wb-fg-2);\n  --nkb-muted: var(--wb-muted);\n  --nkb-border: var(--wb-border);\n  --nkb-border-strong: var(--wb-border-strong);\n  --nkb-border-stronger: var(--wb-border-stronger);\n  --nkb-accent: var(--wb-accent);\n  --nkb-accent-soft: var(--wb-accent-soft);\n  --nkb-ok: var(--wb-ok);\n  --nkb-ok-soft: var(--wb-ok-soft);\n  --nkb-warn: var(--wb-warn);\n  --nkb-warn-soft: var(--wb-warn-soft);\n  --nkb-danger: var(--wb-danger);\n  --nkb-danger-soft: var(--wb-danger-soft);\n  --nkb-hover: var(--wb-hover);\n  --nkb-focus: var(--wb-focus);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.nkb-root *,\n.nkb-root *::before,\n.nkb-root *::after,\n.nkb-side *,\n.nkb-side *::before,\n.nkb-side *::after,\n.nkb-reader-root *,\n.nkb-reader-root *::before,\n.nkb-reader-root *::after {\n  box-sizing: border-box;\n}\n\n:where(.nkb-root, .nkb-side, .nkb-reader-root) :where(button, input, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n/* ------------------------------- shared bits ------------------------------ */\n\n.nkb-banners {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  flex: none;\n}\n\n.nkb-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-muted {\n  color: var(--nkb-muted);\n}\n\n.nkb-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-label {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  min-width: 0;\n}\n\n.nkb-check {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  min-width: 0;\n}\n\n.nkb-status {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 20px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n}\n\n.nkb-status::before {\n  content: "";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--nkb-muted);\n  flex: none;\n}\n\n.nkb-status--ok {\n  color: var(--nkb-fg-2);\n}\n\n.nkb-status--ok::before {\n  background: var(--nkb-ok);\n}\n\n.nkb-status--warn {\n  color: var(--nkb-warn);\n}\n\n.nkb-status--warn::before {\n  background: var(--nkb-warn);\n}\n\n.nkb-status--danger {\n  color: var(--nkb-danger);\n}\n\n.nkb-status--danger::before {\n  background: var(--nkb-danger);\n}\n\n.nkb-status--header {\n  flex: none;\n}\n\n/* ------------------------------- surfaces -------------------------------- */\n\n.nkb-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n  padding: 14px 16px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n}\n\n.nkb-panel--target {\n  border-color: var(--nkb-accent);\n}\n\n.nkb-panel__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-panel__head h2 {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-panel__note {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-tabpanel {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-tabpanel--fill {\n  flex: 1 1 auto;\n  min-height: 0;\n}\n\n/* ------------------------------- overview -------------------------------- */\n\n.nkb-overview {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-ov-rows {\n  min-width: 0;\n}\n\n.nkb-overview-empty {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n}\n\n.nkb-ov-more {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ov-more > summary {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  min-height: 26px;\n  color: var(--nkb-muted);\n  cursor: pointer;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-ov-more > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-ov-more__body {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 6px;\n}\n\n.nkb-ov-more__hint {\n  flex: 1 1 260px;\n  min-width: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n/* --------------------------------- guide --------------------------------- */\n\n.nkb-guide {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-guide__panel {\n  max-width: 920px;\n  padding: 20px 22px;\n  gap: 16px;\n}\n\n.nkb-guide__head {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-guide__title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-guide__lead {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  max-width: 72ch;\n}\n\n.nkb-guide__steps {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n}\n\n.nkb-guide__step {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  padding: 12px 0;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-guide__num {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  flex: none;\n  border: 1px solid var(--nkb-border-strong);\n  border-radius: 50%;\n  background: var(--nkb-surface);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-xs);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-guide__step-body {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nkb-guide__label {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.45;\n}\n\n.nkb-guide__path-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-guide__path {\n  flex: 1 1 240px;\n  min-width: 0;\n  padding: 6px 10px;\n  border: 1px solid var(--nkb-border);\n  border-radius: 8px;\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-guide__path.is-empty {\n  color: var(--nkb-muted);\n  font-family: inherit;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-guide__dirs {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-guide__dirs > summary {\n  cursor: pointer;\n  width: fit-content;\n  color: var(--nkb-fg-2);\n  line-height: 1.6;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-guide__dirs > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-guide__dirs ul {\n  margin: 6px 0 0;\n  padding-left: 18px;\n  columns: 2;\n  column-gap: 24px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.7;\n}\n\n.nkb-guide__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-guide__hint {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- setup --------------------------------- */\n\n.nkb-setup {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-setup__panel {\n  max-width: 960px;\n  padding: 18px 20px;\n  gap: 14px;\n}\n\n.nkb-setup__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 14px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-setup__headcopy {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  flex: 1 1 320px;\n  min-width: 0;\n}\n\n.nkb-setup__title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-setup__lead {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n  max-width: 72ch;\n}\n\n.nkb-setup__form {\n  display: flex;\n  align-items: flex-end;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-setup__inputwrap {\n  flex: 1 1 420px;\n  min-width: 0;\n}\n\n.nkb-setup__hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-setup__confirm {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-preview {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding-top: 12px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-preview__summary {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nkb-preview__counts {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-preview__hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nkb-dir-list {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-dir {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 8px 2px;\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-dir__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.nkb-dir__name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-dir--conflict .nkb-dir__name {\n  color: var(--nkb-danger);\n}\n\n.nkb-dir__desc {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------ loading/error ----------------------------- */\n\n.nkb-loading {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-loading__stats {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  border-top: 1px solid var(--nkb-border);\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-loading__stat {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 18px 24px;\n  border-left: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-loading__stat:first-child {\n  border-left: 0;\n  padding-left: 2px;\n}\n\n.nkb-loading__text {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-error {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-error__panel {\n  max-width: 720px;\n  padding: 8px;\n}\n\n/* ------------------------------ home content ------------------------------ */\n\n.nkb-home-section,\n.nkb-home-projects,\n.nkb-home-boards {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-home-doc {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  padding: 10px 12px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-home-doc__path {\n  min-width: 0;\n  color: var(--nkb-fg-2);\n}\n\n.nkb-grid--two {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n  padding: 14px 16px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n}\n\n.nkb-card__head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-card__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-fields {\n  margin: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-field {\n  display: grid;\n  grid-template-columns: 70px minmax(0, 1fr);\n  gap: 10px;\n  align-items: baseline;\n  min-width: 0;\n}\n\n.nkb-field dt {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-field dd {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n  min-width: 0;\n}\n\n.nkb-fields--skills {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 6px 24px;\n}\n\n.nkb-fields--skills .nkb-field {\n  grid-template-columns: 92px minmax(0, 1fr);\n}\n\n.nkb-field-label {\n  flex: none;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-delivery-none {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-drafts {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-drafts__title {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-draft-link {\n  font-size: var(--wb-fs-sm);\n  white-space: normal;\n  text-align: left;\n  overflow-wrap: anywhere;\n}\n\n.nkb-board-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-board {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 3px;\n  min-width: 0;\n  padding: 11px 13px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  cursor: pointer;\n  transition: background 0.14s ease, border-color 0.14s ease;\n}\n\n.nkb-board:hover {\n  background: var(--nkb-surface-2);\n  border-color: var(--nkb-border-strong);\n}\n\n.nkb-board__name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-board__desc {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- library -------------------------------- */\n\n.nkb-library {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n}\n\n.nkb-category-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  padding: 8px 12px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-category-bar__text {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-category-bar__hint {\n  color: var(--nkb-muted);\n}\n\n.nkb-library__split {\n  display: grid;\n  grid-template-columns: 256px minmax(0, 1fr);\n  gap: 12px;\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n}\n\n.nkb-library__side,\n.nkb-library__main {\n  padding: 0;\n  gap: 0;\n  overflow: hidden;\n  min-height: 0;\n}\n\n.nkb-library__side {\n  display: flex;\n  flex-direction: column;\n  background: var(--nkb-surface);\n}\n\n.nkb-library__main {\n  display: flex;\n  flex-direction: column;\n  background: var(--nkb-surface);\n}\n\n.nkb-library__sidehead {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n  padding: 10px 10px 8px;\n  min-width: 0;\n}\n\n.nkb-library__sidehead .wb-search {\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nkb-library__tools {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  flex: none;\n  padding: 0 10px 8px;\n  min-width: 0;\n}\n\n.nkb-library__tools .wb-check,\n.nkb-library__tools .nkb-check {\n  margin-right: auto;\n}\n\n.nkb-search__hint {\n  margin: 0;\n  padding: 0 10px 8px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n  flex: none;\n}\n\n.nkb-library__tree {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 6px 6px 10px;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-library__resultshead {\n  padding: 6px 6px 4px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-tree {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-tree__group {\n  min-width: 0;\n}\n\n.nkb-tree__row,\n.nkb-tree__file {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  min-height: 30px;\n  padding: 4px 8px;\n  border-radius: 7px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  transition: background 0.14s ease, color 0.14s ease;\n}\n\n.nkb-tree__row:hover,\n.nkb-tree__file:hover {\n  background: var(--nkb-hover);\n  color: var(--nkb-fg);\n}\n\n.nkb-tree__file {\n  padding-left: 28px;\n  position: relative;\n}\n\n.nkb-tree__file[aria-current="true"] {\n  background: var(--nkb-accent-soft);\n  color: var(--nkb-fg);\n  font-weight: 500;\n  box-shadow: inset 3px 0 0 var(--nkb-accent);\n}\n\n.nkb-tree__chevron {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 14px;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__folder {\n  display: inline-flex;\n  align-items: center;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__name {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-tree__count {\n  flex: none;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-tree__children {\n  margin-left: 14px;\n  padding-left: 2px;\n  border-left: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-tree__filemark {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__file[aria-current="true"] .nkb-tree__filemark {\n  color: var(--nkb-accent);\n}\n\n.nkb-tree__filelabel {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-results {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nkb-result {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  width: 100%;\n  padding: 8px;\n  border-radius: 8px;\n  min-width: 0;\n  transition: background 0.14s ease;\n}\n\n.nkb-result:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-result__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-result__rel {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-weight: 400;\n  overflow-wrap: anywhere;\n}\n\n.nkb-result__excerpt {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- editor --------------------------------- */\n\n.nkb-editor-empty {\n  flex: 1 1 auto;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 0;\n  padding: 24px;\n}\n\n.nkb-editor {\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  gap: 8px;\n  min-height: 0;\n  min-width: 0;\n  padding: 12px 20px 16px;\n  overflow: hidden;\n}\n\n.nkb-editor__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-editor__title {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex: 1 1 220px;\n  min-width: 0;\n}\n\n.nkb-crumb {\n  display: flex;\n  align-items: center;\n  min-width: 0;\n  overflow: hidden;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  white-space: nowrap;\n}\n\n.nkb-crumb__part {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n  flex: none;\n}\n\n.nkb-crumb__part:last-child {\n  flex: 0 1 auto;\n}\n\n.nkb-crumb__sep {\n  color: var(--nkb-muted);\n}\n\n.nkb-crumb__dir {\n  color: var(--nkb-muted);\n}\n\n.nkb-crumb__leaf {\n  color: var(--nkb-fg);\n  font-weight: 500;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.nkb-editor__actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  flex: none;\n}\n\n.nkb-editor__statusline {\n  display: flex;\n  align-items: center;\n  gap: 4px 10px;\n  flex-wrap: wrap;\n  flex: none;\n  padding: 0 2px 6px;\n  min-width: 0;\n}\n\n.nkb-editor__metaitem {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  white-space: nowrap;\n}\n\n.nkb-editor__loading {\n  padding: 10px 0;\n  flex: none;\n}\n\n.nkb-editor__notice {\n  padding: 8px 0;\n  flex: none;\n}\n\n.nkb-editor__read {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 4px 2px 24px;\n}\n\n.nkb-editor__read .nkb-reader {\n  width: 100%;\n  max-width: 780px;\n}\n\n.nkb-editor__field {\n  flex: 1 1 auto;\n  min-height: 0;\n  gap: 0;\n}\n\n.nkb-editor__field .wb-textarea {\n  flex: 1 1 auto;\n  min-height: 0;\n  border-radius: var(--wb-radius-md);\n}\n\n.nkb-editor__textarea textarea {\n  height: 100%;\n  min-height: 240px;\n  padding: 12px 14px;\n  resize: none;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  font-size: 13px;\n  line-height: 1.7;\n  tab-size: 2;\n}\n\n.nkb-editor__foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  flex: none;\n  padding-top: 10px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-editor__hint {\n  flex: 1 1 280px;\n  min-width: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-editor__footactions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  flex: none;\n}\n\n/* -------------------------------- projects ------------------------------- */\n\n.nkb-projects-wrap {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nkb-tab-head {\n  display: flex;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 10px 16px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-tab-head__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  flex: 1 1 360px;\n  min-width: 0;\n}\n\n.nkb-tab-title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-tab-lead {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  max-width: 72ch;\n}\n\n.nkb-projects {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-project {\n  gap: 12px;\n  padding: 16px 18px;\n}\n\n.nkb-project__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-project__heading {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nkb-project__name {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project__meta {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project__delivery {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding-top: 10px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-delivery-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-details {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-details > summary {\n  cursor: pointer;\n  width: fit-content;\n  color: var(--nkb-muted);\n  line-height: 1.6;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-details > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-plain-list {\n  margin: 6px 0 0;\n  padding-left: 18px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.7;\n}\n\n/* --------------------------------- skills -------------------------------- */\n\n.nkb-skill-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-skill {\n  gap: 10px;\n}\n\n.nkb-skill__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-skill__name {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  color: var(--nkb-fg-2);\n}\n\n.nkb-skill__name h2 {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-skill__desc {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-base);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- recent -------------------------------- */\n\n.nkb-recent__heading {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  flex: 1 1 260px;\n  min-width: 0;\n}\n\n.nkb-sync-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  padding: 10px 0;\n  border-top: 1px solid var(--nkb-border);\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-sync-item {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  padding: 2px 12px;\n  border-left: 1px solid var(--nkb-border);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-sync-item:first-child {\n  border-left: 0;\n  padding-left: 2px;\n}\n\n.nkb-sync-label {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nkb-changes {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-change {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 36px;\n  padding: 6px 2px;\n  border-bottom: 1px solid var(--nkb-border);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  min-width: 0;\n}\n\n.nkb-change__rel {\n  flex: 1 1 auto;\n  min-width: 0;\n  color: var(--nkb-fg-2);\n  text-align: left;\n  overflow-wrap: anywhere;\n  white-space: normal;\n}\n\n.nkb-change__rev,\n.nkb-change__time {\n  flex: none;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n/* ------------------------------ conversation ----------------------------- */\n\n.nkb-side {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 12px 14px;\n  min-width: 0;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side--overlay {\n  padding: 14px;\n}\n\n.nkb-side__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-side__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nkb-side__meta {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-side__note {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__loading {\n  padding: 2px 0;\n}\n\n.nkb-side__empty {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  min-width: 0;\n}\n\n.nkb-side__field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-side__label {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n}\n\n.nkb-side__selectwrap {\n  display: flex;\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-side__select {\n  width: 100%;\n  justify-content: space-between;\n  height: var(--wb-control-h-sm);\n  border-radius: 8px;\n  padding: 0 8px 0 10px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side__project {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface);\n  min-width: 0;\n}\n\n.nkb-side__project-name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__row {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  min-width: 0;\n}\n\n.nkb-side__rowlabel {\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-side__value {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__link {\n  font-size: var(--wb-fs-sm);\n  white-space: normal;\n  text-align: left;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__muted {\n  color: var(--nkb-muted);\n}\n\n.nkb-side__hint {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__update {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 7px 9px;\n  border: 1px solid color-mix(in srgb, var(--nkb-warn) 30%, transparent);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-warn-soft);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-side__section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-side__pins {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-side__pin {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-side__pin-link {\n  flex: 1 1 auto;\n  min-width: 0;\n  font-size: var(--wb-fs-sm);\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.nkb-side__picker {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-side__filelist {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  max-height: 220px;\n  overflow: auto;\n  min-width: 0;\n}\n\n.nkb-side__filerow {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-side__filename {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n}\n\n.nkb-side__quick {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding-top: 6px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-side__quicklink {\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side__footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n/* ------------------------------ right reader ----------------------------- */\n\n.nkb-reader-root {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  min-width: 0;\n  background: var(--nkb-bg);\n}\n\n.nkb-reader-root__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex: none;\n  padding: 10px 12px;\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-reader-root__path {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-reader-root__body {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 14px 16px 24px;\n  min-width: 0;\n}\n\n.nkb-reader-root__body .nkb-reader {\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-reader-root__body .wb-banner,\n.nkb-reader-root__body .wb-empty {\n  margin-top: 4px;\n}\n\n.nkb-reader-title {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* ------------------------------- responsive ------------------------------ */\n\n@media (max-width: 1080px) {\n  .nkb-board-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 960px) {\n  .nkb-status--header .nkb-status__text {\n    display: none;\n  }\n\n  .nkb-status--header {\n    gap: 0;\n  }\n\n  .nkb-sync-btn.wb-btn {\n    width: 36px;\n    padding: 0;\n  }\n\n  .nkb-sync-btn .wb-btn__icon {\n    margin: 0;\n  }\n\n  .nkb-sync-btn__label {\n    display: none;\n  }\n\n  .nkb-sync-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 10px 0;\n  }\n\n  .nkb-sync-item:nth-child(3) {\n    border-left: 0;\n    padding-left: 2px;\n  }\n\n  .nkb-sync-item {\n    padding: 2px 12px;\n  }\n\n  .nkb-fields--skills {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 900px) {\n  .nkb-library__split {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-library[data-nkb-view="list"] .nkb-library__main {\n    display: none;\n  }\n\n  .nkb-library[data-nkb-view="detail"] .nkb-library__side {\n    display: none;\n  }\n\n  .nkb-library__side,\n  .nkb-library__main {\n    min-height: 0;\n    height: 100%;\n  }\n\n  .nkb-grid--two {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-board-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 700px) {\n  .nkb-loading__stats {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-loading__stat {\n    border-left: 0;\n    border-top: 1px solid var(--nkb-border);\n    padding: 12px 2px;\n  }\n\n  .nkb-loading__stat:first-child {\n    border-top: 0;\n  }\n\n  .nkb-field {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 1px;\n  }\n\n  .nkb-fields--skills .nkb-field {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-board-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-sync-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-sync-item,\n  .nkb-sync-item:nth-child(3) {\n    border-left: 0;\n    padding-left: 2px;\n  }\n\n  .nkb-editor {\n    padding: 10px 12px 12px;\n  }\n\n  .nkb-guide__dirs ul {\n    columns: 1;\n  }\n\n  .nkb-side__filelist {\n    max-height: 180px;\n  }\n\n  .nkb-change {\n    align-items: flex-start;\n    flex-wrap: wrap;\n  }\n\n  .nkb-change__rel {\n    flex-basis: 100%;\n    order: 3;\n  }\n}\n\n@media (max-width: 560px) {\n  .nkb-board-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nkb-root *,\n  .nkb-side *,\n  .nkb-reader-root * {\n    transition: none !important;\n    animation: none !important;\n    scroll-behavior: auto !important;\n  }\n}\n';

// plugins/workbench-knowledge/src/client/overview.tsx
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// plugins/workbench-knowledge/src/client/overview-model.ts
var KNOWLEDGE_RECENT_WINDOW_DAYS = 7;
var DAY_MS = 24 * 60 * 60 * 1e3;
var KNOWLEDGE_CATEGORY_DIRS = {
  corpus: ["04-\u4E1A\u52A1\u9879\u76EE", "06-\u77E5\u8BC6\u4E0E\u65B9\u6CD5\u8BBA", "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41"],
  styles: ["01-\u5173\u4E8E\u6211", "07-\u5185\u5BB9\u8D44\u4EA7"]
};
var KNOWLEDGE_ENTRIES = [
  { key: "all", label: "\u5168\u90E8\u8D44\u6599", summary: "\u6309\u76EE\u5F55\u6D4F\u89C8\u3001\u641C\u7D22\u5E76\u6253\u5F00\u5168\u90E8\u6587\u6863" },
  { key: "corpus", label: "\u4EA7\u54C1\u4E0E\u89C4\u5219", summary: "\u4EA7\u54C1\u4E1A\u52A1\u3001\u65B9\u6CD5\u8BBA\u4E0E\u5DE5\u4F5C\u6D41\u89C4\u5219\u8D44\u6599" },
  { key: "styles", label: "\u4EBA\u8BBE\u4E0E\u5199\u4F5C\u98CE\u683C", summary: "\u4E2A\u4EBA\u5B9A\u4F4D\u3001\u8868\u8FBE\u98CE\u683C\u4E0E\u5185\u5BB9\u8D44\u4EA7" },
  { key: "projects", label: "\u9879\u76EE\u8D44\u6599", summary: "\u9879\u76EE\u76EE\u6807\u3001\u4E0B\u4E00\u6B65\u4E0E\u6700\u65B0\u4EA4\u4ED8" },
  { key: "recent", label: "\u6700\u8FD1\u66F4\u65B0", summary: "\u8FD1 7 \u5929\u53D8\u5316\u4E0E\u7D22\u5F15\u540C\u6B65\u72B6\u6001" }
];
function topLevelDirOfRel(rel) {
  if (typeof rel !== "string") return null;
  const normalized = rel.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized) return null;
  const first = normalized.split("/")[0];
  return first || null;
}
function knowledgeCategoryOfRel(rel) {
  const top = topLevelDirOfRel(rel);
  if (!top) return "other";
  if (KNOWLEDGE_CATEGORY_DIRS.corpus.includes(top)) return "corpus";
  if (KNOWLEDGE_CATEGORY_DIRS.styles.includes(top)) return "styles";
  return "other";
}
function matchingKnowledgeTopDirs(category) {
  if (category === "corpus") return KNOWLEDGE_CATEGORY_DIRS.corpus;
  if (category === "styles") return KNOWLEDGE_CATEGORY_DIRS.styles;
  if (category === "all") return null;
  return [];
}
function filterKnowledgeTree(nodes, category) {
  if (!Array.isArray(nodes)) return [];
  if (category === "all") return nodes;
  const dirs = matchingKnowledgeTopDirs(category);
  if (!dirs) return nodes;
  if (dirs.length === 0) return nodes;
  const allowed = new Set(dirs);
  return nodes.filter((node) => allowed.has(node.rel ?? node.name ?? ""));
}
function knowledgeCategoryLabel(category) {
  return KNOWLEDGE_ENTRIES.find((entry) => entry.key === category)?.label ?? "\u5168\u90E8\u8D44\u6599";
}
function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function finiteCount(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}
function countTreeFiles(nodes) {
  if (!Array.isArray(nodes)) return 0;
  let total = 0;
  for (const node of nodes) {
    if (!isObject(node)) continue;
    if (node.type === "file") total += 1;
    else if (Array.isArray(node.children)) total += countTreeFiles(node.children);
  }
  return total;
}
function buildKnowledgeOverview(input) {
  const { meta, tree, projects, changeLog, changeLogState = "idle" } = input;
  const nowMs = typeof input.now === "number" && Number.isFinite(input.now) ? input.now : Date.now();
  const metaObject = isObject(meta) ? meta : null;
  const docsCount = metaObject ? finiteCount(metaObject.docsCount) : null;
  let projectsCount = metaObject ? finiteCount(metaObject.projectsCount) : null;
  if (projectsCount === null && Array.isArray(projects)) projectsCount = projects.length;
  const skillsCount = metaObject ? finiteCount(metaObject.skillsCount) : null;
  const treeAvailable = Array.isArray(tree) && docsCount !== null;
  const filteredCorpus = treeAvailable ? filterKnowledgeTree(tree, "corpus") : [];
  const filteredStyles = treeAvailable ? filterKnowledgeTree(tree, "styles") : [];
  const recentAvailable = changeLogState === "ready" && Array.isArray(changeLog);
  const recentPending = changeLogState === "idle" || changeLogState === "loading";
  let recentCount = null;
  if (recentAvailable) {
    const cutoff = nowMs - KNOWLEDGE_RECENT_WINDOW_DAYS * DAY_MS;
    recentCount = 0;
    for (const change of changeLog) {
      if (!isObject(change) || typeof change.at !== "string" || !change.at) continue;
      const at = new Date(change.at).getTime();
      if (Number.isNaN(at)) continue;
      if (at >= cutoff) recentCount += 1;
    }
  }
  return {
    docsCount,
    projectsCount,
    skillsCount,
    categoryCounts: {
      all: docsCount,
      corpus: treeAvailable ? countTreeFiles(filteredCorpus) : null,
      styles: treeAvailable ? countTreeFiles(filteredStyles) : null,
      projects: projectsCount,
      recent: recentCount
    },
    recent: {
      available: recentAvailable,
      pending: recentPending,
      count: recentCount,
      windowDays: KNOWLEDGE_RECENT_WINDOW_DAYS,
      trackedCount: Array.isArray(changeLog) ? changeLog.length : null
    },
    revision: metaObject ? finiteCount(metaObject.revision) : null,
    lastChangeAt: metaObject && typeof metaObject.lastChangeAt === "string" ? metaObject.lastChangeAt : null,
    lastScanAt: metaObject && typeof metaObject.lastScanAt === "string" ? metaObject.lastScanAt : null
  };
}

// plugins/workbench-knowledge/src/client/overview.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var DEFAULT_TOP_DIRS = [
  "00-\u603B\u63A7\u53F0",
  "01-\u5173\u4E8E\u6211",
  "02-\u7528\u6237\u4E0E\u5BA2\u6237",
  "03-\u6536\u96C6\u7BB1",
  "04-\u4E1A\u52A1\u9879\u76EE",
  "05-\u5B66\u4E60\u4E0E\u60C5\u62A5",
  "06-\u77E5\u8BC6\u4E0E\u65B9\u6CD5\u8BBA",
  "07-\u5185\u5BB9\u8D44\u4EA7",
  "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41",
  "09-\u590D\u76D8\u4E0E\u6210\u957F",
  "10-\u5386\u53F2\u5F52\u6863"
];
function entryIcon(key) {
  if (key === "all") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconLayersOutlineRegular, { size: 18 });
  if (key === "corpus") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconGoalOutlineRegular, { size: 18 });
  if (key === "styles") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconEditOutlineRegular, { size: 18 });
  if (key === "projects") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconFolderOpenRegular, { size: 18 });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconRefreshOutlineRegular, { size: 18 });
}
function formatCount(value, pending = false) {
  if (value !== null) return String(value);
  return pending ? "\u2026" : "\u2014";
}
function KnowledgeOverview({
  model,
  banner,
  empty = false,
  readOnly = false,
  offline = false,
  onAddMaterial,
  onSearch,
  onOpenEntry,
  onOpenHome,
  onOpenSkills
}) {
  const recentPending = model.recent.pending;
  const recentValue = formatCount(model.categoryCounts.recent, recentPending);
  const recentHint = model.recent.available ? `\u8FD1 ${model.recent.windowDays} \u5929 \xB7 \u57FA\u4E8E\u4FDD\u7559\u7684 ${model.recent.trackedCount ?? 0} \u6761\u53D8\u66F4\u8BB0\u5F55` : recentPending ? "\u6B63\u5728\u8BFB\u53D6\u53D8\u66F4\u8BB0\u5F55\u2026" : "\u53D8\u66F4\u8BB0\u5F55\u6682\u4E0D\u53EF\u7528";
  const actionDisabled = readOnly || offline;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nkb-overview", "data-nkb-overview": "", "aria-label": "\u77E5\u8BC6\u5E93\u6982\u89C8", children: [
    banner ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-banners", children: banner }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      StatsStrip,
      {
        items: [
          {
            key: "docs",
            value: formatCount(model.docsCount),
            label: "\u5168\u90E8\u8D44\u6599",
            hint: "\u6765\u81EA\u77E5\u8BC6\u5E93\u5168\u91CF\u8BA1\u6570",
            ...model.docsCount !== null ? { onClick: () => onOpenEntry("all") } : {},
            data: { "data-nkb-stat": "docs" }
          },
          {
            key: "projects",
            value: formatCount(model.projectsCount),
            label: "\u4E1A\u52A1\u9879\u76EE",
            hint: "\u77E5\u8BC6\u5E93\u5185\u5DF2\u521B\u5EFA\u7684\u9879\u76EE",
            ...model.projectsCount !== null ? { onClick: () => onOpenEntry("projects") } : {},
            data: { "data-nkb-stat": "projects" }
          },
          {
            key: "recent",
            value: recentValue,
            label: `\u8FD1 ${model.recent.windowDays} \u5929\u66F4\u65B0`,
            hint: recentHint,
            onClick: () => onOpenEntry("recent"),
            data: { "data-nkb-stat": "recent" }
          }
        ]
      }
    ),
    empty ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-overview-empty", "data-nkb-overview-empty": "", "data-nkb-home-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      EmptyState,
      {
        compact: true,
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconLayersOutlineRegular, { size: 18 }),
        title: "\u77E5\u8BC6\u5E93\u8FD8\u662F\u7A7A\u7684",
        hint: "\u76EE\u5F55\u5DF2\u5C31\u7EEA\uFF0C\u4F46\u8FD8\u6CA1\u6709\u4EFB\u4F55\u8D44\u6599\u3002\u70B9\u51FB\u300C\u6DFB\u52A0\u8D44\u6599\u300D\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863\uFF0C\u6216\u5728\u672C\u5730\u628A Markdown \u653E\u8FDB\u5BF9\u5E94\u76EE\u5F55\uFF0C\u63D2\u4EF6\u4F1A\u81EA\u52A8\u7D22\u5F15\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-row", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            Button,
            {
              variant: "primary",
              size: "sm",
              icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconLayersOutlineRegular, { size: 15 }),
              onClick: onAddMaterial,
              disabled: actionDisabled,
              "data-nkb-overview-empty-action": "",
              "data-nkb-empty-new-doc": "",
              children: "\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            Button,
            {
              variant: "outline",
              size: "sm",
              onClick: () => onOpenEntry("projects"),
              "data-nkb-empty-new-project": "",
              children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE"
            }
          )
        ] })
      }
    ) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "wb-navlist nkb-ov-rows", role: "list", "aria-label": "\u77E5\u8BC6\u5E93\u5E38\u7528\u5206\u7C7B", children: KNOWLEDGE_ENTRIES.map((entry) => {
      const isRecent = entry.key === "recent";
      const count = model.categoryCounts[entry.key];
      const pending = isRecent && recentPending;
      const countLabel = formatCount(count, pending);
      const countText = count === null && !pending ? "\u6682\u4E0D\u53EF\u7528" : `${countLabel}${isRecent && model.recent.available ? `\uFF08\u8FD1 ${model.recent.windowDays} \u5929\uFF09` : ""}`;
      return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        NavRow,
        {
          icon: entryIcon(entry.key),
          title: entry.label,
          hint: entry.summary,
          count: countLabel,
          onClick: () => onOpenEntry(entry.key),
          data: { "data-nkb-entry": entry.key, "aria-label": `${entry.label} ${countText}\uFF0C\u67E5\u770B` },
          className: "nkb-ov-row"
        },
        entry.key
      );
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "nkb-ov-more", "data-nkb-more": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("summary", { children: "\u66F4\u591A\u5165\u53E3\uFF08\u603B\u63A7\u53F0 \xB7 \u6280\u80FD\u5E93\uFF09" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-ov-more__body", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "ghost", size: "sm", onClick: onOpenHome, "data-nkb-more-home": "", children: "\u603B\u63A7\u53F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(Button, { variant: "ghost", size: "sm", onClick: onOpenSkills, "data-nkb-more-skills": "", children: [
          "\u6280\u80FD\u5E93",
          model.skillsCount !== null ? `\uFF08${model.skillsCount} \u9879\u672C\u5730\u6536\u5F55\uFF09` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          Button,
          {
            variant: "ghost",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconSearchOutlineRegular, { size: 14 }),
            onClick: onSearch,
            "data-nkb-action": "search-material",
            children: "\u641C\u7D22\u8D44\u6599"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-ov-more__hint", children: "\u6280\u80FD\u5E93\u53EA\u767B\u8BB0\u672C\u5730 SKILL.md \u4E0E\u7248\u672C\uFF0C\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF1B\u6587\u4EF6\u672C\u8EAB\u4E0D\u7B49\u4E8E\u5DF2\u6388\u6743\u6280\u80FD\u3002" })
      ] })
    ] })
  ] });
}
function KnowledgeUnconfiguredView({
  mode,
  root = "",
  rootLocked = false,
  dirNames,
  onInit,
  onConnect,
  onChangeRoot
}) {
  const dirs = Array.isArray(dirNames) && dirNames.length > 0 ? dirNames : DEFAULT_TOP_DIRS;
  const hasRoot = Boolean(root);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "nkb-guide", "data-nkb-overview-unconfigured": mode, "aria-label": "\u5F00\u59CB\u4F7F\u7528\u77E5\u8BC6\u5E93", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-panel nkb-guide__panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "nkb-guide__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { className: "nkb-guide__title", children: mode === "uninitialized" ? "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-guide__lead", children: "\u6574\u7406 Markdown \u8D44\u6599\u3002\u521D\u59CB\u5316\u53EA\u8865\u9F50\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u4F1A\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("ol", { className: "nkb-guide__steps", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nkb-guide__step", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__num", "aria-hidden": "true", children: "1" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-guide__step-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__label", children: "\u5E93\u4F4D\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-guide__path-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `nkb-guide__path ${hasRoot ? "" : "is-empty"}`, "data-nkb-guide-root": "", children: hasRoot ? root : "\u5C1A\u672A\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
              Button,
              {
                variant: "ghost",
                size: "sm",
                onClick: onChangeRoot,
                disabled: rootLocked,
                title: rootLocked ? "\u5F53\u524D\u5E93\u4F4D\u7F6E\u5DF2\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u914D\u7F6E\u9501\u5B9A" : void 0,
                "data-nkb-guide-change-root": "",
                children: hasRoot ? "\u66F4\u6539" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E"
              }
            )
          ] }),
          rootLocked ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__hint", children: "\u5F53\u524D\u4F4D\u7F6E\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u4FEE\u6539\u3002" }) : null
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nkb-guide__step", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__num", "aria-hidden": "true", children: "2" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-guide__step-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("details", { className: "nkb-guide__dirs", "data-nkb-guide-dirs": "", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("summary", { children: [
              "\u5C06\u521B\u5EFA ",
              dirs.length,
              " \u4E2A\u76EE\u5F55"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { children: dirs.map((name2) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { children: name2 }, name2)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__hint", children: "\u5DF2\u5B58\u5728\u7684\u76EE\u5F55\u4F1A\u4FDD\u7559\uFF0C\u53EA\u8865\u9F50\u7F3A\u5C11\u7684\u90E8\u5206\u3002" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nkb-guide__step", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__num", "aria-hidden": "true", children: "3" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-guide__step-body", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-guide__actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "primary", "data-nkb-action": "setup-root", onClick: onInit, children: "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "outline", onClick: onConnect, "data-nkb-connect-root": "", children: "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nkb-guide__hint", children: "\u7EE7\u7EED\u524D\u4F1A\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\u5E76\u5C55\u793A\u5F71\u54CD\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u3002" })
        ] })
      ] })
    ] })
  ] }) });
}
function KnowledgeLoadingView() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-loading", "data-nkb-overview-loading": "", role: "status", "aria-live": "polite", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-loading__stats", "aria-hidden": "true", children: [0, 1, 2].map((index) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nkb-loading__stat", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Skeleton, { width: 48, height: 30, radius: 6 }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Skeleton, { width: 96, height: 14, radius: 4 }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Skeleton, { width: "72%", height: 11, radius: 4 })
    ] }, index)) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SkeletonRows, { rows: 5, label: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nkb-loading__text", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" })
  ] });
}
function KnowledgeErrorView({
  message,
  onRetry
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-error", "data-nkb-overview-error-state": "", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nkb-panel nkb-error__panel", role: "alert", "data-nkb-load-error": "", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    EmptyState,
    {
      icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconWarningOutlineRegular, { size: 18 }),
      title: "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528",
      hint: message,
      action: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Button, { variant: "primary", onClick: onRetry, "data-nkb-retry": "", children: "\u91CD\u8BD5\u8FDE\u63A5" })
    }
  ) }) });
}

// plugins/workbench-knowledge/src/client/index.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var name = "no996-workbench-knowledge-client";
var inject = ["slots", "layout"];
var PANEL_KEY = "no996.workbench-knowledge";
var API_PREFIX = "/api/workbench-knowledge";
var POLL_MS = 2500;
var HIDDEN_POLL_MS = 1e4;
var LONG_POLL_WAIT_MS = 2e4;
var LONG_POLL_TIMEOUT_MS = 28e3;
var api = createApiClient(API_PREFIX, {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u77E5\u8BC6\u5E93\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D DSH Host \u4ECD\u5728\u8FD0\u884C\u3002",
  readFailedMessage: "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u77E5\u8BC6\u5E93\u8DEF\u5F84\u3002",
  notFoundMessage: "\u77E5\u8BC6\u5E93\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\u3002"
});
function errorStatus(error) {
  return isApiError(error) ? error.status : 0;
}
function explainRootError(code) {
  if (!code || code === "DATA_ROOT_UNCONFIGURED") return null;
  switch (code) {
    case "DATA_ROOT_REQUIRED":
      return "\u8BF7\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002";
    case "DATA_ROOT_NOT_ABSOLUTE":
      return "\u8DEF\u5F84\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 D:/\u77E5\u8BC6\u5E93/\u8D85\u7EA7AI\u52A9\u7406\uFF09\u3002";
    case "DATA_ROOT_UNSAFE":
      return "\u8BE5\u8DEF\u5F84\u4E0D\u5B89\u5168\uFF1A\u4E0D\u80FD\u662F\u76D8\u7B26\u6839\u3001\u7528\u6237\u4E3B\u76EE\u5F55\u3001DSH \u6570\u636E\u6839\u6216\u8BB0\u5FC6\u76EE\u5F55\uFF0C\u4E5F\u4E0D\u80FD\u4E0E\u8BB0\u5FC6\u76EE\u5F55\u76F8\u4E92\u5305\u542B\u3002";
    case "DATA_ROOT_CONFLICT_MEMORY":
      return "\u8BE5\u8DEF\u5F84\u4E0E\u8BB0\u5FC6\u6570\u636E\u76EE\u5F55\u51B2\u7A81\uFF0C\u8BF7\u6362\u4E00\u4E2A\u72EC\u7ACB\u76EE\u5F55\u3002";
    case "ROOT_LOCKED":
      return "\u5F53\u524D\u5E93\u6839\u5DF2\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u53C2\u6570\u6216\u73AF\u5883\u53D8\u91CF\u9501\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u4FEE\u6539\u3002";
    default:
      return `\u8BE5\u8DEF\u5F84\u4E0D\u53EF\u7528\uFF08${code}\uFF09\u3002`;
  }
}
function formatTime(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatFullTime(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function shortHash(hash) {
  if (!hash) return "\u2014";
  const text = String(hash);
  return text.length > 16 ? `${text.slice(0, 16)}\u2026` : text;
}
function libKeyOf(m) {
  return `${m?.configured ? "1" : "0"}|${m?.root ?? ""}|${m?.libraryId ?? ""}`;
}
function canReconfigureRoot(meta) {
  if (!meta) return false;
  if (meta.settingsEditable === false) return false;
  if (meta.settingsEditable === true) return true;
  const source = meta.rootSource == null ? "" : String(meta.rootSource);
  if (source === "config" || source.startsWith("env")) return false;
  return source === "settings" || source === "workbench" || source === "" || !meta.configured;
}
function walkFiles(nodes, out = []) {
  if (!Array.isArray(nodes)) return out;
  for (const node of nodes) {
    if (!node) continue;
    if (node.type === "file") out.push(node);
    else if (node.children) walkFiles(node.children, out);
  }
  return out;
}
function walkDirs(nodes, out = []) {
  if (!Array.isArray(nodes)) return out;
  for (const node of nodes) {
    if (!node) continue;
    if (node.type === "dir") {
      out.push(node);
      if (node.children) walkDirs(node.children, out);
    }
  }
  return out;
}
function countFiles(node) {
  if (node.type === "file") return 1;
  return (node.children ?? []).reduce((sum, child) => sum + countFiles(child), 0);
}
function normalizeTemplateChildren(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) out.push(item.trim());
    else if (item && typeof item === "object" && typeof item.name === "string" && item.name.trim()) out.push(item.name.trim());
  }
  return out;
}
function changeTypeLabel(type) {
  switch (type) {
    case "added":
      return "\u65B0\u589E";
    case "updated":
      return "\u66F4\u65B0";
    case "removed":
      return "\u5220\u9664";
    case "skill-updated":
      return "\u6280\u80FD\u66F4\u65B0";
    case "skill-removed":
      return "\u6280\u80FD\u79FB\u9664";
    default:
      return type || "\u53D8\u66F4";
  }
}
function changeTypeTone(type) {
  if (type === "added") return "added";
  if (type === "removed" || type === "skill-removed") return "removed";
  return "updated";
}
function compareChanges(a, b) {
  const ra = typeof a?.revision === "number" ? a.revision : 0;
  const rb = typeof b?.revision === "number" ? b.revision : 0;
  if (ra !== rb) return rb - ra;
  const ta = String(a?.at ?? "");
  const tb = String(b?.at ?? "");
  if (ta !== tb) return tb.localeCompare(ta);
  return String(a?.rel ?? "").localeCompare(String(b?.rel ?? ""));
}
var MARKDOWN_LABELS = {
  code: { copyLabel: "\u590D\u5236", copiedLabel: "\u5DF2\u590D\u5236" },
  footnotes: "\u811A\u6CE8"
};
var LIGHTBOX_LABELS = {
  dialog: "\u56FE\u7247\u9884\u89C8",
  close: "\u5173\u95ED",
  open: "\u67E5\u770B\u5927\u56FE",
  loading: "\u6B63\u5728\u8F7D\u5165\u56FE\u7247\u2026",
  failed: "\u56FE\u7247\u8F7D\u5165\u5931\u8D25"
};
var NOOP_FILE_DRAG = {
  prepare: async () => ({ start: () => false, release: () => {
  } }),
  reportFailure: () => {
  }
};
var IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|bmp|avif|ico)$/i;
var DOC_EXT_RE = /\.(md|markdown|txt)$/i;
function safeDecodeURI(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
function normalizeDocRelative(fromRel, rawDestination) {
  if (typeof rawDestination !== "string") return null;
  let value = rawDestination.trim();
  if (!value) return null;
  const hashIndex = value.indexOf("#");
  if (hashIndex >= 0) value = value.slice(0, hashIndex);
  const queryIndex = value.indexOf("?");
  if (queryIndex >= 0) value = value.slice(0, queryIndex);
  if (!value) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return null;
  if (/^[\\/]/.test(value)) return null;
  value = safeDecodeURI(value).replace(/\\/g, "/");
  if (!value || /^[\\/]/.test(value) || /^[a-zA-Z]:\//.test(value)) return null;
  const baseDir = fromRel.includes("/") ? fromRel.slice(0, fromRel.lastIndexOf("/")) : "";
  const parts = baseDir ? baseDir.split("/").filter(Boolean) : [];
  for (const segment of value.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      if (parts.length === 0) return null;
      parts.pop();
      continue;
    }
    parts.push(segment);
  }
  if (parts.length === 0) return null;
  return parts.join("/");
}
function libraryRawUrl(rel) {
  if (typeof window === "undefined" || !window.location) return "";
  return new URL("/api/workbench-knowledge/raw?rel=" + encodeURIComponent(rel), window.location.origin).href;
}
function resolveLocalImageUrl(fromRel, destination) {
  const rel = normalizeDocRelative(fromRel, destination);
  if (!rel || !IMAGE_EXT_RE.test(rel)) return void 0;
  const url = libraryRawUrl(rel);
  return url || void 0;
}
function resolveLocalDocumentRel(fromRel, destination) {
  if (typeof destination !== "string" || destination.trim().startsWith("#")) return null;
  const rel = normalizeDocRelative(fromRel, destination);
  if (!rel || !DOC_EXT_RE.test(rel)) return null;
  return rel;
}
function resolveMentionRel(fromRel, token, knownFiles) {
  if (typeof token !== "string") return null;
  const trimmed = token.trim();
  if (!trimmed || /\s/.test(trimmed) || !DOC_EXT_RE.test(trimmed)) return null;
  const rel = normalizeDocRelative(fromRel, trimmed);
  if (!rel) return null;
  if (knownFiles && !knownFiles.has(rel)) return null;
  return rel;
}
function isoFromMtime(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  try {
    return new Date(value).toISOString();
  } catch {
    return null;
  }
}
function MarkdownReader({ rel, content, knownFiles, onOpenFile, emptyHint, className = "" }) {
  const openFile = (0, import_react2.useCallback)((path) => {
    const target = resolveLocalDocumentRel(rel, path);
    if (target) onOpenFile(target);
  }, [rel, onOpenFile]);
  const openExternalLink = (0, import_react2.useCallback)((href) => {
    if (typeof window === "undefined") return;
    try {
      window.open(href, "_blank", "noopener,noreferrer");
    } catch {
    }
  }, []);
  const pathImages = (0, import_react2.useMemo)(() => ({
    resolve: (value) => resolveLocalImageUrl(rel, value)
  }), [rel]);
  const fileImages = (0, import_react2.useMemo)(() => ({
    fileDrag: NOOP_FILE_DRAG,
    resolve: (path) => resolveLocalImageUrl(rel, path),
    labels: LIGHTBOX_LABELS
  }), [rel]);
  const fileMentions = (0, import_react2.useMemo)(() => ({
    resolve: (value) => {
      const target = resolveMentionRel(rel, value, knownFiles);
      if (!target) return void 0;
      return { open: () => onOpenFile(target), label: value, title: target };
    }
  }), [rel, knownFiles, onOpenFile]);
  if (!content.trim()) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `nkb-reader ${className}`.trim(), "data-nkb-reader": rel, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u7A7A\u767D\u6587\u6863", hint: emptyHint ?? "\u8BE5\u6587\u6863\u6682\u65E0\u5185\u5BB9\u3002" }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `nkb-reader ${className}`.trim(), "data-nkb-reader": rel, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-reader__body", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.MarkdownDelegateProvider, { openFile, fileImages, openExternalLink, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    import_dsh_client_ui_primitives3.MarkdownText,
    {
      text: content,
      labels: MARKDOWN_LABELS,
      pathImages,
      fileMentions,
      omitHtml: false,
      variant: "body"
    }
  ) }) }) });
}
var READER_TAB_ID = "no996.workbench-knowledge/reader";
var READER_KIND = "no996-knowledge-reader";
var READER_CONTENT_KEY = "knowledge-reader";
var NO_SESSION_SPLIT_MESSAGE = "\u8BF7\u5148\u65B0\u5EFA\u6216\u9009\u62E9\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u518D\u4F7F\u7528\u5206\u5C4F\u9605\u8BFB";
var sidebarRuntime = { service: null, pending: /* @__PURE__ */ new Set(), listeners: /* @__PURE__ */ new Set() };
function setSidebarService(service) {
  sidebarRuntime.service = service;
  for (const listener of [...sidebarRuntime.listeners]) {
    try {
      listener();
    } catch {
    }
  }
}
var pendingSplitFeedback = null;
function takePendingSplitFeedback() {
  if (!pendingSplitFeedback) return null;
  const { message, at } = pendingSplitFeedback;
  pendingSplitFeedback = null;
  return Date.now() - at <= 5e3 ? message : null;
}
function waitForSidebarSession(service) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    let unsubscribe = null;
    const current = () => {
      try {
        return Boolean(service?.mounted?.getSnapshot?.());
      } catch {
        return false;
      }
    };
    const finish = (ok) => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      sidebarRuntime.pending.delete(cancel);
      try {
        unsubscribe?.();
      } catch {
      }
      resolve(ok);
    };
    const cancel = () => finish(false);
    sidebarRuntime.pending.add(cancel);
    if (current()) {
      finish(true);
      return;
    }
    try {
      const mounted = service?.mounted;
      if (mounted && typeof mounted.subscribe === "function") {
        unsubscribe = mounted.subscribe(() => {
          if (current()) finish(true);
        });
      }
    } catch {
    }
    if (current()) {
      finish(true);
      return;
    }
    timer = setTimeout(() => finish(current()), 1500);
  });
}
function waitSidebarFrame() {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    let raf = 0;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      if (raf && typeof cancelAnimationFrame === "function") {
        try {
          cancelAnimationFrame(raf);
        } catch {
        }
      }
      sidebarRuntime.pending.delete(cancel);
      resolve();
    };
    const cancel = () => finish();
    sidebarRuntime.pending.add(cancel);
    if (typeof requestAnimationFrame === "function") {
      raf = requestAnimationFrame(() => {
        raf = 0;
        timer = setTimeout(finish, 0);
      });
    } else {
      timer = setTimeout(finish, 0);
    }
  });
}
function waitSidebarDelay(ms) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      sidebarRuntime.pending.delete(cancel);
      resolve();
    };
    const cancel = () => finish();
    sidebarRuntime.pending.add(cancel);
    timer = setTimeout(finish, ms);
  });
}
function friendlySplitOpenError(error) {
  if (error instanceof ApiError) return describeWorkbenchError(error, "\u65E0\u6CD5\u5728\u53F3\u4FA7\u680F\u6253\u5F00\u9605\u8BFB\u6807\u7B7E\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
  const message = error instanceof Error ? error.message : "";
  if (message && /[\u4e00-\u9fff]/.test(message)) return message;
  return "\u65E0\u6CD5\u5728\u53F3\u4FA7\u680F\u6253\u5F00\u9605\u8BFB\u6807\u7B7E\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
}
var pendingIntent = null;
var intentSubscribers = /* @__PURE__ */ new Set();
function requestKnowledgeIntent(intent) {
  pendingIntent = { ...intent ?? {}, at: Date.now() };
  for (const listener of [...intentSubscribers]) {
    try {
      listener();
    } catch {
    }
  }
}
var seenMemory = /* @__PURE__ */ new Map();
function seenStorageKey(sessionId, libKey) {
  return `no996:knowledge:seen:${sessionId}:${libKey}`;
}
function readSeen(key) {
  let raw = null;
  try {
    if (typeof window !== "undefined" && window.localStorage) raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }
  if (raw === null || raw === void 0) {
    const mem = seenMemory.get(key);
    return typeof mem === "number" && Number.isFinite(mem) ? mem : null;
  }
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return n;
}
function writeSeen(key, revision) {
  seenMemory.set(key, revision);
  try {
    if (typeof window !== "undefined" && window.localStorage) window.localStorage.setItem(key, String(revision));
  } catch {
  }
}
function KnowledgeGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M4 18.5A2.5 2.5 0 0 1 6.5 16H20" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M9 7.5h6.5M9 11h4.5" })
  ] });
}
function SetupView({ meta, mode = "setup", onDone, onCancel, onBack }) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : "";
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === "config" || String(meta?.rootSource || "").startsWith("env")));
  const [rootInput, setRootInput] = (0, import_react2.useState)(initialRoot);
  const [preview, setPreview] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)(null);
  const [saved, setSaved] = (0, import_react2.useState)(null);
  const [includeTemplates, setIncludeTemplates] = (0, import_react2.useState)(false);
  const aliveRef = (0, import_react2.useRef)(true);
  const seqRef = (0, import_react2.useRef)(0);
  const ctrlRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      seqRef.current += 1;
      try {
        ctrlRef.current?.abort();
      } catch {
      }
    };
  }, []);
  const invalidatePreview = () => {
    seqRef.current += 1;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    ctrlRef.current = null;
    setPreview(null);
    setError(null);
    setSaved(null);
  };
  const runPreview = async () => {
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : "");
    if (!trimmed) {
      setError("\u8BF7\u5148\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002");
      setPreview(null);
      return;
    }
    seqRef.current += 1;
    const seq = seqRef.current;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setBusy("preview");
    setError(null);
    setSaved(null);
    setPreview(null);
    try {
      const result = await api("/bootstrap/preview", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 2e4 });
      if (!aliveRef.current || seq !== seqRef.current) return;
      setPreview(result);
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return;
      if (isAbortError(e)) return;
      setError(describeWorkbenchError(e));
    } finally {
      if (aliveRef.current && seq === seqRef.current) setBusy(null);
    }
  };
  const confirm = async () => {
    if (!preview) return;
    const trimmed = rootInput.trim() || (meta?.configured && meta?.root ? String(meta.root) : "");
    if (!trimmed) {
      setError("\u8BF7\u5148\u586B\u5199\u77E5\u8BC6\u5E93\u76EE\u5F55\u7684\u7EDD\u5BF9\u8DEF\u5F84\u3002");
      return;
    }
    if (busy) return;
    const dirs2 = Array.isArray(preview.dirs) ? preview.dirs : [];
    const templateSubdirs = [];
    for (const d of dirs2) {
      const kids = normalizeTemplateChildren(d?.children);
      if (kids.length === 0) continue;
      for (const child of kids) templateSubdirs.push(`${d.name}/${child}`);
    }
    let body;
    if (includeTemplates) {
      body = templateSubdirs.length > 0 ? { dataRoot: trimmed, subdirs: templateSubdirs } : { dataRoot: trimmed, includeTemplates: true };
    } else {
      body = { dataRoot: trimmed, subdirs: [] };
    }
    seqRef.current += 1;
    const seq = seqRef.current;
    try {
      ctrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setBusy("confirm");
    setError(null);
    setSaved(null);
    try {
      const result = mode === "reconfigure" ? await api("/config", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 3e4 }) : await api("/bootstrap/confirm", { method: "POST", body, signal: ctrl.signal, timeoutMs: 3e4 });
      if (!aliveRef.current || seq !== seqRef.current) return;
      const createdCount = Array.isArray(result?.created) ? result.created.length : 0;
      const conflictCount = Array.isArray(result?.conflicts) ? result.conflicts.length : 0;
      setSaved(mode === "reconfigure" ? "\u5DF2\u5207\u6362\u5230\u65B0\u7684\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002" : `\u521D\u59CB\u5316\u5B8C\u6210\uFF1A\u65B0\u5EFA ${createdCount} \u4E2A\u76EE\u5F55${conflictCount ? `\uFF0C\u8DF3\u8FC7 ${conflictCount} \u4E2A\u51B2\u7A81\u8DEF\u5F84` : ""}\u3002`);
      await onDone(result);
    } catch (e) {
      if (!aliveRef.current || seq !== seqRef.current) return;
      if (isAbortError(e)) return;
      setError(describeWorkbenchError(e));
    } finally {
      if (aliveRef.current) setBusy(null);
    }
  };
  const dirs = preview && Array.isArray(preview.dirs) ? preview.dirs : [];
  const counts = {
    missing: dirs.filter((d) => d.status === "missing").length,
    existing: dirs.filter((d) => d.status === "existing").length,
    conflict: dirs.filter((d) => d.status === "conflict").length
  };
  let templateCount = 0;
  for (const d of dirs) {
    const fromPreview = normalizeTemplateChildren(d?.children);
    const fallback = fromPreview.length > 0 ? fromPreview : normalizeTemplateChildren((meta?.template ?? []).find((t) => t?.name === d?.name)?.children);
    templateCount += fallback.length;
  }
  const rootErrorText = explainRootError(meta?.rootError);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-setup", "data-nkb-setup": mode, "data-nkb-setup-mode": mode, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-panel nkb-setup__panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-setup__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-setup__headcopy", children: [
        onBack ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "ghost",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 15 }),
            onClick: onBack,
            disabled: busy !== null,
            "data-nkb-setup-back": "",
            children: "\u8FD4\u56DE"
          }
        ) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "nkb-setup__title", children: mode === "reconfigure" ? "\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E" : meta?.configured ? "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-setup__lead", children: "\u77E5\u8BC6\u5E93\u662F\u4FDD\u5B58\u5728\u4F60\u7535\u8111\u4E0A\u7684 Markdown \u6587\u4EF6\u5939\uFF0C\u9075\u5FAA 11 \u5927\u76EE\u5F55\u6846\u67B6\u3002\u8BF7\u9009\u62E9\u4E00\u4E2A\u53EF\u5199\u7684\u7EDD\u5BF9\u76EE\u5F55\uFF1B\u63D2\u4EF6\u4E0D\u4F1A\u626B\u63CF\u5176\u4ED6\u76EE\u5F55\uFF0C\u4E5F\u4E0D\u4F1A\u8986\u76D6\u5DF2\u6709\u5185\u5BB9\u3002\u786E\u8BA4\u524D\u4F1A\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\uFF0C\u53EA\u6709\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u7F3A\u5931\u76EE\u5F55\u3002" })
      ] }),
      onCancel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: onCancel, disabled: busy !== null, "data-nkb-setup-cancel": "", children: "\u53D6\u6D88" }) : null
    ] }),
    rootErrorText ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "warn", role: "alert", "data-nkb-root-error": "", children: rootErrorText }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-setup__form", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Input,
        {
          className: "nkb-setup__input",
          containerClassName: "nkb-setup__inputwrap",
          value: rootInput,
          onChange: (e) => {
            setRootInput(e.target.value);
            invalidatePreview();
          },
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (busy === null) void runPreview();
            }
          },
          placeholder: "\u4F8B\u5982 D:/\u6211\u7684\u77E5\u8BC6\u5E93/\u8D85\u7EA7AI\u52A9\u7406",
          "aria-label": "\u77E5\u8BC6\u5E93\u76EE\u5F55\u8DEF\u5F84",
          "data-nkb-root-input": "",
          autoComplete: "off",
          spellCheck: false,
          disabled: rootLocked || busy !== null
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Button,
        {
          variant: "outline",
          onClick: () => void runPreview(),
          disabled: busy !== null || !(rootInput.trim() || meta?.root),
          "data-nkb-preview-btn": "",
          "aria-label": "\u68C0\u67E5\u77E5\u8BC6\u5E93\u76EE\u5F55",
          icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconFolderOpenRegular, { size: 15 }),
          children: busy === "preview" ? "\u68C0\u67E5\u4E2D\u2026" : "\u68C0\u67E5\u76EE\u5F55"
        }
      )
    ] }),
    rootLocked ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nkb-setup__hint", children: [
      "\u5F53\u524D\u76EE\u5F55\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-mono", children: meta.root }),
      "\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u4E2D\u4FEE\u6539\uFF1B\u4ECD\u53EF\u53EA\u8BFB\u68C0\u67E5\u5F53\u524D\u76EE\u5F55\u3002"
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", "data-nkb-setup-error": "", children: error }) : null,
    saved ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "ok", role: "status", children: saved }) : null,
    preview ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-preview", "data-nkb-preview": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nkb-preview__summary", "data-nkb-preview-summary": "", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-mono", children: preview.root }),
        " ",
        preview.rootExists ? "\u5DF2\u5B58\u5728\uFF0C\u5C06\u53EA\u8865\u5145\u7F3A\u5C11\u7684\u76EE\u5F55\u5E76\u4FDD\u7559\u5DF2\u6709\u6587\u4EF6\u3002" : "\u5C1A\u4E0D\u5B58\u5728\uFF0C\u786E\u8BA4\u540E\u521B\u5EFA\u3002"
      ] }),
      preview.rootExists && preview.rootIsDir === false ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", children: "\u8BE5\u8DEF\u5F84\u5DF2\u5B58\u5728\u540C\u540D\u6587\u4EF6\u800C\u4E0D\u662F\u76EE\u5F55\uFF0C\u65E0\u6CD5\u4F5C\u4E3A\u77E5\u8BC6\u5E93\u6839\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-preview__counts", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nkb-count-missing": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { children: [
          "\u5C06\u521B\u5EFA ",
          counts.missing
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nkb-count-existing": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { tone: "ok", children: [
          "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559 ",
          counts.existing
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nkb-count-conflict": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { tone: counts.conflict > 0 ? "danger" : "neutral", children: [
          "\u51B2\u7A81 ",
          counts.conflict
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-dir-list", role: "list", "aria-label": "\u5C06\u68C0\u67E5\u7684 11 \u4E2A\u4E00\u7EA7\u76EE\u5F55", children: dirs.map((d) => {
        const status = d?.status === "existing" || d?.status === "conflict" ? d.status : "missing";
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { role: "listitem", className: `nkb-dir ${status === "conflict" ? "nkb-dir--conflict" : ""}`, "data-nkb-dir": d.name, "data-dir-status": status, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-dir__copy", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-dir__name", children: d.name }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-dir__desc", children: d.desc })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone: status === "conflict" ? "danger" : status === "existing" ? "ok" : "neutral", children: status === "conflict" ? "\u540C\u540D\u6587\u4EF6\u51B2\u7A81" : status === "existing" ? "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559" : "\u5C06\u521B\u5EFA" })
        ] }, d.name);
      }) }),
      counts.conflict > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "warn", role: "note", "data-nkb-conflict-note": "", children: [
        "\u6709 ",
        counts.conflict,
        " \u4E2A\u8DEF\u5F84\u88AB\u540C\u540D\u6587\u4EF6\u5360\u7528\uFF1A\u786E\u8BA4\u540E\u4F1A\u8DF3\u8FC7\u8FD9\u4E9B\u8DEF\u5F84\uFF0C\u7EDD\u4E0D\u8986\u76D6\u6216\u5220\u9664\u5DF2\u6709\u6587\u4EF6\uFF1B\u5982\u9700\u81EA\u52A8\u521B\u5EFA\uFF0C\u8BF7\u5148\u624B\u52A8\u79FB\u8D70\u540C\u540D\u6587\u4EF6\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-check", "data-nkb-include-templates": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        import_dsh_client_ui_primitives3.Checkbox,
        {
          checked: includeTemplates,
          onChange: (next) => setIncludeTemplates(next),
          label: "\u540C\u65F6\u521B\u5EFA\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\uFF08\u53EF\u9009\uFF0C\u9ED8\u8BA4\u8DF3\u8FC7\uFF09",
          disabled: busy !== null
        }
      ) }),
      includeTemplates ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-preview__hint", "data-nkb-template-hint": "", children: templateCount > 0 ? `\u5C06\u989D\u5916\u8865\u5145 ${templateCount} \u4E2A\u4E8C\u7EA7\u76EE\u5F55\uFF0C\u540C\u6837\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002` : "\u5C06\u4E3A\u5404\u4E00\u7EA7\u76EE\u5F55\u8865\u5145\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\uFF08\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF09\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-setup__confirm", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "primary",
            onClick: () => void confirm(),
            disabled: busy !== null,
            loading: busy === "confirm",
            "data-nkb-confirm-btn": "",
            icon: busy === "confirm" ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCheckOutlineRegular, { size: 15 }),
            children: busy === "confirm" ? "\u5904\u7406\u4E2D\u2026" : mode === "reconfigure" ? preview.rootExists ? "\u5207\u6362\u5230\u6B64\u76EE\u5F55" : "\u5207\u6362\u5E76\u8FDB\u5165\u521D\u59CB\u5316" : preview.rootExists ? "\u786E\u8BA4\u5E76\u8FDE\u63A5\u6B64\u76EE\u5F55" : "\u786E\u8BA4\u5E76\u521D\u59CB\u5316\u77E5\u8BC6\u5E93"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-setup__hint", children: "\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u5199\u4EFB\u4F55\u5DF2\u6709\u6587\u4EF6\u3002" })
      ] })
    ] }) : null
  ] }) });
}
function TreeBranch({ node, depth, currentRel, onOpenFile }) {
  const [open, setOpen] = (0, import_react2.useState)(depth === 0 && (node.children?.length ?? 0) > 0);
  const files = countFiles(node);
  if (node.type === "file") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      Pressable,
      {
        className: "nkb-tree__file",
        "aria-current": currentRel === node.rel ? "true" : void 0,
        onClick: () => onOpenFile(node.rel),
        title: node.rel,
        "data-nkb-tree-file": node.rel,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__filemark", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconListPenOutlineRegular, { size: 14 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__filelabel", children: node.name })
        ]
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-tree__group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      Pressable,
      {
        className: "nkb-tree__row",
        "aria-expanded": open,
        "aria-label": `${node.name} \u76EE\u5F55\uFF0C${open ? "\u5DF2\u5C55\u5F00" : "\u5DF2\u6536\u8D77"}`,
        onClick: () => setOpen((v) => !v),
        title: node.rel || node.name,
        "data-nkb-tree-dir": node.rel || node.name,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__chevron", "aria-hidden": "true", children: open ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronDownOutlineRegular, { size: 13 }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronRightOutlineRegular, { size: 13 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__folder", "aria-hidden": "true", children: open ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconFolderOpenRegular, { size: 15 }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconFolderCloseRegular, { size: 15 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__name", children: node.name }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-tree__count", children: files || "" })
        ]
      }
    ),
    open && node.children && node.children.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-tree__children", children: node.children.map((child) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(TreeBranch, { node: child, depth: depth + 1, currentRel, onOpenFile }, child.rel)) }) : null
  ] });
}
function EditorPane({ editor, saving, busy, readOnly, saveError, notice, projectOf, allDirs, knownFiles, openInSidebar, onOpenFile, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }) {
  const [editorView, setEditorView] = (0, import_react2.useState)("read");
  const [moveOpen, setMoveOpen] = (0, import_react2.useState)(false);
  const [moveDir, setMoveDir] = (0, import_react2.useState)("");
  const [moveName, setMoveName] = (0, import_react2.useState)("");
  const [moving, setMoving] = (0, import_react2.useState)(false);
  const [deleteOpen, setDeleteOpen] = (0, import_react2.useState)(false);
  const [splitError, setSplitError] = (0, import_react2.useState)(null);
  const [splitBusy, setSplitBusy] = (0, import_react2.useState)(false);
  const [copyState, setCopyState] = (0, import_react2.useState)("idle");
  const copyTimerRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    setEditorView("read");
    setMoveOpen(false);
    setMoving(false);
    setDeleteOpen(false);
    setSplitError(null);
    setSplitBusy(false);
    setCopyState("idle");
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [editor?.rel]);
  (0, import_react2.useEffect)(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);
  if (!editor) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-editor-empty", "data-nkb-editor-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      EmptyState,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconBrowseOutlineRegular, { size: 18 }),
        title: "\u9009\u62E9\u5DE6\u4FA7\u6587\u6863\u5F00\u59CB\u9605\u8BFB\u6216\u7F16\u8F91",
        hint: "\u4E5F\u53EF\u4EE5\u76F4\u63A5\u5728\u672C\u5730\u7528\u4EFB\u610F\u7F16\u8F91\u5668\u4FEE\u6539\u6587\u4EF6\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u66F4\u65B0\u3002"
      }
    ) });
  }
  const originalDir = editor.rel.includes("/") ? editor.rel.slice(0, editor.rel.lastIndexOf("/")) : "";
  const mode = editor.loading ? "loading" : editor.binary ? "binary" : editor.tooLarge ? "too-large" : !editor.editable ? "unsupported" : readOnly ? "locked" : "editable";
  const canMove = mode === "editable" && !editor.dirty;
  const effectiveView = mode === "editable" && editorView === "edit" ? "edit" : "read";
  const updatedAt = editor.updatedAt ?? null;
  const sizeText = typeof editor.size === "number" && Number.isFinite(editor.size) ? (0, import_dsh_client_ui_primitives3.fileSizeText)(editor.size) : null;
  const relParts = editor.rel.split("/");
  const copyLabel = copyState === "copied" ? "\u8DEF\u5F84\u5DF2\u590D\u5236" : copyState === "failed" ? "\u590D\u5236\u5931\u8D25" : "\u590D\u5236\u8DEF\u5F84";
  const openMove = () => {
    setMoveDir(originalDir);
    setMoveName(editor.rel.split("/").pop() || "");
    setMoveOpen(true);
  };
  const submitMove = async () => {
    if (moving) return;
    setMoving(true);
    try {
      const ok = await onMove(moveDir, moveName);
      if (ok) setMoveOpen(false);
    } finally {
      setMoving(false);
    }
  };
  const copyPath = async () => {
    let ok = false;
    try {
      ok = await (0, import_dsh_client_ui_primitives3.writeClipboard)(editor.rel);
    } catch {
      ok = false;
    }
    setCopyState(ok ? "copied" : "failed");
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      setCopyState("idle");
    }, 1800);
  };
  const handleSplit = async () => {
    if (!openInSidebar || splitBusy) return;
    setSplitError(null);
    setSplitBusy(true);
    try {
      await openInSidebar(editor.rel);
    } catch (e) {
      const message = e instanceof Error && e.message ? e.message : "\u65E0\u6CD5\u5728\u53F3\u4FA7\u680F\u6253\u5F00\u9605\u8BFB\u6807\u7B7E\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002";
      setSplitError(message);
    } finally {
      setSplitBusy(false);
    }
  };
  const moveDirOptions = (() => {
    const options = [{ value: "", label: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55" }, ...allDirs.map((d) => ({ value: String(d.rel), label: String(d.rel) }))];
    if (moveDir && !allDirs.some((d) => d.rel === moveDir)) options.push({ value: moveDir, label: moveDir });
    return options;
  })();
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor", "data-nkb-editor": editor.rel, "data-nkb-editor-mode": mode, "data-nkb-editor-view": effectiveView, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          IconButton,
          {
            label: "\u8FD4\u56DE\u8D44\u6599\u5217\u8868",
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 18 }),
            size: "sm",
            onClick: onBack,
            "data-nkb-back": ""
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("nav", { className: "nkb-crumb", "data-nkb-editor-path": "", "aria-label": "\u6587\u6863\u8DEF\u5F84", title: editor.rel, children: relParts.map((part, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-crumb__part", children: [
          index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-crumb__sep", "aria-hidden": "true", children: "/" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: index === relParts.length - 1 ? "nkb-crumb__leaf" : "nkb-crumb__dir", children: part })
        ] }, `${part}-${index}`)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__actions", children: [
        projectOf && onSetDelivery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "outline",
            size: "sm",
            onClick: onSetDelivery,
            disabled: busy || readOnly || editor.loading || editor.dirty,
            title: editor.dirty ? "\u8BF7\u5148\u4FDD\u5B58\u8349\u7A3F" : "\u8BBE\u4E3A\u8BE5\u9879\u76EE\u7684\u6700\u65B0\u4EA4\u4ED8",
            "data-nkb-set-delivery": "",
            children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8"
          }
        ) : null,
        mode === "editable" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Segmented,
          {
            size: "sm",
            ariaLabel: "\u9605\u8BFB\u6216\u7F16\u8F91",
            value: effectiveView,
            onChange: (value) => setEditorView(value),
            options: [
              { value: "read", label: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconEyeOutlineRegular, { size: 14 }),
                "\u9605\u8BFB"
              ] }), data: { "data-nkb-edit-toggle": "read" } },
              { value: "edit", label: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconEditOutlineRegular, { size: 14 }),
                "\u7F16\u8F91"
              ] }), data: { "data-nkb-edit-toggle": "edit" } }
            ]
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          IconButton,
          {
            label: copyLabel,
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCopyOutlineRegular, { size: 15 }),
            size: "sm",
            onClick: () => void copyPath(),
            "data-nkb-copy-path": "",
            "data-copy-state": copyState
          }
        ),
        openInSidebar ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "outline",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCompareSplitOutlineRegular, { size: 15 }),
            onClick: () => void handleSplit(),
            disabled: splitBusy || editor.loading,
            "aria-label": "\u5728\u5BF9\u8BDD\u53F3\u4FA7\u5206\u5C4F\u9605\u8BFB",
            "data-nkb-split": "",
            children: "\u5206\u5C4F\u9605\u8BFB"
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MenuButton,
          {
            tooltip: "\u66F4\u591A\u64CD\u4F5C",
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconEllipsisOutlineRegular, { size: 16 }),
            size: "sm",
            menuData: { "data-nkb-more-menu": "" },
            triggerData: { "data-nkb-more": "" },
            items: [
              {
                key: "move",
                label: "\u79FB\u52A8\u2026",
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconFolderOpenRegular, { size: 15 }),
                disabled: !canMove || busy || moving,
                onSelect: openMove,
                data: { "data-nkb-open-move": "" }
              },
              {
                key: "delete",
                label: "\u5220\u9664\u2026",
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconTrashOutlineRegular, { size: 15 }),
                danger: true,
                disabled: !editor.editable || busy || editor.loading || readOnly,
                onSelect: () => setDeleteOpen(true),
                data: { "data-nkb-delete": "" }
              }
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__statusline", children: [
      editor.loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status", children: "\u8F7D\u5165\u4E2D\u2026" }) : editor.dirty ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-dirty": "", children: "\u6709\u672A\u4FDD\u5B58\u66F4\u6539" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--ok", "data-nkb-saved": "", children: "\u5DF2\u4FDD\u5B58" }),
      updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-editor__metaitem", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconClockOutlineRegular, { size: 12 }),
        " ",
        formatTime(updatedAt)
      ] }) : null,
      sizeText ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-editor__metaitem", children: sizeText }) : null,
      projectOf ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-editor__metaitem", children: [
        "\u5C5E\u4E8E\u9879\u76EE\uFF1A",
        projectOf.name
      ] }) : null
    ] }),
    splitError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Banner,
      {
        tone: "error",
        role: "alert",
        "data-nkb-split-error": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => setSplitError(null), "data-nkb-dismiss-split-error": "", children: "\u5173\u95ED" }),
        children: splitError
      }
    ) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "ok", role: "status", "data-nkb-editor-notice": "", children: notice }) : null,
    saveError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", "data-nkb-save-error": "", children: saveError }) : null,
    editor.conflict ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      Banner,
      {
        tone: "warn",
        role: "alert",
        "data-nkb-conflict": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: onReload, "data-nkb-reload-disk": "", children: "\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\uFF08\u653E\u5F03\u8349\u7A3F\uFF09" }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A" }),
          "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u672A\u8986\u76D6\u78C1\u76D8\u7248\u672C\u3002"
        ]
      }
    ) : null,
    mode === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-editor__loading", role: "status", "aria-live": "polite", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(SkeletonRows, { rows: 6, label: "\u6B63\u5728\u8F7D\u5165\u6587\u6863\u2026" }) }) : mode === "binary" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-editor__notice", "data-nkb-editor-notice-binary": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u4E8C\u8FDB\u5236\u6216\u975E\u6587\u672C\u6587\u4EF6", hint: "\u5DF2\u5728\u77E5\u8BC6\u5E93\u4E2D\u767B\u8BB0\uFF0C\u5F53\u524D\u53EA\u8BFB\u5C55\u793A\uFF1B\u8BF7\u7528\u672C\u5730\u5E94\u7528\u6253\u5F00\u539F\u6587\u4EF6\u3002" }) }) : mode === "too-large" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-editor__notice", "data-nkb-editor-notice-too-large": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u6587\u6863\u8D85\u8FC7 1 MiB", hint: "\u4E3A\u907F\u514D\u5361\u987F\u6682\u4E0D\u5728\u9762\u677F\u5185\u5C55\u793A\uFF0C\u53EF\u76F4\u63A5\u7528\u672C\u5730\u7F16\u8F91\u5668\u6253\u5F00\u3002" }) }) : effectiveView === "read" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_jsx_runtime3.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__read", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        MarkdownReader,
        {
          rel: editor.rel,
          content: editor.content,
          knownFiles,
          onOpenFile,
          emptyHint: "\u70B9\u51FB\u300C\u7F16\u8F91\u300D\u5F00\u59CB\u5199\u5165\u5185\u5BB9\u3002"
        }
      ),
      mode === "unsupported" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "info", role: "status", "data-nkb-editor-notice-unsupported": "", children: "\u6B64\u7C7B\u578B\u4EC5\u652F\u6301\u53EA\u8BFB\u9884\u89C8\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u7F16\u8F91\u3002" }) : null,
      mode === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "warn", role: "status", "data-nkb-editor-notice-locked": "", children: "\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF09\uFF0C\u53EF\u4EE5\u67E5\u770B\u4F46\u4E0D\u80FD\u4FDD\u5B58\u4FEE\u6539\u3002" }) : null
    ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        TextArea,
        {
          containerClassName: "nkb-editor__field",
          className: "nkb-editor__textarea",
          value: editor.content,
          onChange: (e) => onChange(e.target.value),
          onKeyDown: (e) => {
            if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "s" || e.key === "S")) {
              e.preventDefault();
              if (!saving && !busy && editor.dirty) onSave();
            }
          },
          "aria-label": "\u6587\u6863\u5185\u5BB9",
          "data-nkb-textarea": "",
          spellCheck: false
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__foot", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-editor__hint", children: "\u652F\u6301 Markdown / YAML Frontmatter\uFF1B\u4FDD\u5B58\u524D\u4F1A\u6821\u9A8C\u6587\u4EF6\u54C8\u5E0C\uFF0C\u5916\u90E8\u4FEE\u6539\u4F1A\u4EA7\u751F 409 \u51B2\u7A81\u800C\u4E0D\u4F1A\u8986\u76D6\u3002Ctrl/\u2318+S \u4FDD\u5B58\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-editor__footactions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: onDiscard, disabled: saving || busy || !editor.dirty, "data-nkb-discard": "", children: "\u653E\u5F03\u66F4\u6539" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", size: "sm", onClick: onSave, disabled: saving || busy || !editor.dirty, "data-nkb-save": "", children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u6587\u6863" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Dialog,
      {
        open: moveOpen,
        onClose: () => {
          if (!moving) setMoveOpen(false);
        },
        title: "\u79FB\u52A8\u6587\u6863",
        description: "\u79FB\u52A8\u524D\u4F1A\u518D\u6B21\u786E\u8BA4\uFF1B\u6587\u6863 ID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002",
        size: "md",
        footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", onClick: () => setMoveOpen(false), disabled: moving, "data-nkb-move-cancel": "", children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Button,
            {
              variant: "primary",
              onClick: () => void submitMove(),
              loading: moving,
              disabled: moving || busy || !moveDir,
              "data-nkb-move-confirm": "",
              children: moving ? "\u79FB\u52A8\u4E2D\u2026" : "\u786E\u8BA4\u79FB\u52A8"
            }
          )
        ] }),
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-move-form": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Select,
            {
              variant: "field",
              label: "\u76EE\u6807\u76EE\u5F55",
              ariaLabel: "\u79FB\u52A8\u76EE\u6807\u76EE\u5F55",
              value: moveDir,
              onChange: setMoveDir,
              options: moveDirOptions,
              triggerData: { "data-nkb-move-dir": "" }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Input,
            {
              label: "\u6587\u4EF6\u540D",
              "aria-label": "\u79FB\u52A8\u540E\u7684\u6587\u4EF6\u540D",
              "data-nkb-move-name": "",
              value: moveName,
              onChange: (e) => setMoveName(e.target.value)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-hint", children: "\u79FB\u52A8\u524D\u4F1A\u518D\u6B21\u786E\u8BA4\uFF1B\u6587\u6863 ID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002" })
        ] })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      ConfirmDialog,
      {
        open: deleteOpen,
        onClose: () => setDeleteOpen(false),
        onConfirm: () => {
          setDeleteOpen(false);
          onDelete();
        },
        title: "\u5220\u9664\u6587\u6863",
        message: `\u786E\u5B9A\u5220\u9664\u300C${editor.rel}\u300D\u5417\uFF1F\u6587\u4EF6\u4F1A\u79FB\u5165\u77E5\u8BC6\u5E93\u56DE\u6536\u7AD9\uFF08.no996/trash\uFF09\uFF0C\u4E0D\u4F1A\u7ACB\u5373\u6C38\u4E45\u5220\u9664\u3002`,
        confirmLabel: "\u79FB\u5165\u56DE\u6536\u7AD9",
        cancelLabel: "\u53D6\u6D88",
        tone: "danger",
        confirmData: { "data-nkb-confirm-btn": "" }
      }
    )
  ] });
}
function KnowledgePanel({ layout, openInSidebar }) {
  const [meta, setMeta] = (0, import_react2.useState)(null);
  const [tree, setTree] = (0, import_react2.useState)([]);
  const [projects, setProjects] = (0, import_react2.useState)([]);
  const [skills, setSkills] = (0, import_react2.useState)([]);
  const [loading, setLoading] = (0, import_react2.useState)(true);
  const [loadError, setLoadError] = (0, import_react2.useState)(null);
  const [tab, setTab] = (0, import_react2.useState)("home");
  const [categoryFilter, setCategoryFilter] = (0, import_react2.useState)("all");
  const [showSetup, setShowSetup] = (0, import_react2.useState)(false);
  const [notice, setNotice] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [editor, setEditor] = (0, import_react2.useState)(null);
  const [saving, setSaving] = (0, import_react2.useState)(false);
  const [saveError, setSaveError] = (0, import_react2.useState)(null);
  const [editorNotice, setEditorNotice] = (0, import_react2.useState)(null);
  const [query, setQuery] = (0, import_react2.useState)("");
  const [includeArchive, setIncludeArchive] = (0, import_react2.useState)(false);
  const [results, setResults] = (0, import_react2.useState)(null);
  const [searching, setSearching] = (0, import_react2.useState)(false);
  const [newDocDir, setNewDocDir] = (0, import_react2.useState)("");
  const [newDocName, setNewDocName] = (0, import_react2.useState)("");
  const [showNewDoc, setShowNewDoc] = (0, import_react2.useState)(false);
  const [newProject, setNewProject] = (0, import_react2.useState)({ name: "", category: "", owner: "", goal: "", next: "" });
  const [showNewProject, setShowNewProject] = (0, import_react2.useState)(false);
  const [deliveryPick, setDeliveryPick] = (0, import_react2.useState)({});
  const [expanding, setExpanding] = (0, import_react2.useState)(false);
  const [reconfiguring, setReconfiguring] = (0, import_react2.useState)(false);
  const [changeLog, setChangeLog] = (0, import_react2.useState)([]);
  const [changeLogReset, setChangeLogReset] = (0, import_react2.useState)(false);
  const [changeLogState, setChangeLogState] = (0, import_react2.useState)("idle");
  const [syncError, setSyncError] = (0, import_react2.useState)(null);
  const [lastRefreshOkAt, setLastRefreshOkAt] = (0, import_react2.useState)(null);
  const [mobileDetail, setMobileDetail] = (0, import_react2.useState)(false);
  const [focusProjectId, setFocusProjectId] = (0, import_react2.useState)(null);
  const [intentTick, setIntentTick] = (0, import_react2.useState)(0);
  const [splitNotice, setSplitNotice] = (0, import_react2.useState)(() => takePendingSplitFeedback());
  const [splitAvailable, setSplitAvailable] = (0, import_react2.useState)(() => Boolean(sidebarRuntime.service));
  const metaRef = (0, import_react2.useRef)(null);
  const revRef = (0, import_react2.useRef)(-1);
  const keyRef = (0, import_react2.useRef)(null);
  const genRef = (0, import_react2.useRef)(0);
  const aliveRef = (0, import_react2.useRef)(true);
  const reloadingRef = (0, import_react2.useRef)(false);
  const reloadQueuedRef = (0, import_react2.useRef)(false);
  const opControllersRef = (0, import_react2.useRef)(/* @__PURE__ */ new Set());
  const editorRef = (0, import_react2.useRef)(null);
  const queryRef = (0, import_react2.useRef)(query);
  const includeArchiveRef = (0, import_react2.useRef)(includeArchive);
  const tabRef = (0, import_react2.useRef)(tab);
  const newProjectRef = (0, import_react2.useRef)(newProject);
  const tabStatesRef = (0, import_react2.useRef)({});
  const searchSeqRef = (0, import_react2.useRef)(0);
  const resultsRef = (0, import_react2.useRef)(null);
  const runSearchRef = (0, import_react2.useRef)(null);
  const openDocSeqRef = (0, import_react2.useRef)(0);
  const editorSyncSeqRef = (0, import_react2.useRef)(0);
  const savingRef = (0, import_react2.useRef)(false);
  const busyRef = (0, import_react2.useRef)(false);
  const logMapRef = (0, import_react2.useRef)(/* @__PURE__ */ new Map());
  editorRef.current = editor;
  queryRef.current = query;
  includeArchiveRef.current = includeArchive;
  resultsRef.current = results;
  tabRef.current = tab;
  newProjectRef.current = newProject;
  busyRef.current = busy;
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      genRef.current += 1;
      for (const ctrl of opControllersRef.current) {
        try {
          ctrl.abort();
        } catch {
        }
      }
      opControllersRef.current.clear();
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    const sync = () => setSplitAvailable(Boolean(sidebarRuntime.service));
    sync();
    sidebarRuntime.listeners.add(sync);
    return () => {
      sidebarRuntime.listeners.delete(sync);
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  (0, import_react2.useEffect)(() => {
    if (!editorNotice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setEditorNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [editorNotice]);
  const editorDirty = Boolean(editor?.dirty);
  (0, import_react2.useEffect)(() => {
    if (!editorDirty || typeof window === "undefined") return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editorDirty]);
  const resetForLibrarySwitch = (0, import_react2.useCallback)(() => {
    genRef.current += 1;
    for (const ctrl of opControllersRef.current) {
      try {
        ctrl.abort();
      } catch {
      }
    }
    opControllersRef.current.clear();
    revRef.current = -1;
    logMapRef.current = /* @__PURE__ */ new Map();
    searchSeqRef.current += 1;
    openDocSeqRef.current += 1;
    editorSyncSeqRef.current += 1;
    setTree([]);
    setProjects([]);
    setSkills([]);
    setEditor(null);
    setResults(null);
    setChangeLog([]);
    setChangeLogReset(false);
    setChangeLogState("idle");
    setCategoryFilter("all");
    setShowSetup(false);
    setError(null);
    setNotice(null);
    setSaveError(null);
    setEditorNotice(null);
    setSyncError(null);
    setReconfiguring(false);
    setShowNewDoc(false);
    setShowNewProject(false);
    setSearching(false);
    setBusy(false);
    setSaving(false);
    setExpanding(false);
    setDeliveryPick({});
    setQuery("");
    setIncludeArchive(false);
    setMobileDetail(false);
    setFocusProjectId(null);
    setNewDocDir("");
    setNewDocName("");
  }, []);
  const mergeChanges = (0, import_react2.useCallback)((incoming) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    const map = logMapRef.current;
    let added = false;
    for (const change of incoming) {
      if (!change || typeof change !== "object" || !change.type || !change.rel) continue;
      const key = `${change.revision ?? ""}|${change.type}|${change.rel}|${change.at ?? ""}`;
      if (!map.has(key)) {
        map.set(key, change);
        added = true;
      }
    }
    if (!added) return;
    const merged = Array.from(map.values()).sort(compareChanges).slice(0, 300);
    setChangeLog(merged);
  }, []);
  const fetchChangeHistory = (0, import_react2.useCallback)(async (gen) => {
    if (aliveRef.current && gen === genRef.current) {
      setChangeLogState((prev) => prev === "ready" ? prev : "loading");
    }
    try {
      const res = await api("/changes?since=0&wait=0&all=1", { timeoutMs: 15e3 });
      if (!aliveRef.current || gen !== genRef.current) return;
      const changes = Array.isArray(res?.changes) ? res.changes : [];
      if (changes.length > 0) mergeChanges(changes);
      const resetEmpty = Boolean(res?.reset) && changes.length === 0;
      setChangeLogReset(resetEmpty);
      setChangeLogState("ready");
      if (resetEmpty && logMapRef.current.size === 0) {
        const rev = typeof res?.revision === "number" ? res.revision : revRef.current;
        if (rev > 0) {
          try {
            const back = await api(`/changes?since=${Math.max(0, rev - 1)}&wait=0`, { timeoutMs: 15e3 });
            if (aliveRef.current && gen === genRef.current && Array.isArray(back?.changes)) mergeChanges(back.changes);
          } catch {
          }
        }
      }
    } catch {
      if (aliveRef.current && gen === genRef.current) setChangeLogState("error");
    }
  }, [mergeChanges]);
  const refreshEditorFromDisk = (0, import_react2.useCallback)(async (gen) => {
    const cur = editorRef.current;
    if (!cur || cur.loading || cur.dirty) return;
    if (cur.binary || cur.tooLarge || !cur.editable) return;
    const seq = ++editorSyncSeqRef.current;
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return;
      const now = editorRef.current;
      if (!now || now.rel !== cur.rel || now.dirty) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false,
        size: typeof doc.size === "number" ? doc.size : null,
        updatedAt: isoFromMtime(doc.mtimeMs)
      });
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return;
      if (errorStatus(e) === 404) {
        const now = editorRef.current;
        if (now && now.rel === cur.rel && !now.dirty) {
          setEditor(null);
          setEditorNotice("\u5F53\u524D\u6253\u5F00\u7684\u6587\u6863\u5DF2\u5728\u5916\u90E8\u5220\u9664\uFF0C\u5DF2\u5173\u95ED\u7F16\u8F91\u533A\u3002");
        }
      }
    }
  }, []);
  const doReload = (0, import_react2.useCallback)(async () => {
    const gen = genRef.current;
    let fetched;
    try {
      fetched = await Promise.all([
        api("/meta", { timeoutMs: 12e3 }),
        api("/tree", { timeoutMs: 15e3 }),
        api("/projects", { timeoutMs: 15e3 }),
        api("/skills", { timeoutMs: 15e3 })
      ]);
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return;
      if (isAbortError(e)) return;
      const msg = describeWorkbenchError(e);
      setSyncError(msg);
      if (metaRef.current === null) {
        setLoadError(msg);
        setLoading(false);
      } else setLoadError(msg);
      return;
    }
    if (!aliveRef.current || gen !== genRef.current) return;
    const [m, t, p, s] = fetched;
    const key = libKeyOf(m);
    if (keyRef.current !== null && key !== keyRef.current) {
      resetForLibrarySwitch();
      keyRef.current = key;
    } else {
      keyRef.current = key;
    }
    if (!aliveRef.current) return;
    const activeGen = genRef.current;
    metaRef.current = m;
    setMeta(m);
    setLoading(false);
    setLoadError(null);
    setSyncError(null);
    setLastRefreshOkAt((/* @__PURE__ */ new Date()).toISOString());
    if (m && m.configured && m.initialized) {
      setTree(Array.isArray(t?.children) ? t.children : []);
      setProjects(Array.isArray(p?.projects) ? p.projects : []);
      setSkills(Array.isArray(s?.skills) ? s.skills : []);
      revRef.current = typeof m.revision === "number" ? m.revision : 0;
      void fetchChangeHistory(activeGen);
      void refreshEditorFromDisk(activeGen);
      if (resultsRef.current !== null && queryRef.current.trim()) void runSearchRef.current?.();
    } else {
      revRef.current = -1;
      setTree([]);
      setProjects([]);
      setSkills([]);
    }
  }, [fetchChangeHistory, refreshEditorFromDisk, resetForLibrarySwitch]);
  const reloadAll = (0, import_react2.useCallback)(async function reloadAllFn(_reason) {
    if (!aliveRef.current) return;
    if (reloadingRef.current) {
      reloadQueuedRef.current = true;
      return;
    }
    reloadingRef.current = true;
    try {
      await doReload();
    } finally {
      reloadingRef.current = false;
      if (reloadQueuedRef.current && aliveRef.current) {
        reloadQueuedRef.current = false;
        void reloadAllFn("queued");
      } else {
        reloadQueuedRef.current = false;
      }
    }
  }, [doReload]);
  const mergeStatus = (0, import_react2.useCallback)((res) => {
    const prev = metaRef.current;
    if (!prev || !res || typeof res !== "object") return;
    const next = { ...prev };
    let changed = false;
    for (const k of ["lastScanAt", "lastChangeAt", "watcher", "missingRoot", "initialized"]) {
      if (res[k] !== void 0 && next[k] !== res[k]) {
        next[k] = res[k];
        changed = true;
      }
    }
    if (changed) {
      metaRef.current = next;
      setMeta(next);
    }
  }, []);
  const applyMeta = (0, import_react2.useCallback)((m) => {
    if (!aliveRef.current || !m || typeof m !== "object") return;
    const prev = metaRef.current;
    const nextKey = libKeyOf(m);
    const prevKey = keyRef.current;
    const switched = prevKey !== null && nextKey !== prevKey;
    const first = prevKey === null;
    if (switched) resetForLibrarySwitch();
    keyRef.current = nextKey;
    metaRef.current = m;
    let same = false;
    try {
      same = Boolean(prev) && JSON.stringify(prev) === JSON.stringify(m);
    } catch {
      same = false;
    }
    if (!same || switched) setMeta(m);
    setLoading(false);
    setLoadError(null);
    setSyncError(null);
    const usable = Boolean(m.configured && m.initialized);
    if (!usable) {
      const hadLibrary = Boolean(prev && prev.configured && prev.initialized);
      if (switched || first || hadLibrary) {
        if (hadLibrary) {
          genRef.current += 1;
          logMapRef.current = /* @__PURE__ */ new Map();
          setChangeLog([]);
          setChangeLogReset(false);
          setChangeLogState("idle");
          setCategoryFilter("all");
          setShowSetup(false);
        }
        revRef.current = -1;
        setTree([]);
        setProjects([]);
        setSkills([]);
        setEditor(null);
        setResults(null);
      }
      return;
    }
    if (switched || first || revRef.current !== m.revision) {
      void reloadAll(switched ? "switch" : first ? "init" : "revision");
    }
  }, [reloadAll, resetForLibrarySwitch]);
  (0, import_react2.useEffect)(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await api("/meta", { timeoutMs: 12e3 });
        if (!aliveRef.current || cancelled) return;
        applyMeta(m);
      } catch (e) {
        if (!aliveRef.current || cancelled) return;
        setLoadError(describeWorkbenchError(e));
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyMeta]);
  const ready = Boolean(meta && meta.configured && meta.initialized);
  const readyKey = ready && meta ? libKeyOf(meta) : "none";
  (0, import_react2.useEffect)(() => {
    if (!ready) return;
    let cancelled = false;
    let longController = null;
    let metaTimer = null;
    let sleepTimer = null;
    let waking = null;
    const isHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
    const sleep = (ms) => new Promise((resolve) => {
      waking = resolve;
      sleepTimer = setTimeout(() => {
        waking = null;
        sleepTimer = null;
        resolve();
      }, ms);
    });
    const wake = () => {
      if (waking) {
        const w = waking;
        waking = null;
        w();
      }
      if (sleepTimer) {
        clearTimeout(sleepTimer);
        sleepTimer = null;
      }
    };
    const longPoll = async () => {
      while (!cancelled && aliveRef.current) {
        if (isHidden()) {
          await sleep(2e3);
          continue;
        }
        const since = revRef.current >= 0 ? revRef.current : 0;
        const ctrl = new AbortController();
        longController = ctrl;
        const started = Date.now();
        try {
          const res = await api(`/changes?since=${encodeURIComponent(String(since))}&wait=${LONG_POLL_WAIT_MS}`, { signal: ctrl.signal, timeoutMs: LONG_POLL_TIMEOUT_MS });
          if (cancelled || !aliveRef.current) break;
          if (!res || typeof res !== "object") {
            await sleep(1800);
            continue;
          }
          if (Array.isArray(res.changes) && res.changes.length > 0) mergeChanges(res.changes);
          const respRev = typeof res.revision === "number" ? res.revision : since;
          if (res.reset === true || respRev !== since) {
            await reloadAll("changes");
          } else {
            mergeStatus(res);
          }
          if (Date.now() - started < 800) await sleep(1600);
        } catch (e) {
          if (cancelled || !aliveRef.current) break;
          if (isAbortError(e)) {
            await sleep(250);
            continue;
          }
          await sleep(2e3);
        } finally {
          if (longController === ctrl) longController = null;
        }
      }
    };
    const metaTick = async () => {
      if (cancelled || !aliveRef.current) return;
      try {
        const m = await api("/meta", { timeoutMs: 12e3 });
        if (cancelled || !aliveRef.current) return;
        applyMeta(m);
      } catch (e) {
        if (cancelled || !aliveRef.current) return;
        if (!isAbortError(e)) {
          const msg = describeWorkbenchError(e);
          setSyncError(msg);
          setLoadError(msg);
        }
      }
      if (!cancelled && aliveRef.current) {
        metaTimer = setTimeout(() => {
          void metaTick();
        }, isHidden() ? HIDDEN_POLL_MS : POLL_MS);
      }
    };
    const onVisibility = () => {
      if (cancelled) return;
      if (isHidden()) {
        wake();
        try {
          longController?.abort();
        } catch {
        }
      } else {
        wake();
        try {
          longController?.abort();
        } catch {
        }
        void reloadAll("visible");
      }
    };
    void longPoll();
    metaTimer = setTimeout(() => {
      void metaTick();
    }, POLL_MS);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      wake();
      if (metaTimer) clearTimeout(metaTimer);
      if (sleepTimer) clearTimeout(sleepTimer);
      try {
        longController?.abort();
      } catch {
      }
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, readyKey, reloadAll, applyMeta, mergeChanges, mergeStatus]);
  const openDoc = (0, import_react2.useCallback)(async (rel) => {
    if (!rel) return;
    const cur = editorRef.current;
    if (cur && cur.rel === rel && !cur.loading) {
      setTab("library");
      setMobileDetail(true);
      setError(null);
      return;
    }
    if (cur && cur.dirty && cur.rel !== rel) {
      if (typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u5207\u6362\u5230\u5176\u4ED6\u6587\u6863\u5C06\u4E22\u5931\u8349\u7A3F\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    }
    const gen = genRef.current;
    const seq = ++openDocSeqRef.current;
    setTab("library");
    setMobileDetail(true);
    setError(null);
    setNotice(null);
    setSaveError(null);
    setEditorNotice(null);
    setEditor({ rel, content: "", saved: "", hash: "", editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false, size: null, updatedAt: null });
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false,
        size: typeof doc.size === "number" ? doc.size : null,
        updatedAt: isoFromMtime(doc.mtimeMs)
      });
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      if (isAbortError(e)) return;
      setEditor(null);
      setError(describeWorkbenchError(e));
    }
  }, []);
  const reloadDoc = (0, import_react2.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur) return;
    const gen = genRef.current;
    const seq = ++openDocSeqRef.current;
    setSaveError(null);
    setError(null);
    try {
      const doc = await api("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      const binary = Boolean(doc.binary);
      const tooLarge = Boolean(doc.tooLarge);
      setEditor({
        rel: doc.rel ?? cur.rel,
        content: binary || tooLarge ? "" : doc.content ?? "",
        saved: binary || tooLarge ? "" : doc.content ?? "",
        hash: doc.hash ?? "",
        editable: Boolean(doc.editable) && !binary && !tooLarge,
        dirty: false,
        loading: false,
        binary,
        tooLarge,
        conflict: false,
        size: typeof doc.size === "number" ? doc.size : null,
        updatedAt: isoFromMtime(doc.mtimeMs)
      });
      setEditorNotice("\u5DF2\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\u3002");
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      if (isAbortError(e)) return;
      if (errorStatus(e) === 404 || errorCodeOf(e) === "DOCUMENT_NOT_FOUND") {
        setEditor(null);
        setError("\u6587\u6863\u5DF2\u4E0D\u5B58\u5728\uFF08\u53EF\u80FD\u5DF2\u88AB\u79FB\u52A8\u6216\u5220\u9664\uFF09\u3002");
      } else {
        setError(describeWorkbenchError(e));
      }
    }
  }, []);
  const handleOpFailure = (0, import_react2.useCallback)((e) => {
    if (isAbortError(e)) return;
    setError(describeWorkbenchError(e));
    if (errorStatus(e) === 423 || errorCodeOf(e) === "LIBRARY_LOCKED") void reloadAll("lock");
  }, [reloadAll]);
  const saveDoc = (0, import_react2.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur || !cur.dirty || savingRef.current) return;
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF09\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u3002");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    setEditorNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/save", { method: "POST", body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } });
      if (!aliveRef.current || gen !== genRef.current) return;
      const now = editorRef.current;
      if (!now || now.rel !== cur.rel) return;
      const stillSame = now.content === cur.content;
      setEditor({
        ...now,
        saved: cur.content,
        hash: res?.hash ?? now.hash,
        dirty: !stillSame,
        conflict: false,
        size: typeof res?.size === "number" ? res.size : now.size,
        updatedAt: isoFromMtime(res?.mtimeMs) ?? now.updatedAt
      });
      setEditorNotice("\u5DF2\u4FDD\u5B58\u3002\u76EE\u5F55\u3001\u641C\u7D22\u3001\u603B\u63A7\u53F0\u4E0E\u4F1A\u8BDD\u53F3\u680F\u5C06\u81EA\u52A8\u66F4\u65B0\u3002");
      setNotice("\u5DF2\u4FDD\u5B58\u3002\u76EE\u5F55\u3001\u641C\u7D22\u4E0E\u603B\u63A7\u53F0\u5DF2\u81EA\u52A8\u66F4\u65B0\u3002");
      const returnedRevision = typeof res?.revision === "number" ? res.revision : null;
      if (returnedRevision !== null) {
        revRef.current = Math.max(revRef.current, returnedRevision);
      }
      await reloadAll("write");
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current) return;
      if (isAbortError(e)) return;
      const code = errorCodeOf(e);
      const status = errorStatus(e);
      if (status === 409 || code === "HASH_CONFLICT" || code === "DOCUMENT_MISSING" || code === "CONFLICT") {
        const now = editorRef.current;
        if (now && now.rel === cur.rel) setEditor({ ...now, conflict: true });
        if (code === "DOCUMENT_MISSING") {
          setSaveError("\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A\u6587\u6863\u5DF2\u5728\u5916\u90E8\u88AB\u5220\u9664\u6216\u79FB\u52A8\u3002\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u8BF7\u91CD\u65B0\u8F7D\u5165\u6216\u53E6\u5B58\u4E3A\u65B0\u6587\u6863\u3002");
        } else {
          setSaveError("\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u672A\u8986\u76D6\u78C1\u76D8\u7248\u672C\u3002\u8BF7\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\u540E\u624B\u52A8\u5408\u5E76\u3002");
        }
      } else {
        setSaveError(describeWorkbenchError(e));
        if (status === 423 || code === "LIBRARY_LOCKED") void reloadAll("lock");
      }
    } finally {
      savingRef.current = false;
      if (aliveRef.current) setSaving(false);
    }
  }, [reloadAll]);
  const createDoc = (0, import_react2.useCallback)(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u65B0\u5EFA\u6587\u6863\u3002");
      return;
    }
    const name2 = newDocName.trim();
    if (!name2) {
      setError("\u8BF7\u586B\u5199\u65B0\u6587\u6863\u6587\u4EF6\u540D\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/create", { method: "POST", body: { dir: newDocDir, name: name2 } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setShowNewDoc(false);
      setNewDocName("");
      setNotice("\u5DF2\u521B\u5EFA\u6587\u6863\u3002");
      await reloadAll("create");
      if (res?.rel) await openDoc(res.rel);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [newDocDir, newDocName, reloadAll, openDoc, handleOpFailure]);
  const moveDoc = (0, import_react2.useCallback)(async (rel, toDir, newName) => {
    const cur = editorRef.current;
    if (cur && cur.dirty) {
      setError("\u8BF7\u5148\u4FDD\u5B58\u6216\u653E\u5F03\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u518D\u79FB\u52A8\u6587\u6863\u3002");
      return false;
    }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u79FB\u52A8\u6587\u6863\u3002");
      return false;
    }
    const dir = toDir.trim();
    const name2 = (newName ?? "").trim();
    if (!dir) {
      setError("\u8BF7\u9009\u62E9\u76EE\u6807\u76EE\u5F55\u3002");
      return false;
    }
    const finalName = name2 || rel.split("/").pop() || "";
    if (!finalName) {
      setError("\u8BF7\u586B\u5199\u65B0\u6587\u4EF6\u540D\u3002");
      return false;
    }
    const target = `${dir.replace(/\/+$/, "")}/${finalName}`;
    if (target === rel) {
      setError("\u76EE\u6807\u4F4D\u7F6E\u4E0E\u5F53\u524D\u4F4D\u7F6E\u76F8\u540C\u3002");
      return false;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/document/move", { method: "POST", body: { rel, toDir: dir, newName: finalName } });
      if (!aliveRef.current || gen !== genRef.current) return false;
      await reloadAll("move");
      if (res?.rel) await openDoc(res.rel);
      setNotice("\u5DF2\u79FB\u52A8\u6587\u6863\uFF0CID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002");
      return true;
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
      return false;
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, openDoc, handleOpFailure]);
  const deleteDoc = (0, import_react2.useCallback)(async (rel) => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u5220\u9664\u6587\u6863\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      await api("/document/delete", { method: "POST", body: { rel, confirm: true } });
      if (!aliveRef.current || gen !== genRef.current) return;
      openDocSeqRef.current += 1;
      setEditor(null);
      setSaveError(null);
      setEditorNotice(null);
      setMobileDetail(false);
      await reloadAll("delete");
      setNotice("\u6587\u6863\u5DF2\u79FB\u5165\u77E5\u8BC6\u5E93\u56DE\u6536\u7AD9\u3002");
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const createProject = (0, import_react2.useCallback)(async () => {
    const np = newProjectRef.current;
    const name2 = np.name.trim();
    if (!name2) {
      setError("\u8BF7\u586B\u5199\u9879\u76EE\u540D\u79F0\u3002");
      return;
    }
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u521B\u5EFA\u9879\u76EE\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/project/create", { method: "POST", body: { name: name2, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setNewProject({ name: "", category: "", owner: "", goal: "", next: "" });
      setShowNewProject(false);
      await reloadAll("project-create");
      setTab("projects");
      setMobileDetail(false);
      setNotice(`\u5DF2\u521B\u5EFA\u9879\u76EE\u300C${res?.project?.name ?? name2}\u300D\uFF0C\u5DF2\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u66F4\u65B0 00 \u9879\u76EE\u7D22\u5F15\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const setDelivery = (0, import_react2.useCallback)(async (projectId, rel) => {
    if (!projectId || !rel) return;
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u8BBE\u7F6E\u6700\u65B0\u4EA4\u4ED8\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      await api("/delivery/set", { method: "POST", body: { projectId, rel } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setDeliveryPick((prev) => {
        const next = { ...prev };
        delete next[projectId];
        return next;
      });
      await reloadAll("delivery-set");
      setNotice("\u5DF2\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8\uFF0C\u603B\u63A7\u53F0\u4E0E\u9879\u76EE\u7D22\u5F15\u540C\u6B65\u66F4\u65B0\u3002");
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll, handleOpFailure]);
  const runSearch = (0, import_react2.useCallback)(async (includeOverride, queryOverride) => {
    const q = (queryOverride ?? queryRef.current).trim();
    const include = includeOverride ?? includeArchiveRef.current;
    if (!q) {
      setResults(null);
      return;
    }
    const gen = genRef.current;
    const seq = ++searchSeqRef.current;
    setSearching(true);
    setError(null);
    try {
      const res = await api("/search", { method: "POST", body: { query: q, limit: 30, includeArchive: include } });
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return;
      setResults(Array.isArray(res?.results) ? res.results : []);
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== searchSeqRef.current) return;
      if (!isAbortError(e)) handleOpFailure(e);
    } finally {
      if (aliveRef.current && seq === searchSeqRef.current) setSearching(false);
    }
  }, [handleOpFailure]);
  runSearchRef.current = async () => {
    await runSearch();
  };
  const syncNow = (0, import_react2.useCallback)(async () => {
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setSyncError(null);
    const gen = genRef.current;
    try {
      const res = await api("/sync", { method: "POST", body: {}, timeoutMs: 3e4 });
      if (!aliveRef.current || gen !== genRef.current) return;
      await reloadAll("sync");
      const rev = res?.revision ?? metaRef.current?.revision;
      setNotice(`\u5DF2\u91CD\u65B0\u68C0\u67E5\u77E5\u8BC6\u5E93${typeof rev === "number" ? `\uFF08\u5F53\u524D\u4FEE\u8BA2 r${rev}\uFF09` : ""}\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) {
        const msg = describeWorkbenchError(e);
        setError(msg);
        setSyncError(msg);
        if (errorStatus(e) === 423 || errorCodeOf(e) === "LIBRARY_LOCKED") void reloadAll("lock");
      }
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [reloadAll]);
  const expandSubdirs = (0, import_react2.useCallback)(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u8865\u5145\u76EE\u5F55\u6A21\u677F\u3002");
      return;
    }
    if (expanding) return;
    if (typeof window !== "undefined" && !window.confirm("\u5C06\u4E3A 11 \u4E2A\u4E00\u7EA7\u76EE\u5F55\u8865\u5145\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\u3002\u53EA\u521B\u5EFA\u7F3A\u5C11\u7684\u76EE\u5F55\uFF0C\u4E0D\u4F1A\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setExpanding(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api("/bootstrap/confirm", { method: "POST", body: { includeTemplates: true }, timeoutMs: 3e4 });
      if (!aliveRef.current || gen !== genRef.current) return;
      await reloadAll("expand-templates");
      const created = Array.isArray(res?.created) ? res.created.length : 0;
      setNotice(`\u5DF2\u8865\u5145\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\uFF08\u65B0\u5EFA ${created} \u4E2A\u8DEF\u5F84\uFF09\u3002`);
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setExpanding(false);
    }
  }, [expanding, reloadAll, handleOpFailure]);
  const handleSetupDone = (0, import_react2.useCallback)(async (result) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0;
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0;
    setReconfiguring(false);
    setShowSetup(false);
    setTab("home");
    setCategoryFilter("all");
    await reloadAll("bootstrap");
    if (result && result.created === void 0) {
      setNotice("\u5DF2\u5207\u6362\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002");
    } else {
      setNotice(`\u521D\u59CB\u5316\u5B8C\u6210\uFF1A\u65B0\u5EFA ${created} \u4E2A\u8DEF\u5F84${conflicts ? `\uFF0C\u8DF3\u8FC7 ${conflicts} \u4E2A\u51B2\u7A81\u8DEF\u5F84` : ""}\u3002`);
    }
  }, [reloadAll]);
  const switchTab = (0, import_react2.useCallback)((next) => {
    if (next === tabRef.current) return true;
    if (next !== "library" && editorRef.current?.dirty) {
      if (typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\u3002\u5207\u6362\u9875\u7B7E\u540E\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u7F16\u8F91\u533A\uFF0C\u4F46\u4E0D\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002\u7EE7\u7EED\u5417\uFF1F")) return false;
    }
    if (next === "library") setMobileDetail(false);
    setTab(next);
    setError(null);
    return true;
  }, []);
  (0, import_react2.useEffect)(() => {
    const onIntent = () => setIntentTick((t) => t + 1);
    intentSubscribers.add(onIntent);
    onIntent();
    return () => {
      intentSubscribers.delete(onIntent);
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!meta || !meta.configured || !meta.initialized) return;
    const intent = pendingIntent;
    if (!intent) return;
    pendingIntent = null;
    setReconfiguring(false);
    setShowSetup(false);
    setCategoryFilter("all");
    if (intent.projectId) setFocusProjectId(intent.projectId);
    if (intent.tab) {
      setTab(intent.tab);
      setMobileDetail(false);
    }
    if (intent.docRel) {
      void openDoc(intent.docRel);
    } else if (intent.projectId) {
      setTab("projects");
      setMobileDetail(false);
    } else if (!intent.tab) {
      setTab("home");
      setMobileDetail(false);
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc]);
  (0, import_react2.useEffect)(() => {
    if (tab !== "projects" || !focusProjectId || typeof document === "undefined") return;
    const target = Array.from(document.querySelectorAll("[data-nkb-project-id]")).find((el) => el.getAttribute("data-nkb-project-id") === focusProjectId);
    if (!target) return;
    try {
      target.scrollIntoView({ block: "center" });
    } catch {
    }
    try {
      target.focus({ preventScroll: true });
    } catch {
    }
  }, [tab, focusProjectId, projects]);
  const allFiles = (0, import_react2.useMemo)(() => walkFiles(tree), [tree]);
  const allDirs = (0, import_react2.useMemo)(() => walkDirs(tree), [tree]);
  const allFileRels = (0, import_react2.useMemo)(() => new Set(allFiles.map((f) => String(f.rel))), [allFiles]);
  const homeDoc = (0, import_react2.useMemo)(() => allFiles.find((f) => f.rel === "00-\u603B\u63A7\u53F0/README.md") ?? allFiles.find((f) => f.rel.startsWith("00-\u603B\u63A7\u53F0/") && f.kind === "document") ?? null, [allFiles]);
  const projectOf = editor ? projects.find((p) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null;
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot);
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict);
  const emptyLibrary = Boolean(
    meta && meta.configured && meta.initialized && (typeof meta.docsCount === "number" && Number.isFinite(meta.docsCount) ? meta.docsCount === 0 : tree.length === 0)
  );
  const scanError = meta?.lastScanError || null;
  const overviewModel = (0, import_react2.useMemo)(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState]
  );
  const filteredTree = (0, import_react2.useMemo)(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter]);
  const visibleResults = (0, import_react2.useMemo)(() => {
    if (results === null) return null;
    if (categoryFilter === "all" || categoryFilter === "projects" || categoryFilter === "recent") return results;
    return results.filter((item) => knowledgeCategoryOfRel(item?.rel) === categoryFilter);
  }, [results, categoryFilter]);
  const panelState = loading && !meta ? "loading" : !meta ? "error" : !meta.configured ? "unconfigured" : !meta.initialized ? "uninitialized" : "ready";
  const tabDefs = [
    { id: "home", label: "\u603B\u63A7\u53F0" },
    { id: "library", label: "\u8D44\u6599\u5E93" },
    { id: "projects", label: "\u9879\u76EE" },
    { id: "skills", label: "\u6280\u80FD\u5E93" },
    { id: "recent", label: "\u6700\u8FD1\u66F4\u65B0" }
  ];
  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly;
  const panelRoot = () => typeof document === "undefined" ? null : document.querySelector("[data-workbench-knowledge-panel]");
  const clearLibrarySearch = () => {
    searchSeqRef.current += 1;
    setQuery("");
    setResults(null);
    setSearching(false);
  };
  const openEntry = (key) => {
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    setMobileDetail(false);
    setReconfiguring(false);
    if (key === "all" || key === "corpus" || key === "styles") {
      setCategoryFilter(key);
      setTab("library");
    } else if (key === "projects") {
      setCategoryFilter("all");
      setTab("projects");
    } else {
      setCategoryFilter("all");
      setTab("recent");
    }
  };
  const openAddMaterial = () => {
    if (readOnly || offline) return;
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    setCategoryFilter("all");
    setTab("library");
    setMobileDetail(false);
    setShowNewDoc(true);
  };
  const openSearchMaterial = () => {
    setError(null);
    setNotice(null);
    clearLibrarySearch();
    setCategoryFilter("all");
    setTab("library");
    setMobileDetail(false);
    setTimeout(() => {
      const root = panelRoot();
      const target = root?.querySelector("[data-nkb-search-input]");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
  };
  const openHome = () => {
    setError(null);
    setNotice(null);
    setCategoryFilter("all");
    setTab("home");
    setMobileDetail(false);
  };
  const openSkills = () => {
    setError(null);
    setNotice(null);
    setCategoryFilter("all");
    setTab("skills");
    setMobileDetail(false);
  };
  const closeSetupLanding = () => {
    setShowSetup(false);
    setTimeout(() => {
      const root = panelRoot();
      if (!root) return;
      const target = root.querySelector('[data-nkb-action="setup-root"]') ?? root.querySelector("[data-nkb-reconfigure]");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
  };
  const handleRootKeyDown = (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    const target = event.target;
    if (target && typeof target.closest === "function" && target.closest('.wb-menu, .wb-select__menu, [role="dialog"]')) return;
    if (showSetup) {
      event.preventDefault();
      closeSetupLanding();
      return;
    }
    if (panelState !== "ready") return;
    if (editorRef.current) {
      if (editorRef.current.dirty) return;
      event.preventDefault();
      setEditor(null);
      setSaveError(null);
      setEditorNotice(null);
      return;
    }
    if (tabRef.current !== "home") {
      event.preventDefault();
      switchTab("home");
    }
  };
  (0, import_react2.useEffect)(() => {
    if (!showSetup) return;
    const timer = setTimeout(() => {
      const root = panelRoot();
      if (!root) return;
      const target = root.querySelector("[data-nkb-root-input]") ?? root.querySelector("[data-nkb-setup-cancel]");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [showSetup]);
  const rootAttrs = {
    "data-workbench-knowledge-panel": "",
    "data-nkb-state": panelState,
    "data-nkb-offline": offline ? "true" : "false",
    "data-nkb-readonly": readOnly ? "true" : "false",
    "data-nkb-empty": emptyLibrary ? "true" : "false",
    "data-nkb-revision": meta && typeof meta.revision === "number" ? String(meta.revision) : "",
    "data-nkb-reconfiguring": reconfiguring ? "true" : "false",
    "data-nkb-screen": panelState === "ready" ? "workspace" : panelState,
    "data-nkb-category": categoryFilter,
    onKeyDown: handleRootKeyDown
  };
  const watcherLabel = meta?.missingRoot ? "\u6839\u76EE\u5F55\u79BB\u7EBF" : meta?.watcher === "fs.watch" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u6587\u4EF6\u76D1\u542C" : meta?.watcher === "poll" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u8F6E\u8BE2" : "\u81EA\u52A8\u540C\u6B65\u5DF2\u505C\u6B62";
  const watcherTone = meta?.missingRoot ? "nkb-status--warn" : meta?.watcher && meta.watcher !== "off" ? "nkb-status--ok" : "nkb-status--warn";
  const showTabs = panelState === "ready" && !showSetup && !reconfiguring;
  const headerTabs = tabDefs.map((t) => ({
    key: t.id,
    label: t.label,
    data: {
      "data-nkb-tab": t.id,
      id: `nkb-tab-${t.id}`,
      "aria-controls": `nkb-panel-${t.id}`
    }
  }));
  const headerActions = panelState === "ready" && !showSetup && !reconfiguring ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `nkb-status nkb-status--header ${watcherTone}`.trim(), "data-nkb-watcher": meta.watcher || "off", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status__text", children: watcherLabel }) }),
    readOnly ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone: "warn", children: "\u53EA\u8BFB\u6A21\u5F0F" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Button,
      {
        variant: "outline",
        className: "nkb-sync-btn",
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
        onClick: () => void syncNow(),
        disabled: busy,
        "aria-label": "\u7ACB\u5373\u540C\u6B65\u77E5\u8BC6\u5E93",
        "data-nkb-sync": "",
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-sync-btn__label", children: busy ? "\u540C\u6B65\u4E2D\u2026" : "\u7ACB\u5373\u540C\u6B65" })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Button,
      {
        variant: "primary",
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }),
        onClick: openAddMaterial,
        disabled: readOnly || offline,
        "data-nkb-action": "add-material",
        children: "\u6DFB\u52A0\u8D44\u6599"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      IconButton,
      {
        label: "\u6570\u636E\u6839\u4E0E\u8BBE\u7F6E",
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSettingsOutlineRegular, { size: 18 }),
        onClick: () => {
          if (editorRef.current?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u5C06\u79BB\u5F00\u5F53\u524D\u6587\u6863\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
          setReconfiguring(true);
          setNotice(null);
          setError(null);
        },
        disabled: !reconfigureAllowed,
        ...reconfigureAllowed ? { "data-nkb-reconfigure": "" } : { "data-nkb-reconfigure": "", "data-nkb-reconfigure-locked": "" }
      }
    )
  ] }) : null;
  const pageHeader = /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    PageHeader,
    {
      title: "\u77E5\u8BC6\u5E93",
      tabs: showTabs ? headerTabs : void 0,
      activeTab: tab,
      onTabChange: (next) => {
        if (switchTab(next)) {
          setShowSetup(false);
          setReconfiguring(false);
          setMobileDetail(false);
        }
      },
      tabsLabel: "\u77E5\u8BC6\u5E93\u5BFC\u822A",
      actions: headerActions
    }
  );
  const banners = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-banners", children: [
    loadError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Banner,
      {
        tone: "error",
        role: "alert",
        "data-nkb-banner": "load-error",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => void reloadAll("retry"), "data-nkb-retry": "", children: "\u91CD\u8BD5" }),
        children: loadError
      }
    ) : null,
    offline ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "warn", role: "status", "data-nkb-banner": "offline", children: [
      "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u6682\u65F6\u79BB\u7EBF\uFF08",
      meta.root,
      "\uFF09\u3002\u672C\u5730\u89C6\u56FE\u4FDD\u7559\u3001\u4E0D\u4F1A\u5220\u9664\u4EFB\u4F55\u8D44\u6599\uFF1B\u6062\u590D\u540E\u4F1A\u81EA\u52A8\u8865\u9F50\u7D22\u5F15\u3002"
    ] }) : null,
    readOnly ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "warn", role: "status", "data-nkb-banner": "readonly", children: [
      "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53E6\u4E00\u4E2A\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55",
      meta?.lockConflict?.pid ? `\uFF08PID ${meta.lockConflict.pid}\uFF09` : "",
      "\uFF0C\u4FDD\u5B58 / \u65B0\u5EFA / \u79FB\u52A8 / \u5220\u9664 / \u9879\u76EE\u521B\u5EFA / \u4EA4\u4ED8\u8BBE\u7F6E / \u4F1A\u8BDD\u7ED1\u5B9A\u4FEE\u6539\u5DF2\u505C\u7528\u3002"
    ] }) : null,
    scanError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "warn", role: "status", "data-nkb-banner": "scan-error", children: [
      "\u81EA\u52A8\u626B\u63CF\u5931\u8D25\uFF1A",
      scanError,
      "\u3002\u53EF\u5230\u300C\u6700\u8FD1\u66F4\u65B0\u300D\u67E5\u770B\u5E76\u91CD\u8BD5\u3002"
    ] }) : null,
    error && !showNewProject ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Banner,
      {
        tone: "error",
        role: "alert",
        "data-nkb-banner": "error",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => setError(null), "aria-label": "\u5173\u95ED\u9519\u8BEF\u63D0\u793A", "data-nkb-dismiss-error": "", children: "\u5173\u95ED" }),
        children: error
      }
    ) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "ok", role: "status", "aria-live": "polite", "data-nkb-banner": "notice", children: notice }) : null,
    splitNotice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Banner,
      {
        tone: "warn",
        role: "status",
        "data-nkb-banner": "split",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => setSplitNotice(null), "data-nkb-dismiss-split": "", children: "\u5173\u95ED" }),
        children: splitNotice
      }
    ) : null
  ] });
  const shellClass = "nkb-root";
  const renderHome = () => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      KnowledgeOverview,
      {
        model: overviewModel,
        banner: null,
        empty: emptyLibrary,
        readOnly,
        offline,
        onAddMaterial: openAddMaterial,
        onSearch: openSearchMaterial,
        onOpenEntry: openEntry,
        onOpenHome: openHome,
        onOpenSkills: openSkills
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-panel nkb-home-section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-panel__head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "wb-section-title", children: "\u603B\u63A7\u53F0\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--ok", children: "\u6570\u636E\u6765\u81EA\u672C\u5730\u7D22\u5F15" })
      ] }),
      homeDoc ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-home-doc", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-mono nkb-home-doc__path", title: homeDoc.rel, children: homeDoc.rel }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => void openDoc(homeDoc.rel), "data-nkb-open-home-doc": "", children: "\u6253\u5F00\u603B\u63A7\u53F0\u8BF4\u660E" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-home-doc", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-muted", children: "\u8FD8\u6CA1\u6709\u603B\u63A7\u53F0\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Button,
          {
            variant: "primary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }),
            disabled: readOnly || busy,
            "data-nkb-create-home": "",
            onClick: async () => {
              if (readOnly) return;
              setError(null);
              try {
                const content = ["---", "title: \u603B\u63A7\u53F0", "---", "", "# \u603B\u63A7\u53F0", "", "## \u76EE\u6807", "", "\u5F85\u8865\u5145", "", "## \u8D1F\u8D23\u4EBA", "", "\u5F85\u8865\u5145", "", "## \u4E0B\u4E00\u6B65", "", "\u5F85\u8865\u5145", ""].join("\n");
                const res = await api("/document/create", { method: "POST", body: { dir: "00-\u603B\u63A7\u53F0", name: "README.md", content } });
                await reloadAll("create-home");
                if (res?.rel) await openDoc(res.rel);
              } catch (e) {
                handleOpFailure(e);
              }
            },
            children: "\u521B\u5EFA\u603B\u63A7\u53F0\u8BF4\u660E"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nkb-panel__note", children: [
        "\u6700\u8FD1\u540C\u6B65\uFF1A",
        formatTime(meta.lastScanAt),
        " \xB7 ",
        meta.lastChangeAt ? `\u6700\u8FD1\u53D8\u66F4 ${formatTime(meta.lastChangeAt)}` : "\u6682\u65E0\u5916\u90E8\u53D8\u66F4",
        " \xB7 \u672C\u5730\u81EA\u52A8\u5237\u65B0\uFF08\u957F\u8F6E\u8BE2 + 2.5 \u79D2\u515C\u5E95\uFF09"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-home-projects", "data-nkb-home-projects": "", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-section-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "wb-section-title", children: "\u9879\u76EE\u76EE\u6807\u4E0E\u6700\u65B0\u4EA4\u4ED8" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => switchTab("projects"), "data-nkb-go-projects": "", children: "\u7BA1\u7406\u9879\u76EE" })
      ] }),
      projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-panel", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u8FD8\u6CA1\u6709\u9879\u76EE", hint: "\u5230\u300C\u9879\u76EE\u300D\u91CC\u7528\u6A21\u677F\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE\uFF0C\u4F1A\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u3002" }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-grid nkb-grid--two", children: projects.map((p) => {
        const drafts = Array.isArray(p.drafts) ? p.drafts : [];
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "nkb-card nkb-project-card", "data-nkb-project-card": p.id, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-card__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-card__title", children: p.name }),
            p.category ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { children: p.category }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nkb-fields", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "goal", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u76EE\u6807" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.goal || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "owner", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u8D1F\u8D23\u4EBA" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.owner || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "next", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u4E0B\u4E00\u6B65" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.next || "\u5F85\u8865\u5145" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "delivery", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6700\u65B0\u4EA4\u4ED8" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.delivery && p.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Button,
                {
                  variant: "outline",
                  size: "sm",
                  icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconLayersOutlineRegular, { size: 14 }),
                  onClick: () => void openDoc(p.delivery.rel),
                  "data-nkb-open-delivery": p.delivery.rel,
                  "aria-label": `\u6253\u5F00 ${p.name} \u7684\u6700\u65B0\u4EA4\u4ED8 ${p.delivery.name || p.delivery.rel}`,
                  children: p.delivery.name || p.delivery.rel.split("/").pop()
                }
              ) : p.delivery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-missing": "", children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-delivery-none", "data-nkb-delivery-none": "", children: "\u5C1A\u672A\u6307\u5B9A" }) })
            ] })
          ] }),
          drafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-drafts", "data-nkb-drafts": p.id, role: "note", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-drafts__title", children: [
              "\u6709\u65B0\u6587\u4EF6 ",
              drafts.length,
              " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u66FF\u6362\u6B63\u5F0F\u4EA4\u4ED8\uFF09"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-row", children: drafts.slice(0, 10).map((d) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-draft-link", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: d.name || String(d.rel).split("/").pop() }, d.rel)) })
          ] }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => void openDoc(`${p.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`), "data-nkb-open-project-doc": p.id, children: "\u6253\u5F00\u9879\u76EE\u8BF4\u660E" }) })
        ] }, p.id);
      }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-home-boards", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-section-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "wb-section-title", children: "11 \u5927\u77E5\u8BC6\u677F\u5757" }),
        !readOnly ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => void expandSubdirs(), disabled: expanding || busy, "data-nkb-expand-templates": "", children: expanding ? "\u8865\u5145\u4E2D\u2026" : "\u8865\u5145\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-board-grid", children: (meta.template ?? []).map((d) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        Pressable,
        {
          className: "nkb-board",
          onClick: () => {
            setNewDocDir(d.name);
            setTab("library");
            setMobileDetail(false);
            setShowNewDoc(true);
          },
          "data-nkb-board": d.name,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-board__name", children: d.name }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-board__desc", children: d.desc })
          ]
        },
        d.name
      )) })
    ] })
  ] });
  const newDocDirOptions = (() => {
    const options = [{ value: "", label: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55" }, ...allDirs.map((d) => ({ value: String(d.rel), label: String(d.rel) }))];
    if (newDocDir && !allDirs.some((d) => d.rel === newDocDir)) options.push({ value: newDocDir, label: newDocDir });
    return options;
  })();
  const renderLibrary = () => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: `nkb-library nkb-tabpanel--fill ${mobileDetail ? "nkb-library--detail" : ""}`.trim(), "data-nkb-view": mobileDetail ? "detail" : "list", children: [
      categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-category-bar", "data-nkb-category-bar": categoryFilter, role: "status", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-category-bar__text", children: [
          "\u6B63\u5728\u67E5\u770B\u300C",
          knowledgeCategoryLabel(categoryFilter),
          "\u300D\uFF1A\u6309\u77E5\u8BC6\u5E93\u4E00\u7EA7\u76EE\u5F55\u5F52\u7C7B",
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-category-bar__hint", children: "\uFF0C\u672A\u5339\u914D\u6B64\u5206\u7C7B\u7684\u8D44\u6599\u4FDD\u7559\u5728\u5168\u90E8\u8D44\u6599" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category": "", children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-library__split", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("aside", { className: "nkb-panel nkb-library__side", "aria-label": "\u77E5\u8BC6\u5E93\u76EE\u5F55", "data-nkb-tree": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-library__sidehead", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              SearchField,
              {
                value: query,
                onChange: (value) => setQuery(value),
                onSubmit: () => void runSearch(),
                placeholder: "\u641C\u7D22\u6587\u6863\u6216\u6587\u4EF6\u5939",
                ariaLabel: "\u641C\u7D22\u77E5\u8BC6\u5E93",
                size: "sm",
                fullWidth: true,
                inputData: { "data-nkb-search-input": "" }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              IconButton,
              {
                label: showNewDoc ? "\u5173\u95ED\u65B0\u5EFA\u6587\u6863" : "\u65B0\u5EFA\u6587\u6863",
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 16 }),
                variant: "outline",
                size: "sm",
                onClick: () => setShowNewDoc((v) => !v),
                disabled: readOnly,
                "aria-expanded": showNewDoc,
                "data-nkb-toggle-new-doc": ""
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-library__tools", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Button,
              {
                variant: "outline",
                size: "sm",
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSearchOutlineRegular, { size: 14 }),
                onClick: () => void runSearch(),
                disabled: searching || !query.trim(),
                "data-nkb-search-btn": "",
                children: searching ? "\u641C\u7D22\u4E2D\u2026" : "\u641C\u7D22"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-check", "data-nkb-search-include-archive": "", "data-nkb-include-archive": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              import_dsh_client_ui_primitives3.Checkbox,
              {
                checked: includeArchive,
                onChange: (next) => {
                  setIncludeArchive(next);
                  if (queryRef.current.trim() && results !== null) void runSearch(next);
                },
                label: "\u5305\u542B\u5F52\u6863"
              }
            ) }),
            results !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => clearLibrarySearch(), "data-nkb-search-clear": "", children: "\u6E05\u9664" }) : null
          ] }),
          includeArchive ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-search__hint", "data-nkb-archive-hint": "", children: "\u5DF2\u663E\u5F0F\u5305\u542B\u300C10-\u5386\u53F2\u5F52\u6863\u300D\uFF1B\u65E5\u5E38\u68C0\u7D22\u9ED8\u8BA4\u4E0D\u547D\u4E2D\u5F52\u6863\u8D44\u6599\u3002" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-library__tree", children: results !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-search-results", "data-nkb-search-results": "", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-library__resultshead", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
              "\u641C\u7D22\u7ED3\u679C \xB7 ",
              (visibleResults ?? results).length,
              categoryFilter !== "all" ? `\uFF08\u5F53\u524D\u5206\u7C7B\uFF1A${knowledgeCategoryLabel(categoryFilter)}\uFF09` : "",
              includeArchive ? "\uFF08\u542B\u5386\u53F2\u5F52\u6863\uFF09" : ""
            ] }) }),
            (visibleResults ?? results).length === 0 ? categoryFilter !== "all" && results.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-category-search-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              EmptyState,
              {
                compact: true,
                title: `\u300C${knowledgeCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u5185\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863`,
                hint: `\u5176\u4ED6\u5206\u7C7B\u6709 ${results.length} \u6761\u7ED3\u679C\u3002`,
                action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-search-all-categories": "", children: "\u5728\u5168\u90E8\u8D44\u6599\u4E2D\u67E5\u770B" })
              }
            ) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863", hint: "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u8C03\u6574\u300C\u5305\u542B\u5F52\u6863\u300D\u540E\u518D\u8BD5\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-results", children: (visibleResults ?? results).map((r) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Pressable, { className: "nkb-result", onClick: () => void openDoc(r.rel), "data-nkb-search-result": r.rel, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-result__title", children: [
                r.title,
                " ",
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-result__rel", children: r.rel })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-result__excerpt", children: r.excerpt })
            ] }, r.rel)) })
          ] }) : filteredTree.length === 0 ? tree.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u77E5\u8BC6\u5E93\u4E3A\u7A7A", hint: "\u53EF\u65B0\u5EFA\u6587\u6863\u6216\u5230\u672C\u5730\u653E\u5165\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-category-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            EmptyState,
            {
              compact: true,
              title: `\u300C${knowledgeCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u4E0B\u6682\u65E0\u8D44\u6599`,
              action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category-empty": "", children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" })
            }
          ) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-tree", role: "tree", "aria-label": "\u76EE\u5F55\u6811", children: filteredTree.map((node) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            TreeBranch,
            {
              node,
              depth: 0,
              currentRel: editor?.rel ?? null,
              onOpenFile: (rel) => void openDoc(rel)
            },
            node.rel || node.name
          )) }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("section", { className: "nkb-panel nkb-library__main", "data-nkb-detail": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          EditorPane,
          {
            editor,
            saving,
            busy,
            readOnly,
            saveError,
            notice: editorNotice,
            projectOf,
            allDirs,
            knownFiles: allFileRels,
            openInSidebar: splitAvailable ? openInSidebar : void 0,
            onOpenFile: (rel) => {
              void openDoc(rel);
            },
            onChange: (value) => setEditor((cur) => cur ? { ...cur, content: value, dirty: value !== cur.saved } : cur),
            onSave: () => void saveDoc(),
            onReload: () => void reloadDoc(),
            onDiscard: () => {
              const cur = editorRef.current;
              if (!cur) return;
              if (cur.dirty && typeof window !== "undefined" && !window.confirm("\u653E\u5F03\u672A\u4FDD\u5B58\u7684\u66F4\u6539\u5E76\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\uFF1F")) return;
              void reloadDoc();
            },
            onDelete: () => {
              if (editor) void deleteDoc(editor.rel);
            },
            onMove: (toDir, newName) => editor ? moveDoc(editor.rel, toDir, newName) : Promise.resolve(false),
            onSetDelivery: projectOf ? () => {
              if (editor) void setDelivery(projectOf.id, editor.rel);
            } : void 0,
            onBack: () => setMobileDetail(false)
          }
        ) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Dialog,
      {
        open: showNewDoc && !readOnly,
        onClose: () => {
          if (!busy) setShowNewDoc(false);
        },
        title: "\u65B0\u5EFA\u6587\u6863",
        description: "\u5728\u77E5\u8BC6\u5E93\u5185\u65B0\u5EFA\u4E00\u4EFD Markdown \u6587\u6863\uFF0C\u521B\u5EFA\u540E\u7ACB\u5373\u6253\u5F00\u3002",
        size: "md",
        footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", onClick: () => setShowNewDoc(false), disabled: busy, "data-nkb-new-doc-cancel": "", children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Button,
            {
              variant: "primary",
              onClick: () => void createDoc(),
              disabled: busy || !newDocName.trim(),
              loading: busy,
              icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }),
              "data-nkb-new-doc-create": "",
              children: "\u521B\u5EFA\u5E76\u6253\u5F00"
            }
          )
        ] }),
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-new-doc": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Select,
            {
              variant: "field",
              label: "\u4F4D\u7F6E",
              ariaLabel: "\u65B0\u6587\u6863\u4F4D\u7F6E",
              value: newDocDir,
              onChange: setNewDocDir,
              options: newDocDirOptions,
              triggerData: { "data-nkb-new-doc-dir": "" },
              disabled: busy
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Input,
            {
              label: "\u6587\u4EF6\u540D",
              placeholder: "\u6587\u4EF6\u540D\uFF0C\u4F8B\u5982 \u90E8\u7F72\u51B3\u7B56.md",
              "aria-label": "\u65B0\u6587\u6863\u6587\u4EF6\u540D",
              "data-nkb-new-doc-name": "",
              value: newDocName,
              onChange: (e) => setNewDocName(e.target.value),
              onKeyDown: (e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void createDoc();
                }
              },
              disabled: busy,
              autoComplete: "off",
              spellCheck: false
            }
          )
        ] })
      }
    )
  ] });
  const renderProjects = () => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-projects-wrap", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-tab-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-tab-head__copy", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "nkb-tab-title", children: "\u4E1A\u52A1\u9879\u76EE" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-tab-lead", children: "\u9879\u76EE\u4F1A\u521B\u5EFA\u5728 04-\u4E1A\u52A1\u9879\u76EE \u4E0B\uFF0C\u540C\u6B65\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\uFF0C\u5E76\u5728 00-\u603B\u63A7\u53F0/05-\u9879\u76EE\u7BA1\u7406/\u9879\u76EE\u7D22\u5F15.md \u767B\u8BB0\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        Button,
        {
          variant: "primary",
          icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }),
          onClick: () => {
            setError(null);
            setShowNewProject(true);
          },
          disabled: readOnly,
          "data-nkb-project-new": "",
          children: "\u65B0\u5EFA\u9879\u76EE"
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-projects", "data-nkb-projects": "", children: projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-panel", "data-nkb-projects-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      EmptyState,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconFolderOpenRegular, { size: 18 }),
        title: "\u8FD8\u6CA1\u6709\u4E1A\u52A1\u9879\u76EE",
        hint: "\u7528\u6A21\u677F\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE\uFF0C\u4F1A\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u767B\u8BB0\u9879\u76EE\u7D22\u5F15\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "primary", size: "sm", icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }), onClick: () => {
          setError(null);
          setShowNewProject(true);
        }, disabled: readOnly, "data-nkb-projects-empty-create": "", children: "\u65B0\u5EFA\u9879\u76EE" })
      }
    ) }) : projects.map((p) => {
      const projectDocs = allFiles.filter((f) => f.rel.startsWith(`${p.rel}/`) && f.kind === "document");
      const picked = deliveryPick[p.id] ?? "";
      const drafts = Array.isArray(p.drafts) ? p.drafts : [];
      const isTarget = focusProjectId === p.id;
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "section",
        {
          className: `nkb-panel nkb-project ${isTarget ? "nkb-panel--target" : ""}`.trim(),
          "data-nkb-project-id": p.id,
          "data-nkb-target": isTarget ? "true" : void 0,
          tabIndex: -1,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-project__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-project__heading", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "nkb-project__name", children: p.name }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-project__meta", children: [
                  p.category ? `${p.category} \xB7 ` : "",
                  p.rel
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => void openDoc(`${p.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`), "data-nkb-edit-project-doc": p.id, children: "\u7F16\u8F91\u9879\u76EE\u8BF4\u660E" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nkb-fields", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "goal", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u76EE\u6807" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.goal || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "owner", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u8D1F\u8D23\u4EBA" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.owner || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", "data-nkb-field": "next", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u4E0B\u4E00\u6B65" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: p.next || "\u5F85\u8865\u5145" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-project__delivery", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-delivery-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-field-label", children: "\u6700\u65B0\u4EA4\u4ED8" }),
                p.delivery && p.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    variant: "outline",
                    size: "sm",
                    icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconLayersOutlineRegular, { size: 14 }),
                    onClick: () => void openDoc(p.delivery.rel),
                    "data-nkb-project-delivery": p.id,
                    "data-nkb-open-delivery": p.delivery.rel,
                    children: p.delivery.name || p.delivery.rel.split("/").pop()
                  }
                ) : p.delivery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-missing": "", children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-none": "", children: "\u672A\u6307\u5B9A" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-delivery-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Select,
                  {
                    ariaLabel: `\u4E3A ${p.name} \u9009\u62E9\u4EA4\u4ED8\u6587\u4EF6`,
                    value: picked,
                    onChange: (value) => setDeliveryPick({ ...deliveryPick, [p.id]: value }),
                    options: projectDocs.map((d) => ({ value: String(d.rel), label: String(d.rel).slice(p.rel.length + 1) })),
                    placeholder: projectDocs.length === 0 ? "\u9879\u76EE\u5185\u6682\u65E0\u53EF\u9009\u6587\u6863" : "\u9009\u62E9\u9879\u76EE\u5185\u6587\u4EF6\u2026",
                    triggerData: { "data-nkb-delivery-select": p.id },
                    disabled: readOnly || projectDocs.length === 0,
                    size: "sm"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Button,
                  {
                    variant: "outline",
                    size: "sm",
                    disabled: busy || readOnly || !picked,
                    onClick: () => void setDelivery(p.id, picked),
                    "data-nkb-set-delivery": p.id,
                    children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8"
                  }
                )
              ] }),
              drafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-drafts", "data-nkb-drafts": p.id, role: "note", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-drafts__title", children: [
                  "\u65B0\u6587\u4EF6 ",
                  drafts.length,
                  " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u81EA\u52A8\u66FF\u6362\u6700\u65B0\u4EA4\u4ED8\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-row", children: drafts.slice(0, 10).map((d) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Pressable, { className: "wb-link nkb-draft-link", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
                  d.name || String(d.rel).split("/").pop(),
                  " \xB7 ",
                  formatTime(d.updatedAt)
                ] }, d.rel)) })
              ] }) : null
            ] })
          ]
        },
        p.id
      );
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Dialog,
      {
        open: showNewProject && !readOnly,
        onClose: () => {
          if (!busy) setShowNewProject(false);
        },
        title: "\u65B0\u5EFA\u9879\u76EE",
        description: "\u521B\u5EFA\u5728 04-\u4E1A\u52A1\u9879\u76EE \u4E0B\uFF0C\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u767B\u8BB0\u5230\u9879\u76EE\u7D22\u5F15\u3002",
        size: "lg",
        footer: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", onClick: () => setShowNewProject(false), disabled: busy, "data-nkb-project-cancel": "", children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Button,
            {
              variant: "primary",
              onClick: () => void createProject(),
              disabled: busy || readOnly || !newProject.name.trim(),
              loading: busy,
              icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 15 }),
              "data-nkb-project-create": "",
              children: "\u521B\u5EFA\u9879\u76EE\uFF088 \u4E2A\u5B50\u76EE\u5F55\uFF09"
            }
          )
        ] }),
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-new-project": "", children: [
          error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", "data-nkb-project-error": "", children: error }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Input,
            {
              label: "\u9879\u76EE\u540D\u79F0\uFF08\u5FC5\u586B\uFF09",
              placeholder: "\u9879\u76EE\u540D\u79F0",
              "aria-label": "\u9879\u76EE\u540D\u79F0",
              "data-nkb-project-name": "",
              value: newProject.name,
              onChange: (e) => setNewProject({ ...newProject, name: e.target.value }),
              disabled: readOnly,
              autoComplete: "off"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-form-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Input,
              {
                label: "\u4E1A\u52A1\u5206\u7C7B",
                placeholder: "\u4E1A\u52A1\u5206\u7C7B\uFF0C\u4F8B\u5982 06-\u6280\u672F\u4E0E\u7814\u53D1\uFF08\u53EF\u7A7A\uFF09",
                "aria-label": "\u4E1A\u52A1\u5206\u7C7B",
                "data-nkb-project-category": "",
                value: newProject.category,
                onChange: (e) => setNewProject({ ...newProject, category: e.target.value }),
                disabled: readOnly,
                autoComplete: "off"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              Input,
              {
                label: "\u8D1F\u8D23\u4EBA",
                placeholder: "\u8D1F\u8D23\u4EBA\uFF08\u53EF\u7A7A\uFF09",
                "aria-label": "\u8D1F\u8D23\u4EBA",
                "data-nkb-project-owner": "",
                value: newProject.owner,
                onChange: (e) => setNewProject({ ...newProject, owner: e.target.value }),
                disabled: readOnly,
                autoComplete: "off"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Input,
            {
              label: "\u76EE\u6807",
              placeholder: "\u76EE\u6807\uFF08\u53EF\u7A7A\uFF09",
              "aria-label": "\u9879\u76EE\u76EE\u6807",
              "data-nkb-project-goal": "",
              value: newProject.goal,
              onChange: (e) => setNewProject({ ...newProject, goal: e.target.value }),
              disabled: readOnly,
              autoComplete: "off"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Input,
            {
              label: "\u4E0B\u4E00\u6B65",
              placeholder: "\u4E0B\u4E00\u6B65\uFF08\u53EF\u7A7A\uFF09",
              "aria-label": "\u4E0B\u4E00\u6B65",
              "data-nkb-project-next": "",
              value: newProject.next,
              onChange: (e) => setNewProject({ ...newProject, next: e.target.value }),
              disabled: readOnly,
              autoComplete: "off"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { className: "nkb-details", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("summary", { children: "\u67E5\u770B 8 \u4E2A\u9879\u76EE\u5B50\u76EE\u5F55" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nkb-plain-list", children: (meta.projectSubdirs ?? []).map((name2) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("li", { children: name2 }, name2)) })
          ] })
        ] })
      }
    )
  ] });
  const renderSkills = () => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-skills-notice": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "info", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u672C\u5730 Skill \u8D44\u4EA7\u5E93" }),
      " \xB7 \u653E\u5728 ",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-mono", children: "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/<\u6280\u80FD\u540D>/SKILL.md" }),
      " \u7684\u6280\u80FD\u76EE\u5F55\u4F1A\u88AB\u81EA\u52A8\u8BC6\u522B\u4E0E\u7248\u672C\u8FFD\u8E2A\u3002 \u8FD9\u91CC\u53EA\u505A\u6536\u5F55\u3001\u7248\u672C\u8BC6\u522B\u4E0E\u53D8\u66F4\u8BB0\u5F55\uFF0C",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u7EDD\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u8054\u7F51\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\u3001\u4E0D\u6CE8\u5165\u6307\u4EE4" }),
      "\uFF1B\u5BBF\u4E3B\u751F\u6548\u7248\u672C\u672A\u77E5\u3002"
    ] }) }),
    skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-panel", "data-nkb-skills-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      EmptyState,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSkillOutlineRegular, { size: 18 }),
        title: "\u8FD8\u6CA1\u6709\u6536\u5F55 Skill",
        hint: "\u5728\u672C\u5730\u8FDB\u5165 08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/\uFF0C\u65B0\u5EFA\u4E00\u4E2A\u6280\u80FD\u76EE\u5F55\u5E76\u653E\u5165\u5E26 name\u3001description \u7684 SKILL.md\uFF0C\u6216\u76F4\u63A5\u590D\u5236\u6280\u80FD\u6587\u4EF6\u5939\u5230\u8FD9\u91CC\uFF1B\u63D2\u4EF6\u4F1A\u81EA\u52A8\u8BC6\u522B\u6574\u5305\u5185\u5BB9\u4E0E\u4FEE\u8BA2\u3002"
      }
    ) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-skill-list", "data-nkb-skills": "", children: skills.map((s, index) => {
      const valid = s.valid !== false && s.status !== "invalid";
      const hash = s.hash || s.packageHash || "";
      const sourceText = typeof s.source === "string" ? s.source : s.source?.kind === "local" ? `\u672C\u5730 \xB7 ${s.source.rel || s.rel}` : s.source?.kind || "\u672C\u5730";
      const files = Array.isArray(s.files) ? s.files : [];
      return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "article",
        {
          className: "nkb-panel nkb-skill",
          "data-nkb-skill": s.rel || s.name,
          "data-skill-status": valid ? "valid" : "invalid",
          "data-skill-valid": valid ? "true" : "false",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-skill__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-skill__name", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSkillOutlineRegular, { size: 16 }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: s.name || s.rel })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone: valid ? "ok" : "danger", children: valid ? "\u6709\u6548" : "\u9519\u8BEF" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-skill__desc", children: s.description || "\uFF08\u7F3A\u5C11 description\uFF09" }),
            !valid || s.error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-skill-error": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", children: [
              s.error || "SKILL.md \u683C\u5F0F\u65E0\u6548",
              s.updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-muted", children: [
                " \xB7 \u4FDD\u7559\u4E0A\u6B21\u6709\u6548\u8BB0\u5F55\uFF08",
                formatTime(s.updatedAt),
                "\uFF09"
              ] }) : null
            ] }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nkb-fields nkb-fields--skills", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6765\u6E90" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { "data-skill-source": "", children: sourceText })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u58F0\u660E\u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { "data-skill-version": "", children: s.version || `\u672C\u5730\u4FEE\u8BA2 r${s.revision ?? 0}` })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u672C\u5730\u4FEE\u8BA2" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dd", { "data-skill-revision": "", children: [
                  "r",
                  s.revision ?? 0
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6574\u5305 Hash" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { className: "nkb-mono", title: hash, "data-skill-hash": hash, children: hash ? shortHash(hash) : "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6700\u8FD1\u53D8\u66F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(s.updatedAt || s.detectedAt) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u5305\u5185\u6587\u4EF6" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: files.length > 0 ? `${files.length} \u4E2A\uFF1A${files.join("\u3001")}` : "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "DSH \u751F\u6548\u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { "data-skill-host-effective": "", children: !s.hostEffective || s.hostEffective.status === "unknown" ? "\u672A\u77E5\uFF08\u63D2\u4EF6\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF09" : `${s.hostEffective.status}${s.hostEffective.version ? ` \xB7 ${s.hostEffective.version}` : ""}` })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-row", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => void openDoc(`${s.rel}/SKILL.md`), "data-nkb-open-skill": s.rel, children: "\u67E5\u770B SKILL.md" }) })
          ]
        },
        s.rel || s.name || index
      );
    }) })
  ] });
  const renderRecent = () => {
    const pendingDrafts = [];
    for (const p of projects) {
      const drafts = Array.isArray(p.drafts) ? p.drafts : [];
      for (const d of drafts) pendingDrafts.push({ ...d, projectId: p.id, projectName: p.name });
    }
    const invalidSkills = skills.filter((s) => s.valid === false || s.status === "invalid");
    const failedReason = error || syncError || meta.lastScanError || null;
    const lastSuccess = meta.lastScanAt || lastRefreshOkAt;
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-panel", "data-nkb-recent": "", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-panel__head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-recent__heading", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "wb-section-title", children: "\u6700\u8FD1\u66F4\u65B0 \xB7 \u6765\u81EA\u672C\u5730\u81EA\u52A8\u7D22\u5F15" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nkb-panel__note", children: [
              "\u6982\u89C8\u4E2D\u7684\u300C\u8FD1 ",
              overviewModel.recent.windowDays,
              " \u5929\u66F4\u65B0\u300D\u6309\u5F53\u524D\u4FDD\u7559\u7684\u53D8\u66F4\u8BB0\u5F55\u65F6\u95F4\u8303\u56F4\u7EDF\u8BA1\uFF1B\u4E0B\u65B9\u5217\u51FA\u5F53\u524D\u4FDD\u7559\u7684\u53D8\u66F4\u8BB0\u5F55\u3002"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            Button,
            {
              variant: "outline",
              size: "sm",
              icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
              onClick: () => void syncNow(),
              disabled: busy,
              "data-nkb-check-now": "",
              "aria-label": "\u7ACB\u5373\u68C0\u67E5\u77E5\u8BC6\u5E93\u66F4\u65B0",
              children: busy ? "\u68C0\u67E5\u4E2D\u2026" : failedReason ? "\u91CD\u8BD5\u68C0\u67E5" : "\u7ACB\u5373\u68C0\u67E5\u66F4\u65B0"
            }
          )
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-sync-grid", "data-nkb-sync-status": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-sync-label", children: "\u4E0A\u6B21\u6210\u529F\u65F6\u95F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-last-scan": "", children: lastSuccess ? formatFullTime(lastSuccess) : "\u5C1A\u65E0\u6210\u529F\u8BB0\u5F55" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-sync-label", children: "\u6700\u8FD1\u53D8\u66F4" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : "\u6682\u65E0" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-sync-label", children: "\u81EA\u52A8\u66F4\u65B0" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: meta.missingRoot ? "\u6839\u76EE\u5F55\u79BB\u7EBF\uFF08\u4FDD\u7559\u672C\u5730\u89C6\u56FE\uFF09" : meta.watcher === "fs.watch" ? "\u6587\u4EF6\u76D1\u542C\u4E2D" : meta.watcher === "poll" ? "\u4F4E\u9891\u8F6E\u8BE2\u4E2D" : "\u5DF2\u505C\u6B62" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-sync-item", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-sync-label", children: "\u5F85\u786E\u8BA4" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-pending": "", children: pendingDrafts.length + invalidSkills.length > 0 ? `\u65B0\u6587\u4EF6\u5019\u9009 ${pendingDrafts.length} \u9879 \xB7 \u65E0\u6548\u6280\u80FD ${invalidSkills.length} \u9879` : "\u65E0" })
          ] })
        ] }),
        failedReason ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", "data-nkb-sync-error": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u5931\u8D25\u539F\u56E0\uFF1A" }),
          failedReason
        ] }) : null,
        pendingDrafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-drafts", "data-nkb-pending-drafts": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-drafts__title", children: "\u5F85\u786E\u8BA4\u7684\u65B0\u6587\u4EF6\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u9876\u66FF\u6B63\u5F0F\u4EA4\u4ED8\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-row", children: pendingDrafts.map((d) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Pressable, { className: "wb-link nkb-draft-link", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
            d.projectName,
            " \xB7 ",
            d.name || String(d.rel).split("/").pop(),
            " \xB7 ",
            formatTime(d.updatedAt)
          ] }, `${d.projectId}:${d.rel}`)) })
        ] }) : null,
        invalidSkills.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          Banner,
          {
            tone: "warn",
            role: "status",
            "data-nkb-invalid-skills": "",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => switchTab("skills"), "data-nkb-goto-skills": "", children: "\u67E5\u770B\u6280\u80FD\u5E93" }),
            children: [
              "\u5F85\u4FEE\u590D\u7684\u6280\u80FD\u8BF4\u660E\uFF1A",
              invalidSkills.map((s) => s.name).join("\u3001")
            ]
          }
        ) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nkb-panel", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("h2", { className: "wb-section-title", children: [
          "\u53D8\u66F4\u8BB0\u5F55\uFF08",
          changeLog.length,
          "\uFF09"
        ] }) }),
        changeLog.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nkb-changes-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          EmptyState,
          {
            compact: true,
            title: "\u6682\u65E0\u53D8\u66F4\u8BB0\u5F55",
            hint: changeLogReset ? "\u66F4\u65E9\u7684\u53D8\u66F4\u8BB0\u5F55\u5DF2\u8D85\u51FA\u4FDD\u7559\u8303\u56F4\uFF0C\u5F53\u524D\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u8BB0\u5F55\u3002" : "\u5728\u672C\u5730\u4FEE\u6539\u6587\u4EF6\u540E\u4F1A\u81EA\u52A8\u51FA\u73B0\u5728\u8FD9\u91CC\u3002"
          }
        ) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-changes", "data-nkb-changes": "", role: "list", children: changeLog.map((c) => {
          let clickable = null;
          if (c.type === "added" || c.type === "updated") {
            if (allFiles.some((f) => f.rel === c.rel)) clickable = c.rel;
          } else if (c.type === "skill-updated") {
            const skillMain = `${c.rel}/SKILL.md`;
            if (allFiles.some((f) => f.rel === skillMain)) clickable = skillMain;
          }
          const tone = changeTypeTone(c.type) === "added" ? "ok" : changeTypeTone(c.type) === "removed" ? "danger" : "accent";
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-change", role: "listitem", "data-nkb-change": c.rel, "data-change-type": c.type, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone, children: changeTypeLabel(c.type) }),
            clickable ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-change__rel", onClick: () => void openDoc(clickable), children: c.rel }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-change__rel", children: c.rel }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-change__rev", children: typeof c.revision === "number" ? `r${c.revision}` : "" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-change__time", children: formatTime(c.at) })
          ] }, `${c.revision ?? ""}|${c.type}|${c.rel}|${c.at ?? ""}`);
        }) })
      ] })
    ] });
  };
  if (panelState === "loading") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageShell, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageBody, { className: "nkb-body", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(KnowledgeLoadingView, {}) })
    ] });
  }
  if (panelState === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageShell, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(PageBody, { className: "nkb-body", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        KnowledgeErrorView,
        {
          message: loadError || "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\u3002",
          onRetry: () => void reloadAll("retry")
        }
      ) })
    ] });
  }
  if (panelState === "unconfigured" || panelState === "uninitialized") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageShell, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageBody, { className: "nkb-body", children: [
        banners,
        showSetup ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SetupView,
          {
            meta,
            mode: "setup",
            onDone: handleSetupDone,
            onCancel: closeSetupLanding,
            onBack: closeSetupLanding
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          KnowledgeUnconfiguredView,
          {
            mode: panelState,
            root: typeof meta?.root === "string" ? meta.root : "",
            rootLocked: Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === "config" || String(meta?.rootSource || "").startsWith("env"))),
            dirNames: Array.isArray(meta?.template) && meta.template.length > 0 ? meta.template.map((d) => String(d?.name ?? "")).filter(Boolean) : void 0,
            onInit: () => {
              setError(null);
              setShowSetup(true);
            },
            onConnect: () => {
              setError(null);
              setShowSetup(true);
            },
            onChangeRoot: () => {
              setError(null);
              setShowSetup(true);
            }
          }
        )
      ] })
    ] });
  }
  const isLibraryTab = tab === "library" && !(reconfiguring && reconfigureAllowed);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageShell, { className: shellClass, ...rootAttrs, children: [
    pageHeader,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(PageBody, { fill: isLibraryTab, className: "nkb-body", children: [
      banners,
      reconfiguring && reconfigureAllowed ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        SetupView,
        {
          meta,
          mode: "reconfigure",
          onDone: handleSetupDone,
          onCancel: () => setReconfiguring(false),
          onBack: () => setReconfiguring(false)
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        tab === "home" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "tabpanel", id: "nkb-panel-home", "aria-labelledby": "nkb-tab-home", className: "nkb-tabpanel", "data-nkb-panel": "home", children: renderHome() }) : null,
        tab === "library" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "tabpanel", id: "nkb-panel-library", "aria-labelledby": "nkb-tab-library", className: "nkb-tabpanel nkb-tabpanel--fill", "data-nkb-panel": "library", children: renderLibrary() }) : null,
        tab === "projects" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "tabpanel", id: "nkb-panel-projects", "aria-labelledby": "nkb-tab-projects", className: "nkb-tabpanel", "data-nkb-panel": "projects", children: renderProjects() }) : null,
        tab === "skills" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "tabpanel", id: "nkb-panel-skills", "aria-labelledby": "nkb-tab-skills", className: "nkb-tabpanel", "data-nkb-panel": "skills", children: renderSkills() }) : null,
        tab === "recent" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { role: "tabpanel", id: "nkb-panel-recent", "aria-labelledby": "nkb-tab-recent", className: "nkb-tabpanel", "data-nkb-panel": "recent", children: renderRecent() }) : null
      ] })
    ] })
  ] });
}
function KnowledgeSidebar({ sessionId, presentation, dismissOverlay, layout }) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const [meta, setMeta] = (0, import_react2.useState)(null);
  const [bindingRes, setBindingRes] = (0, import_react2.useState)(null);
  const [projects, setProjects] = (0, import_react2.useState)([]);
  const [files, setFiles] = (0, import_react2.useState)([]);
  const [filesLoading, setFilesLoading] = (0, import_react2.useState)(false);
  const [failed, setFailed] = (0, import_react2.useState)(null);
  const [bindingError, setBindingError] = (0, import_react2.useState)(null);
  const [opError, setOpError] = (0, import_react2.useState)(null);
  const [notice, setNotice] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [pickerOpen, setPickerOpen] = (0, import_react2.useState)(false);
  const [pickerQuery, setPickerQuery] = (0, import_react2.useState)("");
  const [seenRevision, setSeenRevision] = (0, import_react2.useState)(null);
  const aliveRef = (0, import_react2.useRef)(true);
  const metaRef = (0, import_react2.useRef)(null);
  const bindingRef = (0, import_react2.useRef)(null);
  const revRef = (0, import_react2.useRef)(-1);
  const libKeyRef = (0, import_react2.useRef)(null);
  const seenKeyRef = (0, import_react2.useRef)("");
  const triggerRef = (0, import_react2.useRef)(() => {
  });
  const busyRef = (0, import_react2.useRef)(false);
  const pickerOpenRef = (0, import_react2.useRef)(false);
  const filesLoadedForRef = (0, import_react2.useRef)(null);
  const sessionRef = (0, import_react2.useRef)(sid);
  const filesCtrlRef = (0, import_react2.useRef)(null);
  const tickCtrlRef = (0, import_react2.useRef)(null);
  busyRef.current = busy;
  pickerOpenRef.current = pickerOpen;
  sessionRef.current = sid;
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      triggerRef.current = () => {
      };
      try {
        filesCtrlRef.current?.abort();
      } catch {
      }
      try {
        tickCtrlRef.current?.abort();
      } catch {
      }
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4e3);
    return () => clearTimeout(timer);
  }, [notice]);
  const loadFiles = (0, import_react2.useCallback)(async () => {
    if (!aliveRef.current) return;
    try {
      filesCtrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    filesCtrlRef.current = ctrl;
    setFilesLoading(true);
    try {
      const res = await api("/tree", { timeoutMs: 15e3, signal: ctrl.signal });
      if (!aliveRef.current || ctrl.signal.aborted) return;
      const flat = walkFiles(Array.isArray(res?.children) ? res.children : []).map((f) => ({ rel: f.rel, name: f.name, kind: f.kind }));
      flat.sort((a, b) => a.rel.localeCompare(b.rel));
      setFiles(flat);
      filesLoadedForRef.current = libKeyRef.current;
    } catch (e) {
      if (aliveRef.current && !isAbortError(e)) setOpError(describeWorkbenchError(e));
    } finally {
      if (aliveRef.current && filesCtrlRef.current === ctrl) setFilesLoading(false);
    }
  }, []);
  const rememberSeen = (0, import_react2.useCallback)((rev) => {
    if (!seenKeyRef.current || typeof rev !== "number" || !Number.isFinite(rev)) return;
    writeSeen(seenKeyRef.current, rev);
    setSeenRevision(rev);
  }, []);
  const applyMutationResult = (0, import_react2.useCallback)((res, message) => {
    if (!aliveRef.current || !res) return;
    bindingRef.current = res;
    setBindingRes(res);
    const rev = typeof res?.revision === "number" ? res.revision : metaRef.current?.revision;
    if (typeof rev === "number") {
      revRef.current = rev;
      rememberSeen(rev);
    }
    setNotice(message);
    setOpError(null);
  }, [rememberSeen]);
  (0, import_react2.useEffect)(() => {
    if (!sid) return;
    let cancelled = false;
    let timer = null;
    let tickBusy = false;
    let projectsLoaded = false;
    const schedule = () => {
      if (cancelled) return;
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      timer = setTimeout(() => {
        void tick();
      }, hidden ? HIDDEN_POLL_MS : POLL_MS);
    };
    const tick = async () => {
      if (cancelled || tickBusy) return;
      tickBusy = true;
      const ctrl = new AbortController();
      tickCtrlRef.current = ctrl;
      try {
        let m;
        try {
          m = await api("/meta", { timeoutMs: 12e3, signal: ctrl.signal });
        } catch (e) {
          if (cancelled || ctrl.signal.aborted) return;
          if (!isAbortError(e)) setFailed(describeWorkbenchError(e));
          return;
        }
        if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
        setFailed(null);
        metaRef.current = m;
        setMeta(m);
        const nextLibKey = `${m.libraryId || ""}|${m.root || ""}`;
        if (libKeyRef.current !== null && libKeyRef.current !== nextLibKey) {
          libKeyRef.current = nextLibKey;
          bindingRef.current = null;
          setBindingRes(null);
          setProjects([]);
          setFiles([]);
          setPickerOpen(false);
          setOpError(null);
          setNotice(null);
          setBindingError(null);
          revRef.current = -1;
          projectsLoaded = false;
          filesLoadedForRef.current = null;
          seenKeyRef.current = seenStorageKey(sid, nextLibKey);
          setSeenRevision(readSeen(seenKeyRef.current));
        } else {
          libKeyRef.current = nextLibKey;
          if (!seenKeyRef.current) {
            seenKeyRef.current = seenStorageKey(sid, nextLibKey);
            setSeenRevision(readSeen(seenKeyRef.current));
          }
        }
        if (m.configured && m.initialized) {
          try {
            const res = await api("/session/binding/get", { method: "POST", body: { sessionId: sid }, timeoutMs: 12e3, signal: ctrl.signal });
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
            setBindingError(null);
            bindingRef.current = res;
            setBindingRes(res);
            const rev = typeof res?.revision === "number" ? res.revision : typeof m.revision === "number" ? m.revision : 0;
            const key = seenKeyRef.current;
            if (key) {
              const stored = readSeen(key);
              if (stored === null) {
                writeSeen(key, rev);
                setSeenRevision(rev);
              } else if (stored > rev) {
                writeSeen(key, rev);
                setSeenRevision(rev);
              } else {
                setSeenRevision(stored);
              }
            }
            const changed = rev !== revRef.current;
            if (changed || !projectsLoaded) {
              revRef.current = rev;
              try {
                const p = await api("/projects", { timeoutMs: 12e3, signal: ctrl.signal });
                if (!cancelled && !ctrl.signal.aborted && aliveRef.current) {
                  setProjects(Array.isArray(p?.projects) ? p.projects : []);
                  projectsLoaded = true;
                }
              } catch {
              }
              if (pickerOpenRef.current) void loadFiles();
            }
          } catch (e) {
            if (cancelled || ctrl.signal.aborted || !aliveRef.current) return;
            if (!isAbortError(e)) setBindingError(describeWorkbenchError(e));
          }
        } else {
          bindingRef.current = null;
          setBindingRes(null);
          setProjects([]);
        }
      } finally {
        if (tickCtrlRef.current === ctrl) tickCtrlRef.current = null;
        tickBusy = false;
        if (!cancelled) schedule();
      }
    };
    triggerRef.current = () => {
      if (cancelled) return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (!tickBusy) void tick();
    };
    void tick();
    const onVisibility = () => {
      if (cancelled || typeof document === "undefined") return;
      if (document.visibilityState === "visible") triggerRef.current();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      try {
        tickCtrlRef.current?.abort();
      } catch {
      }
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      triggerRef.current = () => {
      };
    };
  }, [sid, loadFiles]);
  const mutateBinding = (0, import_react2.useCallback)(async (patch, message) => {
    if (!sessionRef.current) return;
    if (busyRef.current) return;
    const m = metaRef.current;
    if (m?.readOnly || m?.lockConflict) {
      setOpError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\uFF09\uFF0C\u65E0\u6CD5\u4FEE\u6539\u4F1A\u8BDD\u7ED1\u5B9A\u3002");
      return;
    }
    if (m?.missingRoot) {
      setOpError("\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u79BB\u7EBF\uFF0C\u6062\u590D\u540E\u624D\u80FD\u4FEE\u6539\u4F1A\u8BDD\u7ED1\u5B9A\u3002");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setOpError(null);
    setNotice(null);
    try {
      const res = await api("/session/binding/set", { method: "POST", body: { sessionId: sessionRef.current, ...patch }, timeoutMs: 15e3 });
      if (!aliveRef.current) return;
      applyMutationResult(res, message);
      triggerRef.current();
    } catch (e) {
      if (!aliveRef.current || isAbortError(e)) return;
      setOpError(describeWorkbenchError(e));
      if (errorStatus(e) === 423 || errorCodeOf(e) === "LIBRARY_LOCKED") triggerRef.current();
      if (errorStatus(e) === 409 || errorCodeOf(e) === "REVISION_CONFLICT") triggerRef.current();
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }, [applyMutationResult]);
  const togglePin = (0, import_react2.useCallback)((rel) => {
    const current = Array.isArray(bindingRef.current?.binding?.pinned) ? bindingRef.current.binding.pinned : [];
    const pinned2 = current.includes(rel) ? current.filter((r) => r !== rel) : [...current, rel];
    return mutateBinding({ pinned: pinned2 }, current.includes(rel) ? "\u5DF2\u53D6\u6D88\u9009\u53D6\u8BE5\u8D44\u6599\u3002" : "\u5DF2\u9009\u53D6\u8BE5\u8D44\u6599\u3002");
  }, [mutateBinding]);
  const markSeen = () => {
    const rev = metaRef.current?.revision;
    if (typeof rev === "number") rememberSeen(rev);
  };
  const openWithIntent = (intent) => {
    const b = bindingRef.current?.binding;
    const projectId = intent && "projectId" in intent ? intent.projectId ?? null : b?.projectId ?? null;
    requestKnowledgeIntent(intent ? { ...intent, projectId } : projectId ? { projectId } : {});
    markSeen();
    try {
      layout?.selectPanel?.(PANEL_KEY);
    } catch {
    }
    try {
      dismissOverlay?.();
    } catch {
    }
  };
  const openTab = (tab) => {
    requestKnowledgeIntent({ tab });
    markSeen();
    try {
      layout?.selectPanel?.(PANEL_KEY);
    } catch {
    }
    try {
      dismissOverlay?.();
    } catch {
    }
  };
  const togglePicker = () => {
    if (pickerOpen) {
      setPickerOpen(false);
      return;
    }
    setPickerOpen(true);
    if (filesLoadedForRef.current !== libKeyRef.current || files.length === 0) void loadFiles();
  };
  const binding = bindingRes?.binding ?? null;
  const boundProjectId = binding?.projectId ?? null;
  const boundProject = boundProjectId ? bindingRes?.project ?? projects.find((p) => p.id === boundProjectId) ?? null : null;
  const pinned = Array.isArray(binding?.pinned) ? binding.pinned : [];
  const pinnedSet = new Set(pinned);
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict);
  const offline = Boolean(meta && meta.configured && meta.initialized && meta.missingRoot);
  const ready = Boolean(meta && meta.configured && meta.initialized);
  const currentRevision = typeof meta?.revision === "number" ? meta.revision : null;
  const showUpdate = Boolean(ready && currentRevision !== null && seenRevision !== null && currentRevision > seenRevision);
  const writeDisabled = busy || readOnly || offline;
  let sideState;
  if (!sid) sideState = "no-session";
  else if (failed && !meta) sideState = "error";
  else if (!meta) sideState = "loading";
  else if (!meta.configured || !meta.initialized) sideState = "uninitialized";
  else if (meta.missingRoot) sideState = "offline";
  else if (bindingError && !bindingRes) sideState = "binding-error";
  else if (!bindingRes) sideState = "loading";
  else if (boundProjectId && !boundProject) sideState = "project-missing";
  else if (boundProjectId) sideState = "bound";
  else sideState = "unbound";
  const filterText = pickerQuery.trim().toLowerCase();
  const filteredFiles = filterText ? files.filter((f) => String(f.rel).toLowerCase().includes(filterText)) : files;
  const draftsOfBound = boundProject && Array.isArray(boundProject.drafts) ? boundProject.drafts : [];
  const sideProjectOptions = [
    { value: "", label: "\u672A\u7ED1\u5B9A\u9879\u76EE" },
    ...projects.map((p) => ({ value: String(p.id), label: String(p.name) }))
  ];
  if (boundProjectId && !projects.some((p) => p.id === boundProjectId)) {
    sideProjectOptions.push({ value: boundProjectId, label: boundProject ? String(boundProject.name) : "\uFF08\u7ED1\u5B9A\u9879\u76EE\u5DF2\u4E0D\u5B58\u5728\uFF09" });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      className: `nkb-side wb-ui ${presentation === "overlay" ? "nkb-side--overlay" : ""}`.trim(),
      "data-workbench-knowledge-summary": "",
      "data-nkb-sidebar-summary": "",
      "data-nkb-side-state": sideState,
      "data-nkb-side-session": sid,
      "data-nkb-side-revision": currentRevision !== null ? String(currentRevision) : "",
      "data-nkb-side-readonly": readOnly ? "true" : "false",
      role: "group",
      "aria-label": "\u77E5\u8BC6\u5E93\u4F1A\u8BDD\u6458\u8981",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__title", children: "\u77E5\u8BC6\u5E93" }),
          meta && meta.configured && meta.initialized ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__meta", "data-nkb-side-meta": "", children: offline ? "\u79BB\u7EBF" : readOnly ? "\u53EA\u8BFB" : `\u8D44\u6599 ${meta.docsCount ?? 0} \u4EFD \xB7 r${currentRevision ?? 0}` }) : null
        ] }),
        failed ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          Banner,
          {
            tone: "warn",
            role: "status",
            "data-nkb-side-service-error": "",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => triggerRef.current(), "data-nkb-side-retry": "", children: "\u91CD\u8BD5" }),
            children: [
              "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF1A",
              failed
            ]
          }
        ) : null,
        !sid ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", "data-nkb-side-no-session": "", children: "\u672A\u83B7\u53D6\u5230\u5F53\u524D\u4F1A\u8BDD\u6807\u8BC6\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u77E5\u8BC6\u5E93\u7ED1\u5B9A\u3002" }) : null,
        sid && !meta && !failed ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__loading", "data-nkb-side-loading": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(SkeletonRows, { rows: 3, label: "\u6B63\u5728\u8BFB\u53D6\u77E5\u8BC6\u5E93\u4E0E\u5F53\u524D\u4F1A\u8BDD\u7ED1\u5B9A\u2026" }) }) : null,
        sid && failed && !meta ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Banner,
          {
            tone: "error",
            role: "alert",
            "data-nkb-side-error": "",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => triggerRef.current(), "data-nkb-side-retry": "", children: "\u91CD\u8BD5" }),
            children: "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u4E0D\u53EF\u7528\u3002"
          }
        ) : null,
        sid && meta && (!meta.configured || !meta.initialized) ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__empty", "data-nkb-side-uninitialized": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { children: meta.configured ? "\u77E5\u8BC6\u5E93\u5C1A\u672A\u521D\u59CB\u5316\uFF0C\u8BF7\u5148\u5B8C\u6210\u76EE\u5F55\u786E\u8BA4\u3002" : "\u5C1A\u672A\u914D\u7F6E\u77E5\u8BC6\u5E93\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => openWithIntent({}), "data-nkb-side-setup": "", children: "\u53BB\u8BBE\u7F6E\u77E5\u8BC6\u5E93" })
        ] }) : null,
        sid && ready ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          offline ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "warn", role: "status", "data-nkb-side-offline": "", children: "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u79BB\u7EBF\uFF0C\u5DF2\u4FDD\u7559\u672C\u5730\u89C6\u56FE\uFF1B\u6062\u590D\u540E\u81EA\u52A8\u8865\u9F50\u3002" }) : null,
          readOnly ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "warn", role: "status", "data-nkb-side-readonly-banner": "", children: "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55\uFF0C\u4F1A\u8BDD\u7ED1\u5B9A\u4E0E\u8D44\u6599\u9009\u53D6\u5DF2\u505C\u7528\u3002" }) : null,
          bindingError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            Banner,
            {
              tone: "error",
              role: "alert",
              "data-nkb-side-binding-error": "",
              action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: () => triggerRef.current(), "data-nkb-side-retry": "", children: "\u91CD\u8BD5" }),
              children: [
                "\u8BFB\u53D6\u4F1A\u8BDD\u7ED1\u5B9A\u5931\u8D25\uFF1A",
                bindingError
              ]
            }
          ) : null,
          !bindingRes && !bindingError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__loading", "data-nkb-side-loading": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(SkeletonRows, { rows: 2, label: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u4F1A\u8BDD\u7ED1\u5B9A\u2026" }) }) : null,
          bindingRes ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__label", children: "\u7ED1\u5B9A\u9879\u76EE" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Select,
                {
                  ariaLabel: "\u4E3A\u5F53\u524D\u4F1A\u8BDD\u9009\u62E9\u7ED1\u5B9A\u9879\u76EE",
                  value: boundProjectId ?? "",
                  onChange: (value) => {
                    void mutateBinding({ projectId: value || null }, value ? "\u5DF2\u7ED1\u5B9A\u9879\u76EE\u3002" : "\u5DF2\u53D6\u6D88\u9879\u76EE\u7ED1\u5B9A\u3002");
                  },
                  options: sideProjectOptions,
                  disabled: writeDisabled,
                  triggerData: { "data-nkb-side-project-select": "" },
                  triggerClassName: "nkb-side__select",
                  className: "nkb-side__selectwrap"
                }
              )
            ] }),
            boundProjectId && boundProject ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__project", "data-nkb-side-project": boundProject.id, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__project-name", "data-nkb-side-project-name": "", children: boundProject.name }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__rowlabel", children: "\u4E0B\u4E00\u6B65" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nkb-side-next": "", children: boundProject.next || "\u5F85\u8865\u5145" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__rowlabel", children: "\u6700\u65B0\u4EA4\u4ED8" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__value", children: boundProject.delivery && boundProject.delivery.exists ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  Pressable,
                  {
                    className: "wb-link nkb-side__link",
                    onClick: () => openWithIntent({ projectId: boundProject.id, docRel: boundProject.delivery.rel }),
                    "data-nkb-side-open-delivery": boundProject.delivery.rel,
                    title: boundProject.delivery.rel,
                    children: boundProject.delivery.name || String(boundProject.delivery.rel).split("/").pop()
                  }
                ) : boundProject.delivery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-status nkb-status--warn", children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__muted", "data-nkb-side-delivery-none": "", children: "\u672A\u6307\u5B9A" }) })
              ] }),
              draftsOfBound.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__hint", "data-nkb-side-drafts": "", children: [
                "\u6709\u65B0\u6587\u4EF6 ",
                draftsOfBound.length,
                " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u66FF\u6362\u6B63\u5F0F\u4EA4\u4ED8\uFF09"
              ] }) : null
            ] }) : boundProjectId ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__empty", "data-nkb-side-project-missing": "", children: "\u7ED1\u5B9A\u9879\u76EE\u5DF2\u4E0D\u5B58\u5728\uFF08\u53EF\u80FD\u5DF2\u88AB\u5220\u9664\uFF09\u3002\u8BF7\u91CD\u65B0\u9009\u62E9\u7ED1\u5B9A\u9879\u76EE\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__empty", "data-nkb-side-unbound": "", children: "\u5F53\u524D\u4F1A\u8BDD\u5C1A\u672A\u7ED1\u5B9A\u9879\u76EE" }),
            showUpdate ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__update", role: "status", "data-nkb-side-update": "", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                "\u672C\u4F1A\u8BDD\u4E0A\u6B21\u67E5\u770B r",
                seenRevision,
                " \u540E\uFF0C\u77E5\u8BC6\u5E93\u6709\u66F4\u65B0\uFF08\u5F53\u524D r",
                currentRevision,
                "\uFF09\u3002"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "ghost", size: "sm", onClick: markSeen, "data-nkb-side-mark-seen": "", "aria-label": "\u5C06\u77E5\u8BC6\u5E93\u66F4\u65B0\u6807\u8BB0\u4E3A\u5DF2\u8BFB", children: "\u77E5\u9053\u4E86" })
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__section-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nkb-side__label", children: [
                "\u5DF2\u9009\u53D6\u8D44\u6599\uFF08",
                pinned.length,
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Button,
                {
                  variant: "ghost",
                  size: "sm",
                  onClick: togglePicker,
                  disabled: writeDisabled,
                  "aria-expanded": pickerOpen,
                  "data-nkb-side-pick-toggle": "",
                  children: pickerOpen ? "\u6536\u8D77\u9009\u53D6" : "\u9009\u53D6\u8D44\u6599"
                }
              )
            ] }),
            pinned.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", "data-nkb-side-pinned-empty": "", children: "\u5C1A\u672A\u9009\u53D6\u8D44\u6599" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nkb-side__pins", "data-nkb-side-pinned": "", children: pinned.map((rel) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { className: "nkb-side__pin", "data-nkb-side-pinned-item": rel, children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Pressable,
                {
                  className: "wb-link nkb-side__pin-link",
                  onClick: () => openWithIntent({ projectId: boundProjectId, docRel: rel }),
                  title: rel,
                  "data-nkb-side-open-pinned": rel,
                  children: String(rel).split("/").pop()
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                Button,
                {
                  variant: "ghost",
                  size: "sm",
                  onClick: () => void togglePin(rel),
                  disabled: writeDisabled,
                  "aria-label": `\u53D6\u6D88\u9009\u53D6 ${rel}`,
                  "data-nkb-side-unpin": rel,
                  children: "\u53D6\u6D88\u9009\u53D6"
                }
              )
            ] }, rel)) }),
            pickerOpen ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__picker", "data-nkb-side-picker": "", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                SearchField,
                {
                  value: pickerQuery,
                  onChange: (value) => setPickerQuery(value),
                  placeholder: "\u7B5B\u9009\u5E93\u5185\u6587\u4EF6\u2026",
                  ariaLabel: "\u7B5B\u9009\u5E93\u5185\u6587\u4EF6",
                  size: "sm",
                  fullWidth: true,
                  inputData: { "data-nkb-side-filter": "" },
                  clearLabel: "\u6E05\u9664\u7B5B\u9009"
                }
              ),
              filesLoading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", children: "\u6B63\u5728\u8BFB\u53D6\u5E93\u5185\u6587\u4EF6\u2026" }) : files.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", children: "\u77E5\u8BC6\u5E93\u6682\u65E0\u53EF\u9009\u53D6\u6587\u4EF6\u3002" }) : filteredFiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", children: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nkb-side__filelist", children: filteredFiles.slice(0, 60).map((f) => {
                const isPinned = pinnedSet.has(f.rel);
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { className: "nkb-side__filerow", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    Button,
                    {
                      variant: isPinned ? "outline" : "ghost",
                      size: "sm",
                      onClick: () => void togglePin(f.rel),
                      disabled: writeDisabled,
                      "aria-pressed": isPinned,
                      "aria-label": `${isPinned ? "\u53D6\u6D88\u9009\u53D6" : "\u9009\u53D6"} ${f.rel}`,
                      "data-nkb-side-pick-file": f.rel,
                      children: isPinned ? "\u5DF2\u9009\u53D6" : "\u9009\u53D6"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-side__filename", title: f.rel, children: f.rel })
                ] }, f.rel);
              }) }),
              filteredFiles.length > 60 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nkb-side__note", children: "\u4EC5\u663E\u793A\u524D 60 \u9879\uFF0C\u8BF7\u7EE7\u7EED\u8F93\u5165\u7B5B\u9009\u3002" }) : null
            ] }) : null
          ] }) : null
        ] }) : null,
        opError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", "data-nkb-side-error-message": "", children: opError }) : null,
        notice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "ok", role: "status", "aria-live": "polite", "data-nkb-side-notice": "", children: notice }) : null,
        ready ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-side__quick", "data-nkb-side-quick": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-side__quicklink", "data-nkb-side-open-tab": "home", onClick: () => openTab("home"), children: "\u603B\u63A7\u53F0" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-side__quicklink", "data-nkb-side-open-tab": "projects", onClick: () => openTab("projects"), children: "\u9879\u76EE" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-side__quicklink", "data-nkb-side-open-tab": "skills", onClick: () => openTab("skills"), children: "\u6280\u80FD\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Pressable, { className: "wb-link nkb-side__quicklink", "data-nkb-side-open-tab": "recent", onClick: () => openTab("recent"), children: "\u6700\u8FD1\u66F4\u65B0" })
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-side__footer", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => openWithIntent(), "data-nkb-side-open": "", children: "\u6253\u5F00\u77E5\u8BC6\u5E93" }) })
      ]
    }
  );
}
function ReaderTab(props) {
  const useTabInfo = typeof props?.useTabInfo === "function" ? props.useTabInfo : () => null;
  const info = useTabInfo();
  const params = info?.tab?.navigation?.params;
  const paramsRel = params && typeof params.rel === "string" ? params.rel : "";
  const navigationRevision = typeof info?.tab?.navigation?.revision === "number" ? info.tab.navigation.revision : 0;
  const [rel, setRel] = (0, import_react2.useState)(paramsRel);
  const [doc, setDoc] = (0, import_react2.useState)(null);
  const [loading, setLoading] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)(null);
  const [reloadTick, setReloadTick] = (0, import_react2.useState)(0);
  const seqRef = (0, import_react2.useRef)(0);
  (0, import_react2.useEffect)(() => {
    if (paramsRel) setRel(paramsRel);
  }, [paramsRel, navigationRevision]);
  (0, import_react2.useEffect)(() => {
    if (!rel) {
      setDoc(null);
      setLoading(false);
      setError(null);
      return;
    }
    let cancelled = false;
    const seq = ++seqRef.current;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    api("/document/read", { method: "POST", body: { rel }, signal: ctrl.signal, timeoutMs: 15e3 }).then((res) => {
      if (cancelled || seq !== seqRef.current) return;
      setDoc(res);
      setLoading(false);
    }).catch((e) => {
      if (cancelled || seq !== seqRef.current) return;
      if (isAbortError(e)) return;
      setError(describeWorkbenchError(e));
      setLoading(false);
    });
    return () => {
      cancelled = true;
      try {
        ctrl.abort();
      } catch {
      }
    };
  }, [rel, reloadTick]);
  const currentRel = typeof doc?.rel === "string" ? doc.rel : rel;
  const openRelated = (next) => {
    const service = sidebarRuntime.service;
    try {
      if (service && typeof service.openContent === "function" && service.mounted?.getSnapshot?.()) {
        service.openContent(READER_KIND, { rel: next }, { key: READER_CONTENT_KEY });
        return;
      }
    } catch {
    }
    setRel(next);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nkb-reader-root wb-ui", "data-nkb-sidebar-reader": rel, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "nkb-reader-root__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-reader-root__path", title: currentRel || rel, children: currentRel || "\u77E5\u8BC6\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        IconButton,
        {
          label: "\u91CD\u65B0\u8F7D\u5165",
          icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
          size: "sm",
          onClick: () => setReloadTick((t) => t + 1),
          disabled: loading || !rel,
          "data-nkb-reader-refresh": ""
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nkb-reader-root__body", children: !rel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u672A\u6307\u5B9A\u6587\u6863", hint: "\u4ECE\u77E5\u8BC6\u5E93\u9762\u677F\u9009\u62E9\u6587\u6863\u540E\u4F7F\u7528\u5206\u5C4F\u9605\u8BFB\u3002" }) : loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(SkeletonRows, { rows: 5, label: "\u6B63\u5728\u8F7D\u5165\u6587\u6863\u2026" }) : error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      Banner,
      {
        tone: "error",
        role: "alert",
        "data-nkb-reader-error": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Button, { variant: "outline", size: "sm", onClick: () => setReloadTick((t) => t + 1), children: "\u91CD\u8BD5" }),
        children: error
      }
    ) : doc?.binary ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u4E8C\u8FDB\u5236\u6216\u975E\u6587\u672C\u6587\u4EF6", hint: "\u8BE5\u6587\u4EF6\u65E0\u6CD5\u5728\u4FA7\u680F\u9884\u89C8\uFF0C\u8BF7\u7528\u672C\u5730\u5E94\u7528\u6253\u5F00\u539F\u6587\u4EF6\u3002" }) : doc?.tooLarge ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(EmptyState, { compact: true, title: "\u6587\u6863\u8D85\u8FC7 1 MiB", hint: "\u4E3A\u907F\u514D\u5361\u987F\u6682\u4E0D\u5728\u4FA7\u680F\u5C55\u793A\uFF0C\u53EF\u76F4\u63A5\u7528\u672C\u5730\u7F16\u8F91\u5668\u6253\u5F00\u3002" }) : doc ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      MarkdownReader,
      {
        rel: typeof doc.rel === "string" ? doc.rel : rel,
        content: typeof doc.content === "string" ? doc.content : "",
        onOpenFile: openRelated,
        emptyHint: "\u8BE5\u6587\u6863\u6682\u65E0\u5185\u5BB9\u3002"
      }
    ) : null })
  ] });
}
function ReaderTabTitle(props) {
  const useTabInfo = typeof props?.useTabInfo === "function" ? props.useTabInfo : () => null;
  const info = useTabInfo();
  const params = info?.tab?.navigation?.params;
  const rel = params && typeof params.rel === "string" ? params.rel : "";
  const name2 = rel ? rel.split("/").pop() : "\u77E5\u8BC6\u5E93";
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nkb-reader-title", "data-nkb-reader-title": rel, children: name2 || "\u77E5\u8BC6\u5E93" });
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const releaseShared = acquireSharedStyle();
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "no996-workbench-knowledge");
    style.textContent = styles_default;
    document.head.appendChild(style);
    return () => {
      style.remove();
      releaseShared();
    };
  }, "workbench-knowledge: scoped styles");
  const openReaderInSidebar = async (rel) => {
    const service = sidebarRuntime.service;
    if (!service || typeof service.openContent !== "function") {
      throw new Error("\u5F53\u524D\u754C\u9762\u6682\u4E0D\u652F\u6301\u53F3\u4FA7\u680F\u5206\u5C4F\u9605\u8BFB\u3002");
    }
    const open = () => service.openContent(READER_KIND, { rel }, { key: READER_CONTENT_KEY });
    let mountedSession = void 0;
    try {
      mountedSession = service.mounted?.getSnapshot?.();
    } catch {
      mountedSession = void 0;
    }
    if (mountedSession) {
      try {
        open();
        return;
      } catch (e) {
        throw new Error(friendlySplitOpenError(e));
      }
    }
    try {
      ctx.layout?.selectPanel?.(null);
    } catch {
    }
    const hasSession = await waitForSidebarSession(service);
    if (!hasSession) {
      pendingSplitFeedback = { message: NO_SESSION_SPLIT_MESSAGE, at: Date.now() };
      try {
        ctx.layout?.selectPanel?.(PANEL_KEY);
      } catch {
      }
      throw new Error(NO_SESSION_SPLIT_MESSAGE);
    }
    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        await waitSidebarFrame();
        if (!sidebarRuntime.service || sidebarRuntime.service !== service) {
          throw new Error("\u5F53\u524D\u754C\u9762\u6682\u4E0D\u652F\u6301\u53F3\u4FA7\u680F\u5206\u5C4F\u9605\u8BFB\u3002");
        }
        open();
        return;
      } catch (e) {
        lastError = e;
        if (attempt < 4) await waitSidebarDelay(120);
      }
    }
    const message = friendlySplitOpenError(lastError);
    pendingSplitFeedback = { message, at: Date.now() };
    try {
      ctx.layout?.selectPanel?.(PANEL_KEY);
    } catch {
    }
    throw new Error(message);
  };
  ctx.effect(() => {
    return () => {
      for (const cancel of [...sidebarRuntime.pending]) {
        try {
          cancel();
        } catch {
        }
      }
      sidebarRuntime.pending.clear();
      const service = sidebarRuntime.service;
      if (!service) return;
      try {
        const tabs = service.openTabs?.getSnapshot?.() ?? [];
        for (const tab of tabs) {
          if (!tab || tab.kind !== READER_KIND) continue;
          try {
            service.closeIn?.(tab.sessionId, tab.tabId);
          } catch {
          }
        }
      } catch {
      }
      setSidebarService(null);
    };
  }, "workbench-knowledge: right sidebar reader cleanup");
  ctx.inject(["sidebarRight", "sidebarRightTabs"], (scope) => {
    setSidebarService(scope.sidebarRight);
    scope.effect(() => () => {
      if (sidebarRuntime.service === scope.sidebarRight) setSidebarService(null);
    }, "workbench-knowledge: right sidebar service presence");
    scope.effect(
      () => scope.sidebarRightTabs.register({
        id: READER_TAB_ID,
        kind: READER_KIND,
        title: () => "\u77E5\u8BC6\u5E93",
        keepMounted: true
      }),
      "workbench-knowledge: right sidebar reader type"
    );
    scope.effect(
      () => scope.slots.inject("sidebar.right.pane.tab", () => scope.slots.register({ name: "sidebar.right.pane.tab", key: READER_TAB_ID }, ReaderTab)),
      "workbench-knowledge: right sidebar reader body"
    );
    scope.effect(
      () => scope.slots.inject("sidebar.right.pane.tab.title", () => scope.slots.register({ name: "sidebar.right.pane.tab.title", key: READER_TAB_ID }, ReaderTabTitle)),
      "workbench-knowledge: right sidebar reader title"
    );
  });
  const Panel = () => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(KnowledgePanel, { layout: ctx.layout, openInSidebar: openReaderInSidebar });
  const Sidebar = (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    KnowledgeSidebar,
    {
      sessionId: props?.sessionId,
      presentation: props?.presentation,
      dismissOverlay: props?.dismissOverlay,
      layout: ctx.layout
    },
    String(props?.sessionId ?? "none")
  );
  ctx.effect(
    () => ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL_KEY }, Panel)),
    "workbench-knowledge: main panel"
  );
  ctx.effect(
    () => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_KEY, order: 45, label: () => "\u77E5\u8BC6\u5E93" }, KnowledgeGlyph)),
    "workbench-knowledge: sidebar entry"
  );
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.session.panel.section",
      () => ctx.slots.register({ name: "conversation.session.panel.section", id: "no996.knowledge.summary", order: 60, label: () => "\u77E5\u8BC6\u5E93" }, Sidebar)
    ),
    "workbench-knowledge: conversation sidebar summary"
  );
}
return module.exports; } });
