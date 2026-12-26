window.__ModuleLoader__.load({ id: "no996-workbench-knowledge", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react19 = require("react");
var import_dsh_client_ui_primitives26 = require("@deepseek-ai/dsh-client-ui-primitives");

// ../../shared/workbench-ui/client/ui.tsx
var import_react5 = require("react");
var import_react_dom3 = require("react-dom");
var import_dsh_client_ui_primitives6 = require("@deepseek-ai/dsh-client-ui-primitives");

// ../../shared/workbench-ui/client/tokens.css
var tokens_default = `/* No996 Workbench shared UI layer v3 \u2014 \u8BB0\u5FC6 / \u77E5\u8BC6\u5E93 plugin-owned surfaces.
 * Semantic tokens follow the host theme and the \u4ECA\u5929\u4E0D\u52A0\u73ED brand override
 * (--dsw-alias-*). Never target :root, body or host-owned selectors.
 * Both plugin bundles import this file as text and inject it inside their own
 * <style data-plugin="..."> element.

 * \u8303\u56F4\u8BF4\u660E\uFF1A\u624B\u673A\u7AEF\u4E0D\u505A\u9002\u914D\uFF08\u5F85\u5B9A\uFF09\uFF1B960px/700px \u65AD\u70B9\u4EC5\u7528\u4E8E\u684C\u9762\u7A84\u7A97\u53E3\uFF0C\u8BE6\u89C1
 * docs/COMPONENT-LIBRARY.md \u7B2C 4 \u8282\u4E0E docs/WORKBENCH-UNIFICATION-PLAN.md \u7B2C 2 \u8282\u3002 */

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

.wb-btn:disabled,
.wb-seg__item:disabled {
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

.wb-btn--icon {
  width: var(--wb-control-h);
  padding: 0;
}

.wb-btn--sm.wb-btn--icon,
.wb-btn--icon.wb-btn--sm {
  width: var(--wb-control-h-sm);
}

.wb-btn__icon,
.wb-btn__label {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.wb-btn__icon { flex: none; }
.wb-btn__label { gap: 6px; }
.wb-btn--sm .wb-btn__label { gap: 5px; }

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

.wb-btn--secondary {
  background: var(--wb-surface);
  border-color: var(--wb-border-strong);
  color: var(--wb-fg);
}

.wb-btn--secondary:hover:not(:disabled) {
  background: var(--wb-surface-2);
  border-color: var(--wb-border-stronger);
}

/* tone=danger modifies either hierarchy; it is not a third style. */
.wb-btn--primary.wb-btn--danger {
  background: var(--wb-danger);
  border-color: var(--wb-danger);
  color: #ffffff;
  font-weight: 600;
}

.wb-btn--primary.wb-btn--danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--wb-danger) 88%, #000);
  border-color: color-mix(in srgb, var(--wb-danger) 88%, #000);
}

.wb-btn--secondary.wb-btn--danger {
  border-color: var(--wb-danger);
  color: var(--wb-danger);
}

.wb-btn--secondary.wb-btn--danger:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  border-color: var(--wb-danger);
  color: var(--wb-danger);
}

/* Icon-only and toolbar secondary buttons stay quiet (transparent). */
.wb-icon-btn.wb-btn--secondary,
.wb-toolbar .wb-btn--secondary,
.wb-topbar__actions .wb-btn--secondary {
  background: transparent;
  border-color: transparent;
  color: var(--wb-fg-2);
}

.wb-icon-btn.wb-btn--secondary:hover:not(:disabled),
.wb-toolbar .wb-btn--secondary:hover:not(:disabled),
.wb-topbar__actions .wb-btn--secondary:hover:not(:disabled) {
  background: var(--wb-hover);
  color: var(--wb-fg);
}

.wb-icon-btn.wb-btn--danger,
.wb-toolbar .wb-btn--secondary.wb-btn--danger,
.wb-topbar__actions .wb-btn--secondary.wb-btn--danger {
  color: var(--wb-danger);
}

.wb-icon-btn.wb-btn--danger:hover:not(:disabled),
.wb-toolbar .wb-btn--secondary.wb-btn--danger:hover:not(:disabled),
.wb-topbar__actions .wb-btn--secondary.wb-btn--danger:hover:not(:disabled) {
  background: var(--wb-danger-soft);
  color: var(--wb-danger);
}

/* Compact density: containers opt in once instead of buttons overriding height. */
.wb-density-compact {
  --wb-control-h: var(--wb-control-h-sm);
  --wb-control-h-sm: 26px;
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
.wb-seg--toolbar { height: 32px; padding: 3px; border-color: var(--wb-border-strong); background: color-mix(in srgb, var(--wb-surface-2) 60%, var(--wb-bg)); } .wb-seg--toolbar .wb-seg__item { height: 24px; padding: 0 11px; border-radius: 7px; } .wb-seg--wrap { flex-wrap: wrap; height: auto; }

/* ------------------------------- toolbar ------------------------------ */

.wb-toolbar,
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

/* ------------------------------ checkbox ------------------------------ */

.wb-checkbox-field {
  gap: 4px;
}
.wb-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: var(--wb-control-h-sm);
  padding: 2px 0;
  color: var(--wb-fg);
  font-size: var(--wb-fs-base);
  line-height: 1.45;
  cursor: pointer;
  user-select: none;
}
.wb-checkbox__input {
  position: relative;
  flex: none;
  width: 16px;
  height: 16px;
  margin: 0;
  padding: 0;
  appearance: none;
  -webkit-appearance: none;
  border: 1.5px solid var(--wb-border-stronger);
  border-radius: 4px;
  background: var(--wb-surface);
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.wb-checkbox__input::after {
  content: "";
  position: absolute;
  left: 4px;
  top: 1px;
  width: 5px;
  height: 9px;
  border: solid var(--wb-on-accent);
  border-width: 0 2px 2px 0;
  opacity: 0;
  transform: rotate(45deg) scale(0);
  transition: transform 0.12s ease, opacity 0.12s ease;
}
.wb-checkbox:hover .wb-checkbox__input:not(:disabled) {
  border-color: var(--wb-accent);
}
.wb-checkbox__input:checked {
  border-color: var(--wb-accent);
  background: var(--wb-accent);
}
.wb-checkbox:hover .wb-checkbox__input:checked:not(:disabled) {
  border-color: var(--wb-accent-hover);
  background: var(--wb-accent-hover);
}

.wb-checkbox__input:checked::after {
  opacity: 1;
  transform: rotate(45deg) scale(1);
}

.wb-checkbox .wb-checkbox__input:focus-visible {
  outline: 2px solid var(--wb-focus);
  outline-offset: 2px;
}

.wb-checkbox__label {
  min-width: 0;
  color: var(--wb-fg);
}

.wb-switch {
  display: inline-flex;
  align-items: center;
  min-height: 30px;
}

.wb-checkbox.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.wb-checkbox.is-disabled .wb-checkbox__input {
  cursor: not-allowed;
}

.wb-checkbox-field.has-error .wb-checkbox__input {
  border-color: var(--wb-danger);
}

.wb-checkbox-field.has-error .wb-checkbox__input:checked {
  border-color: var(--wb-danger);
  background: var(--wb-danger);
}
.wb-checkbox-group { margin: 0; padding: 0; border: 0; min-width: 0; } .wb-checkbox-group__legend { padding: 0; margin-bottom: 6px; color: var(--wb-fg-2); font-size: var(--wb-fs-sm); font-weight: 500; line-height: 1.4; } .wb-checkbox-group__required { margin-left: 2px; color: var(--wb-danger); }
.wb-checkbox-group__options { display: flex; flex-direction: column; align-items: flex-start; gap: 2px 16px; min-width: 0; } .wb-checkbox-group--row .wb-checkbox-group__options, .wb-checkbox-group--wrap .wb-checkbox-group__options { flex-direction: row; }
.wb-checkbox-group--row .wb-checkbox-group__options { align-items: center; } .wb-checkbox-group--wrap .wb-checkbox-group__options { flex-wrap: wrap; align-items: center; } .wb-checkbox-group--grid .wb-checkbox-group__options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); } .wb-checkbox-group .wb-field__hint, .wb-checkbox-group .wb-field__error { margin-top: 6px; }

@media (prefers-reduced-motion: reduce) {
  .wb-checkbox__input, .wb-checkbox__input::after { transition: none; }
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

.wb-panel,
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

.wb-help__panel p:last-child,
.wb-help__row:last-child {
  margin-bottom: 0;
}

.wb-help__row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0 0 6px;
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

/* --------------------------- interface mode --------------------------- */

.wb-mode-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 16px 18px;
  border: 1px solid var(--wb-border);
  border-radius: var(--wb-radius-lg);
  background: var(--wb-surface);
}

.wb-mode-card__copy {
  min-width: 0;
}

.wb-mode-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-mode-card__description {
  margin: 4px 0 0;
  color: var(--wb-fg-2);
  font-size: var(--wb-fs-base);
  line-height: 1.6;
}

.wb-mode-card__controls {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  flex: 0 0 auto;
}

.wb-mode-card__note {
  color: var(--wb-muted);
  font-size: var(--wb-fs-xs);
  line-height: 1.45;
  text-align: right;
}

@media (max-width: 960px) {
  .wb-mode-card {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
  }

  .wb-mode-card__controls {
    align-items: flex-start;
  }

  .wb-mode-card__note {
    text-align: left;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb-skeleton, .wb-select__menu, .wb-menu, .wb-sheet, .wb-sheet__scrim { animation: none; }
}
`;

// ../../shared/workbench-ui/client/ui/config.ts
var POPUP_EDGE_GAP = 8;
var POPUP_OFFSET = 6;
var POPUP_MIN_HEIGHT = 120;
var POPUP_MAX_HEIGHT = 300;
var POPUP_WIDTH_GAP = 16;
var SELECT_FLIP_THRESHOLD = 200;
var MENU_FLIP_THRESHOLD = 180;
var DEFAULT_SELECT_MENU_MIN_WIDTH = 176;
var DEFAULT_MENU_WIDTH = 208;
var TYPEAHEAD_RESET_MS = 600;
var DEFAULT_SKELETON_ROWS = 3;
var SKELETON_ROW_MIN_WIDTH = 40;
var SKELETON_ROW_BASE_WIDTH = 88;
var SKELETON_ROW_STEP = 12;

// ../../shared/workbench-ui/client/ui/model.ts
function buttonClassName(input) {
  return [
    "wb-btn",
    `wb-btn--${input.variant}`,
    input.tone === "danger" ? "wb-btn--danger" : "",
    input.size === "md" ? "" : `wb-btn--${input.size}`,
    input.iconOnly ? "wb-btn--icon" : "",
    input.className ?? ""
  ].filter(Boolean).join(" ");
}
function chipClassName(tone, className = "") {
  const toneClass = tone === "neutral" ? "" : `wb-chip--${tone}`;
  return `wb-chip ${toneClass} ${className}`.trim();
}
function bannerClassName(tone, className = "") {
  return `wb-banner wb-banner--${tone} ${className}`.trim();
}
function segmentedClassName(size, className = "") {
  return `wb-seg ${size === "sm" ? "wb-seg--sm" : ""} ${className}`.trim();
}
function segmentedVariantClassName(input) {
  return [
    input.appearance === "toolbar" ? "wb-seg--toolbar" : "",
    input.mode === "toggle" ? "wb-seg--toggle" : "",
    input.wrap ? "wb-seg--wrap" : ""
  ].filter(Boolean).join(" ");
}
function segmentedItemClassName(active) {
  return `wb-seg__item ${active ? "is-active" : ""}`.trim();
}
function verticalPlacement(rect, viewport, flipThreshold) {
  const spaceBelow = viewport.height - rect.bottom - POPUP_EDGE_GAP;
  const spaceAbove = rect.top - POPUP_EDGE_GAP;
  const openUp = spaceBelow < flipThreshold && spaceAbove > spaceBelow;
  const maxHeight = Math.max(POPUP_MIN_HEIGHT, Math.min(POPUP_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow));
  return openUp ? { maxHeight, top: "auto", bottom: viewport.height - rect.top + POPUP_OFFSET } : { maxHeight, top: rect.bottom + POPUP_OFFSET, bottom: "auto" };
}
function clampPopupLeft(desired, width, viewportWidth) {
  return Math.max(POPUP_EDGE_GAP, Math.min(desired, Math.max(POPUP_EDGE_GAP, viewportWidth - width - POPUP_EDGE_GAP)));
}
function selectMenuStyle(rect, viewport, options) {
  const resolvedWidth = Math.min(Math.max(rect.width, options.minWidth), viewport.width - POPUP_WIDTH_GAP);
  const desiredLeft = options.align === "end" ? rect.right - resolvedWidth : rect.left;
  return {
    left: clampPopupLeft(desiredLeft, resolvedWidth, viewport.width),
    width: resolvedWidth,
    ...verticalPlacement(rect, viewport, SELECT_FLIP_THRESHOLD)
  };
}
function menuPopupStyle(rect, viewport, options) {
  const width = Math.min(options.menuWidth, viewport.width - POPUP_WIDTH_GAP);
  const desiredLeft = options.align === "end" ? rect.right - width : rect.left;
  return {
    left: clampPopupLeft(desiredLeft, width, viewport.width),
    width,
    ...verticalPlacement(rect, viewport, MENU_FLIP_THRESHOLD)
  };
}
function enabledOptionIndexes(options) {
  return options.map((option, index) => option.disabled ? -1 : index).filter((index) => index >= 0);
}
function initialActiveOptionIndex(options, selectedIndex, enabledIndexes) {
  if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) return selectedIndex;
  return enabledIndexes[0] ?? -1;
}
function moveActiveOptionIndex(enabledIndexes, activeIndex, step) {
  if (enabledIndexes.length === 0) return null;
  const currentPos = enabledIndexes.indexOf(activeIndex);
  const nextPos = currentPos < 0 ? step > 0 ? 0 : enabledIndexes.length - 1 : (currentPos + step + enabledIndexes.length) % enabledIndexes.length;
  return enabledIndexes[nextPos] ?? -1;
}
function nextTypeaheadQuery(prefix, key) {
  return `${prefix}${key.toLowerCase()}`;
}
function matchTypeaheadOption(options, enabledIndexes, query) {
  return enabledIndexes.find((index) => options[index]?.label.toLowerCase().startsWith(query) ?? false);
}
function cssDimension(value) {
  return typeof value === "number" ? `${value}px` : value;
}
function skeletonStyle(shape) {
  const style = {};
  if (shape.width !== void 0) style.width = cssDimension(shape.width);
  if (shape.height !== void 0) style.height = cssDimension(shape.height);
  if (shape.radius !== void 0) style.borderRadius = cssDimension(shape.radius);
  return style;
}
function skeletonRowWidth(index, widths) {
  return `${widths?.[index] ?? Math.max(SKELETON_ROW_MIN_WIDTH, SKELETON_ROW_BASE_WIDTH - index * SKELETON_ROW_STEP)}%`;
}

// ../../shared/workbench-ui/client/ui/base.tsx
var import_react = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime = require("react/jsx-runtime");
var Button = (0, import_react.forwardRef)(function Button2({
  variant = "secondary",
  tone = "neutral",
  size = "md",
  icon,
  loading = false,
  className = "",
  children,
  disabled,
  ...rest
}, ref) {
  const iconOnly = (children === void 0 || children === null) && icon !== void 0;
  const classes = buttonClassName({ variant, tone, size, iconOnly, className });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { ref, type: "button", className: classes, disabled: disabled || loading, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:53:5:button", children: [
    loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-spinner", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:54:18:span" }) : icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:54:78:span", children: icon }) : null,
    children !== void 0 && children !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-btn__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:55:54:span", children }) : null
  ] });
});
var IconButton = (0, import_react.forwardRef)(function IconButton2({
  label,
  icon,
  tone = "neutral",
  size = "md",
  className = "",
  tooltipSide = "bottom",
  ...rest
}, ref) {
  const button = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    Button,
    {
      ref,
      variant: "secondary",
      tone,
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { ref, type, className: `wb-pressable ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:96:10:button" });
});
function Segmented({
  value,
  options,
  onChange,
  ariaLabel,
  size = "md",
  disabled = false,
  appearance = "default",
  mode = "tabs",
  wrap = false,
  allowClear = false,
  className = ""
}) {
  const isToggle = mode === "toggle";
  const classes = [segmentedClassName(size), segmentedVariantClassName({ appearance, mode, wrap }), className].filter(Boolean).join(" ");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: classes, role: isToggle ? "group" : "tablist", "aria-label": ariaLabel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:137:5:div", children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "button",
    {
      type: "button",
      role: isToggle ? void 0 : "tab",
      "aria-selected": isToggle ? void 0 : option.value === value,
      "aria-pressed": isToggle ? option.value === value : void 0,
      disabled: disabled || option.disabled,
      title: option.title,
      className: segmentedItemClassName(option.value === value),
      onClick: () => {
        if (option.value !== value) onChange(option.value);
        else if (isToggle && allowClear) onChange("");
      },
      ...option.data ?? {},
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:139:9:button",
      children: option.label
    },
    option.value
  )) });
}
function StatsStrip({ items, className = "" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-stats ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:174:5:div", children: items.map((item) => {
    const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__value", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:178:13:span", children: item.value }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:179:13:span", children: item.label }),
      item.hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-stat__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:180:26:span", children: item.hint }) : null
    ] });
    return item.onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "wb-stat", onClick: item.onClick, ...item.data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:184:11:button", children: content }, item.key) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-stat", ...item.data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:188:11:div", children: content }, item.key);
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
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:214:7:span", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "wb-navrow__main", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:215:7:span", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:216:9:span", children: title }),
      hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:217:17:span", children: hint }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__count", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:219:7:span", children: count !== void 0 && count !== null ? count : "" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-navrow__chevron", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:220:7:span", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronRightOutlineRegular, { size: 16 }) })
  ] });
  return onClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: `wb-navrow ${className}`.trim(), onClick, ...data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:224:5:button", children: content }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-navrow ${className}`.trim(), ...data ?? {}, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:226:5:div", children: content });
}
function Chip({
  tone = "neutral",
  children,
  title,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: chipClassName(tone, className), title, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:243:10:span", children });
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: bannerClassName(tone, className), role, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:263:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:264:7:span", children: icon }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:265:7:span", children }),
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-banner__action", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:266:17:span", children: action }) : null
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: `wb-empty ${compact ? "wb-empty--compact" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:288:5:div", children: [
    icon ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-empty__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:289:15:span", children: icon }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:290:7:p", children: title }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "wb-empty__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:291:15:p", children: hint }) : null,
    action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-empty__action", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:292:17:div", children: action }) : null
  ] });
}
function Skeleton({
  width,
  height = 14,
  radius,
  className = ""
}) {
  const style = skeletonStyle({ width, height, radius });
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `wb-skeleton ${className}`.trim(), style, "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:309:10:div" });
}
function SkeletonRows({
  rows = DEFAULT_SKELETON_ROWS,
  label = "\u6B63\u5728\u52A0\u8F7D\u2026",
  widths,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "status", "aria-live": "polite", "aria-label": label, className: `wb-skeleton-rows ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:324:5:div", children: Array.from({ length: rows }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-skeleton wb-skeleton-row", style: { width: skeletonRowWidth(index, widths) }, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/base.tsx:326:9:div" }, index)) });
}

// ../../shared/workbench-ui/client/ui/forms.tsx
var import_react2 = require("react");
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");
var DshPrimitives = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
var import_jsx_runtime2 = require("react/jsx-runtime");
function useFieldId(id) {
  const auto = (0, import_react2.useId)();
  return id ?? auto;
}
var SearchField = (0, import_react2.forwardRef)(function SearchField2({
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-search ${size === "sm" ? "wb-search--sm" : ""} ${fullWidth ? "wb-search--full" : ""} ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:58:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconSearchOutlineRegular, { size: 16, className: "wb-search__icon", "aria-hidden": "true" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
        ...inputData ?? {},
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:60:7:input"
      }
    ),
    allowClear && value ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "wb-search__clear", "aria-label": clearLabel, onClick: () => onChange(""), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:79:9:button", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconCloseOutlineRegular, { size: 13, "aria-hidden": "true" }) }) : null
  ] });
});
var Input = (0, import_react2.forwardRef)(function Input2({
  label,
  hint,
  error,
  icon,
  id,
  className = "",
  containerClassName = "",
  inputClassName = "",
  ...rest
}, ref) {
  const inputId = useFieldId(id);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:109:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { className: "wb-field__label", htmlFor: inputId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:110:16:label", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-input ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:111:7:div", children: [
      icon ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "wb-input__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:112:17:span", children: icon }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { ref, id: inputId, className: `wb-input__el ${inputClassName}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:113:9:input" })
    ] }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:115:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:116:16:p", children: error }) : null
  ] });
});
var TextArea = (0, import_react2.forwardRef)(function TextArea2({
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:141:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("label", { className: "wb-field__label", htmlFor: inputId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:142:16:label", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: `wb-textarea ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:143:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("textarea", { ref, id: inputId, className: textareaClassName || void 0, ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:144:9:textarea" }) }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:146:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:147:16:p", children: error }) : null
  ] });
});
var Checkbox = (0, import_react2.forwardRef)(function Checkbox2({
  checked,
  onChange,
  label,
  hint,
  error,
  id,
  disabled = false,
  className = "",
  containerClassName = "",
  inputClassName = "",
  ...rest
}, ref) {
  const checkboxId = useFieldId(id);
  const hintId = hint ? `${checkboxId}-hint` : void 0;
  const errorId = error ? `${checkboxId}-error` : void 0;
  const { "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid, ...inputRest } = rest;
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `wb-field wb-checkbox-field ${error ? "has-error" : ""} ${containerClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:187:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "label",
      {
        className: ["wb-checkbox", disabled ? "is-disabled" : "", className].filter(Boolean).join(" "),
        htmlFor: checkboxId,
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:188:7:label",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "input",
            {
              ...inputRest,
              ref,
              id: checkboxId,
              type: "checkbox",
              className: `wb-checkbox__input ${inputClassName}`.trim(),
              checked,
              disabled,
              onChange: (event) => onChange(event.currentTarget.checked),
              "aria-describedby": describedBy,
              "aria-invalid": ariaInvalid ?? (error ? true : void 0),
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:192:9:input"
            }
          ),
          label !== void 0 && label !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "wb-checkbox__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:204:50:span", children: label }) : null
        ]
      }
    ),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { id: hintId, className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:206:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { id: errorId, className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/forms.tsx:207:16:p", children: error }) : null
  ] });
});

// ../../shared/workbench-ui/client/ui/layout.tsx
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime3 = require("react/jsx-runtime");
function PageShell({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `wb-page wb-ui ${fill ? "wb-page--fill" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:21:5:div", children });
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
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("header", { className: `wb-topbar ${className}`.trim(), ...data, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:59:5:header", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-topbar__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:60:7:div", children: [
    back ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      IconButton,
      {
        label: back.label,
        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 18 }),
        size: "sm",
        className: "wb-topbar__back",
        onClick: back.onClick,
        ...back.data ?? {}
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h1", { className: "wb-topbar__title", id: titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:71:9:h1", children: title }),
    tabs && tabs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-topbar__tabs", role: "tablist", "aria-label": tabsLabel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:73:11:div", children: tabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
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
        "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:75:15:button",
        children: [
          tab.label,
          tab.count !== void 0 && tab.count !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `wb-tab__count ${tab.hot ? "is-hot" : ""}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:87:19:span", children: tab.count }) : null
        ]
      },
      tab.key
    )) }) : null,
    actions ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-topbar__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:93:20:div", children: actions }) : null
  ] }) });
}
function PageBody({
  fill = false,
  className = "",
  children,
  ...rest
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `wb-page__body ${fill ? "wb-page__body--fill" : ""} ${className}`.trim(), ...rest, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/layout.tsx:110:5:div", children });
}

// ../../shared/workbench-ui/client/ui/overlays.tsx
var import_react3 = require("react");
var import_react_dom = require("react-dom");
var import_dsh_client_ui_primitives4 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime4 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
    import_dsh_client_ui_primitives4.Modal,
    {
      open,
      onClose,
      title,
      description,
      closeLabel,
      className: `wb-dialog wb-dialog--${size} ${className}`.trim(),
      footer: footer ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "wb-ui wb-dialog__footer", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:46:24:div", children: footer }) : void 0,
      children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: `wb-ui wb-dialog__body ${bodyClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:48:7:div", children })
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
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    Dialog,
    {
      open,
      onClose: () => {
        if (!busy) onClose();
      },
      title,
      size: "sm",
      footer: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { variant: "secondary", onClick: onClose, disabled: busy, ...cancelData ?? {}, children: cancelLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { variant: "primary", tone: tone === "danger" ? "danger" : "neutral", onClick: onConfirm, loading: busy, ...confirmData ?? {}, children: confirmLabel })
      ] }),
      children: [
        typeof message === "string" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "wb-dialog__message", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:93:38:p", children: message }) : message,
        children
      ]
    }
  );
}
function SideSheet({
  open,
  onClose,
  title,
  children,
  footer,
  width = 520,
  closeLabel = "\u5173\u95ED",
  className = "",
  bodyClassName = "",
  data
}) {
  const panelRef = (0, import_react3.useRef)(null);
  const restoreRef = (0, import_react3.useRef)(null);
  const onCloseRef = (0, import_react3.useRef)(onClose);
  onCloseRef.current = onClose;
  (0, import_react3.useEffect)(() => {
    if (!open) return void 0;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = setTimeout(() => panelRef.current?.focus(), 0);
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const nodes = Array.from(panel.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter((node) => node.offsetParent !== null || node === document.activeElement);
      if (nodes.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      restoreRef.current?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "wb-ui wb-sheet-root", role: "presentation", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:169:5:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "wb-sheet__scrim", "aria-hidden": "true", onClick: onClose, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:170:7:div" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          ref: panelRef,
          tabIndex: -1,
          role: "dialog",
          "aria-modal": "true",
          "aria-label": title,
          className: `wb-sheet ${className}`.trim(),
          style: { "--wb-sheet-width": `${width}px` },
          ...data ?? {},
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:171:7:div",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { className: "wb-sheet__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:181:9:header", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { className: "wb-sheet__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:182:11:h2", children: title }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(IconButton, { label: closeLabel, icon: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconCloseOutlineRegular, { size: 16 }), onClick: onClose })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: `wb-sheet__body ${bodyClassName}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:185:9:div", children }),
            footer ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("footer", { className: "wb-sheet__foot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/overlays.tsx:186:19:footer", children: footer }) : null
          ]
        }
      )
    ] }),
    document.body
  );
}

// ../../shared/workbench-ui/client/ui/menu.tsx
var import_react4 = require("react");
var import_react_dom2 = require("react-dom");
var import_dsh_client_ui_primitives5 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime5 = require("react/jsx-runtime");
function MenuButton({
  items,
  icon,
  label,
  variant = "secondary",
  tone = "neutral",
  size = "md",
  tooltip,
  triggerData,
  menuData,
  align = "end",
  menuWidth = DEFAULT_MENU_WIDTH,
  className = ""
}) {
  const [open, setOpen] = (0, import_react4.useState)(false);
  const [style, setStyle] = (0, import_react4.useState)({});
  const triggerRef = (0, import_react4.useRef)(null);
  const menuRef = (0, import_react4.useRef)(null);
  const menuId = (0, import_react4.useId)();
  const reposition = (0, import_react4.useCallback)(() => {
    const trigger2 = triggerRef.current;
    if (!trigger2) return;
    setStyle(menuPopupStyle(
      trigger2.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      { align, menuWidth }
    ));
  }, [align, menuWidth]);
  const close = (0, import_react4.useCallback)((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  (0, import_react4.useEffect)(() => {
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
  (0, import_react4.useEffect)(() => {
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
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
    Button,
    {
      ref: triggerRef,
      variant,
      tone,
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
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
    label === void 0 || label === null ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_dsh_client_ui_primitives5.Tooltip, { label: tooltip ?? "\u66F4\u591A\u64CD\u4F5C", side: "bottom", portal: true, children: trigger }) : trigger,
    open ? (0, import_react_dom2.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "div",
        {
          ref: menuRef,
          id: menuId,
          role: "menu",
          "aria-label": tooltip ?? "\u64CD\u4F5C\u83DC\u5355",
          className: "wb-ui wb-menu",
          style,
          ...menuData ?? {},
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/menu.tsx:151:9:div",
          children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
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
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/menu.tsx:161:13:button",
              children: [
                item.icon ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "wb-menu__item-icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/menu.tsx:173:28:span", children: item.icon }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "wb-menu__item-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui/menu.tsx:174:15:span", children: item.label })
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

// ../../shared/workbench-ui/client/ui.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var PageShell2 = PageShell;
var PageHeader2 = PageHeader;
var PageBody2 = PageBody;
var Button3 = Button;
var IconButton3 = IconButton;
var Pressable3 = Pressable;
var Segmented2 = Segmented;
var SearchField3 = SearchField;
var Input3 = Input;
var TextArea3 = TextArea;
var Checkbox3 = Checkbox;
var MenuButton2 = MenuButton;
var StatsStrip2 = StatsStrip;
var NavRow2 = NavRow;
var Dialog2 = Dialog;
var ConfirmDialog2 = ConfirmDialog;
var SideSheet2 = SideSheet;
var Chip2 = Chip;
var Banner2 = Banner;
var EmptyState2 = EmptyState;
var Skeleton2 = Skeleton;
var SkeletonRows2 = SkeletonRows;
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
  minMenuWidth = DEFAULT_SELECT_MENU_MIN_WIDTH,
  id,
  title
}) {
  const autoId = (0, import_react5.useId)();
  const uid = id ?? autoId;
  const labelId = `${uid}-label`;
  const menuId = `${uid}-listbox`;
  const triggerRef = (0, import_react5.useRef)(null);
  const menuRef = (0, import_react5.useRef)(null);
  const [open, setOpen] = (0, import_react5.useState)(false);
  const [menuStyle, setMenuStyle] = (0, import_react5.useState)({});
  const optionsList = (0, import_react5.useMemo)(() => options, [options]);
  const selectedIndex = optionsList.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? optionsList[selectedIndex] : null;
  const [activeIndex, setActiveIndex] = (0, import_react5.useState)(-1);
  const enabledIndexes = (0, import_react5.useMemo)(() => enabledOptionIndexes(optionsList), [optionsList]);
  const typeaheadRef = (0, import_react5.useRef)("");
  const typeaheadTimer = (0, import_react5.useRef)(null);
  const reposition = (0, import_react5.useCallback)(() => {
    const trigger2 = triggerRef.current;
    if (!trigger2) return;
    setMenuStyle(selectMenuStyle(
      trigger2.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      { align, minWidth: minMenuWidth }
    ));
  }, [align, minMenuWidth]);
  const close = (0, import_react5.useCallback)((focusTrigger = false) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);
  (0, import_react5.useEffect)(() => {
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
  (0, import_react5.useEffect)(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);
  (0, import_react5.useEffect)(() => {
    if (!open || activeIndex < 0) return;
    const node = menuRef.current?.querySelector(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);
  const initialActive = () => initialActiveOptionIndex(optionsList, selectedIndex, enabledIndexes);
  const openMenu = () => {
    if (disabled) return;
    setActiveIndex(initialActive());
    reposition();
    setOpen(true);
  };
  const moveActive = (step) => {
    const next = moveActiveOptionIndex(enabledIndexes, activeIndex, step);
    if (next !== null) setActiveIndex(next);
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
      typeaheadRef.current = nextTypeaheadQuery(typeaheadRef.current, key);
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = setTimeout(() => {
        typeaheadRef.current = "";
      }, TYPEAHEAD_RESET_MS);
      const match = matchTypeaheadOption(optionsList, enabledIndexes, typeaheadRef.current);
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
  const trigger = /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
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
      title,
      onClick: () => {
        if (open) close(true);
        else openMenu();
      },
      onKeyDown: onTriggerKeyDown,
      ...triggerData ?? {},
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:332:5:button",
      children: [
        variant !== "field" && label ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:356:39:span", children: label }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__value", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:357:7:span", children: selected ? selected.label : placeholder }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconChevronDownOutlineRegular, { size: 14, className: "wb-select__chevron", "aria-hidden": "true" })
      ]
    }
  );
  const field = variant === "field" ? /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: `wb-field ${error ? "has-error" : ""} ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:363:5:div", children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-field__label", id: labelId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:364:16:span", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "wb-select-wrap wb-select-wrap--field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:365:7:div", children: trigger }),
    hint ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "wb-field__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:366:15:p", children: hint }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "wb-field__error", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:367:16:p", children: error }) : null
  ] }) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: `wb-select-wrap ${className}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:370:5:div", children: trigger });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [
    field,
    open ? (0, import_react_dom3.createPortal)(
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "div",
        {
          ref: menuRef,
          id: menuId,
          role: "listbox",
          "aria-label": ariaLabel,
          className: "wb-ui wb-select__menu",
          style: menuStyle,
          ...menuData ?? {},
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:377:9:div",
          children: optionsList.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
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
                "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:390:15:button",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "wb-select__option-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui.tsx:405:17:span", children: option.label }),
                  isSelected ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconCheckOutlineRegular, { size: 14, className: "wb-select__option-check", "aria-hidden": "true" }) : null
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

// ../../shared/workbench-ui/client/api.ts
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
  async function api4(path, options) {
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
  return api4;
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

// ../../shared/workbench-ui/client/ui-mode.tsx
var import_react6 = require("react");
var import_jsx_runtime7 = require("react/jsx-runtime");
var DEFAULT_UI_MODE = "user";
var GLOBAL_UI_MODE_STORAGE_KEY = "no996.workbench.ui-mode.global.v1";
var GLOBAL_UI_MODE_EVENT = "no996.workbench.ui-mode.change";
var UI_MODE_OPTIONS = [
  { value: "user", label: "\u7528\u6237\u6A21\u5F0F" },
  { value: "developer", label: "\u5F00\u53D1\u8005\u6A21\u5F0F" }
];
var MODE_DESCRIPTIONS = {
  user: "\u53EA\u663E\u793A\u65E5\u5E38\u4F7F\u7528\u9700\u8981\u7684\u5165\u53E3\u3002\u7528\u5206\u7C7B\u67E5\u770B\u3001\u786E\u8BA4\u8BB0\u5FC6\uFF0C\u6216\u7528\u6807\u7B7E\u9875\u6D4F\u89C8\u77E5\u8BC6\u548C\u9879\u76EE\uFF1B\u8BBE\u7F6E\u6536\u5728\u53F3\u4E0A\u89D2\u9F7F\u8F6E\u91CC\u3002",
  developer: "\u5C55\u5F00\u5B8C\u6574\u6761\u76EE\u7BA1\u7406\u3001\u6570\u636E\u6839\u3001\u5F15\u64CE\u4E0E\u540C\u6B65\u72B6\u6001\u3001\u7ED1\u5B9A\u3001\u539F\u59CB\u5BA1\u8BA1\u7B49\u9AD8\u7EA7\u4FE1\u606F\uFF0C\u4FBF\u4E8E\u6392\u67E5\u548C\u6DF1\u5EA6\u914D\u7F6E\u3002"
};
function parseUiMode(value) {
  return value === "developer" ? "developer" : "user";
}
function uiModeStorageKey(plugin) {
  return `no996.workbench.ui-mode.${plugin}.v1`;
}
var GLOBAL_UI_MODE_LEGACY_KEYS = [
  uiModeStorageKey("memory"),
  uiModeStorageKey("knowledge")
];
var LEGACY_KEY_SET = new Set(GLOBAL_UI_MODE_LEGACY_KEYS);
function browserStorage() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
var sessionFallback;
var subscribers = /* @__PURE__ */ new Set();
var bridgeAttached = false;
var bridgeCustom = null;
var bridgeStorage = null;
var MODULE_TOKEN = {};
function notifySubscribers() {
  for (const listener of Array.from(subscribers)) {
    try {
      listener();
    } catch {
    }
  }
}
function onCustomEvent(event) {
  const detail = event.detail;
  if (detail && detail.source === MODULE_TOKEN) return;
  if (detail && (detail.mode === "user" || detail.mode === "developer")) {
    sessionFallback = detail.mode;
  }
  notifySubscribers();
}
function onStorageEvent(event) {
  if (event.key === null) {
    sessionFallback = void 0;
    notifySubscribers();
    return;
  }
  if (event.key === GLOBAL_UI_MODE_STORAGE_KEY) {
    sessionFallback = void 0;
    notifySubscribers();
    return;
  }
  if (LEGACY_KEY_SET.has(event.key)) notifySubscribers();
}
function attachBridge() {
  if (bridgeAttached || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
  bridgeAttached = true;
  bridgeCustom = onCustomEvent;
  bridgeStorage = onStorageEvent;
  window.addEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom);
  window.addEventListener("storage", bridgeStorage);
}
function detachBridge() {
  if (!bridgeAttached) return;
  bridgeAttached = false;
  if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
    if (bridgeCustom) window.removeEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom);
    if (bridgeStorage) window.removeEventListener("storage", bridgeStorage);
  }
  bridgeCustom = null;
  bridgeStorage = null;
}
function subscribeGlobalUiMode(listener) {
  if (typeof listener !== "function") return () => {
  };
  subscribers.add(listener);
  attachBridge();
  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0) detachBridge();
  };
}
function dispatchGlobalModeChange(mode) {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function" || typeof window.CustomEvent !== "function") return;
  try {
    window.dispatchEvent(new window.CustomEvent(GLOBAL_UI_MODE_EVENT, {
      detail: { source: MODULE_TOKEN, mode }
    }));
  } catch {
  }
}
function resolveGlobalUiMode(store) {
  try {
    const rawGlobal = store.getItem(GLOBAL_UI_MODE_STORAGE_KEY);
    if (rawGlobal === "user" || rawGlobal === "developer") return rawGlobal;
    if (rawGlobal !== null && rawGlobal !== void 0) return DEFAULT_UI_MODE;
    let legacyUser = false;
    for (const key of GLOBAL_UI_MODE_LEGACY_KEYS) {
      const legacy = store.getItem(key);
      if (legacy === "developer") return "developer";
      if (legacy === "user") legacyUser = true;
    }
    return legacyUser ? "user" : DEFAULT_UI_MODE;
  } catch {
    return DEFAULT_UI_MODE;
  }
}
function readGlobalUiMode(store) {
  if (store !== void 0) {
    if (store === null) return DEFAULT_UI_MODE;
    return resolveGlobalUiMode(store);
  }
  if (sessionFallback !== void 0) return sessionFallback;
  const storage = browserStorage();
  if (!storage) return DEFAULT_UI_MODE;
  return resolveGlobalUiMode(storage);
}
function writeGlobalUiMode(mode, store) {
  const normalized = parseUiMode(mode);
  if (store !== void 0) {
    if (store === null) return;
    try {
      store.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized);
    } catch {
    }
    return;
  }
  const storage = browserStorage();
  let saved = false;
  try {
    if (storage) {
      storage.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized);
      saved = true;
    }
  } catch {
    saved = false;
  }
  sessionFallback = saved ? void 0 : normalized;
  notifySubscribers();
  dispatchGlobalModeChange(normalized);
}
var getGlobalUiModeSnapshot = () => readGlobalUiMode();
var getGlobalUiModeServerSnapshot = () => DEFAULT_UI_MODE;
function useGlobalUiMode() {
  const mode = (0, import_react6.useSyncExternalStore)(
    subscribeGlobalUiMode,
    getGlobalUiModeSnapshot,
    getGlobalUiModeServerSnapshot
  );
  const update = (0, import_react6.useCallback)((next) => {
    writeGlobalUiMode(parseUiMode(next));
  }, []);
  return [mode, update];
}
function useUiMode(_key) {
  return useGlobalUiMode();
}
function UiModeSwitch({
  mode,
  onChange,
  pluginLabel,
  idPrefix = "wb",
  scopeNote
}) {
  const titleId = `${idPrefix}-ui-mode-title`;
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("section", { className: "wb-mode-card", "data-wb-mode-switch": "", "data-wb-ui-mode": mode, "aria-labelledby": titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:322:5:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:323:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__title-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:324:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("h2", { className: "wb-section-title", id: titleId, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:325:11:h2", children: "\u4F7F\u7528\u6A21\u5F0F" }),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(Chip2, { tone: mode === "developer" ? "warn" : "ok", children: mode === "developer" ? "\u9AD8\u7EA7\u89C6\u56FE" : "\u9ED8\u8BA4" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("p", { className: "wb-mode-card__description", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:328:9:p", children: MODE_DESCRIPTIONS[mode] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { className: "wb-mode-card__controls", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:330:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        Segmented2,
        {
          value: mode,
          options: UI_MODE_OPTIONS.map((option) => ({
            ...option,
            data: { "data-wb-mode-option": option.value }
          })),
          onChange: (next) => onChange(parseUiMode(next)),
          ariaLabel: "\u4F7F\u7528\u6A21\u5F0F",
          size: "sm"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { className: "wb-mode-card__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/shared/workbench-ui/client/ui-mode.tsx:341:9:span", children: scopeNote ?? `\u5168\u5DE5\u4F5C\u53F0\u5171\u7528\u8FD9\u4E00\u663E\u793A\u504F\u597D\uFF1A\u53EA\u6539\u53D8\u754C\u9762\u663E\u793A\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u6216\u4E0A\u4F20${pluginLabel}\u6570\u636E\u3002` })
    ] })
  ] });
}

// src/client/styles.css
var styles_default = '/* \u77E5\u8BC6\u5E93\u63D2\u4EF6 UI v3\uFF1A\u53EA\u4F7F\u7528\u5171\u4EAB .wb-ui \u8BED\u4E49\u4EE4\u724C\uFF0C\u6240\u6709\u9009\u62E9\u5668\u9650\u5B9A\u5728\u81EA\u6709 .nkb-* / .wb-* \u7C7B\u540D\u4E0B\u3002\n * \u4E0D\u5199\u6B7B\u989C\u8272\uFF0C\u4E0D\u4FEE\u6539 :root / body\uFF0C\u4E0D\u4FDD\u7559\u65E7\u9875\u5934\u4E0E\u9875\u811A\u6837\u5F0F\u3002 */\n\n.nkb-root,\n.nkb-side,\n.nkb-reader-root {\n  --nkb-bg: var(--wb-bg);\n  --nkb-surface: var(--wb-surface);\n  --nkb-surface-2: var(--wb-surface-2);\n  --nkb-fg: var(--wb-fg);\n  --nkb-fg-2: var(--wb-fg-2);\n  --nkb-muted: var(--wb-muted);\n  --nkb-border: var(--wb-border);\n  --nkb-border-strong: var(--wb-border-strong);\n  --nkb-border-stronger: var(--wb-border-stronger);\n  --nkb-accent: var(--wb-accent);\n  --nkb-accent-soft: var(--wb-accent-soft);\n  --nkb-ok: var(--wb-ok);\n  --nkb-ok-soft: var(--wb-ok-soft);\n  --nkb-warn: var(--wb-warn);\n  --nkb-warn-soft: var(--wb-warn-soft);\n  --nkb-danger: var(--wb-danger);\n  --nkb-danger-soft: var(--wb-danger-soft);\n  --nkb-hover: var(--wb-hover);\n  --nkb-focus: var(--wb-focus);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.nkb-root *,\n.nkb-root *::before,\n.nkb-root *::after,\n.nkb-side *,\n.nkb-side *::before,\n.nkb-side *::after,\n.nkb-reader-root *,\n.nkb-reader-root *::before,\n.nkb-reader-root *::after {\n  box-sizing: border-box;\n}\n\n:where(.nkb-root, .nkb-side, .nkb-reader-root) :where(button, input, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n/* ------------------------------- shared bits ------------------------------ */\n\n.nkb-banners {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  flex: none;\n}\n\n.nkb-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-muted {\n  color: var(--nkb-muted);\n}\n\n.nkb-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-label {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  min-width: 0;\n}\n\n.nkb-check {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  min-width: 0;\n}\n\n.nkb-status {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 20px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n}\n\n.nkb-status::before {\n  content: "";\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--nkb-muted);\n  flex: none;\n}\n\n.nkb-status--ok {\n  color: var(--nkb-fg-2);\n}\n\n.nkb-status--ok::before {\n  background: var(--nkb-ok);\n}\n\n.nkb-status--warn {\n  color: var(--nkb-warn);\n}\n\n.nkb-status--warn::before {\n  background: var(--nkb-warn);\n}\n\n.nkb-status--danger {\n  color: var(--nkb-danger);\n}\n\n.nkb-status--danger::before {\n  background: var(--nkb-danger);\n}\n\n.nkb-status--header {\n  flex: none;\n}\n\n/* ------------------------------- surfaces -------------------------------- */\n\n.nkb-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n  padding: 14px 16px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n}\n\n.nkb-panel--target {\n  border-color: var(--nkb-accent);\n}\n\n.nkb-panel__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-panel__head h2 {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-panel__note {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-tabpanel {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-tabpanel--fill {\n  flex: 1 1 auto;\n  min-height: 0;\n}\n\n/* ------------------------------- overview -------------------------------- */\n\n.nkb-overview {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-ov-rows {\n  min-width: 0;\n}\n\n.nkb-overview-empty {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n}\n\n.nkb-ov-more {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ov-more > summary {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  min-height: 26px;\n  color: var(--nkb-muted);\n  cursor: pointer;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-ov-more > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-ov-more__body {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 6px;\n}\n\n.nkb-ov-more__hint {\n  flex: 1 1 260px;\n  min-width: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n/* --------------------------------- guide --------------------------------- */\n\n.nkb-guide {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-guide__panel {\n  max-width: 920px;\n  padding: 20px 22px;\n  gap: 16px;\n}\n\n.nkb-guide__head {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-guide__title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-guide__lead {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  max-width: 72ch;\n}\n\n.nkb-guide__steps {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n}\n\n.nkb-guide__step {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  padding: 12px 0;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-guide__num {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  flex: none;\n  border: 1px solid var(--nkb-border-strong);\n  border-radius: 50%;\n  background: var(--nkb-surface);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-xs);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-guide__step-body {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nkb-guide__label {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.45;\n}\n\n.nkb-guide__path-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-guide__path {\n  flex: 1 1 240px;\n  min-width: 0;\n  padding: 6px 10px;\n  border: 1px solid var(--nkb-border);\n  border-radius: 8px;\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  font-size: 12px;\n  overflow-wrap: anywhere;\n}\n\n.nkb-guide__path.is-empty {\n  color: var(--nkb-muted);\n  font-family: inherit;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-guide__dirs {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-guide__dirs > summary {\n  cursor: pointer;\n  width: fit-content;\n  color: var(--nkb-fg-2);\n  line-height: 1.6;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-guide__dirs > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-guide__dirs ul {\n  margin: 6px 0 0;\n  padding-left: 18px;\n  columns: 2;\n  column-gap: 24px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.7;\n}\n\n.nkb-guide__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-guide__hint {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- setup --------------------------------- */\n\n.nkb-setup {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-setup__panel {\n  max-width: 960px;\n  padding: 18px 20px;\n  gap: 14px;\n}\n\n.nkb-setup__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 14px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-setup__headcopy {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  flex: 1 1 320px;\n  min-width: 0;\n}\n\n.nkb-setup__title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-setup__lead {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n  max-width: 72ch;\n}\n\n.nkb-setup__form {\n  display: flex;\n  align-items: flex-end;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-setup__inputwrap {\n  flex: 1 1 420px;\n  min-width: 0;\n}\n\n.nkb-setup__hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-setup__confirm {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-preview {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding-top: 12px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-preview__summary {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nkb-preview__counts {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nkb-preview__hint {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nkb-dir-list {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-dir {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 8px 2px;\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-dir__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.nkb-dir__name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-dir--conflict .nkb-dir__name {\n  color: var(--nkb-danger);\n}\n\n.nkb-dir__desc {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------ loading/error ----------------------------- */\n\n.nkb-loading {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-loading__stats {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  border-top: 1px solid var(--nkb-border);\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-loading__stat {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 18px 24px;\n  border-left: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-loading__stat:first-child {\n  border-left: 0;\n  padding-left: 2px;\n}\n\n.nkb-loading__text {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-error {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-error__panel {\n  max-width: 720px;\n  padding: 8px;\n}\n\n/* ------------------------------ home content ------------------------------ */\n\n.nkb-home-section,\n.nkb-home-projects,\n.nkb-home-boards {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-home-doc {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  padding: 10px 12px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-home-doc__path {\n  min-width: 0;\n  color: var(--nkb-fg-2);\n}\n\n.nkb-grid--two {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n  padding: 14px 16px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n}\n\n.nkb-card__head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-card__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-fields {\n  margin: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-field {\n  display: grid;\n  grid-template-columns: 70px minmax(0, 1fr);\n  gap: 10px;\n  align-items: baseline;\n  min-width: 0;\n}\n\n.nkb-field dt {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-field dd {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n  min-width: 0;\n}\n\n.nkb-fields--skills {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 6px 24px;\n}\n\n.nkb-fields--skills .nkb-field {\n  grid-template-columns: 92px minmax(0, 1fr);\n}\n\n.nkb-field-label {\n  flex: none;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-delivery-none {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-drafts {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-drafts__title {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-draft-link {\n  font-size: var(--wb-fs-sm);\n  white-space: normal;\n  text-align: left;\n  overflow-wrap: anywhere;\n}\n\n.nkb-board-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-board {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 3px;\n  min-width: 0;\n  padding: 11px 13px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface);\n  color: var(--nkb-fg);\n  cursor: pointer;\n  transition: background 0.14s ease, border-color 0.14s ease;\n}\n\n.nkb-board:hover {\n  background: var(--nkb-surface-2);\n  border-color: var(--nkb-border-strong);\n}\n\n.nkb-board__name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-board__desc {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------- compact projects / settings ------------------- */\n\n.nkb-home-projects__list {\n  gap: 0;\n  padding: 0;\n  overflow: hidden;\n}\n\n.nkb-home-project-row {\n  display: grid;\n  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px 20px;\n  padding: 12px 16px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-home-project-row:first-child {\n  border-top: 0;\n}\n\n.nkb-home-project-row:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-home-project-row__main {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-home-project-row__title-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-home-project-row__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-home-project-row__goal {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-home-project-row__delivery {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-home-project-row__label {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.4;\n}\n\n.nkb-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  width: 100%;\n  max-width: 960px;\n  min-width: 0;\n}\n\n.nkb-settings .wb-mode-card {\n  flex: none;\n}\n\n.nkb-settings__card {\n  gap: 14px;\n}\n\n.nkb-settings__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 16px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-settings__head > div {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-settings__head h2 {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-settings__facts {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  margin: 0;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-settings__facts--two {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  column-gap: 28px;\n}\n\n.nkb-settings__fact {\n  display: grid;\n  grid-template-columns: 112px minmax(0, 1fr);\n  align-items: baseline;\n  gap: 12px;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-settings__fact dt {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-settings__fact dd {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n  min-width: 0;\n}\n\n.nkb-settings__path {\n  display: inline-block;\n  max-width: 100%;\n  padding: 4px 8px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-sm);\n  background: var(--nkb-surface-2);\n}\n\n.nkb-settings__path.is-empty {\n  color: var(--nkb-muted);\n  font-family: inherit;\n}\n\n.nkb-settings__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n/* -------------------------------- library -------------------------------- */\n\n.nkb-library {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n}\n\n.nkb-category-bar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  padding: 8px 12px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-category-bar__text {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-category-bar__hint {\n  color: var(--nkb-muted);\n}\n\n.nkb-library__split {\n  display: grid;\n  grid-template-columns: 256px minmax(0, 1fr);\n  gap: 12px;\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n}\n\n.nkb-library__side,\n.nkb-library__main {\n  padding: 0;\n  gap: 0;\n  overflow: hidden;\n  min-height: 0;\n}\n\n.nkb-library__side {\n  display: flex;\n  flex-direction: column;\n  background: var(--nkb-surface);\n}\n\n.nkb-library__main {\n  display: flex;\n  flex-direction: column;\n  background: var(--nkb-surface);\n}\n\n.nkb-library__sidehead {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n  padding: 10px 10px 8px;\n  min-width: 0;\n}\n\n.nkb-library__sidehead .wb-search {\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nkb-library__tools {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  flex: none;\n  padding: 0 10px 8px;\n  min-width: 0;\n}\n\n.nkb-library__tools .wb-check,\n.nkb-library__tools .nkb-check {\n  margin-right: auto;\n}\n\n.nkb-search__hint {\n  margin: 0;\n  padding: 0 10px 8px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n  flex: none;\n}\n\n.nkb-library__tree {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 6px 6px 10px;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-library__resultshead {\n  padding: 6px 6px 4px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-tree {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n\n.nkb-tree__group {\n  min-width: 0;\n}\n\n.nkb-tree__row,\n.nkb-tree__file {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  min-height: 30px;\n  padding: 4px 8px;\n  border-radius: 7px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  transition: background 0.14s ease, color 0.14s ease;\n}\n\n.nkb-tree__row:hover,\n.nkb-tree__file:hover {\n  background: var(--nkb-hover);\n  color: var(--nkb-fg);\n}\n\n.nkb-tree__file {\n  padding-left: 28px;\n  position: relative;\n}\n\n.nkb-tree__file[aria-current="true"] {\n  background: var(--nkb-accent-soft);\n  color: var(--nkb-fg);\n  font-weight: 500;\n  box-shadow: inset 3px 0 0 var(--nkb-accent);\n}\n\n.nkb-tree__chevron {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 14px;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__folder {\n  display: inline-flex;\n  align-items: center;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__name {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-tree__count {\n  flex: none;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-tree__children {\n  margin-left: 14px;\n  padding-left: 2px;\n  border-left: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-tree__filemark {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-tree__file[aria-current="true"] .nkb-tree__filemark {\n  color: var(--nkb-accent);\n}\n\n.nkb-tree__filelabel {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-results {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nkb-result {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  width: 100%;\n  padding: 8px;\n  border-radius: 8px;\n  min-width: 0;\n  transition: background 0.14s ease;\n}\n\n.nkb-result:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-result__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-result__rel {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-weight: 400;\n  overflow-wrap: anywhere;\n}\n\n.nkb-result__excerpt {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- editor --------------------------------- */\n\n.nkb-editor-empty {\n  flex: 1 1 auto;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 0;\n  padding: 24px;\n}\n\n.nkb-editor {\n  display: flex;\n  flex-direction: column;\n  flex: 1 1 auto;\n  gap: 8px;\n  min-height: 0;\n  min-width: 0;\n  padding: 12px 20px 16px;\n  overflow: hidden;\n}\n\n.nkb-editor__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-editor__title {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex: 1 1 220px;\n  min-width: 0;\n}\n\n.nkb-crumb {\n  display: flex;\n  align-items: center;\n  min-width: 0;\n  overflow: hidden;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  white-space: nowrap;\n}\n\n.nkb-crumb__part {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n  flex: none;\n}\n\n.nkb-crumb__part:last-child {\n  flex: 0 1 auto;\n}\n\n.nkb-crumb__sep {\n  color: var(--nkb-muted);\n}\n\n.nkb-crumb__dir {\n  color: var(--nkb-muted);\n}\n\n.nkb-crumb__leaf {\n  color: var(--nkb-fg);\n  font-weight: 500;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.nkb-editor__actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  flex: none;\n}\n\n.nkb-editor__statusline {\n  display: flex;\n  align-items: center;\n  gap: 4px 10px;\n  flex-wrap: wrap;\n  flex: none;\n  padding: 0 2px 6px;\n  min-width: 0;\n}\n\n.nkb-editor__metaitem {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  white-space: nowrap;\n}\n\n.nkb-editor__loading {\n  padding: 10px 0;\n  flex: none;\n}\n\n.nkb-editor__notice {\n  padding: 8px 0;\n  flex: none;\n}\n\n.nkb-editor__read {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 4px 2px 24px;\n}\n\n.nkb-editor__read .nkb-reader {\n  width: 100%;\n  max-width: 780px;\n}\n\n.nkb-editor__field {\n  flex: 1 1 auto;\n  min-height: 0;\n  gap: 0;\n}\n\n.nkb-editor__field .wb-textarea {\n  flex: 1 1 auto;\n}\n\n.nkb-editor__foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  flex: none;\n  padding-top: 10px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-editor__hint {\n  flex: 1 1 280px;\n  min-width: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-editor__footactions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  flex: none;\n}\n\n/* -------------------------------- projects ------------------------------- */\n\n.nkb-projects-wrap {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nkb-tab-head {\n  display: flex;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 10px 16px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-tab-head__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  flex: 1 1 360px;\n  min-width: 0;\n}\n\n.nkb-tab-title {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.nkb-tab-lead {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  max-width: 72ch;\n}\n\n.nkb-projects {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-project {\n  gap: 12px;\n  padding: 16px 18px;\n}\n\n.nkb-project__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-project__heading {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nkb-project__name {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project__meta {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project__delivery {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding-top: 10px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-delivery-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-details {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-details > summary {\n  cursor: pointer;\n  width: fit-content;\n  color: var(--nkb-muted);\n  line-height: 1.6;\n  border-radius: var(--wb-radius-sm);\n}\n\n.nkb-details > summary:hover {\n  color: var(--nkb-fg);\n}\n\n.nkb-plain-list {\n  margin: 6px 0 0;\n  padding-left: 18px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.7;\n}\n\n/* --------------------------------- skills -------------------------------- */\n\n.nkb-skill-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-skill {\n  gap: 10px;\n}\n\n.nkb-skill__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-skill__name {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  color: var(--nkb-fg-2);\n}\n\n.nkb-skill__name h2 {\n  margin: 0;\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-skill__desc {\n  margin: 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-base);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- recent -------------------------------- */\n\n.nkb-recent__heading {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  flex: 1 1 260px;\n  min-width: 0;\n}\n\n.nkb-sync-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  padding: 10px 0;\n  border-top: 1px solid var(--nkb-border);\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-sync-item {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  padding: 2px 12px;\n  border-left: 1px solid var(--nkb-border);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-sync-item:first-child {\n  border-left: 0;\n  padding-left: 2px;\n}\n\n.nkb-sync-label {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nkb-changes {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-change {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 36px;\n  padding: 6px 2px;\n  border-bottom: 1px solid var(--nkb-border);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.45;\n  min-width: 0;\n}\n\n.nkb-change__rel {\n  flex: 1 1 auto;\n  min-width: 0;\n  color: var(--nkb-fg-2);\n  text-align: left;\n  overflow-wrap: anywhere;\n  white-space: normal;\n}\n\n.nkb-change__rev,\n.nkb-change__time {\n  flex: none;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n/* ------------------------------ conversation ----------------------------- */\n\n.nkb-side {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 12px 14px;\n  min-width: 0;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side--overlay {\n  padding: 14px;\n}\n\n.nkb-side__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-side__title {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nkb-side__meta {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-side__note {\n  margin: 0;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__loading {\n  padding: 2px 0;\n}\n\n.nkb-side__empty {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  min-width: 0;\n}\n\n.nkb-side__field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-side__label {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n}\n\n.nkb-side__selectwrap {\n  display: flex;\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-side__select {\n  width: 100%;\n  justify-content: space-between;\n  height: var(--wb-control-h-sm);\n  border-radius: 8px;\n  padding: 0 8px 0 10px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side__project {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface);\n  min-width: 0;\n}\n\n.nkb-side__project-name {\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__row {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  min-width: 0;\n}\n\n.nkb-side__rowlabel {\n  flex: none;\n  color: var(--nkb-muted);\n}\n\n.nkb-side__value {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__link {\n  font-size: var(--wb-fs-sm);\n  white-space: normal;\n  text-align: left;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__muted {\n  color: var(--nkb-muted);\n}\n\n.nkb-side__hint {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-side__update {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding: 7px 9px;\n  border: 1px solid color-mix(in srgb, var(--nkb-warn) 30%, transparent);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-warn-soft);\n  color: var(--nkb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-side__section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-side__pins {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-side__pin {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-side__pin-link {\n  flex: 1 1 auto;\n  min-width: 0;\n  font-size: var(--wb-fs-sm);\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.nkb-side__picker {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--nkb-surface-2);\n  min-width: 0;\n}\n\n.nkb-side__filelist {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  max-height: 220px;\n  overflow: auto;\n  min-width: 0;\n}\n\n.nkb-side__filerow {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-side__filename {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.5;\n}\n\n.nkb-side__quick {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  padding-top: 6px;\n  border-top: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-side__quicklink {\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-side__footer {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n/* ------------------------------ right reader ----------------------------- */\n\n.nkb-reader-root {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  min-width: 0;\n  background: var(--nkb-bg);\n}\n\n.nkb-reader-root__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex: none;\n  padding: 10px 12px;\n  border-bottom: 1px solid var(--nkb-border);\n  min-width: 0;\n}\n\n.nkb-reader-root__path {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-reader-root__body {\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 14px 16px 24px;\n  min-width: 0;\n}\n\n.nkb-reader-root__body .nkb-reader {\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-reader-root__body .wb-banner,\n.nkb-reader-root__body .wb-empty {\n  margin-top: 4px;\n}\n\n.nkb-reader-title {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* ------------------------------- responsive ------------------------------ */\n\n@media (max-width: 1080px) {\n  .nkb-board-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 960px) {\n  .nkb-status--header .nkb-status__text {\n    display: none;\n  }\n\n  .nkb-status--header {\n    gap: 0;\n  }\n\n  .nkb-sync.wb-btn {\n  width: 36px;\n}\n\n  \n\n  .nkb-sync-btn__label {\n    display: none;\n  }\n\n  .nkb-sync-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 10px 0;\n  }\n\n  .nkb-sync-item:nth-child(3) {\n    border-left: 0;\n    padding-left: 2px;\n  }\n\n  .nkb-sync-item {\n    padding: 2px 12px;\n  }\n\n  .nkb-fields--skills {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 900px) {\n  .nkb-library__split {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-library[data-nkb-view="list"] .nkb-library__main {\n    display: none;\n  }\n\n  .nkb-library[data-nkb-view="detail"] .nkb-library__side {\n    display: none;\n  }\n\n  .nkb-library__side,\n  .nkb-library__main {\n    min-height: 0;\n    height: 100%;\n  }\n\n  .nkb-grid--two {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-board-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 700px) {\n  .nkb-loading__stats {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-loading__stat {\n    border-left: 0;\n    border-top: 1px solid var(--nkb-border);\n    padding: 12px 2px;\n  }\n\n  .nkb-loading__stat:first-child {\n    border-top: 0;\n  }\n\n  .nkb-field {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 1px;\n  }\n\n  .nkb-fields--skills .nkb-field {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-board-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-sync-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-sync-item,\n  .nkb-sync-item:nth-child(3) {\n    border-left: 0;\n    padding-left: 2px;\n  }\n\n  .nkb-editor {\n    padding: 10px 12px 12px;\n  }\n\n  .nkb-guide__dirs ul {\n    columns: 1;\n  }\n\n  .nkb-side__filelist {\n    max-height: 180px;\n  }\n\n  .nkb-change {\n    align-items: flex-start;\n    flex-wrap: wrap;\n  }\n\n  .nkb-change__rel {\n    flex-basis: 100%;\n    order: 3;\n  }\n}\n\n@media (max-width: 560px) {\n  .nkb-board-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 960px) {\n  .nkb-home-project-row {\n    grid-template-columns: minmax(0, 1fr) auto;\n    gap: 8px 12px;\n  }\n\n  .nkb-home-project-row__delivery {\n    grid-column: 1 / -1;\n    grid-row: 2;\n  }\n\n  .nkb-home-project-row > .wb-btn {\n    grid-column: 2;\n    grid-row: 1;\n  }\n}\n\n@media (max-width: 700px) {\n  .nkb-settings__facts--two {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-settings__fact {\n    grid-template-columns: 92px minmax(0, 1fr);\n    gap: 10px;\n  }\n}\n\n/* --------------------- project hall / detail / skills / recent --------------------- */\n\n.nkb-root .nkb-body {\n  padding-inline: clamp(16px, 2.45vw, 28px);\n}\n\n.nkb-home-project-head,\n.nkb-home-project-line {\n  display: grid;\n  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.5fr) minmax(0, 1.25fr) 20px;\n  gap: 16px;\n  align-items: center;\n}\n\n.nkb-home-project-head {\n  background: var(--nkb-surface-2);\n  border-radius: var(--wb-radius-md);\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  padding: 8px 12px;\n}\n\n.nkb-home-project-line {\n  width: 100%;\n  padding: 14px 12px;\n  border-bottom: 1px solid var(--nkb-border);\n  text-align: left;\n}\n\n.nkb-home-project-line:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-home-project-line__name {\n  font-weight: var(--wb-weight-strong);\n  overflow-wrap: anywhere;\n}\n\n.nkb-home-project-line__goal {\n  color: var(--nkb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nkb-home-project-line__delivery {\n  color: var(--nkb-accent);\n  overflow-wrap: anywhere;\n}\n\n.nkb-home-project-line__delivery--missing {\n  color: var(--nkb-danger);\n}\n\n.nkb-home-project-line__delivery--none {\n  color: var(--nkb-muted);\n}\n\n.nkb-home-project-line__arrow {\n  color: var(--nkb-muted);\n  font-size: 18px;\n  text-align: right;\n}\n\n.nkb-project-hall-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 16px;\n  margin-top: 4px;\n}\n\n.nkb-project-count {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n}\n\n.nkb-project-tools {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n\n.nkb-project-filters {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-wrap: wrap;\n}\n\n.nkb-project-filter {\n  min-height: 30px;\n  padding: 5px 12px;\n  border-radius: var(--wb-radius-sm);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-filter:hover {\n  background: var(--nkb-hover);\n}\n\n.nkb-project-filter[aria-pressed="true"] {\n  background: var(--nkb-accent-soft);\n  color: var(--nkb-accent);\n  font-weight: var(--wb-weight-strong);\n}\n\n.nkb-project-tools__right {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  margin-left: auto;\n}\n\n.nkb-project-deck {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 16px;\n}\n\n.nkb-project-unit {\n  position: relative;\n  display: flex;\n  min-width: 0;\n}\n\n.nkb-project-hall-card {\n  display: flex;\n  flex-direction: column;\n  width: 100%;\n  min-width: 0;\n  padding: 19px 20px 15px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  text-align: left;\n}\n\n.nkb-project-hall-card:hover {\n  border-color: color-mix(in srgb, var(--nkb-accent) 55%, var(--nkb-border));\n}\n\n.nkb-project-hall-card__tag {\n  align-self: flex-start;\n  padding: 2px 8px;\n  border-radius: var(--wb-radius-sm);\n  background: var(--nkb-surface-2);\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-xs);\n}\n\n.nkb-project-hall-card__name {\n  margin: 10px 26px 4px 0;\n  font-size: var(--wb-fs-lg);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-hall-card__goal {\n  margin-bottom: 17px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-hall-card__now {\n  display: block;\n  width: 100%;\n  margin-top: auto;\n  padding-top: 12px;\n  border-top: 1px solid var(--nkb-border);\n  min-height: 88px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-hall-card__nowrow {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 5px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nkb-project-hall-card__label::before {\n  content: "";\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  margin-right: 7px;\n  border-radius: 50%;\n  background: var(--nkb-ok);\n  vertical-align: 1px;\n}\n\n.nkb-project-hall-card__nowrow time {\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n.nkb-project-star {\n  position: absolute;\n  top: 10px;\n  right: 11px;\n  min-width: 34px;\n  min-height: 34px;\n  padding: 3px 7px;\n  color: var(--nkb-muted);\n  font-size: 21px;\n  line-height: 1.2;\n}\n\n.nkb-project-star.is-starred {\n  color: var(--nkb-accent);\n}\n\n.nkb-project-nomatch {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding: 18px 4px;\n}\n\n.nkb-project-detail {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  max-width: 1180px;\n  width: 100%;\n  margin: 0 auto;\n  padding-top: 2px;\n}\n\n.nkb-project-back {\n  align-self: flex-start;\n  min-height: 30px;\n  padding: 4px 0;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-back:hover {\n  color: var(--nkb-accent);\n}\n\n.nkb-project-detail__head {\n  display: flex;\n  align-items: center;\n  gap: 14px;\n  flex-wrap: wrap;\n  margin-top: 12px;\n}\n\n.nkb-project-detail__name {\n  margin: 0;\n  font-size: 28px;\n  letter-spacing: -0.5px;\n  line-height: 1.3;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-detail__status {\n  display: inline-flex;\n  align-items: center;\n  gap: 7px;\n  color: var(--nkb-ok);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-detail__dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: var(--nkb-ok);\n}\n\n.nkb-project-detail__goal {\n  margin: 8px 0 0;\n  color: var(--nkb-fg-2);\n  font-size: 16px;\n}\n\n.nkb-project-detail__meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px 26px;\n  margin: 16px 0 24px;\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-focus {\n  padding: 20px 24px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  margin-bottom: 24px;\n}\n\n.nkb-project-focus h3,\n.nkb-project-history h3,\n.nkb-project-delivery h3,\n.nkb-project-background h3,\n.nkb-project-materials h3,\n.nkb-project-manage h3 {\n  margin: 0 0 14px;\n  font-size: var(--wb-fs-md);\n}\n\n.nkb-project-focus dl {\n  display: grid;\n  grid-template-columns: 78px minmax(0, 1fr);\n  gap: 13px;\n  margin: 0;\n}\n\n.nkb-project-focus dt {\n  color: var(--nkb-muted);\n}\n\n.nkb-project-focus dt.is-doing,\n.nkb-project-focus dd.is-doing {\n  color: var(--nkb-accent);\n  font-weight: var(--wb-weight-strong);\n}\n\n.nkb-project-focus dd {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-detail__grid {\n  display: grid;\n  grid-template-columns: 1.5fr minmax(0, 1fr);\n  gap: 42px;\n}\n\n.nkb-project-detail__grid > section,\n.nkb-project-detail__side > section {\n  padding: 22px 0;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-project-history__note {\n  margin: 0 0 10px;\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-project-history__list {\n  padding-left: 7px;\n}\n\n.nkb-project-history__row {\n  display: grid;\n  grid-template-columns: 84px minmax(0, 1fr);\n  gap: 9px;\n  position: relative;\n  padding: 0 0 19px 19px;\n  border-left: 1px solid var(--nkb-border);\n}\n\n.nkb-project-history__row:last-child {\n  border-left-color: transparent;\n  padding-bottom: 0;\n}\n\n.nkb-project-history__row::before {\n  content: "";\n  position: absolute;\n  left: -5px;\n  top: 5px;\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  background: var(--nkb-muted);\n  box-shadow: 0 0 0 4px var(--nkb-bg);\n}\n\n.nkb-project-history__row:first-child::before {\n  background: var(--nkb-accent);\n}\n\n.nkb-project-history__row time {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n}\n\n.nkb-project-history__row p {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-delivery__link {\n  display: flex;\n  min-height: 30px;\n  padding: 4px 0;\n  color: var(--nkb-accent);\n  font-weight: var(--wb-weight-strong);\n  overflow-wrap: anywhere;\n  text-align: left;\n}\n\n.nkb-project-background p {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-project-materials__list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px 25px;\n}\n\n.nkb-project-material {\n  display: inline-flex;\n  align-items: center;\n  min-height: 30px;\n  padding: 4px 0;\n  overflow-wrap: anywhere;\n  text-align: left;\n}\n\n.nkb-project-manage {\n  margin-top: 22px;\n  padding-top: 22px;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-skill-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 16px;\n}\n\n.nkb-skill-card2 {\n  display: flex;\n  flex-direction: column;\n  padding: 19px 20px;\n  border: 1px solid var(--nkb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--nkb-surface);\n  min-width: 0;\n}\n\n.nkb-skill-card2__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 12px;\n}\n\n.nkb-skill-card2__head h3 {\n  margin: 0;\n  font-size: var(--wb-fs-md);\n  overflow-wrap: anywhere;\n}\n\n.nkb-skill-card2__desc {\n  margin: 8px 0 12px;\n  color: var(--nkb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nkb-skill-card2__io {\n  display: grid;\n  grid-template-columns: 52px minmax(0, 1fr);\n  gap: 10px;\n  margin: 6px 0;\n  color: var(--nkb-fg-2);\n  overflow-wrap: anywhere;\n}\n\n.nkb-skill-card2__io span {\n  color: var(--nkb-muted);\n  white-space: nowrap;\n}\n\n.nkb-skill-card2__invalid {\n  margin: 0 0 10px;\n  color: var(--nkb-danger);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-skill-card2__example {\n  margin-top: auto;\n  padding-top: 12px;\n  border-top: 1px solid var(--nkb-border);\n}\n\n.nkb-skill-card2__example summary {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 30px;\n  cursor: pointer;\n  font-size: var(--wb-fs-sm);\n  list-style: none;\n}\n\n.nkb-skill-card2__example summary::after {\n  content: "\u203A";\n  color: var(--nkb-muted);\n  font-size: 18px;\n}\n\n.nkb-skill-card2__example[open] summary::after {\n  transform: rotate(90deg);\n}\n\n.nkb-skill-card2__example-body p {\n  margin: 8px 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-recent-day {\n  margin-top: 6px;\n}\n\n.nkb-recent-day__label {\n  margin: 22px 0 0;\n  padding-bottom: 10px;\n  border-bottom: 1px solid var(--nkb-border);\n  font-size: var(--wb-fs-md);\n}\n\n.nkb-recent-group {\n  border-bottom: 1px solid var(--nkb-border);\n}\n\n.nkb-recent-group__summary {\n  display: grid;\n  grid-template-columns: 56px auto minmax(0, 1fr);\n  gap: 8px 16px;\n  align-items: start;\n  padding: 14px 4px;\n  cursor: pointer;\n  list-style: none;\n}\n\n.nkb-recent-group__summary time {\n  color: var(--nkb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-variant-numeric: tabular-nums;\n  padding-top: 3px;\n}\n\n.nkb-recent-group__text {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.nkb-recent-group__text strong {\n  overflow-wrap: anywhere;\n}\n\n.nkb-recent-group__text small {\n  color: var(--nkb-muted);\n  font-size: var(--wb-fs-sm);\n  overflow-wrap: anywhere;\n}\n\n.nkb-recent-group__items {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 0 4px 16px 118px;\n}\n\n.nkb-recent-item {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-recent-group__project {\n  align-self: flex-start;\n  min-height: 30px;\n  padding: 4px 0;\n  color: var(--nkb-accent);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ob-section {\n  margin-bottom: 14px;\n}\n\n@media (max-width: 930px) {\n  .nkb-project-deck {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 760px) {\n  .nkb-skill-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (max-width: 720px) {\n  .nkb-project-deck,\n  .nkb-project-detail__grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nkb-project-detail__grid {\n    gap: 0;\n  }\n\n  .nkb-project-detail__name {\n    font-size: 23px;\n  }\n\n  .nkb-project-focus {\n    padding: 16px;\n  }\n\n  .nkb-project-focus dl {\n    grid-template-columns: 62px minmax(0, 1fr);\n  }\n\n  .nkb-project-history__row {\n    grid-template-columns: 70px minmax(0, 1fr);\n  }\n\n  .nkb-project-hall-card__now {\n    min-height: 0;\n  }\n\n  .nkb-home-project-head {\n    display: none;\n  }\n\n  .nkb-home-project-line {\n    grid-template-columns: minmax(0, 1fr) 20px;\n    gap: 6px;\n  }\n\n  .nkb-home-project-line__goal,\n  .nkb-home-project-line__delivery {\n    grid-column: 1;\n  }\n\n  .nkb-home-project-line__arrow {\n    grid-column: 2;\n    grid-row: 1;\n  }\n\n  .nkb-recent-group__items {\n    padding-left: 0;\n  }\n\n  .nkb-recent-group__summary {\n    grid-template-columns: 44px auto minmax(0, 1fr);\n    gap: 8px;\n  }\n\n  .nkb-project-tools__right {\n    width: 100%;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nkb-root *,\n  .nkb-side *,\n  .nkb-reader-root * {\n    transition: none !important;\n    animation: none !important;\n    scroll-behavior: auto !important;\n  }\n}\n';

// src/client/onboarding.css
var onboarding_default = '/* \u77E5\u8BC6\u5E93\u5165\u95E8 / \u521D\u59CB\u5316\u6D41\u7A0B\uFF08KB v2\uFF09\u2014 \u53EA\u4F7F\u7528\u5171\u4EAB .wb-ui \u8BED\u4E49\u4EE4\u724C\u3002\n * \u6240\u6709\u9009\u62E9\u5668\u9650\u5B9A\u5728 .nkb-ob* \u524D\u7F00\u4E0B\uFF1B\u4E0D\u4FEE\u6539 :root / body / \u5BBF\u4E3B\u9009\u62E9\u5668\u3002\n * \u7531\u5165\u53E3\u7EDF\u4E00\u6CE8\u5165\uFF0C\u672C\u6587\u4EF6\u672C\u8EAB\u4E0D\u521B\u5EFA <style>\u3002 */\n\n/* The onboarding view is the whole page body. Previously the shared PageBody\n * padding stacked on top of .nkb-ob__scroll, pushing the title far below the\n * header and doubling the side gutters. Let the onboarding surface own its\n * spacing; banners keep a small inset of their own. */\n.wb-page__body.nkb-onboarding-body {\n  padding: 0;\n  gap: 0;\n  overflow: hidden;\n}\n\n.nkb-onboarding-body > .wb-banner {\n  flex: none;\n  margin: 10px clamp(14px, 1.8vw, 24px) 0;\n}\n\n.nkb-onboarding-body > .nkb-ob {\n  flex: 1 1 0;\n  height: auto;\n  min-height: 0;\n}\n\n.nkb-ob {\n  --nkb-ob-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  container-type: inline-size;\n  container-name: nkb-ob;\n  width: 100%;\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n  overflow-y: auto;\n  overflow-x: hidden;\n  background: var(--wb-bg);\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n  -webkit-font-smoothing: antialiased;\n}\n\n.nkb-ob *,\n.nkb-ob *::before,\n.nkb-ob *::after {\n  box-sizing: border-box;\n}\n\n.nkb-ob__scroll {\n  display: flex;\n  flex-direction: column;\n  justify-content: flex-start;\n  flex: 1 0 auto;\n  width: 100%;\n  min-height: 100%;\n  padding: 10px clamp(14px, 1.8vw, 24px) 24px;\n}\n\n/* Only the first-run welcome and completion screens stay vertically centered.\n * Workflow screens start at the top so tall confirmations do not leave a\n * large dead band above the title or beside a narrow centered column. */\n.nkb-ob--center .nkb-ob__scroll {\n  justify-content: center;\n  padding-top: 24px;\n  padding-bottom: 32px;\n}\n\n.nkb-ob__inner {\n  display: flex;\n  flex-direction: column;\n  width: 100%;\n  max-width: 1080px;\n  min-width: 0;\n  margin: 0 auto;\n}\n\n.nkb-ob__inner--center {\n  max-width: 640px;\n  align-items: center;\n}\n\n/* ------------------------------ shared atoms ----------------------------- */\n\n.nkb-ob-topbar {\n  display: flex;\n  align-items: center;\n  min-height: 30px;\n  margin: 0 0 4px -6px;\n}\n\n.nkb-ob-headrow {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 20px;\n  min-width: 0;\n}\n\n.nkb-ob-headrow .nkb-ob-head {\n  flex: 1 1 auto;\n}\n\n.nkb-ob-head {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-ob-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: 22px;\n  font-weight: 600;\n  line-height: 1.35;\n  letter-spacing: 0.005em;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-lead {\n  margin: 0;\n  max-width: 62ch;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-base);\n  line-height: 1.68;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-hint {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-muted {\n  color: var(--wb-muted);\n}\n\n.nkb-ob-mono {\n  font-family: var(--nkb-ob-mono);\n  font-size: 12px;\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-path {\n  display: inline-block;\n  min-width: 0;\n  max-width: 100%;\n  padding: 5px 9px;\n  border: 1px solid var(--wb-border);\n  border-radius: 7px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg);\n  font-family: var(--nkb-ob-mono);\n  font-size: 12px;\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n  word-break: break-word;\n}\n\n.nkb-ob-path.is-empty {\n  color: var(--wb-muted);\n  font-family: inherit;\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ob-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-ob-chips {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-ob-chips--tight {\n  gap: 5px;\n}\n\n.nkb-ob-chip-mono {\n  font-family: var(--nkb-ob-mono);\n  font-size: 11.5px;\n  max-width: 100%;\n}\n\n.nkb-ob-loc {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-ob-loc__label {\n  flex: none;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ob-loc .nkb-ob-path {\n  flex: 1 1 260px;\n}\n\n/* ------------------------------- welcome -------------------------------- */\n\n.nkb-ob-welcome {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  width: 100%;\n  padding: 8px 0;\n  text-align: center;\n}\n\n.nkb-ob-welcome__glyph {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 72px;\n  height: 72px;\n  margin-bottom: 18px;\n  border: 1px solid color-mix(in srgb, var(--wb-accent) 20%, transparent);\n  border-radius: 20px;\n  background: var(--wb-accent-soft);\n  color: var(--wb-accent);\n}\n\n.nkb-ob-welcome__title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: 28px;\n  font-weight: 600;\n  line-height: 1.3;\n  letter-spacing: 0.01em;\n}\n\n.nkb-ob-welcome__lead {\n  margin: 12px 0 0;\n  max-width: 42ch;\n  color: var(--wb-fg-2);\n  font-size: 14.5px;\n  line-height: 1.72;\n}\n\n.nkb-ob-welcome__actions {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  margin-top: 26px;\n}\n\n.nkb-ob-welcome__meta {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  width: 100%;\n  max-width: 580px;\n  margin-top: 34px;\n  padding: 13px 15px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--wb-surface);\n  text-align: left;\n}\n\n.nkb-ob-meta-row {\n  display: flex;\n  align-items: center;\n  gap: 6px 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-ob-meta-label {\n  flex: none;\n  width: 60px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ob-meta-row .nkb-ob-path {\n  flex: 1 1 200px;\n}\n\n.nkb-ob-meta-hint {\n  min-width: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-meta-change {\n  margin-left: auto;\n}\n\n\n\n\n\n/* -------------------------------- choose -------------------------------- */\n\n.nkb-ob-choose,\n.nkb-ob-scanning,\n.nkb-ob-restricted,\n.nkb-ob-confirm,\n.nkb-ob-progress {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  width: 100%;\n  min-width: 0;\n}\n\n.nkb-ob-confirm {\n  gap: 12px;\n}\n\n.nkb-ob-choose,\n.nkb-ob-scanning,\n.nkb-ob-restricted,\n.nkb-ob-progress {\n  max-width: 920px;\n  margin-inline: auto;\n}\n\n/* Confirmation: findings on the left, decisions and consequences on the\n * right when the surface is wide enough (container query, not viewport). */\n.nkb-ob-confirm__grid {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-ob-confirm__col {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n}\n\n.nkb-ob-confirm__col > .nkb-ob-section:first-child {\n  padding-top: 0;\n  border-top: 0;\n}\n\n@container nkb-ob (min-width: 880px) {\n  .nkb-ob-confirm__grid {\n    display: grid;\n    grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);\n    align-items: start;\n    gap: 10px 32px;\n  }\n\n  .nkb-ob-confirm__col {\n    gap: 14px;\n  }\n\n  .nkb-ob-confirm__col > .nkb-ob-section {\n    gap: 9px;\n  }\n}\n\n.nkb-ob-choose__body {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n/* Location picker: the editable folder field, native-picker trigger and the\n * inspect action sit on one line on wide surfaces and wrap cleanly when the\n * onboarding container is narrow (side sheet, split view, mobile). */\n.nkb-ob-picker {\n  display: flex;\n  align-items: flex-start;\n  flex-wrap: wrap;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-ob .nkb-ob-picker__input {\n  flex: 1 1 380px;\n  min-width: 0;\n}\n\n.nkb-ob-picker__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: none;\n  padding-top: 24px;\n}\n\n.nkb-ob-picker__hint {\n  max-width: 78ch;\n}\n\n@container nkb-ob (max-width: 660px) {\n  .nkb-ob .nkb-ob-picker__input {\n    flex-basis: 100%;\n  }\n\n  .nkb-ob-picker__actions {\n    width: 100%;\n    padding-top: 0;\n  }\n\n  .nkb-ob-picker__actions .wb-btn {\n    flex: 1 1 auto;\n  }\n}\n\n.nkb-ob-choose__pick {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 7px;\n  min-width: 0;\n}\n\n.nkb-ob-choose__manual {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-ob-divider {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.4;\n}\n\n.nkb-ob-divider::before,\n.nkb-ob-divider::after {\n  content: "";\n  flex: 1 1 auto;\n  height: 1px;\n  background: var(--wb-border);\n}\n\n/* ------------------------------- scanning ------------------------------- */\n\n.nkb-ob-scanning__head {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nkb-ob-spinner {\n  flex: none;\n  width: 20px;\n  height: 20px;\n  margin-top: 5px;\n  border-width: 2px;\n  color: var(--wb-accent);\n}\n\n/* ------------------------------ sections -------------------------------- */\n\n.nkb-ob-section {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n  padding-top: 16px;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nkb-ob .wb-stats + .nkb-ob-section {\n  padding-top: 0;\n  border-top: 0;\n}\n\n.nkb-ob-section-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nkb-ob-section-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n/* ------------------------------ restricted ------------------------------ */\n\n.nkb-ob-copy {\n  padding: 14px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--wb-surface);\n}\n\n.nkb-ob-suggest {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px 10px;\n  flex-wrap: wrap;\n  padding: 7px 10px;\n  border: 1px solid color-mix(in srgb, var(--wb-warn) 28%, transparent);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-warn-soft);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  min-width: 0;\n}\n\n.nkb-ob-suggest__text {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n/* -------------------------------- facts --------------------------------- */\n\n.nkb-ob-facts {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  min-width: 0;\n}\n\n.nkb-ob-fact {\n  display: grid;\n  grid-template-columns: 84px minmax(0, 1fr);\n  align-items: baseline;\n  gap: 10px;\n  min-width: 0;\n}\n\n.nkb-ob-fact dt {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nkb-ob-fact dd {\n  display: flex;\n  align-items: center;\n  gap: 6px 8px;\n  flex-wrap: wrap;\n  margin: 0;\n  min-width: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-fact dd > .nkb-ob-path {\n  flex: 0 1 auto;\n}\n\n.nkb-ob-fact__hint {\n  min-width: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-ob-fact__path {\n  align-items: center;\n}\n\n.nkb-ob-num {\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-ob-facts--plan .nkb-ob-fact {\n  align-items: start;\n}\n\n.nkb-ob-facts--plan .nkb-ob-fact dd {\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 4px;\n}\n\n/* Compact location bar: the caption sits above one bordered row that holds\n * the full path plus its copy and change actions. */\n.nkb-ob .nkb-ob-confirm .nkb-ob-fact--location,\n.nkb-ob .nkb-ob-done .nkb-ob-facts--done .nkb-ob-fact--location {\n  grid-template-columns: minmax(0, 1fr);\n  gap: 4px;\n  align-items: start;\n}\n\n.nkb-ob-confirm .nkb-ob-fact--location dd,\n.nkb-ob-done .nkb-ob-fact--location dd {\n  display: block;\n  min-width: 0;\n}\n\n.nkb-ob-location {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  width: 100%;\n  min-width: 0;\n  padding: 4px 5px 4px 7px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n  transition: border-color 0.14s ease;\n}\n\n.nkb-ob-location:hover {\n  border-color: var(--wb-border-stronger);\n}\n\n.nkb-ob .nkb-ob-location__main {\n  display: flex;\n  align-items: flex-start;\n  gap: 7px;\n  flex: 1 1 auto;\n  min-width: 0;\n  padding: 5px 4px 5px 2px;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--wb-fg);\n  cursor: pointer;\n  text-align: left;\n}\n\n.nkb-ob .nkb-ob-location__main:disabled {\n  cursor: default;\n}\n\n.nkb-ob .nkb-ob-location__main:hover:not(:disabled) .nkb-ob-location__path {\n  color: var(--wb-accent);\n}\n\n.nkb-ob-location__icon {\n  display: inline-flex;\n  flex: none;\n  margin-top: 1px;\n  color: var(--wb-muted);\n}\n\n.nkb-ob-location__path {\n  display: block;\n  flex: 1 1 auto;\n  min-width: 0;\n  color: var(--wb-fg-2);\n  font-family: var(--nkb-ob-mono);\n  font-size: 12px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n  word-break: break-all;\n  transition: color 0.14s ease;\n}\n\n.nkb-ob-location__actions {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  flex: none;\n}\n\n\n\n\n\n/* -------------------------------- modes --------------------------------- */\n\n.nkb-ob-modes {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-ob .nkb-ob-mode {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  width: 100%;\n  padding: 11px 12px;\n  border: 1px solid var(--wb-border-strong);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  text-align: left;\n  transition: background 0.14s ease, border-color 0.14s ease;\n}\n\n.nkb-ob .nkb-ob-mode:hover:not(:disabled) {\n  border-color: var(--wb-border-stronger);\n  background: var(--wb-surface-2);\n}\n\n.nkb-ob .nkb-ob-mode[aria-checked="true"] {\n  border-color: var(--wb-accent);\n  background: color-mix(in srgb, var(--wb-accent) 6%, var(--wb-surface));\n}\n\n.nkb-ob .nkb-ob-mode:disabled {\n  opacity: 0.6;\n  cursor: not-allowed;\n}\n\n.nkb-ob-mode__radio {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 18px;\n  height: 18px;\n  margin-top: 1px;\n  border: 1px solid var(--wb-border-stronger);\n  border-radius: 50%;\n  background: var(--wb-surface);\n  color: var(--wb-on-accent);\n  transition: background 0.14s ease, border-color 0.14s ease;\n}\n\n.nkb-ob-mode[aria-checked="true"] .nkb-ob-mode__radio {\n  border-color: var(--wb-accent);\n  background: var(--wb-accent);\n  color: var(--wb-on-accent);\n}\n\n.nkb-ob-mode__body {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  flex: 1 1 auto;\n  min-width: 0;\n}\n\n.nkb-ob-mode__title {\n  display: block;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nkb-ob-mode__desc {\n  display: block;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------- details -------------------------------- */\n\n.nkb-ob-details {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  min-width: 0;\n}\n\n.nkb-ob-details > summary {\n  display: inline-flex;\n  align-items: center;\n  width: fit-content;\n  max-width: 100%;\n  min-height: 24px;\n  color: var(--wb-fg-2);\n  cursor: pointer;\n  border-radius: var(--wb-radius-sm);\n  list-style-position: inside;\n}\n\n.nkb-ob-details > summary:hover {\n  color: var(--wb-fg);\n}\n\n.nkb-ob-details[open] > summary {\n  margin-bottom: 6px;\n}\n\n.nkb-ob-details--rules {\n  padding-top: 4px;\n}\n\n.nkb-ob-rulelist {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.nkb-ob-rule {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-width: 0;\n  padding: 4px 0;\n}\n\n.nkb-ob-rule__main {\n  display: flex;\n  align-items: baseline;\n  gap: 4px 8px;\n  flex-wrap: wrap;\n  flex: 1 1 200px;\n  min-width: 0;\n}\n\n.nkb-ob-rule__reason {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nkb-ob-rule__count {\n  flex: none;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  font-variant-numeric: tabular-nums;\n}\n\n/* -------------------------------- banner -------------------------------- */\n\n.nkb-ob-safety {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  min-width: 0;\n}\n\n.nkb-ob-safety__line {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--wb-fg);\n  font-weight: 600;\n  line-height: 1.5;\n}\n\n.nkb-ob-safety__line svg {\n  flex: none;\n  color: var(--wb-fg-2);\n}\n\n.nkb-ob-safety__sub {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nkb-ob-confirm__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  padding-top: 2px;\n  min-width: 0;\n}\n\n/* ------------------------------- progress ------------------------------- */\n\n.nkb-ob-steps {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  min-width: 0;\n}\n\n.nkb-ob-step {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  min-width: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.4;\n}\n\n.nkb-ob-step__dot {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  width: 20px;\n  height: 20px;\n  border: 1px solid var(--wb-border-strong);\n  border-radius: 50%;\n  background: var(--wb-surface);\n  color: var(--wb-muted);\n  font-size: 11px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nkb-ob-step__label {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-ob-step.is-done {\n  color: var(--wb-fg-2);\n}\n\n.nkb-ob-step.is-done .nkb-ob-step__dot {\n  border-color: color-mix(in srgb, var(--wb-ok) 40%, transparent);\n  background: var(--wb-ok-soft);\n  color: var(--wb-ok);\n}\n\n.nkb-ob-step[aria-current="step"] {\n  color: var(--wb-fg);\n  font-weight: 600;\n}\n\n.nkb-ob-step[aria-current="step"] .nkb-ob-step__dot {\n  border-color: var(--wb-accent);\n  background: var(--wb-accent-soft);\n  color: var(--wb-accent);\n}\n\n.nkb-ob-step.is-error {\n  color: var(--wb-danger);\n  font-weight: 600;\n}\n\n.nkb-ob-step.is-error .nkb-ob-step__dot {\n  border-color: color-mix(in srgb, var(--wb-danger) 45%, transparent);\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n}\n\n.nkb-ob-progress__meter {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  min-width: 0;\n}\n\n.nkb-ob-progress__bar {\n  position: relative;\n  width: 100%;\n  height: 8px;\n  overflow: hidden;\n  border: 1px solid var(--wb-border);\n  border-radius: 999px;\n  background: var(--wb-surface-2);\n}\n\n.nkb-ob-progress__fill {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: var(--wb-accent);\n  transition: width 0.25s ease;\n}\n\n.nkb-ob-progress__bar.is-indeterminate .nkb-ob-progress__fill {\n  width: 36%;\n  animation: nkb-ob-indeterminate 1.35s ease-in-out infinite;\n}\n\n@keyframes nkb-ob-indeterminate {\n  0% { transform: translateX(-110%); }\n  100% { transform: translateX(310%); }\n}\n\n.nkb-ob-progress__count {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  font-variant-numeric: tabular-nums;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-errorline {\n  display: block;\n  color: var(--wb-fg);\n  font-weight: 500;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-errorsub {\n  display: block;\n  margin-top: 3px;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-logs {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-ob-logs__head {\n  display: flex;\n  align-items: center;\n  margin-left: -8px;\n}\n\n.nkb-ob-logs__chev {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  transition: transform 0.14s ease;\n}\n\n.nkb-ob-logs__chev.is-open {\n  transform: rotate(180deg);\n}\n\n.nkb-ob-logs__list {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-height: 220px;\n  overflow: auto;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n  min-width: 0;\n}\n\n.nkb-ob-log {\n  display: flex;\n  align-items: baseline;\n  gap: 4px 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n  color: var(--wb-fg-2);\n  font-family: var(--nkb-ob-mono);\n  font-size: 12px;\n  line-height: 1.55;\n}\n\n.nkb-ob-log__meta {\n  flex: none;\n  color: var(--wb-muted);\n}\n\n.nkb-ob-log__msg {\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-log--warn .nkb-ob-log__msg {\n  color: var(--wb-warn);\n}\n\n.nkb-ob-log--error .nkb-ob-log__msg {\n  color: var(--wb-danger);\n}\n\n/* --------------------------------- done --------------------------------- */\n\n.nkb-ob-done {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  padding: 8px 0;\n  text-align: center;\n}\n\n.nkb-ob-done__glyph {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 64px;\n  height: 64px;\n  border-radius: 50%;\n  background: var(--wb-ok-soft);\n  color: var(--wb-ok);\n}\n\n.nkb-ob-done__title {\n  margin: 2px 0 0;\n  color: var(--wb-fg);\n  font-size: 24px;\n  font-weight: 600;\n  line-height: 1.3;\n}\n\n.nkb-ob-done__lead {\n  margin: 0;\n  max-width: 46ch;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-base);\n  line-height: 1.68;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ob-facts--done {\n  width: 100%;\n  max-width: 540px;\n  margin-top: 8px;\n  text-align: left;\n  padding: 13px 15px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--wb-surface);\n}\n\n.nkb-ob-facts--done .nkb-ob-fact {\n  grid-template-columns: 88px minmax(0, 1fr);\n}\n\n.nkb-ob-done__note {\n  width: 100%;\n  max-width: 540px;\n  text-align: left;\n}\n\n.nkb-ob-done__actions {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  margin-top: 6px;\n}\n\n/* ------------------------------- responsive ----------------------------- */\n\n@media (max-width: 700px) {\n  .nkb-ob__scroll {\n    padding: 10px 12px 20px;\n  }\n\n  .nkb-ob-welcome__glyph {\n    width: 60px;\n    height: 60px;\n    margin-bottom: 14px;\n    border-radius: 16px;\n  }\n\n  .nkb-ob-welcome__title {\n    font-size: 23px;\n  }\n\n  .nkb-ob-welcome__lead {\n    font-size: var(--wb-fs-base);\n  }\n\n  .nkb-ob-welcome__actions {\n    width: 100%;\n    margin-top: 20px;\n  }\n\n  .nkb-ob-welcome__actions .wb-btn {\n    flex: 1 1 180px;\n  }\n\n  .nkb-ob-welcome__meta {\n    margin-top: 22px;\n  }\n\n  .nkb-ob-title {\n    font-size: 20px;\n  }\n\n  .nkb-ob-steps {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 8px 10px;\n  }\n\n  .nkb-ob-fact,\n  .nkb-ob-facts--done .nkb-ob-fact {\n    grid-template-columns: 74px minmax(0, 1fr);\n    gap: 8px;\n  }\n\n  .nkb-ob-done__title {\n    font-size: 21px;\n  }\n\n  .nkb-ob-confirm__actions .wb-btn,\n  .nkb-ob-done__actions .wb-btn {\n    flex: 1 1 auto;\n  }\n\n  .nkb-ob-copy {\n    padding: 12px;\n  }\n}\n\n@media (max-width: 420px) {\n  .nkb-ob-meta-label {\n    width: auto;\n    flex: 1 1 100%;\n  }\n\n  .nkb-ob-meta-change {\n    margin-left: 0;\n  }\n\n  .nkb-ob-fact {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 1px;\n  }\n}\n\n/* -------------------------------- compact ------------------------------- */\n\n.nkb-ob--compact {\n  background: transparent;\n}\n\n.nkb-ob--compact .nkb-ob__scroll {\n  justify-content: flex-start;\n  padding: 8px 12px 16px;\n}\n\n.nkb-ob--compact .nkb-ob__inner {\n  max-width: none;\n}\n\n.nkb-ob--compact .nkb-ob-welcome {\n  padding: 4px 0;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__glyph {\n  width: 50px;\n  height: 50px;\n  margin-bottom: 12px;\n  border-radius: 14px;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__glyph svg {\n  width: 24px;\n  height: 24px;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__title {\n  font-size: 21px;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__lead {\n  margin-top: 8px;\n  font-size: var(--wb-fs-base);\n  line-height: 1.65;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__actions {\n  flex-direction: column;\n  align-items: stretch;\n  width: 100%;\n  gap: 8px;\n  margin-top: 16px;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__actions .wb-btn {\n  width: 100%;\n  flex: none;\n}\n\n.nkb-ob--compact .nkb-ob-welcome__meta {\n  max-width: none;\n  margin-top: 18px;\n  padding: 10px 11px;\n}\n\n.nkb-ob--compact .nkb-ob-meta-label {\n  width: 54px;\n}\n\n.nkb-ob--compact .nkb-ob-title {\n  font-size: 19px;\n}\n\n.nkb-ob--compact .nkb-ob-lead {\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nkb-ob--compact .nkb-ob-choose,\n.nkb-ob--compact .nkb-ob-scanning,\n.nkb-ob--compact .nkb-ob-restricted,\n.nkb-ob--compact .nkb-ob-confirm,\n.nkb-ob--compact .nkb-ob-progress {\n  gap: 12px;\n}\n\n.nkb-ob--compact .nkb-ob-confirm__grid {\n  gap: 10px;\n}\n\n.nkb-ob--compact .nkb-ob-confirm__col {\n  gap: 12px;\n}\n\n.nkb-ob--compact .nkb-ob-section {\n  gap: 8px;\n  padding-top: 12px;\n}\n\n.nkb-ob--compact .nkb-ob-section-title {\n  font-size: 13.5px;\n}\n\n.nkb-ob--compact .nkb-ob-choose__pick {\n  align-items: stretch;\n}\n\n.nkb-ob--compact .nkb-ob-choose__pick .wb-btn {\n  width: 100%;\n}\n\n.nkb-ob--compact .nkb-ob-actions {\n  gap: 6px;\n}\n\n.nkb-ob--compact .nkb-ob-actions .wb-btn {\n  flex: 1 1 auto;\n}\n\n.nkb-ob--compact .nkb-ob-copy {\n  padding: 11px;\n  gap: 8px;\n}\n\n.nkb-ob--compact .wb-stats {\n  flex-direction: column;\n}\n\n.nkb-ob--compact .nkb-ob-fact,\n.nkb-ob--compact .nkb-ob-facts--done .nkb-ob-fact {\n  grid-template-columns: 72px minmax(0, 1fr);\n  gap: 8px;\n}\n\n.nkb-ob--compact .nkb-ob-steps {\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 7px 8px;\n}\n\n.nkb-ob--compact .nkb-ob-step {\n  font-size: var(--wb-fs-xs);\n  gap: 5px;\n}\n\n.nkb-ob--compact .nkb-ob-step__dot {\n  width: 18px;\n  height: 18px;\n  font-size: 10px;\n}\n\n.nkb-ob--compact .nkb-ob-mode {\n  padding: 9px 10px;\n  gap: 8px;\n}\n\n.nkb-ob--compact .nkb-ob-facts--done {\n  max-width: none;\n  margin-top: 4px;\n  padding: 10px 11px;\n}\n\n.nkb-ob--compact .nkb-ob-done {\n  gap: 10px;\n  padding: 4px 0;\n}\n\n.nkb-ob--compact .nkb-ob-done__glyph {\n  width: 50px;\n  height: 50px;\n}\n\n.nkb-ob--compact .nkb-ob-done__glyph svg {\n  width: 26px;\n  height: 26px;\n}\n\n.nkb-ob--compact .nkb-ob-done__title {\n  font-size: 20px;\n}\n\n.nkb-ob--compact .nkb-ob-done__lead {\n  font-size: var(--wb-fs-base);\n}\n\n.nkb-ob--compact .nkb-ob-done__actions {\n  flex-direction: column;\n  align-items: stretch;\n  width: 100%;\n  gap: 8px;\n}\n\n.nkb-ob--compact .nkb-ob-done__actions .wb-btn {\n  width: 100%;\n}\n\n.nkb-ob--compact .nkb-ob-confirm__actions {\n  flex-direction: column;\n  align-items: stretch;\n}\n\n.nkb-ob--compact .nkb-ob-confirm__actions .wb-btn {\n  width: 100%;\n}\n\n.nkb-ob--compact .nkb-ob-logs__list {\n  max-height: 170px;\n}\n\n/* --------------------------- reduced motion ----------------------------- */\n\n@media (prefers-reduced-motion: reduce) {\n  .nkb-ob *,\n  .nkb-ob *::before,\n  .nkb-ob *::after {\n    transition: none !important;\n    animation: none !important;\n  }\n\n  .nkb-ob-progress__bar.is-indeterminate .nkb-ob-progress__fill {\n    width: 100%;\n    opacity: 0.45;\n    transform: none;\n  }\n}\n';

// src/client/panel.css
var panel_default = '/* \u77E5\u8BC6\u5E93 V2 \u4FA7\u8FB9\u9762\u677F / \u8F93\u5165\u533A\u4E66\u672C\u6309\u94AE / \u4F1A\u8BDD\u6458\u8981 / \u8F6E\u6B21\u6765\u6E90\n * \u5168\u90E8\u9009\u62E9\u5668\u9650\u5B9A\u5728 nkb-panel-* / nkb-kp-* / nkb-ksum-* / nkb-src-* \u81EA\u6709\u524D\u7F00\u4E0B\uFF0C\n * \u989C\u8272\u53EA\u4F7F\u7528 --wb-* / --dsw-* \u8BED\u4E49\u4EE4\u724C\uFF0C\u4E0D\u4FEE\u6539 :root / body\uFF0C\u4E0D\u8986\u76D6\u65E7\u6837\u5F0F\u3002 */\n\n/* ============================ 1) \u53F3\u4FA7\u680F\u6807\u7B7E\u9875 ============================ */\n\n.nkb-panel-root {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  width: 100%;\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n  overflow: hidden;\n  box-sizing: border-box;\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.nkb-panel-root *,\n.nkb-panel-root *::before,\n.nkb-panel-root *::after {\n  box-sizing: border-box;\n}\n\n/* ------------------------------- header --------------------------------- */\n\n.nkb-panel-head {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  padding: 12px 14px;\n  border-bottom: 1px solid var(--wb-border);\n  background: var(--wb-surface);\n}\n\n.nkb-panel-head-icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--wb-accent);\n}\n\n.nkb-panel-head-icon svg {\n  display: block;\n}\n\n.nkb-panel-title {\n  margin: 0;\n  flex: none;\n  color: var(--wb-fg);\n  font-size: 15px;\n  font-weight: 600;\n  line-height: 1.4;\n  letter-spacing: 0.01em;\n  white-space: nowrap;\n}\n\n.nkb-panel-head-side {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin-left: auto;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-panel-head-label {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.4;\n  white-space: nowrap;\n}\n\n.nkb-panel-head-state {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-xs);\n  font-weight: 600;\n  line-height: 1.4;\n  white-space: nowrap;\n}\n\n.nkb-panel-head-side.is-on .nkb-panel-head-state {\n  color: var(--wb-accent);\n}\n\n/* ------------------------------- switches -------------------------------- */\n\n.nkb-panel-switch,\n.nkb-ksum-switch {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  flex: none;\n  width: 34px;\n  height: 20px;\n  margin: 0;\n  padding: 2px;\n  border: 0;\n  border-radius: 999px;\n  background: var(--wb-border-stronger);\n  box-sizing: border-box;\n  line-height: 0;\n  cursor: pointer;\n  appearance: none;\n  -webkit-appearance: none;\n  transition: background 0.14s ease;\n}\n\n.nkb-panel-switch[aria-checked="true"],\n.nkb-ksum-switch[aria-checked="true"] {\n  background: var(--wb-accent);\n}\n\n.nkb-panel-switch:hover:not(:disabled),\n.nkb-ksum-switch:hover:not(:disabled) {\n  background: var(--wb-muted);\n}\n\n.nkb-panel-switch[aria-checked="true"]:hover:not(:disabled),\n.nkb-ksum-switch[aria-checked="true"]:hover:not(:disabled) {\n  background: var(--wb-accent-hover);\n}\n\n.nkb-panel-switch:focus-visible,\n.nkb-ksum-switch:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n}\n\n.nkb-panel-switch:disabled,\n.nkb-ksum-switch:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n.nkb-panel-switch-thumb,\n.nkb-ksum-switch-thumb {\n  display: block;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: var(--wb-surface);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--wb-fg) 24%, transparent);\n  transform: translateX(0);\n  transition: transform 0.14s ease;\n}\n\n.nkb-panel-switch[aria-checked="true"] .nkb-panel-switch-thumb,\n.nkb-ksum-switch[aria-checked="true"] .nkb-ksum-switch-thumb {\n  transform: translateX(14px);\n}\n\n/* --------------------------------- body ---------------------------------- */\n\n.nkb-panel-body {\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 12px;\n  overflow-y: auto;\n  overflow-x: hidden;\n  overscroll-behavior: contain;\n  scrollbar-width: thin;\n}\n\n.nkb-panel-body > .wb-banner {\n  flex: none;\n}\n\n.nkb-panel-loading {\n  padding: 6px 2px;\n  flex: none;\n}\n\n.nkb-panel-error {\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-panel-empty {\n  margin: auto 0;\n  flex: none;\n  min-width: 0;\n}\n\n.nkb-panel-empty-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n}\n\n.nkb-panel-search {\n  flex: none;\n  width: 100%;\n  max-width: none;\n  min-width: 0;\n}\n\n.nkb-panel-nomatch {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 6px;\n  padding: 24px 12px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  text-align: center;\n}\n\n.nkb-panel-nomatch p {\n  margin: 0;\n  overflow-wrap: anywhere;\n}\n\n.nkb-panel-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nkb-panel-item {\n  display: flex;\n  align-items: flex-start;\n  gap: 2px;\n  min-width: 0;\n  padding: 8px 8px 8px 6px;\n  border: 1px solid var(--wb-border);\n  border-radius: 10px;\n  background: var(--wb-surface);\n  transition: background 0.14s ease, border-color 0.14s ease;\n}\n\n.nkb-panel-item:hover {\n  border-color: var(--wb-border-strong);\n  background: var(--wb-surface-2);\n}\n\n.nkb-panel-item[data-nkb-kb-active="true"] {\n  border-color: color-mix(in srgb, var(--wb-accent) 48%, var(--wb-border));\n  background: var(--wb-accent-soft);\n}\n\n.nkb-panel-item[data-nkb-kb-active="true"]:hover {\n  background: color-mix(in srgb, var(--wb-accent) 12%, var(--wb-surface));\n}\n\n.nkb-panel-item-main {\n  flex: 1 1 auto;\n  min-width: 0;\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  margin: 0;\n  padding: 2px 2px 2px 0;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  appearance: none;\n  -webkit-appearance: none;\n}\n\n.nkb-panel-item-main:disabled {\n  cursor: default;\n}\n\n.nkb-panel-item-main:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n}\n\n.nkb-panel-radio {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 16px;\n  height: 16px;\n  margin-top: 2px;\n  border: 1.5px solid var(--wb-border-stronger);\n  border-radius: 50%;\n  background: var(--wb-surface);\n  box-sizing: border-box;\n  transition: border-color 0.12s ease, background 0.12s ease;\n}\n\n.nkb-panel-item[data-nkb-kb-active="true"] .nkb-panel-radio {\n  border-color: var(--wb-accent);\n}\n\n.nkb-panel-radio-dot {\n  display: block;\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  background: transparent;\n  transform: scale(0.4);\n  transition: transform 0.12s ease, background 0.12s ease;\n}\n\n.nkb-panel-item[data-nkb-kb-active="true"] .nkb-panel-radio-dot {\n  background: var(--wb-accent);\n  transform: scale(1);\n}\n\n.nkb-panel-item-main:disabled .nkb-panel-radio {\n  opacity: 0.6;\n}\n\n.nkb-panel-item-text {\n  flex: 1 1 auto;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.nkb-panel-item-name {\n  display: block;\n  max-width: 100%;\n  overflow: hidden;\n  color: var(--wb-fg);\n  font-size: 13.5px;\n  font-weight: 600;\n  line-height: 1.4;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-panel-item-meta {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n  min-width: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.4;\n}\n\n.nkb-panel-item-docs {\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n.nkb-panel-item-current {\n  color: var(--wb-accent);\n  font-size: 11px;\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.nkb-panel-chips {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  min-width: 0;\n}\n\n.nkb-panel-chip {\n  height: 20px;\n  padding: 0 6px;\n  border-radius: 5px;\n  font-size: 11px;\n  line-height: 1;\n}\n\n.nkb-panel-item-error {\n  display: block;\n  max-width: 100%;\n  overflow: hidden;\n  color: var(--wb-danger);\n  font-size: 11px;\n  line-height: 1.45;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-panel-item-side {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  min-height: 28px;\n  padding-top: 1px;\n}\n\n\n\n.nkb-panel-hint {\n  flex: none;\n  margin: 0;\n  padding: 0 2px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-panel-hint--warn {\n  color: var(--wb-warn);\n}\n\n.nkb-panel-notice {\n  flex: none;\n  padding: 0 2px;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nkb-panel-sr,\n.nkb-kp-sr {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n/* -------------------------------- footer --------------------------------- */\n\n.nkb-panel-foot {\n  flex: none;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n  padding: 10px 12px 12px;\n  border-top: 1px solid var(--wb-border);\n  background: var(--wb-surface);\n}\n\n.nkb-panel-foot-row {\n  display: flex;\n  align-items: stretch;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-panel-foot-row > .wb-btn {\n  flex: 1 1 0;\n  min-width: 0;\n}\n\n.nkb-panel-foot > .wb-btn {\n  width: 100%;\n}\n\n/* ------------------------- inline onboarding overlay --------------------- */\n\n.nkb-panel-onboard {\n  position: absolute;\n  inset: 0;\n  z-index: 5;\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  min-height: 0;\n  background: var(--wb-bg);\n}\n\n.nkb-panel-onboard-head {\n  flex: none;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  min-height: 46px;\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--wb-border);\n  background: var(--wb-surface);\n}\n\n.nkb-panel-onboard-title {\n  min-width: 0;\n  overflow: hidden;\n  color: var(--wb-fg);\n  font-size: 14px;\n  font-weight: 600;\n  line-height: 1.4;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-panel-onboard-body {\n  flex: 1 1 auto;\n  min-height: 0;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 12px;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n}\n\n/* ====================== 2) \u8F93\u5165\u533A\u4E66\u672C\u6309\u94AE\uFF08\u7D27\u90BB\u8BB0\u5FC6\uFF09 ==================== */\n\n.nkb-kp-wrap {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  max-width: 100%;\n  height: 28px;\n  vertical-align: middle;\n  line-height: 0;\n  font-family: var(--wb-font);\n}\n\n.nkb-kp-composer {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  box-sizing: border-box;\n  width: 28px;\n  height: 28px;\n  margin: 0;\n  padding: 0;\n  border: 0;\n  border-radius: 8px;\n  background: transparent;\n  color: var(--wb-fg-2);\n  font: inherit;\n  line-height: 0;\n  cursor: pointer;\n  appearance: none;\n  -webkit-appearance: none;\n  outline: none;\n  -webkit-tap-highlight-color: transparent;\n  transition: background 0.12s ease, color 0.12s ease;\n}\n\n.nkb-kp-composer:hover:not(:disabled) {\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n.nkb-kp-composer[data-nkb-composer-state="on"] {\n  color: var(--wb-accent);\n}\n\n.nkb-kp-composer[data-nkb-composer-state="on"]:hover:not(:disabled) {\n  color: var(--wb-accent);\n}\n\n.nkb-kp-composer:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n}\n\n.nkb-kp-composer:disabled {\n  opacity: 0.6;\n  cursor: default;\n  background: transparent;\n  /* \u8BA9\u539F\u751F Tooltip \u7684\u951A\u70B9\uFF08\u5916\u5C42 span\uFF09\u5728\u7981\u7528\u65F6\u4ECD\u80FD\u63A5\u6536\u60AC\u505C\u4E8B\u4EF6\u3002 */\n  pointer-events: none;\n}\n\n.nkb-kp-composer > svg {\n  display: block;\n  flex: none;\n  width: 17px;\n  height: 17px;\n}\n\n.nkb-kp-composer-dot {\n  position: absolute;\n  top: 3px;\n  right: 3px;\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  box-shadow: 0 0 0 1.5px var(--wb-surface);\n  pointer-events: none;\n}\n\n.nkb-kp-composer-dot.is-warn {\n  background: var(--wb-warn);\n}\n\n.nkb-kp-composer-dot.is-danger {\n  background: var(--wb-danger);\n}\n\n/* =========================== 3) \u4F1A\u8BDD\u6458\u8981\u533A ============================== */\n\n.nkb-ksum-root {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 2px 0 4px;\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-ksum-root *,\n.nkb-ksum-root *::before,\n.nkb-ksum-root *::after {\n  box-sizing: border-box;\n}\n\n.nkb-ksum-loading {\n  padding: 2px 0;\n  min-width: 0;\n}\n\n.nkb-ksum-note {\n  margin: 0;\n  padding: 0 2px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nkb-ksum-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  padding: 8px 10px;\n  border: 1px solid var(--wb-border);\n  border-radius: 10px;\n  background: var(--wb-surface);\n}\n\n.nkb-ksum-icon {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  border-radius: 8px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n}\n\n.nkb-ksum-row.is-on .nkb-ksum-icon {\n  background: var(--wb-accent-soft);\n  color: var(--wb-accent);\n}\n\n.nkb-ksum-icon svg {\n  display: block;\n}\n\n.nkb-ksum-main {\n  flex: 1 1 auto;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n}\n\n.nkb-ksum-name {\n  overflow: hidden;\n  color: var(--wb-fg);\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.4;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-ksum-meta {\n  overflow: hidden;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  line-height: 1.45;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-ksum-status {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n  padding: 0 2px;\n}\n\n.nkb-ksum-chip {\n  height: 20px;\n  padding: 0 6px;\n  border-radius: 5px;\n  font-size: 11px;\n  line-height: 1;\n}\n\n.nkb-ksum-actions {\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  min-width: 0;\n}\n\n/* ============================ 4) \u8F6E\u6B21\u6765\u6E90\u5C3E ============================= */\n\n.nkb-src-root {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  width: 100%;\n  max-width: 100%;\n  min-width: 0;\n  margin: 6px 0 2px;\n  box-sizing: border-box;\n  color: var(--wb-fg);\n  font-family: var(--wb-font);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.nkb-src-root *,\n.nkb-src-root *::before,\n.nkb-src-root *::after {\n  box-sizing: border-box;\n}\n\n.nkb-src-toggle {\n  display: inline-flex;\n  align-items: center;\n  align-self: flex-start;\n  gap: 6px;\n  max-width: 100%;\n  min-width: 0;\n  min-height: 28px;\n  margin: 0;\n  padding: 3px 9px 3px 7px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface);\n  color: var(--wb-fg-2);\n  font-family: inherit;\n  font-size: 12px;\n  line-height: 1.4;\n  text-align: left;\n  cursor: pointer;\n  appearance: none;\n  -webkit-appearance: none;\n  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;\n}\n\n.nkb-src-toggle:hover {\n  border-color: var(--wb-border-strong);\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n.nkb-src-toggle:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n}\n\n.nkb-src-toggle.is-open {\n  color: var(--wb-fg);\n}\n\n.nkb-src-toggle-icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  flex: none;\n  color: var(--wb-fg-2);\n}\n\n.nkb-src-toggle-icon svg {\n  display: block;\n}\n\n.nkb-src-toggle-label {\n  min-width: 0;\n  overflow: hidden;\n  font-weight: 500;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.nkb-src-toggle-chevron {\n  display: inline-flex;\n  align-items: center;\n  flex: none;\n  color: var(--wb-muted);\n}\n\n.nkb-src-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  width: 100%;\n  min-width: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: 10px;\n  background: var(--wb-surface);\n}\n\n.nkb-src-list {\n  list-style: none;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  min-width: 0;\n}\n\n.nkb-src-item {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n  padding: 0 0 8px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nkb-src-item:last-child {\n  padding-bottom: 0;\n  border-bottom: 0;\n}\n\n.nkb-src-item-head {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nkb-src-item-index {\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 18px;\n  height: 18px;\n  padding: 0 4px;\n  border-radius: 5px;\n  background: var(--wb-surface-2);\n  color: var(--wb-muted);\n  font-size: 11px;\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n  line-height: 1;\n}\n\n.nkb-src-item-title {\n  min-width: 0;\n  color: var(--wb-fg);\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.nkb-src-item-lib {\n  flex: 0 1 auto;\n  height: 20px;\n  padding: 0 6px;\n  border-radius: 5px;\n  font-size: 11px;\n  line-height: 1;\n}\n\n.nkb-src-item-excerpt {\n  margin: 0;\n  padding-left: 24px;\n  color: var(--wb-fg-2);\n  font-size: 12px;\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 3;\n  overflow: hidden;\n}\n\n.nkb-src-note {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n/* ------------------------------ responsive ------------------------------- */\n\n@media (max-width: 360px) {\n  .nkb-panel-head {\n    padding: 10px 12px;\n    gap: 6px;\n  }\n\n  .nkb-panel-head-label {\n    display: none;\n  }\n\n  .nkb-panel-body {\n    padding: 10px;\n  }\n\n  .nkb-panel-foot {\n    padding: 8px 10px 10px;\n  }\n\n  .nkb-src-item-excerpt {\n    padding-left: 0;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nkb-panel-switch,\n  .nkb-ksum-switch,\n  .nkb-panel-switch-thumb,\n  .nkb-ksum-switch-thumb,\n  .nkb-panel-item,\n  .nkb-panel-radio,\n  .nkb-panel-radio-dot,\n  .nkb-kp-composer,\n  .nkb-src-toggle {\n    transition: none;\n  }\n}\n\n/* Fallback drawer when a native right-sidebar session surface is not mounted yet. */\n.nkb-kp-fallback .nkb-kp-sheet-body {\n  padding: 0 !important;\n  overflow: hidden !important;\n  display: flex;\n  flex-direction: column;\n  height: min(70vh, 640px);\n  max-height: calc(100vh - 150px);\n}\n.nkb-kp-fallback .nkb-kp-sheet-inner {\n  flex: 1 1 auto;\n  min-height: 0;\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n}\n.nkb-kp-fallback .nkb-kp-sheet-inner > .nkb-panel-root {\n  height: 100%;\n  width: 100%;\n  min-height: 0;\n  border-radius: 0;\n}\n';

// src/client/ui-mode-model.ts
function knowledgeDefaultTab(mode) {
  return mode === "developer" ? "home" : "projects";
}
var KNOWLEDGE_TAB_DEFS = [
  { id: "home", label: "\u603B\u63A7\u53F0" },
  { id: "library", label: "\u8D44\u6599\u5E93" },
  { id: "projects", label: "\u4E1A\u52A1\u9879\u76EE" },
  { id: "skills", label: "\u6280\u80FD\u5E93" },
  { id: "recent", label: "\u6700\u8FD1\u66F4\u65B0" }
];
function knowledgeHeaderStatus(meta, mode) {
  const watcher = typeof meta?.watcher === "string" && meta.watcher ? meta.watcher : "off";
  const missing = Boolean(meta?.missingRoot);
  const active = !missing && watcher !== "off";
  const readOnly = Boolean(meta?.readOnly || meta?.lockConflict);
  const tone = active ? "ok" : "warn";
  if (mode === "developer") {
    const label2 = readOnly ? "\u53EA\u8BFB" : missing ? "\u6839\u76EE\u5F55\u79BB\u7EBF" : watcher === "fs.watch" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u6587\u4EF6\u76D1\u542C" : watcher === "poll" ? "\u81EA\u52A8\u540C\u6B65 \xB7 \u8F6E\u8BE2" : "\u81EA\u52A8\u540C\u6B65\u5DF2\u505C\u6B62";
    return { label: label2, tone, watcher };
  }
  const label = readOnly ? "\u53EA\u8BFB" : missing ? "\u6682\u65F6\u79BB\u7EBF" : active ? "\u5DF2\u540C\u6B65" : "\u540C\u6B65\u5DF2\u6682\u505C";
  return { label, tone, watcher };
}
function knowledgeHomeView(mode) {
  const developer = mode === "developer";
  return {
    showGuideNote: developer,
    showBoards: developer,
    compactProjects: !developer
  };
}
function knowledgeConnectionState(meta) {
  const rootText = typeof meta?.root === "string" && meta.root.trim() ? meta.root : "\u672A\u8FDE\u63A5";
  const connected = Boolean(meta?.configured) && rootText !== "\u672A\u8FDE\u63A5";
  if (!connected) return { label: "\u672A\u8FDE\u63A5", tone: "warn", rootText };
  if (meta?.missingRoot) return { label: "\u6682\u65F6\u79BB\u7EBF", tone: "warn", rootText };
  return { label: "\u5DF2\u8FDE\u63A5", tone: "ok", rootText };
}
function knowledgePermissionState(meta) {
  if (!meta) return { key: "unknown", label: "\u72B6\u6001\u672A\u77E5" };
  if (meta.missingRoot) return { key: "offline", label: "\u79BB\u7EBF\uFF08\u76EE\u5F55\u4E0D\u53EF\u7528\uFF09" };
  if (meta.lockConflict) {
    const pid = meta.lockConflict && typeof meta.lockConflict === "object" && meta.lockConflict.pid ? `\uFF08PID ${meta.lockConflict.pid}\uFF09` : "";
    return { key: "locked", label: `\u53EA\u8BFB \xB7 \u88AB\u5176\u4ED6\u5B9E\u4F8B\u9501\u5B9A${pid}` };
  }
  if (meta.readOnly) return { key: "readonly", label: "\u53EA\u8BFB\uFF08\u4E0D\u4FEE\u6539\u539F\u76EE\u5F55\uFF09" };
  return { key: "readwrite", label: "\u53EF\u8BFB\u5199" };
}
function knowledgeRootSourceLabel(source) {
  if (typeof source !== "string" || !source) return "\u672A\u8BB0\u5F55";
  if (source === "settings") return "\u9762\u677F\u8BBE\u7F6E\uFF08settings\uFF09";
  if (source === "config") return "\u5DE5\u4F5C\u53F0\u914D\u7F6E\uFF08config\uFF09";
  if (source === "workbench") return "\u5DE5\u4F5C\u53F0\u9ED8\u8BA4\uFF08workbench\uFF09";
  if (source === "env" || source.startsWith("env:")) {
    return source === "env" ? "\u73AF\u5883\u53D8\u91CF\uFF08env\uFF09" : `\u73AF\u5883\u53D8\u91CF\uFF08${source}\uFF09`;
  }
  return source;
}

// src/client/knowledge/project-model.ts
function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function parseTimeMs(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}
function localDayKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
function formatDayLabel(iso, now = Date.now()) {
  const ms = parseTimeMs(iso);
  if (ms === null) return "";
  const date = new Date(ms);
  const today = new Date(now);
  if (localDayKey(date) === localDayKey(today)) return "\u4ECA\u5929";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (localDayKey(date) === localDayKey(yesterday)) return "\u6628\u5929";
  if (date.getFullYear() === today.getFullYear()) return `${date.getMonth() + 1}\u6708${date.getDate()}\u65E5`;
  return `${date.getFullYear()}\u5E74${date.getMonth() + 1}\u6708${date.getDate()}\u65E5`;
}
function formatRelativeDateTime(iso, now = Date.now()) {
  const ms = parseTimeMs(iso);
  if (ms === null) return "";
  const date = new Date(ms);
  const day = formatDayLabel(iso, now);
  if (day === "\u4ECA\u5929" || day === "\u6628\u5929") return `${day} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  return day;
}
function formatClockTime(iso) {
  const ms = parseTimeMs(iso);
  if (ms === null) return "";
  const date = new Date(ms);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}
function fileNameOfRel(rel) {
  const text = typeof rel === "string" ? rel.replace(/\\/g, "/").replace(/\/+$/, "") : "";
  if (!text) return "";
  const base = text.split("/").pop() ?? "";
  return base.replace(/\.(md|markdown|txt)$/i, "");
}
function dirNameOfRel(rel) {
  const idx = rel.lastIndexOf("/");
  return idx >= 0 ? rel.slice(0, idx) : "";
}
var PREFERRED_CATEGORIES = ["\u5DE5\u5177\u4E0E\u7F51\u7AD9", "\u5185\u5BB9", "\u6D3B\u52A8", "\u8BFE\u7A0B"];
function projectCategory(project) {
  return asText(project?.category) || "\u672A\u5206\u7C7B";
}
function projectDisplayName(project) {
  return asText(project?.title) || asText(project?.name) || "\u672A\u547D\u540D\u9879\u76EE";
}
function projectProgressText(project) {
  return asText(project?.currentProgress) || asText(project?.doing) || asText(project?.next);
}
function projectUpdatedMs(project) {
  return parseTimeMs(project?.updatedAt) ?? parseTimeMs(project?.createdAt) ?? parseTimeMs(project?.delivery?.updatedAt) ?? 0;
}
function projectUpdatedAt(project) {
  if (parseTimeMs(project?.updatedAt) !== null) return String(project.updatedAt);
  if (parseTimeMs(project?.createdAt) !== null) return String(project.createdAt);
  if (parseTimeMs(project?.delivery?.updatedAt) !== null) return String(project.delivery.updatedAt);
  return null;
}
function projectCategories(projects) {
  const present = [];
  for (const project of Array.isArray(projects) ? projects : []) {
    const category = projectCategory(project);
    if (!present.includes(category)) present.push(category);
  }
  const preferred = PREFERRED_CATEGORIES.filter((c) => present.includes(c));
  const rest = present.filter((c) => !PREFERRED_CATEGORIES.includes(c));
  return ["\u5168\u90E8", ...preferred, ...rest];
}
function compareNames(a, b) {
  return projectDisplayName(a).localeCompare(projectDisplayName(b), "zh");
}
function sortProjects(projects, starred, mode) {
  const starredSet = starred instanceof Set ? starred : new Set(starred ?? []);
  const list = (Array.isArray(projects) ? projects : []).map((project, index) => ({ project, index }));
  const byUpdatedDesc = (a, b) => {
    const diff = projectUpdatedMs(b.project) - projectUpdatedMs(a.project);
    return diff !== 0 ? diff : compareNames(a.project, b.project) || a.index - b.index;
  };
  list.sort((a, b) => {
    if (mode === "name") return compareNames(a.project, b.project) || a.index - b.index;
    if (mode === "pinned") {
      const pinDiff = Number(starredSet.has(String(b.project?.id))) - Number(starredSet.has(String(a.project?.id)));
      if (pinDiff !== 0) return pinDiff;
    }
    return byUpdatedDesc(a, b);
  });
  return list.map((entry) => entry.project);
}
function topProjects(projects, starred, limit = 5) {
  return sortProjects(projects, starred, "pinned").slice(0, Math.max(0, limit));
}
function filterProjects(projects, category, query, docNamesByProjectId) {
  const q = query.trim().toLowerCase();
  return (Array.isArray(projects) ? projects : []).filter((project) => {
    if (category && category !== "\u5168\u90E8" && projectCategory(project) !== category) return false;
    if (!q) return true;
    const docNames = docNamesByProjectId?.[String(project?.id)] ?? [];
    const haystack = [
      project?.name,
      project?.title,
      project?.goal,
      project?.currentProgress,
      project?.doing,
      project?.next,
      project?.delivery?.name,
      ...docNames
    ].map((v) => typeof v === "string" ? v : "").join(" ").toLowerCase();
    return haystack.includes(q);
  });
}
function deliveryStateOf(project) {
  const delivery = project?.delivery;
  if (!delivery || typeof delivery !== "object" || !delivery.rel) return "none";
  return delivery.exists ? "exists" : "missing";
}
function deliveryLabelOf(project) {
  const state = deliveryStateOf(project);
  if (state === "exists") {
    return asText(project.delivery?.name) || fileNameOfRel(project.delivery?.rel) || String(project.delivery.rel);
  }
  return state === "missing" ? "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" : "\u5C1A\u672A\u6307\u5B9A";
}
function projectStatusLabel(status) {
  const text = asText(status);
  switch (text) {
    case "ongoing":
    case "in-progress":
    case "active":
      return "\u8FDB\u884C\u4E2D";
    case "completed":
    case "done":
      return "\u5DF2\u5B8C\u6210";
    case "paused":
      return "\u5DF2\u6682\u505C";
    default:
      return text;
  }
}
function starredStorageKey(libraryKey) {
  return `no996.knowledge.starred.v1:${libraryKey || "default"}`;
}
function libraryKeyOfMeta(meta) {
  return asText(meta?.libraryId) || asText(meta?.root);
}
function parseStarredProjects(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out = [];
    for (const value of parsed) {
      if (typeof value === "string" && value && !out.includes(value)) out.push(value);
    }
    return out;
  } catch {
    return [];
  }
}
function toggleStarredProject(starred, projectId) {
  if (!projectId) return [...starred];
  return starred.includes(projectId) ? starred.filter((id) => id !== projectId) : [...starred, projectId];
}
function skillCategories(skills) {
  const out = ["\u5168\u90E8"];
  for (const skill of Array.isArray(skills) ? skills : []) {
    const category = asText(skill?.category);
    if (category && !out.includes(category)) out.push(category);
  }
  return out;
}
function filterSkills(skills, category, query) {
  const q = query.trim().toLowerCase();
  return (Array.isArray(skills) ? skills : []).filter((skill) => {
    if (category && category !== "\u5168\u90E8" && asText(skill?.category) !== category) return false;
    if (!q) return true;
    const haystack = [skill?.name, skill?.displayName, skill?.description, skill?.category].map((v) => typeof v === "string" ? v : "").join(" ").toLowerCase();
    return haystack.includes(q);
  });
}
var SKILLS_ROOT = "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93";
function changeVerb(type) {
  switch (type) {
    case "added":
      return "\u65B0\u589E";
    case "updated":
    case "skill-updated":
      return "\u4FEE\u6539";
    case "removed":
    case "skill-removed":
      return "\u5220\u9664";
    case "folder-added":
      return "\u65B0\u5EFA\u6587\u4EF6\u5939";
    default:
      return "\u66F4\u65B0";
  }
}
function buildSummary(items, kind) {
  const segments = [];
  const byVerb = /* @__PURE__ */ new Map();
  for (const item of items) {
    const verb = changeVerb(item.type);
    if (kind === "skill" && (item.name === "SKILL" || item.type === "skill-updated" || item.type === "skill-removed")) {
      const label = "\u6280\u80FD\u8BF4\u660E";
      const list2 = byVerb.get(verb) ?? [];
      if (!list2.includes(label)) list2.push(label);
      byVerb.set(verb, list2);
      continue;
    }
    const list = byVerb.get(verb) ?? [];
    if (item.name && !list.includes(item.name)) list.push(item.name);
    byVerb.set(verb, list);
  }
  for (const verb of ["\u65B0\u589E", "\u4FEE\u6539", "\u5220\u9664", "\u65B0\u5EFA\u6587\u4EF6\u5939", "\u66F4\u65B0"]) {
    const names = byVerb.get(verb);
    if (!names || names.length === 0) continue;
    const shown = names.slice(0, 2).join("\u3001");
    const more = names.length > 2 ? `\u7B49 ${names.length} \u4E2A\u6587\u4EF6` : "";
    segments.push(`${verb}\u4E86${shown}${more}`);
  }
  return segments.join("\uFF0C");
}
function projectOfRel(projects, rel) {
  let best = null;
  for (const project of Array.isArray(projects) ? projects : []) {
    const projectRel = asText(project?.rel);
    if (!projectRel) continue;
    if (rel === projectRel || rel.startsWith(`${projectRel}/`)) {
      if (!best || projectRel.length > String(best.rel).length) best = project;
    }
  }
  return best;
}
function skillPackageOf(rel, type) {
  if (type === "skill-updated" || type === "skill-removed") return rel;
  if (rel === SKILLS_ROOT || rel.startsWith(`${SKILLS_ROOT}/`)) {
    const rest = rel.slice(SKILLS_ROOT.length + 1);
    const first = rest.split("/")[0];
    return first ? `${SKILLS_ROOT}/${first}` : SKILLS_ROOT;
  }
  return null;
}
function skillTitleOf(skills, packageRel) {
  for (const skill of Array.isArray(skills) ? skills : []) {
    const rel = asText(skill?.rel);
    if (rel === packageRel) {
      return asText(skill?.displayName) || asText(skill?.name) || fileNameOfRel(packageRel);
    }
  }
  return fileNameOfRel(packageRel) || packageRel;
}
function groupRecentChanges(changes, projects, skills, now = Date.now()) {
  const byKey = /* @__PURE__ */ new Map();
  for (const change of Array.isArray(changes) ? changes : []) {
    const rel = asText(change?.rel).replace(/\\/g, "/");
    const type = asText(change?.type);
    const at = asText(change?.at);
    if (!rel || !type || parseTimeMs(at) === null) continue;
    const item = {
      type,
      label: changeVerb(type),
      rel,
      name: fileNameOfRel(rel),
      at,
      revision: typeof change?.revision === "number" ? change.revision : null
    };
    const dayKey = localDayKey(new Date(parseTimeMs(at)));
    const skillPackage = skillPackageOf(rel, type);
    const project = skillPackage ? null : projectOfRel(projects, rel);
    let key;
    let kind;
    let title;
    let projectId = null;
    let projectName = null;
    let skillRel = null;
    if (skillPackage) {
      kind = "skill";
      skillRel = skillPackage;
      key = `skill:${skillPackage}`;
      title = skillTitleOf(skills, skillPackage);
    } else if (project) {
      kind = "project";
      projectId = String(project.id ?? "");
      projectName = projectDisplayName(project);
      key = `project:${projectId || project.rel}`;
      title = projectName;
    } else {
      kind = "material";
      const dir = dirNameOfRel(rel);
      key = `material:${dir}`;
      const dirBase = dir ? fileNameOfRel(dir) : "";
      title = dirBase || item.name || rel;
    }
    const groupKey = `${dayKey}|${key}`;
    let group = byKey.get(groupKey);
    if (!group) {
      group = {
        key: groupKey,
        kind,
        dayKey,
        projectId,
        projectName,
        skillRel,
        title,
        summary: "",
        at,
        items: [],
        changeCount: 0
      };
      byKey.set(groupKey, group);
    }
    group.items.push(item);
    if ((parseTimeMs(at) ?? 0) > (parseTimeMs(group.at) ?? 0)) group.at = at;
  }
  const daysMap = /* @__PURE__ */ new Map();
  for (const group of byKey.values()) {
    group.items.sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0));
    group.changeCount = group.items.length;
    group.summary = buildSummary(group.items, group.kind);
    const list = daysMap.get(group.dayKey) ?? [];
    list.push(group);
    daysMap.set(group.dayKey, list);
  }
  const days = [];
  for (const [dayKey, groups] of daysMap.entries()) {
    groups.sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0) || a.title.localeCompare(b.title, "zh"));
    days.push({ key: dayKey, label: formatDayLabel(groups[0]?.at ?? `${dayKey}T00:00:00`, now) || dayKey, groups });
  }
  days.sort((a, b) => b.key.localeCompare(a.key));
  return days;
}
function filterRecentDays(days, kind, query) {
  const q = query.trim().toLowerCase();
  const out = [];
  for (const day of days) {
    const groups = day.groups.filter((group) => {
      if (kind !== "all" && group.kind !== kind) return false;
      if (!q) return true;
      const haystack = [
        group.title,
        group.projectName ?? "",
        group.summary,
        ...group.items.map((item) => `${item.name} ${item.rel}`)
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    });
    if (groups.length > 0) out.push({ ...day, groups });
  }
  return out;
}
function projectHistoryFromChanges(project, changes, limit = 6, now = Date.now()) {
  const projectRel = asText(project?.rel);
  if (!projectRel || !Array.isArray(changes)) return [];
  const rows = changes.filter((c) => {
    const rel = asText(c?.rel).replace(/\\/g, "/");
    return rel.startsWith(`${projectRel}/`) && parseTimeMs(c?.at) !== null && asText(c?.type);
  }).sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0)).slice(0, Math.max(0, limit));
  return rows.map((c) => {
    const name2 = fileNameOfRel(asText(c.rel)) || asText(c.rel);
    return { date: formatDayLabel(c.at, now), text: `${changeVerb(asText(c.type))}\u4E86${name2}` };
  });
}

// src/client/onboarding.tsx
var import_react7 = require("react");
var import_dsh_client_ui_primitives7 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/knowledge/onboarding-model.ts
function examplesEligible(intent, mode, readOnly) {
  return intent === "init" && mode === "standard" && !readOnly;
}
var PERMISSION_LABEL = {
  readwrite: "\u53EF\u8BFB\u5199",
  readonly: "\u53EA\u8BFB",
  locked: "\u5DF2\u9501\u5B9A",
  denied: "\u65E0\u6743\u9650",
  missing: "\u76EE\u5F55\u5C1A\u672A\u521B\u5EFA"
};
function permissionLabel(permission) {
  return PERMISSION_LABEL[permission] || (permission ? permission : "\u672A\u77E5");
}
function permissionTone(permission) {
  if (permission === "readwrite") return "ok";
  if (permission === "readonly" || permission === "locked") return "warn";
  if (permission === "denied") return "danger";
  return "neutral";
}
function isRestrictedPermission(permission) {
  return permission === "readonly" || permission === "locked" || permission === "denied";
}
function rootOf(meta) {
  if (!meta || typeof meta !== "object") return "";
  for (const key of ["root", "dataRoot", "libraryRoot"]) {
    const value = meta[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  if (meta.library && typeof meta.library.root === "string" && meta.library.root.trim()) return meta.library.root.trim();
  return "";
}
function baseName(path) {
  const cleaned = String(path || "").trim().replace(/[\\/]+$/, "");
  if (!cleaned) return "";
  if (/^[A-Za-z]:$/.test(cleaned)) return cleaned;
  const parts = cleaned.split(/[\\/]/);
  return parts[parts.length - 1] || cleaned;
}
function isRootLocked(meta) {
  if (!meta || typeof meta !== "object") return false;
  if (meta.rootLocked === true) return true;
  if (meta.settingsEditable === false) return true;
  const source = meta.rootSource == null ? "" : String(meta.rootSource);
  return source === "config" || source.startsWith("env");
}
function fallbackMetaPermission(meta) {
  const summary = typeof meta?.permissionSummary === "string" ? meta.permissionSummary : "";
  if (typeof meta?.permission === "string" && PERMISSION_LABEL[meta.permission]) {
    return { label: permissionLabel(meta.permission), tone: permissionTone(meta.permission), summary };
  }
  if (meta?.lockConflict === true) return { label: "\u5DF2\u9501\u5B9A", tone: "warn", summary };
  if (meta?.readOnly === true || meta?.mode === "readonly") return { label: "\u53EA\u8BFB", tone: "warn", summary };
  if (meta?.readOnly === false || meta?.mode === "readwrite") return { label: "\u53EF\u8BFB\u5199", tone: "ok", summary };
  if (typeof meta?.permissionSummary === "string" && meta.permissionSummary.trim()) {
    return { label: "\u6743\u9650\u53D7\u9650", tone: "warn", summary };
  }
  return { label: "\u72B6\u6001\u672A\u77E5", tone: "neutral", summary };
}
function welcomePermissionOf(rootPath, meta) {
  return rootPath ? fallbackMetaPermission(meta) : { label: "\u672A\u9009\u62E9\u4F4D\u7F6E", tone: "neutral", summary: "" };
}
function defaultModeFor(info, readOnly) {
  if (readOnly) return "index";
  const recommended = String(info?.recommendedMode ?? "");
  if (recommended === "index" || recommended === "readonly") return "index";
  if (recommended === "standard" || recommended === "attach" || recommended === "copy") return "standard";
  return info?.plan?.mode === "index" ? "index" : "standard";
}
function modeLabel(mode) {
  return mode === "index" ? "\u4FDD\u7559\u539F\u6709\u7ED3\u6784" : "\u6807\u51C6\u77E5\u8BC6\u5E93";
}
function numText(value) {
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "\u2014";
}
function logTime(at) {
  if (typeof at !== "string" || !at) return "";
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
function humanAction(action) {
  if (typeof action !== "string") return void 0;
  const text = action.trim();
  if (!text) return void 0;
  return /[\u4e00-\u9fff]/.test(text) || /\s/.test(text) ? text : void 0;
}
function restrictedBanner(permission) {
  if (permission === "readonly") {
    return "\u8BE5\u76EE\u5F55\u4E3A\u53EA\u8BFB\uFF0C\u4E0D\u80FD\u5199\u5165\u539F\u4F4D\u7F6E\u3002\u53EF\u4EE5\u300C\u53EA\u8BFB\u4F7F\u7528\u300D\uFF08\u7D22\u5F15\u4E0E\u914D\u7F6E\u4FDD\u5B58\u5728\u5DE5\u4F5C\u53F0\u6570\u636E\u76EE\u5F55\uFF0C\u4E0D\u5199\u5165\u539F\u76EE\u5F55\uFF09\uFF0C\u6216\u300C\u590D\u5236\u5E76\u5BFC\u5165\u300D\u5230\u65B0\u4F4D\u7F6E\u540E\u518D\u521D\u59CB\u5316\u3002";
  }
  if (permission === "locked") {
    return "\u8BE5\u76EE\u5F55\u6B63\u88AB\u53E6\u4E00\u4E2A\u5DE5\u4F5C\u53F0\u5B9E\u4F8B\u5360\u7528\uFF08\u5DF2\u9501\u5B9A\uFF09\uFF0C\u6682\u65F6\u4E0D\u80FD\u5199\u5165\u539F\u4F4D\u7F6E\u3002\u53EF\u4EE5\u300C\u590D\u5236\u5E76\u5BFC\u5165\u300D\u5230\u65B0\u4F4D\u7F6E\u540E\u518D\u521D\u59CB\u5316\uFF0C\u6216\u91CD\u65B0\u9009\u62E9\u76EE\u5F55\u3002";
  }
  if (permission === "denied") {
    return "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u5199\u5165\u8BE5\u76EE\u5F55\uFF0C\u4E0D\u80FD\u5199\u5165\u539F\u4F4D\u7F6E\u3002\u8BF7\u91CD\u65B0\u9009\u62E9\u76EE\u5F55\uFF0C\u6216\u5C06\u53EF\u8BFB\u53D6\u7684\u5185\u5BB9\u300C\u590D\u5236\u5E76\u5BFC\u5165\u300D\u5230\u6709\u6743\u9650\u7684\u65B0\u4F4D\u7F6E\u3002";
  }
  return "\u8BE5\u76EE\u5F55\u6682\u65F6\u65E0\u6CD5\u5199\u5165\u539F\u4F4D\u7F6E\u3002\u53EF\u4EE5\u300C\u590D\u5236\u5E76\u5BFC\u5165\u300D\u5230\u65B0\u4F4D\u7F6E\u540E\u518D\u521D\u59CB\u5316\uFF0C\u6216\u91CD\u65B0\u9009\u62E9\u76EE\u5F55\u3002";
}
function inspectionReadOnly(info) {
  return String(info?.permission ?? "") === "readonly";
}
var STAGE_KEYS = ["permission", "config", "index", "verify"];
var STAGE_LABEL = {
  permission: "\u68C0\u67E5\u6743\u9650",
  config: "\u51C6\u5907\u914D\u7F6E",
  index: "\u5EFA\u7ACB\u7D22\u5F15",
  verify: "\u6821\u9A8C\u7ED3\u679C",
  done: "\u5B8C\u6210",
  error: "\u51FA\u9519"
};
var STAGE_STEPS = [
  { key: "permission", label: "\u68C0\u67E5\u6743\u9650" },
  { key: "config", label: "\u51C6\u5907\u914D\u7F6E" },
  { key: "index", label: "\u5EFA\u7ACB\u7D22\u5F15" },
  { key: "verify", label: "\u6821\u9A8C\u7ED3\u679C" }
];
function deriveOnboardingViewStage(stage, inspectPhase, progressFail) {
  if (stage === "welcome") return "welcome";
  if (stage === "inspect") return inspectPhase === "scanning" ? "scanning" : "choose";
  if (stage === "confirm") return "confirm";
  if (stage === "progress") return progressFail ? "error" : "progress";
  return "done";
}
function deriveProgressFail(stage, job, pollError, runError) {
  if (stage !== "progress") return null;
  if (job?.state === "error") {
    return {
      message: typeof job?.error?.message === "string" && job.error.message ? job.error.message : "\u4EFB\u52A1\u6267\u884C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
      action: humanAction(job?.error?.action)
    };
  }
  if (pollError) return { message: pollError };
  if (runError) return { message: runError };
  return null;
}

// src/client/knowledge/onboarding/shared.tsx
var import_jsx_runtime8 = require("react/jsx-runtime");
function SvgIcon({ size = 16, className, children }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      className,
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:18:5:svg",
      children
    }
  );
}
function IconChevronLeft({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SvgIcon, { size, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M15 6l-6 6 6 6", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:34:31:path" }) });
}
function IconChevronDown({ size = 14 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SvgIcon, { size, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M6 9l6 6 6-6", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:38:31:path" }) });
}
function IconFolder({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SvgIcon, { size, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:44:7:path" }) });
}
function IconCopy({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(SvgIcon, { size, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("rect", { x: "9", y: "9", width: "11", height: "11", rx: "2", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:52:7:rect" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M5 15V6a2 2 0 0 1 2-2h9", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:53:7:path" })
  ] });
}
function IconCheck({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SvgIcon, { size, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M5 12.5l4.2 4.2L19 7", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:59:31:path" }) });
}
function IconCheckCircle({ size = 32 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(SvgIcon, { size, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("circle", { cx: "12", cy: "12", r: "9", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:65:7:circle" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M8 12.3l2.8 2.8L16 9.6", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:66:7:path" })
  ] });
}
function IconShield({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(SvgIcon, { size, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 3.5l7 2.6v5.3c0 4.2-2.9 7.2-7 9.1-4.1-1.9-7-4.9-7-9.1V6.1z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:74:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M9 12l2.2 2.2 4-4.2", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:75:7:path" })
  ] });
}
function IconRefresh({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(SvgIcon, { size, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M20 12a8 8 0 1 1-2.4-5.7", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:83:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M20 4.5v4.2h-4.2", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:84:7:path" })
  ] });
}
function IconChat({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(SvgIcon, { size, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 19.5l1.3-4.4A7.5 7.5 0 1 1 20 11.5z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:92:7:path" }) });
}
function IconAlert({ size = 15 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(SvgIcon, { size, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 4.2l8.2 14.6H3.8z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:100:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 9.6v4.2", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:101:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 16.3v.1", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:102:7:path" })
  ] });
}
function BookGlyph({ size = 30 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:109:5:svg",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 6.6C10.6 5.4 8.5 4.9 5 4.9v12.7c3.5 0 5.6.5 7 1.7 1.4-1.2 3.5-1.7 7-1.7V4.9c-3.5 0-5.6.5-7 1.7Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:120:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M12 6.6v12.7", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:121:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("path", { d: "M7.8 8.7c1 0 1.8.1 2.5.4M7.8 11.5c1 0 1.8.1 2.5.4M13.7 9.1c.7-.3 1.5-.4 2.5-.4M13.7 11.9c.7-.3 1.5-.4 2.5-.4", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:122:7:path" })
      ]
    }
  );
}
function CopyPathButton({
  copyKey,
  text,
  copyState,
  onCopy
}) {
  const active = copyState && copyState.key === copyKey ? copyState : null;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    Button3,
    {
      variant: "secondary",
      size: "sm",
      icon: active ? active.ok ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconCheck, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconAlert, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconCopy, { size: 14 }),
      onClick: () => onCopy(copyKey, text),
      "aria-label": active ? active.ok ? "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F" : "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u590D\u5236\u8DEF\u5F84" : "\u590D\u5236\u77E5\u8BC6\u5E93\u4F4D\u7F6E",
      "data-nkb-ob-copy": copyKey,
      children: active ? active.ok ? "\u5DF2\u590D\u5236" : "\u590D\u5236\u5931\u8D25" : "\u590D\u5236"
    }
  );
}
function LocationBar({
  root,
  copyKey,
  copyState,
  onCopy,
  onPickLocation,
  onEditLocation,
  picking = false,
  disabled = false,
  changeLabel = "\u66F4\u6362"
}) {
  const change = onPickLocation || onEditLocation;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { className: `nkb-ob-location ${disabled || picking ? "is-busy" : ""}`.trim(), "data-nkb-ob-location": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:181:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
      Pressable3,
      {
        type: "button",
        className: "nkb-ob-location__main",
        onClick: onPickLocation || onEditLocation,
        disabled: !change || disabled || picking,
        title: change ? onPickLocation ? "\u70B9\u51FB\u6253\u5F00\u7CFB\u7EDF\u6587\u4EF6\u5939\u9009\u62E9" : "\u70B9\u51FB\u624B\u52A8\u586B\u5199\u8DEF\u5F84" : root || void 0,
        "data-nkb-ob-location-open": "",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "nkb-ob-location__icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:190:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconFolder, { size: 15 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { className: "nkb-ob-location__path", title: root || void 0, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:191:9:span", children: root || "\u5C1A\u672A\u9009\u62E9\u6587\u4EF6\u5939" })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { className: "nkb-ob-location__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/shared.tsx:193:7:span", children: [
      root ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(CopyPathButton, { copyKey, text: root, copyState, onCopy }) : null,
      onPickLocation ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        Button3,
        {
          variant: "secondary",
          size: "sm",
          icon: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(IconFolder, { size: 14 }),
          onClick: onPickLocation,
          loading: picking,
          disabled: disabled || picking,
          "data-nkb-ob-location-pick": "",
          children: changeLabel
        }
      ) : onEditLocation ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        Button3,
        {
          variant: "secondary",
          size: "sm",
          onClick: onEditLocation,
          disabled: disabled || picking,
          "data-nkb-ob-location-edit": "",
          children: changeLabel
        }
      ) : null
    ] })
  ] });
}
function StatStripFor({ info }) {
  const stats = info?.stats && typeof info.stats === "object" ? info.stats : {};
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    StatsStrip2,
    {
      items: [
        { key: "totalFiles", value: numText(stats.totalFiles), label: "\u53D1\u73B0\u6587\u4EF6" },
        { key: "indexable", value: numText(stats.indexable), label: "\u53EF\u7D22\u5F15" },
        { key: "excluded", value: numText(stats.excluded), label: "\u6392\u9664" }
      ]
    }
  );
}

// src/client/knowledge/onboarding/views/done.tsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function DoneView({
  info,
  fallbackRoot,
  readOnlyFallback,
  warning,
  actionError,
  acting,
  copyState,
  onCopy,
  onEnter,
  onChat,
  onOpenConversation
}) {
  const data = info && typeof info === "object" ? info : {};
  const root = rootOf(data) || fallbackRoot || "";
  const rawName = typeof data.name === "string" && data.name.trim() ? data.name.trim() : "";
  const name2 = rawName || baseName(root) || "\u5F53\u524D\u77E5\u8BC6\u5E93";
  const docsCount = typeof data.docsCount === "number" && Number.isFinite(data.docsCount) ? data.docsCount : null;
  const readOnly = data.readOnly === true || data.mode === "readonly" || data.lockConflict === true || readOnlyFallback;
  const indexing = data.indexing === true;
  const statusText = indexing ? "\u6B63\u5728\u7D22\u5F15" : readOnly ? "\u53EA\u8BFB\u53EF\u7528" : "\u7D22\u5F15\u5DF2\u5C31\u7EEA";
  const statusTone = indexing ? "accent" : readOnly ? "warn" : "ok";
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-done", "data-nkb-onboarding-done": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:42:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "nkb-ob-done__glyph", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:43:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconCheckCircle, { size: 32 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("h1", { className: "nkb-ob-done__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:44:7:h1", children: "\u77E5\u8BC6\u5E93\u5DF2\u5C31\u7EEA" }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("p", { className: "nkb-ob-done__lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:45:7:p", children: [
      "\u300C",
      name2,
      "\u300D",
      readOnly ? "\u5DF2\u5EFA\u7ACB\u53EA\u8BFB\u7D22\u5F15\uFF0C\u53EF\u4EE5\u68C0\u7D22\u5E76\u5728\u5BF9\u8BDD\u4E2D\u8C03\u7528\u3002" : "\u5DF2\u5B8C\u6210\u521D\u59CB\u5316\uFF0C\u53EF\u4EE5\u68C0\u7D22\u5E76\u5728\u5BF9\u8BDD\u4E2D\u8C03\u7528\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("dl", { className: "nkb-ob-facts nkb-ob-facts--done", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:46:7:dl", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:47:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:48:11:dt", children: "\u77E5\u8BC6\u5E93\u540D\u79F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:49:11:dd", children: name2 })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:51:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:52:11:dt", children: "\u5DF2\u7D22\u5F15\u6587\u6863" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dd", { className: "nkb-ob-num", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:53:11:dd", children: docsCount !== null ? `${docsCount} \u7BC7` : "\u2014" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:55:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:56:11:dt", children: "\u7D22\u5F15\u72B6\u6001" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:57:11:dd", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Chip2, { tone: statusTone, children: statusText }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-fact nkb-ob-fact--location", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:59:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:60:11:dt", children: "\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:61:11:dd", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(LocationBar, { root, copyKey: "done-root", copyState, onCopy }) })
      ] })
    ] }),
    readOnly ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { className: "nkb-ob-done__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:67:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Banner2, { tone: "warn", role: "status", "data-nkb-ob-readonly-note": "", children: "\u5F53\u524D\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53EF\u4EE5\u68C0\u7D22\u5E76\u5728\u5BF9\u8BDD\u4E2D\u8C03\u7528\u77E5\u8BC6\u5E93\u5185\u5BB9\uFF0C\u4F46\u4E0D\u4F1A\u4FEE\u6539\u3001\u79FB\u52A8\u6216\u5220\u9664\u539F\u76EE\u5F55\u4E2D\u7684\u6587\u4EF6\uFF0C\u4E5F\u4E0D\u4F1A\u5411\u539F\u76EE\u5F55\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\u3002" }) }) : null,
    warning ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Banner2, { tone: "warn", role: "status", children: warning }) : null,
    actionError ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(Banner2, { tone: "error", role: "alert", children: actionError }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { className: "nkb-ob-done__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/done.tsx:75:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Button3,
        {
          variant: "primary",
          onClick: onEnter,
          loading: acting === "enter",
          disabled: acting !== null,
          "data-nkb-enter-library": "",
          children: "\u8FDB\u5165\u77E5\u8BC6\u5E93"
        }
      ),
      onOpenConversation ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
        Button3,
        {
          variant: "secondary",
          icon: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(IconChat, { size: 16 }),
          onClick: onChat,
          loading: acting === "chat",
          disabled: acting !== null,
          "data-nkb-enable-conversation": "",
          children: "\u5728\u5BF9\u8BDD\u4E2D\u542F\u7528"
        }
      ) : null
    ] })
  ] });
}

// src/client/knowledge/onboarding/views/progress.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function ProgressView({
  job,
  lastStage,
  readOnly,
  mode,
  logsOpen,
  onToggleLogs,
  fail,
  retrying,
  canRetry,
  onRetry,
  onBack
}) {
  const rawStage = typeof job?.stage === "string" ? job.stage : "";
  const effectiveStage = STAGE_KEYS.includes(rawStage) ? rawStage : lastStage;
  const currentIdx = STAGE_KEYS.indexOf(effectiveStage);
  const isDoneJob = job?.state === "done" && !fail;
  const isError = Boolean(fail) || job?.state === "error";
  const total = typeof job?.total === "number" && Number.isFinite(job.total) ? job.total : null;
  const processed = typeof job?.processed === "number" && Number.isFinite(job.processed) ? job.processed : null;
  const hasTotal = total !== null && total > 0;
  const processedSafe = processed !== null ? processed : 0;
  const percent = hasTotal && total !== null ? Math.max(0, Math.min(100, Math.round(processedSafe / total * 100))) : null;
  const logs = Array.isArray(job?.logs) ? job.logs : [];
  const jobState = fail ? "error" : typeof job?.state === "string" ? job.state : "pending";
  const jobStage = rawStage || lastStage || "";
  const heading = fail ? readOnly ? "\u53EA\u8BFB\u7D22\u5F15\u672A\u5B8C\u6210" : "\u521D\u59CB\u5316\u672A\u5B8C\u6210" : readOnly ? "\u6B63\u5728\u4EE5\u53EA\u8BFB\u65B9\u5F0F\u5EFA\u7ACB\u7D22\u5F15" : mode === "index" ? "\u6B63\u5728\u5EFA\u7ACB\u7D22\u5F15" : "\u6B63\u5728\u521D\u59CB\u5316\u77E5\u8BC6\u5E93";
  const lead = fail ? "\u4EFB\u52A1\u6CA1\u6709\u5B8C\u6210\u3002\u53EF\u4EE5\u91CD\u8BD5\u540C\u4E00\u65B9\u6848\uFF0C\u6216\u8FD4\u56DE\u4FEE\u6539\u540E\u91CD\u65B0\u5F00\u59CB\u3002" : typeof job?.label === "string" && job.label ? job.label : "\u6B63\u5728\u5904\u7406\uFF0C\u8BF7\u4FDD\u6301\u9875\u9762\u6253\u5F00\u3002";
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
    "div",
    {
      className: "nkb-ob-progress",
      "data-nkb-progress": "",
      "data-nkb-job-state": jobState,
      "data-nkb-job-stage": jobStage,
      "data-nkb-ob-progress-state": fail ? "error" : "running",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:56:5:div",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("header", { className: "nkb-ob-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:63:7:header", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("h1", { className: "nkb-ob-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:64:9:h1", children: heading }),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "nkb-ob-lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:65:9:p", children: lead })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("ol", { className: "nkb-ob-steps", "aria-label": "\u521D\u59CB\u5316\u9636\u6BB5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:68:7:ol", children: STAGE_STEPS.map((step, index) => {
          let stateClass = "";
          if (isDoneJob || index < currentIdx) stateClass = "is-done";
          else if (index === currentIdx) stateClass = isError ? "is-error" : "is-active";
          return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
            "li",
            {
              className: `nkb-ob-step ${stateClass}`.trim(),
              "aria-current": index === currentIdx ? "step" : void 0,
              "data-nkb-ob-step": step.key,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:74:13:li",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nkb-ob-step__dot", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:80:15:span", children: isDoneJob || index < currentIdx ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(IconCheck, { size: 11 }) : index + 1 }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nkb-ob-step__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:81:15:span", children: step.label })
              ]
            },
            step.key
          );
        }) }),
        fail ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-job-error": "", children: fail.action ? `${fail.message} \u5EFA\u8BAE\uFF1A${fail.action}` : fail.message }) : /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "nkb-ob-progress__meter", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:92:9:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "div",
            {
              className: `nkb-ob-progress__bar ${hasTotal ? "" : "is-indeterminate"}`.trim(),
              role: "progressbar",
              "aria-label": "\u7D22\u5F15\u8FDB\u5EA6",
              "aria-valuemin": 0,
              "aria-valuemax": hasTotal ? 100 : void 0,
              "aria-valuenow": hasTotal && percent !== null ? percent : void 0,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:93:11:div",
              children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nkb-ob-progress__fill", style: hasTotal && percent !== null ? { width: `${percent}%` } : void 0, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:101:13:span" })
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "nkb-ob-progress__count", "aria-live": "polite", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:103:11:p", children: !job ? "\u6B63\u5728\u542F\u52A8\u4EFB\u52A1\u2026" : hasTotal && percent !== null ? `\u5DF2\u5904\u7406 ${processedSafe} / ${total} \u4E2A\u6587\u4EF6 \xB7 ${percent}%` : processed !== null ? `\u5DF2\u5904\u7406 ${processedSafe} \u4E2A\u6587\u4EF6` : "\u6B63\u5728\u51C6\u5907\u7D22\u5F15\u4EFB\u52A1\u2026" })
        ] }),
        logs.length > 0 || !fail ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "nkb-ob-logs", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:116:9:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { className: "nkb-ob-logs__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:117:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Button3,
            {
              variant: "secondary",
              size: "sm",
              onClick: onToggleLogs,
              "aria-expanded": logsOpen,
              "aria-controls": "nkb-ob-job-logs",
              "data-nkb-job-log": "",
              icon: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: `nkb-ob-logs__chev ${logsOpen ? "is-open" : ""}`.trim(), "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:126:17:span", children: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(IconChevronDown, { size: 14 }) }),
              children: logsOpen ? "\u6536\u8D77\u65E5\u5FD7" : `\u67E5\u770B\u65E5\u5FD7\uFF08${logs.length}\uFF09`
            }
          ) }),
          logsOpen ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { id: "nkb-ob-job-logs", className: "nkb-ob-logs__list", "data-nkb-job-logs": "", "aria-label": "\u4EFB\u52A1\u65E5\u5FD7", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:133:13:div", children: logs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:134:36:p", children: "\u6682\u65E0\u65E5\u5FD7\u3002" }) : logs.map((entry, index) => {
            const level = entry?.level === "error" ? "error" : entry?.level === "warn" ? "warn" : "info";
            const message = typeof entry === "string" ? entry : typeof entry?.message === "string" ? entry.message : "";
            const at = typeof entry?.at === "string" ? logTime(entry.at) : "";
            const stageName = typeof entry?.stage === "string" ? STAGE_LABEL[entry.stage] || entry.stage : "";
            return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: `nkb-ob-log nkb-ob-log--${level}`, "data-nkb-job-log-entry": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:144:19:div", children: [
              at || stageName ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("span", { className: "nkb-ob-log__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:146:23:span", children: [
                at,
                stageName ? ` [${stageName}]` : ""
              ] }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("span", { className: "nkb-ob-log__msg", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:148:21:span", children: message })
            ] }, index);
          }) }) : null
        ] }) : null,
        fail ? /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)("div", { className: "nkb-ob-actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/progress.tsx:158:9:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            Button3,
            {
              variant: "primary",
              icon: /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(IconRefresh, { size: 15 }),
              onClick: onRetry,
              loading: retrying,
              disabled: !canRetry || retrying,
              "data-nkb-job-retry": "",
              children: "\u91CD\u8BD5"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(Button3, { variant: "secondary", onClick: onBack, disabled: retrying, "data-nkb-back-confirm": "", children: "\u8FD4\u56DE\u4FEE\u6539" })
        ] }) : null
      ]
    }
  );
}

// src/client/knowledge/onboarding/views/restricted.tsx
var import_jsx_runtime11 = require("react/jsx-runtime");
function RestrictedView({
  info,
  copyTarget,
  copyError,
  copySuggested,
  copying,
  copyState,
  onCopyTargetChange,
  onCopy,
  onSubmitCopy,
  onUseSuggested,
  onReselect,
  onReadOnlyUse
}) {
  const permission = String(info?.permission ?? "");
  const root = typeof info?.root === "string" ? info.root : "";
  const kindLabel = typeof info?.kindLabel === "string" ? info.kindLabel : "";
  const summary = info?.permissions && typeof info.permissions.summary === "string" ? info.permissions.summary : "";
  const canReadOnly = permission === "readonly";
  const suggestion = typeof info?.copyTarget === "string" ? info.copyTarget : "";
  const bannerTone = permission === "denied" ? "error" : "warn";
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nkb-ob-restricted", "data-nkb-ob-restricted": permission, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:41:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("header", { className: "nkb-ob-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:42:7:header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("h1", { className: "nkb-ob-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:43:9:h1", children: "\u8BE5\u76EE\u5F55\u4E0D\u80FD\u76F4\u63A5\u5199\u5165" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nkb-ob-lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:44:9:p", children: "\u68C0\u67E5\u5DF2\u5B8C\u6210\u3002\u539F\u4F4D\u7F6E\u6682\u65F6\u65E0\u6CD5\u5199\u5165\uFF0C\u8BF7\u9009\u62E9\u4E0B\u9762\u7684\u65B9\u5F0F\u7EE7\u7EED\uFF1B\u4E0D\u4F1A\u4FEE\u6539\u3001\u79FB\u52A8\u6216\u5220\u9664\u539F\u76EE\u5F55\u4E2D\u7684\u4EFB\u4F55\u6587\u4EF6\u3002" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      LocationBar,
      {
        root,
        copyKey: "restricted-root",
        copyState,
        onCopy,
        onEditLocation: onReselect,
        disabled: copying,
        changeLabel: "\u91CD\u65B0\u9009\u62E9"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nkb-ob-chips", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:55:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Chip2, { tone: permissionTone(permission), children: permissionLabel(permission) }),
      kindLabel ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Chip2, { children: kindLabel }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Banner2, { tone: bannerTone, role: "alert", "data-nkb-permission-warning": "", children: restrictedBanner(permission) }),
    summary ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:60:18:p", children: summary }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(StatStripFor, { info }),
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("section", { className: "nkb-ob-section nkb-ob-copy", "aria-label": "\u590D\u5236\u5E76\u5BFC\u5165", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:62:7:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("h2", { className: "nkb-ob-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:63:9:h2", children: "\u590D\u5236\u5E76\u5BFC\u5165\u5230\u65B0\u4F4D\u7F6E" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:64:9:p", children: "\u590D\u5236\u4F1A\u8BFB\u53D6\u5F53\u524D\u76EE\u5F55\u5E76\u5199\u5165\u4E00\u4EFD\u526F\u672C\u5230\u65B0\u4F4D\u7F6E\uFF0C\u518D\u5728\u65B0\u4F4D\u7F6E\u521D\u59CB\u5316\u77E5\u8BC6\u5E93\uFF1B\u4E0D\u4F1A\u4FEE\u6539\u539F\u76EE\u5F55\u4E2D\u7684\u6587\u4EF6\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        Input3,
        {
          label: "\u76EE\u6807\u76EE\u5F55\uFF08\u53EF\u786E\u8BA4\u6216\u4FEE\u6539\uFF09",
          value: copyTarget,
          onChange: (event) => onCopyTargetChange(event.target.value),
          onKeyDown: (event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmitCopy();
            }
          },
          placeholder: "\u53EF\u5199\u7684\u76EE\u6807\u76EE\u5F55\u7EDD\u5BF9\u8DEF\u5F84",
          hint: suggestion ? "\u5DF2\u586B\u5165\u68C0\u67E5\u5EFA\u8BAE\u7684\u76EE\u6807\u4F4D\u7F6E\uFF0C\u53EF\u5728\u6B64\u4FEE\u6539\u3002" : "\u68C0\u67E5\u7ED3\u679C\u672A\u7ED9\u51FA\u5EFA\u8BAE\u76EE\u6807\uFF0C\u8BF7\u624B\u52A8\u586B\u5199\u53EF\u5199\u7684\u76EE\u6807\u76EE\u5F55\u7EDD\u5BF9\u8DEF\u5F84\u3002",
          disabled: copying,
          autoComplete: "off",
          spellCheck: false,
          "data-nkb-copy-target": ""
        }
      ),
      copySuggested ? /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nkb-ob-suggest", role: "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:85:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("span", { className: "nkb-ob-suggest__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:86:13:span", children: [
          "\u5EFA\u8BAE\u76EE\u6807\uFF1A",
          /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("span", { className: "nkb-ob-mono", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:86:57:span", children: copySuggested })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onUseSuggested, disabled: copying, "data-nkb-ob-use-suggested": "", children: "\u4F7F\u7528\u5EFA\u8BAE\u8DEF\u5F84" })
      ] }) : null,
      copyError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-copy-error": "", children: copyError }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { className: "nkb-ob-actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:91:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
          Button3,
          {
            variant: "primary",
            icon: /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(IconCopy, { size: 15 }),
            onClick: onSubmitCopy,
            loading: copying,
            disabled: copying,
            "data-nkb-copy-import": "",
            children: "\u590D\u5236\u5E76\u5BFC\u5165"
          }
        ),
        canReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", onClick: onReadOnlyUse, disabled: copying, "data-nkb-use-readonly": "", children: "\u53EA\u8BFB\u4F7F\u7528" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(Button3, { variant: "secondary", onClick: onReselect, disabled: copying, "data-nkb-reselect": "", children: "\u91CD\u65B0\u9009\u62E9\u76EE\u5F55" })
      ] }),
      canReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/restricted.tsx:106:11:p", children: "\u53EA\u8BFB\u4F7F\u7528\uFF1A\u7D22\u5F15\u4E0E\u914D\u7F6E\u4FDD\u5B58\u5728\u5DE5\u4F5C\u53F0\u6570\u636E\u76EE\u5F55\uFF0C\u4E0D\u5411\u539F\u76EE\u5F55\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\uFF0C\u4ECD\u53EF\u68C0\u7D22\u5E76\u5728\u5BF9\u8BDD\u4E2D\u8C03\u7528\u3002" }) : null
    ] })
  ] });
}

// src/client/knowledge/onboarding/views/scanning.tsx
var import_jsx_runtime12 = require("react/jsx-runtime");
function ScanningView({ dataRoot }) {
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "nkb-ob-scanning", "data-nkb-ob-scanning": "", role: "status", "aria-live": "polite", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:5:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "nkb-ob-scanning__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:6:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { className: "wb-spinner nkb-ob-spinner", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:7:9:span" }),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { className: "nkb-ob-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:8:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("h1", { className: "nkb-ob-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:9:11:h1", children: "\u6B63\u5728\u68C0\u67E5\u76EE\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "nkb-ob-lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:10:11:p", children: "\u6B63\u5728\u53EA\u8BFB\u626B\u63CF\u76EE\u5F55\u7ED3\u6784\u3001\u6587\u4EF6\u7C7B\u578B\u4E0E\u53EF\u7528\u6743\u9650\uFF0C\u4E0D\u4F1A\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\u3002" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("p", { className: "nkb-ob-path", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/scanning.tsx:13:7:p", children: dataRoot }),
    /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(SkeletonRows2, { rows: 3, label: "\u6B63\u5728\u626B\u63CF\u76EE\u5F55\u2026" })
  ] });
}

// src/client/knowledge/onboarding/views/welcome.tsx
var import_jsx_runtime13 = require("react/jsx-runtime");
function WelcomeView({
  root,
  permission,
  rootLocked,
  copyState,
  onCopy,
  onInit,
  onConnect,
  onChangeRoot
}) {
  const noRoot = !root;
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "nkb-ob-welcome", "data-nkb-ob-welcome": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:27:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("div", { className: "nkb-ob-welcome__glyph", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:28:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(BookGlyph, { size: 30 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("h1", { className: "nkb-ob-welcome__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:29:7:h1", children: "\u6B22\u8FCE\u4F7F\u7528\u77E5\u8BC6\u5E93" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "nkb-ob-welcome__lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:30:7:p", children: "\u9009\u4E00\u4E2A\u672C\u5730\u6587\u4EF6\u5939\u4F5C\u4E3A\u77E5\u8BC6\u5E93\u3002\u666E\u901A Markdown \u7B14\u8BB0\u6587\u4EF6\u5939\u53EF\u4EE5\u76F4\u63A5\u4F7F\u7528\uFF0C\u4E0D\u5FC5\u5148\u6574\u7406\u6210\u6807\u51C6\u76EE\u5F55\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "nkb-ob-welcome__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:31:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button3, { variant: "primary", onClick: onInit, "data-nkb-action": "setup-root", "data-nkb-ob-init": "", children: "\u9009\u62E9\u6587\u4EF6\u5939\u4F5C\u4E3A\u77E5\u8BC6\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Button3, { variant: "secondary", onClick: onConnect, "data-nkb-connect-root": "", children: "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "nkb-ob-welcome__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:35:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "nkb-ob-meta-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:36:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "nkb-ob-meta-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:37:11:span", children: "\u5F53\u524D\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: `nkb-ob-path ${noRoot ? "is-empty" : ""}`.trim(), title: root || void 0, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:38:11:span", children: root || "\u5C1A\u672A\u8BBE\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
        root ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(CopyPathButton, { copyKey: "welcome-root", text: root, copyState, onCopy }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { className: "nkb-ob-meta-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:41:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "nkb-ob-meta-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:42:11:span", children: "\u6743\u9650\u72B6\u6001" }),
        noRoot ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Chip2, { tone: "neutral", children: "\u672A\u9009\u62E9\u4F4D\u7F6E" }) : /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(Chip2, { tone: permission.tone, children: permission.label }),
        !noRoot && permission.summary ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("span", { className: "nkb-ob-meta-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:46:44:span", children: permission.summary }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            className: "nkb-ob-meta-change",
            onClick: onChangeRoot,
            disabled: rootLocked,
            title: rootLocked ? "\u5F53\u524D\u4F4D\u7F6E\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u914D\u7F6E\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4E0D\u80FD\u5728\u6B64\u66F4\u6539\u3002" : void 0,
            "data-nkb-change-root": "",
            children: root ? "\u66F4\u6539\u4F4D\u7F6E" : "\u9009\u62E9\u4F4D\u7F6E"
          }
        )
      ] }),
      rootLocked ? /* @__PURE__ */ (0, import_jsx_runtime13.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/onboarding/views/welcome.tsx:57:23:p", children: "\u5F53\u524D\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4E0D\u80FD\u5728\u6B64\u66F4\u6539\u3002" }) : null
    ] })
  ] });
}

// src/client/onboarding.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
var api = createApiClient("/api/workbench-knowledge", {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u77E5\u8BC6\u5E93\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D DSH Host \u4ECD\u5728\u8FD0\u884C\u3002",
  readFailedMessage: "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u77E5\u8BC6\u5E93\u8DEF\u5F84\u3002",
  notFoundMessage: "\u77E5\u8BC6\u5E93\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\u3002"
});
var POLL_MS = 650;
var INSPECT_TIMEOUT_MS = 3e4;
var RUN_TIMEOUT_MS = 3e4;
var COPY_TIMEOUT_MS = 18e4;
var JOB_TIMEOUT_MS = 15e3;
async function copyTextToClipboard(text) {
  if (!text) return false;
  try {
    if (typeof import_dsh_client_ui_primitives7.writeClipboard === "function") {
      const ok = await (0, import_dsh_client_ui_primitives7.writeClipboard)(text);
      if (ok) return true;
    }
  } catch {
  }
  try {
    if (typeof navigator !== "undefined" && typeof navigator.clipboard?.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
  }
  return false;
}
function ChooseView({
  intent,
  pathInput,
  inputError,
  inspectError,
  picking,
  rootLocked,
  currentRoot,
  hasPicker,
  onBack,
  onPick,
  onPathChange,
  onSubmit,
  onUseCurrent
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-choose", "data-nkb-ob-choose": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:131:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-headrow", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:132:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("header", { className: "nkb-ob-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:133:9:header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h1", { className: "nkb-ob-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:134:11:h1", children: intent === "connect" ? "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "nkb-ob-lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:135:11:p", children: "\u9009\u4E00\u4E2A\u5DF2\u6709\u6587\u4EF6\u5939\u4F5C\u4E3A\u77E5\u8BC6\u5E93\uFF0C\u91CC\u9762\u662F\u666E\u901A\u7684 Markdown \u7B14\u8BB0\u4E5F\u53EF\u4EE5\u3002\u4E0B\u4E00\u6B65\u53EA\u8BFB\u68C0\u67E5\u5E76\u786E\u8BA4\uFF0C\u786E\u8BA4\u524D\u4E0D\u4F1A\u5199\u5165\u4EFB\u4F55\u5185\u5BB9\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button3, { variant: "secondary", size: "sm", icon: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconChevronLeft, { size: 15 }), onClick: onBack, "data-nkb-ob-back": "", children: "\u8FD4\u56DE" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-choose__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:139:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-picker", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:140:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          Input3,
          {
            label: "\u77E5\u8BC6\u5E93\u6587\u4EF6\u5939",
            value: pathInput,
            onChange: (event) => onPathChange(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmit();
              }
            },
            placeholder: "\u4F8B\u5982 D:/\u7B14\u8BB0\uFF0C\u6216\u70B9\u53F3\u4FA7\u9009\u62E9\u6587\u4EF6\u5939",
            icon: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconFolder, { size: 16 }),
            containerClassName: "nkb-ob-picker__input",
            autoComplete: "off",
            spellCheck: false,
            disabled: picking,
            "data-nkb-root-input": ""
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-picker__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:159:11:div", children: [
          hasPicker ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            Button3,
            {
              variant: "secondary",
              icon: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconFolder, { size: 15 }),
              onClick: onPick,
              loading: picking,
              disabled: picking,
              "data-nkb-pick-dir": "",
              children: "\u9009\u62E9\u6587\u4EF6\u5939"
            }
          ) : null,
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button3, { variant: "primary", onClick: onSubmit, disabled: picking, "data-nkb-preview-btn": "", children: "\u68C0\u67E5\u5E76\u7EE7\u7EED" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "nkb-ob-hint nkb-ob-picker__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:173:9:p", children: [
        hasPicker ? "\u70B9\u300C\u9009\u62E9\u6587\u4EF6\u5939\u300D\u6253\u5F00\u7CFB\u7EDF\u6587\u4EF6\u5939\u7A97\u53E3\uFF0C\u9009\u597D\u540E\u4F1A\u81EA\u52A8\u68C0\u67E5\uFF1B\u4E5F\u53EF\u4EE5\u5728\u5DE6\u4FA7\u76F4\u63A5\u586B\u5199\u6216\u7C98\u8D34\u8DEF\u5F84\uFF0C\u6309\u56DE\u8F66\u7EE7\u7EED\u3002" : "\u586B\u5199\u672C\u673A\u6587\u4EF6\u5939\u8DEF\u5F84\u540E\u6309\u56DE\u8F66\u6216\u70B9\u300C\u68C0\u67E5\u5E76\u7EE7\u7EED\u300D\u3002",
        rootLocked ? " \u5F53\u524D\u4F4D\u7F6E\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u53EF\u76F4\u63A5\u68C0\u67E5\u8BE5\u76EE\u5F55\u3002" : ""
      ] }),
      inputError ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-ob-input-error": "", children: inputError }) : null,
      inspectError ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-ob-inspect-error": "", children: inspectError }) : null,
      currentRoot && pathInput.trim() !== currentRoot ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "nkb-ob-actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:182:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onUseCurrent, disabled: picking, "data-nkb-ob-use-current": "", children: "\u586B\u5165\u5F53\u524D\u5E93\u4F4D\u7F6E" }) }) : null
    ] })
  ] });
}
function ConfirmView({
  info,
  mode,
  readOnly,
  showExamples = false,
  includeExamples = false,
  submitting,
  submitError,
  copiedNotice,
  copyState,
  onModeChange,
  onBack,
  onSubmit,
  onCopy,
  onIncludeExamplesChange,
  pickingLocation,
  onPickLocation
}) {
  const root = typeof info?.root === "string" ? info.root : "";
  const permission = String(info?.permission ?? "");
  const kind = String(info?.kind ?? "");
  const plainFolder = kind === "markdown" || kind === "mixed";
  const kindLabel = typeof info?.kindLabel === "string" && info.kindLabel ? info.kindLabel : "\u2014";
  const summary = info?.permissions && typeof info.permissions.summary === "string" ? info.permissions.summary : "";
  const fileTypes = Array.isArray(info?.fileTypes) ? info.fileTypes : [];
  const excludedRules = Array.isArray(info?.excludedRules) ? info.excludedRules : [];
  const plan = info?.plan && typeof info.plan === "object" ? info.plan : null;
  const planMode = plan && typeof plan.mode === "string" ? plan.mode : "";
  const createDirs = plan && Array.isArray(plan.createDirs) ? plan.createDirs.filter((dir) => typeof dir === "string" && dir) : null;
  const createConfig = plan && Array.isArray(plan.createConfig) ? plan.createConfig.filter((entry) => typeof entry === "string" && entry) : null;
  const willIndex = plan && typeof plan.willIndex === "number" && Number.isFinite(plan.willIndex) ? plan.willIndex : null;
  const hasPlan = Boolean(createDirs || createConfig || willIndex !== null);
  const planMismatch = Boolean(planMode && planMode !== mode);
  const mainLabel = readOnly ? "\u4EE5\u53EA\u8BFB\u65B9\u5F0F\u5EFA\u7ACB\u7D22\u5F15" : mode === "index" ? "\u5EFA\u7ACB\u7D22\u5F15" : "\u5F00\u59CB\u521D\u59CB\u5316";
  const title = readOnly ? "\u786E\u8BA4\u53EA\u8BFB\u4F7F\u7528" : "\u786E\u8BA4\u521D\u59CB\u5316\u77E5\u8BC6\u5E93";
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-confirm", "data-nkb-ob-confirm": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:251:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-headrow", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:252:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("header", { className: "nkb-ob-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:253:9:header", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h1", { className: "nkb-ob-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:254:11:h1", children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "nkb-ob-lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:255:11:p", children: "\u8BF7\u786E\u8BA4\u4EE5\u4E0B\u68C0\u67E5\u7ED3\u679C\u4E0E\u521D\u59CB\u5316\u65B9\u5F0F\u3002\u786E\u8BA4\u540E\u624D\u4F1A\u5F00\u59CB\u5199\u5165\u914D\u7F6E\u6216\u5EFA\u7ACB\u7D22\u5F15\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Button3, { variant: "secondary", size: "sm", icon: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconChevronLeft, { size: 15 }), onClick: onBack, disabled: submitting, "data-nkb-ob-back": "", children: "\u8FD4\u56DE" })
    ] }),
    copiedNotice ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Banner2, { tone: "ok", role: "status", "data-nkb-ob-copied-notice": "", children: copiedNotice }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-confirm__grid", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:262:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-confirm__col", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:263:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "nkb-ob-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:264:7:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { className: "nkb-ob-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:265:9:h2", children: "\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u4E0E\u6743\u9650" }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("dl", { className: "nkb-ob-facts", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:266:9:dl", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact nkb-ob-fact--location", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:267:11:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:268:13:dt", children: "\u4F4D\u7F6E" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:269:13:dd", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
                LocationBar,
                {
                  root,
                  copyKey: "confirm-root",
                  copyState,
                  onCopy,
                  onPickLocation,
                  picking: pickingLocation,
                  disabled: submitting
                }
              ) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:281:11:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:282:13:dt", children: "\u6743\u9650" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:283:13:dd", children: [
                /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Chip2, { tone: readOnly ? "warn" : permissionTone(permission), children: readOnly ? "\u53EA\u8BFB\u4F7F\u7528" : permissionLabel(permission) }),
                summary ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-fact__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:285:26:span", children: summary }) : null
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:288:11:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:289:13:dt", children: "\u8BC6\u522B\u7C7B\u578B" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:290:13:dd", children: [
                /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:291:15:span", children: kindLabel }),
                plainFolder ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-fact__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:292:30:span", children: "\u65E0\u9700\u6574\u7406\u6210\u6807\u51C6\u76EE\u5F55\uFF0C\u4FDD\u7559\u539F\u6709\u6587\u4EF6\u5939\u7ED3\u6784\u5373\u53EF" }) : null
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(StatStripFor, { info }),
        fileTypes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "nkb-ob-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:301:9:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { className: "nkb-ob-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:302:11:h2", children: "\u652F\u6301\u7684\u6587\u4EF6\u7C7B\u578B" }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "nkb-ob-chips", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:303:11:div", children: fileTypes.map((fileType, index) => {
            const ext = typeof fileType?.ext === "string" && fileType.ext ? fileType.ext : "";
            if (!ext) return null;
            const count = typeof fileType?.count === "number" && Number.isFinite(fileType.count) ? fileType.count : null;
            const indexable = typeof fileType?.indexable === "boolean" ? fileType.indexable : null;
            return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
              Chip2,
              {
                tone: indexable === true ? "accent" : "neutral",
                title: indexable === true ? "\u4F1A\u5EFA\u7ACB\u68C0\u7D22\u7D22\u5F15" : indexable === false ? "\u4E0D\u5EFA\u7ACB\u7D22\u5F15" : void 0,
                children: [
                  ext,
                  count !== null ? ` \xB7 ${count}` : ""
                ]
              },
              `${ext}-${index}`
            );
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:318:11:p", children: "\u5E26\u5F3A\u8C03\u8272\u7684\u7C7B\u578B\u4F1A\u5EFA\u7ACB\u68C0\u7D22\u7D22\u5F15\uFF1B\u5176\u4F59\u7C7B\u578B\u4E0D\u4F1A\u8FDB\u5165\u7D22\u5F15\u3002" })
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-confirm__col", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:323:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "nkb-ob-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:324:7:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:325:9:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { className: "nkb-ob-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:326:11:h2", children: "\u521D\u59CB\u5316\u65B9\u5F0F" }),
            readOnly ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Chip2, { tone: "warn", children: "\u53EA\u8BFB\u65F6\u4EC5\u652F\u6301\u4FDD\u7559\u539F\u6709\u7ED3\u6784" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-modes", role: "radiogroup", "aria-label": "\u521D\u59CB\u5316\u65B9\u5F0F", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:329:9:div", children: [
            !readOnly ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
              Pressable3,
              {
                role: "radio",
                "aria-checked": mode === "standard",
                className: `nkb-ob-mode ${mode === "standard" ? "is-active" : ""}`.trim(),
                onClick: () => onModeChange("standard"),
                disabled: submitting,
                "data-nkb-init-mode": "standard",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__radio", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:339:15:span", children: mode === "standard" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconCheck, { size: 12 }) : null }),
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "nkb-ob-mode__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:340:15:span", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:341:17:span", children: "\u6807\u51C6\u77E5\u8BC6\u5E93" }),
                    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__desc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:342:17:span", children: "\u521B\u5EFA\u7F3A\u5931\u7684\u6807\u51C6\u76EE\u5F55\uFF08\u5171 11 \u4E2A\uFF1A00-\u603B\u63A7\u53F0 \u81F3 10-\u5386\u53F2\u5F52\u6863\uFF09\uFF0C\u5DF2\u6709\u76EE\u5F55\u4E0E\u6587\u4EF6\u4FDD\u6301\u539F\u6837\u3002" })
                  ] })
                ]
              }
            ) : null,
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
              Pressable3,
              {
                role: "radio",
                "aria-checked": mode === "index",
                className: `nkb-ob-mode ${mode === "index" ? "is-active" : ""}`.trim(),
                onClick: () => onModeChange("index"),
                disabled: submitting,
                "data-nkb-init-mode": "index",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__radio", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:354:13:span", children: mode === "index" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconCheck, { size: 12 }) : null }),
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "nkb-ob-mode__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:355:13:span", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:356:15:span", children: "\u4FDD\u7559\u539F\u6709\u7ED3\u6784" }),
                    /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mode__desc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:357:15:span", children: readOnly ? "\u4E0D\u521B\u5EFA\u6216\u6539\u52A8\u4EFB\u4F55\u76EE\u5F55\uFF0C\u53EA\u5728\u73B0\u6709\u7ED3\u6784\u4E0A\u5EFA\u7ACB\u7D22\u5F15\uFF1B\u7D22\u5F15\u4E0E\u914D\u7F6E\u4FDD\u5B58\u5728\u5DE5\u4F5C\u53F0\u6570\u636E\u76EE\u5F55\u3002" : "\u53EA\u5EFA\u7ACB\u7D22\u5F15\u4E0E\u914D\u7F6E\u6587\u4EF6\uFF0C\u4E0D\u521B\u5EFA 11 \u4E2A\u6807\u51C6\u76EE\u5F55\uFF0C\u4E0D\u6539\u52A8\u5DF2\u6709\u76EE\u5F55\u7ED3\u6784\uFF0C\u4FDD\u7559\u5F53\u524D\u6587\u4EF6\u5939\u539F\u8C8C\u3002" })
                  ] })
                ]
              }
            )
          ] })
        ] }),
        showExamples ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "nkb-ob-section", "data-nkb-ob-examples": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:366:9:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-check", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:367:11:span", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            Checkbox3,
            {
              checked: includeExamples,
              onChange: (next) => onIncludeExamplesChange?.(next),
              label: "\u521B\u5EFA\u793A\u4F8B\u9879\u76EE\u548C\u8D44\u6599\uFF089 \u4E2A\u9879\u76EE\u30016 \u4E2A\u6280\u80FD\u793A\u4F8B\uFF09",
              disabled: submitting
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:375:11:p", children: "\u5728\u6240\u9009\u7684\u65B0\u6587\u4EF6\u5939\u4E2D\u9884\u7F6E\u4E00\u7EC4\u53EF\u7ACB\u5373\u6D4F\u89C8\u7684\u6F14\u793A\u9879\u76EE\u3001\u8D44\u6599\u4E0E\u6280\u80FD\u8BF4\u660E\uFF1B\u5DF2\u6709\u5185\u5BB9\u4E0D\u4F1A\u88AB\u6539\u52A8\uFF0C\u4E4B\u540E\u53EF\u4EE5\u6B63\u5E38\u7F16\u8F91\u6216\u5220\u9664\u3002" })
        ] }) : null,
        hasPlan || excludedRules.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("section", { className: "nkb-ob-section", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:380:9:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:381:11:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("h2", { className: "nkb-ob-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:382:13:h2", children: "\u9884\u8BA1\u53D8\u66F4" }),
            planMode ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(Chip2, { tone: planMode === mode ? "accent" : "neutral", children: [
              "\u65B9\u6848\uFF1A",
              modeLabel(planMode)
            ] }) : null
          ] }),
          hasPlan ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("dl", { className: "nkb-ob-facts nkb-ob-facts--plan", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:386:13:dl", children: [
            createDirs ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:388:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:389:19:dt", children: "\u65B0\u589E\u76EE\u5F55" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:390:19:dd", children: createDirs.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(import_jsx_runtime14.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:393:25:span", children: [
                  createDirs.length,
                  " \u4E2A"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { className: "nkb-ob-details", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:394:25:details", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:395:27:summary", children: "\u67E5\u770B\u5C06\u65B0\u589E\u7684\u76EE\u5F55" }),
                  /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "nkb-ob-chips nkb-ob-chips--tight", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:396:27:div", children: createDirs.map((name2) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Chip2, { className: "nkb-ob-chip-mono", children: name2 }, name2)) })
                ] })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:401:25:span", children: "\u65E0\u9700\u65B0\u589E\u76EE\u5F55" }) })
            ] }) : null,
            createConfig ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:406:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:407:19:dt", children: "\u65B0\u589E\u914D\u7F6E" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:408:19:dd", children: createConfig.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-chips nkb-ob-chips--tight", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:410:23:span", children: createConfig.map((name2) => /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Chip2, { className: "nkb-ob-chip-mono", children: name2 }, name2)) }) : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:413:25:span", children: "\u65E0\u9700\u65B0\u589E\u914D\u7F6E" }) })
            ] }) : null,
            willIndex !== null ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-fact", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:418:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:419:19:dt", children: "\u9884\u8BA1\u7D22\u5F15" }),
              /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:420:19:dd", children: [
                willIndex,
                " \u7BC7\u6587\u6863"
              ] })
            ] }) : null
          ] }) : null,
          planMismatch ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("p", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:426:13:p", children: [
            "\u4EE5\u4E0A\u9884\u8BA1\u9879\u6765\u81EA\u68C0\u67E5\u7ED3\u679C\u4E2D\u7684\u300C",
            modeLabel(planMode),
            "\u300D\u65B9\u6848\uFF1B\u5207\u6362\u4E3A\u300C",
            modeLabel(mode),
            "\u300D\u540E\uFF0C\u5B9E\u9645\u65B0\u589E\u5185\u5BB9\u4EE5\u8FD0\u884C\u7ED3\u679C\u4E3A\u51C6\u3002"
          ] }) : null,
          excludedRules.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("details", { className: "nkb-ob-details nkb-ob-details--rules", "data-nkb-ob-excluded-rules": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:429:13:details", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:430:15:summary", children: [
              "\u6392\u9664\u89C4\u5219\uFF08",
              excludedRules.length,
              " \u6761\uFF09"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("ul", { className: "nkb-ob-rulelist", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:431:15:ul", children: excludedRules.map((rule, index) => {
              const ruleText = typeof rule?.rule === "string" ? rule.rule : "";
              const reason = typeof rule?.reason === "string" ? rule.reason : "";
              const count = typeof rule?.count === "number" && Number.isFinite(rule.count) ? rule.count : null;
              if (!ruleText && !reason) return null;
              return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("li", { className: "nkb-ob-rule", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:438:21:li", children: [
                /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "nkb-ob-rule__main", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:439:23:span", children: [
                  ruleText ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-mono", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:440:37:span", children: ruleText }) : null,
                  reason ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-rule__reason", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:441:35:span", children: reason }) : null
                ] }),
                count !== null ? /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "nkb-ob-rule__count", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:443:41:span", children: [
                  "\u8DF3\u8FC7 ",
                  count,
                  " \u4E2A"
                ] }) : null
              ] }, index);
            }) })
          ] }) : null
        ] }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-safety", role: "note", "data-nkb-ob-safety": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:453:7:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("span", { className: "nkb-ob-safety__line", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:454:9:span", children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconShield, { size: 15 }),
            " \u4E0D\u4F1A\u4FEE\u6539\u3001\u79FB\u52A8\u6216\u5220\u9664\u5DF2\u6709\u6587\u6863\u3002"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-safety__sub", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:455:9:span", children: readOnly ? "\u53EA\u8BFB\u4F7F\u7528\u53EA\u8BFB\u53D6\u539F\u76EE\u5F55\uFF0C\u7D22\u5F15\u4E0E\u914D\u7F6E\u5199\u5165\u5DE5\u4F5C\u53F0\u6570\u636E\u76EE\u5F55\uFF0C\u539F\u76EE\u5F55\u4E0D\u4F1A\u53D1\u751F\u4EFB\u4F55\u5199\u5165\u3002" : mode === "index" ? "\u4FDD\u7559\u539F\u6709\u7ED3\u6784\uFF1A\u53EA\u65B0\u589E\u7D22\u5F15\u4E0E\u914D\u7F6E\u6587\u4EF6\uFF0C\u4E0D\u521B\u5EFA\u6807\u51C6\u76EE\u5F55\u3001\u4E0D\u6539\u52A8\u73B0\u6709\u6587\u4EF6\u5939\u3002" : "\u6807\u51C6\u77E5\u8BC6\u5E93\uFF1A\u53EA\u8865\u9F50\u7F3A\u5931\u7684\u76EE\u5F55\u4E0E\u914D\u7F6E\u6587\u4EF6\uFF0C\u5DF2\u5B58\u5728\u7684\u76EE\u5F55\u548C\u6587\u4EF6\u4FDD\u6301\u539F\u6837\u3002" })
        ] }),
        submitError ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-ob-run-error": "", children: submitError }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: "nkb-ob-confirm__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:464:7:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
            Button3,
            {
              variant: "primary",
              onClick: onSubmit,
              loading: submitting,
              disabled: submitting,
              icon: submitting ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(IconCheck, { size: 16 }),
              "data-nkb-confirm-btn": "",
              children: mainLabel
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("span", { className: "nkb-ob-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:473:9:span", children: readOnly ? "\u53EA\u5EFA\u7ACB\u7D22\u5F15\uFF0C\u4E0D\u5199\u5165\u539F\u76EE\u5F55\u3002" : "\u786E\u8BA4\u540E\u624D\u4F1A\u5F00\u59CB\u5199\u5165\u7F3A\u5931\u7684\u76EE\u5F55\u3001\u914D\u7F6E\u6216\u7D22\u5F15\u3002" })
        ] })
      ] })
    ] })
  ] });
}
function KnowledgeOnboarding(props) {
  const { meta, initialIntent, pickDirectory, onFinished, onOpenConversation, compact = false } = props;
  const rootPath = rootOf(meta);
  const [stage, setStage] = (0, import_react7.useState)(() => initialIntent === "connect" || initialIntent === "init" ? "inspect" : "welcome");
  const [intent, setIntent] = (0, import_react7.useState)(() => initialIntent === "connect" ? "connect" : "init");
  const [inspectPhase, setInspectPhase] = (0, import_react7.useState)("choose");
  const [pathInput, setPathInput] = (0, import_react7.useState)(() => initialIntent === "connect" || initialIntent === "init" ? rootPath : "");
  const [inputError, setInputError] = (0, import_react7.useState)(null);
  const [picking, setPicking] = (0, import_react7.useState)(false);
  const [inspect, setInspect] = (0, import_react7.useState)(null);
  const [inspectError, setInspectError] = (0, import_react7.useState)(null);
  const [copiedNotice, setCopiedNotice] = (0, import_react7.useState)(null);
  const [copyTarget, setCopyTarget] = (0, import_react7.useState)("");
  const [copyError, setCopyError] = (0, import_react7.useState)(null);
  const [copySuggested, setCopySuggested] = (0, import_react7.useState)(null);
  const [copying, setCopying] = (0, import_react7.useState)(false);
  const [readOnlyUse, setReadOnlyUse] = (0, import_react7.useState)(false);
  const [mode, setMode] = (0, import_react7.useState)("standard");
  const [includeExamples, setIncludeExamples] = (0, import_react7.useState)(true);
  const [runStarting, setRunStarting] = (0, import_react7.useState)(false);
  const [runError, setRunError] = (0, import_react7.useState)(null);
  const [jobId, setJobId] = (0, import_react7.useState)(null);
  const [job, setJob] = (0, import_react7.useState)(null);
  const [lastStage, setLastStage] = (0, import_react7.useState)("");
  const [runNonce, setRunNonce] = (0, import_react7.useState)(0);
  const [logsOpen, setLogsOpen] = (0, import_react7.useState)(false);
  const [pollError, setPollError] = (0, import_react7.useState)(null);
  const [finalMeta, setFinalMeta] = (0, import_react7.useState)(null);
  const [doneWarning, setDoneWarning] = (0, import_react7.useState)(null);
  const [acting, setActing] = (0, import_react7.useState)(null);
  const [actionError, setActionError] = (0, import_react7.useState)(null);
  const [copyState, setCopyState] = (0, import_react7.useState)(null);
  const aliveRef = (0, import_react7.useRef)(true);
  const seqRef = (0, import_react7.useRef)(0);
  const inspectCtrlRef = (0, import_react7.useRef)(null);
  const copyCtrlRef = (0, import_react7.useRef)(null);
  const runCtrlRef = (0, import_react7.useRef)(null);
  const runBusyRef = (0, import_react7.useRef)(false);
  const runParamsRef = (0, import_react7.useRef)(null);
  const copyTimerRef = (0, import_react7.useRef)(null);
  const handleCopy = async (key, text) => {
    const ok = await copyTextToClipboard(text);
    if (!aliveRef.current) return;
    setCopyState({ key, ok });
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      if (aliveRef.current) setCopyState(null);
    }, 1800);
  };
  const resetTransient = () => {
    setInputError(null);
    setInspectError(null);
    setCopiedNotice(null);
    setCopyError(null);
    setCopySuggested(null);
    setCopyTarget("");
    setRunError(null);
    setReadOnlyUse(false);
  };
  const runInspect = async (dataRoot, opts = {}) => {
    const from = opts.from ?? "choose";
    seqRef.current += 1;
    const seq = seqRef.current;
    try {
      inspectCtrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    inspectCtrlRef.current = ctrl;
    setPathInput(dataRoot);
    setInputError(null);
    setInspectError(null);
    setRunError(null);
    setReadOnlyUse(false);
    setInspectPhase("scanning");
    setStage("inspect");
    if (from === "copy") {
      setCopiedNotice(opts.copiedNotice ?? null);
    } else {
      setCopiedNotice(null);
      setCopyError(null);
      setCopySuggested(null);
      setCopyTarget("");
    }
    try {
      const result = await api("/bootstrap/inspect", {
        method: "POST",
        body: { dataRoot },
        signal: ctrl.signal,
        timeoutMs: INSPECT_TIMEOUT_MS
      });
      if (!aliveRef.current || seq !== seqRef.current) return;
      const info = result && typeof result === "object" ? result : {};
      setInspect(info);
      setReadOnlyUse(false);
      const permission2 = String(info.permission ?? "");
      if (isRestrictedPermission(permission2)) {
        setInspectPhase("restricted");
        setMode("index");
        setCopyTarget(typeof info.copyTarget === "string" ? info.copyTarget : "");
        setCopyError(null);
        setCopySuggested(null);
      } else {
        setMode(defaultModeFor(info, false));
        setInspectPhase("choose");
        setStage("confirm");
      }
    } catch (error) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(error)) return;
      const message = describeWorkbenchError(error, "\u68C0\u67E5\u76EE\u5F55\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
      setInspectError(from === "copy" ? `\u590D\u5236\u5DF2\u5B8C\u6210\uFF0C\u4F46\u68C0\u67E5\u65B0\u4F4D\u7F6E\u5931\u8D25\uFF1A${message}` : message);
      setCopiedNotice(null);
      setInspectPhase("choose");
      setStage("inspect");
    }
  };
  const enterChoose = (nextIntent) => {
    seqRef.current += 1;
    try {
      inspectCtrlRef.current?.abort();
    } catch {
    }
    setIntent(nextIntent);
    setInspect(null);
    resetTransient();
    setIncludeExamples(true);
    setMode("standard");
    setInspectPhase("choose");
    setPathInput(rootPath);
    setStage("inspect");
  };
  const backToWelcome = () => {
    seqRef.current += 1;
    try {
      inspectCtrlRef.current?.abort();
    } catch {
    }
    resetTransient();
    setInspectPhase("choose");
    setStage("welcome");
  };
  const handlePick = async () => {
    if (typeof pickDirectory !== "function" || picking) return;
    setPicking(true);
    setInputError(null);
    setInspectError(null);
    try {
      const picked = await pickDirectory();
      if (!aliveRef.current) return;
      if (picked === null || picked === void 0) return;
      const value = String(picked).trim();
      if (!value) return;
      setPathInput(value);
      setPicking(false);
      await runInspect(value, { from: "choose" });
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return;
      setInspectError(describeWorkbenchError(error, "\u65E0\u6CD5\u6253\u5F00\u76EE\u5F55\u9009\u62E9\u5668\uFF0C\u8BF7\u624B\u52A8\u8F93\u5165\u76EE\u5F55\u8DEF\u5F84\u3002"));
    } finally {
      if (aliveRef.current) setPicking(false);
    }
  };
  const handleManualInspect = () => {
    if (picking) return;
    const value = pathInput.trim();
    if (!value) {
      setInputError("\u8BF7\u586B\u5199\u76EE\u5F55\u8DEF\u5F84\u3002");
      return;
    }
    setInputError(null);
    void runInspect(value, { from: "choose" });
  };
  const handlePickFromConfirm = async () => {
    if (picking || runStarting) return;
    if (typeof pickDirectory !== "function") {
      enterChoose("change");
      return;
    }
    setPicking(true);
    setRunError(null);
    try {
      const picked = await pickDirectory();
      if (!aliveRef.current) return;
      if (picked === null || picked === void 0) return;
      const value = String(picked).trim();
      if (!value) return;
      await runInspect(value, { from: "choose" });
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return;
      setRunError(describeWorkbenchError(error, "\u65E0\u6CD5\u6253\u5F00\u76EE\u5F55\u9009\u62E9\u5668\uFF0C\u8BF7\u8FD4\u56DE\u624B\u52A8\u586B\u5199\u76EE\u5F55\u8DEF\u5F84\u3002"));
    } finally {
      if (aliveRef.current) setPicking(false);
    }
  };
  const submitCopyImport = async () => {
    if (copying || !inspect) return;
    const source = typeof inspect.root === "string" ? inspect.root : "";
    if (!source) {
      setCopyError("\u7F3A\u5C11\u539F\u76EE\u5F55\u8DEF\u5F84\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u76EE\u5F55\u3002");
      return;
    }
    const target = copyTarget.trim();
    if (!target) {
      setCopyError("\u8BF7\u586B\u5199\u76EE\u6807\u76EE\u5F55\u8DEF\u5F84\u3002");
      return;
    }
    if (target === source) {
      setCopyError("\u76EE\u6807\u76EE\u5F55\u4E0D\u80FD\u4E0E\u539F\u76EE\u5F55\u76F8\u540C\uFF0C\u8BF7\u586B\u5199\u4E00\u4E2A\u65B0\u7684\u4F4D\u7F6E\u3002");
      return;
    }
    setCopying(true);
    setCopyError(null);
    setCopySuggested(null);
    try {
      copyCtrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    copyCtrlRef.current = ctrl;
    try {
      const result = await api("/library/copy-import", {
        method: "POST",
        body: { source, target },
        signal: ctrl.signal,
        timeoutMs: COPY_TIMEOUT_MS
      });
      if (!aliveRef.current) return;
      const copiedCount = typeof result?.copiedFiles === "number" && Number.isFinite(result.copiedFiles) ? result.copiedFiles : null;
      const nextTarget = typeof result?.target === "string" && result.target.trim() ? result.target.trim() : target;
      const notice = copiedCount !== null ? `\u5DF2\u590D\u5236 ${copiedCount} \u4E2A\u6587\u4EF6\u5230\u65B0\u4F4D\u7F6E\uFF0C\u539F\u76EE\u5F55\u672A\u88AB\u4FEE\u6539\u3002` : "\u5DF2\u590D\u5236\u5230\u65B0\u4F4D\u7F6E\uFF0C\u539F\u76EE\u5F55\u672A\u88AB\u4FEE\u6539\u3002";
      await runInspect(nextTarget, { from: "copy", copiedNotice: notice });
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return;
      const message = describeWorkbenchError(error, "\u590D\u5236\u5BFC\u5165\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
      setCopyError(message);
      if (errorCodeOf(error) === "TARGET_EXISTS") {
        try {
          const fresh = await api("/bootstrap/inspect", {
            method: "POST",
            body: { dataRoot: source },
            timeoutMs: INSPECT_TIMEOUT_MS
          });
          if (!aliveRef.current) return;
          const suggestion = fresh && typeof fresh.copyTarget === "string" && fresh.copyTarget.trim() ? fresh.copyTarget.trim() : "";
          if (suggestion && suggestion !== target) {
            setCopySuggested(suggestion);
            setCopyTarget(suggestion);
            setCopyError(`${message} \u5DF2\u586B\u5165\u5EFA\u8BAE\u76EE\u6807\uFF0C\u53EF\u786E\u8BA4\u6216\u4FEE\u6539\u540E\u91CD\u8BD5\u3002`);
          } else if (suggestion) {
            setCopySuggested(suggestion);
            setCopyError(`${message} \u5EFA\u8BAE\u76EE\u6807\u4E3A ${suggestion}\uFF0C\u8BF7\u4FEE\u6539\u76EE\u6807\u8DEF\u5F84\u540E\u91CD\u8BD5\u3002`);
          } else {
            setCopyError(`${message} \u6682\u672A\u83B7\u53D6\u5230\u65B0\u7684\u5EFA\u8BAE\u76EE\u6807\uFF0C\u8BF7\u624B\u52A8\u4FEE\u6539\u76EE\u6807\u8DEF\u5F84\u540E\u91CD\u8BD5\u3002`);
          }
        } catch {
          if (aliveRef.current) setCopyError(`${message} \u6682\u672A\u83B7\u53D6\u5230\u65B0\u7684\u5EFA\u8BAE\u76EE\u6807\uFF0C\u8BF7\u624B\u52A8\u4FEE\u6539\u76EE\u6807\u8DEF\u5F84\u540E\u91CD\u8BD5\u3002`);
        }
      }
    } finally {
      if (aliveRef.current) setCopying(false);
    }
  };
  const reselectDirectory = () => {
    if (copying) return;
    setInspect(null);
    setCopyError(null);
    setCopySuggested(null);
    setCopyTarget("");
    setCopiedNotice(null);
    setInspectError(null);
    setInputError(null);
    setInspectPhase("choose");
    setStage("inspect");
  };
  const useReadOnly = () => {
    if (!inspect) return;
    setReadOnlyUse(true);
    setMode("index");
    setRunError(null);
    setStage("confirm");
  };
  const backFromConfirm = () => {
    if (runStarting) return;
    setRunError(null);
    const permission2 = String(inspect?.permission ?? "");
    if (inspect && isRestrictedPermission(permission2)) {
      setInspectPhase("restricted");
      setStage("inspect");
      if (typeof inspect.copyTarget === "string" && inspect.copyTarget && !copyTarget) setCopyTarget(inspect.copyTarget);
    } else {
      setInspectPhase("choose");
      setStage("inspect");
    }
  };
  const startRun = async (params) => {
    if (runBusyRef.current) return;
    runBusyRef.current = true;
    setRunStarting(true);
    setRunError(null);
    setPollError(null);
    setDoneWarning(null);
    setActionError(null);
    setFinalMeta(null);
    setJob(null);
    setJobId(null);
    setLastStage("");
    setLogsOpen(false);
    runParamsRef.current = params;
    try {
      runCtrlRef.current?.abort();
    } catch {
    }
    const ctrl = new AbortController();
    runCtrlRef.current = ctrl;
    try {
      const body = { dataRoot: params.dataRoot, mode: params.mode };
      if (params.readOnly) body.readOnly = true;
      if (params.includeExamples) body.includeExamples = true;
      const result = await api("/bootstrap/run", {
        method: "POST",
        body,
        signal: ctrl.signal,
        timeoutMs: RUN_TIMEOUT_MS
      });
      if (!aliveRef.current) return;
      const id = result && typeof result.jobId === "string" && result.jobId.trim() ? result.jobId.trim() : "";
      if (!id) {
        setRunError("\u670D\u52A1\u672A\u8FD4\u56DE\u4EFB\u52A1\u7F16\u53F7\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
        return;
      }
      setRunNonce((value) => value + 1);
      setJobId(id);
      setStage("progress");
    } catch (error) {
      if (!aliveRef.current || isAbortError(error)) return;
      setRunError(describeWorkbenchError(error, "\u65E0\u6CD5\u5F00\u59CB\u4EFB\u52A1\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    } finally {
      runBusyRef.current = false;
      if (aliveRef.current) setRunStarting(false);
    }
  };
  const submitRun = () => {
    if (!inspect || runStarting) return;
    const permission2 = String(inspect.permission ?? "");
    const readOnly = readOnlyUse || permission2 === "readonly";
    const runMode = readOnly ? "index" : mode;
    const withExamples = examplesEligible(intent, runMode, readOnly) && includeExamples;
    const dataRoot = typeof inspect.root === "string" && inspect.root.trim() ? inspect.root.trim() : pathInput.trim();
    if (!dataRoot) {
      setRunError("\u7F3A\u5C11\u77E5\u8BC6\u5E93\u76EE\u5F55\u8DEF\u5F84\uFF0C\u8BF7\u8FD4\u56DE\u91CD\u65B0\u9009\u62E9\u76EE\u5F55\u3002");
      return;
    }
    void startRun({ dataRoot, mode: runMode, readOnly, includeExamples: withExamples });
  };
  const retryRun = () => {
    const params = runParamsRef.current;
    if (!params || runStarting) return;
    void startRun(params);
  };
  const backToConfirmFromProgress = () => {
    if (runStarting) return;
    setStage("confirm");
    setJob(null);
    setJobId(null);
    setPollError(null);
    setRunError(null);
    setLastStage("");
    setLogsOpen(false);
  };
  (0, import_react7.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      seqRef.current += 1;
      try {
        inspectCtrlRef.current?.abort();
      } catch {
      }
      try {
        copyCtrlRef.current?.abort();
      } catch {
      }
      try {
        runCtrlRef.current?.abort();
      } catch {
      }
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);
  (0, import_react7.useEffect)(() => {
    if (stage !== "progress" || !jobId) return void 0;
    let cancelled = false;
    let settled = false;
    let failures = 0;
    let timer = null;
    const ctrl = new AbortController();
    const finishWith = async (resultMeta) => {
      if (cancelled || settled) return;
      settled = true;
      let resolved = resultMeta && typeof resultMeta === "object" ? resultMeta : null;
      let warning = null;
      if (!resolved) {
        try {
          const fetched = await api("/meta", { signal: ctrl.signal, timeoutMs: JOB_TIMEOUT_MS });
          if (cancelled) return;
          resolved = fetched && typeof fetched === "object" ? fetched : {};
        } catch (error) {
          if (cancelled || isAbortError(error)) return;
          warning = `\u672A\u80FD\u8BFB\u53D6\u6700\u7EC8\u77E5\u8BC6\u5E93\u4FE1\u606F\uFF1A${describeWorkbenchError(error)}`;
          resolved = props.meta && typeof props.meta === "object" ? props.meta : {};
        }
      }
      if (cancelled) return;
      setDoneWarning(warning);
      setFinalMeta(resolved);
      setStage("done");
    };
    const poll = async () => {
      if (cancelled || settled) return;
      try {
        const next = await api(`/bootstrap/job?id=${encodeURIComponent(jobId)}`, {
          signal: ctrl.signal,
          timeoutMs: JOB_TIMEOUT_MS
        });
        if (cancelled || settled) return;
        failures = 0;
        const snapshot = next && typeof next === "object" ? next : null;
        setJob(snapshot);
        const nextStage = String(snapshot?.stage ?? "");
        if (STAGE_KEYS.includes(nextStage)) setLastStage(nextStage);
        if (snapshot?.state === "error") {
          settled = true;
          return;
        }
        if (snapshot?.state === "done") {
          await finishWith(snapshot?.result ?? null);
          return;
        }
        timer = setTimeout(() => {
          void poll();
        }, POLL_MS);
      } catch (error) {
        if (cancelled || settled || isAbortError(error)) return;
        failures += 1;
        const status = isApiError(error) ? error.status : 0;
        if (status === 404 || status === 410 || status === 403 || failures >= 3) {
          settled = true;
          setPollError(describeWorkbenchError(error, "\u8BFB\u53D6\u4EFB\u52A1\u8FDB\u5EA6\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
          return;
        }
        timer = setTimeout(() => {
          void poll();
        }, POLL_MS * 2);
      }
    };
    void poll();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      try {
        ctrl.abort();
      } catch {
      }
    };
  }, [stage, jobId, runNonce]);
  const finish = async (target) => {
    if (acting) return;
    setActionError(null);
    setActing(target);
    const resultMeta = finalMeta ?? meta ?? {};
    try {
      if (target === "chat") onOpenConversation?.();
      await onFinished?.(resultMeta);
    } catch (error) {
      if (aliveRef.current) {
        setActionError(error instanceof Error && error.message ? error.message : "\u64CD\u4F5C\u672A\u5B8C\u6210\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002");
      }
    } finally {
      if (aliveRef.current) setActing(null);
    }
  };
  const permission = readOnlyUse || String(inspect?.permission ?? "") === "readonly";
  const progressFail = deriveProgressFail(stage, job, pollError, runError);
  const viewStage = deriveOnboardingViewStage(stage, inspectPhase, progressFail);
  const welcomePermission = welcomePermissionOf(rootPath, meta);
  const restricted = stage === "inspect" && inspectPhase === "restricted";
  const noPicker = typeof pickDirectory !== "function";
  const currentRun = runParamsRef.current;
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
    "div",
    {
      className: `wb-ui nkb-ob ${compact ? "nkb-ob--compact" : ""} ${viewStage === "welcome" || viewStage === "done" ? "nkb-ob--center" : ""}`.trim(),
      "data-nkb-onboarding": viewStage,
      "data-nkb-ob-stage": viewStage,
      "data-nkb-ob-view": restricted ? "restricted" : void 0,
      "data-nkb-ob-compact": compact ? "" : void 0,
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:1001:5:div",
      children: /* @__PURE__ */ (0, import_jsx_runtime14.jsx)("div", { className: "nkb-ob__scroll", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:1008:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { className: `nkb-ob__inner ${viewStage === "welcome" || viewStage === "done" ? "nkb-ob__inner--center" : ""}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/onboarding.tsx:1009:9:div", children: [
        stage === "welcome" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          WelcomeView,
          {
            root: rootPath,
            permission: welcomePermission,
            rootLocked: isRootLocked(meta),
            copyState,
            onCopy: (key, text) => {
              void handleCopy(key, text);
            },
            onInit: () => enterChoose("init"),
            onConnect: () => enterChoose("connect"),
            onChangeRoot: () => enterChoose("change")
          }
        ) : null,
        stage === "inspect" && inspectPhase === "choose" && !restricted ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          ChooseView,
          {
            intent,
            pathInput,
            inputError,
            inspectError,
            picking,
            rootLocked: isRootLocked(meta),
            currentRoot: rootPath,
            hasPicker: !noPicker,
            onBack: backToWelcome,
            onPick: () => {
              void handlePick();
            },
            onPathChange: (value) => {
              setPathInput(value);
              if (inputError) setInputError(null);
              if (inspectError) setInspectError(null);
            },
            onSubmit: handleManualInspect,
            onUseCurrent: () => {
              setPathInput(rootPath);
              setInputError(null);
              setInspectError(null);
            }
          }
        ) : null,
        stage === "inspect" && inspectPhase === "scanning" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(ScanningView, { dataRoot: pathInput }) : null,
        restricted ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          RestrictedView,
          {
            info: inspect,
            copyTarget,
            copyError,
            copySuggested,
            copying,
            copyState,
            onCopyTargetChange: (value) => {
              setCopyTarget(value);
              if (copyError) setCopyError(null);
            },
            onCopy: (key, text) => {
              void handleCopy(key, text);
            },
            onSubmitCopy: () => {
              void submitCopyImport();
            },
            onUseSuggested: () => {
              if (copySuggested) {
                setCopyTarget(copySuggested);
                setCopyError(null);
              }
            },
            onReselect: reselectDirectory,
            onReadOnlyUse: useReadOnly
          }
        ) : null,
        stage === "confirm" && inspect ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          ConfirmView,
          {
            info: inspect,
            mode,
            readOnly: permission,
            showExamples: examplesEligible(intent, mode, permission),
            includeExamples,
            submitting: runStarting,
            submitError: runError,
            copiedNotice,
            copyState,
            onModeChange: (next) => {
              if (!permission) setMode(next);
            },
            onBack: backFromConfirm,
            onSubmit: submitRun,
            onCopy: (key, text) => {
              void handleCopy(key, text);
            },
            onIncludeExamplesChange: (next) => setIncludeExamples(next),
            pickingLocation: picking,
            onPickLocation: isRootLocked(meta) ? void 0 : () => {
              void handlePickFromConfirm();
            }
          }
        ) : null,
        stage === "progress" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          ProgressView,
          {
            job,
            lastStage,
            readOnly: Boolean(currentRun?.readOnly || readOnlyUse),
            mode: currentRun?.mode ?? mode,
            logsOpen,
            onToggleLogs: () => setLogsOpen((open) => !open),
            fail: progressFail,
            retrying: runStarting,
            canRetry: Boolean(runParamsRef.current),
            onRetry: retryRun,
            onBack: backToConfirmFromProgress
          }
        ) : null,
        stage === "done" ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
          DoneView,
          {
            info: finalMeta,
            fallbackRoot: typeof inspect?.root === "string" ? inspect.root : rootPath,
            readOnlyFallback: Boolean(readOnlyUse || inspectionReadOnly(inspect)),
            warning: doneWarning,
            actionError,
            acting,
            copyState,
            onCopy: (key, text) => {
              void handleCopy(key, text);
            },
            onEnter: () => {
              void finish("enter");
            },
            onChat: () => {
              void finish("chat");
            },
            onOpenConversation
          }
        ) : null
      ] }) })
    }
  );
}

// src/client/knowledge/composer-button.tsx
var import_react9 = require("react");
var import_dsh_client_ui_primitives10 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/knowledge/panel-api.ts
var API_PREFIX = "/api/workbench-knowledge";
var PANEL_KEY = "no996.workbench-knowledge";
var PANEL_POLL_MS = 3e3;
var COMPOSER_POLL_MS = 3500;
var HIDDEN_POLL_MS = 12e3;
var api2 = createApiClient(API_PREFIX, {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u77E5\u8BC6\u5E93\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D DSH Host \u4ECD\u5728\u8FD0\u884C\u3002",
  readFailedMessage: "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u77E5\u8BC6\u5E93\u3002",
  notFoundMessage: "\u77E5\u8BC6\u5E93\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\uFF0C\u8BF7\u786E\u8BA4\u63D2\u4EF6\u7248\u672C\u4E0E\u5DE5\u4F5C\u53F0\u5339\u914D\u3002"
});

// src/client/knowledge/panel-model.ts
function normalizeLibrary(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !raw.id) return null;
  const name2 = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : "\u672A\u547D\u540D\u77E5\u8BC6\u5E93";
  return {
    id: raw.id,
    name: name2,
    root: typeof raw.root === "string" ? raw.root : void 0,
    mode: typeof raw.mode === "string" ? raw.mode : void 0,
    structure: typeof raw.structure === "string" ? raw.structure : void 0,
    active: raw.active === true,
    status: raw.status && typeof raw.status === "object" ? raw.status : null
  };
}
function normalizeLibraries(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    const lib = normalizeLibrary(item);
    if (lib && !out.some((existing) => existing.id === lib.id)) out.push(lib);
  }
  return out;
}
function normalizeSelection(raw, fallbackLibraries = []) {
  const libraries = Array.isArray(raw?.libraries) ? normalizeLibraries(raw.libraries) : fallbackLibraries;
  const libraryRaw = normalizeLibrary(raw?.library);
  const rawId = typeof raw?.libraryId === "string" && raw.libraryId ? raw.libraryId : null;
  const library = libraryRaw ?? (rawId ? libraries.find((lib) => lib.id === rawId) ?? null : null);
  return {
    sessionId: typeof raw?.sessionId === "string" ? raw.sessionId : void 0,
    enabled: raw?.enabled === true,
    libraryId: rawId ?? libraryRaw?.id ?? null,
    library,
    libraries
  };
}
function isInitialized(lib) {
  if (!lib) return false;
  if (!lib.status) return true;
  return lib.status.initialized !== false;
}
function isReadOnly(lib) {
  return lib?.mode === "readonly" || lib?.status?.readOnly === true;
}
function isIndexing(lib) {
  return Boolean(lib?.status?.indexing);
}
function isMissingRoot(lib) {
  return lib?.status?.missingRoot === true;
}
function scanErrorOf(lib) {
  const raw = lib?.status?.lastScanError;
  return typeof raw === "string" && raw.trim() ? raw.trim() : "";
}
function docsCountOf(lib) {
  const raw = lib?.status?.docsCount;
  return typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : null;
}
function normalizeSourceItems(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry;
    const rel = typeof item.rel === "string" && item.rel.trim() ? item.rel.trim() : void 0;
    const rawTitle = typeof item.title === "string" ? item.title.trim() : "";
    const title = rawTitle || (rel ? rel.split("/").pop() || rel : "\u672A\u547D\u540D\u8D44\u6599");
    out.push({
      id: typeof item.id === "string" && item.id ? item.id : void 0,
      rel,
      title,
      libraryId: typeof item.libraryId === "string" && item.libraryId ? item.libraryId : void 0,
      libraryName: typeof item.libraryName === "string" && item.libraryName.trim() ? item.libraryName.trim() : void 0,
      hash: typeof item.hash === "string" && item.hash ? item.hash : void 0,
      excerpt: typeof item.excerpt === "string" ? item.excerpt.trim() : ""
    });
  }
  return out;
}
function libraryChips(lib) {
  const chips = [];
  if (isIndexing(lib)) chips.push({ key: "indexing", label: "\u6B63\u5728\u7D22\u5F15", tone: "accent", title: "\u540E\u53F0\u6B63\u5728\u5EFA\u7ACB\u6216\u66F4\u65B0\u7D22\u5F15" });
  if (!isInitialized(lib)) chips.push({ key: "uninitialized", label: "\u672A\u521D\u59CB\u5316", tone: "warn" });
  if (isReadOnly(lib)) chips.push({ key: "readonly", label: "\u53EA\u8BFB", tone: "warn", title: "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53EF\u68C0\u7D22\uFF0C\u4E0D\u53EF\u5199\u5165" });
  if (isMissingRoot(lib)) chips.push({ key: "missing", label: "\u76EE\u5F55\u5931\u8054", tone: "danger", title: "\u77E5\u8BC6\u5E93\u76EE\u5F55\u6682\u65F6\u65E0\u6CD5\u8BBF\u95EE" });
  const err = scanErrorOf(lib);
  if (err) chips.push({ key: "scan-error", label: "\u7D22\u5F15\u5F02\u5E38", tone: "danger", title: err });
  return chips;
}
function selectedLibraryOf(selection) {
  if (!selection) return null;
  const id = selection.libraryId ?? null;
  return selection.library ?? (id ? selection.libraries.find((lib) => lib.id === id) ?? null : null);
}
function filterLibrariesByName(libraries, query) {
  const filterText = query.trim().toLowerCase();
  return filterText ? libraries.filter((lib) => lib.name.toLowerCase().includes(filterText)) : libraries;
}
function derivePanelTabState(input) {
  const { sid, loading, selection, loadError, libraries, enabled } = input;
  if (!sid) return "no-session";
  if (loading && !selection) return "loading";
  if (loadError && !selection) return "error";
  if (libraries.length === 0) return "empty";
  if (enabled) return "enabled";
  return "disabled";
}
function deriveComposerState(input) {
  const { sid, loadError, selection, meta } = input;
  if (loadError) return "error";
  if (!sid) return "off";
  if (!selection) return "off";
  const libs = selection.libraries ?? [];
  const lib = selectedLibraryOf(selection);
  if (selection.enabled) return lib && isInitialized(lib) ? "on" : "unconfigured";
  const anyReady = libs.length > 0 ? libs.some((item) => isInitialized(item)) : meta?.configured === true && meta?.initialized === true;
  return anyReady && meta?.configured !== false ? "off" : "unconfigured";
}
function deriveSummaryState(input) {
  const { sid, loading, selection, loadError, enabled } = input;
  if (!sid) return "no-session";
  if (loading && !selection) return "loading";
  if (loadError && !selection) return "error";
  if (selection) return enabled ? "enabled" : "disabled";
  return "disabled";
}

// src/client/knowledge/panel-sync.ts
var SELECTION_EVENT = "no996:knowledge-selection-changed";
function emitSelectionChanged(sessionId) {
  if (!sessionId || typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(SELECTION_EVENT, { detail: { sessionId } }));
  } catch {
  }
}
function subscribeSelectionChanged(handler) {
  if (typeof window === "undefined") return () => {
  };
  const onEvent = (event) => {
    const detail = event.detail;
    const sid = typeof detail?.sessionId === "string" ? detail.sessionId : "";
    if (sid) handler(sid);
  };
  window.addEventListener(SELECTION_EVENT, onEvent);
  return () => window.removeEventListener(SELECTION_EVENT, onEvent);
}

// src/client/knowledge/panel-parts.tsx
var import_dsh_client_ui_primitives8 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime15 = require("react/jsx-runtime");
function KnowledgeBookGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false",
      "data-nkb-book-glyph": "",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:29:5:svg",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:42:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("path", { d: "M4 18.5A2.5 2.5 0 0 1 6.5 16H20", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:43:7:path" }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("path", { d: "M9 7.5h6.5M9 11h4.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:44:7:path" })
      ]
    }
  );
}
function PanelLibraryRow({
  lib,
  active,
  selectable,
  busy,
  canManage,
  onSelect,
  onInit,
  onActivate,
  onManage
}) {
  const initialized = isInitialized(lib);
  const docs = docsCountOf(lib);
  const err = scanErrorOf(lib);
  const chips = libraryChips(lib);
  const statusTokens = [
    initialized ? "initialized" : "uninitialized",
    isIndexing(lib) ? "indexing" : "",
    isReadOnly(lib) ? "readonly" : "",
    isMissingRoot(lib) ? "missing-root" : "",
    err ? "scan-error" : "",
    lib.active ? "active" : ""
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    "div",
    {
      className: `nkb-panel-item ${active ? "is-active" : ""} ${initialized ? "" : "is-uninitialized"}`.replace(/\s+/g, " ").trim(),
      "data-nkb-kb-item": lib.id,
      "data-nkb-panel-library-row": lib.id,
      "data-nkb-kb-status": statusTokens,
      "data-nkb-kb-active": active ? "true" : "false",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:84:5:div",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
          Pressable3,
          {
            className: "nkb-panel-item-main",
            role: "radio",
            "aria-checked": active,
            "aria-label": initialized ? `\u4F7F\u7528\u77E5\u8BC6\u5E93 ${lib.name}` : `${lib.name}\uFF08\u5C1A\u672A\u521D\u59CB\u5316\uFF09`,
            disabled: !selectable || !initialized,
            onClick: () => onSelect(lib),
            "data-nkb-panel-library-select": lib.id,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: `nkb-panel-radio ${active ? "is-on" : ""}`.trim(), "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:100:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nkb-panel-radio-dot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:101:11:span" }) }),
              /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "nkb-panel-item-text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:103:9:span", children: [
                /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nkb-panel-item-name", title: lib.name, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:104:11:span", children: lib.name }),
                /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "nkb-panel-item-meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:105:11:span", children: [
                  docs !== null ? /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("span", { className: "nkb-panel-item-docs", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:106:30:span", children: [
                    docs,
                    " \u4EFD\u6587\u6863"
                  ] }) : null,
                  active ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nkb-panel-item-current", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:107:23:span", children: "\u5F53\u524D\u542F\u7528" }) : null
                ] }),
                chips.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nkb-panel-chips", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:110:13:span", children: chips.map((chip) => /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
                  Chip2,
                  {
                    tone: chip.tone,
                    title: chip.title,
                    className: `nkb-panel-chip nkb-panel-chip--${chip.tone}`,
                    children: chip.label
                  },
                  chip.key
                )) }) : null,
                err ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { className: "nkb-panel-item-error", title: err, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:123:18:span", children: err }) : null
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { className: "nkb-panel-item-side", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-parts.tsx:126:7:div", children: !initialized ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            disabled: busy,
            onClick: () => onInit(lib),
            "data-nkb-panel-library-init": lib.id,
            children: "\u521D\u59CB\u5316"
          }
        ) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
          MenuButton2,
          {
            items: [
              {
                key: "manage",
                label: "\u7BA1\u7406\u77E5\u8BC6\u5E93",
                icon: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives8.IconSettingsOutlineRegular, { size: 15 }),
                disabled: !canManage,
                onSelect: () => onManage(lib),
                data: { "data-nkb-kb-manage": lib.id }
              },
              {
                key: "activate",
                label: lib.active ? "\u5DF2\u662F\u5F53\u524D\u9762\u677F\u5E93" : "\u8BBE\u4E3A\u5F53\u524D\u9762\u677F\u5E93",
                icon: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives8.IconFolderOpenRegular, { size: 15 }),
                disabled: busy || lib.active === true,
                onSelect: () => onActivate(lib),
                data: { "data-nkb-kb-activate": lib.id }
              }
            ],
            icon: /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(import_dsh_client_ui_primitives8.IconEllipsisOutlineRegular, { size: 15 }),
            tooltip: `${lib.name} \xB7 \u66F4\u591A\u64CD\u4F5C`,
            variant: "secondary",
            size: "sm",
            align: "end",
            menuWidth: 184,
            triggerData: { "data-nkb-kb-more": lib.id },
            menuData: { "data-nkb-kb-menu": lib.id }
          }
        ) })
      ]
    }
  );
}

// src/client/knowledge/panel-tab.tsx
var import_react8 = require("react");
var import_dsh_client_ui_primitives9 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime16 = require("react/jsx-runtime");
function KnowledgePanelTab({
  sessionId,
  layout,
  pickDirectory
}) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const [libraries, setLibraries] = (0, import_react8.useState)([]);
  const [selection, setSelection] = (0, import_react8.useState)(null);
  const [loading, setLoading] = (0, import_react8.useState)(true);
  const [loadedOnce, setLoadedOnce] = (0, import_react8.useState)(false);
  const [loadError, setLoadError] = (0, import_react8.useState)(null);
  const [actionError, setActionError] = (0, import_react8.useState)(null);
  const [notice, setNotice] = (0, import_react8.useState)(null);
  const [busy, setBusy] = (0, import_react8.useState)(null);
  const [query, setQuery] = (0, import_react8.useState)("");
  const [onboarding, setOnboarding] = (0, import_react8.useState)(null);
  const [onboardingBusy, setOnboardingBusy] = (0, import_react8.useState)(null);
  const aliveRef = (0, import_react8.useRef)(true);
  const seqRef = (0, import_react8.useRef)(0);
  const busyRef = (0, import_react8.useRef)(false);
  const sidRef = (0, import_react8.useRef)(sid);
  const refreshRef = (0, import_react8.useRef)(() => {
  });
  sidRef.current = sid;
  const fetchSnapshot = (0, import_react8.useCallback)(async () => {
    const seq = ++seqRef.current;
    const currentSid = sid;
    try {
      let next;
      if (currentSid) {
        const raw = await api2("/session/selection/get", {
          method: "POST",
          body: { sessionId: currentSid },
          timeoutMs: 12e3
        });
        next = normalizeSelection(raw);
      } else {
        const raw = await api2("/libraries", { timeoutMs: 12e3 });
        const libs = normalizeLibraries(raw?.libraries);
        const activeId = typeof raw?.activeId === "string" ? raw.activeId : null;
        next = {
          sessionId: void 0,
          enabled: false,
          libraryId: activeId,
          library: activeId ? libs.find((lib) => lib.id === activeId) ?? null : null,
          libraries: libs
        };
      }
      if (!aliveRef.current || seq !== seqRef.current) return;
      setSelection(next);
      setLibraries(next.libraries);
      setLoadError(null);
      setLoading(false);
      setLoadedOnce(true);
    } catch (err) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return;
      setLoadError(describeWorkbenchError(err, "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u4FE1\u606F\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
      setLoading(false);
      setLoadedOnce(true);
    }
  }, [sid]);
  (0, import_react8.useEffect)(() => {
    aliveRef.current = true;
    seqRef.current += 1;
    busyRef.current = false;
    setSelection(null);
    setLibraries([]);
    setLoadError(null);
    setActionError(null);
    setNotice(null);
    setBusy(null);
    setQuery("");
    setOnboarding(null);
    setOnboardingBusy(null);
    setLoadedOnce(false);
    setLoading(true);
    let cancelled = false;
    let timer = null;
    let inFlight = false;
    let again = false;
    const schedule = () => {
      if (cancelled) return;
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      timer = setTimeout(() => {
        timer = null;
        void run();
      }, hidden ? HIDDEN_POLL_MS : PANEL_POLL_MS);
    };
    const run = async () => {
      if (cancelled) return;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      try {
        await fetchSnapshot();
      } finally {
        inFlight = false;
        if (cancelled) return;
        if (again) {
          again = false;
          void run();
        } else {
          schedule();
        }
      }
    };
    refreshRef.current = (mode = "poll") => {
      if (cancelled) return;
      if (mode === "initial" && !inFlight) {
        setLoadedOnce(false);
        setLoading(true);
      }
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (inFlight) again = true;
      else void run();
    };
    refreshRef.current("initial");
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") refreshRef.current("poll");
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) refreshRef.current("poll");
    });
    return () => {
      cancelled = true;
      aliveRef.current = false;
      seqRef.current += 1;
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      offSelection();
      refreshRef.current = () => {
      };
    };
  }, [sid, fetchSnapshot]);
  (0, import_react8.useEffect)(() => {
    if (!notice) return void 0;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4e3);
    return () => clearTimeout(timer);
  }, [notice]);
  const applySelection = (0, import_react8.useCallback)((res) => {
    seqRef.current += 1;
    setSelection(res);
    setLibraries(res.libraries);
    setLoadError(null);
    setLoading(false);
    setLoadedOnce(true);
  }, []);
  const handleToggle = (0, import_react8.useCallback)(async () => {
    if (!sid || busyRef.current) return;
    const next = !(selection?.enabled === true);
    busyRef.current = true;
    setBusy("toggle");
    setActionError(null);
    setNotice(null);
    try {
      const raw = await api2("/session/selection/set", {
        method: "POST",
        body: { sessionId: sid, enabled: next },
        timeoutMs: 15e3
      });
      if (!aliveRef.current || sidRef.current !== sid) return;
      const res = normalizeSelection(raw, libraries);
      applySelection(res);
      const name2 = res.library?.name;
      setNotice(next ? name2 ? `\u5DF2\u4E3A\u5F53\u524D\u5BF9\u8BDD\u542F\u7528\uFF1A${name2}` : "\u5DF2\u4E3A\u5F53\u524D\u5BF9\u8BDD\u542F\u7528\u77E5\u8BC6\u5E93" : "\u5DF2\u505C\u7528\u5F53\u524D\u5BF9\u8BDD\u7684\u77E5\u8BC6\u5E93");
      emitSelectionChanged(sid);
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return;
      setActionError(describeWorkbenchError(err, "\u5207\u6362\u77E5\u8BC6\u5E93\u542F\u7528\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
      refreshRef.current("poll");
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(null);
    }
  }, [sid, selection, libraries, applySelection]);
  const handleSelect = (0, import_react8.useCallback)(async (lib) => {
    if (!sid || busyRef.current || !isInitialized(lib)) return;
    busyRef.current = true;
    setBusy(`select:${lib.id}`);
    setActionError(null);
    setNotice(null);
    try {
      const raw = await api2("/session/selection/set", {
        method: "POST",
        body: { sessionId: sid, libraryId: lib.id, enabled: true },
        timeoutMs: 15e3
      });
      if (!aliveRef.current || sidRef.current !== sid) return;
      const res = normalizeSelection(raw, libraries);
      applySelection(res);
      setNotice(`\u5F53\u524D\u5BF9\u8BDD\u5DF2\u5207\u6362\u5230\uFF1A${res.library?.name ?? lib.name}`);
      emitSelectionChanged(sid);
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return;
      setActionError(describeWorkbenchError(err, "\u5207\u6362\u77E5\u8BC6\u5E93\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
      refreshRef.current("poll");
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(null);
    }
  }, [sid, libraries, applySelection]);
  const handleActivate = (0, import_react8.useCallback)(async (lib) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(`activate:${lib.id}`);
    setActionError(null);
    setNotice(null);
    try {
      await api2("/libraries/activate", {
        method: "POST",
        body: { id: lib.id },
        timeoutMs: 15e3
      });
      if (!aliveRef.current) return;
      setNotice(`\u5DF2\u8BBE\u4E3A\u5F53\u524D\u9762\u677F\u5E93\uFF1A${lib.name}`);
      refreshRef.current("poll");
    } catch (err) {
      if (!aliveRef.current || isAbortError(err)) return;
      setActionError(describeWorkbenchError(err, "\u5207\u6362\u5F53\u524D\u9762\u677F\u5E93\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(null);
    }
  }, []);
  const startOnboarding = (0, import_react8.useCallback)(async (intent) => {
    if (onboardingBusy) return;
    setOnboardingBusy(intent);
    setActionError(null);
    try {
      const meta = await api2("/meta", { timeoutMs: 12e3 });
      if (!aliveRef.current) return;
      setOnboarding({ intent, meta });
    } catch (err) {
      if (!aliveRef.current || isAbortError(err)) return;
      setActionError(describeWorkbenchError(err, "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u8BBE\u7F6E\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    } finally {
      if (aliveRef.current) setOnboardingBusy(null);
    }
  }, [onboardingBusy]);
  const finishOnboarding = (0, import_react8.useCallback)(() => {
    if (!aliveRef.current) return;
    setOnboarding(null);
    setActionError(null);
    refreshRef.current("poll");
    if (sid) emitSelectionChanged(sid);
  }, [sid]);
  const closeOnboarding = (0, import_react8.useCallback)(() => {
    setOnboarding(null);
  }, []);
  const canManage = Boolean(layout && typeof layout.selectPanel === "function");
  const openManage = (0, import_react8.useCallback)(() => {
    if (!canManage) return;
    try {
      const result = layout.selectPanel(PANEL_KEY);
      if (result && typeof result.catch === "function") {
        result.catch((err) => {
          if (aliveRef.current) setActionError(describeWorkbenchError(err, "\u6253\u5F00\u77E5\u8BC6\u5E93\u7BA1\u7406\u9875\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
        });
      }
    } catch (err) {
      if (aliveRef.current) setActionError(describeWorkbenchError(err, "\u6253\u5F00\u77E5\u8BC6\u5E93\u7BA1\u7406\u9875\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    }
  }, [layout, canManage]);
  const enabled = selection?.enabled === true;
  const selectedId = selection?.libraryId ?? null;
  const currentLib = selection?.library ?? (selectedId ? libraries.find((lib) => lib.id === selectedId) ?? null : null);
  const filteredLibraries = filterLibrariesByName(libraries, query);
  const canSwitch = Boolean(sid) && loadedOnce && selection !== null && !busy && (enabled || libraries.some((lib) => isInitialized(lib)));
  const toggleDisabled = !canSwitch;
  const canSelectBase = Boolean(sid) && !busy;
  const panelState = derivePanelTabState({ sid, loading, selection, loadError, libraries, enabled });
  const toggleLabel = !sid ? "\u5F53\u524D\u6CA1\u6709\u4F1A\u8BDD\uFF0C\u65E0\u6CD5\u542F\u7528\u77E5\u8BC6\u5E93" : enabled ? "\u5F53\u524D\u5BF9\u8BDD\u5DF2\u542F\u7528\u77E5\u8BC6\u5E93\uFF0C\u70B9\u51FB\u505C\u7528" : "\u5F53\u524D\u5BF9\u8BDD\u672A\u542F\u7528\u77E5\u8BC6\u5E93\uFF0C\u70B9\u51FB\u542F\u7528";
  const onboardingTitle = onboarding?.intent === "connect" ? "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93" : "\u6DFB\u52A0\u77E5\u8BC6\u5E93";
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
    "div",
    {
      className: "nkb-panel-root wb-ui",
      "data-nkb-panel": "",
      "data-nkb-panel-tab": "",
      "data-nkb-panel-ready": loadedOnce ? "true" : "false",
      "data-nkb-panel-state": panelState,
      "data-nkb-panel-session": sid,
      "data-nkb-panel-enabled": enabled ? "true" : "false",
      "data-nkb-panel-library": selectedId ?? "",
      role: "region",
      "aria-label": "\u77E5\u8BC6\u5E93\u9762\u677F",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:358:5:div",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("header", { className: "nkb-panel-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:370:7:header", children: [
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nkb-panel-head-icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:371:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(KnowledgeBookGlyph, { size: 18 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("h2", { className: "nkb-panel-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:372:9:h2", children: "\u77E5\u8BC6\u5E93" }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: `nkb-panel-head-side ${enabled ? "is-on" : ""}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:373:9:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nkb-panel-head-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:374:11:span", children: "\u5F53\u524D\u5BF9\u8BDD" }),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nkb-panel-head-state", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:375:11:span", children: enabled ? "\u5DF2\u542F\u7528" : "\u672A\u542F\u7528" }),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              Pressable3,
              {
                className: `nkb-panel-switch ${enabled ? "is-on" : ""}`.trim(),
                role: "switch",
                "aria-checked": enabled,
                "aria-label": toggleLabel,
                disabled: toggleDisabled,
                onClick: () => {
                  void handleToggle();
                },
                "data-nkb-panel-toggle": "",
                children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nkb-panel-switch-thumb", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:385:13:span" })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "nkb-panel-body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:390:7:div", children: [
          loadError && selection ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
            Banner2,
            {
              tone: "warn",
              role: "status",
              "data-nkb-panel-stale": "",
              action: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => refreshRef.current("poll"), "data-nkb-panel-retry": "", children: "\u91CD\u8BD5" }),
              children: [
                "\u72B6\u6001\u5237\u65B0\u5931\u8D25\uFF1A",
                loadError
              ]
            }
          ) : null,
          !sid ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Banner2, { tone: "info", role: "status", "data-nkb-panel-no-session": "", children: "\u5F53\u524D\u6CA1\u6709\u4F1A\u8BDD\u3002\u8BF7\u5148\u65B0\u5EFA\u6216\u9009\u62E9\u4E00\u4E2A\u5BF9\u8BDD\uFF0C\u518D\u542F\u7528\u77E5\u8BC6\u5E93\u3002" }) : null,
          actionError ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
            Banner2,
            {
              tone: "error",
              role: "alert",
              "data-nkb-panel-error": "",
              action: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setActionError(null), "data-nkb-panel-error-dismiss": "", children: "\u5173\u95ED" }),
              children: actionError
            }
          ) : null,
          notice ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-notice", role: "status", "aria-live": "polite", "data-nkb-panel-notice": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:417:11:div", children: notice }) : null,
          loading && !selection && !loadError ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-loading", "data-nkb-panel-loading": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:421:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(SkeletonRows2, { rows: 4, label: "\u6B63\u5728\u8BFB\u53D6\u77E5\u8BC6\u5E93\u5217\u8868\u2026" }) }) : null,
          loadError && !selection ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-error", "data-nkb-panel-error-view": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:427:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
            Banner2,
            {
              tone: "error",
              role: "alert",
              action: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => refreshRef.current("initial"), "data-nkb-panel-retry": "", children: "\u91CD\u8BD5" }),
              children: [
                "\u65E0\u6CD5\u8BFB\u53D6\u77E5\u8BC6\u5E93\uFF1A",
                loadError
              ]
            }
          ) }) : null,
          selection ? libraries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-empty", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:440:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
            EmptyState2,
            {
              icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(KnowledgeBookGlyph, { size: 20 }),
              title: "\u8FD8\u6CA1\u6709\u53EF\u7528\u7684\u77E5\u8BC6\u5E93",
              hint: "\u6DFB\u52A0\u4E00\u4E2A\u65B0\u7684\u77E5\u8BC6\u5E93\uFF0C\u6216\u8FDE\u63A5\u5DF2\u6709\u7684\u672C\u5730\u77E5\u8BC6\u5E93\u6587\u4EF6\u5939\u3002\u542F\u7528\u540E\uFF0C\u5F53\u524D\u5BF9\u8BDD\u4F1A\u81EA\u52A8\u68C0\u7D22\u5176\u4E2D\u7684\u8D44\u6599\u3002",
              action: /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "nkb-panel-empty-actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:446:19:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  Button3,
                  {
                    variant: "primary",
                    size: "sm",
                    icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconPlusOutlineRegular, { size: 14 }),
                    loading: onboardingBusy === "init",
                    disabled: onboardingBusy !== null,
                    onClick: () => {
                      void startOnboarding("init");
                    },
                    "data-nkb-panel-empty-add": "",
                    children: "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  Button3,
                  {
                    variant: "secondary",
                    size: "sm",
                    icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconFolderOpenRegular, { size: 14 }),
                    loading: onboardingBusy === "connect",
                    disabled: onboardingBusy !== null,
                    onClick: () => {
                      void startOnboarding("connect");
                    },
                    "data-nkb-panel-empty-connect": "",
                    children: "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93"
                  }
                )
              ] }),
              "data-nkb-panel-empty": ""
            }
          ) }) : /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(import_jsx_runtime16.Fragment, { children: [
            libraries.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              SearchField3,
              {
                className: "nkb-panel-search",
                size: "sm",
                fullWidth: true,
                value: query,
                onChange: setQuery,
                placeholder: "\u641C\u7D22\u77E5\u8BC6\u5E93\u540D\u79F0\u2026",
                ariaLabel: "\u641C\u7D22\u77E5\u8BC6\u5E93\u540D\u79F0",
                clearLabel: "\u6E05\u9664\u641C\u7D22",
                inputData: { "data-nkb-panel-search": "" }
              }
            ) : null,
            filteredLibraries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "nkb-panel-nomatch", "data-nkb-panel-no-match": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:490:17:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:491:19:p", children: [
                "\u6CA1\u6709\u5339\u914D\u300C",
                query.trim(),
                "\u300D\u7684\u77E5\u8BC6\u5E93\u3002"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setQuery(""), children: "\u6E05\u9664\u641C\u7D22" })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-list", role: "radiogroup", "aria-label": "\u53EF\u7528\u77E5\u8BC6\u5E93", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:495:17:div", children: filteredLibraries.map((lib) => /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              PanelLibraryRow,
              {
                lib,
                active: enabled && selectedId === lib.id,
                selectable: canSelectBase,
                busy: Boolean(busy),
                canManage,
                onSelect: (target) => {
                  void handleSelect(target);
                },
                onInit: () => {
                  void startOnboarding("init");
                },
                onActivate: (target) => {
                  void handleActivate(target);
                },
                onManage: () => openManage()
              },
              lib.id
            )) })
          ] }) : null,
          selection && libraries.length > 0 && !enabled ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("p", { className: "nkb-panel-hint", "data-nkb-panel-hint": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:517:11:p", children: sid ? "\u9009\u62E9\u4E00\u4E2A\u5DF2\u5C31\u7EEA\u7684\u77E5\u8BC6\u5E93\uFF0C\u5373\u53EF\u4E3A\u5F53\u524D\u5BF9\u8BDD\u542F\u7528\u68C0\u7D22\u3002" : "\u77E5\u8BC6\u5E93\u5C06\u4EC5\u4F5C\u7528\u4E8E\u5355\u4E2A\u5BF9\u8BDD\uFF1B\u8FDB\u5165\u5BF9\u8BDD\u540E\u518D\u542F\u7528\u3002" }) : null,
          enabled && currentLib && (isReadOnly(currentLib) || isMissingRoot(currentLib) || scanErrorOf(currentLib)) ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("p", { className: "nkb-panel-hint nkb-panel-hint--warn", "data-nkb-panel-warn-hint": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:524:11:p", children: isMissingRoot(currentLib) ? "\u5F53\u524D\u542F\u7528\u7684\u77E5\u8BC6\u5E93\u76EE\u5F55\u6682\u65F6\u5931\u8054\uFF0C\u6062\u590D\u540E\u4F1A\u81EA\u52A8\u7EE7\u7EED\u68C0\u7D22\u3002" : scanErrorOf(currentLib) ? `\u5F53\u524D\u542F\u7528\u7684\u77E5\u8BC6\u5E93\u7D22\u5F15\u5F02\u5E38\uFF1A${scanErrorOf(currentLib)}` : "\u5F53\u524D\u542F\u7528\u7684\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53EF\u68C0\u7D22\uFF0C\u4E0D\u53EF\u5199\u5165\u3002" }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("footer", { className: "nkb-panel-foot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:534:7:footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("div", { className: "nkb-panel-foot-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:535:9:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              Button3,
              {
                variant: "primary",
                size: "sm",
                icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconPlusOutlineRegular, { size: 14 }),
                loading: onboardingBusy === "init",
                disabled: onboardingBusy !== null,
                onClick: () => {
                  void startOnboarding("init");
                },
                "data-nkb-panel-add": "",
                children: "\u6DFB\u52A0\u77E5\u8BC6\u5E93"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
              Button3,
              {
                variant: "secondary",
                size: "sm",
                icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconFolderOpenRegular, { size: 14 }),
                loading: onboardingBusy === "connect",
                disabled: onboardingBusy !== null,
                onClick: () => {
                  void startOnboarding("connect");
                },
                "data-nkb-panel-connect": "",
                children: "\u8FDE\u63A5\u5DF2\u6709\u77E5\u8BC6\u5E93"
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
            Button3,
            {
              variant: "secondary",
              size: "sm",
              icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconSettingsOutlineRegular, { size: 14 }),
              disabled: !canManage,
              title: canManage ? "\u6253\u5F00\u77E5\u8BC6\u5E93\u7BA1\u7406\u9875" : "\u5F53\u524D\u754C\u9762\u65E0\u6CD5\u6253\u5F00\u77E5\u8BC6\u5E93\u7BA1\u7406\u9875",
              onClick: openManage,
              "data-nkb-panel-manage": "",
              children: "\u7BA1\u7406\u77E5\u8BC6\u5E93"
            }
          )
        ] }),
        onboarding ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
          "div",
          {
            className: "nkb-panel-onboard",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": onboardingTitle,
            "data-nkb-panel-onboarding": onboarding.intent,
            "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:573:9:div",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("header", { className: "nkb-panel-onboard-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:580:11:header", children: [
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  IconButton3,
                  {
                    label: "\u8FD4\u56DE\u77E5\u8BC6\u5E93\u5217\u8868",
                    icon: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(import_dsh_client_ui_primitives9.IconChevronLeftOutlineRegular, { size: 18 }),
                    size: "sm",
                    onClick: closeOnboarding,
                    "data-nkb-panel-onboarding-back": ""
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { className: "nkb-panel-onboard-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:588:13:span", children: onboardingTitle })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { className: "nkb-panel-onboard-body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-tab.tsx:590:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                KnowledgeOnboarding,
                {
                  meta: onboarding.meta,
                  initialIntent: onboarding.intent,
                  pickDirectory,
                  compact: true,
                  onFinished: finishOnboarding,
                  onOpenConversation: finishOnboarding
                }
              ) })
            ]
          }
        ) : null
      ]
    }
  );
}

// src/client/knowledge/composer-button.tsx
var import_jsx_runtime17 = require("react/jsx-runtime");
function KnowledgeComposerButton({
  sessionId,
  openPanel,
  pickDirectory,
  layout
}) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const [selection, setSelection] = (0, import_react9.useState)(null);
  const [meta, setMeta] = (0, import_react9.useState)(null);
  const [loadError, setLoadError] = (0, import_react9.useState)(null);
  const [loaded, setLoaded] = (0, import_react9.useState)(false);
  const [fallbackOpen, setFallbackOpen] = (0, import_react9.useState)(false);
  const aliveRef = (0, import_react9.useRef)(true);
  const seqRef = (0, import_react9.useRef)(0);
  const refreshRef = (0, import_react9.useRef)(() => {
  });
  (0, import_react9.useEffect)(() => {
    aliveRef.current = true;
    seqRef.current += 1;
    setSelection(null);
    setMeta(null);
    setLoadError(null);
    setLoaded(false);
    if (!sid) {
      refreshRef.current = () => {
      };
      return () => {
        aliveRef.current = false;
        seqRef.current += 1;
      };
    }
    let cancelled = false;
    let timer = null;
    let inFlight = false;
    let again = false;
    let controller = null;
    const schedule = () => {
      if (cancelled) return;
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      timer = setTimeout(() => {
        timer = null;
        void run();
      }, hidden ? HIDDEN_POLL_MS : COMPOSER_POLL_MS);
    };
    const fetchOnce = async () => {
      const seq = ++seqRef.current;
      const ctrl = new AbortController();
      controller = ctrl;
      try {
        const [selResult, metaResult] = await Promise.allSettled([
          api2("/session/selection/get", {
            method: "POST",
            body: { sessionId: sid },
            timeoutMs: 1e4,
            signal: ctrl.signal
          }),
          api2("/meta", { timeoutMs: 1e4, signal: ctrl.signal })
        ]);
        if (cancelled || seq !== seqRef.current || !aliveRef.current) return;
        const selError = selResult.status === "rejected" ? selResult.reason : null;
        const metaError = metaResult.status === "rejected" ? metaResult.reason : null;
        if (selError && isAbortError(selError) || metaError && isAbortError(metaError)) return;
        if (selError || metaError) {
          setLoadError(describeWorkbenchError(selError ?? metaError, "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
          setLoaded(true);
          return;
        }
        const nextSelection = normalizeSelection(selResult.status === "fulfilled" ? selResult.value : null);
        setSelection(nextSelection);
        setMeta(metaResult.status === "fulfilled" ? metaResult.value : null);
        setLoadError(null);
        setLoaded(true);
      } catch (err) {
        if (cancelled || seq !== seqRef.current || !aliveRef.current || isAbortError(err)) return;
        setLoadError(describeWorkbenchError(err, "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
        setLoaded(true);
      } finally {
        if (controller === ctrl) controller = null;
      }
    };
    const run = async () => {
      if (cancelled) return;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      try {
        await fetchOnce();
      } finally {
        inFlight = false;
        if (cancelled) return;
        if (again) {
          again = false;
          void run();
        } else {
          schedule();
        }
      }
    };
    refreshRef.current = () => {
      if (cancelled) return;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (inFlight) again = true;
      else void run();
    };
    void run();
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible" && aliveRef.current) {
        refreshRef.current();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) refreshRef.current();
    });
    return () => {
      cancelled = true;
      aliveRef.current = false;
      seqRef.current += 1;
      if (timer) clearTimeout(timer);
      try {
        controller?.abort();
      } catch {
      }
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      offSelection();
      refreshRef.current = () => {
      };
    };
  }, [sid]);
  const lib = selectedLibraryOf(selection);
  const state = deriveComposerState({ sid, loadError, selection, meta });
  const notes = [];
  if (state === "on" && lib) {
    if (isIndexing(lib)) notes.push("\u6B63\u5728\u7D22\u5F15");
    if (isMissingRoot(lib)) notes.push("\u76EE\u5F55\u5931\u8054");
    if (scanErrorOf(lib)) notes.push("\u7D22\u5F15\u5F02\u5E38");
    if (isReadOnly(lib)) notes.push("\u53EA\u8BFB");
  }
  let dotTone = null;
  if (state === "error") dotTone = "danger";
  else if (state === "unconfigured") dotTone = "warn";
  else if (state === "on" && notes.length > 0) {
    dotTone = isMissingRoot(lib) || scanErrorOf(lib) ? "danger" : "warn";
  }
  let tooltipLabel;
  let ariaLabel;
  if (!sid) {
    tooltipLabel = "\u672A\u83B7\u53D6\u5230\u5F53\u524D\u4F1A\u8BDD\uFF0C\u65E0\u6CD5\u542F\u7528\u77E5\u8BC6\u5E93";
    ariaLabel = "\u77E5\u8BC6\u5E93\uFF1A\u672A\u542F\u7528";
  } else if (state === "error") {
    tooltipLabel = `\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u4E0D\u53EF\u7528\uFF1A${loadError ?? "\u8BF7\u7A0D\u540E\u91CD\u8BD5"}`;
    ariaLabel = "\u77E5\u8BC6\u5E93\uFF1A\u670D\u52A1\u5F02\u5E38";
  } else if (!loaded || !selection) {
    tooltipLabel = "\u6B63\u5728\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\u2026";
    ariaLabel = "\u77E5\u8BC6\u5E93\uFF1A\u6B63\u5728\u8BFB\u53D6\u72B6\u6001";
  } else if (state === "on" && lib) {
    const suffix = notes.length > 0 ? `\uFF08${notes.join("\u3001")}\uFF09` : "";
    tooltipLabel = `\u5F53\u524D\u5BF9\u8BDD\u5DF2\u542F\u7528\uFF1A${lib.name}${suffix} \xB7 \u70B9\u51FB\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F`;
    ariaLabel = `\u77E5\u8BC6\u5E93\uFF1A\u5DF2\u542F\u7528 ${lib.name}`;
  } else if (state === "unconfigured") {
    tooltipLabel = "\u77E5\u8BC6\u5E93\u672A\u542F\u7528\uFF1A\u8BF7\u5148\u521D\u59CB\u5316\u6216\u8FDE\u63A5\u77E5\u8BC6\u5E93 \xB7 \u70B9\u51FB\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F";
    ariaLabel = "\u77E5\u8BC6\u5E93\uFF1A\u672A\u542F\u7528\uFF08\u5C1A\u672A\u521D\u59CB\u5316\uFF09";
  } else {
    tooltipLabel = "\u77E5\u8BC6\u5E93\u672A\u542F\u7528 \xB7 \u70B9\u51FB\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F";
    ariaLabel = "\u77E5\u8BC6\u5E93\uFF1A\u672A\u542F\u7528";
  }
  const disabled = !sid;
  const handleClick = (0, import_react9.useCallback)(() => {
    if (!sid || typeof openPanel !== "function") return;
    try {
      const opened = openPanel();
      if (opened === false) setFallbackOpen(true);
    } catch {
      setFallbackOpen(true);
    }
  }, [sid, openPanel]);
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(import_dsh_client_ui_primitives10.Tooltip, { label: tooltipLabel, side: "top", delayMs: 250, portal: true, maxWidth: 280, children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nkb-kp-wrap wb-ui", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/composer-button.tsx:235:9:span", children: [
      /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
        Pressable3,
        {
          type: "button",
          className: `nkb-kp-composer wb-ui is-${state}`,
          "data-nkb-composer-button": "",
          "data-nkb-composer-state": state,
          "data-nkb-composer-library": state === "on" && lib ? lib.id : "",
          "data-nkb-composer-session": sid,
          "aria-label": ariaLabel,
          disabled,
          onClick: handleClick,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(KnowledgeBookGlyph, { size: 17 }),
            dotTone ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { className: `nkb-kp-composer-dot is-${dotTone}`, "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/composer-button.tsx:248:24:span" }) : null
          ]
        }
      ),
      state === "error" && loadError ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { className: "nkb-kp-sr", role: "alert", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/composer-button.tsx:251:13:span", children: [
        "\u77E5\u8BC6\u5E93\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A",
        loadError
      ] }) : null
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
      SideSheet2,
      {
        open: fallbackOpen,
        onClose: () => setFallbackOpen(false),
        title: "\u77E5\u8BC6\u5E93",
        width: 388,
        className: "nkb-kp-fallback wb-ui",
        bodyClassName: "nkb-kp-sheet-body",
        children: fallbackOpen ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("div", { className: "nkb-kp-sheet-inner", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/composer-button.tsx:264:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(KnowledgePanelTab, { sessionId: sid, layout, pickDirectory }) }) : null
      }
    )
  ] });
}

// src/client/knowledge/sources-tail.tsx
var import_react10 = require("react");
var import_dsh_client_ui_primitives11 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime18 = require("react/jsx-runtime");
function KnowledgeSourcesTail({
  sessionId,
  turn
}) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const rawTurn = turn?.turn;
  const turnNo = typeof rawTurn === "number" && Number.isFinite(rawTurn) ? Math.trunc(rawTurn) : null;
  const queryKey = sid && turnNo !== null ? `${sid}:${turnNo}` : "";
  const listId = (0, import_react10.useId)();
  const [items, setItems] = (0, import_react10.useState)([]);
  const [defaultLibraryName, setDefaultLibraryName] = (0, import_react10.useState)("");
  const [loadedKey, setLoadedKey] = (0, import_react10.useState)("");
  const [expanded, setExpanded] = (0, import_react10.useState)(false);
  const aliveRef = (0, import_react10.useRef)(true);
  const seqRef = (0, import_react10.useRef)(0);
  (0, import_react10.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      seqRef.current += 1;
    };
  }, []);
  (0, import_react10.useEffect)(() => {
    const seq = ++seqRef.current;
    setItems([]);
    setDefaultLibraryName("");
    setLoadedKey("");
    setExpanded(false);
    if (!queryKey || !sid || turnNo === null) return void 0;
    const ctrl = new AbortController();
    api2("/session/sources", {
      method: "POST",
      body: { sessionId: sid, turn: turnNo },
      timeoutMs: 12e3,
      signal: ctrl.signal
    }).then((raw) => {
      if (!aliveRef.current || seq !== seqRef.current) return;
      setItems(normalizeSourceItems(raw?.items));
      setDefaultLibraryName(typeof raw?.libraryName === "string" ? raw.libraryName.trim() : "");
      setLoadedKey(queryKey);
    }).catch((err) => {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return;
      setItems([]);
      setLoadedKey(queryKey);
    });
    return () => {
      try {
        ctrl.abort();
      } catch {
      }
    };
  }, [queryKey, sid, turnNo]);
  if (!queryKey || loadedKey !== queryKey || items.length === 0) return null;
  const count = items.length;
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
    "section",
    {
      className: "nkb-src-root wb-ui",
      "data-nkb-sources": "",
      "data-nkb-sources-count": count,
      "data-nkb-sources-key": queryKey,
      "aria-label": "\u672C\u8F6E\u68C0\u7D22\u5230\u7684\u77E5\u8BC6\u6765\u6E90",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:86:5:section",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
          Pressable3,
          {
            className: `nkb-src-toggle ${expanded ? "is-open" : ""}`.trim(),
            "aria-expanded": expanded,
            "aria-controls": listId,
            onClick: () => setExpanded((value) => !value),
            "data-nkb-sources-toggle": "",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nkb-src-toggle-icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:100:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(KnowledgeBookGlyph, { size: 15 }) }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("span", { className: "nkb-src-toggle-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:101:9:span", children: [
                "\u672C\u8F6E\u68C0\u7D22\u5230\u7684\u77E5\u8BC6\u6765\u6E90 \xB7 ",
                count
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nkb-src-toggle-chevron", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:102:9:span", children: expanded ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives11.IconChevronDownOutlineRegular, { size: 14 }) : /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(import_dsh_client_ui_primitives11.IconChevronRightOutlineRegular, { size: 14 }) })
            ]
          }
        ),
        expanded ? /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nkb-src-panel", id: listId, "data-nkb-sources-panel": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:108:9:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("ol", { className: "nkb-src-list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:109:11:ol", children: items.map((item, index) => {
            const libName = item.libraryName || defaultLibraryName;
            const key = `${item.id ?? item.rel ?? "hit"}-${index}`;
            return /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)(
              "li",
              {
                className: "nkb-src-item",
                "data-nkb-source-item": item.id ?? item.rel ?? String(index),
                "data-nkb-source-library": libName,
                "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:114:17:li",
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime18.jsxs)("div", { className: "nkb-src-item-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:120:19:div", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nkb-src-item-index", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:121:21:span", children: index + 1 }),
                    /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("span", { className: "nkb-src-item-title", title: item.rel ?? item.title, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:122:21:span", children: item.title }),
                    libName ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(Chip2, { className: "nkb-src-item-lib", title: `\u6240\u5728\u77E5\u8BC6\u5E93\uFF1A${libName}`, children: libName }) : null
                  ] }),
                  item.excerpt ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "nkb-src-item-excerpt", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:127:35:p", children: item.excerpt }) : null
                ]
              },
              key
            );
          }) }),
          /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("p", { className: "nkb-src-note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/sources-tail.tsx:132:11:p", children: "\u68C0\u7D22\u547D\u4E2D\u8868\u793A\u5DF2\u68C0\u7D22\u5230\u76F8\u5173\u8D44\u6599\uFF0C\u4E0D\u4EE3\u8868\u6BCF\u6761\u90FD\u88AB\u5F15\u7528\u3002" })
        ] }) : null
      ]
    }
  );
}

// src/client/knowledge/summary.tsx
var import_react11 = require("react");
var import_jsx_runtime19 = require("react/jsx-runtime");
function KnowledgeSummary({
  sessionId,
  presentation,
  openPanel
}) {
  const sid = typeof sessionId === "string" ? sessionId : "";
  const [selection, setSelection] = (0, import_react11.useState)(null);
  const [loading, setLoading] = (0, import_react11.useState)(Boolean(sid));
  const [loaded, setLoaded] = (0, import_react11.useState)(false);
  const [loadError, setLoadError] = (0, import_react11.useState)(null);
  const [actionError, setActionError] = (0, import_react11.useState)(null);
  const [busy, setBusy] = (0, import_react11.useState)(false);
  const aliveRef = (0, import_react11.useRef)(true);
  const seqRef = (0, import_react11.useRef)(0);
  const busyRef = (0, import_react11.useRef)(false);
  const loadedRef = (0, import_react11.useRef)(false);
  const librariesRef = (0, import_react11.useRef)([]);
  const sidRef = (0, import_react11.useRef)(sid);
  sidRef.current = sid;
  librariesRef.current = selection?.libraries ?? [];
  const fetchSelection = (0, import_react11.useCallback)(async () => {
    if (!sid) return;
    const seq = ++seqRef.current;
    if (!loadedRef.current) setLoading(true);
    try {
      const raw = await api2("/session/selection/get", {
        method: "POST",
        body: { sessionId: sid },
        timeoutMs: 12e3
      });
      if (!aliveRef.current || seq !== seqRef.current) return;
      const next = normalizeSelection(raw);
      setSelection(next);
      setLoadError(null);
      setLoading(false);
      setLoaded(true);
      loadedRef.current = true;
    } catch (err) {
      if (!aliveRef.current || seq !== seqRef.current || isAbortError(err)) return;
      setLoadError(describeWorkbenchError(err, "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
      setLoading(false);
      setLoaded(true);
      loadedRef.current = true;
    }
  }, [sid]);
  (0, import_react11.useEffect)(() => {
    aliveRef.current = true;
    seqRef.current += 1;
    busyRef.current = false;
    loadedRef.current = false;
    setSelection(null);
    setLoadError(null);
    setActionError(null);
    setBusy(false);
    setLoaded(false);
    setLoading(Boolean(sid));
    if (!sid) {
      return () => {
        aliveRef.current = false;
        seqRef.current += 1;
      };
    }
    void fetchSelection();
    const offSelection = subscribeSelectionChanged((changedSid) => {
      if (changedSid === sid) void fetchSelection();
    });
    const onFocus = () => {
      void fetchSelection();
    };
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") void fetchSelection();
    };
    if (typeof window !== "undefined") window.addEventListener("focus", onFocus);
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      aliveRef.current = false;
      seqRef.current += 1;
      offSelection();
      if (typeof window !== "undefined") window.removeEventListener("focus", onFocus);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sid, fetchSelection]);
  const handleToggle = (0, import_react11.useCallback)(async () => {
    if (!sid || busyRef.current) return;
    const next = !(selection?.enabled === true);
    busyRef.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const raw = await api2("/session/selection/set", {
        method: "POST",
        body: { sessionId: sid, enabled: next },
        timeoutMs: 15e3
      });
      if (!aliveRef.current || sidRef.current !== sid) return;
      seqRef.current += 1;
      const res = normalizeSelection(raw, librariesRef.current);
      setSelection(res);
      setLoadError(null);
      setLoading(false);
      setLoaded(true);
      loadedRef.current = true;
      emitSelectionChanged(sid);
    } catch (err) {
      if (!aliveRef.current || sidRef.current !== sid || isAbortError(err)) return;
      setActionError(describeWorkbenchError(err, "\u5207\u6362\u77E5\u8BC6\u5E93\u542F\u7528\u72B6\u6001\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"));
    } finally {
      busyRef.current = false;
      if (aliveRef.current) setBusy(false);
    }
  }, [sid, selection]);
  const retry = (0, import_react11.useCallback)(() => {
    loadedRef.current = false;
    setLoading(true);
    void fetchSelection();
  }, [fetchSelection]);
  const enabled = selection?.enabled === true;
  const libraries = selection?.libraries ?? [];
  const selectedId = selection?.libraryId ?? null;
  const lib = selectedLibraryOf(selection);
  const libName = lib?.name ?? (libraries.length === 0 ? "\u5C1A\u672A\u8FDE\u63A5\u77E5\u8BC6\u5E93" : selectedId ? "\u672A\u77E5\u77E5\u8BC6\u5E93" : "\u5C1A\u672A\u9009\u62E9\u77E5\u8BC6\u5E93");
  const docs = docsCountOf(lib);
  const chips = lib ? libraryChips(lib) : [];
  const toggleDisabled = !sid || busy || loading || !selection || !enabled && !libraries.some((item) => isInitialized(item));
  const summaryState = deriveSummaryState({ sid, loading, selection, loadError, enabled });
  const toggleLabel = !sid ? "\u5F53\u524D\u6CA1\u6709\u4F1A\u8BDD\uFF0C\u65E0\u6CD5\u542F\u7528\u77E5\u8BC6\u5E93" : enabled ? "\u5F53\u524D\u5BF9\u8BDD\u5DF2\u542F\u7528\u77E5\u8BC6\u5E93\uFF0C\u70B9\u51FB\u505C\u7528" : "\u5F53\u524D\u5BF9\u8BDD\u672A\u542F\u7528\u77E5\u8BC6\u5E93\uFF0C\u70B9\u51FB\u542F\u7528";
  return /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(
    "div",
    {
      className: `nkb-ksum-root wb-ui ${presentation === "overlay" ? "is-overlay" : ""}`.replace(/\s+/g, " ").trim(),
      "data-nkb-summary": "",
      "data-nkb-side-session": sid,
      "data-nkb-side-presentation": presentation ?? "",
      "data-nkb-summary-state": summaryState,
      "data-nkb-summary-enabled": enabled ? "true" : "false",
      "data-nkb-summary-library": selectedId ?? "",
      role: "group",
      "aria-label": "\u77E5\u8BC6\u5E93\u4F1A\u8BDD\u8BBE\u7F6E",
      "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:178:5:div",
      children: [
        !sid ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nkb-ksum-note", "data-nkb-ksum-no-session": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:190:9:p", children: "\u8BF7\u5148\u9009\u62E9\u4F1A\u8BDD\uFF0C\u518D\u542F\u7528\u77E5\u8BC6\u5E93\u3002" }) : null,
        sid && loading && !selection && !loadError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nkb-ksum-loading", "data-nkb-ksum-loading": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:194:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(SkeletonRows2, { rows: 2, label: "\u6B63\u5728\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" }) }) : null,
        sid && loadError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
          Banner2,
          {
            tone: selection ? "warn" : "error",
            role: selection ? "status" : "alert",
            "data-nkb-ksum-load-error": "",
            action: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button3, { variant: "secondary", size: "sm", onClick: retry, "data-nkb-summary-retry": "", children: "\u91CD\u8BD5" }),
            children: selection ? `\u72B6\u6001\u5237\u65B0\u5931\u8D25\uFF1A${loadError}` : `\u65E0\u6CD5\u8BFB\u53D6\u77E5\u8BC6\u5E93\u72B6\u6001\uFF1A${loadError}`
          }
        ) : null,
        sid && selection ? /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: `nkb-ksum-row ${enabled ? "is-on" : ""}`.trim(), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:212:11:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "nkb-ksum-icon", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:213:13:span", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(KnowledgeBookGlyph, { size: 17 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nkb-ksum-main", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:214:13:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nkb-ksum-name", title: libName, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:215:15:div", children: libName }),
              /* @__PURE__ */ (0, import_jsx_runtime19.jsxs)("div", { className: "nkb-ksum-meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:216:15:div", children: [
                enabled ? "\u5F53\u524D\u5BF9\u8BDD\u5DF2\u542F\u7528" : "\u5F53\u524D\u5BF9\u8BDD\u672A\u542F\u7528",
                docs !== null ? ` \xB7 ${docs} \u4EFD\u6587\u6863` : ""
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
              Pressable3,
              {
                className: `nkb-ksum-switch ${enabled ? "is-on" : ""}`.trim(),
                role: "switch",
                "aria-checked": enabled,
                "aria-label": toggleLabel,
                disabled: toggleDisabled,
                onClick: () => {
                  void handleToggle();
                },
                "data-nkb-summary-toggle": "",
                "data-nkb-side-toggle": "",
                children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("span", { className: "nkb-ksum-switch-thumb", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:231:15:span" })
              }
            )
          ] }),
          chips.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nkb-ksum-status", "data-nkb-ksum-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:236:13:div", children: chips.map((chip) => /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Chip2,
            {
              tone: chip.tone,
              title: chip.title,
              className: `nkb-ksum-chip nkb-ksum-chip--${chip.tone}`,
              children: chip.label
            },
            chip.key
          )) }) : null,
          enabled && !lib ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nkb-ksum-status", "data-nkb-ksum-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:251:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Chip2, { tone: "warn", className: "nkb-ksum-chip", children: "\u672A\u627E\u5230\u6240\u9009\u77E5\u8BC6\u5E93" }) }) : null,
          actionError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Banner2,
            {
              tone: "error",
              role: "alert",
              "data-nkb-ksum-action-error": "",
              action: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setActionError(null), children: "\u5173\u95ED" }),
              children: actionError
            }
          ) : null,
          /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("div", { className: "nkb-ksum-actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:267:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime19.jsx)(
            Button3,
            {
              variant: "secondary",
              size: "sm",
              onClick: () => {
                if (typeof openPanel !== "function") return;
                try {
                  openPanel();
                } catch {
                }
              },
              disabled: typeof openPanel !== "function",
              title: typeof openPanel === "function" ? "\u5728\u53F3\u4FA7\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F" : "\u5F53\u524D\u754C\u9762\u65E0\u6CD5\u6253\u5F00\u77E5\u8BC6\u5E93\u9762\u677F",
              "data-nkb-summary-open": "",
              "data-nkb-side-open": "",
              children: "\u9009\u62E9\u77E5\u8BC6\u5E93"
            }
          ) })
        ] }) : null,
        sid && !selection && loaded && !loadError ? /* @__PURE__ */ (0, import_jsx_runtime19.jsx)("p", { className: "nkb-ksum-note", "data-nkb-ksum-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/summary.tsx:287:9:p", children: "\u6682\u672A\u83B7\u53D6\u5230\u77E5\u8BC6\u5E93\u4FE1\u606F\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002" }) : null
      ]
    }
  );
}

// src/client/overview.tsx
var import_dsh_client_ui_primitives12 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/overview-model.ts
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

// src/client/overview.tsx
var import_jsx_runtime20 = require("react/jsx-runtime");
function entryIcon(key) {
  if (key === "all") return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconLayersOutlineRegular, { size: 18 });
  if (key === "corpus") return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconGoalOutlineRegular, { size: 18 });
  if (key === "styles") return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconEditOutlineRegular, { size: 18 });
  if (key === "projects") return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconFolderOpenRegular, { size: 18 });
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconRefreshOutlineRegular, { size: 18 });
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
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("section", { className: "nkb-overview", "data-nkb-overview": "", "aria-label": "\u77E5\u8BC6\u5E93\u6982\u89C8", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:94:5:section", children: [
    banner ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nkb-banners", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:95:17:div", children: banner }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      StatsStrip2,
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
    empty ? /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nkb-overview-empty", "data-nkb-overview-empty": "", "data-nkb-home-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:127:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
      EmptyState2,
      {
        compact: true,
        icon: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconLayersOutlineRegular, { size: 18 }),
        title: "\u77E5\u8BC6\u5E93\u8FD8\u662F\u7A7A\u7684",
        hint: "\u76EE\u5F55\u5DF2\u5C31\u7EEA\uFF0C\u4F46\u8FD8\u6CA1\u6709\u4EFB\u4F55\u8D44\u6599\u3002\u70B9\u51FB\u300C\u6DFB\u52A0\u8D44\u6599\u300D\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863\uFF0C\u6216\u5728\u672C\u5730\u628A Markdown \u653E\u8FDB\u5BF9\u5E94\u76EE\u5F55\uFF0C\u63D2\u4EF6\u4F1A\u81EA\u52A8\u7D22\u5F15\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:134:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            Button3,
            {
              variant: "primary",
              size: "sm",
              icon: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconLayersOutlineRegular, { size: 15 }),
              onClick: onAddMaterial,
              disabled: actionDisabled,
              "data-nkb-overview-empty-action": "",
              "data-nkb-empty-new-doc": "",
              children: "\u65B0\u5EFA\u7B2C\u4E00\u4EFD\u6587\u6863"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
            Button3,
            {
              variant: "secondary",
              size: "sm",
              onClick: () => onOpenEntry("projects"),
              "data-nkb-empty-new-project": "",
              children: "\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE"
            }
          )
        ] })
      }
    ) }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "wb-navlist nkb-ov-rows", role: "list", "aria-label": "\u77E5\u8BC6\u5E93\u5E38\u7528\u5206\u7C7B", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:156:7:div", children: KNOWLEDGE_ENTRIES.map((entry) => {
      const isRecent = entry.key === "recent";
      const count = model.categoryCounts[entry.key];
      const pending = isRecent && recentPending;
      const countLabel = formatCount(count, pending);
      const countText = count === null && !pending ? "\u6682\u4E0D\u53EF\u7528" : `${countLabel}${isRecent && model.recent.available ? `\uFF08\u8FD1 ${model.recent.windowDays} \u5929\uFF09` : ""}`;
      return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
        NavRow2,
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
    /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("details", { className: "nkb-ov-more", "data-nkb-more": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:178:7:details", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:179:9:summary", children: "\u66F4\u591A\u5165\u53E3\uFF08\u603B\u63A7\u53F0 \xB7 \u6280\u80FD\u5E93\uFF09" }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nkb-ov-more__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:180:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onOpenHome, "data-nkb-more-home": "", children: "\u603B\u63A7\u53F0" }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)(Button3, { variant: "secondary", size: "sm", onClick: onOpenSkills, "data-nkb-more-skills": "", children: [
          "\u6280\u80FD\u5E93",
          model.skillsCount !== null ? `\uFF08${model.skillsCount} \u9879\u672C\u5730\u6536\u5F55\uFF09` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconSearchOutlineRegular, { size: 14 }),
            onClick: onSearch,
            "data-nkb-action": "search-material",
            children: "\u641C\u7D22\u8D44\u6599"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("span", { className: "nkb-ov-more__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:192:11:span", children: "\u6280\u80FD\u5E93\u53EA\u767B\u8BB0\u672C\u5730 SKILL.md \u4E0E\u7248\u672C\uFF0C\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF1B\u6587\u4EF6\u672C\u8EAB\u4E0D\u7B49\u4E8E\u5DF2\u6388\u6743\u6280\u80FD\u3002" })
      ] })
    ] })
  ] });
}
function KnowledgeLoadingView() {
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nkb-loading", "data-nkb-overview-loading": "", role: "status", "aria-live": "polite", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:276:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nkb-loading__stats", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:277:7:div", children: [0, 1, 2].map((index) => /* @__PURE__ */ (0, import_jsx_runtime20.jsxs)("div", { className: "nkb-loading__stat", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:279:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Skeleton2, { width: 48, height: 30, radius: 6 }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Skeleton2, { width: 96, height: 14, radius: 4 }),
      /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Skeleton2, { width: "72%", height: 11, radius: 4 })
    ] }, index)) }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(SkeletonRows2, { rows: 5, label: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" }),
    /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("p", { className: "nkb-loading__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:287:7:p", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u77E5\u8BC6\u5E93\u72B6\u6001\u2026" })
  ] });
}
function KnowledgeErrorView({
  message,
  onRetry
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nkb-error", "data-nkb-overview-error-state": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:300:5:div", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)("div", { className: "nkb-panel nkb-error__panel", role: "alert", "data-nkb-load-error": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/overview.tsx:301:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(
    EmptyState2,
    {
      icon: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(import_dsh_client_ui_primitives12.IconWarningOutlineRegular, { size: 18 }),
      title: "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528",
      hint: message,
      action: /* @__PURE__ */ (0, import_jsx_runtime20.jsx)(Button3, { variant: "primary", onClick: onRetry, "data-nkb-retry": "", children: "\u91CD\u8BD5\u8FDE\u63A5" })
    }
  ) }) });
}

// src/client/knowledge/model.ts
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
function compareChanges(a, b) {
  const ra = typeof a?.revision === "number" ? a.revision : 0;
  const rb = typeof b?.revision === "number" ? b.revision : 0;
  if (ra !== rb) return rb - ra;
  const ta = String(a?.at ?? "");
  const tb = String(b?.at ?? "");
  if (ta !== tb) return tb.localeCompare(ta);
  return String(a?.rel ?? "").localeCompare(String(b?.rel ?? ""));
}
function isoFromMtime(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  try {
    return new Date(value).toISOString();
  } catch {
    return null;
  }
}
function mergeChangeLog(map, incoming) {
  if (!Array.isArray(incoming) || incoming.length === 0) return null;
  let added = false;
  for (const change of incoming) {
    if (!change || typeof change !== "object" || !change.type || !change.rel) continue;
    const key = `${change.revision ?? ""}|${change.type}|${change.rel}|${change.at ?? ""}`;
    if (!map.has(key)) {
      map.set(key, change);
      added = true;
    }
  }
  if (!added) return null;
  return Array.from(map.values()).sort(compareChanges).slice(0, 300);
}
function editorStateFromDoc(doc, fallbackRel) {
  const binary = Boolean(doc?.binary);
  const tooLarge = Boolean(doc?.tooLarge);
  return {
    rel: doc?.rel ?? fallbackRel,
    content: binary || tooLarge ? "" : doc?.content ?? "",
    saved: binary || tooLarge ? "" : doc?.content ?? "",
    hash: doc?.hash ?? "",
    editable: Boolean(doc?.editable) && !binary && !tooLarge,
    dirty: false,
    loading: false,
    binary,
    tooLarge,
    conflict: false,
    size: typeof doc?.size === "number" ? doc.size : null,
    updatedAt: isoFromMtime(doc?.mtimeMs)
  };
}
function editorModeOf(editor, readOnly) {
  if (editor.loading) return "loading";
  if (editor.binary) return "binary";
  if (editor.tooLarge) return "too-large";
  if (!editor.editable) return "unsupported";
  if (readOnly) return "locked";
  return "editable";
}
function effectiveEditorView(mode, editorView) {
  return mode === "editable" && editorView === "edit" ? "edit" : "read";
}
function buildDirOptions(allDirs, current, rootLabel = "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55") {
  const options = [{ value: "", label: rootLabel }, ...allDirs.map((d) => ({ value: String(d.rel), label: String(d.rel) }))];
  if (current && !allDirs.some((d) => d.rel === current)) options.push({ value: current, label: current });
  return options;
}
function derivePanelState(meta, loading) {
  if (loading && !meta) return "loading";
  if (!meta) return "error";
  if (!meta.configured) return "unconfigured";
  if (!meta.initialized) return "uninitialized";
  return "ready";
}
function panelOffline(meta) {
  return Boolean(meta && meta.configured && meta.initialized && meta.missingRoot);
}
function panelReadOnly(meta) {
  return Boolean(meta?.readOnly || meta?.lockConflict);
}
function panelEmptyLibrary(meta, tree) {
  return Boolean(
    meta && meta.configured && meta.initialized && (typeof meta.docsCount === "number" && Number.isFinite(meta.docsCount) ? meta.docsCount === 0 : tree.length === 0)
  );
}
function pendingDraftsByProject(projects) {
  const pendingDrafts = [];
  for (const p of projects) {
    const drafts = Array.isArray(p.drafts) ? p.drafts : [];
    for (const d of drafts) pendingDrafts.push({ ...d, projectId: p.id, projectName: p.name });
  }
  return pendingDrafts;
}
function invalidSkillsOf(skills) {
  return skills.filter((s) => s.valid === false || s.status === "invalid");
}
function skillIsValid(skill) {
  return skill.valid !== false && skill.status !== "invalid";
}
function skillHash(skill) {
  return skill.hash || skill.packageHash || "";
}
function skillSourceText(skill) {
  if (typeof skill.source === "string") return skill.source;
  if (skill.source?.kind === "local") return `\u672C\u5730 \xB7 ${skill.source.rel || skill.rel}`;
  return skill.source?.kind || "\u672C\u5730";
}
function filterSearchResultsByCategory(results, categoryFilter, categoryOfRel) {
  if (categoryFilter === "all" || categoryFilter === "projects" || categoryFilter === "recent") return results;
  return results.filter((item) => categoryOfRel(item?.rel) === categoryFilter);
}

// src/client/knowledge/markdown-links.ts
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
function resolveLocalImageUrl(fromRel, destination, rawUrlOf) {
  const rel = normalizeDocRelative(fromRel, destination);
  if (!rel || !IMAGE_EXT_RE.test(rel)) return void 0;
  const url = rawUrlOf(rel);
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

// src/client/knowledge/sidebar-runtime.ts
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
function recordPendingSplitFeedback(message, at = Date.now()) {
  pendingSplitFeedback = { message, at };
}
function takePendingSplitFeedback(now = Date.now()) {
  if (!pendingSplitFeedback) return null;
  const { message, at } = pendingSplitFeedback;
  pendingSplitFeedback = null;
  return now - at <= 5e3 ? message : null;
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
function takePendingIntent() {
  const intent = pendingIntent;
  pendingIntent = null;
  return intent;
}
function subscribeKnowledgeIntent(listener) {
  intentSubscribers.add(listener);
  return () => {
    intentSubscribers.delete(listener);
  };
}

// src/client/knowledge/glyphs.tsx
var import_jsx_runtime21 = require("react/jsx-runtime");
function KnowledgeGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime21.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/glyphs.tsx:5:5:svg", children: [
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("path", { d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/glyphs.tsx:6:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("path", { d: "M4 18.5A2.5 2.5 0 0 1 6.5 16H20", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/glyphs.tsx:7:7:path" }),
    /* @__PURE__ */ (0, import_jsx_runtime21.jsx)("path", { d: "M9 7.5h6.5M9 11h4.5", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/glyphs.tsx:8:7:path" })
  ] });
}

// src/client/knowledge/transport.ts
var API_PREFIX2 = "/api/workbench-knowledge";
var api3 = createApiClient(API_PREFIX2, {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u77E5\u8BC6\u5E93\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5F53\u524D DSH Host \u4ECD\u5728\u8FD0\u884C\u3002",
  readFailedMessage: "\u8BFB\u53D6\u77E5\u8BC6\u5E93\u54CD\u5E94\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u77E5\u8BC6\u5E93\u8DEF\u5F84\u3002",
  notFoundMessage: "\u77E5\u8BC6\u5E93\u63A5\u53E3\u672A\u6302\u8F7D\uFF08404\uFF09\u3002"
});
function errorStatus(error) {
  return isApiError(error) ? error.status : 0;
}

// src/client/knowledge/constants.ts
var PANEL_KEY2 = "no996.workbench-knowledge";
var POLL_MS2 = 2500;
var HIDDEN_POLL_MS2 = 1e4;
var LONG_POLL_WAIT_MS = 2e4;
var LONG_POLL_TIMEOUT_MS = 28e3;
var READER_TAB_ID = "no996.workbench-knowledge/reader";
var READER_KIND = "no996-knowledge-reader";
var READER_CONTENT_KEY = "knowledge-reader";
var PANEL_TAB_ID = "no996.workbench-knowledge/panel";
var PANEL_KIND = "no996-knowledge-panel";
var PANEL_CONTENT_KEY = "knowledge-panel";
var NO_SESSION_SPLIT_MESSAGE = "\u8BF7\u5148\u65B0\u5EFA\u6216\u9009\u62E9\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u518D\u4F7F\u7528\u5206\u5C4F\u9605\u8BFB";

// src/client/knowledge/reader.tsx
var import_react12 = require("react");
var import_dsh_client_ui_primitives13 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime22 = require("react/jsx-runtime");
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
function libraryRawUrl(rel) {
  if (typeof window === "undefined" || !window.location) return "";
  return new URL("/api/workbench-knowledge/raw?rel=" + encodeURIComponent(rel), window.location.origin).href;
}
function MarkdownReader({ rel, content, knownFiles, onOpenFile, emptyHint, className = "" }) {
  const openFile = (0, import_react12.useCallback)((path) => {
    const target = resolveLocalDocumentRel(rel, path);
    if (target) onOpenFile(target);
  }, [rel, onOpenFile]);
  const openExternalLink = (0, import_react12.useCallback)((href) => {
    if (typeof window === "undefined") return;
    try {
      window.open(href, "_blank", "noopener,noreferrer");
    } catch {
    }
  }, []);
  const pathImages = (0, import_react12.useMemo)(() => ({
    resolve: (value) => resolveLocalImageUrl(rel, value, libraryRawUrl)
  }), [rel]);
  const fileImages = (0, import_react12.useMemo)(() => ({
    fileDrag: NOOP_FILE_DRAG,
    resolve: (path) => resolveLocalImageUrl(rel, path, libraryRawUrl),
    labels: LIGHTBOX_LABELS
  }), [rel]);
  const fileMentions = (0, import_react12.useMemo)(() => ({
    resolve: (value) => {
      const target = resolveMentionRel(rel, value, knownFiles);
      if (!target) return void 0;
      return { open: () => onOpenFile(target), label: value, title: target };
    }
  }), [rel, knownFiles, onOpenFile]);
  if (!content.trim()) {
    return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: `nkb-reader ${className}`.trim(), "data-nkb-reader": rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader.tsx:63:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(EmptyState2, { compact: true, title: "\u7A7A\u767D\u6587\u6863", hint: emptyHint ?? "\u8BE5\u6587\u6863\u6682\u65E0\u5185\u5BB9\u3002" }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: `nkb-reader ${className}`.trim(), "data-nkb-reader": rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader.tsx:69:5:div", children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)("div", { className: "nkb-reader__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader.tsx:70:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(import_dsh_client_ui_primitives13.MarkdownDelegateProvider, { openFile, fileImages, openExternalLink, children: /* @__PURE__ */ (0, import_jsx_runtime22.jsx)(
    import_dsh_client_ui_primitives13.MarkdownText,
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

// src/client/knowledge/setup-view.tsx
var import_react13 = require("react");
var import_dsh_client_ui_primitives14 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime23 = require("react/jsx-runtime");
function SetupView({ meta, mode = "setup", onDone, onCancel, onBack }) {
  const initialRoot = meta?.configured && meta?.root ? String(meta.root) : "";
  const rootLocked = Boolean(meta?.configured && (meta?.settingsEditable === false || meta?.rootSource === "config" || String(meta?.rootSource || "").startsWith("env")));
  const [rootInput, setRootInput] = (0, import_react13.useState)(initialRoot);
  const [preview, setPreview] = (0, import_react13.useState)(null);
  const [busy, setBusy] = (0, import_react13.useState)(null);
  const [error, setError] = (0, import_react13.useState)(null);
  const [saved, setSaved] = (0, import_react13.useState)(null);
  const [includeTemplates, setIncludeTemplates] = (0, import_react13.useState)(false);
  const aliveRef = (0, import_react13.useRef)(true);
  const seqRef = (0, import_react13.useRef)(0);
  const ctrlRef = (0, import_react13.useRef)(null);
  (0, import_react13.useEffect)(() => {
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
      const result = await api3("/bootstrap/preview", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 2e4 });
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
      const result = mode === "reconfigure" ? await api3("/config", { method: "POST", body: { dataRoot: trimmed }, signal: ctrl.signal, timeoutMs: 3e4 }) : await api3("/bootstrap/confirm", { method: "POST", body, signal: ctrl.signal, timeoutMs: 3e4 });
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
  return /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "nkb-setup", "data-nkb-setup": mode, "data-nkb-setup-mode": mode, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:127:5:div", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("section", { className: "nkb-panel nkb-setup__panel", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:128:7:section", children: [
    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-setup__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:129:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-setup__headcopy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:130:11:div", children: [
        onBack ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:132:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(import_dsh_client_ui_primitives14.IconChevronLeftOutlineRegular, { size: 15 }),
            onClick: onBack,
            disabled: busy !== null,
            "data-nkb-setup-back": "",
            children: "\u8FD4\u56DE"
          }
        ) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("h2", { className: "nkb-setup__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:143:13:h2", children: mode === "reconfigure" ? "\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E" : meta?.configured ? "\u521D\u59CB\u5316\u77E5\u8BC6\u5E93" : "\u9009\u62E9\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "nkb-setup__lead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:144:13:p", children: "\u77E5\u8BC6\u5E93\u662F\u4FDD\u5B58\u5728\u4F60\u7535\u8111\u4E0A\u7684 Markdown \u6587\u4EF6\u5939\uFF0C\u9075\u5FAA 11 \u5927\u76EE\u5F55\u6846\u67B6\u3002\u8BF7\u9009\u62E9\u4E00\u4E2A\u53EF\u5199\u7684\u7EDD\u5BF9\u76EE\u5F55\uFF1B\u63D2\u4EF6\u4E0D\u4F1A\u626B\u63CF\u5176\u4ED6\u76EE\u5F55\uFF0C\u4E5F\u4E0D\u4F1A\u8986\u76D6\u5DF2\u6709\u5185\u5BB9\u3002\u786E\u8BA4\u524D\u4F1A\u5148\u53EA\u8BFB\u68C0\u67E5\u76EE\u5F55\uFF0C\u53EA\u6709\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u5165\u7F3A\u5931\u76EE\u5F55\u3002" })
      ] }),
      onCancel ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onCancel, disabled: busy !== null, "data-nkb-setup-cancel": "", children: "\u53D6\u6D88" }) : null
    ] }),
    rootErrorText ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Banner2, { tone: "warn", role: "alert", "data-nkb-root-error": "", children: rootErrorText }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-setup__form", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:153:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
        Input3,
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
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
        Button3,
        {
          variant: "secondary",
          onClick: () => void runPreview(),
          disabled: busy !== null || !(rootInput.trim() || meta?.root),
          "data-nkb-preview-btn": "",
          "aria-label": "\u68C0\u67E5\u77E5\u8BC6\u5E93\u76EE\u5F55",
          icon: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(import_dsh_client_ui_primitives14.IconFolderOpenRegular, { size: 15 }),
          children: busy === "preview" ? "\u68C0\u67E5\u4E2D\u2026" : "\u68C0\u67E5\u76EE\u5F55"
        }
      )
    ] }),
    rootLocked ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "nkb-setup__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:179:11:p", children: [
      "\u5F53\u524D\u76EE\u5F55\u7531\u5DE5\u4F5C\u53F0\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "nkb-mono", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:179:58:span", children: meta.root }),
      "\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u4E2D\u4FEE\u6539\uFF1B\u4ECD\u53EF\u53EA\u8BFB\u68C0\u67E5\u5F53\u524D\u76EE\u5F55\u3002"
    ] }) : null,
    error ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-setup-error": "", children: error }) : null,
    saved ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Banner2, { tone: "ok", role: "status", children: saved }) : null,
    preview ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-preview", "data-nkb-preview": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:184:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("p", { className: "nkb-preview__summary", "data-nkb-preview-summary": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:185:13:p", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "nkb-mono", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:186:15:span", children: preview.root }),
        " ",
        preview.rootExists ? "\u5DF2\u5B58\u5728\uFF0C\u5C06\u53EA\u8865\u5145\u7F3A\u5C11\u7684\u76EE\u5F55\u5E76\u4FDD\u7559\u5DF2\u6709\u6587\u4EF6\u3002" : "\u5C1A\u4E0D\u5B58\u5728\uFF0C\u786E\u8BA4\u540E\u521B\u5EFA\u3002"
      ] }),
      preview.rootExists && preview.rootIsDir === false ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Banner2, { tone: "error", role: "alert", children: "\u8BE5\u8DEF\u5F84\u5DF2\u5B58\u5728\u540C\u540D\u6587\u4EF6\u800C\u4E0D\u662F\u76EE\u5F55\uFF0C\u65E0\u6CD5\u4F5C\u4E3A\u77E5\u8BC6\u5E93\u6839\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-preview__counts", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:192:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { "data-nkb-count-missing": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:193:15:span", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(Chip2, { children: [
          "\u5C06\u521B\u5EFA ",
          counts.missing
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { "data-nkb-count-existing": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:194:15:span", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(Chip2, { tone: "ok", children: [
          "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559 ",
          counts.existing
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { "data-nkb-count-conflict": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:195:15:span", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(Chip2, { tone: counts.conflict > 0 ? "danger" : "neutral", children: [
          "\u51B2\u7A81 ",
          counts.conflict
        ] }) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "nkb-dir-list", role: "list", "aria-label": "\u5C06\u68C0\u67E5\u7684 11 \u4E2A\u4E00\u7EA7\u76EE\u5F55", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:197:13:div", children: dirs.map((d) => {
        const status = d?.status === "existing" || d?.status === "conflict" ? d.status : "missing";
        return /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { role: "listitem", className: `nkb-dir ${status === "conflict" ? "nkb-dir--conflict" : ""}`, "data-nkb-dir": d.name, "data-dir-status": status, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:201:19:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-dir__copy", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:202:21:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "nkb-dir__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:203:23:div", children: d.name }),
            /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("div", { className: "nkb-dir__desc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:204:23:div", children: d.desc })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(Chip2, { tone: status === "conflict" ? "danger" : status === "existing" ? "ok" : "neutral", children: status === "conflict" ? "\u540C\u540D\u6587\u4EF6\u51B2\u7A81" : status === "existing" ? "\u5DF2\u5B58\u5728 \xB7 \u4FDD\u7559" : "\u5C06\u521B\u5EFA" })
        ] }, d.name);
      }) }),
      counts.conflict > 0 ? /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)(Banner2, { tone: "warn", role: "note", "data-nkb-conflict-note": "", children: [
        "\u6709 ",
        counts.conflict,
        " \u4E2A\u8DEF\u5F84\u88AB\u540C\u540D\u6587\u4EF6\u5360\u7528\uFF1A\u786E\u8BA4\u540E\u4F1A\u8DF3\u8FC7\u8FD9\u4E9B\u8DEF\u5F84\uFF0C\u7EDD\u4E0D\u8986\u76D6\u6216\u5220\u9664\u5DF2\u6709\u6587\u4EF6\uFF1B\u5982\u9700\u81EA\u52A8\u521B\u5EFA\uFF0C\u8BF7\u5148\u624B\u52A8\u79FB\u8D70\u540C\u540D\u6587\u4EF6\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "nkb-check", "data-nkb-include-templates": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:218:13:span", children: /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
        Checkbox3,
        {
          checked: includeTemplates,
          onChange: (next) => setIncludeTemplates(next),
          label: "\u540C\u65F6\u521B\u5EFA\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F\uFF08\u53EF\u9009\uFF0C\u9ED8\u8BA4\u8DF3\u8FC7\uFF09",
          disabled: busy !== null
        }
      ) }),
      includeTemplates ? /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("p", { className: "nkb-preview__hint", "data-nkb-template-hint": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:227:15:p", children: templateCount > 0 ? `\u5C06\u989D\u5916\u8865\u5145 ${templateCount} \u4E2A\u4E8C\u7EA7\u76EE\u5F55\uFF0C\u540C\u6837\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u52A8\u5DF2\u6709\u6587\u4EF6\u3002` : "\u5C06\u4E3A\u5404\u4E00\u7EA7\u76EE\u5F55\u8865\u5145\u6307\u5357\u4E2D\u7684\u4E8C\u7EA7\u76EE\u5F55\uFF08\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF09\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime23.jsxs)("div", { className: "nkb-setup__confirm", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:231:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(
          Button3,
          {
            variant: "primary",
            onClick: () => void confirm(),
            disabled: busy !== null,
            loading: busy === "confirm",
            "data-nkb-confirm-btn": "",
            icon: busy === "confirm" ? void 0 : /* @__PURE__ */ (0, import_jsx_runtime23.jsx)(import_dsh_client_ui_primitives14.IconCheckOutlineRegular, { size: 15 }),
            children: busy === "confirm" ? "\u5904\u7406\u4E2D\u2026" : mode === "reconfigure" ? preview.rootExists ? "\u5207\u6362\u5230\u6B64\u76EE\u5F55" : "\u5207\u6362\u5E76\u8FDB\u5165\u521D\u59CB\u5316" : preview.rootExists ? "\u786E\u8BA4\u5E76\u8FDE\u63A5\u6B64\u76EE\u5F55" : "\u786E\u8BA4\u5E76\u521D\u59CB\u5316\u77E5\u8BC6\u5E93"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime23.jsx)("span", { className: "nkb-setup__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/setup-view.tsx:242:15:span", children: "\u53EA\u521B\u5EFA\u7F3A\u5931\u76EE\u5F55\uFF0C\u4E0D\u6539\u5199\u4EFB\u4F55\u5DF2\u6709\u6587\u4EF6\u3002" })
      ] })
    ] }) : null
  ] }) });
}

// src/client/knowledge/tree-branch.tsx
var import_react14 = require("react");
var import_dsh_client_ui_primitives15 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime24 = require("react/jsx-runtime");
function TreeBranch({ node, depth, currentRel, onOpenFile }) {
  const [open, setOpen] = (0, import_react14.useState)(depth === 0 && (node.children?.length ?? 0) > 0);
  const files = countFiles(node);
  if (node.type === "file") {
    return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
      Pressable3,
      {
        className: "nkb-tree__file",
        "aria-current": currentRel === node.rel ? "true" : void 0,
        onClick: () => onOpenFile(node.rel),
        title: node.rel,
        "data-nkb-tree-file": node.rel,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__filemark", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:18:9:span", children: /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_dsh_client_ui_primitives15.IconListPenOutlineRegular, { size: 14 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__filelabel", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:19:9:span", children: node.name })
        ]
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)("div", { className: "nkb-tree__group", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:24:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime24.jsxs)(
      Pressable3,
      {
        className: "nkb-tree__row",
        "aria-expanded": open,
        "aria-label": `${node.name} \u76EE\u5F55\uFF0C${open ? "\u5DF2\u5C55\u5F00" : "\u5DF2\u6536\u8D77"}`,
        onClick: () => setOpen((v) => !v),
        title: node.rel || node.name,
        "data-nkb-tree-dir": node.rel || node.name,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__chevron", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:33:9:span", children: open ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_dsh_client_ui_primitives15.IconChevronDownOutlineRegular, { size: 13 }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_dsh_client_ui_primitives15.IconChevronRightOutlineRegular, { size: 13 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__folder", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:36:9:span", children: open ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_dsh_client_ui_primitives15.IconFolderOpenRegular, { size: 15 }) : /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(import_dsh_client_ui_primitives15.IconFolderCloseRegular, { size: 15 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:39:9:span", children: node.name }),
          /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("span", { className: "nkb-tree__count", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:40:9:span", children: files || "" })
        ]
      }
    ),
    open && node.children && node.children.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime24.jsx)("div", { className: "nkb-tree__children", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/tree-branch.tsx:43:9:div", children: node.children.map((child) => /* @__PURE__ */ (0, import_jsx_runtime24.jsx)(TreeBranch, { node: child, depth: depth + 1, currentRel, onOpenFile }, child.rel)) }) : null
  ] });
}

// src/client/knowledge/editor-pane.tsx
var import_react15 = require("react");
var import_dsh_client_ui_primitives16 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime25 = require("react/jsx-runtime");
function EditorPane({ editor, meta, saving, busy, readOnly, saveError, notice, projectOf, allDirs, knownFiles, openInSidebar, onOpenFile, onChange, onSave, onReload, onDiscard, onDelete, onMove, onSetDelivery, onBack }) {
  const [editorView, setEditorView] = (0, import_react15.useState)("read");
  const [moveOpen, setMoveOpen] = (0, import_react15.useState)(false);
  const [moveDir, setMoveDir] = (0, import_react15.useState)("");
  const [moveName, setMoveName] = (0, import_react15.useState)("");
  const [moving, setMoving] = (0, import_react15.useState)(false);
  const [deleteOpen, setDeleteOpen] = (0, import_react15.useState)(false);
  const [splitError, setSplitError] = (0, import_react15.useState)(null);
  const [splitBusy, setSplitBusy] = (0, import_react15.useState)(false);
  const [copyState, setCopyState] = (0, import_react15.useState)("idle");
  const copyTimerRef = (0, import_react15.useRef)(null);
  (0, import_react15.useEffect)(() => {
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
  (0, import_react15.useEffect)(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
  }, []);
  if (!editor) {
    return /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("div", { className: "nkb-editor-empty", "data-nkb-editor-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:59:7:div", children: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconBrowseOutlineRegular, { size: 18 }),
        title: "\u9009\u62E9\u5DE6\u4FA7\u6587\u6863\u5F00\u59CB\u9605\u8BFB\u6216\u7F16\u8F91",
        hint: "\u4E5F\u53EF\u4EE5\u76F4\u63A5\u5728\u672C\u5730\u7528\u4EFB\u610F\u7F16\u8F91\u5668\u4FEE\u6539\u6587\u4EF6\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u66F4\u65B0\u3002"
      }
    ) });
  }
  const originalDir = editor.rel.includes("/") ? editor.rel.slice(0, editor.rel.lastIndexOf("/")) : "";
  const mode = editorModeOf(editor, readOnly);
  const canMove = mode === "editable" && !editor.dirty;
  const effectiveView = effectiveEditorView(mode, editorView);
  const updatedAt = editor.updatedAt ?? null;
  const sizeText = typeof editor.size === "number" && Number.isFinite(editor.size) ? (0, import_dsh_client_ui_primitives16.fileSizeText)(editor.size) : null;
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
      ok = await (0, import_dsh_client_ui_primitives16.writeClipboard)(editor.rel);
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
  const moveDirOptions = buildDirOptions(allDirs, moveDir);
  return /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor", "data-nkb-editor": editor.rel, "data-nkb-editor-mode": mode, "data-nkb-editor-view": effectiveView, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:118:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:119:7:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:120:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          IconButton3,
          {
            label: "\u8FD4\u56DE\u8D44\u6599\u5217\u8868",
            icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconChevronLeftOutlineRegular, { size: 18 }),
            size: "sm",
            onClick: onBack,
            "data-nkb-back": ""
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("nav", { className: "nkb-crumb", "data-nkb-editor-path": "", "aria-label": "\u6587\u6863\u8DEF\u5F84", title: editor.rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:128:11:nav", children: relParts.map((part, index) => /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("span", { className: "nkb-crumb__part", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:130:15:span", children: [
          index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-crumb__sep", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:131:30:span", children: "/" }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: index === relParts.length - 1 ? "nkb-crumb__leaf" : "nkb-crumb__dir", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:132:17:span", children: part })
        ] }, `${part}-${index}`)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:137:9:div", children: [
        projectOf && onSetDelivery ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            onClick: onSetDelivery,
            disabled: busy || readOnly || editor.loading || editor.dirty,
            title: editor.dirty ? "\u8BF7\u5148\u4FDD\u5B58\u8349\u7A3F" : "\u8BBE\u4E3A\u8BE5\u9879\u76EE\u7684\u6700\u65B0\u4EA4\u4ED8",
            "data-nkb-set-delivery": "",
            children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8"
          }
        ) : null,
        mode === "editable" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          Segmented2,
          {
            size: "sm",
            ariaLabel: "\u9605\u8BFB\u6216\u7F16\u8F91",
            value: effectiveView,
            onChange: (value) => setEditorView(value),
            options: [
              { value: "read", label: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(import_jsx_runtime25.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconEyeOutlineRegular, { size: 14 }),
                "\u9605\u8BFB"
              ] }), data: { "data-nkb-edit-toggle": "read" } },
              { value: "edit", label: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(import_jsx_runtime25.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconEditOutlineRegular, { size: 14 }),
                "\u7F16\u8F91"
              ] }), data: { "data-nkb-edit-toggle": "edit" } }
            ]
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          IconButton3,
          {
            label: copyLabel,
            icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconCopyOutlineRegular, { size: 15 }),
            size: "sm",
            onClick: () => void copyPath(),
            "data-nkb-copy-path": "",
            "data-copy-state": copyState
          }
        ),
        openInSidebar ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconCompareSplitOutlineRegular, { size: 15 }),
            onClick: () => void handleSplit(),
            disabled: splitBusy || editor.loading,
            "aria-label": "\u5728\u5BF9\u8BDD\u53F3\u4FA7\u5206\u5C4F\u9605\u8BFB",
            "data-nkb-split": "",
            children: "\u5206\u5C4F\u9605\u8BFB"
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
          MenuButton2,
          {
            tooltip: "\u66F4\u591A\u64CD\u4F5C",
            icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconEllipsisOutlineRegular, { size: 16 }),
            size: "sm",
            menuData: { "data-nkb-more-menu": "" },
            triggerData: { "data-nkb-more": "" },
            items: [
              {
                key: "move",
                label: "\u79FB\u52A8\u2026",
                icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconFolderOpenRegular, { size: 15 }),
                disabled: !canMove || busy || moving,
                onSelect: openMove,
                data: { "data-nkb-open-move": "" }
              },
              {
                key: "delete",
                label: "\u5220\u9664\u2026",
                icon: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconTrashOutlineRegular, { size: 15 }),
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
    /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__statusline", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:211:7:div", children: [
      editor.loading ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:212:27:span", children: "\u8F7D\u5165\u4E2D\u2026" }) : editor.dirty ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-status nkb-status--warn", "data-nkb-dirty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:213:28:span", children: "\u6709\u672A\u4FDD\u5B58\u66F4\u6539" }) : /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-status nkb-status--ok", "data-nkb-saved": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:214:15:span", children: "\u5DF2\u4FDD\u5B58" }),
      updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("span", { className: "nkb-editor__metaitem", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:216:11:span", children: [
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_dsh_client_ui_primitives16.IconClockOutlineRegular, { size: 12 }),
        " ",
        formatTime(updatedAt)
      ] }) : null,
      sizeText ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-editor__metaitem", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:220:21:span", children: sizeText }) : null,
      projectOf ? /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("span", { className: "nkb-editor__metaitem", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:221:22:span", children: [
        "\u5C5E\u4E8E\u9879\u76EE\uFF1A",
        projectOf.name
      ] }) : null
    ] }),
    splitError ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
      Banner2,
      {
        tone: "error",
        role: "alert",
        "data-nkb-split-error": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setSplitError(null), "data-nkb-dismiss-split-error": "", children: "\u5173\u95ED" }),
        children: splitError
      }
    ) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Banner2, { tone: "ok", role: "status", "data-nkb-editor-notice": "", children: notice }) : null,
    saveError ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-save-error": "", children: saveError }) : null,
    editor.conflict ? /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(
      Banner2,
      {
        tone: "warn",
        role: "alert",
        "data-nkb-conflict": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onReload, "data-nkb-reload-disk": "", children: "\u91CD\u65B0\u8F7D\u5165\u78C1\u76D8\u7248\u672C\uFF08\u653E\u5F03\u8349\u7A3F\uFF09" }),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("strong", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:242:11:strong", children: "\u4FDD\u5B58\u51B2\u7A81\uFF08409\uFF09\uFF1A" }),
          "\u6587\u4EF6\u5DF2\u88AB\u5916\u90E8\u4FEE\u6539\uFF0C\u4F60\u7684\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u8FD9\u91CC\uFF0C\u672A\u8986\u76D6\u78C1\u76D8\u7248\u672C\u3002"
        ]
      }
    ) : null,
    mode === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("div", { className: "nkb-editor__loading", role: "status", "aria-live": "polite", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:246:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(SkeletonRows2, { rows: 6, label: "\u6B63\u5728\u8F7D\u5165\u6587\u6863\u2026" }) }) : mode === "binary" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("div", { className: "nkb-editor__notice", "data-nkb-editor-notice-binary": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:250:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(EmptyState2, { compact: true, title: "\u4E8C\u8FDB\u5236\u6216\u975E\u6587\u672C\u6587\u4EF6", hint: "\u5DF2\u5728\u77E5\u8BC6\u5E93\u4E2D\u767B\u8BB0\uFF0C\u5F53\u524D\u53EA\u8BFB\u5C55\u793A\uFF1B\u8BF7\u7528\u672C\u5730\u5E94\u7528\u6253\u5F00\u539F\u6587\u4EF6\u3002" }) }) : mode === "too-large" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("div", { className: "nkb-editor__notice", "data-nkb-editor-notice-too-large": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:254:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(EmptyState2, { compact: true, title: "\u6587\u6863\u8D85\u8FC7 1 MiB", hint: "\u4E3A\u907F\u514D\u5361\u987F\u6682\u4E0D\u5728\u9762\u677F\u5185\u5C55\u793A\uFF0C\u53EF\u76F4\u63A5\u7528\u672C\u5730\u7F16\u8F91\u5668\u6253\u5F00\u3002" }) }) : effectiveView === "read" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(import_jsx_runtime25.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__read", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:259:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
        MarkdownReader,
        {
          rel: editor.rel,
          content: editor.content,
          knownFiles,
          onOpenFile,
          emptyHint: "\u70B9\u51FB\u300C\u7F16\u8F91\u300D\u5F00\u59CB\u5199\u5165\u5185\u5BB9\u3002"
        }
      ),
      mode === "unsupported" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Banner2, { tone: "info", role: "status", "data-nkb-editor-notice-unsupported": "", children: "\u6B64\u7C7B\u578B\u4EC5\u652F\u6301\u53EA\u8BFB\u9884\u89C8\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u7F16\u8F91\u3002" }) : null,
      mode === "locked" ? /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(Banner2, { tone: "warn", role: "status", "data-nkb-editor-notice-locked": "", children: [
        "\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08",
        meta?.lockConflict ? "\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55" : "\u6309\u53EA\u8BFB\u65B9\u5F0F\u8FDE\u63A5",
        "\uFF09\uFF0C\u53EF\u4EE5\u67E5\u770B\u4F46\u4E0D\u80FD\u4FDD\u5B58\u4FEE\u6539\u3002"
      ] }) : null
    ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(import_jsx_runtime25.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
        TextArea3,
        {
          containerClassName: "nkb-editor__field",
          rows: 16,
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
      /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__foot", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:292:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("span", { className: "nkb-editor__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:293:13:span", children: "\u652F\u6301 Markdown / YAML Frontmatter\uFF1B\u4FDD\u5B58\u524D\u4F1A\u6821\u9A8C\u6587\u4EF6\u54C8\u5E0C\uFF0C\u5916\u90E8\u4FEE\u6539\u4F1A\u4EA7\u751F 409 \u51B2\u7A81\u800C\u4E0D\u4F1A\u8986\u76D6\u3002Ctrl/\u2318+S \u4FDD\u5B58\u3002" }),
        /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "nkb-editor__footactions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:294:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button3, { variant: "secondary", size: "sm", onClick: onDiscard, disabled: saving || busy || !editor.dirty, "data-nkb-discard": "", children: "\u653E\u5F03\u66F4\u6539" }),
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button3, { variant: "primary", size: "sm", onClick: onSave, disabled: saving || busy || !editor.dirty, "data-nkb-save": "", children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u6587\u6863" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
      Dialog2,
      {
        open: moveOpen,
        onClose: () => {
          if (!moving) setMoveOpen(false);
        },
        title: "\u79FB\u52A8\u6587\u6863",
        description: "\u79FB\u52A8\u524D\u4F1A\u518D\u6B21\u786E\u8BA4\uFF1B\u6587\u6863 ID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002",
        size: "md",
        footer: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)(import_jsx_runtime25.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(Button3, { variant: "secondary", onClick: () => setMoveOpen(false), disabled: moving, "data-nkb-move-cancel": "", children: "\u53D6\u6D88" }),
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
            Button3,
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
        children: /* @__PURE__ */ (0, import_jsx_runtime25.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-move-form": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:322:9:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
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
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
            Input3,
            {
              label: "\u6587\u4EF6\u540D",
              "aria-label": "\u79FB\u52A8\u540E\u7684\u6587\u4EF6\u540D",
              "data-nkb-move-name": "",
              value: moveName,
              onChange: (e) => setMoveName(e.target.value)
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime25.jsx)("p", { className: "nkb-hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/editor-pane.tsx:339:11:p", children: "\u79FB\u52A8\u524D\u4F1A\u518D\u6B21\u786E\u8BA4\uFF1B\u6587\u6863 ID \u4E0E\u5F15\u7528\u4FDD\u6301\u4E0D\u53D8\u3002" })
        ] })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime25.jsx)(
      ConfirmDialog2,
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

// src/client/knowledge/home-view.tsx
var import_dsh_client_ui_primitives17 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime26 = require("react/jsx-runtime");
function HomeView(props) {
  const { overviewModel, homeView, emptyLibrary, readOnly, offline, openAddMaterial, openSearchMaterial, openEntry, openHome, openSkills, homeDoc, openDoc, meta, busy, onCreateHome, projects, starredProjects, openProjectFromHome, expandSubdirs, expanding, switchTab, setNewDocDir, setTab, setMobileDetail, setShowNewDoc } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(import_jsx_runtime26.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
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
    homeView.showGuideNote ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("section", { className: "nkb-panel nkb-home-section", "data-nkb-home-guide": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:56:9:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-panel__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:57:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:58:13:h2", children: "\u603B\u63A7\u53F0\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-status nkb-status--ok", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:59:13:span", children: "\u6570\u636E\u6765\u81EA\u672C\u5730\u7D22\u5F15" })
      ] }),
      homeDoc ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-home-doc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:62:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-mono nkb-home-doc__path", title: homeDoc.rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:63:15:span", children: homeDoc.rel }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void openDoc(homeDoc.rel), "data-nkb-open-home-doc": "", children: "\u6253\u5F00\u603B\u63A7\u53F0\u8BF4\u660E" })
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-home-doc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:67:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:68:15:span", children: "\u8FD8\u6CA1\u6709\u603B\u63A7\u53F0\u8BF4\u660E" }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
          Button3,
          {
            variant: "primary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(import_dsh_client_ui_primitives17.IconPlusOutlineRegular, { size: 15 }),
            disabled: readOnly || busy,
            "data-nkb-create-home": "",
            onClick: () => {
              if (!readOnly) void onCreateHome();
            },
            children: "\u521B\u5EFA\u603B\u63A7\u53F0\u8BF4\u660E"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("p", { className: "nkb-panel__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:79:11:p", children: [
        "\u6700\u8FD1\u540C\u6B65\uFF1A",
        formatTime(meta.lastScanAt),
        " \xB7 ",
        meta.lastChangeAt ? `\u6700\u8FD1\u53D8\u66F4 ${formatTime(meta.lastChangeAt)}` : "\u6682\u65E0\u5916\u90E8\u53D8\u66F4",
        " \xB7 \u672C\u5730\u81EA\u52A8\u5237\u65B0\uFF08\u957F\u8F6E\u8BE2 + 2.5 \u79D2\u515C\u5E95\uFF09"
      ] })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("section", { className: "nkb-home-projects", "data-nkb-home-projects": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:85:7:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:86:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:87:11:h2", children: "\u9879\u76EE\u76EE\u6807\u4E0E\u6700\u65B0\u4EA4\u4ED8" }),
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => switchTab("projects"), "data-nkb-go-projects": "", children: "\u67E5\u770B\u5168\u90E8\u9879\u76EE \u203A" })
      ] }),
      projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: "nkb-panel", "data-nkb-home-projects-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:91:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
        EmptyState2,
        {
          compact: true,
          title: "\u8FD8\u6CA1\u6709\u9879\u76EE",
          hint: "\u521B\u5EFA\u9879\u76EE\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u9879\u76EE\u76EE\u6807\u4E0E\u6700\u65B0\u4EA4\u4ED8\u3002",
          action: /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => switchTab("projects"), "data-nkb-home-projects-empty-go": "", children: "\u524D\u5F80\u4E1A\u52A1\u9879\u76EE" })
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { "data-nkb-home-project-list": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:100:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-home-project-head", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:101:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:102:15:span", children: "\u9879\u76EE" }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:103:15:span", children: "\u5F53\u524D\u76EE\u6807" }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:104:15:span", children: "\u6700\u65B0\u4EA4\u4ED8" }),
          /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:105:15:span" })
        ] }),
        topProjects(projects, starredProjects, 5).map((p) => {
          const dState = deliveryStateOf(p);
          return /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(
            Pressable3,
            {
              className: "nkb-home-project-line",
              onClick: () => openProjectFromHome(p.id),
              "data-nkb-project-card": p.id,
              "data-nkb-home-open-project": p.id,
              "aria-label": `\u67E5\u770B\u9879\u76EE ${projectDisplayName(p)}`,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-home-project-line__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:118:19:span", children: projectDisplayName(p) }),
                /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-home-project-line__goal", "data-nkb-field": "goal", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:119:19:span", children: p.goal || "\u5F85\u8865\u5145" }),
                /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(
                  "span",
                  {
                    className: dState === "exists" ? "nkb-home-project-line__delivery" : dState === "missing" ? "nkb-home-project-line__delivery nkb-home-project-line__delivery--missing" : "nkb-home-project-line__delivery nkb-home-project-line__delivery--none",
                    "data-nkb-field": "delivery",
                    "data-nkb-delivery-state": dState,
                    "data-nkb-delivery-missing": dState === "missing" ? "" : void 0,
                    "data-nkb-delivery-none": dState === "none" ? "" : void 0,
                    "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:120:19:span",
                    children: deliveryLabelOf(p)
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-home-project-line__arrow", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:127:19:span", children: "\u203A" })
              ]
            },
            p.id
          );
        })
      ] })
    ] }),
    homeView.showBoards ? /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("section", { className: "nkb-home-boards", "data-nkb-home-boards": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:136:9:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)("div", { className: "nkb-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:137:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:138:13:h2", children: "11 \u5927\u77E5\u8BC6\u677F\u5757" }),
        !readOnly ? /* @__PURE__ */ (0, import_jsx_runtime26.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void expandSubdirs(), disabled: expanding || busy, "data-nkb-expand-templates": "", children: expanding ? "\u8865\u5145\u4E2D\u2026" : "\u8865\u5145\u4E8C\u7EA7\u76EE\u5F55\u6A21\u677F" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("div", { className: "nkb-board-grid", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:143:11:div", children: (meta.template ?? []).map((d) => /* @__PURE__ */ (0, import_jsx_runtime26.jsxs)(
        Pressable3,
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
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-board__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:151:17:span", children: d.name }),
            /* @__PURE__ */ (0, import_jsx_runtime26.jsx)("span", { className: "nkb-board__desc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/home-view.tsx:152:17:span", children: d.desc })
          ]
        },
        d.name
      )) })
    ] }) : null
  ] });
}

// src/client/knowledge/library-tree-view.tsx
var import_dsh_client_ui_primitives18 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime27 = require("react/jsx-runtime");
function LibraryTreeView(props) {
  const { categoryFilter, setCategoryFilter, query, setQuery, runSearch, showNewDoc, setShowNewDoc, readOnly, showNewFolder, setShowNewFolder, openNewFolderDialog, searching, includeArchive, setIncludeArchive, results, clearLibrarySearch, visibleResults, filteredTree, tree, editor, openDoc } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(import_jsx_runtime27.Fragment, { children: [
    categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "nkb-category-bar", "data-nkb-category-bar": categoryFilter, role: "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:36:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "nkb-category-bar__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:37:13:span", children: [
        "\u6B63\u5728\u67E5\u770B\u300C",
        knowledgeCategoryLabel(categoryFilter),
        "\u300D\uFF1A\u6309\u77E5\u8BC6\u5E93\u4E00\u7EA7\u76EE\u5F55\u5F52\u7C7B",
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "nkb-category-bar__hint", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:39:15:span", children: "\uFF0C\u672A\u5339\u914D\u6B64\u5206\u7C7B\u7684\u8D44\u6599\u4FDD\u7559\u5728\u5168\u90E8\u8D44\u6599" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category": "", children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("aside", { className: "nkb-panel nkb-library__side", "aria-label": "\u77E5\u8BC6\u5E93\u76EE\u5F55", "data-nkb-tree": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:46:11:aside", children: [
      /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "nkb-library__sidehead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:47:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          SearchField3,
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
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          IconButton3,
          {
            label: showNewDoc ? "\u5173\u95ED\u65B0\u5EFA\u6587\u6863" : "\u65B0\u5EFA\u6587\u6863",
            icon: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(import_dsh_client_ui_primitives18.IconPlusOutlineRegular, { size: 16 }),
            size: "sm",
            onClick: () => setShowNewDoc((v) => !v),
            disabled: readOnly,
            "aria-expanded": showNewDoc,
            "data-nkb-toggle-new-doc": ""
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          IconButton3,
          {
            label: showNewFolder ? "\u5173\u95ED\u65B0\u5EFA\u6587\u4EF6\u5939" : "\u65B0\u5EFA\u6587\u4EF6\u5939",
            icon: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(import_dsh_client_ui_primitives18.IconFolderOpenRegular, { size: 16 }),
            size: "sm",
            onClick: () => {
              if (showNewFolder) setShowNewFolder(false);
              else openNewFolderDialog();
            },
            disabled: readOnly,
            "aria-expanded": showNewFolder,
            title: readOnly ? "\u53EA\u8BFB\u77E5\u8BC6\u5E93\u4E0D\u80FD\u65B0\u5EFA\u6587\u4EF6\u5939" : "\u5728\u5F53\u524D\u77E5\u8BC6\u5E93\u5185\u65B0\u5EFA\u7A7A\u6587\u4EF6\u5939",
            "data-nkb-toggle-new-folder": ""
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "nkb-library__tools", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:81:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(import_dsh_client_ui_primitives18.IconSearchOutlineRegular, { size: 14 }),
            onClick: () => void runSearch(),
            disabled: searching || !query.trim(),
            "data-nkb-search-btn": "",
            children: searching ? "\u641C\u7D22\u4E2D\u2026" : "\u641C\u7D22"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "nkb-check", "data-nkb-search-include-archive": "", "data-nkb-include-archive": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:90:15:span", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          Checkbox3,
          {
            checked: includeArchive,
            onChange: (next) => {
              setIncludeArchive(next);
              if (query.trim() && results !== null) void runSearch(next);
            },
            label: "\u5305\u542B\u5F52\u6863"
          }
        ) }),
        results !== null ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => clearLibrarySearch(), "data-nkb-search-clear": "", children: "\u6E05\u9664" }) : null
      ] }),
      includeArchive ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("p", { className: "nkb-search__hint", "data-nkb-archive-hint": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:104:31:p", children: "\u5DF2\u663E\u5F0F\u5305\u542B\u300C10-\u5386\u53F2\u5F52\u6863\u300D\uFF1B\u65E5\u5E38\u68C0\u7D22\u9ED8\u8BA4\u4E0D\u547D\u4E2D\u5F52\u6863\u8D44\u6599\u3002" }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "nkb-library__tree", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:105:13:div", children: results !== null ? /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("div", { className: "nkb-search-results", "data-nkb-search-results": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:107:17:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "nkb-library__resultshead", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:108:19:div", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:109:21:span", children: [
          "\u641C\u7D22\u7ED3\u679C \xB7 ",
          (visibleResults ?? results).length,
          categoryFilter !== "all" ? `\uFF08\u5F53\u524D\u5206\u7C7B\uFF1A${knowledgeCategoryLabel(categoryFilter)}\uFF09` : "",
          includeArchive ? "\uFF08\u542B\u5386\u53F2\u5F52\u6863\uFF09" : ""
        ] }) }),
        (visibleResults ?? results).length === 0 ? categoryFilter !== "all" && results.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { "data-nkb-category-search-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:117:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
          EmptyState2,
          {
            compact: true,
            title: `\u300C${knowledgeCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u5185\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863`,
            hint: `\u5176\u4ED6\u5206\u7C7B\u6709 ${results.length} \u6761\u7ED3\u679C\u3002`,
            action: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-search-all-categories": "", children: "\u5728\u5168\u90E8\u8D44\u6599\u4E2D\u67E5\u770B" })
          }
        ) }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(EmptyState2, { compact: true, title: "\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863", hint: "\u6362\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u8C03\u6574\u300C\u5305\u542B\u5F52\u6863\u300D\u540E\u518D\u8BD5\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "nkb-results", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:129:21:div", children: (visibleResults ?? results).map((r) => /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)(Pressable3, { className: "nkb-result", onClick: () => void openDoc(r.rel), "data-nkb-search-result": r.rel, children: [
          /* @__PURE__ */ (0, import_jsx_runtime27.jsxs)("span", { className: "nkb-result__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:132:27:span", children: [
            r.title,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "nkb-result__rel", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:132:73:span", children: r.rel })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("span", { className: "nkb-result__excerpt", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:133:27:span", children: r.excerpt })
        ] }, r.rel)) })
      ] }) : filteredTree.length === 0 ? tree.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(EmptyState2, { compact: true, title: "\u77E5\u8BC6\u5E93\u4E3A\u7A7A", hint: "\u53EF\u65B0\u5EFA\u6587\u6863\u6216\u5230\u672C\u5730\u653E\u5165\u6587\u4EF6\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { "data-nkb-category-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:143:19:div", children: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
        EmptyState2,
        {
          compact: true,
          title: `\u300C${knowledgeCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u4E0B\u6682\u65E0\u8D44\u6599`,
          action: /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setCategoryFilter("all"), "data-nkb-clear-category-empty": "", children: "\u67E5\u770B\u5168\u90E8\u8D44\u6599" })
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime27.jsx)("div", { className: "nkb-tree", role: "tree", "aria-label": "\u76EE\u5F55\u6811", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-tree-view.tsx:152:17:div", children: filteredTree.map((node) => /* @__PURE__ */ (0, import_jsx_runtime27.jsx)(
        TreeBranch,
        {
          node,
          depth: 0,
          currentRel: editor?.rel ?? null,
          onOpenFile: (rel) => void openDoc(rel)
        },
        node.rel || node.name
      )) }) })
    ] })
  ] });
}

// src/client/knowledge/library-dialogs.tsx
var import_dsh_client_ui_primitives19 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime28 = require("react/jsx-runtime");
function NewDocDialog(props) {
  const { showNewDoc, readOnly, busy, setShowNewDoc, createDoc, newDocDir, setNewDocDir, newDocName, setNewDocName, newDocDirOptions } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
    Dialog2,
    {
      open: showNewDoc && !readOnly,
      onClose: () => {
        if (!busy) setShowNewDoc(false);
      },
      title: "\u65B0\u5EFA\u6587\u6863",
      description: "\u5728\u77E5\u8BC6\u5E93\u5185\u65B0\u5EFA\u4E00\u4EFD Markdown \u6587\u6863\uFF0C\u521B\u5EFA\u540E\u7ACB\u5373\u6253\u5F00\u3002",
      size: "md",
      footer: /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)(import_jsx_runtime28.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Button3, { variant: "secondary", onClick: () => setShowNewDoc(false), disabled: busy, "data-nkb-new-doc-cancel": "", children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
          Button3,
          {
            variant: "primary",
            onClick: () => void createDoc(),
            disabled: busy || !newDocName.trim(),
            loading: busy,
            icon: /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(import_dsh_client_ui_primitives19.IconPlusOutlineRegular, { size: 15 }),
            "data-nkb-new-doc-create": "",
            children: "\u521B\u5EFA\u5E76\u6253\u5F00"
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-new-doc": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-dialogs.tsx:42:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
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
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
          Input3,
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
  );
}
function NewFolderDialog(props) {
  const { showNewFolder, readOnly, busy, allDirs, setShowNewFolder, newFolderParent, setNewFolderParent, newFolderName, setNewFolderName, createFolder } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
    Dialog2,
    {
      open: showNewFolder && !readOnly,
      onClose: () => {
        if (!busy) setShowNewFolder(false);
      },
      title: "\u65B0\u5EFA\u6587\u4EF6\u5939",
      description: "\u5728\u5F53\u524D\u77E5\u8BC6\u5E93\u5185\u65B0\u5EFA\u4E00\u4E2A\u7A7A\u6587\u4EF6\u5939\uFF0C\u968F\u540E\u53EF\u5728\u300C\u65B0\u5EFA\u6587\u6863\u300D\u6216\u300C\u79FB\u52A8\u6587\u6863\u300D\u4E2D\u9009\u62E9\u5B83\u3002",
      size: "md",
      footer: /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)(import_jsx_runtime28.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(Button3, { variant: "secondary", onClick: () => setShowNewFolder(false), disabled: busy, "data-nkb-new-folder-cancel": "", children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
          Button3,
          {
            variant: "primary",
            onClick: () => void createFolder(),
            disabled: busy || !newFolderName.trim(),
            loading: busy,
            icon: /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(import_dsh_client_ui_primitives19.IconPlusOutlineRegular, { size: 15 }),
            "data-nkb-new-folder-create": "",
            children: "\u521B\u5EFA\u6587\u4EF6\u5939"
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime28.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-new-folder": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/library-dialogs.tsx:106:9:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
          Select,
          {
            variant: "field",
            label: "\u6240\u5728\u4F4D\u7F6E",
            ariaLabel: "\u65B0\u6587\u4EF6\u5939\u6240\u5728\u4F4D\u7F6E",
            value: newFolderParent,
            onChange: setNewFolderParent,
            options: buildDirOptions(allDirs, newFolderParent),
            triggerData: { "data-nkb-new-folder-parent": "" },
            disabled: busy
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime28.jsx)(
          Input3,
          {
            label: "\u6587\u4EF6\u5939\u540D\u79F0",
            placeholder: "\u6587\u4EF6\u5939\u540D\u79F0\uFF0C\u4F8B\u5982 \u4EBA\u8BBE\u6A21\u677F",
            "aria-label": "\u65B0\u6587\u4EF6\u5939\u540D\u79F0",
            "data-nkb-new-folder-name": "",
            value: newFolderName,
            onChange: (e) => setNewFolderName(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void createFolder();
              }
            },
            disabled: busy,
            autoComplete: "off",
            spellCheck: false
          }
        )
      ] })
    }
  );
}

// src/client/knowledge/projects-view.tsx
var import_dsh_client_ui_primitives20 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime29 = require("react/jsx-runtime");
function ProjectsView(props) {
  const { projects, allFiles, changeLog, readOnly, busy, error, setError, starredProjects, selectedProjectId, focusProjectId, projectCategoryFilter, setProjectCategoryFilter, projectQuery, setProjectQuery, projectSort, setProjectSort, projectReturnTab, closeProjectDetail, openProjectDetail, toggleProjectStar, openDoc, deliveryPick, setDeliveryPick, setDelivery, newProject, setNewProject, showNewProject, setShowNewProject, createProject, meta } = props;
  const categories = projectCategories(projects);
  const docNamesByProject = {};
  for (const p of projects) {
    docNamesByProject[String(p.id)] = allFiles.filter((f) => String(f.rel).startsWith(`${p.rel}/`)).map((f) => fileNameOfRel(f.rel));
  }
  const hallProjects = sortProjects(
    filterProjects(projects, projectCategoryFilter, projectQuery, docNamesByProject),
    starredProjects,
    projectSort
  );
  const detailProject = selectedProjectId ? projects.find((p) => p.id === selectedProjectId) ?? null : null;
  const fmtHistoryDate = (value) => {
    const text = String(value ?? "").trim();
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
    return match ? `${Number(match[2])}\u6708${Number(match[3])}\u65E5` : text;
  };
  const renderProjectDetail = (p) => {
    if (!p) {
      return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail", "data-nkb-project-detail": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:65:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pressable3, { className: "nkb-project-back", onClick: closeProjectDetail, "data-nkb-project-back": "", children: "\u2190 \u8FD4\u56DE\u9879\u76EE\u5927\u5385" }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(EmptyState2, { compact: true, title: "\u9879\u76EE\u5DF2\u4E0D\u5B58\u5728", hint: "\u8BE5\u9879\u76EE\u53EF\u80FD\u5DF2\u4ECE\u77E5\u8BC6\u5E93\u4E2D\u79FB\u9664\uFF0C\u8FD4\u56DE\u540E\u53EF\u5237\u65B0\u67E5\u770B\u3002 ", action: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Button3, { variant: "secondary", size: "sm", onClick: closeProjectDetail, "data-nkb-project-back-empty": "", children: "\u8FD4\u56DE\u9879\u76EE\u5927\u5385" }) })
      ] });
    }
    const sourceTab = projectReturnTab ?? "projects";
    const backLabel = sourceTab === "recent" ? "\u2190 \u8FD4\u56DE\u6700\u8FD1\u66F4\u65B0" : sourceTab === "home" ? "\u2190 \u8FD4\u56DE\u603B\u63A7\u53F0" : "\u2190 \u8FD4\u56DE\u9879\u76EE\u5927\u5385";
    const statusLabel = projectStatusLabel(p.status);
    const startedAt = p.startedAt || p.createdAt;
    const updatedAt = projectUpdatedAt(p);
    const explicitHistory = (Array.isArray(p.history) ? p.history : []).filter((h) => h && typeof h.text === "string" && h.text.trim()).map((h) => ({ date: fmtHistoryDate(h.date), text: String(h.text) }));
    const fallbackHistory = projectHistoryFromChanges(p, changeLog);
    const history = explicitHistory.length > 0 ? explicitHistory : fallbackHistory;
    const historyNote = explicitHistory.length === 0 && fallbackHistory.length > 0 ? "\u6839\u636E\u6587\u4EF6\u53D8\u66F4\u8BB0\u5F55\u6574\u7406" : "";
    const materials = allFiles.filter((f) => String(f.rel).startsWith(`${p.rel}/02-\u9879\u76EE\u8D44\u6599/`) && f.kind === "document");
    const projectDocs = allFiles.filter((f) => String(f.rel).startsWith(`${p.rel}/`));
    const picked = deliveryPick[p.id] ?? "";
    const drafts = Array.isArray(p.drafts) ? p.drafts : [];
    const doingText = String(p.doing || p.currentProgress || "").trim();
    const background = String(p.background || p.description || "").trim();
    const dState = deliveryStateOf(p);
    return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail", "data-nkb-project-detail": "", "data-nkb-project-id": p.id, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:90:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pressable3, { className: "nkb-project-back", onClick: closeProjectDetail, "data-nkb-project-back": "", children: backLabel }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:92:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h2", { className: "nkb-project-detail__name", tabIndex: -1, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:93:13:h2", children: projectDisplayName(p) }),
        statusLabel ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { className: "nkb-project-detail__status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:94:28:span", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-detail__dot", "aria-hidden": "true", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:94:73:span" }),
          statusLabel
        ] }) : null
      ] }),
      p.goal ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-project-detail__goal", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:96:21:p", children: p.goal }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail__meta", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:97:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:98:13:span", children: projectCategory(p) }),
        p.owner ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:99:24:span", children: [
          "\u8D1F\u8D23\u4EBA\u3000",
          p.owner
        ] }) : null,
        startedAt ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:100:26:span", children: [
          "\u542F\u52A8\u4E8E ",
          formatDayLabel(startedAt) || formatTime(startedAt)
        ] }) : null,
        updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:101:26:span", children: [
          formatRelativeDateTime(updatedAt),
          " \u66F4\u65B0"
        ] }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-focus", "data-nkb-project-progress": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:104:11:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:105:13:h3", children: "\u5F53\u524D\u8FDB\u5C55" }),
        p.completed || doingText || p.next ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("dl", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:107:15:dl", children: [
          p.completed ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(import_jsx_runtime29.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:108:34:dt", children: "\u5DF2\u5B8C\u6210" }),
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:108:46:dd", children: p.completed })
          ] }) : null,
          doingText ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(import_jsx_runtime29.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dt", { className: "is-doing", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:109:32:dt", children: "\u6B63\u5728\u505A" }),
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dd", { className: "is-doing", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:109:65:dd", children: doingText })
          ] }) : null,
          p.next ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(import_jsx_runtime29.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:110:29:dt", children: "\u4E0B\u4E00\u6B65" }),
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:110:41:dd", children: p.next })
          ] }) : null
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:113:15:p", children: "\u5C1A\u672A\u8BB0\u5F55\u8FDB\u5C55\uFF0C\u53EF\u5728\u9879\u76EE\u8BF4\u660E\u4E2D\u8865\u5145\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail__grid", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:117:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-history", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:118:13:section", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:119:15:h3", children: "\u9879\u76EE\u5386\u7A0B" }),
          historyNote ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-project-history__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:120:30:p", children: historyNote }) : null,
          history.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-project-history__list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:122:17:div", children: history.map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-history__row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:124:21:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("time", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:125:23:time", children: h.date }),
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:126:23:p", children: h.text })
          ] }, i)) }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:131:17:p", children: "\u6682\u65E0\u9879\u76EE\u5386\u7A0B\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-detail__side", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:134:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-delivery", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:135:15:section", children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:136:17:h3", children: "\u6700\u65B0\u4EA4\u4ED8" }),
            dState === "exists" ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pressable3, { className: "nkb-project-delivery__link", onClick: () => void openDoc(p.delivery.rel), "data-nkb-project-delivery": p.id, "data-nkb-open-delivery": p.delivery.rel, children: /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { className: "nkb-project-delivery__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:139:21:span", children: [
              deliveryLabelOf(p),
              " \u2197"
            ] }) }) : dState === "missing" ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-status nkb-status--warn", "data-nkb-delivery-missing": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:142:19:p", children: "\u539F\u4EA4\u4ED8\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-nkb-delivery-none": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:144:19:p", children: "\u5C1A\u672A\u6307\u5B9A\u4EA4\u4ED8\u6587\u4EF6" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-background", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:147:15:section", children: [
            /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:148:17:h3", children: "\u9879\u76EE\u80CC\u666F" }),
            background ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:149:31:p", children: background }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:149:53:p", children: "\u6682\u65E0\u80CC\u666F\u8BF4\u660E\u3002" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-materials", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:154:11:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:155:13:h3", children: "\u9879\u76EE\u8D44\u6599" }),
        materials.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-project-materials__list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:157:15:div", children: materials.map((f) => /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Pressable3, { className: "nkb-project-material", onClick: () => void openDoc(f.rel), "data-nkb-project-material": f.rel, children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-material__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:160:21:span", children: fileNameOfRel(f.rel) || String(f.rel).split("/").pop() }) }, f.rel)) }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:165:15:p", children: "\u6682\u65E0\u9879\u76EE\u8D44\u6599\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("section", { className: "nkb-project-manage", "data-nkb-project-manage": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:169:11:section", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:170:13:h3", children: "\u9879\u76EE\u7BA1\u7406" }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:171:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void openDoc(`${p.rel}/00-\u9879\u76EE\u8BF4\u660E/README.md`), "data-nkb-edit-project-doc": p.id, children: "\u7F16\u8F91\u9879\u76EE\u8BF4\u660E" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-delivery-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:174:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
            Select,
            {
              ariaLabel: `\u4E3A ${projectDisplayName(p)} \u9009\u62E9\u4EA4\u4ED8\u6587\u4EF6`,
              value: picked,
              onChange: (value) => setDeliveryPick({ ...deliveryPick, [p.id]: value }),
              options: projectDocs.map((d) => ({ value: String(d.rel), label: String(d.rel).slice(String(p.rel).length + 1) })),
              placeholder: projectDocs.length === 0 ? "\u9879\u76EE\u5185\u6682\u65E0\u53EF\u9009\u6587\u6863" : "\u9009\u62E9\u9879\u76EE\u5185\u6587\u4EF6\u2026",
              triggerData: { "data-nkb-delivery-select": p.id },
              disabled: readOnly || projectDocs.length === 0,
              size: "sm"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
            Button3,
            {
              variant: "secondary",
              size: "sm",
              disabled: busy || readOnly || !picked,
              onClick: () => void setDelivery(p.id, picked),
              "data-nkb-set-delivery": p.id,
              children: "\u8BBE\u4E3A\u6700\u65B0\u4EA4\u4ED8"
            }
          )
        ] }),
        drafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-drafts", "data-nkb-drafts": p.id, role: "note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:194:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-drafts__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:195:17:div", children: [
            "\u5F85\u5B9A\u8349\u7A3F ",
            drafts.length,
            " \u4E2A\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u81EA\u52A8\u66FF\u6362\u6700\u65B0\u4EA4\u4ED8\uFF09"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:196:17:div", children: drafts.slice(0, 10).map((d) => /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(Pressable3, { className: "wb-link nkb-draft-link", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
            d.name || String(d.rel).split("/").pop(),
            " \xB7 ",
            formatTime(d.updatedAt)
          ] }, d.rel)) })
        ] }) : null
      ] })
    ] });
  };
  const newProjectDialog = /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
    Dialog2,
    {
      open: showNewProject && !readOnly,
      onClose: () => {
        if (!busy) setShowNewProject(false);
      },
      title: "\u65B0\u5EFA\u9879\u76EE",
      description: "\u521B\u5EFA\u5728 04-\u4E1A\u52A1\u9879\u76EE \u4E0B\uFF0C\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u767B\u8BB0\u5230\u9879\u76EE\u7D22\u5F15\u3002",
      size: "lg",
      footer: /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(import_jsx_runtime29.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Button3, { variant: "secondary", onClick: () => setShowNewProject(false), disabled: busy, "data-nkb-project-cancel": "", children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Button3,
          {
            variant: "primary",
            onClick: () => void createProject(),
            disabled: busy || readOnly || !newProject.name.trim(),
            loading: busy,
            icon: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(import_dsh_client_ui_primitives20.IconPlusOutlineRegular, { size: 15 }),
            "data-nkb-project-create": "",
            children: "\u521B\u5EFA\u9879\u76EE\uFF088 \u4E2A\u5B50\u76EE\u5F55\uFF09"
          }
        )
      ] }),
      children: /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "wb-form wb-form--wide", "data-nkb-new-project": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:231:9:div", children: [
        error ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Banner2, { tone: "error", role: "alert", "data-nkb-project-error": "", children: error }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Input3,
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
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "wb-form-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:243:11:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
            Input3,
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
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
            Input3,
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
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Input3,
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
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Input3,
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
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("details", { className: "nkb-details", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:285:11:details", children: [
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:286:13:summary", children: "\u67E5\u770B 8 \u4E2A\u9879\u76EE\u5B50\u76EE\u5F55" }),
          /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("ul", { className: "nkb-plain-list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:287:13:ul", children: (meta.projectSubdirs ?? []).map((name2) => /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("li", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:288:66:li", children: name2 }, name2)) })
        ] })
      ] })
    }
  );
  if (selectedProjectId) {
    return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-projects-wrap", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:297:9:div", children: [
      renderProjectDetail(detailProject),
      newProjectDialog
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-projects-wrap", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:305:7:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-hall-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:306:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("h2", { className: "nkb-tab-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:307:11:h2", children: "\u9879\u76EE\u5927\u5385" }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { className: "nkb-project-count", "data-nkb-project-count": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:308:11:span", children: [
        hallProjects.length,
        " \u4E2A\u9879\u76EE"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-tools", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:310:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-project-filters", role: "group", "aria-label": "\u9879\u76EE\u5206\u7C7B\u7B5B\u9009", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:311:11:div", children: categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
        Pressable3,
        {
          className: `nkb-project-filter ${projectCategoryFilter === c ? "is-active" : ""}`.trim(),
          "aria-pressed": projectCategoryFilter === c,
          onClick: () => setProjectCategoryFilter(c),
          "data-nkb-project-category-filter": c,
          children: c
        },
        c
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-tools__right", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:322:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          SearchField3,
          {
            value: projectQuery,
            onChange: (value) => setProjectQuery(value),
            placeholder: "\u641C\u7D22\u9879\u76EE\u3001\u8FDB\u5C55\u6216\u4EA4\u4ED8\u7269",
            ariaLabel: "\u641C\u7D22\u9879\u76EE",
            size: "sm",
            inputData: { "data-nkb-project-search": "" }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Select,
          {
            ariaLabel: "\u9879\u76EE\u6392\u5E8F",
            value: projectSort,
            onChange: (value) => setProjectSort(value),
            options: [
              { value: "pinned", label: "\u5E38\u7528\u4F18\u5148" },
              { value: "recent", label: "\u6700\u8FD1\u66F4\u65B0" },
              { value: "name", label: "\u540D\u79F0\u6392\u5E8F" }
            ],
            triggerData: { "data-nkb-project-sort": "" },
            size: "sm"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Button3,
          {
            variant: "primary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(import_dsh_client_ui_primitives20.IconPlusOutlineRegular, { size: 15 }),
            onClick: () => {
              setError(null);
              setShowNewProject(true);
            },
            disabled: readOnly,
            "data-nkb-project-new": "",
            children: "\u65B0\u5EFA\u9879\u76EE"
          }
        )
      ] })
    ] }),
    projects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-panel", "data-nkb-projects-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:354:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(import_dsh_client_ui_primitives20.IconFolderOpenRegular, { size: 18 }),
        title: "\u8FD8\u6CA1\u6709\u4E1A\u52A1\u9879\u76EE",
        hint: "\u7528\u6A21\u677F\u521B\u5EFA\u7B2C\u4E00\u4E2A\u9879\u76EE\uFF0C\u4F1A\u81EA\u52A8\u751F\u6210 8 \u4E2A\u6807\u51C6\u5B50\u76EE\u5F55\u5E76\u767B\u8BB0\u9879\u76EE\u7D22\u5F15\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Button3, { variant: "primary", size: "sm", icon: /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(import_dsh_client_ui_primitives20.IconPlusOutlineRegular, { size: 15 }), onClick: () => {
          setError(null);
          setShowNewProject(true);
        }, disabled: readOnly, "data-nkb-projects-empty-create": "", children: "\u65B0\u5EFA\u9879\u76EE" })
      }
    ) }) : hallProjects.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("div", { className: "nkb-project-nomatch", "data-nkb-projects-nomatch": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:363:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:364:13:p", children: "\u6CA1\u6709\u5339\u914D\u7684\u9879\u76EE\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => {
        setProjectCategoryFilter("\u5168\u90E8");
        setProjectQuery("");
      }, "data-nkb-project-clear-filter": "", children: "\u67E5\u770B\u5168\u90E8" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("div", { className: "nkb-project-deck", "data-nkb-projects": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:368:11:div", children: hallProjects.map((p) => {
      const starred = starredProjects.includes(String(p.id));
      const updatedAt = projectUpdatedAt(p);
      return /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("article", { className: "nkb-project-unit", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:373:17:article", children: [
        /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)(
          Pressable3,
          {
            className: "nkb-project-hall-card",
            onClick: () => openProjectDetail(p.id, "projects", `[data-nkb-project-open="${p.id}"]`),
            "data-nkb-project-card": p.id,
            "data-nkb-project-id": p.id,
            "data-nkb-target": focusProjectId === p.id ? "true" : void 0,
            "data-nkb-project-open": p.id,
            "aria-label": `\u67E5\u770B\u9879\u76EE ${projectDisplayName(p)}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-hall-card__tag", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:383:21:span", children: projectCategory(p) }),
              /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("strong", { className: "nkb-project-hall-card__name", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:384:21:strong", children: projectDisplayName(p) }),
              /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-hall-card__goal", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:385:21:span", children: p.goal || "\u5F85\u8865\u5145" }),
              /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { className: "nkb-project-hall-card__now", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:386:21:span", children: [
                /* @__PURE__ */ (0, import_jsx_runtime29.jsxs)("span", { className: "nkb-project-hall-card__nowrow", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:387:23:span", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-hall-card__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:388:25:span", children: "\u5F53\u524D\u8FDB\u5C55" }),
                  updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("time", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:389:38:time", children: formatRelativeDateTime(updatedAt) }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime29.jsx)("span", { className: "nkb-project-hall-card__progress", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/projects-view.tsx:391:23:span", children: projectProgressText(p) || "\u5F85\u8865\u5145" })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime29.jsx)(
          Pressable3,
          {
            className: `nkb-project-star ${starred ? "is-starred" : ""}`.trim(),
            "aria-pressed": starred,
            "aria-label": starred ? `\u53D6\u6D88\u5E38\u7528 ${projectDisplayName(p)}` : `\u8BBE\u4E3A\u5E38\u7528 ${projectDisplayName(p)}`,
            onClick: () => toggleProjectStar(String(p.id)),
            "data-nkb-project-star": p.id,
            children: starred ? "\u2605" : "\u2606"
          }
        )
      ] }, p.id);
    }) }),
    newProjectDialog
  ] });
}

// src/client/knowledge/skills-view.tsx
var import_dsh_client_ui_primitives21 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime30 = require("react/jsx-runtime");
function SkillsView(props) {
  const { uiMode, skills, skillCategoryFilter, setSkillCategoryFilter, skillQuery, setSkillQuery, openDoc } = props;
  const categories = skillCategories(skills);
  const visibleSkills = filterSkills(skills, skillCategoryFilter, skillQuery);
  return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(import_jsx_runtime30.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:24:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:25:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:26:13:h2", children: "\u6280\u80FD\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "nkb-panel__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:27:13:p", children: "\u6309\u4F60\u60F3\u5B8C\u6210\u7684\u4EFB\u52A1\u627E\u6280\u80FD\u3002\u8FD9\u91CC\u5C55\u793A\u5DF2\u6536\u5F55\u7684\u80FD\u529B\uFF0C\u80FD\u5426\u76F4\u63A5\u4F7F\u7528\u53D6\u51B3\u4E8E\u5DE5\u4F5C\u53F0\u914D\u7F6E\u3002" })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-project-tools", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:30:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-project-filters", role: "group", "aria-label": "\u6280\u80FD\u5206\u7C7B\u7B5B\u9009", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:31:11:div", children: categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
        Pressable3,
        {
          className: `nkb-project-filter ${skillCategoryFilter === c ? "is-active" : ""}`.trim(),
          "aria-pressed": skillCategoryFilter === c,
          onClick: () => setSkillCategoryFilter(c),
          "data-nkb-skill-category-filter": c,
          children: c
        },
        c
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-project-tools__right", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:42:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
        SearchField3,
        {
          value: skillQuery,
          onChange: (value) => setSkillQuery(value),
          placeholder: "\u641C\u7D22\u4EFB\u52A1\u6216\u6280\u80FD\u540D\uFF0C\u5982\u300C\u6392\u7248\u300D",
          ariaLabel: "\u641C\u7D22\u6280\u80FD",
          size: "sm",
          inputData: { "data-nkb-skill-search": "" }
        }
      ) })
    ] }),
    skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-panel", "data-nkb-skills-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:54:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(
      EmptyState2,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(import_dsh_client_ui_primitives21.IconSkillOutlineRegular, { size: 18 }),
        title: "\u8FD8\u6CA1\u6709\u6536\u5F55 Skill",
        hint: "\u5728\u672C\u5730\u8FDB\u5165 08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/\uFF0C\u65B0\u5EFA\u4E00\u4E2A\u6280\u80FD\u76EE\u5F55\u5E76\u653E\u5165\u5E26 name\u3001description \u7684 SKILL.md\uFF0C\u6216\u76F4\u63A5\u590D\u5236\u6280\u80FD\u6587\u4EF6\u5939\u5230\u8FD9\u91CC\uFF1B\u63D2\u4EF6\u4F1A\u81EA\u52A8\u8BC6\u522B\u6574\u5305\u5185\u5BB9\u4E0E\u4FEE\u8BA2\u3002"
      }
    ) }) : visibleSkills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-project-nomatch", "data-nkb-skills-nomatch": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:62:11:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:63:13:p", children: "\u6CA1\u6709\u5339\u914D\u7684\u6280\u80FD\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => {
        setSkillCategoryFilter("\u5168\u90E8");
        setSkillQuery("");
      }, "data-nkb-skill-clear-filter": "", children: "\u6E05\u9664\u7B5B\u9009" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-skill-grid", "data-nkb-skills": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:67:11:div", children: visibleSkills.map((s, index) => {
      const valid = skillIsValid(s);
      const title = String(s.displayName || s.name || s.rel || "\u672A\u547D\u540D\u6280\u80FD");
      const category = String(s.category || "");
      return /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(
        "article",
        {
          className: "nkb-skill-card2",
          "data-nkb-skill": s.rel || s.name,
          "data-skill-status": valid ? "valid" : "invalid",
          "data-skill-valid": valid ? "true" : "false",
          "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:73:17:article",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-skill-card2__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:80:19:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("h3", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:81:21:h3", children: title }),
              category ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Chip2, { children: category }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "nkb-skill-card2__desc", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:84:19:p", children: s.description || "\uFF08\u7F3A\u5C11 description\uFF09" }),
            !valid ? uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { "data-skill-error": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:87:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Banner2, { tone: "error", role: "alert", children: [
              s.error || "SKILL.md \u683C\u5F0F\u65E0\u6548",
              s.updatedAt ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("span", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:90:42:span", children: [
                " \xB7 \u4FDD\u7559\u4E0A\u6B21\u6709\u6548\u8BB0\u5F55\uFF08",
                formatTime(s.updatedAt),
                "\uFF09"
              ] }) : null
            ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "nkb-skill-card2__invalid", "data-skill-error": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:94:23:p", children: "\u8BF4\u660E\u6587\u4EF6\u4E0D\u5B8C\u6574\uFF0C\u6682\u4E0D\u53EF\u7528" }) : null,
            s.input ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "nkb-skill-card2__io", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:97:30:p", children: [
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:97:65:span", children: "\u4F60\u63D0\u4F9B" }),
              String(s.input)
            ] }) : null,
            s.output ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "nkb-skill-card2__io", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:98:31:p", children: [
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:98:66:span", children: "\u4F60\u5F97\u5230" }),
              String(s.output)
            ] }) : null,
            uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("dl", { className: "nkb-fields nkb-fields--skills", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:100:21:dl", children: [
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:101:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:101:50:dt", children: "\u6765\u6E90" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { "data-skill-source": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:101:61:dd", children: skillSourceText(s) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:102:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:102:50:dt", children: "\u58F0\u660E\u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { "data-skill-version": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:102:63:dd", children: s.version || `\u672C\u5730\u4FEE\u8BA2 r${s.revision ?? 0}` })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:103:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:103:50:dt", children: "\u672C\u5730\u4FEE\u8BA2" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("dd", { "data-skill-revision": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:103:63:dd", children: [
                  "r",
                  s.revision ?? 0
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:104:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:104:50:dt", children: "\u6574\u5305 Hash" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { className: "nkb-mono", title: skillHash(s), "data-skill-hash": skillHash(s), "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:104:66:dd", children: skillHash(s) ? shortHash(skillHash(s)) : "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:105:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:105:50:dt", children: "\u6700\u8FD1\u53D8\u66F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:105:63:dd", children: formatTime(s.updatedAt || s.detectedAt) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:106:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:106:50:dt", children: "\u5305\u5185\u6587\u4EF6" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:106:63:dd", children: Array.isArray(s.files) && s.files.length > 0 ? `${s.files.length} \u4E2A\uFF1A${s.files.join("\u3001")}` : "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-field", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:107:23:div", children: [
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:107:50:dt", children: "DSH \u751F\u6548\u7248\u672C" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("dd", { "data-skill-host-effective": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:107:67:dd", children: !s.hostEffective || s.hostEffective.status === "unknown" ? "\u672A\u77E5\uFF08\u63D2\u4EF6\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\uFF09" : `${s.hostEffective.status}${s.hostEffective.version ? ` \xB7 ${s.hostEffective.version}` : ""}` })
              ] })
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("details", { className: "nkb-skill-card2__example", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:110:19:details", children: [
              /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("summary", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:111:21:summary", children: "\u770B\u4F7F\u7528\u793A\u4F8B" }),
              /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("div", { className: "nkb-skill-card2__example-body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:112:21:div", children: [
                s.example ? /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:113:36:p", children: [
                  "\u201C",
                  String(s.example),
                  "\u201D"
                ] }) : /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:113:67:p", children: "\u6682\u65E0\u4F7F\u7528\u793A\u4F8B\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:114:23:p", children: [
                  "\u539F\u6280\u80FD\u540D\u3000",
                  s.name || title
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:115:23:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void openDoc(`${s.rel}/SKILL.md`), "data-nkb-open-skill": s.rel, children: "\u67E5\u770B SKILL.md" }) })
              ] })
            ] })
          ]
        },
        s.rel || s.name || index
      );
    }) }),
    /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("div", { "data-nkb-skills-notice": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:125:9:div", children: /* @__PURE__ */ (0, import_jsx_runtime30.jsxs)(Banner2, { tone: "info", children: [
      "\u653E\u5728 ",
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("span", { className: "nkb-mono", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:127:16:span", children: "08-AI\u5DE5\u5177\u4E0E\u5DE5\u4F5C\u6D41/01-Skills\u6280\u80FD\u5E93/<\u6280\u80FD\u540D>/SKILL.md" }),
      " \u7684\u6280\u80FD\u4F1A\u88AB\u6536\u5F55\u4E0E\u7248\u672C\u8FFD\u8E2A\uFF1B\u8FD9\u91CC",
      /* @__PURE__ */ (0, import_jsx_runtime30.jsx)("strong", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/skills-view.tsx:127:109:strong", children: "\u7EDD\u4E0D\u6267\u884C\u811A\u672C\u3001\u4E0D\u8054\u7F51\u3001\u4E0D\u5B89\u88C5\u3001\u4E0D\u542F\u7528\u3001\u4E0D\u6CE8\u5165\u6307\u4EE4" }),
      "\uFF0C\u6536\u5F55\u4E0D\u4EE3\u8868\u53EF\u76F4\u63A5\u8FD0\u884C\u3002"
    ] }) })
  ] });
}

// src/client/knowledge/recent-view.tsx
var import_dsh_client_ui_primitives22 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime31 = require("react/jsx-runtime");
function RecentView(props) {
  const { projects, skills, meta, error, syncError, readOnly, busy, changeLog, changeLogReset, lastRefreshOkAt, recentKindFilter, setRecentKindFilter, recentQuery, setRecentQuery, syncDetailsOpen, setSyncDetailsOpen, allFileRels, syncNow, openDoc, switchTab, openProjectDetail } = props;
  const pendingDrafts = pendingDraftsByProject(projects);
  const invalidSkills = invalidSkillsOf(skills);
  const failedReason = error || syncError || meta.lastScanError || null;
  const lastSuccess = meta.lastScanAt || lastRefreshOkAt;
  const days = filterRecentDays(groupRecentChanges(changeLog, projects, skills), recentKindFilter, recentQuery);
  const kindLabelOf = (kind) => kind === "project" ? "\u9879\u76EE" : kind === "skill" ? "\u6280\u80FD" : "\u8D44\u6599";
  const clickableOf = (item) => {
    if (item.type === "added" || item.type === "updated") {
      return allFileRels.has(item.rel) ? item.rel : null;
    }
    if (item.type === "skill-updated") {
      const main = `${item.rel}/SKILL.md`;
      return allFileRels.has(main) ? main : null;
    }
    return null;
  };
  return /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)(import_jsx_runtime31.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-section-head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:52:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:53:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:54:13:h2", children: "\u6700\u8FD1\u66F4\u65B0" }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("p", { className: "nkb-panel__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:55:13:p", children: "\u540C\u4E00\u5929\u3001\u540C\u4E00\u9879\u76EE\u7684\u6587\u4EF6\u53D8\u5316\u5408\u5E76\u5C55\u793A\uFF0C\u70B9\u51FB\u5C55\u5F00\u660E\u7EC6\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
        Button3,
        {
          variant: "secondary",
          size: "sm",
          onClick: () => setSyncDetailsOpen((v) => !v),
          "aria-expanded": syncDetailsOpen,
          "data-nkb-sync-details": "",
          children: "\u540C\u6B65\u8BE6\u60C5"
        }
      )
    ] }),
    syncDetailsOpen ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("section", { className: "nkb-panel nkb-sync-details", "data-nkb-sync-details-panel": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:66:11:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-grid", "data-nkb-sync-status": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:67:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:68:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-sync-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:68:46:span", children: "\u4E0A\u6B21\u540C\u6B65" }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-nkb-last-scan": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:68:90:div", children: lastSuccess ? formatFullTime(lastSuccess) : "\u5C1A\u65E0\u6210\u529F\u8BB0\u5F55" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:69:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-sync-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:69:46:span", children: "\u6700\u8FD1\u53D8\u66F4" }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:69:90:div", children: meta.lastChangeAt ? formatFullTime(meta.lastChangeAt) : "\u6682\u65E0" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:70:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-sync-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:70:46:span", children: "\u81EA\u52A8\u66F4\u65B0" }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:70:90:div", children: meta.missingRoot ? "\u6839\u76EE\u5F55\u79BB\u7EBF\uFF08\u4FDD\u7559\u672C\u5730\u89C6\u56FE\uFF09" : meta.watcher === "fs.watch" ? "\u6587\u4EF6\u76D1\u542C\u4E2D" : meta.watcher === "poll" ? "\u4F4E\u9891\u8F6E\u8BE2\u4E2D" : "\u5DF2\u505C\u6B62" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:71:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-sync-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:71:46:span", children: "\u5F85\u786E\u8BA4" }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-nkb-pending": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:71:89:div", children: pendingDrafts.length + invalidSkills.length > 0 ? `\u65B0\u6587\u4EF6\u5019\u9009 ${pendingDrafts.length} \u9879 \xB7 \u65E0\u6548\u6280\u80FD ${invalidSkills.length} \u9879` : "\u65E0" })
        ] }),
        readOnly ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-sync-item", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:72:27:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-sync-label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:72:58:span", children: "\u8FDE\u63A5\u65B9\u5F0F" }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:72:102:div", children: "\u53EA\u8BFB\u6A21\u5F0F" })
        ] }) : null
      ] }),
      failedReason ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)(Banner2, { tone: "error", role: "alert", "data-nkb-sync-error": "", children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("strong", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:74:86:strong", children: "\u5931\u8D25\u539F\u56E0\uFF1A" }),
        failedReason
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:75:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
        Button3,
        {
          variant: "secondary",
          size: "sm",
          icon: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(import_dsh_client_ui_primitives22.IconRefreshOutlineRegular, { size: 15 }),
          onClick: () => void syncNow(),
          disabled: busy,
          "data-nkb-check-now": "",
          "aria-label": "\u7ACB\u5373\u68C0\u67E5\u77E5\u8BC6\u5E93\u66F4\u65B0",
          children: busy ? "\u68C0\u67E5\u4E2D\u2026" : failedReason ? "\u91CD\u8BD5\u68C0\u67E5" : "\u7ACB\u5373\u68C0\u67E5\u66F4\u65B0"
        }
      ) }),
      pendingDrafts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-drafts", "data-nkb-pending-drafts": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:87:15:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "nkb-drafts__title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:88:17:div", children: "\u5F85\u786E\u8BA4\u7684\u65B0\u6587\u4EF6\uFF08\u4EC5\u63D0\u793A\uFF0C\u4E0D\u9876\u66FF\u6B63\u5F0F\u4EA4\u4ED8\uFF09" }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "nkb-row", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:89:17:div", children: pendingDrafts.map((d) => /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)(Pressable3, { className: "wb-link nkb-draft-link", onClick: () => void openDoc(d.rel), "data-nkb-draft": d.rel, title: d.rel, children: [
          d.projectName,
          " \xB7 ",
          d.name || String(d.rel).split("/").pop(),
          " \xB7 ",
          formatTime(d.updatedAt)
        ] }, `${d.projectId}:${d.rel}`)) })
      ] }) : null,
      invalidSkills.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)(
        Banner2,
        {
          tone: "warn",
          role: "status",
          "data-nkb-invalid-skills": "",
          action: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => switchTab("skills"), "data-nkb-goto-skills": "", children: "\u67E5\u770B\u6280\u80FD\u5E93" }),
          children: [
            "\u5F85\u4FEE\u590D\u7684\u6280\u80FD\u8BF4\u660E\uFF1A",
            invalidSkills.map((s) => s.name).join("\u3001")
          ]
        }
      ) : null
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-project-tools", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:110:9:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "nkb-project-filters", role: "group", "aria-label": "\u66F4\u65B0\u7C7B\u578B\u7B5B\u9009", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:111:11:div", children: [["all", "\u5168\u90E8"], ["project", "\u9879\u76EE"], ["material", "\u8D44\u6599"], ["skill", "\u6280\u80FD"]].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
        Pressable3,
        {
          className: `nkb-project-filter ${recentKindFilter === value ? "is-active" : ""}`.trim(),
          "aria-pressed": recentKindFilter === value,
          onClick: () => setRecentKindFilter(value),
          "data-nkb-recent-filter": value,
          children: label
        },
        value
      )) }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { className: "nkb-project-tools__right", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:122:11:div", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
        SearchField3,
        {
          value: recentQuery,
          onChange: (value) => setRecentQuery(value),
          placeholder: "\u641C\u7D22\u9879\u76EE\u3001\u6280\u80FD\u6216\u6587\u4EF6\u540D",
          ariaLabel: "\u641C\u7D22\u6700\u8FD1\u66F4\u65B0",
          size: "sm",
          inputData: { "data-nkb-recent-search": "" }
        }
      ) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("section", { "data-nkb-recent": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:133:9:section", children: changeLog.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("div", { "data-nkb-changes-empty": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:135:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
      EmptyState2,
      {
        compact: true,
        title: "\u6682\u65E0\u53D8\u66F4\u8BB0\u5F55",
        hint: changeLogReset ? "\u66F4\u65E9\u7684\u53D8\u66F4\u8BB0\u5F55\u5DF2\u8D85\u51FA\u4FDD\u7559\u8303\u56F4\uFF0C\u5F53\u524D\u6CA1\u6709\u53EF\u8BFB\u53D6\u7684\u8BB0\u5F55\u3002" : "\u5728\u672C\u5730\u4FEE\u6539\u6587\u4EF6\u540E\u4F1A\u81EA\u52A8\u51FA\u73B0\u5728\u8FD9\u91CC\u3002"
      }
    ) }) : days.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-project-nomatch", "data-nkb-recent-nomatch": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:143:13:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("p", { className: "nkb-muted", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:144:15:p", children: "\u6CA1\u6709\u5339\u914D\u7684\u66F4\u65B0\u8BB0\u5F55\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => {
        setRecentKindFilter("all");
        setRecentQuery("");
      }, "data-nkb-recent-clear-filter": "", children: "\u6E05\u9664\u7B5B\u9009" })
    ] }) : days.map((day) => /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-recent-day", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:149:15:div", children: [
      /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("h3", { className: "nkb-recent-day__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:150:17:h3", children: day.label }),
      day.groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("details", { className: "nkb-recent-group", "data-nkb-recent-group": group.kind, "data-nkb-change-group": group.title, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:152:19:details", children: [
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("summary", { className: "nkb-recent-group__summary", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:153:21:summary", children: [
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("time", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:154:23:time", children: formatClockTime(group.at) }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Chip2, { children: kindLabelOf(group.kind) }),
          /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("span", { className: "nkb-recent-group__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:156:23:span", children: [
            /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("strong", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:157:25:strong", children: group.title }),
            group.summary ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("small", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:158:42:small", children: group.summary }) : null
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-recent-group__items", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:161:21:div", children: [
          group.items.map((item, i) => {
            const clickable = clickableOf(item);
            return /* @__PURE__ */ (0, import_jsx_runtime31.jsxs)("div", { className: "nkb-recent-item", "data-nkb-change": item.rel, "data-change-type": item.type, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:165:27:div", children: [
              /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Chip2, { children: item.label }),
              clickable ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(Pressable3, { className: "wb-link nkb-change__rel", onClick: () => void openDoc(clickable), children: item.name || item.rel }) : /* @__PURE__ */ (0, import_jsx_runtime31.jsx)("span", { className: "nkb-change__rel", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/recent-view.tsx:170:31:span", children: item.name || item.rel })
            ] }, `${item.revision ?? ""}|${item.type}|${item.rel}|${i}`);
          }),
          group.kind === "project" && group.projectId ? /* @__PURE__ */ (0, import_jsx_runtime31.jsx)(
            Pressable3,
            {
              className: "nkb-recent-group__project",
              onClick: () => openProjectDetail(group.projectId, "recent", `[data-nkb-recent-view-project="${group.projectId}"]`),
              "data-nkb-recent-view-project": group.projectId,
              children: "\u67E5\u770B\u9879\u76EE \u203A"
            }
          ) : null
        ] })
      ] }, group.key))
    ] }, day.key)) })
  ] });
}

// src/client/knowledge/settings-view.tsx
var import_dsh_client_ui_primitives23 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime32 = require("react/jsx-runtime");
function KnowledgeSettingsView(props) {
  const { uiMode, setUiMode, meta, readOnly, reconfigureAllowed, openLibraryFromSettings, startReconfigureFromSettings, closeSettings, syncNow, busy, switchTab } = props;
  const connection = knowledgeConnectionState(meta);
  const permission = knowledgePermissionState(meta);
  const rootSourceRaw = typeof meta?.rootSource === "string" ? meta.rootSource : "";
  const developerStatus = knowledgeHeaderStatus(meta || {}, "developer");
  const developerTone = developerStatus.tone === "ok" ? "nkb-status--ok" : "nkb-status--warn";
  const lastScanText = meta?.lastScanAt ? formatFullTime(meta.lastScanAt) : "\u5C1A\u65E0\u626B\u63CF\u8BB0\u5F55";
  const lastChangeText = meta?.lastChangeAt ? formatFullTime(meta.lastChangeAt) : "\u6682\u65E0\u53D8\u66F4";
  const revisionText = typeof meta?.revision === "number" ? `r${meta.revision}` : "\u2014";
  const libraryId = meta?.libraryId ? String(meta.libraryId) : "\u2014";
  return /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings", "data-nkb-settings": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:36:7:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
      UiModeSwitch,
      {
        mode: uiMode,
        onChange: setUiMode,
        pluginLabel: "\u77E5\u8BC6\u5E93",
        idPrefix: "nkb"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("section", { className: "nkb-panel nkb-settings__card", "data-nkb-settings-section": "connection", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:44:9:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:45:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:46:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:47:15:h2", children: "\u77E5\u8BC6\u5E93\u8BBE\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "nkb-panel__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:48:15:p", children: "\u67E5\u770B\u5F53\u524D\u8FDE\u63A5\u4E0E\u4F4D\u7F6E\uFF0C\u6216\u5207\u6362\u5230\u4E00\u4E2A\u65B0\u7684\u77E5\u8BC6\u5E93\u76EE\u5F55\u3002" })
        ] }),
        readOnly ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(Chip2, { tone: "warn", children: "\u53EA\u8BFB\u6A21\u5F0F" }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("dl", { className: "nkb-settings__facts", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:52:11:dl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "status", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:53:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:54:15:dt", children: "\u8FDE\u63A5\u72B6\u6001" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:55:15:dd", children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
            "span",
            {
              className: `nkb-status ${connection.tone === "ok" ? "nkb-status--ok" : "nkb-status--warn"}`,
              "data-nkb-settings-status": connection.tone,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:56:17:span",
              children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("span", { className: "nkb-status__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:60:19:span", children: connection.label })
            }
          ) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "root", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:64:13:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:65:15:dt", children: "\u5F53\u524D\u77E5\u8BC6\u5E93\u4F4D\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:66:15:dd", children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
            "span",
            {
              className: `nkb-mono nkb-settings__path ${connection.rootText === "\u672A\u8FDE\u63A5" ? "is-empty" : ""}`.trim(),
              "data-nkb-settings-root": "",
              title: connection.rootText,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:67:17:span",
              children: connection.rootText
            }
          ) })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:75:11:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
          Button3,
          {
            variant: "primary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(import_dsh_client_ui_primitives23.IconFolderOpenRegular, { size: 15 }),
            onClick: openLibraryFromSettings,
            "data-nkb-settings-open-library": "",
            children: "\u6253\u5F00\u8D44\u6599\u5E93"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            onClick: startReconfigureFromSettings,
            disabled: !reconfigureAllowed,
            "data-nkb-reconfigure": "",
            ...!reconfigureAllowed ? { "data-nkb-reconfigure-locked": "" } : {},
            children: "\u66F4\u6362\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u2026"
          }
        ),
        uiMode === "user" ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(Button3, { variant: "secondary", size: "sm", onClick: closeSettings, "data-nkb-settings-return": "", children: "\u8FD4\u56DE\u77E5\u8BC6\u5E93" }) : null
      ] }),
      !reconfigureAllowed ? /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "nkb-panel__note", "data-nkb-reconfigure-hint": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:96:13:p", children: readOnly ? "\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u66F4\u6539\u4F4D\u7F6E\u3002" : "\u5F53\u524D\u4F4D\u7F6E\u7531\u5DE5\u4F5C\u53F0\u542F\u52A8\u914D\u7F6E\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4E0D\u80FD\u5728\u9762\u677F\u5185\u4FEE\u6539\u3002" }) : null
    ] }),
    uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("section", { className: "nkb-panel nkb-settings__card", "data-nkb-settings-section": "developer", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:105:11:section", children: [
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:106:13:div", children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:107:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("h2", { className: "wb-section-title", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:108:17:h2", children: "\u6570\u636E\u6839\u4E0E\u540C\u6B65" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("p", { className: "nkb-panel__note", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:109:17:p", children: "\u5F00\u53D1\u8005\u4FE1\u606F\uFF1A\u5E73\u53F0\u67E5\u770B\u5668\u3001\u540C\u6B65\u65B9\u5F0F\u3001\u626B\u63CF\u65F6\u95F4\u3001\u4FEE\u8BA2\u4E0E\u8D44\u6599\u5E93\u4F4D\u7F6E\u6765\u6E90\u3002" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
          Button3,
          {
            variant: "secondary",
            size: "sm",
            icon: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(import_dsh_client_ui_primitives23.IconRefreshOutlineRegular, { size: 15 }),
            onClick: () => void syncNow(),
            disabled: busy,
            "aria-label": "\u7ACB\u5373\u540C\u6B65\u77E5\u8BC6\u5E93",
            "data-nkb-sync": "",
            "data-nkb-settings-sync": "",
            children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("span", { className: "nkb-sync-btn__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:121:17:span", children: busy ? "\u540C\u6B65\u4E2D\u2026" : "\u7ACB\u5373\u540C\u6B65" })
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("dl", { className: "nkb-settings__facts nkb-settings__facts--two", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:124:13:dl", children: [
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "viewer", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:125:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:126:17:dt", children: "\u5E73\u53F0\u67E5\u770B\u5668" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-nkb-settings-viewer": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:127:17:dd", children: "\u5DE5\u4F5C\u53F0 Web \u9762\u677F" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "watcher", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:129:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:130:17:dt", children: "\u540C\u6B65\u65B9\u5F0F" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:131:17:dd", children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
            "span",
            {
              className: `nkb-status ${developerTone}`.trim(),
              "data-nkb-settings-watcher": "",
              "data-nkb-watcher": developerStatus.watcher,
              "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:132:19:span",
              children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("span", { className: "nkb-status__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:137:21:span", children: developerStatus.label })
            }
          ) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "last-scan", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:141:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:142:17:dt", children: "\u6700\u8FD1\u626B\u63CF" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-nkb-settings-last-scan": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:143:17:dd", children: lastScanText })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "last-change", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:145:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:146:17:dt", children: "\u6700\u8FD1\u53D8\u66F4" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-nkb-settings-last-change": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:147:17:dd", children: lastChangeText })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "revision", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:149:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:150:17:dt", children: "\u5F53\u524D\u4FEE\u8BA2" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { className: "nkb-mono", "data-nkb-settings-revision": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:151:17:dd", children: revisionText })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "library", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:153:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:154:17:dt", children: "\u8D44\u6599\u5E93 ID" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { className: "nkb-mono", "data-nkb-settings-library": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:155:17:dd", children: libraryId })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "root-source", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:157:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:158:17:dt", children: "\u4F4D\u7F6E\u6765\u6E90\uFF08rootSource\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-nkb-settings-root-source": rootSourceRaw || "unknown", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:159:17:dd", children: knowledgeRootSourceLabel(rootSourceRaw) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)("div", { className: "nkb-settings__fact", "data-nkb-settings-field": "permission", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:161:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dt", { "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:162:17:dt", children: "\u53EA\u8BFB\u4E0E\u9501\u5B9A" }),
          /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("dd", { "data-nkb-settings-permission": permission.key, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:163:17:dd", children: permission.label })
        ] })
      ] }),
      meta?.lockConflict ? /* @__PURE__ */ (0, import_jsx_runtime32.jsxs)(Banner2, { tone: "warn", role: "status", "data-nkb-settings-lock": "", children: [
        "\u53E6\u4E00\u4E2A\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55",
        meta.lockConflict.pid ? `\uFF08PID ${meta.lockConflict.pid}\uFF09` : "",
        "\uFF0C\u5F53\u524D\u4EE5\u53EA\u8BFB\u65B9\u5F0F\u8FDE\u63A5\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime32.jsx)("div", { className: "nkb-settings__actions", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/settings-view.tsx:171:13:div", children: /* @__PURE__ */ (0, import_jsx_runtime32.jsx)(
        Button3,
        {
          variant: "secondary",
          size: "sm",
          onClick: () => switchTab("recent"),
          "data-nkb-settings-open-recent": "",
          children: "\u67E5\u770B\u6700\u8FD1\u66F4\u65B0\u4E0E\u53D8\u66F4\u8BB0\u5F55"
        }
      ) })
    ] }) : null
  ] });
}

// src/client/knowledge/panel-chrome.tsx
var import_dsh_client_ui_primitives24 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime33 = require("react/jsx-runtime");
function KnowledgePanelHeader(props) {
  const { uiMode, meta, readOnly, offline, busy, showSettings, showTabs, showActions, headerTabs, tab, syncNow, openSettings, openNewProject, openAddMaterial, onTabChange, onBack } = props;
  const headerStatus = knowledgeHeaderStatus(meta || {}, uiMode);
  const headerStatusTone = headerStatus.tone === "ok" ? "nkb-status--ok" : "nkb-status--warn";
  const headerStatusLabel = readOnly ? "\u53EA\u8BFB" : headerStatus.label;
  const headerActions = showActions ? /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(import_jsx_runtime33.Fragment, { children: [
    uiMode === "developer" ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
      Button3,
      {
        variant: "secondary",
        className: "nkb-sync",
        icon: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(import_dsh_client_ui_primitives24.IconRefreshOutlineRegular, { size: 15 }),
        onClick: () => void syncNow(),
        disabled: busy,
        "aria-label": "\u7ACB\u5373\u540C\u6B65\u77E5\u8BC6\u5E93",
        "data-nkb-sync": "",
        children: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("span", { className: "nkb-sync-btn__label", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-chrome.tsx:44:11:span", children: busy ? "\u540C\u6B65\u4E2D\u2026" : "\u7ACB\u5373\u540C\u6B65" })
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
      MenuButton2,
      {
        variant: "secondary",
        size: "sm",
        tooltip: "\u77E5\u8BC6\u5E93\u72B6\u6001\u4E0E\u64CD\u4F5C",
        triggerData: { "data-nkb-status-menu": "", "data-nkb-watcher": headerStatus.watcher },
        menuData: { "data-nkb-status-menu-panel": "" },
        label: /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("span", { className: `nkb-status nkb-status--header ${headerStatusTone}`.trim(), "data-nkb-watcher": headerStatus.watcher, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-chrome.tsx:54:11:span", children: [
          /* @__PURE__ */ (0, import_jsx_runtime33.jsx)("span", { className: "nkb-status__text", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-chrome.tsx:55:13:span", children: headerStatusLabel }),
          /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(import_dsh_client_ui_primitives24.IconChevronDownOutlineRegular, { size: 13 })
        ] }),
        items: [
          {
            key: "settings",
            label: "\u77E5\u8BC6\u5E93\u8BBE\u7F6E",
            icon: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(import_dsh_client_ui_primitives24.IconSettingsOutlineRegular, { size: 15 }),
            data: { "data-nkb-open-settings": "" },
            onSelect: () => openSettings()
          },
          {
            key: "new-project",
            label: "\u65B0\u5EFA\u9879\u76EE",
            icon: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(import_dsh_client_ui_primitives24.IconPlusOutlineRegular, { size: 15 }),
            disabled: readOnly,
            data: { "data-nkb-project-new-menu": "" },
            onSelect: () => openNewProject()
          },
          {
            key: "add-material",
            label: "\u6DFB\u52A0\u8D44\u6599",
            icon: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(import_dsh_client_ui_primitives24.IconPlusOutlineRegular, { size: 15 }),
            disabled: readOnly || offline,
            data: { "data-nkb-action": "add-material" },
            onSelect: () => openAddMaterial()
          }
        ]
      }
    )
  ] }) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
    PageHeader2,
    {
      title: "\u77E5\u8BC6\u5E93",
      back: showSettings ? { label: "\u8FD4\u56DE\u77E5\u8BC6\u5E93", onClick: onBack, data: { "data-nkb-settings-back": "" } } : void 0,
      tabs: showTabs ? headerTabs : void 0,
      activeTab: tab,
      onTabChange: (next) => onTabChange(next),
      tabsLabel: "\u77E5\u8BC6\u5E93\u5BFC\u822A",
      actions: showSettings ? void 0 : headerActions
    }
  );
}
function KnowledgeBanners(props) {
  const { loadError, offline, meta, readOnly, scanError, error, showNewProject, notice, splitNotice, reloadAll, setError, setSplitNotice } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)("div", { className: "nkb-banners", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/panel-chrome.tsx:119:5:div", children: [
    loadError ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
      Banner2,
      {
        tone: "error",
        role: "alert",
        "data-nkb-banner": "load-error",
        action: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => void reloadAll("retry"), "data-nkb-retry": "", children: "\u91CD\u8BD5" }),
        children: loadError
      }
    ) : null,
    offline ? /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(Banner2, { tone: "warn", role: "status", "data-nkb-banner": "offline", children: [
      "\u77E5\u8BC6\u5E93\u6839\u76EE\u5F55\u6682\u65F6\u79BB\u7EBF\uFF08",
      meta.root,
      "\uFF09\u3002\u672C\u5730\u89C6\u56FE\u4FDD\u7559\u3001\u4E0D\u4F1A\u5220\u9664\u4EFB\u4F55\u8D44\u6599\uFF1B\u6062\u590D\u540E\u4F1A\u81EA\u52A8\u8865\u9F50\u7D22\u5F15\u3002"
    ] }) : null,
    readOnly ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Banner2, { tone: "warn", role: "status", "data-nkb-banner": "readonly", children: meta?.lockConflict ? `\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u53E6\u4E00\u4E2A\u77E5\u8BC6\u5E93\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55${meta.lockConflict.pid ? `\uFF08PID ${meta.lockConflict.pid}\uFF09` : ""}\uFF0C\u4FDD\u5B58 / \u65B0\u5EFA / \u79FB\u52A8 / \u5220\u9664 / \u9879\u76EE\u521B\u5EFA / \u4EA4\u4ED8\u8BBE\u7F6E / \u4F1A\u8BDD\u7ED1\u5B9A\u4FEE\u6539\u5DF2\u505C\u7528\u3002` : "\u53EA\u8BFB\u6A21\u5F0F\uFF1A\u5F53\u524D\u77E5\u8BC6\u5E93\u6309\u53EA\u8BFB\u65B9\u5F0F\u8FDE\u63A5\uFF0C\u4E0D\u4F1A\u4FEE\u6539\u539F\u76EE\u5F55\u4E2D\u7684\u6587\u4EF6\uFF1B\u7F16\u8F91 / \u65B0\u5EFA / \u79FB\u52A8 / \u5220\u9664 / \u9879\u76EE\u521B\u5EFA / \u4EA4\u4ED8\u8BBE\u7F6E\u5DF2\u505C\u7528\uFF0C\u4ECD\u53EF\u9605\u8BFB\u3001\u641C\u7D22\u5E76\u5728\u5BF9\u8BDD\u4E2D\u8C03\u7528\u3002" }) : null,
    scanError ? /* @__PURE__ */ (0, import_jsx_runtime33.jsxs)(Banner2, { tone: "warn", role: "status", "data-nkb-banner": "scan-error", children: [
      "\u81EA\u52A8\u626B\u63CF\u5931\u8D25\uFF1A",
      scanError,
      "\u3002\u53EF\u5230\u300C\u6700\u8FD1\u66F4\u65B0\u300D\u67E5\u770B\u5E76\u91CD\u8BD5\u3002"
    ] }) : null,
    error && !showNewProject ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
      Banner2,
      {
        tone: "error",
        role: "alert",
        "data-nkb-banner": "error",
        action: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setError(null), "aria-label": "\u5173\u95ED\u9519\u8BEF\u63D0\u793A", "data-nkb-dismiss-error": "", children: "\u5173\u95ED" }),
        children: error
      }
    ) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Banner2, { tone: "ok", role: "status", "aria-live": "polite", "data-nkb-banner": "notice", children: notice }) : null,
    splitNotice ? /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(
      Banner2,
      {
        tone: "warn",
        role: "status",
        "data-nkb-banner": "split",
        action: /* @__PURE__ */ (0, import_jsx_runtime33.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setSplitNotice(null), "data-nkb-dismiss-split": "", children: "\u5173\u95ED" }),
        children: splitNotice
      }
    ) : null
  ] });
}

// src/client/knowledge/sidebar-panel.tsx
var import_react16 = require("react");

// src/client/knowledge/sidebar-view.tsx
var import_jsx_runtime34 = require("react/jsx-runtime");

// src/client/knowledge/sidebar-panel.tsx
var import_jsx_runtime35 = require("react/jsx-runtime");

// src/client/knowledge/reader-tab.tsx
var import_react17 = require("react");
var import_dsh_client_ui_primitives25 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime36 = require("react/jsx-runtime");
function ReaderTab(props) {
  const useTabInfo = typeof props?.useTabInfo === "function" ? props.useTabInfo : () => null;
  const info = useTabInfo();
  const params = info?.tab?.navigation?.params;
  const paramsRel = params && typeof params.rel === "string" ? params.rel : "";
  const navigationRevision = typeof info?.tab?.navigation?.revision === "number" ? info.tab.navigation.revision : 0;
  const [rel, setRel] = (0, import_react17.useState)(paramsRel);
  const [doc, setDoc] = (0, import_react17.useState)(null);
  const [loading, setLoading] = (0, import_react17.useState)(false);
  const [error, setError] = (0, import_react17.useState)(null);
  const [reloadTick, setReloadTick] = (0, import_react17.useState)(0);
  const seqRef = (0, import_react17.useRef)(0);
  (0, import_react17.useEffect)(() => {
    if (paramsRel) setRel(paramsRel);
  }, [paramsRel, navigationRevision]);
  (0, import_react17.useEffect)(() => {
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
    api3("/document/read", { method: "POST", body: { rel }, signal: ctrl.signal, timeoutMs: 15e3 }).then((res) => {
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
  return /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("div", { className: "nkb-reader-root wb-ui", "data-nkb-sidebar-reader": rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader-tab.tsx:71:5:div", children: [
    /* @__PURE__ */ (0, import_jsx_runtime36.jsxs)("header", { className: "nkb-reader-root__head", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader-tab.tsx:72:7:header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("span", { className: "nkb-reader-root__path", title: currentRel || rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader-tab.tsx:73:9:span", children: currentRel || "\u77E5\u8BC6\u5E93" }),
      /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
        IconButton3,
        {
          label: "\u91CD\u65B0\u8F7D\u5165",
          icon: /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(import_dsh_client_ui_primitives25.IconRefreshOutlineRegular, { size: 15 }),
          size: "sm",
          onClick: () => setReloadTick((t) => t + 1),
          disabled: loading || !rel,
          "data-nkb-reader-refresh": ""
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("div", { className: "nkb-reader-root__body", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader-tab.tsx:83:7:div", children: !rel ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(EmptyState2, { compact: true, title: "\u672A\u6307\u5B9A\u6587\u6863", hint: "\u4ECE\u77E5\u8BC6\u5E93\u9762\u677F\u9009\u62E9\u6587\u6863\u540E\u4F7F\u7528\u5206\u5C4F\u9605\u8BFB\u3002" }) : loading ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(SkeletonRows2, { rows: 5, label: "\u6B63\u5728\u8F7D\u5165\u6587\u6863\u2026" }) : error ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
      Banner2,
      {
        tone: "error",
        role: "alert",
        "data-nkb-reader-error": "",
        action: /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(Button3, { variant: "secondary", size: "sm", onClick: () => setReloadTick((t) => t + 1), children: "\u91CD\u8BD5" }),
        children: error
      }
    ) : doc?.binary ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(EmptyState2, { compact: true, title: "\u4E8C\u8FDB\u5236\u6216\u975E\u6587\u672C\u6587\u4EF6", hint: "\u8BE5\u6587\u4EF6\u65E0\u6CD5\u5728\u4FA7\u680F\u9884\u89C8\uFF0C\u8BF7\u7528\u672C\u5730\u5E94\u7528\u6253\u5F00\u539F\u6587\u4EF6\u3002" }) : doc?.tooLarge ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(EmptyState2, { compact: true, title: "\u6587\u6863\u8D85\u8FC7 1 MiB", hint: "\u4E3A\u907F\u514D\u5361\u987F\u6682\u4E0D\u5728\u4FA7\u680F\u5C55\u793A\uFF0C\u53EF\u76F4\u63A5\u7528\u672C\u5730\u7F16\u8F91\u5668\u6253\u5F00\u3002" }) : doc ? /* @__PURE__ */ (0, import_jsx_runtime36.jsx)(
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
  return /* @__PURE__ */ (0, import_jsx_runtime36.jsx)("span", { className: "nkb-reader-title", "data-nkb-reader-title": rel, "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/knowledge/reader-tab.tsx:118:10:span", children: name2 || "\u77E5\u8BC6\u5E93" });
}

// src/client/knowledge/plugin-slots.tsx
var import_jsx_runtime37 = require("react/jsx-runtime");
function createApply(components) {
  const { KnowledgePanel: KnowledgePanel2, KnowledgeGlyph: KnowledgeGlyph2, KnowledgeSummary: KnowledgeSummary2, KnowledgePanelTab: KnowledgePanelTab2, KnowledgeComposerButton: KnowledgeComposerButton2, KnowledgeSourcesTail: KnowledgeSourcesTail2, ReaderTab: ReaderTab2, ReaderTabTitle: ReaderTabTitle2 } = components;
  return function apply2(ctx) {
    ctx.effect(() => {
      if (typeof document === "undefined") return () => {
      };
      const releaseShared = acquireSharedStyle();
      const style = document.createElement("style");
      style.setAttribute("data-plugin", "no996-workbench-knowledge");
      style.textContent = `${styles_default}
${onboarding_default}
${panel_default}`;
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
        recordPendingSplitFeedback(NO_SESSION_SPLIT_MESSAGE);
        try {
          ctx.layout?.selectPanel?.(PANEL_KEY2);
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
      recordPendingSplitFeedback(message);
      try {
        ctx.layout?.selectPanel?.(PANEL_KEY2);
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
    const pickDirectory = async () => {
      try {
        const ws = (typeof ctx.get === "function" ? ctx.get("uiWorkspace") : null) ?? ctx.uiWorkspace ?? null;
        if (ws && typeof ws.pickDirectory === "function") {
          const picked = await ws.pickDirectory();
          return typeof picked === "string" && picked.trim() ? picked : null;
        }
      } catch {
      }
      return null;
    };
    const openPanelInRightBar = () => {
      const service = sidebarRuntime.service;
      try {
        if (service && typeof service.openContent === "function" && service.mounted?.getSnapshot?.()) {
          service.openContent(PANEL_KIND, {}, { key: PANEL_CONTENT_KEY });
          return true;
        }
      } catch {
      }
      return false;
    };
    const openConversationPanel = () => {
      if (openPanelInRightBar()) return true;
      return false;
    };
    const Panel = () => /* @__PURE__ */ (0, import_jsx_runtime37.jsx)(
      KnowledgePanel2,
      {
        layout: ctx.layout,
        openInSidebar: openReaderInSidebar,
        pickDirectory,
        openConversationPanel
      }
    );
    const Sidebar = (props) => /* @__PURE__ */ (0, import_jsx_runtime37.jsx)(
      KnowledgeSummary2,
      {
        sessionId: props?.sessionId,
        presentation: props?.presentation,
        openPanel: openConversationPanel,
        layout: ctx.layout
      },
      String(props?.sessionId ?? "none")
    );
    const PanelTab = (props) => /* @__PURE__ */ (0, import_jsx_runtime37.jsx)(
      KnowledgePanelTab2,
      {
        sessionId: props?.sessionId,
        layout: ctx.layout,
        pickDirectory
      },
      String(props?.sessionId ?? "none")
    );
    const ComposerButton = (props) => /* @__PURE__ */ (0, import_jsx_runtime37.jsx)(
      KnowledgeComposerButton2,
      {
        sessionId: props?.sessionId,
        openPanel: openConversationPanel,
        pickDirectory,
        layout: ctx.layout
      },
      String(props?.sessionId ?? "none")
    );
    const SourcesTail = (props) => /* @__PURE__ */ (0, import_jsx_runtime37.jsx)(
      KnowledgeSourcesTail2,
      {
        sessionId: props?.sessionId,
        turn: props?.turn
      },
      String(props?.sessionId ?? "none")
    );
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
        () => scope.slots.inject("sidebar.right.pane.tab", () => scope.slots.register({ name: "sidebar.right.pane.tab", key: READER_TAB_ID }, ReaderTab2)),
        "workbench-knowledge: right sidebar reader body"
      );
      scope.effect(
        () => scope.slots.inject("sidebar.right.pane.tab.title", () => scope.slots.register({ name: "sidebar.right.pane.tab.title", key: READER_TAB_ID }, ReaderTabTitle2)),
        "workbench-knowledge: right sidebar reader title"
      );
      scope.effect(
        () => scope.sidebarRightTabs.register({
          id: PANEL_TAB_ID,
          kind: PANEL_KIND,
          title: () => "\u77E5\u8BC6\u5E93",
          keepMounted: false
        }),
        "workbench-knowledge: right sidebar panel type"
      );
      scope.effect(
        () => scope.slots.inject("sidebar.right.pane.tab", () => scope.slots.register({ name: "sidebar.right.pane.tab", key: PANEL_TAB_ID }, PanelTab)),
        "workbench-knowledge: right sidebar panel body"
      );
    });
    ctx.effect(
      () => ctx.slots.inject("main", () => ctx.slots.register({ name: "main", key: PANEL_KEY2 }, Panel)),
      "workbench-knowledge: main panel"
    );
    ctx.effect(
      () => ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_KEY2, order: 45, label: () => "\u77E5\u8BC6\u5E93" }, KnowledgeGlyph2)),
      "workbench-knowledge: sidebar entry"
    );
    ctx.effect(
      () => ctx.slots.inject(
        "conversation.session.panel.section",
        () => ctx.slots.register({ name: "conversation.session.panel.section", id: "no996.knowledge.summary", order: 60, label: () => "\u77E5\u8BC6\u5E93" }, Sidebar)
      ),
      "workbench-knowledge: conversation sidebar summary"
    );
    ctx.effect(
      () => ctx.slots.inject(
        "conversation.input.right",
        () => ctx.slots.register({ name: "conversation.input.right", id: "no996.knowledge.toggle", order: 81, label: () => "\u77E5\u8BC6\u5E93" }, ComposerButton)
      ),
      "workbench-knowledge: composer knowledge toggle"
    );
    ctx.effect(
      () => ctx.slots.inject(
        "conversation.chat.turnTail",
        () => ctx.slots.register({ name: "conversation.chat.turnTail", id: "no996.knowledge.sources", order: 85, label: () => "\u77E5\u8BC6\u6765\u6E90" }, SourcesTail)
      ),
      "workbench-knowledge: turn knowledge sources"
    );
  };
}

// src/client/knowledge/use-knowledge-editor.ts
var import_react18 = require("react");
function useKnowledgeEditor(options) {
  const {
    aliveRef,
    genRef,
    metaRef,
    editorRef,
    openDocSeqRef,
    savingRef,
    busyRef,
    queryRef,
    includeArchiveRef,
    searchSeqRef,
    newProjectRef,
    tabRef,
    revRef,
    userInteractedRef,
    expanding,
    uiMode,
    newDocDir,
    newDocName,
    newFolderParent,
    newFolderName,
    setTab,
    setMobileDetail,
    setError,
    setNotice,
    setSaveError,
    setEditorNotice,
    setEditor,
    setSelectedProjectId,
    setSettingsOpen,
    setSaving,
    setShowNewDoc,
    setNewDocName,
    setBusy,
    setShowNewFolder,
    setNewFolderName,
    setNewFolderParent,
    setNewProject,
    setShowNewProject,
    setDeliveryPick,
    setResults,
    setSearching,
    setSyncError,
    setExpanding,
    setReconfiguring,
    setShowSetup,
    setCategoryFilter,
    runSearchRef,
    reloadAll
  } = options;
  const openDoc = (0, import_react18.useCallback)(async (rel) => {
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
    userInteractedRef.current = true;
    setSelectedProjectId(null);
    setSettingsOpen(false);
    setTab("library");
    setMobileDetail(true);
    setError(null);
    setNotice(null);
    setSaveError(null);
    setEditorNotice(null);
    setEditor({ rel, content: "", saved: "", hash: "", editable: false, dirty: false, loading: true, binary: false, tooLarge: false, conflict: false, size: null, updatedAt: null });
    try {
      const doc = await api3("/document/read", { method: "POST", body: { rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      setEditor(editorStateFromDoc(doc, rel));
    } catch (e) {
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      if (isAbortError(e)) return;
      setEditor(null);
      setError(describeWorkbenchError(e));
    }
  }, []);
  const reloadDoc = (0, import_react18.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur) return;
    const gen = genRef.current;
    const seq = ++openDocSeqRef.current;
    setSaveError(null);
    setError(null);
    try {
      const doc = await api3("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== openDocSeqRef.current) return;
      setEditor(editorStateFromDoc(doc, cur.rel));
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
  const handleOpFailure = (0, import_react18.useCallback)((e) => {
    if (isAbortError(e)) return;
    setError(describeWorkbenchError(e));
    if (errorStatus(e) === 423 || errorCodeOf(e) === "LIBRARY_LOCKED") void reloadAll("lock");
  }, [reloadAll]);
  const saveDoc = (0, import_react18.useCallback)(async () => {
    const cur = editorRef.current;
    if (!cur || !cur.dirty || savingRef.current) return;
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setSaveError(`\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF08${metaRef.current?.lockConflict ? "\u53E6\u4E00\u4E2A\u5B9E\u4F8B\u6B63\u5728\u5199\u5165\u6B64\u76EE\u5F55" : "\u6309\u53EA\u8BFB\u65B9\u5F0F\u8FDE\u63A5"}\uFF09\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u3002`);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    setEditorNotice(null);
    const gen = genRef.current;
    try {
      const res = await api3("/document/save", { method: "POST", body: { rel: cur.rel, content: cur.content, expectedHash: cur.hash } });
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
  const createDoc = (0, import_react18.useCallback)(async () => {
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
      const res = await api3("/document/create", { method: "POST", body: { dir: newDocDir, name: name2 } });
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
  const createFolder = (0, import_react18.useCallback)(async () => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u65B0\u5EFA\u6587\u4EF6\u5939\u3002");
      return;
    }
    const name2 = newFolderName.trim();
    if (!name2) {
      setError("\u8BF7\u586B\u5199\u65B0\u6587\u4EF6\u5939\u540D\u79F0\u3002");
      return;
    }
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const gen = genRef.current;
    try {
      const res = await api3("/folder/create", { method: "POST", body: { parent: newFolderParent, name: name2 } });
      if (!aliveRef.current || gen !== genRef.current) return;
      setShowNewFolder(false);
      setNewFolderName("");
      setNotice(`\u5DF2\u521B\u5EFA\u6587\u4EF6\u5939\uFF1A${res?.rel || name2}`);
      await reloadAll("folder-create");
    } catch (e) {
      if (aliveRef.current && gen === genRef.current) handleOpFailure(e);
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [newFolderParent, newFolderName, reloadAll, handleOpFailure]);
  const openNewFolderDialog = (0, import_react18.useCallback)(() => {
    if (metaRef.current?.readOnly || metaRef.current?.lockConflict) {
      setError("\u5F53\u524D\u77E5\u8BC6\u5E93\u4E3A\u53EA\u8BFB\u6A21\u5F0F\uFF0C\u65E0\u6CD5\u65B0\u5EFA\u6587\u4EF6\u5939\u3002");
      return;
    }
    const cur = editorRef.current;
    const currentDir = cur?.rel && cur.rel.includes("/") ? cur.rel.slice(0, cur.rel.lastIndexOf("/")) : "";
    setNewFolderParent(currentDir);
    setNewFolderName("");
    setError(null);
    setNotice(null);
    setShowNewFolder(true);
  }, []);
  const moveDoc = (0, import_react18.useCallback)(async (rel, toDir, newName) => {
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
      const res = await api3("/document/move", { method: "POST", body: { rel, toDir: dir, newName: finalName } });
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
  const deleteDoc = (0, import_react18.useCallback)(async (rel) => {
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
      await api3("/document/delete", { method: "POST", body: { rel, confirm: true } });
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
  const createProject = (0, import_react18.useCallback)(async () => {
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
      const res = await api3("/project/create", { method: "POST", body: { name: name2, category: np.category.trim(), owner: np.owner.trim(), goal: np.goal.trim(), next: np.next.trim() } });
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
  const setDelivery = (0, import_react18.useCallback)(async (projectId, rel) => {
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
      await api3("/delivery/set", { method: "POST", body: { projectId, rel } });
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
  const runSearch = (0, import_react18.useCallback)(async (includeOverride, queryOverride) => {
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
      const res = await api3("/search", { method: "POST", body: { query: q, limit: 30, includeArchive: include } });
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
  const syncNow = (0, import_react18.useCallback)(async () => {
    if (busyRef.current) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setSyncError(null);
    const gen = genRef.current;
    try {
      const res = await api3("/sync", { method: "POST", body: {}, timeoutMs: 3e4 });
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
  const expandSubdirs = (0, import_react18.useCallback)(async () => {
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
      const res = await api3("/bootstrap/confirm", { method: "POST", body: { includeTemplates: true }, timeoutMs: 3e4 });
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
  const handleSetupDone = (0, import_react18.useCallback)(async (result) => {
    const created = Array.isArray(result?.created) ? result.created.length : 0;
    const conflicts = Array.isArray(result?.conflicts) ? result.conflicts.length : 0;
    setReconfiguring(false);
    setSettingsOpen(false);
    setShowSetup(false);
    setSelectedProjectId(null);
    setTab(knowledgeDefaultTab(uiMode));
    setCategoryFilter("all");
    await reloadAll("bootstrap");
    if (result && result.created === void 0) {
      setNotice("\u5DF2\u5207\u6362\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u3002");
    } else {
      setNotice(`\u521D\u59CB\u5316\u5B8C\u6210\uFF1A\u65B0\u5EFA ${created} \u4E2A\u8DEF\u5F84${conflicts ? `\uFF0C\u8DF3\u8FC7 ${conflicts} \u4E2A\u51B2\u7A81\u8DEF\u5F84` : ""}\u3002`);
    }
  }, [reloadAll, uiMode]);
  const switchTab = (0, import_react18.useCallback)((next) => {
    setSettingsOpen(false);
    if (next === tabRef.current) return true;
    if (next !== "library" && editorRef.current?.dirty) {
      if (typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\u3002\u5207\u6362\u9875\u7B7E\u540E\u8349\u7A3F\u4ECD\u4FDD\u7559\u5728\u7F16\u8F91\u533A\uFF0C\u4F46\u4E0D\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002\u7EE7\u7EED\u5417\uFF1F")) return false;
    }
    userInteractedRef.current = true;
    setSelectedProjectId(null);
    if (next === "library") setMobileDetail(false);
    setTab(next);
    setError(null);
    return true;
  }, []);
  return { openDoc, reloadDoc, handleOpFailure, saveDoc, createDoc, createFolder, openNewFolderDialog, moveDoc, deleteDoc, createProject, setDelivery, runSearch, syncNow, expandSubdirs, handleSetupDone, switchTab };
}

// src/client/index.tsx
var import_jsx_runtime38 = require("react/jsx-runtime");
var name = "no996-workbench-knowledge-client";
var inject = ["slots", "layout"];
function KnowledgePanel({ layout, openInSidebar, pickDirectory, openConversationPanel }) {
  const [meta, setMeta] = (0, import_react19.useState)(null);
  const [tree, setTree] = (0, import_react19.useState)([]);
  const [projects, setProjects] = (0, import_react19.useState)([]);
  const [skills, setSkills] = (0, import_react19.useState)([]);
  const [loading, setLoading] = (0, import_react19.useState)(true);
  const [loadError, setLoadError] = (0, import_react19.useState)(null);
  const [uiMode, setUiMode] = useUiMode(uiModeStorageKey("knowledge"));
  const [tab, setTab] = (0, import_react19.useState)(() => knowledgeDefaultTab(uiMode));
  const [settingsOpen, setSettingsOpen] = (0, import_react19.useState)(false);
  const [categoryFilter, setCategoryFilter] = (0, import_react19.useState)("all");
  const [showSetup, setShowSetup] = (0, import_react19.useState)(false);
  const [onboardingVisible, setOnboardingVisible] = (0, import_react19.useState)(false);
  const [notice, setNotice] = (0, import_react19.useState)(null);
  const [error, setError] = (0, import_react19.useState)(null);
  const [busy, setBusy] = (0, import_react19.useState)(false);
  const [editor, setEditor] = (0, import_react19.useState)(null);
  const [saving, setSaving] = (0, import_react19.useState)(false);
  const [saveError, setSaveError] = (0, import_react19.useState)(null);
  const [editorNotice, setEditorNotice] = (0, import_react19.useState)(null);
  const [query, setQuery] = (0, import_react19.useState)("");
  const [includeArchive, setIncludeArchive] = (0, import_react19.useState)(false);
  const [results, setResults] = (0, import_react19.useState)(null);
  const [searching, setSearching] = (0, import_react19.useState)(false);
  const [newDocDir, setNewDocDir] = (0, import_react19.useState)("");
  const [newDocName, setNewDocName] = (0, import_react19.useState)("");
  const [showNewDoc, setShowNewDoc] = (0, import_react19.useState)(false);
  const [newFolderParent, setNewFolderParent] = (0, import_react19.useState)("");
  const [newFolderName, setNewFolderName] = (0, import_react19.useState)("");
  const [showNewFolder, setShowNewFolder] = (0, import_react19.useState)(false);
  const [newProject, setNewProject] = (0, import_react19.useState)({ name: "", category: "", owner: "", goal: "", next: "" });
  const [showNewProject, setShowNewProject] = (0, import_react19.useState)(false);
  const [deliveryPick, setDeliveryPick] = (0, import_react19.useState)({});
  const [expanding, setExpanding] = (0, import_react19.useState)(false);
  const [reconfiguring, setReconfiguring] = (0, import_react19.useState)(false);
  const [changeLog, setChangeLog] = (0, import_react19.useState)([]);
  const [changeLogReset, setChangeLogReset] = (0, import_react19.useState)(false);
  const [changeLogState, setChangeLogState] = (0, import_react19.useState)("idle");
  const [syncError, setSyncError] = (0, import_react19.useState)(null);
  const [lastRefreshOkAt, setLastRefreshOkAt] = (0, import_react19.useState)(null);
  const [mobileDetail, setMobileDetail] = (0, import_react19.useState)(false);
  const [focusProjectId, setFocusProjectId] = (0, import_react19.useState)(null);
  const [selectedProjectId, setSelectedProjectId] = (0, import_react19.useState)(null);
  const [projectCategoryFilter, setProjectCategoryFilter] = (0, import_react19.useState)("\u5168\u90E8");
  const [projectQuery, setProjectQuery] = (0, import_react19.useState)("");
  const [projectSort, setProjectSort] = (0, import_react19.useState)("pinned");
  const [starredProjects, setStarredProjects] = (0, import_react19.useState)([]);
  const [skillCategoryFilter, setSkillCategoryFilter] = (0, import_react19.useState)("\u5168\u90E8");
  const [skillQuery, setSkillQuery] = (0, import_react19.useState)("");
  const [recentKindFilter, setRecentKindFilter] = (0, import_react19.useState)("all");
  const [recentQuery, setRecentQuery] = (0, import_react19.useState)("");
  const [syncDetailsOpen, setSyncDetailsOpen] = (0, import_react19.useState)(false);
  const [intentTick, setIntentTick] = (0, import_react19.useState)(0);
  const [splitNotice, setSplitNotice] = (0, import_react19.useState)(() => takePendingSplitFeedback());
  const [splitAvailable, setSplitAvailable] = (0, import_react19.useState)(() => Boolean(sidebarRuntime.service));
  const metaRef = (0, import_react19.useRef)(null);
  const revRef = (0, import_react19.useRef)(-1);
  const keyRef = (0, import_react19.useRef)(null);
  const genRef = (0, import_react19.useRef)(0);
  const aliveRef = (0, import_react19.useRef)(true);
  const reloadingRef = (0, import_react19.useRef)(false);
  const reloadQueuedRef = (0, import_react19.useRef)(false);
  const opControllersRef = (0, import_react19.useRef)(/* @__PURE__ */ new Set());
  const editorRef = (0, import_react19.useRef)(null);
  const queryRef = (0, import_react19.useRef)(query);
  const includeArchiveRef = (0, import_react19.useRef)(includeArchive);
  const tabRef = (0, import_react19.useRef)(tab);
  const newProjectRef = (0, import_react19.useRef)(newProject);
  const tabStatesRef = (0, import_react19.useRef)({});
  const searchSeqRef = (0, import_react19.useRef)(0);
  const resultsRef = (0, import_react19.useRef)(null);
  const runSearchRef = (0, import_react19.useRef)(null);
  const openDocSeqRef = (0, import_react19.useRef)(0);
  const editorSyncSeqRef = (0, import_react19.useRef)(0);
  const savingRef = (0, import_react19.useRef)(false);
  const busyRef = (0, import_react19.useRef)(false);
  const logMapRef = (0, import_react19.useRef)(/* @__PURE__ */ new Map());
  const userInteractedRef = (0, import_react19.useRef)(false);
  const projectReturnRef = (0, import_react19.useRef)(null);
  const starredLibraryKeyRef = (0, import_react19.useRef)("");
  editorRef.current = editor;
  queryRef.current = query;
  includeArchiveRef.current = includeArchive;
  resultsRef.current = results;
  tabRef.current = tab;
  newProjectRef.current = newProject;
  busyRef.current = busy;
  (0, import_react19.useEffect)(() => {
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
  (0, import_react19.useEffect)(() => {
    const sync = () => setSplitAvailable(Boolean(sidebarRuntime.service));
    sync();
    sidebarRuntime.listeners.add(sync);
    return () => {
      sidebarRuntime.listeners.delete(sync);
    };
  }, []);
  (0, import_react19.useEffect)(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [notice]);
  (0, import_react19.useEffect)(() => {
    if (!editorNotice) return;
    const timer = setTimeout(() => {
      if (aliveRef.current) setEditorNotice(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [editorNotice]);
  const editorDirty = Boolean(editor?.dirty);
  (0, import_react19.useEffect)(() => {
    if (!editorDirty || typeof window === "undefined") return;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
      return "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editorDirty]);
  const resetForLibrarySwitch = (0, import_react19.useCallback)(() => {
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
    setSettingsOpen(false);
    setShowNewDoc(false);
    setShowNewFolder(false);
    setNewFolderParent("");
    setNewFolderName("");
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
  const mergeChanges = (0, import_react19.useCallback)((incoming) => {
    const merged = mergeChangeLog(logMapRef.current, incoming);
    if (merged) setChangeLog(merged);
  }, []);
  const fetchChangeHistory = (0, import_react19.useCallback)(async (gen) => {
    if (aliveRef.current && gen === genRef.current) {
      setChangeLogState((prev) => prev === "ready" ? prev : "loading");
    }
    try {
      const res = await api3("/changes?since=0&wait=0&all=1", { timeoutMs: 15e3 });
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
            const back = await api3(`/changes?since=${Math.max(0, rev - 1)}&wait=0`, { timeoutMs: 15e3 });
            if (aliveRef.current && gen === genRef.current && Array.isArray(back?.changes)) mergeChanges(back.changes);
          } catch {
          }
        }
      }
    } catch {
      if (aliveRef.current && gen === genRef.current) setChangeLogState("error");
    }
  }, [mergeChanges]);
  const refreshEditorFromDisk = (0, import_react19.useCallback)(async (gen) => {
    const cur = editorRef.current;
    if (!cur || cur.loading || cur.dirty) return;
    if (cur.binary || cur.tooLarge || !cur.editable) return;
    const seq = ++editorSyncSeqRef.current;
    try {
      const doc = await api3("/document/read", { method: "POST", body: { rel: cur.rel } });
      if (!aliveRef.current || gen !== genRef.current || seq !== editorSyncSeqRef.current) return;
      const now = editorRef.current;
      if (!now || now.rel !== cur.rel || now.dirty) return;
      setEditor(editorStateFromDoc(doc, cur.rel));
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
  const doReload = (0, import_react19.useCallback)(async () => {
    const gen = genRef.current;
    let fetched;
    try {
      fetched = await Promise.all([
        api3("/meta", { timeoutMs: 12e3 }),
        api3("/tree", { timeoutMs: 15e3 }),
        api3("/projects", { timeoutMs: 15e3 }),
        api3("/skills", { timeoutMs: 15e3 })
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
  const reloadAll = (0, import_react19.useCallback)(async function reloadAllFn(_reason) {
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
  const mergeStatus = (0, import_react19.useCallback)((res) => {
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
  const applyMeta = (0, import_react19.useCallback)((m) => {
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
        setSettingsOpen(false);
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
  (0, import_react19.useEffect)(() => {
    let cancelled = false;
    (async () => {
      try {
        const m = await api3("/meta", { timeoutMs: 12e3 });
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
  (0, import_react19.useEffect)(() => {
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
          const res = await api3(`/changes?since=${encodeURIComponent(String(since))}&wait=${LONG_POLL_WAIT_MS}`, { signal: ctrl.signal, timeoutMs: LONG_POLL_TIMEOUT_MS });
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
        const m = await api3("/meta", { timeoutMs: 12e3 });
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
        }, isHidden() ? HIDDEN_POLL_MS2 : POLL_MS2);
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
    }, POLL_MS2);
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
  const {
    openDoc,
    reloadDoc,
    handleOpFailure,
    saveDoc,
    createDoc,
    createFolder,
    openNewFolderDialog,
    moveDoc,
    deleteDoc,
    createProject,
    setDelivery,
    runSearch,
    syncNow,
    expandSubdirs,
    handleSetupDone,
    switchTab
  } = useKnowledgeEditor({
    aliveRef,
    genRef,
    metaRef,
    editorRef,
    openDocSeqRef,
    savingRef,
    busyRef,
    queryRef,
    includeArchiveRef,
    searchSeqRef,
    newProjectRef,
    tabRef,
    revRef,
    userInteractedRef,
    expanding,
    uiMode,
    newDocDir,
    newDocName,
    newFolderParent,
    newFolderName,
    setTab,
    setMobileDetail,
    setError,
    setNotice,
    setSaveError,
    setEditorNotice,
    setEditor,
    setSelectedProjectId,
    setSettingsOpen,
    setSaving,
    setShowNewDoc,
    setNewDocName,
    setBusy,
    setShowNewFolder,
    setNewFolderName,
    setNewFolderParent,
    setNewProject,
    setShowNewProject,
    setDeliveryPick,
    setResults,
    setSearching,
    setSyncError,
    setExpanding,
    setReconfiguring,
    setShowSetup,
    setCategoryFilter,
    runSearchRef,
    reloadAll
  });
  (0, import_react19.useEffect)(() => {
    const onIntent = () => setIntentTick((t) => t + 1);
    const unsubscribe = subscribeKnowledgeIntent(onIntent);
    onIntent();
    return unsubscribe;
  }, []);
  (0, import_react19.useEffect)(() => {
    if (!meta || !meta.configured || !meta.initialized) return;
    const intent = takePendingIntent();
    if (!intent) return;
    setReconfiguring(false);
    setSettingsOpen(false);
    setShowSetup(false);
    setCategoryFilter("all");
    if (intent.projectId) setFocusProjectId(intent.projectId);
    if (intent.tab) {
      setSelectedProjectId(null);
      setTab(intent.tab);
      setMobileDetail(false);
    }
    if (intent.docRel) {
      void openDoc(intent.docRel);
    } else if (intent.projectId) {
      projectReturnRef.current = { tab: "projects", scrollTop: 0, focusSelector: null };
      setTab("projects");
      setSelectedProjectId(intent.projectId);
      setMobileDetail(false);
    } else if (!intent.tab && !userInteractedRef.current) {
      setSelectedProjectId(null);
      setTab(knowledgeDefaultTab(uiMode));
      setMobileDetail(false);
    }
  }, [intentTick, meta?.configured, meta?.initialized, meta?.root, meta?.libraryId, openDoc, uiMode]);
  (0, import_react19.useEffect)(() => {
    if (tab !== "projects" || selectedProjectId || !focusProjectId || typeof document === "undefined") return;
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
  }, [tab, focusProjectId, projects, selectedProjectId]);
  const allFiles = (0, import_react19.useMemo)(() => walkFiles(tree), [tree]);
  const allDirs = (0, import_react19.useMemo)(() => walkDirs(tree), [tree]);
  const allFileRels = (0, import_react19.useMemo)(() => new Set(allFiles.map((f) => String(f.rel))), [allFiles]);
  const homeDoc = (0, import_react19.useMemo)(() => allFiles.find((f) => f.rel === "00-\u603B\u63A7\u53F0/README.md") ?? allFiles.find((f) => f.rel.startsWith("00-\u603B\u63A7\u53F0/") && f.kind === "document") ?? null, [allFiles]);
  const projectOf = editor ? projects.find((p) => editor.rel.startsWith(`${p.rel}/`)) ?? null : null;
  const offline = panelOffline(meta);
  const readOnly = panelReadOnly(meta);
  const emptyLibrary = panelEmptyLibrary(meta, tree);
  const scanError = meta?.lastScanError || null;
  const overviewModel = (0, import_react19.useMemo)(
    () => buildKnowledgeOverview({ meta, tree, projects, changeLog, changeLogState }),
    [meta, tree, projects, changeLog, changeLogState]
  );
  const filteredTree = (0, import_react19.useMemo)(() => filterKnowledgeTree(tree, categoryFilter), [tree, categoryFilter]);
  const visibleResults = (0, import_react19.useMemo)(() => {
    if (results === null) return null;
    return filterSearchResultsByCategory(results, categoryFilter, knowledgeCategoryOfRel);
  }, [results, categoryFilter]);
  const panelState = derivePanelState(meta, loading);
  (0, import_react19.useEffect)(() => {
    if (panelState === "unconfigured" || panelState === "uninitialized") setOnboardingVisible(true);
  }, [panelState]);
  const libraryKey = libraryKeyOfMeta(meta);
  (0, import_react19.useEffect)(() => {
    const key = libraryKeyOfMeta(metaRef.current);
    starredLibraryKeyRef.current = key;
    let starred = [];
    try {
      starred = parseStarredProjects(typeof window === "undefined" ? null : window.localStorage.getItem(starredStorageKey(key)));
    } catch {
      starred = [];
    }
    setStarredProjects(starred);
    setSelectedProjectId(null);
    projectReturnRef.current = null;
  }, [libraryKey]);
  (0, import_react19.useEffect)(() => {
    if (projectCategoryFilter !== "\u5168\u90E8" && !projectCategories(projects).includes(projectCategoryFilter)) {
      setProjectCategoryFilter("\u5168\u90E8");
    }
  }, [projects, projectCategoryFilter]);
  (0, import_react19.useEffect)(() => {
    if (skillCategoryFilter !== "\u5168\u90E8" && !skillCategories(skills).includes(skillCategoryFilter)) {
      setSkillCategoryFilter("\u5168\u90E8");
    }
  }, [skills, skillCategoryFilter]);
  const tabDefs = [
    ...KNOWLEDGE_TAB_DEFS
  ];
  const reconfigureAllowed = canReconfigureRoot(meta) && !readOnly;
  const panelRoot = () => typeof document === "undefined" ? null : document.querySelector("[data-workbench-knowledge-panel]");
  const drawPanelBodyScrollEl = () => {
    if (typeof document === "undefined") return null;
    const root = document.querySelector("[data-workbench-knowledge-panel]");
    return root?.querySelector(".wb-page__body") ?? root;
  };
  const openProjectDetail = (projectId, sourceTab, focusSelector) => {
    if (!projectId) return;
    const scrollEl = drawPanelBodyScrollEl();
    projectReturnRef.current = {
      tab: sourceTab,
      scrollTop: scrollEl?.scrollTop ?? 0,
      focusSelector: focusSelector ?? null
    };
    userInteractedRef.current = true;
    setError(null);
    setNotice(null);
    setSettingsOpen(false);
    if (sourceTab !== "projects" && !switchTab("projects")) return;
    setFocusProjectId(projectId);
    setSelectedProjectId(projectId);
    setMobileDetail(false);
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        const el = drawPanelBodyScrollEl();
        if (el) el.scrollTop = 0;
      }, 0);
    }
  };
  const closeProjectDetail = (0, import_react19.useCallback)(() => {
    const saved = projectReturnRef.current;
    setSelectedProjectId(null);
    if (!saved) return;
    if (saved.tab !== "projects") setTab(saved.tab);
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        const scrollEl = drawPanelBodyScrollEl();
        if (scrollEl) scrollEl.scrollTop = saved.scrollTop;
        if (saved.focusSelector) {
          try {
            const target = document.querySelector(saved.focusSelector);
            target?.focus({ preventScroll: true });
          } catch {
          }
        }
      }, 0);
    }
  }, []);
  const toggleProjectStar = (projectId) => {
    const key = starredStorageKey(starredLibraryKeyRef.current || libraryKeyOfMeta(metaRef.current));
    setStarredProjects((prev) => {
      const next = toggleStarredProject(prev, projectId);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
      }
      return next;
    });
  };
  const clearLibrarySearch = () => {
    searchSeqRef.current += 1;
    setQuery("");
    setResults(null);
    setSearching(false);
  };
  const openEntry = (key) => {
    setError(null);
    setNotice(null);
    setSettingsOpen(false);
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
    setSettingsOpen(false);
    clearLibrarySearch();
    setCategoryFilter("all");
    setTab("library");
    setMobileDetail(false);
    setShowNewDoc(true);
  };
  const openSearchMaterial = () => {
    setError(null);
    setNotice(null);
    setSettingsOpen(false);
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
    setSettingsOpen(false);
    setCategoryFilter("all");
    setTab("home");
    setMobileDetail(false);
  };
  const openSkills = () => {
    setError(null);
    setNotice(null);
    setSettingsOpen(false);
    setCategoryFilter("all");
    setTab("skills");
    setMobileDetail(false);
  };
  const openSettings = () => {
    setError(null);
    setNotice(null);
    setSettingsOpen(true);
  };
  const closeSettings = () => {
    setSettingsOpen(false);
    setTimeout(() => {
      const root = panelRoot();
      const target = root?.querySelector("[data-nkb-open-settings]") ?? root?.querySelector("[data-nkb-status-menu]");
      if (!target) return;
      try {
        target.focus({ preventScroll: true });
      } catch {
      }
    }, 0);
  };
  const openProjectFromHome = (projectId) => {
    openProjectDetail(projectId, "home", `[data-nkb-home-open-project="${projectId}"]`);
  };
  const openLibraryFromSettings = () => {
    setError(null);
    setNotice(null);
    setMobileDetail(false);
    switchTab("library");
  };
  const startReconfigureFromSettings = () => {
    if (!reconfigureAllowed) return;
    if (editorRef.current?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u6587\u6863\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u91CD\u65B0\u914D\u7F6E\u77E5\u8BC6\u5E93\u4F4D\u7F6E\u5C06\u79BB\u5F00\u5F53\u524D\u6587\u6863\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setSettingsOpen(false);
    setNotice(null);
    setError(null);
    setReconfiguring(true);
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
    if (settingsOpen) {
      event.preventDefault();
      closeSettings();
      return;
    }
    if (editorRef.current) {
      if (editorRef.current.dirty) return;
      event.preventDefault();
      setEditor(null);
      setSaveError(null);
      setEditorNotice(null);
      return;
    }
    if (selectedProjectId && !showNewProject) {
      event.preventDefault();
      closeProjectDetail();
      return;
    }
    if (tabRef.current !== "home") {
      event.preventDefault();
      switchTab("home");
    }
  };
  (0, import_react19.useEffect)(() => {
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
    "data-nkb-ui-mode": uiMode,
    "data-nkb-settings-open": settingsOpen ? "true" : "false",
    "data-nkb-screen": panelState === "ready" ? "workspace" : panelState,
    "data-nkb-category": categoryFilter,
    onKeyDown: handleRootKeyDown
  };
  const showSettings = panelState === "ready" && settingsOpen && !showSetup && !reconfiguring;
  const showTabs = panelState === "ready" && !showSetup && !reconfiguring && !settingsOpen;
  const headerTabs = tabDefs.map((t) => ({
    key: t.id,
    label: t.label,
    data: {
      "data-nkb-tab": t.id,
      id: `nkb-tab-${t.id}`,
      "aria-controls": `nkb-panel-${t.id}`
    }
  }));
  const shellClass = "nkb-root";
  const newDocDirOptions = buildDirOptions(allDirs, newDocDir);
  const projectReturnTab = projectReturnRef.current?.tab ?? null;
  const createHomeDoc = async () => {
    setError(null);
    try {
      const content = ["---", "title: \u603B\u63A7\u53F0", "---", "", "# \u603B\u63A7\u53F0", "", "## \u76EE\u6807", "", "\u5F85\u8865\u5145", "", "## \u8D1F\u8D23\u4EBA", "", "\u5F85\u8865\u5145", "", "## \u4E0B\u4E00\u6B65", "", "\u5F85\u8865\u5145", ""].join("\n");
      const res = await api3("/document/create", { method: "POST", body: { dir: "00-\u603B\u63A7\u53F0", name: "README.md", content } });
      await reloadAll("create-home");
      if (res?.rel) await openDoc(res.rel);
    } catch (e) {
      handleOpFailure(e);
    }
  };
  const pageHeader = /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
    KnowledgePanelHeader,
    {
      uiMode,
      meta,
      readOnly,
      offline,
      busy,
      showSettings,
      showTabs,
      showActions: panelState === "ready" && !showSetup && !reconfiguring && !showSettings,
      headerTabs,
      tab,
      syncNow,
      openSettings,
      openNewProject: () => {
        setError(null);
        if (switchTab("projects")) setShowNewProject(true);
      },
      openAddMaterial,
      onTabChange: (next) => {
        if (switchTab(next)) {
          setShowSetup(false);
          setReconfiguring(false);
          setMobileDetail(false);
          setSettingsOpen(false);
        }
      },
      onBack: closeSettings
    }
  );
  const banners = /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
    KnowledgeBanners,
    {
      loadError,
      offline,
      meta,
      readOnly,
      scanError,
      error,
      showNewProject,
      notice,
      splitNotice,
      reloadAll,
      setError,
      setSplitNotice
    }
  );
  if (panelState === "loading") {
    return /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageShell2, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(PageBody2, { className: "nkb-body", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(KnowledgeLoadingView, {}) })
    ] });
  }
  if (panelState === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageShell2, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(PageBody2, { className: "nkb-body", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
        KnowledgeErrorView,
        {
          message: loadError || "\u77E5\u8BC6\u5E93\u670D\u52A1\u6682\u65F6\u4E0D\u53EF\u7528\u3002",
          onRetry: () => void reloadAll("retry")
        }
      ) })
    ] });
  }
  if (panelState === "unconfigured" || panelState === "uninitialized" || onboardingVisible) {
    return /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageShell2, { className: shellClass, ...rootAttrs, children: [
      pageHeader,
      /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageBody2, { className: "nkb-body nkb-onboarding-body", children: [
        banners,
        /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
          KnowledgeOnboarding,
          {
            meta,
            pickDirectory,
            onFinished: async () => {
              setOnboardingVisible(false);
              setSelectedProjectId(null);
              setTab(knowledgeDefaultTab(uiMode));
              await reloadAll("onboarding");
            },
            onOpenConversation: () => {
              setOnboardingVisible(false);
              setSelectedProjectId(null);
              setTab(knowledgeDefaultTab(uiMode));
              void reloadAll("onboarding");
              openConversationPanel?.();
            }
          }
        )
      ] })
    ] });
  }
  const isLibraryTab = tab === "library" && !(reconfiguring && reconfigureAllowed) && !showSettings;
  return /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageShell2, { className: shellClass, ...rootAttrs, children: [
    pageHeader,
    /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(PageBody2, { fill: isLibraryTab, className: "nkb-body", children: [
      banners,
      reconfiguring && reconfigureAllowed ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
        SetupView,
        {
          meta,
          mode: "reconfigure",
          onDone: handleSetupDone,
          onCancel: () => setReconfiguring(false),
          onBack: () => setReconfiguring(false)
        }
      ) : showSettings ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
        KnowledgeSettingsView,
        {
          uiMode,
          setUiMode,
          meta,
          readOnly,
          reconfigureAllowed,
          openLibraryFromSettings,
          startReconfigureFromSettings,
          closeSettings,
          syncNow,
          busy,
          switchTab
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)(import_jsx_runtime38.Fragment, { children: [
        tab === "home" ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { role: "tabpanel", id: "nkb-panel-home", "aria-labelledby": "nkb-tab-home", className: "nkb-tabpanel", "data-nkb-panel": "home", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1249:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
          HomeView,
          {
            overviewModel,
            homeView: knowledgeHomeView(uiMode),
            emptyLibrary,
            readOnly,
            offline,
            openAddMaterial,
            openSearchMaterial,
            openEntry,
            openHome,
            openSkills,
            homeDoc,
            openDoc,
            meta,
            busy,
            onCreateHome: createHomeDoc,
            projects,
            starredProjects,
            openProjectFromHome: (id) => openProjectFromHome(id),
            expandSubdirs,
            expanding,
            switchTab,
            setNewDocDir,
            setTab,
            setMobileDetail,
            setShowNewDoc
          }
        ) }) : null,
        tab === "library" ? /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("div", { role: "tabpanel", id: "nkb-panel-library", "aria-labelledby": "nkb-tab-library", className: "nkb-tabpanel nkb-tabpanel--fill", "data-nkb-panel": "library", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1280:15:div", children: [
          /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { className: `nkb-library nkb-tabpanel--fill ${mobileDetail ? "nkb-library--detail" : ""}`.trim(), "data-nkb-view": mobileDetail ? "detail" : "list", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1281:17:div", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsxs)("div", { className: "nkb-library__split", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1282:19:div", children: [
            /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
              LibraryTreeView,
              {
                categoryFilter,
                setCategoryFilter,
                query,
                setQuery,
                runSearch,
                showNewDoc,
                setShowNewDoc,
                readOnly,
                showNewFolder,
                setShowNewFolder,
                openNewFolderDialog,
                searching,
                includeArchive,
                setIncludeArchive,
                results,
                clearLibrarySearch,
                visibleResults,
                filteredTree,
                tree,
                editor,
                openDoc
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("section", { className: "nkb-panel nkb-library__main", "data-nkb-detail": "", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1306:21:section", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
              EditorPane,
              {
                editor,
                meta,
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
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
            NewDocDialog,
            {
              showNewDoc,
              readOnly,
              busy,
              setShowNewDoc,
              createDoc,
              newDocDir,
              setNewDocDir,
              newDocName,
              setNewDocName,
              newDocDirOptions
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
            NewFolderDialog,
            {
              showNewFolder,
              readOnly,
              busy,
              allDirs,
              setShowNewFolder,
              newFolderParent,
              setNewFolderParent,
              newFolderName,
              setNewFolderName,
              createFolder
            }
          )
        ] }) : null,
        tab === "projects" ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { role: "tabpanel", id: "nkb-panel-projects", "aria-labelledby": "nkb-tab-projects", className: "nkb-tabpanel", "data-nkb-panel": "projects", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1364:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
          ProjectsView,
          {
            projects,
            allFiles,
            changeLog,
            readOnly,
            busy,
            error,
            setError,
            starredProjects,
            selectedProjectId,
            focusProjectId,
            projectCategoryFilter,
            setProjectCategoryFilter,
            projectQuery,
            setProjectQuery,
            projectSort,
            setProjectSort,
            projectReturnTab,
            closeProjectDetail,
            openProjectDetail,
            toggleProjectStar,
            openDoc,
            deliveryPick,
            setDeliveryPick,
            setDelivery,
            newProject,
            setNewProject,
            showNewProject,
            setShowNewProject,
            createProject,
            meta
          }
        ) }) : null,
        tab === "skills" ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { role: "tabpanel", id: "nkb-panel-skills", "aria-labelledby": "nkb-tab-skills", className: "nkb-tabpanel", "data-nkb-panel": "skills", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1400:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
          SkillsView,
          {
            uiMode,
            skills,
            skillCategoryFilter,
            setSkillCategoryFilter,
            skillQuery,
            setSkillQuery,
            openDoc
          }
        ) }) : null,
        tab === "recent" ? /* @__PURE__ */ (0, import_jsx_runtime38.jsx)("div", { role: "tabpanel", id: "nkb-panel-recent", "aria-labelledby": "nkb-tab-recent", className: "nkb-tabpanel", "data-nkb-panel": "recent", "data-insp-path": "F:/Dev/Desktop-Projects/\u4E0D\u52A0\u73ED\u5DE5\u4F5C\u53F0-web/plugins/workbench-knowledge/src/client/index.tsx:1413:15:div", children: /* @__PURE__ */ (0, import_jsx_runtime38.jsx)(
          RecentView,
          {
            projects,
            skills,
            meta,
            error,
            syncError,
            readOnly,
            busy,
            changeLog,
            changeLogReset,
            lastRefreshOkAt,
            recentKindFilter,
            setRecentKindFilter,
            recentQuery,
            setRecentQuery,
            syncDetailsOpen,
            setSyncDetailsOpen,
            allFileRels,
            syncNow,
            openDoc,
            switchTab,
            openProjectDetail
          }
        ) }) : null
      ] })
    ] })
  ] });
}
var apply = createApply({
  KnowledgePanel,
  KnowledgeGlyph,
  KnowledgeSummary,
  KnowledgePanelTab,
  KnowledgeComposerButton,
  KnowledgeSourcesTail,
  ReaderTab,
  ReaderTabTitle
});
return module.exports; } });
