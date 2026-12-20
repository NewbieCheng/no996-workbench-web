window.__ModuleLoader__.load({ id: "no996-workbench-memory", factory: (require) => {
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

// plugins/workbench-memory/src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react2 = require("react");
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");

// plugins/workbench-memory/src/client/panel.css
var panel_default = "/* No996 Workbench Memory \u2014 \u8BB0\u5FC6. Selectors are scoped under .nwm-root,\n * .nwm-side or .nwm-input (each carries .wb-ui for the shared workbench UI\n * variables and classes). Shared tokens/atoms come from\n * shared/workbench-ui/client/tokens.css, injected before this file.\n * Plain tokens only; no global element/root overrides. */\n\n/* ------------------------------- page shell ------------------------------ */\n\n.nwm-root {\n  box-sizing: border-box;\n  height: 100%;\n  min-height: 0;\n  overflow: auto;\n  background: var(--wb-bg);\n  color: var(--wb-fg);\n  font-family: inherit;\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.nwm-root *,\n.nwm-root *::before,\n.nwm-root *::after,\n.nwm-side *,\n.nwm-side *::before,\n.nwm-side *::after,\n.nwm-input *,\n.nwm-input *::before,\n.nwm-input *::after {\n  box-sizing: border-box;\n}\n\n.nwm-root :where(button, input, select, textarea),\n.nwm-side :where(button, input, select, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n.nwm-frame {\n  width: 100%;\n  max-width: 1200px;\n  margin: 0 auto;\n  padding: 18px clamp(12px, 2.2vw, 28px) 28px;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n.nwm-frame--overview {\n  width: 100%;\n  max-width: 880px;\n  margin: 0 auto;\n  padding: 22px clamp(14px, 2.4vw, 30px) 32px;\n  gap: 16px;\n}\n\n.nwm-eyebrow {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-weight: 500;\n  letter-spacing: 0.02em;\n}\n\n.nwm-muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-mono {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n}\n\n.nwm-root code,\n.nwm-side code {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11.5px;\n}\n\n.nwm-spinner {\n  width: 15px;\n  height: 15px;\n  border-radius: 50%;\n  border: 2px solid color-mix(in srgb, var(--wb-accent) 25%, transparent);\n  border-top-color: var(--wb-accent);\n  display: inline-block;\n  flex: none;\n  animation: nwm-spin 0.8s linear infinite;\n}\n\n.nwm-spinner--sm {\n  width: 12px;\n  height: 12px;\n  border-width: 2px;\n}\n\n@keyframes nwm-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n/* ------------------------------ page headers ----------------------------- */\n\n.nwm-page-head,\n.nwm-sub-head {\n  min-width: 0;\n}\n\n.nwm-page-head .wb-header__subtitle,\n.nwm-sub-head .wb-header__subtitle {\n  flex: 0 1 auto;\n}\n\n.nwm-sub-head .wb-header__left {\n  flex-wrap: nowrap;\n}\n\n@media (max-width: 640px) {\n  .nwm-sub-head .wb-header__left {\n    flex-wrap: wrap;\n  }\n}\n\n/* -------------------------- overview-first \u8BB0\u5FC6 --------------------------- */\n\n.nwm-overview {\n  container-type: inline-size;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-width: 0;\n  width: 100%;\n}\n\n.nwm-overview--wide {\n  max-width: none;\n}\n\n.nwm-ov-stats {\n  display: grid;\n  grid-auto-flow: column;\n  grid-auto-columns: minmax(0, 1fr);\n  border-top: 1px solid var(--wb-border);\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-ov-stat {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  min-width: 0;\n  padding: 14px 16px;\n  border: 0;\n  border-radius: 0;\n  background: transparent;\n  color: var(--wb-fg);\n  text-align: left;\n  cursor: pointer;\n  font: inherit;\n  transition: background 0.12s ease;\n}\n\n.nwm-ov-stat + .nwm-ov-stat {\n  border-left: 1px solid var(--wb-border);\n}\n\n.nwm-ov-stat:hover:not(:disabled) {\n  background: var(--wb-hover);\n}\n\n.nwm-ov-stat:disabled {\n  cursor: default;\n  opacity: 0.6;\n}\n\n.nwm-ov-stat__value {\n  font-size: 24px;\n  font-weight: 650;\n  line-height: 1.15;\n  letter-spacing: -0.01em;\n  font-variant-numeric: tabular-nums;\n  color: var(--wb-fg);\n}\n\n.nwm-ov-stat__label {\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  color: var(--wb-fg);\n}\n\n.nwm-ov-stat__hint {\n  font-size: var(--wb-fs-xs);\n  line-height: 1.45;\n  color: var(--wb-muted);\n  overflow-wrap: anywhere;\n}\n\n.nwm-ov-empty-hint {\n  margin: 0;\n  padding: 9px 12px;\n  border-radius: 8px;\n  border: 1px solid var(--wb-border);\n  background: var(--wb-surface);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-ov-rows {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-ov-rows > li {\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-ov-row {\n  display: grid;\n  grid-template-columns: 24px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 12px;\n  width: 100%;\n  min-height: 60px;\n  padding: 10px 4px;\n  border: 0;\n  border-radius: 0;\n  background: transparent;\n  color: var(--wb-fg);\n  text-align: left;\n  cursor: pointer;\n  font: inherit;\n  transition: background 0.12s ease;\n}\n\n.nwm-ov-row:hover {\n  background: var(--wb-hover);\n}\n\n.nwm-ov-row__icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  color: var(--wb-fg-2);\n  flex: none;\n}\n\n.nwm-ov-row:hover .nwm-ov-row__icon {\n  color: var(--wb-fg);\n}\n\n.nwm-ov-row__copy {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.nwm-ov-row__name {\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  color: var(--wb-fg);\n}\n\n.nwm-ov-row__desc {\n  font-size: var(--wb-fs-sm);\n  color: var(--wb-muted);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nwm-ov-row__meta {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--wb-muted);\n  flex: none;\n}\n\n.nwm-ov-row__count {\n  font-size: var(--wb-fs-sm);\n  color: var(--wb-fg-2);\n  min-width: 18px;\n  text-align: right;\n}\n\n.nwm-ov-row__chevron {\n  color: var(--wb-muted);\n}\n\n.nwm-ov-state {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-ov-state__text {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nwm-ov-state__title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n}\n\n@container (max-width: 460px) {\n  .nwm-ov-stat {\n    padding: 12px 12px;\n  }\n\n  .nwm-ov-stat__value {\n    font-size: 22px;\n  }\n\n  .nwm-ov-row {\n    grid-template-columns: 24px minmax(0, 1fr) auto;\n    gap: 10px;\n    padding: 9px 2px;\n  }\n}\n\n@container (max-width: 350px) {\n  .nwm-ov-stats {\n    grid-auto-flow: row;\n    grid-auto-columns: auto;\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-ov-stat + .nwm-ov-stat {\n    border-left: 0;\n    border-top: 1px solid var(--wb-border);\n  }\n}\n\n/* ------------------------------ shared cards ----------------------------- */\n\n.nwm-setup,\n.nwm-panel,\n.nwm-status__card,\n.nwm-list,\n.nwm-detail {\n  border-radius: 10px;\n  box-shadow: none;\n}\n\n.nwm-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px 18px 18px;\n  min-width: 0;\n}\n\n.nwm-panel__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-panel__head > div {\n  min-width: 0;\n}\n\n.nwm-panel__head h2 {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.nwm-panel__head p {\n  margin: 3px 0 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  max-width: 76ch;\n}\n\n/* ------------------------------- settings -------------------------------- */\n\n.nwm-status {\n  display: grid;\n  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1fr);\n  gap: 12px;\n}\n\n.nwm-status__card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 13px 15px;\n  min-width: 0;\n}\n\n.nwm-status__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-status__label {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n}\n\n.nwm-path {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  padding: 5px 8px;\n  border-radius: 7px;\n  background: var(--wb-surface-2);\n  border: 1px solid var(--wb-border);\n}\n\n.nwm-status__meta {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-status__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-size: 11.5px;\n}\n\n.nwm-stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-stats b {\n  color: var(--wb-fg);\n  font-weight: 650;\n  font-size: var(--wb-fs-md);\n  margin-right: 2px;\n}\n\n.nwm-pills {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.nwm-honest {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 10px 12px;\n  border-radius: 10px;\n  background: var(--wb-warn-soft);\n  border: 1px solid color-mix(in srgb, var(--wb-warn) 24%, transparent);\n  color: color-mix(in srgb, var(--wb-fg) 80%, var(--wb-warn));\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.nwm-honest strong {\n  flex: none;\n  font-weight: 600;\n  color: var(--wb-warn);\n}\n\n.nwm-footer {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 16px;\n  justify-content: space-between;\n  padding-top: 12px;\n  border-top: 1px solid var(--wb-border);\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n/* ------------------------------ setup view ------------------------------- */\n\n.nwm-setup {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px 18px 18px;\n  min-width: 0;\n}\n\n.nwm-setup__head {\n  min-width: 0;\n}\n\n.nwm-setup__text {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-base);\n  line-height: 1.65;\n  max-width: 80ch;\n}\n\n.nwm-setup__form {\n  margin-top: 2px;\n}\n\n/* ------------------------------- workspace ------------------------------- */\n\n.nwm-memories,\n.nwm-proposals,\n.nwm-traces {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-toolbar {\n  min-width: 0;\n}\n\n.nwm-tab-note {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-weight: 400;\n}\n\n.nwm-empty-stage .wb-skeleton-rows {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.nwm-scope-help {\n  align-self: center;\n  flex: none;\n}\n\n.nwm-scope-help .wb-help > summary {\n  width: 28px;\n  height: 28px;\n}\n\n.nwm-chip-clear {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 14px;\n  height: 14px;\n  margin-left: 1px;\n  padding: 0;\n  border: 0;\n  border-radius: 3px;\n  background: transparent;\n  color: inherit;\n  cursor: pointer;\n  opacity: 0.72;\n}\n\n.nwm-chip-clear:hover {\n  opacity: 1;\n  background: color-mix(in srgb, currentColor 14%, transparent);\n}\n\n.nwm-list__head {\n  padding: 0 2px;\n  min-width: 0;\n}\n\n.nwm-list-mode {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-clear-filters {\n  font-size: var(--wb-fs-sm);\n  flex: none;\n}\n\n.nwm-workspace {\n  display: grid;\n  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);\n  gap: 14px;\n  align-items: start;\n  min-width: 0;\n}\n\n.nwm-workspace--narrow {\n  grid-template-columns: minmax(0, 1fr);\n}\n\n.nwm-workspace--detail-only {\n  grid-template-columns: minmax(0, 1fr);\n}\n\n.nwm-workspace--empty {\n  display: flex;\n  flex-direction: column;\n  align-items: stretch;\n  justify-content: center;\n  min-height: 260px;\n}\n\n.nwm-workspace--empty .wb-empty {\n  padding: 44px 20px;\n}\n\n.nwm-empty-stage {\n  width: 100%;\n  max-width: 520px;\n  margin: 0 auto;\n  padding: 24px 8px;\n}\n\n.nwm-list {\n  display: flex;\n  flex-direction: column;\n  max-height: calc(100vh - 210px);\n  min-height: 420px;\n  overflow: hidden;\n  min-width: 0;\n}\n\n.nwm-list__items {\n  list-style: none;\n  margin: 0;\n  padding: 6px;\n  overflow: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.nwm-row {\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  text-align: left;\n  padding: 10px 11px;\n  border-radius: 8px;\n  border: 1px solid transparent;\n  background: transparent;\n  cursor: pointer;\n  transition: background 0.12s ease, border-color 0.12s ease;\n}\n\n.nwm-row:hover {\n  background: var(--wb-hover);\n}\n\n.nwm-row.is-active {\n  background: var(--wb-accent-soft);\n  border-color: color-mix(in srgb, var(--wb-accent) 26%, transparent);\n}\n\n.nwm-row:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: -2px;\n}\n\n.nwm-row__top {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.nwm-row__title {\n  font-weight: 600;\n  font-size: var(--wb-fs-base);\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__rev {\n  flex: none;\n  font-size: var(--wb-fs-xs);\n  color: var(--wb-muted);\n  font-variant-numeric: tabular-nums;\n  padding-top: 1px;\n}\n\n.nwm-row__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.nwm-row__snippet {\n  font-size: var(--wb-fs-sm);\n  color: var(--wb-fg-2);\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n  overflow-wrap: anywhere;\n}\n\n.nwm-row__foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  font-size: var(--wb-fs-xs);\n  color: var(--wb-muted);\n}\n\n.nwm-row__match {\n  color: var(--wb-fg-2);\n}\n\n/* -------------------------------- detail --------------------------------- */\n\n.nwm-detail {\n  padding: 16px 18px 20px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-height: 420px;\n  min-width: 0;\n}\n\n.nwm-detail__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-detail__title {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  min-width: 0;\n}\n\n.nwm-detail__head h2 {\n  margin: 2px 0 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-lg);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-detail__actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.nwm-detail__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.nwm-editor {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.nwm-form {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px 12px;\n  min-width: 0;\n}\n\n.nwm-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-field > span {\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-weight: 500;\n}\n\n.nwm-field--wide {\n  grid-column: 1 / -1;\n}\n\n.nwm-field input,\n.nwm-field select,\n.nwm-field textarea,\n.nwm-binding-form input {\n  width: 100%;\n  min-width: 0;\n  height: 32px;\n  padding: 0 9px;\n  border: 1px solid var(--wb-border-strong);\n  border-radius: 7px;\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  outline: none;\n}\n\n.nwm-field textarea {\n  height: auto;\n  padding: 8px 9px;\n  line-height: 1.6;\n  resize: vertical;\n}\n\n.nwm-field input:focus,\n.nwm-field select:focus,\n.nwm-field textarea:focus,\n.nwm-binding-form input:focus {\n  border-color: var(--wb-accent);\n  outline: 2px solid color-mix(in srgb, var(--wb-focus) 35%, transparent);\n  outline-offset: -1px;\n}\n\n.nwm-field input:disabled,\n.nwm-field textarea:disabled,\n.nwm-field select:disabled {\n  opacity: 0.55;\n}\n\n.nwm-field input[readonly] {\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n}\n\n.nwm-field .wb-select {\n  width: 100%;\n  height: 32px;\n}\n\n.nwm-field .wb-select select {\n  flex: 1 1 auto;\n  width: 100%;\n  max-width: none;\n}\n\n.nwm-field .wb-select__label {\n  display: none;\n}\n\n.nwm-form__actions {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-form__actions .nwm-muted {\n  flex: 1 1 240px;\n}\n\n/* ----------------------------- detail content ---------------------------- */\n\n.nwm-kv {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px 16px;\n  margin: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface);\n  min-width: 0;\n}\n\n.nwm-kv--compact {\n  gap: 4px 12px;\n  padding: 8px 10px;\n}\n\n.nwm-kv > div {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.nwm-kv__wide {\n  grid-column: 1 / -1;\n}\n\n.nwm-kv dt {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-kv dd {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-tags {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.nwm-tag {\n  display: inline-flex;\n  align-items: center;\n  height: 20px;\n  padding: 0 6px;\n  border-radius: 4px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-body h3,\n.nwm-sources h3,\n.nwm-history h3 {\n  margin: 0 0 6px;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n}\n\n.nwm-body pre,\n.nwm-history__body,\n.nwm-proposal__body pre,\n.nwm-diff pre {\n  margin: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  line-height: 1.6;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.nwm-body pre {\n  background: var(--wb-bg);\n}\n\n.nwm-sources {\n  min-width: 0;\n}\n\n.nwm-sources ul {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-sources li {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  flex-wrap: wrap;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-history {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding-top: 10px;\n  border-top: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-history__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-history__head h3 {\n  margin: 0;\n}\n\n.nwm-history ol {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nwm-history li {\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-history li:last-child {\n  border-bottom: 0;\n}\n\n.nwm-history summary {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  padding: 5px 0;\n  cursor: pointer;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-history__rev {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  color: var(--wb-fg-2);\n}\n\n.nwm-history__title {\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-history__note {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  overflow-wrap: anywhere;\n}\n\n.nwm-history__body {\n  margin: 2px 0 8px;\n}\n\n/* ------------------------------- proposals ------------------------------- */\n\n.nwm-proposal-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.nwm-proposal {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px 14px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface);\n  min-width: 0;\n}\n\n.nwm-proposal__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.nwm-proposal__head h3 {\n  margin: 2px 0 0;\n  font-size: var(--wb-fs-md);\n  font-weight: 600;\n  line-height: 1.4;\n  overflow-wrap: anywhere;\n}\n\n.nwm-proposal__meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 12px;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.nwm-proposal__rationale {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nwm-quote {\n  margin: 0;\n  padding: 8px 10px;\n  border-left: 2px solid var(--wb-border-strong);\n  border-radius: 0 6px 6px 0;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.nwm-quote span {\n  display: block;\n  margin-bottom: 2px;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-proposal__body {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nwm-diff {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.nwm-diff__row {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.nwm-diff__field {\n  color: var(--wb-muted);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n}\n\n.nwm-diff__cols {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 8px;\n}\n\n.nwm-diff__cols > div {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.nwm-diff__label {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n}\n\n.nwm-diff__before {\n  border-left: 2px solid color-mix(in srgb, var(--wb-danger) 45%, transparent);\n}\n\n.nwm-diff__after {\n  border-left: 2px solid color-mix(in srgb, var(--wb-ok) 45%, transparent);\n}\n\n.nwm-proposal__actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  padding-top: 8px;\n  border-top: 1px solid var(--wb-border);\n}\n\n.nwm-btn-danger {\n  color: var(--wb-danger) !important;\n  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) color-mix(in srgb, var(--wb-danger) 40%, transparent) !important;\n}\n\n.nwm-reviewed {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-reviewed li {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding: 8px 0;\n  border-bottom: 1px solid var(--wb-border);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-reviewed li:last-child {\n  border-bottom: 0;\n}\n\n.nwm-reviewed__title {\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n/* --------------------------------- traces -------------------------------- */\n\n.nwm-trace-total {\n  margin: 0;\n  font-size: 11.5px;\n}\n\n.nwm-trace-list,\n.nwm-auto-turn-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.nwm-trace,\n.nwm-auto-turn {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 11px 13px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface);\n  min-width: 0;\n}\n\n.nwm-trace.is-intent-target,\n.nwm-auto-turn.is-intent-target {\n  border-color: color-mix(in srgb, var(--wb-accent) 45%, transparent);\n  background: color-mix(in srgb, var(--wb-accent) 4%, var(--wb-surface));\n}\n\n.nwm-trace__head,\n.nwm-auto-turn__head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-trace__id {\n  color: var(--wb-muted);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  word-break: break-all;\n}\n\n.nwm-auto-turn__ids {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  color: var(--wb-muted);\n  font-size: 11px;\n}\n\n.nwm-auto-turn__facts {\n  background: var(--wb-bg);\n}\n\n.nwm-auto-turn__aggregate {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-turn__aggregate-label {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n}\n\n.nwm-trace-items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n\n.nwm-trace-items li {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-trace-reasons {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  overflow-wrap: anywhere;\n}\n\n.nwm-trace-empty {\n  margin: 0;\n}\n\n.nwm-binding-form {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.nwm-binding-form input {\n  flex: 1 1 240px;\n  width: auto;\n}\n\n/* --------------------------- native auto evidence ------------------------ */\n\n.nwm-auto-chain {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-chain__step {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  line-height: 1.6;\n  white-space: nowrap;\n}\n\n.nwm-auto-chain__step b {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-auto-chain__step--assembled {\n  color: var(--wb-fg);\n}\n\n.nwm-auto-chain__step--carried,\n.nwm-auto-chain__step--referenced {\n  background: var(--wb-ok-soft);\n  color: var(--wb-ok);\n}\n\n.nwm-auto-chain__step--carried b,\n.nwm-auto-chain__step--referenced b {\n  color: var(--wb-ok);\n}\n\n.nwm-auto-chain__arrow {\n  color: var(--wb-muted);\n  font-size: 11px;\n}\n\n.nwm-auto-items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-auto-item {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 8px 10px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface);\n  min-width: 0;\n}\n\n.nwm-auto-item__head {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.nwm-auto-item__title {\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-auto-item__meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--wb-muted);\n  font-size: 11px;\n}\n\n.nwm-auto-code,\n.nwm-auto-item__id {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  color: var(--wb-muted);\n}\n\n.nwm-auto-muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.nwm-auto-empty-line {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-reason {\n  padding: 7px 10px;\n  border-radius: 7px;\n  border: 1px solid var(--wb-border);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n}\n\n.nwm-auto-reason--warn {\n  border-color: color-mix(in srgb, var(--wb-warn) 28%, transparent);\n  background: var(--wb-warn-soft);\n  color: var(--wb-warn);\n}\n\n.nwm-auto-reason--danger {\n  border-color: color-mix(in srgb, var(--wb-danger) 28%, transparent);\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n}\n\n.nwm-auto-reason--muted {\n  color: var(--wb-muted);\n}\n\n.nwm-auto-aggregate {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: 11.5px;\n}\n\n.nwm-auto-panel .wb-banner,\n.nwm-panel .wb-banner {\n  margin: 0;\n}\n\n.nwm-auto-policy {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  background: var(--wb-surface-2);\n  min-width: 0;\n}\n\n.nwm-auto-policy__badges {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.nwm-auto-form {\n  display: flex;\n  flex-direction: column;\n  border: 1px solid var(--wb-border);\n  border-radius: 8px;\n  overflow: hidden;\n  background: var(--wb-surface);\n}\n\n.nwm-auto-check,\n.nwm-auto-field {\n  display: flex;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 11px 12px;\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-auto-check:last-child,\n.nwm-auto-field:last-child {\n  border-bottom: 0;\n}\n\n.nwm-auto-field {\n  align-items: center;\n  justify-content: space-between;\n}\n\n.nwm-auto-check input[type='checkbox'] {\n  flex: none;\n  width: 16px;\n  height: 16px;\n  margin: 2px 0 0;\n  accent-color: var(--wb-accent);\n  cursor: pointer;\n}\n\n.nwm-auto-check > span,\n.nwm-auto-field > span {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.nwm-auto-check b,\n.nwm-auto-field b {\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-auto-check small,\n.nwm-auto-field small {\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-auto-check input[type='checkbox']:disabled,\n.nwm-auto-field input[type='number']:disabled {\n  cursor: not-allowed;\n  opacity: 0.55;\n}\n\n.nwm-auto-field input[type='number'] {\n  flex: none;\n  width: 88px;\n  height: 32px;\n  padding: 0 8px;\n  border: 1px solid var(--wb-border-strong);\n  border-radius: 7px;\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n}\n\n.nwm-auto-field input[type='number']:focus {\n  border-color: var(--wb-accent);\n  outline: 2px solid color-mix(in srgb, var(--wb-focus) 35%, transparent);\n  outline-offset: -1px;\n}\n\n.nwm-auto-form__actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  flex-wrap: wrap;\n  font-size: var(--wb-fs-sm);\n}\n\n.nwm-auto-form__actions .nwm-muted {\n  flex: 1 1 240px;\n}\n\n/* -------------------- conversation session panel summary ----------------- */\n\n.nwm-side {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: var(--wb-line);\n  min-width: 0;\n}\n\n.nwm-side__loading {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 12px 2px;\n  color: var(--wb-muted);\n  font-size: 12px;\n}\n\n.nwm-side__empty {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 4px 0 10px;\n}\n\n.nwm-side__empty-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n}\n\n.nwm-side__chain-status {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding: 0 0 10px;\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-side__block {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--wb-border);\n  min-width: 0;\n}\n\n.nwm-side__label {\n  color: var(--wb-fg-2);\n  font-size: 11.5px;\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n\n.nwm-side__badges {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n}\n\n.nwm-side__muted {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__warn {\n  padding: 7px 9px;\n  border-radius: 7px;\n  border: 1px solid color-mix(in srgb, var(--wb-warn) 28%, transparent);\n  background: var(--wb-warn-soft);\n  color: var(--wb-warn);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__error {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  padding: 7px 9px;\n  border-radius: 7px;\n  border: 1px solid color-mix(in srgb, var(--wb-danger) 28%, transparent);\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__error p {\n  margin: 0;\n  flex: 1 1 160px;\n}\n\n.nwm-side__row {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 11.5px;\n  line-height: 1.5;\n}\n\n.nwm-side__row > span:first-child {\n  flex: none;\n  color: var(--wb-muted);\n}\n\n.nwm-side__row > span:last-child {\n  min-width: 0;\n  text-align: right;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__footnote {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: 11px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__stats {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 12px;\n  color: var(--wb-fg-2);\n  font-size: 11.5px;\n}\n\n.nwm-side__stats b {\n  color: var(--wb-fg);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-side__items {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.nwm-side__items li {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  padding: 7px 9px;\n  border: 1px solid var(--wb-border);\n  border-radius: 7px;\n  background: var(--wb-surface);\n  min-width: 0;\n}\n\n.nwm-side__item-title {\n  font-size: 12px;\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__reason {\n  font-size: 11.5px;\n  color: var(--wb-fg-2);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__pause {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 6px;\n  min-width: 0;\n}\n\n.nwm-side__actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  padding-top: 10px;\n}\n\n.nwm-auto-note__row {\n  display: flex;\n  gap: 6px;\n  min-width: 0;\n  font-size: 11.5px;\n  line-height: 1.5;\n}\n\n.nwm-auto-note__key {\n  flex: none;\n  min-width: 2.8em;\n  color: var(--wb-muted);\n}\n\n.nwm-auto-note__row > span:last-child {\n  min-width: 0;\n  color: var(--wb-fg);\n  overflow-wrap: anywhere;\n}\n\n.nwm-side__switch {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  min-height: 24px;\n  align-self: flex-start;\n  color: var(--wb-fg);\n  font-size: 12px;\n  cursor: pointer;\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox'] {\n  appearance: none;\n  -webkit-appearance: none;\n  position: relative;\n  flex: none;\n  width: 30px;\n  height: 18px;\n  margin: 0;\n  border-radius: 999px;\n  background: var(--wb-border-strong);\n  cursor: pointer;\n  transition: background 0.12s ease;\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox']::after {\n  content: '';\n  position: absolute;\n  top: 2px;\n  left: 2px;\n  width: 14px;\n  height: 14px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.2);\n  transition: transform 0.12s ease;\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox']:checked {\n  background: var(--wb-accent);\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox']:checked::after {\n  transform: translateX(12px);\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox']:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n}\n\n.nwm-side .nwm-side__switch input[type='checkbox']:disabled {\n  cursor: not-allowed;\n  opacity: 0.5;\n}\n\n.nwm-side__legacy {\n  min-width: 0;\n  padding: 8px 0;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-side__legacy > summary {\n  cursor: pointer;\n  user-select: none;\n  color: var(--wb-muted);\n  font-size: 11.5px;\n  font-weight: 500;\n}\n\n.nwm-side__legacy > summary:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 2px;\n  border-radius: 4px;\n}\n\n.nwm-side__legacy-body {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding-top: 6px;\n  min-width: 0;\n}\n\n.nwm-side__restore-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n/* -------------------- composer input row: session toggle ----------------- */\n\n.nwm-input {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex: 0 1 auto;\n  min-width: 0;\n  max-width: 100%;\n  vertical-align: middle;\n  font-family: inherit;\n}\n\n.nwm-input__toggle {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  box-sizing: border-box;\n  flex: 0 1 auto;\n  min-width: 0;\n  max-width: 116px;\n  height: 28px;\n  padding: 0 9px;\n  border-radius: 999px;\n  border: 1px solid var(--wb-border);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 500;\n  line-height: 1;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;\n}\n\n.nwm-input__toggle:hover:not(:disabled) {\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n.nwm-input__toggle:focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 1px;\n}\n\n.nwm-input__toggle:disabled {\n  cursor: not-allowed;\n  opacity: 0.64;\n}\n\n.nwm-input__toggle.is-paused {\n  color: var(--wb-warn);\n  border-color: color-mix(in srgb, var(--wb-warn) 32%, transparent);\n  background: var(--wb-warn-soft);\n}\n\n.nwm-input__toggle.is-error {\n  color: var(--wb-danger);\n}\n\n.nwm-input__dot {\n  flex: none;\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--wb-ok);\n}\n\n.nwm-input__toggle.is-paused .nwm-input__dot {\n  background: var(--wb-warn);\n}\n\n.nwm-input__toggle.is-off .nwm-input__dot {\n  background: var(--wb-muted);\n}\n\n.nwm-input__label {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-input__pending {\n  flex: none;\n  font-size: 10px;\n  opacity: 0.8;\n}\n\n.nwm-input__error {\n  flex: none;\n  font-size: 11px;\n  line-height: 1;\n  color: var(--wb-danger);\n}\n\n/* ------------------------------- responsive ------------------------------ */\n\n@media (max-width: 1120px) {\n  .nwm-status {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .nwm-status__card--root {\n    grid-column: 1 / -1;\n  }\n}\n\n@media (max-width: 900px) {\n  .nwm-workspace {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-list {\n    max-height: 420px;\n    min-height: 0;\n  }\n\n  .nwm-detail {\n    min-height: 320px;\n  }\n}\n\n@media (max-width: 640px) {\n  .nwm-frame,\n  .nwm-frame--overview {\n    padding: 14px 12px 24px;\n    gap: 12px;\n  }\n\n  .nwm-status {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-form,\n  .nwm-kv,\n  .nwm-diff__cols {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .nwm-auto-field {\n    flex-wrap: wrap;\n  }\n\n  .nwm-root .nwm-auto-turn__facts.nwm-kv--compact {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .nwm-detail,\n  .nwm-panel,\n  .nwm-setup {\n    padding: 14px;\n  }\n}\n\n@media (max-width: 420px) {\n  .nwm-input__toggle {\n    max-width: 98px;\n    padding: 0 7px;\n    font-size: 11px;\n  }\n\n  .nwm-input__dot {\n    display: none;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .nwm-spinner {\n    animation: none;\n  }\n\n  .nwm-ov-stat,\n  .nwm-ov-row,\n  .nwm-row,\n  .nwm-update-row,\n  .nwm-input__toggle,\n  .nwm-side__switch input[type='checkbox'] {\n    transition: none;\n  }\n}\n\n/* ------------------------------ updates view ----------------------------- */\n\n.nwm-update-list {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n}\n\n.nwm-update-row {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 2px;\n  width: 100%;\n  padding: 9px 2px;\n  border: 0;\n  border-bottom: 1px solid var(--wb-border);\n  background: transparent;\n  color: var(--wb-fg);\n  text-align: left;\n  cursor: pointer;\n  font: inherit;\n}\n\n.nwm-update-row:hover {\n  background: var(--wb-hover);\n}\n\n.nwm-update-row__title {\n  font-size: var(--wb-fs-base);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.nwm-update-row__meta {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-update-item {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  padding: 8px 2px;\n  border-bottom: 1px solid var(--wb-border);\n}\n\n.nwm-update-item:last-child {\n  border-bottom: 0;\n}\n\n.nwm-update-item__head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  flex-wrap: wrap;\n}\n\n.nwm-update-item__kind {\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  font-weight: 600;\n}\n\n.nwm-update-item__time {\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-xs);\n  font-variant-numeric: tabular-nums;\n}\n\n.nwm-update-item__summary {\n  margin: 0;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.nwm-updates-note {\n  align-items: center;\n}\n";

// shared/workbench-ui/client/ui.tsx
var import_react = require("react");
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");

// shared/workbench-ui/client/tokens.css
var tokens_default = '/* No996 Workbench shared UI layer \u2014 \u8BB0\u5FC6 / \u77E5\u8BC6\u5E93 plugin-owned surfaces.\n * All values come from DSH semantic tokens so light/dark and brand overrides\n * follow the host. Never target :root or host-owned selectors.\n * Plain CSS on purpose: both plugin bundles import this file as text and inject\n * it inside their own `<style data-plugin="...">` element. */\n\n.wb-ui {\n  --wb-bg: var(--dsw-alias-bg-base, #f7f8fa);\n  --wb-surface: var(--dsw-alias-bg-layer-1, #ffffff);\n  --wb-surface-2: var(--dsw-alias-bg-layer-2, #f2f4f7);\n  --wb-fg: var(--dsw-alias-label-primary, #1f2329);\n  --wb-fg-2: var(--dsw-alias-label-secondary, #5c6470);\n  --wb-muted: var(--dsw-alias-label-tertiary, #8a919c);\n  --wb-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.1));\n  --wb-border-strong: var(--dsw-alias-border-l3, rgba(15, 23, 42, 0.16));\n  --wb-hover: var(--dsw-alias-interactive-bg-hover, rgba(15, 23, 42, 0.05));\n  --wb-active: var(--dsw-alias-interactive-bg-active, rgba(15, 23, 42, 0.08));\n  --wb-accent: var(--dsw-alias-brand-primary, #c44812);\n  --wb-accent-soft: color-mix(in srgb, var(--wb-accent) 10%, transparent);\n  --wb-on-accent: var(--dsw-alias-label-on-color, #ffffff);\n  --wb-ok: var(--dsw-alias-state-success-primary, #188a5a);\n  --wb-ok-soft: color-mix(in srgb, var(--wb-ok) 12%, transparent);\n  --wb-warn: var(--dsw-alias-state-warn-label, #a76a00);\n  --wb-warn-soft: color-mix(in srgb, var(--wb-warn) 13%, transparent);\n  --wb-danger: var(--dsw-alias-state-error-primary, #c93b3b);\n  --wb-danger-soft: color-mix(in srgb, var(--wb-danger) 11%, transparent);\n  --wb-focus: var(--dsw-focus-ring-color, var(--wb-accent));\n  --wb-elevation: var(--dsw-elevation-panel, 0 8px 28px rgba(15, 23, 42, 0.14));\n  --wb-radius-sm: var(--dsw-radius-sm, 6px);\n  --wb-radius-md: var(--dsw-radius-md, 8px);\n  --wb-radius-lg: var(--dsw-radius-lg, 12px);\n  --wb-control-h: 32px;\n  --wb-control-h-sm: 28px;\n  --wb-fs-xs: 11px;\n  --wb-fs-sm: 12px;\n  --wb-fs-base: 13px;\n  --wb-fs-md: 14px;\n  --wb-fs-lg: 16px;\n  --wb-fs-xl: 20px;\n  --wb-line: 1.55;\n  --wb-weight-strong: 600;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  line-height: var(--wb-line);\n}\n\n.wb-ui *,\n.wb-ui *::before,\n.wb-ui *::after {\n  box-sizing: border-box;\n}\n\n.wb-ui :where(button, input, select, textarea) {\n  font: inherit;\n  color: inherit;\n}\n\n.wb-ui :where(button, a, summary, [tabindex]):focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: 1px;\n}\n\n.wb-ui :where(input, select, textarea):focus-visible {\n  outline: 2px solid var(--wb-focus);\n  outline-offset: -1px;\n}\n\n/* ------------------------------- header -------------------------------- */\n\n.wb-header {\n  display: flex;\n  flex-direction: column;\n  gap: 0;\n  min-width: 0;\n}\n\n.wb-header__row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 14px;\n  flex-wrap: wrap;\n  min-height: 36px;\n  min-width: 0;\n}\n\n.wb-header__left {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n  flex: 1 1 auto;\n}\n\n.wb-header__title {\n  margin: 0;\n  font-size: var(--wb-fs-xl);\n  font-weight: var(--wb-weight-strong);\n  line-height: 28px;\n  letter-spacing: 0.01em;\n  white-space: nowrap;\n}\n\n.wb-header__subtitle {\n  margin: 0;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.wb-header__actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.wb-header__rule {\n  height: 1px;\n  background: var(--wb-border);\n  margin-top: 10px;\n  border: 0;\n  flex: none;\n}\n\n.wb-back {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  height: var(--wb-control-h-sm);\n  padding: 0 8px 0 4px;\n  border: 0;\n  border-radius: var(--wb-radius-md);\n  background: transparent;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-base);\n  cursor: pointer;\n  flex: none;\n}\n\n.wb-back:hover {\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n/* --------------------------- underline tabs ---------------------------- */\n\n.wb-header__tabs {\n  display: flex;\n  align-items: stretch;\n  gap: 18px;\n  min-width: 0;\n  flex: 1 1 auto;\n  overflow-x: auto;\n  scrollbar-width: none;\n}\n\n.wb-header__tabs::-webkit-scrollbar {\n  display: none;\n}\n\n.wb-tabs {\n  display: flex;\n  align-items: stretch;\n  gap: 18px;\n  min-width: 0;\n  margin-top: 8px;\n  border-bottom: 1px solid var(--wb-border);\n  overflow-x: auto;\n  scrollbar-width: none;\n}\n\n.wb-tabs::-webkit-scrollbar {\n  display: none;\n}\n\n.wb-tab {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  height: 36px;\n  padding: 0 1px;\n  border: 0;\n  border-radius: 0;\n  background: transparent;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-base);\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  flex: none;\n}\n\n.wb-tab:hover {\n  color: var(--wb-fg);\n}\n\n.wb-tab.is-active,\n.wb-tab[aria-selected="true"] {\n  color: var(--wb-fg);\n  font-weight: var(--wb-weight-strong);\n}\n\n.wb-tab.is-active::after,\n.wb-tab[aria-selected="true"]::after {\n  content: "";\n  position: absolute;\n  left: 0;\n  right: 0;\n  bottom: -1px;\n  height: 2px;\n  border-radius: 2px 2px 0 0;\n  background: var(--wb-accent);\n}\n\n.wb-tab__count {\n  display: inline-flex;\n  align-items: center;\n  min-width: 16px;\n  height: 16px;\n  padding: 0 4px;\n  border-radius: 4px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-xs);\n  font-weight: 500;\n  font-variant-numeric: tabular-nums;\n  line-height: 16px;\n  justify-content: center;\n}\n\n.wb-tab__count.is-hot,\n.wb-tab__count.is-accent {\n  background: var(--wb-accent-soft);\n  color: var(--wb-accent);\n}\n\n/* ------------------------------- toolbar ------------------------------- */\n\n.wb-toolbar {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.wb-search {\n  flex: 1 1 240px;\n  min-width: 160px;\n  max-width: 520px;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  height: var(--wb-control-h);\n  padding: 0 10px;\n  border: 1px solid var(--wb-border-strong);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface);\n  color: var(--wb-muted);\n}\n\n.wb-search:focus-within {\n  border-color: var(--wb-accent);\n  outline: 2px solid color-mix(in srgb, var(--wb-focus) 45%, transparent);\n  outline-offset: -1px;\n}\n\n.wb-search input {\n  flex: 1 1 auto;\n  min-width: 0;\n  height: 100%;\n  padding: 0;\n  border: 0;\n  outline: none;\n  background: transparent;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n}\n\n.wb-search input::placeholder {\n  color: var(--wb-muted);\n}\n\n.wb-search input:focus-visible {\n  outline: none;\n}\n\n.wb-filters {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.wb-select {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  height: var(--wb-control-h);\n  padding: 0 4px 0 10px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  min-width: 0;\n}\n\n.wb-select:hover {\n  border-color: var(--wb-border-strong);\n}\n\n.wb-select:focus-within {\n  border-color: var(--wb-accent);\n  outline: 2px solid color-mix(in srgb, var(--wb-focus) 45%, transparent);\n  outline-offset: -1px;\n}\n\n.wb-select__label {\n  flex: none;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  white-space: nowrap;\n}\n\n.wb-select select {\n  appearance: none;\n  -webkit-appearance: none;\n  min-width: 0;\n  max-width: 132px;\n  height: 100%;\n  padding: 0 20px 0 0;\n  border: 0;\n  outline: none;\n  background: transparent;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-base);\n  text-overflow: ellipsis;\n  cursor: pointer;\n}\n\n.wb-select select:focus-visible {\n  outline: none;\n}\n\n.wb-select__chevron {\n  position: absolute;\n  right: 7px;\n  top: 50%;\n  transform: translateY(-50%);\n  color: var(--wb-muted);\n  pointer-events: none;\n}\n\n.wb-select.is-disabled {\n  opacity: 0.55;\n}\n\n.wb-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  height: 22px;\n  padding: 0 7px;\n  border-radius: 5px;\n  background: var(--wb-surface-2);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-xs);\n  font-weight: 500;\n  white-space: nowrap;\n}\n\n.wb-chip--accent {\n  background: var(--wb-accent-soft);\n  color: var(--wb-accent);\n}\n\n.wb-chip--ok {\n  background: var(--wb-ok-soft);\n  color: var(--wb-ok);\n}\n\n.wb-chip--warn {\n  background: var(--wb-warn-soft);\n  color: var(--wb-warn);\n}\n\n.wb-chip--danger {\n  background: var(--wb-danger-soft);\n  color: var(--wb-danger);\n}\n\n.wb-icon-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: var(--wb-control-h);\n  height: var(--wb-control-h);\n  padding: 0;\n  border: 0;\n  border-radius: var(--wb-radius-md);\n  background: transparent;\n  color: var(--wb-fg-2);\n  cursor: pointer;\n  flex: none;\n}\n\n.wb-icon-btn:hover {\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n.wb-icon-btn[aria-pressed="true"],\n.wb-icon-btn[aria-expanded="true"] {\n  background: var(--wb-active);\n  color: var(--wb-fg);\n}\n\n.wb-link {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  padding: 0;\n  border: 0;\n  background: transparent;\n  color: var(--wb-accent);\n  font-size: inherit;\n  cursor: pointer;\n  white-space: nowrap;\n}\n\n.wb-link:hover {\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n/* ------------------------------- banners ------------------------------- */\n\n.wb-banner {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 8px 12px;\n  border: 1px solid transparent;\n  border-radius: var(--wb-radius-md);\n  background: var(--wb-surface-2);\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.5;\n}\n\n.wb-banner__icon {\n  flex: none;\n  margin-top: 1px;\n}\n\n.wb-banner__text {\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.wb-banner__action {\n  flex: none;\n}\n\n.wb-banner--error {\n  border-color: color-mix(in srgb, var(--wb-danger) 34%, transparent);\n  background: var(--wb-danger-soft);\n}\n\n.wb-banner--error .wb-banner__icon {\n  color: var(--wb-danger);\n}\n\n.wb-banner--warn {\n  border-color: color-mix(in srgb, var(--wb-warn) 34%, transparent);\n  background: var(--wb-warn-soft);\n}\n\n.wb-banner--warn .wb-banner__icon {\n  color: var(--wb-warn);\n}\n\n.wb-banner--ok {\n  border-color: color-mix(in srgb, var(--wb-ok) 30%, transparent);\n  background: var(--wb-ok-soft);\n}\n\n.wb-banner--ok .wb-banner__icon {\n  color: var(--wb-ok);\n}\n\n.wb-banner--info {\n  border-color: var(--wb-border);\n  background: var(--wb-surface-2);\n}\n\n.wb-banner--info .wb-banner__icon {\n  color: var(--wb-fg-2);\n}\n\n/* -------------------------------- empty -------------------------------- */\n\n.wb-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 40px 20px;\n  text-align: center;\n  color: var(--wb-fg-2);\n}\n\n.wb-empty--compact {\n  padding: 24px 16px;\n}\n\n.wb-empty__icon {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 32px;\n  height: 32px;\n  margin-bottom: 4px;\n  color: var(--wb-muted);\n}\n\n.wb-empty__title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: var(--wb-weight-strong);\n}\n\n.wb-empty__hint {\n  margin: 0;\n  max-width: 46ch;\n  color: var(--wb-muted);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.6;\n}\n\n.wb-empty__action {\n  margin-top: 10px;\n}\n\n/* ------------------------------- surfaces ------------------------------ */\n\n.wb-surface {\n  background: var(--wb-surface);\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  min-width: 0;\n}\n\n.wb-section-title {\n  margin: 0;\n  color: var(--wb-fg);\n  font-size: var(--wb-fs-md);\n  font-weight: var(--wb-weight-strong);\n  line-height: 1.4;\n}\n\n.wb-muted {\n  color: var(--wb-muted);\n}\n\n.wb-skeleton {\n  border-radius: var(--wb-radius-sm);\n  background: linear-gradient(90deg, var(--wb-surface-2) 25%, var(--wb-surface) 50%, var(--wb-surface-2) 75%);\n  background-size: 200% 100%;\n  animation: wb-shimmer 1.4s ease-in-out infinite;\n}\n\n.wb-skeleton-row {\n  height: 14px;\n  margin: 10px 0;\n}\n\n@keyframes wb-shimmer {\n  from {\n    background-position: 200% 0;\n  }\n  to {\n    background-position: -200% 0;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .wb-skeleton {\n    animation: none;\n  }\n}\n\n/* ------------------------------ info help ------------------------------ */\n\n.wb-help {\n  position: relative;\n  display: inline-flex;\n}\n\n.wb-help > summary {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  border-radius: 50%;\n  color: var(--wb-muted);\n  cursor: pointer;\n  list-style: none;\n}\n\n.wb-help > summary::-webkit-details-marker {\n  display: none;\n}\n\n.wb-help > summary:hover,\n.wb-help[open] > summary {\n  background: var(--wb-hover);\n  color: var(--wb-fg);\n}\n\n.wb-help__panel {\n  position: absolute;\n  z-index: 20;\n  top: calc(100% + 6px);\n  right: 0;\n  width: min(320px, calc(100vw - 32px));\n  padding: 10px 12px;\n  border: 1px solid var(--wb-border);\n  border-radius: var(--wb-radius-lg);\n  background: var(--wb-surface);\n  box-shadow: var(--wb-elevation);\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n  line-height: 1.65;\n}\n\n.wb-help__panel p {\n  margin: 0 0 6px;\n}\n\n.wb-help__panel p:last-child {\n  margin-bottom: 0;\n}\n\n.wb-help__row {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  margin: 0 0 6px;\n}\n\n.wb-help__row:last-child {\n  margin-bottom: 0;\n}\n\n/* ------------------------------ tabs/filters --------------------------- */\n\n.wb-list-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 12px;\n  flex-wrap: wrap;\n  min-height: 32px;\n  padding: 0 2px;\n  color: var(--wb-fg-2);\n  font-size: var(--wb-fs-sm);\n}\n\n.wb-list-head__meta {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  min-width: 0;\n}\n\n.wb-count {\n  font-variant-numeric: tabular-nums;\n}\n\n/* ------------------------------ page frame ----------------------------- */\n\n.wb-frame {\n  width: 100%;\n  max-width: 1200px;\n  margin: 0 auto;\n  padding: 18px clamp(12px, 2.2vw, 28px) 28px;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  min-width: 0;\n}\n\n@media (max-width: 640px) {\n  .wb-frame {\n    padding: 14px 12px 22px;\n    gap: 12px;\n  }\n\n  .wb-header__title {\n    font-size: 18px;\n  }\n\n  .wb-search {\n    flex-basis: 100%;\n    max-width: none;\n  }\n}\n';

// shared/workbench-ui/client/ui.tsx
var import_jsx_runtime = require("react/jsx-runtime");
var SHARED_CSS = tokens_default;
function SelectField({
  label,
  value,
  options,
  onChange,
  ariaLabel,
  dataField,
  dataValue,
  disabled = false,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: `wb-select ${disabled ? "is-disabled" : ""} ${className}`.trim(), children: [
    label ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "wb-select__label", children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "select",
      {
        value,
        disabled,
        "aria-label": ariaLabel,
        "data-nwm-field": dataField,
        onChange: (event) => onChange(event.target.value),
        children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: option.value, children: option.label }, option.value))
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconChevronDownOutlineRegular, { size: 14, className: "wb-select__chevron" })
  ] });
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
function SkeletonRows({ rows = 3, label = "\u6B63\u5728\u52A0\u8F7D\u2026" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { role: "status", "aria-live": "polite", "aria-label": label, className: "wb-skeleton-rows", children: Array.from({ length: rows }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-skeleton wb-skeleton-row", style: { width: `${88 - index * 12}%` } }, index)) });
}
function InfoHelp({
  label,
  children,
  className = ""
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "details",
    {
      className: `wb-help ${className}`.trim(),
      onKeyDown: (event) => {
        if (event.key !== "Escape") return;
        const details = event.currentTarget;
        if (details.open) {
          details.open = false;
          event.stopPropagation();
        }
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", { "aria-label": label, title: label, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_dsh_client_ui_primitives.IconInfoOutlineRegular, { size: 15 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "wb-help__panel", role: "note", children })
      ]
    }
  );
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

// plugins/workbench-memory/src/client/overview.tsx
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// plugins/workbench-memory/src/client/overview-model.ts
var MEMORY_CATEGORIES = [
  {
    key: "profile",
    label: "\u4E2A\u4EBA\u6863\u6848",
    summary: "\u8EAB\u4EFD\u3001\u7ECF\u5386\u3001\u4EBA\u8BBE\u4E0E\u957F\u671F\u5B9A\u4F4D",
    templates: ["profile", "persona"]
  },
  {
    key: "preference",
    label: "\u4E2A\u4EBA\u504F\u597D",
    summary: "\u5199\u4F5C\u98CE\u683C\u3001\u8868\u8FBE\u8FB9\u754C\u4E0E\u9002\u7528\u4EFB\u52A1",
    templates: ["preference", "writing_rule"]
  },
  {
    key: "business",
    label: "\u4E1A\u52A1\u77E5\u8BC6",
    summary: "\u4EA7\u54C1\u3001\u670D\u52A1\u4E0E\u5BA2\u6237\u4F9D\u636E\uFF0C\u4FDD\u7559\u8D44\u6599\u6765\u6E90",
    templates: ["product_fact", "selling_point", "audience_insight", "knowledge", "decision", "project_state"]
  },
  {
    key: "experience",
    label: "\u80FD\u529B\u7ECF\u9A8C",
    summary: "\u53EF\u590D\u7528\u7684\u7ECF\u9A8C\u590D\u76D8\u4E0E\u6848\u4F8B",
    templates: ["experience", "case"]
  },
  {
    key: "uncategorized",
    label: "\u672A\u5206\u7C7B",
    summary: "\u81EA\u5B9A\u4E49\u6A21\u677F\u6216\u672A\u6807\u8BB0\u6A21\u677F\u7684\u6B63\u5F0F\u8BB0\u5FC6",
    templates: []
  }
];
var OVERVIEW_CATEGORIES = MEMORY_CATEGORIES.filter(
  (category) => category.key !== "uncategorized"
);
var MEMORY_ACTIVITY_LABEL = {
  "document.created": "\u65B0\u5EFA\u8BB0\u5FC6",
  "document.updated": "\u4FEE\u6539\u8BB0\u5FC6",
  "document.archived": "\u5F52\u6863\u8BB0\u5FC6",
  "document.unarchived": "\u6062\u590D\u751F\u6548",
  "document.restored": "\u8FD8\u539F\u7248\u672C",
  "document.deleted": "\u5220\u9664\u8BB0\u5FC6",
  "proposal.created": "\u65B0\u589E\u5F85\u786E\u8BA4\u63D0\u6848",
  "proposal.updated": "\u66F4\u65B0\u5F85\u786E\u8BA4\u63D0\u6848",
  "proposal.accepted": "\u786E\u8BA4\u63D0\u6848\u5E76\u5199\u5165",
  "proposal.rejected": "\u62D2\u7EDD\u63D0\u6848",
  "proposal.conflict": "\u63D0\u6848\u9047\u5230\u7248\u672C\u51B2\u7A81",
  "entity.created": "\u65B0\u5EFA\u4E3B\u4F53",
  "entity.renamed": "\u91CD\u547D\u540D\u4E3B\u4F53",
  "entity.archived": "\u5F52\u6863\u4E3B\u4F53",
  "template.saved": "\u4FDD\u5B58\u6A21\u677F",
  "settings.updated": "\u66F4\u65B0\u8BBE\u7F6E"
};
function memoryCategoryOf(doc) {
  const key = docTemplateKey(doc);
  if (!key) return "uncategorized";
  for (const category of MEMORY_CATEGORIES) {
    if (category.templates.includes(key)) return category.key;
  }
  return "uncategorized";
}
function matchesMemoryFilter(doc, filter) {
  if (filter === "all") return true;
  if (filter === "case") return isExplicitCaseDoc(doc);
  return memoryCategoryOf(doc) === filter;
}
function memoryCategoryLabel(key) {
  if (key === "all") return "\u5168\u90E8\u5206\u7C7B";
  if (key === "case") return "\u4F18\u79C0\u6848\u4F8B";
  return MEMORY_CATEGORIES.find((category) => category.key === key)?.label ?? "\u672A\u5206\u7C7B";
}
function isExplicitCaseDoc(doc) {
  return docTemplateKey(doc) === "case";
}
function docTemplateKey(doc) {
  if (!doc || typeof doc !== "object") return null;
  if (typeof doc.templateKey === "string" && doc.templateKey.trim()) return doc.templateKey.trim();
  if (typeof doc.type === "string" && doc.type.trim()) return doc.type.trim();
  return null;
}
function activityKindLabel(kind) {
  const key = typeof kind === "string" ? kind : "";
  return MEMORY_ACTIVITY_LABEL[key] ?? (key || "\u64CD\u4F5C\u8BB0\u5F55");
}
function isObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function dedupeDocuments(list) {
  if (!Array.isArray(list)) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const doc of list) {
    if (!isObject(doc)) continue;
    const id = typeof doc.id === "string" && doc.id ? doc.id : null;
    if (!id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(doc);
  }
  return out;
}
function emptyCategoryCounts() {
  return { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 };
}
function buildMemoryOverview(snapshot) {
  if (!isObject(snapshot)) {
    return {
      ready: false,
      documents: [],
      categoryCounts: null,
      entries: null,
      archived: null,
      caseStat: { available: false, count: null },
      pending: null,
      updates: { available: false, items: [] },
      recentDocuments: [],
      templates: []
    };
  }
  const docsFieldAvailable = Array.isArray(snapshot.documents);
  const deduped = dedupeDocuments(snapshot.documents);
  const activeDocs = deduped.filter((doc) => doc.status !== "archived" && doc.status !== "removed");
  const archived = docsFieldAvailable ? deduped.filter((doc) => doc.status === "archived").length : null;
  const categoryCounts = docsFieldAvailable ? emptyCategoryCounts() : null;
  if (categoryCounts) {
    for (const doc of activeDocs) categoryCounts[memoryCategoryOf(doc)] += 1;
  }
  const templates = Array.isArray(snapshot.templates) ? snapshot.templates.filter((template) => isObject(template) && typeof template.key === "string").map((template) => ({ key: template.key, name: typeof template.name === "string" ? template.name : template.key })) : [];
  const hasCaseTemplate = templates.some((template) => template.key === "case");
  const markerFieldObserved = deduped.some(
    (doc) => typeof doc.templateKey === "string" && doc.templateKey.trim().length > 0 || typeof doc.type === "string" && doc.type.trim().length > 0
  );
  const caseAvailable = docsFieldAvailable && (hasCaseTemplate || markerFieldObserved);
  const caseCount = caseAvailable ? activeDocs.filter(isExplicitCaseDoc).length : null;
  const pending = Array.isArray(snapshot.proposals) ? snapshot.proposals.filter((proposal) => isObject(proposal) && proposal.status === "pending").length : null;
  const titleById = /* @__PURE__ */ new Map();
  for (const doc of deduped) {
    if (typeof doc.title === "string" && doc.title) titleById.set(doc.id, doc.title);
  }
  const updatesAvailable = Array.isArray(snapshot.activities);
  const updates = updatesAvailable ? snapshot.activities.filter((activity) => isObject(activity)).map((activity, index) => {
    const kind = typeof activity.kind === "string" ? activity.kind : "";
    const documentId = typeof activity.documentId === "string" ? activity.documentId : null;
    return {
      id: typeof activity.id === "string" && activity.id ? activity.id : `activity:${index}`,
      kind,
      kindLabel: activityKindLabel(kind),
      summary: typeof activity.summary === "string" ? activity.summary : "",
      at: typeof activity.at === "string" ? activity.at : null,
      documentId,
      documentTitle: documentId ? titleById.get(documentId) ?? null : null,
      actor: typeof activity.actor === "string" ? activity.actor : null
    };
  }).sort((a, b) => String(b.at ?? "").localeCompare(String(a.at ?? ""))) : [];
  const recentDocuments = [...deduped].sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? ""))).slice(0, 10).map((doc) => ({
    id: doc.id,
    title: typeof doc.title === "string" && doc.title ? doc.title : doc.id,
    revision: typeof doc.revision === "number" ? doc.revision : null,
    updatedAt: typeof doc.updatedAt === "string" ? doc.updatedAt : null,
    status: typeof doc.status === "string" ? doc.status : null,
    templateKey: docTemplateKey(doc)
  }));
  return {
    ready: docsFieldAvailable,
    documents: activeDocs,
    categoryCounts,
    entries: docsFieldAvailable ? activeDocs.length : null,
    archived,
    caseStat: { available: caseAvailable, count: caseCount },
    pending,
    updates: { available: updatesAvailable, items: updates },
    recentDocuments,
    templates
  };
}

// plugins/workbench-memory/src/client/overview.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function formatOverviewTime(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function categoryIcon(key) {
  if (key === "profile") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconUserOutlineRegular, { size: 16 });
  if (key === "preference") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconSlidersTwoOutlineRegular, { size: 16 });
  if (key === "business") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconFolderOpenOutlineRegular, { size: 16 });
  if (key === "experience") return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconSparkleRegular, { size: 16 });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconRefreshOutlineRegular, { size: 16 });
}
function MemoryPageHeader({
  subtitle,
  actions
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "wb-header nwm-page-head", "data-nwm-overview-head": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-header__row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-header__left", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "wb-header__title", children: "\u8BB0\u5FC6" }),
        subtitle ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-header__subtitle", children: subtitle }) : null
      ] }),
      actions ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "wb-header__actions", children: actions }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "wb-header__rule" })
  ] });
}
function MemoryOverview({
  model,
  canCreate = true,
  onStartCreate,
  onOpenEntries,
  onOpenCases,
  onOpenPending,
  onOpenCategory,
  onOpenUpdates,
  refreshError = null,
  onRetry,
  notice = null
}) {
  const entryCount = model.entries;
  const emptyLibrary = entryCount === 0 && (model.pending === null || model.pending === 0);
  const updatesCount = model.updates.available ? model.updates.items.length : null;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nwm-overview", "data-nwm-overview": "", "aria-label": "\u8BB0\u5FC6\u6982\u89C8", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      MemoryPageHeader,
      {
        subtitle: "AI \u5B66\u5230\u7684\u504F\u597D\u3001\u4E8B\u5B9E\u4E0E\u7ECF\u9A8C",
        actions: canCreate ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          import_dsh_client_ui_primitives2.Button,
          {
            variant: "primary",
            size: "md",
            "data-nwm-action": "new-memory",
            onClick: onStartCreate,
            icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconPlusOutlineRegular, { size: 16 }),
            children: entryCount === 0 ? "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6" : "\u65B0\u5EFA\u8BB0\u5FC6"
          }
        ) : null
      }
    ),
    refreshError ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      Banner,
      {
        tone: "error",
        role: "alert",
        "data-nwm-overview-error": "",
        action: onRetry ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "outline", size: "sm", onClick: onRetry, children: "\u91CD\u8BD5" }) : null,
        children: [
          "\u5237\u65B0\u5931\u8D25\uFF1A",
          refreshError
        ]
      }
    ) : null,
    notice ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Banner, { tone: "info", role: "status", "data-nwm-overview-notice": "", children: notice }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nwm-ov-stats", "data-nwm-ov-stats": "", role: "group", "aria-label": "\u8BB0\u5FC6\u6570\u91CF\u6982\u89C8", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nwm-ov-stat",
          "data-nwm-stat": "entries",
          onClick: onOpenEntries,
          disabled: model.entries === null,
          "aria-label": model.entries === null ? "\u8BB0\u5FC6\u6761\u76EE\u6682\u4E0D\u53EF\u7528" : `\u8BB0\u5FC6\u6761\u76EE ${model.entries} \u6761\uFF0C\u67E5\u770B\u5217\u8868`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__value", "data-nwm-stat-value": "entries", children: model.entries === null ? "\u2014" : model.entries }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__label", children: "\u8BB0\u5FC6\u6761\u76EE" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__hint", children: model.archived ? `\u53E6\u6709 ${model.archived} \u6761\u5F52\u6863` : "\u751F\u6548\u4E2D\u7684\u6B63\u5F0F\u8BB0\u5FC6" })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nwm-ov-stat",
          "data-nwm-stat": "pending",
          onClick: onOpenPending,
          disabled: model.pending === null,
          "aria-label": model.pending === null ? "\u5F85\u786E\u8BA4\u8BB0\u5FC6\u6682\u4E0D\u53EF\u7528" : `\u5F85\u786E\u8BA4\u8BB0\u5FC6 ${model.pending} \u6761\uFF0C\u67E5\u770B\u63D0\u6848`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__value", "data-nwm-stat-value": "pending", children: model.pending === null ? "\u2014" : model.pending }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__label", children: "\u5F85\u786E\u8BA4" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__hint", children: "\u63A5\u53D7\u540E\u624D\u5199\u5165\u6B63\u5F0F\u5E93" })
          ]
        }
      ),
      model.caseStat.available ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nwm-ov-stat",
          "data-nwm-stat": "cases",
          onClick: onOpenCases,
          "aria-label": `\u4F18\u79C0\u6848\u4F8B ${model.caseStat.count ?? 0} \u6761\uFF0C\u67E5\u770B\u5217\u8868`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__value", "data-nwm-stat-value": "cases", children: model.caseStat.count ?? 0 }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__label", children: "\u4F18\u79C0\u6848\u4F8B" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-stat__hint", children: "\u660E\u786E\u6807\u8BB0\u4E3A\u6848\u4F8B" })
          ]
        }
      ) : null
    ] }),
    emptyLibrary ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nwm-ov-empty-hint", role: "status", "data-nwm-overview-empty": "", children: "\u5F53\u524D\u8FD8\u6CA1\u6709\u6B63\u5F0F\u8BB0\u5FC6\u3002\u53EF\u4EE5\u70B9\u51FB\u300C\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u300D\uFF0C\u6216\u5728\u5BF9\u8BDD\u4E2D\u4EA7\u751F\u7684\u63D0\u6848\u4F1A\u5148\u8FDB\u5165\u300C\u5F85\u786E\u8BA4\u300D\u3002" }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("ul", { className: "nwm-ov-rows", "aria-label": "\u8BB0\u5FC6\u5206\u7C7B", children: [
      OVERVIEW_CATEGORIES.map((category) => {
        const count = model.categoryCounts ? model.categoryCounts[category.key] : null;
        return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "nwm-ov-row",
            "data-nwm-category": category.key,
            onClick: () => onOpenCategory(category.key),
            "aria-label": `${category.label}${count === null ? "" : ` ${count} \u6761`}\uFF0C\u67E5\u770B\u5217\u8868`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__icon", "aria-hidden": "true", children: categoryIcon(category.key) }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nwm-ov-row__copy", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__name", children: category.label }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__desc", children: category.summary })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nwm-ov-row__meta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__count wb-count", children: count === null ? "\u2014" : count }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconChevronRightOutlineRegular, { size: 16, className: "nwm-ov-row__chevron" })
              ] })
            ]
          }
        ) }, category.key);
      }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nwm-ov-row",
          "data-nwm-entry": "updates",
          onClick: onOpenUpdates,
          "aria-label": `\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55${updatesCount === null ? "" : ` ${updatesCount} \u6761`}\uFF0C\u67E5\u770B\u5217\u8868`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__icon", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconRefreshOutlineRegular, { size: 16 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nwm-ov-row__copy", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__name", children: "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55" }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__desc", children: "\u4FEE\u6539\u65F6\u95F4\u3001\u5386\u53F2\u7248\u672C\u4E0E\u5B66\u4E60\u6765\u6E90" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nwm-ov-row__meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-ov-row__count wb-count", children: updatesCount === null ? "\u2014" : updatesCount }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconChevronRightOutlineRegular, { size: 16, className: "nwm-ov-row__chevron" })
            ] })
          ]
        }
      ) })
    ] })
  ] });
}
function MemorySecondaryHeader({
  title,
  subtitle,
  onBack,
  actions
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "wb-header nwm-sub-head", "data-nwm-secondary-head": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-header__row", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-header__left", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: "wb-back nwm-sub-back",
            onClick: onBack,
            "data-nwm-secondary-back": "",
            "aria-label": "\u8FD4\u56DE\u8BB0\u5FC6\u6982\u89C8",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconChevronLeftOutlineRegular, { size: 16 }),
              "\u8FD4\u56DE"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h1", { className: "wb-header__title", children: title }),
        subtitle ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "wb-header__subtitle", children: subtitle }) : null
      ] }),
      actions ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "wb-header__actions", children: actions }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "wb-header__rule" })
  ] });
}
function MemoryLoadingView() {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nwm-overview", "data-nwm-overview-loading": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MemoryPageHeader, {}),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nwm-ov-state", role: "status", "aria-live": "polite", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(SkeletonRows, { rows: 3, label: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "nwm-ov-state__text", children: "\u6B63\u5728\u8BFB\u53D6\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u72B6\u6001\u2026" })
    ] })
  ] });
}
function MemoryErrorView({
  title,
  message,
  onRetry
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nwm-overview", "data-nwm-overview-error-state": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MemoryPageHeader, {}),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nwm-ov-state", role: "alert", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      EmptyState,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconWarningOutlineRegular, { size: 20 }),
        title,
        hint: message,
        action: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "primary", size: "md", onClick: onRetry, "data-nwm-overview-retry": "", children: "\u91CD\u8BD5" })
      }
    ) })
  ] });
}
function MemoryUnconfiguredView({
  locked = false,
  onOpenSetup
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nwm-overview", "data-nwm-overview-unconfigured": "", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MemoryPageHeader, { subtitle: "AI \u5B66\u5230\u7684\u504F\u597D\u3001\u4E8B\u5B9E\u4E0E\u7ECF\u9A8C" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nwm-ov-state", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      EmptyState,
      {
        icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconDatabaseOutlineRegular, { size: 20 }),
        title: "\u8BB0\u5FC6\u5C1A\u672A\u8FDE\u63A5",
        hint: locked ? "\u6570\u636E\u6839\u7531\u5F53\u524D\u7A7A\u95F4\u7684 Host \u914D\u7F6E\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u4F46\u4ECD\u672A\u8FDE\u63A5\u3002\u53EF\u4EE5\u5148\u67E5\u770B\u6765\u6E90\u4E0E\u6821\u9A8C\u7ED3\u679C\u3002" : "\u9009\u62E9\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u6570\u636E\u6839\u540E\uFF0CMyBrain \u6B63\u5F0F\u5E93\u4E0E\u81EA\u52A8\u8BB0\u5FC6\u624D\u80FD\u5F00\u59CB\u5DE5\u4F5C\u3002\u4FDD\u5B58\u524D\u4E0D\u4F1A\u590D\u5236\u6216\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002",
        action: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          import_dsh_client_ui_primitives2.Button,
          {
            variant: "primary",
            size: "md",
            "data-nwm-action": "setup-root",
            onClick: onOpenSetup,
            children: locked ? "\u67E5\u770B\u6570\u636E\u6839\u8BF4\u660E" : "\u8BBE\u7F6E\u8BB0\u5FC6\u4F4D\u7F6E"
          }
        )
      }
    ) })
  ] });
}
function MemoryUpdatesView({
  model,
  onBack,
  onOpenDocument,
  onOpenTraces,
  onOpenSettings,
  onRetry
}) {
  const updates = model.updates;
  const recent = model.recentDocuments;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "nwm-overview nwm-overview--wide", "data-nwm-updates-view": "", "aria-label": "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      MemorySecondaryHeader,
      {
        title: "\u8BB0\u5FC6\u66F4\u65B0\u8BB0\u5F55",
        subtitle: "\u6B63\u5F0F\u8BB0\u5FC6\u7684\u4FEE\u6539\u65F6\u95F4\u3001\u5386\u53F2\u7248\u672C\u4E0E\u5B66\u4E60\u6765\u6E90\uFF1B\u53EC\u56DE\u8BB0\u5F55\u4E0D\u7B49\u4E8E\u4FEE\u6539\u3002",
        onBack,
        actions: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "outline", size: "sm", onClick: onOpenTraces, "data-nwm-updates-open-traces": "", children: "\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.Button, { variant: "outline", size: "sm", onClick: onOpenSettings, "data-nwm-updates-open-settings": "", children: "\u6570\u636E\u6839\u4E0E\u8BBE\u7F6E" })
        ] })
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-surface nwm-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nwm-panel__head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u6700\u8FD1\u4FEE\u6539\u7684\u6B63\u5F0F\u8BB0\u5FC6" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u6765\u81EA MyBrain \u5FEB\u7167\u7684\u6B63\u5F0F\u7248\u672C\u65F6\u95F4\uFF0C\u6309\u66F4\u65B0\u65F6\u95F4\u5012\u5E8F\u3002" })
        ] }),
        onRetry ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          import_dsh_client_ui_primitives2.Button,
          {
            variant: "ghost",
            size: "sm",
            onClick: onRetry,
            icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconRefreshOutlineRegular, { size: 15 }),
            children: "\u5237\u65B0"
          }
        ) : null
      ] }),
      recent.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-nwm-updates-recent-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        EmptyState,
        {
          compact: true,
          icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconDatabaseOutlineRegular, { size: 20 }),
          title: "\u8FD8\u6CA1\u6709\u6B63\u5F0F\u8BB0\u5FC6\u6761\u76EE",
          hint: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u540E\u4F1A\u5728\u8FD9\u91CC\u663E\u793A\u6700\u8FD1\u4FEE\u6539\u7684\u6B63\u5F0F\u7248\u672C\u3002"
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "nwm-update-list", "data-nwm-updates-recent": "", children: recent.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: "nwm-update-row",
          "data-nwm-update-doc": doc.id,
          onClick: () => onOpenDocument(doc.id),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-update-row__title", children: doc.title }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "nwm-update-row__meta", children: [
              doc.revision !== null ? `V${doc.revision}` : "\u2014",
              " \xB7 ",
              formatOverviewTime(doc.updatedAt),
              doc.status === "archived" ? " \xB7 \u5DF2\u5F52\u6863" : ""
            ] })
          ]
        }
      ) }, doc.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "wb-surface nwm-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u64CD\u4F5C\u8BB0\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: "\u6765\u81EA MyBrain \u6D3B\u52A8\u8BB0\u5F55\u7684\u771F\u5B9E\u5199\u5165\u3001\u5BA1\u6838\u4E0E\u8BBE\u7F6E\u53D8\u66F4\uFF0C\u4E0D\u5305\u542B\u53EC\u56DE\u5BA1\u8BA1\u3002" })
      ] }) }),
      !updates.available ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Banner, { tone: "info", role: "status", "data-nwm-updates-unavailable": "", children: "\u5F53\u524D\u5FEB\u7167\u672A\u8FD4\u56DE\u64CD\u4F5C\u8BB0\u5F55\uFF0C\u65E0\u6CD5\u786E\u8BA4\u5199\u5165\u5386\u53F2\uFF1B\u4E0A\u65B9\u4EC5\u5C55\u793A\u6B63\u5F0F\u8BB0\u5FC6\u7684\u6700\u8FD1\u4FEE\u6539\u65F6\u95F4\u3002" }) : updates.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-nwm-updates-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        EmptyState,
        {
          compact: true,
          icon: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconRefreshOutlineRegular, { size: 20 }),
          title: "\u5C1A\u65E0\u6B63\u5F0F\u5199\u5165\u6216\u5BA1\u6838\u8BB0\u5F55",
          hint: "\u5199\u5165\u3001\u63A5\u53D7\u6216\u62D2\u7EDD\u63D0\u6848\u540E\u4F1A\u5728\u8FD9\u91CC\u7559\u4E0B\u6D3B\u52A8\u8BB0\u5F55\u3002"
        }
      ) }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "nwm-update-list", "data-nwm-updates-activity": "", children: updates.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: "nwm-update-item", "data-nwm-update-kind": item.kind, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "nwm-update-item__head", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-update-item__kind", children: item.kindLabel }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "nwm-update-item__time", children: formatOverviewTime(item.at) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "nwm-update-item__summary", children: [
          item.documentTitle ? `\u300C${item.documentTitle}\u300D \xB7 ` : "",
          item.summary || item.kindLabel
        ] })
      ] }, item.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      Banner,
      {
        tone: "info",
        className: "nwm-updates-note",
        action: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "wb-link", onClick: onOpenTraces, children: "\u67E5\u770B\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6" }),
        children: "\u7248\u672C\u5386\u53F2\u4E0E\u4F9D\u636E\u5728\u8BB0\u5FC6\u8BE6\u60C5\u4E2D\u67E5\u770B\uFF1B\u6BCF\u8F6E\u68C0\u7D22/\u643A\u5E26\u8BC1\u636E\u5728\u300C\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6\u300D\u4E2D\u67E5\u770B\u3002\u53EC\u56DE traces \u53EA\u4F5C\u5BA1\u8BA1\uFF0C\u4E0D\u662F\u5BF9\u6B63\u5F0F\u8BB0\u5FC6\u7684\u4FEE\u6539\u3002"
      }
    )
  ] });
}

// plugins/workbench-memory/src/client/index.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
var name = "no996-workbench-memory-client";
var inject = ["slots", "layout"];
var PANEL_KEY = "no996.workbench-memory";
var API_PREFIX = "/api/workbench-memory";
var api = createApiClient(API_PREFIX, {
  networkMessage: "\u65E0\u6CD5\u8FDE\u63A5\u5230\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4\u5B98\u65B9 Host \u4ECD\u5728\u8FD0\u884C\u3002",
  forbiddenMessage: "\u5F53\u524D\u8EAB\u4EFD\u65E0\u6743\u8BBF\u95EE\u8BE5\u8BB0\u5FC6\u6570\u636E\u6839\u3002",
  notFoundMessage: "\u8BB0\u5FC6\u63D2\u4EF6\u8DEF\u7531\u672A\u6302\u8F7D\uFF08404\uFF09\u3002"
});
function describeError(error) {
  return describeWorkbenchError(error);
}
var SCOPE_LABEL = { personal: "\u4E2A\u4EBA", workspace: "\u5DE5\u4F5C\u533A", project: "\u9879\u76EE" };
var SCOPE_HINT = {
  personal: "\u4EC5\u5C5E\u4E8E\u672C\u4EBA\uFF0C\u4E0D\u9ED8\u8BA4\u8DE8\u9879\u76EE\u63D0\u4F9B",
  workspace: "\u5F53\u524D\u5DE5\u4F5C\u533A\u5185\u5171\u7528",
  project: "\u9700\u7ED1\u5B9A\u9879\u76EE ID\uFF0C\u4EC5\u8BE5\u9879\u76EE\u53EF\u7528"
};
var PRIVACY_LABEL = { private: "\u79C1\u5BC6", internal: "\u5DE5\u4F5C\u53F0\u5185\u90E8", public: "\u53EF\u5F15\u7528\u5916\u53D1" };
var AUTHORITY_LABEL = {
  user_confirmed: "\u672C\u4EBA\u786E\u8BA4",
  user_authored: "\u672C\u4EBA\u7F16\u5199",
  imported: "\u5BFC\u5165",
  ai_proposed: "AI \u63D0\u8BAE",
  policy_auto: "\u7B56\u7565\u81EA\u52A8"
};
var ATTRIBUTION_LABEL = { self: "\u672C\u4EBA", quoted: "\u5F15\u7528", derived: "\u6574\u7406", other: "\u5176\u4ED6", ai: "AI" };
var DOC_STATUS_LABEL = { active: "\u751F\u6548\u4E2D", archived: "\u5DF2\u5F52\u6863" };
var PROPOSAL_KIND_LABEL = { new: "\u65B0\u5EFA", update: "\u4FEE\u6539", conflict: "\u51B2\u7A81" };
var PROPOSAL_STATUS_LABEL = { pending: "\u5F85\u786E\u8BA4", accepted: "\u5DF2\u63A5\u53D7", rejected: "\u5DF2\u62D2\u7EDD" };
var OUTCOME_LABEL = { provided: "\u5DF2\u63D0\u4F9B", empty: "\u65E0\u5339\u914D", disabled: "\u5DF2\u5173\u95ED", degraded: "\u964D\u7EA7" };
var OUTCOME_TONE = { provided: "ok", empty: "neutral", disabled: "muted", degraded: "warn" };
var ENGINE_STATE_LABEL = { ready: "\u5C31\u7EEA", degraded: "\u964D\u7EA7" };
var AUTO_STATUS_LABEL = {
  claimed: "\u5DF2\u8BA4\u9886",
  assembled: "\u5DF2\u7EC4\u88C5",
  carried: "\u5DF2\u5B9E\u9645\u643A\u5E26",
  completed: "\u5DF2\u5B8C\u6210",
  aborted: "\u5DF2\u4E2D\u6B62",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7",
  degraded: "\u964D\u7EA7"
};
var AUTO_STATUS_TONE = {
  claimed: "neutral",
  assembled: "accent",
  carried: "ok",
  completed: "ok",
  aborted: "warn",
  failed: "danger",
  skipped: "muted",
  degraded: "warn"
};
var AUTO_OUTCOME_LABEL = {
  assembled: "\u5DF2\u7EC4\u88C5",
  empty: "\u65E0\u547D\u4E2D",
  disabled: "\u5DF2\u5173\u95ED",
  paused: "\u5DF2\u6682\u505C",
  skipped: "\u5DF2\u8DF3\u8FC7",
  degraded: "\u964D\u7EA7"
};
var AUTO_OUTCOME_TONE = {
  assembled: "accent",
  empty: "neutral",
  disabled: "muted",
  paused: "warn",
  skipped: "muted",
  degraded: "danger"
};
var AUTO_STAGE_LABEL = { retrieved: "\u68C0\u7D22\u547D\u4E2D", assembled: "\u5DF2\u7EC4\u88C5", carried: "\u5DF2\u5B9E\u9645\u643A\u5E26" };
var AUTO_STAGE_TONE = { retrieved: "neutral", assembled: "accent", carried: "ok" };
var AUTO_KIND_LABEL = { memory: "\u8BB0\u5FC6", knowledge: "\u77E5\u8BC6\u5E93", note: "\u77ED\u6458\u8BB0" };
var AUTO_AGGREGATE_LABEL = {
  not_requested: "\u672A\u8BF7\u6C42\u5F52\u96C6",
  not_available: "\u4E0D\u53EF\u5F52\u96C6",
  aggregated: "\u5DF2\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\u6536\u96C6\u7BB1",
  duplicate: "\u5DF2\u5F52\u96C6\uFF08\u5E42\u7B49\u53BB\u91CD\uFF09",
  failed: "\u5F52\u96C6\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7\u5F52\u96C6"
};
var AUTO_AGGREGATE_TONE = {
  not_requested: "muted",
  not_available: "warn",
  aggregated: "ok",
  duplicate: "ok",
  failed: "danger",
  skipped: "muted"
};
var AUTO_NOTE_STATE_LABEL = {
  active: "\u751F\u6548\u4E2D",
  stale: "\u6765\u6E90\u5931\u6548\uFF08\u9648\u65E7\uFF09",
  needsReview: "\u5F85\u590D\u6838",
  expired: "\u5DF2\u8FC7\u671F"
};
var AUTO_NOTE_STATE_TONE = { active: "ok", stale: "warn", needsReview: "warn", expired: "muted" };
var AUTO_REASON_LABEL = {
  paused: "\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09",
  not_admitted: "\u672C\u8F6E\u672A\u7EB3\u5165\u81EA\u52A8\u8BB0\u5FC6\uFF08\u5B50\u4EE3\u7406/\u56DE\u653E/\u672A\u8BA4\u9886\uFF09",
  terminal: "\u672C\u8F6E\u5DF2\u7ED3\u675F\uFF0C\u672A\u751F\u6210\u6210\u529F\u6458\u8BB0",
  runtime_context_required: "\u7F3A\u5C11\u539F\u751F\u8FD0\u884C\u4E0A\u4E0B\u6587",
  marker_missing: "\u672A\u5728\u5B9E\u9645\u8BF7\u6C42\u4E2D\u89C2\u5BDF\u5230\u672C\u8F6E\u6807\u8BB0",
  no_items: "\u6CA1\u6709\u53EF\u643A\u5E26\u7684\u6761\u76EE",
  degraded: "\u5F15\u64CE\u964D\u7EA7\uFF0C\u672C\u8F6E\u8DF3\u8FC7",
  unknown_turn: "\u672A\u627E\u5230\u672C\u8F6E\u8BB0\u5F55",
  session_mismatch: "\u4F1A\u8BDD\u4E0D\u5339\u914D",
  auto_aggregate_off: "\u5168\u5C40\u5F52\u96C6\u5F00\u5173\u5173\u95ED\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09",
  session_not_enabled: "\u672C\u4F1A\u8BDD\u672A\u5F00\u542F\u5F52\u96C6",
  no_short_note: "\u672C\u8F6E\u6CA1\u6709\u77ED\u6458\u8BB0",
  no_knowledge_provider: "\u77E5\u8BC6\u5E93\u4E0D\u53EF\u7528",
  duplicate: "\u5DF2\u5B58\u5728\uFF08\u5E42\u7B49\u53BB\u91CD\uFF09",
  provider_error: "\u77E5\u8BC6\u5E93\u5F52\u96C6\u9519\u8BEF",
  offer_failed: "\u77E5\u8BC6\u5E93\u62D2\u6536\u5F52\u96C6",
  not_requested: "\u672A\u8BF7\u6C42",
  completed: "\u6B63\u5E38\u5B8C\u6210",
  aborted: "\u5DF2\u4E2D\u6B62",
  failed: "\u5931\u8D25",
  skipped: "\u5DF2\u8DF3\u8FC7"
};
var ROOT_SOURCE_LABEL = {
  config: "Host \u914D\u7F6E\u6CE8\u5165 \xB7 config.dataRoot",
  "env:WORKBENCH_MEMORY_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_MEMORY_DATA_ROOT",
  "env:WORKBENCH_DATA_ROOT": "\u73AF\u5883\u53D8\u91CF \xB7 WORKBENCH_DATA_ROOT",
  settings: "\u63D2\u4EF6\u8BBE\u7F6E \xB7 \u5DF2\u6301\u4E45\u5316\u5230 Host \u8BBE\u7F6E\u6587\u4EF6"
};
var ROOT_ERROR_MESSAGE = {
  DATA_ROOT_UNCONFIGURED: "\u5F53\u524D Host \u5C1A\u672A\u914D\u7F6E\u8BB0\u5FC6\u6570\u636E\u6839\u3002",
  DATA_ROOT_NOT_ABSOLUTE: "\u6570\u636E\u6839\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\uFF08\u4F8B\u5982 D:\\workbench-data\uFF09\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_UNSAFE: "\u6570\u636E\u6839\u4E0D\u80FD\u662F\u78C1\u76D8\u6839\u3001\u7528\u6237\u4E3B\u76EE\u5F55\u6216 DSH_HOME \u672C\u8EAB\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_MYBRAIN: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E MyBrain \u6295\u5F71\u76EE\u5F55\u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_ENGINE: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E workbench/memory-engine \u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  DATA_ROOT_INSIDE_KNOWLEDGE: "\u6570\u636E\u6839\u4E0D\u80FD\u4F4D\u4E8E\u77E5\u8BC6\u5E93\u6839\uFF08\u8D85\u7EA7AI\u52A9\u7406 / .no996 \u72B6\u6001\uFF09\u5185\uFF0C\u5DF2\u62D2\u7EDD\u8BBF\u95EE\u3002",
  SETTINGS_DIR_NOT_ABSOLUTE: "\u63D2\u4EF6\u8BBE\u7F6E\u76EE\u5F55\u5FC5\u987B\u662F\u7EDD\u5BF9\u8DEF\u5F84\u3002",
  SETTINGS_DIR_UNSAFE: "\u63D2\u4EF6\u8BBE\u7F6E\u76EE\u5F55\u4E0D\u80FD\u662F\u78C1\u76D8\u6839\u3002",
  SETTINGS_READ_FAILED: "\u8BFB\u53D6\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\u5931\u8D25\uFF0C\u8BF7\u5728 Host \u4FA7\u68C0\u67E5\u6743\u9650\u3002",
  SETTINGS_INVALID: "\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\u5185\u5BB9\u4E0D\u5408\u6CD5\uFF0C\u53EF\u901A\u8FC7\u4E0B\u65B9\u91CD\u65B0\u586B\u5199\u6570\u636E\u6839\u4FEE\u590D\u3002",
  SERVICE_INIT_FAILED: "\u8BB0\u5FC6\u670D\u52A1\u521D\u59CB\u5316\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6839\u4E0E\u6587\u4EF6\u6743\u9650\u3002"
};
var pendingIntent = null;
var intentListeners = /* @__PURE__ */ new Set();
function publishIntent(intent) {
  pendingIntent = intent;
  for (const listener of [...intentListeners]) {
    try {
      listener(intent);
    } catch {
    }
  }
}
function takePendingIntent() {
  const intent = pendingIntent;
  pendingIntent = null;
  return intent;
}
var autoSignalListeners = /* @__PURE__ */ new Set();
function publishAutoSignal(signal) {
  for (const listener of [...autoSignalListeners]) {
    try {
      listener(signal);
    } catch {
    }
  }
}
function subscribeAutoSignal(listener) {
  autoSignalListeners.add(listener);
  return () => {
    autoSignalListeners.delete(listener);
  };
}
async function fetchAutoOverview(sessionId) {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
  return api(`/auto/overview${query}`);
}
function AutoReasonCode({ code }) {
  if (!code) return null;
  const known = Object.prototype.hasOwnProperty.call(AUTO_REASON_LABEL, code);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    known ? AUTO_REASON_LABEL[code] : code,
    known ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("code", { className: "nwm-auto-code", children: [
      " ",
      code
    ] }) : null
  ] });
}
function autoTurnTimestamp(turn) {
  return String(turn?.claimedAt ?? turn?.createdAt ?? "");
}
function latestAutoTurn(turns) {
  const list = Array.isArray(turns) ? turns.filter((turn) => turn && typeof turn === "object") : [];
  if (list.length === 0) return null;
  return [...list].sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a)))[0];
}
function autoStageCounts(turn) {
  const items = Array.isArray(turn?.items) ? turn.items.filter((item) => item && typeof item === "object") : [];
  let retrieved = items.length;
  if (Array.isArray(turn?.retrieved)) {
    const keys = /* @__PURE__ */ new Set();
    for (const item of [...turn.retrieved, ...items]) {
      if (!item || typeof item !== "object") continue;
      keys.add(`${item.kind ?? ""}:${item.sourceKey ?? item.rel ?? item.id ?? ""}`);
    }
    retrieved = Math.max(items.length, keys.size);
  }
  const assembled = items.filter((item) => item.stage === "assembled" || item.stage === "carried").length;
  const carried = items.filter((item) => item.stage === "carried").length;
  const referencedArray = Array.isArray(turn?.referenced) ? turn.referenced.length : 0;
  const referencedFlags = items.filter((item) => item.referenced === true).length;
  return { retrieved, assembled, carried, referenced: Math.max(referencedArray, referencedFlags) };
}
function receiptAttachments(receipt) {
  return Array.isArray(receipt?.attachments) ? receipt.attachments.filter((item) => item && typeof item === "object") : [];
}
function receiptEffectiveStatus(receipt) {
  if (receipt?.status === "delivered" && receiptAttachments(receipt).length > 0) return "delivered";
  return "failed";
}
function receiptFailureText(receipt) {
  if (receipt?.failureReason) return String(receipt.failureReason);
  if (receipt?.status === "delivered" && receiptAttachments(receipt).length === 0) {
    return "\u6210\u529F\u56DE\u6267\u7F3A\u5C11\u771F\u5B9E\u9644\u4EF6\u5F15\u7528\uFF0C\u4E0D\u7B97\u4EA4\u4ED8";
  }
  if (receipt?.status === "failed") return "\u5DE5\u5177\u672A\u8FD4\u56DE\u53EF\u4EA4\u4ED8\u7ED3\u679C\uFF08\u672A\u63D0\u4F9B\u5931\u8D25\u539F\u56E0\uFF09";
  return null;
}
function collectReviewSources(overview) {
  const found = [];
  const seen = /* @__PURE__ */ new Set();
  const add = (source, fallbackState) => {
    if (!source || typeof source !== "object") return;
    const key = `${source.id ?? ""}:${source.rel ?? ""}:${source.sourceKey ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({
      sourceKey: source.sourceKey ?? null,
      id: source.id ?? null,
      rel: source.rel ?? source.sourceKey ?? null,
      title: source.title || source.rel || source.id || "\u672A\u547D\u540D\u77E5\u8BC6\u6E90",
      state: typeof source.state === "string" ? source.state : fallbackState,
      stale: source.stale === true,
      needsReview: source.needsReview === true,
      reason: source.reason ?? null
    });
  };
  const sourceRecords = Array.isArray(overview?.sources) ? overview.sources : overview?.sources && typeof overview.sources === "object" ? Object.values(overview.sources) : [];
  if (sourceRecords.length > 0) {
    for (const source of sourceRecords) {
      if (!source || typeof source !== "object") continue;
      const state = typeof source.state === "string" ? source.state : "";
      const flagged = source.needsReview === true || source.stale === true || source.available === false || ["stale", "missing", "unavailable", "needsReview", "invalid"].includes(state);
      if (flagged) add(source);
    }
  }
  const turns = Array.isArray(overview?.turns) ? overview.turns : [];
  for (const turn of turns) {
    for (const list of [turn?.items, turn?.retrieved]) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item || item.kind !== "knowledge") continue;
        if (item.stale !== true && item.needsReview !== true) continue;
        add(item, item.stale === true ? "stale" : "needsReview");
      }
    }
  }
  return found;
}
function reviewSourceBadge(source) {
  if (source.state === "missing") return "\u6765\u6E90\u7F3A\u5931";
  if (source.state === "unavailable") return "\u6765\u6E90\u4E0D\u53EF\u7528";
  if (source.state === "stale" || source.stale === true) return "\u6765\u6E90\u5DF2\u5931\u6548";
  if (source.state === "needsReview" || source.needsReview === true) return "\u5F85\u590D\u6838";
  return "\u5F85\u590D\u6838";
}
function isBindableSessionId(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
}
function formatTime(iso) {
  if (!iso) return "\u2014";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function formatChars(count, total) {
  return `${count} / ${total} \u5B57\u7B26`;
}
function describeScope(scope) {
  return [
    scope?.personaId ? `persona=${scope.personaId}` : null,
    scope?.productId ? `product=${scope.productId}` : null,
    scope?.channel ? `channel=${scope.channel}` : null,
    scope?.projectId ? `project=${scope.projectId}` : null
  ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09";
}
function truncate(text, max) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max)}\u2026` : clean;
}
function MemoryGlyph({ size = 18 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("rect", { x: "4", y: "3", width: "16", height: "18", rx: "3.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M8.5 8h7M8.5 12h7M8.5 16h4.5" })
  ] });
}
function Badge({ tone = "neutral", children }) {
  const sharedTone = tone === "muted" ? "neutral" : tone;
  const toneClass = sharedTone === "neutral" ? "" : `wb-chip--${sharedTone}`;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `wb-chip nwm-badge ${toneClass} ${tone === "muted" ? "nwm-badge--muted" : ""}`.trim(), children });
}
function EmptyBlock({
  title,
  hint,
  action,
  icon
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    EmptyState,
    {
      icon: icon ?? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconDatabaseOutlineRegular, { size: 20 }),
      title,
      hint,
      action
    }
  );
}
function AutoStageChain({ turn }) {
  const counts = autoStageCounts(turn);
  const steps = [
    { key: "retrieved", label: "\u68C0\u7D22\u547D\u4E2D" },
    { key: "assembled", label: "\u5DF2\u7EC4\u88C5" },
    { key: "carried", label: "\u5DF2\u5B9E\u9645\u643A\u5E26" },
    { key: "referenced", label: "\u56DE\u7B54\u5F15\u7528" }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "div",
    {
      className: "nwm-auto-chain",
      "data-nwm-auto-chain": "",
      role: "group",
      "aria-label": `\u672C\u8F6E\u9636\u6BB5\u8BC1\u636E\uFF1A\u68C0\u7D22\u547D\u4E2D ${counts.retrieved}\uFF0C\u5DF2\u7EC4\u88C5 ${counts.assembled}\uFF0C\u5DF2\u5B9E\u9645\u643A\u5E26 ${counts.carried}\uFF0C\u56DE\u7B54\u5F15\u7528 ${counts.referenced}`,
      children: steps.map((step, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_react2.Fragment, { children: [
        index > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-chain__arrow", "aria-hidden": "true", children: "\u2192" }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: `nwm-auto-chain__step nwm-auto-chain__step--${step.key}`, "data-nwm-stage": step.key, children: [
          step.label,
          " ",
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { "data-nwm-count": step.key, children: counts[step.key] })
        ] })
      ] }, step.key))
    }
  );
}
function AutoTurnItems({ turn, emptyHint }) {
  const items = Array.isArray(turn?.items) ? turn.items.filter((item) => item && typeof item === "object") : [];
  if (items.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-auto-empty-line", children: emptyHint });
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-auto-items", "data-nwm-auto-items": "", children: items.map((item, index) => {
    const chars = Number.isFinite(Number(item.chars)) ? Number(item.chars) : 0;
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "li",
      {
        className: "nwm-auto-item",
        "data-nwm-auto-item": item.kind ?? "unknown",
        "data-nwm-item-id": item.id ?? "",
        "data-nwm-item-stage": item.stage ?? "",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-item__head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_STAGE_TONE[item.stage] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-item-stage-label": "", children: AUTO_STAGE_LABEL[item.stage] ?? item.stage ?? "\u2014" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-item__title", children: item.title || item.id || "\u672A\u547D\u540D\u6761\u76EE" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-item__meta", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: AUTO_KIND_LABEL[item.kind] ?? item.kind ?? "\u6761\u76EE" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { "data-nwm-item-chars": chars, children: [
              chars,
              " \u5B57\u7B26"
            ] }),
            item.stale === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u6765\u6E90\u5DF2\u5931\u6548" }) : null,
            item.needsReview === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u5F85\u590D\u6838" }) : null,
            item.referenced === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "ok", children: "\u56DE\u7B54\u5DF2\u5F15\u7528" }) : null
          ] }),
          item.rel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { className: "nwm-auto-item__id", children: item.rel }) : null
        ]
      },
      `${item.kind ?? "item"}:${item.id ?? index}:${index}`
    );
  }) });
}
function AutoOutcomeNote({ turn }) {
  const outcome = turn?.recallOutcome;
  if (outcome === "paused") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--warn", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "paused", children: "\u672C\u8F6E\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF1A\u672A\u53EC\u56DE\u3001\u672A\u751F\u6210\u6458\u8BB0\u3001\u672A\u5F52\u96C6\u3002" });
  }
  if (outcome === "skipped") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "skipped", children: "\u672C\u8F6E\u5DF2\u8DF3\u8FC7\u81EA\u52A8\u8BB0\u5FC6\uFF1A\u672A\u7EB3\u5165\u5B50\u4EE3\u7406/\u56DE\u653E/\u672A\u8BA4\u9886\u7B49\u4E0D\u9002\u7528\u8F6E\u6B21\u3002" });
  }
  if (outcome === "disabled") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "disabled", children: "\u672C\u8F6E\u81EA\u52A8\u53EC\u56DE\u5DF2\u5173\u95ED\uFF08\u957F\u671F\u8BBE\u7F6E autoRecall=false\uFF09\u3002" });
  }
  if (outcome === "degraded") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--danger", role: "status", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "degraded", children: "\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u964D\u7EA7\uFF1A\u672A\u963B\u65AD\u6B63\u5E38\u5BF9\u8BDD\uFF0C\u672C\u8F6E\u6CA1\u6709\u643A\u5E26\u8BB0\u5FC6\uFF1B\u8BF7\u67E5\u770B\u7ED3\u675F\u539F\u56E0\u6216\u7A0D\u540E\u91CD\u8BD5\u4E0B\u4E00\u8F6E\u3002" });
  }
  if (outcome === "empty") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--muted", "data-nwm-reason": "outcome", "data-nwm-outcome-reason": "empty", children: "\u672C\u8F6E\u68C0\u7D22\u65E0\u547D\u4E2D\uFF0C\u672A\u7EC4\u88C5\u4E5F\u672A\u643A\u5E26\u4EFB\u4F55\u6761\u76EE\u3002" });
  }
  return null;
}
function AutoAggregateLine({ aggregate, compact = true }) {
  if (!aggregate || typeof aggregate !== "object") {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-muted", children: "\u5C1A\u65E0\u5F52\u96C6\u8BB0\u5F55" });
  }
  const state = String(aggregate.state ?? "not_requested");
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-auto-aggregate", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_AGGREGATE_TONE[state] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-aggregate-state": state, children: AUTO_AGGREGATE_LABEL[state] ?? state }) }),
    aggregate.reason ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-auto-muted", "data-nwm-aggregate-reason": aggregate.reason, children: [
      " ",
      "\u539F\u56E0\uFF1A",
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoReasonCode, { code: aggregate.reason })
    ] }) : null,
    !compact && aggregate.rel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { className: "nwm-auto-item__id", "data-nwm-aggregate-rel": aggregate.rel, children: aggregate.rel }) : null
  ] });
}
function autoFormFromSettings(settings, fallback) {
  const base = fallback ?? { autoRecall: true, shortNotes: true, autoAggregate: false, retentionDays: "7" };
  if (!settings || typeof settings !== "object") return { ...base };
  const days = Number(settings.retentionDays);
  return {
    autoRecall: typeof settings.autoRecall === "boolean" ? settings.autoRecall : base.autoRecall,
    shortNotes: typeof settings.shortNotes === "boolean" ? settings.shortNotes : base.shortNotes,
    autoAggregate: typeof settings.autoAggregate === "boolean" ? settings.autoAggregate : base.autoAggregate,
    retentionDays: Number.isInteger(days) && days >= 1 && days <= 365 ? String(days) : base.retentionDays
  };
}
function SetupView({
  meta,
  busy = false,
  locked = false,
  error = null,
  onSave,
  onCancel
}) {
  const [value, setValue] = (0, import_react2.useState)(typeof meta?.dataRoot === "string" ? meta.dataRoot : "");
  const storeUnavailable = meta?.settingsStoreAvailable === false || Boolean(meta?.settingsStoreError);
  const rootErrorCode = typeof meta?.rootError === "string" ? meta.rootError : null;
  const disabled = busy || storeUnavailable || locked;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-setup", "data-nwm-setup": "", "data-nwm-root-locked": locked ? "" : void 0, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-header nwm-setup__head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-header__row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-header__left", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-eyebrow", children: "\u6570\u636E\u6839\u8BBE\u7F6E" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { className: "wb-header__title", children: locked ? "\u8BB0\u5FC6\u6570\u636E\u6839\u7531 Host \u9501\u5B9A" : meta?.configured ? "\u66F4\u6539\u8BB0\u5FC6\u6570\u636E\u6839" : "\u8FDE\u63A5\u8BB0\u5FC6\u6570\u636E\u6839" })
        ] }),
        onCancel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-header__actions", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "ghost", size: "sm", onClick: onCancel, disabled: busy, children: "\u53D6\u6D88" }) }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "wb-header__rule" })
    ] }),
    locked ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-setup__text", children: "\u5F53\u524D\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u884C\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u63D2\u4EF6\u9762\u677F\u53EA\u8BFB\u5C55\u793A\u6765\u6E90\u4E0E\u539F\u56E0\uFF0C\u4E0D\u80FD\u5728\u8FD9\u91CC\u4FEE\u6539\uFF1B\u8BF7\u8C03\u6574\u542F\u52A8\u53C2\u6570\u6216\u73AF\u5883\u53D8\u91CF\u540E\u91CD\u542F\u5F53\u524D\u7A7A\u95F4 Host\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6765\u6E90" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u72B6\u6001" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: meta?.configured ? "\u5DF2\u8FDE\u63A5\uFF08\u53EA\u8BFB\u5C55\u793A\uFF09" : "\u672A\u8FDE\u63A5" })
        ] }),
        rootErrorCode && rootErrorCode !== "DATA_ROOT_UNCONFIGURED" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u539F\u56E0" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: ROOT_ERROR_MESSAGE[rootErrorCode] ?? "\u6570\u636E\u6839\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u8BF7\u68C0\u67E5 Host \u914D\u7F6E\u3002" })
        ] }) : null
      ] })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-setup__text", children: [
        "\u586B\u5199\u5F53\u524D\u7A7A\u95F4\u7684\u8BB0\u5FC6\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84\u3002\u4FDD\u5B58\u540E\u7531 Host \u6821\u9A8C\u5E76\u6301\u4E45\u5316\u5230\u63D2\u4EF6\u8BBE\u7F6E\u6587\u4EF6\uFF08",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "no996-workbench-memory.json" }),
        "\uFF09\uFF0C\u968F\u540E\u91CD\u5EFA MyBrain \u4E0E No996 Memory Engine \u8FDE\u63A5\uFF1B\u4E0D\u4F1A\u590D\u5236\u6216\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002"
      ] }),
      storeUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", "data-nwm-store-unavailable": "", children: [
        "Host \u672A\u63D0\u4F9B\u8BBE\u7F6E\u5B58\u50A8\u76EE\u5F55\uFF1A\u9700\u8981\u663E\u5F0F ",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "DSH_HOME" }),
        "\uFF08\u5199\u5165\u5176\u4E0B ",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "plugin-data/" }),
        "\uFF09\u6216 ",
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "NO996_MEMORY_SETTINGS_DIR" }),
        "\u3002 \u5F53\u524D\u65E0\u6CD5\u4ECE\u754C\u9762\u6301\u4E45\u5316\u6570\u636E\u6839\uFF0C\u8BF7\u7531\u542F\u52A8\u5668\u6CE8\u5165\u73AF\u5883\u53D8\u91CF\u6216\u914D\u7F6E Host \u914D\u7F6E\u884C\u3002"
      ] }) : null,
      rootErrorCode && rootErrorCode !== "DATA_ROOT_UNCONFIGURED" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", "data-nwm-root-error": rootErrorCode, children: [
        "\u5F53\u524D\u6570\u636E\u6839\u4E0D\u53EF\u7528\uFF1A",
        ROOT_ERROR_MESSAGE[rootErrorCode] ?? "\u6821\u9A8C\u672A\u901A\u8FC7\u3002"
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "form",
        {
          className: "nwm-form nwm-setup__form",
          onSubmit: (event) => {
            event.preventDefault();
            if (disabled) return;
            const next = value.trim();
            if (!next) return;
            onSave?.(next);
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84 *" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "input",
                {
                  "data-nwm-field": "data-root",
                  value,
                  onChange: (event) => setValue(event.target.value),
                  placeholder: "\u4F8B\u5982 D:\\workbench\\space-data",
                  spellCheck: false,
                  autoComplete: "off",
                  disabled
                }
              )
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-form__actions", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: "\u6821\u9A8C\u901A\u8FC7\u540E\u5199\u5165 Host \u8BBE\u7F6E\u5E76\u7ACB\u5373\u91CD\u65B0\u8FDE\u63A5\uFF1B\u76F8\u5BF9\u8DEF\u5F84\u3001\u78C1\u76D8\u6839\u3001HOME / DSH_HOME\u3001MyBrain\u3001workbench/memory-engine \u4E0E\u77E5\u8BC6\u5E93\u76EE\u5F55\u4F1A\u88AB\u62D2\u7EDD\u3002" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                import_dsh_client_ui_primitives3.Button,
                {
                  type: "submit",
                  variant: "primary",
                  size: "md",
                  "data-nwm-action": "save-config",
                  disabled: disabled || value.trim().length === 0,
                  children: busy ? "\u4FDD\u5B58\u5E76\u8FDE\u63A5\u4E2D\u2026" : "\u4FDD\u5B58\u5E76\u8FDE\u63A5"
                }
              )
            ] })
          ]
        }
      )
    ] }),
    error ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", "data-nwm-config-error": "", children: error }) : null
  ] });
}
function MemoryPanel() {
  const [meta, setMeta] = (0, import_react2.useState)(null);
  const [metaError, setMetaError] = (0, import_react2.useState)(null);
  const [brainStatus, setBrainStatus] = (0, import_react2.useState)(null);
  const [overview, setOverview] = (0, import_react2.useState)(null);
  const [snapshot, setSnapshot] = (0, import_react2.useState)(null);
  const [loading, setLoading] = (0, import_react2.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react2.useState)(false);
  const [loadError, setLoadError] = (0, import_react2.useState)(null);
  const [dataVersion, setDataVersion] = (0, import_react2.useState)(0);
  const [tab, setTab] = (0, import_react2.useState)("memories");
  const [view, setView] = (0, import_react2.useState)("overview");
  const [query, setQuery] = (0, import_react2.useState)("");
  const [scopeFilter, setScopeFilter] = (0, import_react2.useState)("all");
  const [statusFilter, setStatusFilter] = (0, import_react2.useState)("active");
  const [categoryFilter, setCategoryFilter] = (0, import_react2.useState)("all");
  const [searchResult, setSearchResult] = (0, import_react2.useState)(null);
  const [searching, setSearching] = (0, import_react2.useState)(false);
  const [searchError, setSearchError] = (0, import_react2.useState)(null);
  const [selectedId, setSelectedId] = (0, import_react2.useState)(null);
  const [history, setHistory] = (0, import_react2.useState)(null);
  const [historyLoading, setHistoryLoading] = (0, import_react2.useState)(false);
  const [historyError, setHistoryError] = (0, import_react2.useState)(null);
  const [editor, setEditor] = (0, import_react2.useState)(null);
  const [editorError, setEditorError] = (0, import_react2.useState)(null);
  const [saving, setSaving] = (0, import_react2.useState)(false);
  const [reviewBusy, setReviewBusy] = (0, import_react2.useState)(null);
  const [reviewError, setReviewError] = (0, import_react2.useState)(null);
  const [conflictId, setConflictId] = (0, import_react2.useState)(null);
  const [notice, setNotice] = (0, import_react2.useState)(null);
  const [traceData, setTraceData] = (0, import_react2.useState)(null);
  const [traceLoading, setTraceLoading] = (0, import_react2.useState)(false);
  const [traceError, setTraceError] = (0, import_react2.useState)(null);
  const [bindingConvId, setBindingConvId] = (0, import_react2.useState)("");
  const [bindingResult, setBindingResult] = (0, import_react2.useState)(null);
  const [bindingError, setBindingError] = (0, import_react2.useState)(null);
  const [bindingLoading, setBindingLoading] = (0, import_react2.useState)(false);
  const [configBusy, setConfigBusy] = (0, import_react2.useState)(false);
  const [configError, setConfigError] = (0, import_react2.useState)(null);
  const [showSetup, setShowSetup] = (0, import_react2.useState)(false);
  const [intentTraceId, setIntentTraceId] = (0, import_react2.useState)(null);
  const [intentTurnKey, setIntentTurnKey] = (0, import_react2.useState)(null);
  const [intentTick, setIntentTick] = (0, import_react2.useState)(0);
  const [autoOverview, setAutoOverview] = (0, import_react2.useState)(null);
  const [autoLoading, setAutoLoading] = (0, import_react2.useState)(false);
  const [autoError, setAutoError] = (0, import_react2.useState)(null);
  const [autoForm, setAutoForm] = (0, import_react2.useState)(null);
  const [autoSaveBusy, setAutoSaveBusy] = (0, import_react2.useState)(false);
  const [autoSaveError, setAutoSaveError] = (0, import_react2.useState)(null);
  const [autoNotice, setAutoNotice] = (0, import_react2.useState)(null);
  const [isWide, setIsWide] = (0, import_react2.useState)(
    () => typeof window === "undefined" || typeof window.matchMedia !== "function" ? true : window.matchMedia("(min-width: 900px)").matches
  );
  const panelRef = (0, import_react2.useRef)(null);
  const dataGenRef = (0, import_react2.useRef)(0);
  const autoReqRef = (0, import_react2.useRef)(0);
  const autoFormDirtyRef = (0, import_react2.useRef)(false);
  const aliveRef = (0, import_react2.useRef)(true);
  const returnFocusRef = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const query2 = window.matchMedia("(min-width: 900px)");
    const update = () => setIsWide(query2.matches);
    update();
    query2.addEventListener("change", update);
    return () => query2.removeEventListener("change", update);
  }, []);
  const refreshData = (0, import_react2.useCallback)(async (silent = false, generation) => {
    const gen = generation ?? dataGenRef.current;
    if (silent) setRefreshing(true);
    try {
      const [status, engineOverview, snap] = await Promise.all([
        api("/brain/status"),
        api("/engine/overview"),
        api("/brain/snapshot", { method: "POST", body: {} })
      ]);
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setBrainStatus(status);
      setOverview(engineOverview);
      setSnapshot(snap);
      setLoadError(null);
      setDataVersion((value) => value + 1);
      setSelectedId((current) => {
        if (current && Array.isArray(snap?.documents) && snap.documents.some((doc) => doc.id === current)) return current;
        return null;
      });
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setLoadError(describeError(error));
    } finally {
      if (aliveRef.current && gen === dataGenRef.current && silent) setRefreshing(false);
    }
  }, []);
  const boot = (0, import_react2.useCallback)(async () => {
    const gen = ++dataGenRef.current;
    setLoading(true);
    setMetaError(null);
    setLoadError(null);
    try {
      const info = await api("/meta");
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setMeta(info);
      if (!info.configured) {
        setBrainStatus(null);
        setOverview(null);
        setSnapshot(null);
        setTraceData(null);
        setAutoOverview(null);
        setAutoError(null);
        setAutoForm(null);
        autoFormDirtyRef.current = false;
        return;
      }
      await refreshData(false, gen);
    } catch (error) {
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setMetaError(describeError(error));
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setLoading(false);
    }
  }, [refreshData]);
  (0, import_react2.useEffect)(() => {
    void boot();
  }, [boot]);
  const submitConfig = (0, import_react2.useCallback)(
    async (rawRoot) => {
      setConfigError(null);
      if (!rawRoot) {
        setConfigError("\u8BF7\u586B\u5199\u6570\u636E\u6839\u7EDD\u5BF9\u8DEF\u5F84\u3002");
        return;
      }
      setConfigBusy(true);
      try {
        await api("/config", { method: "POST", body: { dataRoot: rawRoot } });
        if (!aliveRef.current) return;
        dataGenRef.current += 1;
        setConfigError(null);
        setShowSetup(false);
        setSelectedId(null);
        setHistory(null);
        setHistoryError(null);
        setSearchResult(null);
        setSearchError(null);
        setTraceData(null);
        setAutoOverview(null);
        setAutoError(null);
        setAutoForm(null);
        autoFormDirtyRef.current = false;
        setAutoSaveError(null);
        setAutoNotice(null);
        setBindingResult(null);
        setBindingError(null);
        setNotice("\u6570\u636E\u6839\u5DF2\u4FDD\u5B58\uFF0C\u6B63\u5728\u91CD\u65B0\u8BFB\u53D6 MyBrain \u4E0E Memory Engine \u72B6\u6001\u2026");
        await boot();
      } catch (error) {
        if (aliveRef.current) setConfigError(describeError(error));
      } finally {
        if (aliveRef.current) setConfigBusy(false);
      }
    },
    [boot]
  );
  (0, import_react2.useEffect)(() => {
    const applyIntent = (intent) => {
      takePendingIntent();
      if (intent.kind === "pending") {
        setTab("proposals");
        setView("workspace");
        setShowSetup(false);
        setNotice(null);
        setIntentTick((value) => value + 1);
      } else if (intent.kind === "provenance") {
        setTab("traces");
        setView("workspace");
        setShowSetup(false);
        setNotice(null);
        setIntentTraceId(intent.traceId ?? null);
        setIntentTurnKey(intent.turnKey ?? null);
        setIntentTick((value) => value + 1);
      } else if (intent.kind === "setup") {
        setConfigError(null);
        setShowSetup(true);
        setView("settings");
      }
    };
    intentListeners.add(applyIntent);
    const first = takePendingIntent();
    if (first) applyIntent(first);
    return () => {
      intentListeners.delete(applyIntent);
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    if (intentTick === 0 || !meta?.configured) return;
    void refreshData(true);
  }, [intentTick, meta?.configured, refreshData]);
  (0, import_react2.useEffect)(() => {
    if (tab !== "traces" || !intentTraceId && !intentTurnKey) return;
    const timer = setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const nodes = root.querySelectorAll("[data-auto-turn-key], [data-trace-id]");
      for (const node of Array.from(nodes)) {
        const matchTurn = intentTurnKey !== null && node.getAttribute("data-auto-turn-key") === intentTurnKey;
        const matchTrace = intentTraceId !== null && node.getAttribute("data-trace-id") === intentTraceId;
        if (matchTurn || matchTrace) {
          try {
            node.scrollIntoView({ block: "nearest" });
          } catch {
          }
          break;
        }
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [tab, intentTraceId, intentTurnKey, traceData, autoOverview]);
  (0, import_react2.useEffect)(() => {
    if (!meta?.configured) return;
    const q = query.trim();
    if (!q) {
      setSearchResult(null);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let cancelled = false;
    const gen = dataGenRef.current;
    setSearching(true);
    setSearchError(null);
    const timer = setTimeout(async () => {
      try {
        const filters = { status: statusFilter };
        if (scopeFilter !== "all") filters.scope = scopeFilter;
        const result = await api("/brain/search", {
          method: "POST",
          body: { query: q, mode: "current", limit: 50, filters }
        });
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearchResult(result);
      } catch (error) {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) {
          setSearchResult(null);
          setSearchError(describeError(error));
        }
      } finally {
        if (!cancelled && aliveRef.current && gen === dataGenRef.current) setSearching(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, scopeFilter, statusFilter, meta?.configured, dataVersion]);
  const templates = Array.isArray(snapshot?.templates) ? snapshot.templates : [];
  const templateName = (0, import_react2.useCallback)(
    (key) => templates.find((item) => item.key === key)?.name ?? key,
    [templates]
  );
  const documents = (0, import_react2.useMemo)(() => {
    const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : [];
    list.sort((a, b) => String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? "")));
    return list;
  }, [snapshot]);
  const filteredDocuments = (0, import_react2.useMemo)(
    () => documents.filter(
      (doc) => (scopeFilter === "all" || doc.scope === scopeFilter) && (statusFilter === "all" || doc.status === statusFilter) && matchesMemoryFilter(doc, categoryFilter)
    ),
    [documents, scopeFilter, statusFilter, categoryFilter]
  );
  const hasQuery = query.trim().length > 0;
  const listItems = (0, import_react2.useMemo)(() => {
    if (hasQuery) {
      const items = Array.isArray(searchResult?.items) ? searchResult.items : [];
      return items.filter((item) => item?.document && matchesMemoryFilter(item.document, categoryFilter)).map((item) => ({
        doc: item.document,
        snippet: item.snippet,
        matchedIn: item.matchedIn,
        score: item.score
      }));
    }
    return filteredDocuments.map((doc) => ({
      doc,
      snippet: truncate(doc.body, 96),
      matchedIn: null,
      score: null
    }));
  }, [hasQuery, searchResult, filteredDocuments, categoryFilter]);
  const overviewModel = (0, import_react2.useMemo)(() => buildMemoryOverview(snapshot), [snapshot]);
  const selectedDoc = (0, import_react2.useMemo)(() => {
    if (selectedId) {
      const hit = documents.find((doc) => doc.id === selectedId);
      if (hit) return hit;
      const listed = listItems.find((item) => item?.doc?.id === selectedId);
      if (listed?.doc) return listed.doc;
    }
    if (!isWide) return null;
    return listItems[0]?.doc ?? null;
  }, [documents, selectedId, listItems, isWide]);
  const proposals = Array.isArray(snapshot?.proposals) ? snapshot.proposals : [];
  const pendingProposals = (0, import_react2.useMemo)(() => proposals.filter((p) => p.status === "pending"), [proposals]);
  const reviewedProposals = (0, import_react2.useMemo)(
    () => proposals.filter((p) => p.status !== "pending").sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? "").localeCompare(String(a.reviewedAt ?? a.updatedAt ?? ""))).slice(0, 8),
    [proposals]
  );
  const selectDoc = (0, import_react2.useCallback)((id) => {
    setSelectedId(id);
    setHistory(null);
    setHistoryError(null);
    setEditor(null);
    setEditorError(null);
  }, []);
  const openHistory = (0, import_react2.useCallback)(async (docId) => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await api("/brain/history", { method: "POST", body: { id: docId } });
      if (aliveRef.current) setHistory(result);
    } catch (error) {
      if (aliveRef.current) {
        setHistory(null);
        setHistoryError(describeError(error));
      }
    } finally {
      if (aliveRef.current) setHistoryLoading(false);
    }
  }, []);
  const startCreate = (0, import_react2.useCallback)(() => {
    const fallback = templates.some((t) => t.key === "preference") ? "preference" : templates[0]?.key ?? "blank";
    setEditor({
      mode: "create",
      type: fallback,
      title: "",
      body: "",
      scope: "personal",
      projectId: "",
      privacy: "internal",
      tags: "",
      revisionNote: ""
    });
    setEditorError(null);
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("active");
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    setTab("memories");
    setView("workspace");
  }, [templates]);
  const startEdit = (0, import_react2.useCallback)((doc) => {
    setEditor({
      mode: "edit",
      id: doc.id,
      expectedRevision: doc.revision,
      expectedHash: doc.hash,
      type: doc.type,
      title: doc.title ?? "",
      body: doc.body ?? "",
      scope: doc.scope,
      projectId: doc.projectId ?? "",
      privacy: doc.privacy,
      tags: Array.isArray(doc.tags) ? doc.tags.join(", ") : "",
      revisionNote: ""
    });
    setEditorError(null);
  }, []);
  const saveEditor = (0, import_react2.useCallback)(async () => {
    if (!editor) return;
    const title = editor.title.trim();
    if (!title) {
      setEditorError("\u8BF7\u586B\u5199\u6807\u9898\u3002");
      return;
    }
    if (editor.scope === "project" && !editor.projectId.trim()) {
      setEditorError("\u9879\u76EE\u8303\u56F4\u5FC5\u987B\u586B\u5199\u9879\u76EE ID\uFF08projectId\uFF09\u3002");
      return;
    }
    const payload = {
      title,
      body: editor.body,
      scope: editor.scope,
      projectId: editor.scope === "project" ? editor.projectId.trim() : null,
      privacy: editor.privacy,
      tags: editor.tags.split(/[,，\n]/).map((tag) => tag.trim()).filter(Boolean),
      revisionNote: editor.revisionNote.trim()
    };
    if (editor.mode === "create") {
      payload.type = editor.type;
    } else {
      payload.id = editor.id;
      payload.expectedRevision = editor.expectedRevision;
      payload.expectedHash = editor.expectedHash;
    }
    setSaving(true);
    setEditorError(null);
    try {
      const result = await api("/brain/document/save", { method: "POST", body: payload });
      if (!aliveRef.current) return;
      const doc = result?.document;
      setEditor(null);
      setNotice(
        result?.changed ? result?.created ? `\u5DF2\u65B0\u5EFA\u8BB0\u5FC6\u300C${doc?.title ?? title}\u300DV${doc?.revision ?? 1}` : `\u5DF2\u4FDD\u5B58\u300C${doc?.title ?? title}\u300D\u4E3A V${doc?.revision ?? "?"}` : "\u5185\u5BB9\u6CA1\u6709\u53D8\u5316\uFF0C\u672A\u751F\u6210\u65B0\u7248\u672C\u3002"
      );
      if (doc?.id) setSelectedId(doc.id);
      setHistory(null);
      await refreshData(true);
    } catch (error) {
      if (aliveRef.current) setEditorError(describeError(error));
    } finally {
      if (aliveRef.current) setSaving(false);
    }
  }, [editor, refreshData]);
  const reviewProposal = (0, import_react2.useCallback)(
    async (proposal, decision, resolution) => {
      setReviewBusy(`${decision}:${proposal.id}`);
      setReviewError(null);
      setNotice(null);
      try {
        const body = { proposalId: proposal.id, decision };
        if (resolution) body.resolution = resolution;
        const result = await api("/brain/proposal/review", { method: "POST", body });
        if (!aliveRef.current) return;
        if (result?.outcome === "conflict") {
          setConflictId(proposal.id);
          setNotice("\u76EE\u6807\u8BB0\u5FC6\u5DF2\u6709\u65B0\u7248\u672C\uFF1A\u8BF7\u9009\u62E9\u201C\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09\u201D\u6216\u201C\u8986\u76D6\u5F53\u524D\u76EE\u6807\u201D\u3002");
        } else if (result?.outcome === "accepted") {
          setConflictId(null);
          setNotice(`\u5DF2\u63A5\u53D7\u63D0\u6848\uFF0C\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6\u300C${result.document?.title ?? proposal.proposed?.title ?? ""}\u300DV${result.document?.revision ?? "?"}\u3002`);
        } else if (result?.outcome === "rejected") {
          setConflictId(null);
          setNotice("\u5DF2\u62D2\u7EDD\u8BE5\u63D0\u6848\uFF0C\u6B63\u5F0F\u8BB0\u5FC6\u672A\u88AB\u4FEE\u6539\u3002");
        } else {
          setConflictId(null);
          setNotice("\u63D0\u6848\u5DF2\u5904\u7406\u3002");
        }
        await refreshData(true);
      } catch (error) {
        if (aliveRef.current) setReviewError(describeError(error));
      } finally {
        if (aliveRef.current) setReviewBusy(null);
      }
    },
    [refreshData]
  );
  const loadTraces = (0, import_react2.useCallback)(async () => {
    const gen = dataGenRef.current;
    setTraceLoading(true);
    setTraceError(null);
    try {
      const result = await api("/engine/traces", { method: "POST", body: { limit: 30 } });
      if (!aliveRef.current || gen !== dataGenRef.current) return;
      setTraceData({ traces: Array.isArray(result?.traces) ? result.traces : [], total: Number(result?.total ?? 0) });
    } catch (error) {
      if (aliveRef.current && gen === dataGenRef.current) {
        setTraceError(describeError(error));
        setTraceData(null);
      }
    } finally {
      if (aliveRef.current && gen === dataGenRef.current) setTraceLoading(false);
    }
  }, []);
  (0, import_react2.useEffect)(() => {
    if (tab === "traces" && meta?.configured) void loadTraces();
  }, [tab, meta?.configured, loadTraces, intentTick]);
  const loadAutoOverview = (0, import_react2.useCallback)(async (initial = false) => {
    const req = ++autoReqRef.current;
    if (initial) setAutoLoading(true);
    try {
      const result = await fetchAutoOverview();
      if (!aliveRef.current || req !== autoReqRef.current) return;
      setAutoOverview(result ?? null);
      setAutoError(null);
      if (result && typeof result === "object" && !autoFormDirtyRef.current) {
        setAutoForm((current) => autoFormFromSettings(result.settings, current));
      }
    } catch (error) {
      if (aliveRef.current && req === autoReqRef.current) setAutoError(describeError(error));
    } finally {
      if (aliveRef.current && req === autoReqRef.current) setAutoLoading(false);
    }
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!meta?.configured) return;
    autoFormDirtyRef.current = false;
    let ticks = 0;
    let inFlight = false;
    const run = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await loadAutoOverview(false);
      } finally {
        inFlight = false;
      }
    };
    void loadAutoOverview(true);
    const timer = setInterval(() => {
      ticks += 1;
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && ticks % 5 !== 0) return;
      void run();
    }, 2e3);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        ticks = 0;
        void run();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      autoReqRef.current += 1;
    };
  }, [tab, meta?.configured, loadAutoOverview]);
  const saveAutoSettings = (0, import_react2.useCallback)(async () => {
    if (!autoForm || autoSaveBusy) return;
    const days = Number(autoForm.retentionDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setAutoSaveError("\u4FDD\u7559\u5929\u6570\u5FC5\u987B\u662F 1\u2013365 \u7684\u6574\u6570\u3002");
      return;
    }
    setAutoSaveBusy(true);
    setAutoSaveError(null);
    setAutoNotice(null);
    try {
      const body = {
        autoRecall: autoForm.autoRecall,
        shortNotes: autoForm.shortNotes,
        autoAggregate: autoForm.autoAggregate,
        retentionDays: days
      };
      const revision = autoOverview?.settings?.revision;
      if (typeof revision === "number") body.expectedRevision = revision;
      const result = await api("/auto/settings", { method: "POST", body });
      if (!aliveRef.current) return;
      const saved = result?.settings;
      if (saved) {
        setAutoOverview((prev) => prev ? { ...prev, settings: saved } : prev);
        autoFormDirtyRef.current = false;
        setAutoForm((current) => autoFormFromSettings(saved, current));
      }
      setAutoNotice("\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5DF2\u4FDD\u5B58\u3002");
      await loadAutoOverview(false);
    } catch (error) {
      if (aliveRef.current) setAutoSaveError(describeError(error));
    } finally {
      if (aliveRef.current) setAutoSaveBusy(false);
    }
  }, [autoForm, autoSaveBusy, autoOverview?.settings?.revision, loadAutoOverview]);
  const lookupBinding = (0, import_react2.useCallback)(async () => {
    const conversationId = bindingConvId.trim();
    if (!conversationId) {
      setBindingError("\u8BF7\u8F93\u5165\u4F1A\u8BDD ID\u3002");
      setBindingResult(null);
      return;
    }
    setBindingLoading(true);
    setBindingError(null);
    setBindingResult(null);
    try {
      const result = await api("/engine/binding/get", { method: "POST", body: { conversationId } });
      if (aliveRef.current) setBindingResult(result?.binding ?? null);
    } catch (error) {
      if (aliveRef.current) setBindingError(describeError(error));
    } finally {
      if (aliveRef.current) setBindingLoading(false);
    }
  }, [bindingConvId]);
  const manualRefresh = (0, import_react2.useCallback)(async () => {
    if (!meta?.configured) {
      await boot();
      return;
    }
    setNotice(null);
    await refreshData(true);
    if (tab === "traces") await Promise.all([loadTraces(), loadAutoOverview(true)]);
  }, [meta?.configured, boot, refreshData, tab, loadTraces, loadAutoOverview]);
  const configured = Boolean(meta?.configured);
  const overviewFrame = loading || Boolean(metaError) || !configured || Boolean(loadError) && !snapshot || view === "overview" || view === "updates";
  const autoSettings = autoOverview?.settings;
  const autoTurns = Array.isArray(autoOverview?.turns) ? [...autoOverview.turns].filter((turn) => turn && typeof turn === "object").sort((a, b) => autoTurnTimestamp(b).localeCompare(autoTurnTimestamp(a))) : [];
  const autoPaused = autoOverview?.paused === true;
  const autoNativeOnline = autoOverview ? autoOverview.native === true && autoOverview.nativeTurnInjection === true : false;
  const autoKnowledgeAvailable = autoOverview?.knowledgeAvailable === true;
  const autoStatus = autoOverview?.status ?? null;
  const autoEngineState = autoStatus?.state ?? overview?.status?.state;
  const autoEngineVersion = autoStatus?.version ?? overview?.status?.version ?? "0.1.0";
  const autoSettingsRev = autoSettings?.revision ?? overview?.settings?.revision;
  const autoRecallOn = autoOverview?.settings ? autoSettings?.autoRecall !== false : Boolean(overview?.settings?.autoRecall);
  const autoRecallBudget = autoOverview?.settings ? autoSettings?.contextBudget : overview?.settings?.contextBudget;
  const autoRecallItems = autoOverview?.settings ? autoSettings?.maxRecallItems : overview?.settings?.maxRecallItems;
  const settingsForm = autoForm ?? autoFormFromSettings(autoSettings);
  const editAutoForm = (patch) => {
    autoFormDirtyRef.current = true;
    setAutoSaveError(null);
    setAutoNotice(null);
    setAutoForm((current) => ({ ...current ?? autoFormFromSettings(autoSettings), ...patch }));
  };
  const clearFilters = () => {
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("active");
  };
  const clearSearchAndFilters = () => {
    clearFilters();
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
  };
  const backToList = () => {
    setSelectedId(null);
    if (editor) {
      setEditor(null);
      setEditorError(null);
    }
  };
  const detailActive = Boolean(editor || selectedDoc);
  const filtersActive = categoryFilter !== "all" || scopeFilter !== "all" || statusFilter !== "active";
  const showWorkspaceList = listItems.length > 0 && (isWide || !detailActive);
  const backToOverview = () => {
    if (editor?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u8BB0\u5FC6\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u8FD4\u56DE\u6982\u89C8\u4F1A\u4FDD\u7559\u8349\u7A3F\u4F46\u4E0D\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setView("overview");
  };
  const closeSetup = () => {
    setShowSetup(false);
    setConfigError(null);
    setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const selector = meta?.configured ? '[data-nwm-action="edit-config"]' : '[data-nwm-action="setup-root"]';
      const target = root.querySelector(selector);
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
  };
  const openMemories = (filter, focusSelector) => {
    returnFocusRef.current = focusSelector;
    setCategoryFilter(filter);
    setScopeFilter("all");
    setStatusFilter("active");
    setSelectedId(null);
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    if (!editor?.dirty) {
      setEditor(null);
      setEditorError(null);
    }
    setTab("memories");
    setView("workspace");
  };
  const openPendingProposals = () => {
    returnFocusRef.current = '[data-nwm-stat="pending"]';
    setTab("proposals");
    setView("workspace");
  };
  const openUpdates = () => {
    returnFocusRef.current = '[data-nwm-entry="updates"]';
    setView("updates");
  };
  const openDocumentFromUpdates = (id) => {
    if (editor?.dirty && typeof window !== "undefined" && !window.confirm("\u5F53\u524D\u8BB0\u5FC6\u6709\u672A\u4FDD\u5B58\u66F4\u6539\uFF0C\u6253\u5F00\u5176\u4ED6\u6761\u76EE\u5C06\u79BB\u5F00\u5F53\u524D\u8349\u7A3F\u3002\u7EE7\u7EED\u5417\uFF1F")) return;
    setSelectedId(id);
    setEditor(null);
    setEditorError(null);
    setCategoryFilter("all");
    setScopeFilter("all");
    setStatusFilter("all");
    setQuery("");
    setSearchResult(null);
    setSearchError(null);
    setHistory(null);
    setHistoryError(null);
    setTab("memories");
    setView("workspace");
  };
  const openTracesFromUpdates = () => {
    setTab("traces");
    setView("workspace");
  };
  const openSettings = () => {
    setConfigError(null);
    setShowSetup(false);
    setView("settings");
  };
  const workspaceTabs = ["memories", "proposals", "traces"];
  const onWorkspaceTabKeyDown = (event, current) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    const index = workspaceTabs.indexOf(current);
    let nextIndex = index;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % workspaceTabs.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + workspaceTabs.length) % workspaceTabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else nextIndex = workspaceTabs.length - 1;
    event.preventDefault();
    const next = workspaceTabs[nextIndex];
    setTab(next);
    if (typeof document !== "undefined") {
      const target = document.querySelector(`[data-nwm-tab="${next}"]`);
      if (target) {
        try {
          target.focus();
        } catch {
        }
      }
    }
  };
  const handleRootKeyDown = (event) => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (showSetup) {
      event.preventDefault();
      closeSetup();
      return;
    }
    if (view === "overview") return;
    if (view === "workspace" && editor) {
      if (editor.dirty) return;
      event.preventDefault();
      setEditor(null);
      setEditorError(null);
      return;
    }
    event.preventDefault();
    backToOverview();
  };
  (0, import_react2.useEffect)(() => {
    const root = panelRef.current;
    if (!root) return;
    if (view === "overview") {
      const selector = returnFocusRef.current;
      if (!selector) return;
      returnFocusRef.current = null;
      const target = root.querySelector(selector);
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
      return;
    }
    if (view === "workspace" && editor && !editor.loading) {
      const title = root.querySelector('[data-nwm-field="title"]');
      if (title) {
        try {
          title.focus({ preventScroll: true });
        } catch {
        }
        return;
      }
    }
    const back = root.querySelector("[data-nwm-secondary-back]");
    if (back) {
      try {
        back.focus({ preventScroll: true });
      } catch {
      }
    }
  }, [view]);
  (0, import_react2.useEffect)(() => {
    if (!showSetup) return;
    const timer = setTimeout(() => {
      const root = panelRef.current;
      if (!root) return;
      const target = root.querySelector('[data-nwm-field="data-root"]') ?? root.querySelector("[data-nwm-setup] button:not([disabled])");
      if (target) {
        try {
          target.focus({ preventScroll: true });
        } catch {
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [showSetup]);
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "div",
    {
      ref: panelRef,
      className: "nwm-root wb-ui",
      "data-workbench-memory-panel": "",
      "data-nwm-root-source": meta?.rootSource ?? void 0,
      "data-nwm-root-locked": meta?.rootLocked === true ? "" : void 0,
      onKeyDown: handleRootKeyDown,
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: `nwm-frame${overviewFrame ? " nwm-frame--overview" : ""}`, children: loading ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MemoryLoadingView, {}) : metaError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MemoryErrorView, { title: "\u8BB0\u5FC6\u672A\u8FDE\u63A5", message: metaError, onRetry: () => void boot() }) : !configured ? showSetup ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        SetupView,
        {
          meta,
          locked: meta?.rootLocked === true,
          busy: configBusy,
          error: configError,
          onSave: (value) => void submitConfig(value),
          onCancel: closeSetup
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        MemoryUnconfiguredView,
        {
          locked: meta?.rootLocked === true,
          onOpenSetup: () => {
            setConfigError(null);
            setShowSetup(true);
          }
        }
      ) : loadError && !snapshot ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MemoryErrorView, { title: "\u8BFB\u53D6\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u5931\u8D25", message: loadError, onRetry: () => void refreshData(true) }) : view === "overview" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        MemoryOverview,
        {
          model: overviewModel,
          canCreate: Boolean(snapshot),
          onStartCreate: startCreate,
          onOpenEntries: () => openMemories("all", '[data-nwm-stat="entries"]'),
          onOpenCases: () => openMemories("case", '[data-nwm-stat="cases"]'),
          onOpenPending: openPendingProposals,
          onOpenCategory: (key) => openMemories(key, `[data-nwm-category="${key}"]`),
          onOpenUpdates: openUpdates,
          refreshError: loadError,
          onRetry: () => void refreshData(true),
          notice
        }
      ) : view === "updates" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MemoryUpdatesView,
          {
            model: overviewModel,
            onBack: backToOverview,
            onOpenDocument: openDocumentFromUpdates,
            onOpenTraces: openTracesFromUpdates,
            onOpenSettings: openSettings,
            onRetry: () => void refreshData(true)
          }
        ),
        loadError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          Banner,
          {
            tone: "error",
            role: "alert",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", onClick: () => void refreshData(true), children: "\u91CD\u8BD5" }),
            children: [
              "\u5237\u65B0\u5931\u8D25\uFF1A",
              loadError
            ]
          }
        ) : null
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          MemorySecondaryHeader,
          {
            title: view === "settings" ? "\u6570\u636E\u6839\u4E0E\u8BBE\u7F6E" : tab === "memories" ? "\u8BB0\u5FC6\u6761\u76EE" : tab === "proposals" ? "\u5F85\u786E\u8BA4\u8BB0\u5FC6" : "\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6",
            subtitle: view === "settings" ? "\u8FDE\u63A5\u4F4D\u7F6E\u3001\u5F15\u64CE\u72B6\u6001\u4E0E\u5199\u5165\u8FB9\u754C\uFF1B\u505C\u7528\u6216\u5378\u8F7D\u63D2\u4EF6\u4E0D\u4F1A\u5220\u9664\u5DF2\u6709\u6570\u636E\u3002" : tab === "memories" ? "\u641C\u7D22\u3001\u67E5\u770B\u8BE6\u60C5\u3001\u7248\u672C\u5386\u53F2\u4E0E\u4F5C\u7528\u8303\u56F4" : tab === "proposals" ? "\u63A5\u53D7\u540E\u624D\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6\uFF0C\u62D2\u7EDD\u4E0D\u4F1A\u4FEE\u6539\u6B63\u5F0F\u5E93" : "\u539F\u751F\u6BCF\u8F6E\u8BC1\u636E\u3001\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u4E0E\u65E7\u5F15\u64CE\u53EA\u8BFB\u5BA1\u8BA1",
            onBack: backToOverview,
            actions: view === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", onClick: openTracesFromUpdates, "data-nwm-settings-open-traces": "", children: "\u53EC\u56DE\u4E0E\u81EA\u52A8\u8BB0\u5FC6" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              tab === "memories" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                import_dsh_client_ui_primitives3.Button,
                {
                  variant: "primary",
                  size: "md",
                  onClick: startCreate,
                  disabled: !snapshot,
                  icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 16 }),
                  children: "\u65B0\u5EFA\u8BB0\u5FC6"
                }
              ) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                import_dsh_client_ui_primitives3.Button,
                {
                  variant: "ghost",
                  size: "sm",
                  onClick: () => void manualRefresh(),
                  disabled: loading || refreshing || Boolean(metaError),
                  icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
                  children: refreshing ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", onClick: openSettings, "data-nwm-open-settings": "", children: "\u6570\u636E\u6839\u4E0E\u8BBE\u7F6E" })
            ] })
          }
        ),
        view === "settings" && showSetup && meta?.rootLocked === false ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          SetupView,
          {
            meta,
            busy: configBusy,
            error: configError,
            onSave: (value) => void submitConfig(value),
            onCancel: closeSetup
          }
        ) : null,
        view === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "nwm-status", "aria-label": "\u5F53\u524D\u6570\u636E\u6839\u4E0E\u5F15\u64CE\u72B6\u6001", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "div",
              {
                className: "wb-surface nwm-status__card nwm-status__card--root",
                "data-nwm-root-source": meta?.rootSource ?? void 0,
                "data-nwm-root-locked": meta?.rootLocked === true ? "" : void 0,
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-status__head", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-status__label", children: "\u5F53\u524D\u6570\u636E\u6839" }),
                    meta?.rootLocked === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: "\u53EA\u8BFB \xB7 Host \u914D\u7F6E\u9501\u5B9A" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "ok", children: "\u5DF2\u8FDE\u63A5" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { className: "nwm-path", title: meta?.dataRoot ?? "", children: meta?.dataRoot }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-status__meta", children: [
                    ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014",
                    " \xB7 \u6B63\u5F0F\u5E93\u8EAB\u4EFD",
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: meta?.principalId })
                  ] }),
                  meta?.rootLocked === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-status__meta", "data-nwm-root-locked-note": "", children: "\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u884C\u6216\u73AF\u5883\u53D8\u91CF\u6307\u5B9A\uFF0C\u9762\u677F\u53EA\u8BFB\u5C55\u793A\u6765\u6E90\uFF0C\u4E0D\u80FD\u5728\u754C\u9762\u4E2D\u4FEE\u6539\u3002" }) : meta?.rootLocked === false ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-status__actions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "outline",
                        size: "sm",
                        "data-nwm-action": "edit-config",
                        onClick: () => {
                          setConfigError(null);
                          setShowSetup((value) => !value);
                        },
                        disabled: configBusy || meta?.settingsEditable === false,
                        children: showSetup ? "\u6536\u8D77\u6570\u636E\u6839\u8BBE\u7F6E" : "\u4FEE\u6539\u6570\u636E\u6839\u2026"
                      }
                    ),
                    meta?.settingsEditable === false ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: "\u8BBE\u7F6E\u5B58\u50A8\u4E0D\u53EF\u7528\uFF08\u9700\u663E\u5F0F DSH_HOME \u6216 NO996_MEMORY_SETTINGS_DIR\uFF09" }) : null
                  ] }) : null
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-surface nwm-status__card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-status__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-status__label", children: "MyBrain \u6B63\u5F0F\u5E93" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: brainStatus?.state === "ready" ? "ok" : "warn", children: ENGINE_STATE_LABEL[brainStatus?.state] ?? brainStatus?.state ?? "\u2014" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-stats", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: brainStatus?.counts?.activeDocuments ?? "\u2014" }),
                  " \u751F\u6548"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: brainStatus?.counts?.archivedDocuments ?? 0 }),
                  " \u5F52\u6863"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: brainStatus?.counts?.pendingProposals ?? pendingProposals.length }),
                  " \u5F85\u786E\u8BA4"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: brainStatus?.counts?.revisions ?? "\u2014" }),
                  " \u4FEE\u8BA2"
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-status__meta", children: [
                "\u5FEB\u7167 rev ",
                brainStatus?.snapshotRevision ?? "\u2014",
                " \xB7 \u7D22\u5F15",
                " ",
                brainStatus?.engine?.indexState ?? "\u2014",
                " \xB7 \u641C\u7D22",
                " ",
                brainStatus?.engine?.searchBackend === "sqlite-fts5" ? "SQLite FTS5" : "\u8FDB\u7A0B\u5185\u626B\u63CF"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-surface nwm-status__card", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-status__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-status__label", children: "No996 Memory Engine" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: autoEngineState === "ready" ? "ok" : autoEngineState ? "warn" : "muted", children: ENGINE_STATE_LABEL[autoEngineState] ?? autoEngineState ?? "\u8BFB\u53D6\u4E2D" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-pills", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: autoOverview ? autoNativeOnline ? "ok" : "warn" : "muted", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-panel-native-status": autoOverview ? autoNativeOnline ? "online" : "offline" : "unknown", children: autoOverview ? autoNativeOnline ? "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u5728\u7EBF" : "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u672A\u751F\u6548" : "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 \xB7 \u8BFB\u53D6\u4E2D" }) }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: autoOverview ? autoRecallOn ? "ok" : "muted" : "muted", children: autoOverview ? autoRecallOn ? "\u81EA\u52A8\u53EC\u56DE \xB7 \u5DF2\u5F00\u542F" : "\u81EA\u52A8\u53EC\u56DE \xB7 \u957F\u671F\u5173\u95ED" : "\u81EA\u52A8\u53EC\u56DE \xB7 \u7B49\u5F85\u72B6\u6001" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-status__meta", children: [
                "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 v",
                autoEngineVersion,
                " \xB7 \u8BBE\u7F6E rev ",
                autoSettingsRev ?? "\u2014",
                " \xB7 \u81EA\u52A8\u53EC\u56DE ",
                autoRecallOn ? "\u5F00" : "\u5173",
                " \xB7 \u77ED\u89C4\u5219\u6458\u8BB0 ",
                autoOverview?.settings ? autoSettings?.shortNotes === false ? "\u5173" : "\u5F00" : "\u2014",
                " \xB7 \u9884\u7B97",
                " ",
                autoRecallBudget ?? "\u2014",
                " \u5B57\u7B26 / ",
                autoRecallItems ?? "\u2014",
                " \u6761"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-honest", role: "note", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: "\u5982\u5B9E\u8BF4\u660E" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u5B98\u65B9\u5BF9\u8BDD\u7684\u539F\u751F\u6BCF\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u5DF2\u7531\u672C\u63D2\u4EF6\u63A5\u5165\uFF1A\u672C\u9762\u677F\u771F\u5B9E\u76F4\u8FDE MyBrain\u3001No996 Memory Engine \u4E0E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\uFF0C\u53EF\u8BFB\u53EF\u5199\u6B63\u5F0F\u5E93\uFF1B\u53F3\u680F\u7684\u201C\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u201D\u5206\u522B\u5C55\u793A\u68C0\u7D22\u547D\u4E2D\u3001\u5DF2\u7EC4\u88C5\u3001\u5DF2\u5B9E\u9645\u643A\u5E26\u4E0E\u56DE\u7B54\u5F15\u7528\uFF0C\u4E0D\u628A\u7EC4\u88C5\u5F53\u6210\u5B9E\u9645\u643A\u5E26\u3002\u89C4\u5219\u77ED\u6458\u8BB0\u4EC5\u79C1\u6709\u77ED\u671F\u4FDD\u5B58\u3001\u4E0D\u5199\u6B63\u5F0F\u5E93\uFF1B\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\u9ED8\u8BA4\u5173\u95ED\u4E14\u4ECD\u9700\u6309\u4F1A\u8BDD\u5F00\u542F\uFF0C\u53EA\u8FDB 03 \u6536\u96C6\u7BB1\u5F85\u786E\u8BA4\u3002\u8DE8 HOME \u5168\u5C40\u5171\u4EAB\u672A\u542F\u7528\uFF0C\u672C\u63D2\u4EF6\u4E0D\u8BFB\u53D6\u5176\u4ED6 HOME \u7684 MyBrain\u3002" })
          ] })
        ] }) : null,
        notice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          Banner,
          {
            tone: "info",
            role: "status",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "wb-link", onClick: () => setNotice(null), "aria-label": "\u5173\u95ED\u63D0\u793A", children: "\u5173\u95ED" }),
            children: notice
          }
        ) : null,
        loadError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          Banner,
          {
            tone: "error",
            role: "alert",
            action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", onClick: () => void refreshData(true), children: "\u91CD\u8BD5" }),
            children: [
              "\u5237\u65B0\u5931\u8D25\uFF1A",
              loadError
            ]
          }
        ) : null,
        view === "workspace" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-tabs nwm-tabs", role: "tablist", "aria-label": "\u8BB0\u5FC6\u89C6\u56FE", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                id: "nwm-tab-memories",
                type: "button",
                role: "tab",
                "aria-selected": tab === "memories",
                tabIndex: tab === "memories" ? 0 : -1,
                "data-nwm-tab": "memories",
                className: `wb-tab nwm-tab ${tab === "memories" ? "is-active" : ""}`,
                onClick: () => setTab("memories"),
                onKeyDown: (event) => onWorkspaceTabKeyDown(event, "memories"),
                children: [
                  "\u8BB0\u5FC6\u6761\u76EE ",
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "wb-tab__count nwm-tab__count", children: documents.length })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                id: "nwm-tab-proposals",
                type: "button",
                role: "tab",
                "aria-selected": tab === "proposals",
                tabIndex: tab === "proposals" ? 0 : -1,
                "data-nwm-tab": "proposals",
                className: `wb-tab nwm-tab ${tab === "proposals" ? "is-active" : ""}`,
                onClick: () => setTab("proposals"),
                onKeyDown: (event) => onWorkspaceTabKeyDown(event, "proposals"),
                children: [
                  "\u5F85\u786E\u8BA4",
                  " ",
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `wb-tab__count nwm-tab__count ${pendingProposals.length > 0 ? "is-hot" : ""}`, children: pendingProposals.length })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              "button",
              {
                id: "nwm-tab-traces",
                type: "button",
                role: "tab",
                "aria-selected": tab === "traces",
                tabIndex: tab === "traces" ? 0 : -1,
                "data-nwm-tab": "traces",
                className: `wb-tab nwm-tab ${tab === "traces" ? "is-active" : ""}`,
                onClick: () => setTab("traces"),
                onKeyDown: (event) => onWorkspaceTabKeyDown(event, "traces"),
                children: [
                  "\u53EC\u56DE\u8BB0\u5F55 ",
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-tab-note", children: "\u53EA\u8BFB" })
                ]
              }
            )
          ] }),
          tab === "memories" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-memories", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-toolbar nwm-toolbar", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "wb-search nwm-search", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSearchOutlineRegular, { size: 15 }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    type: "search",
                    value: query,
                    "data-nwm-field": "search",
                    placeholder: "\u641C\u7D22\u6807\u9898\u3001\u6B63\u6587\u3001\u6807\u7B7E\u6216\u5386\u53F2\u7248\u672C\u2026",
                    "aria-label": "\u641C\u7D22\u8BB0\u5FC6",
                    onChange: (event) => setQuery(event.target.value)
                  }
                ),
                searching ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-spinner nwm-spinner--sm", "aria-hidden": "true" }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-filters nwm-filters", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  SelectField,
                  {
                    label: "\u5206\u7C7B",
                    value: categoryFilter,
                    onChange: (value) => setCategoryFilter(value),
                    ariaLabel: "\u6309\u5206\u7C7B\u7B5B\u9009",
                    dataField: "category",
                    options: [
                      { value: "all", label: "\u5168\u90E8\u5206\u7C7B" },
                      { value: "profile", label: "\u4E2A\u4EBA\u6863\u6848" },
                      { value: "preference", label: "\u4E2A\u4EBA\u504F\u597D" },
                      { value: "business", label: "\u4E1A\u52A1\u77E5\u8BC6" },
                      { value: "experience", label: "\u80FD\u529B\u7ECF\u9A8C" },
                      { value: "case", label: "\u4F18\u79C0\u6848\u4F8B" },
                      { value: "uncategorized", label: "\u672A\u5206\u7C7B" }
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  SelectField,
                  {
                    label: "\u8303\u56F4",
                    value: scopeFilter,
                    onChange: (value) => setScopeFilter(value),
                    ariaLabel: "\u6309\u4F5C\u7528\u57DF\u7B5B\u9009",
                    options: [
                      { value: "all", label: "\u5168\u90E8\u8303\u56F4" },
                      { value: "personal", label: "\u4E2A\u4EBA" },
                      { value: "workspace", label: "\u5DE5\u4F5C\u533A" },
                      { value: "project", label: "\u9879\u76EE" }
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(InfoHelp, { label: "\u4F5C\u7528\u57DF\u8BF4\u660E", className: "nwm-scope-help", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-help__row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone: "accent", children: "\u4E2A\u4EBA" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: SCOPE_HINT.personal })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-help__row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { tone: "ok", children: "\u5DE5\u4F5C\u533A" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: SCOPE_HINT.workspace })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-help__row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chip, { children: "\u9879\u76EE" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: SCOPE_HINT.project })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u4F1A\u8BDD\u7EA7\u7ED1\u5B9A\u89C1\u300C\u53EC\u56DE\u8BB0\u5F55\u300D\u4E2D\u7684\u7ED1\u5B9A\u67E5\u8BE2\u4E0E trace \u8303\u56F4\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  SelectField,
                  {
                    label: "\u72B6\u6001",
                    value: statusFilter,
                    onChange: (value) => setStatusFilter(value),
                    ariaLabel: "\u6309\u72B6\u6001\u7B5B\u9009",
                    options: [
                      { value: "active", label: "\u751F\u6548\u4E2D" },
                      { value: "archived", label: "\u5DF2\u5F52\u6863" },
                      { value: "all", label: "\u5168\u90E8" }
                    ]
                  }
                )
              ] })
            ] }),
            searchError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", children: [
              "\u641C\u7D22\u5931\u8D25\uFF1A",
              searchError
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-list-head nwm-list__head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "wb-list-head__meta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "wb-count", children: hasQuery ? searching ? "\u641C\u7D22\u4E2D\u2026" : `\u641C\u7D22\u201C${query.trim()}\u201D \xB7 ${categoryFilter === "all" ? searchResult?.total ?? listItems.length : listItems.length} \u6761` : `\u5171 ${filteredDocuments.length} \u6761` }),
                categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-filter-chip", "data-nwm-category-chip": categoryFilter, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { tone: "accent", children: [
                  memoryCategoryLabel(categoryFilter),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Tooltip, { label: "\u6E05\u9664\u5206\u7C7B\u7B5B\u9009", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "button",
                    {
                      type: "button",
                      className: "nwm-chip-clear",
                      onClick: () => setCategoryFilter("all"),
                      "data-nwm-clear-category": "",
                      "aria-label": "\u6E05\u9664\u5206\u7C7B\u7B5B\u9009",
                      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCloseOutlineRegular, { size: 12 })
                    }
                  ) })
                ] }) }) : null,
                scopeFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { children: [
                  SCOPE_LABEL[scopeFilter] ?? scopeFilter,
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "nwm-chip-clear", onClick: () => setScopeFilter("all"), "aria-label": "\u6E05\u9664\u8303\u56F4\u7B5B\u9009", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCloseOutlineRegular, { size: 12 }) })
                ] }) : null,
                statusFilter !== "active" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Chip, { children: [
                  statusFilter === "archived" ? "\u5DF2\u5F52\u6863" : "\u5168\u90E8\u72B6\u6001",
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "nwm-chip-clear", onClick: () => setStatusFilter("active"), "aria-label": "\u6E05\u9664\u72B6\u6001\u7B5B\u9009", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCloseOutlineRegular, { size: 12 }) })
                ] }) : null,
                hasQuery && searchResult ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-list-mode", children: [
                  "\u670D\u52A1\u7AEF\u641C\u7D22 \xB7 ",
                  searchResult.mode === "history" ? "\u542B\u5386\u53F2" : "\u5F53\u524D\u7248\u672C"
                ] }) : null
              ] }),
              filtersActive || hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "wb-link nwm-clear-filters", onClick: clearSearchAndFilters, children: hasQuery ? "\u6E05\u9664\u641C\u7D22\u4E0E\u7B5B\u9009" : "\u6E05\u9664\u7B5B\u9009" }) : null
            ] }),
            listItems.length === 0 && !editor ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-workspace nwm-workspace--empty", children: searching && hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-empty-stage", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(SkeletonRows, { rows: 4, label: "\u6B63\u5728\u641C\u7D22\u8BB0\u5FC6\u2026" }) }) : hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              EmptyState,
              {
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconSearchOutlineRegular, { size: 20 }),
                title: "\u6CA1\u6709\u5339\u914D\u7684\u8BB0\u5FC6",
                hint: categoryFilter !== "all" ? `\u5F53\u524D\u5206\u7C7B\u300C${memoryCategoryLabel(categoryFilter)}\u300D\u5185\u6CA1\u6709\u5339\u914D\uFF1B\u53EF\u4EE5\u6E05\u9664\u5206\u7C7B\u9650\u5B9A\u6216\u6362\u5173\u952E\u8BCD\u3002` : "\u6362\u4E00\u4E2A\u5173\u952E\u8BCD\uFF0C\u6216\u8C03\u6574\u8303\u56F4 / \u72B6\u6001\u7B5B\u9009\u3002",
                action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  import_dsh_client_ui_primitives3.Button,
                  {
                    variant: "primary",
                    size: "md",
                    onClick: categoryFilter !== "all" ? () => setCategoryFilter("all") : clearSearchAndFilters,
                    children: categoryFilter !== "all" ? "\u5728\u5168\u90E8\u6761\u76EE\u4E2D\u641C\u7D22" : "\u6E05\u9664\u641C\u7D22\u4E0E\u7B5B\u9009"
                  }
                )
              }
            ) : documents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              EmptyState,
              {
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconDatabaseOutlineRegular, { size: 20 }),
                title: "\u5F53\u524D\u6570\u636E\u6839\u8FD8\u6CA1\u6709\u8BB0\u5FC6\u6761\u76EE",
                hint: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6\u4F1A\u901A\u8FC7\u73B0\u6709 MyBrain \u5199\u5165\u670D\u52A1\u4FDD\u5B58\u4E3A\u6B63\u5F0F\u7248\u672C\u3002",
                action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "primary", size: "md", onClick: startCreate, icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { size: 16 }), children: "\u65B0\u5EFA\u7B2C\u4E00\u6761\u8BB0\u5FC6" })
              }
            ) : categoryFilter !== "all" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              EmptyState,
              {
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconDatabaseOutlineRegular, { size: 20 }),
                title: `\u300C${memoryCategoryLabel(categoryFilter)}\u300D\u5206\u7C7B\u4E0B\u6CA1\u6709\u6761\u76EE`,
                hint: "\u672A\u5206\u7C7B\u6216\u81EA\u5B9A\u4E49\u6A21\u677F\u7684\u8BB0\u5FC6\u53EF\u4EE5\u5728\u300C\u5168\u90E8\u6761\u76EE\u300D\u627E\u56DE\uFF0C\u4E5F\u53EF\u4EE5\u5207\u6362\u5206\u7C7B\u6216\u72B6\u6001\u7B5B\u9009\u3002",
                action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "primary", size: "md", onClick: () => setCategoryFilter("all"), children: "\u67E5\u770B\u5168\u90E8\u6761\u76EE" })
              }
            ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              EmptyState,
              {
                icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconDatabaseOutlineRegular, { size: 20 }),
                title: "\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u6761\u76EE",
                hint: "\u53EF\u4EE5\u5207\u6362\u8303\u56F4\u6216\u72B6\u6001\u7B5B\u9009\u3002",
                action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "primary", size: "md", onClick: clearFilters, children: "\u6E05\u9664\u7B5B\u9009" })
              }
            ) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: `nwm-workspace${isWide ? "" : " nwm-workspace--narrow"}${showWorkspaceList ? "" : " nwm-workspace--detail-only"}`, children: [
              showWorkspaceList ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("section", { className: "wb-surface nwm-list", "aria-label": "\u8BB0\u5FC6\u5217\u8868", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-list__items", children: listItems.map(({ doc, snippet, matchedIn }) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "button",
                {
                  type: "button",
                  className: `nwm-row ${selectedDoc?.id === doc.id ? "is-active" : ""}`,
                  onClick: () => selectDoc(doc.id),
                  "data-doc-id": doc.id,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-row__top", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-row__title", children: doc.title }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-row__rev", children: [
                        "V",
                        doc.revision
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-row__badges", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: doc.scope === "workspace" ? "ok" : doc.scope === "project" ? "neutral" : "accent", children: SCOPE_LABEL[doc.scope] ?? doc.scope }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: templateName(doc.type) }),
                      doc.privacy === "private" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u79C1\u5BC6" }) : null,
                      doc.status === "archived" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u5DF2\u5F52\u6863" }) : null
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-row__snippet", children: snippet || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-row__foot", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: formatTime(doc.updatedAt) }),
                      Array.isArray(matchedIn) && matchedIn.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-row__match", children: [
                        "\u547D\u4E2D\uFF1A",
                        matchedIn.join(" / ")
                      ] }) : null
                    ] })
                  ]
                }
              ) }, doc.id)) }) }) : null,
              editor || selectedDoc ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("section", { className: "wb-surface nwm-detail", "aria-label": "\u8BB0\u5FC6\u8BE6\u60C5", children: editor ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-editor", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-eyebrow", children: editor.mode === "create" ? "\u65B0\u5EFA\u8BB0\u5FC6" : `\u7F16\u8F91 ${editor.id?.slice(0, 14) ?? ""}\u2026` }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: editor.mode === "create" ? "\u5199\u5165 MyBrain \u6B63\u5F0F\u5E93" : "\u4FDD\u5B58\u4E3A\u65B0\u7248\u672C" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__actions", children: [
                    !isWide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "ghost", size: "sm", onClick: backToList, icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 15 }), children: "\u5217\u8868" }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "ghost", size: "sm", onClick: () => setEditor(null), disabled: saving, children: "\u53D6\u6D88" })
                  ] })
                ] }),
                editorError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", children: editorError }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-form", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6A21\u677F\u7C7B\u578B" }),
                    editor.mode === "create" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      SelectField,
                      {
                        value: editor.type,
                        onChange: (value) => setEditor({ ...editor, type: value }),
                        ariaLabel: "\u6A21\u677F\u7C7B\u578B",
                        dataField: "type",
                        className: "nwm-field__select",
                        options: (templates.length > 0 ? templates : [{ key: "blank", name: "\u7A7A\u767D" }]).map((tpl) => ({
                          value: tpl.key,
                          label: `${tpl.name}\uFF08${tpl.key}\uFF09`
                        }))
                      }
                    ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { value: templateName(editor.type), readOnly: true, "aria-readonly": "true" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6807\u9898 *" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "input",
                      {
                        "data-nwm-field": "title",
                        value: editor.title,
                        maxLength: 200,
                        placeholder: "\u4E00\u53E5\u8BDD\u8BF4\u660E\u8FD9\u6761\u8BB0\u5FC6",
                        onChange: (e) => setEditor({ ...editor, title: e.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6B63\u6587" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "textarea",
                      {
                        "data-nwm-field": "body",
                        rows: 8,
                        value: editor.body,
                        placeholder: "\u8BB0\u5FC6\u5185\u5BB9\uFF1B\u8BF7\u53EA\u5199\u5165\u672C\u4EBA\u786E\u8BA4\u7684\u4E8B\u5B9E\u3001\u504F\u597D\u6216\u7ECF\u9A8C\u3002",
                        onChange: (e) => setEditor({ ...editor, body: e.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-field", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u4F5C\u7528\u57DF" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      SelectField,
                      {
                        value: editor.scope,
                        onChange: (value) => setEditor({ ...editor, scope: value }),
                        ariaLabel: "\u4F5C\u7528\u57DF",
                        dataField: "scope",
                        className: "nwm-field__select",
                        options: [
                          { value: "personal", label: "\u4E2A\u4EBA\uFF08personal\uFF09" },
                          { value: "workspace", label: "\u5DE5\u4F5C\u533A\uFF08workspace\uFF09" },
                          { value: "project", label: "\u9879\u76EE\uFF08project\uFF09" }
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-field", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u9690\u79C1\u7EA7\u522B" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      SelectField,
                      {
                        value: editor.privacy,
                        onChange: (value) => setEditor({ ...editor, privacy: value }),
                        ariaLabel: "\u9690\u79C1\u7EA7\u522B",
                        dataField: "privacy",
                        className: "nwm-field__select",
                        options: [
                          { value: "private", label: "\u79C1\u5BC6\uFF08private\uFF0C\u4E0D\u53C2\u4E0E\u53EC\u56DE\uFF09" },
                          { value: "internal", label: "\u5DE5\u4F5C\u53F0\u5185\u90E8\uFF08internal\uFF09" },
                          { value: "public", label: "\u53EF\u5F15\u7528\u5916\u53D1\uFF08public\uFF09" }
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      "\u9879\u76EE ID",
                      editor.scope === "project" ? " *" : "\uFF08\u4EC5\u9879\u76EE\u8303\u56F4\u53EF\u586B\uFF09"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "input",
                      {
                        "data-nwm-field": "projectId",
                        value: editor.projectId,
                        disabled: editor.scope !== "project",
                        placeholder: "\u4F8B\u5982 project_xxx",
                        onChange: (e) => setEditor({ ...editor, projectId: e.target.value })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6807\u7B7E\uFF08\u9017\u53F7\u5206\u9694\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("input", { "data-nwm-field": "tags", value: editor.tags, placeholder: "\u4F8B\u5982 \u5199\u4F5C\u504F\u597D, \u670B\u53CB\u5708", onChange: (e) => setEditor({ ...editor, tags: e.target.value }) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-field nwm-field--wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u4FEE\u8BA2\u8BF4\u660E" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      "input",
                      {
                        "data-nwm-field": "revisionNote",
                        value: editor.revisionNote,
                        maxLength: 1e3,
                        placeholder: editor.mode === "create" ? "\u53EF\u9009" : "\u53EF\u9009\uFF1A\u8FD9\u6B21\u4FEE\u6539\u4E86\u4EC0\u4E48",
                        onChange: (e) => setEditor({ ...editor, revisionNote: e.target.value })
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-form__actions", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: editor.mode === "edit" ? `\u57FA\u4E8E V${editor.expectedRevision} \u4E50\u89C2\u5E76\u53D1\u4FDD\u5B58\uFF1B\u51B2\u7A81\u4F1A\u88AB\u539F\u6709\u670D\u52A1\u62D2\u7EDD\u3002` : "\u901A\u8FC7 POST /brain/document/save \u5199\u5165\u552F\u4E00\u6B63\u5F0F\u5E93\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    import_dsh_client_ui_primitives3.Button,
                    {
                      variant: "primary",
                      size: "md",
                      "data-nwm-action": "save-document",
                      onClick: () => void saveEditor(),
                      disabled: saving,
                      children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : editor.mode === "create" ? "\u4FDD\u5B58\u8BB0\u5FC6" : "\u4FDD\u5B58\u65B0\u7248\u672C"
                    }
                  )
                ] })
              ] }) : selectedDoc ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__title", children: [
                    !isWide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "ghost",
                        size: "sm",
                        onClick: backToList,
                        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconChevronLeftOutlineRegular, { size: 15 }),
                        children: "\u5217\u8868"
                      }
                    ) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-eyebrow", children: [
                        "\u8BB0\u5FC6\u8BE6\u60C5 \xB7 ",
                        selectedDoc.id
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: selectedDoc.title })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__actions", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "outline",
                        size: "sm",
                        onClick: () => startEdit(selectedDoc),
                        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconEditOutlineRegular, { size: 15 }),
                        children: "\u7F16\u8F91 / \u6539\u8303\u56F4"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "outline",
                        size: "sm",
                        onClick: () => void openHistory(selectedDoc.id),
                        disabled: historyLoading,
                        icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconClockOutlineRegular, { size: 15 }),
                        children: historyLoading ? "\u8BFB\u53D6\u5386\u53F2\u2026" : "\u7248\u672C\u5386\u53F2"
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: "accent", children: [
                    "V",
                    selectedDoc.revision
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: selectedDoc.scope === "workspace" ? "ok" : selectedDoc.scope === "project" ? "neutral" : "accent", children: [
                    SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope,
                    selectedDoc.scope === "project" && selectedDoc.projectId ? ` \xB7 ${selectedDoc.projectId}` : ""
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: templateName(selectedDoc.type) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: selectedDoc.privacy === "private" ? "warn" : "muted", children: PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: selectedDoc.status === "active" ? "ok" : "warn", children: DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nwm-kv", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u66F4\u65B0\u65F6\u95F4" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(selectedDoc.updatedAt) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6765\u6E90\u5F52\u5C5E" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6709\u6548\u671F" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dd", { children: [
                      formatTime(selectedDoc.validFrom),
                      " \u2192 ",
                      selectedDoc.validTo ? formatTime(selectedDoc.validTo) : "\u957F\u671F"
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6A21\u677F" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dd", { children: [
                      selectedDoc.templateKey,
                      " v",
                      selectedDoc.templateVersion
                    ] })
                  ] }),
                  Object.keys(selectedDoc.bindings ?? {}).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u7ED1\u5B9A" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: Object.entries(selectedDoc.bindings).map(([key, value]) => `${key}=${value}`).join(" \xB7 ") })
                  ] }) : null,
                  Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u6807\u7B7E" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-tags", children: selectedDoc.tags.map((tag) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-tag", children: [
                      "#",
                      tag
                    ] }, tag)) }) })
                  ] }) : null
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("article", { className: "nwm-body", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: "\u6B63\u6587" }),
                  selectedDoc.body ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { children: selectedDoc.body }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-muted", children: "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-sources", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: "\u4F9D\u636E\u4E0E\u6765\u6E90" }),
                  Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { children: selectedDoc.sources.map((source, index) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: source.kind }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: source.text || "\uFF08\u672A\u9644\u539F\u8BDD\uFF09" })
                  ] }, index)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-muted", children: "\u8FD9\u6761\u8BB0\u5FC6\u6CA1\u6709\u9644\u5E26\u6765\u6E90\u539F\u8BDD\u3002" }),
                  selectedDoc.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-status__meta", children: [
                    "\u672C\u7248\u8BF4\u660E\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: selectedDoc.revisionNote })
                  ] }) : null
                ] }),
                historyError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", children: [
                  "\u8BFB\u53D6\u5386\u53F2\u5931\u8D25\uFF1A",
                  historyError
                ] }) : null,
                history && history.id === selectedDoc.id ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-history", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-history__head", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: "\u7248\u672C\u5386\u53F2" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-muted", children: [
                      "\u5171 ",
                      history.revisions?.length ?? 0,
                      " \u4E2A\u7248\u672C \xB7 \u5F53\u524D V",
                      history.currentRevision
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ol", { children: [...history.revisions ?? []].reverse().map((entry) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("summary", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-history__rev", children: [
                        "V",
                        entry.meta?.revision ?? entry.document?.revision
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-history__title", children: entry.meta?.title ?? entry.document?.title }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt) }),
                      entry.meta?.revisionNote ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-history__note", children: entry.meta.revisionNote }) : null
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: "nwm-history__body", children: entry.document?.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
                  ] }) }, entry.meta?.revision ?? entry.document?.revision)) })
                ] }) : null
              ] }) : null }) : null
            ] })
          ] }) : null,
          tab === "proposals" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-proposals", children: [
            reviewError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", children: [
              "\u5904\u7406\u63D0\u6848\u5931\u8D25\uFF1A",
              reviewError
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-panel__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u5F85\u786E\u8BA4\u63D0\u6848" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u63D0\u6848\u53EA\u80FD\u7531\u672C\u4EBA\u63A5\u53D7\u6216\u62D2\u7EDD\uFF1B\u63A5\u53D7\u540E\u624D\u901A\u8FC7\u65E2\u6709\u5199\u5165\u670D\u52A1\u751F\u6210\u6216\u66F4\u65B0\u6B63\u5F0F\u8BB0\u5FC6\u7248\u672C\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: pendingProposals.length > 0 ? "warn" : "muted", children: [
                  pendingProposals.length,
                  " \u6761\u5F85\u786E\u8BA4"
                ] })
              ] }),
              pendingProposals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                EmptyBlock,
                {
                  title: "\u6CA1\u6709\u5F85\u786E\u8BA4\u7684\u63D0\u6848",
                  hint: "\u73B0\u6709\u6355\u83B7 / \u590D\u76D8\u89C4\u5219\u5728\u5BF9\u8BDD\u6216\u624B\u52A8 review \u540E\u53EA\u4F1A\u751F\u6210 pending \u63D0\u6848\uFF1B\u672C\u9762\u677F\u4E0D\u5236\u9020\u5047\u5019\u9009\u3002"
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-proposal-list", children: pendingProposals.map((proposal) => {
                const busy = reviewBusy !== null && reviewBusy.endsWith(`:${proposal.id}`);
                const proposed = proposal.proposed ?? {};
                const changes = Array.isArray(proposal.diff?.changes) ? proposal.diff.changes : [];
                return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { className: "nwm-proposal", "data-proposal-id": proposal.id, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-proposal__head", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-eyebrow", children: [
                        "\u63D0\u6848 ",
                        proposal.id
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: proposed.title || "\uFF08\u65E0\u6807\u9898\uFF09" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__badges", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "neutral", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: "muted", children: [
                        "\u6765\u6E90\uFF1A",
                        proposal.sourceKind
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-proposal__meta", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      "\u521B\u5EFA ",
                      formatTime(proposal.createdAt)
                    ] }),
                    proposal.targetId ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      "\u76EE\u6807 ",
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: proposal.targetId }),
                      "\uFF08base V",
                      proposal.baseRevision ?? "\u2014",
                      "\uFF09"
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u65B0\u5EFA\u6761\u76EE" }),
                    proposed.scope ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      "\u4F5C\u7528\u57DF ",
                      SCOPE_LABEL[proposed.scope] ?? proposed.scope,
                      proposed.scope === "project" && proposed.projectId ? ` \xB7 ${proposed.projectId}` : ""
                    ] }) : null,
                    proposed.privacy ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                      "\u9690\u79C1 ",
                      PRIVACY_LABEL[proposed.privacy] ?? proposed.privacy
                    ] }) : null
                  ] }),
                  proposal.rationale ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-proposal__rationale", children: proposal.rationale }) : null,
                  proposal.sourceText ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("blockquote", { className: "nwm-quote", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6765\u6E90\u539F\u8BDD" }),
                    proposal.sourceText
                  ] }) : null,
                  changes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-diff", children: changes.map((change) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-diff__row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-diff__field", children: change.field }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-diff__cols", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-diff__label", children: "\u65E7" }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: "nwm-diff__before", children: typeof change.before === "string" ? change.before : JSON.stringify(change.before, null, 2) })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-diff__label", children: "\u65B0" }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { className: "nwm-diff__after", children: typeof change.after === "string" ? change.after : JSON.stringify(change.after, null, 2) })
                      ] })
                    ] })
                  ] }, change.field)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-proposal__body", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: "\u63D0\u8BAE\u6B63\u6587" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("pre", { children: proposed.body || "\uFF08\u6B63\u6587\u4E3A\u7A7A\uFF09" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-proposal__actions", children: conflictId === proposal.id ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: "\u76EE\u6807\u5DF2\u6709\u65B0\u7248\u672C\uFF0C\u8BF7\u9009\u62E9\u5904\u7406\u65B9\u5F0F\uFF1A" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "primary",
                        size: "md",
                        "data-nwm-action": "keep-both",
                        onClick: () => void reviewProposal(proposal, "accept", "keep_both"),
                        disabled: busy,
                        children: "\u4FDD\u7559\u53CC\u65B9\uFF08\u53E6\u5B58\u65B0\u8BB0\u5FC6\uFF09"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "outline",
                        size: "md",
                        className: "nwm-btn-danger",
                        "data-nwm-action": "overwrite",
                        onClick: () => void reviewProposal(proposal, "accept", "overwrite"),
                        disabled: busy,
                        children: "\u8986\u76D6\u5F53\u524D\u76EE\u6807"
                      }
                    )
                  ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "primary",
                        size: "md",
                        "data-nwm-action": "accept",
                        onClick: () => void reviewProposal(proposal, "accept"),
                        disabled: busy,
                        children: busy ? "\u5904\u7406\u4E2D\u2026" : "\u63A5\u53D7\u5E76\u5199\u5165\u6B63\u5F0F\u8BB0\u5FC6"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "ghost",
                        size: "md",
                        "data-nwm-action": "reject",
                        onClick: () => void reviewProposal(proposal, "reject"),
                        disabled: busy,
                        children: "\u62D2\u7EDD"
                      }
                    )
                  ] }) })
                ] }, proposal.id);
              }) })
            ] }),
            reviewedProposals.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u6700\u8FD1\u5DF2\u5904\u7406" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u53EA\u8BFB\u56DE\u6267\uFF0C\u6765\u81EA MyBrain \u63D0\u6848\u8BB0\u5F55\u3002" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-reviewed", children: reviewedProposals.map((proposal) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: proposal.status === "accepted" ? "ok" : "muted", children: PROPOSAL_STATUS_LABEL[proposal.status] ?? proposal.status }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-reviewed__title", children: proposal.proposed?.title ?? proposal.id }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-muted", children: [
                  PROPOSAL_KIND_LABEL[proposal.kind] ?? proposal.kind,
                  " \xB7 \u5BA1\u6838\u4E8E ",
                  formatTime(proposal.reviewedAt),
                  proposal.status === "accepted" && proposal.acceptedRevision ? ` \xB7 \u2192 V${proposal.acceptedRevision}` : ""
                ] })
              ] }, proposal.id)) })
            ] }) : null
          ] }) : null,
          tab === "traces" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-traces", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel nwm-auto-panel", "data-workbench-memory-auto": "", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-panel__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u6765\u81EA\u5F53\u524D\u7A7A\u95F4\u7684\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\uFF08\u6700\u8FD1\u6700\u591A 10 \u8F6E\uFF09\u3002\u9636\u6BB5\u5206\u522B\u8BA1\u6570\uFF1A\u68C0\u7D22\u547D\u4E2D \u2192 \u5DF2\u7EC4\u88C5 \u2192 \u5DF2\u5B9E\u9645\u643A\u5E26 \u2192 \u56DE\u7B54\u5F15\u7528\uFF1B\u53EA\u6709\u5F15\u64CE\u5728\u5B9E\u9645\u8BF7\u6C42\u4E2D\u89C2\u5BDF\u5230\u672C\u8F6E\u6807\u8BB0\u624D\u5347\u4E3A\u201C\u5DF2\u5B9E\u9645\u643A\u5E26\u201D\uFF0C\u7EC4\u88C5\u4E0D\u7B49\u4E8E\u6A21\u578B\u5DF2\u6536\u5230\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  import_dsh_client_ui_primitives3.Button,
                  {
                    variant: "ghost",
                    size: "sm",
                    "data-nwm-action": "refresh-auto",
                    onClick: () => void loadAutoOverview(true),
                    disabled: autoLoading,
                    icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
                    children: autoLoading ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0\u81EA\u52A8\u8BB0\u5FC6"
                  }
                )
              ] }),
              autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-policy", "data-nwm-auto-policy": "", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-policy__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: autoNativeOnline ? "ok" : "warn", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-native-status": "", children: autoNativeOnline ? "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u5728\u7EBF" : "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u672A\u751F\u6548" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: autoPaused ? "warn" : "ok", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-paused-state": "", children: autoPaused ? "\u5F53\u524D\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09" : "\u539F\u751F\u94FE\u8DEF\u8FD0\u884C\u4E2D" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: autoSettings?.autoRecall === false ? "muted" : "ok", children: [
                    "\u81EA\u52A8\u53EC\u56DE\u8BBE\u7F6E\uFF1A",
                    autoSettings?.autoRecall === false ? "\u5173\u95ED" : "\u5F00\u542F"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: autoSettings?.shortNotes === false ? "muted" : "ok", children: [
                    "\u77ED\u89C4\u5219\u6458\u8BB0\uFF1A",
                    autoSettings?.shortNotes === false ? "\u5173\u95ED" : "\u5F00\u542F"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: autoSettings?.autoAggregate === true ? "accent" : "muted", children: [
                    "\u5168\u5C40\u5141\u8BB8\u5F52\u96C6\uFF1A",
                    autoSettings?.autoAggregate === true ? "\u5F00\u542F" : "\u5173\u95ED\uFF08\u9ED8\u8BA4\uFF09"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: autoKnowledgeAvailable ? "ok" : "muted", children: [
                    "\u77E5\u8BC6\u5E93\uFF1A",
                    autoKnowledgeAvailable ? "\u53EF\u7528" : "\u4E0D\u53EF\u7528"
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-auto-muted", children: [
                  "\u77ED\u6458\u8BB0\u9ED8\u8BA4\u4FDD\u7559 ",
                  autoSettings?.retentionDays ?? "\u2014",
                  " \u5929 \xB7 \u9884\u7B97 ",
                  autoSettings?.contextBudget ?? "\u2014",
                  " \u5B57\u7B26 / \u6700\u591A",
                  " ",
                  autoSettings?.maxRecallItems ?? "\u2014",
                  " \u6761 \xB7 \u8BBE\u7F6E rev ",
                  autoSettings?.revision ?? "\u2014"
                ] })
              ] }) : null,
              autoError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                Banner,
                {
                  tone: "error",
                  role: "alert",
                  "data-nwm-auto-error": "",
                  action: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", onClick: () => void loadAutoOverview(true), children: "\u91CD\u8BD5" }),
                  children: [
                    "\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
                    autoError,
                    autoOverview ? "\uFF08\u4E0B\u65B9\u4E3A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u6570\u636E\uFF09" : ""
                  ]
                }
              ) : null,
              autoLoading && !autoOverview ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-muted", role: "status", "data-nwm-auto-loading": "", children: "\u6B63\u5728\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u2026" }) : null,
              !autoError && autoOverview && autoTurns.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { "data-nwm-auto-empty": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                EmptyBlock,
                {
                  title: "\u8FD8\u6CA1\u6709\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u8F6E\u6B21",
                  hint: "\u5728\u5B98\u65B9\u5BF9\u8BDD\u53D1\u9001\u4E00\u6761\u6D88\u606F\u540E\uFF0C\u8FD9\u91CC\u4F1A\u663E\u793A\u8BE5\u8F6E\u7684\u771F\u5B9E\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u4E0E\u9636\u6BB5\u8BC1\u636E\uFF1B\u82E5\u4E00\u76F4\u4E3A\u7A7A\uFF0C\u8BF7\u68C0\u67E5\u539F\u751F\u94FE\u8DEF\u72B6\u6001\u4E0E\u81EA\u52A8\u53EC\u56DE\u8BBE\u7F6E\u3002"
                }
              ) }) : null,
              autoTurns.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-muted nwm-trace-total", children: [
                  "\u6700\u8FD1 ",
                  autoTurns.length,
                  " \u8F6E\uFF08\u6700\u65B0\u5728\u524D\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-auto-turn-list", "data-nwm-auto-turns": "", children: autoTurns.map((turn, index) => {
                  const target = intentTurnKey !== null && intentTurnKey === turn.turnKey;
                  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                    "li",
                    {
                      className: `nwm-auto-turn ${target ? "is-intent-target" : ""}`,
                      "data-auto-turn-key": turn.turnKey ?? "",
                      "data-nwm-auto-status": turn.status ?? "",
                      "data-nwm-auto-outcome": turn.recallOutcome ?? "",
                      "data-intent-target": target ? "" : void 0,
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-turn__head", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__badges", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_STATUS_TONE[turn.status] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-turn-status": "", children: AUTO_STATUS_LABEL[turn.status] ?? turn.status ?? "\u2014" }) }),
                            turn.recallOutcome ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_OUTCOME_TONE[turn.recallOutcome] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { "data-nwm-turn-outcome": "", children: [
                              "\u53EC\u56DE ",
                              AUTO_OUTCOME_LABEL[turn.recallOutcome] ?? turn.recallOutcome
                            ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: "\u5C1A\u65E0\u53EC\u56DE\u7ED3\u679C" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: formatTime(autoTurnTimestamp(turn)) }),
                            turn.paused === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u672C\u6B21\u6682\u505C" }) : null,
                            turn.isSubagent === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: "\u5B50\u4EE3\u7406" }) : null,
                            turn.isReplay === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: "\u56DE\u653E" }) : null,
                            turn.admitted === false && turn.paused !== true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: "\u672A\u7EB3\u5165" }) : null
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-turn__ids", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                              "\u8F6E\u6B21 ",
                              turn.turn ?? "\u2014"
                            ] }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: turn.turnKey ?? "\u2014" })
                          ] })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoStageChain, { turn }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoOutcomeNote, { turn }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nwm-kv nwm-kv--compact nwm-auto-turn__facts", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u8BA4\u9886\u65F6\u95F4" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(turn.claimedAt ?? turn.createdAt) })
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u5DF2\u7EC4\u88C5\u65F6\u95F4" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(turn.assembledAt) })
                          ] }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u5B9E\u9645\u643A\u5E26\u8BC1\u636E" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(turn.carriedAt) })
                          ] }),
                          turn.completedReason ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u7ED3\u675F\u539F\u56E0" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { "data-nwm-reason": "completed", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoReasonCode, { code: turn.completedReason }) })
                          ] }) : null,
                          turn.noteId ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u77ED\u6458\u8BB0" }),
                            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: turn.noteId }) })
                          ] }) : null
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoTurnItems, { turn, emptyHint: "\u672C\u8F6E\u6CA1\u6709\u6761\u76EE\u8FDB\u5165\u68C0\u7D22/\u7EC4\u88C5/\u643A\u5E26\u9636\u6BB5\u3002" }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-turn__aggregate", "data-nwm-turn-aggregate": "", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-turn__aggregate-label", children: "\u5F52\u96C6\u72B6\u6001" }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoAggregateLine, { aggregate: turn.aggregate, compact: false })
                        ] })
                      ]
                    },
                    turn.turnKey ?? index
                  );
                }) })
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel", "data-workbench-memory-auto-settings": "", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u4FDD\u5B58\u540E\u5199\u5165\u5F53\u524D\u7A7A\u95F4\u5F15\u64CE\u72B6\u6001\u5E76\u7ACB\u5373\u5237\u65B0\uFF1B\u66F4\u6539\u53EA\u5F71\u54CD\u540E\u7EED\u8F6E\u6B21\uFF0C\u5DF2\u53D1\u9001\u8BF7\u6C42\u4E0D\u80FD\u8FFD\u6EAF\u64A4\u9500\u3002\u81EA\u52A8\u53EC\u56DE\u4E0E\u77ED\u89C4\u5219\u6458\u8BB0\u9ED8\u8BA4\u5F00\u542F\uFF0C\u5141\u8BB8\u5F52\u96C6\u9ED8\u8BA4\u5173\u95ED\u4E14\u4ECD\u9700\u6309\u4F1A\u8BDD\u5F00\u542F\u3002" })
              ] }) }),
              autoError && !autoForm ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", "data-nwm-auto-settings-unavailable": "", children: [
                "\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u8BFB\u53D6\u5931\u8D25\uFF1A",
                autoError,
                "\u3002\u6062\u590D\u8FDE\u63A5\u540E\u624D\u80FD\u4FEE\u6539\u3002"
              ] }) : null,
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-form", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-auto-check", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      "data-nwm-auto-setting": "autoRecall",
                      checked: settingsForm.autoRecall,
                      onChange: (event) => editAutoForm({ autoRecall: event.target.checked }),
                      disabled: !autoForm || autoSaveBusy,
                      "aria-label": "\u81EA\u52A8\u53EC\u56DE"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: "\u81EA\u52A8\u53EC\u56DE" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u539F\u751F\u6BCF\u8F6E\u5728\u6388\u6743\u3001\u4F1A\u8BDD\u7ED1\u5B9A\u3001\u65F6\u6548\u4E0E\u9884\u7B97\u5185\u68C0\u7D22\u5E76\u88C5\u914D\u8BB0\u5FC6\u4E0A\u4E0B\u6587\uFF1B\u5173\u95ED\u540E\u4E0D\u53EC\u56DE\u3002" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-auto-check", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      "data-nwm-auto-setting": "shortNotes",
                      checked: settingsForm.shortNotes,
                      onChange: (event) => editAutoForm({ shortNotes: event.target.checked }),
                      disabled: !autoForm || autoSaveBusy,
                      "aria-label": "\u77ED\u89C4\u5219\u6458\u8BB0"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: "\u77ED\u89C4\u5219\u6458\u8BB0" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u4EC5\u6210\u529F\u5B8C\u6210\u7684\u7528\u6237\u8F6E\u5F02\u6B65\u8BB0\u5F55\u76EE\u6807\u3001\u7ED3\u679C\u3001\u672A\u5B8C\u6210\u9879\u4E0E\u6765\u6E90\uFF1B\u79C1\u6709\u77ED\u671F\u4FDD\u5B58\u3001\u53EF\u8FC7\u671F\uFF0C\u4E0D\u8FDB\u5165 MyBrain \u6B63\u5F0F\u5E93\u3002" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-auto-check", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "input",
                    {
                      type: "checkbox",
                      "data-nwm-auto-setting": "autoAggregate",
                      checked: settingsForm.autoAggregate,
                      onChange: (event) => editAutoForm({ autoAggregate: event.target.checked }),
                      disabled: !autoForm || autoSaveBusy,
                      "aria-label": "\u5141\u8BB8\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: "\u5141\u8BB8\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u5373\u4F7F\u5728\u6B64\u5141\u8BB8\uFF0C\u4ECD\u9700\u5728\u4F1A\u8BDD\u53F3\u680F\u4E3A\u672C\u4F1A\u8BDD\u5355\u72EC\u5F00\u542F\uFF1B\u53EA\u5728 03 \u6536\u96C6\u7BB1\u65B0\u589E\u5F85\u786E\u8BA4\u5F15\u7528\uFF0C\u4E0D\u5199\u6B63\u5F0F\u8D44\u6599\u3001\u4E0D\u81EA\u52A8\u786E\u8BA4\u3001\u4E0D\u590D\u5236\u5168\u804A\u3002" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-auto-field", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { children: "\u77ED\u6458\u8BB0\u4FDD\u7559\u5929\u6570" }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "1\u2013365 \u5929\uFF1B\u5230\u671F\u540E\u81EA\u52A8\u8FC7\u671F\uFF0C\u4E0D\u518D\u4F5C\u4E3A\u53EF\u7528\u6458\u8BB0\u643A\u5E26\u3002" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    "input",
                    {
                      type: "number",
                      min: 1,
                      max: 365,
                      step: 1,
                      inputMode: "numeric",
                      "data-nwm-auto-setting": "retentionDays",
                      value: settingsForm.retentionDays,
                      onChange: (event) => editAutoForm({ retentionDays: event.target.value }),
                      disabled: !autoForm || autoSaveBusy,
                      "aria-label": "\u77ED\u6458\u8BB0\u4FDD\u7559\u5929\u6570"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-form__actions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  import_dsh_client_ui_primitives3.Button,
                  {
                    variant: "primary",
                    size: "md",
                    "data-nwm-action": "save-auto-settings",
                    onClick: () => void saveAutoSettings(),
                    disabled: !autoForm || autoSaveBusy,
                    children: autoSaveBusy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-muted", children: !autoForm ? autoError ? "\u8BBE\u7F6E\u5C1A\u672A\u8BFB\u53D6\uFF0C\u6682\u4E0D\u80FD\u4FDD\u5B58\u3002" : "\u6B63\u5728\u8BFB\u53D6\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u2026" : "\u5141\u8BB8\u5F52\u96C6\u9ED8\u8BA4\u5173\u95ED\uFF1B\u4F1A\u8BDD\u7EA7\u5F00\u5173\u5728\u53F3\u680F\u300C\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09\u300D\u3002" })
              ] }),
              autoSaveError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", "data-nwm-auto-settings-error": "", children: [
                "\u4FDD\u5B58\u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u5931\u8D25\uFF1A",
                autoSaveError
              ] }) : null,
              autoNotice ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "ok", role: "status", "data-nwm-auto-settings-notice": "", children: autoNotice }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-panel__head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u53EC\u56DE traces \xB7 \u53EA\u8BFB\u5BA1\u8BA1" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u53EA\u8BFB\u4FDD\u7559\uFF0C\u4F5C\u4E3A\u5386\u53F2\u5BA1\u8BA1\uFF1B\u5B83\u4E0D\u7B49\u540C\u4E8E\u4E0A\u65B9\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u7684\u672C\u8F6E\u771F\u5B9E\u9636\u6BB5\u8BC1\u636E\u3002\u53EA\u6709\u771F\u6B63\u62FC\u5165\u8FD0\u884C\u8F93\u5165\u7684\u8BB0\u5FC6\u624D\u8BB0\u4E3A\u201C\u5DF2\u63D0\u4F9B\u201D\uFF0C\u9884\u89C8\u4E0D\u7B97\u63D0\u4F9B\u3002" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  import_dsh_client_ui_primitives3.Button,
                  {
                    variant: "ghost",
                    size: "sm",
                    onClick: () => void loadTraces(),
                    disabled: traceLoading,
                    icon: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, { size: 15 }),
                    children: traceLoading ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0\u8BB0\u5F55"
                  }
                )
              ] }),
              traceError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Banner, { tone: "error", role: "alert", children: [
                "\u8BFB\u53D6\u53EC\u56DE\u8BB0\u5F55\u5931\u8D25\uFF1A",
                traceError
              ] }) : null,
              traceData && traceData.traces.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                EmptyBlock,
                {
                  title: "\u8FD8\u6CA1\u6709\u53EC\u56DE\u8BB0\u5F55",
                  hint: "\u8BE5\u53EA\u8BFB\u5217\u8868\u6765\u81EA\u65E7\u5F15\u64CE\u5386\u53F2\u5BA1\u8BA1\u8BB0\u5F55\uFF0C\u4E3A\u7A7A\u662F\u6B63\u5E38\u72B6\u6001\uFF1B\u5B98\u65B9\u5BF9\u8BDD\u7684\u672C\u8F6E\u771F\u5B9E\u8BC1\u636E\u8BF7\u770B\u4E0A\u65B9\u300C\u672C\u8F6E\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u300D\u3002"
                }
              ) : null,
              traceData && traceData.traces.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-muted nwm-trace-total", children: [
                  "\u663E\u793A\u6700\u8FD1 ",
                  traceData.traces.length,
                  " \u6761 / \u5171 ",
                  traceData.total,
                  " \u6761"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-trace-list", children: traceData.traces.map((trace) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                  "li",
                  {
                    className: `nwm-trace ${intentTraceId === trace.traceId ? "is-intent-target" : ""}`,
                    "data-trace-id": trace.traceId,
                    "data-intent-target": intentTraceId === trace.traceId ? "" : void 0,
                    children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-trace__head", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-detail__badges", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: OUTCOME_TONE[trace.outcome] ?? "neutral", children: OUTCOME_LABEL[trace.outcome] ?? trace.outcome }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: formatTime(trace.createdAt) }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "muted", children: formatChars(trace.usedChars ?? 0, trace.budgetChars ?? 0) }),
                          trace.truncated ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u5DF2\u622A\u65AD" }) : null
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { className: "nwm-trace__id", children: trace.traceId })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u4F1A\u8BDD" }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: trace.conversationId ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "wb-link nwm-mono", onClick: () => setBindingConvId(trace.conversationId), children: trace.conversationId }) : "\u2014" })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u8FD0\u884C" }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: trace.runId ?? "\u2014" })
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u547D\u4E2D\u8303\u56F4" }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: [
                            trace.scope?.projectId ? `project=${trace.scope.projectId}` : null,
                            trace.scope?.personaId ? `persona=${trace.scope.personaId}` : null,
                            trace.scope?.productId ? `product=${trace.scope.productId}` : null,
                            trace.scope?.channel ? `channel=${trace.scope.channel}` : null
                          ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u65E0\u7ED1\u5B9A\uFF09" })
                        ] }),
                        trace.errorCode ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u9519\u8BEF\u7801" }),
                          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: trace.errorCode }) })
                        ] }) : null
                      ] }),
                      Array.isArray(trace.items) && trace.items.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-trace-items", children: trace.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { children: [
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-badge nwm-badge--ok", children: [
                          item.title,
                          " \xB7 V",
                          item.revision
                        ] }),
                        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-muted", children: [
                          item.chars,
                          " \u5B57\u7B26",
                          item.truncated ? "\uFF08\u622A\u65AD\uFF09" : ""
                        ] }),
                        Array.isArray(item.reasons) && item.reasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-trace-reasons", children: [
                          "\u4F9D\u636E\uFF1A",
                          item.reasons.join("\uFF1B")
                        ] }) : null
                      ] }, `${item.id}@${item.revision}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-muted nwm-trace-empty", children: "\u672C\u8F6E trace \u6CA1\u6709\u5B9E\u9645\u63D0\u4F9B\u7684\u6761\u76EE\u3002" }),
                      Array.isArray(trace.referencedIds) && trace.referencedIds.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-status__meta", children: [
                        "\u56DE\u590D\u4E2D\u660E\u786E\u5F15\u7528\uFF1A",
                        trace.referencedIds.join("\u3001")
                      ] }) : null
                    ]
                  },
                  trace.traceId
                )) })
              ] }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "wb-surface nwm-panel", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-panel__head", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u4F1A\u8BDD\u4F5C\u7528\u57DF\u7ED1\u5B9A \xB7 \u53EA\u8BFB\u67E5\u8BE2" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: "\u6309\u4F1A\u8BDD ID \u8BFB\u53D6 Memory Engine \u4FDD\u5B58\u7684\u7ED1\u5B9A\u8303\u56F4\uFF08\u4EBA\u8BBE / \u4EA7\u54C1 / \u6E20\u9053 / \u9879\u76EE\uFF09\uFF1B\u672C\u9762\u677F\u4E0D\u5728\u6B64\u5904\u5199\u5165\u7ED1\u5B9A\u3002" })
              ] }) }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-binding-form", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                  "input",
                  {
                    "data-nwm-field": "binding-conversation",
                    value: bindingConvId,
                    onChange: (event) => setBindingConvId(event.target.value),
                    placeholder: "\u8F93\u5165\u4F1A\u8BDD ID\uFF0C\u6216\u70B9\u51FB\u4E0A\u65B9 trace \u4E2D\u7684\u4F1A\u8BDD",
                    "aria-label": "\u4F1A\u8BDD ID",
                    spellCheck: false
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Button, { variant: "outline", size: "sm", "data-nwm-action": "lookup-binding", onClick: () => void lookupBinding(), disabled: bindingLoading, children: bindingLoading ? "\u67E5\u8BE2\u4E2D\u2026" : "\u67E5\u8BE2\u7ED1\u5B9A" })
              ] }),
              bindingError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Banner, { tone: "error", role: "alert", children: bindingError }) : null,
              bindingResult ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dl", { className: "nwm-kv nwm-kv--compact", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u7ED1\u5B9A\u7248\u672C" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("dd", { children: [
                    "rev ",
                    bindingResult.revision
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u66F4\u65B0\u65F6\u95F4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: formatTime(bindingResult.updatedAt) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-kv__wide", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dt", { children: "\u8303\u56F4" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("dd", { children: [
                    bindingResult.scope?.personaId ? `persona=${bindingResult.scope.personaId}` : null,
                    bindingResult.scope?.productId ? `product=${bindingResult.scope.productId}` : null,
                    bindingResult.scope?.channel ? `channel=${bindingResult.scope.channel}` : null,
                    bindingResult.scope?.projectId ? `project=${bindingResult.scope.projectId}` : null
                  ].filter(Boolean).join(" \xB7 ") || "\u901A\u7528\uFF08\u672A\u7ED1\u5B9A\u4EFB\u4F55\u8303\u56F4\uFF09" })
                ] })
              ] }) : null
            ] })
          ] }) : null
        ] }) : null,
        view === "settings" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("footer", { className: "nwm-footer", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            "\u63D2\u4EF6 ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: meta?.plugin?.name ?? name }),
            " v",
            meta?.plugin?.version ?? "0.1.0",
            " \xB7 \u5B98\u65B9 DSH Web Host / Client"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
            "\u6570\u636E\u5F52\u5C5E\uFF1A\u4EC5\u5F53\u524D\u6570\u636E\u6839\u5185 ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "MyBrain/" }),
            " \u4E0E ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("code", { children: "workbench/memory-engine/state.json" }),
            "\uFF1B\u505C\u7528\u6216\u5378\u8F7D\u63D2\u4EF6\u4E0D\u4F1A\u5220\u9664\u6570\u636E\u3002"
          ] })
        ] }) : null
      ] }) })
    }
  );
}
function MemorySummary({
  sessionId,
  presentation,
  dismissOverlay,
  layout
}) {
  const [meta, setMeta] = (0, import_react2.useState)(null);
  const [phase, setPhase] = (0, import_react2.useState)("loading");
  const [error, setError] = (0, import_react2.useState)(null);
  const [auto, setAuto] = (0, import_react2.useState)(null);
  const [autoError, setAutoError] = (0, import_react2.useState)(null);
  const [pauseBusy, setPauseBusy] = (0, import_react2.useState)(false);
  const [pauseError, setPauseError] = (0, import_react2.useState)(null);
  const [aggregateBusy, setAggregateBusy] = (0, import_react2.useState)(false);
  const [aggregateError, setAggregateError] = (0, import_react2.useState)(null);
  const [restoreBusy, setRestoreBusy] = (0, import_react2.useState)(null);
  const [restoreError, setRestoreError] = (0, import_react2.useState)(null);
  const [binding, setBinding] = (0, import_react2.useState)(null);
  const [bindingUnavailable, setBindingUnavailable] = (0, import_react2.useState)(false);
  const [bindingError, setBindingError] = (0, import_react2.useState)(null);
  const [traces, setTraces] = (0, import_react2.useState)([]);
  const [traceTotal, setTraceTotal] = (0, import_react2.useState)(0);
  const [traceError, setTraceError] = (0, import_react2.useState)(null);
  const [pendingCount, setPendingCount] = (0, import_react2.useState)(null);
  const [snapshotError, setSnapshotError] = (0, import_react2.useState)(null);
  const [refreshing, setRefreshing] = (0, import_react2.useState)(false);
  const autoReqRef = (0, import_react2.useRef)(0);
  const secondaryReqRef = (0, import_react2.useRef)(0);
  const aliveRef = (0, import_react2.useRef)(true);
  const hasSession = typeof sessionId === "string" && sessionId.length > 0;
  const loadAuto = (0, import_react2.useCallback)(async () => {
    const req = ++autoReqRef.current;
    try {
      const info = await api("/meta");
      if (!aliveRef.current || req !== autoReqRef.current) return;
      setMeta(info);
      setError(null);
      if (!info.configured) {
        setAuto(null);
        setAutoError(null);
        setPhase("unconfigured");
        return;
      }
      if (!sessionId) {
        setAuto(null);
        setAutoError("\u7F3A\u5C11\u5F53\u524D\u4F1A\u8BDD ID\uFF0C\u65E0\u6CD5\u8BFB\u53D6\u672C\u4F1A\u8BDD\u81EA\u52A8\u8BB0\u5FC6\u3002");
        setPhase("ready");
        return;
      }
      try {
        const overview = await fetchAutoOverview(sessionId);
        if (!aliveRef.current || req !== autoReqRef.current) return;
        setAuto(overview ?? null);
        setAutoError(null);
        setPhase(overview?.configured === false ? "unconfigured" : "ready");
      } catch (err) {
        if (!aliveRef.current || req !== autoReqRef.current) return;
        setAutoError(describeError(err));
        setPhase("ready");
      }
    } catch (err) {
      if (!aliveRef.current || req !== autoReqRef.current) return;
      setError(describeError(err));
      setPhase("error");
    }
  }, [sessionId]);
  const loadSecondary = (0, import_react2.useCallback)(async () => {
    const req = ++secondaryReqRef.current;
    const current = () => aliveRef.current && req === secondaryReqRef.current;
    const bindable = isBindableSessionId(sessionId);
    if (!aliveRef.current) return;
    setBindingUnavailable(!bindable);
    const tasks = [];
    tasks.push(
      api("/brain/snapshot", { method: "POST", body: {} }).then((snap) => {
        if (!current()) return;
        const proposals = Array.isArray(snap?.proposals) ? snap.proposals : [];
        setPendingCount(proposals.filter((proposal) => proposal.status === "pending").length);
        setSnapshotError(null);
      }).catch((err) => {
        if (!current()) return;
        setPendingCount(null);
        setSnapshotError(describeError(err));
      })
    );
    if (bindable) {
      tasks.push(
        api("/engine/binding/get", { method: "POST", body: { conversationId: sessionId } }).then((result) => {
          if (!current()) return;
          setBinding(result?.binding ?? null);
          setBindingError(null);
        }).catch((err) => {
          if (!current()) return;
          setBinding(null);
          setBindingError(describeError(err));
        })
      );
      tasks.push(
        api("/engine/traces", { method: "POST", body: { conversationId: sessionId, limit: 5 } }).then((result) => {
          if (!current()) return;
          setTraces(Array.isArray(result?.traces) ? result.traces : []);
          setTraceTotal(Number(result?.total ?? 0));
          setTraceError(null);
        }).catch((err) => {
          if (!current()) return;
          setTraces([]);
          setTraceTotal(0);
          setTraceError(describeError(err));
        })
      );
    } else {
      setBinding(null);
      setBindingError(null);
      setTraces([]);
      setTraceTotal(0);
      setTraceError(null);
    }
    await Promise.all(tasks);
  }, [sessionId]);
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    setMeta(null);
    setPhase("loading");
    setError(null);
    setAuto(null);
    setAutoError(null);
    setPauseBusy(false);
    setPauseError(null);
    setAggregateBusy(false);
    setAggregateError(null);
    setRestoreBusy(null);
    setRestoreError(null);
    setBinding(null);
    setBindingUnavailable(false);
    setBindingError(null);
    setTraces([]);
    setTraceTotal(0);
    setTraceError(null);
    setPendingCount(null);
    setSnapshotError(null);
    setRefreshing(false);
    let ticks = 0;
    let autoInFlight = false;
    const runAuto = async () => {
      if (autoInFlight) return;
      autoInFlight = true;
      try {
        await loadAuto();
      } finally {
        autoInFlight = false;
      }
    };
    void runAuto();
    void loadSecondary();
    const autoTimer = setInterval(() => {
      ticks += 1;
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && ticks % 5 !== 0) return;
      void runAuto();
    }, 2e3);
    const slowTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void loadSecondary();
    }, 15e3);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        ticks = 0;
        void runAuto();
        void loadSecondary();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionId) return;
      if (typeof signal.paused === "boolean") {
        setAuto((prev) => prev ? { ...prev, paused: signal.paused } : prev);
      }
      if (typeof signal.aggregateEnabled === "boolean") {
        setAuto((prev) => prev ? { ...prev, aggregateEnabled: signal.aggregateEnabled } : prev);
      }
    });
    return () => {
      aliveRef.current = false;
      autoReqRef.current += 1;
      secondaryReqRef.current += 1;
      clearInterval(autoTimer);
      clearInterval(slowTimer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      offSignal();
    };
  }, [sessionId, loadAuto, loadSecondary]);
  const manualRefresh = (0, import_react2.useCallback)(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([loadAuto(), loadSecondary()]);
    } finally {
      if (aliveRef.current) setRefreshing(false);
    }
  }, [refreshing, loadAuto, loadSecondary]);
  const togglePause = (0, import_react2.useCallback)(async () => {
    if (!auto || pauseBusy || !sessionId) return;
    const nextPaused = !(auto.paused === true);
    setPauseBusy(true);
    setPauseError(null);
    try {
      const result = await api("/auto/pause", { method: "POST", body: { sessionId, paused: nextPaused } });
      if (!aliveRef.current) return;
      const serverPaused = typeof result?.paused === "boolean" ? result.paused : nextPaused;
      setAuto((prev) => prev ? { ...prev, paused: serverPaused } : prev);
      publishAutoSignal({ sessionId, paused: serverPaused });
      void loadAuto();
    } catch (err) {
      if (aliveRef.current) setPauseError(describeError(err));
    } finally {
      if (aliveRef.current) setPauseBusy(false);
    }
  }, [auto, pauseBusy, sessionId, loadAuto]);
  const toggleAggregate = (0, import_react2.useCallback)(
    async (enabled) => {
      if (!auto || aggregateBusy || !sessionId) return;
      const previous = auto.aggregateEnabled === true;
      setAggregateBusy(true);
      setAggregateError(null);
      setAuto((prev) => prev ? { ...prev, aggregateEnabled: enabled } : prev);
      publishAutoSignal({ sessionId, aggregateEnabled: enabled });
      autoReqRef.current += 1;
      try {
        const result = await api("/auto/aggregate", { method: "POST", body: { sessionId, enabled } });
        if (!aliveRef.current) return;
        const serverEnabled = typeof result?.enabled === "boolean" ? result.enabled : enabled;
        setAuto((prev) => prev ? { ...prev, aggregateEnabled: serverEnabled } : prev);
        publishAutoSignal({ sessionId, aggregateEnabled: serverEnabled });
        void loadAuto();
      } catch (err) {
        if (aliveRef.current) {
          setAuto((prev) => prev ? { ...prev, aggregateEnabled: previous } : prev);
          publishAutoSignal({ sessionId, aggregateEnabled: previous });
          setAggregateError(describeError(err));
        }
      } finally {
        if (aliveRef.current) setAggregateBusy(false);
      }
    },
    [auto, aggregateBusy, sessionId, loadAuto]
  );
  const restoreSource = (0, import_react2.useCallback)(
    async (source, busyKey) => {
      if (restoreBusy !== null) return;
      const ref = String(source?.sourceKey ?? source?.id ?? source?.rel ?? "").trim();
      if (!ref) {
        setRestoreError("\u91CD\u65B0\u786E\u8BA4\u5931\u8D25\uFF1A\u8BE5\u77E5\u8BC6\u6E90\u7F3A\u5C11\u53EF\u7528\u7684\u6765\u6E90\u5F15\u7528\u3002");
        return;
      }
      setRestoreBusy(busyKey);
      setRestoreError(null);
      try {
        const result = await api("/auto/restore", { method: "POST", body: { ref } });
        if (!aliveRef.current) return;
        if (result && result.restored === false) {
          setRestoreError(`\u91CD\u65B0\u786E\u8BA4\u300C${source.title || source.rel || source.id || ref}\u300D\u5931\u8D25\uFF1A\u6765\u6E90\u4ECD\u4E0D\u53EF\u7528\u6216\u7248\u672C\u5C1A\u672A\u786E\u8BA4\u3002`);
        } else {
          setRestoreError(null);
        }
        await loadAuto();
      } catch (err) {
        if (aliveRef.current) {
          setRestoreError(`\u91CD\u65B0\u786E\u8BA4\u300C${source.title || source.rel || source.id || ref}\u300D\u5931\u8D25\uFF1A${describeError(err)}`);
        }
      } finally {
        if (aliveRef.current) setRestoreBusy(null);
      }
    },
    [restoreBusy, loadAuto]
  );
  const openMain = (0, import_react2.useCallback)(
    (intent) => {
      publishIntent(intent);
      let selected = false;
      try {
        if (layout && typeof layout.selectPanel === "function") {
          layout.selectPanel(PANEL_KEY);
          selected = true;
        }
      } catch {
        selected = false;
      }
      if (selected) {
        try {
          dismissOverlay?.();
        } catch {
        }
      }
    },
    [layout, dismissOverlay]
  );
  const presentationName = presentation ?? "docked";
  const paused = auto?.paused === true;
  const autoRecallOff = auto?.settings?.autoRecall === false;
  const aggregateEnabled = auto?.aggregateEnabled === true;
  const nativeOnline = auto ? auto.native === true && auto.nativeTurnInjection === true : false;
  const latestTurn = latestAutoTurn(auto?.turns);
  const notes = Array.isArray(auto?.notes) ? [...auto.notes].filter((note) => note && typeof note === "object").sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))) : [];
  const receipts = Array.isArray(auto?.receipts) ? [...auto.receipts].filter((receipt) => receipt && typeof receipt === "object").sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))) : [];
  const reviewSources = collectReviewSources(auto);
  const latestTrace = traces.length > 0 ? traces[0] : null;
  const latestItems = latestTrace && Array.isArray(latestTrace.items) ? latestTrace.items : [];
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "div",
    {
      className: `nwm-side nwm-side--${presentationName} wb-ui`,
      "data-workbench-memory-summary": "",
      "data-nwm-side": "root",
      "data-nwm-side-state": phase,
      "data-nwm-side-presentation": presentationName,
      children: [
        phase === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__loading", role: "status", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-spinner nwm-spinner--sm", "aria-hidden": "true" }),
          " \u6B63\u5728\u8BFB\u53D6\u4F1A\u8BDD\u8BB0\u5FC6\u72B6\u6001\u2026"
        ] }) : null,
        phase === "error" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { children: [
            "\u65E0\u6CD5\u8BFB\u53D6\u8BB0\u5FC6\u72B6\u6001\uFF1A",
            error
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            import_dsh_client_ui_primitives3.Button,
            {
              variant: "outline",
              size: "sm",
              "data-nwm-side-action": "refresh",
              onClick: () => {
                setError(null);
                setPhase("loading");
                void manualRefresh();
              },
              children: "\u91CD\u8BD5"
            }
          )
        ] }) : null,
        phase === "unconfigured" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__empty", "data-nwm-side": "unconfigured", children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__empty-title", children: "\u8BB0\u5FC6\u672A\u8FDE\u63A5" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: ROOT_ERROR_MESSAGE[meta?.rootError] ?? "\u5F53\u524D Host \u5C1A\u672A\u914D\u7F6E\u6570\u636E\u6839\u3002" }),
          meta?.rootLocked === true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-side__muted", children: [
            "\u6570\u636E\u6839\u7531 Host \u914D\u7F6E\u9501\u5B9A\uFF08",
            ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? "\u2014",
            "\uFF09\uFF0C\u8BF7\u5728 Host \u4FA7\u4FEE\u6B63\u540E\u91CD\u542F\u3002"
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            import_dsh_client_ui_primitives3.Button,
            {
              variant: "primary",
              size: "sm",
              "data-nwm-side-action": "setup",
              onClick: () => openMain({ kind: "setup" }),
              children: "\u53BB\u8BBE\u7F6E\u6570\u636E\u6839"
            }
          )
        ] }) : null,
        phase === "ready" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "div",
            {
              className: "nwm-side__chain-status",
              "data-nwm-side": "native-chain",
              "data-nwm-native": auto ? nativeOnline ? "online" : "offline" : "unknown",
              "data-nwm-paused": paused ? "true" : "false",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: !auto ? "warn" : nativeOnline ? "ok" : "warn", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-native-status": "", children: !auto ? "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6 \xB7 \u72B6\u6001\u672A\u77E5" : nativeOnline ? "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u5728\u7EBF" : "\u539F\u751F\u6BCF\u8F6E\u6CE8\u5165 \xB7 \u672A\u751F\u6548" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: paused ? "warn" : "ok", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-paused-state": "", children: paused ? "\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09" : "\u81EA\u52A8\u8BB0\u5FC6 \xB7 \u5F00\u542F" }) }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: autoRecallOff ? "muted" : "ok", children: [
                    "\u81EA\u52A8\u53EC\u56DE ",
                    autoRecallOff ? "\u5173\u95ED" : "\u5F00\u542F"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(Badge, { tone: auto?.knowledgeAvailable ? "ok" : "muted", children: [
                    "\u77E5\u8BC6\u5E93 ",
                    auto?.knowledgeAvailable ? "\u53EF\u7528" : "\u4E0D\u53EF\u7528"
                  ] })
                ] }),
                auto && autoRecallOff && !paused ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__warn", "data-nwm-side": "auto-disabled", children: "\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u8BBE\u7F6E\u4E3A\u5173\u95ED\uFF1A\u4E0B\u4E00\u8F6E\u4E0D\u4F1A\u53EC\u56DE\uFF1B\u53EF\u5728\u300C\u8BB0\u5FC6 \u2192 \u53EC\u56DE\u8BB0\u5F55 \u2192 \u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u300D\u5F00\u542F\u3002" }) : null,
                autoError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "auto", "data-nwm-side": "auto-error", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { children: [
                    "\u8BFB\u53D6\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u5931\u8D25\uFF1A",
                    autoError,
                    auto ? "\uFF08\u4E0B\u65B9\u4E3A\u4E0A\u6B21\u6210\u529F\u8BFB\u53D6\u7684\u6570\u636E\uFF09" : ""
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                    import_dsh_client_ui_primitives3.Button,
                    {
                      variant: "outline",
                      size: "sm",
                      "data-nwm-side-action": "refresh-auto",
                      onClick: () => void loadAuto(),
                      children: "\u91CD\u8BD5"
                    }
                  )
                ] }) : null
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "div",
            {
              className: "nwm-side__block",
              "data-nwm-side": "auto-turn",
              "data-nwm-turn-key": latestTurn?.turnKey ?? void 0,
              "data-nwm-auto-status": latestTurn?.status ?? void 0,
              "data-nwm-auto-outcome": latestTurn?.recallOutcome ?? void 0,
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u5F53\u524D\u4F1A\u8BDD\u6700\u65B0\u4E00\u8F6E \xB7 \u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u8BC1\u636E" }),
                !auto ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: autoError ? "\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u6682\u4E0D\u53EF\u8BFB\uFF0C\u89C1\u4E0A\u65B9\u9519\u8BEF\u4E0E\u91CD\u8BD5\u3002" : "\u6B63\u5728\u7B49\u5F85\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u72B6\u6001\u2026" }) : !latestTurn ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", "data-nwm-side": "auto-turn-empty", children: "\u8BE5\u4F1A\u8BDD\u8FD8\u6CA1\u6709\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u8F6E\u6B21\uFF1B\u53D1\u9001\u4E00\u6761\u6D88\u606F\u540E\u4F1A\u5728\u6B64\u663E\u793A\u771F\u5B9E\u9636\u6BB5\u8BC1\u636E\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_STATUS_TONE[latestTurn.status] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-turn-status": "", children: AUTO_STATUS_LABEL[latestTurn.status] ?? latestTurn.status ?? "\u2014" }) }),
                    latestTurn.recallOutcome ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_OUTCOME_TONE[latestTurn.recallOutcome] ?? "neutral", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { "data-nwm-turn-outcome": "", children: [
                      "\u53EC\u56DE ",
                      AUTO_OUTCOME_LABEL[latestTurn.recallOutcome] ?? latestTurn.recallOutcome
                    ] }) }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-side__muted", "data-nwm-turn-time": "", children: formatTime(autoTurnTimestamp(latestTurn)) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoStageChain, { turn: latestTurn }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoOutcomeNote, { turn: latestTurn }),
                  latestTurn.completedReason ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__reason", "data-nwm-reason": "completed", children: [
                    "\u7ED3\u675F\u539F\u56E0\uFF1A",
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoReasonCode, { code: latestTurn.completedReason })
                  ] }) : null,
                  latestTurn.paused === true && latestTurn.recallOutcome !== "paused" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-auto-reason nwm-auto-reason--warn", children: "\u672C\u8F6E\u56E0\u201C\u672C\u6B21\u4E0D\u7528\u201D\u800C\u6682\u505C\uFF0C\u672A\u53EC\u56DE\u3001\u672A\u8BB0\u77ED\u6458\u8BB0\u3001\u672A\u5F52\u96C6\u3002" }) : null,
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoTurnItems, { turn: latestTurn, emptyHint: "\u672C\u8F6E\u6CA1\u6709\u6761\u76EE\u8FDB\u5165\u68C0\u7D22/\u7EC4\u88C5/\u643A\u5E26\u9636\u6BB5\u3002" }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__footnote", children: [
                    "\u9636\u6BB5\u6309\u771F\u5B9E\u8BB0\u5F55\u5206\u522B\u8BA1\u6570\uFF1A\u5DF2\u7EC4\u88C5\u4E0D\u7B49\u4E8E\u5B9E\u9645\u643A\u5E26\uFF0C\u56DE\u7B54\u5F15\u7528\u53EA\u8BA1\u663E\u5F0F\u5F15\u7528\u3002",
                    latestTurn.turn ? ` \u8F6E\u6B21 ${latestTurn.turn}\u3002` : ""
                  ] })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "pause", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u672C\u6B21\u6682\u505C" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__pause", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                import_dsh_client_ui_primitives3.Button,
                {
                  variant: paused ? "primary" : "outline",
                  size: "sm",
                  "data-nwm-side-action": "pause",
                  "aria-pressed": paused,
                  "aria-label": paused ? "\u8BB0\u5FC6\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF0C\u70B9\u51FB\u6062\u590D\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6" : "\u6682\u505C\u672C\u6B21\u81EA\u52A8\u8BB0\u5FC6\uFF08\u672C\u8F6E\u4E0E\u4E0B\u4E00\u8F6E\uFF09",
                  disabled: !auto || pauseBusy || !sessionId,
                  onClick: () => void togglePause(),
                  children: pauseBusy ? "\u63D0\u4EA4\u4E2D\u2026" : paused ? "\u6062\u590D\u672C\u8F6E\u8BB0\u5FC6" : "\u6682\u505C\u672C\u6B21"
                }
              ),
              paused ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__warn", "data-nwm-side": "paused", role: "status", children: "\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF1A\u672C\u8F6E/\u4E0B\u4E00\u8F6E\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\uFF0C\u4E0D\u5220\u9664\u5386\u53F2\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-side__footnote", children: "\u6682\u505C\u672C\u8F6E\u53CA\u4E0B\u4E00\u8F6E\uFF1A\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\uFF0C\u957F\u671F\u8BBE\u7F6E\u4E0D\u53D8\u3002" })
            ] }),
            pauseError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "pause", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { children: [
              "\u6682\u505C\u5F00\u5173\u4FDD\u5B58\u5931\u8D25\uFF1A",
              pauseError
            ] }) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "notes", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__label", children: [
              "\u89C4\u5219\u77ED\u6458\u8BB0 \xB7 \u5171 ",
              notes.length,
              " \u6761"
            ] }),
            notes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: "\u6682\u65E0\u89C4\u5219\u77ED\u6458\u8BB0\u3002\u4EC5\u6210\u529F\u5B8C\u6210\u7684\u7528\u6237\u8F6E\u4F1A\u5F02\u6B65\u751F\u6210\u76EE\u6807/\u7ED3\u679C/\u672A\u5B8C\u6210\u9879\uFF1B\u79C1\u6709\u77ED\u671F\u3001\u53EF\u8FC7\u671F\uFF0C\u4E0D\u5199\u6B63\u5F0F\u8BB0\u5FC6\u5E93\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-side__items", children: notes.slice(0, 5).map((note, index) => {
              const state = typeof note.state === "string" ? note.state : "active";
              return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "li",
                {
                  "data-nwm-note-id": note.id ?? "",
                  "data-nwm-note-state": state,
                  "data-nwm-note-needs-review": note.needsReview === true ? "" : void 0,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: AUTO_NOTE_STATE_TONE[state] ?? "warn", children: AUTO_NOTE_STATE_LABEL[state] ?? state }),
                      note.needsReview === true && state !== "needsReview" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: "\u9700\u4EBA\u5DE5\u590D\u6838" }) : null,
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-side__muted", children: [
                        formatTime(note.createdAt),
                        " \xB7 \u6709\u6548\u81F3 ",
                        formatTime(note.expiresAt)
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-note__row", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-note__key", children: "\u76EE\u6807" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-note-goal": "", children: note.goal || "\u2014" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-note__row", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-note__key", children: "\u7ED3\u679C" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-note-result": "", children: note.result || "\u2014" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-auto-note__row", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-note__key", children: "\u672A\u5B8C\u6210" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-note-unfinished": "", children: Array.isArray(note.unfinished) && note.unfinished.length > 0 ? note.unfinished.join("\uFF1B") : "\u65E0" })
                    ] }),
                    Array.isArray(note.sources) && note.sources.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__footnote", children: [
                      "\u6765\u6E90\uFF1A",
                      note.sources.map((source) => source?.title || source?.rel || source?.id).filter(Boolean).slice(0, 4).join("\u3001"),
                      note.sources.length > 4 ? ` \u7B49 ${note.sources.length} \u9879` : ""
                    ] }) : null
                  ]
                },
                note.id ?? index
              );
            }) }),
            notes.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-side__footnote", children: [
              "\u4EC5\u663E\u793A\u6700\u8FD1 5 \u6761\uFF0C\u5171 ",
              notes.length,
              " \u6761\u3002"
            ] }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "receipts", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__label", children: [
              "\u7ED8\u56FE\u5DE5\u5177\u56DE\u6267 \xB7 \u5171 ",
              receipts.length,
              " \u6761"
            ] }),
            receipts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: "\u6682\u65E0\u7ED8\u56FE\u56DE\u6267\u3002\u4EC5\u4EE5\u6210\u529F\u5DE5\u5177\u56DE\u6267\u4E14\u5E26\u6709\u771F\u5B9E\u9644\u4EF6\u5F15\u7528\u8BB0\u4E3A\u5DF2\u4EA4\u4ED8\uFF1B\u5931\u8D25\u539F\u56E0\u53EF\u89C1\uFF0C\u7F3A\u9644\u4EF6\u4E0D\u7B97\u6210\u529F\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-side__items", children: receipts.slice(0, 5).map((receipt, index) => {
              const effective = receiptEffectiveStatus(receipt);
              const attachments = receiptAttachments(receipt);
              const failure = receiptFailureText(receipt);
              const names = attachments.map((attachment) => attachment?.name || attachment?.ref).filter(Boolean).slice(0, 3).map((name2) => truncate(String(name2), 60)).join("\u3001");
              return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "li",
                {
                  "data-nwm-receipt-id": receipt.id ?? "",
                  "data-nwm-receipt-status": effective,
                  "data-nwm-receipt-raw-status": receipt.status ?? "",
                  "data-nwm-receipt-tool": receipt.toolName ?? "",
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: effective === "delivered" ? "ok" : "danger", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-receipt-label": "", children: effective === "delivered" ? "\u5DF2\u4EA4\u4ED8" : "\u5931\u8D25" }) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-item__title", children: receipt.toolName || "codex_image_generate" }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-side__muted", children: formatTime(receipt.createdAt) })
                    ] }),
                    effective === "delivered" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__footnote", "data-nwm-receipt-attachments": attachments.length, children: [
                      "\u771F\u5B9E\u9644\u4EF6 ",
                      attachments.length,
                      " \u4E2A",
                      names ? `\uFF1A${names}` : ""
                    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__reason", "data-nwm-receipt-failure": "", children: failure ?? "\u672A\u4EA4\u4ED8" })
                  ]
                },
                receipt.id ?? index
              );
            }) }),
            receipts.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-side__footnote", children: [
              "\u4EC5\u663E\u793A\u6700\u8FD1 5 \u6761\uFF0C\u5171 ",
              receipts.length,
              " \u6761\u3002"
            ] }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "aggregate", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u77E5\u8BC6\u5E93\u5F52\u96C6" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u672C\u4F1A\u8BDD\u5F52\u96C6" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-aggregate-enabled": aggregateEnabled ? "true" : "false", children: aggregateEnabled ? "\u5DF2\u5F00\u542F" : "\u672A\u5F00\u542F\uFF08\u9ED8\u8BA4\u5173\u95ED\uFF09" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6700\u65B0\u4E00\u8F6E\u805A\u5408" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoAggregateLine, { aggregate: latestTurn?.aggregate, compact: false }) })
            ] }),
            auto?.settings?.autoAggregate === false ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__footnote", children: "\u5168\u5C40\u201C\u5141\u8BB8\u5F52\u96C6\u201D\u9ED8\u8BA4\u5173\u95ED\uFF1B\u5373\u4F7F\u672C\u4F1A\u8BDD\u5F00\u542F\uFF0C\u4E5F\u9700\u5728\u300C\u8BB0\u5FC6 \u2192 \u53EC\u56DE\u8BB0\u5F55 \u2192 \u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u300D\u4E2D\u5141\u8BB8\u624D\u4F1A\u5199\u5165\u77E5\u8BC6\u5E93 03 \u6536\u96C6\u7BB1\u5F85\u786E\u8BA4\u5F15\u7528\u3002" }) : null,
            aggregateEnabled && auto?.knowledgeAvailable !== true ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__warn", children: "\u77E5\u8BC6\u5E93\u5F53\u524D\u4E0D\u53EF\u7528\uFF1A\u672C\u8F6E\u4F1A\u8BB0\u4E3A\u4E0D\u53EF\u5F52\u96C6\u6216\u8DF3\u8FC7\uFF0C\u4E0D\u5077\u5077\u8865\u4F20\u6216\u5199\u5165\u6B63\u5F0F\u8D44\u6599\u3002" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "nwm-side__switch", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                "input",
                {
                  type: "checkbox",
                  role: "switch",
                  "data-nwm-side-control": "aggregate",
                  checked: aggregateEnabled,
                  disabled: !auto || aggregateBusy || !sessionId,
                  onChange: (event) => void toggleAggregate(event.target.checked),
                  "aria-label": "\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u4EC5\u672C\u4F1A\u8BDD\uFF09"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: aggregateBusy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u5F52\u96C6\u5230\u77E5\u8BC6\u5E93\uFF08\u672C\u4F1A\u8BDD\uFF09" })
            ] }),
            aggregateError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "aggregate", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { children: [
              "\u4FDD\u5B58\u5F52\u96C6\u5F00\u5173\u5931\u8D25\uFF1A",
              aggregateError
            ] }) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "sources-review", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__label", children: [
              "\u77E5\u8BC6\u6E90\u5F85\u590D\u6838 \xB7 ",
              reviewSources.length,
              " \u6761"
            ] }),
            reviewSources.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: "\u6682\u65E0\u5F85\u590D\u6838\u3001\u5DF2\u5931\u6548\u6216\u4E0D\u53EF\u7528\u7684\u77E5\u8BC6\u6E90\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-side__items", children: reviewSources.slice(0, 5).map((source, index) => {
              const busyKey = `${source.sourceKey ?? ""}|${source.id ?? ""}|${source.rel ?? ""}|${index}`;
              const restoreRef = String(source.sourceKey ?? source.id ?? source.rel ?? "").trim();
              const busy = restoreBusy === busyKey;
              return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
                "li",
                {
                  "data-nwm-review-source": source.id ?? source.rel ?? "",
                  "data-nwm-review-state": source.state ?? "",
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: "warn", children: reviewSourceBadge(source) }),
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-auto-item__title", children: source.title || source.rel || source.id })
                    ] }),
                    source.reason ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-side__reason", children: [
                      "\u539F\u56E0\uFF1A",
                      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(AutoReasonCode, { code: source.reason })
                    ] }) : null,
                    source.rel ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-side__footnote", children: source.rel }) : null,
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__restore-row", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
                      import_dsh_client_ui_primitives3.Button,
                      {
                        variant: "outline",
                        size: "sm",
                        "data-nwm-action": "restore-source",
                        "data-nwm-restore-ref": restoreRef || void 0,
                        "data-nwm-restore-busy": busy ? "" : void 0,
                        "aria-label": `\u91CD\u65B0\u786E\u8BA4\u77E5\u8BC6\u6E90 ${source.title || source.rel || source.id || restoreRef}`,
                        title: "\u91CD\u65B0\u5411\u77E5\u8BC6\u5E93\u6838\u9A8C\u8BE5\u6765\u6E90\u5F53\u524D\u7248\u672C\uFF1B\u4ECD\u4E0D\u53EF\u7528\u6216\u7248\u672C\u672A\u786E\u8BA4\u65F6\u4FDD\u6301\u6682\u505C\u53EC\u56DE",
                        disabled: restoreBusy !== null || !restoreRef,
                        onClick: () => void restoreSource(source, busyKey),
                        children: busy ? "\u91CD\u65B0\u786E\u8BA4\u4E2D\u2026" : "\u91CD\u65B0\u786E\u8BA4"
                      }
                    ) })
                  ]
                },
                `${source.id ?? source.rel ?? index}:${index}`
              );
            }) }),
            reviewSources.length > 5 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "nwm-side__footnote", children: [
              "\u4EC5\u663E\u793A\u524D 5 \u6761\uFF0C\u5171 ",
              reviewSources.length,
              " \u6761\u3002"
            ] }) : null,
            restoreError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__error", role: "alert", "data-nwm-side-error": "restore", "data-nwm-restore-error": "", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { children: restoreError }) }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "scope", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u5F53\u524D\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF" }),
            bindingError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "binding", children: [
              "\u8BFB\u53D6\u4F1A\u8BDD\u7ED1\u5B9A\u5931\u8D25\uFF1A",
              bindingError
            ] }) : null,
            !bindingUnavailable && !bindingError ? binding ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u8303\u56F4" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "data-nwm-binding-scope": "", "data-nwm-binding-rev": binding.revision, children: describeScope(binding.scope) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__footnote", children: [
                "\u7ED1\u5B9A rev ",
                binding.revision,
                " \xB7 \u66F4\u65B0 ",
                formatTime(binding.updatedAt),
                " \xB7 \u53EA\u8BFB"
              ] })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__muted", children: "\u5C1A\u65E0\u7ED1\u5B9A\u8BB0\u5F55\uFF08\u901A\u7528\u8303\u56F4\uFF09" }) : null,
            bindingUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__warn", "data-nwm-side": "unbindable", children: "\u5F53\u524D\u4F1A\u8BDD ID \u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u65E0\u6CD5\u7ED1\u5B9A\u4F1A\u8BDD\u8BB0\u5FC6\u4F5C\u7528\u57DF\uFF08\u4E0D\u53EF\u7ED1\u5B9A\uFF09\u3002" }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__block", "data-nwm-side": "pending", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u5F85\u5BA1\u63D0\u6848" }),
            snapshotError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "pending", children: [
              "\u8BFB\u53D6\u5F85\u5BA1\u63D0\u6848\u5931\u8D25\uFF1A",
              snapshotError
            ] }) : null,
            pendingCount !== null ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u5F85\u786E\u8BA4" }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { "data-nwm-pending-count": "", children: pendingCount }),
                " \u6761"
              ] })
            ] }) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { className: "nwm-side__legacy", "data-nwm-side": "legacy-trace", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("summary", { children: "\u5386\u53F2\u53EC\u56DE\u5BA1\u8BA1\uFF08\u53EA\u8BFB\u65E7\u8BB0\u5F55\uFF09" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__legacy-body", "data-nwm-side": "trace", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "nwm-side__label", children: "\u6700\u8FD1\u4E00\u6B21\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55" }),
              traceError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__muted", role: "alert", "data-nwm-side-error": "trace", children: [
                "\u8BFB\u53D6\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u5931\u8D25\uFF1A",
                traceError
              ] }) : null,
              bindingUnavailable ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: "\u4F1A\u8BDD ID \u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF0C\u672A\u67E5\u8BE2\u8BE5\u4F1A\u8BDD\u7684\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u3002" }) : null,
              !bindingUnavailable && !traceError ? latestTrace ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__badges", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Badge, { tone: OUTCOME_TONE[latestTrace.outcome] ?? "neutral", children: OUTCOME_LABEL[latestTrace.outcome] ?? latestTrace.outcome }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-side__muted", "data-nwm-trace-time": "", children: formatTime(latestTrace.createdAt) })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__stats", "data-nwm-trace-id": latestTrace.traceId, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    "\u5386\u53F2\u8BB0\u5F55\u63D0\u4F9B ",
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("b", { "data-nwm-provided-count": "", children: latestItems.length }),
                    " \u6761"
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { children: [
                    "\u5171 ",
                    traceTotal,
                    " \u6761\u5386\u53F2\u8BB0\u5F55"
                  ] })
                ] }),
                latestItems.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "nwm-side__items", children: latestItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-side__item-title", children: [
                    item.title,
                    " ",
                    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-side__muted", children: [
                      "V",
                      item.revision
                    ] })
                  ] }),
                  Array.isArray(item.reasons) && item.reasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-side__reason", children: [
                    "\u4F9D\u636E\uFF1A",
                    item.reasons.join("\uFF1B")
                  ] }) : null
                ] }, `${item.id}@${item.revision}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", children: "\u8BE5\u5386\u53F2\u8BB0\u5F55\u6CA1\u6709\u63D0\u4F9B\u7684\u6761\u76EE\u3002" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__footnote", children: "\u6765\u81EA\u65E7\u5F15\u64CE\u5386\u53F2\u5BA1\u8BA1\u8BB0\u5F55\uFF0C\u4EC5\u4F5C\u5386\u53F2\u53C2\u8003\uFF1B\u5F53\u524D\u8F6E\u6B21\u771F\u5B9E\u8BC1\u636E\u4EE5\u672C\u680F\u4E0A\u65B9\u300C\u539F\u751F\u81EA\u52A8\u8BB0\u5FC6\u300D\u4E3A\u51C6\u3002" })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "nwm-side__muted", "data-nwm-side": "trace-empty", children: "\u6682\u65E0\u8BE5\u4F1A\u8BDD\u7684\u65E7\u5F15\u64CE\u5386\u53F2\u53EC\u56DE\u8BB0\u5F55\u3002" }) : null
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "nwm-side__actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              import_dsh_client_ui_primitives3.Button,
              {
                variant: "primary",
                size: "sm",
                "data-nwm-side-action": "provenance",
                onClick: () => openMain({
                  kind: "provenance",
                  conversationId: sessionId ?? null,
                  traceId: latestTrace?.traceId ?? null,
                  turnKey: latestTurn?.turnKey ?? null
                }),
                children: "\u67E5\u770B\u4F9D\u636E"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
              import_dsh_client_ui_primitives3.Button,
              {
                variant: "outline",
                size: "sm",
                "data-nwm-side-action": "pending",
                onClick: () => openMain({ kind: "pending" }),
                children: [
                  "\u5F85\u5BA1",
                  pendingCount !== null ? ` ${pendingCount}` : ""
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              import_dsh_client_ui_primitives3.Button,
              {
                variant: "ghost",
                size: "sm",
                "data-nwm-side-action": "refresh",
                onClick: () => void manualRefresh(),
                disabled: refreshing,
                children: refreshing ? "\u5237\u65B0\u4E2D\u2026" : "\u5237\u65B0"
              }
            )
          ] })
        ] }) : null
      ]
    }
  );
}
function MemoryInputToggle({ sessionId }) {
  const [meta, setMeta] = (0, import_react2.useState)(null);
  const [overview, setOverview] = (0, import_react2.useState)(null);
  const [loadError, setLoadError] = (0, import_react2.useState)(null);
  const [actionError, setActionError] = (0, import_react2.useState)(null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const aliveRef = (0, import_react2.useRef)(true);
  const reqRef = (0, import_react2.useRef)(0);
  const sessionKey = typeof sessionId === "string" ? sessionId : "";
  (0, import_react2.useEffect)(() => {
    aliveRef.current = true;
    setMeta(null);
    setOverview(null);
    setLoadError(null);
    setActionError(null);
    setBusy(false);
    if (!sessionKey) {
      return () => {
        aliveRef.current = false;
        reqRef.current += 1;
      };
    }
    let ticks = 0;
    let inFlight = false;
    const refresh = async () => {
      const req = ++reqRef.current;
      try {
        const info = await api("/meta");
        if (!aliveRef.current || req !== reqRef.current) return;
        setMeta(info);
        if (!info.configured) {
          setOverview(null);
          setLoadError(null);
          return;
        }
        const auto = await fetchAutoOverview(sessionKey);
        if (!aliveRef.current || req !== reqRef.current) return;
        setOverview(auto ?? null);
        setLoadError(null);
      } catch (err) {
        if (aliveRef.current && req === reqRef.current) setLoadError(describeError(err));
      }
    };
    const run = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        await refresh();
      } finally {
        inFlight = false;
      }
    };
    void run();
    const timer = setInterval(() => {
      ticks += 1;
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && ticks % 5 !== 0) return;
      void run();
    }, 2e3);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        ticks = 0;
        void run();
      }
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionKey) return;
      if (typeof signal.paused === "boolean") {
        setOverview((prev) => prev ? { ...prev, paused: signal.paused } : prev);
      }
    });
    return () => {
      aliveRef.current = false;
      reqRef.current += 1;
      clearInterval(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
      offSignal();
    };
  }, [sessionKey]);
  const toggle = (0, import_react2.useCallback)(async () => {
    if (!overview || busy || !sessionKey) return;
    const nextPaused = !(overview.paused === true);
    setBusy(true);
    setActionError(null);
    try {
      const result = await api("/auto/pause", { method: "POST", body: { sessionId: sessionKey, paused: nextPaused } });
      if (!aliveRef.current) return;
      const serverPaused = typeof result?.paused === "boolean" ? result.paused : nextPaused;
      setOverview((prev) => prev ? { ...prev, paused: serverPaused } : prev);
      publishAutoSignal({ sessionId: sessionKey, paused: serverPaused });
      const req = ++reqRef.current;
      fetchAutoOverview(sessionKey).then((fresh) => {
        if (!aliveRef.current || req !== reqRef.current) return;
        if (fresh) setOverview(fresh);
      }).catch(() => {
      });
    } catch (err) {
      if (aliveRef.current) setActionError(describeError(err));
    } finally {
      if (aliveRef.current) setBusy(false);
    }
  }, [overview, busy, sessionKey]);
  if (!sessionKey) return null;
  const configured = meta?.configured === true;
  const knownUnconfigured = meta !== null && configured === false;
  const paused = overview?.paused === true;
  const autoRecallOff = overview?.settings?.autoRecall === false;
  const titleUnconfigured = "\u8BB0\u5FC6\u5C1A\u672A\u8FDE\u63A5\u6570\u636E\u6839\uFF1A\u8BF7\u5148\u5728\u300C\u8BB0\u5FC6\u300D\u9762\u677F\u5B8C\u6210\u8FDE\u63A5\u540E\u518D\u4F7F\u7528\u81EA\u52A8\u8BB0\u5FC6\u5F00\u5173\u3002";
  if (knownUnconfigured) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        type: "button",
        className: "nwm-input__toggle is-disabled wb-ui",
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": "unconfigured",
        disabled: true,
        "aria-pressed": false,
        "aria-label": "\u8BB0\u5FC6\u672A\u8FDE\u63A5\uFF1A\u8BF7\u5148\u5728\u8BB0\u5FC6\u9762\u677F\u914D\u7F6E\u6570\u636E\u6839",
        title: titleUnconfigured,
        children: "\u8BB0\u5FC6\uFF1A\u672A\u8FDE\u63A5"
      }
    );
  }
  if (loadError && !overview) {
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        type: "button",
        className: "nwm-input__toggle is-error wb-ui",
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": "error",
        "data-nwm-toggle-error": loadError,
        disabled: true,
        "aria-pressed": false,
        "aria-label": `\u8BB0\u5FC6\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A${loadError}`,
        title: `\u8BB0\u5FC6\u72B6\u6001\u8BFB\u53D6\u5931\u8D25\uFF1A${loadError}`,
        children: "\u8BB0\u5FC6\uFF1A\u72B6\u6001\u672A\u77E5"
      }
    );
  }
  if (!overview || !configured) return null;
  const state = paused ? "paused" : autoRecallOff ? "disabled" : "enabled";
  const label = paused ? "\u8BB0\u5FC6\uFF1A\u5DF2\u6682\u505C" : autoRecallOff ? "\u8BB0\u5FC6\uFF1A\u5DF2\u5173\u95ED" : "\u8BB0\u5FC6\uFF1A\u5F00\u542F";
  const title = paused ? "\u672C\u6B21\u4E0D\u7528\u5DF2\u751F\u6548\uFF1A\u672C\u8F6E/\u4E0B\u4E00\u8F6E\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\uFF0C\u4E0D\u5220\u9664\u5386\u53F2\u3002\u70B9\u51FB\u6062\u590D\u672C\u8F6E\u3002" : autoRecallOff ? "\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u8BBE\u7F6E\u4E3A\u5173\u95ED\uFF08\u53EF\u5728\u300C\u8BB0\u5FC6 \u2192 \u53EC\u56DE\u8BB0\u5F55 \u2192 \u81EA\u52A8\u8BB0\u5FC6\u8BBE\u7F6E\u300D\u5F00\u542F\uFF09\u3002" : "\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6\u5DF2\u5F00\u542F\u3002\u70B9\u51FB\u6682\u505C\u672C\u6B21/\u4E0B\u4E00\u8F6E\uFF1A\u4E0D\u53EC\u56DE\u3001\u4E0D\u8BB0\u77ED\u6458\u8BB0\u3001\u4E0D\u5F52\u96C6\uFF1B\u6574\u8F6E\u7ED3\u675F\u540E\u81EA\u52A8\u6062\u590D\u5F00\u542F\u3002";
  const ariaLabel = paused ? "\u8BB0\u5FC6\uFF1A\u5DF2\u6682\u505C\uFF08\u672C\u6B21\u4E0D\u7528\uFF09\uFF0C\u70B9\u51FB\u6062\u590D\u672C\u8F6E\u81EA\u52A8\u8BB0\u5FC6" : autoRecallOff ? "\u8BB0\u5FC6\uFF1A\u81EA\u52A8\u53EC\u56DE\u957F\u671F\u5173\u95ED" : "\u8BB0\u5FC6\uFF1A\u5F00\u542F\uFF0C\u70B9\u51FB\u6682\u505C\u672C\u6B21\u4E0E\u4E0B\u4E00\u8F6E\u81EA\u52A8\u8BB0\u5FC6";
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "nwm-input wb-ui", "data-nwm-auto-state": state, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        className: `nwm-input__toggle ${paused ? "is-paused" : ""} ${autoRecallOff ? "is-off" : ""}`,
        "data-workbench-memory-toggle": "",
        "data-nwm-action": "toggle-pause",
        "data-nwm-auto-state": state,
        "aria-pressed": paused,
        "aria-label": ariaLabel,
        title: actionError ? `${title}\uFF08\u4E0A\u6B21\u5207\u6362\u5931\u8D25\uFF1A${actionError}\uFF09` : title,
        disabled: busy || autoRecallOff,
        onClick: () => void toggle(),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-input__dot", "aria-hidden": "true" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-input__label", children: label }),
          busy ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-input__pending", role: "status", children: "\u63D0\u4EA4\u4E2D" }) : null
        ]
      }
    ),
    actionError ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "nwm-input__error", role: "alert", title: actionError, children: "\u5931\u8D25" }) : null
  ] });
}
function apply(ctx) {
  ctx.effect(() => {
    if (typeof document === "undefined") return () => {
    };
    const style = document.createElement("style");
    style.setAttribute("data-plugin", "no996-workbench-memory");
    style.textContent = `${SHARED_CSS}
${panel_default}`;
    document.head.appendChild(style);
    return () => {
      style.remove();
    };
  }, "workbench-memory: scoped styles");
  ctx.effect(
    () => ctx.slots.inject(
      "main",
      () => ctx.slots.register({ name: "main", key: PANEL_KEY }, MemoryPanel)
    ),
    "workbench-memory: main panel"
  );
  ctx.effect(
    () => ctx.slots.inject(
      "sidebar.panellist",
      () => ctx.slots.register(
        {
          name: "sidebar.panellist",
          id: PANEL_KEY,
          order: 40,
          label: () => "\u8BB0\u5FC6"
        },
        MemoryGlyph
      )
    ),
    "workbench-memory: sidebar entry"
  );
  const Summary = (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MemorySummary, { ...props, layout: ctx.layout });
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.session.panel.section",
      () => ctx.slots.register(
        {
          name: "conversation.session.panel.section",
          id: "no996.memory.summary",
          order: 50,
          label: () => "\u8BB0\u5FC6"
        },
        Summary
      )
    ),
    "workbench-memory: conversation session summary"
  );
  const InputToggle = (props) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(MemoryInputToggle, { ...props });
  ctx.effect(
    () => ctx.slots.inject(
      "conversation.input.right",
      () => ctx.slots.register(
        {
          name: "conversation.input.right",
          id: "no996.memory.toggle",
          order: 80
        },
        InputToggle
      )
    ),
    "workbench-memory: composer memory toggle"
  );
}
return module.exports; } });
